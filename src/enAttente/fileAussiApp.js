// ── LA FILE « PUBLIER AUSSI » CÔTÉ APP (28 nov. ; branchée sur « En attente » le 30 nov., ext. 5.472.0 `aussifile`) ──────
// La règle est src/enAttente/fileAussi.js (bloc recopié dans l'extension). Ici : la LECTURE de la ligne dédiée
// `vrm_aussi_file` (projetée : `data->jobs`, jamais `select=data`, cloisonnée par `owner`) et SON « Mettre en file »
// (comparer-et-échanger : une lecture ratée n'écrit rien ; une tâche active pour ce site et ce N° ⇒ refus, jamais deux).
// `M` : ce que l'app fournit (SUPABASE_URL, sbAuth, withOwner, cleNum, AUTH) — absent (banc sans base) ⇒ rien lu, rien écrit.
import React from 'react';
import { FA_ID, faLigne, faDemande, faAnnuler } from './fileAussi.js';
import { replierModifsFiches } from '../publier/fichesModifsApp.js';
import { reparerFichesSansCategorie } from '../publier/categorieSeuleApp.js';

const proprio = (M) => (M && M.AUTH && M.AUTH.user && M.AUTH.user.id) || '';
const filtreDe = (M) => { const o = proprio(M); return o ? `&owner=eq.${encodeURIComponent(o)}` : ''; };

export async function lireFileAussi(M) {
  if (M && typeof M.lireFileAussi === 'function') { try { const j = await M.lireFileAussi(); return j ? faLigne({ jobs: j }).jobs : null; } catch (_) { return null; } }   // le banc (base inventée)
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return null;
  try {
    const r = await fetch(`${M.SUPABASE_URL}/rest/v1/app_data?id=eq.${FA_ID}${filtreDe(M)}&select=jobs:data->jobs`, { headers: M.sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? faLigne({ jobs: j[0] && j[0].jobs }).jobs : null;
  } catch (_) { return null; }
}

// `demandes` : [{ site, brouillon (id de la fiche), numero, reponses, pct }] ⇒ { ok } | { ok: false, raison }.
export async function mettreEnFileAussi(M, demandes) {
  if (M && typeof M.mettreEnFileAussi === 'function') return M.mettreEnFileAussi(demandes);   // le banc (base inventée)
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return { ok: false, raison: 'session' };
  // (1er janv. 2027, v25-publier) AUCUNE photo ne part sans le filigrane demandé : vérifié (et posé) AVANT l'écriture, pour TOUS les chemins
  // de la file ; impossible ⇒ rien n'est écrit, la raison est rendue (`filigrane`, src/filigraneGarde.js).
  { const { refusFiligraneFile } = await import('../filigraneGarde.js'); const g = await refusFiligraneFile(M, demandes); if (g) return g; }
  const { modifierLigneCas } = await import('../ligneCas.js');
  let refus = '';
  const r = await modifierLigneCas({ base: M.SUPABASE_URL, id: FA_ID, filtre: filtreDe(M), entetes: (x) => M.sbAuth(x), estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o),
    modifier: (actuel) => {
      const L = faLigne(actuel); refus = '';
      for (const d of demandes || []) { const x = faDemande(d, L, Date.now(), M.cleNum); if (!x.ok) { refus = x.code; return undefined; } L.jobs[x.cle] = x.job; }
      return { ...(actuel || {}), v: 1, jobs: L.jobs, at: Date.now() };
    } });
  if (!r || !r.ok || r.inchange || refus) return { ok: false, raison: refus || (r && r.raison) || 'ecriture' };
  return { ok: true };
}

// (14 déc., publier-article) SON « Annuler » : `cles` ('site:N°') ⇒ { ok } | { ok: false, raison: 'trop-tard' | 'session' | … }.
// Comparer-et-échanger : une lecture ratée n'écrit rien ; une tâche déjà prise par l'extension ⇒ « trop tard », rien n'est écrit.
export async function annulerFileAussi(M, cles) {
  if (M && typeof M.annulerFileAussi === 'function') return M.annulerFileAussi(cles);   // le banc (base inventée)
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return { ok: false, raison: 'session' };
  const { modifierLigneCas } = await import('../ligneCas.js');
  let refus = '';
  const r = await modifierLigneCas({ base: M.SUPABASE_URL, id: FA_ID, filtre: filtreDe(M), entetes: (x) => M.sbAuth(x), estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o),
    modifier: (actuel) => { const x = faAnnuler(actuel, cles, Date.now()); refus = x.ok ? '' : x.code; return x.ok ? { ...(actuel || {}), v: 1, jobs: x.jobs, at: Date.now() } : undefined; } });
  if (refus) return { ok: false, raison: refus };
  if (!r || !r.ok) return { ok: false, raison: (r && r.raison) || 'ecriture' };
  return { ok: true };
}

