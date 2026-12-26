// ═══════════════════════════════════════════════════════════════════════════
// « ERREURS DU JOUR » — LE PROPRIÉTAIRE VOIT CHAQUE MATIN LES VRAIES ERREURS DES CLIENTS (24 déc., propositions 49 et 50)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (« balance les 50 ») : pendant la semaine du lancement, voir chaque matin les erreurs des nouveaux clients.
// AUCUNE collecte neuve : quatre sources déjà rangées, réunies ici et regroupées par CAUSE.
//   · `app`      — les plantages de l'app (`plantage_*`, src/plantages.js, au nom du vendeur, message nettoyé) ;
//                  la cause = `cleType` de la veille (api/_lib/veille-plantages.js), le bruit écarté par SA règle ;
//   · `ext`      — les pannes que l'extension signale (`vrm_ext_pannes`, migration 070, empreinte de vendeur) ;
//                  la cause = fonction · type · champ (toutes versions réunies, les versions dites) ;
//   · `lecture`  — l'autodiagnostic de l'extension (`pl` des lignes `ext_appareil_*`, 5.613 `autodiag`) : une lecture
//                  essentielle ratée 3 fois en 24 h ; la cause = clé · code · chemin ;
//   · `demandes` — « Écrire à VRM » (`demande_aide_*`, sceau vérifié par listerDemandesAide) : les demandes reçues.
// Plus le compteur d'e-mails du jour face au plafond Brevo de 300 (prop. 49) : la ligne neutre `vrm_emails_jour`
// (api/_lib/bilan-mois.js) — ce que le passage du matin a envoyé ou réservé. Ce que VRM ne compte PAS y est NOMMÉ.
//
// UNE CAUSE = UNE CARTE : le nombre de vendeurs touchés sur 24 h, les fois, la PREMIÈRE fois (sur 7 jours : « nouveau »
// se voit) et la DERNIÈRE ; le geste suggéré (un code, dit par l'app dans la langue du propriétaire).
// AUCUNE DONNÉE PERSONNELLE : des messages déjà nettoyés (repassés par `nettoyer`), des noms d'écran, des versions, des
// chemins techniques ; un vendeur n'est qu'un IDENTIFIANT court (`#a1b2c3`, les 6 premiers signes de SON empreinte HMAC
// `empreinteVendeur` — la même pour les quatre sources, jamais réversible, jamais son e-mail ni son UUID).
// TROIS ÉTATS (§5) : chaque source `null` = « pas su » (sa raison), jamais 0 ; une source lue vide = rien.
// QUI : le PROPRIÉTAIRE de l'installation seul (`proprietaireInstallation`, la porte de l'Administration) — tout autre
// compte : 403 et RIEN n'est lu. Route : `/api/compte?mode=pilotage&quoi=erreurs-jour` (aucune 13e fonction).
// LE MATIN : `passageErreursDuMatin`, dans le passage du matin d'api/ship-reminders.js (aucun nouveau `moment`) — UNE
// notification au propriétaire par jour de Paris, mémo écrit AVANT d'envoyer ; les 7 premiers matins toujours (la semaine
// du lancement), ensuite seulement s'il y a quelque chose à dire.
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { ordreStable, finALaFrontiere } from './ordre-stable.js';
import { proprietaireInstallation } from './signalement.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { estBruit, cleType, nomEcran, nomAppareil } from './veille-plantages.js';
import { lirePlantagesLignes } from './plantages-comptes.js';
import { lirePannesLignes7j, empreinteVendeur } from './pilotage-extension.js';
import { listerDemandesAide } from './demande-aide.js';
import { ID_EMAILS_JOUR, PLAFOND_JOUR_DEFAUT } from './bilan-mois.js';
import { dateParis } from './semaine-paris.js';
import { nettoyer } from '../../src/plantages.js';
import { prefixeLike } from '../../src/motifLike.js';

