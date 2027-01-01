// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUCUNE PHOTO NE PART SANS LE FILIGRANE QU'IL A DEMANDÉ (1er janv. 2027, lot v25-publier)
//  LA porte des envois depuis un dossier VRM : la file de publication (src/enAttente/fileAussiApp.js `mettreEnFileAussi` — série, vrac,
//  programmé, reprise, nouvel essai, deux sites, atelier, « Publications en attente ») et eBay (src/enAttente/sites.js
//  `preparerEbayEnAttente`). Chaque nouveau chemin y passe (scripts/audit-filigrane-chemins.cjs devient rouge sinon).
//   · la fiche dit ses photos marquées (`marquees`) ⇒ rien n'est refait : jamais deux marques ;
//   · réglage éteint, offre sans filigrane, exception « sans » ⇒ rien, c'est son choix ;
//   · sinon les photos du dossier sont RELUES, marquées (celle qui porte déjà CETTE marque est laissée), réécrites, et la fiche le dit ;
//   · une photo qui porte la marque d'un AUTRE article, une marque ratée, une lecture ou une écriture ratée ⇒ RIEN ne part, avec la raison.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { filigraneIci, filigranePermis } from './abonnement/filigraneOffre.js';
import { CLE_MARQUER, marquerActifLu } from './studioMarque.js';
import { FV_CLE, fvDe, fvVisible } from './filigraneVisible.js';
import { exceptionFiligrane, marqueVoulue, refusVisible } from './filigraneRegle.js';

const ID = (v) => { const n = Number(v); return Number.isInteger(n) && n > 0 ? n : null; };
const fichesDe = (M) => { try { return (M && typeof M.load === 'function' && M.load('vrm_fiches_neuves', {})) || {}; } catch (_) { return {}; } };

// Le réglage général de la marque, tel qu'il est rangé ({ actif }), et l'offre.
export function marqueVoulueIci(M, exception = null) {
  let general = true; try { general = marquerActifLu(M && typeof M.load === 'function' ? M.load(CLE_MARQUER, null) : null); } catch (_) { general = true; }
  return marqueVoulue({ general, offre: filigranePermis(), exception });
}
// L'offre pas encore lue alors qu'il veut la marque : « pas su » ne vaut pas « non » — rien ne part sans elle, il réessaie dans un instant.
export function offrePasSue(M, exception = null) {
  let general = true; try { general = marquerActifLu(M && typeof M.load === 'function' ? M.load(CLE_MARQUER, null) : null); } catch (_) { general = true; }
  return marqueVoulue({ general, offre: true, exception }) && filigraneIci().raison === 'pas-su';
}
// Le réglage visible de CE compte Vinted : { reglage, general (allumé et montrable), montrable }.
export function visibleDuCompte(M, uid) {
  let r = null; try { r = M && typeof M.load === 'function' ? M.load(FV_CLE, null) : null; } catch (_) { r = null; }
  const reglage = fvDe(r, uid);
  return { reglage, general: fvVisible(reglage), montrable: fvVisible({ ...reglage, actif: true }) };
}
// Le filigrane visible de CET article peut-il être tenu par l'extension d'ici ? '' ou la raison (src/filigraneRegle.js).
export function refusVisibleIci(M, { uid, exception = null, extSait = null } = {}) {
  const v = visibleDuCompte(M, uid), e = exceptionFiligrane(exception);
  if (v.reglage.actif && !v.montrable && !(e && e.visible === 'sans')) return 'vide';   // allumé sans texte ni logo : il croit l'avoir, rien ne serait posé
  if (!v.general && !(e && e.visible)) return '';
  const sait = extSait || (M && typeof M.extSait === 'function' ? M.extSait : null);
  const lire = (k) => { try { return sait ? sait(k) : 'absente'; } catch (_) { return 'absente'; } };
  const connue = M && typeof M.extConnait === 'function' ? M.extConnait : () => false;   // une capacité PAS ENCORE publiée ⇒ jamais « ok »
  return refusVisible({ general: v.general, montrable: v.montrable, exception: e, pose: lire('filigranevisible'), parArticle: connue('filigranearticle') && lire('filigranearticle') === 'ok' });
}

