// ══════════════════════════════════════════════════════════════════════════════
//  LE FORMAT DE COLIS — LE PLUS PETIT QUI CONVIENT VRAIMENT (22 déc. 2026, lot ia-cinq-idees)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) : « mets tout le temps le plus petit, comme ça l'acheteur paie moins ». Puis : « sauf si la personne
//  n'a pas envie… mais ça fait énormément de questions » ⇒ AUCUNE question par annonce : UN réglage, posé une fois dans
//  Paramètres (« Format de colis : le plus petit qui convient (par défaut) · Je choisis moi-même »), synchronisé
//  (`vrm_format_colis`, SYNC_KEYS d'App.jsx). « Je choisis moi-même » ⇒ la règle ne pose RIEN. Un choix posé sur une
//  annonce n'est JAMAIS écrasé.
//
//  LA RÈGLE (sans IA, §2.9) :
//   1. la FAMILLE de l'article vient de SA catégorie (jamais du titre) ; catégorie inconnue ⇒ rien n'est proposé ;
//   2. la table donne les formats qui CONVIENNENT à la famille, du plus petit au plus grand (`TABLE_FORMATS`) ;
//   3. SES envois passés de la même famille corrigent la table : un format refusé par le transporteur (colis trop gros
//      pour le format déclaré) sort des candidats ; un format plus petit que la table, parti SANS incident au moins
//      `ENVOIS_PREUVE` fois, y entre (c'est SA preuve). Les envois du MÊME transporteur passent d'abord ;
//   4. on prend le PLUS PETIT candidat. S'il en reste plusieurs et que le plus petit n'a pas SA preuve ⇒ `doute`, et la
//      ligne « Pourquoi ? » dit honnêtement qu'un colis plus gros que le format déclaré peut être refusé.
//
//  SOURCES (lues le 22 déc. 2026 dans l'extrait du moteur de recherche — vinted.fr n'est pas joignable depuis la session) :
//   · https://www.vinted.fr/help/51 « Choisir la taille du colis » : Vinted propose un format à la mise en ligne ; les
//     limites de poids et de dimensions sont celles du TRANSPORTEUR ; le format ne change plus une fois l'article payé ;
//   · https://www.vinted.fr/help/160 : un colis plus grand que la taille choisie peut entraîner des frais ; le format
//     peut se changer au dépôt en le signalant.
//   · Une grille officielle « petit / moyen / grand » en kilos ou en centimètres : PAS TROUVÉE (les chiffres qui
//     circulent — 500 g, 1 kg, 2 kg — viennent de sites tiers). La table ci-dessous n'écrit donc AUCUN poids.
//  Module PUR : aucune lecture, aucune écriture, aucune langue. Exécuté par scripts/audit-ia-cinq-idees.cjs.
// ══════════════════════════════════════════════════════════════════════════════

// Les trois formats du formulaire de Vinted (src/depot/regles.js `COLIS_DEPOT`), du plus petit au plus grand.
export const FORMATS = Object.freeze(['petit', 'moyen', 'grand']);
export const CLE_FORMAT_COLIS = 'vrm_format_colis';
export const MODES_FORMAT = Object.freeze({ plusPetit: 'plus_petit', moi: 'moi' });
export const ENVOIS_PREUVE = 2;
export const SOURCES_FORMAT = Object.freeze([
  Object.freeze({ url: 'https://www.vinted.fr/help/51', quoi: 'format proposé à la mise en ligne ; limites = celles du transporteur', lu: '2026-12-22', comment: 'extrait du moteur de recherche' }),
  Object.freeze({ url: 'https://www.vinted.fr/help/160', quoi: 'colis plus grand que la taille choisie : frais possibles, changement au dépôt', lu: '2026-12-22', comment: 'extrait du moteur de recherche' }),
]);

const plat = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'");