export const FENETRE_MS = 24 * 3600e3;          // « du jour » : les dernières 24 h
export const HISTOIRE_MS = 7 * 864e5;           // la première fois se cherche sur 7 jours
export const CAUSES_MAX = 40;
export const IDS_MAX = 5;                        // identifiants montrés par cause
export const ID_MEMO_ERREURS_MATIN = 'erreurs_du_jour_memo';
export const MATINS_TOUJOURS = 7;                // la semaine du lancement : un résumé chaque matin, même vide
export const SEUIL_EMAILS_ALERTE = 0.8;          // 240 / 300 : le matin le dit même après la première semaine
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const str = (v, n) => String(v == null ? '' : v).slice(0, n);
const iso = (t) => new Date(t).toISOString();
const ms = (v) => { const n = typeof v === 'string' && !/^\d+$/.test(v) ? Date.parse(v) : Number(v); return Number.isFinite(n) && n > 0 ? n : null; };

// L'identifiant montré d'un vendeur : 6 signes de son empreinte. `id` déjà une empreinte (32 hex) ⇒ ses 6 premiers.
export function idCourt(brut, env = process.env) {
  const s = String(brut || '').toLowerCase();
  if (/^[0-9a-f]{32}$/.test(s)) return s.slice(0, 6);
  if (!UUID.test(s)) return '';
  const e = empreinteVendeur(s, env);
  return e ? e.slice(0, 6) : '';
}

// ── LE GESTE SUGGÉRÉ (un code ; le texte est dans l'app, `edj.g.*`) ──
export function gesteDe(c) {
  if (c.source === 'app') return c.bloque > 0 ? 'ouverture' : 'ecran';
  if (c.source === 'demandes') return 'repondre';
  if (c.source === 'lecture') return /^(401|403)$/.test(String(c.code)) ? 'session' : /^(429)$/.test(String(c.code)) ? 'rythme' : 'lecture';
  if (c.source === 'ext') {
    if (['forme-changee', 'champ-manquant', 'selecteur-absent'].includes(c.type)) return 'siteChange';
    if (['statut-http', 'refus'].includes(c.type)) return 'refus';
    if (c.type === 'delai') return 'lenteur';
    return 'extBug';
  }
  return 'regarder';
}

// Une cause en cours d'assemblage ⇒ ce qui sort (bornée, sans Set).
function sortir(c) {
  const out = {
    source: c.source, cle: str(c.cle, 160), titre: str(c.titre, 200),
    vendeurs: c.vendeurs24.size, fois: c.fois24, premier: iso(c.premier), dernier: iso(c.dernier),
    nouveau: c.premier >= c.depuis24, ids: [...c.vendeurs24].filter(Boolean).sort().slice(0, IDS_MAX),
    details: Object.fromEntries(Object.entries(c.details || {}).map(([k, v]) => [k, v instanceof Set ? [...v].slice(0, 3).map((x) => str(x, 60)) : (typeof v === 'number' ? v : str(v, 80))])),
  };
  for (const k of ['type', 'code', 'bloque']) if (c[k] != null) out[k] = typeof c[k] === 'number' ? c[k] : str(c[k], 40);
  out.geste = gesteDe(c);
  return out;
}
function nouvelle(source, cle, titre, t, depuis24, extra = {}) {
  return { source, cle, titre, vendeurs24: new Set(), fois24: 0, premier: t, dernier: t, depuis24, details: {}, ...extra };
}

