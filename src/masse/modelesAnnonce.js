// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « MES MODÈLES D'ANNONCE » (24 déc. 2026, publier-masse) — Julien : « je veux qu'on puisse mettre des templates : à quoi
//  ressemblent nos descriptions, nos titres, et l'IA se base dessus pour nos prochaines annonces ».
//
//  Rangés dans `vrm_modeles_annonce` (ligne `main`, synchronisée : la même dans l'app et, lue, dans le panneau de l'extension).
//  Par FAMILLE de catégorie (par défaut · chaussures · vêtements · sacs · accessoires) : un modèle de TITRE, un modèle de
//  DESCRIPTION (emplacements {marque} {modèle} {taille} {état} {couleur} {défauts} {matière} {type} {mesures}) et SES
//  MENTIONS habituelles (texte libre : « Envoi soigné », « Lavé avant envoi »…).
//
//  LA RÈGLE (module PUR, exécuté par scripts/audit-publier-masse.cjs et le banc qualité scripts/bancs/modeles-annonce-qualite.cjs) :
//   · SES modèles passent EN PREMIER (structure, ton), SES annonces vendues en complément (src/publier/exemplesVendus.js) ;
//   · rempli par les RÈGLES : un emplacement que l'article ne connaît pas fait tomber SA ligne (description) ou SON morceau
//     (titre) — jamais « {taille} » publié, jamais une valeur devinée ;
//   · rempli par l'IA (Chrome) : elle reçoit le modèle comme STRUCTURE (emplacements montrés « [marque] »), jamais comme fait ;
//     sa sortie passe le contrôle de toujours (`problemesDescription` : chaque nombre, couleur, matière, marque, état, taille
//     et défaut vient de la fiche) PLUS : aucun « [ » restant, aucun fait écrit en dur dans le modèle s'il n'est pas dans la
//     fiche ; refusée ⇒ les règles remplissent le modèle ;
//   · SES mentions sont SES mots (une promesse qu'il fait lui-même reste la sienne) : on retire seulement ce que Vinted interdit
//     ou qui ne vaut pas pour CET article — un prix, une négociation, un lien, une adresse, un téléphone, et une ligne qui
//     nomme un fait (taille, marque, couleur, nombre…) absent de la fiche ;
//   · longueurs de Vinted tenues (titre < 60, description ≤ 700 et 10 lignes).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { TITRE_MAX, DESCRIPTION_MAX, problemesDescription, titreVinted, descriptionVinted } from '../publier/annonceVinted.js';
import { MARQUES_CONNUES } from '../publier/listes.js';

export const CLE_MODELES_ANNONCE = 'vrm_modeles_annonce';
export const FAMILLES = Object.freeze(['defaut', 'chaussures', 'vetements', 'sacs', 'accessoires']);
export const EMPLACEMENTS = Object.freeze(['marque', 'modèle', 'taille', 'état', 'couleur', 'défauts', 'matière', 'type', 'mesures']);
const MAX_TITRE_MODELE = 120, MAX_DESC_MODELE = 1200, MAX_MENTIONS = 400;
export const MODELE_IA_MAX = 600;          // la part du modèle dans la demande (fenêtre de Gemini Nano)