// (22 déc., publication-programmee) SES gestes sur des tâches PROGRAMMÉES encore en attente (src/serie/programme.js `reprogrammer`) :
// 'maintenant' (elle part dès que l'extension la voit) · 'continuer' (plage passée : la suite repart au même rythme).
// Comparer-et-échanger : une lecture ratée n'écrit rien ; une tâche déjà prise ⇒ « trop tard », rien n'est écrit.
export async function reprogrammerFileAussi(M, quoi, cles) {
  if (M && typeof M.reprogrammerFileAussi === 'function') return M.reprogrammerFileAussi(quoi, cles);   // le banc (base inventée)
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return { ok: false, raison: 'session' };
  const { modifierLigneCas } = await import('../ligneCas.js');
  const { reprogrammer } = await import('../serie/programme.js');
  let refus = '';
  const r = await modifierLigneCas({ base: M.SUPABASE_URL, id: FA_ID, filtre: filtreDe(M), entetes: (x) => M.sbAuth(x), estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o),
    modifier: (actuel) => { const x = reprogrammer(faLigne(actuel).jobs, quoi, cles, Date.now()); refus = x.ok ? '' : x.code; return x.ok ? { ...(actuel || {}), v: 1, jobs: x.jobs, at: Date.now() } : undefined; } });
  if (refus) return { ok: false, raison: refus };
  if (!r || !r.ok) return { ok: false, raison: (r && r.raison) || 'ecriture' };
  return { ok: true };
}

// (27 déc., publications) SON geste sur la liste « Publications en attente » (src/enAttente/publications.js `pbGeste`) : le compte,
// l'heure, l'ordre, pause, maintenant, retirer. ⇒ { ok, n, refuses } | { ok: false, raison }. Une tâche déjà partie n'est jamais touchée.
export async function gesteFileAussi(M, geste, cles, params = {}) {
  if (M && typeof M.gesteFileAussi === 'function') return M.gesteFileAussi(geste, cles, params);   // le banc (base inventée)
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return { ok: false, raison: 'session' };
  const { modifierLigneCas } = await import('../ligneCas.js');
  const { pbGeste } = await import('./publications.js');
  let x = null;
  const r = await modifierLigneCas({ base: M.SUPABASE_URL, id: FA_ID, filtre: filtreDe(M), entetes: (h) => M.sbAuth(h), estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o),
    modifier: (actuel) => { x = pbGeste(faLigne(actuel).jobs, geste, cles, params, Date.now()); return x.ok ? { ...(actuel || {}), v: 1, jobs: x.jobs, at: Date.now() } : undefined; } });
  if (x && !x.ok) return { ok: false, raison: x.code };
  if (!r || !r.ok) return { ok: false, raison: (r && r.raison) || 'ecriture' };
  return { ok: true, n: x.n, refuses: x.refuses };
}

// (15 déc., publier-prepare-robot) SON « Mettre en ligne » d'un brouillon rangé par la file (« Brouillon d'abord ») : l'heure de son
// toucher (`enLigne`) sur la tâche « brouillon » ; l'extension la met en ligne quand CE compte est ouvert dans un onglet vinted.fr
// (requêtes de la page, ses plafonds), « en ligne » seulement VU. Une tâche qui n'est plus « brouillon » ⇒ refus, rien n'est écrit.
export async function demanderEnLigneAussi(M, cle) {
  if (M && typeof M.demanderEnLigneAussi === 'function') return M.demanderEnLigneAussi(cle);   // le banc (base inventée)
  if (!M || !M.SUPABASE_URL || typeof M.sbAuth !== 'function' || !proprio(M)) return { ok: false, raison: 'session' };
  const { modifierLigneCas } = await import('../ligneCas.js');
  let refus = '';
  const r = await modifierLigneCas({ base: M.SUPABASE_URL, id: FA_ID, filtre: filtreDe(M), entetes: (x) => M.sbAuth(x), estampille: (o) => (typeof M.withOwner === 'function' ? M.withOwner(o) : o),
    modifier: (actuel) => { const L = faLigne(actuel); const j = L.jobs[String(cle)]; if (!j || j.etat !== 'brouillon') { refus = 'pas-brouillon'; return undefined; } refus = ''; L.jobs[String(cle)] = { ...j, enLigne: Date.now(), raison: '' }; return { ...(actuel || {}), v: 1, jobs: L.jobs, at: Date.now() }; } });
  if (refus) return { ok: false, raison: refus };
  if (!r || !r.ok) return { ok: false, raison: (r && r.raison) || 'ecriture' };
  return { ok: true };
}

// Les tâches, relues à l'ouverture, au retour sur l'onglet et quand l'extension dit qu'une tâche a bougé.
// undefined : en cours · null : pas su · { [cle]: tâche }.
export function useFileAussi(M) {
  const [taches, setTaches] = React.useState(undefined);
  // (15 déc., publier-prepare-robot) Ce que le panneau de l'extension a préparé sur une fiche est replié dans VRM au passage.
  const relire = React.useCallback(() => { replierModifsFiches(M).then((n) => (n === null ? 0 : reparerFichesSansCategorie(M))).catch(() => 0); lireFileAussi(M).then((t) => setTaches(t)); }, [M]);
  React.useEffect(() => {
    relire();
    const v = () => { if (document.visibilityState === 'visible') relire(); };
    const e = (ev) => { const x = ev && ev.detail; if (x && (x.quoi === 'aussifile' || x.quoi === 'fichemodif')) relire(); };
    document.addEventListener('visibilitychange', v); window.addEventListener('vrm:ext', e);
    return () => { document.removeEventListener('visibilitychange', v); window.removeEventListener('vrm:ext', e); };
  }, [relire]);
  const mettre = React.useCallback(async (demandes) => { const r = await mettreEnFileAussi(M, demandes); relire(); return r; }, [M, relire]);
  return { taches, relire, mettre };
}
