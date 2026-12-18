import { localeCourante, trOu } from './i18n/index.js';
// ── SÉCURITÉ DU COMPTE VRM — les règles de l'écran (4 nov.) ──────────────────
// Trois gestes de Paramètres → Mon compte, chacun avec une règle pure que
// `scripts/audit-securite-compte.cjs` exécute :
//   · « Se déconnecter partout » (`deconnecterPartout`) : Supabase ferme TOUTES
//     les sessions (scope global). On n'efface ce navigateur QU'APRÈS que
//     Supabase a dit oui : une panne ne fait croire à rien (« pas su » ≠ fait).
//   · « Appareils connectés » : la liste vient de `/api/compte?mode=appareils`.
//   · « Ce que VRM a fait » (`ligneJournal`, `filtrerJournal`) : chaque ligne
//     nomme l'article par son IDENTITÉ (l'identifiant d'annonce ⇒ sa fiche N°),
//     jamais par un titre ; sans fiche, « article » + l'identifiant, pas un N°
//     deviné (§5 : mieux vaut un blanc qu'un faux).

// Rend 'ok' · 'refuse' (jeton refusé : déjà déconnecté ailleurs) · 'injoignable'.
export async function deconnecterPartout({ fetch: f, url, apikey, jeton }) {
  if (!jeton) return 'refuse';
  try {
    const r = await f(`${url}/auth/v1/logout?scope=global`, { method: 'POST', headers: { apikey, Authorization: `Bearer ${jeton}` } });
    if (r && (r.status === 204 || r.status === 200)) return 'ok';
    if (r && (r.status === 401 || r.status === 403)) return 'refuse';
    return 'injoignable';
  } catch (_) { return 'injoignable'; }
}

// (16 déc., securite-connexion) « Se déconnecter » fermait la session DANS CE NAVIGATEUR seulement : le jeton de
// renouvellement restait valable chez Supabase (des semaines), et une copie volée (ordinateur prêté, sauvegarde du
// navigateur) rouvrait le compte après la déconnexion. Désormais Supabase ferme AUSSI cette session (`scope=local` :
// CELLE-CI, pas les autres appareils ni la session à part de l'extension). `keepalive` : la demande part même si la
// page se recharge juste après. Au mieux : une panne ne retient pas la déconnexion locale (on ne garde jamais
// quelqu'un connecté parce que le réseau est coupé). Rend 'ok' · 'refuse' · 'injoignable'.
export async function fermerCetteSession({ fetch: f, url, apikey, jeton }) {
  if (!jeton || typeof f !== 'function') return 'refuse';
  try {
    const r = await f(`${url}/auth/v1/logout?scope=local`, { method: 'POST', keepalive: true, headers: { apikey, Authorization: `Bearer ${jeton}` } });
    if (r && (r.status === 204 || r.status === 200)) return 'ok';
    if (r && (r.status === 401 || r.status === 403)) return 'refuse';
    return 'injoignable';
  } catch (_) { return 'injoignable'; }
}

// (11 nov., lot connexions-oauth) « Déconnecter les autres appareils » : Supabase
// ferme toutes les sessions SAUF celle de ce jeton (`scope=others`). Même trois
// états : 'ok' · 'refuse' · 'injoignable' (une panne ne fait croire à rien).
export async function deconnecterAutres({ fetch: f, url, apikey, jeton }) {
  if (!jeton) return 'refuse';
  try {
    const r = await f(`${url}/auth/v1/logout?scope=others`, { method: 'POST', headers: { apikey, Authorization: `Bearer ${jeton}` } });
    if (r && (r.status === 204 || r.status === 200)) return 'ok';
    if (r && (r.status === 401 || r.status === 403)) return 'refuse';
    return 'injoignable';
  } catch (_) { return 'injoignable'; }
}

// Ce que dit la confirmation. L'extension a SA propre session VRM (fabriquée
// par `/api/compte?mode=session-extension`) : « partout » la ferme aussi. Une
// extension qui sait la liaison (5.171+) se reconnecte toute seule quand VRM est
// rouvert et connecté dans ce Chrome ; une plus ancienne demande son mot de passe.
// (24 nov., lot textes-restes) La CLÉ du texte (src/i18n/langues/*/textesRestes.js) : le français et ses
// quatre traductions y sont écrits en entier, une phrase par cas (l'écran fait `tr(cle)`).
export function cleConfirmationPartout({ extension }) {
  return 'appareils.partout.desc.' + (extension === 'liaison' ? 'liaison' : extension === 'ancienne' ? 'ancienne' : 'inconnue');
}

