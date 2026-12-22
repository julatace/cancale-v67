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
import { TYPES_NETS, defautsProposes } from '../publier/defauts.js';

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
// (22 déc., annonce-complete, revue) L'appareil n'exclut plus RIEN : la seule porte est `choisirMoteur`
// (src/publier/moteurIA.js) — un abonné payé a l'IA en ligne sur téléphone. `appareilMobile` reste pour les textes.
// `iaProposable` : l'API de Chrome existe ici (sans préjuger de l'IA en ligne, que `etatIA` lit).
export function iaProposable({ w } = {}) { return !!apiModele(w); }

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
export async function lectureImage({ w } = {}) {
  const api = apiModele(w);
  if (!api || typeof api.availability !== 'function') return false;
  try {
    const a = await api.availability({ expectedInputs: [{ type: 'text' }, { type: 'image' }] });
    return a === 'available' || a === 'downloadable' || a === 'downloading';
  } catch (_) { return false; }
}

// (22 déc.) Les défauts VUS, structurés : un type NET, la photo (index) où il se voit, sa zone, la confiance — filtrés ensuite par
// src/publier/defauts.js (seuil, type, photo) ; le champ texte « defauts » n'est plus jamais posé seul.
const SCHEMA = {
  type: 'object',
  properties: { ...Object.fromEntries(CHAMPS_IA.map((k) => [k, { type: 'object', properties: { valeur: { type: 'string' }, sur: { type: 'boolean' } }, required: ['valeur', 'sur'] }])),
    defautsVus: { type: 'array', maxItems: 4, items: { type: 'object', properties: { type: { type: 'string', enum: [...TYPES_NETS] }, phrase: { type: 'string' }, confiance: { type: 'number' }, photo: { type: 'integer' },
      zone: { type: 'object', properties: { x: { type: 'number' }, y: { type: 'number' }, w: { type: 'number' }, h: { type: 'number' } } } }, required: ['type', 'phrase', 'confiance', 'photo'] } } },
  required: CHAMPS_IA,
};
const CONSIGNE = 'Tu remplis la fiche de vente d’un article d’occasion, en français. '
  + 'Pour chaque champ, donne la valeur et "sur": true seulement si elle est écrite ou visible sans doute possible ; sinon une valeur vide ou "sur": false. '
  + 'N’invente jamais une taille ni une marque. État parmi : ' + ETATS_DEPOT.join(', ') + '. Matière parmi : ' + MATIERES_FICHE.join(', ') + '. '
  + 'Catégorie : le chemin de Vinted, du plus général au plus précis, séparé par " > " (ex. "Hommes > Chaussures > Baskets"). Description : 2 phrases, sans prix. Défauts : laisse le champ « defauts » vide. Dans « defautsVus », SEULEMENT un défaut NET et IMPORTANT (tache visible, trou, déchirure, semelle très usée, décoloration marquée, accroc), jamais une petite trace ni l’usure normale d’un article d’occasion ; pour chacun : la photo (index, la 1re = 0) où il se voit, sa zone (x, y, w, h entre 0 et 1), une phrase courte (« Petite tache sur la manche gauche ») et ta confiance de 0 à 1. Aucun défaut net ⇒ liste vide. '
  + 'Marque : lis-la sur le logo, l’étiquette, la typographie ou le texte ; "sur": true seulement si elle y est lisible, sinon "sur": false (jamais une marque devinée à la forme). '
  + 'Détails : seulement ceux bien VISIBLES, séparés par des virgules, parmi : ' + DETAILS_VUS.join(', ') + ' ; sinon vide.';
// SON style : quelques descriptions de SES annonces (jamais celles d'un autre), pour écrire comme lui.
const consigneAvec = (exemples) => {
  const l = (Array.isArray(exemples) ? exemples : []).map((x) => court(x, 280)).filter((x) => x.length > 20).slice(0, 3);
  return l.length ? CONSIGNE + ' Écris la description dans le style de ces descriptions du vendeur : ' + l.map((x) => '« ' + x + ' »').join(' ; ') + '.' : CONSIGNE;
};

