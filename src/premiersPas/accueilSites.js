// ═══════════════════════════════════════════════════════════════════════════
// LES PREMIERS PAS ANIMÉS — LA RÈGLE (20 déc. 2026, premiers-pas-sites)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « il faut des animations, plus belles, qui permettent à l'utilisateur de beaucoup mieux comprendre »,
// « la personne ne saura peut-être même pas que VRM propose ces 4 sites-là » : les onglets de base ne montrent pas un site
// qui n'est pas branché. Trois moments, chacun passable, montré UNE fois, rejouable depuis l'aide :
//   1. 'accueil' — le robot présente les 4 sites (leurs vraies marques), puis « Tu vends où ? » dit comment brancher chacun ;
//   2. 'visite'  — le robot va d'onglet en onglet (la vraie barre du bas, la vraie colonne) et dit à quoi sert chacun ;
//   3. dans l'app, un site pas encore branché est une rangée calme « Ajouter Leboncoin » dans Mes comptes (jamais une carte
//      qui revient, CLAUDE.md §2.10).
// La mémoire : `vrm_premiers_pas_anim` dans la ligne `main` du vendeur (synchronisée, la même sur tous ses appareils) :
// { accueil: ISO|null, visite: ISO|null }. « Pas su » (nuage pas prêt : `undefined`) ⇒ RIEN ne s'ouvre (§5).
// Module PUR (aucune lecture, aucun React) : scripts/audit-premiers-pas-sites.cjs l'exécute et le mute.
// ═══════════════════════════════════════════════════════════════════════════

