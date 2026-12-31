// ── LES DÉFAUTS QU'UN ŒIL VOIT (27 déc. 2026, lot v18-iphone) ─────────────────────────────────────────────────────────────────
// Julien, sur son iPhone : des textes coupés, des pastilles posées sur d'autres, des trous, des titres en double, des boutons
// qui ne font rien. Ces deux fonctions s'exécutent DANS la page (`pg.evaluate`) et ne lisent que ce qui est peint :
//   · DEFAUTS()  : recouvrement de textes, texte ou pastille coupés, trou vertical, image vide, titre en double, séparateur orphelin ;
//   · BOUTONS()  : chaque bouton visible, et l'élément qu'on touche vraiment en son centre (recouvert ⇒ dit par quoi).
// Aucune règle métier ici, aucun texte réel gardé : l'appelant choisit ce qu'il écrit.
'use strict';
const DEFAUTS = (opt) => {
  const o = Object.assign({ trou: 48, haut: 0, bas: innerHeight }, opt || {});
  const out = [];
  const st = (e) => getComputedStyle(e);
  const nom = (e) => (e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').trim().split(/\s+/).slice(0, 2).join('.')).slice(0, 70);
  const cache = new Map();
  // (1er janv.) Le contenu d'un <details> FERMÉ n'est pas peint, mais WebKit lui rend encore des rectangles : « Pourquoi ? » replié passait pour un texte coupé.
  const replie = (e) => { const d = e.parentElement; return !!(d && d.tagName === 'DETAILS' && !d.open && e.tagName !== 'SUMMARY'); };
  const vu = (e) => { if (!e || e === document) return true; if (cache.has(e)) return cache.get(e); if (replie(e)) { cache.set(e, false); return false; } const s = st(e); const v = s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.05 && !(e.getAttribute && e.getAttribute('aria-hidden') === 'true' && s.pointerEvents === 'none' && Number(s.opacity) < 0.05) && vu(e.parentElement); cache.set(e, v); return v; };
  // Le rectangle réellement peint : coupé par chaque ancêtre qui cache ce qui dépasse. `par` : celui qui coupe SANS défiler.
  const coupe = (e, r) => { let { left, top, right, bottom } = r, par = null, defile = false; let fixe = st(e).position === 'fixed';
    for (let p = e.parentElement; p && p !== document.documentElement && !fixe; p = p.parentElement) { const s = st(p); if (s.display === 'contents' || s.display === 'inline') continue; fixe = s.position === 'fixed';
      if (s.clip !== 'auto' || (s.clipPath !== 'none' && /inset\((50|100)%/.test(s.clipPath))) return null;
      const hx = s.overflowX !== 'visible', hy = s.overflowY !== 'visible'; if (!hx && !hy) continue; const b = p.getBoundingClientRect();
      const roule = /auto|scroll/.test(s.overflowX + s.overflowY);
      if ((hx && (left < b.left - 2 || right > b.right + 2)) || (hy && (top < b.top - 2 || bottom > b.bottom + 2))) { if (roule) defile = true; else if (!par && !defile) par = p; }
      if (hx) { left = Math.max(left, b.left); right = Math.min(right, b.right); } if (hy) { top = Math.max(top, b.top); bottom = Math.min(bottom, b.bottom); } }
    if (right - left < 1 || bottom - top < 1) return { rien: true, par }; return { left, top, right, bottom, par, defile }; };
  const T = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, t = n.textContent.replace(/\s+/g, ' ').trim(); if (!t) continue; const e = n.parentElement; if (!e || /^(SCRIPT|STYLE|NOSCRIPT|OPTION|TITLE)$/.test(e.tagName) || !vu(e)) continue;
    const s = st(e), b = e.getBoundingClientRect(); if ((b.width <= 2 || b.height <= 2) && s.display !== 'inline' && s.display !== 'contents') continue; const g = document.createRange(); g.selectNodeContents(n);
    for (const r of g.getClientRects()) { if (r.width < 2 || r.height < 4 || r.bottom <= o.haut || r.top >= o.bas || r.right <= 0 || r.left >= innerWidth) continue; const c = coupe(e, r); if (!c) continue; T.push({ e, t, r, c }); } }
  // 1. Un texte coupé par une boîte qui ne défile pas, sans points de suspension.
  for (const x of T) { const p = x.c.par; if (!p) continue; const points = (q) => { const s = st(q); return s.textOverflow === 'ellipsis' || (s.webkitLineClamp && s.webkitLineClamp !== 'none'); };
    let q = x.e, ok = false; for (let k = 0; q && k < 5; k++, q = q.parentElement) if (points(q)) ok = true; if (ok) continue;
    const b = p.getBoundingClientRect(); if (b.width <= 2 || b.height <= 2 || st(p).position === 'fixed') continue; const lib = x.r.height * 0.18;   // l'interligne n'est pas de l'encre
    const v = Math.max(b.top - x.r.top, x.r.bottom - b.bottom), h = Math.max(b.left - x.r.left, x.r.right - b.right); if (v > lib + 1 || h > 3) out.push({ quoi: 'texte-coupe', ou: nom(x.e), par: nom(p), t: x.t.slice(0, 40), y: Math.round(x.r.top), px: Math.round(Math.max(v, h)) }); }
  // 2. Deux textes peints l'un sur l'autre (sans surface opaque entre les deux).
  const opaque = (e) => { const m = /rgba?\(([^)]+)\)/.exec(st(e).backgroundColor); if (!m) return st(e).backgroundImage !== 'none'; const a = m[1].split(',').map(Number); return (a.length < 4 ? 1 : a[3]) > 0.85 || st(e).backgroundImage !== 'none'; };
  const V = T.filter((x) => !x.c.rien).slice(0, 900);
  for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const a = V[i], b = V[j]; if (a.e === b.e) continue; const l = Math.max(a.c.left, b.c.left), r = Math.min(a.c.right, b.c.right), t = Math.max(a.c.top, b.c.top), d = Math.min(a.c.bottom, b.c.bottom); if (r - l < 4 || d - t < 6) continue;
    const pile = document.elementsFromPoint((l + r) / 2, (t + d) / 2), ia = pile.findIndex((e) => e === a.e || a.e.contains(e)), ib = pile.findIndex((e) => e === b.e || b.e.contains(e)); if (ia < 0 || ib < 0) continue;
    const [h, z] = ia < ib ? [ia, ib] : [ib, ia]; if (pile.slice(h, z).some(opaque)) continue; out.push({ quoi: 'textes-superposes', ou: nom(a.e), par: nom(b.e), t: a.t.slice(0, 25) + ' × ' + b.t.slice(0, 25), y: Math.round(t) }); }
  // 3. Une image, une icône ou une pastille coupée par sa boîte ; une image vide.
  const IM = [...document.querySelectorAll('img, svg, [data-logo-site], .n-v4-vig')].filter((e) => vu(e) && !(e.parentElement && e.parentElement.closest('svg')));
  const C = [];
  // Une icône se juge sur son DESSIN : le blanc autour du trait (4 px d'une flèche, souvent) peut sortir de la boîte, rien ne manque.
  const dessin = (e) => { const b = e.getBoundingClientRect(); if (e.tagName !== 'svg') return b; const L = [...e.querySelectorAll('path,line,polyline,polygon,circle,rect,ellipse,use,text')].map((x) => x.getBoundingClientRect()).filter((x) => x.width + x.height > 0); if (!L.length) return b;
    const q = Math.max(b.left, Math.min(...L.map((x) => x.left)) - 1), h = Math.max(b.top, Math.min(...L.map((x) => x.top)) - 1), d = Math.min(b.right, Math.max(...L.map((x) => x.right)) + 1), f = Math.min(b.bottom, Math.max(...L.map((x) => x.bottom)) + 1); return d - q > 2 && f - h > 2 ? new DOMRect(q, h, d - q, f - h) : b; };
  for (const e of IM) { const r = dessin(e); if (r.width < 6 || r.height < 6 || r.bottom <= o.haut || r.top >= o.bas || r.right <= 0 || r.left >= innerWidth) continue; const c = coupe(e, r); if (!c || c.rien) continue; C.push({ e, r: c });
    // Une photo qui REMPLIT sa case (recadrée exprès) n'est pas une pastille coupée.
    const cb = c.par ? c.par.getBoundingClientRect() : null, remplit = cb && r.left <= cb.left + 1 && r.right >= cb.right - 1 && r.top <= cb.top + 1 && r.bottom >= cb.bottom - 1;
    if (c.par && !remplit && !c.defile && r.width <= 48 && (r.height - (c.bottom - c.top) > 3 || r.width - (c.right - c.left) > 3)) out.push({ quoi: 'pastille-coupee', ou: nom(e), par: nom(c.par), y: Math.round(r.top), px: Math.round(Math.max(r.height - (c.bottom - c.top), r.width - (c.right - c.left))) });
    if (e.tagName === 'IMG' && e.complete && !e.naturalWidth) out.push({ quoi: 'image-vide', ou: nom(e), par: nom(e.parentElement), y: Math.round(r.top) }); }
  for (const e of document.querySelectorAll('[data-vig-vide], .n-v4-vig-vide, .apt-photo-vide')) { const r = e.getBoundingClientRect(); if (vu(e) && r.width > 20 && r.bottom > o.haut && r.top < o.bas) out.push({ quoi: 'photo-absente', ou: nom(e), par: nom(e.parentElement), y: Math.round(r.top) }); }
  // 4. Un trou vertical : rien de peint (texte, image, champ, bouton) sur plus de `trou` px entre deux contenus de l'écran.
  const zone = document.querySelector(o.zone || '.vrm-main') || document.body, zr = zone.getBoundingClientRect();
  const L = [...V.filter((x) => zone.contains(x.e)).map((x) => [x.c.top, x.c.bottom]), ...C.filter((x) => zone.contains(x.e)).map((x) => [x.r.top, x.r.bottom]),
    ...[...zone.querySelectorAll('input, textarea, select, canvas, button, a.sb-touche, .n-os')].filter(vu).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 4 && r.height > 4).map((r) => [r.top, r.bottom])].filter(([a, b]) => b > Math.max(o.haut, zr.top) && a < o.bas).sort((a, b) => a[0] - b[0]);
  let fin = null; for (const [a, b] of L) { if (fin != null && a - fin > o.trou) out.push({ quoi: 'trou', y: Math.round(fin), px: Math.round(a - fin) }); fin = fin == null ? b : Math.max(fin, b); }
  // 5. Un titre écrit deux fois ; un séparateur sans rien devant lui (« Retours · Vinted   · 3 »).
  const H = new Map(); for (const e of document.querySelectorAll('h1,h2,h3,[role="heading"],.n-groupe-titre,.n-page-titre')) { if (!vu(e)) continue; const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 6 || r.bottom <= o.haut || r.top >= o.bas) continue; const c = coupe(e, r); if (!c || c.rien) continue; const t = (e.innerText || '').replace(/\s+/g, ' ').trim().toLowerCase(); if (t.length < 3) continue; const deja = H.get(t); if (deja && !deja.contains(e) && !e.contains(deja)) out.push({ quoi: 'titre-double', ou: nom(e), par: nom(deja), t: t.slice(0, 40), y: Math.round(r.top) }); else H.set(t, e); }
  for (const x of V) { if (!/^[·•|]/.test(x.t)) continue; const g = V.filter((y) => y !== x && Math.abs((y.c.top + y.c.bottom) / 2 - (x.c.top + x.c.bottom) / 2) < 6 && y.c.right <= x.c.left + 1).sort((a, b) => b.c.right - a.c.right)[0]; const e = g ? x.c.left - g.c.right : null; if (e == null || e > 9) out.push({ quoi: 'separateur-seul', ou: nom(x.e), t: x.t.slice(0, 20), y: Math.round(x.r.top), px: e == null ? -1 : Math.round(e) }); }
  return out;
};
const BOUTONS = (opt) => {
  const o = Object.assign({ haut: 0, bas: innerHeight }, opt || {}); const out = [];
  let k = 0;
  for (const e of document.querySelectorAll('button, a[href], [role="button"], [role="tab"], [role="radio"], [role="switch"], [role="menuitem"], summary, label:has(input[type="checkbox"])')) {
    const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.display === 'none' || s.pointerEvents === 'none' || Number(s.opacity) < 0.05) continue;
    const r = e.getBoundingClientRect(); if (r.width < 8 || r.height < 8) continue; const x = r.left + r.width / 2, y = r.top + r.height / 2; if (x < 0 || x > innerWidth || y < o.haut || y > o.bas) continue;
    let cache = false; for (let p = e.parentElement; p; p = p.parentElement) { const q = p.getBoundingClientRect(); if ((q.width <= 2 || q.height <= 2) && getComputedStyle(p).overflow === 'hidden') { cache = true; break; } } if (cache) continue;   // rangé dans un hôte d'un pixel : pas dessiné
    const t = document.elementFromPoint(x, y); const bon = !!t && (t === e || e.contains(t)); const dedans = !bon && t && t.contains(e);
    // Derrière une feuille ou une conversation ouverte : pas un défaut, il n'est pas à toucher.
    const devant = !bon && !dedans && t && t.closest('[aria-modal="true"], .vrm-chat-overlay, .n-poussee, .n-feuille'); if (devant && !devant.contains(e)) continue;
    const id = 'b' + (k++); e.setAttribute('data-banc-b', id);
    out.push({ id, x, y, w: Math.round(r.width), h: Math.round(r.height), t: ((e.innerText || '').trim() || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 40), cl: String(e.getAttribute('class') || '').slice(0, 60), eteint: e.disabled || e.getAttribute('aria-disabled') === 'true', actif: ['aria-selected', 'aria-pressed', 'aria-current', 'aria-checked'].some((a) => e.getAttribute(a) && e.getAttribute(a) !== 'false'), lien: e.tagName === 'A' ? e.getAttribute('href') : '',
      recouvert: bon || dedans ? '' : t ? (t.tagName.toLowerCase() + '.' + String(t.getAttribute('class') || '').split(/\s+/).slice(0, 2).join('.')).slice(0, 80) : 'rien' });
  }
  return out;
};
module.exports = { DEFAUTS, BOUTONS };
