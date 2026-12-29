// ════════════════════════════════════════════════════════════════════════════
//  « SUR MON TÉLÉPHONE » : CE QUE L'EXTENSION VIENT DE CAPTER (21 nov., ext. 5.422, `pushcapte`)
// ════════════════════════════════════════════════════════════════════════════
// Julien (21 nov.) : « quand l'extension capte une nouvelle vente, une offre reçue, un message
// reçu (Vinted, Leboncoin, Vestiaire), envoie une notification à mes appareils, une phrase qui
// dit quoi faire (« Vente : adidas samba taille 40 · Imprimer le bordereau », « Offre de 45 € ·
// Répondre »), un toucher ouvre l'écran sur l'élément ; jamais deux fois le même événement ;
// regroupement si plusieurs en 2 min ; réglage par type (vente et offre allumés par défaut) ;
// aucune donnée de l'acheteur au-delà du pseudo ; heures calmes réglables. »
//
// Le chemin : l'extension (background.js, `pousserCapte`) range chaque identité NOUVELLE
// (`annoncerCapteUn` : jamais l'historique, jamais une lecture ratée), attend 2 min après une
// sonnerie, puis appelle `POST /api/push { action:'capte', evenements:[{ s, p, c, id }] }`.
// ⚠️ LE CORPS NE PORTE QUE DES IDENTITÉS (sorte, site, compte, identifiant) — jamais un titre,
//    un prix, un pseudo ni un texte. Tout est RELU ICI, au nom du vendeur de la session, dans
//    SES lignes (projections scalaires, §4.4) : une vente qui n'est pas dans SA liste de
//    ventes, une offre qui n'attend pas dans SA conversation, un compte Vinted qui n'est pas
//    à lui ⇒ rien ne sonne (« vendue » se prouve, §5).
// ⚠️ JAMAIS DEUX FOIS : la clé de l'objet est réservée dans `push_dedup` (comparer-et-échanger,
//    AVANT l'envoi). Une vente porte la MÊME clé que les autres voies (e-mail « Vendu » de Vinted
//    `sale-tx{tx}`, passage des ventes Leboncoin `vendu-leboncoin-{id}`, Vestiaire
//    `vc-vente-{id}`) : la seconde voie se tait. Offre : son n° (Vinted `offer_request_id`) ;
//    message : sa conversation et l'instant de son dernier message.
// ⚠️ UNE LECTURE RATÉE N'ENVOIE RIEN ET NE RÉSERVE RIEN (503) : l'extension garde ses
//    événements et rappelle (au plus 24 h).
// Type coupé (`push_prefs.capte`, la famille d'abord) ⇒ rien ; heures calmes, regroupement du
// téléphone, centre de l'app : `sendPushToAll` (la règle de toutes les notifications).
// Plusieurs événements dans le même appel (les 2 min de l'extension) ⇒ UNE notification
// (« 3 nouveautés · 1 vente · 2 offres »).

import { sendPushToAll, prefsDuVendeur, langueDuVendeur } from './push.js';
import { modifierCas } from './suivi-vinted.js';
import { estConv, nomConv, filtreFil, memeConv } from './conv-vinted.js';   // (27 déc.) son n° OU son uuid
import { vuDeConversation, dejaSonneAilleurs, noterCapteSonne } from './push-serveur.js';   // (30 nov.) un message, une notification
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { DESTINATIONS, lienNotif } from './lien-notif.js';
import { decisionNotif, capteActif, CAPTE_TYPES } from './notif-textes.js';
import { decisionSite } from './notif-sites.js';
import { venteHorsPlanServeur } from './plan-vendeur.js';
import { RE_PHOTO_SURE } from './notif-belle.js';
import { lbcAnnulee } from './ventes-regle.js';
import { vcVenteAnnulee, dateVenteVc } from './vestiaire-regle.js';
// (17 déc., constat D3) « pas une vente » = LA règle de l'app (`venteVivante`, <preuve-vente-regle>), recopiée par script
// (api/_lib/statuts-regle.js) : refusée, paiement en échec, `transaction_user_status: 'failed'` ne sonnent jamais « vendu ».
import { venteVivante } from './statuts-regle.js';
import { statutFr } from '../../src/statutVinted.js';   // l'état lu dans n'importe quelle langue (la capture d'avant 5.611 ne l'a pas traduit)
import { texteOffreSimple, texteMessageSimple, texteVenteSimple } from './notif-simple.js';   // (3 déc.) « comme Vinted, des choses simples »

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SUPABASE_KEY = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';

