// api/_lib/transporteurs-lecture.js
// ────────────────────────────────────────────────────────────────────────────
// (24 oct.) LE RÉSEAU : VRM lit le statut PUBLIC d'un colis chez son
// transporteur, par son n° de suivi (jamais le code de retrait), et range ce
// qu'il a lu dans `transp_{transporteur}_{n°}` (le contrat C1, écrit par le
// serveur SEUL, par comparer-et-échanger sur `data.rev`). La RÈGLE — quels n°,
// à quel rythme, ce que dit une réponse, ce qui sonne — vit dans
// api/_lib/transporteurs.js (pure, §11).
//
// Les garde-fous :
//   · un User-Agent HONNÊTE (« VRM-suivi/1.0 (+https://vrm.center) ») : on ne se
//     fait jamais passer pour un navigateur, on ne résout jamais un défi ;
//   · une requête à la fois PAR transporteur (dans cette instance), 1,5 s
//     d'écart FIXE (jamais aléatoire), 6 s de délai, corps lu sur 64 Ko au plus,
//     aucune redirection suivie ;
//   · une PAUSE par transporteur (`transp_pause`, C2) sur 403, 429, défi, HTML :
//     30 min, 1 h, 2 h, 6 h, 24 h, ou `Retry-After` s'il est plus long ; elle
//     tombe à la première lecture réussie ;
//   · « pas su » partout : une lecture de NOTRE base qui échoue ⇒ aucune lecture
//     chez un transporteur ; une lecture chez un transporteur qui échoue ⇒ rien
//     ne change (seulement l'essai, pour le rythme) ;
//   · jamais un n° SORTANT (un colis qu'il a posté : bordereau ou sens), jamais
//     un sens « pas su » (api/_lib/transporteurs.js, `suivisAInterroger`).
//
// ⚠️⚠️ MONDIAL RELAY — CE QUI A ÉTÉ MESURÉ LE 24 OCTOBRE 2026, depuis dub1
//    (sandbox Vercel), avec le User-Agent honnête, sans cookie ni jeton :
//    · 11:19 UTC : `www.mondialrelay.be/fr-be/suivi-de-colis/` 200, mais
//      `www.mondialrelay.be/api/tracking` 403 en HTML (Cloudflare) — le
//      serveur ne la lit PAS ;
//    · 11:51 et 11:53 UTC : `www.mondialrelay.fr/_mvc/fr-FR/SuiviExpedition/
//      RechercherJsonResponsive?NumeroExpedition=<n°>&CodePostal=<cp>` (GET,
//      `Accept: application/json`, `X-Requested-With: XMLHttpRequest`) 200
//      application/json, 44 867 o, Success:true, pas de `cf-mitigated` ; avec
//      un autre code postal : 200, Success:false (« erreur de saisie »), 1 517 o ;
//    · 12:0x et 12:28 UTC (même route) : 200, 44 867 o, 418 ms. Le fragment
//      `Message` porte la frise `timeline suivi` (5 `<li>`, `validate` sur les
//      étapes atteintes), un `infos-account` par jour (`<p>jj/mm/aaaa</p>`),
//      dans `step-suivi` `<p class="center">hh:mm</p>` puis le libellé, le n°
//      du point relais (`numeroTemp`) et ses horaires (`points_relais
//      PCL_Details` › `detail-mag`) — mais NI le nom NI l'adresse du point
//      (chargés par une autre route, jamais appelée). L'écho : `var
//      numeroExpedition = '<n°>'` et, dans le dataLayer, `'CodePostal' : '<cp>'`.
//    ⇒ Le SERVEUR lit Mondial Relay par cette route (`mr-fr-mvc`), jugée par
//    `lireReponseMondialRelayMvc` avec l'ÉCHO exigé, le code postal étant celui
//    du point relais (mêmes sources : lu, e-mail, saisie, conversation, essai
//    borné). Il ne contourne jamais : un refus (403, 401, 429, défi, HTML hors
//    JSON) pose la PAUSE de Mondial Relay, et c'est SEULEMENT alors (et pendant
//    la pause) que le n° part à l'extension (`besoinNavigateur`, C3 — la règle
//    `aLireParNavigateur`) : elle le lit depuis le navigateur de Julien, par la
//    MÊME route (`mr-fr-mvc`, son adresse IP), et relaie la réponse BRUTE (C4)
//    — jugée ici, avec le contrôle de l'écho (n° ET code postal). L'API .be
//    (`mr-be`), si l'extension la relaie, est jugée par sa propre fonction.
// MESURÉ LE MÊME JOUR, MÊME UA : Chronopost `ws.chronopost.fr …/trackSkybillV2`
//    200 text/xml ; Vinted Go `carrier.vintedgo.com/public/v3/tracking_events`
//    200 application/json (3 lectures à 2 s d'écart ; 404 JSON
//    `shipment_expired` pour un n° inconnu). Ces deux-là, le serveur les lit.
// ────────────────────────────────────────────────────────────────────────────
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { modifierCas } from './suivi-vinted.js';
import { normaliserSuivi } from './etat-colis-email.js';
import { arriveeColisEmail } from './arrivee-colis.js';
import { relireLigneMeta, SELECT_SUIVI_META, txDuColis, liensDesLignes, suiviDeLigne } from './suivi-colis.js';
import * as T from './transporteurs.js';
import * as D from './depart-colis.js';
import { aExpedierVc as aExpedierVcRegle } from './vestiaire-regle.js';   // (16 déc.) la vente « à envoyer », par LA règle
import { REQ_RELUS, avecRelus, ligneRelueDe } from './transporteur-anciens.js';   // (16 nov.) le transporteur relu sur l'étiquette des anciens bordereaux
import { envoyerNotifTransp, notifEncoreValable } from './transporteurs-notif.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { ordreStable, finALaFrontiere } from './ordre-stable.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { prefixeLike } from '../../src/motifLike.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';

export const UA_HONNETE = 'VRM-suivi/1.0 (+https://vrm.center)';
// Le drapeau de la lecture SERVEUR, par transporteur (voir la mesure ci-dessus).
// La valeur vit dans api/_lib/transporteurs.js (`LECTURE_SERVEUR_TRANSP`) pour
// que l'app dise la même chose (« Mondial Relay ne se lit que depuis ton
// ordinateur ») sans recopier la mesure (§11).
export const LECTURE_SERVEUR = T.LECTURE_SERVEUR_TRANSP;
export const ECART_MS = 1500;
export const DELAI_MS = 6000;
export const CORPS_MAX = 65536;
// Le fragment Mondial Relay (`mr-fr-mvc`) pèse ~45 Ko pour 14 évènements : il
// est lu sur 192 Ko au plus (tronqué, ce n'est plus du JSON ⇒ « forme »).
export const CORPS_MAX_MR = 196608;
export const MAX_APP = 6;           // un passage app ouverte (C5)
export const BUDGET_APP_MS = 12000;
export const MAX_CRON = 12;         // un passage du cron, par vendeur
export const BUDGET_CRON_MS = 20000;
export const MAX_FERMETURE = 6;     // les anciens n° jamais fermés, par passage
export const MAX_C3 = 6;
// (29 oct., revue n° 20) LA BORNE TIENT : un élément ne part que s'il reste de
// quoi le FINIR (le délai du transporteur, l'écart, et ce qu'il faut pour ranger
// et sonner) — la vérification « avant chaque élément » laissait partir une
// lecture à 11,9 s d'un budget de 12 s (le relais répondait à 16,6 s).
export const MARGE_RANGEMENT_MS = 1500;
// (29 oct., revue n° 17) Le BAIL d'une lecture en vol, sur la ligne `transp_` :
// deux passages simultanés (iPhone + Mac, le cron + l'app) ne lisent pas deux
// fois le même n° (le rythme en route : une lecture toutes les 2 h).
export const BAIL_MS = 30000;
// (29 oct., revue n° 19) Une réponse relayée (C4) est datée par son `at` : plus
// vieille que ça, ou plus vieille que la dernière lecture de la ligne, elle ne
// change rien (un colis retiré ne redevient pas « à retirer »).
export const C4_AGE_MAX_MS = 30 * 60000;
export const NOTIFS_REPRISES_MAX = 6;

// Les bancs règlent l'écart (jamais la production : rien ne lit d'environnement ici).
let _ecartMs = ECART_MS, _delaiMs = DELAI_MS;
export function _reglerPourBanc({ ecartMs, delaiMs } = {}) {
  if (Number.isFinite(ecartMs) && ecartMs >= 0) _ecartMs = ecartMs;
  if (Number.isFinite(delaiMs) && delaiMs > 0) _delaiMs = delaiMs;
}

