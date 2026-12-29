// ═══════════════════════════════════════════════════════════════════════════
// MESSAGES AUX FAVORIS — LE PARCOURS CLAIR EN TROIS TEMPS (11 nov., lot
// `favoris-clair`). Julien : « les messages aux favoris, on peut faire en sorte
// que ce soit BEAUCOUP plus beau et plus COMPRÉHENSIBLE ? »
//
// Règle PURE (aucun DOM, `now` passé) de la page : QUI · QUOI · QUAND, le
// récapitulatif avant d'envoyer, le suivi (SuiviTravail) et l'historique.
// Elle ne décide RIEN de l'envoi : la file serveur (api/_lib/favoris-file.js),
// l'autorisation unique, le plafond de 50 actions/h (réserve 5) et la garde de
// l'extension restent les seuls juges. Ici, on COMPTE et on DIT :
//   · QUI : les annonces qui ont des favoris, le NOMBRE de personnes par
//     annonce — jamais leur identité (aucun pseudo ne sort d'ici) ;
//   · AUCUN nombre fixe de messages par envoi (le plafond de 10/60 min est
//     RETIRÉ, décision de Julien, CLAUDE.md §3) : seul borne le plafond
//     d'actions de l'extension (50/h, réserve 5 ⇒ 45) ; le récapitulatif dit
//     combien de messages tiennent dans l'heure et combien attendront la
//     suivante (la file serveur attend une place, elle ne s'arrête pas) ;
//   · l'offre : prix proposé, remise en € et en %, calculés par LA règle
//     (`prixOffreFavori`, src/favorisMessage.js, recopiée dans l'extension) ;
//   · la durée : une ESTIMATION au rythme choisi, dite « environ » ;
//   · les gestes : 2 par message (conversation + message), 3 avec l'offre —
//     comptés comme l'extension les réserve (X3, 1er nov.), comparés aux 45
//     que l'app peut prendre dans l'heure ; jauge pas lue ⇒ « pas su » ;
//   · l'historique « acheté après ton message » : par IDENTITÉ seulement —
//     même annonce (n° d'annonce de la transaction) ET même personne (le
//     destinataire du message = l'autre personne de la conversation de la
//     vente) ET vente APRÈS le message. Jamais par titre ni ressemblance ;
//     acheteur pas su ⇒ la vente n'est pas comptée (et le manque est dit).
// ═══════════════════════════════════════════════════════════════════════════

import { FV_JOURS } from './favorisVentes.js';
export const GESTES_PAR_MESSAGE = 2;      // conversation + message
export const GESTES_AVEC_OFFRE = 3;       // + l'offre Vinted (X3 : réservées d'un coup)
export const RYTHME_VINTEX = { min: 6, max: 10 };   // secondes (delaiFavori, intervalle 0)

// ── QUI ─────────────────────────────────────────────────────────────────────
// Une ligne par annonce (les cartes de `articlesFavoris`, src/favorisEcran.js),
// avec le NOMBRE de personnes et celles à qui on peut écrire — sans pseudo.
//   bloque(id) : la ligne de favori ne peut plus recevoir de message (vendue,
//   déjà dans la file, envoyée, en conversation…) — la règle de FavorisVinted.
//   depuis : (ajout validé par Julien, 11 nov.) seuls les NOUVEAUX favoris —
//   arrivés APRÈS ce moment (le dernier envoi) — sont proposés par défaut ;
//   les plus anciens sont comptés à part (`anciens`), jamais perdus. Un favori
//   sans date lisible n'est jamais « nouveau ». null ⇒ tous.
export function annoncesQui(cartes = [], bloque = () => false, { depuis = null } = {}) {
  const liste = [];
  const nouveau = (p) => depuis == null || (Number.isFinite(Number(p.date)) && Number(p.date) > depuis);
  for (const c of Array.isArray(cartes) ? cartes : []) {
    const personnes = Array.isArray(c.personnes) ? c.personnes : [];
    const libres = personnes.filter((p) => p && p.etat === 'a_envoyer' && !bloque(p.id));
    const aEcrire = libres.filter(nouveau).map((p) => String(p.id));
    const anciens = libres.length - aEcrire.length;
    liste.push({
      cle: c.cle, itemId: c.itemId || null, titre: c.titre || '', numero: c.numero || '', photo: c.photo || null,
      prix: Number.isFinite(Number(c.prix)) && Number(c.prix) > 0 ? Number(c.prix) : null,
      personnes: personnes.length, aEcrire, anciens, vendu: !!c.vendu, choisissable: !c.vendu && aEcrire.length > 0,
      aVerifier: personnes.filter((p) => p && p.etat === 'a_verifier').length,
      aOuvrir: personnes.filter((p) => p && p.ouvrir).map((p) => String(p.id)),
      envoyes: personnes.filter((p) => p && p.etat === 'envoye').length,
      enCours: personnes.filter((p) => p && p.etat === 'en_cours').length,
    });
  }
  return liste;
}