const s = (v) => String(v == null ? '' : v);
const t = (v) => s(v).trim();
const plat = (v) => t(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// ── La famille d'une catégorie Vinted (« Hommes > Chaussures > Baskets » ⇒ chaussures) ──────────────────────────────────
const MOTS_FAMILLE = [
  ['chaussures', /chaussure|basket|sneaker|botte|bottine|sandale|escarpin|mocassin|derby|tong|espadrille|claquette/],
  ['sacs', /\bsacs?\b|sac a |cabas|pochette|sacoche|bagage|valise|banane|cartable/],
  ['accessoires', /accessoire|bijou|montre|ceinture|casquette|bonnet|chapeau|lunette|echarpe|foulard|gant|portefeuille|porte-monnaie|cravate|bague|collier|bracelet/],
  ['vetements', /vetement|haut|t-shirt|tee|chemise|pull|sweat|hoodie|veste|manteau|blouson|pantalon|jean|short|jupe|robe|combinaison|polo|gilet|doudoune|survet|jogging|legging|costume|maillot|lingerie|pyjama/],
];
export function familleDe(categorie) {
  const c = plat(categorie);
  if (!c) return 'defaut';
  // La FEUILLE d'abord (« Femmes > Sacs > … » est un sac même si « Femmes » ne dit rien), puis tout le chemin.
  const parties = c.split(/\s*(?:>|›|»|\/)\s*/).reverse();
  for (const p of parties) for (const [f, re] of MOTS_FAMILLE) if (re.test(p)) return f;
  return 'defaut';
}

// ── Ce qui est rangé, nettoyé ─────────────────────────────────────────────────────────────────────────────────────
export function lireModelesAnnonce(v) {
  const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const src = o.familles && typeof o.familles === 'object' ? o.familles : {};
  const familles = {};
  for (const f of FAMILLES) {
    const m = src[f] && typeof src[f] === 'object' ? src[f] : null;
    if (!m) continue;
    const x = { titre: s(m.titre).replace(/[\r\n]+/g, ' ').slice(0, MAX_TITRE_MODELE), description: s(m.description).replace(/\r/g, '').slice(0, MAX_DESC_MODELE), mentions: s(m.mentions).replace(/\r/g, '').slice(0, MAX_MENTIONS) };
    if (t(x.titre) || t(x.description) || t(x.mentions)) familles[f] = x;
  }
  return { v: 1, familles, majAt: t(o.majAt).slice(0, 30) };
}
export function poserModele(v, famille, champ, texte, maintenant = new Date().toISOString()) {
  const L = lireModelesAnnonce(v);
  if (!FAMILLES.includes(famille) || !['titre', 'description', 'mentions'].includes(champ)) return L;
  const m = { titre: '', description: '', mentions: '', ...(L.familles[famille] || {}), [champ]: s(texte) };
  return lireModelesAnnonce({ ...L, familles: { ...L.familles, [famille]: m }, majAt: maintenant });
}
// LE modèle d'un article : celui de SA famille, champ par champ, sinon celui « par défaut » (sinon rien : VRM écrit comme avant).
export function modelePour(v, categorie) {
  const L = lireModelesAnnonce(v); const f = familleDe(categorie);
  const a = L.familles[f] || {}, d = L.familles.defaut || {};
  const pris = (k) => (t(a[k]) ? { texte: a[k], de: f } : t(d[k]) ? { texte: d[k], de: 'defaut' } : null);
  const titre = pris('titre'), description = pris('description'), mentions = pris('mentions');
  if (!titre && !description && !mentions) return null;
  return { famille: f, titre, description, mentions };
}

// ── Les valeurs de l'ARTICLE (rien d'autre) ────────────────────────────────────────────────────────────────────────
const ALIAS = { marque: 'marque', modele: 'modele', taille: 'taille', pointure: 'taille', etat: 'etat', couleur: 'couleur', couleurs: 'couleur', defauts: 'defauts', defaut: 'defauts', matiere: 'matiere', type: 'type', categorie: 'type', mesures: 'mesures' };
export const champEmplacement = (nom) => ALIAS[plat(nom).replace(/\s+/g, '')] || '';
const typeCourt = (categorie) => { const p = t(categorie).split(/\s*(?:>|›|»|\/)\s*/).filter(Boolean); return p.length ? p[p.length - 1] : ''; };
const modeleSeul = (marque, modele) => { const m = t(modele), b = t(marque); return b && plat(m).startsWith(plat(b) + ' ') ? m.slice(b.length).trim() : plat(m) === plat(b) ? '' : m; };
export function valeursPourModele(f) {
  const x = f && typeof f === 'object' ? f : {};
  const couleurs = [x.couleur, x.couleur2].map(t).filter((c, i, l) => c && l.indexOf(c) === i);
  return { marque: t(x.marque), modele: modeleSeul(x.marque, x.modele), taille: t(x.taille), etat: t(x.etat), couleur: couleurs.join(' et ').toLowerCase(),
    defauts: t(x.defauts).replace(/[.\s]+$/, ''), matiere: t(x.matiere).toLowerCase(), type: typeCourt(x.categorie), mesures: t(x.mesures).replace(/[.\s]+$/, '') };
}
const RE_EMPL = /\{\s*([^{}\n]{1,20}?)\s*\}/g;
const remplir = (texte, val) => { let manque = false, inconnu = false;
  const out = s(texte).replace(RE_EMPL, (tout, nom) => { const k = champEmplacement(nom); if (!k) { inconnu = true; return ''; } if (!val[k]) { manque = true; return ''; } return val[k]; });
  return { out, manque, inconnu }; };
const propre = (x) => x.replace(/[ \t]+/g, ' ').replace(/\s+([,.])/g, '$1').replace(/([(\[])\s+/g, '$1').replace(/\s+([)\]])/g, '$1').replace(/\(\s*\)|\[\s*\]/g, '').trim();

// ── LE TITRE par les règles : un MORCEAU (séparé par « - », « – », « · », « | », « , ») qui porte un emplacement inconnu de
// l'article tombe en entier ; coupé au dernier morceau qui tient sous TITRE_MAX. '' ⇒ l'appelant prend titreVinted.
export function remplirTitre(modele, fiche) {
  const val = valeursPourModele(fiche);
  const morceaux = s(modele).split(/(\s+[-–·|]\s+|,\s*)/);
  const gardes = [];
  for (let i = 0; i < morceaux.length; i += 2) {
    const r = remplir(morceaux[i], val);
    if (r.manque || r.inconnu || !propre(r.out)) continue;
    gardes.push({ sep: i > 0 ? morceaux[i - 1] : '', txt: propre(r.out) });
  }
  let titre = '';
  for (const g of gardes) { const n = titre ? titre + (/,/.test(g.sep) ? ', ' : ' ' + g.sep.trim() + ' ') + g.txt : g.txt; if (n.length > TITRE_MAX) break; titre = n; }
  titre = propre(titre);
  return titre ? titre.charAt(0).toUpperCase() + titre.slice(1) : '';
}

// ── LA DESCRIPTION par les règles : une LIGNE qui porte un emplacement inconnu de l'article tombe ; ≤ DESCRIPTION_MAX. ──
export function remplirDescription(modele, fiche) {
  const val = valeursPourModele(fiche);
  const lignes = [];
  for (const l of s(modele).split('\n')) {
    if (!t(l)) { if (lignes.length && lignes[lignes.length - 1] !== '') lignes.push(''); continue; }
    const r = remplir(l, val);
    if (r.manque || r.inconnu) continue;
    const p = propre(r.out); if (p) lignes.push(p);
  }
  while (lignes.length && lignes[lignes.length - 1] === '') lignes.pop();
  return borner(lignes.join('\n'));
}
function borner(texte) {
  let l = s(texte).split('\n'); while (l.length > 10) l.splice(l.lastIndexOf('') > 0 ? l.lastIndexOf('') : l.length - 1, 1);
  let x = l.join('\n');
  if (x.length > DESCRIPTION_MAX) { x = x.slice(0, DESCRIPTION_MAX); const k = Math.max(x.lastIndexOf('\n'), x.lastIndexOf('. ')); if (k > DESCRIPTION_MAX * 0.6) x = x.slice(0, k + 1); }
  return x.trim();
}

// ── SES MENTIONS : SES mots, moins ce que Vinted interdit et ce qui ne vaut pas pour CET article ─────────────────────────
const INTERDIT_MENTION = [/https?:|www\.|\.(?:com|fr|net)\b/i, /@\w+\.\w|\bmail\b/i, /whats ?app|t[ée]l[ée]phone|\b(?:\+?\d[\s.-]?){8,}/i, /\bprix\b|€|\beuros?\b|n[ée]go|\bferme\b|remise|r[ée]duc|offre/i];
export function mentionsSures(texte, fiche) {
  const out = [];
  for (const l of s(texte).split('\n').map(t).filter(Boolean)) {
    if (INTERDIT_MENTION.some((re) => re.test(l))) continue;
    // Un FAIT nommé par la mention (taille, marque, couleur, nombre, état, défaut, matière) doit être celui de la fiche.
    const p = problemesDescription(l, fiche || {}).filter((x) => x !== 'promesse');
    if (p.length) continue;
    out.push(l.slice(0, 160));
    if (out.length >= 4) break;
  }
  return out;
}
const avecMentions = (texte, mentions) => borner([t(texte), ...(mentions.length ? ['', ...mentions] : [])].filter((x, i, l) => x || (i > 0 && l[i - 1])).join('\n'));

// ── POUR L'IA : le modèle comme STRUCTURE (emplacements visibles, aucune valeur) ─────────────────────────────────────
export const modelePourIA = (modele) => propre(s(modele).replace(RE_EMPL, (tout, nom) => { const k = champEmplacement(nom); return k ? '[' + k + ']' : ''; })).replace(/[ \t]*\n[ \t]*/g, '\n').slice(0, MODELE_IA_MAX);
// Un FAIT écrit EN DUR dans le modèle (hors emplacement) et repris par la sortie alors que la fiche ne le porte pas.
export function faitDuModele(sortie, modele, fiche) {
  const dur = s(modele).replace(RE_EMPL, ' ');
  const pb = problemesDescription(dur, fiche || {}).filter((x) => x !== 'promesse' && x !== 'long' && x !== 'vide');
  // Une marque écrite en dur dans le modèle (« Paire Adidas… ») qui n'est pas celle de la fiche.
  const pf = plat(fiche && fiche.marque);
  for (const mq of MARQUES_CONNUES) { const p = plat(mq); if (p.length >= 3 && p !== pf && new RegExp('(^|[^a-z0-9])' + p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9])').test(plat(dur))) pb.push('marque:' + mq); }
  for (const p of pb) { const v = p.split(':')[1]; if (v && new RegExp('(^|[^\\p{L}\\p{N}])' + v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}\\p{N}])', 'iu').test(s(sortie))) return p; }
  return '';
}
// Le contrôle de la sortie de l'IA écrite d'après le modèle. [] = gardée.
export function controleSortieModele(sortie, modele, fiche, ctx = null) {
  const out = [];
  if (/\[[^\]]{0,20}\]/.test(s(sortie))) out.push('trou');
  out.push(...problemesDescription(sortie, fiche || {}, ctx));
  const f = modele ? faitDuModele(sortie, modele, fiche) : '';
  if (f) out.push('modele:' + f);
  return out;
}

// ── L'ANNONCE d'après le modèle ─────────────────────────────────────────────────────────────────────────────────────
// `fiche` : les champs sûrs de l'article ; `modeles` : vrm_modeles_annonce ; `ia` : async ({ consigne, modele }) ⇒ texte | null
// (l'IA de Chrome, src/publier/annonceVinted.js `ecrireDescriptionIA` avec `modele`), ou null.
// Rend { titre, description, titrePar, descPar, mentions } — titrePar / descPar : 'modele' (règles) · 'ia' · '' (aucun modèle).
export async function annonceDuModele({ fiche, modeles, ia = null }) {
  const m = modelePour(modeles, fiche && fiche.categorie);
  const res = { titre: '', description: '', titrePar: '', descPar: '', mentions: [], famille: m ? m.famille : familleDe(fiche && fiche.categorie) };
  if (!m) return res;
  if (m.titre) { const x = remplirTitre(m.titre.texte, fiche); if (x) { res.titre = x; res.titrePar = 'modele'; } }
  res.mentions = m.mentions ? mentionsSures(m.mentions.texte, fiche) : [];
  if (m.description) {
    let texte = '';
    if (typeof ia === 'function') {
      try { const r = await ia({ modele: modelePourIA(m.description.texte) }); if (r && !controleSortieModele(r, m.description.texte, fiche).length) { texte = t(r); res.descPar = 'ia'; } } catch (_) { texte = ''; }
    }
    if (!texte) { texte = remplirDescription(m.description.texte, fiche); if (texte) res.descPar = 'modele'; }
    res.description = avecMentions(texte, res.mentions);
  } else if (res.mentions.length) {
    res.description = avecMentions(descriptionVinted(fiche), res.mentions); res.descPar = 'modele';
  }
  if (!res.titre && res.descPar) { res.titre = titreVinted(fiche); }
  return res;
}

// L'exemple de l'aperçu (écran « Mes modèles ») : un article INVENTÉ, dit comme tel à l'écran.
export const EXEMPLE_APERCU = Object.freeze({
  chaussures: { marque: 'Nike', modele: 'Air Max 90', taille: '42', etat: 'Très bon état', couleur: 'Blanc', categorie: 'Hommes > Chaussures > Baskets', matiere: 'Cuir' },
  vetements: { marque: 'Carhartt', modele: 'Detroit Jacket', taille: 'M', etat: 'Bon état', couleur: 'Marron', categorie: 'Hommes > Vêtements > Vestes', matiere: 'Coton' },
  sacs: { marque: 'Longchamp', modele: 'Le Pliage', taille: '', etat: 'Très bon état', couleur: 'Noir', categorie: 'Femmes > Sacs > Sacs à main', matiere: 'Nylon' },
  accessoires: { marque: 'Ray-Ban', modele: 'Wayfarer', taille: '', etat: 'Très bon état', couleur: 'Noir', categorie: 'Hommes > Accessoires > Lunettes de soleil' },
  defaut: { marque: 'Carhartt', modele: 'Detroit Jacket', taille: 'M', etat: 'Bon état', couleur: 'Marron', categorie: 'Hommes > Vêtements > Vestes' },   // (24 déc.) VRM n'est pas qu'un outil de baskets (audit-vendeur-generaliste)
});
// Le modèle proposé quand il n'en a pas encore (un point de départ qu'il modifie ; jamais posé sans lui).
export const MODELE_DEPART = Object.freeze({
  titre: '{marque} {modèle} - taille {taille} - {couleur}',
  description: '{type} {marque} {modèle}, {couleur}.\nTaille {taille}.\nÉtat : {état}.\nDéfauts : {défauts}.\nMatière : {matière}.',
  mentions: 'Envoi soigné et rapide.\nN\u2019hésite pas si tu as une question.',
});
