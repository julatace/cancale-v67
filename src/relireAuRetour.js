// RELIRE AU RETOUR (28 déc., audit 5.818) — `surRetour(f)` : f est appelée au retour sur l'onglet (`focus`, page redevenue
// visible) et au signal de l'extension (`vrm:ext`) ; une rafale = UN appel, jamais plus d'un toutes les 3 s. Rend l'arrêt.
export function surRetour(f, { attente = 300, ecart = 3000 } = {}) {
  let t = null, dernier = 0;
  const demander = () => {
    if (document.visibilityState === 'hidden' || t) return;
    t = setTimeout(() => { t = null; dernier = Date.now(); f(); }, Math.max(attente, dernier + ecart - Date.now()));
  };
  window.addEventListener('focus', demander); window.addEventListener('vrm:ext', demander); document.addEventListener('visibilitychange', demander);
  return () => { if (t) clearTimeout(t); window.removeEventListener('focus', demander); window.removeEventListener('vrm:ext', demander); document.removeEventListener('visibilitychange', demander); };
}
