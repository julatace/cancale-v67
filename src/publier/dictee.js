// ════════════════════════════════════════════════════════════════════════════
//  CRÉER L'ANNONCE À LA VOIX (22 déc. 2026, décision de Julien) — la lecture du texte DICTÉ, par règles.
//  La voix est reconnue par le NAVIGATEUR (src/dicteeNavigateur.js `ecouter`, Web Speech API) : aucun serveur à nous, aucune clé,
//  aucun son envoyé par VRM. Ce module ne lit qu'un TEXTE : « veste Carhartt taille M, très bon état, petite tache sur la manche ».
//  · Ce que Julien DIT vaut un champ SÛR (c'est lui qui le dit) — SAUF une marque dite qui contredit la marque lue NETTEMENT sur
//    l'étiquette : c'est alors UNE question (`dicteeContreEtiquette`), jamais un choix silencieux.
//  · Un défaut DIT par lui est GARDÉ d'office (il ne passe pas par le filtre des défauts : src/publier/defauts.js).
//  · Rien n'est inventé : une valeur n'est posée que si elle est une valeur des listes (marques, états, couleurs, tailles).
// ════════════════════════════════════════════════════════════════════════════
import { ETATS_DEPOT } from '../depot/regles.js';
import { COULEUR_VERS_LBC } from '../correspondances.js';
import { phraseDeDefaut } from './defauts.js';

