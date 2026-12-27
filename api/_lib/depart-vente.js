// ─────────────────────────────────────────────────────────────────────────────
// « CETTE VENTE VINTED ATTEND-ELLE ENCORE MON ENVOI ? » — UNE RÈGLE (8 nov.).
// Pure : aucune lecture réseau, aucune écriture. Importée TELLE QUELLE par l'app
// (Colis, Ma journée, la cloche `vrm_colis_aposter`, Ventes, la loupe) et par le
// serveur (api/widget.js, api/ship-reminders.js : widget, rappels, bilan), §11.
//
// Julien (8 nov.) : « J'ai expédié des colis, c'est encore marqué qu'il faut que
// je les expédie. C'est inadmissible. Chaque donnée doit avoir du sens et être au
// bon endroit. » Ses listes Vinted étaient figées (« Bordereau envoyé ») : les
// AUTRES preuves de départ existaient, mais seul l'écran Colis en lisait une
// partie ; le widget et les rappels n'en lisaient presque aucune.
//
// LA RÈGLE — une vente que Vinted dit « à expédier » (`aExpedier`, la règle qui
// reste celle de chaque côté) N'ATTEND PLUS l'envoi dès qu'UNE preuve SÛRE, PAR
// IDENTITÉ, dit qu'elle est partie :
//   1. « Colis fait » (`vinted_ship_done`, par n° de transaction) ;
//   2. « expédié » à la main sur son bordereau (`vinted_bords_shipped`, clé du
//      bordereau = transaction || n° de suivi || numéro) ;
//   3. « traité » depuis le panneau de l'extension (`panel_bords_done`, même clé) ;
//   4. un e-mail du transporteur (dépôt, en route, arrivé, livré, reparti) pour le
//      n° de suivi EXACT du bordereau de CETTE transaction ;
//   5. la prise en charge lue chez le transporteur (`depart_*`,
//      api/_lib/depart-colis.js).
// Le statut Vinted qui n'attend plus l'envoi est la 6e preuve : il vit dans
// `aExpedier` lui-même (une vente qui n'est pas « à expédier » n'est jamais
// comptée).
//
// CE QUI NE PROUVE RIEN (« pas su » ne vaut pas « parti ») :
//   · un e-mail « info », un e-mail dont le sujet ne parle QUE du bordereau
//     (« Ton bordereau d'envoi » = une étiquette créée, pas un colis déposé) ;
//   · un n° de suivi porté par DEUX ventes, ou aussi par un ACHAT (`entrants`) :
//     ambigu ⇒ rien n'est déduit, ni de l'e-mail ni du transporteur ;
//   · un e-mail marqué ENTRANT (`sens: 'entrant'`) : le colis d'un achat ne fait
//     jamais partir une vente ;
//   · un e-mail daté plus d'un jour AVANT la vente (ou son bordereau) : il
//     contredit l'identité ;
//   · le titre, la marque, la taille : JAMAIS (§5). 50 ventes au même titre ⇒
//     seule celle dont le n° est prouvé sort.
//   · imprimer un bordereau (règle de l'app depuis août) ;
//   · une lecture ratée (lignes `null`) ⇒ cette preuve manque, rien d'autre.
// Une vente annulée / remboursée n'est jamais « à envoyer » : c'est `aExpedier`
// qui le dit, cette règle ne la remet jamais nulle part.
// ─────────────────────────────────────────────────────────────────────────────
import { normaliserSuivi } from './etat-colis-email.js';
import { departProuve, suivisAmbigus, jourCourtParis, TOLERANCE_AVANT_VENTE_MS } from './depart-colis.js';
import { nomTransporteur } from './transporteurs.js';
import { relierRecues, REQ_RECUES, REQ_ACHETEURS } from './recues-relier.js';

const msDe = (v) => { if (Number.isFinite(v)) return v; const x = Date.parse(String(v || '')); return Number.isFinite(x) ? x : null; };
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

// La clé d'un bordereau — la MÊME que `bordKey` de l'app et `bKey` du widget.
// (11 nov., lot DJ3 — Julien : « Tout imprimer » proposait une paire DÉJÀ DÉPOSÉE) Le n° du bordereau
// de CETTE transaction : celui de son e-mail, sinon celui lu sur SON étiquette (`suiviPdf`, le PDF de la
// même transaction). Mesuré le 11 nov. : 134 bordereaux sur 237 n'ont aucun n° dans l'e-mail ; l'e-mail
// de dépôt de leur n° ne pouvait rien prouver. Identité seulement : jamais un n° d'une autre vente.
export const suiviDuBord = (b) => (b ? (String(b.suivi || '').trim() || String(b.suiviPdf || '').trim()) : '');
export const cleBordereau = (b) => (b ? String(b.transaction || b.suivi || b.numero || '') : '');

