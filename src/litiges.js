// ═══════════════════════════════════════════════════════════════════════════
// LITIGES, RETOURS ET RÉCLAMATIONS EN COURS — AVEC LEUR DÉLAI (3 novembre)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « une ligne par litige / retour / réclamation en cours, avec la date
// limite pour répondre et le geste ». Une ligne = une IDENTITÉ (transaction,
// conversation, retour eBay) ; le geste est TOUJOURS un lien vers le site (son
// clic), jamais une action automatique.
//
// Mesuré dans sa base le 3 novembre (lecture seule) :
//   · E-MAILS VINTED, aujourd'hui « aucune règle ne le reconnaît » (gardés
//     entiers dans `email_inconnu_*`, corps `brut`) :
//       – « Action requise : problème avec la commande « <article> » » (5, sept.)
//         au VENDEUR : « L'acheteur a signalé un problème… Nous avons suspendu
//         la commande jusqu'à ce que tu le fasses » — AUCUNE date limite écrite
//         (« sous 5 jours ouvrés » est le délai de l'ACHETEUR pour renvoyer) ;
//       – « L'acheteur souhaite annuler son achat ! » (3, oct.) — accepter ou
//         refuser dans la conversation, AUCUNE date écrite ;
//       – « Retourne ta commande d'ici le 14 oct. : <article> » (3) à l'ACHETEUR
//         (lui, sur un achat) — la date est LUE dans le sujet (jour + mois ;
//         l'année est celle de la réception, ou la suivante si la date tombe
//         avant la réception).
//     L'identité : le lien « Voir le litige » / « Aller sur la conversation »
//     (`links.vinted.com/t/<base64>` → `vinted.fr/inbox/<id>`) — l'id est la
//     conversation de la commande (`conversation_id` de « Mes ventes / Mes
//     achats », `user_msg_thread_id` de la transaction). Mesuré : 5/5 litiges
//     et 3/3 annulations retrouvent leur commande. JAMAIS le titre du sujet
//     (22 % de titres en double) : il n'est qu'un LIBELLÉ quand rien ne relie.
//   · TRANSACTIONS : 440 « Retour initié » (10), 430 « Transaction suspendue »
//     (2) ; aucune ne porte de date limite (champs mesurés : status,
//     status_title, available_actions, suspending_complaint_id, shipment…).
//   · LISTES « Mes ventes / Mes achats » : « Transaction suspendue - en attente
//     de vérification. » (1 achat), « Remboursement effectué » (clos).
//   · eBay : AUCUNE commande eBay en base ⇒ aucun retour eBay jamais observé.
//     La date limite d'un retour (`sellerResponseDue.respondByDate`, Post-Order
//     v2) vient de la DOCUMENTATION d'eBay, pas d'une mesure.
//   · Vestiaire : une vente, état `ACTION_NEEDED` (= à expédier) — aucun litige
//     jamais observé : pas de ligne Vestiaire (on n'invente pas la forme).
//
// Règles (§5) :
//   · la date limite n'est donnée que si elle est LUE (sujet d'e-mail, champ
//     eBay) ; sinon `limite: null` et l'écran dit « délai non lu » ;
//   · « clos » se PROUVE par la commande reliée (finalisée, remboursée,
//     annulée) — jamais par une absence ; une ligne d'e-mail sans commande
//     reliée de plus de LITIGE_EMAIL_MAX_J jours est « ancienne » (repliée,
//     jamais cachée) ;
//   · le N° vient de l'appelant, par identité (`numeroDe(vente)`) ;
//   · trois états : `encours` (ventes pas lues) · `passu` (rien n'a pu être lu)
//     · `lu` (`lignes`, `manques` nomme ce qui n'a pas pu être lu).
// Module PUR (aucune lecture, aucune écriture). Exécuté par
// `scripts/audit-litiges.cjs`.

import { texteDuBrut } from '../api/_lib/achat-arrive-relais.js';
import { localeCourante } from './i18n/index.js';

export const LITIGE_EMAIL_MAX_J = 30;
// Une date lue à moins de 48 h : la ligne passe « pressée » (ambre, §7).
export const LITIGE_PRESSE_H = 48;

const str = (v) => String(v == null ? '' : v);
const espaces = (s) => str(s).replace(/[   ]/g, ' ').replace(/\s+/g, ' ').trim();
const TETE = String.raw`^\s*(?:(?:TR|Fwd?|Re)\s*:\s*)*`;