// Les destinataires d'un envoi : TOUTES les personnes à écrire des annonces
// CHOISIES, dans l'ordre des annonces — aucun nombre fixe (voir l'en-tête).
export function destinatairesChoisis(annonces = [], choisis = []) {
  const voulu = new Set((Array.isArray(choisis) ? choisis : []).map(String));
  const ids = [], parAnnonce = new Map();
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || !a.choisissable || !voulu.has(String(a.cle))) continue;
    for (const id of a.aEcrire) { ids.push(id); parAnnonce.set(a.cle, (parAnnonce.get(a.cle) || 0) + 1); }
  }
  return { ids, annonces: [...parAnnonce.keys()], parAnnonce };
}

// ── QUOI : l'offre en clair ────────────────────────────────────────────────
// `prixOffre(prix, offre)` = prixOffreFavori (« 45.00 » ou null). Rien de
// calculé sans prix connu : `null` ⇒ l'écran dit « — » et la raison.
export function detailOffre(prix, offre, prixOffre) {
  const p = Number(prix);
  if (!offre || !offre.mode) return { sans: true };
  if (!(Number.isFinite(p) && p > 0) || typeof prixOffre !== 'function') return { inconnu: true };
  const apres = Number(prixOffre(p, offre));
  if (!(Number.isFinite(apres) && apres > 0)) return { sansOffre: true, prix: p };   // ≥ prix ou < 1 € : message seul
  const remise = Math.round((p - apres) * 100) / 100;
  return { prix: p, apres, remise, pct: Math.round((remise / p) * 100) };
}

// Le message découpé pour l'aperçu : {username} rendu comme une pastille
// (« son pseudo »), jamais un pseudo réel ni inventé ; une variante {a|b}
// montre son premier choix (comme l'extension avec un hasard à 0).
//   personnaliser = personnaliserMessageFavori.
export const JETON_PSEUDO = '\u0001';
export function morceauxApercu(message, personnaliser) {
  if (typeof personnaliser !== 'function') return [];
  const texte = personnaliser(String(message || ''), JETON_PSEUDO, () => 0);
  const out = [];
  texte.split(JETON_PSEUDO).forEach((t, i) => { if (i) out.push({ pseudo: true }); if (t) out.push({ texte: t }); });
  return out;
}

// ── QUAND : la durée, une estimation ───────────────────────────────────────
// rythme : 'vintex' (6 à 10 s au hasard) · 'fixe' (intervalle min) · 'aleatoire'
// (entre intervalle et intervalleMax min). Le premier message part tout de
// suite : n messages = n − 1 attentes. → secondes, ou null si les réglages
// ne sont pas lisibles (jamais un chiffre inventé).
export function estimationSecondes({ n = 0, rythme = 'vintex', intervalle = 0, intervalleMax = null } = {}) {
  const k = Math.max(0, Math.floor(Number(n) || 0));
  if (!k) return 0;
  let ecart;
  if (rythme === 'vintex') ecart = (RYTHME_VINTEX.min + RYTHME_VINTEX.max) / 2;
  // (19 nov., 5.409) au hasard : 40–90 s (65 en moyenne), « plus prudent » 2–4 min (180 s) — api/_lib/favoris-file.js.
  else if (rythme === 'normal') ecart = 65;
  else if (rythme === 'prudent') ecart = 180;
  else {
    const a = Number(intervalle), b = rythme === 'aleatoire' ? Number(intervalleMax) : a;
    if (!(Number.isFinite(a) && a >= 0 && Number.isFinite(b) && b >= a)) return null;
    ecart = ((a + b) / 2) * 60;
  }
  // (19 nov., 5.409) 15 favoris par heure au plus (le plafond de l'extension, inchangé) : au-delà, la suite attend l'heure d'après.
  if (k > FAVORIS_PAR_HEURE) return Math.round(Math.floor((k - 1) / FAVORIS_PAR_HEURE) * 3600 + ((k - 1) % FAVORIS_PAR_HEURE) * ecart);
  return Math.round((k - 1) * ecart);
}
export const FAVORIS_PAR_HEURE = 15;

