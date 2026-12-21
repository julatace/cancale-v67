// ═══════════════════════════════════════════════════════════════════════════
// LES DÉMOS « VOIR COMMENT ÇA MARCHE » — LA RÈGLE (20 déc. 2026, demos-anim)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « des belles vidéos de l'application, des démonstrations : une souris qui va cliquer sur ces
// endroits, le robot qui va se mettre à parler, à se déplacer », « pour toutes les premières fois, pour absolument tout ».
// Une démo = un petit film JOUÉ dans la page (src/demos/DemoLecteur.jsx), sur des données INVENTÉES (src/demos/donnees.js),
// sans rien écrire nulle part. La première fois qu'il ouvre une fonction, l'île propose UNE fois « Voir comment ça
// marche · 20 s » ; passable (l'île part seule), rejouable depuis le « ? » de l'écran et depuis Réglages → Aide.
// La mémoire : `vrm_demos_vues` dans la ligne `main` (synchronisée) : { offert: { id: ISO }, vu: { id: ISO } }.
// « Pas su » (nuage pas prêt : undefined) ⇒ rien n'est proposé (CLAUDE.md §5). Module PUR : scripts/audit-demos.cjs l'exécute.
// ═══════════════════════════════════════════════════════════════════════════

export const CLE_DEMOS = 'vrm_demos_vues';
// Les démos, dans l'ordre de la galerie. `duree` en secondes (20 à 40) : la vraie durée du film (src/demos/scenarios.js).
export const IDS_DEMOS = Object.freeze(['brancher', 'publier', 'republier', 'favoris', 'vente', 'achat', 'argent', 'scanner']);
// L'écran (onglet de l'app) ou la fonction qui propose sa démo à la première ouverture.
export const DEMO_DE = Object.freeze({
  vintedaccounts: 'brancher',
  paires: 'publier', annonces: 'publier', listings: 'publier',
  republier: 'republier',
  favoris: 'favoris',
  ventes: 'vente', sales: 'vente',
  achats: 'achat', purchases: 'achat',
  compta: 'argent', argent: 'argent',
  scanner: 'scanner',
});
// Le « ? » d'un écran (clé de src/aideEcrans.js) → sa démo.
// (Les clés sont celles de AIDE_ECRANS ; plusieurs démos par écran quand l'écran porte plusieurs fonctions.)
export const DEMO_DE_AIDE = Object.freeze({
  journee: ['brancher', 'scanner'],
  annonces: ['publier', 'republier', 'favoris'],
  ventes: ['vente'], colis: ['vente'],
  achats: ['achat'],
  compta: ['argent'], dashboard: ['argent'],
  settings: ['brancher'],
});

const iso = (x) => (typeof x === 'string' && Number.isFinite(Date.parse(x)) ? x : null);
const carte = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});

export function lireDemos(v) {
  const o = carte(v);
  const nettoie = (m) => Object.fromEntries(Object.entries(carte(m)).filter(([k, d]) => IDS_DEMOS.includes(k) && iso(d)));
  return { offert: nettoie(o.offert), vu: nettoie(o.vu) };
}

// Proposer la démo `id` maintenant ? Jamais sur « pas su », jamais en mode exemple, jamais deux fois (proposée OU vue).
export function aOffrir(v, id, { exemple = false } = {}) {
  if (!IDS_DEMOS.includes(id)) return false;
  if (v === undefined || exemple) return false;
  const d = lireDemos(v);
  return !d.offert[id] && !d.vu[id];
}

// Noter « proposée » ou « vue » : la première date reste.
export function noterDemo(v, id, quoi = 'offert', maintenant = Date.now()) {
  const d = lireDemos(v);
  if (!IDS_DEMOS.includes(id) || (quoi !== 'offert' && quoi !== 'vu')) return d;
  return { ...d, [quoi]: { ...d[quoi], [id]: d[quoi][id] || new Date(maintenant).toISOString() } };
}

export const demoDe = (ecran) => (ecran && DEMO_DE[ecran]) || null;
export const demosDeAide = (cle) => (cle && DEMO_DE_AIDE[cle]) || [];
