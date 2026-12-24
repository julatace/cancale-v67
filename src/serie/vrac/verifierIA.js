// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PHOTOS EN VRAC » — (d) L'IA TRANCHE UNE FRONTIÈRE DOUTEUSE (23 déc. 2026). Seulement les frontières « à vérifier », une à une,
//  par l'IA de Chrome QUI LIT LES IMAGES (src/iaNavigateur.js : `apiModele` passe par la porte de l'offre — Tout VRM et Pro ;
//  l'offre à 9,99 € n'a que l'heure, les séparateurs et la ressemblance). Les miniatures restent dans le navigateur.
//  Une réponse sûre (confiance ≥ 0,8) décide la frontière ; sinon elle reste « à vérifier » pour lui. Jamais l'IA ne regroupe seule.
//  L'IA en ligne n'est PAS branchée ici : ses consignes sont fixées par le serveur (api/_lib/ia-en-ligne.js) et n'ont pas de
//  « même article ? » — dit dans la passation, à faire côté serveur.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { imageDisponible, ouvrirSessionImage, demanderJSONImage, fermerSession, apiModele } from '../../iaNavigateur.js';

export const CONFIANCE_IA = 0.8;
const SCHEMA = { type: 'object', properties: { meme: { type: 'boolean' }, confiance: { type: 'number' } }, required: ['meme', 'confiance'] };
const CONSIGNE = 'Tu compares des photos d’articles d’occasion (souvent des chaussures). Réponds seulement en JSON.';
const QUESTION = 'Les deux premières photos montrent un article. La dernière montre-t-elle le MÊME article (même modèle, même couleur, même exemplaire), vu sous un autre angle ? Réponds {"meme": true|false, "confiance": 0..1}.';

// L'IA d'images est-elle là (et permise) ? Rend 'chrome' ou ''.
export async function iaImagesIci() {
  try { const api = apiModele(); if (!api) return ''; const a = await api.availability({ expectedInputs: [{ type: 'text' }, { type: 'image' }] }); return a === 'available' && (await imageDisponible()) ? 'chrome' : ''; } catch (_) { return ''; }
}
// Une session ; `trancher(avant: [Blob, Blob], apres: Blob)` ⇒ { meme, sur } ou null (pas su).
export async function ouvrirJuge() {
  const s = await ouvrirSessionImage({ systeme: CONSIGNE });
  if (!s) return null;
  return {
    async trancher(avant, apres) {
      const imgs = [...avant.filter(Boolean).slice(-2), apres].filter(Boolean);
      if (imgs.length < 2) return null;
      const r = await demanderJSONImage(s, QUESTION, imgs, SCHEMA);
      if (!r || !r.ok || typeof r.objet.meme !== 'boolean') return null;
      const c = Number(r.objet.confiance); return { meme: r.objet.meme, sur: Number.isFinite(c) && c >= CONFIANCE_IA };
    },
    fermer() { fermerSession(s); },
  };
}