// ── Le journal ──────────────────────────────────────────────────────────────
export const LIBELLES_TYPE = {
  favori: 'Message à un favori',
  favori_offre: 'Message et offre',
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
  // (10 nov., lot G) notés par l'extension 5.337 (`journal_vrm_*`)
  baisse_prix: 'Prix baissé',
  baisse_prix_attente: 'Baisse de prix en attente',   // (19 nov., ext. 5.409) l'issue d'une baisse rangée : refusée, pas sûre, pas partie en 24 h
  annonce_modifiee: 'Annonce modifiée',
  // (11 nov., extension 5.340) relu chez Vinted après son clic
  vacances_pose: 'Mode vacances · posé',
  vacances_retire: 'Mode vacances · retiré',
  // (19 nov., ext. 5.409, décision 3) relu chez Vinted : jamais une suppression
  annonce_masquee: 'Masquée sur Vinted · vendue ailleurs',
  annonce_demasquee: 'Remise en vue sur Vinted · vente annulée',
  // (11 nov., 5.350) constatés chez Vinted, jamais un geste de VRM
  moderation_masquee: 'Annonce masquée par Vinted',
  moderation_disparue: 'Annonce disparue · peut-être retirée par Vinted',
  moderation_banni: 'Compte fermé par Vinted',
  moderation_restreint: 'Compte limité par Vinted',
  // (11 déc., lot confiance-argent) lus dans leur registre par l'écran (src/journalVrmPlus.js) ; le texte affiché passe par tr()
  facture_envoyee: 'Facture envoyée',
  numero_reattribue: 'N° réattribué (doublon)',
  ranges_emails: 'E-mails rangés',   // (11 déc.) pas « emails_… » : ce préfixe est celui des lignes e-mail de la base (audit-colis-famille E2)
  // (11 déc., lot decisions-expliquees) colis vus partir (règle du départ), Leboncoin mis en pause (vendue ailleurs)
  colis_parti: 'Colis parti · retiré de À envoyer',
  colis_a_verifier: 'Colis peut-être parti · à vérifier',
  lbc_pause_auto: 'Mise en pause sur Leboncoin · vendue ailleurs',
  // (13 déc., automatismes-clairs) l'écran passe ces libellés par tr() (`autoJ.type.*`) ; ici, le texte de repli
  ebay_auto: 'Automatisme eBay',
  auto_arret: 'Automatisme arrêté',
  message_acheteur: 'Message à un acheteur',
  evaluation: 'Évaluation laissée',
  stock_auto: 'Stock remis à jour',
  mise_en_ligne: 'Brouillon mis en ligne',
  relance_offre: 'Offre relancée',
  auto_refus: 'Geste automatique refusé',
  repub_lancee: 'Republication programmée lancée',
};
export const LIBELLES_RESULTAT = { ok: 'Fait', refuse: 'Refusé', pause: 'En pause', verifier: 'À vérifier', en_cours: 'En cours', saute: 'Sauté' };   // (13 déc.) sauté : un automatisme eBay n'a rien fait, avec SA raison
// Les filtres de type (puces) : regroupés comme Julien les nomme.
export const FILTRES_TYPE = [
  ['tous', 'Tout'], ['offres', 'Offres et messages'], ['favoris', 'Favoris'], ['republication', 'Republications'], ['prix', 'Prix'], ['ebay', 'eBay'], ['bordereau', 'Bordereaux'], ['leboncoin', 'Leboncoin'], ['moderation', 'Vinted'], ['automatismes', 'Arrêts'],
];
const familleType = (t) => (t === 'favori' || t === 'favori_offre' ? 'favoris'
  : t === 'ebay_retrait' || t === 'ebay_action' || t === 'ebay_auto' ? 'ebay'
  : t === 'auto_arret' || t === 'auto_refus' ? 'automatismes'
  : t === 'repub_lancee' ? 'republication'
  : t === 'message_acheteur' || t === 'evaluation' || t === 'relance_offre' ? 'offres'
  : t === 'mise_en_ligne' ? 'republication'
  : t === 'stock_auto' ? 'prix'
  : t === 'bordereau_demande' ? 'bordereau'
  : t === 'offre_acceptee' || t === 'offre_refusee' || t === 'offre_faite' || t === 'message_envoye' ? 'offres'
  : t === 'baisse_prix' || t === 'baisse_prix_attente' || t === 'annonce_modifiee' ? 'prix'
  : t === 'lbc_publication' || t === 'lbc_pause_auto' ? 'leboncoin'
  : t === 'colis_parti' || t === 'colis_a_verifier' ? 'colis'
  : t === 'facture_envoyee' ? 'factures' : t === 'numero_reattribue' ? 'numeros' : t === 'ranges_emails' ? 'emails'
  : /^moderation_/.test(String(t || '')) ? 'moderation' : t);

