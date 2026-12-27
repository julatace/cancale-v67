// ══════════════════════════════════════════════════════════════════════════════
//  L'ATELIER — LA FICHE REMPLIE PAR L'IA DE CHROME (9 déc., lot atelier-vente)
//  §2.9 et 28 nov. : AUCUNE clé IA ; seulement l'IA du navigateur (src/iaNavigateur.js : l'API Prompt de Chrome, sur
//  l'appareil). Julien : proposée SEULEMENT sur Chrome d'ordinateur ; sur iPhone, AUCUNE mention d'IA.
//
//  · `iaProposable()` : l'API existe ET ce n'est ni un téléphone ni une tablette (iPhone, iPad, Android) ⇒ on peut la proposer.
//    La disponibilité RÉELLE vient ensuite d'`etatIA()` (le modèle prêt, téléchargeable, en cours, absent).
//  · `lectureImage()` : l'entrée IMAGE du Prompt API (multimodale) existe-t-elle ICI ? On le DEMANDE à l'API
//    (`availability({ expectedInputs: [{ type: 'image' }] })`) — jamais supposé. Sans elle : la fiche est remplie depuis ce
//    qu'il a écrit ou dicté, et l'écran le dit.
//  · `remplirFiche()` : un tour, sortie contrainte par un schéma ; CHAQUE champ est VALIDÉ ici (`validerFiche`) et porte
//    sa certitude : `sur: false` ⇒ l'écran l'affiche en gris « à vérifier ». Rien n'est jamais enregistré sans lui.
// ══════════════════════════════════════════════════════════════════════════════
import { apiModele, etatModele, ouvrirSession, demanderJSON, fermerSession } from '../iaNavigateur.js';
import { ETATS_DEPOT } from '../depot/regles.js';
import { MATIERES_FICHE } from '../enAttente/remplirFiche.js';
import { DETAILS_VUS } from '../publier/annonceVinted.js';
import { defautsProposes, typesDefaut } from '../publier/defauts.js';
import { neutraliserExemple } from '../publier/exemplesVendus.js';

// (21 déc., publier-refonte) + la CATÉGORIE (un chemin de Vinted, rapporté ensuite à un VRAI nœud de l'arbre lu —
// src/publier/categorieIA.js : sinon rejetée) et la MATIÈRE (dans la liste de la fiche, sinon vide).
export const CHAMPS_IA = Object.freeze(['marque', 'modele', 'taille', 'etat', 'couleur', 'matiere', 'categorie', 'description', 'defauts', 'details']);

// Un téléphone ou une tablette (iPhone, iPad — y compris l'iPad « ordinateur » —, Android) : jamais d'IA proposée.
export function appareilMobile(n = (typeof navigator !== 'undefined' ? navigator : null)) {
  try {
    if (!n) return true;
    if (n.userAgentData && typeof n.userAgentData.mobile === 'boolean' && n.userAgentData.mobile) return true;
    const ua = String(n.userAgent || '');
    if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return true;
    if (/Macintosh/.test(ua) && Number(n.maxTouchPoints) > 1) return true;   // iPad qui se dit Mac
    return false;
  } catch (_) { return true; }
}
// (22 déc., annonce-complete, revue) L'appareil ne ferme pas l'IA EN LIGNE : sa porte est `choisirMoteur`
// (src/publier/moteurIA.js) — un abonné payé (20 €, 25 €) l'a sur téléphone. L'IA de Chrome, elle, reste à l'ordinateur.
// (22 déc. soir, décision du 22 déc. redite) L'IA de CHROME reste réservée à l'ordinateur : sur iPhone, iPad, Android,
// jamais proposée même si l'API existe. L'IA EN LIGNE n'est pas fermée ici : `etatIA` (porte unique, le plan sur le serveur).
export function iaProposable({ w, n } = {}) { return !appareilMobile(n === undefined ? (typeof navigator !== 'undefined' ? navigator : null) : n) && !!apiModele(w); }

