// ── PHOTOS GUIDÉES (9 déc., lot photos-guidees) ─────────────────────────────────────────────────────────────────────
// Julien : à la prise de photo d'un article, l'appareil de VRM montre un CADRE FANTÔME pour chaque vue attendue (sneakers :
// face, côté, arrière, semelle, étiquette, défauts ; une autre catégorie : SA liste, en mots génériques), une vue à la fois,
// avec le nom de la vue et « il manque : … ».
//   · SANS IA (racine §2.9) : rien ne juge le CONTENU d'une photo. Une vue est « prise » parce qu'une photo a été prise
//     PENDANT qu'elle était affichée — c'est tout ce que VRM sait, et tout ce qu'il dit.
//   · L'ORDRE rendu est celui des vues (la 1re vue = la couverture), puis les photos en plus, dans l'ordre de prise : le même
//     flux que le studio (src/enAttente/EnAttente.jsx `ajouter`, puis `creerArticleEnAttente`) ; rien ne part sur un site.
//   · Une photo n'est JAMAIS jetée en silence : reprendre une vue déjà prise envoie l'ancienne photo dans « En plus ».
// Module PUR (aucune lecture, aucun import) : exécuté tel quel par scripts/audit-photos-guidees.cjs.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════

// Une vue : `id` (sa clé de texte : tr('pg.vue.' + id)), `forme` (le cadre fantôme dessiné), `facultative` (jamais dans
// « il manque »), `plusieurs` (plusieurs photos possibles : les défauts).
const V = (id, forme, o = {}) => Object.freeze({ id, forme, facultative: !!o.facultative, plusieurs: !!o.plusieurs });
const DEFAUTS = V('defauts', 'detail', { facultative: true, plusieurs: true });

export const VUES_PAR_CATEGORIE = Object.freeze({
  sneakers: Object.freeze([V('face', 'chaussure-face'), V('cote', 'chaussure-cote'), V('arriere', 'chaussure-arriere'), V('semelle', 'semelle'), V('etiquette', 'etiquette'), DEFAUTS]),
  vetements: Object.freeze([V('devant', 'vetement'), V('dos', 'vetement'), V('etiquette', 'etiquette'), V('matiere', 'detail'), DEFAUTS]),
  luxe: Object.freeze([V('devant', 'objet'), V('dos', 'objet'), V('detail', 'detail'), V('etiquette', 'etiquette'), DEFAUTS]),
  sacs: Object.freeze([V('devant', 'sac'), V('dos', 'sac'), V('cote', 'sac'), V('interieur', 'sac'), V('etiquette', 'etiquette'), DEFAUTS]),
  montres: Object.freeze([V('cadran', 'montre'), V('cote', 'montre'), V('fond', 'montre'), V('bracelet', 'detail'), DEFAUTS]),
  lunettes: Object.freeze([V('devant', 'lunettes'), V('cote', 'lunettes'), V('marquage', 'etiquette'), DEFAUTS]),
  livres: Object.freeze([V('couverture', 'livre'), V('quatrieme', 'livre'), V('tranche', 'livre'), V('interieur', 'livre'), DEFAUTS]),
  jeux: Object.freeze([V('devant', 'boite'), V('dos', 'boite'), V('contenu', 'boite'), DEFAUTS]),
  musique: Object.freeze([V('devant', 'boite'), V('dos', 'boite'), V('contenu', 'detail'), DEFAUTS]),
  cartes: Object.freeze([V('devant', 'carte'), V('dos', 'carte'), V('coins', 'detail'), DEFAUTS]),
});
// Le vocabulaire générique : un vendeur qui n'est pas en sneakers, ou qui vend plusieurs choses.
export const VUES_GENERIQUES = Object.freeze([V('devant', 'objet'), V('dos', 'objet'), V('cote', 'objet'), V('detail', 'detail'), V('etiquette', 'etiquette'), DEFAUTS]);
export const VUE_EN_PLUS = 'plus';   // les photos prises une fois toutes les vues passées (rafale) : à la fin, dans l'ordre de prise

