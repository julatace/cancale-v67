// ── src/automatisations/cles.js — LA LISTE FERMÉE DES AUTOMATISMES (13 déc., automatismes clairs) ──────────────────────
// Julien (13 déc.) : « que tout soit clair, précis, simple et traçable ». Chaque geste automatique noté au journal « Ce que
// VRM a fait » porte la CLÉ de l'automatisme qui l'a fait (`k`), prise dans CETTE liste et nulle part ailleurs. Mêmes clés,
// même ordre que les rangées du panneau de l'extension (`AUTO_GROUPES6` de vrm-badge.js, quatre groupes) — plus la
// republication programmée (atelier « Republier », lancée par lui à une heure dite).
// ⚠️ L'extension en porte une COPIE refabriquée par `node scripts/recopier-cles-auto.cjs` (entre les balises
// `<cles-auto>` de vinted-sync-extension/background.js) — jamais modifiée à la main (`audit-automatismes-ext` le vérifie).
export const CLES_AUTO = Object.freeze([
  { cle: 'favoris', groupe: 'favoris' },
  { cle: 'lot', groupe: 'favoris' },
  { cle: 'favfiltres', groupe: 'favoris' },
  { cle: 'agent', groupe: 'offres' },
  { cle: 'offres', groupe: 'offres' },
  { cle: 'paliers', groupe: 'offres' },
  { cle: 'relance', groupe: 'offres' },
  { cle: 'reponses', groupe: 'offres' },
  { cle: 'baisse', groupe: 'baisse' },
  { cle: 'cycle', groupe: 'baisse' },
  { cle: 'brouillons', groupe: 'baisse' },
  { cle: 'sauvegarde', groupe: 'baisse' },
  { cle: 'dressing', groupe: 'baisse' },
  { cle: 'repubprog', groupe: 'baisse' },
  { cle: 'av-bordereau', groupe: 'apresvente' },
  { cle: 'av-msgVente', groupe: 'apresvente' },
  { cle: 'av-msgFinalise', groupe: 'apresvente' },
  { cle: 'av-msgRelais', groupe: 'apresvente' },
  { cle: 'av-msgEvaluation', groupe: 'apresvente' },
  { cle: 'av-eval5', groupe: 'apresvente' },
  { cle: 'stockauto', groupe: 'apresvente' },
  { cle: 'retirer', groupe: 'apresvente' },
]);
export const CLES_AUTO_IDS = Object.freeze(CLES_AUTO.map((x) => x.cle));