// ── (29 oct., revue n° 15) LA PAUSE EST CELLE DU SERVEUR, PAS D'UN VENDEUR ──
// Un 403 de Chronopost refuse l'ADRESSE du serveur — la même pour tous les
// vendeurs. Rangée par vendeur, elle n'arrêtait rien : le cron (8 vendeurs en
// parallèle) envoyait encore 4 requêtes après le refus, et l'app d'un autre
// vendeur une de plus. Elle vit donc :
//   · dans UNE ligne au propriétaire NEUTRE (`transp_pause`, clé de service —
//     aucune session ne la voit), lue par chaque passage ;
//   · et en mémoire d'instance, posée DANS la file du transporteur au moment
//     même du refus, consultée juste avant CHAQUE requête.
let _pauseInstance = {};
export const _oublierPauseInstance = () => { _pauseInstance = {}; };
const pauseConnue = (p) => {
  const out = { ...(p && typeof p === 'object' ? p : {}) };
  for (const c of T.CARRIERS_SERVEUR) {
    const a = out[c], b = _pauseInstance[c];
    const ja = Date.parse(a && a.jusqua || ''), jb = Date.parse(b && b.jusqua || '');
    if (Number.isFinite(jb) && !(Number.isFinite(ja) && ja >= jb)) out[c] = b;
  }
  return out;
};
// Une règle pour les deux points d'arrêt (le tri du passage et la file, juste
// avant la requête) : la pause rangée en base OU connue de l'instance.
const pauseEnCours = (p, carrier) => T.enPause(pauseConnue(p), carrier, Date.now());
async function lirePauseServeur() {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${T.ID_PAUSE}&owner=eq.${PROPRIETAIRE_NEUTRE}&select=data`, { headers: { ...sbCle(SUPABASE_KEY) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}

// ── NOTRE BASE, AU NOM DU VENDEUR (owner=eq., paginée) ──────────────────────
async function lireTout(chemin) {
  const owner = proprietaireCourant();
  if (!owner) return null;
  const out = []; const page = 1000;
  for (let from = 0; ; from += page) {
    if (from >= 200000) return null;   // (11 nov., familles-serveur) au plafond : « pas su », jamais une demi-liste
    let r;
    try {
      r = await fetchAvecDelai(ordreStable(`${SUPABASE_URL}/rest/v1/${chemin}${chemin.includes('?') ? '&' : '?'}owner=eq.${encodeURIComponent(owner)}`), { headers: { ...sbCle(SUPABASE_KEY), 'Range-Unit': 'items', Range: `${from}-${from + page - 1}` } });
    } catch (_) { return null; }
    if (finALaFrontiere(r, from)) break;   // (11 nov.) 416 à une frontière exacte = fin de liste
    if (!r.ok) return null;
    let j; try { j = await r.json(); } catch (_) { return null; }
    if (!Array.isArray(j)) return null;
    out.push(...j);
    if (j.length < page) break;
  }
  return out;
}
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// (29 déc., lot kops-achats) La ligne `kops_asuivre` ⇒ [{ suivi, transporteur, tx, cap, kops: true }] (forme d'un suivi Vinted) ; rien de
// lisible ⇒ []. Chaque n° est revérifié (forme), 400 au plus.
export function kopsDeLigne(lignes) {
  const l = Array.isArray(lignes) && lignes[0] ? lignes[0] : null;
  const L = l && Array.isArray(l.s) ? l.s.slice(0, 400) : [];
  const cap = l && typeof l.at === 'string' && Number.isFinite(Date.parse(l.at)) ? l.at : null;
  const out = [];
  for (const x of L) {
    const suivi = normaliserSuivi(x && x.s);
    if (!suivi || !/^[A-Z0-9]{8,24}$/.test(suivi)) continue;
    out.push({ suivi, transporteur: typeof x.c === 'string' ? x.c.slice(0, 40) : '', tx: /^\d{5,20}$/.test(String(x.tx || '')) ? String(x.tx) : null, cap, kops: true });
  }
  return out;
}
// Ce que la sélection lit, en scalaires (§4.4). `null` si UNE lecture échoue.
export async function lireBaseTransp({ avecRelais = true } = {}) {
  const [lignes, transp, manuels, vinted, bords, pause, mainRow, relaisRow] = await Promise.all([
    lireTout(`app_data?id=like.email_track_*&select=${SELECT_SUIVI_META}`),
    lireTout(`app_data?id=like.transp_*&select=${T.SELECT_TRANSP_META},notifEnAttente:meta->>notifEnAttente`),
    lireTout('app_data?id=like.colis_suivi_*&select=id,suivi:meta->>suivi,transporteur:meta->>transporteur,cp:meta->>codePostal,tx:meta->>tx,uid:meta->>uid,at:meta->>at'),
    lireTout('app_data?id=like.harvest_*_suivi_*&select=id,tx:meta->>tx,suivi:meta->>suivi,transporteur:meta->>transporteur,cap:meta->>capturedAt,sv:meta->>suivisVinted,sl:meta->>suivisLusAt'),
    lireTout(`app_data?id=like.${prefixeLike('email_bord_')}&select=suivi:meta->>suivi`),
    lirePauseServeur(),
    lireTout('app_data?id=eq.main&select=points:data->vrm_points_relais'),
    avecRelais ? lireTout('app_data?id=eq.panel_colis_relais&select=data') : Promise.resolve([]),
  ]);
  if (![lignes, transp, manuels, vinted, bords, pause, mainRow, relaisRow].every(Array.isArray)) return null;
  // (29 déc., lot kops-achats) + les n° de suivi des achats lus sur Kops encore en chemin (la ligne `kops_asuivre` que l'app publie,
  // src/kopsCapte.js `suivisKopsASuivre`), suivis comme un suivi Vinted : un achat Kops lu « en route » est relu chez son transporteur.
  // Une scalaire (`data->suivis`, ≤ 400 n°). Lecture ratée ⇒ ces n° ne sont simplement pas ajoutés (rien n'est écrit sur leur dos).
  const kops = await lireTout('app_data?id=eq.kops_asuivre&select=s:data->suivis,at:data->>at').catch(() => null);
  const kopsSuivis = kopsDeLigne(kops);
  const tMap = new Map();
  const attente = [];
  // (8 nov., retraits) Deux lignes pour un n° : la préférée (`ligneTranspPreferee`), jamais la dernière renvoyée.
  for (const x of transp) { const t = T.ligneTranspDeMeta(x); if (t) { tMap.set(t.suivi, T.ligneTranspPreferee(tMap.get(t.suivi), t)); if (x.notifEnAttente) attente.push(t.id); } }
  const relais = objet(relaisRow[0] && relaisRow[0].data);
  const liens = liensDesLignes(vinted, manuels) || [];
  // Les codes postaux PROUVÉS chez ce vendeur : ceux de ses lectures Mondial
  // Relay réussies (l'écho les a vérifiés) et ceux de ses points relais notés.
  const prouves = [];
  for (const t of tMap.values()) if (t.carrier === 'mondialrelay' && t.cp && t.lu) prouves.push(t.cp);
  const pts = mainRow[0] && Array.isArray(mainRow[0].points) ? mainRow[0].points : [];
  for (const p of pts) for (const c of T.codesPostauxDe(p && (p.full || p.adresse || ''))) prouves.push(c);
  return {
    lignes: lignes.map(relireLigneMeta).filter(Boolean),
    transp: tMap,
    manuels: manuels.map((m) => ({ ...m, suivi: normaliserSuivi(m.suivi), cp: /^\d{5}$/.test(String(m.cp || '')) ? String(m.cp) : '' })),
    vinted: [...vinted.map((v) => ({ ...v, suivi: normaliserSuivi(v.suivi) })), ...kopsSuivis],
    envoyes: bords.map((b) => b && b.suivi).filter(Boolean),
    pause: pauseConnue(objet(pause[0] && pause[0].data)),
    relais, liens, prouves: [...new Set(prouves)], attente,
  };
}
// Les lieux de la conversation Vinted reliée à CE n° par identité (pour son code
// postal), et ses transactions (pour le silence des notifications).
const relaisDe = (b) => (k) => {
  const codes = b.lignes.filter((l) => suiviDeLigne(l) === k).map((l) => l.code).filter(Boolean);
  const txs = new Set();
  for (const c of [null, ...codes]) { const s = txDuColis({ suivi: k, code: c || '' }, b.relais, b.liens); if (s) for (const t of s) txs.add(t); }
  return [...txs].map((tx) => (b.relais[tx] && b.relais[tx].lieu) || '').filter(Boolean);
};
const txsDe = (b, k) => {
  const codes = b.lignes.filter((l) => suiviDeLigne(l) === k).map((l) => l.code).filter(Boolean);
  const txs = new Set();
  for (const c of [null, ...codes]) { const s = txDuColis({ suivi: k, code: c || '' }, b.relais, b.liens); if (s) for (const t of s) txs.add(t); }
  return [...txs];
};
// (29 déc., lot notif-retraits) Ce que la notification d'un retrait peut dire de CE colis : le titre écrit sur une ligne
// d'e-mail du MÊME n° (une identité). Rien ⇒ vide (jamais deviné) ; le compte vient de la commande de SA transaction.
const infosDuColis = (b, k) => {
  const ls = (b && Array.isArray(b.lignes) ? b.lignes : []).filter((l) => l && suiviDeLigne(l) === k && l.sens !== 'sortant');
  const t = ls.find((l) => l.artTitle);
  return { article: t ? String(t.artTitle).slice(0, 120) : '', compte: '' };
};
const arriveeDe = (b, k) => {
  let ms = null;
  for (const l of b.lignes) { if (suiviDeLigne(l) !== k) continue; const a = arriveeColisEmail(l); if (a && (ms == null || a.ms < ms)) ms = a.ms; }
  return ms;
};
// (29 oct., revue n° 18) La RAISON de lire ce n° (« actif », « fermeture »),
// par la règle de la sélection : une ligne `transp_` déjà là n'est jamais une
// fermeture ; sinon la sélection jugée sur ce n° seul, sans le rythme.
export function raisonDu(b, carrier, suivi, maintenant = Date.now()) {
  const k = normaliserSuivi(suivi);
  const t = b.transp instanceof Map ? b.transp.get(k) : null;
  // (tour 2 n° 18) Une ligne dont aucune lecture n'a réussi reste une
  // « fermeture » (silencieuse) : le rythme et le plafond d'essais ignorés ici.
  if (t && !T.jamaisLueAvecSucces({ ...t, essais: 0 })) return 'actif';
  const vue = new Map(t ? [[k, { ...t, essai: null, essais: 0 }]] : []);
  const c = T.suivisAInterroger({ lignes: b.lignes, transp: vue, manuels: b.manuels, vinted: b.vinted, envoyes: b.envoyes, maintenant, seul: k, max: 1, parTransporteur: 1 });
  const it = c.find((x) => x.suivi === k && x.carrier === carrier);
  return it ? it.raison : null;
}
// Ce n° est-il un ACHAT de ce vendeur (§1.5) ? La même règle que la sélection.
export function estAchatDuVendeur(b, carrier, suivi) {
  const k = normaliserSuivi(suivi);
  const c = T.suivisAInterroger({ lignes: b.lignes, transp: new Map(), manuels: b.manuels, vinted: b.vinted, envoyes: b.envoyes, maintenant: Date.now(), seul: k, force: true, max: 1 });
  return c.some((x) => x.suivi === k && x.carrier === carrier);
}

// ── UNE LECTURE CHEZ UN TRANSPORTEUR ─────────────────────────────────────────
const _files = {}, _dernier = {};
function unParTransporteur(carrier, f) {
  const prec = _files[carrier] || Promise.resolve();
  const p = prec.then(async () => {
    const attente = (_dernier[carrier] || 0) + _ecartMs - Date.now();
    if (attente > 0) await new Promise((ok) => setTimeout(ok, attente));
    try { return await f(); } finally { _dernier[carrier] = Date.now(); }
  });
  _files[carrier] = p.catch(() => {});
  return p;
}
async function corpsBorne(r, max) {
  try {
    if (r.body && typeof r.body.getReader === 'function') {
      const lecteur = r.body.getReader(); const morceaux = []; let n = 0;
      for (;;) {
        const { done, value } = await lecteur.read();
        if (done) break;
        morceaux.push(value); n += value.byteLength;
        if (n >= max) { try { await lecteur.cancel(); } catch (_) {} break; }
      }
      return Buffer.concat(morceaux.map((m) => Buffer.from(m))).subarray(0, max).toString('utf8');
    }
    return String(await r.text()).slice(0, max);
  } catch (_) { return ''; }
}
// `cp` : le code postal du point relais (Mondial Relay seulement ; sans lui,
// rien ne part : la route répond Success:false à un code postal faux). Le n° et
// le code postal ont leur FORME (8 chiffres, 5 chiffres) : rien d'autre n'entre
// dans l'adresse.
export const urlTransporteur = (carrier, suivi, cp = '') => {
  const n = normaliserSuivi(suivi);
  if (!T.FORME_SUIVI[carrier] || !T.FORME_SUIVI[carrier].test(n)) return null;
  if (carrier === 'chronopost') return `https://ws.chronopost.fr/tracking-cxf/TrackingServiceWS/trackSkybillV2?language=fr_FR&skybillNumber=${n}`;
  if (carrier === 'vinted') return `https://carrier.vintedgo.com/public/v3/tracking_events/${n}`;
  if (carrier === 'mondialrelay') return D.RE_CP_MR.test(String(cp || '')) ? `https://www.mondialrelay.fr/_mvc/fr-FR/SuiviExpedition/RechercherJsonResponsive?NumeroExpedition=${n}&CodePostal=${cp}` : null;
  return null;
};
const ENTETES = {
  chronopost: { Accept: 'text/xml, application/xml' },
  vinted: { Accept: 'application/json', 'Accept-Language': 'fr' },
  // Les deux en-têtes de la mesure (une requête « XHR » de la page) — aucun
  // cookie, aucun jeton, le User-Agent honnête.
  mondialrelay: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
};