// Les états d'un e-mail qui prouvent que le colis est DANS le réseau.
const ETATS_PARTI = new Set(['transit', 'available', 'delivered', 'retour']);
// Un sujet de DÉPÔT (le colis est entre les mains du transporteur)…
const SUJET_DEPOT = /entre de bonnes mains|preuve de d[ée]p[ôo]t|confirmation du d[ée]p[ôo]t|d[ée]p[ôo]t de (?:votre|ton) colis|colis (?:est|a [ée]t[ée]) d[ée]pos[ée]/i;
// … et un sujet qui ne parle QUE de l'étiquette (rien n'est déposé).
const SUJET_ETIQUETTE = /bordereau|[ée]tiquette/i;

const champ = (l, long, court) => (l[long] != null ? l[long] : l[court]);
// Une ligne d'e-mail (forme de l'app — `status`, `suivi`, `subject`… — ou les
// scalaires du serveur — `s`, `su`, `sj`…) ⇒ { suivi, status, sujet, sens,
// carrier, at } ou null.
export function preuveDeLigne(l) {
  if (!l || typeof l !== 'object') return null;
  const suivi = normaliserSuivi(champ(l, 'suivi', 'su'));
  if (!suivi) return null;
  const status = String(champ(l, 'status', 's') || '');
  if (!ETATS_PARTI.has(status)) return null;
  const sens = champ(l, 'sens', 'se');
  if (sens === 'entrant') return null;
  const sujet = String(champ(l, 'subject', 'sj') || '');
  // « Ton bordereau d'envoi » seul : une étiquette, pas un départ.
  if (SUJET_ETIQUETTE.test(sujet) && !SUJET_DEPOT.test(sujet) && status === 'transit') return null;
  const at = msDe(champ(l, 'emailAt', 'ea')) ?? msDe(champ(l, 'receivedAt', 'r'));
  return { suivi, status, sujet, depot: SUJET_DEPOT.test(sujet), carrier: String(champ(l, 'carrier', 'c') || ''), at };
}
// ── (28 nov.) LA PREUVE PAR LE N° DE TRANSACTION D'UN E-MAIL ────────────────
// Julien (28 nov.) : « l'extension n'était pas chargée sur un compte ; une paire VENDUE ET DÉJÀ
// EXPÉDIÉE, VRM me proposait encore d'imprimer le bordereau […] tout doit se mettre à jour
// automatiquement SANS l'extension. » Un e-mail de Vinted sur une VENTE porte souvent le n° de
// CETTE transaction (le lien `/transactions/{tx}`, « N° de transaction : … ») et pas le n° de suivi.
// Ce n° est une IDENTITÉ (§5) : il ne désigne qu'une vente. Mais il ne prouve un DÉPART que si le
// SUJET le CONSTATE (« a été expédié », « est en route », « déposé », « livré », « reçu »…) — jamais
// un rappel (« Expédie-le », « N'oublie pas », « avant le… », « bordereau », « étiquette ») : le
// même e-mail qui demande d'envoyer porte aussi le n° de la transaction.
const SUJET_CONSTATE_TX = /entre de bonnes mains|preuve de d[ée]p[ôo]t|confirmation du d[ée]p[ôo]t|(?:a\s+[ée]t[ée]|est\s+(?:bien\s+)?)\s*(?:d[ée]pos[ée]e?|exp[ée]di[ée]e?|envoy[ée]e?|livr[ée]e?|re[çc]ue?|retir[ée]e?|arriv[ée]e?|pris\s+en\s+charge)(?![a-zà-ÿ])|est\s+en\s+(?:route|chemin|transit|cours\s+de\s+livraison)|(?:a|ont)\s+(?:bien\s+)?re[çc]u/i;
const SUJET_PAS_ENCORE_TX = /n['’]oublie|pense\s+[àa]|exp[ée]diez|exp[ée]die[\s-]+(?:le|la|ton|ta|votre)\b|[àa]\s+exp[ée]dier|avant\s+le|rappel|bordereau|[ée]tiquette|dernier\s+jour|il\s+(?:te|vous)\s+reste|d[ée]lai|bient[ôo]t|va\s+[êe]tre|sera\b|annul|rembours|pas\s+(?:encore|été|ete)|n['’](?:a|est)\s+pas|\?/i;
export const txDeLigne = (l) => { const t = String((l && (l.transaction != null ? l.transaction : l.tx)) || '').trim(); return /^\d{6,20}$/.test(t) ? t : ''; };
export const sujetConstateDepart = (sujet) => { const s = String(sujet || ''); return !!s && SUJET_CONSTATE_TX.test(s) && !SUJET_PAS_ENCORE_TX.test(s); };
// Une ligne d'e-mail ⇒ { tx, status, sujet, carrier, at } ou null : son n° de transaction, un état
// qui dit le colis DANS le réseau, un sujet qui le constate, jamais un e-mail marqué entrant.
export function preuveTxDeLigne(l) {
  if (!l || typeof l !== 'object') return null;
  const tx = txDeLigne(l);
  if (!tx) return null;
  const status = String(champ(l, 'status', 's') || '');
  if (!ETATS_PARTI.has(status)) return null;
  if (champ(l, 'sens', 'se') === 'entrant') return null;
  const sujet = String(champ(l, 'subject', 'sj') || '');
  if (!sujetConstateDepart(sujet)) return null;
  const at = msDe(champ(l, 'emailAt', 'ea')) ?? msDe(champ(l, 'receivedAt', 'r'));
  return { tx, status, sujet, carrier: String(champ(l, 'carrier', 'c') || ''), at };
}
// tx → la PREMIÈRE preuve. `lignes` null ⇒ null (pas su).
export function preuvesEmailParTx(lignes) {
  if (!Array.isArray(lignes)) return null;
  const m = new Map();
  for (const l of lignes) {
    const p = preuveTxDeLigne(l);
    if (!p) continue;
    const a = m.get(p.tx);
    if (!a || (p.at != null && (a.at == null || p.at < a.at))) m.set(p.tx, p);
  }
  return m;
}
// (28 nov.) LA VENTE FINALISÉE : l'e-mail « Transaction finalisée » qui porte le n° de CETTE
// transaction (`email_final_*`, `transaction`), ou la date de versement de l'app (le détail 450) —
// l'acheteur a reçu la paire : elle est partie. `src` : [{ tx, at }], Map ou objet { tx → date } ;
// null ⇒ null (pas su).
export function finaliseesParTx(src) {
  if (src == null || typeof src !== 'object') return null;
  const m = new Map();
  const poser = (tx, at) => { const t = String(tx == null ? '' : tx).trim(); if (!/^\d{6,20}$/.test(t)) return; const ms = msDe(at); const a = m.get(t); if (!a || (ms != null && (a.at == null || ms < a.at))) m.set(t, { at: ms }); };
  if (src instanceof Map) for (const [tx, v] of src) poser(tx, v && typeof v === 'object' ? v.at : v);
  else if (Array.isArray(src)) for (const r of src) poser(r && (r.tx != null ? r.tx : r.transaction), r && (r.at != null ? r.at : r.receivedAt));
  else for (const [tx, v] of Object.entries(src)) poser(tx, v && typeof v === 'object' ? v.at : v);
  return m;
}

