// ── LE DÉTOURAGE DANS « CRÉER UNE ANNONCE » (23 déc. 2026, lot article-pilote — Julien : « du détourage si jamais tu as envie, c'est
// une option ») ───────────────────────────────────────────────────────────────────────────────────────────────────────────────
// SON choix, photo par photo, dans CE navigateur (le détourage LOCAL du Studio, src/studioPhoto.js `detourerSurFond` — aucune clé,
// aucun service tiers, photo jamais envoyée) sur SON fond (le réglage du Studio, `vrm_studio_detourage`, sinon blanc). L'original
// reste TOUJOURS à côté : éteindre l'interrupteur remet les originaux, rien n'est effacé. Un échec rend { ok: false, raison }.
import { REGLAGE_DEFAUT, reglageNet, lireReglage } from '../studioDetourage.js';

export async function reglageDetourage(base) {
  try { const r = base ? await lireReglage(base) : null; return r || reglageNet(REGLAGE_DEFAUT); } catch (_) { return reglageNet(REGLAGE_DEFAUT); }
}

export async function detourerPhoto(img, reglage) {
  try { const { detourerSurFond } = await import('../studioPhoto.js'); return await detourerSurFond(img, reglage); } catch (_) { return { ok: false, raison: '' }; }
}
