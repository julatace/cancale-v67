// ── APPAREILS CONNECTÉS ET JOURNAL DE CE QUE VRM A FAIT (4 nov.) ─────────────
// Deux modes de `api/compte.js` (12 fonctions au plus : aucune route neuve).
//
// 1. `mode=appareils` — les sessions VRM du vendeur (`auth.sessions`, lisible
//    seulement par la clé de service, via les fonctions de la migration 024).
//    ⚠️ CLOISONNEMENT : l'identifiant passé aux fonctions est celui du JETON
//    vérifié par Supabase (`vendeurExige`), jamais un champ de la requête ; les
//    lignes rendues sont refiltrées ici sur cet identifiant (une fonction mal
//    réécrite ne ferait pas fuir un autre vendeur) ; l'adresse IP n'est jamais
//    lue ni rendue ; le navigateur est RÉSUMÉ (« iPhone · Safari »).
//    Fermer une session : seulement une session de SA liste, jamais celle de
//    l'appareil qui demande (pour lui, c'est « Se déconnecter »).
// 2. `mode=journal` — ce que VRM a envoyé en son nom, agrégé de ce qui est DÉJÀ
//    noté en base (aucune source inventée, rien n'est écrit) : file des messages
//    aux favoris (sa part seulement), journal de l'agent eBay, retraits eBay
//    automatiques, brouillons de Republier, bordereaux récupérés, et (8 nov.,
//    « confiance ») les commandes du téléphone exécutées par l'extension
//    (`cmd_relais_*` : bordereau, Leboncoin, réponse, offre) — projetées SANS
//    leur corps : jamais le texte d'un message, seulement le geste, le compte,
//    l'article et l'heure. Chaque événement porte sa PREUVE (`preuve`) : la
//    ligne de la base qui le note. Une ligne sans preuve ne sort pas d'ici.

import { createHash } from 'node:crypto';
import { evenementsJournalModeration, SELECT_MODERATION } from '../../src/moderationVinted.js';   // (11 nov., 5.350)
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { cleAutoValide, raisonAutoValide, CLE_MOTEUR_EBAY, CLES_AUTO, TOUS_AUTO } from '../../src/automatisations/cles.js';   // (13 déc., automatismes-clairs) la liste fermée

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── Le navigateur, résumé ───────────────────────────────────────────────────
export function resumerAppareil(ua) {
  const s = String(ua || '');
  if (!s) return 'Appareil inconnu';
  const appareil = /iPhone/i.test(s) ? 'iPhone'
    : /iPad/i.test(s) ? 'iPad'
    : /Android/i.test(s) ? 'Android'
    : /Macintosh|Mac OS X/i.test(s) ? 'Mac'
    : /Windows/i.test(s) ? 'Windows'
    : /CrOS/i.test(s) ? 'Chromebook'
    : /Linux/i.test(s) ? 'Linux'
    : /node|undici|vercel/i.test(s) ? 'Serveur VRM'
    : 'Appareil inconnu';
  const nav = /EdgiOS|EdgA|Edg\//.test(s) ? 'Edge'
    : /OPR\/|Opera/.test(s) ? 'Opera'
    : /FxiOS|Firefox\//.test(s) ? 'Firefox'
    : /CriOS|Chrome\//.test(s) ? 'Chrome'
    : /Safari\//.test(s) && /Version\//.test(s) ? 'Safari'
    : /AppleWebKit/.test(s) && /(iPhone|iPad)/.test(s) ? 'App iPhone'
    : '';
  return nav ? `${appareil} · ${nav}` : appareil;
}

