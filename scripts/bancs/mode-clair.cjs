require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LE MODE CLAIR, ÉCRAN PAR ÉCRAN (12 déc., lot « mode-clair »). Le sombre est l'apparence par défaut et toute la v4 a été
//  relue en sombre ; « Clair » est au choix dans Apparence et des clients l'utiliseront. Ce banc rend CHAQUE écran, chaque
//  panneau de Paramètres, les feuilles (Plus, loupe, cloche), l'accueil public et la connexion, l'écran de panne, en CLAIR
//  CHOISI, à 390 tactile et à 1512, et MESURE sur l'app rendue (jamais un libellé) :
//    T  chaque texte visible tient 4,5:1 contre ce qu'il y a derrière lui (3:1 au-dessus de 24 px ou 18,66 px gras) — le fond
//       est recomposé couche par couche (pile au point du texte, transparences, opacités des parents) ;
//    I  chaque icône au trait (svg ≥ 12 px, hors logos de marque, hors photo) tient 3:1 contre son fond (WCAG 1.4.11) ;
//    N  aucun bloc NOIR VIDE ne fuit du sombre dans le clair : une surface opaque quasi noire (luminance < 0,05), ≥ 300 px²,
//       sans texte, sans icône, sans image (une barre, une île, une pastille vide) ;
//    F  (1512) chaque élément atteint au clavier (Tab) montre un anneau de focus qui tient 3:1 contre le fond ;
//    E  rien ne déborde, aucune erreur d'app.
//  `BANC_DIST=<dist d'avant>` juge un autre build (rouge attendu sur le code d'avant). `SHOTS=…` les captures (une par écran).
//  `ECRANS=a,b` (noms ci-dessous, préfixe accepté), `LARGEURS=390`, `DSF=2` (captures à montrer), `SOMBRE=1` (même mesure en
//  sombre, pour comparer — le contrat de ce banc est le clair).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-mode-clair');
fs.mkdirSync(SHOTS, { recursive: true });
const SOMBRE = process.env.SOMBRE === '1';
const DSF = Number(process.env.DSF || 1);
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);
const VOULUS = String(process.env.ECRANS || '').split(',').filter(Boolean);
let ok = 0, ko = 0; const rouges = [];
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; rouges.push(m); console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1200) : '')); } return c; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// Ouvrir une feuille : un clic sur le premier élément visible qui répond au sélecteur.
const clic = (sel) => async (pg) => { const l = pg.locator(sel).first(); if (await l.count()) { await l.click({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(1200); return true; } return false; };
const ECRANS = (tel) => [
  { nom: 'journee', url: '/?tab=journee' },
  ...(tel ? [{ nom: 'menu', url: '/?tab=journee', prep: clic('[data-v4-grille-menu]') }] : []),
  { nom: 'loupe', url: '/?tab=journee', prep: clic('[data-n-tete-loupe]:visible'), facultatif: true },
  { nom: 'cloche', url: '/?tab=journee', prep: clic('[data-tete-cloche]:visible, [data-centre-cloche]:visible'), facultatif: true },
  { nom: 'messages-coque', url: '/?tab=journee', prep: clic('[data-n-coque-messages]:visible'), facultatif: true },
  ...['vinted', 'leboncoin', 'ebay', 'vestiaire'].map((s) => ({ nom: 'annonces.' + s, url: '/?tab=annonces&site=' + s })),
  { nom: 'fiche-annonce', url: '/?tab=annonces&site=vinted', prep: clic('.n-ar-corps:visible') },
  { nom: 'republier', url: '/?tab=republier' },
  ...['toutes', 'vinted', 'leboncoin', 'ebay', 'vestiaire'].map((s) => ({ nom: 'ventes.' + s, url: '/?tab=ventes&site=' + s })),
  { nom: 'fiche-vente', url: '/?tab=ventes', prep: clic('.n-v3-ligne-corps:visible, .n-vt-rang:visible') },
  { nom: 'impression', url: '/?tab=journee', prep: clic('[data-sj-imprimer]:visible, [data-impr-total]:visible') },
  { nom: 'ventes.ebay.offres', url: '/?tab=plat_ebay&section=offres' },
  ...['vinted', 'leboncoin', 'ebay', 'vestiaire'].map((s) => ({ nom: 'messages.' + s, url: '/?tab=messages&site=' + s })),
  { nom: 'favoris', url: '/?tab=messages&site=vinted&vue=favoris' },
  ...['vinted', 'leboncoin', 'ebay', 'vestiaire'].map((s) => ({ nom: 'achats.' + s, url: '/?tab=achats&site=' + s })),
  { nom: 'colis', url: '/?tab=cat_bord' },
  { nom: 'stock', url: '/?tab=garage' },
  { nom: 'statistiques', url: '/?tab=dashboard' },
  { nom: 'argent', url: '/?tab=compta' },
  { nom: 'argent.factures', url: '/?tab=compta&section=factures' },
  { nom: 'communaute', url: '/?tab=communaute' },
  { nom: 'comptes', url: '/?tab=vintedaccounts' },
  { nom: 'emails', url: '/?tab=emails' },
  { nom: 'automatismes', url: '/?tab=automatisations' },
  { nom: 'extension', url: '/?tab=extension' },
  { nom: 'parametres', url: '/?tab=settings', panneaux: true },
  { nom: 'accueil-public', url: '/', sansSession: true },
  { nom: 'connexion', url: '/?connexion', sansSession: true },
  { nom: 'panne', url: '/?tab=journee', panne: true },
];

const MESURE = ([clavier]) => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const sur = (h, f) => ({ r: h.r * h.a + f.r * (1 - h.a), g: h.g * h.a + f.g * (1 - h.a), b: h.b * h.a + f.b * (1 - h.a), a: 1 });
  const lum = (c) => { const t = [c.r, c.g, c.b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2]; };
  const rapport = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const arrets = (img) => (img.match(/rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}\b/g) || []).map((x) => { if (x[0] === '#') { const h = x.length === 4 ? x.slice(1).split('').map((c) => c + c).join('') : x.slice(1, 7); return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 }; } return parse(x); }).filter(Boolean);
  const racine = parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  const aImage = (x) => x.tagName === 'IMG' || x.tagName === 'VIDEO' || x.tagName === 'CANVAS' || (getComputedStyle(x).backgroundImage || '').includes('url(');
  // (21 déc.) Une DIODE (`radial-gradient(circle at Xpx Y%, encre 0 3px, transparent 3.6px)`, la famille « tuile + diode ») ne peint
  // qu'un disque de quelques px : elle n'est le fond du point mesuré que si le point tombe DANS ce disque. Tout autre dégradé
  // reste jugé comme avant (le pire arrêt).
  const horsDuPoint = (x, img, X, Y) => {
    const P = '(-?[\\d.]+px|-?[\\d.]+%|calc\\(100% - [\\d.]+px\\)|calc\\(-[\\d.]+px \\+ 100%\\))';   // Chrome écrit « calc(-6px + 100%) »
    const m = new RegExp('^radial-gradient\\(circle at ' + P + ' ' + P + ',[^]*?(?:rgba?\\([^)]*\\)|transparent) ([\\d.]+)px\\)$').exec(img.trim());
    if (!m || /,\s*(?:radial|linear|conic)-gradient/.test(img)) return false;
    const R = parseFloat(m[3]); if (!(R > 0 && R <= 8)) return false;
    const r0 = x.getBoundingClientRect(), k = getComputedStyle(x), bl = parseFloat(k.borderLeftWidth) || 0, bt = parseFloat(k.borderTopWidth) || 0;
    const w = r0.width - bl - (parseFloat(k.borderRightWidth) || 0), h = r0.height - bt - (parseFloat(k.borderBottomWidth) || 0);
    const pos = (t, L) => (/^calc/.test(t) ? L - Math.abs(parseFloat(/-?([\d.]+)px/.exec(t)[1])) : /%$/.test(t) ? L * parseFloat(t) / 100 : parseFloat(t));
    return Math.hypot(X - (r0.left + bl + pos(m[1], w)), Y - (r0.top + bt + pos(m[2], h))) > R + 1;
  };
  // Le fond RÉEL sous un point de l'élément ; `null` si une photo est derrière (on ne juge pas un texte posé sur une photo).
  const fondDe = (el, clair, px, py) => {
    const r = el.getBoundingClientRect();
    const X = Math.min(innerWidth - 1, Math.max(0, px != null ? px : r.left + Math.min(r.width / 2, 12))), Y = Math.min(innerHeight - 1, Math.max(0, py != null ? py : r.top + r.height / 2));
    const pile = document.elementsFromPoint(X, Y);
    let i0 = pile.indexOf(el); const chaine = []; if (i0 < 0) { for (let y = el; y && y.nodeType === 1; y = y.parentElement) chaine.push(y); }
    const suite = i0 < 0 ? chaine : pile.slice(i0);
    const couches = []; let x = null;
    for (let i = 0; i < suite.length; i++) { x = suite[i]; if (x !== el && aImage(x)) return null; const cs = getComputedStyle(x); const img = cs.backgroundImage;
      if (img && img !== 'none' && /gradient/.test(img) && !horsDuPoint(x, img, X, Y)) { const a = arrets(img).filter((c) => c.a > 0.5); if (a.length) { const pire = a.sort((p, q) => (clair ? lum(q) - lum(p) : lum(p) - lum(q)))[0]; couches.push({ ...pire, a: 1 }); break; } }
      const c = parse(cs.backgroundColor); if (c && c.a > 0) { couches.push(c); if (c.a >= 0.999) break; }
      x = null; }
    let f = x ? null : { ...racine, a: 1 };
    if (!f) f = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = couches.length - 1; i >= 0; i--) f = couches[i].a >= 0.999 ? couches[i] : sur(couches[i], f);
    return f;
  };
  const opacite = (el) => { let o = 1, x = el; while (x && x.nodeType === 1) { o *= Number(getComputedStyle(x).opacity); x = x.parentElement; } return o; };
  const CACHE = '[aria-hidden="true"], [hidden], [inert], .vrm-sensible-cache, .n-lu-seul, .vrm-sr-seul, .n-tt-sr, .sr-only, .visually-hidden';
  const vu = (el) => { const r = el.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false; const cs = getComputedStyle(el); if (/inset\(50%\)|rect\(0/.test(cs.clipPath + ' ' + cs.clip)) return false;
    if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
    if (cs.visibility === 'hidden') return false; if (el.closest(CACHE)) return false;
    // Masqué par un parent qui rogne (overflow) : le centre doit être dans la pile au point.
    return true; };
  const CACHE2 = '[hidden], [inert], .vrm-sensible-cache, .n-lu-seul, .vrm-sr-seul, .n-tt-sr, .sr-only, .visually-hidden';
  const vu2 = (el) => { const r = el.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false; if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return false;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none') return false; if (el.closest(CACHE2)) return false;
    // Recouvert (une feuille, un voile) : le centre doit tomber sur l'élément ou un de ses descendants.
    const h = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), Math.min(innerHeight - 1, Math.max(0, r.top + r.height / 2)));
    return !!h && (h === el || el.contains(h) || h.contains(el)); };
  // Le contenu d'un <details> fermé n'est pas affiché (Chrome lui garde une boîte) : seul son <summary> se voit.
  const replie = (el) => { const d = el.closest('details:not([open])'); return !!d && !(el.closest('summary') && el.closest('summary').parentElement === d); };
  const nom = (el) => (el.getAttribute('aria-label') || el.textContent || el.className || el.tagName).toString().replace(/\s+/g, ' ').trim().slice(0, 40);
  const ou = (el) => { const cl = (el.className && el.className.baseVal != null ? el.className.baseVal : el.className) || ''; return el.tagName.toLowerCase() + (cl ? '.' + String(cl).trim().split(/\s+/).slice(0, 2).join('.') : ''); };

  // ── T : les textes ──
  const T = [], vusT = new Set(); let nT = 0;
  for (const el of document.querySelectorAll('body *')) {
    if (!vu(el) || replie(el)) continue;
    const t = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim();
    // Une seule lettre compte aussi (les jours d'un graphique « L M M J », un compteur « 9 ») ; un chevron « › » est jugé comme icône (3:1).
    if (!t || !/[\p{L}\p{N}›‹→←]/u.test(t)) continue;
    const glyphe = /^[›‹→←]$/u.test(t);
    if (el.closest('input, textarea, select, svg, [disabled], [aria-disabled="true"], .n-ile-zone')) continue;
    const cs = getComputedStyle(el); const fc = parse(cs.color); if (!fc) continue;
    const o = opacite(el); if (o < 0.05) continue;
    const clair = lum(fc) > 0.4;
    const f = fondDe(el, clair); if (!f) continue;
    const c = sur({ ...fc, a: fc.a * o }, f);
    const taille = parseFloat(cs.fontSize), gras = Number(cs.fontWeight) >= 700;
    if (taille < 6) continue;
    const seuil = glyphe || taille >= 24 || (taille >= 18.66 && gras) ? 3 : 4.5;
    const k = rapport(c, f); nT++;
    if (k < seuil - 0.005) { const cle = t.slice(0, 30); if (vusT.has(cle)) continue; vusT.add(cle); T.push(`« ${cle} » ${k.toFixed(2)}<${seuil} (${ou(el)})`); }
  }

  // ── T (suite) : le texte d'aide d'un champ vide (placeholder) — il dit quoi taper, il se lit (4,5:1). ──
  for (const el of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (!vu(el) || replie(el) || el.value || el.disabled) continue;
    const pc = parse(getComputedStyle(el, '::placeholder').color); if (!pc) continue;
    const f = fondDe(el, lum(pc) > 0.4, el.getBoundingClientRect().left + 30); if (!f) continue;
    const o = opacite(el) * (Number(getComputedStyle(el, '::placeholder').opacity) || 1);
    const k = rapport(sur({ ...pc, a: pc.a * o }, f), f); nT++;
    if (k < 4.495) { const cle = 'placeholder ' + el.placeholder.slice(0, 24); if (!vusT.has(cle)) { vusT.add(cle); T.push(`« ${cle} » ${k.toFixed(2)}<4.5 (${ou(el)})`); } }
  }

  // ── I : les icônes au trait ──
  const I = [], vusI = new Set(); let nI = 0;
  for (const s of document.querySelectorAll('svg')) {
    if (s.parentElement && s.parentElement.closest('svg')) continue;
    if (!vu2(s) || replie(s)) continue;
    const r = s.getBoundingClientRect(); if (r.width < 12 || r.height < 12 || r.width > 64 || r.height > 64) continue;
    if (s.closest('.n-ile-zone, [disabled], [aria-disabled="true"], .n-logo-site, [data-logo-site], [data-logo], .vrm-logo, [class*="logo" i], [class*="Logo"], [class*="courbe" i], [class*="graphe" i], [class*="sparkline" i], [class*="jauge" i], [class*="anneau" i], [class*="spinner" i], [class*="attente" i]')) continue;
    // La couleur du trait ou du remplissage effectivement peint (le premier tracé visible).
    const tr = [...s.querySelectorAll('path, circle, rect, line, polyline, polygon, ellipse')].find((p) => { const cs = getComputedStyle(p); return (cs.stroke !== 'none' && parseFloat(cs.strokeWidth) > 0) || (cs.fill !== 'none' && cs.fill !== 'rgba(0, 0, 0, 0)'); });
    if (!tr) continue;
    const ps = getComputedStyle(tr); const peint = parse(ps.stroke !== 'none' ? ps.stroke : ps.fill); if (!peint || peint.a < 0.05) continue;
    // Plusieurs couleurs (un logo, une pastille dessinée) : on ne juge que les icônes d'une seule couleur.
    const couleurs = new Set([...s.querySelectorAll('path, circle, rect, line, polyline, polygon, ellipse')].map((p) => { const c = getComputedStyle(p); return (c.stroke !== 'none' ? c.stroke : '') + '|' + (c.fill !== 'none' ? c.fill : ''); }));
    if (couleurs.size > 2) continue;
    const o = opacite(s) * (Number(ps.opacity) || 1) * (Number(ps.strokeOpacity || 1)); if (o < 0.05) continue;
    const f = fondDe(s, lum(peint) > 0.4, r.left + r.width / 2, r.top + r.height / 2); if (!f) continue;
    const c = sur({ ...peint, a: peint.a * o }, f);
    const k = rapport(c, f); nI++;
    if (k < 2.995) { const hote = s.closest('button, a, [role="button"], li, [class]') || s; const cle = ou(hote) + ' ' + nom(hote); if (vusI.has(cle)) continue; vusI.add(cle); I.push(`${cle} ${k.toFixed(2)}<3 [trait ${ps.stroke !== 'none' ? ps.stroke : ps.fill} sur rgb(${Math.round(f.r)},${Math.round(f.g)},${Math.round(f.b)}) @${Math.round(r.left)},${Math.round(r.top)}]`); }
  }

  // ── N : les blocs noirs vides ──
  const N = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!vu2(el) || replie(el)) continue;
    // L'île dynamique est une pilule gris foncé JOUR COMME NUIT (décision de Julien, src/natif/ile.css) : pas une fuite.
    if (el.closest('.n-ile-zone')) continue;
    const r = el.getBoundingClientRect(); if (r.width * r.height < 300) continue;
    const cs = getComputedStyle(el); const c = parse(cs.backgroundColor); if (!c || c.a < 0.85) continue;
    if (Number(opacite(el)) < 0.5) continue;
    if (lum(c) >= 0.05) continue;
    if (aImage(el) || el.querySelector('img, svg, video, canvas')) continue;
    // Un contrôle allumé (interrupteur, case) est à l'encre ; une barre de données aussi ; un rond qui porte son chiffre ou son
    // signe en ::before / ::after n'est pas vide.
    if (el.matches('input, progress, meter, [role="progressbar"], [role="img"] *, [class*="barre" i], [class*="seg" i], [class*="logo" i]')) continue;
    if (['::before', '::after'].some((p) => { const c = getComputedStyle(el, p).content; return c && c !== 'none' && c !== 'normal' && c !== '""'; })) continue;
    if ((el.innerText || '').trim()) continue;
    if (el.closest('[class*="photo" i], [class*="vignette" i], [class*="studio" i], [class*="camera" i]')) continue;
    // Une fuite du sombre, c'est du noir posé sur du CLAIR : sur une page sombre par choix (l'accueil public), rien à dire.
    const autour = el.parentElement ? fondDe(el.parentElement, false, r.left - 2 >= 0 ? r.left - 2 : r.right + 2, r.top + r.height / 2) : null;
    if (autour && lum(autour) < 0.4) continue;
    N.push(`${ou(el)} ${Math.round(r.width)}×${Math.round(r.height)} @${Math.round(r.left)},${Math.round(r.top)}`);
  }

  return { nT, T, nI, I, N, theme: document.documentElement.getAttribute('data-theme'), deborde: document.documentElement.scrollWidth - innerWidth };
};