export const SUJET_PROBLEME = new RegExp(TETE + String.raw`Action requise\s*:\s*probl[èe]me avec (?:la|ta) commande\s*[«"“]\s*(.+?)\s*[»"”]\s*$`, 'i');
// (1er déc., bug-litige-email) LA FORME DE NOVEMBRE, mesurée (3 e-mails depuis le 13 nov., tous « aucune règle ») :
// « L'acheteur a signalé un problème avec la commande <article> : réponds d'ici le <mois> <jour>, <HH:MM> » — Vinted
// suspend la vente et donne 48 h. L'échéance est ÉCRITE (mois en toutes lettres AVANT le jour, puis l'heure de Paris).
export const SUJET_SIGNALE = new RegExp(TETE + String.raw`L['’]acheteur a signal[ée] un probl[èe]me avec (?:la|ta) commande\s+(.+?)(?:\s*:\s*r[ée]ponds d['’]ici (?:le\s+)?(.+?))?\s*$`, 'i');
export const SUJET_ANNULATION = new RegExp(TETE + String.raw`L['’]acheteur souhaite annuler son achat`, 'i');
export const SUJET_RETOUR_ACHAT = new RegExp(TETE + String.raw`Retourne ta commande d['’]ici le\s+(\d{1,2})(?:er)?\s+([a-zéèûô]+)\.?\s*:\s*(.+?)\s*$`, 'i');

// ── Le mois écrit par Vinted (« janv. », « févr. », « juil. », « sept. »…) ──
const sansAccents = (s) => str(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export function moisVinted(m) {
  const s = sansAccents(m).replace(/\./g, '');
  if (!s) return null;
  const T = [['janv', 0], ['jan', 0], ['fevr', 1], ['fev', 1], ['mars', 2], ['avr', 3], ['mai', 4], ['juin', 5], ['juil', 6], ['aout', 7], ['sept', 8], ['sep', 8], ['oct', 9], ['nov', 10], ['dec', 11]];
  for (const [p, n] of T) if (s.startsWith(p)) return n;
  return null;
}

// Le décalage de Paris (en minutes) à une date donnée — sans bibliothèque.
function decalageParis(ms) {
  try {
    const f = globalThis.__vrmFmtLitiges || (globalThis.__vrmFmtLitiges = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }));
    const p = Object.fromEntries(f.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    const local = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute));
    return Math.round((local - ms) / 60000);
  } catch (_) { return 60; }
}

// « d'ici le 14 oct. », reçu le 7 oct. 2026 ⇒ le 14 oct. 2026 à 23:59:59 (Paris).
// Rend `{ iso, jour }` ou null (jour/mois illisibles, date impossible).
export function limiteDuJour(jour, mois, recuLe) {
  const d = Number(jour), m = moisVinted(mois);
  const r = Date.parse(str(recuLe));
  if (!Number.isInteger(d) || d < 1 || d > 31 || m == null || !isFinite(r)) return null;
  const y0 = new Date(r).getUTCFullYear();
  const midi = (yy) => Date.UTC(yy, m, d, 12);
  // (20 nov., chasse-bugs) L'année la PLUS PROCHE de la réception (décembre → janvier, et l'inverse). Avant : toute date
  // passée de plus de 2 jours sautait à l'an prochain — « d'ici le 16 nov. » lu le 20 nov. devenait le 16 nov. 2027
  // (mesuré, audit-retours-emails E2) : un retour en retard affiché « dans un an ».
  let y = y0;
  for (const yy of [y0 - 1, y0 + 1]) if (Math.abs(midi(yy) - r) < Math.abs(midi(y) - r)) y = yy;
  if (new Date(midi(y)).getUTCDate() !== d) return null;            // 31 avril (29 février d'une autre année)
  const finUtc = Date.UTC(y, m, d, 23, 59, 59);
  const ms = finUtc - decalageParis(midi(y)) * 60000;
  const jourIso = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  return { iso: new Date(ms).toISOString(), jour: jourIso };
}

// (1er déc.) « novembre 15, 13:21 » (mois puis jour, l'heure de Paris) ou « 15 nov. [13:21] » ⇒ `{ iso, jour }` — l'instant
// ÉCRIT (l'heure lue, sinon la fin du jour), l'année la plus proche de la réception. Illisible ⇒ null (jamais deviné).
export function limiteDuSignalement(texte, recuLe) {
  const t = espaces(texte).replace(/\.$/, '');
  const m = /^([a-zéèûô]+)\.?\s+(\d{1,2})(?:\s*,?\s*(\d{1,2})\s*[:h]\s*(\d{2}))?$/i.exec(t) || null;
  const n = m ? null : /^(\d{1,2})(?:er)?\s+([a-zéèûô]+)\.?(?:\s*,?\s*(?:à\s*)?(\d{1,2})\s*[:h]\s*(\d{2}))?$/i.exec(t);
  const jour = m ? m[2] : n ? n[1] : null, mois = m ? m[1] : n ? n[2] : null;
  const hh = m ? m[3] : n ? n[3] : null, mi = m ? m[4] : n ? n[4] : null;
  if (!jour || !mois) return null;
  const l = limiteDuJour(jour, mois, recuLe);
  if (!l) return null;
  if (hh == null) return l;
  const H = Number(hh), M = Number(mi);
  if (!(H >= 0 && H <= 23 && M >= 0 && M <= 59)) return null;
  const [y, mo, d] = l.jour.split('-').map(Number);
  const local = Date.UTC(y, mo - 1, d, H, M);
  return { iso: new Date(local - decalageParis(local) * 60000).toISOString(), jour: l.jour };
}

