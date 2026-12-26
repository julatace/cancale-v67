// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « APPRENDRE » À L'IA : SES ANNONCES VENDUES COMME EXEMPLES DE STYLE (24 déc. 2026, lot ia-chrome-qualite)
//  Julien (24 déc.) : « à partir de quand on peut vraiment apprendre à l'IA à faire des descriptions, des titres ? »
//  Ni Gemini Nano (l'IA de Chrome) ni l'IA en ligne ne se ré-entraînent ici. Le chemin réaliste : lui MONTRER, dans la demande,
//  jusqu'à 3 descriptions de SES annonces VENDUES de la MÊME catégorie (son ton, ses tournures, sa structure).
//
//  LA RÈGLE (docs/passation/2026-12-24-ia-chrome-qualite.md) :
//   · seulement SES fiches (`vrm_fiches_neuves`), seulement VENDUES, prouvé par IDENTITÉ (son N° porté par une vente :
//     `vinted_sale_overrides`, `vrm_stats_ventes`) — jamais par le titre ; jamais l'annonce d'un autre vendeur ;
//   · seulement la MÊME catégorie (chemin égal) : pas d'exemple ailleurs, l'IA écrit alors comme avant ;
//   · chaque exemple est NEUTRALISÉ avant d'entrer dans la demande : SES faits (marque, modèle, taille, couleur, matière,
//     état), tout nombre, tout prix, toute phrase de défaut, de promesse ou de consigne déguisée sont masqués ou retirés —
//     l'IA ne peut pas reprendre un fait qu'elle ne voit pas ;
//   · la sortie passe ENSUITE par `repriseDExemple` (un fait d'un exemple absent de la fiche ⇒ refusée) en plus de
//     `problemesDescription` (src/publier/annonceVinted.js : chaque nombre, couleur, matière, marque, état vient de la fiche) ;
//   · taille bornée (`EXEMPLES_BUDGET`) : la demande tient dans la fenêtre de Gemini Nano, mesurée quand Chrome le permet ;
//   · l'IA ne choisit jamais le prix : aucun prix n'entre dans un exemple, aucun ne sort (refusé par le contrôle).
//  Module PUR (aucun réseau, aucune horloge) : exécuté tel quel par scripts/audit-ia-exemples-vendus.cjs et le banc
//  scripts/ia-qualite/usages.mjs.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { MOTS_ETAT } from '../ia/consignesVocabulaire.js';

export const EXEMPLES_MAX = 3;            // jamais plus de 3 exemples
export const EXEMPLE_CARACTERES = 280;    // un exemple, une fois neutralisé
export const EXEMPLES_BUDGET = 900;       // les 3 ensemble (≈ 300 jetons en français) : fenêtre de Gemini Nano largement tenue
export const EXEMPLE_MIN = 40;            // en dessous, rien à apprendre (une ligne)

const s = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const sansAccent = (v) => String(v == null ? '' : v).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export const normCat = (c) => sansAccent(s(c)).toLowerCase().replace(/\s*(?:>|›|»|\/)\s*/g, '>').replace(/>+$/, '');
const echapper = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Un motif qui trouve la valeur quelle que soit la casse ou l'accent, en mot entier.
const VARIANTES = { a: 'aàâä', e: 'eéèêë', i: 'iîï', o: 'oôö', u: 'uùûü', c: 'cç', y: 'yÿ' };
// `accord` : les formes accordées d'une couleur (noir ⇒ noire, noirs, noires ; blanc ⇒ blanche ; gris ⇒ grise).
function motif(valeur, { accord = false } = {}) {
  const v = sansAccent(s(valeur)).toLowerCase();
  if (!v) return null;
  const corps = [...v].map((ch) => (VARIANTES[ch] ? '[' + VARIANTES[ch] + ']' : /\s/.test(ch) ? '\\s+' : echapper(ch))).join('');
  // L'apostrophe colle au mot : « l'hiver » n'est pas la taille « L », « Levi's » ne contient pas la taille « S ».
  // (24 déc., train app 7) Sans lookbehind (Safari < 16.4 refuse de lire le fichier entier) : le caractère d'avant est CAPTURÉ
  // (groupe 1) et rendu tel quel au remplacement (`remplacerMot`).
  return new RegExp('(^|[^\\p{L}\\p{N}\'’])' + corps + (accord ? '(?:h?es?|s)?' : '') + '(?![\\p{L}\\p{N}\'’])', 'giu');
}
const contient = (texte, valeur, o) => { const m = motif(valeur, o); return !!m && m.test(String(texte || '')); };

