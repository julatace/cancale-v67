// ══════════════════════════════════════════════════════════════════════════
//  ANNONCES : FILTRER PAR MARQUE, TAILLE, COULEUR — TRIER (17 déc. 2026)
//
//  Julien : « tu prends les marques des annonces Vinted, PAS les marques des titres, les marques qui
//  figurent sur les annonces ; les tailles, les couleurs ». Donc :
//   · une valeur ne vient QUE d'un champ structuré de l'annonce (`marque`, `taille`, `couleurs`, posés par
//     src/articles/sources.js depuis `brand`/`brand_title`/`brand.title`, `size`/`size_title`, `color1`/`color2`) ;
//     le TITRE n'est jamais lu ici (aucune marque devinée) — `scripts/audit-annonces-facettes.cjs` le prouve par mutation ;
//   · un article sans valeur va dans « Non renseignée » (`NON`), compté, jamais caché ;
//   · « Nike », « nike », « NIKE  » sont UNE marque (casse, espaces) ; son libellé est l'écriture la plus vue.
//  Les sections se combinent en ET, les valeurs d'une section en OU. Le nombre d'une valeur = les articles qu'on verrait en
//  la cochant, les autres sections gardées (le nombre dit sa liste). Module PUR : aucune lecture, aucune écriture.
// ══════════════════════════════════════════════════════════════════════════
import { rangerTailles, comparerRangees } from '../famillesTaille.js';   // (31 déc.) une taille se range par FAMILLE (catégorie lue)
export const NON = '__nr';
export const SECTIONS = ['marque', 'taille', 'couleur', 'etat'];   // (31 déc.) `etat` : proposé seulement à qui vend des livres, jeux, déco…
export const CLE_FACETTES = 'vrm_annonces_facettes';   // localStorage : une commodité de CE lecteur (try/catch partout)
const ORDRE_SITES = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];

const arr = (a) => (Array.isArray(a) ? a : []);
// Une valeur de champ lisible : une chaîne non vide, jamais « [object Object] » ni un nombre seul pour une marque.
export const propre = (v) => {
  if (typeof v !== 'string') return '';
  const s = v.normalize('NFC').replace(/[\u00A0\u2007\u202F]/g, ' ').replace(/\s+/g, ' ').trim();
  return !s || s === '[object Object]' || s === '-' || s === '—' ? '' : s;
};
// La clé d'identité d'une valeur : casse et espaces ignorés, apostrophes typographiques unifiées.
export const cleValeur = (v) => propre(v).replace(/[\u2018\u2019\u02BC]/g, "'").toLocaleLowerCase('fr');

// Les valeurs d'UN article, par section. Lues sur SES annonces, dans l'ordre des sites (Vinted d'abord) : la première annonce
// qui porte le champ le donne. Les couleurs : celles de cette annonce-là (jamais un mélange de deux sites).
export function valeursArticle(a) {
  const ann = arr(a && a.annonces).slice().sort((x, y) => ORDRE_SITES.indexOf(x && x.site) - ORDRE_SITES.indexOf(y && y.site));
  const premier = (champ) => { for (const x of ann) { const v = propre(x && x[champ]); if (v) return v; } return ''; };
  let couleurs = [];
  for (const x of ann) {
    const c = [...arr(x && x.couleurs), x && x.couleur].map(propre).filter(Boolean);
    if (c.length) { couleurs = [...new Map(c.map((v) => [cleValeur(v), v])).values()]; break; }
  }
  return { marque: premier('marque'), taille: premier('taille'), couleur: couleurs, etat: premier('condition') };
}