// La catégorie guidée : UNE catégorie cochée qui a sa liste ⇒ elle ; plusieurs ⇒ générique ; rien de coché ⇒ ce qu'il vend
// (sneakers ⇒ sneakers, sinon générique). Jamais devinée d'une photo ni d'un titre.
export function categorieGuidee({ vend, categories } = {}) {
  const cats = Array.isArray(categories) ? categories.filter((c) => typeof c === 'string') : [];
  if (cats.length === 1) return VUES_PAR_CATEGORIE[cats[0]] ? cats[0] : null;
  if (cats.length > 1) return null;
  return vend === 'sneakers' ? 'sneakers' : null;
}
export const vuesPour = (profil = {}) => { const c = categorieGuidee(profil); return c ? VUES_PAR_CATEGORIE[c] : VUES_GENERIQUES; };

// `prises` : [{ cle, vue }] dans l'ordre de prise. Les vues prises, celles qui manquent (obligatoires seulement), la suivante.
const ids = (vues) => new Set((vues || []).map((v) => v.id));
export function vuesPrises(vues, prises) {
  const connues = ids(vues), faites = new Set();
  for (const p of prises || []) if (p && connues.has(p.vue)) faites.add(p.vue);
  return faites;
}
export function vuesManquantes(vues, prises) {
  const faites = vuesPrises(vues, prises);
  return (vues || []).filter((v) => !v.facultative && !faites.has(v.id)).map((v) => v.id);
}
// La vue affichée après une prise : la 1re vue pas encore prise, dans l'ordre (les facultatives après les obligatoires,
// puisqu'elles sont en fin de liste) ; toutes prises ⇒ la dernière vue « plusieurs » si elle existe (les défauts), sinon
// « En plus ». Le vendeur peut toujours en choisir une autre (sa vignette).
export function vueSuivante(vues, prises) {
  const faites = vuesPrises(vues, prises);
  const libre = (vues || []).find((v) => !faites.has(v.id));
  if (libre) return libre.id;
  return VUE_EN_PLUS;
}
// Une photo prise pendant que la vue `vue` est affichée. Une vue unique déjà prise : l'ancienne photo passe « En plus »
// (jamais jetée). Rend la nouvelle liste (l'ordre de prise est gardé).
export function poserPrise(vues, prises, prise, vue) {
  const v = (vues || []).find((x) => x.id === vue);
  const cible = v ? v.id : VUE_EN_PLUS;
  const l = (prises || []).map((p) => (v && !v.plusieurs && p.vue === cible ? { ...p, vue: VUE_EN_PLUS } : p));
  return [...l, { ...prise, vue: cible }];
}
// L'ordre rendu : par vue (l'ordre de la liste ; la 1re = la couverture), dans une vue par ordre de prise, puis « En plus ».
export function ordonnerPrises(vues, prises) {
  const rang = new Map((vues || []).map((v, i) => [v.id, i]));
  return (prises || []).map((p, i) => ({ p, i, r: rang.has(p.vue) ? rang.get(p.vue) : Infinity }))
    .sort((a, b) => (a.r - b.r) || (a.i - b.i)).map((x) => x.p);
}
// L'état complet, pour l'écran : la vue en cours, les vues (prises ou non), ce qui manque.
export function etatGuide(vues, prises, choisie = null) {
  const faites = vuesPrises(vues, prises);
  const enCours = choisie && (choisie === VUE_EN_PLUS || ids(vues).has(choisie)) ? choisie : vueSuivante(vues, prises);
  return {
    enCours,
    vue: (vues || []).find((v) => v.id === enCours) || null,
    rang: (vues || []).findIndex((v) => v.id === enCours),
    faites,
    manque: vuesManquantes(vues, prises),
    enPlus: (prises || []).filter((p) => !ids(vues).has(p.vue)).length,
  };
}
// Après une prise : la vue CHOISIE à son toucher reste si elle prend plusieurs photos (les défauts, un par un) ; sinon
// l'écran passe à la suivante (`null` ⇒ `vueSuivante`).
export function choixApresPrise(vues, choisie) {
  const v = (vues || []).find((x) => x.id === choisie);
  return v && v.plusieurs ? v.id : null;
}