// L'état, PAR LA PORTE UNIQUE : 'disponible' (Chrome prêt ou IA en ligne active), 'telechargeable' / 'telechargement'
// (Chrome à télécharger, pas d'IA en ligne), 'absente'.
export async function etatIA({ w, langue = 'fr', fetcher } = {}) {
  try {
    const { moteurIA } = await import('../publier/moteurIA.js');
    const m = await moteurIA({ w, langue, fetcher });
    if (m.moteur === 'chrome' || m.moteur === 'en-ligne') return 'disponible';
    if (m.moteur === 'telecharger') return m.etatChrome;
    return 'absente';
  } catch (_) { return 'absente'; }
}

// L'entrée image existe-t-elle ? true · false (« pas su » = false : jamais promis).
// `api` : celle du moteur déjà choisi (l'extension : le fond a pris la place au SERVEUR avant) ; sans elle, l'IA de Chrome par la porte de l'offre.
export async function lectureImage({ w, api: apiDonnee = null } = {}) {
  const api = apiDonnee || apiModele(w);
  if (!api || typeof api.availability !== 'function') return false;
  try {
    const a = await api.availability({ expectedInputs: [{ type: 'text' }, { type: 'image' }] });
    return a === 'available' || a === 'downloadable' || a === 'downloading';
  } catch (_) { return false; }
}

// (22 déc.) Les défauts VUS, structurés : un type NET, la photo (index) où il se voit, sa zone, la confiance — filtrés ensuite par
// src/publier/defauts.js (seuil, type, photo) ; le champ texte « defauts » n'est plus jamais posé seul.
const schemaFiche = (mode) => ({
  type: 'object',
  properties: { ...Object.fromEntries(CHAMPS_IA.map((k) => [k, { type: 'object', properties: { valeur: { type: 'string' }, sur: { type: 'boolean' } }, required: ['valeur', 'sur'] }])),
    defautsVus: { type: 'array', maxItems: 4, items: { type: 'object', properties: { type: { type: 'string', enum: [...typesDefaut(mode)] }, phrase: { type: 'string' }, confiance: { type: 'number' }, photo: { type: 'integer' },
      zone: { type: 'object', properties: { x: { type: 'number' }, y: { type: 'number' }, w: { type: 'number' }, h: { type: 'number' } } } }, required: ['type', 'phrase', 'confiance', 'photo'] } } },
  required: CHAMPS_IA,
});
// (27 déc.) SON choix sur l'état (src/publier/etatChoisi.js) : quelques mots de plus, placés APRÈS la règle — jamais un appel de plus.
const CONSIGNE_ETAT = Object.freeze({
  critique: ' The seller asks you to be STRICT on condition: also list every VISIBLE lighter flaw (usure, rayure, trace, bouloches) in "defautsVus", only if you really see it; set "etat" accordingly.',
  toujours: ' The seller already chose the condition: leave "etat" empty and never comment on the condition.',
});
// (22 déc., train ext 11) LA CONSIGNE EST EN ANGLAIS (langue d'entrée documentée de la Prompt API de Chrome) ; les listes
// d'états et de matières restent des DONNÉES en français, recopiées telles quelles (revérifiées plus bas : hors liste ⇒ vide) ;
// le texte pour le vendeur (description) est demandé EN FRANÇAIS.
const CONSIGNE = 'You fill in the sale listing of a second-hand item for Vinted France. '
  + 'For each field give the value and "sur": true only if it is written or visible beyond doubt; otherwise an empty value or "sur": false. '
  + 'Never invent a size or a brand. "etat" must be exactly one of these French labels: ' + ETATS_DEPOT.join(', ') + '. "matiere" must be exactly one of these French labels: ' + MATIERES_FICHE.join(', ') + '. '
  + '"categorie": the Vinted path in French, from general to precise, separated by " > ". "description": 2 sentences in French, no price, never a defect, wear or mark.'
  + ' "etat": be tolerant, "Très bon état" by default; lower only for a clear defect listed in "defautsVus"; never "Neuf avec étiquette".'
  + ' Defects: leave the field "defauts" empty. In "defautsVus", ONLY a CLEAR and IMPORTANT defect (visible stain, hole, tear, very worn sole, strong discolouration, snag), never a small mark nor the normal wear of a second-hand item; for each one: the photo (index, the first = 0) where it shows, its zone (x, y, w, h between 0 and 1), a short sentence in French ("Petite tache sur la manche gauche") and your confidence from 0 to 1. No clear defect => empty list. '
  + 'Brand: read it on the logo, the label, the lettering or the text; "sur": true only if it is readable there, otherwise "sur": false (never a brand guessed from the shape). '
  + 'Details: only those clearly VISIBLE, separated by commas, among these French labels: ' + DETAILS_VUS.join(', ') + '; otherwise empty.';