// ── (1er déc., « ventes expédiées ») VINTED A VU PARTIR LE COLIS — le détail de SA transaction ───────────
// Mesuré (lecture seule, 1er déc.) : `GET /api/v2/my_orders` répond 404 sur TOUS ses comptes depuis le 23 nov. (la
// liste des ventes n'est plus relue) ; `GET /api/v2/transactions/{n°}` répond 200. Le détail d'une transaction
// porte `transaction.user_side` et `transaction.shipment.status` ; formes relevées dans sa base (côté vendeur) :
// 200/230 « Bordereau d'envoi commandé / envoyé au vendeur » (rien n'est parti), 300 « Commande expédiée et en cours
// d'acheminement », 310 « colis déposé en bureau de Poste ou point relais », 400 « Commande livrée », 600 « Commande
// non réclamée - Retournée à l'expéditeur » (parti, revenu) ; 500 accompagne une annulation (rien n'est parti) ;
// 350 vu côté acheteur seulement (en route). Le colis est parti si CETTE transaction, lue côté VENDEUR, porte l'un de
// ces états — par son n° (l'identité de la vente), jamais par un titre. Lu côté acheteur, ou état inconnu ⇒ rien.
export const ETATS_ENVOI_PARTI = Object.freeze(['300', '310', '350', '400', '600']);
// `lignes` : [{ tx, side, ss, su, cap }] (le détail projeté : côté, `shipment.status`, `shipment.status_updated_at`,
// `capturedAt`) — `null` = pas su. Rend Map tx → { at, ss, lu } (`lu` : l'heure de la lecture) ou null.
export function expedieesParVinted(lignes) {
  if (!Array.isArray(lignes)) return null;
  const m = new Map();
  for (const l of lignes) {
    const tx = String((l && l.tx) == null ? '' : l.tx).trim();
    if (!/^\d{6,20}$/.test(tx) || String(l.side || '') !== 'seller') continue;
    const ss = String(l.ss == null ? '' : l.ss).trim();
    if (!ETATS_ENVOI_PARTI.includes(ss)) continue;
    m.set(tx, { at: msDe(l.su), ss, lu: msDe(l.cap) });
  }
  return m;
}

