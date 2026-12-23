// ════════════════════════════════════════════════════════════════════════════
//  LA NOTE DE QUALITÉ D'UNE ANNONCE eBAY, AVANT DE PUBLIER (23 déc. 2026, lot ebay-innov, chantier 9) — module PUR.
//  Pour TOUT article. Elle juge l'annonce en préparation sur des FAITS de l'annonce, jamais devinés :
//    titre        les 80 caractères qu'eBay permet : combien sont utilisés (≥ 60 = bon) ;
//    requis       les caractéristiques OBLIGATOIRES de la catégorie (Taxonomy, forme `lireAspects`) encore vides ;
//    recommandes  les caractéristiques CONSEILLÉES par eBay (`recommande`) encore vides ;
//    photos       le nombre de photos (eBay en prend 24 ; 6 ou plus = bon, la même règle que src/ebay/santeAnnonce.js) ;
//    description  un texte (une phrase au moins).
//  Un point PAS SU (catégorie pas encore choisie ⇒ caractéristiques inconnues) vaut null : il ne compte ni pour ni contre
//  et la COUVERTURE (« 3 points lus sur 5 ») est rendue à côté (§5 : un total partiel ne se dit pas complet). Aucun point
//  lu ⇒ note null (« — »).
//  Chaque point faible NOMME ce qui manque (`manque`) et porte SON geste (`geste`) : l'écran (QualiteAnnonce.jsx) le
//  corrige en un toucher quand un fait le permet (le titre composé par src/ebay/titreRecherche.js, les caractéristiques
//  remplies depuis la fiche par src/ebay/vintedVersEbay.js `aspectsDepuisFiche`) ; sinon il amène au champ.
//  Ce n'est PAS la santé d'une annonce en ligne (src/ebay/santeAnnonce.js, autre lot) : ici, avant de publier.
//  scripts/audit-ebay-titre-qualite.cjs l'exécute.
// ════════════════════════════════════════════════════════════════════════════
export const TITRE_MAX = 80;
export const TITRE_BON = 60;
export const PHOTOS_BON = 6;
export const PHOTOS_MAX = 24;
export const POIDS = Object.freeze({ titre: 25, requis: 30, recommandes: 15, photos: 20, description: 10 });
const propre = (s) => String(s == null ? '' : Array.isArray(s) ? s.join(' ') : s).replace(/\s+/g, ' ').trim();
const rempli = (v) => (Array.isArray(v) ? v.some((x) => propre(x)) : !!propre(v));

// Entrée : { titre, aspects, valeurs, photos, description }
//   aspects : [{ nom, requis, recommande }] (la forme `lireAspects`), ou null/undefined = pas encore lus ;
//   valeurs : { nom: valeur } remplies (si absentes, `aspects[].valeur` est lue) ;
//   photos  : un NOMBRE (ou un tableau d'adresses).
// Rend { note: 0–100 | null, lus, sur: 5, points:[{ cle, etat:'ok'|'faible'|null, part, manque:[], geste, ... }] }.
export function noteQualite(e = {}) {
  const points = [];
  // TITRE
  const t = propre(e.titre);
  const n = t.length;
  points.push({ cle: 'titre', etat: n >= TITRE_BON && n <= TITRE_MAX ? 'ok' : 'faible', part: n > TITRE_MAX ? 0 : n >= TITRE_BON ? 1 : n / TITRE_BON,
    longueur: n, max: TITRE_MAX, restants: Math.max(0, TITRE_MAX - n), manque: n > TITRE_MAX ? ['trop-long'] : n < TITRE_BON ? ['longueur'] : [], geste: 'titre' });
  // CARACTÉRISTIQUES
  const L = Array.isArray(e.aspects) ? e.aspects.filter((a) => a && a.nom) : null;
  const val = e.valeurs && typeof e.valeurs === 'object' ? e.valeurs : null;
  const valeurDe = (a) => (val ? val[a.nom] : a.valeur);
  for (const [cle, filtre] of [['requis', (a) => a.requis === true], ['recommandes', (a) => a.requis !== true && a.recommande === true]]) {
    if (!L) { points.push({ cle, etat: null, part: 0, manque: [], geste: cle }); continue; }
    const tous = L.filter(filtre);
    const vides = tous.filter((a) => !rempli(valeurDe(a))).map((a) => String(a.nom));
    points.push({ cle, etat: vides.length ? 'faible' : 'ok', part: tous.length ? (tous.length - vides.length) / tous.length : 1, total: tous.length, manque: vides, geste: cle });
  }
  // PHOTOS
  const np = Array.isArray(e.photos) ? e.photos.filter(Boolean).length : Number.isInteger(e.photos) ? e.photos : null;
  points.push(np == null ? { cle: 'photos', etat: null, part: 0, manque: [], geste: 'photos' }
    : { cle: 'photos', etat: np >= PHOTOS_BON ? 'ok' : 'faible', part: Math.min(np, PHOTOS_BON) / PHOTOS_BON, nombre: np, max: PHOTOS_MAX, manque: np < PHOTOS_BON ? ['photos'] : [], manquent: Math.max(0, PHOTOS_BON - np), geste: 'photos' });
  // DESCRIPTION
  const d = e.description == null ? null : propre(String(e.description).replace(/<[^>]+>/g, ' '));
  points.push(d == null ? { cle: 'description', etat: null, part: 0, manque: [], geste: 'description' }
    : { cle: 'description', etat: d.length >= 20 ? 'ok' : 'faible', part: d.length >= 20 ? 1 : 0, manque: d.length >= 20 ? [] : ['description'], geste: 'description' });
  const lus = points.filter((p) => p.etat !== null);
  const poids = lus.reduce((s, p) => s + POIDS[p.cle], 0);
  const note = lus.length && poids ? Math.round(lus.reduce((s, p) => s + POIDS[p.cle] * p.part, 0) / poids * 100) : null;
  return { note, lus: lus.length, sur: points.length, points };
}
