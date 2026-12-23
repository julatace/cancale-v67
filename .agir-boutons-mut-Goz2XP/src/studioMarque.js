// ═══════════════════════════════════════════════════════════════════════════
// LA MARQUE DES PHOTOS QUI SORTENT DU STUDIO (12 déc. 2026, republier-main)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « quand on fait le studio photo, donc la republication à la main aussi, je veux que l'application attribue un
// filigrane… pour pouvoir reconnaître… l'article qui a été republié ». Une photo du studio (src/StudioPhoto.jsx) est prise
// POUR un article numéroté : en sortant (« Télécharger »), elle porte la marque à clé (src/enAttente/filigraneCle.js) de
// CET article, relue sur le fichier produit. Jamais un fichier sans marque en silence : une marque ratée ⇒ rien ne sort,
// et c'est dit. Son réglage « Marquer mes photos » éteint (`vrm_marquer_photos` { actif: false }) ⇒ le fichier sort tel
// quel, et c'est dit aussi (son choix).
// L'identifiant (opaque, jamais le N°) est celui de SA fiche (`vrm_fiches_neuves`, `marqueId`, `marquees`) : la MÊME table
// que lit la reconnaissance par la marque (src/enAttente.js `identiteEnAttente`, chemin « marque »). Un article qui a
// déjà une fiche marquée garde son identifiant ; sinon une fiche « studio » est posée sur SON N° (aucun N° réservé :
// l'article en a déjà un), son identifiant tiré dans l'espace commun aux fiches et aux republications à la main.
import { filigranePermis } from './abonnement/filigraneOffre.js';
const str = (v) => String(v == null ? '' : v).trim();
// La clé d'un N° (« 007 » = « 7 », « B007 » = « B7 ») : la même règle que src/enAttente.js et l'extension.
const cleNum = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
export const CLE_MARQUER = 'vrm_marquer_photos';
// Allumé par défaut (29 nov., sa demande) ; un choix posé ne change jamais.
export const marquerActifLu = (r) => (r && typeof r === 'object' && 'actif' in r ? !!r.actif : true);

// La fiche de marque de CET article : { fiche, neuve } — ou null (N° illisible, aucun identifiant libre).
export function ficheMarqueStudio({ fiches, repub, numero, titre = '', nouvelId, maintenant = new Date().toISOString(), idFiche } = {}) {
  const k = cleNum(str(numero)); if (!k) return null;
  const t = fiches && typeof fiches === 'object' ? fiches : {};
  const deja = Object.values(t).filter((f) => f && cleNum(str(f.numero)) === k && f.marquees && Number.isInteger(Number(f.marqueId)) && Number(f.marqueId) > 0);
  if (deja.length) return { fiche: deja.sort((a, b) => str(a.creeAt).localeCompare(str(b.creeAt)))[0], neuve: false };
  const pris = new Set([...Object.values(t), ...Object.values(repub && typeof repub === 'object' ? repub : {})].map((x) => Number(x && x.marqueId)).filter(Number.isFinite));
  const mid = typeof nouvelId === 'function' ? nouvelId(pris) : null;
  if (!Number.isInteger(mid) || mid <= 0 || pris.has(mid)) return null;
  const id = str(idFiche) || 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  return { neuve: true, fiche: { id, numero: str(numero), origine: 'studio', creeAt: maintenant, titre: str(titre).slice(0, 200), marqueId: mid, marquees: true, photos: [], depot: { photos: [], couverture: '' } } };
}

// Marque UNE photo qui sort du studio. `M` : { load, save, emettre } ; `cle()` : la clé du vendeur (tirée une fois) ;
// `marquer(imgs, { cle, id })` : `marquerPhotosCle` (src/enAttente/photos.js, marque PUIS relue sur le JPEG produit).
// Rend { ok: true, img, marquee: true, marqueId } · { ok: true, img, marquee: false, raison: 'reglage' } · { ok: false, raison }.
export async function marquerSortieStudio({ img, numero, titre, M, cle, marquer, nouvelId }) {
  if (!M || typeof M.load !== 'function') return { ok: false, raison: 'base' };
  if (!filigranePermis()) return { ok: true, img, marquee: false, raison: 'offre' };   // (21 déc.) Tout VRM seul
  if (!marquerActifLu(M.load(CLE_MARQUER, null))) return { ok: true, img, marquee: false, raison: 'reglage' };
  const c = typeof cle === 'function' ? cle() : null;
  if (!/^[0-9a-f]{64}$/.test(str(c))) return { ok: false, raison: 'cle' };
  const fm = ficheMarqueStudio({ fiches: M.load('vrm_fiches_neuves', {}) || {}, repub: M.load('vrm_repub_main', {}) || {}, numero, titre, nouvelId });
  if (!fm) return { ok: false, raison: 'numero' };
  let m = null;
  try { m = await marquer([img], { cle: c, id: Number(fm.fiche.marqueId) }); } catch (_) { m = null; }
  if (!Array.isArray(m) || typeof m[0] !== 'string') return { ok: false, raison: 'marque' };
  // La fiche n'est écrite qu'une fois la marque posée ET relue : une fiche « marquée » sans photo marquée ne sert à rien.
  if (fm.neuve) {
    const t = M.load('vrm_fiches_neuves', {}) || {};
    if (!t[fm.fiche.id]) { M.save('vrm_fiches_neuves', { ...t, [fm.fiche.id]: fm.fiche }); if (typeof M.emettre === 'function') M.emettre(['vrm_fiches_neuves']); }
  }
  return { ok: true, img: m[0], marquee: true, marqueId: Number(fm.fiche.marqueId) };
}