export const CAPTE_SORTES = ['vente', 'offre', 'message'];
// (24 déc., arrivee-client — 77, Julien : « la notification de vente avec la photo de l'article ») La photo d'une commande
// Vinted LUE dans SA liste de ventes (l'objet de la commande elle-même : jamais par titre) ; seulement une adresse d'image
// de Vinted (`RE_PHOTO_SURE`, la même que le service worker accepte). Sinon null : la notification part sans photo.
export function photoCommandeVinted(o) {
  if (!o || typeof o !== 'object') return null;
  const p = o.photo && typeof o.photo === 'object' ? o.photo : null;
  const th = p && Array.isArray(p.thumbnails) ? p.thumbnails : [];
  const moyenne = th.find((x) => x && /310x430|medium/i.test(String(x.type || x.url || ''))) || null;
  for (const u of [moyenne && moyenne.url, p && p.url, p && p.full_size_url, typeof o.photo === 'string' ? o.photo : null, o.photo_url]) {
    if (typeof u === 'string' && RE_PHOTO_SURE.test(u)) return u;
  }
  return null;
}
export const CAPTE_SITES = ['vinted', 'leboncoin', 'vestiaire'];
export const CAPTE_MAX = 20;                 // événements par appel
export const VENTES_RELUES = 40;             // les 40 premières ventes de la liste (la plus récente en tête)
export const INBOX_RELUE = 40;
const TYPE_DE = { vente: 'ventes', offre: 'offres', message: 'messages' };
const CAT_DE = { vente: 'vente', offre: 'offre', message: 'message' };
const EVT_DE = { vente: 'vente', offre: 'offre' };   // (17 déc.) « Notifications au choix » : par site (api/_lib/notif-sites.js)

const str = (v) => String(v == null ? '' : v).trim();
// Ce qui part sur le téléphone : un texte court, sans balise, sans caractère de contrôle.
const propre = (s, n) => str(s).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
// Un pseudo : lettres, chiffres, point, tiret, souligné — rien d'autre (ni nom, ni e-mail).
const pseudoSur = (s) => { const x = str(s); return /^[\w.-]{2,30}$/.test(x) && !/@/.test(x) ? x : ''; };
const RE_ISO = /^\d{4}-\d{2}-\d{2}T[\d:.]+(?:Z|[+-]\d{2}:?\d{2})?$/;