// ── La conversation d'un e-mail Vinted : directe ou dans un lien de suivi ──
const INBOX = /vinted\.[a-z.]{2,8}(?:\/|%2F)inbox(?:\/|%2F)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{3,20})(?![0-9a-z-])/gi;
const SUIVI = /links\.vinted\.com\/(?:e\/)?t\/([A-Za-z0-9_\-+/]{16,}={0,2})/g;
function base64(b) {
  const n = str(b).replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, '');
  const p = n + '='.repeat((4 - (n.length % 4)) % 4);
  try {
    if (typeof atob === 'function') { const bin = atob(p); try { return decodeURIComponent(escape(bin)); } catch (_) { return bin; } }
  } catch (_) { /* tronqué : on essaie sans la fin */ }
  try { if (typeof Buffer !== 'undefined') return Buffer.from(p, 'base64').toString('utf8'); } catch (_) {}
  // Un jeton coupé (corps tronqué) : on décode ce qui tient en blocs entiers.
  try { const q = n.slice(0, n.length - (n.length % 4)); return typeof atob === 'function' ? atob(q) : ''; } catch (_) { return ''; }
}
export function conversationDuCorps(texte) {
  const t = str(texte).replace(/=\r?\n/g, '').replace(/&amp;/g, '&');
  const vus = new Set();
  for (const m of t.matchAll(INBOX)) vus.add(m[1].toLowerCase());
  for (const m of t.matchAll(SUIVI)) { const d = base64(m[1]); for (const k of d.matchAll(INBOX)) vus.add(k[1].toLowerCase()); }
  return vus.size === 1 ? [...vus][0] : '';                        // deux conversations : on ne choisit pas
}

// (30 nov., capture de Julien : « Litige · délai non lu » SANS article à côté de « Litige · N°124 · … » — le même litige deux
// fois) Le n° de TRANSACTION écrit dans l'e-mail (lien `…/transactions/<n°>`, en clair ou dans un lien de suivi) : une
// identité (§5), comme la conversation. Deux n° différents ⇒ aucun (on ne choisit pas).
const TX_LIEN = /vinted\.[a-z.]{2,8}(?:\/|%2F)(?:member(?:\/|%2F))?transactions?(?:\/|%2F)(\d{6,20})(?!\d)/gi;
export function transactionDuCorps(texte) {
  const t = str(texte).replace(/=\r?\n/g, '').replace(/&amp;/g, '&');
  const vus = new Set();
  for (const m of t.matchAll(TX_LIEN)) vus.add(m[1]);
  for (const m of t.matchAll(SUIVI)) { const d = base64(m[1]); for (const k of d.matchAll(TX_LIEN)) vus.add(k[1]); }
  return vus.size === 1 ? [...vus][0] : '';
}
// (30 nov.) Pourquoi une ligne n'a pas de date limite : Vinted n'en ÉCRIT aucune pour ces genres (mesuré le 3 nov. : ni
// l'e-mail « problème », ni « annuler », ni la transaction 440/430 n'en portent) — l'écran le dit au lieu de « délai non lu ».
// Rend 'vinted-aucun' · 'suspendue' · 'non-lu' (une date existe d'ordinaire mais n'a pas été lue) · null (date lue).
export function raisonSansDelai(l) {
  if (!l || (l.limite && isFinite(Date.parse(l.limite)))) return null;
  if (l.genre === 'suspendue') return 'suspendue';
  if (l.plateforme !== 'ebay' && (l.genre === 'probleme' || l.genre === 'annulation' || (l.genre === 'retour' && l.sens === 'vente'))) return 'vinted-aucun';
  return 'non-lu';
}