// ── LES PLANTAGES DE L'APP ──
// `lignes` : projetées (owner, message, ecran, origine, navigateur, version, n, at). Le propriétaire et le neutre écartés.
export function causesApp(lignes, { maintenant = Date.now(), proprio = '', idDe = idCourt } = {}) {
  if (!Array.isArray(lignes)) return null;
  const depuis24 = maintenant - FENETRE_MS, depuis7 = maintenant - HISTOIRE_MS;
  const moi = String(proprio || '').toLowerCase();
  const m = new Map();
  for (const l of lignes) {
    if (!l || estBruit(l)) continue;
    const owner = String(l.owner || '').toLowerCase();
    if (!owner || owner === PROPRIETAIRE_NEUTRE || (moi && owner === moi)) continue;
    const t = Date.parse(l.at || '') || 0;
    if (!t || t < depuis7 || t > maintenant + 3600e3) continue;
    const cle = 'app:' + cleType(l.message);
    let c = m.get(cle);
    if (!c) { c = nouvelle('app', cle, nettoyer(l.message).slice(0, 200), t, depuis24, { bloque: 0 }); c.details = { ecrans: new Set(), appareils: new Set(), versions: new Set() }; m.set(cle, c); }
    c.premier = Math.min(c.premier, t); c.dernier = Math.max(c.dernier, t);
    if (t >= depuis24) {
      c.vendeurs24.add(idDe(owner) || '?');
      c.fois24 += Math.max(1, Math.min(1000, Number(l.n) || 1));
      if (l.origine === 'demarrage') c.bloque += 1;
      const e = nomEcran(l.ecran); if (e) c.details.ecrans.add(e);
      const a = nomAppareil(l.navigateur); if (a) c.details.appareils.add(a);
      const v = str(l.version, 30).replace(/[^\w.+-]/g, ''); if (v) c.details.versions.add(v);
    }
  }
  return [...m.values()].filter((c) => c.dernier >= depuis24 && c.fois24 > 0).map(sortir);
}

// ── LES PANNES DE L'EXTENSION (070) ──
export function causesExt(lignes, { maintenant = Date.now() } = {}) {
  if (!Array.isArray(lignes)) return null;
  const depuis24 = maintenant - FENETRE_MS, depuis7 = maintenant - HISTOIRE_MS;
  const m = new Map();
  for (const x of lignes) {
    const t = Date.parse(String((x && x.heure) || ''));
    if (!Number.isFinite(t) || t < depuis7 - 3600e3 || !x.vendeur) continue;
    const cle = ['ext', x.fonction, x.type, x.champ || ''].join(':');
    let c = m.get(cle);
    if (!c) { c = nouvelle('ext', cle, [x.fonction, x.champ].filter(Boolean).join(' · '), t, depuis24, { type: x.type }); c.details = { fonction: str(x.fonction, 32), champ: str(x.champ, 60), versions: new Set() }; m.set(cle, c); }
    c.premier = Math.min(c.premier, t); c.dernier = Math.max(c.dernier, t);
    // Une ligne de 070 est une HEURE : elle compte dans le jour si son heure commence dans les 24 h.
    if (t > depuis24 - 3600e3) {
      c.vendeurs24.add(idCourt(x.vendeur) || '?');
      c.fois24 += Math.max(0, Math.min(1000, Number(x.n) || 0));
      if (x.version) c.details.versions.add(String(x.version));
    }
  }
  return [...m.values()].filter((c) => c.vendeurs24.size > 0).map(sortir);
}

// ── L'AUTODIAGNOSTIC (lectures essentielles en panne répétée) ──
// `rows` : { owner, pl } des lignes `ext_appareil_*`. Chaque entrée de `pl` porte SA dernière fois (`at`) et `n`.
export function causesLecture(rows, { maintenant = Date.now(), proprio = '', idDe = idCourt } = {}) {
  if (!Array.isArray(rows)) return null;
  const depuis24 = maintenant - FENETRE_MS, depuis7 = maintenant - HISTOIRE_MS;
  const moi = String(proprio || '').toLowerCase();
  const m = new Map();
  for (const r of rows) {
    const owner = String((r && r.owner) || '').toLowerCase();
    if (!owner || owner === PROPRIETAIRE_NEUTRE || (moi && owner === moi) || !Array.isArray(r.pl)) continue;
    for (const o of r.pl.slice(0, 8)) {
      if (!o || typeof o !== 'object') continue;
      const c0 = String(o.c || ''), s = String(o.s || ''), p = String(o.p || '');
      if (!/^[A-Za-z0-9_]{1,40}$/.test(c0) || !/^[A-Za-z0-9_]{1,12}$/.test(s) || !/^[\w{}./-]{0,120}$/.test(p)) continue;
      const t = ms(o.at); if (!t || t < depuis7 || t > maintenant + 3600e3) continue;
      const cle = ['lecture', c0, s, p].join(':');
      let c = m.get(cle);
      if (!c) { c = nouvelle('lecture', cle, `${c0} · ${s}`, t, depuis24, { code: s }); c.details = { chemin: p, versions: new Set() }; m.set(cle, c); }
      c.premier = Math.min(c.premier, t); c.dernier = Math.max(c.dernier, t);
      if (t >= depuis24) {
        c.vendeurs24.add(idDe(owner) || '?');
        c.fois24 += Math.max(1, Math.min(999, Number(o.n) || 1));
        if (/^\d{1,4}\.\d{1,5}\.\d{1,6}$/.test(String(o.v || ''))) c.details.versions.add(String(o.v));
      }
    }
  }
  return [...m.values()].filter((c) => c.vendeurs24.size > 0).map(sortir);
}

