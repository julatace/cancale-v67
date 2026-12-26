// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « PUBLIER EN MASSE » — LA GARDE DANS VRM (24 déc. 2026, publier-masse). La règle du journal : src/masse/journal.js.
//  · la ligne dédiée `vrm_masse_v1` (jamais `main`), écrite en comparer-et-échanger (src/ligneCas.js) : RELUE, FUSIONNÉE par
//    identité d'article (une preuve — fiche, N°, annonce — ne se perd jamais), puis écrite ; une lecture ratée n'écrit RIEN ;
//  · lue projetée (`data->journal`), cloisonnée par `owner` ;
//  · les PHOTOS : dans le seau privé `studio` (migration 078) SEULEMENT si l'extension de ce navigateur sait lire une
//    référence `stockage:` (capacité `studiostockage`, train ext 19) — sinon elles restent sur cet appareil et c'est DIT
//    (« Annonces gardées dans VRM », jamais « tout ») ; un article créé a déjà ses photos dans SA fiche VRM.
//  `M` : SUPABASE_URL, sbAuth, withOwner, AUTH (l'app) ; ou `M.ecrireJournal` / `M.lireJournal` (le banc, base inventée).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { CLE_JOURNAL, allegerJournal, fusionnerJournal, journalPropre } from './journal.js';

const proprio = (M) => (M && M.AUTH && M.AUTH.user && M.AUTH.user.id) || (M && typeof M.owner === 'function' ? M.owner() : '') || '';
const filtreDe = (M) => { const o = proprio(M); return o ? `&owner=eq.${encodeURIComponent(o)}` : ''; };

// Le journal lu dans VRM : l'objet · null (pas su) · { articles: [] } (aucun).
export async function lireJournalVrm(M) {
  if (M && typeof M.lireJournal === 'function') { try { const j = await M.lireJournal(); return j == null ? null : journalPropre(j); } catch (_) { return null; } }
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return null;
  try {
    const r = await fetch(`${M.SUPABASE_URL}/rest/v1/app_data?id=eq.${CLE_JOURNAL}${filtreDe(M)}&select=journal:data->journal`, { headers: M.sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? journalPropre(j[0] && j[0].journal) : null;
  } catch (_) { return null; }
}

// Écrire (fusionner) le journal dans VRM ⇒ true (écrit) · false (refusé) · null (pas su : rien n'est dit « gardé »).
export async function ecrireJournalVrm(M, journal) {
  const allege = allegerJournal(journal);
  if (M && typeof M.ecrireJournal === 'function') { try { return await M.ecrireJournal(allege); } catch (_) { return null; } }
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return null;
  try {
    const { modifierLigneCas } = await import('../ligneCas.js');
    const r = await modifierLigneCas({ base: M.SUPABASE_URL, id: CLE_JOURNAL, filtre: filtreDe(M), entetes: (x) => M.sbAuth(x), estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o),
      modifier: (actuel) => ({ ...(actuel || {}), v: 1, journal: allegerJournal(fusionnerJournal(allege, actuel && actuel.journal)), at: Date.now() }) });
    if (!r) return null;
    return !!(r.ok || r.inchange);
  } catch (_) { return null; }
}

// Tout publié (ou SON « Effacer ») : le journal vidé dans VRM (la ligne reste, vide : rien n'est supprimé en base).
export async function viderJournalVrm(M) {
  if (M && typeof M.ecrireJournal === 'function') { try { return await M.ecrireJournal({ v: 1, articles: [], vide: true }); } catch (_) { return null; } }
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return null;
  try {
    const { modifierLigneCas } = await import('../ligneCas.js');
    const r = await modifierLigneCas({ base: M.SUPABASE_URL, id: CLE_JOURNAL, filtre: filtreDe(M), entetes: (x) => M.sbAuth(x), estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o),
      modifier: (actuel) => ({ ...(actuel || {}), v: 1, journal: { v: 1, articles: [] }, at: Date.now() }) });
    return r ? !!(r.ok || r.inchange) : null;
  } catch (_) { return null; }
}

// Les photos dans le seau : permis ? (l'extension doit savoir lire `stockage:` — sinon une publication lancée depuis elle
// laisserait la photo de côté). `M.stockageExtOk()` (l'app : capacité `studiostockage` connue ET extension à jour).
export async function photosDansVrmPermis(M) {
  try {
    if (!M || typeof M.stockageExtOk !== 'function' || !M.stockageExtOk()) return false;
    const S = await import('../studioStockage.js');
    return (await S.sonderStockage({ url: M.SUPABASE_URL, auth: (x) => M.sbAuth(x), owner: () => proprio(M) })) === 'pret';
  } catch (_) { return false; }
}
// Une photo COMPRESSÉE (≤ 1600 px, JPEG 0,82) envoyée dans `studio/{uid}/masse/…` ⇒ sa référence, ou null (elle reste ici).
export async function photoVersVrm(M, cle, dataUrl) {
  try {
    const S = await import('../studioStockage.js');
    const petite = await compresser(dataUrl, 1600, 0.82);
    return await S.televerser({ url: M.SUPABASE_URL, auth: (x) => M.sbAuth(x), owner: () => proprio(M) }, 'masse', cle, 'img', petite || dataUrl);
  } catch (_) { return null; }
}
export function compresser(dataUrl, cote = 1600, q = 0.82) {
  return new Promise((ok) => {
    try {
      if (typeof Image === 'undefined') return ok(null);
      const im = new Image();
      im.onload = () => { try { const k = Math.min(1, cote / Math.max(im.naturalWidth, im.naturalHeight)); const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', q)); } catch (_) { ok(null); } };
      im.onerror = () => ok(null); im.src = dataUrl;
    } catch (_) { ok(null); }
  });
}