// ── 0. UNE VENTE « NOUVELLE » SE JUGE SUR SA DATE (19 déc., Julien) ───────────────────────────────────────────────────
// « En soi on a déjà fait la vente il y a longtemps… c'est plutôt "le robot VRM est en train de capter toutes les annonces" » :
// une vente que l'extension VOIT pour la première fois (premier passage, relecture complète, compte ajouté, Orion qui rattrape)
// n'est PAS une nouvelle. Elle ne sonne que si SA date (lue dans SA ligne, jamais dans le corps) est
//   · après la lecture précédente de CE compte (`lectures` du mémo `push_dedup`, écrit ici seul), ou
//   · dans la fenêtre courte : 2 h (date à l'heure près), 36 h (date au jour près : Leboncoin, Vestiaire).
// Date pas sue ⇒ pas de notification. Une vente déjà FINIE vue à la première lecture d'un compte ⇒ pas de notification.
// Un rattrapage ne sonne pas article par article : le robot le dit (« Maintenant »), rien de plus.
export const FENETRE_VENTE_NEUVE_MS = 2 * 3600e3;
export const FENETRE_VENTE_NEUVE_JOUR_MS = 36 * 3600e3;
const FINIE = /finalis|termin|complet|compl[eé]t|delivered|livr[ée]e?\b.*confirm/i;
export function quandVente(brut, statut = '') {
  if (typeof brut === 'number') return Number.isFinite(brut) && brut > 0 ? { at: brut, jour: false, fini: FINIE.test(str(statut)) } : null;
  const x = str(brut);
  if (/^\d{4}-\d{2}-\d{2}$/.test(x)) { const t = Date.parse(x + 'T12:00:00+01:00'); return Number.isFinite(t) ? { at: t, jour: true, fini: FINIE.test(str(statut)) } : null; }
  const t = Date.parse(x);
  return Number.isFinite(t) && t > 0 ? { at: t, jour: false, fini: FINIE.test(str(statut)) } : null;
}
export function venteNeuveCapte(q, precedente, maintenant = Date.now()) {
  if (!q || !Number.isFinite(q.at)) return false;                                   // pas su ⇒ pas de notification
  const prec = Number.isFinite(precedente) && precedente > 0 ? precedente : null;
  if (q.fini && prec == null) return false;                                          // déjà finie, vue au premier passage
  if (maintenant - q.at <= (q.jour ? FENETRE_VENTE_NEUVE_JOUR_MS : FENETRE_VENTE_NEUVE_MS) && q.at - maintenant <= 86400e3) return true;
  return prec != null && q.at > prec;
}
const cleLecture = (e) => e.p + ':' + e.c;

// ── 1. LA FORME DU CORPS (identités seulement) ─────────────────────────────
export function evenementCapte(x) {
  if (!x || typeof x !== 'object') return null;
  const s = str(x.s), p = str(x.p), c = str(x.c), id = str(x.id);
  if (!CAPTE_SORTES.includes(s) || !CAPTE_SITES.includes(p)) return null;
  if (p === 'vinted') {
    if (!/^\d{1,20}$/.test(c)) return null;
    if (s === 'vente') return /^\d{1,20}$/.test(id) ? { s, p, c, id, tx: id } : null;
    const m = /^([\da-f-]{1,36})@(.{1,40})$/i.exec(id);
    if (!m || !estConv(m[1])) return null;
    if (s === 'offre') return /^\d{1,20}$/.test(m[2]) ? { s, p, c, id, conv: m[1], oid: m[2] } : null;
    return RE_ISO.test(m[2]) ? { s, p, c, id, conv: m[1], at: m[2] } : null;
  }
  if (p === 'leboncoin') {
    if (!/^[\w.-]{1,80}$/.test(c)) return null;
    if (s === 'vente') return /^[\w-]{1,64}$/.test(id) ? { s, p, c, id } : null;
    if (s === 'message') return /^[\w-]{1,80}:[\w-]{1,80}$/.test(id) ? { s, p, c, id } : null;
    // (22 nov., ext. 5.435, choix 2c) une offre reçue dans un fil : `{conv}:{n° du message}` (identité, jamais qui).
    const mo = /^([\w-]{3,64}):([\w-]{1,64})$/.exec(id);
    return mo ? { s, p, c, id, conv: mo[1], mid: mo[2] } : null;
  }
  if (!/^[\w-]{1,40}$/.test(c)) return null;           // Vestiaire
  if (s === 'vente') return /^[\w-]{1,40}$/.test(id) ? { s, p, c, id } : null;
  if (s === 'offre') { const m = /^([\w-]{1,40})@(.{1,40})$/.exec(id); return m && RE_ISO.test(m[2]) ? { s, p, c, id, oid: m[1], at: m[2] } : null; }
  return /^[\w-]{1,80}:[\w-]{1,80}$/.test(id) ? { s, p, c, id } : null;
}
export function evenementsCapte(liste) {
  const out = [], vus = new Set();
  for (const x of Array.isArray(liste) ? liste.slice(0, CAPTE_MAX * 3) : []) {
    const e = evenementCapte(x);
    if (!e) continue;
    const k = cleCapte(e);
    if (vus.has(k)) continue;
    vus.add(k); out.push(e);
    if (out.length >= CAPTE_MAX) break;
  }
  return out;
}