// ── Un e-mail → une ligne brute (ou null si ce n'est pas un litige) ────────
// `row` : { id, subject, receivedAt, brut? } (projection de `email_inconnu_*`
// ou `email_achat_*` ; `brut` peut manquer).
export function litigeDEmail(row) {
  const r = row || {};
  const sujet = espaces(r.subject);
  if (!sujet || r.type === 'reclasse') return null;   // (15 nov.) reclassé : sa ligne rangée compte, une fois
  const recu = str(r.receivedAt);
  const texte = espaces(texteDuBrut(r.brut) || '');
  const conv = conversationDuCorps(texteDuBrut(r.brut) || r.brut || '');
  const txM = transactionDuCorps(texteDuBrut(r.brut) || r.brut || '');
  let m;
  if ((m = SUJET_PROBLEME.exec(sujet))) {
    return { source: 'email', emailId: str(r.id), genre: 'probleme', sens: 'vente', article: m[1].slice(0, 140), qui: '', raison: '', conv, txMail: txM, limite: null, recuLe: recu };
  }
  if ((m = SUJET_SIGNALE.exec(sujet))) {
    const l = m[2] ? limiteDuSignalement(m[2], recu) : null;
    return { source: 'email', emailId: str(r.id), genre: 'probleme', sens: 'vente', article: m[1].replace(/^[«"“\s]+|[»"”\s]+$/g, '').slice(0, 140), qui: '', raison: '', conv, txMail: txM, limite: l ? l.iso : null, limiteJour: l ? l.jour : null, recuLe: recu };
  }
  if (SUJET_ANNULATION.test(sujet)) {
    const a = /(\S+)\s+souhaiterait annuler l['’]achat de l['’]article\s+(.+?)\s+pour la raison suivante\s*:\s*["«“]?\s*([^"»”]{0,140}?)\s*["»”]/i.exec(texte)
      || /(\S+)\s+souhaiterait annuler l['’]achat de l['’]article\s+(.+?)(?:\s+pour la raison|\.\s|$)/i.exec(texte);
    return { source: 'email', emailId: str(r.id), genre: 'annulation', sens: 'vente', article: a ? a[2].slice(0, 140) : '', qui: a ? a[1].slice(0, 60) : '', raison: a && a[3] ? a[3].slice(0, 140) : '', conv, txMail: txM, limite: null, recuLe: recu };
  }
  if ((m = SUJET_RETOUR_ACHAT.exec(sujet))) {
    const l = limiteDuJour(m[1], m[2], recu);
    return { source: 'email', emailId: str(r.id), genre: 'retour', sens: 'achat', article: m[3].slice(0, 140), qui: '', raison: '', conv, txMail: txM, limite: l ? l.iso : null, limiteJour: l ? l.jour : null, recuLe: recu };
  }
  return null;
}

// La requête des e-mails (projection, lecture seule) : ceux gardés entiers ou
// rangés en achat, des 90 derniers jours, aux trois sujets mesurés.
export const MAX_EMAILS_LITIGES = 80;
// (15 nov., lot retours) + les avis rangés (`email_retourdemande_*`, leurs scalaires) et les
// bordereaux de retour encore gardés « inconnu » (src/retoursAchat.js `bordereauDuGarde` les relit
// en attendant leur reclassement) ; `type` dit une ligne déjà reclassée (sautée : sa ligne rangée compte).
// ⚠️ (4 déc., erreurs de prod) LA REQUÊTE D'AVANT TOMBAIT EN DÉLAI DÉPASSÉ (500, `statement timeout` 8 s, mesuré 2,8–9,1 s) :
// elle filtrait sur `data->>receivedAt` / `data->>subject` — Postgres décompresse alors `data` de CHAQUE ligne de la table
// (16 400 lignes, 41 800 blocs lus, le filtre sur l'id est évalué EN DERNIER) — et projetait `brut` sur toutes les lignes
// gardées. Désormais trois passes, chacune sur ce qui est petit :
//   1. `requeteEmailsLitiges` : les IDENTIFIANTS seuls, filtrés sur `meta->>receivedAt` / `meta->>subject` (colonne
//      scalaire remplie par le déclencheur `vrm_meta`, migration 004 : 1 730 blocs, 71 ms mesurés au lieu de 367 ms) ;
//   2. `requeteEmailsLitigesSansMeta` : `vrm_meta` NE GARDE PAS une chaîne de plus de 600 octets — un sujet très long
//      n'est pas dans `meta`. Ces lignes-là (aucune le 4 déc., 2 641/2 641 dans `meta`) sont lues À PART, par un filtre
//      sur `meta` seul (jamais `data` dans le WHERE : l'ordre des filtres est celui de l'écriture), et triées ici par la
//      MÊME règle (sujet, 90 jours) ;
//   3. `requeteEmailsLitigesBruts(ids)` : la projection d'avant (`brut` compris), seulement pour les ≤ 80 lignes gardées.
export const SUJETS_LITIGES = '(Action requise.{1,4}probl|a signal. un probl|souhaite annuler son achat|Retourne ta commande|Bordereau de retour)';
// `.` de Postgres (`~`) prend aussi le saut de ligne : le même motif côté JS.
const RE_SUJETS_LITIGES = new RegExp(SUJETS_LITIGES.replace(/\./g, '[\\s\\S]'));
const IDS_LITIGES = 'or=(id.like.email_inconnu_*,id.like.email_achat_*,id.like.email_retourdemande_*)';
export const SELECT_EMAILS_LITIGES = 'id,subject:data->>subject,receivedAt:data->>receivedAt,brut:data->>brut,type:data->>type'
  + ',article:data->>article,limiteIso:data->>limiteIso,limiteJour:data->>limiteJour,conv:data->>conv,uid:data->>uid,account:data->>account';
const depuisLitiges = (maintenant) => new Date(maintenant - 90 * 86400000).toISOString();
export const requeteEmailsLitiges = (maintenant = Date.now()) => IDS_LITIGES
  + `&meta->>receivedAt=gte.${encodeURIComponent(depuisLitiges(maintenant))}`
  + '&meta->>subject=match.' + encodeURIComponent(SUJETS_LITIGES)
  + `&select=id&order=id.asc&limit=${MAX_EMAILS_LITIGES}`;