// n° → la PREMIÈRE preuve (la plus ancienne) : le jour où le colis a été vu
// partir. `lignes` null ⇒ null (pas su).
export function preuvesEmailParSuivi(lignes) {
  if (!Array.isArray(lignes)) return null;
  const m = new Map();
  for (const l of lignes) {
    const p = preuveDeLigne(l);
    if (!p) continue;
    const a = m.get(p.suivi);
    if (!a || (p.at != null && (a.at == null || p.at < a.at))) m.set(p.suivi, p);
  }
  return m;
}

const NOM_EMAIL = { mondialrelay: 'Mondial Relay', chronopost: 'Chronopost', vinted: 'Vinted Go', colissimo: 'Colissimo', relaiscolis: 'Relais Colis', ups: 'UPS', dpd: 'DPD', dhl: 'DHL', gls: 'GLS' };
const MOT_ETAT = { transit: 'en route', available: 'arrivé au point relais', delivered: 'livré', retour: 'reparti' };
// LA PHRASE vient de la même preuve que la décision (§5, « Les chiffres »).
export function phraseRaison(r) {
  if (!r) return '';
  const jour = r.at != null ? jourCourtParis(r.at) : '';
  const le = jour ? ` le ${jour}` : '';
  const du = jour ? ` du ${jour}` : '';
  if (r.type === 'colis-fait') return `Colis fait${le}`;
  if (r.type === 'expedie-main') return 'Marqué expédié à la main';
  if (r.type === 'panneau') return 'Traité depuis le panneau de l’extension';
  if (r.type === 'transporteur') return r.phrase || `Pris en charge${le}`;
  // (28 nov.) Par le n° de transaction de l'e-mail, et la vente finalisée.
  if (r.type === 'email-tx') return `E-mail Vinted « ${MOT_ETAT[r.status] || 'en route'} »${du}`;
  if (r.type === 'finalisee') return `Vente finalisée${le}`;
  if (r.type === 'vinted') return `Expédiée d’après Vinted${le}`;
  // (11 déc., colis-deduits) L'e-mail Vinted « <acheteur> a reçu sa commande », relié par identité.
  if (r.type === 'recue') return `Reçue par l’acheteur${le}`;
  if (r.type === 'email') {
    const nom = NOM_EMAIL[String(r.carrier || '').toLowerCase()] || '';
    if (r.depot) return `E-mail de dépôt${nom ? ' ' + nom : ''}${du}`;
    return `E-mail${nom ? ' ' + nom : ''} « ${MOT_ETAT[r.status] || 'en route'} »${du}`;
  }
  return '';
}

// (27 déc.) La même preuve, en court, pour une rangée qui montre DÉJÀ le transporteur (son logo et son nom) : « Déposé le 24 déc. ».
export function phraseCourte(r) {
  return r && r.type === 'email' && r.depot && r.at != null ? `Déposé le ${jourCourtParis(r.at)}` : ((r && r.phrase) || phraseRaison(r));
}

