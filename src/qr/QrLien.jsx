// ── LE QR CODE D'UN LIEN, DESSINÉ DANS LA PAGE (qrcode-generator, MIT, aucun service externe) ───────────────────────────
// Une seule pièce pour le Parrainage (src/parrainage/EcranParrainage.jsx) et le kit du créateur (src/affiliation/KitCreateur.jsx).
// `matriceQr(texte)` rend { n, d } (le chemin SVG des modules, 2 modules de marge) ; `pngQr(texte, px)` un PNG (Blob) dessiné
// sur un canvas local, pour l'imprimer ou le poster. Rien ne sort du navigateur.
import React from 'react';
import qrcode from 'qrcode-generator';

export function matriceQr(texte) {
  try {
    const q = qrcode(0, 'M'); q.addData(String(texte || '')); q.make();
    const n = q.getModuleCount(); const out = []; const noirs = [];
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) { out.push(`M${x + 2} ${y + 2}h1v1h-1z`); noirs.push([x, y]); }
    return { n, d: out.join(''), noirs };
  } catch (_) { return null; }
}

export function QrLien({ texte, taille = 208, className = 'vrm-pr-qr', label = '', attrs = { 'data-parrainage-qr': '' } }) {
  const cases = React.useMemo(() => matriceQr(texte), [texte]);
  if (!cases) return null;
  const c = cases.n + 4;
  return (
    <svg className={className} viewBox={`0 0 ${c} ${c}`} width={taille} height={taille} role="img" aria-label={label} {...attrs}>
      <rect width={c} height={c} fill="#fff"/><path d={cases.d} fill="#111"/>
    </svg>
  );
}

// Le même QR en PNG (Blob), `px` de côté (arrondi au module près). null si le navigateur ne sait pas.
export function pngQr(texte, px = 1024) {
  const m = matriceQr(texte);
  if (!m || typeof document === 'undefined') return Promise.resolve(null);
  const c = m.n + 4, k = Math.max(4, Math.floor(px / c));
  const cv = document.createElement('canvas'); cv.width = cv.height = c * k;
  const g = cv.getContext && cv.getContext('2d');
  if (!g) return Promise.resolve(null);
  g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#111';
  for (const [x, y] of m.noirs) g.fillRect((x + 2) * k, (y + 2) * k, k, k);
  return new Promise((ok) => { try { cv.toBlob((b) => ok(b || null), 'image/png'); } catch (_) { ok(null); } });
}
