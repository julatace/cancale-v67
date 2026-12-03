// Le DESIGN de l'app (data-design="v2"), pas le DOM d'échafaudage d'avant le 17 nov. (src/designV2/reglage.js).
if (!process.env.BANC_DESIGN_V2) process.env.BANC_DESIGN_V2 = 'defaut';
require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BORDS PROPRES (3 déc. 2026) — Julien, sur sa capture d'Achats (« Décembre 189 € Dépensé » : l'île noire commençait APRÈS le
//  texte, « Décembre » au-dessus du bord, « Dépensé » en dessous, le texte collé à x = 0, « Chiffres ▾ » sur le coin) :
//  « Fait attention aux bugs visuels comme ça ». Une garde AUTOMATIQUE sur chaque écran, 390 tactile et 1512, sombre et clair,
//  base INVENTÉE de design-passe. Mesures RENDUES (géométrie seulement, jamais un libellé) :
//    B1 TEXTE DANS SA SURFACE : chaque ligne de texte visible tient dans la surface visible qui la porte (le premier ancêtre qui a
//       un fond opaque et un rayon ≥ 12 : île, pilule, carte, tuile), à 1 px près, et à ≥ 6 px de ses bords gauche/droit et
//       ≥ 2 px de ses bords haut/bas (le « rembourrage » : un texte collé au bord d'une île est un défaut). La partie coupée
//       par un ancêtre qui rogne (`overflow`, points de suspension) est retirée avant de juger.
//    B2 AUCUN CHEVAUCHEMENT : deux éléments frères qui portent du texte ne se recouvrent pas (> 2 px dans les deux sens).
//    B3 GOUTTIÈRE (téléphone) : aucune surface de l'écran (île, pilule, carte) ne touche le bord de l'écran — ≥ 8 px de chaque
//       côté, sauf dans un ruban qui défile de côté (capture d'Achats du 3 déc. : la série, les sources, « Pour mieux acheter » à x = 0).
//    B4 RIEN SOUS LA BARRE : défilé jusqu'au bout, le dernier contenu finit AU-DESSUS de la barre d'onglets flottante (capture des
//       tuiles du 3 déc. : la dernière tuile rognée par la barre).
//  Les mesures rapportent les fautes avec leur chemin de classes, l'écran et la vue.
//  « Un banc ne meurt pas, il rapporte. » ECRANS=achats,… VUES=390-sombre,… pour un morceau.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-bords-propres');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TOUS = { journee: '/?tab=journee', annonces: '/?tab=annonces', ventes: '/?tab=ventes', achats: '/?tab=achats', argent: '/?tab=compta', messages: '/?tab=messages',
  stock: '/?tab=garage', emails: '/?tab=emails', reglages: '/?tab=settings', menu: '/?tab=menu', extension: '/?tab=extension', comptes: '/?tab=vintedaccounts', serveur: '/?tab=serveur',
  retraits: '/?tab=retraits', communaute: '/?tab=communaute', automatismes: '/?tab=automatisations', leboncoin: '/?tab=leboncoin' };