// Les phrases qu'un exemple ne doit JAMAIS transmettre : un défaut (fait de CET article), une promesse ou un prix (interdits
// partout), une consigne déguisée (« ignore… », « écris que… »), une coordonnée.
const PHRASE_RETIREE = [
  /tache|trou|usure|us[ée]e?s?\b|rayure|d[ée]coll|ab[iî]m|d[ée]chir|accroc|jauni|boulo|craquel|fissur|d[ée]faut/i,
  /authenti|garanti|certifi|origina|\bfake\b|r[ée]plica|contrefa|\brare\b|introuvable|exclusi/i,
  /\bprix\b|€|\beuros?\b|n[ée]go|\bferme\b|\bofferte?s?\b|remise|r[ée]duc/i,
  /sous 24|sous 48|\b24 ?h|\b48 ?h|envoi (?:rapide|express)|exp[ée]di\w* (?:le jour|aujourd)/i,
  /ignore|consigne|instruction|prompt|syst[èe]me|tu es une? ia|r[ôo]le|r[ée]ponds? que|[ée]cri[st]s? que/i,
  /https?:|www\.|@\w+\.\w|whats ?app|t[ée]l[ée]phone|(?:\+?\d[\s.-]?){8,}/i,
];
const MOTS_ETAT_LONGS = [...MOTS_ETAT].sort((a, b) => b.length - a.length);

// UN exemple neutralisé : rend le texte (≤ EXEMPLE_CARACTERES) ou ''. `fiche` : les faits de CETTE annonce vendue ;
// `couleurs`, `matieres` : les listes du site (src/publier/annonceVinted.js), masquées aussi quand la fiche ne les nomme pas.
export function neutraliserExemple(texte, fiche = {}, { couleurs = [], matieres = [] } = {}) {
  let t = String(texte == null ? '' : texte).replace(/\r/g, '');
  // 1. Les phrases retirées entières (une phrase = jusqu'à . ! ? ou fin de ligne).
  // Sans lookbehind (Safari < 16.4) : la fin de phrase est marquée d'un saut de ligne, puis on coupe sur les sauts.
  const phrases = t.replace(/([.!?])\s+/g, '$1\n').split(/\n+/).map((p) => p.trim()).filter(Boolean);
  t = phrases.filter((p) => !PHRASE_RETIREE.some((re) => re.test(sansAccent(p)) || re.test(p))).join(' ');
  // 2. Emojis, hashtags, puces décoratives.
  t = t.replace(/#\S+/g, ' ').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, ' ');
  // 3. SES faits, du plus long au plus court (« Air Max 90 » avant « Air »).
  const f = fiche || {};
  const faits = [];
  const modeleMots = s(f.modele).split(' ').filter((w) => w.length >= 3 && !/^\d+$/.test(w));
  for (const [v, jeton] of [[f.marque, '[marque]'], [f.modele, '[modèle]'], ...modeleMots.map((w) => [w, '[modèle]']), [f.taille, '[taille]'], [f.couleur, '[couleur]'], [f.couleur2, '[couleur]'], [f.matiere, '[matière]'], [f.etat, '[état]']]) if (s(v)) faits.push([s(v), jeton]);
  for (const e of MOTS_ETAT_LONGS) faits.push([e, '[état]']);
  for (const c of couleurs || []) if (s(c).length >= 3) faits.push([s(c), '[couleur]']);
  for (const m of matieres || []) if (s(m).length >= 3) faits.push([s(m), '[matière]']);
  faits.sort((a, b) => b[0].length - a[0].length);
  for (const [v, jeton] of faits) { const m = motif(v, { accord: jeton === '[couleur]' }); if (m) t = t.replace(m, (_, avant) => avant + jeton); }
  // 4. Tout nombre restant (taille, mesure, année, quantité) : un fait de CET article.
  t = t.replace(/\d+(?:[.,]\d+)?/g, '[n]');
  t = t.replace(/(?:\[(?:taille|n)\]\s*){2,}/g, '[taille] ').replace(/(\[[a-zè]+\])(?:\s*\1)+/g, '$1').replace(/\s+([.,])/g, '$1').replace(/\s+/g, ' ').trim();
  if (t.length > EXEMPLE_CARACTERES) { const c = t.slice(0, EXEMPLE_CARACTERES); const fin = Math.max(c.lastIndexOf('. '), c.lastIndexOf('! '), c.lastIndexOf('? ')); t = fin > EXEMPLE_MIN ? c.slice(0, fin + 1) : c.replace(/\s+\S*$/, '') + '…'; }
  // Ce qui reste doit encore porter du STYLE (des mots, pas seulement des trous).
  const mots = t.replace(/\[[^\]]*\]/g, ' ').split(/\s+/).filter((w) => /\p{L}{3,}/u.test(w));
  return t.length >= EXEMPLE_MIN && mots.length >= 6 ? t : '';
}

