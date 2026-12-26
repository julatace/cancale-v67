// ═══════════════════════════════════════════════════════════════════════════
// LA CAPTURE DE L'ÉCRAN POUR « ÉCRIRE À VRM » (23 déc., lancement)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : un bouton « Aide » sur chaque écran ; la demande part avec une capture, SUR SON ACCORD (case cochée par défaut,
// visible). Faite DANS LE NAVIGATEUR, sans bibliothèque ni service tiers : l'app (#root, sans les feuilles posées par-dessus,
// qui vivent dans des portails hors de #root) est recopiée dans un SVG <foreignObject> avec les feuilles de style de la page,
// dessinée sur un canvas, réduite en JPEG (≤ CAPTURE_MAX). Les images d'une autre origine sont remplacées par un aplat gris
// (elles ne se dessinent pas, et elles « saliraient » le canvas). Le mode stream (`masque`) s'applique au texte recopié.
// Rend une data URL, ou `null` quand le navigateur ne le permet pas (Safari refuse un canvas où a été dessiné un
// <foreignObject>) : la feuille le dit, rien ne part.
// ═══════════════════════════════════════════════════════════════════════════
import { CAPTURE_MAX, estCaptureValable } from './demandeAide.js';

const LARGEUR_MAX = 1100;

function cssDeLaPage() {
  let css = '';
  for (const f of Array.from(document.styleSheets || [])) {
    try { for (const r of Array.from(f.cssRules || [])) css += r.cssText + '\n'; } catch (_) { /* feuille d'une autre origine : ignorée */ }
  }
  return css;
}

function cloner(racine, masque) {
  const clone = racine.cloneNode(true);
  // Les champs : leur valeur tapée (un clone ne la porte pas).
  const src = racine.querySelectorAll('input, textarea, select'), dst = clone.querySelectorAll('input, textarea, select');
  src.forEach((e, i) => { const d = dst[i]; if (!d) return; if (e.type === 'password') { d.setAttribute('value', '••••'); return; } if (e.tagName === 'TEXTAREA') d.textContent = e.value; else d.setAttribute('value', e.value); });
  // Les canvas (Stock 3D, courbes) : leur image si elle se lit, sinon un aplat.
  const cs = racine.querySelectorAll('canvas'), cd = clone.querySelectorAll('canvas');
  cs.forEach((c, i) => { const d = cd[i]; if (!d) return; const img = document.createElement('img'); try { img.src = c.toDataURL('image/png'); } catch (_) { img.removeAttribute('src'); } img.style.cssText = `width:${c.clientWidth}px;height:${c.clientHeight}px;background:#888`; d.replaceWith(img); });
  clone.querySelectorAll('img').forEach((im) => {
    const s = im.getAttribute('src') || '';
    if (!/^data:image\//.test(s)) { const r = document.createElement('div'); r.style.cssText = `display:inline-block;width:${im.width || 40}px;height:${im.height || 40}px;background:#8888;border-radius:6px`; im.replaceWith(r); }
  });
  clone.querySelectorAll('script, iframe, video, audio, object, embed').forEach((e) => e.remove());
  if (typeof masque === 'function') {
    const w = document.createTreeWalker(clone, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) { try { n.nodeValue = String(masque(n.nodeValue)); } catch (_) {} }
  }
  return clone;
}

// `masque` : le masquage du mode stream (App.jsx `masquerPourEnvoi`), appliqué au texte de la capture.
export async function capturerEcran({ racine = (typeof document !== 'undefined' ? document.getElementById('root') : null), masque = null } = {}) {
  try {
    if (!racine || typeof XMLSerializer === 'undefined') return null;
    const l = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    const clone = cloner(racine, masque);
    const fond = getComputedStyle(document.body).backgroundColor || '#ffffff';
    const html = document.documentElement;
    const enveloppe = document.createElement('div');
    enveloppe.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    // Les drapeaux de la racine (thème, data-vrm-dN) : la page dessinée comme à l'écran.
    for (const a of Array.from(html.attributes)) if (/^(class|data-|style)/.test(a.name)) enveloppe.setAttribute(a.name, a.value);
    enveloppe.style.cssText += `;width:${l}px;height:${h}px;overflow:hidden;background:${fond};margin-top:${-window.scrollY}px`;
    const style = document.createElement('style'); style.textContent = cssDeLaPage();
    enveloppe.appendChild(style); enveloppe.appendChild(clone);
    const xml = new XMLSerializer().serializeToString(enveloppe);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${l}" height="${h}"><foreignObject x="0" y="0" width="100%" height="100%">${xml}</foreignObject></svg>`;
    const img = new Image();
    img.decoding = 'sync';
    await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    const k = Math.min(1, LARGEUR_MAX / l);
    const c = document.createElement('canvas');
    c.width = Math.round(l * k); c.height = Math.round(h * k);
    const g = c.getContext('2d');
    g.fillStyle = fond; g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.7, 0.55, 0.4, 0.3]) {
      const u = c.toDataURL('image/jpeg', q);   // Safari : SecurityError ⇒ null plus bas
      if (u.length <= CAPTURE_MAX && estCaptureValable(u)) return u;
    }
    return null;
  } catch (_) { return null; }
}