// Les valeurs de chaque article, une fois : Map cle → { marque: [cle], taille: [cle], couleur: [cle] } et les libellés vus.
// `familleDe(a)` → [famille, nom] | null (src/famillesTailleLecture.js) : la catégorie LUE de l'article ; absent ⇒ aucune n'est lue.
export function indexer(articles, { familleDe = null } = {}) {
  const parArticle = new Map();
  const R = rangerTailles(arr(articles).filter((a) => a && a.cle != null).map((a) => ({ cle: a.cle, taille: valeursArticle(a).taille, famille: familleDe ? familleDe(a) : null })));
  const rangees = new Map();   // clé de taille → { sec, libelle, categorie } (la section et le nom d'une valeur)
  const vus = { marque: new Map(), taille: new Map(), couleur: new Map(), etat: new Map() };   // cle → Map(écriture → nombre)
  for (const a of arr(articles)) {
    if (!a || a.cle == null) continue;
    const v = valeursArticle(a);
    const ent = {};
    const rt = R.de.get(a.cle);
    ent.taille = [rt.cle]; ent.tailleNue = rt.nu;   // un choix rangé avant les familles (« 42 ») vaut pour cette taille, où qu'elle soit
    if (!rt.non) { if (!rangees.has(rt.cle)) rangees.set(rt.cle, { sec: rt.sec, categorie: rt.categorie }); const m = vus.taille; if (!m.has(rt.cle)) m.set(rt.cle, new Map()); const w = m.get(rt.cle); w.set(rt.libelle, (w.get(rt.libelle) || 0) + 1); }
    for (const s of SECTIONS) {
      if (s === 'taille') continue;
      const l = s === 'couleur' ? v.couleur : (v[s] ? [v[s]] : []);
      ent[s] = l.length ? l.map(cleValeur) : [NON];
      for (const brut of l) { const k = cleValeur(brut); if (!vus[s].has(k)) vus[s].set(k, new Map()); const m = vus[s].get(k); m.set(brut, (m.get(brut) || 0) + 1); }
    }
    parArticle.set(a.cle, ent);
  }
  // Le libellé d'une clé : l'écriture la plus vue ; à égalité, celle qui n'est ni toute en capitales ni toute en minuscules.
  const libelles = {};
  for (const s of SECTIONS) {
    libelles[s] = new Map();
    for (const [k, m] of vus[s]) {
      const score = (t) => (t !== t.toUpperCase() && t !== t.toLowerCase() ? 1 : 0);
      const best = [...m.entries()].sort((x, y) => (y[1] - x[1]) || (score(y[0]) - score(x[0])) || x[0].localeCompare(y[0], 'fr'))[0][0];
      libelles[s].set(k, best);
    }
  }
  return { parArticle, libelles, rangees, sections: R.sections, multi: R.multi, nonLues: R.nonLues };
}

// Le choix retenu, nettoyé : { marque: [cle], taille: [cle], couleur: [cle] } (chaînes courtes, sans doublon).
export function choixPropre(c) {
  const o = c && typeof c === 'object' ? c : {};
  const out = {};
  for (const s of SECTIONS) out[s] = [...new Set(arr(o[s]).filter((x) => typeof x === 'string' && x.length > 0 && x.length <= 80).map((x) => (s === 'taille' ? x.replace(/(\d)\.(\d{1,2})$/, '$1,$2') : x)))].slice(0, 200);
  return out;
}
export const choixVide = (c) => SECTIONS.every((s) => !arr(c && c[s]).length);
export const nombreChoix = (c) => SECTIONS.reduce((n, s) => n + arr(c && c[s]).length, 0);
export const signature = (c) => SECTIONS.map((s) => arr(c && c[s]).slice().sort().join(',')).join('|');

// Un article passe-t-il le choix ? ET entre sections, OU dans une section. `sauf` : une section ignorée (pour compter).
function passe(ent, choix, sauf = '') {
  if (!ent) return choixVide(choix);
  for (const s of SECTIONS) {
    if (s === sauf) continue;
    const vou = arr(choix[s]); if (!vou.length) continue;
    if (!ent[s].some((k) => vou.includes(k)) && !(s === 'taille' && ent.tailleNue !== NON && vou.includes(ent.tailleNue))) return false;
  }
  return true;
}
export function filtrerFacettes(articles, choix, index) {
  const c = choixPropre(choix);
  if (choixVide(c)) return arr(articles);
  const idx = index || indexer(articles);
  return arr(articles).filter((a) => a && passe(idx.parArticle.get(a.cle), c));
}