// L'identifiant de la session de CET appareil, lu dans le jeton déjà vérifié
// par Supabase (`vendeurExige`) : sert seulement à dire « cet appareil ».
export function sessionDuJeton(jeton) {
  try {
    const p = String(jeton || '').split('.')[1];
    if (!p) return '';
    const j = JSON.parse(Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    return UUID.test(String(j && j.session_id || '')) ? String(j.session_id) : '';
  } catch (_) { return ''; }
}

// Les lignes de `vrm_sessions_de`, pour l'écran. `null` (pas su) reste `null`.
export function listeAppareils(lignes, { userId, ici }) {
  if (!Array.isArray(lignes)) return null;
  return lignes
    .filter((l) => l && UUID.test(String(l.id || '')) && (l.user_id == null || String(l.user_id) === String(userId)))
    .map((l) => ({
      id: String(l.id),
      appareil: resumerAppareil(l.user_agent),
      creeLe: l.cree_le || null,
      actifLe: l.actif_le || l.cree_le || null,
      ici: !!ici && String(l.id) === String(ici),
    }))
    .sort((a, b) => (b.ici - a.ici) || String(b.actifLe || '').localeCompare(String(a.actifLe || '')));
}

// ── Appel des fonctions de la base (clé de service) ─────────────────────────
async function rpc(base, cle, nom, corps, f) {
  try {
    const r = await f(`${base}/rest/v1/rpc/${nom}`, {
      method: 'POST',
      headers: { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(10000),
    });
    if (r.status === 404) return { absente: true };
    if (!r.ok) return null;
    return { valeur: await r.json() };
  } catch (_) { return null; }
}

// GET ⇒ { ok, appareils } · POST { session } ⇒ { ok, ferme }.
// `deps` : { base, cle, user:{id}, jeton, methode, corps, fetch }.
export async function traiterAppareils(deps) {
  const { base, cle, user, jeton, methode, corps } = deps;
  const f = deps.fetch || fetchAvecDelai;
  if (!user || !UUID.test(String(user.id || ''))) return { status: 401, body: { erreur: 'session' } };
  if (!cle) return { status: 503, body: { erreur: 'non-configure', message: "La liste des appareils n'est pas branchée sur le serveur." } };
  const ici = sessionDuJeton(jeton);
  const lire = async () => {
    const r = await rpc(base, cle, 'vrm_sessions_de', { p_user: user.id }, f);
    if (!r) return { status: 503, body: { erreur: 'base', message: "Je n'ai pas pu lire tes appareils — réessaie dans un instant." } };
    if (r.absente) return { status: 503, body: { erreur: 'pas-installe', message: "La liste des appareils n'est pas encore installée sur ta base (migration 024)." } };
    const appareils = listeAppareils(r.valeur, { userId: user.id, ici });
    if (!appareils) return { status: 503, body: { erreur: 'base', message: "Je n'ai pas pu lire tes appareils — réessaie dans un instant." } };
    return { status: 200, body: { ok: true, appareils } };
  };
  if (methode === 'GET') return lire();
  if (methode !== 'POST') return { status: 405, body: { erreur: 'GET ou POST' } };
  const id = String((corps && corps.session) || '');
  if (!UUID.test(id)) return { status: 400, body: { erreur: 'session-invalide' } };
  if (id === ici) return { status: 409, body: { erreur: 'ici', message: 'C’est cet appareil : utilise « Se déconnecter ».' } };
  // Seulement une session de SA liste (relue maintenant, sous SON identifiant).
  const l = await lire();
  if (l.status !== 200) return l;
  if (!l.body.appareils.some((a) => a.id === id)) return { status: 404, body: { erreur: 'inconnue', message: 'Cet appareil n’est plus connecté.' } };
  const r = await rpc(base, cle, 'vrm_fermer_session', { p_user: user.id, p_id: id }, f);
  if (!r || r.absente) return { status: 503, body: { erreur: 'base', message: "Je n'ai pas pu déconnecter cet appareil — réessaie dans un instant." } };
  const n = Number(r.valeur);
  if (n !== 1) return { status: 404, body: { erreur: 'inconnue', message: 'Cet appareil n’est plus connecté.' } };
  return { status: 200, body: { ok: true, ferme: id } };
}

// ── LE JOURNAL ──────────────────────────────────────────────────────────────
// Un événement : { at (ms), type, site, compte, cle:{item|sku|tx}, resultat, source }.
// `resultat` : 'ok' · 'refuse' · 'pause' · 'verifier' · 'en_cours'.
export const TYPES_JOURNAL = {
  favori: 'Message à un favori',
  favori_offre: 'Message et offre à un favori',
  republication: 'Republication',
  ebay_retrait: 'Retrait eBay automatique',
  ebay_action: 'Action eBay',
  bordereau: 'Bordereau récupéré',
  bordereau_demande: 'Bordereau demandé',
  lbc_publication: 'Annonce Leboncoin publiée',
  offre_acceptee: 'Offre acceptée',
  offre_refusee: 'Offre refusée',
  offre_faite: 'Offre envoyée',
  message_envoye: 'Message envoyé',
  // (11 nov., 5.350) constatés chez Vinted (src/moderationVinted.js)
  moderation_masquee: 'Annonce masquée par Vinted',
  moderation_disparue: 'Annonce disparue · peut-être retirée par Vinted',
  moderation_banni: 'Compte fermé par Vinted',
  moderation_restreint: 'Compte limité par Vinted',
  // (13 déc., automatismes-clairs) les gestes des automatismes eBay du serveur (`ebay_tokens_automatismes.journal`) et
  // l'arrêt d'un automatisme noté par l'extension (`auto_arret` : captcha, plafond, pause 403/429, compte restreint…).
  ebay_auto: 'Automatisation eBay',
  auto_arret: 'Automatisation arrêtée',
  message_acheteur: 'Message à un acheteur',
  evaluation: 'Évaluation laissée',
  stock_auto: 'Stock remis à jour',
  mise_en_ligne: 'Brouillon mis en ligne',
  relance_offre: 'Offre relancée',
  auto_refus: 'Geste automatique refusé',
  repub_lancee: 'Republication programmée lancée',
};
// (8 nov.) LA PREUVE de chaque ligne : la ligne de SA base qui la note. Une
// source absente d'ici ⇒ l'événement n'est pas rendu (audit-confiance).
export const PREUVES_JOURNAL = {
  favoris: 'Noté dans la file des messages aux favoris',
  brouillons: 'Noté dans la fiche de republication',
  ebay_retraits_auto: 'Noté dans le registre des retraits eBay',
  ebay_agent_journal: 'Noté dans le journal des actions eBay',
  bordereaux: 'Le bordereau est rangé dans ta base',
  relais: 'Résultat écrit par l’extension dans la commande',
  extension: 'Noté par l’extension au moment du geste',
  // (19 nov., ext. 5.409) L'issue d'une baisse de prix rangée en attente (`cmd_prix_*`).
  prix_attente: 'Résultat écrit par l’extension dans la baisse de prix en attente',
  // (11 nov., 5.350) Ce que VINTED a fait, constaté par l'extension (jamais un geste de VRM).
  moderation: 'Constaté par l’extension en relisant ton dressing ou ton profil Vinted',
  // (13 déc., automatismes-clairs)
  ebay_automatismes: 'Noté par le serveur dans le journal des automatisations eBay',
  oas: 'Noté par l’extension dans le journal des offres Leboncoin et Vestiaire',
};
// Ce qu'aucune ligne de la base ne note — dit tel quel à l'écran.
export const NON_JOURNALISE = [
  // (10 nov., lot G) L'extension 5.337 note ces gestes en base (`journal_vrm_*`) : ils sont ci-dessus.
  // Ce qui reste dit : ce qu'une extension plus ancienne a fait.
  ['offres', 'Offres Vinted acceptées ou refusées depuis l’ordinateur avec une extension avant 5.337 : pas notées en base.'],
  ['messages', 'Réponses aux acheteurs Vinted envoyées depuis l’ordinateur avec une extension avant 5.337 : pas notées en base.'],
  ['lbc', 'Suppressions et réponses Leboncoin : pas notées en base.'],
  ['vestiaire', 'Réponses et offres Vestiaire : pas notées en base.'],
  ['republications', 'Republications : notées depuis le 28 oct. seulement.'],
];

const ms = (v) => {
  if (v == null || v === '') return null;
  const n = typeof v === 'number' ? v : (/^\d+$/.test(String(v)) ? Number(v) : Date.parse(String(v)));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const ACTIONS_EBAY = {
  expedier: 'Expédition notée', messageacheteur: 'Message à un acheteur', repondre: 'Réponse à un message', repondreoffre: 'Réponse à une offre',
  modifierannonce: 'Annonce modifiée', terminerannonce: 'Annonce retirée', evaluer: 'Évaluation laissée', deciderretour: 'Décision sur un retour',
  rembourserretour: 'Remboursement', decannulation: 'Décision sur une annulation', annulerimpaye: 'Annulation : acheteur qui n’a pas payé', promouvoir: 'Promotion', changertaux: 'Taux de promotion', arreterpromo: 'Promotion arrêtée', pubarreter: 'Campagne de pub arrêtée',
  agentpublie: 'Annonce publiée', photosannonce: 'Photos changées',
};

// `sources` : { favoris:[{compte, jobs:[]}], ebayAgent:[{compte, items:[]}], ebayRetraits:[{compte, items:[]}],
//               brouillons:[row.data], bordereaux:[{uid, tx, item, capturedAt}] }
// Une source `null` = pas lue (dite par l'écran), `[]` = lue, rien.
export function evenementsJournal(sources) {
  const s = sources || {};
  const out = [];
  for (const f of s.favoris || []) for (const j of (f && Array.isArray(f.jobs) ? f.jobs : [])) {
    const etat = String(j && j.etat || '');
    const resultat = etat === 'envoye' || etat === 'verifie' ? 'ok' : etat === 'refuse' ? 'refuse' : etat === 'incertain' ? 'verifier' : etat === 'reserve' ? 'en_cours' : null;
    if (!resultat) continue;          // en attente, annulé, ignoré : rien n'est parti
    const at = ms(j.envoyeLe) || ms(j.traiteLe);
    if (!at && resultat !== 'en_cours') continue;
    const ev = { at, type: j.offre || j.pourcentage ? 'favori_offre' : 'favori', site: 'vinted', compte: f.compte || null, cle: { item: j.itemId ? String(j.itemId) : null }, resultat, source: 'favoris' };
    if (Number.isInteger(j.variante) && j.variante >= 1 && j.variante <= 5) ev.variante = j.variante;   // (5.369) n° de version, jamais le texte
    // (13 déc., automatismes-clairs) Un favori envoyé par le MODE AUTOMATIQUE de la file (`job.auto`) : sa clé ; la raison
    // d'un refus en code (jamais un texte). Un favori de SON clic n'est pas un automatisme : rien de plus.
    if (j.auto === true) { ev.auto = true; ev.cleAuto = 'favoris_messages'; }
    const rf = raisonFavori(j.raison);
    if (rf && resultat !== 'ok') ev.raison = rf;
    out.push(ev);
  }
  for (const b of s.brouillons || []) {
    if (!b || b.parVRM !== true) continue;
    const publie = b.etat === 'publie';
    const at = ms(publie ? (b.publieLe || b.at) : b.at);
    if (!at) continue;
    out.push({ at, type: 'republication', site: 'vinted', compte: b.uid ? String(b.uid) : null, cle: { item: b.itemId ? String(b.itemId) : (b.ancienId ? String(b.ancienId) : null), ancien: b.ancienId ? String(b.ancienId) : null }, resultat: publie ? 'ok' : 'pause', source: 'brouillons' });
  }
  for (const g of s.ebayRetraits || []) for (const x of (g && Array.isArray(g.items) ? g.items : [])) {
    const at = ms(x && x.at); if (!at) continue;
    out.push({ at, type: 'ebay_retrait', site: 'ebay', compte: g.compte || null, cle: { sku: x.sku ? String(x.sku) : null, item: null }, resultat: 'ok', source: 'ebay_retraits_auto', auto: true, cleAuto: 'ebay_retrait' });
  }
  for (const g of s.ebayAgent || []) for (const x of (g && Array.isArray(g.items) ? g.items : [])) {
    const at = ms(x && x.at); if (!at) continue;
    const e = String(x.etat || '');
    const resultat = e === 'reussi' ? 'ok' : e === 'echec' || e === 'refuse' ? 'refuse' : e === 'en_cours' ? 'verifier' : 'verifier';
    const ref = String(x.ref || '');
    out.push({ at, type: 'ebay_action', action: ACTIONS_EBAY[x.action] || 'Action eBay', site: 'ebay', compte: g.compte || null, cle: { sku: /^VRM-/i.test(ref) ? ref : null, item: null }, resultat, source: 'ebay_agent_journal' });
  }
  for (const l of s.bordereaux || []) {
    const at = ms(l && l.capturedAt); if (!at) continue;
    out.push({ at, type: 'bordereau', site: 'vinted', compte: l.uid ? String(l.uid) : null, cle: { item: l.item && /^\d+$/.test(String(l.item)) ? String(l.item) : null, tx: l.tx ? String(l.tx) : null }, resultat: 'ok', source: 'bordereaux' });
  }
  for (const c of s.relais || []) {
    const ev = evenementRelais(c);
    if (ev) out.push(ev);
  }
  // (19 nov., ext. 5.409) Les baisses de prix rangées en attente : leur ISSUE (refusée, pas sûre, pas partie en 24 h…).
  for (const c of s.prixAttente || []) {
    const ev = evenementPrixAttente(c);
    if (ev) out.push(ev);
  }
  // (10 nov., lot G) Les gestes notés par l'extension 5.337 (`journal_vrm_{uid}_{navigateur}`).
  // Un geste déjà noté par sa propre ligne (commande du téléphone) n'est pas compté deux fois.
  const duTelephone = out.filter((e) => e.source === 'relais');
  for (const ev of evenementsExtension(s.extension)) {
    if (duTelephone.some((r) => r.type === ev.type && String(r.compte || '') === String(ev.compte || '') && (r.cle.tx || null) === (ev.cle.tx || null) && Math.abs((r.at || 0) - ev.at) <= 15 * 60000)) continue;
    out.push(ev);
  }
  // (11 nov., 5.350) Ce que Vinted a masqué, fait disparaître ou limité (`moderation_vinted_{uid}`).
  for (const ev of evenementsJournalModeration(s.moderation)) out.push(ev);
  // (13 déc., automatismes-clairs) Les gestes des automatismes eBay du serveur, et ce qu'ils ont SAUTÉ (avec la raison).
  for (const ev of evenementsEbayAuto(s.ebayAuto)) out.push(ev);
  // (13 déc.) Les offres automatiques de Leboncoin et Vestiaire (`oas_journal_{nav}`, écrit par l'extension).
  for (const ev of evenementsOffresSites(s.oas)) out.push(ev);
  // La preuve, posée ici pour TOUS : une source sans preuve connue ne sort pas.
  return out.filter((e) => PREUVES_JOURNAL[e.source]).map((e) => ({ ...e, preuve: PREUVES_JOURNAL[e.source] }))
    .sort((a, b) => (b.at || Infinity) - (a.at || Infinity));
}

// ── Les automatismes : clé et raison (13 déc., automatismes-clairs) ─────────────────
// La raison d'un geste sauté ou d'un arrêt, ramenée à UN code de la liste fermée (`RAISONS_AUTO`, src/automatisations/
// cles.js). Les sources écrivent leurs propres mots (« sans-plancher », « vinted_robot ») : traduits ici ; un mot que
// la table ne connaît pas devient `autre` (dit « autre raison ») — jamais une raison inventée.
const SYNONYMES_RAISON = {
  'sans-identite': 'sans_identite', 'sans-plancher': 'sans_plancher', 'sous-plancher': 'sous_plancher', 'prix-change': 'prix_change',
  'pas-relue': 'pas_relue', 'pas-relu': 'pas_relue', 'sans-reponse': 'sans_reponse', 'deja-en-ligne': 'deja_en_ligne', 'pas-prouvee': 'pas_prouvee',
  ebay: 'refus_site', refus: 'refus_site', vinted_refus: 'refus_site', vinted_robot: 'captcha', vinted_frein: 'pause_429', pause_vinted: 'pause_429',
  onglet_vinted: 'onglet_absent', quota_extension: 'plafond_heure', article_vendu: 'article_vendu', jeton: 'jeton', scope: 'scope', frais: 'frais', exclu: 'exclu',
  auto_suspendu: 'eteint', eteint: 'eteint', 'deja-sur-ebay': 'deja_en_ligne',
};
export function raisonAuto(r) {
  if (r == null || r === '') return null;
  const s = String(r).slice(0, 60);
  if (raisonAutoValide(s)) return s;
  if (/^plancher-/.test(s)) return 'sans_plancher';
  const m = SYNONYMES_RAISON[s] || SYNONYMES_RAISON[s.replace(/_/g, '-')];
  return m && raisonAutoValide(m) ? m : 'autre';
}
const raisonFavori = (r) => (r && r !== 'envoye' ? raisonAuto(r) : null);
const RESULTAT_EBAY = { fait: 'ok', refuse: 'refuse', incertain: 'verifier', 'en-cours': 'en_cours', saute: 'saute' };
const cents = (c) => (Number.isInteger(c) && c > 0 && c < 1e8 ? Math.round(c) / 100 : null);
// Le journal des automatisations eBay (`ebay_tokens_automatismes.journal`, rangé par le serveur seul) : un geste = une ligne
// { at, moteur, itemId, num, avantC, apresC, plancherC, etat, raison, compte }. Le réglage (« allumé / éteint ») est
// SON clic, pas un geste automatique : il n'entre pas. Rien de personnel (jamais l'acheteur, jamais un titre).
export function evenementsEbayAuto(lignes) {
  const out = [];
  for (const e of Array.isArray(lignes) ? lignes : []) {
    if (!e || typeof e !== 'object') continue;
    const cleAuto = CLE_MOTEUR_EBAY[e.moteur] || null;
    const resultat = RESULTAT_EBAY[e.etat] || null;
    const at = ms(e.at);
    if (!cleAuto || !resultat || !at) continue;
    const ev = { at, type: 'ebay_auto', site: 'ebay', compte: typeof e.compte === 'string' && /^[\w-]{1,40}$/.test(e.compte) ? e.compte : 'principal',
      cle: { item: /^\d{9,15}$/.test(String(e.itemId || '')) ? String(e.itemId) : null }, resultat, source: 'ebay_automatismes', auto: true, cleAuto, moteur: String(e.moteur) };
    if (typeof e.num === 'string' && /^[A-Z]{0,3}\d{1,6}$/i.test(e.num)) ev.num = e.num;
    const de = cents(e.avantC), vers = cents(e.apresC);
    if (de != null && vers != null && de !== vers) ev.prix = { de, vers };
    else if (vers != null) ev.prix = { p: vers };
    const pl = cents(e.plancherC); if (pl != null) ev.plancher = pl;
    const r = raisonAuto(e.raison);
    if (r && resultat !== 'ok') ev.raison = r;
    out.push(ev);
  }
  return out;
}
// Les offres automatiques de Leboncoin et Vestiaire (`oas_journal_{nav}` : { e: [{ t, site, compte, quoi, etat, p?, vers?, raison?,
// titre? }] }). Le TITRE n'est jamais rendu (§5 : un article ne se nomme pas par son titre) ; « noté » (prévu) n'est pas un geste.
const QUOI_OAS = { accepter: 'offre_acceptee', refuser: 'offre_refusee', contrer: 'offre_faite', message: 'message_envoye', relance: 'relance_offre' };
const ETAT_OAS = { fait: 'ok', incertain: 'verifier', ecarte: 'saute', 'pas-appris': 'saute', 'pas-parti': 'saute', refuse: 'refuse' };
export function evenementsOffresSites(lignes) {
  const out = [], vus = new Set();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!/^oas_journal_[0-9a-f]{16}$/.test(String((l && l.id) || ''))) continue;
    for (const e of (Array.isArray(l.e) ? l.e : [])) {
      if (!e || !['leboncoin', 'vestiaire'].includes(e.site)) continue;
      const type = QUOI_OAS[e.quoi], resultat = ETAT_OAS[e.etat], at = ms(e.t);
      if (!type || !resultat || !at) continue;
      const compte = /^[\w.@-]{1,80}$/.test(String(e.compte || '')) ? (e.site === 'leboncoin' ? 'lbc:' : 'vc:') + String(e.compte) : null;
      const k = [at, e.site, compte, type, e.etat].join('|');
      if (vus.has(k)) continue; vus.add(k);
      const ev = { at, type, site: e.site, compte, cle: {}, resultat, source: 'oas', auto: true, cleAuto: 'offres_sites' };
      const p = cents(e.p), vers = cents(e.vers);
      if (p != null && vers != null) ev.prix = { de: p, vers }; else if (p != null) ev.prix = { p };
      const r = raisonAuto(e.raison || (e.etat === 'pas-appris' ? 'autre' : null)); if (r && resultat !== 'ok') ev.raison = r;
      out.push(ev);
    }
  }
  return out;
}
// L'état allumé / éteint LU côté serveur (jamais deviné) : `true` · `false` · `null` (pas lu). Les moteurs eBay (réglages de
// chaque compte eBay) et le mode automatique des messages aux favoris (la file). Une source pas lue ⇒ `null` pour ses clés.
export function etatsAutoServeur({ ebay, favoris } = {}) {
  const etats = {};
  for (const a of CLES_AUTO) if (a.lit && (a.lit.ebay || a.lit.serveur)) etats[a.cle] = null;
  if (ebay !== null && ebay !== undefined) {
    const comptes = ebay && typeof ebay === 'object' ? Object.values(ebay) : [];
    for (const a of CLES_AUTO) if (a.lit && a.lit.ebay) etats[a.cle] = comptes.some((c) => c && c.reglages && c.reglages[a.lit.ebay] && c.reglages[a.lit.ebay].actif === true);
  }
  if (Array.isArray(favoris)) etats.favoris_messages = favoris.some((g) => g && g.auto && g.auto.reglages && g.auto.reglages.actif === true);
  return etats;
}

// ── Les gestes notés par l'extension (10 nov., lot G, extension 5.337) ──────────
// `journal_vrm_{uid}_{navigateur}` : { e: [{ t, s, a?, b?, x?, p?, de?, vers?, auto? }] } —
// une sorte, une heure, des numéros, des prix ; jamais un texte ni un pseudo (l'extension
// rebâtit chaque entrée, ici on la rebâtit encore). Seules les sortes qu'AUCUNE autre
// ligne ne note entrent : la republication (fiche de brouillon), le message à un favori
// (file des favoris) et le bordereau (rangé dans la base) ont déjà leur preuve.
// Le compte vient de l'IDENTIFIANT de la ligne, jamais d'un champ libre.
// (11 nov., extension 5.340) Le mode vacances posé / retiré : aucune autre ligne ne le note.
const SORTES_EXTENSION = { auto_arret: 'auto_arret', auto_refus: 'auto_refus', lancee: 'repub_lancee', retiree: 'lbc_pause_auto', message_acheteur: 'message_acheteur', evaluation: 'evaluation', stock_auto: 'stock_auto', mise_en_ligne: 'mise_en_ligne', relance_offre: 'relance_offre', offre_acceptee: 'offre_acceptee', offre_refusee: 'offre_refusee', contre_offre: 'offre_faite', reponse: 'message_envoye', baisse_prix: 'baisse_prix', modifiee: 'annonce_modifiee', vacances_on: 'vacances_pose', vacances_off: 'vacances_retire', masquee: 'annonce_masquee', demasquee: 'annonce_demasquee' };   // (19 nov., 5.409) vendue ailleurs ⇒ masquée / vente annulée ⇒ démasquée, relu
const numeroOk = (v) => (v != null && /^\d{1,20}$/.test(String(v)) ? String(v) : null);
const prixOk = (v) => { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) / 100 : null; };
export function evenementsExtension(lignes) {
  const out = [], vus = new Set();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    // (13 déc., automatismes-clairs) + Vestiaire : `journal_vc_{compte}_{nav}` (le compte reste la clé de la ligne, préfixé `vc:`).
    const id = String((l && l.id) || '');
    // + Leboncoin (13 déc., extension de N3) : `journal_lbc_{compte}_{nav}`.
    const mv = /^journal_vrm_(\d{1,20})_[0-9a-f]{16}$/.exec(id), mc = mv ? null : /^journal_vc_([\w-]{1,40})_[0-9a-f]{16}$/.exec(id), ml = mv || mc ? null : /^journal_lbc_([\w-]{1,40})_[0-9a-f]{16}$/.exec(id);
    const m = mv ? mv : mc ? [mc[0], 'vc:' + mc[1]] : ml ? [ml[0], 'lbc:' + ml[1]] : null;
    if (!m) continue;
    const site = mv ? 'vinted' : mc ? 'vestiaire' : 'leboncoin';
    for (const e of (Array.isArray(l.e) ? l.e : [])) {
      const type = e && Object.prototype.hasOwnProperty.call(SORTES_EXTENSION, e.s) ? SORTES_EXTENSION[e.s] : null;
      const at = e ? ms(e.t) : null;
      if (!type || !at) continue;
      const cle = { item: numeroOk(e.a), tx: numeroOk(e.x) };
      const k = [m[1], at, type, cle.item || '', cle.tx || ''].join('|');
      if (vus.has(k)) continue;
      vus.add(k);
      const ev = { at, type, site, compte: m[1], cle, resultat: type === 'auto_arret' ? 'pause' : type === 'auto_refus' ? 'refuse' : 'ok', source: 'extension' };
      // (13 déc.) `auto` : `true` (extension d'avant) ou la CLÉ de l'automatisme (liste fermée ; inconnue ⇒ auto sans clé).
      if (e.auto === true || typeof e.auto === 'string') ev.auto = true;
      const ca = cleAutoValide(e.auto) || (type === 'auto_arret' && e.auto === TOUS_AUTO ? TOUS_AUTO : null); if (ca) ev.cleAuto = ca;
      const ra = raisonAuto(e.raison); if (ra) ev.raison = ra;
      if (type === 'auto_arret' && !ev.cleAuto) continue;   // un arrêt sans automatisme nommé ne dit rien de vérifiable
      // (5.369) Le n° de la version du message envoyée (1 à 5), jamais le texte.
      if (Number.isInteger(e.v) && e.v >= 1 && e.v <= 5) ev.variante = e.v;
      const de = prixOk(e.de), vers = prixOk(e.vers), p = prixOk(e.p);
      if (de != null && vers != null) ev.prix = { de, vers };
      else if (p != null) ev.prix = { p };
      out.push(ev);
    }
  }
  return out;
}