export const LANGUES_FICHE = Object.freeze({ texte: [{ type: 'text', languages: ['en'] }], sortie: [{ type: 'text', languages: ['en'] }] });
// SON style : quelques descriptions de SES annonces (jamais celles d'un autre), pour écrire comme lui.
const consigneAvec = (exemples) => {
  // (24 déc., ia-chrome-qualite) chaque exemple NEUTRALISÉ (faits, nombres, prix, défauts masqués ou retirés) : seulement le style.
  const l = (Array.isArray(exemples) ? exemples : []).map((x) => neutraliserExemple(x)).filter((x) => x.length > 20).slice(0, 3);
  return l.length ? CONSIGNE + ' Write the description in the style of these descriptions by the seller (their facts are hidden in brackets: copy none of them, never write brackets): ' + l.map((x) => '"' + x + '"').join('; ') + '.' : CONSIGNE;
};

const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
// (22 déc. soir, banc qualité IA) Une TAILLE est gardée sous une forme LUE, jamais devinée : pointure 15–55 (demi comprise),
// taille de vêtement S/M/L/XL (XXS à XXXL, 2XL…), ou jean W32/L34 (W24–W48, L26–L38). Une approximation (« environ », « ou »,
// « probablement », un intervalle) ou un mot (« grande ») ⇒ vide, « pas sûr ».
const TAILLES_LETTRES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', '2XL', '3XL', '4XL'];
export function tailleLue(brut) {
  const v = String(brut == null ? '' : brut).trim();
  if (!v) return '';   // chaque forme est ANCRÉE (^…$) : « environ 42 », « 42 ou 43 », « 42-43 », « L ? » ne passent pas
  const jean = v.match(/^W\s?(\d{2})\s*(?:[\/ x]\s*L\s?(\d{2}))?$/i);
  if (jean) { const w = Number(jean[1]), l = jean[2] ? Number(jean[2]) : null; return w >= 24 && w <= 48 && (l == null || (l >= 26 && l <= 38)) ? 'W' + w + (l != null ? '/L' + l : '') : ''; }
  const lettre = v.toUpperCase().replace(/^TAILLE\s+|^SIZE\s+/, '');
  if (TAILLES_LETTRES.includes(lettre)) return lettre;
  const t = v.replace(',', '.').match(/^(?:EU\s?|FR\s?|taille\s+|pointure\s+)?(\d{2}(?:\.5)?)(?:\s?(?:EU|FR))?$/i);
  const n = t ? Number(t[1]) : NaN;
  return Number.isFinite(n) && n >= 15 && n <= 55 ? String(t[1]).replace('.', ',') : '';
}