// Les options de chaque section pour `articles` (la liste AVANT ces filtres) : [{ cle, libelle, n }] ; « Non renseignée » à la fin
// (seulement si un article l'est). Marque et couleur : les plus nombreuses d'abord ; taille : par famille, chacune dans son ordre (src/famillesTaille.js).
export function optionsFacettes(articles, choix, index) {
  const c = choixPropre(choix);
  const idx = index || indexer(articles);
  const out = {};
  for (const s of SECTIONS) {
    const n = new Map();
    for (const a of arr(articles)) {
      const ent = a && idx.parArticle.get(a.cle); if (!ent || !passe(ent, c, s)) continue;
      for (const k of new Set(ent[s])) n.set(k, (n.get(k) || 0) + 1);
    }
    // Une valeur cochée reste visible même à 0 (on doit pouvoir la décocher).
    for (const k of c[s]) if (!n.has(k)) n.set(k, 0);
    const libelle = (k) => (k === NON ? '' : idx.libelles[s].get(k) || k);
    let l = [...n.entries()].filter(([k]) => k !== NON).map(([k, x]) => ({ cle: k, libelle: libelle(k), n: x }));
    if (s === 'taille') { const de = (k) => (idx.rangees && idx.rangees.get(k)) || { sec: 'autres', categorie: false }; l = l.map((o) => ({ ...o, sec: de(o.cle).sec, categorie: de(o.cle).categorie })).sort(comparerRangees); }
    else l.sort((x, y) => (y.n - x.n) || x.libelle.localeCompare(y.libelle, 'fr'));
    if (n.has(NON)) l.push({ cle: NON, libelle: '', n: n.get(NON), non: true });
    out[s] = l;
  }
  return out;
}

// (18 déc., coordinateur, capture 390 : « Couleur · Non renseignée 262 » seule) Une section ne se montre que si au moins UN article
// porte une valeur connue — une puce « Non renseignée » seule ne filtre rien (du bruit) ; une valeur cochée la garde (pour la décocher).
export const facetteUtile = (liste, choisies = 0) => arr(liste).some((o) => o && !o.non) || (Number(choisies) || 0) > 0;

// Le libellé d'une valeur cochée (pour la puce « Nike × »), même si plus aucun article ne la porte.
export const libelleChoix = (index, s, k) => (k === NON ? '' : (index && index.libelles[s] && index.libelles[s].get(k)) || k);

