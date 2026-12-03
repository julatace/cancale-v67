// ── src/natif/ressort.js — LE RESSORT du style île (3 déc. 2026, décision de Julien) ──────────────────────────────────
// Le mouvement de la maquette « île » : un ressort physique amorti (oscillateur, amortissement z, pulsation w) échantillonné
// en `linear()` CSS. Posé UNE fois au chargement sur la racine (`--n-ressort`, `--n-doux`, `--n-rd`) : jamais au changement
// d'onglet (aucune invalidation de style du document, banc natif-coque K8a). Un navigateur sans `linear()` garde le repli
// cubic-bezier de jetons.css ; « réduire les animations » : rien n'est posé (jetons.css met --n-rd à 1 ms).
export function ressort(z, w, n = 56) {
  const T = -Math.log(0.0015) / (z * w), wd = w * Math.sqrt(1 - z * z), p = [];
  for (let i = 0; i <= n; i++) {
    const t = T * i / n;
    p.push((1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z * w / wd) * Math.sin(wd * t))).toFixed(4));
  }
  p[n] = '1';
  return { e: `linear(${p.join(',')})`, d: T };
}

export function poserRessort() {
  try {
    if (typeof window === 'undefined' || !window.CSS || !CSS.supports('transition-timing-function', 'linear(0, 1)')) return false;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    const r = ressort(0.68, 15), d = ressort(0.95, 17), rs = document.documentElement.style;
    rs.setProperty('--n-ressort', r.e);
    rs.setProperty('--n-rd', r.d.toFixed(2) + 's');
    rs.setProperty('--n-doux', d.e);
    return true;
  } catch (_) { return false; }
}
poserRessort();