// Les FAMILLES, reconnues sur les mots de la CATÉGORIE Vinted (le chemin « Hommes > Chaussures > Baskets » ou son dernier
// nœud). L'ordre compte : la première famille qui reconnaît un mot gagne (« sac à dos » avant « sac »).
export const FAMILLES = Object.freeze([
  ['bijou', /\b(bijou|bijoux|bague|collier|bracelet|boucles? d'oreilles?|montre|pendentif|broche)\b/],
  ['petit-accessoire', /\b(casquette|bonnet|echarpe|foulard|gants?|ceinture|cravate|portefeuille|porte-cartes?|lunettes|chaussettes|collants)\b/],
  ['sous-vetement', /\b(lingerie|soutien-gorge|culotte|boxer|calecon|slip|pyjama|maillot de bain|bikini)\b/],
  ['haut-leger', /\b(t-shirts?|tee-shirts?|debardeurs?|tops?|chemises?|chemisiers?|polos?|blouses?|bodys?)\b/],
  ['bas-leger', /\b(shorts?|jupes?|leggings?)\b/],
  ['maille', /\b(pulls?|sweats?|sweat-shirts?|hoodies?|gilets?|cardigans?|jeans?|pantalons?|robes?|joggings?|survetements?)\b/],
  ['manteau', /\b(manteaux?|doudounes?|parkas?|blousons?|vestes?|trenchs?|anoraks?|impermeables?)\b/],
  ['botte', /\b(bottes?|bottines?|boots?|rangers|apres-ski)\b/],
  ['chaussure', /\b(baskets?|sneakers?|chaussures?|mocassins?|derbies|escarpins?|sandales?|tongs?|espadrilles?|claquettes?|ballerines?)\b/],
  ['sac-a-dos', /\b(sacs? a dos|valises?|bagages?)\b/],
  ['sac', /\b(sacs?|pochettes?|cabas|besaces?|bananes?)\b/],
]);
// Les formats qui CONVIENNENT à chaque famille, du plus petit au plus grand. Deux formats ⇒ c'est un doute.
// « chaussure » : en boîte (le cas d'une paire de sneakers), moyen ou grand ; sans boîte (SON réglage sur l'article),
// petit ou moyen.
export const TABLE_FORMATS = Object.freeze({
  'bijou': ['petit'], 'petit-accessoire': ['petit'], 'sous-vetement': ['petit'], 'haut-leger': ['petit'], 'bas-leger': ['petit'],
  'maille': ['petit', 'moyen'], 'manteau': ['moyen', 'grand'], 'botte': ['moyen', 'grand'],
  'chaussure': ['moyen', 'grand'], 'chaussure-sans-boite': ['petit', 'moyen'],
  'sac': ['petit', 'moyen'], 'sac-a-dos': ['moyen', 'grand'],
});

// La famille d'une catégorie (texte, chemin en tableau, ou { titre, chemin }) ; null si aucune.
export function familleDe(categorie) {
  const c = categorie && typeof categorie === 'object' && !Array.isArray(categorie) ? [categorie.chemin, categorie.titre, categorie.title] : categorie;
  const t = plat(Array.isArray(c) ? c.flat().filter(Boolean).join(' > ') : c);
  if (!t.trim()) return null;
  // Le dernier nœud d'abord (« Femmes > Chaussures > Bottes » : bottes), puis le chemin entier.
  const noeuds = t.split('>').map((x) => x.trim()).filter(Boolean).reverse();
  for (const n of noeuds) for (const [f, re] of FAMILLES) if (re.test(n)) return f;
  return null;
}

// SON réglage, toujours une valeur : `plus_petit` par défaut ; seul `moi` (ou { mode: 'moi' }) change la règle.
export function lireReglageFormat(v) {
  const m = v && typeof v === 'object' ? v.mode : v;
  return m === MODES_FORMAT.moi ? MODES_FORMAT.moi : MODES_FORMAT.plusPetit;
}
// La valeur rangée après SON toucher (synchronisée, `vrm_format_colis`).
export function reglageFormat(mode, maintenant = Date.now()) {
  return { v: 1, mode: lireReglageFormat(mode), at: Number(maintenant) || 0 };
}

const rang = (f) => FORMATS.indexOf(f);

// LA RÈGLE. `article` : { categorie, avecBoite (true · false · null), transporteur } ;
// `envoisPasses` : [{ categorie, format, transporteur, incident: false (parti sans incident) · true, cause: 'format' · … }].
// Rend { format, certitude: 'preuve' | 'table' | 'doute', famille, candidats, preuves } — ou { format: null, raison }.
export function formatColis(article, envoisPasses = []) {
  const a = article && typeof article === 'object' ? article : {};
  const fam0 = familleDe(a.categorie);
  if (!fam0) return { format: null, raison: 'categorie_inconnue' };
  const famille = fam0 === 'chaussure' && a.avecBoite === false ? 'chaussure-sans-boite' : fam0;
  let candidats = [...TABLE_FORMATS[famille]];
  // Ses envois de la MÊME famille (la même règle de famille, sur la catégorie de l'envoi), un format connu.
  const tous = (Array.isArray(envoisPasses) ? envoisPasses : []).filter((e) => e && FORMATS.includes(e.format) && familleDe(e.categorie) === fam0);
  const tr0 = plat(a.transporteur).trim();
  const memeTr = tr0 ? tous.filter((e) => plat(e.transporteur).trim() === tr0) : [];
  const envois = memeTr.length ? memeTr : tous;
  const sansIncident = (f) => envois.filter((e) => e.format === f && e.incident === false).length;
  const refuses = new Set(envois.filter((e) => e.incident === true && e.cause === 'format').map((e) => e.format));
  // SA preuve : un format plus petit que la table, parti sans incident assez souvent, devient candidat.
  for (const f of FORMATS) if (rang(f) < rang(candidats[0]) && sansIncident(f) >= ENVOIS_PREUVE && !refuses.has(f)) candidats.unshift(f);
  candidats = [...new Set(candidats)].sort((x, y) => rang(x) - rang(y));
  // Un format REFUSÉ (trop gros pour lui) sort, et tout plus petit avec lui.
  const plusGrandRefuse = Math.max(-1, ...[...refuses].map(rang));
  candidats = candidats.filter((f) => rang(f) > plusGrandRefuse);
  if (!candidats.length) candidats = FORMATS.filter((f) => rang(f) > plusGrandRefuse).slice(0, 1);
  if (!candidats.length) return { format: null, raison: 'tout_refuse', famille };
  const format = candidats[0];
  const preuves = sansIncident(format);
  const certitude = preuves >= ENVOIS_PREUVE ? 'preuve' : candidats.length === 1 ? 'table' : 'doute';
  return { format, certitude, famille, candidats, preuves };
}

// CE QUI SE POSE dans la publication : null si rien ne doit être posé (SON réglage « je choisis », un choix déjà posé sur
// CETTE annonce, ou aucune famille reconnue) ; sinon la proposition (un champ PROPOSÉ, jamais une question).
export function proposerFormat({ article, envoisPasses = [], reglage = null, choixActuel = null } = {}) {
  if (lireReglageFormat(reglage) === MODES_FORMAT.moi) return null;
  if (FORMATS.includes(choixActuel)) return null;
  const r = formatColis(article, envoisPasses);
  return r.format ? { ...r, propose: true } : null;
}
