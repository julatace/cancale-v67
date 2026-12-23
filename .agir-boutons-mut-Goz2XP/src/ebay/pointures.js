// ═════════════════════════════════════════════════════════════════════════════
//  POINTURES SANS ERREUR (9 déc. 2026, lot ebay-fiche-texte)
// ═════════════════════════════════════════════════════════════════════════════
// Julien : « fais tout ». La pointure d'une paire, convertie EU ⇄ US ⇄ UK par la table de SA marque et de
// SON genre — jamais par une formule « à peu près ». Module PUR (aucune lecture, aucun appel), exécuté par
// scripts/audit-ebay-fiche-texte.cjs.
//
// ⚠️⚠️ LES RÈGLES (CLAUDE.md §2.7 : un chiffre qu'on ne peut pas vérifier est invendable) :
//   • une table par MARQUE et par GENRE (homme, femme) ; l'ENFANT n'a aucune table ici (C, Y, tout-petit :
//     les marques les numérotent chacune à leur façon) ⇒ aucune conversion ;
//   • marque inconnue, genre inconnu (le genre ne vient QUE de la catégorie Vinted, jamais du titre),
//     pointure absente de la table, ou une valeur qui désigne DEUX lignes (Nike homme : UK 6 = US 6,5 et US 7)
//     ⇒ AUCUNE conversion (« — »), jamais la ligne voisine ;
//   • la marque est un FAIT (celle que Vinted a enregistrée, ou celle qu'il a posée sur la fiche) : jamais lue
//     dans le titre.
//   • Seules les lignes relevées sont dans la table : une ligne absente ne se calcule pas.
//
// SOURCES (tables publiées par chaque marque, guide des tailles « chaussures ») — transcrites le 9 déc. 2026.
// ⚠️ La session qui les a écrites n'avait aucun accès réseau aux sites des marques : chaque table porte
//    `relue: ''` tant que personne ne l'a confrontée ligne à ligne à la page citée. L'écran nomme TOUJOURS la
//    table utilisée (« table Nike homme ») pour qu'il puisse la vérifier. Une ligne fausse se corrige ICI, une fois.
//   nike       https://www.nike.com/fr/guide-des-tailles/chaussures-homme · …/chaussures-femme (Jordan : mêmes tables)
//   adidas     https://www.adidas.fr/guide-des-tailles (chaussures adulte : UK au demi, EU au tiers)
//   newbalance https://www.newbalance.fr/guide-des-tailles (homme seulement : la table femme n'est pas reprise)
//   asics      https://www.asics.com/fr/fr-fr/guide-des-tailles
//   puma       https://eu.puma.com/fr/fr/guide-des-tailles (homme seulement)
//   converse   https://www.converse.com/fr/guide-des-tailles (tailles homme = unisexe ; femme = homme + 2 en US)
//   vans       https://www.vans.fr/guide-des-tailles
//   salomon    https://www.salomon.com/fr-fr/guide-des-tailles (même grille qu'adidas : UK au demi, EU au tiers)
// ═════════════════════════════════════════════════════════════════════════════

const T = 1 / 3, D = 2 / 3;
// Grille « au tiers » (adidas, Salomon) : de UK 3,5 = EU 36, chaque demi-pointure UK = +2/3 EU.
const grilleTiers = (ukMin, ukMax, ecartUs) => {
  const out = [];
  for (let uk = ukMin; uk <= ukMax + 1e-9; uk += 0.5) out.push([uk + ecartUs, uk, Math.round((36 + (uk - 3.5) * (4 / 3)) * 6) / 6]);
  return out;
};
const CONVERSE_H = [[3, 3, 35.5], [3.5, 3.5, 36], [4, 4, 36.5], [4.5, 4.5, 37], [5, 5, 37.5], [5.5, 5.5, 38], [6, 6, 39], [6.5, 6.5, 39.5], [7, 7, 40], [7.5, 7.5, 41],
  [8, 8, 41.5], [8.5, 8.5, 42], [9, 9, 42.5], [9.5, 9.5, 43], [10, 10, 44], [10.5, 10.5, 44.5], [11, 11, 45], [11.5, 11.5, 46], [12, 12, 46.5], [13, 13, 48]];