// ── LA COULEUR D'UNE PASTILLE ── Le nom tel que le site l'écrit (FR et les quatre autres langues) → une teinte d'aperçu.
// Teintes ADOUCIES exprès : la palette de l'app refuse le bleu vif, l'orange, le violet et le rouge franc (audit-style-vintex,
// audit-violet, audit-rouge-doublon) — une pastille d'aperçu reste reconnaissable sans les réintroduire.
// Une couleur inconnue n'a pas de teinte (un rond vide cerclé) : jamais une couleur inventée.
const TEINTES = [
  [/^(noir|black|negro|nero|schwarz)/, '#141414'], [/^(blanc|white|blanco|bianco|weiss|weiß)/, '#FFFFFF'], [/^(gris|grey|gray|grigio|grau)/, '#8E8E93'],
  [/^(beige|crème|creme|cream|ecru|écru)/, '#E8DCC4'], [/^(marron|brown|marrón|marrone|braun|camel|chocolat)/, '#7A5233'], [/^(bleu marine|navy|marine|azul marino|blu navy|dunkelblau)/, '#1F2A44'],
  [/^(bleu clair|light blue|azzurro|hellblau|celeste)/, '#9CC3E6'], [/^(bleu|blue|azul|blu|blau|turquoise|turquesa|turchese|türkis)/, '#4A6B94'],
  [/^(rouge|red|rojo|rosso|rot|bordeaux|burgundy|granate)/, '#A5524E'], [/^(rose|pink|rosa)/, '#E3B5BF'], [/^(vert|green|verde|grün|gruen|kaki|khaki|menthe|mint)/, '#3D7A4E'],
  [/^(jaune|yellow|amarillo|giallo|gelb|moutarde|mustard)/, '#CDB978'], [/^(orange|naranja|arancione|corail|coral|abricot)/, '#C98A55'],
  [/^(violet|purple|morado|viola|lila|lilas|mauve|lavande|lavender)/, '#8C7FA0'], [/^(doré|dore|gold|dorado|oro)/, '#C2A55C'], [/^(argenté|argente|silver|plateado|argento|silber)/, '#C0C4C8'],
];
export function teinteCouleur(nom) {
  const s = cleValeur(nom).normalize('NFC');
  if (!s) return null;
  if (/^(multi|plusieurs|varios|multicolor|mehrfarbig)/.test(s)) return 'multi';
  for (const [re, hex] of TEINTES) if (re.test(s)) return hex;
  return null;
}

// ── LE TRI DU TÉLÉPHONE ── « compte » : par nom du compte (le premier où l'article est), puis l'ordre reçu ; « plateforme » : par
// site (Vinted, Leboncoin, eBay, Vestiaire), puis le compte. Un tri STABLE : à égalité, l'ordre de la liste reçue est gardé.
const nomCompte = (a) => { const x = arr(a && a.annonces)[0]; return x ? String(x.pseudo || x.compte || '') : ''; };
export function trierParCompte(liste) {
  return arr(liste).map((a, i) => ({ a, i, k: nomCompte(a).toLocaleLowerCase('fr') })).sort((x, y) => (!x.k) - (!y.k) || x.k.localeCompare(y.k, 'fr') || x.i - y.i).map((x) => x.a);
}
export function trierParPlateforme(liste) {
  const rang = (a) => { const s = arr(a && a.sites).map((x) => ORDRE_SITES.indexOf(x)).filter((x) => x >= 0); return s.length ? Math.min(...s) : 9; };
  return arr(liste).map((a, i) => ({ a, i, r: rang(a), k: nomCompte(a).toLocaleLowerCase('fr') })).sort((x, y) => x.r - y.r || x.k.localeCompare(y.k, 'fr') || x.i - y.i).map((x) => x.a);
}
// Prix : le montant (un nombre) ; sans prix ⇒ à la fin, dans les deux sens.
export function trierParPrix(liste, sens = 'asc') {
  const v = (a) => (a && typeof a.prix === 'number' && Number.isFinite(a.prix) ? a.prix : null);
  return arr(liste).map((a, i) => ({ a, i, p: v(a) })).sort((x, y) => (x.p == null) - (y.p == null) || (x.p != null && y.p != null && (sens === 'asc' ? x.p - y.p : y.p - x.p)) || x.i - y.i).map((x) => x.a);
}

// Le choix retenu sur CET appareil (une commodité : illisible ⇒ rien de coché).
export function lireChoix(stockage) {
  try { const s = stockage || (typeof localStorage !== 'undefined' ? localStorage : null); const t = s && s.getItem(CLE_FACETTES); return choixPropre(t ? JSON.parse(t) : null); } catch (_) { return choixPropre(null); }
}
export function ecrireChoix(c, stockage) {
  try { const s = stockage || (typeof localStorage !== 'undefined' ? localStorage : null); if (!s) return; if (choixVide(c)) s.removeItem(CLE_FACETTES); else s.setItem(CLE_FACETTES, JSON.stringify(choixPropre(c))); } catch (_) {}
}