// Une commande du téléphone (`cmd_relais_*`), projetée sans corps. Seuls les
// gestes PARTIS comptent : en attente, annulée ou expirée ⇒ rien n'est parti.
const ETAT_RELAIS = { fait: 'ok', refuse: 'refuse', echec: 'refuse', 'en-cours': 'en_cours', pris: 'verifier' };
export function evenementRelais(c) {
  if (!c) return null;
  const resultat = ETAT_RELAIS[String(c.etat || '')];
  if (!resultat) return null;
  const at = ms(c.finiLe) || ms(c.prisLe) || ms(c.demandeLe);
  if (!at) return null;
  const uid = /^\d{1,20}$/.test(String(c.uid || '')) ? String(c.uid) : null;
  if (c.cmd === 'bordereau') return { at, type: 'bordereau_demande', site: 'vinted', compte: uid, cle: { tx: /^\d{1,20}$/.test(String(c.tx || '')) ? String(c.tx) : null }, resultat, source: 'relais', via: 'telephone' };
  if (c.cmd === 'lbcPublier') return { at, type: 'lbc_publication', site: 'leboncoin', compte: null, cle: { lbc: /^\d{1,20}$/.test(String(c.lbc || '')) ? String(c.lbc) : null }, resultat, source: 'relais', via: 'telephone' };
  if (c.cmd === 'exec') {
    const e = String(c.endpoint || ''), m = String(c.methode || '').toUpperCase();
    const tx = (/^\/api\/v2\/transactions\/(\d+)\//.exec(e) || [])[1] || null;
    const type = m === 'PUT' && /\/offer_requests\/\d+\/accept$/.test(e) ? 'offre_acceptee'
      : m === 'PUT' && /\/offer_requests\/\d+\/reject$/.test(e) ? 'offre_refusee'
      : m === 'POST' && /^\/api\/v2\/transactions\/\d+\/offers$/.test(e) ? 'offre_faite'
      : m === 'POST' && /^\/api\/v2\/conversations\/\d+\/replies$/.test(e) ? 'message_envoye'
      : m === 'POST' && e === '/vrm/favoris' ? 'favori'
      : null;
    if (!type) return null;
    return { at, type, site: 'vinted', compte: uid, cle: { tx }, resultat, source: 'relais', via: 'telephone' };
  }
  return null;
}

// (19 nov., ext. 5.409) Une baisse de prix RANGÉE (`cmd_prix_*`, src/prixAttente.js) : ce que l'extension a écrit
// dans sa ligne. Une baisse FAITE sur Vinted est déjà notée par l'extension (`journal_vrm_*`, « Prix baissé ») :
// elle n'entre pas deux fois. Entrent ici ce qu'aucune autre ligne ne dit : refusée (le prix avait changé, arrêt…),
// pas partie en 24 h, pas sûre, et « faite » sur Leboncoin ou Vestiaire. En attente ou annulée ⇒ rien n'est parti, rien.
const SITES_PRIX_ATTENTE = ['vinted', 'leboncoin', 'vestiaire'];
export function evenementPrixAttente(c) {
  if (!c) return null;
  const site = String(c.site || ''), e = String(c.etat || '');
  if (!SITES_PRIX_ATTENTE.includes(site)) return null;
  const resultat = e === 'fait' ? (site === 'vinted' ? null : 'ok') : e === 'refuse' || e === 'expiree' ? 'refuse' : e === 'incertain' ? 'verifier' : null;
  if (!resultat) return null;
  const at = ms(c.finiLe) || ms(c.demandeLe);
  if (!at) return null;
  const ev = { at, type: resultat === 'ok' ? 'baisse_prix' : 'baisse_prix_attente', site, compte: /^\d{1,20}$/.test(String(c.uid || '')) ? String(c.uid) : null,
    cle: site === 'vinted' ? { item: numeroOk(c.id), tx: null } : site === 'leboncoin' ? { lbc: numeroOk(c.id) } : { item: null, tx: null }, resultat, source: 'prix_attente' };
  const de = prixOk(c.prixAvant), vers = prixOk(resultat === 'ok' && c.prixVu != null ? c.prixVu : c.prix);
  if (de != null && vers != null) ev.prix = { de, vers };
  return ev;
}

// ── La lecture (côté serveur) ───────────────────────────────────────────────
// `lireVendeur(chemin)` lit AU NOM du vendeur (son jeton : RLS ne rend que SES
// lignes). `lireService(chemin)` lit avec la clé de service — utilisé pour la
// SEULE file des favoris (rangée sous le propriétaire neutre), filtrée sur
// `proprietaires` ⊇ [lui] et réduite à `groupes[lui]`.
const hache = (uid) => createHash('sha256').update(String(uid)).digest('hex');
export async function lireJournal({ userId, lireVendeur, lireService, neutre }) {
  const sources = {}; const pasLu = [];
  const comptes = await lireVendeur('vinted_accounts?select=vinted_user_id');
  const parHache = new Map();
  if (Array.isArray(comptes)) for (const c of comptes) if (c && c.vinted_user_id != null) parHache.set(hache(c.vinted_user_id), String(c.vinted_user_id));
  // Favoris
  if (lireService && neutre) {
    const rows = await lireService(`app_data?owner=eq.${neutre}&id=like.favoris_file_*&data->proprietaires=cs.${encodeURIComponent(JSON.stringify([userId]))}&select=id,groupe:data->groupes->${encodeURIComponent('"' + userId + '"')}&limit=100`);
    if (Array.isArray(rows)) sources.favoris = rows.filter((r) => /^favoris_file_[a-f0-9]{64}$/.test(String(r && r.id || ''))).map((r) => ({ compte: parHache.get(String(r.id).slice(13)) || null, jobs: r.groupe && Array.isArray(r.groupe.jobs) ? r.groupe.jobs.map((j) => ({ etat: j.etat, envoyeLe: j.envoyeLe, traiteLe: j.traiteLe, itemId: j.itemId, offre: j.offre ? true : undefined, pourcentage: j.pourcentage, variante: j.variante, auto: j.auto === true ? true : undefined, raison: typeof j.raison === 'string' ? j.raison.slice(0, 60) : undefined })) : [],
      // (13 déc., automatismes-clairs) le mode automatique : allumé ou non (lu), jamais ses textes.
      auto: r.groupe && r.groupe.auto && r.groupe.auto.reglages ? { reglages: { actif: r.groupe.auto.reglages.actif === true } } : null }));
    else { sources.favoris = null; pasLu.push('favoris'); }
  } else { sources.favoris = null; pasLu.push('favoris'); }
  const lignes = async (nom, chemin, map) => {
    // Double barrière : RLS (son jeton) ET le filtre explicite sur son identifiant.
    const r = await lireVendeur(chemin.replace('app_data?', `app_data?owner=eq.${userId}&`));
    if (!Array.isArray(r)) { sources[nom] = null; pasLu.push(nom); return; }
    sources[nom] = r.map(map);
  };
  const compteEbay = (id, prefixe) => { const k = String(id).slice(prefixe.length).replace(/^_/, ''); return k || 'principal'; };
  await lignes('ebayAgent', 'app_data?id=like.ebay_agent_journal*&select=id,items:data->items&order=id.asc&limit=50', (r) => ({ compte: compteEbay(r.id, 'ebay_agent_journal'), items: Array.isArray(r.items) ? r.items : [] }));
  await lignes('ebayRetraits', 'app_data?id=like.ebay_retraits_auto*&select=id,items:data->items&order=id.asc&limit=50', (r) => ({ compte: compteEbay(r.id, 'ebay_retraits_auto'), items: Array.isArray(r.items) ? r.items : [] }));
  await lignes('brouillons', 'app_data?id=like.vinted_brouillon_*&select=uid:data->>uid,etat:data->>etat,at:data->>at,publieLe:data->>publieLe,itemId:data->>itemId,ancienId:data->>ancienId,parVRM:data->parVRM&order=meta->>at.desc.nullslast,id.desc&limit=500', (r) => r);
  // ⚠️ Jamais `select=data` : la ligne d'un bordereau porte son PDF (§4.4).
  // ⚠️ (30 nov., fiabilite-donnees) LES PLUS RÉCENTS d'abord (`order=`) : une famille de milliers de lignes (un bordereau par
  //    vente, une republication par brouillon) coupée par `limit` SANS ordre rendait 500 lignes AU HASARD — le journal « ce
  //    que VRM a fait » pouvait taire les bordereaux et les republications d'hier (scripts/audit-comptes-securite.cjs 4.23).
  await lignes('bordereaux', 'app_data?id=like.harvest_*_label_*&select=id,uid:data->>uid,tx:data->>tx,item:data->>item,capturedAt:data->>capturedAt&order=meta->>capturedAt.desc.nullslast,id.desc&limit=500', (r) => (/_label_\d+$/.test(String(r && r.id || '')) ? r : null));
  if (Array.isArray(sources.bordereaux)) sources.bordereaux = sources.bordereaux.filter(Boolean);
  // (8 nov.) Les commandes du téléphone : le geste, jamais son corps (`args.body`
  // porte le texte d'un message) — projeté champ par champ.
  await lignes('relais', 'app_data?id=like.cmd_relais_*&select=cmd:data->>cmd,etat:data->>etat,demandeLe:data->>demandeLe,prisLe:data->>prisLe,finiLe:data->>finiLe,uid:data->args->>uid,tx:data->args->>tx,lbc:data->args->>id,methode:data->args->>method,endpoint:data->args->>endpoint&order=id.desc&limit=300', (r) => r);
  // (19 nov., ext. 5.409) Les baisses de prix rangées en attente : scalaires seulement.
  await lignes('prixAttente', 'app_data?id=like.cmd_prix_*&select=site:data->>site,etat:data->>etat,demandeLe:data->>demandeLe,finiLe:data->>finiLe,uid:data->args->>uid,id:data->args->>id,prix:data->>prix,prixAvant:data->>prixAvant,prixVu:data->>prixVu&order=id.desc&limit=200', (r) => r);
  // (10 nov., lot G) Les gestes notés par l'extension 5.337 : `e` seulement (jamais `data`).
  await lignes('extension', 'app_data?id=like.journal_vrm_*&select=id,e:data->e&order=meta->>at.desc.nullslast,id.asc&limit=200', (r) => r);
  // (13 déc., automatismes-clairs) Les gestes de l'extension sur Vestiaire (`journal_vc_{compte}_{nav}`) : `e` seulement.
  const vc = await lireVendeur(`app_data?owner=eq.${userId}&id=like.journal_vc_*&select=id,e:data->e&order=meta->>at.desc.nullslast,id.asc&limit=100`);
  if (Array.isArray(vc) && Array.isArray(sources.extension)) sources.extension = [...sources.extension, ...vc];
  else if (!Array.isArray(vc)) pasLu.push('vestiaire');
  // (13 déc., automatismes-clairs) Le journal des automatisations eBay du serveur. La ligne `ebay_tokens_automatismes` est
  // invisible à SA session (migration 058 : rien de `ebay_tokens*` n'est rendu à un navigateur) ⇒ lue par la clé de
  // service, filtrée sur SON identifiant (jeton vérifié), et PROJETÉE : le journal et les seuls interrupteurs des moteurs.
  let ebayComptes = null;
  if (lireService) {
    const r = await lireService(`app_data?owner=eq.${userId}&id=eq.ebay_tokens_automatismes&select=journal:data->journal,comptes:data->comptes&limit=1`);
    if (Array.isArray(r)) {
      const l = r[0] || null;
      sources.ebayAuto = l && Array.isArray(l.journal) ? l.journal : [];
      ebayComptes = {};
      const cs = l && l.comptes && typeof l.comptes === 'object' ? l.comptes : {};
      for (const [ref, c] of Object.entries(cs)) {
        const rg = c && c.reglages && typeof c.reglages === 'object' ? c.reglages : {};
        ebayComptes[ref] = { reglages: Object.fromEntries(Object.entries(rg).map(([m, v]) => [m, { actif: !!(v && v.actif === true) }])) };
      }
    } else { sources.ebayAuto = null; pasLu.push('ebayAuto'); }
  } else { sources.ebayAuto = null; pasLu.push('ebayAuto'); }
  // (13 déc.) Les offres automatiques Leboncoin / Vestiaire : `e` seulement (le titre y est, jamais rendu).
  await lignes('oas', 'app_data?id=like.oas_journal_*&select=id,e:data->e&order=id.asc&limit=20', (r) => r);
  // (11 nov., 5.350) Les alertes de modération : `e` seulement.
  await lignes('moderation', `app_data?id=like.moderation_vinted_*&select=${SELECT_MODERATION}&order=id.asc&limit=100`, (r) => r);
  return { evenements: evenementsJournal(sources), pasLu, nonJournalise: NON_JOURNALISE.map(([id, texte]) => ({ id, texte })),
    etatsAuto: etatsAutoServeur({ ebay: ebayComptes, favoris: sources.favoris }) };
}