const sansAccent = (x) => String(x == null ? '' : x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const mots = (x) => ' ' + sansAccent(x).replace(/[^a-z0-9]+/g, ' ').trim() + ' ';

// Les façons de DIRE un état (fr, en, es, it, de) ⇒ la valeur de Vinted. Le plus long d'abord (« neuf avec étiquette » avant « neuf »).
const ETATS_DITS = [
  ['neuf avec etiquette', 'Neuf avec étiquette'], ['new with tags', 'Neuf avec étiquette'], ['nuevo con etiqueta', 'Neuf avec étiquette'], ['nuovo con cartellino', 'Neuf avec étiquette'], ['neu mit etikett', 'Neuf avec étiquette'],
  ['neuf sans etiquette', 'Neuf sans étiquette'], ['new without tags', 'Neuf sans étiquette'], ['nuevo sin etiqueta', 'Neuf sans étiquette'], ['nuovo senza cartellino', 'Neuf sans étiquette'], ['neu ohne etikett', 'Neuf sans étiquette'],
  ['tres bon etat', 'Très bon état'], ['very good condition', 'Très bon état'], ['muy buen estado', 'Très bon état'], ['ottime condizioni', 'Très bon état'], ['sehr gut', 'Très bon état'],
  ['bon etat', 'Bon état'], ['good condition', 'Bon état'], ['buen estado', 'Bon état'], ['buone condizioni', 'Bon état'], ['guter zustand', 'Bon état'],
  ['satisfaisant', 'Satisfaisant'], ['satisfactory', 'Satisfaisant'], ['satisfactorio', 'Satisfaisant'], ['discrete condizioni', 'Satisfaisant'], ['zufriedenstellend', 'Satisfaisant'],
  ['comme neuf', 'Très bon état'], ['jamais porte', 'Neuf sans étiquette'],
];
const TAILLES_LETTRES = ['XXXS', 'XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '3XL', '4XL'];

// `listes` : { marques: [nom] } (celles du site ; sinon aucune marque n'est posée), `tailles` (facultatif).
// Rend { marque, taille, etat, couleur, defauts: [phrase], reste } — chaque valeur '' si rien de sûr.
export function lireDictee(texte, listes = {}) {
  const brut = String(texte || '').trim();
  const out = { marque: '', taille: '', etat: '', couleur: '', defauts: [], reste: brut };
  if (!brut) return out;
  const m = mots(brut);
  // L'état
  for (const [dit, val] of ETATS_DITS) if (m.includes(' ' + dit + ' ') && ETATS_DEPOT.includes(val)) { out.etat = val; break; }
  // La marque : la plus longue des marques du site qui apparaît en mots entiers
  const marques = Array.isArray(listes.marques) ? listes.marques : [];
  let best = '';
  for (const nom of marques) { const k = mots(nom).trim(); if (k.length >= 2 && m.includes(' ' + k + ' ') && k.length > mots(best).trim().length) best = nom; }
  out.marque = best;
  // La taille : « taille M », « size 42 », « talla », « taglia », « größe » ; ou une pointure « pointure 42 »
  const tm = sansAccent(brut).match(/\b(?:taille|size|talla|taglia|grosse|groesse|pointure|t\.)\s*([a-z0-9]{1,4}(?:[.,]5)?)\b/i);
  if (tm) {
    const t = tm[1].toUpperCase().replace(',', '.');
    if (TAILLES_LETTRES.includes(t) || /^\d{1,3}(\.5)?$/.test(t)) out.taille = t;
  }
  // La couleur : une couleur de Vinted, en mot entier, la plus longue (« bleu clair » avant « bleu »)
  let coul = '';
  for (const c of Object.keys(COULEUR_VERS_LBC)) { const k = mots(c).trim(); if (m.includes(' ' + k + ' ') && k.length > mots(coul).trim().length) coul = c; }
  // accord au féminin / pluriel le plus courant (« noire », « blanche », « grise », « verte »)
  if (!coul) for (const [f, c] of [['noire', 'Noir'], ['noires', 'Noir'], ['blanche', 'Blanc'], ['blanches', 'Blanc'], ['grise', 'Gris'], ['verte', 'Vert'], ['bleue', 'Bleu'], ['rouges', 'Rouge']]) if (m.includes(' ' + f + ' ')) { coul = c; break; }
  out.couleur = coul;
  // Les défauts DITS : chaque morceau (virgule, point, « et ») qui parle d'un défaut — gardé tel qu'il l'a dit.
  for (const bout of brut.split(/[,.;\n]+|\s+et\s+/i)) { const b = bout.trim(); if (b && phraseDeDefaut(b)) out.defauts.push(b.charAt(0).toUpperCase() + b.slice(1)); }
  return out;
}

// La marque dite contre l'étiquette : `etiquette` = { valeur, sur } (lue NETTEMENT : sur === true). Rend null (pas de conflit) ou
// la question : { champ: 'marque', choix: [dite, lue] } — jamais un choix fait à sa place.
export function dicteeContreEtiquette(dite, etiquette) {
  const d = String(dite || '').trim(); const e = etiquette && etiquette.sur === true ? String(etiquette.valeur || '').trim() : '';
  if (!d || !e || mots(d) === mots(e)) return null;
  return { champ: 'marque', choix: [d, e] };
}

// Ce que la dictée POSE dans la fiche : seulement les champs qu'il n'a pas TAPÉS (`saisis`), chacun marqué « sûr » ; la marque en
// conflit avec l'étiquette n'est PAS posée (question). Les défauts dits s'ajoutent aux défauts gardés (sans doublon).
export function poserDictee(lu, { v = {}, saisis = {}, etiquette = null } = {}) {
  const champs = {}; const marques = {};
  const question = dicteeContreEtiquette(lu.marque, etiquette);
  for (const k of ['marque', 'taille', 'etat', 'couleur']) {
    if (!lu[k] || saisis[k]) continue;
    if (k === 'marque' && question) continue;
    champs[k] = lu[k]; marques[k] = 'sur';
  }
  if (lu.defauts && lu.defauts.length) {
    const deja = String(v.defauts || '').split(/[.\n]+/).map((x) => x.trim()).filter(Boolean);
    const tous = [...deja]; for (const d of lu.defauts) if (!tous.some((x) => sansAccent(x) === sansAccent(d))) tous.push(d);
    champs.defauts = tous.join('. '); marques.defauts = 'sur';
  }
  return { champs, marques, question };
}
