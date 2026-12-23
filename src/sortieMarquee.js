// ═══════════════════════════════════════════════════════════════════════════
// LES PHOTOS D'UN DOSSIER QUI SORTENT (galerie, partage, téléchargement) — 12 déc. 2026, studio-qualite
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « quand on fait le studio photo […] je veux que l'application attribue un filigrane […] pour pouvoir
// reconnaître […] l'article ». Chaque photo d'un dossier qui SORT de VRM (« Enregistrer dans la galerie » de l'atelier,
// « Partager » de « Pas encore en ligne », « Enregistrer » d'En attente) porte la marque à clé de SA fiche, RELUE sur le
// fichier qui sort :
//   · une photo qui la porte déjà (relue : le même identifiant) sort telle quelle ;
//   · une autre (marque ratée à la création, photo ajoutée ensuite, ancienne marque) est marquée maintenant
//     (`marquerPhotosCle` : marque, JPEG, relue) ;
//   · une seule qui ne peut pas l'être ⇒ RIEN ne sort, et c'est dit (jamais un fichier sans marque en silence) ;
//   · SON réglage « Marquer mes photos » éteint ⇒ les photos sortent telles quelles, et c'est dit (son choix).
// L'identifiant est celui de la fiche du N° (`vrm_fiches_neuves`, la table que lit la reconnaissance par la marque) ;
// sans fiche marquable, une fiche « studio » est posée (src/studioMarque.js `ficheMarqueStudio`).
import { filigranePermis } from './abonnement/filigraneOffre.js';
import { CLE_MARQUER, marquerActifLu, ficheMarqueStudio } from './studioMarque.js';

const str = (v) => String(v == null ? '' : v).trim();
const cleNum = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

// `M` : { load, save, emettre } ; `cle()` : la clé du vendeur ; `marquer(imgs, { cle, id })` : `marquerPhotosCle` ;
// `lire(img, cle)` : `lireMarqueCleImage` ({ etat: 'lu', id } · { etat: 'rien' } · null).
// Rend { ok: true, imgs, marquee: true, marqueId } · { ok: true, imgs, marquee: false, raison: 'reglage' } · { ok: false, raison }.
export async function marquerSortiesDossier({ imgs, numero, titre = '', M, cle, marquer, lire, nouvelId }) {
  const liste = (Array.isArray(imgs) ? imgs : []).filter((x) => typeof x === 'string' && x);
  if (!liste.length) return { ok: false, raison: 'vide' };
  if (!M || typeof M.load !== 'function') return { ok: false, raison: 'base' };
  if (!filigranePermis()) return { ok: true, imgs: liste, marquee: false, raison: 'offre' };   // (21 déc.) Tout VRM seul
  if (!marquerActifLu(M.load(CLE_MARQUER, null))) return { ok: true, imgs: liste, marquee: false, raison: 'reglage' };
  const c = typeof cle === 'function' ? cle() : null;
  if (!/^[0-9a-f]{64}$/.test(str(c))) return { ok: false, raison: 'cle' };
  if (typeof marquer !== 'function' || typeof lire !== 'function') return { ok: false, raison: 'marque' };
  const k = cleNum(numero); if (!k) return { ok: false, raison: 'numero' };
  const fiches = M.load('vrm_fiches_neuves', {}) || {};
  // La fiche du N° qui a déjà un identifiant (la plus ancienne), même si sa marque avait raté à la création ; sinon une neuve.
  const avecId = Object.values(fiches).filter((f) => f && cleNum(f.numero) === k && Number.isInteger(Number(f.marqueId)) && Number(f.marqueId) > 0)
    .sort((a, b) => (b.marquees ? 1 : 0) - (a.marquees ? 1 : 0) || str(a.creeAt).localeCompare(str(b.creeAt)));
  let fiche = avecId[0] || null, neuve = false, poserId = false;
  // Sa fiche existe sans identifiant (créée marque éteinte, ou avant la marque à clé) : l'identifiant est posé sur ELLE (jamais
  // une 2e fiche pour le même N°), tiré dans l'espace commun aux fiches et aux republications à la main.
  const sansId = fiche ? null : Object.values(fiches).filter((f) => f && f.id && cleNum(f.numero) === k && !f.retireeAt).sort((a, b) => str(a.creeAt).localeCompare(str(b.creeAt)))[0];
  if (sansId) {
    const pris = new Set([...Object.values(fiches), ...Object.values(M.load('vrm_repub_main', {}) || {})].map((x) => Number(x && x.marqueId)).filter(Number.isFinite));
    const mid = typeof nouvelId === 'function' ? nouvelId(pris) : null;
    if (!Number.isInteger(mid) || mid <= 0 || pris.has(mid)) return { ok: false, raison: 'numero' };
    fiche = { ...sansId, marqueId: mid }; poserId = true;
  }
  if (!fiche) { const fm = ficheMarqueStudio({ fiches, repub: M.load('vrm_repub_main', {}) || {}, numero, titre, nouvelId }); if (!fm) return { ok: false, raison: 'numero' }; fiche = fm.fiche; neuve = true; }
  const id = Number(fiche.marqueId);
  const out = [];
  for (const img of liste) {
    let lu = null; try { lu = await lire(img, c); } catch (_) { lu = null; }
    if (lu && lu.etat === 'lu' && Number(lu.id) === id) { out.push(img); continue; }
    let m = null; try { m = await marquer([img], { cle: c, id }); } catch (_) { m = null; }
    if (!Array.isArray(m) || typeof m[0] !== 'string') return { ok: false, raison: 'marque' };
    out.push(m[0]);
  }
  // Écrit seulement une fois TOUTES les photos marquées et relues : une photo qui porte cet identifiant est sortie ⇒ la fiche
  // le dit (`marquees`), pour que la reconnaissance par la marque la retrouve.
  const t = M.load('vrm_fiches_neuves', {}) || {};
  if (neuve && !t[fiche.id]) { M.save('vrm_fiches_neuves', { ...t, [fiche.id]: fiche }); if (typeof M.emettre === 'function') M.emettre(['vrm_fiches_neuves']); }
  else if (poserId && t[fiche.id]) { M.save('vrm_fiches_neuves', { ...t, [fiche.id]: { ...t[fiche.id], marqueId: id, marquees: true } }); if (typeof M.emettre === 'function') M.emettre(['vrm_fiches_neuves']); }
  else if (!neuve && t[fiche.id] && !t[fiche.id].marquees) { M.save('vrm_fiches_neuves', { ...t, [fiche.id]: { ...t[fiche.id], marquees: true } }); if (typeof M.emettre === 'function') M.emettre(['vrm_fiches_neuves']); }
  return { ok: true, imgs: out, marquee: true, marqueId: id };
}
