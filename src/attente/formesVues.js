// ── src/attente/formesVues.js — OÙ LA LISTE COMMENÇAIT LA DERNIÈRE FOIS (26 déc. 2026, chargement à sa place) ─────────────────────
// Les boutons d'un écran sont toujours à la même place ; ses rangées, non : elles suivent SES données (un groupe « Avant demain », « Le
// plus pressé » en tête d'Achats…). L'appareil retient la place des premières rangées de l'écran posé — des NOMBRES de pixels, aucune
// donnée — et la forme d'attente de la prochaine ouverture (public/demarrage-titres.js `formes`) les met là. Rien noté ⇒ la place par défaut.
// Téléphone seulement, écran en haut, à sa forme finale (plus de squelette, plus de copie) ; stockage refusé ⇒ rien.
export const CLE_FORMES = 'vrm_formes_vues';
const RANGEES = {
  annonces: '.n-v4a-liste .n-ar-glisse', ventes: '.n-v3-liste > .n-vt-rang', achats: '.n-v3-liste > .n-v3-ligne', messages: '.vg-ms-liste .vg-fil',
};
export function lireFormeVue(tab) {
  const sel = RANGEES[tab]; if (!sel) return null;
  const main = document.querySelector('.vrm-main'), tete = document.querySelector('.vrm-main .n-barre-titre.n-v3-tete');
  if (!main || !tete || document.querySelector('[data-squelette],#vrm-demarrage,.vrm-attente-cache') || (window.scrollY || 0) > 0 || main.scrollTop > 0) return null;
  const rm = main.getBoundingClientRect(), k = main.offsetWidth ? rm.width / main.offsetWidth : 1;   // la densité choisie (zoom)
  const esp = main.querySelector('[data-esp-bandeau]');
  // Le haut du contenu : la tête (66) sous la tête de l'espace ; Messages a son grand titre dessous (69 de plus).
  const haut = (esp ? esp.getBoundingClientRect().bottom : tete.getBoundingClientRect().bottom - 66 * k) / k + 70 + (tab === 'messages' ? 69 : 0);
  const vus = (s) => [...main.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((r) => r.height > 4 && r.top < innerHeight - 40);
  const r = vus(sel).slice(0, 7).map((b) => [Math.round(b.top / k - haut), Math.round(b.height / k)]).filter(([y, h]) => y >= 0 && h > 20 && h < 600);
  if (!r.length) return null;
  const l = vus('.n-v4-lab').map((b) => Math.round(b.top / k - haut)).filter((y) => y >= 0).slice(0, 3);
  return { r, l };
}
export function noterFormeVue(tab, stockage = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  try {
    const v = lireFormeVue(tab); if (!v || !stockage) return false;
    const o = JSON.parse(stockage.getItem(CLE_FORMES) || 'null') || {};
    if (JSON.stringify(o[tab]) === JSON.stringify(v)) return false;
    stockage.setItem(CLE_FORMES, JSON.stringify({ ...o, [tab]: v })); return true;
  } catch (_) { return false; }
}