// Chaque ligne : [US, UK, EU]. `relue` : la date où quelqu'un l'a confrontée à la source ('' = pas encore).
export const TABLES = Object.freeze({
  'nike-homme': { marque: 'Nike', genre: 'homme', relue: '', lignes: [[3.5, 3, 35.5], [4, 3.5, 36], [4.5, 4, 36.5], [5, 4.5, 37.5], [5.5, 5, 38], [6, 5.5, 38.5], [6.5, 6, 39], [7, 6, 40],
    [7.5, 6.5, 40.5], [8, 7, 41], [8.5, 7.5, 42], [9, 8, 42.5], [9.5, 8.5, 43], [10, 9, 44], [10.5, 9.5, 44.5], [11, 10, 45], [11.5, 10.5, 45.5], [12, 11, 46], [12.5, 11.5, 47], [13, 12, 47.5],
    [14, 13, 48.5], [15, 14, 49.5]] },
  'nike-femme': { marque: 'Nike', genre: 'femme', relue: '', lignes: [[5, 2.5, 35.5], [5.5, 3, 36], [6, 3.5, 36.5], [6.5, 4, 37.5], [7, 4.5, 38], [7.5, 5, 38.5], [8, 5.5, 39], [8.5, 6, 40],
    [9, 6.5, 40.5], [9.5, 7, 41], [10, 7.5, 42], [10.5, 8, 42.5], [11, 8.5, 43], [11.5, 9, 44], [12, 9.5, 44.5]] },
  'adidas-homme': { marque: 'adidas', genre: 'homme', relue: '', lignes: grilleTiers(3.5, 14, 0.5) },
  'adidas-femme': { marque: 'adidas', genre: 'femme', relue: '', lignes: grilleTiers(3.5, 10, 1.5) },
  'newbalance-homme': { marque: 'New Balance', genre: 'homme', relue: '', lignes: [[6.5, 6, 39.5], [7, 6.5, 40], [7.5, 7, 40.5], [8, 7.5, 41.5], [8.5, 8, 42], [9, 8.5, 42.5], [9.5, 9, 43],
    [10, 9.5, 44], [10.5, 10, 44.5], [11, 10.5, 45], [11.5, 11, 45.5], [12, 11.5, 46.5], [12.5, 12, 47], [13, 12.5, 47.5], [14, 13.5, 49], [15, 14.5, 50]] },
  'asics-homme': { marque: 'ASICS', genre: 'homme', relue: '', lignes: [[6, 5, 39], [6.5, 5.5, 39.5], [7, 6, 40], [7.5, 6.5, 40.5], [8, 7, 41.5], [8.5, 7.5, 42], [9, 8, 42.5], [9.5, 8.5, 43.5],
    [10, 9, 44], [10.5, 9.5, 44.5], [11, 10, 45], [11.5, 10.5, 46], [12, 11, 46.5], [12.5, 11.5, 47], [13, 12, 48], [14, 13, 49]] },
  'asics-femme': { marque: 'ASICS', genre: 'femme', relue: '', lignes: [[5, 3, 35.5], [5.5, 3.5, 36], [6, 4, 37], [6.5, 4.5, 37.5], [7, 5, 38], [7.5, 5.5, 39], [8, 6, 39.5], [8.5, 6.5, 40],
    [9, 7, 40.5], [9.5, 7.5, 41.5], [10, 8, 42], [10.5, 8.5, 42.5], [11, 9, 43.5]] },
  'puma-homme': { marque: 'PUMA', genre: 'homme', relue: '', lignes: [[6, 5, 38], [6.5, 5.5, 38.5], [7, 6, 39], [7.5, 6.5, 40], [8, 7, 40.5], [8.5, 7.5, 41], [9, 8, 42], [9.5, 8.5, 42.5],
    [10, 9, 43], [10.5, 9.5, 44], [11, 10, 44.5], [11.5, 10.5, 45], [12, 11, 46], [13, 12, 47], [14, 13, 48.5]] },
  'converse-homme': { marque: 'Converse', genre: 'homme', relue: '', lignes: CONVERSE_H },
  'converse-femme': { marque: 'Converse', genre: 'femme', relue: '', lignes: CONVERSE_H.map(([us, uk, eu]) => [us + 2, uk, eu]) },
  'vans-homme': { marque: 'Vans', genre: 'homme', relue: '', lignes: [[6, 5, 38], [6.5, 5.5, 38.5], [7, 6, 39], [7.5, 6.5, 40], [8, 7, 40.5], [8.5, 7.5, 41], [9, 8, 42], [9.5, 8.5, 42.5],
    [10, 9, 43], [10.5, 9.5, 44], [11, 10, 44.5], [11.5, 10.5, 45], [12, 11, 46], [13, 12, 47]] },
  'vans-femme': { marque: 'Vans', genre: 'femme', relue: '', lignes: [[5, 2.5, 34.5], [5.5, 3, 35], [6, 3.5, 36], [6.5, 4, 36.5], [7, 4.5, 37], [7.5, 5, 38], [8, 5.5, 38.5], [8.5, 6, 39],
    [9, 6.5, 40], [9.5, 7, 40.5], [10, 7.5, 41]] },
  'salomon-homme': { marque: 'Salomon', genre: 'homme', relue: '', lignes: grilleTiers(3.5, 13, 0.5) },
  'salomon-femme': { marque: 'Salomon', genre: 'femme', relue: '', lignes: grilleTiers(3.5, 9.5, 1.5) },
});