// ── « ÉCRIRE À VRM » ── `demandes` : la liste vérifiée (sceau) de listerDemandesAide ({ de, at, traitee }).
export function causesDemandes(demandes, { maintenant = Date.now(), idDe = idCourt } = {}) {
  if (!Array.isArray(demandes)) return null;
  const depuis24 = maintenant - FENETRE_MS;
  const du = demandes.filter((d) => d && (Date.parse(d.at || '') || 0) >= depuis24);
  if (!du.length) return [];
  const ts = du.map((d) => Date.parse(d.at));
  const c = nouvelle('demandes', 'demandes', '', Math.min(...ts), depuis24);
  c.dernier = Math.max(...ts);
  for (const d of du) c.vendeurs24.add(idDe(d.de) || '?');
  c.fois24 = du.length;
  c.details = { attente: du.filter((d) => !d.traitee).length };
  return [sortir(c)];
}

// ── LES E-MAILS DU JOUR (prop. 49) ── `ligne` : data de `vrm_emails_jour` · null (absente) · undefined (pas su).
// { etat: 'lu', n, plafond, jour } · { etat: 'pas-su', raison }. Jamais un 0 inventé.
export function emailsDuJour(ligne, { maintenant = Date.now(), env = process.env } = {}) {
  const p = Number(env.VRM_EMAILS_PAR_JOUR);
  const plafond = Number.isFinite(p) && p > 0 ? Math.floor(p) : PLAFOND_JOUR_DEFAUT;
  const jour = dateParis(maintenant);
  if (ligne === undefined) return { etat: 'pas-su', raison: 'base', plafond };
  if (!ligne || typeof ligne !== 'object') return { etat: 'pas-su', raison: 'jamais', plafond };
  if (ligne.jour !== jour) return { etat: 'pas-su', raison: 'pasEncore', plafond, dernierJour: /^\d{4}-\d{2}-\d{2}$/.test(String(ligne.jour || '')) ? ligne.jour : null };
  const autres = Math.max(0, Math.floor(Number(ligne.autres) || 0)), bilan = Math.max(0, Math.floor(Number(ligne.bilan) || 0));
  return { etat: 'lu', n: autres + bilan, autres, bilan, plafond, jour };
}

// ── L'ASSEMBLAGE (pur) ── chaque source : un tableau de causes · null (pas su, avec sa raison dans `raisons`).
export function assemblerErreursDuJour({ app = null, ext = null, lecture = null, demandes = null, emails = null, raisons = {}, maintenant = Date.now() } = {}) {
  const sources = { app, ext, lecture, demandes };
  const etats = {};
  for (const [k, v] of Object.entries(sources)) etats[k] = Array.isArray(v) ? { etat: 'lu', n: v.length } : { etat: 'pas-su', raison: str(raisons[k] || 'base', 40) };
  const toutes = Object.values(sources).filter(Array.isArray).flat();
  const erreurs = toutes.filter((c) => c.source !== 'demandes');
  const causes = toutes.sort((a, b) => (b.source === 'app' && b.bloque > 0) - (a.source === 'app' && a.bloque > 0) || b.vendeurs - a.vendeurs || b.fois - a.fois || (a.dernier < b.dernier ? 1 : -1)).slice(0, CAUSES_MAX);
  const vendeurs = new Set(erreurs.flatMap((c) => c.ids));
  const toutLu = Object.values(etats).every((e) => e.etat === 'lu');
  return {
    at: iso(maintenant), depuis: iso(maintenant - FENETRE_MS), sources: etats, causes,
    resume: { causes: erreurs.length, nouvelles: erreurs.filter((c) => c.nouveau).length, vendeurs: vendeurs.size, idsTronques: erreurs.some((c) => c.vendeurs > c.ids.length), demandes: (demandes && demandes[0] ? demandes[0].fois : (Array.isArray(demandes) ? 0 : null)), complet: toutLu },
    emails: emails || { etat: 'pas-su', raison: 'base', plafond: PLAFOND_JOUR_DEFAUT },
  };
}