// ── LA RAISON D'UNE VENTE ───────────────────────────────────────────────────
// `tx` : son n° de transaction ; `bord` : SON bordereau (ou null) ; `ctx` :
//   shipDone {tx → horodatage}, bordsShipped {clé → 1}, panelBordsDone {clé → …},
//   preuvesEmail (Map n° → preuve, `preuvesEmailParSuivi`, null = pas su),
//   departs (Map n° → ligne `depart_`, null = pas su),
//   ambigus (Set des n° ambigus), venteMs (date de la vente, ms).
// Rend { type, at, phrase, … } ou null (rien de prouvé : elle attend toujours).
export function raisonDepartVente(tx, bord, ctx = {}) {
  const t = tx == null ? '' : String(tx);
  const shipDone = objet(ctx.shipDone), bordsShipped = objet(ctx.bordsShipped), panel = objet(ctx.panelBordsDone);
  const out = (r) => ({ ...r, tx: t, phrase: phraseRaison(r) });
  if (t && shipDone[t]) return out({ type: 'colis-fait', at: msDe(shipDone[t]) });
  const kb = bord ? cleBordereau(bord) : '';
  if (t && bordsShipped[t]) return out({ type: 'expedie-main', at: null });
  if (kb && bordsShipped[kb]) return out({ type: 'expedie-main', at: null });
  if (t && panel[t]) return out({ type: 'panneau', at: msDe(panel[t]) });
  if (kb && panel[kb]) return out({ type: 'panneau', at: msDe(panel[kb]) });
  const v = msDe(ctx.venteMs) ?? msDe(bord && bord.receivedAt);
  const avantVente = (at) => v != null && at != null && at < v - TOLERANCE_AVANT_VENTE_MS;
  // Les preuves par n° de suivi : le n° EXACT du bordereau de CETTE transaction.
  const k = normaliserSuivi(suiviDuBord(bord));
  const amb = ctx.ambigus;
  const ambigu = !!k && !!amb && (amb instanceof Set ? amb.has(k) : Array.isArray(amb) && amb.includes(k));
  if (k && !ambigu) {
    const pe = ctx.preuvesEmail instanceof Map ? ctx.preuvesEmail.get(k) : null;
    if (pe && !avantVente(pe.at)) return out({ type: 'email', at: pe.at, suivi: k, carrier: pe.carrier, status: pe.status, depot: pe.depot });
    const dp = ctx.departs ? departProuve(k, ctx.departs, { venteMs: v, ambigus: amb || null }) : null;
    if (dp) return out({ type: 'transporteur', at: dp.at, suivi: k, carrier: dp.carrier, phrase: dp.phrase });
  }
  // (28 nov.) Par le n° de TRANSACTION (l'identité de la vente elle-même) : un e-mail qui constate le
  // départ, ou la vente finalisée. Daté plus d'un jour avant la vente, il contredit l'identité ⇒ rien.
  if (t) {
    const px = ctx.preuvesEmailTx instanceof Map ? ctx.preuvesEmailTx.get(t) : null;
    if (px && !avantVente(px.at)) return out({ type: 'email-tx', at: px.at, carrier: px.carrier, status: px.status });
    const fz = ctx.finalisees instanceof Map ? ctx.finalisees.get(t) : null;
    if (fz && !avantVente(fz.at)) return out({ type: 'finalisee', at: fz.at });
    // (1er déc.) Le détail de CETTE transaction, lu côté vendeur, dit le colis parti (`expedieesParVinted`).
    const vx = ctx.expediees instanceof Map ? ctx.expediees.get(t) : null;
    if (vx && !avantVente(vx.at)) return out({ type: 'vinted', at: vx.at, ss: vx.ss });
    // (11 déc., colis-deduits) L'ACHETEUR A REÇU SA COMMANDE : l'e-mail Vinted relié à CETTE vente par son
    // n° de transaction, sa conversation ou le pseudo unique de l'acheteur (api/_lib/commande-recue.js
    // `relierRecues`). Le colis est arrivé chez lui : il est parti. Daté avant la vente ⇒ rien.
    const rx = ctx.recues instanceof Map ? ctx.recues.get(t) : null;
    if (rx && !avantVente(rx.at)) return out({ type: 'recue', at: rx.at, par: rx.par });
  }
  return null;
}