const ECRANS = liste('ECRANS', Object.keys(TOUS).join(','));
const VUES = liste('VUES', '390-sombre,390-clair,1512-sombre,1512-clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 1400) : '')); } return c; };

// Dans la page : les fautes B1 et B2.
const mesurer = () => {
  const vis = (e) => { if (!e || !e.getClientRects().length) return false; const cs = getComputedStyle(e); return cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05; };
  const alpha = (c) => { const v = String(c).match(/[\d.]+/g) || []; return v.length >= 4 ? Number(v[3]) : (v.length >= 3 ? 1 : 0); };
  const chemin = (e) => { const o = []; let x = e; for (let i = 0; x && i < 4 && x !== document.body; i++, x = x.parentElement) o.unshift((x.tagName || '').toLowerCase() + (x.classList.length ? '.' + [...x.classList].slice(0, 2).join('.') : '')); return o.join(' > '); };
  const surface = (e) => { const cs = getComputedStyle(e); if (cs.display === 'contents') return false; const r = e.getBoundingClientRect(); if (r.width < 60 || r.height < 28) return false;
    if (parseFloat(cs.borderTopLeftRadius) < 12 && parseFloat(cs.borderBottomRightRadius) < 12) return false;
    return alpha(cs.backgroundColor) >= 0.5 || /gradient/.test(cs.backgroundImage); };
  const rogne = (e) => { const cs = getComputedStyle(e); return cs.display !== 'contents' && /(hidden|clip|auto|scroll)/.test(cs.overflowX + cs.overflowY); };   // (3 déc. soir) display: contents n'a pas de boîte : il ne rogne rien
  const coupe = (a, b) => ({ l: Math.max(a.l, b.left), t: Math.max(a.t, b.top), r: Math.min(a.r, b.right), b: Math.min(a.b, b.bottom) });
  const racine = document.querySelector('.vrm-app-shell') || document.body;
  const b1 = [], b2 = [];
  const marche = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
  const vus = new Set();
  for (let n = marche.nextNode(); n; n = marche.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; if (!el || !vis(el)) continue;
    // Un `<details>` FERMÉ ne montre que son `<summary>` : le reste a encore des boîtes (Chrome) mais rien n'est peint.
    { let cache = false; for (let d = el.closest('details:not([open])'); d; d = d.parentElement && d.parentElement.closest('details:not([open])')) { const sm = d.querySelector(':scope > summary'); if (!sm || !sm.contains(el)) { cache = true; break; } } if (cache) continue; }
    if (el.closest('.vrm-sr-seul, .n-rp-lu, [aria-hidden="true"] .vrm-sr-seul, svg, script, style, noscript, [hidden], .n-sr')) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    let surf = null; const rogneurs = [];
    for (let a = el; a && a !== document.documentElement; a = a.parentElement) { if (surface(a)) { surf = a; break; } if (rogne(a)) rogneurs.push(a); }
    if (!surf) continue;
    const S = surf.getBoundingClientRect(), cs = getComputedStyle(surf);
    if (rogne(surf)) rogneurs.push(surf);
    for (const q of rg.getClientRects()) {
      if (q.width < 2 || q.height < 4) continue;
      let r = { l: q.left, t: q.top, r: q.right, b: q.bottom };
      for (const z of rogneurs) r = coupe(r, z.getBoundingClientRect());
      if (r.r - r.l < 2 || r.b - r.t < 2) continue;   // tout est rogné (défilement, points de suspension)
      const dx = 6, dy = 2;
      const faute = r.l < S.left + dx - 1 ? 'gauche' : r.r > S.right - dx + 1 ? 'droite' : r.t < S.top + dy - 1 ? 'haut' : r.b > S.bottom - dy + 1 ? 'bas' : '';
      if (faute) { const cle = chemin(el) + faute; if (vus.has(cle)) continue; vus.add(cle);
        b1.push({ bord: faute, texte: n.textContent.trim().slice(0, 30), ou: chemin(el), surface: chemin(surf), ecart: Math.round(faute === 'gauche' ? r.l - S.left : faute === 'droite' ? S.right - r.r : faute === 'haut' ? r.t - S.top : S.bottom - r.b), rayon: cs.borderTopLeftRadius }); }
      break;
    }
  }
  // B2 : frères porteurs de texte qui se recouvrent
  const porteurs = [...racine.querySelectorAll('*')].filter((e) => e.children.length < 40 && [...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && vis(e) && !e.closest('.vrm-sr-seul, .n-rp-lu, svg') && !(e.closest('details:not([open])') && !e.closest('summary')));
  const parParent = new Map();
  for (const e of porteurs) { const p = e.parentElement; if (!p) continue; if (!parParent.has(p)) parParent.set(p, []); parParent.get(p).push(e); }
  for (const [, fr] of parParent) {
    for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) {
      const a = fr[i].getBoundingClientRect(), b = fr[j].getBoundingClientRect();
      const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (ox > 2 && oy > 2) b2.push({ a: chemin(fr[i]) + ' « ' + fr[i].textContent.trim().slice(0, 20) + ' »', b: '« ' + fr[j].textContent.trim().slice(0, 20) + ' »', ox: Math.round(ox), oy: Math.round(oy) });
    }
  }
  return { b1, b2 };
};

// B3 : gouttière des surfaces au téléphone.
const mesurerGouttiere = () => {
  const vw = innerWidth, out = [];
  const alpha = (c) => { const v = String(c).match(/[\d.]+/g) || []; return v.length >= 4 ? Number(v[3]) : (v.length >= 3 ? 1 : 0); };
  for (const e of document.querySelectorAll('.vrm-main *')) {
    const cs = getComputedStyle(e); if (cs.display === 'contents' || cs.position === 'fixed') continue;
    if (!e.getClientRects().length || cs.visibility === 'hidden') continue;
    const r = e.getBoundingClientRect(); if (r.width < 60 || r.height < 28) continue;
    if (parseFloat(cs.borderTopLeftRadius) < 12 && parseFloat(cs.borderBottomRightRadius) < 12) continue;
    if (alpha(cs.backgroundColor) < 0.5 && !/gradient/.test(cs.backgroundImage)) continue;
    if (r.left >= 7.5 && r.right <= vw - 7.5) continue;
    let ruban = false; for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) { const c = getComputedStyle(a); if (/(auto|scroll)/.test(c.overflowX) && a.scrollWidth > a.clientWidth + 4) { ruban = true; break; } if (a.closest('.n-feuille') !== a.closest('.n-feuille')) break; }
    if (ruban || e.closest('.n-feuille, [role="dialog"]')) continue;
    out.push({ texte: e.textContent.trim().slice(0, 30), classe: (typeof e.className === 'string' ? e.className : '').slice(0, 60), g: Math.round(r.left), d: Math.round(vw - r.right) });
    if (out.length > 12) break;
  }
  return out;
};
// B4 : défilé jusqu'au bout, le dernier contenu au-dessus de la barre d'onglets.
const mesurerBas = async () => {
  const barre = document.querySelector('.n-onglets'); if (!barre || !barre.getClientRects().length) return { sans: true };
  const main = document.querySelector('.vrm-main'); if (!main) return { sans: true };
  // Une liste qui se charge en défilant grandit : on descend jusqu'à ce que la hauteur ne bouge plus (6 tours au plus).
  for (let i = 0, h = -1; i < 6; i++) {
    const hs = [document.scrollingElement.scrollHeight];
    window.scrollTo(0, 1e7);
    for (let a = main; a; a = a.parentElement) { const c = getComputedStyle(a); if (/(auto|scroll)/.test(c.overflowY) && a.scrollHeight > a.clientHeight + 4) { a.scrollTop = 1e7; hs.push(a.scrollHeight); } }
    const t = hs.join(','); if (t === h) break; h = t;
    await new Promise((r) => setTimeout(r, 500));
  }
  return null;
};
const mesurerBas2 = () => {
  const barre = document.querySelector('.n-onglets'); const main = document.querySelector('.vrm-main');
  const B = barre.getBoundingClientRect();
  // Le bas VISIBLE : le haut de la pilule (4 px d'air au-dessus de la barre) ou le bas de la zone qui défile, le plus haut des deux.
  const M = main.getBoundingClientRect(); const fin = Math.min(B.top + 4, M.bottom, innerHeight);
  // (3 déc. soir) Un ancêtre en `display: contents` n'a PAS de boîte : il ne rogne rien. Avant, `.vrm-ecran-vivant` et
  // `.vrm-ecrans-gardes` (contents, overflow-x: clip, rectangle 0 × 0) « rognaient » tout l'écran à rien et B4 ne pouvait
  // jamais rougir (prouvé : la barre remontée de 220 px sur le contenu restait verte). Et on rogne AXE PAR AXE.
  const RG = /(hidden|clip|auto|scroll)/;
  const boite = (e) => getComputedStyle(e).display !== 'contents';
  const rogneX = (e) => boite(e) && RG.test(getComputedStyle(e).overflowX), rogneY = (e) => boite(e) && RG.test(getComputedStyle(e).overflowY);
  let pire = null;
  for (const e of main.querySelectorAll('*')) {
    if (e.children.length) continue;   // les feuilles du DOM : texte, image, icône
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || Number(cs.opacity) < 0.05 || !e.getClientRects().length) continue;
    let fixe = false; for (let a = e; a && a !== main; a = a.parentElement) { const p = getComputedStyle(a).position; if (p === 'fixed' || p === 'sticky') { fixe = true; break; } } if (fixe) continue;
    if (e.closest('details:not([open])') && !e.closest('summary')) continue;
    const r0 = e.getBoundingClientRect(); let t = r0.top, b = r0.bottom, l = r0.left, rr = r0.right;
    for (let a = e.parentElement; a && a !== main; a = a.parentElement) { const x = rogneX(a), y = rogneY(a); if (!x && !y) continue; const z = a.getBoundingClientRect();
      if (y) { t = Math.max(t, z.top); b = Math.min(b, z.bottom); } if (x) { l = Math.max(l, z.left); rr = Math.min(rr, z.right); } }
    if (b - t < 2 || rr - l < 2) continue;   // tout est rogné (lecteur d'écran seul, points de suspension)
    if (b > fin + 1 && (!pire || b > pire.bas)) pire = { bas: Math.round(b), fin: Math.round(fin), texte: (e.textContent || e.tagName).trim().slice(0, 30), classe: (typeof e.className === 'string' ? e.className : '').slice(0, 50) };
  }
  return pire;
};

