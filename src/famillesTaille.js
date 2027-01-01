// ══════════════════════════════════════════════════════════════════════════
//  LES TAILLES, PAR FAMILLE (31 déc. 2026) — LA règle, une seule, pour tous les écrans
//
//  Julien : « pour les stats de taille, adapte s'il y a des livres ou des vêtements ». Un 38 de pantalon n'est pas un 38 de chaussure,
//  un livre n'a pas de taille. Partout où une taille se compte, se trie, se filtre ou se regroupe (Annonces, Statistiques, Stock) :
//   · la FAMILLE vient de la catégorie LUE de l'annonce (catalog_id de Vinted, ou la rubrique écrite par le site), traduite par le
//     catalogue du site. Jamais du titre, ni de la marque ;
//   · une section par famille présente, chacune dans SON ordre : pointures ; XS → XXL puis tailles chiffrées ; mois, ans, cm ;
//     « Taille unique » toujours à part, en dernier. Une seule section ⇒ aucun titre ;
//   · livres, jeux, déco, high-tech (et un accessoire sans taille) : pas de taille ⇒ leur CATÉGORIE lue à la place ;
//   · catégorie pas lue ⇒ `autres`, compté et dit. UNE exception, bornée : un nombre seul rejoint les Chaussures quand le vendeur en
//     vend (prouvé par une catégorie lue) et qu'AUCUNE autre famille lue chez lui n'a de tailles en nombres : il n'y a alors rien avec quoi le
//     confondre. Combien sont dans ce cas est rendu (`nonLues`) et dit à l'écran.
//  Mesuré (copie du 27 déc.) : `catalog_id` lu sur 1 405 articles vendus sur 1 405 (la commande), sur 44 annonces sur 494 (la page de
//  l'annonce), sur 0 dans le dressing ; la taille sur 491 sur 494 ; l'état sur 492 ; langue, auteur, ISBN : 0 (rien n'en est montré).
//  Module PUR : aucune lecture, aucune écriture. scripts/audit-familles-taille.cjs.
// ══════════════════════════════════════════════════════════════════════════
import { familleDeChemin } from './statsCategories.js';

export const NON_TAILLE = '__nr';
export const AVEC_TAILLE = Object.freeze(['chaussures', 'vetements', 'enfants', 'accessoires']);
export const SANS_TAILLE = Object.freeze(['livres', 'jeux', 'jouets', 'cartes', 'musique', 'hightech', 'maison', 'beaute', 'sport', 'autre']);
export const ORDRE_FAMILLES = Object.freeze([...AVEC_TAILLE, ...SANS_TAILLE, 'autres']);
const ACCESSOIRES = new Set(['sacs', 'lunettes', 'montres', 'bijoux', 'accessoires']);

const plier = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\u00A0\u2007\u202F]/g, ' ').replace(/\s+/g, ' ').trim();
export const cleTaille = (s) => String(s == null ? '' : s).normalize('NFC').replace(/[\u00A0\u2007\u202F]/g, ' ').replace(/\s+/g, ' ').trim().replace(/[\u2018\u2019\u02BC]/g, "'").toLocaleLowerCase('fr').replace(/^(\d{1,3})\.(\d{1,2})$/, '$1,$2');   // « 38.5 » et « 38,5 » (Vinted écrit les deux) : une taille

