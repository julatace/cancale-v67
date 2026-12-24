// ════════════════════════════════════════════════════════════════════════════
//  LE TITRE FAIT POUR LA RECHERCHE eBAY (23 déc. 2026, lot ebay-innov, chantier 10) — module PUR.
//  Pour TOUT article (vêtement, sac, montre, objet…), jamais propre à un type d'article.
//
//  eBay cherche d'abord dans le TITRE (80 caractères) : un acheteur tape la marque, le modèle, le type, la taille, la
//  couleur. Ce module range les FAITS que l'annonce porte déjà — et RIEN d'autre :
//    marque · modèle · type · taille · couleur · matière · état · mots attendus de la catégorie
//  « Mots attendus de la catégorie » = les VALEURS qu'il a remplies dans les caractéristiques obligatoires ou conseillées
//  qu'eBay demande pour SA catégorie (Taxonomy `get_item_aspects_for_category`, forme `lireAspects`) : un fait de
//  l'annonce, jamais un mot ajouté par VRM.
//  ⚠️ RIEN N'EST INVENTÉ (CLAUDE.md §2.3, §5) : un champ vide est OMIS ; aucun mot de modèle ajouté ; aucune taille
//  convertie ici (src/ebay/pointures.js le fait, à part) ; aucun « TOP », « RARE », « NEUF » qui ne soit pas un fait.
//  Quand 80 caractères ne suffisent pas, on lâche d'abord le moins cherché :
//    lâché en premier : mots de catégorie (du dernier au premier) · matière · état · couleur ; puis le modèle est
//    raccourci MOT PAR MOT ; la marque, le type et la taille restent.
//  Ordre d'affichage : marque modèle type couleur matière taille état mots.
//
//  `motsDuTitre(titre, faits)` : le CONTRÔLE après l'IA (19,99) — les mots d'un titre qu'aucun fait ne porte, pour les
//  montrer « À vérifier » (jamais retirés en silence).
//  Lu par l'app (src/ebay/QualiteAnnonce.jsx), par la création (src/publier, agent article-pilote) et par la publication
//  par l'IA (src/ebay/publierIa) — scripts/audit-ebay-titre-qualite.cjs l'exécute.
// ════════════════════════════════════════════════════════════════════════════
export const TITRE_MAX = 80;
const propre = (s) => String(s == null ? '' : Array.isArray(s) ? s.join(' ') : s).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
const plat = (s) => propre(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const mots = (s) => plat(s).split(/[^a-z0-9]+/).filter(Boolean);

// Un fragment déjà présent (mot pour mot, casse et accents près) n'est pas répété.
function contient(t, frag) {
  const a = ' ' + mots(t).join(' ') + ' ', b = mots(frag).join(' ');
  return !!b && a.includes(' ' + b + ' ');
}

// Le modèle : SES mots, débarrassés de ce qu'on écrit ailleurs (marque, taille, couleur) — jamais un mot ajouté.
function modelePropre(modele, autres) {
  let m = propre(modele);
  for (const x of autres) {
    const v = propre(x);
    if (!v) continue;
    const re = new RegExp('(^|\\s)' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)', 'ig');
    m = m.replace(re, ' ');
  }
  return m.replace(/\s+/g, ' ').trim();
}

// Entrée : les faits de l'annonce (chaînes ; vide = inconnu). `taille` est écrite telle quelle (« M », « 42 », « 38 EU ») ;
// `etiquetteTaille` facultative (« taille », « size »…) précède un nombre seul pour qu'il se lise.
// Rend { titre, longueur, parties:[{ cle, texte }], laisses:[cle], max }.
export function titreRecherche(f = {}) {
  const max = Number.isInteger(f.max) && f.max > 10 && f.max <= TITRE_MAX ? f.max : TITRE_MAX;
  const marque = propre(f.marque).slice(0, 40);
  const taille0 = propre(f.taille).slice(0, 20);
  const taille = taille0 && /^\d+([.,]\d+)?$/.test(taille0) && propre(f.etiquetteTaille) ? propre(f.etiquetteTaille).slice(0, 12) + ' ' + taille0 : taille0;
  const couleur = propre(f.coloris || f.couleur).slice(0, 30);
  const base = { marque, type: propre(f.type).slice(0, 40), couleur, matiere: propre(f.matiere).slice(0, 30), taille, etat: propre(f.etat).slice(0, 30) };
  // Coupé au MOT (jamais au milieu d'un mot) : 60 caractères au plus.
  let modele = modelePropre(f.modele, [marque, taille0, couleur]);
  while (modele.length > 60 && modele.includes(' ')) modele = modele.replace(/\s+\S*$/, '');
  if (modele.length > 60) modele = '';
  // Les mots de la catégorie : uniques, pas déjà dits, courts (une valeur longue n'aide pas la recherche).
  const dejaDit = [marque, modele, base.type, couleur, base.matiere, taille, base.etat].join(' ');
  const motsCat = [];
  for (const v of Array.isArray(f.motsCategorie) ? f.motsCategorie : []) {
    const t = propre(v).slice(0, 30);
    if (!t || t.length > 30 || contient(dejaDit, t) || motsCat.some((x) => plat(x) === plat(t))) continue;
    motsCat.push(t);
    if (motsCat.length >= 6) break;
  }
  const ORDRE = ['marque', 'modele', 'type', 'couleur', 'matiere', 'taille', 'etat'];
  let parts = { ...base, modele };
  // Un fait déjà contenu dans un fait plus prioritaire (le type dans le modèle…) n'est pas répété.
  for (const k of ['type', 'couleur', 'matiere', 'etat']) if (parts[k] && contient([parts.marque, parts.modele].join(' '), parts[k])) parts[k] = '';
  let cat = motsCat.slice();
  const laisses = [];
  const composer = () => [...ORDRE.map((k) => parts[k]), ...cat].filter(Boolean).join(' ');
  for (const k of ['cat', 'matiere', 'etat', 'couleur']) {
    while (composer().length > max && k === 'cat' && cat.length) { cat.pop(); if (!laisses.includes('categorie')) laisses.push('categorie'); }
    if (composer().length > max && k !== 'cat' && parts[k]) { parts[k] = ''; laisses.push(k); }
  }
  while (composer().length > max && parts.modele) {
    const m = parts.modele.split(' '); m.pop(); parts.modele = m.join(' ');
    if (!laisses.includes('modele')) laisses.push('modele');
  }
  let titre = composer();
  if (titre.length > max) { titre = titre.slice(0, max).replace(/\s+\S*$/, '').trim(); laisses.push('coupe'); }
  const parties = [...ORDRE.filter((k) => parts[k]).map((k) => ({ cle: k, texte: parts[k] })), ...cat.map((t) => ({ cle: 'categorie', texte: t }))];
  return { titre, longueur: titre.length, parties, laisses, max };
}

// Les mots attendus de la catégorie : les VALEURS remplies des caractéristiques obligatoires puis conseillées d'eBay, dans
// l'ordre d'eBay. `attributs` : la forme `lireAspects` ; `valeurs` : { nom: valeur | [valeurs] }. Les noms déjà donnés
// à part (marque, modèle, taille, couleur, matière, type, état) sont laissés : ils ont leur place.
const DEJA = /^(marque|brand|marca|marke|mod[eè]le|model|modello|modelo|modell|taille|size|talla|taglia|gr[oö]sse|pointure|couleur|colou?r|colore|farbe|mati[eè]re|material|materiale|type|tipo|produktart|[eé]tat|condition)/i;
export function motsCategorie(attributs, valeurs) {
  const v = valeurs && typeof valeurs === 'object' ? valeurs : {};
  const l = Array.isArray(attributs) ? attributs : [];
  const prendre = (filtre) => l.filter(filtre).filter((a) => a && a.nom && !DEJA.test(plat(a.nom))).map((a) => propre(v[a.nom])).filter(Boolean);
  return [...prendre((a) => a && a.requis === true), ...prendre((a) => a && a.requis !== true && a.recommande === true)];
}

// LE CONTRÔLE APRÈS L'IA : les mots du titre qu'aucun fait ne porte. `faits` : chaînes ou tableaux (titre de la fiche,
// marque, caractéristiques, description…). Les petits mots de liaison des 5 langues ne comptent pas.
const LIAISON = new Set('de du des la le les un une et en a au aux pour avec sans sur par the of and for with in on to by y el los las con sin para por e il lo gli di da per con und mit fur der die das ein eine im am zu von'.split(' '));
export function motsDuTitre(titre, faits = []) {
  const connus = new Set();
  for (const x of (Array.isArray(faits) ? faits : [faits]).flat(2)) for (const m of mots(x)) connus.add(m);
  const etrangers = [];
  for (const m of mots(titre)) if (!LIAISON.has(m) && !connus.has(m) && !etrangers.includes(m)) etrangers.push(m);
  return { etrangers };
}