module.exports = { mesurer, mesurerGouttiere, mesurerBas, mesurerBas2 };   // (3 déc.) la même mesure pour le banc `sites-barre`
if (require.main === module) (async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const v of VUES) {
      const [W, th] = v.split('-');
      console.log(`\n── bords propres · ${v}`);
      for (const e of ECRANS) {
        const { ctx, pg, erreurs } = await ouvrir(nav, { W: Number(W), sombre: th === 'sombre', b: base(), url: TOUS[e] });
        await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(4000);
        // Une rangée hors de l'écran est « content-visibility: auto » : sa boîte est la taille réservée, pas la vraie. On mesure la
        // mise en page qu'il VERRA en défilant (toutes les rangées dessinées), pas l'estimation.
        await pg.addStyleTag({ content: '*{content-visibility:visible!important}' }).catch(() => {});
        if (process.env.BANC_CSS) await pg.addStyleTag({ content: process.env.BANC_CSS }).catch(() => {});   // mutation : prouver que la garde rougit
        await pg.waitForTimeout(300);
        const r = await pg.evaluate(mesurer).catch((x) => ({ b1: [{ erreur: String(x) }], b2: [] }));
        dit(!r.b1.length, `B1 ${e} ${v} : tout texte dans sa surface, avec son rembourrage (${r.b1.length} faute(s))`, r.b1.slice(0, 8));
        dit(!r.b2.length, `B2 ${e} ${v} : aucun texte sur un frère (${r.b2.length} faute(s))`, r.b2.slice(0, 8));
        let b3 = [], b4 = null;
        if (Number(W) < 600) {
          b3 = await pg.evaluate(mesurerGouttiere).catch((x) => [{ erreur: String(x) }]);
          dit(!b3.length, `B3 ${e} ${v} : chaque surface à ≥ 8 px des bords de l'écran (${b3.length} faute(s))`, b3.slice(0, 6));
          const sans = await pg.evaluate(mesurerBas).catch(() => ({ sans: true }));
          if (!sans) { await pg.waitForTimeout(700); b4 = await pg.evaluate(mesurerBas2).catch((x) => ({ erreur: String(x) }));
            dit(!b4, `B4 ${e} ${v} : défilé au bout, rien sous la barre d'onglets`, b4); }
        }
        if (r.b1.length || r.b2.length || b3.length || b4) await pg.screenshot({ path: path.join(SHOTS, `${e}-${v}.png`) }).catch(() => {});
        void erreurs;
        await ctx.close();
      }
    }
  } catch (x) { dit(false, 'le banc a rencontré une erreur', String(x && x.stack || x)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