// (12 déc., audit de prod) BORNÉE : sans `limit`, une famille dont `meta` manquerait (déclencheur absent, sujets très
// longs) relirait toutes ses lignes à chaque ouverture. Pleine ⇒ « pas su » (il peut en rester : jamais une demi-liste).
export const MAX_SANS_META = 200;
export const requeteEmailsLitigesSansMeta = () => IDS_LITIGES
  + '&and=(or(meta->>subject.is.null,meta->>receivedAt.is.null))'
  + `&select=id,subject:data->>subject,receivedAt:data->>receivedAt&order=id.asc&limit=${MAX_SANS_META}`;
export const requeteEmailsLitigesBruts = (ids) => `id=in.(${(ids || []).map(encodeURIComponent).join(',')})&select=${SELECT_EMAILS_LITIGES}&order=id.asc`;
// Une ligne sans `meta` est-elle un e-mail de litige des 90 derniers jours ? (la règle de la passe 1, en JS)
export function emailLitigeSansMeta(row, maintenant = Date.now()) {
  const r = row || {};
  const recu = str(r.receivedAt);
  return !!recu && recu >= depuisLitiges(maintenant) && RE_SUJETS_LITIGES.test(str(r.subject));
}
// Les trois passes. `lire(query)` rend les lignes, ou `null` (pas su). Une passe ratée ⇒ `null` (jamais une demi-liste).
export async function lireEmailsLitiges(lire, maintenant = Date.now()) {
  const [a, b] = await Promise.all([lire(requeteEmailsLitiges(maintenant)), lire(requeteEmailsLitigesSansMeta())]);
  if (!Array.isArray(a) || !Array.isArray(b) || b.length >= MAX_SANS_META) return null;
  const ids = [...new Set([...a, ...b.filter((r) => emailLitigeSansMeta(r, maintenant))].map((r) => str(r && r.id)).filter(Boolean))]
    .sort().slice(0, MAX_EMAILS_LITIGES);
  if (!ids.length) return [];
  const rows = await lire(requeteEmailsLitigesBruts(ids));
  return Array.isArray(rows) ? rows : null;
}

// (4 déc., erreurs de prod) LA LECTURE PARTAGÉE PAR LES ÉCRANS. `c` = { v, at, p } (le cache de l'appelant) : une
// valeur fraîche (10 min) est rendue telle quelle ; une lecture EN COURS est partagée (trois écrans montés à 20 ms
// d'écart lançaient chacun la même requête) ; un échec (`null`, pas su) n'est gardé que 30 s — jamais 10 min.
export const LITIGES_FRAIS_MS = 10 * 60 * 1000;
export const LITIGES_ECHEC_MS = 30 * 1000;
export function lireEmailsLitigesPartage(lire, c, maintenant = Date.now()) {
  if (c.v !== undefined && maintenant - c.at < (c.v === null ? LITIGES_ECHEC_MS : LITIGES_FRAIS_MS)) return Promise.resolve(c.v);
  if (c.p) return c.p;
  const p = (async () => { let v; try { v = await lireEmailsLitiges(lire); } catch (_) { v = null; } return Array.isArray(v) ? v : null; })();
  c.p = p;
  p.then((v) => { if (c.p !== p) return; c.p = null; c.v = v; c.at = Date.now(); });
  return p;
}