export const CLE_PREMIERS_PAS_ANIM = 'vrm_premiers_pas_anim';
export const MOMENTS = Object.freeze(['accueil', 'visite']);
// L'ordre de présentation : celui de « Tu vends où ? » (src/parcoursNouveau/regle.js `SITES_PARCOURS`).
export const SITES_ACCUEIL = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
export const NOMS_SITES = Object.freeze({ vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' });
export const DOMAINES = Object.freeze({ vinted: 'vinted.fr', leboncoin: 'leboncoin.fr', vestiaire: 'vestiairecollective.com', ebay: 'ebay.fr' });
// Les adresses que l'extension lit (les mêmes que src/parcoursNouveau/Demarrage.jsx) — jamais une adresse inventée.
export const LIENS_SITES = Object.freeze({
  vinted: 'https://www.vinted.fr',
  leboncoin: 'https://www.leboncoin.fr/compte/part/mes-annonces',
  vestiaire: 'https://www.vestiairecollective.com/',
});
// Comment se branche chaque site : Vinted, Leboncoin et Vestiaire se lisent par l'extension (l'ajouter, puis ouvrir le site
// une fois, connecté) ; eBay par sa connexion officielle (aucune extension).
export const BRANCHER = Object.freeze({
  vinted: Object.freeze(['extension', 'ouvrir']),
  leboncoin: Object.freeze(['extension', 'ouvrir']),
  vestiaire: Object.freeze(['extension', 'ouvrir']),
  ebay: Object.freeze(['relier']),
});

const iso = (x) => (typeof x === 'string' && Number.isFinite(Date.parse(x)) ? x : null);

// La valeur rangée → { accueil, visite } (ISO ou null). Illisible ⇒ jamais vu.
export function lireAnim(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  return { accueil: iso(o.accueil), visite: iso(o.visite) };
}

// Faut-il montrer ce moment ? `v` undefined = pas encore lu ⇒ non (jamais sur « pas su »). `exemple` (mode exemple) et
// `proprietaire` (le compte de Julien) : non — sauf rejoué à la main (`force`).
export function aMontrer(v, moment, { exemple = false, force = false } = {}) {
  if (!MOMENTS.includes(moment)) return false;
  if (force) return true;
  if (v === undefined || exemple) return false;
  return !lireAnim(v)[moment];
}

// Le moment noté vu (ou passé) : la valeur à ranger. Un moment déjà noté garde SA première date.
export function marquerVu(v, moment, maintenant = Date.now()) {
  const a = lireAnim(v);
  if (!MOMENTS.includes(moment)) return a;
  return { ...a, [moment]: a[moment] || new Date(maintenant).toISOString() };
}

// La phrase « comment le brancher » d'un site : une clé et ses variables (le dessin la traduit).
export function brancherSite(site) {
  const pas = BRANCHER[site];
  if (!pas) return [];
  return pas.map((p) => ({ cle: 'pps.brancher.' + p, vars: { site: NOMS_SITES[site], domaine: DOMAINES[site] } }));
}

// Les sites à PROPOSER dans Mes comptes (« Ajouter Leboncoin ») : ceux dont on SAIT qu'aucun compte n'est vu.
// `comptes` : { site: nombre|null|undefined } — null ou undefined (pas su, lecture en cours) ⇒ jamais proposé.
// `plateformes` : ses sites choisis (« Tu vends où ? ») ou null : un site qu'il a choisi vient en tête, les autres suivent
// dans l'ordre de présentation (il peut ne pas savoir que VRM les gère).
export function sitesAAjouter(comptes = {}, plateformes = null) {
  const sur = (s) => { const n = comptes[s]; return n === 0; };
  const choisis = Array.isArray(plateformes) ? plateformes : [];
  const l = SITES_ACCUEIL.filter(sur);
  return [...l.filter((s) => choisis.includes(s)), ...l.filter((s) => !choisis.includes(s))];
}

// La visite des onglets : chaque étape vise l'onglet RÉEL (la barre du bas au téléphone, la colonne à l'ordinateur), par
// les attributs que posent src/natif/BarreOnglets.jsx (`data-n-onglet`) et src/natif/BarreLaterale.jsx (`data-n-entree`).
// Un onglet absent de l'écran est sauté (jamais pointé dans le vide).
export const VISITE_ONGLETS = Object.freeze([
  { cle: 'journee', ids: ['journee', 'today', 'dashboard'] },
  // (1er janv., v25) Depuis les onglets de site (23 déc.), la barre du téléphone porte Vinted, eBay et Stock : la visite n'en disait que deux.
  { cle: 'vinted', ids: ['vinted'] },
  { cle: 'ebay', ids: ['ebay'] },
  { cle: 'annonces', ids: ['annonces', 'paires', 'listings'] },
  { cle: 'ventes', ids: ['ventes', 'sales'] },
  { cle: 'achats', ids: ['achats', 'purchases'] },
  { cle: 'stock', ids: ['garage', 'stock'] },
  { cle: 'argent', ids: ['compta', 'argent', 'money'] },
]);
export const selecteurOnglet = (e) => e.ids.map((id) => `[data-n-onglet="${id}"], [data-n-entree="${id}"], [data-nav-entree="${id}"]`).join(', ');

// La place du robot à côté d'un onglet : au-dessus d'une barre du bas, à droite d'une colonne. `r` : le rectangle de
// l'onglet ; `W`, `H` : la fenêtre ; `taille` : le robot ; `bw`, `bh` : la bulle. Rend { rx, ry, bx, by, cote } (pixels),
// toujours DANS la fenêtre (marge 12).
export function placerRobot(r, W, H, taille = 44, bw = 280, bh = 120, marge = 12) {
  const borne = (v, min, max) => Math.max(min, Math.min(max, v));
  const enBas = r.top > H * 0.6;           // une barre du bas
  if (enBas) {
    const rx = borne(r.left + r.width / 2 - taille / 2, marge, W - taille - marge);
    const ry = borne(r.top - taille - 10, marge, H - taille - marge);
    const bx = borne(r.left + r.width / 2 - bw / 2, marge, W - bw - marge);
    const by = borne(ry - bh - 10, marge, H - bh - marge);
    return { rx, ry, bx, by, cote: 'haut' };
  }
  // Une colonne (ou tout autre onglet) : à droite.
  const rx = borne(r.right + 12, marge, W - taille - marge);
  const ry = borne(r.top + r.height / 2 - taille / 2, marge, H - taille - marge);
  const bx = borne(rx + taille + 10, marge, W - bw - marge);
  const by = borne(r.top + r.height / 2 - bh / 2, marge, H - bh - marge);
  return { rx, ry, bx, by, cote: 'droite' };
}
