// ════════════════════════════════════════════════════════════════════════════
//  FICHE DEPUIS LA PHOTO (9 déc. 2026, lot modeles-fiche-photo — Julien : « Vas-y fais tout »)
// ════════════════════════════════════════════════════════════════════════════
// Il choisit UNE photo de l'article ; l'IA DU NAVIGATEUR (l'API Prompt de Chrome, sur l'appareil — src/iaNavigateur.js)
// PROPOSE la marque, le type, la couleur et un titre. §2.9 : AUCUNE clé, aucun service, rien ne part de l'appareil.
//   · La PORTE (`etatPhoto`) : 'pret' seulement si l'API existe ET que son entrée IMAGE se dit disponible ici
//     (demandé à l'API, jamais supposé). Sinon 'absente' : la fonction se TAIT et le dit (« IA du navigateur absente
//     sur cet appareil ») — `proposerDepuisPhoto` n'ouvre alors AUCUNE session. Sur un téléphone ou une tablette :
//     'mobile' — l'écran n'en parle pas du tout (décision de Julien du 9 déc. pour l'atelier : sur iPhone, aucune
//     mention d'IA).
//   · Toujours une PROPOSITION : chaque champ rendu est « proposé » ; c'est SON toucher qui le valide (`valider`).
//   · JAMAIS de prix (le « prix conseillé » est refusé, CLAUDE.md §3) : aucun champ prix demandé, un prix écrit dans
//     le titre est retiré, une clé prix rendue par le modèle est ignorée.
//   · JAMAIS d'identité par ressemblance (§5) : la proposition ne relie l'article à aucune annonce, aucun achat, aucun N°.
// Module PUR (hors l'appel au modèle) : exécuté par scripts/audit-modeles-fiche-photo.cjs.
import { apiModele, imageDisponible, ouvrirSessionImage, demanderJSONImage, fermerSession, marquerSession } from '../iaNavigateur.js';
import { appareilMobile } from '../atelier/iaFiche.js';

export const CHAMPS_PHOTO = Object.freeze(['marque', 'type', 'couleur', 'titre']);
// Le champ de la fiche que chaque proposition remplit (sur SON toucher).
export const CIBLE_CHAMP = Object.freeze({ marque: 'marque', type: 'categorie', couleur: 'couleur', titre: 'titre' });

export async function etatPhoto({ w, n } = {}) {
  if (appareilMobile(n)) return 'mobile';
  if (!apiModele(w)) return 'absente';
  return (await imageDisponible({ w })) ? 'pret' : 'absente';
}

export const SCHEMA_PHOTO = {
  type: 'object',
  properties: Object.fromEntries(CHAMPS_PHOTO.map((k) => [k, { type: 'string' }])),
  required: CHAMPS_PHOTO.slice(),
};
export const CONSIGNE_PHOTO = 'Tu regardes la photo d’un article d’occasion à vendre et tu proposes, en français : '
  + 'marque (seulement si elle est lisible ou évidente sur la photo, sinon vide), type d’article (ex. sac, veste, montre), '
  + 'couleur principale, et un titre court (80 caractères au plus). Ne donne JAMAIS de prix ni de taille. '
  + 'Réponds par le JSON demandé ; un champ que tu ne vois pas reste vide.';

const RE_PRIX = /(\d[\d\s.,]*\s?(€|eur\b|euros?\b))|((€|eur)\s?\d)|\bprix\b/gi;
const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);
// La sortie VALIDÉE : { marque, type, couleur, titre } — chaînes nettoyées, champ vide omis ; tout prix retiré ;
// aucune autre clé (un « prix » rendu par le modèle n'est jamais repris).
export function validerProposition(o) {
  const x = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  const out = {};
  for (const k of CHAMPS_PHOTO) {
    let v = court(x[k], k === 'titre' ? 200 : 40);
    if (RE_PRIX.test(v)) { RE_PRIX.lastIndex = 0; v = k === 'titre' ? court(v.replace(RE_PRIX, ' '), 200).replace(/[\s\-–—·|:,]+$/, '') : ''; }
    RE_PRIX.lastIndex = 0;
    if (k === 'titre') v = v.slice(0, 80).trim();
    if (v && !/^(inconnu|inconnue|n\/a|aucun|aucune|vide|null|undefined)$/i.test(v)) out[k] = v;
  }
  return out;
}

// Rend { ok: true, proposition } ou { ok: false, raison: 'absente' | 'mobile' | 'photo' | 'panne' | 'forme' }.
// `image` : un Blob. La porte passe d'abord : sans IA du navigateur (ou sans son entrée image), RIEN n'est appelé.
export async function proposerDepuisPhoto({ image, w, n, surProgres = null } = {}) {
  const etat = await etatPhoto({ w, n });
  if (etat !== 'pret') return { ok: false, raison: etat };
  if (!image) return { ok: false, raison: 'photo' };
  const session = marquerSession(await ouvrirSessionImage({ systeme: CONSIGNE_PHOTO, surProgres, w }), { sorte: 'annonce' });
  if (!session) return { ok: false, raison: 'absente' };
  try {
    const r = await demanderJSONImage(session, 'Propose la fiche de cet article.', [image], SCHEMA_PHOTO);
    if (!r.ok) return { ok: false, raison: r.raison };
    const proposition = validerProposition(r.objet);
    if (!Object.keys(proposition).length) return { ok: false, raison: 'forme' };
    return { ok: true, proposition };
  } finally { fermerSession(session); }
}

// L'état affiché de chaque proposition : { champ: { valeur, etat: 'propose' | 'valide' } }.
export const enPropositions = (p) => Object.fromEntries(Object.entries(p || {}).filter(([k, v]) => CHAMPS_PHOTO.includes(k) && v).map(([k, v]) => [k, { valeur: String(v), etat: 'propose' }]));
// SON toucher « Valider » : la proposition devient la valeur du champ de la fiche. Rend { propositions, patch } —
// `patch` est ce que la fiche reçoit ({} si rien à valider). Rien d'autre ne pose un champ.
export function valider(propositions, champ) {
  const p = propositions && propositions[champ];
  if (!p || p.etat !== 'propose' || !CIBLE_CHAMP[champ]) return { propositions: propositions || {}, patch: {} };
  return { propositions: { ...propositions, [champ]: { ...p, etat: 'valide' } }, patch: { [CIBLE_CHAMP[champ]]: p.valeur } };
}