// Le chemin du catalogue (« Femmes > Vêtements > Robes ») → la famille de taille. '' = pas su.
export function familleTailleDeChemin(chemin) {
  const f = familleDeChemin(chemin); if (!f) return '';
  // Des chaussures d'enfant ont une pointure ; le reste de « Enfants » qui se porte a un âge ou des centimètres.
  const enfant = /^(enfants?|bebes?)\b/.test(plier(chemin).split('>')[0].trim());
  if (enfant && (f === 'vetements' || f === 'enfants')) return 'enfants';
  return ACCESSOIRES.has(f) ? 'accessoires' : f;
}
// Le catalogue entier → { id: [famille, nom] } ; `nom` = la feuille, gardé seulement là où il remplace la taille. Illisible ⇒ null.
export function tableTailles(catalogue) {
  if (!catalogue || !Array.isArray(catalogue.catalogs)) return null;
  const out = {}, pile = catalogue.catalogs.map((c) => [c, '']); let n = 0;
  while (pile.length && n++ < 50000) {
    const [c, parent] = pile.pop(); if (!c || typeof c !== 'object') continue;
    const nom = String(c.title || ''), chemin = c.path ? String(c.path) + ' > ' + nom : (parent ? parent + ' > ' : '') + nom;
    const f = c.id != null && c.id !== '' ? familleTailleDeChemin(chemin) : '';
    if (f) out[String(c.id)] = SANS_TAILLE.includes(f) || f === 'accessoires' ? [f, nom] : [f];
    if (Array.isArray(c.catalogs)) for (const s of c.catalogs) pile.push([s, chemin]);
  }
  return out;
}

