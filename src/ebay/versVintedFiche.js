// ════════════════════════════════════════════════════════════════════════════
//  LA FICHE VINTED COMPLÈTE D'UNE ANNONCE eBAY (1er janv. 2027, lot v25-deux-sens) — module PUR
// ════════════════════════════════════════════════════════════════════════════
// `ficheVintedDepuisEbay` (./versVinted.js) recopie titre, prix, photos, description. Ici : ce que Vinted demande EN PLUS, lu dans
// l'annonce eBay et dit dans les mots EXACTS de Vinted : catégorie, taille, état, couleurs, marque.
//   · lu et sûr ⇒ posé ; déduit ⇒ posé et « à vérifier » (`aVerifier`) ;
//   · pas lu, ou absent de la liste de Vinted ⇒ JAMAIS inventé : le champ est laissé à finir sur Vinted (`reponses[champ] = 'vinted'`,
//     la réponse que l'extension connaît déjà) et il est nommé (`aFinir`). Le brouillon se crée quand même : rien ne bloque.
//   · l'état n'est jamais meilleur que celui d'eBay : « Occasion », sans plus, devient « Bon état », à vérifier.
import { ETATS } from '../publier/tables.js';
import { plat } from './versEbay.js';
import { lettreNormale } from './taillesVetements.js';
import { categorieVintedPour, genreEbay, lireChoixVinted } from './versVintedCategorie.js';
import { familleDuTexte } from './versEbay.js';

const str = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const un = (v) => str(Array.isArray(v) ? v[0] : v);
export const ETATS_VINTED = ETATS;   // les cinq états de Vinted : une seule liste (§5)

// L'état d'eBay (son libellé, dans la langue du vendeur) ⇒ { etat, sur }. « Pour pièces », ou pas lu ⇒ etat ''.
const REGLES_ETAT = [
  [/pieces|hors service|for parts|not working|ersatzteil|defekt|para piezas|no funciona|per parti|non funzionante/, '', false],
  [/neufs? avec defauts?|new with defects|neu mit (fehlern|mangeln)|nuevo con defectos|nuovo con difetti/, ETATS[4], false],
  [/neufs? avec (etiquettes?|boite)|new with (tags|box)|neu mit (etikett|karton)|nuevo con (etiquetas?|caja)|nuovo con (cartellino|etichette?|scatola)/, ETATS[0], true],
  [/comme neuf|like new|wie neu|como nuevo|come nuovo|excellent|ausgezeichnet|excelente|eccellente/, ETATS[2], false],
  [/tres bon|very good|sehr gut|muy bueno|ottim[oe]/, ETATS[2], true],
  [/acceptable|satisfaisant|correct|akzeptabel|aceptable|accettabil/, ETATS[4], true],
  [/\bneufs?\b|\bneuve\b|\bnew\b|\bneu\b|\bnuev[oa]\b|\bnuov[oa]\b/, ETATS[1], true],
  [/bon etat|\bgood\b|\bgut\b|\bbuen[oa]?\b|\bbuon[oe]\b/, ETATS[3], true],
  [/occasion|pre-?owned|\bused\b|gebraucht|usado|usato|segunda mano|porte|reconditionn|refurbished/, ETATS[3], false],
];
export function etatVintedDe(condition) {
  const c = plat(condition); if (!c) return { etat: '', sur: false };
  for (const [re, etat, sur] of REGLES_ETAT) if (re.test(c)) return { etat, sur };
  return { etat: '', sur: false };
}

// La couleur d'eBay ⇒ celle(s) de Vinted, deux au plus. Un mot que Vinted n'a pas ⇒ rien pour lui.
const COULEURS = [
  ['Bleu clair', /bleu (clair|ciel)|light blue|sky blue|hellblau|celeste|azzurro/], ['Marine', /marine|navy|dunkelblau/], ['Vert foncé', /vert (fonce|sapin|bouteille)|dark green|dunkelgrun/],
  ['Multicolore', /multi|mehrfarbig|plusieurs/], ['Bordeaux', /bordeaux|burgundy|maroon|granate|weinrot/], ['Turquoise', /turquoise|turkis|turquesa|turchese/], ['Corail', /corail|coral/], ['Moutarde', /moutarde|mustard|senf/],
  ['Kaki', /\b(kaki|khaki|olive)\b/], ['Crème', /creme|cream|ecru|ivoire|ivory|blanc casse/], ['Argenté', /argent|silver|silber|plata|plateado/], ['Doré', /dore|\bor\b|gold|dorado|\boro\b/], ['Lila', /\blilas?\b|lavande|lilac/],
  ['Noir', /noire?s?\b|black|schwarz|negr[oa]|\bner[oa]\b/], ['Blanc', /blanc|white|weiss|weiß|blanc[oa]|bianc[oa]/], ['Gris', /\bgrise?\b|gr[ae]y|grau|grigi[oa]|anthracite/], ['Beige', /beige|sable|taupe/], ['Marron', /marron|brune?\b|brown|braun|cognac|chocolat/],
  ['Bleu', /\bbleue?s?\b|\bblue\b|\bblau\b|azul|\bblu\b/], ['Rouge', /\brouges?\b|\bred\b|\brot\b|\brojo?a?\b|\bross[oa]\b/], ['Rose', /\broses?\b|pink|rosa\b/], ['Violet', /violet|purple|\blila\b|morado|viola/], ['Vert', /\bverte?s?\b|green|\bgrun\b|verde/], ['Jaune', /jaune|yellow|\bgelb\b|amarill[oa]|giall[oa]/], ['Orange', /orange|naranja|arancion/],
];
export function couleursVintedDe(texte) {
  let t = plat(texte); const vus = [];
  for (const [nom, re] of COULEURS) { const m = re.exec(t); if (m) { vus.push([m.index, nom]); t = t.slice(0, m.index) + ' '.repeat(m[0].length) + t.slice(m.index + m[0].length); } }
  return vus.sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, 2);
}