// La FAMILLE de table d'une marque ENREGISTRÉE (Vinted, ou posée par lui). Une marque absente ⇒ ''.
// « Nike SB », « Air Jordan », « Jordan » ⇒ nike (Jordan Brand publie la table Nike) ; « adidas Originals » ⇒ adidas.
// Une collaboration nommée seule (« Yeezy », « Off-White ») n'est PAS reconnue : rien ne dit quelle grille elle suit.
const MARQUES = [
  ['nike', /^(nike(\s+(sb|acg|sportswear))?|(air\s+)?jordan|jordan\s+brand)$/],
  ['adidas', /^adidas(\s+(originals|performance|consortium))?$/],
  ['newbalance', /^new\s*balance$/],
  ['asics', /^asics$/],
  ['puma', /^puma$/],
  ['converse', /^converse$/],
  ['vans', /^vans$/],
  ['salomon', /^salomon(\s+sportstyle)?$/],
];
const sansAccent = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[-_.]+/g, ' ').replace(/\s+/g, ' ').trim();
export function familleMarque(marque) {
  const m = sansAccent(marque);
  if (!m) return '';
  for (const [f, re] of MARQUES) if (re.test(m)) return f;
  return '';
}

// Une pointure lue (« 42,5 », « EU 42.5 », « 40 2/3 », « US 9 », « UK8 ») ⇒ { sys, val } ou null.
// Sans système écrit, c'est le système PAR DÉFAUT donné (Vinted France : EU) — jamais deviné d'après la valeur.
export function lirePointure(v, sysParDefaut = 'EU') {
  const s = String(v == null ? '' : v).toUpperCase().replace(/,/g, '.').replace(/⅓/g, ' 1/3').replace(/⅔/g, ' 2/3').replace(/½/g, ' 1/2').replace(/\s+/g, ' ').trim();
  if (!s) return null;
  const m = /^(?:(?:TAILLE|POINTURE|SIZE|T)\s*)?(EU|FR|US|UK)?\s*(?:[MW]\s*)?(\d{1,2}(?:\.\d{1,2})?)\s*(1\/3|2\/3|1\/2)?\s*(EU|FR|US|UK)?$/.exec(s);
  if (!m) return null;
  let val = Number(m[2]);
  if (m[3]) { if (/\.\d/.test(m[2])) return null; val += m[3] === '1/3' ? T : m[3] === '2/3' ? D : 0.5; }
  let sys = m[1] || m[4] || sysParDefaut;
  if (sys === 'FR') sys = 'EU';
  if (m[1] && m[4] && m[1] !== m[4] && !(m[1] === 'FR' && m[4] === 'EU') && !(m[1] === 'EU' && m[4] === 'FR')) return null;
  // « 42.33 » / « 42.67 » tapés : le tiers ; tout autre décimal que ,5 ou un tiers est illisible.
  const frac = val - Math.floor(val);
  if (![0, 0.5, T, D].some((f) => Math.abs(frac - f) < 0.02)) return null;
  val = Math.round(val * 6) / 6;
  const bornes = { EU: [16, 52], US: [1, 18], UK: [1, 17] }[sys];
  if (!bornes || !(val >= bornes[0] && val <= bornes[1])) return null;
  return { sys, val };
}

// Le texte d'une valeur : « 42,5 », « 40 2/3 », « 9 » (fr) ; « 42.5 » (point) pour les autres langues.
export function texteValeur(val, virgule = true) {
  const e = Math.floor(val + 1e-9), f = val - e;
  if (Math.abs(f) < 0.02) return String(e);
  if (Math.abs(f - 0.5) < 0.02) return `${e}${virgule ? ',' : '.'}5`;
  if (Math.abs(f - T) < 0.02) return `${e} 1/3`;
  if (Math.abs(f - D) < 0.02) return `${e} 2/3`;
  return '';
}