// Rend { statut, ctype, corps, retryAfter, defi } ou { echec: 'voie'|'suivi'|'reseau'|'pause'|'budget' }.
// `fin` : l'heure (ms) à laquelle la lecture doit être finie (la borne du
// passage) ; `signal` : l'arrêt du passage (le cron qui a répondu).
export async function lireTransporteur(carrier, suivi, { cp = '', fin = null, signal = null } = {}) {
  if (!LECTURE_SERVEUR[carrier]) return { echec: 'voie' };
  const url = urlTransporteur(carrier, suivi, cp);
  if (!url) return { echec: 'suivi' };
  return unParTransporteur(carrier, async () => {
    // Juste avant la requête (après l'attente de la file) : la pause posée par
    // un autre passage de CETTE instance, la borne, l'arrêt.
    if (pauseEnCours(null, carrier)) return { echec: 'pause' };
    if (signal && signal.aborted) return { echec: 'budget' };
    const reste = Number.isFinite(fin) ? fin - Date.now() : _delaiMs;
    if (reste < Math.min(_delaiMs, 1000)) return { echec: 'budget' };
    try {
      const signaux = [AbortSignal.timeout(Math.min(_delaiMs, reste))];
      if (signal) signaux.push(signal);
      const sig = signaux.length > 1 && typeof AbortSignal.any === 'function' ? AbortSignal.any(signaux) : signaux[0];
      const r = await fetchAvecDelai(url, {
        redirect: 'error',
        signal: sig,
        headers: { 'User-Agent': UA_HONNETE, ...(ENTETES[carrier] || { Accept: 'application/json' }) },
      });
      const h = (k) => { try { return r.headers.get(k) || ''; } catch (_) { return ''; } };
      const rep = { statut: r.status, ctype: h('content-type'), corps: await corpsBorne(r, carrier === 'mondialrelay' ? CORPS_MAX_MR : CORPS_MAX), retryAfter: h('retry-after'), defi: /challenge/i.test(h('cf-mitigated')) };
      // Un REFUS se note ICI, avant que la file ne laisse partir la suivante.
      if (rep.defi || T.lireReponse(carrier, rep.statut, rep.ctype, rep.corps, { suivi, cp, voie: T.VOIE_SERVEUR[carrier] }).res === 'bloque') {
        const p = T.pauseApresRefus(_pauseInstance, carrier, { statut: rep.statut, ctype: rep.ctype, retryAfter: rep.retryAfter, maintenant: Date.now() });
        if (p) _pauseInstance = p;
      }
      return rep;
    } catch (_) { return { echec: (signal && signal.aborted) ? 'budget' : 'reseau' }; }
  });
}