// ── L'état d'une commande Vinted (liste « Mes ventes / Mes achats ») ───────
const RE_CLOS = /finalis|rembours|annul/i;
const RE_RETOUR = /retour\s*initi|retour\s*en\s*cours|retour\s*demand/i;
const RE_SUSPENDUE = /suspendu|litige|r[ée]clamation/i;
// (27 déc.) L'état écrit par Vinted dit-il un litige ? La même règle que les litiges ci-dessus, pour la case « Litiges » de Ventes.
export const statutEnLitige = (st) => RE_SUSPENDUE.test(String(st == null ? '' : st));
const RE_PARTI = /exp[ée]di|achemin|livr|d[ée]pos/i;
// <litige-clos-regle> (1er déc., fiabilité — Julien : « un litige alors que l'argent a été reçu, inadmissible ») L'ÉTAT
// PROUVÉ LE PLUS AVANCÉ GAGNE. Mesuré chez lui (lecture seule) : la liste « Mes ventes » lue le 23 nov. disait encore
// « Retour initié », un e-mail « Action requise : problème » du 18 nov. ouvrait un litige — et l'e-mail « Transaction
// finalisée » du 26 nov. (même n° de transaction) prouvait l'argent versé. La liste n'étant plus relue (lecture des ventes
// en échec depuis le 23 nov.), la ligne restait « Litige » à vie. Une vente est CLOSE quand :
//   · la liste le dit (finalisée, remboursée, annulée — la règle de toujours) ;
//   · OU le détail de la transaction dit 450 « Commande finalisée » (`etat.s`) ;
//   · OU l'argent est VERSÉ (`versee`, LA règle `datesDeVersement` de l'app : 450, relevé, conversation, e-mail finalisée).
// Vinted ne verse l'argent qu'une fois le litige tranché : une vente payée n'a plus de litige ouvert.
export function commandeClose(o, { etat = null, versee = false } = {}) {
  if (!o) return false;
  if (versee === true) return true;
  if (etat && Number(etat.s) === 450) return true;
  const tus = str(o.transaction_user_status).toLowerCase();
  return tus === 'completed' || tus === 'failed' || tus === 'canceled' || tus === 'cancelled' || RE_CLOS.test(str(o.status));
}
// </litige-clos-regle>
// <litige-etat-perime> (1er déc., audit des données) UN 440/430 LU IL Y A LONGTEMPS N'EST PAS UN LITIGE SÛR. Mesuré chez
// Julien : 9 détails de transaction (vendeur) figés à « Retour initié » (440) depuis août–octobre — tous finalisés ou
// remboursés depuis, d'après la liste. Quand SEUL le détail de transaction dit le litige (la liste ne le dit pas) et
// que ce détail a été lu il y a plus de LITIGE_ETAT_PERIME_J jours (ou à une date inconnue), la ligne est « à confirmer »
// avec son âge — jamais « Litige » avec assurance. La relecture du détail (ou de la liste) tranche. </litige-etat-perime>
export const LITIGE_ETAT_PERIME_J = 7;
export function ageEtatJours(etat, maintenant = Date.now()) {
  const t = etat ? Date.parse(str(etat.cap || etat.su || '')) : NaN;
  return isFinite(t) ? Math.max(0, Math.floor((maintenant - t) / 86400000)) : null;
}
// Le genre de litige que la commande dit ELLE-MÊME (liste, puis transaction).
export function genreDeCommande(o, etat, versee = false) {
  if (!o || commandeClose(o, { etat, versee })) return null;
  const st = str(o.status);
  if (RE_RETOUR.test(st)) return 'retour';
  if (RE_SUSPENDUE.test(st)) return 'suspendue';
  const s = etat && isFinite(Number(etat.s)) ? Number(etat.s) : null;
  if (s === 440) return 'retour';
  if (s === 430) return 'suspendue';
  return null;
}

// ── Le geste : un lien vers le site, et ses mots ──────────────────────────
export const LIBELLE_GENRE = {
  probleme: 'Litige', annulation: 'Annulation demandée', retour: 'Retour', suspendue: 'Transaction suspendue',
};
export function gesteDe(l) {
  // (24 déc., ebay-litiges) un retour eBay (son n° chez eBay) se traite DANS VRM (eBay › Clients) : `vrm` le désigne ; l'écran
  // l'ouvre (src/ebay/gesteLitige.js) et garde `url` pour ce que VRM ne sait pas faire.
  if (l.plateforme === 'ebay') return { libelle: 'Répondre sur eBay', url: l.returnId ? `https://www.ebay.fr/rt/ReturnDetails?returnId=${encodeURIComponent(l.returnId)}` : 'https://www.ebay.fr/mye/myebay/v2/sold',
    ...(/^\d{1,24}$/.test(str(l.returnId)) ? { vrm: { sorte: 'retour', id: str(l.returnId), compte: str(l.compte || 'principal') } } : {}) };
  const url = l.conv ? `https://www.vinted.fr/inbox/${encodeURIComponent(l.conv)}` : (l.tx ? `https://www.vinted.fr/member/transactions/${encodeURIComponent(l.tx)}` : '');
  const libelle = l.genre === 'annulation' ? 'Accepter ou refuser sur Vinted'
    : l.genre === 'probleme' ? 'Répondre sur Vinted'
    : l.genre === 'retour' && l.sens === 'achat' ? 'Renvoyer sur Vinted'
    : l.genre === 'retour' ? 'Suivre le retour sur Vinted'
    : 'Voir sur Vinted';
  return { libelle, url: url || 'https://www.vinted.fr/inbox' };
}

// La conversation → LA commande (une seule, sinon personne).
function parConversation(conv, liste) {
  const c = str(conv).toLowerCase();
  if (!c) return null;
  const vus = new Map();
  for (const o of liste || []) if (o && o.conversation_id != null && str(o.conversation_id).toLowerCase() === c) vus.set(str(o.transaction_id), o);
  return vus.size === 1 ? [...vus.values()][0] : null;
}

// Le n° de transaction → LA commande.
function parTransaction(tx, liste) {
  const t = str(tx);
  if (!t) return null;
  for (const o of liste || []) if (o && o.transaction_id != null && str(o.transaction_id) === t) return o;
  return null;
}