// La marque `id` est-elle celle d'un AUTRE article que VRM connaît (une fiche, une republication) ?
export function autreArticle(M, id, saufFiche = '') {
  if (!(id > 0)) return null;
  const f = Object.values(fichesDe(M)).find((x) => x && x.id && String(x.id) !== String(saufFiche) && Number(x.marqueId) === id);
  if (f) return { numero: String(f.numero || ''), titre: String(f.titre || '') };
  let rep = {}; try { rep = M.load('vrm_repub_main', {}) || {}; } catch (_) { rep = {}; }
  const moi = fichesDe(M)[saufFiche]; const r = Object.values(rep).find((x) => x && Number(x.marqueId) === id && !(moi && M.cleNum && M.cleNum(x.num) === M.cleNum(moi.numero)));
  return r ? { numero: String(r.num || ''), titre: String(r.nouveauTitre || r.titre || '') } : null;
}
// Les photos d'un article PAS ENCORE créé : l'une d'elles est-elle déjà celle d'un autre ? { numero, titre } ou null. « Pas su » ne bloque pas.
export async function dejaDansVrm(M, sources, { lire = null } = {}) {
  if (!filigranePermis()) return null;
  let c = null; try { c = M.load('vrm_cle_marque', null); } catch (_) { c = null; }
  if (!c || !/^[0-9a-f]{64}$/.test(String(c.cle || ''))) return null;   // aucune clé : rien n'a jamais été marqué
  const l = lire || (await import('./marqueRapide.js')).lireMarqueRapide;
  for (const x of sources || []) { let m = null; try { m = await l(x, c.cle); } catch (_) { m = null; } const a = m && m.etat === 'lu' ? autreArticle(M, Number(m.id)) : null; if (a) return a; }
  return null;
}

async function outilsDuNavigateur(M) {
  const [S, P, F, R] = await Promise.all([import('./studioPhoto.js'), import('./enAttente/photos.js'), import('./enAttente/filigraneCle.js'), import('./marqueRapide.js')]);
  const cle = async () => {
    const lue = M.load('vrm_cle_marque', null); if (lue && /^[0-9a-f]{64}$/.test(String(lue.cle || ''))) return lue.cle;
    const A = typeof M.cleMarqueVendeur === 'function' ? M : await (await import('./enAttente/appIci.js')).appIci();   // tirée UNE fois, par l'app seule
    return typeof A.cleMarqueVendeur === 'function' ? A.cleMarqueVendeur() : null;
  };
  return { lireDossier: (k) => S.lireStudioTout(M.STUDIO_BASE, k), reecrire: (k, n, f) => S.reecrireDossier(M.STUDIO_BASE, k, n, f), marquer: P.marquerPhotosCle, lire: R.lireMarqueRapide, nouvelId: F.nouvelId, cle };
}