// ── F : l'anneau de focus de l'élément actif (appelé après chaque Tab) ──
const FOCUS = () => {
  const parse = (c) => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const t = [c.r, c.g, c.b].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2]; };
  const rapport = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const el = document.activeElement; if (!el || el === document.body) return null;
  const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
  if (el.closest('[aria-hidden="true"], .vrm-sr-seul, .sr-only')) return null;
  const cs = getComputedStyle(el);
  // Le fond autour de l'élément : le premier ancêtre opaque.
  let f = null; for (let x = el.parentElement; x; x = x.parentElement) { const c = parse(getComputedStyle(x).backgroundColor); if (c && c.a > 0.9) { f = c; break; } }
  if (!f) f = parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  const nom = (el.getAttribute('aria-label') || el.innerText || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40);
  const cands = [];
  if (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 1) { const c = parse(cs.outlineColor); if (c && c.a > 0.3) cands.push(rapport(c, f)); }
  for (const m of (cs.boxShadow || '').matchAll(/rgba?\([^)]+\)[^,]*?(\d+(?:\.\d+)?)px\s*$/gm)) { /* forme rare */ }
  for (const part of (cs.boxShadow === 'none' ? [] : cs.boxShadow.split(/,(?![^(]*\))/))) { const c = parse(part); const px = (part.match(/(-?\d+(?:\.\d+)?)px/g) || []).map(parseFloat); const etal = px.length >= 4 ? px[3] : 0; if (c && c.a > 0.3 && etal >= 1) cands.push(rapport(c, f)); }
  const meilleur = cands.length ? Math.max(...cands) : 0;
  return { nom, tag: el.tagName.toLowerCase(), k: meilleur };
};