// ── LES LECTURES (clé de service, projetées, paginées par Range) ──
async function lireAppareilsPl({ env, fetcher }) {
  const { url, service } = cfg(env);
  if (!service) return null;
  const chemin = `app_data?id=like.${prefixeLike('ext_appareil_')}&data->pl=not.is.null&select=owner,id,pl:data->pl&order=owner.asc,id.asc`;
  const out = [];
  for (let p = 0; p < 20; p++) {
    let r;
    try { r = await fetcher(ordreStable(`${url}/rest/v1/${chemin}`), { headers: { ...sbCle(service), 'Range-Unit': 'items', Range: `${p * 1000}-${p * 1000 + 999}` } }); } catch (_) { return null; }
    if (finALaFrontiere(r, p * 1000)) return out;
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return null;
    out.push(...j);
    if (j.length < 1000) return out;
  }
  return null;
}
async function lireEmailsJour({ env, fetcher }) {
  const { url, service } = cfg(env);
  if (!service) return undefined;
  try {
    const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${PROPRIETAIRE_NEUTRE}&id=eq.${ID_EMAILS_JOUR}&select=jour:data->>jour,autres:data->>autres,bilan:data->>bilan&limit=1`, { headers: sbCle(service) });
    if (!r || !r.ok) return undefined;
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return undefined;
    return j[0] || null;
  } catch (_) { return undefined; }
}

export async function calculerErreursDuJour({ proprio, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const idDe = (o) => idCourt(o, env);
  const [plantages, pannes, appareils, demandes, emailsLigne] = await Promise.all([
    lirePlantagesLignes({ env, fetcher, maintenant }).catch(() => null),
    lirePannesLignes7j({ env, fetcher, maintenant }).catch(() => ({ etat: 'pas-su' })),
    lireAppareilsPl({ env, fetcher }).catch(() => null),
    listerDemandesAide({ utilisateur: { id: proprio }, env, fetcher, adresseDe: async () => null }).catch(() => null),
    lireEmailsJour({ env, fetcher }).catch(() => undefined),
  ]);
  const raisons = {};
  if (pannes.etat === 'migration-070') raisons.ext = 'migration-070';
  const listeDemandes = demandes && demandes.code === 200 && demandes.corps && Array.isArray(demandes.corps.demandes) ? demandes.corps.demandes : null;
  return assemblerErreursDuJour({
    app: causesApp(plantages, { maintenant, proprio, idDe }),
    ext: pannes.etat === 'lu' ? causesExt(pannes.lignes, { maintenant }) : null,
    lecture: causesLecture(appareils, { maintenant, proprio, idDe }),
    demandes: causesDemandes(listeDemandes, { maintenant, idDe }),
    emails: emailsDuJour(emailsLigne, { maintenant, env }),
    raisons, maintenant,
  });
}

// ── LA ROUTE (la porte d'abord : un autre compte ⇒ 403 et RIEN n'est lu) ──
let memo = null;
export function viderMemoireErreurs() { memo = null; }
export async function routeErreursDuJour({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), frais = false }) {
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'destinataire-inconnu' } };
  if (String((utilisateur && utilisateur.id) || '').toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  if (!frais && memo && maintenant - memo.t < 2 * 60e3) return { code: 200, corps: memo.corps };
  const r = await calculerErreursDuJour({ proprio, env, fetcher, maintenant });
  const corps = { ok: true, erreurs: r };
  memo = { t: maintenant, corps };
  return { code: 200, corps };
}

// ── LE MATIN (dans le passage du matin existant) ──
// Le texte de la notification (au propriétaire seul, en français : la langue de ses autres veilles).
export function texteMatin(r) {
  const R = r.resume || {};
  const morceaux = [];
  if (R.causes > 0) morceaux.push(`${R.vendeurs} vendeur${R.vendeurs > 1 ? 's' : ''} touché${R.vendeurs > 1 ? 's' : ''}${R.nouvelles ? `, ${R.nouvelles} nouvelle${R.nouvelles > 1 ? 's' : ''}` : ''}`);
  if (R.demandes > 0) morceaux.push(`${R.demandes} demande${R.demandes > 1 ? 's' : ''} d’aide`);
  const e = r.emails || {};
  morceaux.push(e.etat === 'lu' ? `e-mails ${e.n}/${e.plafond}` : 'e-mails —');
  if (!R.complet) morceaux.push('une source pas lue');
  const title = R.causes > 0 ? `Erreurs du jour : ${R.causes} cause${R.causes > 1 ? 's' : ''}` : 'Erreurs du jour : rien de neuf';
  return { title, body: `${morceaux.join(' · ')} · détail dans Administration.` };
}
// Y a-t-il quelque chose à dire (après la semaine du lancement) ?
export const aDire = (r) => !!(r && r.resume && (r.resume.causes > 0 || r.resume.demandes > 0 || !r.resume.complet || (r.emails && r.emails.etat === 'lu' && r.emails.n >= SEUIL_EMAILS_ALERTE * r.emails.plafond)));

// La journée se RÉSERVE par comparer-et-échanger AVANT d'envoyer (le passage du matin est relancé plusieurs fois par
// GitHub : deux passages simultanés ⇒ un seul envoie ; mémo illisible ⇒ rien n'est envoyé).
//   calculer()                → le résultat d'assemblerErreursDuJour
//   reserver(deja, nouveau)   → { reserve: true } · { reserve: false, raison: 'deja' | 'pas-su' }
//   envoyer(notif)            → le résultat de l'envoi
export const jourDebut = (d) => (d && /^\d{4}-\d{2}-\d{2}$/.test(String(d.debut || '')) ? d.debut : null);
export async function passageErreursDuMatin({ proprietaire, maintenant = Date.now(), calculer, reserver, envoyer }) {
  if (!proprietaire) return { fait: false, raison: 'propriétaire inconnu : personne à prévenir' };
  const jour = dateParis(maintenant);
  const r = await calculer();
  if (!r || !r.resume) return { fait: false, raison: 'calcul raté : rien envoyé' };
  const dire = aDire(r);
  let matin = 1, envoyerCeMatin = true;
  const res = await reserver((d) => !!(d && d.jour === jour), (d) => {
    const debut = jourDebut(d) || jour;
    matin = Math.round((Date.parse(jour + 'T12:00:00Z') - Date.parse(debut + 'T12:00:00Z')) / 864e5) + 1;
    envoyerCeMatin = matin <= MATINS_TOUJOURS || dire;
    return { jour, debut, matin, causes: r.resume.causes, envoye: envoyerCeMatin };
  });
  if (!res || !res.reserve) return res && res.raison === 'deja' ? { fait: true, deja: true, jour } : { fait: false, raison: 'mémo pas réservé : rien envoyé (sinon deux fois)' };
  if (!envoyerCeMatin) return { fait: true, jour, matin, envoye: false, causes: r.resume.causes };
  const notif = texteMatin(r);
  let envoi = null;
  try { envoi = await envoyer({ ...notif, url: '/?tab=administration', tag: 'vrm-erreurs-jour' }); } catch (e) { envoi = { erreur: String((e && e.message) || e).slice(0, 120) }; }
  return { fait: true, jour, matin, envoye: true, causes: r.resume.causes, texte: notif.body, envoi };
}