// La taille, dans l'écriture de Vinted. `options` : les tailles de CETTE catégorie lues chez Vinted ([{ id, t }]), ou null (pas lues).
const FEMME = { XXXS: 'XXXS / 30 / 2', XXS: 'XXS / 32 / 4', XS: 'XS / 34 / 6', S: 'S / 36 / 8', M: 'M / 38 / 10', L: 'L / 40 / 12', XL: 'XL / 42 / 14', XXL: 'XXL / 44 / 16', XXXL: 'XXXL / 46 / 18' };
const ENFANT = { 3: 98, 4: 104, 5: 110, 6: 116, 7: 122, 8: 128, 9: 134, 10: 140, 11: 146, 12: 152, 13: 158, 14: 164, 15: 170, 16: 176 };
const TAILLES_CLES = [/^(pointure|taille|size|talla|taglia|grosse|große)( de)?( chaussures?)? ?\(?(eu|fr)\)?$/, /^(eu|fr) ?(shoe )?(size|taille|pointure|schuhgrosse)$/, /^pointure$/, /^taille( de (vetements?|chaussures?))?$/, /^(size|talla|taglia|grosse|große|schuhgrosse|taille (hommes?|femmes?|enfants?)|numero)$/];
export function tailleEbayLue(specifics) {
  const e = Object.entries(obj(specifics)).map(([k, v]) => [plat(k), un(v)]).filter(([, v]) => v);
  for (const re of TAILLES_CLES) { const x = e.find(([k]) => re.test(k)); if (x) return x[1]; }
  return '';
}
const memeT = (s) => plat(s).replace(/,/g, '.').replace(/\s+/g, '');
export function tailleVintedDe(texte, { famille = '', genre = '', options = null } = {}) {
  const t = str(texte); if (!t) return { taille: '', sur: false };
  const essais = [[t, true]];
  const nu = t.replace(/^(eu|fr|taille|pointure)\s*:?\s*/i, '').replace(/\s*(eu|fr)$/i, '').trim(), lettre = lettreNormale(nu), n = /^(\d{1,2})(?:[.,](5)|\s1\/2)?$/.exec(nu), uk = /\b(us|uk)\b/i.test(t);
  if (nu !== t) essais.push([nu, true]);
  if (n && !uk) essais.push([n[1] + (n[2] || /1\/2/.test(nu) ? ',5' : ''), true]);
  if (lettre && genre === 'femme') essais.push([FEMME[lettre] || '', true]);
  if (lettre) essais.push([lettre, genre !== 'femme']);
  if (n && genre === 'femme' && famille === 'vetements') essais.push([Object.values(FEMME).find((x) => x.split(' / ')[1] === n[1]) || '', false]);   // FR 38, à vérifier
  const ans = /^(\d{1,2})\s*(ans?|years?|jahre?|anos|años|anni)$/i.exec(nu); if (ans && ENFANT[ans[1]]) essais.push([`${ans[1]} ans / ${ENFANT[ans[1]]} cm`, true]);
  if (/^(tu|taille unique|one size|einheitsgrosse|einheitsgröße|talla unica|talla única|taglia unica)$/i.test(nu)) essais.push(['Taille unique', true]);
  if (Array.isArray(options)) {
    for (const [e, sur] of essais) { const l = e ? options.filter((o) => o && memeT(o.t) === memeT(e)) : []; if (l.length === 1) return { taille: str(l[0].t), id: Number(l[0].id) || 0, sur }; }
    return { taille: '', sur: false };
  }
  // Liste de Vinted pas lue : seules les écritures que Vinted a partout (pointures, lettres), jamais un texte au hasard.
  if (famille === 'chaussures' && n && !uk && Number(n[1]) >= 15 && Number(n[1]) <= 52) return { taille: essais.find((x) => /^\d{2}(,5)?$/.test(x[0]))[0], sur: true };
  if (famille === 'vetements' && genre === 'homme' && lettre) return { taille: lettre, sur: true };
  if (famille === 'vetements' && genre === 'femme' && lettre && FEMME[lettre]) return { taille: FEMME[lettre], sur: true };
  return { taille: '', sur: false };
}