// ── RANGER UN ESSAI (C1), PUIS SONNER S'IL Y A UN CHANGEMENT ─────────────────
// `lu` : le rendu d'un analyseur. Rend { res, etat, change, ecrit } (ecrit :
// true · false · null = pas su).
// (29 oct., revue n° 13) Ce qui doit sonner est écrit DANS la ligne, par le
// même comparer-et-échanger que le changement (`notif` + `notifEnAttente`, une
// chaîne que la base copie dans `meta` pour la retrouver) : un hoquet de notre
// base au moment de sonner ne consomme plus le changement, le passage suivant
// reprend la notification (`reprendreNotifs`). Un nouvel état remplace une
// notification encore en attente de l'état d'avant (elle ne vaut plus).
// (tour 2 n° 2) Après un « code postal inconnu » de Mondial Relay : reste-t-il un
// code postal PROUVÉ à essayer pour ce n° (la règle `codePostalPourMondialRelay`,
// sur la ligne à jour) ? La carte dit alors « VRM cherche », jamais un geste.
function cpEncoreAEssayer(b, k, ap) {
  if (!b || !ap || ap.essaiRes !== 'cp-inconnu') return false;
  const r = T.codePostalPourMondialRelay({ suivi: k, transp: { ...ap, cp: '' }, lignes: b.lignes.filter((l) => suiviDeLigne(l) === k), manuels: b.manuels, relaisLieux: relaisDe(b)(k), prouves: b.prouves || [], maintenant: Date.now() });
  return !!r && r.source === 'essai' && r.cp !== (ap.cpRefuse || '');
}
async function rangerEssai(b, item, lu, { source = 'serveur', statut = null, maintenant = Date.now(), silence = false, cp = '', cpSource = '', cpEssaye = '', voie = '', signal = null } = {}) {
  const id = T.cleTransp(item.carrier, item.suivi);
  let avant = null, apres = null;
  const arriveeMs = arriveeDe(b, item.suivi);
  const ecrit = await modifierCas(id, (d) => {
    // L'arrêt (le cron a déjà répondu) : plus aucune écriture (revue n° 20).
    if (signal && signal.aborted) return undefined;
    avant = d ? { ...d } : null;
    apres = T.ligneApresEssai(d, lu, { carrier: item.carrier, suivi: item.suivi, voie: voie || (source === 'serveur' ? T.VOIE_SERVEUR : T.VOIE_DE)[item.carrier], source, statut, maintenant, cp, cpSource, cpEssaye });
    if (item.carrier === 'mondialrelay') apres.cpCherche = cpEncoreAEssayer(b, normaliserSuivi(item.suivi), apres);
    if (apres.essaiRes === 'ok' && T.etatAChange(avant, apres)) {
      delete apres.notif; delete apres.notifEnAttente;
      const ch = T.changementANotifier(avant, apres, { maintenant, silence, arriveeMs });
      if (ch) { apres.notif = { ...ch, at: new Date(maintenant).toISOString() }; apres.notifEnAttente = ch.cle; }
    }
    return apres;
  });
  if (ecrit !== true || !apres) return { res: lu.res, etat: (avant && avant.etat) || null, change: false, ecrit };
  // La base du passage suit ce qui vient d'être écrit (le `besoinNavigateur`
  // final se juge sur l'état à jour, la même règle que C3).
  if (b && b.transp instanceof Map) { const t = T.ligneTranspDeMeta({ id, ...apres }); if (t) b.transp.set(t.suivi, t); }
  const change = apres.essaiRes === 'ok' && T.etatAChange(avant, apres);
  if (apres.notif && !(signal && signal.aborted)) { try { await sonnerEnAttente(b, id, apres, maintenant); } catch (_) {} }
  return { res: apres.essaiRes, etat: apres.etat || null, change, ecrit };
}
// La notification EN ATTENTE d'une ligne : envoyée (ou décidée), puis effacée
// de la ligne — sauf « pas su » (rien n'a été réservé : on la garde).
async function sonnerEnAttente(b, id, t, maintenant = Date.now()) {
  const k = t.suivi;
  const cle = t.notifEnAttente;
  let r;
  if (!notifEncoreValable(t, maintenant)) r = { envoye: false, raison: 'perimee' };
  else r = await envoyerNotifTransp(t, t.notif, { txs: txsDe(b, k), codes: b.lignes.filter((l) => suiviDeLigne(l) === k).map((l) => l.code).filter(Boolean), infos: infosDuColis(b, k) });
  if (r.raison === 'pas-su') return r;
  await modifierCas(id, (d) => {
    if (!d || d.notifEnAttente !== cle) return undefined;
    const o = { ...d }; delete o.rev; delete o.notif; delete o.notifEnAttente;
    return o;
  });
  return r;
}
// Les notifications restées en attente (un hoquet de la base au moment de
// sonner) : reprises en tête de passage, 6 au plus.
async function reprendreNotifs(b, { signal = null } = {}) {
  const ids = (b.attente || []).slice(0, NOTIFS_REPRISES_MAX);
  if (!ids.length) return 0;
  const rows = await lireTout(`app_data?id=in.(${ids.map((x) => encodeURIComponent(x)).join(',')})&select=id,data`);
  if (!Array.isArray(rows)) return 0;
  let n = 0;
  for (const row of rows) {
    if (signal && signal.aborted) break;
    const t = row && row.data;
    if (!t || !t.notifEnAttente) continue;
    try { const r = await sonnerEnAttente(b, row.id, t); if (r.envoye) n++; } catch (_) {}
  }
  return n;
}
// (29 oct., revue n° 17) Le bail : on ne lit un n° que s'il n'a pas été relu
// depuis la lecture de la base de CE passage, et qu'aucun autre passage ne le
// lit en ce moment. Rend true (à nous) · false (un autre l'a, ou l'a déjà relu).
async function prendreBail(b, it, maintenant = Date.now()) {
  const id = T.cleTransp(it.carrier, it.suivi);
  const vu = b.transp instanceof Map ? b.transp.get(it.suivi) : null;
  const r = await modifierCas(id, (d) => {
    const enVol = Date.parse(d && d.enVol || '');
    if (Number.isFinite(enVol) && maintenant - enVol < BAIL_MS) return undefined;
    if (((d && d.essai) || null) !== ((vu && vu.essai) || null)) return undefined;
    const o = d ? { ...d } : { v: 1, suivi: normaliserSuivi(it.suivi), carrier: it.carrier };
    delete o.rev;
    o.enVol = new Date(maintenant).toISOString();
    return o;
  });
  return r === true;
}
async function poserPause(rep, carrier, maintenant) {
  const r = await modifierCas(T.ID_PAUSE, (d) => T.pauseApresRefus(d, carrier, { statut: rep && rep.statut, ctype: rep && rep.ctype, retryAfter: rep && rep.retryAfter, maintenant }), 6, { owner: PROPRIETAIRE_NEUTRE });
  const p = T.pauseApresRefus(_pauseInstance, carrier, { statut: rep && rep.statut, ctype: rep && rep.ctype, retryAfter: rep && rep.retryAfter, maintenant });
  if (p) _pauseInstance = p;
  return r;
}
async function leverPause(b, carrier) {
  const li = T.pauseLevee(_pauseInstance, carrier); if (li) _pauseInstance = li;
  if (!T.enPause(b.pause, carrier) && !(b.pause[carrier] && b.pause[carrier].palier)) return;
  await modifierCas(T.ID_PAUSE, (d) => T.pauseLevee(d, carrier), 6, { owner: PROPRIETAIRE_NEUTRE });
}

