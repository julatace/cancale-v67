// RELIRE AU RETOUR (28 déc., audit 5.818) — `surRetour(f)` : f est appelée au retour sur l'onglet (`focus`, page redevenue
// visible) et au signal de l'extension (`vrm:ext`) ; une rafale = UN appel, jamais plus d'un toutes les 3 s. Rend l'arrêt.
// (30 déc., revue onboarding) `ext` : 'tout' (chaque signal de l'extension, comme avant) · 'maj' (seulement une ligne rangée,
// `detail.type === 'maj'` — pas la progression d'une commande) · false (jamais : focus et retour sur l'onglet seulement).
export function surRetour(f, { attente = 300, ecart = 3000, ext = 'tout' } = {}) {
  let t = null, dernier = 0;
  const surExt = (e) => { if (ext === false) return; if (ext === 'maj' && !(e && e.detail && e.detail.type === 'maj')) return; demander(); };
  const demander = () => {
    if (document.visibilityState === 'hidden' || t) return;
    t = setTimeout(() => { t = null; dernier = Date.now(); f(); }, Math.max(attente, dernier + ecart - Date.now()));
  };
  window.addEventListener('focus', demander); window.addEventListener('vrm:ext', surExt); document.addEventListener('visibilitychange', demander);
  return () => { if (t) clearTimeout(t); window.removeEventListener('focus', demander); window.removeEventListener('vrm:ext', surExt); document.removeEventListener('visibilitychange', demander); };
}