// La marque : l'identifiant de Vinted quand sa liste la porte (exact, unique) ; sinon elle se finit sur Vinted.
const SANS_MARQUE = /^(sans marque|unbranded|no brand|markenlos|ohne marke|sin marca|senza marca|non renseigne|n\/?a|aucune|generique|does not apply|ne s'applique pas)$/;
export const marqueEbayLue = (specifics) => { const x = Object.entries(obj(specifics)).find(([k]) => /^(marque|brand|marca|marke)$/.test(plat(k))); const m = x ? un(x[1]) : ''; return m && !SANS_MARQUE.test(plat(m)) ? m : ''; };
function idMarque(marques, nom) { const c = plat(nom); const l = Object.entries(obj(marques)).filter(([, t]) => plat(t) === c); return l.length === 1 ? { id: l[0][0], nom: l[0][1] } : null; }

const specDe = (specs, re) => { const x = Object.entries(obj(specs)).find(([k]) => re.test(plat(k))); return x ? str(Array.isArray(x[1]) ? x[1].join(' / ') : x[1]) : ''; };

// LA FICHE COMPLÈTE. `fiche` : celle de `ficheVintedDepuisEbay` ; `it` : l'annonce eBay relue ; `ctx` : { feuilles, memoire, marques,
// taillesDe(idCategorie) → options | null, choix: { categorie, etat } (SES choix dans la feuille) }.
// Rend { fiche, reponses, aVerifier: [codes], aFinir: [codes], categorie } — prête à partir.
export function completerFicheVinted(fiche, it, { feuilles = [], memoire = null, marques = null, taillesDe = null, choix = {} } = {}) {
  const d = obj(it && it.detail), specs = obj(d.specifics), f = { ...fiche }, reponses = {}, aVerifier = [], aFinir = [];
  const cat = categorieVintedPour({ categorieId: d.categoryId, chemin: d.categoryName, titre: f.titre, specifics: specs, feuilles, memoire: lireChoixVinted(memoire, d.categoryId) });
  const c = (choix.categorie && choix.categorie.id ? choix.categorie : cat.choix) || null;
  delete f.taille; delete f.marque;
  if (c) { f.categorie = c.chemin; reponses.catalog_id = String(c.id); if (!choix.categorie && cat.etat !== 'memoire') aVerifier.push('categorie'); } else { reponses.catalog_id = 'vinted'; aFinir.push('categorie'); }
  const e = etatVintedDe(d.condition), etat = choix.etat || e.etat;
  if (ETATS_VINTED.includes(etat)) { f.etat = etat; if (!choix.etat && !e.sur) aVerifier.push('etat'); } else { reponses.condition = 'vinted'; aFinir.push('etat'); }
  const chemin = c ? c.chemin : '', g0 = chemin.split(' > ')[0];
  const genre = g0 === 'Femmes' ? 'femme' : g0 === 'Hommes' ? 'homme' : genreEbay({ chemin: d.categoryName, specifics: specs, titre: f.titre });
  const famille = familleDuTexte(chemin) || familleDuTexte(d.categoryName);
  const lue = tailleEbayLue(specs), options = c && typeof taillesDe === 'function' ? taillesDe(String(c.id)) : null;
  const t = tailleVintedDe(lue, { famille, genre, options });
  if (t.taille) { f.taille = t.taille; if (t.id) reponses.size = String(t.id); if (!t.sur) aVerifier.push('taille'); }
  else { reponses.size = 'vinted'; if (lue || famille === 'chaussures' || famille === 'vetements') aFinir.push('taille'); }
  const cs = couleursVintedDe(specDe(specs, /^(couleur|color|colour|farbe|colore)( principale)?$/));
  if (cs[0]) { f.couleur = cs[0]; if (cs[1]) f.couleur2 = cs[1]; } else { reponses.color = 'vinted'; aFinir.push('couleur'); }
  const m = marqueEbayLue(specs);
  if (m) { f.marque = m; const im = idMarque(marques, m); if (im) reponses.brand = String(im.id); else { reponses.brand = 'vinted'; aFinir.push('marque'); } }
  // Vinted refuse une description de moins de 5 caractères : le titre de l'annonce eBay la remplace, tel quel.
  if (str(f.description).length < 5) { f.description = f.titre; aVerifier.push('description'); }
  return { fiche: f, reponses, aVerifier, aFinir, categorie: { ...cat, choisie: c } };
}