// ── LE RÉCAPITULATIF ───────────────────────────────────────────────────────
//   jauge : { n, pourApp } (src/jaugeActions.js) ou null (pas lue).
// La SEULE borne : les gestes libres de l'heure. attendront = les messages
// qui ne tiennent pas dans l'heure (ils partent dès qu'une place se libère).
export function recapEnvoi({ ids = [], annonces = [], avecOffre = false, rythme = 'vintex', intervalle = 0, intervalleMax = null, jauge } = {}) {
  const messages = ids.length;
  const parMessage = avecOffre ? GESTES_AVEC_OFFRE : GESTES_PAR_MESSAGE;
  const gestes = messages * parMessage;
  const secondes = estimationSecondes({ n: messages, rythme, intervalle, intervalleMax });
  let limite = 'passu';
  let libres = null, attendront = null;
  if (jauge && Number.isFinite(Number(jauge.n)) && Number.isFinite(Number(jauge.pourApp))) {
    libres = Math.max(0, Number(jauge.pourApp) - Number(jauge.n));
    attendront = Math.max(0, messages - Math.floor(libres / parMessage));
    limite = attendront === 0 ? 'dedans' : 'depasse';
  }
  return { messages, annonces: annonces.length, gestes, secondes, limite, libres, attendront };
}

// ── LE SUIVI : un état de la file serveur → une issue de SuiviTravail ───────
// `raisonTexte(code)` : la phrase courte et le geste (RAISONS_ECRAN, via etatFavori).
// → null tant que rien n'est fini (attente, réserve).
export function issueSuivi(job, raisonTexte = () => ({})) {
  if (!job) return null;
  const e = job.etat;
  if (e === 'envoye') return { etat: 'ok' };
  if (e === 'attente' || e === 'reserve') return null;
  if (e === 'incertain') { const r = raisonTexte('incertain'); return { etat: 'main', raison: r.texte || '', geste: r.geste || '' }; }
  if (e === 'verifie') { const r = raisonTexte('verifie'); return { etat: 'main', raison: r.texte || '', geste: r.geste || '' }; }
  if (e === 'ignore' || e === 'annule') { const r = raisonTexte(e === 'ignore' ? 'ignore' : (job.raison || 'annule')); return { etat: 'saute', raison: r.texte || '', geste: r.geste || '' }; }
  const r = raisonTexte(job.raison || 'refuse');
  return { etat: 'refus', raison: r.texte || '', geste: r.geste || '' };
}