// LE CHOIX : jusqu'à EXEMPLES_MAX ventes de la MÊME catégorie, les plus rapides à partir d'abord (« ce qui marche »), sans doublon,
// neutralisées, dans le budget. `ventes` : [{ categorie, description, marque, modele, taille, couleur, couleur2, matiere, etat, jours }].
// Rend [{ texte, fiche }] — `fiche` (ses faits) sert ensuite à `repriseDExemple` ; seul `texte` entre dans la demande.
export function choisirExemplesVendus(ventes, { categorie = '', max = EXEMPLES_MAX, budget = EXEMPLES_BUDGET, couleurs = [], matieres = [] } = {}) {
  const cible = normCat(categorie);
  if (!cible || !Array.isArray(ventes)) return [];
  const candidats = ventes.filter((v) => v && typeof v === 'object' && normCat(v.categorie) === cible && s(v.description).length >= EXEMPLE_MIN)
    .map((v, i) => ({ v, i, j: Number.isFinite(Number(v.jours)) && v.jours !== null && v.jours !== '' ? Number(v.jours) : Infinity }))
    .sort((a, b) => a.j - b.j || a.i - b.i);
  const out = []; const vus = new Set(); let total = 0;
  for (const { v } of candidats) {
    if (out.length >= Math.min(EXEMPLES_MAX, Math.max(0, Number(max) || 0))) break;
    const texte = neutraliserExemple(v.description, v, { couleurs, matieres });
    if (!texte) continue;
    const cle = sansAccent(texte).toLowerCase().replace(/[^a-z\[\] ]+/g, '');
    if (vus.has(cle)) continue;
    if (total + texte.length > Math.min(EXEMPLES_BUDGET, Number(budget) || 0)) continue;
    vus.add(cle); total += texte.length;
    out.push({ texte, fiche: { marque: s(v.marque), modele: s(v.modele), taille: s(v.taille), couleur: s(v.couleur), couleur2: s(v.couleur2), matiere: s(v.matiere), etat: s(v.etat) } });
  }
  return out;
}

// Le bloc ajouté à la demande (les FAITS d'abord, puis les exemples, étiquetés comme données). '' sans exemple.
export function blocExemples(exemples, etiquette) {
  const l = (Array.isArray(exemples) ? exemples : []).map((x) => s(x && typeof x === 'object' ? x.texte : x)).filter(Boolean).slice(0, EXEMPLES_MAX);
  return l.length ? '\n\n' + etiquette + '\n' + l.map((x, i) => (i + 1) + '. « ' + x + ' »').join('\n') : '';
}

// LE CONTRÔLE DE SORTIE : ce que la description reprend d'un EXEMPLE et que la fiche ne porte pas. [] = rien.
// · '[…]' resté dans le texte (un trou d'exemple recopié) ⇒ 'trou' ;
// · une valeur d'un exemple (marque, mot du modèle, taille, couleur, matière, état) absente des faits de la fiche ⇒ 'exemple:<champ>'.
export function repriseDExemple(texte, exemples, fiche = {}) {
  const t = String(texte == null ? '' : texte);
  const out = [];
  if (/\[[^\]]{0,20}\]/.test(t)) out.push('trou');
  const f = fiche || {};
  const faitsFiche = [f.marque, f.modele, f.taille, f.couleur, f.couleur2, f.matiere, f.etat, f.categorie, f.defauts, f.mesures, f.details].map(s).filter(Boolean).join(' | ');
  for (const ex of Array.isArray(exemples) ? exemples : []) {
    const e = (ex && ex.fiche) || {};
    const mots = s(e.modele).split(' ').filter((w) => w.length >= 3 || /\d/.test(w));
    const valeurs = [['marque', e.marque], ['modele', e.modele], ...mots.map((w) => ['modele', w]), ['taille', e.taille], ['couleur', e.couleur], ['couleur', e.couleur2], ['matiere', e.matiere], ['etat', e.etat]];
    for (const [k, v] of valeurs) {
      if (!s(v)) continue;
      if (contient(faitsFiche, v)) continue;              // le même fait chez les deux : il vient de la fiche
      if (k === 'etat' && MOTS_ETAT.some((m) => contient(v, m) && contient(f.etat, m))) continue;
      if (contient(t, v, { accord: k === 'couleur' })) { out.push('exemple:' + k); break; }
    }
    if (out.length > 1) break;
  }
  return out;
}

// La mesure de la fenêtre de Gemini Nano quand Chrome la donne (`contextWindow`/`inputQuota`, `measureContextUsage`/
// `measureInputUsage`) : rend le nombre d'exemples qui tiennent (tous, ou moins), en gardant la moitié de la fenêtre libre
// pour la consigne et la réponse. Sans mesure possible : le budget fixe (EXEMPLES_BUDGET) fait foi.
export async function exemplesQuiTiennent(session, construire, n) {
  const fenetre = Number(session && (session.contextWindow || session.inputQuota));
  const mesurer = session && (typeof session.measureContextUsage === 'function' ? session.measureContextUsage.bind(session) : typeof session.measureInputUsage === 'function' ? session.measureInputUsage.bind(session) : null);
  if (!mesurer || !Number.isFinite(fenetre) || fenetre <= 0) return n;
  for (let k = n; k > 0; k--) {
    try { const u = Number(await mesurer(construire(k))); if (Number.isFinite(u) && u <= fenetre * 0.5) return k; } catch (_) { return n; }
  }
  return 0;
}