// Les places de chaque transporteur : les `max` premiers de la sélection (déjà
// triée), les anciens n° (« fermeture ») bornés à `maxFermeture`.
export function placesParTransporteur(items, max, maxFermeture = MAX_FERMETURE) {
  const out = { chronopost: 0, vinted: 0, mondialrelay: 0 };
  let n = 0, f = 0;
  for (const it of items || []) {
    if (n >= max) break;
    if (it.raison === 'fermeture') { if (f >= maxFermeture) continue; f++; }
    out[it.carrier] = (out[it.carrier] || 0) + 1;
    n++;
  }
  return out;
}
// ── UN PASSAGE (C5, et le cron) ──────────────────────────────────────────────
// Rend { ok, raison?, lus: [{carrier, suivi, res, etat, change}], besoinNavigateur, pause }.
// `signal` : l'arrêt (le cron qui a déjà répondu) — plus aucune lecture, aucune
// écriture, aucune notification ne part après lui (revue n° 20).
export async function passageTransporteurs({ max = MAX_APP, budgetMs = BUDGET_APP_MS, suivi = null, force = false, cpPage = '', maintenant = null, signal = null, maxDeparts = MAX_DEPARTS_APP } = {}) {
  const t0 = Date.now();
  const fin = t0 + budgetMs;
  const b = await lireBaseTransp();
  if (!b) return { ok: false, raison: 'pas-su', lus: [], besoinNavigateur: [], pause: {} };
  const now = maintenant || Date.now();
  // Les notifications restées en attente (un hoquet de la base au moment de
  // sonner) partent d'abord (revue n° 13).
  if (!(signal && signal.aborted)) await reprendreNotifs(b, { signal });
  const items = T.suivisAInterroger({ lignes: b.lignes, transp: b.transp, manuels: b.manuels, vinted: b.vinted, envoyes: b.envoyes, relaisDe: relaisDe(b), prouves: b.prouves, maintenant: now, max: 50, parTransporteur: 50, seul: suivi, force: !!(suivi && force) });
  const lus = [];
  let nFermeture = 0;
  // (tour 2 n° 3) LES PLACES SE RÉSERVENT PAR TRANSPORTEUR, dans l'ordre de la
  // sélection (`ordreAInterroger` : le « dernier jour » d'abord, les anciens n°
  // en dernier). Avant, les trois files se disputaient un compteur commun : les
  // files rapides (Chronopost, Vinted Go) prenaient les places avec de vieux n°
  // pendant que le colis urgent de Mondial Relay attendait — lu au 6e passage.
  const places = placesParTransporteur(items, max, MAX_FERMETURE);
  const nLusC = Object.fromEntries(T.CARRIERS_SERVEUR.map((c) => [c, 0]));
  // Chaque transporteur suit SA file ; les trois se lisent en parallèle — par le
  // SERVEUR, Mondial Relay compris (voie `mr-fr-mvc`). `besoinNavigateur` ne
  // reçoit un n° que sur REFUS du transporteur (ou pendant sa pause).
  const parC = Object.fromEntries(T.CARRIERS_SERVEUR.map((c) => [c, []]));
  for (const it of items) (parC[it.carrier] || []).push(it);
  const traiterServeur = async (carrier) => {
    for (const it of parC[carrier]) {
      if (signal && signal.aborted) break;
      if (nLusC[carrier] >= (places[carrier] || 0)) break;
      // Un élément ne part que s'il reste de quoi le finir (revue n° 20).
      if (Date.now() + _delaiMs + _ecartMs + MARGE_RANGEMENT_MS > fin) break;
      if (it.raison === 'fermeture') { if (nFermeture >= MAX_FERMETURE) continue; }
      // Mondial Relay : le code postal du point relais. Sans lui, AUCUNE requête :
      // on le DIT (la carte donne le geste).
      let cp = '', cpSource = '', cpEssaye = '';
      if (carrier === 'mondialrelay') {
        const dePage = suivi && normaliserSuivi(suivi) === it.suivi && /^\d{5}$/.test(String(cpPage || '')) ? String(cpPage) : '';
        cp = it.cp || dePage;
        cpSource = it.cp ? it.cpSource : (dePage ? 'page' : '');
        if (!cp) {
          const t = b.transp.get(it.suivi);
          if (t && t.essaiRes === 'cp-inconnu') continue;
          const r = await rangerEssai(b, it, { res: 'cp-inconnu' }, { maintenant: now });
          lus.push({ carrier, suivi: it.suivi, res: 'cp-inconnu', etat: r.etat, change: false });
          continue;
        }
        // Un code postal ESSAYÉ (un essai borné, ou donné par la page : pas
        // prouvé pour CE colis), sauf si la ligne l'a déjà prouvé.
        const t = b.transp.get(it.suivi);
        if ((cpSource === 'essai' || cpSource === 'page') && !(t && t.cp === cp)) cpEssaye = cp;
      }
      if (pauseEnCours(b.pause, carrier)) continue;   // l'extension le lit à sa place (besoinNavigateur, plus bas)
      // Le bail : un autre passage le lit déjà, ou vient de le relire (revue n° 17).
      if (!(await prendreBail(b, it, Date.now()))) continue;
      nLusC[carrier]++;
      if (it.raison === 'fermeture') nFermeture++;
      const rep = await lireTransporteur(carrier, it.suivi, { cp, fin, signal });
      // Pas lu (pause posée par un autre passage, borne atteinte, arrêt) : le
      // bail tombe de lui-même (30 s), rien n'est rangé, rien ne compte.
      if (rep.echec === 'pause' || rep.echec === 'budget') { nLusC[carrier]--; if (it.raison === 'fermeture') nFermeture--; if (rep.echec === 'pause') b.pause = pauseConnue(b.pause); continue; }
      if (signal && signal.aborted) break;
      if (rep.echec) {
        const r = await rangerEssai(b, it, { res: 'passu' }, { maintenant: Date.now(), voie: T.VOIE_SERVEUR[carrier] });
        lus.push({ carrier, suivi: it.suivi, res: 'passu', etat: r.etat, change: false });
        continue;
      }
      let lu = rep.defi ? { res: 'bloque' } : T.lireReponse(carrier, rep.statut, rep.ctype, rep.corps, { suivi: it.suivi, cp, voie: T.VOIE_SERVEUR[carrier] });
      if (lu.res === 'bloque') {
        await poserPause(rep, carrier, Date.now());
        b.pause = pauseConnue(b.pause);
      } else if (lu.res === 'ok' || lu.res === 'introuvable' || lu.res === 'expire') await leverPause(b, carrier);
      // Un code postal pas encore PROUVÉ pour CE colis (essayé, donné par la page,
      // ou SAISI à la main — revue n° 7) : « pas de colis » pour ce couple ne veut
      // pas dire « n° inconnu » — on note le code postal refusé, sans compter
      // d'échec (sinon trois refus fermeraient le n° pour toujours). La règle :
      // `resultatMondialRelay` (api/_lib/transporteurs.js, la même qu'en C4).
      if (carrier === 'mondialrelay') lu = T.resultatMondialRelay(lu, { cp, cpSource, cpEssaye, transp: b.transp.get(it.suivi) });
      const r = await rangerEssai(b, it, lu, { statut: rep.statut, maintenant: Date.now(), silence: it.raison === 'fermeture', voie: T.VOIE_SERVEUR[carrier], cp: lu.res === 'ok' ? cp : '', cpSource, cpEssaye, signal });
      lus.push({ carrier, suivi: it.suivi, res: r.res, etat: r.etat, change: r.change });
    }
  };
  await Promise.all(T.CARRIERS_SERVEUR.map((c) => traiterServeur(c)));
  // (8 nov.) LES COLIS VENDUS, APRÈS les achats et avec ce qui reste du budget :
  // la preuve de départ (api/_lib/depart-colis.js). Jamais pour un n° demandé
  // seul (la page « suivi » d'un achat).
  const departs = (!suivi && maxDeparts > 0 && !(signal && signal.aborted)) ? await passageDeparts(b, { max: maxDeparts, fin, signal, maintenant: now }) : [];
  // Ce que le serveur n'a pas pu lire, pour l'extension : la règle de C3, sur la
  // base à jour de ce passage (un n° demandé seul : lui seul).
  const besoin = T.aLireParNavigateur({ lignes: b.lignes, transp: b.transp, manuels: b.manuels, vinted: b.vinted, envoyes: b.envoyes, relaisDe: relaisDe(b), prouves: b.prouves, pause: pauseConnue(b.pause), maintenant: Date.now(), seul: suivi, cpSeul: cpPage, max: MAX_C3 });
  return { ok: true, lus, departs, besoinNavigateur: besoin, pause: T.pausePublique(pauseConnue(b.pause)), arrete: !!(signal && signal.aborted) };
}