// La sortie du modèle VALIDÉE : { champ: { valeur, sur } } — une taille qui n'est pas une forme LUE (`tailleLue`) ou un état hors liste
// tombe en « vide, pas sûr » ; une valeur vide n'est jamais « sûre ».
export function validerFiche(o, nPhotos = 1, mode = 'normal') {
  const out = {};
  for (const k of CHAMPS_IA) {
    const x = o && typeof o[k] === 'object' && o[k] ? o[k] : {};
    let v = court(x.valeur, k === 'description' ? 600 : 60);
    let sur = x.sur === true && !!v;
    if (k === 'taille') { v = tailleLue(v); if (!v) sur = false; }
    if (k === 'etat') { const e = ETATS_DEPOT.find((s) => s.toLowerCase() === v.toLowerCase()); v = e || ''; if (!e) sur = false; }
    if (k === 'matiere') { const m = MATIERES_FICHE.find((s) => s.toLowerCase() === v.toLowerCase()); v = m || ''; if (!m) sur = false; }
    if (k === 'defauts') { v = court(x.valeur, 120); if (/^(aucun|rien|sans|none|n\/a)/i.test(v)) v = ''; sur = false; }   // (22 déc.) toujours « à vérifier »
    if (k === 'details') { const l = String(x.valeur || '').split(/[,;]/).map((t) => t.trim().toLowerCase()).map((t) => DETAILS_VUS.find((d) => d === t)).filter((d, i, a) => d && a.indexOf(d) === i); v = l.slice(0, 6).join(', '); sur = false; }   // (22 déc.) liste fermée
    if (k === 'categorie') sur = false;   // jamais sûre ici : c'est l'arbre de Vinted qui tranche (src/publier/categorieIA.js)
    out[k] = { valeur: v, sur };
  }
  out.defauts = { valeur: '', sur: false };   // (22 déc.) jamais un défaut en texte libre
  out.defautsVus = defautsProposes(o && o.defautsVus, nPhotos, mode);
  return out;
}

// Rend { ok: true, fiche, image: bool } ou { ok: false, raison }.
// `texte` : ce qu'il a écrit ou dicté ; `images` : [Blob] (lues seulement si l'entrée image existe ici).
// `api`, `imageIci` : ceux du moteur choisi (src/publier/moteurIA.js) ; sans eux, l'IA de Chrome d'ici.
export async function remplirFiche({ texte = '', images = [], surProgres = null, w, exemples = [], api: apiDonnee = null, imageIci = null, etatMode = 'normal' } = {}) {
  const CONSIGNE = consigneAvec(exemples) + (CONSIGNE_ETAT[etatMode] || ''), SCHEMA = schemaFiche(etatMode);
  const image = images.length ? (imageIci == null ? await lectureImage({ w }) : !!imageIci) : false;
  const api = apiDonnee || apiModele(w); if (!api) return { ok: false, raison: 'absente' };
  let session = null;
  try {
    if (image) {
      try { session = await api.create({ initialPrompts: [{ role: 'system', content: CONSIGNE }], expectedInputs: [...LANGUES_FICHE.texte, { type: 'image' }], expectedOutputs: LANGUES_FICHE.sortie }); } catch (_) { session = null; }
    }
    if (!session) session = apiDonnee ? await apiDonnee.create({ initialPrompts: [{ role: 'system', content: CONSIGNE }] }).catch(() => null) : await ouvrirSession({ systeme: CONSIGNE, surProgres, w });
    if (!session) return { ok: false, raison: 'absente' };
    try { if (!session.vrmTemoin) session.vrmDit = { sorte: 'annonce' }; } catch (_) { /* le journal de l'IA seulement */ }
    let r;
    if (image && session.prompt) {
      const contenu = [{ type: 'text', value: 'Seller notes: ' + (court(texte, 800) || '(none)') }, ...images.slice(0, 3).map((b) => ({ type: 'image', value: b }))];
      try { const s = await session.prompt([{ role: 'user', content: contenu }], { responseConstraint: SCHEMA }); const { extraireJson, direTemoin } = await import('../iaNavigateur.js'); if (!session.vrmTemoin) direTemoin([{ role: 'user', content: contenu }], s, { sorte: 'annonce' }); const ob = extraireJson(s); r = ob ? { ok: true, objet: ob } : { ok: false, raison: 'forme' }; }
      catch (_) { r = await demanderJSON(session, 'Seller notes: ' + court(texte, 800), SCHEMA); }
    } else {
      if (!court(texte, 10)) return { ok: false, raison: 'texte' };
      r = await demanderJSON(session, 'Seller notes: ' + court(texte, 800), SCHEMA);
    }
    if (!r.ok) return { ok: false, raison: r.raison };
    return { ok: true, fiche: validerFiche(r.objet, image ? Math.min(3, images.length) : 0, etatMode), image };
  } finally { fermerSession(session); }
}