// `fiche` : la fiche de l'article. Rend { ok: true, deja | posee | sans } · { ok: false, raison: 'lecture' | 'cle' | 'marque' | 'autre' | 'ecriture' | 'offre' }.
// `outils` : { lireDossier, reecrire, marquer, lire, nouvelId, cle } (l'audit les remplace).
export async function garantirMarque({ M, fiche, outils = null }) {
  const id = fiche && fiche.id != null ? String(fiche.id) : '';
  const f = (id && fichesDe(M)[id]) || fiche || null;
  if (!f) return { ok: false, raison: 'lecture' };
  if (f.marquees) return { ok: true, deja: true };
  if (offrePasSue(M, f.filigrane)) return { ok: false, raison: 'offre' };
  if (!marqueVoulueIci(M, f.filigrane)) return { ok: true, sans: true };
  // Les photos d'une annonce déjà en ligne (« Vendre partout », reprise d'un compte bloqué) partent par leur adresse, telles quelles.
  if (Array.isArray(f.photosOrigine) && f.photosOrigine.length) return { ok: true, origine: true };
  if (M && typeof M.garantirMarque === 'function') return M.garantirMarque(f);   // le banc (base inventée)
  if (!outils && (!M || !M.STUDIO_BASE || typeof M.cleNum !== 'function')) return { ok: false, raison: 'lecture' };
  let O; try { O = outils || await outilsDuNavigateur(M); } catch (_) { return { ok: false, raison: 'lecture' }; }
  const k = M.cleNum(f.numero);
  let lu = null; try { lu = await O.lireDossier(k); } catch (_) { lu = null; }
  if (!lu || !Array.isArray(lu.photos)) return { ok: false, raison: 'lecture' };
  const photos = lu.photos.filter((p) => p && typeof p.img === 'string' && p.img);
  if (!photos.length) return { ok: true, vide: true };   // rien à marquer : le site refusera une annonce sans photo
  let cle = null; try { cle = await O.cle(); } catch (_) { cle = null; }
  if (!/^[0-9a-f]{64}$/.test(String(cle || ''))) return { ok: false, raison: 'cle' };
  const fiches = fichesDe(M);
  let mid = ID(f.marqueId);
  if (!mid) { let rep = {}; try { rep = M.load('vrm_repub_main', {}) || {}; } catch (_) { rep = {}; }
    mid = ID(O.nouvelId(new Set([...Object.values(fiches), ...Object.values(rep)].map((x) => Number(x && x.marqueId)).filter(Number.isFinite)))); }
  if (!mid) return { ok: false, raison: 'cle' };
  const neuves = {}; const aFaire = [];
  for (const p of photos) {
    let m = null; try { m = await O.lire(p.img, cle); } catch (_) { m = null; }
    if (m && m.etat === 'lu' && Number(m.id) === mid) continue;
    if (m && m.etat === 'lu' && autreArticle(M, Number(m.id), f.id)) return { ok: false, raison: 'autre', id: Number(m.id) };   // celle d'un autre article : jamais écrasée
    aFaire.push(p);
  }
  if (aFaire.length) {
    let r = null; try { r = await O.marquer(aFaire.map((p) => p.img), { cle, id: mid }); } catch (_) { r = null; }
    if (!Array.isArray(r) || r.length !== aFaire.length || r.some((x) => typeof x !== 'string' || !x)) return { ok: false, raison: 'marque' };
    aFaire.forEach((p, i) => { neuves[String(p.id)] = { avant: p.img, apres: r[i] }; });
    // Le dossier a bougé entre la lecture et l'écriture (photo ajoutée ou changée ailleurs) ⇒ rien n'est écrit : on recommence au prochain essai.
    const connues = new Map(photos.map((p) => [String(p.id), p])); let w = null;
    const poser = (lues) => {
      if (lues.some((p) => p && !connues.has(String(p.id)))) return null;
      if (lues.some((p) => neuves[String(p.id)] && p.img !== neuves[String(p.id)].avant && !/^(stockage:|https?:)/.test(String(p.img || '')))) return null;
      return lues.map((p) => (neuves[String(p.id)] ? { ...p, img: neuves[String(p.id)].apres } : p));
    };
    try { w = await O.reecrire(k, f.numero, poser); } catch (_) { w = null; }
    if (!w || !w.ok) return { ok: false, raison: 'ecriture' };
  }
  const t = fichesDe(M);
  if (typeof M.modifierArticleEnAttente === 'function') M.modifierArticleEnAttente(f.id, { marqueId: mid, marquees: true });
  else if (t[f.id] && typeof M.save === 'function') { M.save('vrm_fiches_neuves', { ...t, [f.id]: { ...t[f.id], marqueId: mid, marquees: true } }); if (typeof M.emettreClesRelues === 'function') M.emettreClesRelues(['vrm_fiches_neuves']); }
  return { ok: true, posee: aFaire.length, marqueId: mid };
}

// LA FILE : chaque demande est vérifiée AVANT l'écriture. Rend null (tout est bon) ou { ok: false, raison, detail, numero }.
export async function refusFiligraneFile(M, demandes, { outils = null, extSait = null } = {}) {
  const fiches = fichesDe(M);
  for (const d of demandes || []) {
    const id = String((d && d.brouillon) || '');
    if (/^vp/.test(id)) continue;                                       // « Vendre partout » : les photos de l'annonce, telles quelles
    const f = fiches[id] || null;
    if (!f) return { ok: false, raison: 'filigrane', detail: 'lecture', numero: String((d && d.numero) || '') };
    if (d.site === 'vinted') {
      let M2 = M; let sait = extSait || (M && typeof M.extSait === 'function' ? M.extSait : null);
      const v = visibleDuCompte(M, d.compte), e = exceptionFiligrane(f.filigrane);
      if (!sait && (v.general || (e && e.visible))) { try { const A = await (await import('./enAttente/appIci.js')).appIci(); sait = A.extSait; M2 = { ...M, extConnait: A.extConnait }; } catch (_) { sait = null; } }
      const r = refusVisibleIci(M2, { uid: d.compte, exception: e, extSait: sait });
      if (r) return { ok: false, raison: 'filigrane', detail: r, numero: String(f.numero || '') };
    }
    const g = await garantirMarque({ M, fiche: f, outils });
    if (!g || !g.ok) return { ok: false, raison: 'filigrane', detail: (g && g.raison) || 'marque', numero: String(f.numero || '') };
  }
  return null;
}