const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
// La sortie du modèle VALIDÉE : { champ: { valeur, sur } } — une taille hors 15–55 (pointure, demi comprise) ou un état hors liste
// tombe en « vide, pas sûr » ; une valeur vide n'est jamais « sûre ».
export function validerFiche(o, nPhotos = 1) {
  const out = {};
  for (const k of CHAMPS_IA) {
    const x = o && typeof o[k] === 'object' && o[k] ? o[k] : {};
    let v = court(x.valeur, k === 'description' ? 600 : 60);
    let sur = x.sur === true && !!v;
    if (k === 'taille') { const t = v.replace(',', '.').match(/\d{2}(?:\.5)?/); const n = t ? Number(t[0]) : NaN; v = Number.isFinite(n) && n >= 15 && n <= 55 ? String(t[0]).replace('.', ',') : ''; if (!v) sur = false; }
    if (k === 'etat') { const e = ETATS_DEPOT.find((s) => s.toLowerCase() === v.toLowerCase()); v = e || ''; if (!e) sur = false; }
    if (k === 'matiere') { const m = MATIERES_FICHE.find((s) => s.toLowerCase() === v.toLowerCase()); v = m || ''; if (!m) sur = false; }
    if (k === 'defauts') { v = court(x.valeur, 120); if (/^(aucun|rien|sans|none|n\/a)/i.test(v)) v = ''; sur = false; }   // (22 déc.) toujours « à vérifier »
    if (k === 'details') { const l = String(x.valeur || '').split(/[,;]/).map((t) => t.trim().toLowerCase()).map((t) => DETAILS_VUS.find((d) => d === t)).filter((d, i, a) => d && a.indexOf(d) === i); v = l.slice(0, 6).join(', '); sur = false; }   // (22 déc.) liste fermée
    if (k === 'categorie') sur = false;   // jamais sûre ici : c'est l'arbre de Vinted qui tranche (src/publier/categorieIA.js)
    out[k] = { valeur: v, sur };
  }
  out.defauts = { valeur: '', sur: false };   // (22 déc.) jamais un défaut en texte libre
  out.defautsVus = defautsProposes(o && o.defautsVus, nPhotos);
  return out;
}

// Rend { ok: true, fiche, image: bool } ou { ok: false, raison }.
// `texte` : ce qu'il a écrit ou dicté ; `images` : [Blob] (lues seulement si l'entrée image existe ici).
// `api`, `imageIci` : ceux du moteur choisi (src/publier/moteurIA.js) ; sans eux, l'IA de Chrome d'ici.
export async function remplirFiche({ texte = '', images = [], surProgres = null, w, exemples = [], api: apiDonnee = null, imageIci = null } = {}) {
  const CONSIGNE = consigneAvec(exemples);
  const image = images.length ? (imageIci == null ? await lectureImage({ w }) : !!imageIci) : false;
  const api = apiDonnee || apiModele(w); if (!api) return { ok: false, raison: 'absente' };
  let session = null;
  try {
    if (image) {
      try { session = await api.create({ initialPrompts: [{ role: 'system', content: CONSIGNE }], expectedInputs: [{ type: 'text' }, { type: 'image' }] }); } catch (_) { session = null; }
    }
    if (!session) session = apiDonnee ? await apiDonnee.create({ initialPrompts: [{ role: 'system', content: CONSIGNE }] }).catch(() => null) : await ouvrirSession({ systeme: CONSIGNE, surProgres, w });
    if (!session) return { ok: false, raison: 'absente' };
    let r;
    if (image && session.prompt) {
      const contenu = [{ type: 'text', value: 'Ce que le vendeur dit : ' + (court(texte, 800) || '(rien)') }, ...images.slice(0, 3).map((b) => ({ type: 'image', value: b }))];
      try { const s = await session.prompt([{ role: 'user', content: contenu }], { responseConstraint: SCHEMA }); const { extraireJson } = await import('../iaNavigateur.js'); const ob = extraireJson(s); r = ob ? { ok: true, objet: ob } : { ok: false, raison: 'forme' }; }
      catch (_) { r = await demanderJSON(session, 'Ce que le vendeur dit : ' + court(texte, 800), SCHEMA); }
    } else {
      if (!court(texte, 10)) return { ok: false, raison: 'texte' };
      r = await demanderJSON(session, 'Ce que le vendeur dit : ' + court(texte, 800), SCHEMA);
    }
    if (!r.ok) return { ok: false, raison: r.raison };
    return { ok: true, fiche: validerFiche(r.objet, image ? Math.min(3, images.length) : 0), image };
  } finally { fermerSession(session); }
}