// ── TOUTES LES VENTES VINTED PARTIES PAR PREUVE ─────────────────────────────
// `txs` : les transactions que Vinted dit « à expédier » (ou toutes : une vente
// déjà partie chez Vinted n'est simplement pas consultée) ; `bordsParTx` :
// { tx → bordereau } (`bordsParTransaction`) ; `lignesEmail` : les lignes
// `email_track_*` (null = pas su) ; `departs` : Map n° → `depart_` ; `ventesMs` :
// { tx → ms } ; `entrants` : Set des n° d'ACHATS (ambigus).
// Rend Map tx → raison.
// (11 nov., lot DJ3) Le bordereau d'une transaction reçoit le n° lu sur SON étiquette (même n° de
// transaction, `vrm_bord_transporteurs.pdf[tx].s`) quand son e-mail n'en porte pas ; une étiquette
// captée sans e-mail devient le bordereau de sa transaction. Identité seulement.
export function bordsAvecEtiquettes(bordsParTx, etiquettes) {
  const bp = objet(bordsParTx);
  if (!etiquettes || typeof etiquettes !== 'object') return bp;
  let out = null;
  for (const [tx, e] of Object.entries(etiquettes)) {
    const s = e && typeof e.s === 'string' ? e.s.trim() : '';
    if (!s || !/^\d+$/.test(String(tx))) continue;
    const b = bp[tx];
    if (suiviDuBord(b)) continue;                              // l'e-mail porte déjà SON n°
    if (!out) out = { ...bp };
    out[tx] = b ? { ...b, suiviPdf: s } : { transaction: tx, suiviPdf: s, etiquetteSeule: true };
  }
  return out || bp;
}
// (11 déc., colis-deduits) `recues` : Map tx → { at, par } déjà reliée (`relierRecues`), ou, pour le serveur,
// `recuesLignes` (les lignes `email_recu_*`), `acheteurs` (le détail des transactions en cours) et `convParTx`
// ({ tx → conversation } de la liste des ventes) : la MÊME règle les relie ici, `txs` = les ventes en attente.
export function recuesDe({ recues = null, recuesLignes = null, acheteurs = null, convParTx = null, enAttente = null } = {}) {
  if (recues instanceof Map) return recues;
  const r = relierRecues(recuesLignes, { acheteurs, convParTx, enAttente });
  return r ? r.parTx : null;
}
export function ventesPartiesParPreuve({ txs = null, bordsParTx = {}, shipDone = {}, bordsShipped = {}, panelBordsDone = {}, lignesEmail = null, departs = null, ventesMs = null, entrants = null, etiquettes = null, finalisees = null, expediees = null, recues = null, recuesLignes = null, acheteurs = null, convParTx = null } = {}) {
  const bp = bordsAvecEtiquettes(bordsParTx, etiquettes);
  // (11 nov., lot DJ3) Le n° de SON bordereau : celui de l'e-mail, sinon celui lu sur SON étiquette (PDF).
  const liste = Object.entries(bp).map(([tx, b]) => ({ cle: tx, suivi: suiviDuBord(b) }));
  const ambigus = suivisAmbigus(liste, entrants instanceof Set ? new Set([...entrants].map(normaliserSuivi).filter(Boolean)) : null);
  const preuvesEmail = preuvesEmailParSuivi(lignesEmail);
  const preuvesEmailTx = preuvesEmailParTx(lignesEmail);
  const fin = finaliseesParTx(finalisees);
  const rec = recuesDe({ recues, recuesLignes, acheteurs, convParTx, enAttente: txs == null ? null : [...txs].map(String) });
  const ctx = { shipDone, bordsShipped, panelBordsDone, preuvesEmail, departs, ambigus, preuvesEmailTx, finalisees: fin, expediees: expediees instanceof Map ? expediees : null, recues: rec };
  // (28 nov.) `txs` absent : les transactions qui ont un bordereau, une marque, ou une date de vente connue —
  // un n° de transaction lu dans un e-mail ne fabrique jamais une vente (il ne sert qu'à celle qu'on a déjà).
  const tous = txs == null ? new Set([...Object.keys(objet(shipDone)), ...Object.keys(objet(bordsShipped)), ...Object.keys(objet(panelBordsDone)), ...Object.keys(bp), ...Object.keys(objet(ventesMs))]) : new Set([...txs].map(String));
  const out = new Map();
  for (const tx of tous) {
    const r = raisonDepartVente(tx, bp[tx] || null, { ...ctx, venteMs: ventesMs && ventesMs[tx] != null ? ventesMs[tx] : null });
    if (r) out.set(String(tx), r);
  }
  return out;
}
// La question elle-même, pour qui a la vente en main : « à expédier » chez Vinted
// (la règle de son côté, passée en booléen) ET aucune preuve de départ.
export const attendEnvoi = (aExpedierVinted, raison) => aExpedierVinted === true && !raison;

// ── (30 nov., « ventes à imprimer juste ») L'ÉTAPE D'ENVOI D'UNE VENTE — UNE règle ──────────────
// Julien (30 nov.) : « Tu me mets qu'il y en a 3. Bah non, il y en a 2 à envoyer. Il y en a un que j'ai
// imprimé […] mais l'autre a été expédié. » Quatre étapes, dans cet ordre, et rien d'autre :
//   · 'parti'          : une preuve de départ (`raisonDepartVente`) — hors de « à envoyer », partout ;
//   · 'a-deposer'      : le bordereau est IMPRIMÉ (son clic) — compté « à déposer », jamais « à imprimer »
//                        (imprimer ne prouve pas le dépôt : il reste à envoyer) ;
//   · 'a-imprimer'     : le bordereau est là (PDF reçu ou capté), pas imprimé ;
//   · 'sans-bordereau' : rien à imprimer encore.
// `aExpedier` false (annulée, partie chez Vinted…) ⇒ null : ce n'est pas une vente à envoyer.
export function etapeEnvoiVente({ aExpedier = false, raison = null, imprime = false, pret = false } = {}) {
  if (aExpedier !== true) return null;
  if (raison) return 'parti';
  if (imprime) return 'a-deposer';
  if (pret) return 'a-imprimer';
  return 'sans-bordereau';
}
// Les comptes d'une liste d'étapes : « à envoyer » = à imprimer + à déposer + sans bordereau (jamais un parti).
export function compterEnvois(etapes) {
  const c = { aEnvoyer: 0, aImprimer: 0, aDeposer: 0, sansBordereau: 0, partis: 0 };
  for (const e of etapes || []) {
    if (e === 'parti') c.partis++;
    else if (e === 'a-deposer') { c.aDeposer++; c.aEnvoyer++; }
    else if (e === 'a-imprimer') { c.aImprimer++; c.aEnvoyer++; }
    else if (e === 'sans-bordereau') { c.sansBordereau++; c.aEnvoyer++; }
  }
  return c;
}
// (30 nov.) Le transporteur a RÉPONDU pour le n° de SON bordereau sans prouver de départ, avec un libellé que la
// règle ne reconnaît pas (« inconnu ») ou un incident : la ligne le DIT, avec le texte lu — « à vérifier »
// n'est jamais muet. Rien lu, refusé, étiquette seule (« en préparation ») ⇒ null (rien à dire de plus).
export function lectureAVerifier(depart) {
  if (!depart || typeof depart !== 'object') return null;
  if (depart.priseAt) return null;
  if (depart.essaiRes !== 'ok') return null;
  if (depart.etat !== 'inconnu' && depart.etat !== 'incident') return null;
  const texte = String(depart.derLib || depart.libelle || '').trim().slice(0, 120);
  if (!texte) return null;
  return { carrier: String(depart.carrier || ''), nom: nomTransporteur(depart.carrier), texte, etat: depart.etat };
}