const COL = { US: 0, UK: 1, EU: 2 };
// LA CONVERSION. `marque` : un FAIT ; `genre` : 'homme' | 'femme' | 'enfant' | '' (catégorie Vinted) ;
// `taille` : texte ou { sys, val } ; `sys` : le système d'une taille sans système écrit (Vinted : EU).
// Rend { etat: 'ok', table, source: TABLES[table], eu, us, uk, valeurs: { EU, US, UK } }
//    ou { etat: 'aucune', raison: 'taille' | 'marque' | 'genre' | 'enfant' | 'horsTable' | 'ambigu', table? }.
export function convertirPointure({ marque, genre, taille, sys = 'EU' } = {}) {
  const p = taille && typeof taille === 'object' && taille.sys ? taille : lirePointure(taille, sys);
  if (!p) return { etat: 'aucune', raison: 'taille' };
  const f = familleMarque(marque);
  if (!f) return { etat: 'aucune', raison: 'marque' };
  const g = String(genre || '').toLowerCase();
  if (g === 'enfant') return { etat: 'aucune', raison: 'enfant' };
  if (g !== 'homme' && g !== 'femme') return { etat: 'aucune', raison: 'genre' };
  const cle = `${f}-${g}`;
  const t = TABLES[cle];
  if (!t) return { etat: 'aucune', raison: 'genre', table: '' };
  const c = COL[p.sys];
  const hits = t.lignes.filter((l) => Math.abs(l[c] - p.val) < 0.02);
  if (!hits.length) return { etat: 'aucune', raison: 'horsTable', table: cle };
  if (hits.length > 1) return { etat: 'aucune', raison: 'ambigu', table: cle };
  const [us, uk, eu] = hits[0];
  return { etat: 'ok', table: cle, source: t, eu: texteValeur(eu), us: texteValeur(us), uk: texteValeur(uk), valeurs: { EU: eu, US: us, UK: uk }, depuis: p.sys };
}

// ── LES CARACTÉRISTIQUES eBay ─────────────────────────────────────────────
// Le SYSTÈME qu'une caractéristique attend, d'après son NOM (« US Shoe Size », « UK Shoe Size », « EU Shoe Size »,
// « Pointure EU », « Taille US », « Schuhgröße UK »…) ; '' si son nom n'en dit aucun.
const MOT_TAILLE = /(shoe\s*size|\bsize\b|taille|pointure|gr(o|ö)(ss|ß)e|numero|número|talla|misura)/i;
export function systemeAspect(nom) {
  const n = String(nom || '');
  if (!MOT_TAILLE.test(n)) return '';
  const m = /(^|[^a-z])(us|uk|eu)([^a-z]|$)/i.exec(n);
  return m ? m[2].toUpperCase() : '';
}
// La valeur à poser dans UNE caractéristique de pointure à système (US/UK/EU), ou null.
// • conversion absente ⇒ null pour US et UK (jamais la pointure EU recopiée dans « US Shoe Size ») ;
// • liste FERMÉE d'eBay ⇒ la valeur de la liste qui vaut EXACTEMENT ce nombre, et une seule ; sinon null ;
// • texte libre ⇒ le nombre écrit (virgule en français, point ailleurs).
export function valeurAspectPointure(attribut, conv, { virgule = true, pointure = null } = {}) {
  const sysA = systemeAspect(attribut && attribut.nom);
  if (!sysA) return null;
  let val = conv && conv.etat === 'ok' ? conv.valeurs[sysA] : null;
  if (val == null && sysA === 'EU' && pointure && pointure.sys === 'EU') val = pointure.val;   // EU lu tel quel, sans table
  if (val == null) return null;
  const liste = Array.isArray(attribut.valeurs) ? attribut.valeurs : [];
  if (liste.length) {
    const ok = liste.filter((v) => { const p = lirePointure(String(v).replace(/^(US|UK|EU)\s*/i, ''), sysA); return p && Math.abs(p.val - val) < 0.02; });
    return ok.length === 1 ? ok[0] : null;
  }
  return texteValeur(val, virgule) || null;
}
// Les trois caractéristiques d'une conversion, pour une catégorie : { nom: valeur } (seulement ce qui est sûr).
export function aspectsPointure(attributs, conv, opts) {
  const out = {};
  for (const a of Array.isArray(attributs) ? attributs : []) {
    if (!a || !a.nom || !systemeAspect(a.nom)) continue;
    const v = valeurAspectPointure(a, conv, opts);
    if (v) out[a.nom] = v;
  }
  return out;
}
// La phrase (clé tr) qui dit POURQUOI il n'y a pas de conversion.
export const raisonSansConversion = (conv) => (conv && conv.etat === 'aucune' ? `ebft.conv.sans.${conv.raison}` : '');
