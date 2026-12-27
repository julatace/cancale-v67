// ── LES PHOTOS D'UN ARTICLE DÉJÀ CRÉÉ, ENREGISTRÉES (27 déc. 2026, lot vers-ebay) ───────────────────────────────────
// « Déjà photographiés » puis des photos ajoutées, retirées, rangées ou détourées ; « Publier sur 2 sites » avec une photo de plus :
// elles s'affichaient, étaient comptées, puis se perdaient (seule la fiche était écrite). Ici, UNE écriture du dossier RELU :
//   · une photo connue est désignée par SON identifiant ; une photo ajoutée ailleurs entre-temps reste (derrière) ;
//   · une photo ajoutée à un dossier marqué reçoit la même marque, sinon rien n'est écrit (la règle de PhotosArticle) ;
//   · lecture ou écriture ratée ⇒ { ok: false, raison }, rien n'est dit fait. Rien de changé ⇒ aucune écriture.
// `connues` : les identifiants montrés à l'ouverture ; `voulues` : [{ id } | { id, img } (retouchée) | { img, empreinte } (neuve)].
import { PHOTOS_ARTICLE_MAX, ficheApres, idPhoto, marqueAPoser, marquerNouvelles } from './dossierPhotos.js';

export function listeVoulue(lues, connues, voulues) {
  const par = new Map((lues || []).map((p) => [idPhoto(p), p])); const vues = new Set(connues || []); const out = [], pris = new Set();
  for (const v of voulues || []) {
    if (v.neuve) { out.push(v.neuve); continue; }
    const p = par.get(String(v.id)); if (!p || pris.has(String(v.id))) continue; pris.add(String(v.id));
    out.push(v.img && v.img !== p.img ? { ...p, original: p.original || p.img, img: v.img } : p);
  }
  for (const p of lues || []) if (!vues.has(idPhoto(p)) && !pris.has(idPhoto(p))) out.push(p);   // ajoutée ailleurs : gardée
  return out.length && out.length <= PHOTOS_ARTICLE_MAX ? out : null;
}
export const rienChange = (connues, voulues) => (voulues || []).length === (connues || []).length && (voulues || []).every((v, i) => !v.img && v.id != null && String(v.id) === String(connues[i]));

export async function enregistrerPhotosExistant(M, fiche, { connues = [], voulues = [] } = {}) {
  if (rienChange(connues, voulues)) return { ok: true, rien: true };
  if (!M || !M.STUDIO_BASE || !fiche || !fiche.numero) return { ok: false, raison: 'ecriture' };
  const S = await import('../studioPhoto.js'), P = await import('./photos.js'); const cle = M.cleNum(fiche.numero), at = new Date().toISOString();
  const aMarquer = voulues.filter((v) => v.img); let images = aMarquer.map((v) => v.img);
  if (images.length) { const m = await marquerNouvelles(images, marqueAPoser(fiche, ((M.load && M.load('vrm_cle_marque', null)) || {}).cle), { cle: P.marquerPhotosCle, numero: P.marquerPhotos }); if (!m.ok) return { ok: false, raison: 'marque' }; images = m.imgs; }
  let k = 0; const base = Date.now().toString(36);
  const prets = voulues.map((v) => { if (!v.img) return { id: v.id }; const img = images[k++]; return v.id != null ? { id: v.id, img } : { neuve: { id: `${fiche.id}-a${base}${k}`, img, at } }; });
  const r = await S.reecrireDossier(M.STUDIO_BASE, cle, fiche.numero, (lues) => listeVoulue(lues, connues, prets));
  if (!r || !r.ok) return { ok: false, raison: (r && r.raison) || 'ecriture' };
  const patch = ficheApres(fiche, r.photos, voulues.filter((v) => v.img && v.id == null).map((v) => v.empreinte).filter(Boolean));
  try { if (typeof M.modifierArticleEnAttente === 'function') M.modifierArticleEnAttente(fiche.id, patch); } catch (_) { /* l'ordre du dossier fait foi */ }
  return { ok: true, photos: r.photos, patch };
}