// ── L'HISTORIQUE : qui a acheté après un message ───────────────────────────
// jobs   : la vue de la file (`id` = « <n° d'annonce>:<n° de la personne> »,
//          posé par le SERVEUR qui a prouvé le destinataire), état « envoye ».
// ventes : [{ tx, itemId, acheteur, at }] — itemId lu de la transaction
//          (txnItem), acheteur = l'autre personne de la conversation de la
//          vente (null si la conversation n'est pas lue), at = date de vente.
// → { lignes:[{ itemId, envoyeLe, achatLe, tx }], envoyes, achats, ventesSansAcheteur }
export function achatsApresMessage(jobs = [], ventes = []) {
  const envoyes = [];
  for (const j of Array.isArray(jobs) ? jobs : []) {
    if (!j || j.etat !== 'envoye') continue;
    const m = /^([1-9]\d{0,19}):([1-9]\d{0,19})$/.exec(String(j.id || ''));
    if (!m) continue;
    const at = Number(j.envoyeLe || j.traiteLe);
    envoyes.push({ itemId: m[1], personne: m[2], envoyeLe: Number.isFinite(at) ? at : null, notificationId: j.notificationId != null ? String(j.notificationId) : '' });
  }
  const items = new Set(envoyes.map((e) => e.itemId));
  const lignes = [], vus = new Set();
  let ventesSansAcheteur = 0;
  for (const v of Array.isArray(ventes) ? ventes : []) {
    if (!v || !v.itemId || !items.has(String(v.itemId))) continue;
    if (!v.acheteur) { ventesSansAcheteur++; continue; }
    const at = Number(v.at);
    // (28 déc., lot attribution) + la fenêtre de LA règle (FV_JOURS, src/favorisVentes.js) : un message de plus de 14 jours
    // avant l'achat ne l'explique plus — avant, aucune limite (un message de mars « faisait » une vente de novembre).
    const e = envoyes.filter((x) => x.itemId === String(v.itemId) && x.personne === String(v.acheteur) && x.envoyeLe != null && Number.isFinite(at) && at >= x.envoyeLe && at - x.envoyeLe <= FV_JOURS * 864e5)
      .sort((x, y) => y.envoyeLe - x.envoyeLe)[0];
    if (!e) continue;
    const k = String(v.tx || '') + ':' + e.itemId;
    if (vus.has(k)) continue;
    vus.add(k);
    lignes.push({ itemId: e.itemId, notificationId: e.notificationId, envoyeLe: e.envoyeLe, achatLe: at, tx: String(v.tx || '') });
  }
  lignes.sort((a, b) => b.achatLe - a.achatLe);
  return { lignes, envoyes: envoyes.length, achats: lignes.length, ventesSansAcheteur };
}

// Les ventes du compte, réduites aux identités utiles à l'historique (appelée par
// l'app, qui seule connaît ventes, transactions et conversations). Une vente
// annulée ne compte pas ; une conversation pas lue ⇒ acheteur null.
//   annulee(vente) → booléen ; txnItem : { tx: itemId } ; conversations : boîte lue.
export function ventesPourHistorique({ ventes = [], txnItem = {}, conversations = [], uid = '', annulee = () => false } = {}) {
  const u = String(uid || '');
  if (!u) return [];
  const autre = new Map();
  for (const c of Array.isArray(conversations) ? conversations : []) {
    if (!c || c.id == null || String(c._acc?.vinted_user_id || '') !== u) continue;
    const id = c.opposite_user && c.opposite_user.id;
    autre.set(String(c.id), id != null && /^[1-9]\d{0,19}$/.test(String(id)) ? String(id) : null);
  }
  const out = [];
  for (const v of Array.isArray(ventes) ? ventes : []) {
    if (!v || String(v._acc?.vinted_user_id || '') !== u || annulee(v)) continue;
    const tx = v.transaction_id != null ? String(v.transaction_id) : '';
    const itemId = tx && txnItem ? txnItem[tx] : null;
    if (!itemId) continue;
    const at = Date.parse(v.date || '');
    out.push({ tx, itemId: String(itemId), acheteur: v.conversation_id != null ? (autre.get(String(v.conversation_id)) || null) : null, at: Number.isFinite(at) ? at : null });
  }
  return out;
}

// Le dernier envoi confirmé de ce compte (le repère des « nouveaux favoris »).
export function dernierEnvoi(jobs = []) {
  let t = null;
  for (const j of Array.isArray(jobs) ? jobs : []) {
    if (!j || j.etat !== 'envoye') continue;
    const v = Number(j.envoyeLe || j.traiteLe);
    if (Number.isFinite(v) && (t == null || v > t)) t = v;
  }
  return t;
}