// ── LE SERVEUR : CE QU'IL LIT POUR CETTE RÈGLE (scalaires, §4.4) ────────────
// Les lignes d'e-mail qui peuvent prouver un départ (jamais `select=data`), la
// ligne du panneau de l'extension, et les n° d'ACHATS (les lignes `transp_`
// n'existent que pour des achats : `suivisAInterroger`) — par leur id seul.
export const SELECT_PREUVE_EMAIL = 'id,s:meta->>status,r:meta->>receivedAt,ea:meta->>emailAt,su:meta->>suivi,sj:meta->>subject,se:meta->>sens,c:meta->>carrier,tx:meta->>transaction';
export const REQ_PREUVES_EMAIL = `app_data?id=like.email_track_*&meta->>status=in.(transit,available,delivered,retour,info)&select=${SELECT_PREUVE_EMAIL}`;
export const REQ_PANNEAU = 'app_data?id=eq.panel_bords_done&select=data';
export const REQ_ENTRANTS = 'app_data?id=like.transp_*&select=id';
// (11 nov., lot DJ3) Les n° lus sur les étiquettes (ligne légère : { tx: { t, s } }, aucun PDF).
export const REQ_ETIQUETTES = 'app_data?id=eq.vrm_bord_transporteurs&select=pdf:data->pdf';
// (28 nov.) Les e-mails « Transaction finalisée » qui portent le n° de leur transaction (scalaires).
export const REQ_FINALISEES = 'app_data?id=like.email_final_*&meta->>transaction=not.is.null&select=tx:meta->>transaction,at:meta->>receivedAt';
// `lireToutes(chemin)` : la lecture paginée du serveur (null = ratée) ;
// `relire(ligne)` : la relecture d'une ligne d'e-mail par la règle de l'app (le
// n° lu dans le sujet, api/_lib/suivi-colis.js `relireLigneMeta`).
// Rend { lignesEmail, panelBordsDone, entrants, etiquettes, finalisees } — chaque source `null` si sa
// lecture a raté : la preuve correspondante manque, le colis RESTE à envoyer.
export async function lirePreuvesDepart(lireToutes, relire = (x) => x) {
  const sur = async (p) => { try { const r = await lireToutes(p); return Array.isArray(r) ? r : null; } catch (_) { return null; } };
  const [em, pa, en, et, fi, rc, ac] = await Promise.all([sur(REQ_PREUVES_EMAIL), sur(REQ_PANNEAU), sur(REQ_ENTRANTS), sur(REQ_ETIQUETTES), sur(REQ_FINALISEES), sur(REQ_RECUES), sur(REQ_ACHETEURS)]);
  const lignesEmail = em ? em.map((x) => { try { return relire(x) || x; } catch (_) { return x; } }).filter(Boolean) : null;
  const panelBordsDone = pa ? objet(pa[0] && pa[0].data) : null;
  const entrants = en ? new Set(en.map((r) => { const m = /^transp_[a-z]+_([A-Z0-9]+)$/.exec(String((r && r.id) || '')); return m ? m[1] : ''; }).filter(Boolean)) : null;
  const etiquettes = et ? objet(et[0] && et[0].pdf) : null;
  const finalisees = fi ? fi.map((r) => ({ tx: r && r.tx, at: r && r.at })) : null;
  // (11 déc., colis-deduits) les e-mails « <acheteur> a reçu sa commande » et le pseudo de l'acheteur des ventes
  // en cours (null = pas su : la preuve manque, la vente reste à envoyer).
  return { lignesEmail, panelBordsDone, entrants, etiquettes, finalisees, recues: rc, acheteurs: ac };
}