// ── (8 nov.) LES COLIS VENDUS : LA PREUVE DE DÉPART ─────────────────────────
// Julien : « tu as le numéro de suivi donc tu peux très bien regarder le statut
// du colis et voir qu'il a été expédié ». La RÈGLE vit dans api/_lib/depart-colis.js.
// Les MÊMES garde-fous que les achats : la même file par transporteur (1,5 s
// d'écart, le User-Agent honnête), la même pause sur 403/429/défi, la même borne
// de temps. Ce qui CHANGE, exprès :
//   · la ligne est `depart_{transporteur}_{n°}` — JAMAIS `transp_` : aucun
//     lecteur de « à retirer », du widget, du rappel ni des notifications ne la
//     lit ; aucune notification ne part d'ici ;
//   · un n° d'ACHAT (ligne `transp_` déjà là, e-mail entrant, suivi saisi, suivi
//     Vinted d'un achat) n'est jamais lu comme départ (ambigu) ;
//   · (11 nov.) une fois la prise en charge prouvée, le colis reste lu toutes
//     les 6 h jusqu'à la fin (livré, retiré, rendu) — après les colis pas encore
//     pris en charge : ce que Ventes affiche et compare (api/_lib/suivi-commandes.js).
export const REQ_LABELS_DEPART = 'app_data?id=like.harvest_*_label_*&meta->>tx=not.is.null&select=id,tx:meta->>tx,cap:meta->>capturedAt';
export const MAX_DEPARTS_APP = 3;
export const MAX_DEPARTS_CRON = 6;
// ── (16 déc., vestiaire-suivi) LE N° DE SUIVI D'UNE VENTE VESTIAIRE LU SUR SON BORDEREAU ──
// Julien : « le bordereau a bien été capté […] mais ça n'a pas dû prendre en compte le numéro de suivi ». Le n° vient de
// la frise (`shipmentDetails.trackingNumber`) ; quand elle ne l'a pas donné, le PDF rangé de CETTE vente
// (`vc_label_{productId}`, relié par l'identifiant de l'article, §5) le porte. La règle des étiquettes Vinted
// (`transporteurDuPdf` : UN transporteur nommé, UN n° de SA forme propre ; sinon rien). Une vente « à envoyer »
// (`aExpedierVc`), avec bordereau, sans n° ; UNE par passage ; la décision est notée (`vc_etiquette_lue_{pid}`, liée à
// l'heure du bordereau) : un même PDF n'est jamais relu. Le n° n'est écrit que s'il manque encore (comparer-échanger) ;
// un n° rangé n'est jamais remplacé. Lecture ratée ⇒ rien d'écrit, relu au passage suivant.
export const PREFIXE_ETIQUETTE_VC_LUE = 'vc_etiquette_lue_';
async function lireEtiquetteVc(pid) {
  const rows = await lireTout(`app_data?id=eq.vc_label_${pid}&select=pdf:data->>b64`);
  if (!Array.isArray(rows)) return null;
  return rows[0] && typeof rows[0].pdf === 'string' ? rows[0].pdf : '';
}
export async function completerSuiviVcParEtiquette(vcVentes) {
  const ventes = vcVentes && typeof vcVentes === 'object' ? vcVentes : {};
  const cands = Object.entries(ventes).filter(([id, v]) => v && typeof v === 'object' && /^\d{3,15}$/.test(id) && !normaliserSuivi(v.suivi)
    && v.bordereau && v.bordereau.id === 'vc_label_' + id && aExpedierVcRegle(v));
  if (!cands.length) return ventes;
  const notes = await lireTout(`app_data?id=in.(${cands.slice(0, 50).map(([id]) => PREFIXE_ETIQUETTE_VC_LUE + id).join(',')})&select=id,bord:data->>bord`);
  if (!Array.isArray(notes)) return ventes;
  const dejaLu = new Map(notes.map((n) => [String(n.id).slice(PREFIXE_ETIQUETTE_VC_LUE.length), String(n.bord || '')]));
  const c = cands.find(([id, v]) => dejaLu.get(id) !== String(v.bordereau.at || ''));
  if (!c) return ventes;
  const [pid, v] = c;
  const b64 = _lirePdfBanc && _lirePdfBanc.lire ? await _lirePdfBanc.lire('vc_label_' + pid) : await lireEtiquetteVc(pid);
  if (b64 == null) return ventes;
  let dec = { etat: 'illisible', t: '', s: '' };
  if (b64) {
    try {
      const P = await import('./transporteur-pdf.js');
      dec = _lirePdfBanc && _lirePdfBanc.texte ? P.decisionTexteBordereau(await _lirePdfBanc.texte(b64)) : await P.transporteurDuPdf(b64);
    } catch (_) { dec = { etat: 'illisible', t: '', s: '' }; }
  }
  const s = dec.etat === 'ok' && dec.s ? normaliserSuivi(dec.s) : '';
  let ecrit = null;
  if (s) {
    const nom = { chronopost: 'Chronopost', shop2shop: 'Chronopost', colissimo: 'Colissimo', mondialrelay: 'Mondial Relay', vinted: 'Vinted Go' }[dec.t] || '';
    let apres = null;
    ecrit = await modifierCas('vc_ventes', (d) => {
      const vv = d && d.ventes && typeof d.ventes === 'object' ? d.ventes : null;
      const x = vv && vv[pid];
      if (!x || typeof x !== 'object' || normaliserSuivi(x.suivi)) return undefined;
      apres = { ...x, suivi: s, suiviDe: 'etiquette', ...(x.transporteur ? {} : nom ? { transporteur: nom } : {}) };
      const { rev: _r, ...reste } = d;
      return { ...reste, ventes: { ...vv, [pid]: apres } };
    });
    if (ecrit === null) return ventes;   // base injoignable : rien noté, relu au passage suivant
    if (ecrit === true && apres) ventes[pid] = apres;
  }
  await modifierCas(PREFIXE_ETIQUETTE_VC_LUE + pid, () => ({ v: 1, bord: String(v.bordereau.at || ''), etat: dec.etat, t: dec.t || '', s, at: new Date().toISOString() }));
  return { ...ventes };
}
async function lireBaseDeparts() {
  // (15 nov., lot retours-suivi) + les bordereaux de RETOUR de ses achats (le colis qu'il renvoie).
  const [rows, vc, bordsLus, retours, relus] = await Promise.all([
    lireTout(`app_data?id=like.depart_*&select=${D.SELECT_DEPART_META}`),
    lireTout('app_data?id=eq.vc_ventes&select=ventes:data->ventes'),
    // (16 nov.) + le transporteur NOMMÉ par l'e-mail ou l'étiquette (Mondial Relay ne se reconnaît pas à son n°).
    // (30 nov., « ventes à imprimer juste ») + le n° lu sur SON étiquette (`suiviPdf`) : l'e-mail n'en porte souvent aucun.
    // (4 déc.) + `id` : en SQL LIKE le `_` vaut n'importe quel caractère, `email_bord_*` attrape AUSSI `email_bordretour_*`
    // (relu juste en dessous comme retour) : le même n° sous deux clés devenait « ambigu », le retour n'était jamais lu.
    lireTout(`app_data?id=like.${prefixeLike('email_bord_')}&select=id,suivi:meta->>suivi,suiviPdf:meta->>suiviPdf,transaction:meta->>transaction,receivedAt:meta->>receivedAt,transporteur:meta->>transporteur,transporteurPdf:meta->>transporteurPdf`),
    lireTout('app_data?id=like.email_bordretour_*&select=suivi:meta->>suivi,transaction:meta->>transaction,receivedAt:meta->>receivedAt,transporteurPdf:meta->>transporteurPdf'),
    lireTout(REQ_RELUS),
  ]);
  if (![rows, vc, bordsLus, retours, relus].every(Array.isArray)) return null;
  // (30 nov.) Les étiquettes captées par l'extension (id, n° de transaction, date ; jamais le PDF) : une étiquette
  // relue SANS e-mail devient le sortant de SA transaction. Lecture ratée ⇒ aucune de ces ventes ajoutée (rien d'autre ne change).
  let labels = null;
  try { const l = await lireTout(REQ_LABELS_DEPART); labels = Array.isArray(l) ? l : null; } catch (_) { labels = null; }
  // Un bordereau de RETOUR n'est pas un bordereau de vente : il reste lu (une fois) par `retours`.
  const bords = avecRelus(bordsLus.filter((b) => !String((b && b.id) || '').startsWith('email_bordretour_')), relus);
  const departs = D.departsParSuivi(rows) || new Map();
  let vcVentes = vc[0] && vc[0].ventes && typeof vc[0].ventes === 'object' ? vc[0].ventes : {};
  // (16 déc., vestiaire-suivi) le n° d'une vente à envoyer lu sur SON bordereau quand la frise ne l'a pas donné.
  try { vcVentes = await completerSuiviVcParEtiquette(vcVentes); } catch (_) {}
  const relue = ligneRelueDe(relus);
  return { departs, sortants: D.sortantsDuVendeur({ vcVentes, bords, retours, etiquettes: relue ? relue.pdf : null, labels }) };
}
// Les n° ENTRANTS connus de ce passage (ses achats) : jamais lus comme départ.
export function entrantsDe(b) {
  const out = new Set();
  if (!b) return out;
  const env = new Set((b.envoyes || []).map(normaliserSuivi).filter(Boolean));
  for (const k of (b.transp instanceof Map ? b.transp.keys() : [])) out.add(k);
  for (const m of b.manuels || []) { const k = normaliserSuivi(m && m.suivi); if (k) out.add(k); }
  for (const v of b.vinted || []) { const k = normaliserSuivi(v && v.suivi); if (k) out.add(k); }
  for (const l of b.lignes || []) {
    const k = suiviDeLigne(l); if (!k) continue;
    const st = l.status != null ? l.status : l.s;
    if (T.sensDeLigne(l, env) === 'entrant' || (st === 'available' && !env.has(k))) out.add(k);
  }
  return out;
}
async function prendreBailDepart(id, it, vu, maintenant = Date.now()) {
  const r = await modifierCas(id, (d) => {
    const enVol = Date.parse(d && d.enVol || '');
    if (Number.isFinite(enVol) && maintenant - enVol < BAIL_MS) return undefined;
    if (((d && d.essai) || null) !== ((vu && vu.essai) || null)) return undefined;
    const o = d ? { ...d } : { v: 1, sens: 'sortant', suivi: normaliserSuivi(it.suivi), carrier: it.carrier };
    delete o.rev;
    o.enVol = new Date(maintenant).toISOString();
    return o;
  });
  return r === true;
}
// (16 nov., lot transporteurs-suivi) MONDIAL RELAY : le code postal du point est LU SUR SON
// ÉTIQUETTE (le PDF du bordereau de CETTE transaction, un PDF par requête, une fois par n°), jamais
// deviné ; seuls les codes postaux sont gardés (`cpsPdf`), jamais le texte (il porte l'adresse de
// l'acheteur). Chacun n'est gardé comme PROUVÉ (`cp`) que si Mondial Relay renvoie l'ÉCHO de ce n° à ce
// code postal ; refusé, il est noté (`cpsRefuses`) et jamais réessayé. Plus rien à essayer ⇒ aucune
// requête (`D.mrSansCodePostal`).
// `lirePdf(id)` : le PDF base64 d'une ligne (rendu `null` si la lecture rate, '' s'il n'y en a pas) ;
// `texteDuPdf` : l'extraction du texte (les bancs servent les leurs).
export async function lireCpsEtiquette(cle, { lirePdf = lirePdfLigne, texte = null, idPdf = null } = {}) {
  const id = D.idPdfDe({ cle, idPdf });
  if (!id) return { lu: true, cps: [] };
  const b64 = await lirePdf(id);
  if (b64 == null) return { lu: false, cps: [] };          // pas su : relu au passage suivant
  if (!b64) return { lu: true, cps: [] };                   // aucun PDF (retiré, jamais reçu)
  let t = null;
  try { const f = texte || (await import('./texte-pdf.js')).texteDuPdf; t = await f(b64); } catch (_) { t = null; }
  return { lu: true, cps: t == null ? [] : D.cpsDeLEtiquette(t) };
}
// (4 déc.) Les codes postaux de l'ACHETEUR d'une vente : l'adresse de l'e-mail de vente (`email_sale_tx{tx}`), puis celle
// de la facture (`email_invoice_tx{tx}`), par SON n° de transaction (une identité, §5). Projetées (`meta`), jamais `data`.
// Rend { lu: false } si NOTRE base ne répond pas (rien n'est écrit), sinon { lu: true, cps }.
export async function lireCpsAcheteur(tx) {
  const t = String(tx || '');
  if (!/^\d{3,20}$/.test(t)) return { lu: true, cps: [] };
  const rows = await lireTout(`app_data?id=in.(email_sale_tx${t},email_invoice_tx${t})&select=id,adresse:meta->>adresse,facture:meta->>buyerAddress`);
  if (!Array.isArray(rows)) return { lu: false, cps: [] };
  const ordre = (r) => (String(r && r.id).startsWith('email_sale_') ? 0 : 1);
  const cps = [...rows].sort((x, y) => ordre(x) - ordre(y)).map((r) => D.cpDeLAdresse((r && (r.adresse || r.facture)) || '')).filter(Boolean);
  return { lu: true, cps: D.listeCp(cps) };
}
async function lirePdfLigne(id) {
  const rows = await lireTout(`app_data?id=eq.${encodeURIComponent(id)}&select=pdf:data->>pdfB64`);
  if (!Array.isArray(rows)) return null;
  return rows[0] && typeof rows[0].pdf === 'string' ? rows[0].pdf : '';
}
let _lirePdfBanc = null;
// Les bancs servent le PDF et son texte (jamais la production : rien ne l'appelle ici).
export function _pdfPourBanc(o) { _lirePdfBanc = o && (typeof o.lire === 'function' || typeof o.texte === 'function') ? o : null; }
export async function passageDeparts(b, { max = MAX_DEPARTS_APP, fin = Date.now() + BUDGET_APP_MS, signal = null, maintenant = Date.now() } = {}) {
  const lus = [];
  const bd = await lireBaseDeparts();
  if (!bd) return lus;   // pas su ⇒ aucune lecture chez un transporteur
  const items = D.departsAInterroger({ sortants: bd.sortants, departs: bd.departs, entrants: entrantsDe(b), maintenant, max, parTransporteur: max });
  for (const it of items) {
    if (signal && signal.aborted) break;
    if (Date.now() + _delaiMs + _ecartMs + MARGE_RANGEMENT_MS > fin) break;
    if (pauseEnCours(b && b.pause, it.carrier)) continue;
    const id = D.cleDepart(it.carrier, it.suivi);
    let vu = bd.departs.get(it.suivi) || null;
    // Mondial Relay : le code postal à essayer (prouvé, sinon lu sur l'étiquette).
    let cp = '';
    if (it.carrier === 'mondialrelay') {
      // (1er déc.) Une étiquette lue par une règle plus ancienne (codes postaux hors de France ignorés) se relit UNE fois.
      if (!(vu && vu.cp) && !D.cpsAJour(vu)) {
        const e = await lireCpsEtiquette(it.cle, _lirePdfBanc ? { lirePdf: _lirePdfBanc.lire || lirePdfLigne, texte: _lirePdfBanc.texte || null, idPdf: it.idPdf || null } : { idPdf: it.idPdf || null });
        if (!e.lu) continue;
        let apresPdf = null;
        const w = await modifierCas(id, (d) => {
          if (signal && signal.aborted) return undefined;
          const o = d ? { ...d } : { v: 1, sens: 'sortant', suivi: normaliserSuivi(it.suivi), carrier: 'mondialrelay' };
          delete o.rev; delete o.enVol;
          o.cpsPdf = D.listeCp(e.cps).join(','); o.cpsLu = new Date().toISOString(); o.cpsV = D.CPS_REGLE_V;
          apresPdf = o; return o;
        });
        if (w !== true || !apresPdf) continue;
        vu = D.departDeMeta({ id, ...apresPdf }) || vu;
      }
      // (4 déc.) Le code postal de l'ACHETEUR (l'adresse de l'e-mail de vente, sinon de la facture, de CETTE transaction) :
      // c'est celui que la route de Mondial Relay accepte. Cherché dans NOTRE base (jamais chez Mondial Relay), relu toutes
      // les 12 h tant qu'aucun code n'est prouvé : seuls les codes sont gardés, jamais l'adresse.
      if (D.achARelire(vu, maintenant)) {
        const tx = D.txVenteDuSortant(it.cle);
        const a = tx ? await lireCpsAcheteur(tx) : { lu: true, cps: [] };
        if (!a.lu) continue;
        let apresAch = null;
        const w = await modifierCas(id, (d) => {
          if (signal && signal.aborted) return undefined;
          const o = d ? { ...d } : { v: 1, sens: 'sortant', suivi: normaliserSuivi(it.suivi), carrier: 'mondialrelay' };
          delete o.rev; delete o.enVol;
          o.cpsAch = D.listeCp([...D.listeCp(o.cpsAch), ...a.cps]).join(','); o.achLu = new Date().toISOString();
          apresAch = o; return o;
        });
        if (w !== true || !apresAch) continue;
        vu = D.departDeMeta({ id, ...apresAch }) || vu;
      }
      const c = D.cpDepartMr(vu);
      if (!c) {
        // Rien à essayer : AUCUNE requête ; la ligne le dit une fois (Ventes : « code postal pas sur l'étiquette »).
        if (!(vu && vu.essaiRes === 'cp-inconnu')) {
          await modifierCas(id, (d) => (signal && signal.aborted ? undefined : D.ligneDepartApresEssai(d, { res: 'cp-inconnu' }, { carrier: it.carrier, suivi: it.suivi, maintenant: Date.now() })));
          lus.push({ carrier: it.carrier, suivi: it.suivi, res: 'cp-inconnu', prisEnCharge: false, change: false });
        }
        continue;
      }
      cp = c.cp;
    }
    if (!(await prendreBailDepart(id, it, vu, Date.now()))) continue;
    const rep = await lireTransporteur(it.carrier, it.suivi, { cp, fin, signal });
    if (rep.echec === 'pause' || rep.echec === 'budget') continue;
    if (signal && signal.aborted) break;
    let lu;
    if (rep.echec) lu = { res: 'passu' };
    else {
      lu = rep.defi ? { res: 'bloque' } : T.lireReponse(it.carrier, rep.statut, rep.ctype, rep.corps, { suivi: it.suivi, cp, voie: T.VOIE_SERVEUR[it.carrier] });
      if (lu.res === 'bloque') { await poserPause(rep, it.carrier, Date.now()); if (b) b.pause = pauseConnue(b.pause); }
      else if (lu.res === 'ok' || lu.res === 'introuvable' || lu.res === 'expire') { if (b) await leverPause(b, it.carrier); }
      // Un code postal de l'étiquette pas encore PROUVÉ : « pas de colis » (ou un écho autre) ne dit rien du
      // n° — c'est CE code postal qui est refusé (la règle des achats, `resultatMondialRelay`).
      if (it.carrier === 'mondialrelay') lu = T.resultatMondialRelay(lu, { cp, cpSource: vu && vu.cp === cp ? 'lu' : 'essai', cpEssaye: vu && vu.cp === cp ? '' : cp, transp: vu && vu.cp ? { cp: vu.cp } : null });
    }
    let apres = null;
    const ecrit = await modifierCas(id, (d) => {
      if (signal && signal.aborted) return undefined;
      apres = D.ligneDepartApresEssai(d, lu, { carrier: it.carrier, suivi: it.suivi, maintenant: Date.now(), cp: lu.res === 'ok' ? cp : '' });
      return apres;
    });
    // (11 nov.) `change` : l'état lu a bougé (en transit → livré…) — l'app relit les départs.
    const avant = bd.departs.get(it.suivi);
    lus.push({ carrier: it.carrier, suivi: it.suivi, res: lu.res, prisEnCharge: !!(ecrit === true && apres && apres.priseAt), change: !!(ecrit === true && apres && apres.etat && (!avant || avant.etat !== apres.etat || (avant.derAt || null) !== (apres.derAt || null))) });
  }
  return lus;
}