// ── LE GARDE-FOU DE MARGE (ajout validé par Julien, 11 nov.) ───────────────
// Avant l'envoi, ce qui RESTE après la remise et les frais, avec SON prix
// d'achat relié par identité (la fiche `vinted_annonce_numeros[item_id]`).
//   apres   : le prix de l'offre, en euros (null ⇒ pas d'offre calculable) ;
//   plancher: plancherVente(fiche) (src/plancherOffre.js : achat + frais connus,
//             la MÊME règle que le bénéfice) ;
//   mini    : le prix mini posé à côté du N° (euros), ou null.
// → { reste: centimes|null, etat: 'ok'|'partiel'|'achat'|'illisible'|'sans',
//     bloque: null|'mini'|'perte' }
// Une offre sous le prix mini, ou à perte, est BLOQUÉE : elle ne part que sur
// sa confirmation explicite. Prix d'achat inconnu ⇒ « — », jamais bloquée en
// silence ni dite « sans perte ».
const cts = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
export function gardeMarge({ apres = null, plancher = null, mini = null } = {}) {
  const o = cts(apres);
  if (o == null) return { reste: null, etat: 'sans', bloque: null };
  const m = cts(mini);
  let bloque = m != null && o < m ? 'mini' : null;
  if (!plancher || plancher.plancher == null || (plancher.etat !== 'ok' && plancher.etat !== 'partiel')) return { reste: null, etat: plancher && plancher.etat === 'illisible' ? 'illisible' : 'achat', bloque };
  const reste = o - plancher.plancher;
  if (reste < 0) bloque = bloque || 'perte';
  return { reste, etat: plancher.etat, bloque };
}

// ── « CE QUI MARCHE » (ajout validé par Julien, 11 nov.) ────────────────────
// Pour chaque envoi (un lot de la file), combien ont ACHETÉ ensuite — relié
// par la transaction de l'annonce ET la personne (achatsApresMessage), jamais
// par ressemblance — et avec quelle remise (celle que la file a portée).
export function ceQuiMarche(jobs = [], ventes = []) {
  const parLot = new Map();
  for (const j of Array.isArray(jobs) ? jobs : []) {
    if (!j || j.etat !== 'envoye' || !j.lot) continue;
    if (!parLot.has(j.lot)) parLot.set(j.lot, []);
    parLot.get(j.lot).push(j);
  }
  const out = [];
  for (const [lot, js] of parLot) {
    const h = achatsApresMessage(js, ventes);
    const o = js.find((x) => x.offre && x.offre.mode)?.offre || null;
    const at = Math.max(...js.map((x) => Number(x.envoyeLe || x.traiteLe) || 0));
    out.push({ lot: String(lot), at: at || null, envoyes: js.length, achats: h.achats, offre: o ? { mode: o.mode, valeur: Number(o.valeur) } : null, auto: js.every((x) => x.auto === true) });
  }
  return out.sort((a, b) => (b.at || 0) - (a.at || 0));
}

// ── L'OFFRE GROUPÉE (ajout validé par Julien, 11 nov.) ──────────────────────
// Une personne qui a mis PLUSIEURS de ses annonces en favori : seule l'identité
// que le SERVEUR a prouvée (`id` = « <annonce>:<personne> » de la file) les
// relie — jamais un pseudo qui se ressemble. VRM ne connaît pas (encore) de
// recette d'offre « lot » chez Vinted : la proposition se fait sur Vinted ; ici
// on dit combien de personnes, quelles annonces, et le prix du lot à SA remise.
// → [{ items:[itemId…] }] (aucune identité de personne n'en sort).
export function offresGroupees(jobs = []) {
  const parPersonne = new Map();
  for (const j of Array.isArray(jobs) ? jobs : []) {
    if (!j || ['annule', 'refuse'].includes(j.etat)) continue;
    const m = /^([1-9]\d{0,19}):([1-9]\d{0,19})$/.exec(String(j.id || ''));
    if (!m) continue;
    if (!parPersonne.has(m[2])) parPersonne.set(m[2], new Set());
    parPersonne.get(m[2]).add(m[1]);
  }
  return [...parPersonne.values()].filter((s) => s.size >= 2).map((s) => ({ items: [...s].sort() }));
}
// Le prix d'un lot à une remise en % (sur la somme des prix connus) ; un prix
// manquant ⇒ null (jamais un total partiel présenté comme complet).
export function prixLot(prix = [], pct = 0) {
  if (!Array.isArray(prix) || !prix.length || prix.some((p) => !(Number(p) > 0))) return null;
  const total = Math.round(prix.reduce((t, p) => t + Number(p) * 100, 0));
  const k = Math.max(0, Math.min(99, Math.floor(Number(pct) || 0)));
  return { total: total / 100, apres: Math.round(total * (100 - k) / 100) / 100 };
}