// ── 2. LA CLÉ DE L'OBJET (push_dedup) ──────────────────────────────────────
const net = (s) => str(s).replace(/[^\w-]+/g, '_').slice(0, 90);
export function cleCapte(e) {
  if (e.s === 'vente') return e.p === 'vinted' ? `sale-tx${e.id}` : e.p === 'leboncoin' ? `vendu-leboncoin-${e.id}` : `vc-vente-${e.id}`;
  if (e.s === 'offre') return e.p === 'vinted' ? `offer-capte-vinted-${e.oid}` : `offer-capte-${e.p}-${net(e.id)}`;
  return `msg-capte-${e.p}-${net(e.id)}`;
}

// ── 3. CE QUI EST RELU (au nom du vendeur, projections scalaires) ───────────
async function lire(chemin) {
  const owner = proprietaireCourant();
  if (!owner) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}${chemin.includes('?') ? '&' : '?'}owner=eq.${encodeURIComponent(owner)}`, { headers: { ...sbCle(SUPABASE_KEY()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
const idx = (alias, chemin, n) => Array.from({ length: n }, (_, i) => `${alias}${i}:${chemin}->${i}`).join(',');
const prixDe = (v) => { const a = v && typeof v === 'object' ? (v.amount != null ? v.amount : v.valeur) : v; const n = Number(String(a == null ? '' : a).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
const tailleDe = (o) => propre(o && (o.size_title || o.size || o.taille), 12);
const cleLbc = (c) => str(c).replace(/^lbc-account:/i, '');

// Rend { d } (détails sûrs) · { rien: 'raison' } (pas prouvé : ne sonne pas) · null (pas su).
export async function relireCapte(e, memo = new Map()) {
  const une = async (k, chemin) => { if (!memo.has(k)) memo.set(k, await lire(chemin)); return memo.get(k); };
  if (e.p === 'vinted') {
    // (3 déc.) SES comptes Vinted : le compte de l'événement doit être l'un d'eux ; son nom est dit s'il en a plusieurs.
    const comptes = await une('accs', 'vinted_accounts?select=vinted_user_id,login');
    if (comptes === null) return null;
    const moi = comptes.find((x) => str(x && x.vinted_user_id) === e.c);
    if (!moi) return { rien: 'compte' };
    const qui = { nom: pseudoSur(moi.login), plusieurs: comptes.length > 1 };
    const d0 = await relireCapteVinted(e, une);
    return d0 && d0.d ? { d: Object.assign({}, qui, d0.d), ...(d0.quand !== undefined ? { quand: d0.quand } : {}) } : d0;
  }
  return relireCapteAutres(e, une);
}
async function relireCapteVinted(e, une) {
  {
    if (e.s === 'vente') {
      const rows = await une('ventes:' + e.c, `app_data?id=eq.harvest_${e.c}_orders_sold&select=${idx('o', 'data->payload->my_orders', VENTES_RELUES)}`);
      if (rows === null) return null;
      const r0 = rows[0] || {};
      const o = Object.keys(r0).map((k) => r0[k]).find((x) => x && typeof x === 'object' && str(x.transaction_id) === e.tx);
      if (!o) return { rien: 'pas-dans-ses-ventes' };
      if (!venteVivante(Object.assign({}, o, { status: statutFr(str(o.status)) }))) return { rien: 'pas-une-vente' };
      // (24 déc., arrivee-client — 77) La photo de l'article : celle de CETTE commande (même transaction, même compte), servie par Vinted.
      return { d: { titre: propre(o.title, 70), taille: tailleDe(o), prix: prixDe(o.price), photo: photoCommandeVinted(o) }, quand: quandVente(o.date, o.status) };
    }
    if (e.s === 'offre') {
      const rows = await une('conv:' + e.c + ':' + e.conv, `app_data?${filtreFil(e.c, e.conv)}&select=cid:data->payload->conversation->>id,uu:data->payload->conversation->>uuid,opp:data->payload->conversation->opposite_user->>id,login:data->payload->conversation->opposite_user->>login,ti:data->payload->conversation->transaction->>item_title,msgs:data->payload->conversation->messages`);
      if (rows === null) return null;
      const r = rows[0];
      if (!memeConv(r, e.conv)) return { rien: 'conversation' };
      const opp = r.opp != null && r.opp !== '' ? Number(r.opp) : null;
      // L'offre de CETTE conversation, par SON n°, faite par l'autre personne, encore en attente
      // (la règle de l'extension `derniereOffreEnAttente` : statut 10, pas « acceptée / refusée / expirée »).
      const m = (Array.isArray(r.msgs) ? r.msgs : []).find((x) => x && x.entity_type === 'offer_request_message' && x.entity && str(x.entity.offer_request_id) === e.oid);
      const en = m && m.entity;
      if (!en || (opp != null && en.user_id !== opp) || en.current === false || en.status !== 10 || /accept|refus|reject|expir|annul|cancel|retir/i.test(str(en.status_title))) return { rien: 'offre-pas-en-attente' };
      const prix = prixDe(en.price);
      if (prix == null) return { rien: 'prix' };
      return { d: { prix, pseudo: pseudoSur(r.login), titre: propre(r.ti, 70) } };
    }
    const rows = await une('inbox:' + e.c, `app_data?id=eq.harvest_${e.c}_inbox&select=${idx('c', 'data->payload->conversations', INBOX_RELUE)}`);
    if (rows === null) return null;
    const r0 = rows[0] || {};
    const cv = Object.keys(r0).map((k) => r0[k]).find((x) => x && typeof x === 'object' && memeConv({ cid: x.id, uu: x.uuid }, e.conv));
    if (!cv || cv.unread !== true) return { rien: 'pas-non-lu' };
    return { d: { pseudo: pseudoSur(cv.opposite_user && cv.opposite_user.login), titre: propre(cv.item_title || (cv.item && cv.item.title), 70) } };
  }
}
async function relireCapteAutres(e, une) {
  if (e.p === 'leboncoin') {
    // (22 nov., ext. 5.435) UNE OFFRE se PROUVE dans le fil rangé de CE compte (`lbc_fil_{conv}` : le fil ne change jamais
    // de compte) : l'offre de CE n° de message, de l'AUTRE personne (« de toi » = faux, jamais « pas su »). Le montant n'est
    // dit que s'il a été lu avec son unité (centimes) ; sinon « Offre » sans montant. Jamais qui (Leboncoin ne le dit pas).
    if (e.s === 'offre') {
      const rows = await une('lbcfil:' + e.conv, `app_data?id=eq.lbc_fil_${encodeURIComponent(e.conv)}&select=conv:data->>conv,compte:data->>compte,o:data->offres`);
      if (rows === null) return null;
      const r = rows[0];
      if (!r || str(r.conv) !== e.conv || cleLbc(r.compte) !== cleLbc(e.c)) return { rien: 'conversation' };
      const o = (Array.isArray(r.o) ? r.o : []).find((x) => x && str(x.id) === e.mid);
      if (!o || o.deMoi !== false) return { rien: 'offre-pas-recue' };
      if (/accept|refus|reject|expir|annul|cancel|retir|declin/i.test(str(o.s))) return { rien: 'offre-pas-en-attente' };
      const cents = Number(o.c);
      return { d: { prix: Number.isInteger(cents) && cents > 0 ? cents / 100 : null } };
    }
    if (e.s !== 'vente') return { d: {} };            // un message : Leboncoin ne dit pas qui (jamais de nom)
    const rows = await une('lbc:' + e.id, `app_data?id=eq.lbc_ventes&select=v:data->ventes->%22${encodeURIComponent(e.id)}%22`);
    if (rows === null) return null;
    const v = rows[0] && rows[0].v;
    if (!v || typeof v !== 'object' || v.isSeller !== true || cleLbc(v.account) !== cleLbc(e.c)) return { rien: 'pas-dans-ses-ventes' };
    if (lbcAnnulee(v)) return { rien: 'pas-une-vente' };
    const c = Number(v.price);
    return { d: { titre: propre(v.title, 70), prix: Number.isFinite(c) && c > 0 ? c / 100 : null }, quand: quandVente(v.dateVente || v.date, v.stepStatus || v.status) };
  }
  // Vestiaire
  if (e.s === 'vente') {
    const rows = await une('vc:' + e.id, `app_data?id=eq.vc_ventes&select=v:data->ventes->%22${encodeURIComponent(e.id)}%22`);
    if (rows === null) return null;
    const v = rows[0] && rows[0].v;
    if (!v || typeof v !== 'object' || (v.compte && str(v.compte) !== e.c)) return { rien: 'pas-dans-ses-ventes' };
    if (vcVenteAnnulee(v)) return { rien: 'pas-une-vente' };
    return { d: { titre: propre(v.titre, 70), prix: v.prixVente && v.prixVente.devise === 'EUR' ? prixDe(v.prixVente) : null }, quand: quandVente(dateVenteVc(v) || null, v.statut || v.status) };
  }
  if (e.s === 'offre') {
    const rows = await une('vco:' + e.oid, `app_data?id=eq.vc_offres&select=o:data->offres->n${encodeURIComponent(e.oid)}`);
    if (rows === null) return null;
    const o = rows[0] && rows[0].o;
    if (!o || typeof o !== 'object' || o.aToi !== true || !o.dernier || str(o.dernier.at) !== e.at || (o.compte && str(o.compte) !== e.c)) return { rien: 'offre-pas-en-attente' };
    const cents = Number(o.dernier.cents != null ? o.dernier.cents : o.offre);
    return { d: { titre: propre(o.titre, 70), prix: Number.isFinite(cents) && cents > 0 ? cents / 100 : null } };
  }
  return { d: {} };
}

// ── 4. LES TEXTES (cinq langues) ───────────────────────────────────────────
// (3 déc., Julien : « comme Vinted, des choses simples ») La règle : api/_lib/notif-simple.js — « Nouvelle offre : 45 € » ·
// « De @pseudo pour Nike Dunk Low (compte boutique_a) » ; « Nouveau message de @pseudo » ; « Vendu : Nike Dunk Low » · « 60 € ».
const SITE = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
const L = {
  fr: { n: (k) => `${k} nouveautés`, ventes: (k) => `${k} vente${k > 1 ? 's' : ''}`, offres: (k) => `${k} offre${k > 1 ? 's' : ''}`, messages: (k) => `${k} message${k > 1 ? 's' : ''}` },
  en: { n: (k) => `${k} new items`, ventes: (k) => `${k} sale${k > 1 ? 's' : ''}`, offres: (k) => `${k} offer${k > 1 ? 's' : ''}`, messages: (k) => `${k} message${k > 1 ? 's' : ''}` },
  es: { n: (k) => `${k} novedades`, ventes: (k) => `${k} venta${k > 1 ? 's' : ''}`, offres: (k) => `${k} oferta${k > 1 ? 's' : ''}`, messages: (k) => `${k} mensaje${k > 1 ? 's' : ''}` },
  it: { n: (k) => `${k} novità`, ventes: (k) => `${k} vendit${k > 1 ? 'e' : 'a'}`, offres: (k) => `${k} offert${k > 1 ? 'e' : 'a'}`, messages: (k) => `${k} messagg${k > 1 ? 'i' : 'io'}` },
  de: { n: (k) => `${k} Neuigkeiten`, ventes: (k) => `${k} Verk${k > 1 ? 'äufe' : 'auf'}`, offres: (k) => `${k} Angebot${k > 1 ? 'e' : ''}`, messages: (k) => `${k} Nachricht${k > 1 ? 'en' : ''}` },
};
const lng = (l) => (L[l] ? l : 'fr');
export function texteCapte(e, d = {}, langue = 'fr') {
  const x = Object.assign({}, d, { site: e.p });
  const nomDit = e.p === 'vinted' && d.plusieurs === true;
  if (e.s === 'vente') return texteVenteSimple(x, langue, nomDit);
  if (e.s === 'offre') return texteOffreSimple(x, langue, nomDit);
  const m = texteMessageSimple(x, langue, nomDit);   // le texte du message ne part jamais par cette voie (la veille le dit)
  return { title: m.title, body: m.fin };
}
export function texteGroupeCapte(evs, langue = 'fr') {
  const t = L[lng(langue)];
  const n = (s) => evs.filter((e) => e.s === s).length;
  const parts = [n('vente') ? t.ventes(n('vente')) : '', n('offre') ? t.offres(n('offre')) : '', n('message') ? t.messages(n('message')) : ''].filter(Boolean);
  return { title: t.n(evs.length), body: parts.join(' · ') };
}

// ── 5. OÙ MÈNE LE TOUCHER ──────────────────────────────────────────────────
export function urlCapte(e) {
  if (e.p === 'vinted') {
    if (e.s === 'vente') return DESTINATIONS.vente({ tx: e.tx });
    if (e.s === 'offre') return DESTINATIONS.offre({ conv: e.conv, compte: e.c });
    return DESTINATIONS.message({ conv: e.conv, compte: e.c });
  }
  if (e.p === 'leboncoin') return e.s === 'vente' ? lienNotif('ventes', { site: 'leboncoin', cible: 'lbcvente', tx: e.id }) : lienNotif('messages', e.s === 'offre' && e.conv ? { site: 'leboncoin', conv: e.conv } : { site: 'leboncoin' });
  if (e.s === 'vente') return DESTINATIONS.vcVente({ id: e.id });
  return e.s === 'offre' ? DESTINATIONS.vcOffres() : lienNotif('messages', { site: 'vestiaire' });
}
export function urlGroupeCapte(evs) {
  if (evs.every((e) => e.s === 'vente')) return lienNotif('ventes');
  if (evs.every((e) => e.s !== 'vente')) { const sites = [...new Set(evs.map((e) => e.p))]; return lienNotif('messages', sites.length === 1 ? { site: sites[0] } : {}); }
  return lienNotif('journee');
}

// ── 6. LA ROUTE ────────────────────────────────────────────────────────────
// Rend { status, envoye?, n?, deja?, coupe?, rien?, raison? }.
export async function notifierCapte(body) {
  const evs = evenementsCapte(body && body.evenements);
  if (!evs.length) return { status: 400, raison: 'evenements' };
  const owner = proprietaireCourant();
  if (!owner) return { status: 401, raison: 'session' };
  const prefs = (await prefsDuVendeur()) || {};
  // Le type (et sa famille) : coupé ⇒ rien, ni relu ni réservé.
  const permis = evs.filter((e) => capteActif(prefs, TYPE_DE[e.s]) && decisionNotif(prefs, CAT_DE[e.s]) && (!EVT_DE[e.s] || decisionSite(prefs, EVT_DE[e.s], e.p)));
  const coupe = evs.length - permis.length;
  if (!permis.length) return { status: 200, envoye: false, coupe, n: 0 };
  // Relire chaque objet ; une lecture ratée ⇒ rien n'est envoyé ni réservé.
  const memo = new Map();
  const prouves = [];
  let rien = 0;
  for (const e of permis) {
    if (e.s === 'vente' && e.p === 'vinted') {
      let hors = null; try { hors = await venteHorsPlanServeur(owner, e.c); } catch (_) { hors = null; }
      if (hors === true) { rien++; continue; }      // (9 nov.) Solo : un compte d'achat ne sonne pas ; pas su ⇒ il sonne
    }
    const r = await relireCapte(e, memo);
    if (r === null) return { status: 503, raison: 'pas-su' };
    if (r.rien) { rien++; continue; }
    // (30 nov., ext. 5.469.0) Le message Vinted déjà sonné par l'ordinateur allumé (avec son texte) : un message, une
    // notification — l'autre Chrome du même compte se tait (api/_lib/push-serveur.js, `dejaSonneAilleurs`). Pas su ⇒ il sonne.
    if (e.p === 'vinted' && e.s === 'message' && dejaSonneAilleurs(await vuDeConversation(e.conv).catch(() => null), 'capte', Date.parse(e.at))) { rien++; continue; }
    prouves.push({ e, d: r.d || {}, quand: e.s === 'vente' ? (r.quand || null) : undefined });
  }
  if (!prouves.length) return { status: 200, envoye: false, coupe, rien, n: 0 };
  // Jamais deux fois : réservé AVANT l'envoi, en UN comparer-et-échanger.
  let neufs = [], anciennes = 0;
  const maintenant = Date.now();
  const res = await modifierCas('push_dedup', (d) => {
    const ks = d && Array.isArray(d.keys) ? d.keys.filter((x) => typeof x === 'string') : [];
    // (19 déc.) La lecture précédente de chaque compte ; une vente vue pour la première fois mais VIEILLE ne sonne pas.
    const lus = d && d.lectures && typeof d.lectures === 'object' && !Array.isArray(d.lectures) ? d.lectures : {};
    anciennes = 0;
    neufs = prouves.filter((x) => {
      if (ks.includes(cleCapte(x.e))) return false;
      if (x.e.s !== 'vente') return true;
      if (venteNeuveCapte(x.quand, Number(lus[cleLecture(x.e)]), maintenant)) return true;
      anciennes++; return false;
    });
    const comptesVente = [...new Set(prouves.filter((x) => x.e.s === 'vente').map((x) => cleLecture(x.e)))];
    if (!neufs.length && !comptesVente.length) return undefined;
    const lectures = { ...lus };
    for (const k of comptesVente) lectures[k] = Math.max(Number(lus[k]) || 0, maintenant);
    const garde = Object.keys(lectures).sort((a, b) => lectures[b] - lectures[a]).slice(0, 200);
    return { ...(d || {}), keys: [...neufs.map((x) => cleCapte(x.e)), ...ks].slice(0, 300), lectures: Object.fromEntries(garde.map((k) => [k, lectures[k]])) };
  });
  if (res === null) return { status: 503, raison: 'pas-su' };
  const deja = prouves.length - neufs.length - anciennes;
  if (res === false || !neufs.length) return { status: 200, envoye: false, coupe, rien, deja, n: 0, ...(anciennes ? { anciennes } : {}) };
  const langue = await langueDuVendeur().catch(() => 'fr');
  // (3 déc., Julien : « comme Vinted ») UNE notification par événement, chacune sa phrase : plus de « 3 nouveautés ».
  // Le `tag` n'est d'aucun genre regroupé par le téléphone (`vrm-capte-…`, comme la veille de l'ordinateur allumé) ; la
  // clé de l'objet (`cle`, push_dedup) reste celle des autres voies : jamais deux fois.
  let envoi = null, envoyes = 0;
  for (const { e, d } of neufs) {
    const t = texteCapte(e, d, langue);
    const r = await sendPushToAll({ cat: CAT_DE[e.s], ...(EVT_DE[e.s] ? { evt: EVT_DE[e.s], site: e.p } : {}), title: t.title, body: t.body, tag: 'vrm-capte-' + cleCapte(e), cle: cleCapte(e), url: urlCapte(e),
      ...(e.s === 'vente' && d && d.photo ? { photo: { url: d.photo, preuve: 'meme-commande' } } : {}) });
    if (r && (r.sent > 0 || r.calme || r.attente)) envoyes++;
    if (!envoi || (r && r.sent > 0)) envoi = r;
  }
  // (30 nov.) Les messages Vinted sonnés ici sont notés : la veille de l'ordinateur allumé ne les redira pas.
  await noterCapteSonne([
    ...neufs.filter((x) => x.e.p === 'vinted' && x.e.s === 'message').map((x) => ({ conv: x.e.conv, at: Date.parse(x.e.at) })),
    // (19 déc.) l'offre Vinted sonnée : notée par SA conversation, l'e-mail de la même offre se tait (extension-allumee.js).
    ...neufs.filter((x) => x.e.p === 'vinted' && x.e.s === 'offre').map((x) => ({ conv: x.e.conv, at: Date.now(), sorte: 'offre' })),
  ]).catch(() => false);
  return { status: 200, envoye: envoyes > 0, n: neufs.length, coupe, rien, deja, ...(anciennes ? { anciennes } : {}), ...(envoi && envoi.calme ? { calme: true } : {}) };
}
export { CAPTE_TYPES };