// ── C3 : CE QUE L'EXTENSION DOIT LIRE DEPUIS LE NAVIGATEUR ──────────────────
// SEULEMENT ce que le serveur n'a pas pu lire : un n° refusé (`bloque`), ou un
// transporteur en pause — Mondial Relay compris (avec son code postal, voie
// `VOIE_DE`, `mr-fr-mvc` : la même route, lue depuis le navigateur). 6 au plus.
export async function transpALire({ maintenant = null } = {}) {
  const b = await lireBaseTransp();
  if (!b) return null;
  const now = maintenant || Date.now();
  const items = T.aLireParNavigateur({ lignes: b.lignes, transp: b.transp, manuels: b.manuels, vinted: b.vinted, envoyes: b.envoyes, relaisDe: relaisDe(b), prouves: b.prouves, pause: b.pause, maintenant: now, max: MAX_C3 });
  return { v: 1, items, pause: T.pausePublique(b.pause) };
}

// ── C4 : LA RÉPONSE BRUTE RELAYÉE PAR L'EXTENSION ───────────────────────────
// Le corps est JUGÉ ici (la même fonction que nos propres lectures) ; il n'est
// jamais une adresse à suivre. Rend { status, corps }.
// (tour 2 n° 11) La borne d'ENVOI suit la plus grande lecture permise : un
// fragment Mondial Relay se lit sur 192 Ko (`CORPS_MAX_MR`), comme le serveur —
// avant, la route refusait (413) au-delà de 80 Ko et le corps renvoyé tronqué
// finissait en « forme » : un colis retiré restait « à retirer ». Le corps est
// ensuite borné PAR TRANSPORTEUR (`corpsMaxDe`).
export const ENVOI_MAX = CORPS_MAX_MR + 64 * 1024;
export const corpsMaxDe = (carrier) => (carrier === 'mondialrelay' ? CORPS_MAX_MR : CORPS_MAX);
export async function appliquerReponseBrute(body, { maintenant = null } = {}) {
  const x = body && typeof body === 'object' ? body : null;
  if (!x || x.v !== 1) return { status: 400, corps: { error: 'forme' } };
  const carrier = String(x.carrier || '');
  if (!T.CARRIERS_LUS.includes(carrier)) return { status: 400, corps: { error: 'forme' } };
  const suivi = normaliserSuivi(x.suivi);
  if (!T.FORME_SUIVI[carrier].test(suivi)) return { status: 400, corps: { error: 'suivi' } };
  if (T.VOIES[String(x.voie || '')] !== carrier) return { status: 400, corps: { error: 'voie' } };
  if (typeof x.corps !== 'string') return { status: 400, corps: { error: 'forme' } };
  if (Buffer.byteLength(x.corps, 'utf8') > corpsMaxDe(carrier)) return { status: 413, corps: { error: 'trop-gros' } };
  const statut = Number(x.statut);
  if (!Number.isInteger(statut) || statut < 0 || statut > 999) return { status: 400, corps: { error: 'forme' } };
  const ctype = typeof x.ctype === 'string' ? x.ctype.slice(0, 200) : '';
  const source = x.source === 'page' ? 'page' : 'extension';
  const cp = carrier === 'mondialrelay' ? String(x.cp == null ? '' : x.cp) : '';
  if (carrier === 'mondialrelay' && !/^\d{5}$/.test(cp)) return { status: 400, corps: { error: 'forme' } };
  const b = await lireBaseTransp();
  if (!b) return { status: 503, corps: { error: 'pas-su' } };
  if (!estAchatDuVendeur(b, carrier, suivi)) return { status: 409, corps: { error: 'inconnu' } };
  const t = b.transp.get(suivi) || null;
  // (29 oct., revue n° 19) La lecture est DATÉE par son `at` (quand le
  // navigateur l'a lue), borné : plus vieille que 30 min, ou que la dernière
  // lecture de la ligne ⇒ elle ne change rien (un colis retiré redevenait « à
  // retirer » sur une réponse lue avant le retrait). Sans `at` : maintenant.
  const ici = maintenant || Date.now();
  const atMs = Date.parse(String(x.at || ''));
  const now = Number.isFinite(atMs) ? Math.min(atMs, ici) : ici;
  if (ici - now > C4_AGE_MAX_MS) return { status: 409, corps: { error: 'perime' } };
  const luMs = Date.parse(String((t && t.lu) || ''));
  if (Number.isFinite(luMs) && now < luMs) return { status: 409, corps: { error: 'perime' } };
  // (29 oct., revue n° 18) Un ANCIEN n° jamais fermé (« fermeture ») se lit
  // UNE fois, SANS notification — par l'extension comme par le serveur : la
  // même règle (`suivisAInterroger`), jugée sur ce n° seul.
  const silence = raisonDu(b, carrier, suivi, ici) === 'fermeture';
  const voie = String(x.voie);
  // La voie relayée choisit l'analyseur : `mr-fr-mvc` (la route `_mvc`, écho
  // exigé) ou `mr-be` (l'API .be) — la même fonction que nos propres lectures.
  let lu = T.lireReponse(carrier, statut, ctype, x.corps, { suivi, cp, voie });
  let cpSource = '', cpEssaye = '';
  if (carrier === 'mondialrelay') {
    const connu = T.codePostalPourMondialRelay({ suivi, transp: t, lignes: b.lignes.filter((l) => suiviDeLigne(l) === suivi), manuels: b.manuels, relaisLieux: relaisDe(b)(suivi), prouves: [], maintenant: now, essai: false });
    if (connu && connu.cp === cp) cpSource = connu.source;
    else { cpSource = 'essai'; cpEssaye = cp; }
    // Pas encore prouvé pour CE colis : « pas de colis » ne veut pas dire « n°
    // inconnu » (la règle du serveur, `resultatMondialRelay`, revue n° 7).
    lu = T.resultatMondialRelay(lu, { cp, cpSource, cpEssaye, transp: t });
  }
  const r = await rangerEssai(b, { carrier, suivi }, lu, { source, statut, maintenant: now, silence, cp: lu.res === 'ok' ? cp : '', cpSource, cpEssaye, voie });
  if (r.ecrit === null) return { status: 503, corps: { error: 'pas-su' } };
  return { status: 200, corps: { ok: true, res: r.res, etat: r.etat, change: r.change } };
}