// (13 déc., automatismes-clairs) `auto` : la clé d'UN automatisme (src/automatisations/cles.js) — seuls ses gestes, notés
// avec SA clé (jamais un geste rattaché par ressemblance). Absent ⇒ tout.
export function filtrerJournal(evts, { compte = '*', type = 'tous', auto = null } = {}) {
  return (Array.isArray(evts) ? evts : []).filter((e) => e
    && (!auto || e.cleAuto === auto)
    && (compte === '*' || !compte || String(e.compte || '') === String(compte))
    && (type === 'tous' || !type || familleType(e.type) === type));
}

// `numeroDeItem(itemId)` : le N° de la fiche de CET identifiant, ou null.
// `nomCompte(uid)` : le pseudo du compte, ou null.
export function ligneJournal(e, { numeroDeItem, nomCompte } = {}) {
  const c = (e && e.cle) || {};
  let article = null;
  if (c.item && numeroDeItem) { const n = numeroDeItem(c.item); if (n) article = 'N°' + n; }
  if (!article && c.ancien && numeroDeItem) { const n = numeroDeItem(c.ancien); if (n) article = 'N°' + n; }
  if (!article && e && e.num && (e.type === 'lbc_pause_auto' || e.type === 'colis_parti' || e.type === 'colis_a_verifier' || e.type === 'ebay_auto')) article = 'N°' + e.num;   // (13 déc.) eBay : le N° lu dans SON SKU par le serveur
  if (!article && c.sku) article = 'SKU ' + c.sku;
  if (!article && c.item) article = 'article ' + c.item;
  if (!article && c.facture) article = c.facture;   // (11 déc.) la facture par SON numéro (FA-2026-0040)
  if (!article && c.tx) article = 'commande ' + c.tx;
  if (!article && c.lbc) article = 'annonce Leboncoin ' + c.lbc;
  const compte = e && e.compte ? ((nomCompte && nomCompte(e.compte)) || (e.compte === 'principal' ? trOu('sc.ebayPrincipal', 'compte eBay principal') : null)) : null;
  const titre = ((e && e.type === 'ebay_action' && e.action) ? e.action : (LIBELLES_TYPE[e && e.type] || 'Action')) + (e && e.auto === true ? ' (auto)' : '')
    // (12 nov., ext. 5.369) La version du message envoyée (n°, jamais le texte).
    + (e && Number.isInteger(e.variante) && e.variante >= 1 && e.variante <= 5 ? ` · version ${e.variante}` : '');
  // (10 nov., lot G) Les prix notés par l'extension : « 60 € → 54 € » ou « 52 € » (jamais deviné).
  const eur = (n) => `${Number(n).toLocaleString(localeCourante(), { maximumFractionDigits: 2 })} €`;
  const px = e && e.prix && typeof e.prix === 'object' ? e.prix : null;
  const montant = px && Number.isFinite(px.de) && Number.isFinite(px.vers) ? `${eur(px.de)} → ${eur(px.vers)}` : px && Number.isFinite(px.p) ? eur(px.p) : null;
  // (11 déc.) Le N° réattribué : l'article est dit par son N° ACTUEL (sa fiche) ; ici l'ancien, s'il est noté (jamais deviné).
  const numeros = e && e.type === 'numero_reattribue' && e.de ? `avant N°${e.de}` : null;
  if (!article && e && e.type === 'numero_reattribue' && e.num) article = 'N°' + e.num;
  // (8 nov.) La PREUVE : la ligne de sa base qui note ce geste (posée par le
  // serveur). Absente ⇒ « d'où vient cette ligne : pas su », jamais rien.
  const preuve = e && typeof e.preuve === 'string' && e.preuve ? e.preuve : null;
  return { titre, article, montant: montant || numeros, compte, preuve, resultat: LIBELLES_RESULTAT[e && e.resultat] || '—', aVerifier: !!e && (e.resultat === 'verifier' || e.resultat === 'refuse') };
}

// Les comptes présents dans le journal (pour les puces de compte), dans l'ordre
// de la première apparition.
export function comptesDuJournal(evts) {
  const vus = []; const s = new Set();
  for (const e of Array.isArray(evts) ? evts : []) if (e && e.compte && !s.has(String(e.compte))) { s.add(String(e.compte)); vus.push(String(e.compte)); }
  return vus;
}
