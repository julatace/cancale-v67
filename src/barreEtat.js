// ── LA BARRE D'ÉTAT = LE FOND DE LA PAGE (12 déc. 2026, lot iphone) ─────────────────────────────────────────────────────
// La couleur de `theme-color` (barre d'état de l'iPhone, barre de Safari) était écrite en dur après le démarrage :
// `#18181B` au téléphone en sombre, alors que la page v4 est `#0B0B0D` (src/natif/v3.css `--n-v3-fond`) — une bande plus
// claire au-dessus du titre, à chaque ouverture (public/demarrage-theme.js posait pourtant `#0B0B0D` : la teinte changeait
// au montage). Ici : le fond PEINT de la coque (`.vrm-app-shell`, sinon `body`), lu au moment de poser ; une page
// transparente ou illisible ⇒ les valeurs de la v4 (téléphone et ordinateur : #0B0B0D la nuit ; le jour #F2F2F4 / #F2F2F7).
import { MQ_TELEPHONE } from './coque.js';   // (17 déc., tablette) la même règle « téléphone » que la coque
export const FOND_V4 = Object.freeze({ telNuit: '#0B0B0D', telJour: '#F2F2F4', ordiNuit: '#0B0B0D', ordiJour: '#F2F2F7' });

const hex2 = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
// « rgb(11, 11, 13) » / « rgba(11, 11, 13, 1) » ⇒ « #0B0B0D » ; transparent ou autre forme ⇒ null.
export function hexDeCouleur(c) {
  const m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(String(c || '').trim());
  if (!m) return null;
  if (m[4] != null) { const a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]); if (!(a >= 0.99)) return null; }
  return ('#' + hex2(+m[1]) + hex2(+m[2]) + hex2(+m[3])).toUpperCase();
}

export function couleurBarreEtat(sombre, doc = typeof document !== 'undefined' ? document : null, win = typeof window !== 'undefined' ? window : null) {
  let tel = false; try { tel = !!(win && win.matchMedia && win.matchMedia(MQ_TELEPHONE).matches); } catch (_) {}
  const defaut = tel ? (sombre ? FOND_V4.telNuit : FOND_V4.telJour) : (sombre ? FOND_V4.ordiNuit : FOND_V4.ordiJour);
  try {
    for (const el of [doc && doc.querySelector('.vrm-app-shell'), doc && doc.body]) {
      if (!el || !win || !win.getComputedStyle) continue;
      const h = hexDeCouleur(win.getComputedStyle(el).backgroundColor);
      if (h) return h;
    }
  } catch (_) {}
  return defaut;
}