async function ouvrirEcran(nav, W, E, b) {
  if (E.panne) process.env.BANC_PANNE = '1'; else delete process.env.BANC_PANNE;
  const o = await P.ouvrir(nav, { W, sombre: SOMBRE, b, url: E.url, sansSession: !!E.sansSession, dsf: DSF });
  return o;
}

async function juger(pg, nomE, W, erreurs) {
  await pg.waitForTimeout(400);
  // Le premier écran, puis on fait défiler le conteneur qui défile (jusqu'à 4 pas) : chaque partie de l'écran est jugée.
  const m = await pg.evaluate(MESURE, [false]);
  for (let pas = 0; pas < 4; pas++) {
    const bouge = await pg.evaluate(() => { const sc = [...document.querySelectorAll('[role="dialog"] *, .vrm-sheet *, main, .vrm-main, body')].find((e) => { const cs = getComputedStyle(e); return /(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 40 && e.getBoundingClientRect().height > 200; }) || document.scrollingElement;
      const avant = sc.scrollTop; sc.scrollTop = avant + sc.clientHeight * 0.8; return sc.scrollTop > avant + 10; });
    if (!bouge) break;
    await pg.waitForTimeout(500);
    const m2 = await pg.evaluate(MESURE, [false]);
    m.nT += m2.nT; m.nI += m2.nI;
    for (const k of ['T', 'I', 'N']) for (const x of m2[k]) if (!m[k].includes(x)) m[k].push(x);
    m.deborde = Math.max(m.deborde, m2.deborde);
  }
  await pg.evaluate(() => { for (const e of document.querySelectorAll('*')) if (e.scrollTop) e.scrollTop = 0; }).catch(() => {});
  const id = `${nomE} ${W}`;
  dit(SOMBRE ? m.theme === 'dark' : m.theme !== 'dark', `${id} : apparence ${SOMBRE ? 'sombre' : 'claire'} rendue`, m.theme);
  dit(m.T.length === 0, `T ${id} : chaque texte visible tient 4,5:1 (3:1 en grand) — ${m.nT} textes`, m.T.slice(0, 20));
  dit(m.I.length === 0, `I ${id} : chaque icône au trait tient 3:1 — ${m.nI} icônes`, m.I.slice(0, 20));
  dit(m.N.length === 0, `N ${id} : aucun bloc noir vide`, m.N.slice(0, 10));
  dit(m.deborde <= 1 && !erreurs.length, `E ${id} : rien ne déborde, aucune erreur d'app`, { deborde: m.deborde, erreurs });
  await pg.screenshot({ path: path.join(SHOTS, `${nomE}-${W}.png`) });
  if (W >= 1000) {
    const F = [], vus = new Set();
    await pg.mouse.click(2, 2).catch(() => {});
    for (let i = 0; i < 14; i++) {
      await pg.keyboard.press('Tab'); await pg.waitForTimeout(60);
      const f = await pg.evaluate(FOCUS).catch(() => null); if (!f) continue;
      const cle = f.tag + ' ' + f.nom; if (vus.has(cle)) continue; vus.add(cle);
      if (f.k < 2.995) F.push(`${cle} ${f.k.toFixed(2)}<3`);
    }
    dit(F.length === 0, `F ${id} : l'anneau de focus se voit (3:1) — ${vus.size} éléments au clavier`, F.slice(0, 12));
  }
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const E of ECRANS(W < 600)) {
      if (VOULUS.length && !VOULUS.some((v) => E.nom === v || E.nom.startsWith(v + '.') || (v.endsWith('.') && E.nom.startsWith(v)))) continue;
      console.log(`\n── ${E.nom} ${W}`);
      const b = base();
      const { ctx, pg, erreurs } = await ouvrirEcran(nav, W, E, b);
      try {
        if (!E.sansSession) await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
        await pg.waitForTimeout(4500);
        if (E.prep) { const fait = await E.prep(pg); if (!fait && E.facultatif) { console.log(`  ⚠️ ${E.nom} ${W} : pas de bouton pour l'ouvrir à cette largeur`); continue; }
          if (!fait) { dit(false, `${E.nom} ${W} : la feuille s'ouvre (sélecteur trouvé)`); continue; } }
        await juger(pg, E.nom, W, erreurs);
        if (E.panneaux) {
          const panneaux = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-sous-ouvrir]')].map((x) => x.getAttribute('data-sous-ouvrir')))]);
          for (const p of panneaux) {
            console.log(`\n── ${E.nom}.${p} ${W}`);
            const o2 = await ouvrirEcran(nav, W, E, b);
            try {
              await o2.pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await o2.pg.waitForTimeout(3500);
              await o2.pg.locator(`[data-sous-ouvrir="${p}"]`).first().click({ timeout: 4000 }).catch(() => {}); await o2.pg.waitForTimeout(1500);
              await juger(o2.pg, `${E.nom}.${p}`, W, o2.erreurs);
            } finally { await o2.ctx.close(); }
          }
        }
      } finally { await ctx.close(); }
      await attendre(50);
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} mode-clair : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  if (ko) { console.log('Rouges :'); for (const r of rouges) console.log('  · ' + r); }
  process.exit(ko ? 1 : 0);
})();