// ── UNE TAILLE LUE : son système et son rang ────────────────────────────────
const LETTRES = ['XXXS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '4XL', '5XL', '6XL', '7XL', '8XL'];
const ALIAS = { '2XS': 'XXS', '3XS': 'XXXS', '2XL': 'XXL', '3XL': 'XXXL' };
const nb = (s) => parseFloat(String(s).replace(',', '.'));
export function systemeTaille(taille) {
  const t = String(taille == null ? '' : taille).replace(/\s+/g, ' ').trim(), p = plier(t);
  if (!p) return { sys: '', rang: [99] };
  if (/^(taille unique|tu|unique|one size|os|einheitsgrosse|talla unica|taglia unica)$/.test(p)) return { sys: 'unique', rang: [9] };
  let m = /(?:(\d+)\s*[-–à]\s*)?(\d+(?:[.,]\d+)?)\s*(mois|months?|ans?|years?)\b/.exec(p);
  if (m || /^(premature|naissance|nouveau-?ne)/.test(p)) { const cm = /(\d{2,3})\s*cm/.exec(p); return { sys: 'age', rang: [3, m ? nb(m[2]) * (/^(ans?|y)/.test(m[3]) ? 12 : 1) : 0, cm ? nb(cm[1]) : 0] }; }
  m = /^(\d{2,3})\s*(?:[-–]\s*\d{2,3}\s*)?cm\b/.exec(p); if (m) return { sys: 'cm', rang: [4, nb(m[1])] };
  m = /^(\d?X{0,3}[SL]|M|[2-8]XL|[23]XS)(?=\s*(?:$|[/·(,-]))/i.exec(t); if (m) { const l = ALIAS[m[1].toUpperCase()] || m[1].toUpperCase(), i = LETTRES.indexOf(l); if (i >= 0) return { sys: 'lettres', rang: [1, i] }; }
  m = /^w\s*(\d{2})(?:\s*[/x| ]*\s*l\s*(\d{2}))?/.exec(p); if (m) return { sys: 'wl', rang: [2, 1, nb(m[1]), m[2] ? nb(m[2]) : 0] };
  m = /^(?:(?:eu|fr|it)\s*)?(\d{1,3}(?:[.,]\d{1,2})?)(?:\s*(?:eu|fr))?$/.exec(p); if (m) return { sys: 'nombre', rang: [2, 0, nb(m[1])] };
  m = /(\d+(?:[.,]\d+)?)/.exec(p); return { sys: 'autre', rang: [5, m ? nb(m[1]) : 1e6] };
}
// `sec` = `autres` (catégorie pas lue) : les nombres devant, puis les lettres — l'ordre d'avant, sans rien conclure sur ce que c'est.
export function comparerTailles(a, b, sec = '') {
  const de = (t) => { const r = systemeTaille(t).rang; return sec === 'autres' && r[0] === 2 ? [0, ...r.slice(1)] : r; };
  const x = de(a), y = de(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return String(a).localeCompare(String(b), 'fr', { numeric: true });
}
const estPointure = (t) => { const s = systemeTaille(t); return s.sys === 'nombre' && s.rang[2] >= 15 && s.rang[2] <= 52; };

// ── LA RÈGLE ────────────────────────────────────────────────────────────────
// `entrees` : [{ cle, taille, famille: [famille, nom] | null }] ; `famillesLues` : les familles déjà prouvées chez ce vendeur (ailleurs).
// Rend { de: Map(cle → { sec, cle, libelle, non, categorie }), sections: [famille], nonLues, multi }. `cle` porte la famille dès qu'il y
// a plusieurs sections (« vetements:38 » ≠ « chaussures:38 ») ; une seule section ⇒ la taille nue, comme avant.
export function rangerTailles(entrees, { famillesLues = [] } = {}) {
  const L = (Array.isArray(entrees) ? entrees : []).filter((e) => e && e.cle != null);
  const lues = new Set(famillesLues); let nombresAilleurs = false;
  for (const e of L) { const f = e.famille && e.famille[0]; if (!f) continue; lues.add(f); if (f !== 'chaussures' && AVEC_TAILLE.includes(f) && systemeTaille(e.taille).sys === 'nombre') nombresAilleurs = true; }
  const seules = lues.has('chaussures') && !nombresAilleurs;
  const de = new Map(), vues = new Set(); let nonLues = 0;
  for (const e of L) {
    const t = String(e.taille == null ? '' : e.taille).replace(/\s+/g, ' ').trim(), f = e.famille && ORDRE_FAMILLES.includes(e.famille[0]) ? e.famille[0] : '', nom = f ? String(e.famille[1] || '') : '';
    let r;
    if (f && (SANS_TAILLE.includes(f) || (f === 'accessoires' && !t))) r = { sec: f, nu: 'c:' + cleTaille(nom || f), libelle: nom, non: false, categorie: true };
    else {
      const sec = f || (seules && estPointure(t) ? 'chaussures' : 'autres');
      if (!f && sec === 'chaussures') nonLues += 1;
      r = { sec, nu: t ? cleTaille(t) : NON_TAILLE, libelle: t, non: !t, categorie: false };
    }
    if (!r.non) vues.add(r.sec);
    de.set(e.cle, r);
  }
  const sections = ORDRE_FAMILLES.filter((s) => vues.has(s)), multi = sections.length > 1;
  for (const r of de.values()) r.cle = r.non ? NON_TAILLE : multi ? r.sec + ':' + r.nu : r.nu;
  return { de, sections, nonLues, multi };
}
// Deux valeurs rangées (`sec`, `libelle`, `categorie`, `n`, `non`) dans l'ordre de l'écran : la famille, puis son ordre à elle (les
// catégories : les plus nombreuses d'abord) ; sans taille, en dernier.
export function comparerRangees(x, y) {
  return (!!x.non - !!y.non) || ORDRE_FAMILLES.indexOf(x.sec) - ORDRE_FAMILLES.indexOf(y.sec) || (!!x.categorie - !!y.categorie)
    || (x.categorie ? (y.n || 0) - (x.n || 0) || String(x.libelle).localeCompare(String(y.libelle), 'fr') : comparerTailles(x.libelle, y.libelle, x.sec));
}
// En colonnes : les tailles qui se suivent ; en lignes : « Taille unique » et les catégories (des mots, pas une échelle).
export const enLigneSeule = (o) => !!(o && (o.categorie || systemeTaille(o.libelle).sys === 'unique'));
// [{ sec, …, l: [...] }] : la même liste, coupée par section (l'ordre reçu est celui de `comparerRangees`) ; les « sans taille » à part.
export function parSection(liste) {
  const out = [];
  for (const o of Array.isArray(liste) ? liste : []) { if (!o || o.non) continue; const d = out[out.length - 1]; if (d && d.sec === o.sec) d.l.push(o); else out.push({ sec: o.sec, categorie: SANS_TAILLE.includes(o.sec), l: [o] }); }
  return out;
}
// Le titre du bloc « Taille » : des tailles, ou des catégories si rien de ce qu'il vend n'en a.
export const sansAucuneTaille = (sections) => Array.isArray(sections) && sections.length > 0 && sections.every((s) => SANS_TAILLE.includes(s));