// ── (8 déc., « vendu, payé, pas à envoyer ») « À ENVOYER » NE SE DIT PLUS SUR UNE LECTURE PÉRIMÉE ─────────────────────
// Julien (8 déc.) : « j'en peux plus d'avoir une paire marquée à envoyer alors que j'ai reçu l'argent ». Mesuré (lecture
// seule, sa base, 8 déc.) : Vinted a retiré `GET /api/v2/my_orders` le 23 nov. (404) ; 9 de ses 11 listes de ventes sont
// figées depuis (la plus récente du 23 nov. 07 h 10). Ses 3 ventes « à envoyer » du widget étaient 3 ventes connues par leur
// seul BORDEREAU (src/bordereauVenteEmail.js) sur un compte dont la liste date du 21 nov. : aucune transaction relue, aucun
// e-mail du transporteur, aucune prise en charge, aucun « Transaction finalisée » — rien, ni pour ni contre. L'une avait sa
// limite le 3 déc. à 17 h 23 : « en retard » depuis 5 jours, sur la seule foi d'un e-mail du 26 nov.
// LA RÈGLE — une vente que la règle de son côté dit « à expédier » (`aExpedier`) et qu'AUCUNE preuve ne dit partie
// (`raisonDepartVente` : colis fait, transporteur, e-mail de dépôt, finalisée, expédiée d'après Vinted — elle sort AVANT
// d'arriver ici) devient « À VÉRIFIER » (jamais « à envoyer », jamais « partie ») quand :
//   · sa date limite d'envoi est PASSÉE (+ 24 h si elle est lue dans l'e-mail du bordereau ; + 4 j si elle n'est
//     qu'ESTIMÉE — la vraie limite tombe jusqu'à 3 j plus tard, mesuré le 22 oct., api/_lib/limite-envoi.js) ; Vinted
//     annule une vente pas envoyée à temps (état 510 « L'article n'a pas été envoyé à temps », 5 en base) : passé ce
//     délai, elle est partie, finalisée ou annulée — et on ne sait pas laquelle ;
//   · ET Vinted n'a rien relu de CETTE vente depuis sa limite (`vintedLuAt` : la liste de SON compte, le détail de SA
//     transaction — le plus frais). Relue APRÈS la limite et toujours « à expédier » : Vinted fait foi, elle reste
//     « à envoyer » (en retard) — aucun faux négatif ;
//   · OU, sans limite connue, la seule lecture date d'avant la panne du 23 nov. et de plus de 10 jours.
// Rend null (rien à douter) ou { cause, limiteAt, luAt } — `cause` : 'lecture-figee' (lue avant la panne du 23 nov.),
// 'jamais-relue' (connue par son e-mail seul), 'pas-relue' (lue, mais avant sa limite). La phrase vient de la même
// source (`cause`, clés `envoi.doute.*` de l'app). Pur, identité seulement : rien n'est lu ici.
export const PANNE_LISTE_VENTES = Date.parse('2026-11-23T00:00:00Z');
export const MARGE_LIMITE_LUE_MS = 24 * 3600000;
export const MARGE_LIMITE_ESTIMEE_MS = 4 * 86400000;
export const FIGEE_SANS_LIMITE_MS = 10 * 86400000;
const nombreOuNull = (v) => { const n = msDe(v); return n != null && Number.isFinite(n) ? n : null; };
export function douteEnvoi({ limite = null, vintedLuAt = null, maintenant = Date.now() } = {}) {
  const lu = nombreOuNull(vintedLuAt);
  const at = limite && typeof limite === 'object' ? nombreOuNull(limite.at) : null;
  const cause = () => (lu == null ? 'jamais-relue' : lu < PANNE_LISTE_VENTES ? 'lecture-figee' : 'pas-relue');
  if (at == null) {
    if (lu != null && lu < PANNE_LISTE_VENTES && maintenant - lu > FIGEE_SANS_LIMITE_MS) return { cause: 'lecture-figee', limiteAt: null, luAt: lu };
    return null;
  }
  const marge = limite.limite === 'estimee' ? MARGE_LIMITE_ESTIMEE_MS : MARGE_LIMITE_LUE_MS;
  if (maintenant < at + marge) return null;
  if (lu != null && lu >= at) return null;
  return { cause: cause(), limiteAt: at, luAt: lu };
}
// La plus fraîche des lectures Vinted d'une vente (ms ou null) : la liste de SON compte (pas pour une vente connue par
// e-mail : elle n'y est pas), le détail de SA transaction, toute autre lecture datée par identité.
export function luVintedDe(...lectures) {
  let m = null;
  for (const v of lectures) { const n = nombreOuNull(v); if (n != null && (m == null || n > m)) m = n; }
  return m;
}
