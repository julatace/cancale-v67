// ═══════════════════════════════════════════════════════════════════════════
// LES PHOTOS D'UN ARTICLE À REPUBLIER, ET SES RETOUCHES EN COURS (20 déc., repub-photos)
// ═══════════════════════════════════════════════════════════════════════════
// Ce que l'extension enverra (src/republier/retouchePhoto.js `listePhotosRepub`) : la fiche lue (`vinted_item_details`), puis
// l'annonce enregistrée (`coffre_{compte}_{id}`), une photo par identité, 20 au plus. Lecture PROJETÉE (§4.4 : jamais
// `select=data` sur une ligne lourde). Une lecture ratée rend `null` (« pas su » ne vaut pas « aucune photo », §5) : l'écran le
// dit, et la republication part SANS plan (toutes les photos, intactes) — jamais un plan bâti sur une liste incomplète.
//
// SES RETOUCHES EN COURS, par article (`compte:id`) : { ordre: [k…] (toutes, dans SON ordre), retirees: [k…], r: { k: retouche } }.
// Un brouillon de CE lecteur (localStorage, lu et écrit sous try, CLAUDE.md « Browser storage ») : rouvrir « Republier » les
// retrouve ; une republication déposée les efface. Toujours RÉCONCILIÉES avec la liste lue au moment de l'envoi : une photo
// disparue sort, une photo nouvelle arrive à la fin, gardée, intacte (et il la voit dans la bande avant de confirmer).
import { listePhotosRepub, planPhotos, retoucheCourte } from './retouchePhoto.js';

export const CLE_RETOUCHES = 'vrm_repub_retouches';
const GARDE_MS = 7 * 864e5;
export const cleArticle = (a) => `${String((a && a.compte) || '')}:${String((a && a.id) || '')}`;

// Les photos d'UN article : [{ k, u }] · null (pas lues). `url` = SUPABASE_URL, `entetes()` = les en-têtes de SA session.
export async function lirePhotosArticle(a, { url, entetes, fetchFn = (typeof fetch === 'function' ? fetch : null) } = {}) {
  const compte = String((a && a.compte) || ''), id = String((a && a.id) || '');
  if (!/^\d{1,20}$/.test(compte) || !/^\d{4,15}$/.test(id) || !url || typeof fetchFn !== 'function') return null;
  const lire = async (q) => { const r = await fetchFn(`${url}/rest/v1/app_data?${q}`, { headers: entetes(), cache: 'no-store' }); if (!r || !r.ok) throw new Error('lecture'); return r.json(); };
  try {
    const [d, c] = await Promise.all([
      lire(`id=eq.vinted_item_details&select=ph:data->${encodeURIComponent('"' + id + '"')}->photos`),
      lire(`id=eq.coffre_${compte}_${id}&select=ph:data->photos`),
    ]);
    const ph = (x) => (Array.isArray(x) && x[0] && Array.isArray(x[0].ph) ? x[0].ph : []);
    return listePhotosRepub([ph(d), ph(c)]);
  } catch (_) { return null; }
}

// Le brouillon de retouches d'un article, réconcilié avec SA liste lue.
export function reconcilier(etat, liste) {
  const ks = (Array.isArray(liste) ? liste : []).map((p) => p.k);
  const ici = new Set(ks);
  const e = etat && typeof etat === 'object' ? etat : {};
  const ordre = (Array.isArray(e.ordre) ? e.ordre : []).filter((k, i, t) => ici.has(k) && t.indexOf(k) === i);
  for (const k of ks) if (!ordre.includes(k)) ordre.push(k);
  const retirees = (Array.isArray(e.retirees) ? e.retirees : []).filter((k) => ici.has(k));
  const r = {};
  for (const k of Object.keys(e.r && typeof e.r === 'object' ? e.r : {})) { if (!ici.has(k)) continue; const c = retoucheCourte(e.r[k]); if (c) r[k] = c; }
  // Jamais toutes retirées : la première de SON ordre revient.
  const gardees = ordre.filter((k) => !retirees.includes(k));
  if (!gardees.length && ordre.length) retirees.splice(retirees.indexOf(ordre[0]), 1);
  return { ordre, retirees, r };
}
// Le PLAN qui voyage (src/republier/retouchePhoto.js) : null quand il n'a rien changé (tout part tel quel, intact).
export function planDe(etat, liste) {
  if (!Array.isArray(liste) || !liste.length) return null;
  const e = reconcilier(etat, liste);
  return planPhotos(liste.map((p) => p.k), e.ordre.filter((k) => !e.retirees.includes(k)).map((k) => (e.r[k] ? { k, r: e.r[k] } : { k })));
}
// Ce qu'il a changé, en nombres (la ligne sous la bande) : { retouchees, retirees, deplacees }.
export function resumeEtat(etat, liste) {
  if (!Array.isArray(liste) || !liste.length) return { retouchees: 0, retirees: 0, deplacees: false };
  const e = reconcilier(etat, liste);
  const gardees = e.ordre.filter((k) => !e.retirees.includes(k));
  const origine = liste.map((p) => p.k).filter((k) => !e.retirees.includes(k));
  return { retouchees: gardees.filter((k) => e.r[k]).length, retirees: e.retirees.length, deplacees: gardees.join('|') !== origine.join('|') };
}

export function lireRetouches(maintenant = Date.now()) {
  try {
    const o = JSON.parse(localStorage.getItem(CLE_RETOUCHES) || '{}');
    if (!o || typeof o !== 'object' || Array.isArray(o)) return {};
    const out = {};
    for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object' && maintenant - Number(o[k].at || 0) < GARDE_MS) out[k] = o[k];
    return out;
  } catch (_) { return {}; }
}
export function garderRetouches(tout) {
  try { localStorage.setItem(CLE_RETOUCHES, JSON.stringify(tout || {})); } catch (_) {}
}