// ── LA RÈGLE ───────────────────────────────────────────────────────────────
// `ventes`, `achats` : listes Vinted (`undefined` pas encore lu · `null` pas su).
// `emails` : lignes d'e-mail (même convention). `etats(tx)` : l'état de la
// transaction ({ s }) ou null. `numeroDe(o)` : le N° d'une vente par identité.
// `ebay` : retours eBay lus `{ retour, compte, num }` (même convention).
// `versee(tx)` : vrai si l'argent de CETTE vente est versé (preuve datée) — une vente payée n'a plus de litige ouvert.
export function litigesEnCours({ ventes, achats, emails, etats, numeroDe, ebay, maintenant, versee = null } = {}) {
  const now = isFinite(maintenant) ? maintenant : Date.now();
  if (ventes === undefined && achats === undefined && emails === undefined) return { etat: 'encours', lignes: [], manques: [] };
  const manques = [];
  if (ventes === null) manques.push('tes ventes Vinted');
  if (achats === null) manques.push('tes achats Vinted');
  if (emails === null) manques.push('tes e-mails Vinted');
  if (ebay === null) manques.push('tes retours eBay');
  if (ventes === null && achats === null && emails === null) return { etat: 'passu', lignes: [], manques };
  const V = Array.isArray(ventes) ? ventes : [], A = Array.isArray(achats) ? achats : [];
  const parCle = new Map();
  // (22 déc., nouveau-fin) `captureLe` : l'heure où le litige est APPARU dans une donnée lue — la date que Vinted pose sur l'état de
  // SA transaction (`su`), la réception de l'e-mail, la date du retour eBay. Jamais la date de la vente, jamais `updated_at`, jamais
  // l'heure de la relecture (`cap`, qui avance à chaque lecture : la ligne se rallumerait sans rien de neuf). Rien de lu ⇒ null.
  // Deux sources pour la même identité ⇒ la plus RÉCENTE (un nouvel e-mail sur un litige connu est une nouveauté). Sert à « Nouveau ».
  const plusRecent = (a, b) => { const x = Date.parse(str(a)), y = Date.parse(str(b)); return !Number.isFinite(x) ? (Number.isFinite(y) ? b : null) : !Number.isFinite(y) || x >= y ? a : b; };
  const poser = (l) => {
    const p = parCle.get(l.cle);
    if (!p) { parCle.set(l.cle, l); return; }
    l = { ...l, captureLe: plusRecent(p.captureLe, l.captureLe) };
    // Une même identité vue deux fois (la commande ET l'e-mail) : une ligne. Le
    // genre de l'e-mail est plus précis (« Litige », « Annulation ») ; une date
    // LUE l'emporte sur aucune ; jamais une date inventée.
    parCle.set(l.cle, { ...p, ...Object.fromEntries(Object.entries(l).filter(([, v]) => v != null && v !== '')), genre: l.source === 'email' ? l.genre : p.genre, limite: p.limite || l.limite || null, limiteJour: p.limiteJour || l.limiteJour || null, source: p.source === l.source ? p.source : 'commande+email', recuLe: [p.recuLe, l.recuLe].filter(Boolean).sort()[0] || null });
  };
  const ligneCommande = (o, sens, genre, extra = {}) => {
    const tx = str(o.transaction_id);
    return { cle: 'v:' + tx, plateforme: 'vinted', sens, genre, tx, conv: str(o.conversation_id), commande: o, titre: str(o.title), compte: o._acc || null,
      num: sens === 'vente' && typeof numeroDe === 'function' ? (numeroDe(o) || null) : null, limite: null, source: 'commande', recuLe: str(o.date) || null,
      captureLe: (() => { const e = etats && o && o.transaction_id != null ? etats(str(o.transaction_id)) : null; return e && Number.isFinite(Date.parse(str(e.su))) ? str(e.su) : null; })(), ...extra };
  };
  // 1. Ce que la commande dit d'elle-même.
  const payee = (o) => typeof versee === 'function' && o && o.transaction_id != null && versee(str(o.transaction_id)) === true;
  const etatDe = (o) => (etats && o && o.transaction_id != null ? etats(str(o.transaction_id)) : null);
  for (const o of V) {
    const e = etatDe(o), g = genreDeCommande(o, e, payee(o));
    if (!g || o.transaction_id == null) continue;
    // La liste elle-même dit le retour / la suspension : un fait de la liste (sa fraîcheur est dite ailleurs). Sinon, seul
    // le détail de transaction le dit : périmé (ou non daté) ⇒ « à confirmer », avec son âge.
    const parListe = RE_RETOUR.test(str(o.status)) || RE_SUSPENDUE.test(str(o.status));
    const age = parListe ? null : ageEtatJours(e, now);
    const aConfirmer = !parListe && (age == null || age > LITIGE_ETAT_PERIME_J);
    poser(ligneCommande(o, 'vente', g, aConfirmer ? { aConfirmer: true, ageEtatJ: age } : {}));
  }
  for (const o of A) { const g = genreDeCommande(o, null); if (g && o.transaction_id != null) poser(ligneCommande(o, 'achat', g)); }
  // 2. Les e-mails : reliés par leur conversation, sinon seuls.
  for (const row of (Array.isArray(emails) ? emails : [])) {
    const e = litigeDEmail(row); if (!e) continue;
    // (30 nov.) Le n° de transaction de l'e-mail d'abord (une identité), puis sa conversation.
    const o = (e.txMail ? (parTransaction(e.txMail, e.sens === 'vente' ? V : A) || parTransaction(e.txMail, e.sens === 'vente' ? A : V)) : null)
      || (e.conv ? (parConversation(e.conv, e.sens === 'vente' ? V : A) || parConversation(e.conv, e.sens === 'vente' ? A : V)) : null);
    if (o) {
      if (commandeClose(o)) continue;                                  // clos : la commande le PROUVE
      if (V.includes(o) && commandeClose(o, { etat: etatDe(o), versee: payee(o) })) continue;   // (1er déc.) 450 lu ou argent versé
      // Une annulation demandée sur une vente déjà partie : la question est passée.
      if (e.genre === 'annulation' && RE_PARTI.test(str(o.status))) continue;
      const sens = V.includes(o) ? 'vente' : 'achat';
      poser({ ...ligneCommande(o, sens, e.genre), aConfirmer: false, ageEtatJ: null, source: 'email', emailId: e.emailId, qui: e.qui, raison: e.raison, limite: e.limite, limiteJour: e.limiteJour || null, recuLe: e.recuLe || null, article: e.article,
        captureLe: plusRecent(ligneCommande(o, sens, e.genre).captureLe, e.recuLe || null) });
      continue;
    }
    const cle = e.conv ? 'c:' + e.conv : 'e:' + e.emailId;
    const ageJ = (now - (Date.parse(e.recuLe) || now)) / 86400000;
    poser({ cle, plateforme: 'vinted', sens: e.sens, genre: e.genre, tx: '', conv: e.conv, commande: null, titre: e.article, compte: null, num: null,
      limite: e.limite, limiteJour: e.limiteJour || null, source: 'email', emailId: e.emailId, qui: e.qui, raison: e.raison, recuLe: e.recuLe || null, captureLe: e.recuLe || null, ancien: ageJ > LITIGE_EMAIL_MAX_J });
  }
  // 3. eBay : les retours ouverts (Post-Order), la date de la réponse attendue si eBay la donne.
  for (const x of (Array.isArray(ebay) ? ebay : [])) {
    const r = x && x.retour; if (!r || !r.returnId) continue;
    const e = str(r.etat).toUpperCase();
    if (r.rembourse || /^(CLOSED|RETURN_CLOSED|REFUND_ISSUED|CLOSED_WITH_REFUND)$/.test(e)) continue;
    const lim = r.limite && isFinite(Date.parse(r.limite)) ? new Date(Date.parse(r.limite)).toISOString() : null;
    poser({ cle: 'ebay:' + r.returnId, plateforme: 'ebay', sens: 'vente', genre: 'retour', tx: '', returnId: str(r.returnId), orderId: str(r.orderId), conv: '', commande: null,
      titre: str(r.titre), compte: x.compte || null, num: x.num ? str(x.num) : null, limite: lim, source: 'ebay', qui: str(r.acheteur), raison: str(r.motif), recuLe: r.date || null, captureLe: r.date || null });
  }
  const lignes = [...parCle.values()].map((l) => {
    const lm = l.limite ? Date.parse(l.limite) : NaN;
    // Une date LUE passée depuis plus d'un jour : l'échéance est derrière (Vinted
    // a tranché) — repliée, jamais cachée.
    const depassee = isFinite(lm) && now - lm > 86400000;
    const presse = isFinite(lm) && !depassee && lm - now < LITIGE_PRESSE_H * 3600000;
    return { ...l, ancien: !!l.ancien || depassee, depassee, presse, geste: gesteDe(l) };
  });
  const rang = (l) => (l.ancien ? 1e15 : 0) + (isFinite(Date.parse(l.limite)) ? Date.parse(l.limite) : 1e14 + (now - (Date.parse(l.recuLe) || 0)));
  lignes.sort((a, b) => rang(a) - rang(b));
  // (29 déc., revue) une source ENCORE EN LECTURE (`undefined`) n'est ni lue ni vide : nommée (`enLecture`), pour que l'écran dise
  // « lecture en cours » et que le nombre ne se publie pas (un e-mail orphelin compté litige avant que les ventes arrivent, ou
  // « aucun litige » avant les e-mails).
  const enLecture = [['ventes', ventes], ['achats', achats], ['emails', emails]].filter(([, v]) => v === undefined).map(([k]) => k);
  return { etat: 'lu', lignes, manques, enLecture };
}

// Les lignes d'une vente (son tiroir) : par sa transaction ou sa conversation.
export function litigeDeVente(res, o) {
  if (!res || res.etat !== 'lu' || !o) return null;
  const tx = str(o.transaction_id), conv = str(o.conversation_id).toLowerCase();
  return res.lignes.find((l) => (tx && l.tx === tx) || (conv && l.conv && l.conv.toLowerCase() === conv)) || null;
}

// La date limite écrite comme l'écran la dit : « 14 nov. » ; null ⇒ « délai non lu ».
export function texteLimite(l) {
  const ms = l && l.limite ? Date.parse(l.limite) : NaN;
  if (!isFinite(ms)) return null;
  try { return new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }); } catch (_) { return null; }
}
