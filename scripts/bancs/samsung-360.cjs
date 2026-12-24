#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  Banc samsung-360 (24 déc., Julien le 23 déc. : « vérifie sur Samsung surtout »).
//
//  Jusqu'ici seuls eBay, la galerie et l'île avaient un banc à 360 × 780 (un Samsung Galaxy S24, le plus étroit
//  des téléphones courants). Celui-ci passe CHAQUE écran principal à 360 × 780 tactile (agent utilisateur Samsung
//  Internet, échelle 3), en clair et en sombre, sur la base INVENTÉE de design-passe (`_base-volume`, 3 comptes,
//  vignettes SVG), vrai `dist/`, garde réseau (rien ne sort) :
//    Aujourd'hui, Annonces, Ventes, Achats, Argent · Stock, Messages, Favoris, Colis · Paramètres, eBay, Connexion
//    (sans session, `/?connexion`), Offres (`/tarifs`, sans session).
//
//  Règles jugées sur l'app RENDUE (toutes bloquantes) :
//    D1 la page ne défile pas de côté : `scrollWidth > clientWidth` sur la racine, `body`, `.vrm-main` ;
//    D2 aucun élément visible ne sort de l'écran à droite ou à gauche (hors d'un conteneur qui défile de côté,
//       voulu : un carrousel ou une rangée de pilules) ;
//    D3 aucun texte coupé net : un texte dont la boîte (ou celle d'un parent qui rogne) est plus étroite que lui,
//       sans « … » (un `text-overflow: ellipsis` est un choix, il est relevé à part, jamais un défaut) ;
//    C1 chaque cible au doigt (button, [role=button|tab|switch|menuitem], summary, select, a.vrm-b) fait ≥ 44 px
//       de haut (la règle de design-passe, src/CLAUDE.md « On ne livre pas si ») ;
//    R1 deux cibles ou deux textes ne se chevauchent pas (même couche : un élément fixe contre un élément qui
//       défile dessous n'est pas un chevauchement ; l'un dans l'autre non plus) ;
//    E  aucune erreur de page.
//
//  `ECRANS=journee,ventes` `THEMES=clair` pour un sous-ensemble ; `SHOTS=<dossier>` les captures (à REGARDER,
//  racine §6.2 ; `SUITE=2` ajoute la suite défilée) ; `BANC_DIST=…` pour juger un autre build (avant/après) ;
//  `DETAIL=n` le nombre de défauts listés par règle ; `ELLIPSES=1` liste aussi les « … » voulus ;
//  `MUTATION=debord|cible` réintroduit un défaut (preuve que le banc rougit, racine §6.1).
//        SHOTS=/tmp/s360 node scripts/bancs/samsung-360.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const P = require('./design-passe.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const THEMES = liste('THEMES', 'clair,sombre');
const VOULUS = liste('ECRANS', '');
const DETAIL = Number(process.env.DETAIL || 6);
const MUTATION = process.env.MUTATION || '';
const UA_SAMSUNG = 'Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36';
const CONTEXTE = { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2, userAgent: UA_SAMSUNG, isMobile: true, hasTouch: true };
const ECRANS = [
  ['journee', '/?tab=journee'], ['annonces', '/?tab=annonces'], ['ventes', '/?tab=ventes'], ['achats', '/?tab=achats'], ['argent', '/?tab=argent'],
  ['stock', '/?tab=garage'], ['messages', '/?tab=messages'], ['favoris', '/?tab=favoris'], ['colis', '/?tab=cat_bord'],
  ['parametres', '/?tab=settings'], ['ebay', '/?tab=plat_ebay'], ['connexion', '/?connexion', true], ['offres', '/tarifs', true],
];

// ── La mesure, DANS la page. ──
function mesurer() {
  const W = document.documentElement.clientWidth;
  const out = { page: [], hors: [], coupes: [], ellipses: [], cibles: [], chevauche: [], nCibles: 0, nTextes: 0 };
  const vis = (el) => {
    if (!el.isConnected) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    if (el.closest('[inert], .vrm-sr-only, .sr-only, [aria-hidden="true"]')) return false;
    const r = el.getBoundingClientRect();
    return r.width >= 2 && r.height >= 2;
  };
  const nom = (el) => {
    const c = typeof el.className === 'string' ? el.className.split(/\s+/).filter(Boolean).slice(0, 2).join('.') : '';
    const d = [...el.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 1).map((a) => `[${a.name}]`).join('');
    const t = (el.innerText || el.getAttribute('aria-label') || el.value || '').trim().replace(/\s+/g, ' ').slice(0, 34);
    return `${el.tagName.toLowerCase()}${c ? '.' + c : ''}${d} « ${t} »`;
  };
  // D1 — la page ne défile pas de côté
  for (const [q, el] of [['html', document.scrollingElement], ['body', document.body], ['.vrm-main', document.querySelector('.vrm-main')]]) {
    if (el && el.scrollWidth > el.clientWidth + 1) out.page.push({ ou: q, de: el.scrollWidth - el.clientWidth });
  }
  const ox = (x) => getComputedStyle(x).overflowX;
  // un ancêtre qui défile de côté (voulu : carrousel, rangée de pilules)
  const defileCote = (el) => { for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) { const o = ox(x); if ((o === 'auto' || o === 'scroll') && x.scrollWidth > x.clientWidth + 1) return x; } return null; };
  // le plus proche ancêtre qui rogne (hidden / clip) ; un ancêtre qui défile arrête la recherche
  const rogneur = (el) => { for (let x = el.parentElement; x && x !== document.body; x = x.parentElement) { const o = ox(x); if (o === 'hidden' || o === 'clip') return x; if (o === 'auto' || o === 'scroll') return null; } return null; };
  const textes = (el) => [...el.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
  // les lignes de TEXTE d'un élément (ses nœuds de texte directs, pas ses enfants positionnés)
  const lignes = (el) => textes(el).flatMap((n) => { const g = document.createRange(); g.selectNodeContents(n); return [...g.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5); });
  const union = (rs) => rs.length ? rs.reduce((a, r) => ({ left: Math.min(a.left, r.left), right: Math.max(a.right, r.right), top: Math.min(a.top, r.top), bottom: Math.max(a.bottom, r.bottom) }), { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }) : null;
  const avecPoints = (el) => { for (let x = el; x && x !== document.body; x = x.parentElement) { if (getComputedStyle(x).textOverflow === 'ellipsis') return true; if (x !== el && ox(x) !== 'visible') break; } return false; };
  const feuilles = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg, script, style, noscript, template')) continue;
    const aTexte = textes(el).length > 0;
    if (!aTexte && !['BUTTON', 'IMG', 'INPUT', 'SELECT', 'TEXTAREA'].includes(el.tagName)) continue;
    if (!vis(el)) continue;
    const r = el.getBoundingClientRect();
    const sc = defileCote(el);
    // D2 — à cheval sur le bord de l'écran (un panneau ENTIER hors écran est un tiroir rangé, pas un débord)
    if (!sc && r.left < W && r.right > 0 && (r.right > W + 1 || r.left < -1)) {
      const rg = rogneur(el); const rr = rg && rg.getBoundingClientRect();
      if (!(rr && rr.right <= W + 1 && rr.left >= -1)) out.hors.push({ quoi: nom(el), g: Math.round(r.left), d: Math.round(r.right) });
    }
    if (!aTexte) continue;
    const ls = lignes(el); const t = union(ls);
    if (!t) continue;
    out.nTextes++; feuilles.push({ el, ls });
    if (sc) continue;
    // D3 — texte coupé net : par sa propre boîte qui rogne, ou par le parent qui rogne
    const boites = [];
    if (ox(el) !== 'visible' && getComputedStyle(el).display !== 'inline') boites.push([el, r]);
    const rg = rogneur(el); if (rg) boites.push([rg, rg.getBoundingClientRect()]);
    for (const [b, rb] of boites) {
      const de = Math.max(t.right - rb.right, rb.left - t.left);
      if (de <= 1.5) continue;
      if (avecPoints(el)) { out.ellipses.push({ quoi: nom(el), de: Math.round(de) }); break; }
      out.coupes.push({ quoi: nom(el), de: Math.round(de), par: b === el ? 'sa boîte' : nom(b).slice(0, 50) }); break;
    }
  }
  // C1 — cibles au doigt ≥ 44 px (la règle de design-passe)
  const SEL = 'button, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], summary, a.vrm-b, select';
  const cibles = [...document.querySelectorAll(SEL)].filter((el) => vis(el) && !el.closest('svg'));
  for (const el of cibles) {
    out.nCibles++;
    const r = el.getBoundingClientRect();
    if (r.height + 0.5 < 44) out.cibles.push({ h: Math.round(r.height * 10) / 10, w: Math.round(r.width), quoi: nom(el) });
  }
  // R1 — chevauchements, sur la même couche (fixe / collante ou le fil de la page)
  const couche = (el) => { for (let x = el; x && x !== document.body; x = x.parentElement) { const p = getComputedStyle(x).position; if (p === 'fixed' || p === 'sticky') return x; } return null; };
  const objets = [
    ...cibles.map((el) => ({ el, ls: [el.getBoundingClientRect()] })),
    ...feuilles.filter((f) => !f.el.closest(SEL)),
  ].map((o) => ({ ...o, c: couche(o.el) }));
  const recouvre = (a, b) => { for (const x of a) for (const y of b) { const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top); if (w > 3 && h > 3) return { x, y, w, h }; } return null; };
  for (let i = 0; i < objets.length; i++) for (let j = i + 1; j < objets.length; j++) {
    const a = objets[i], b = objets[j];
    if (a.c !== b.c || a.el.contains(b.el) || b.el.contains(a.el)) continue;
    const k = recouvre(a.ls, b.ls); if (!k) continue;
    // au milieu du recouvrement, celui qu'on voit : un tiers (voile, feuille) ⇒ ce n'est pas eux deux
    const cx = (Math.max(k.x.left, k.y.left) + Math.min(k.x.right, k.y.right)) / 2, cy = (Math.max(k.x.top, k.y.top) + Math.min(k.x.bottom, k.y.bottom)) / 2;
    if (cy >= 0 && cy <= innerHeight && cx >= 0 && cx <= W) { const h = document.elementFromPoint(cx, cy); if (h && !a.el.contains(h) && !b.el.contains(h) && !h.contains(a.el) && !h.contains(b.el)) continue; }
    out.chevauche.push({ a: nom(a.el), b: nom(b.el), x: Math.round(k.w), y: Math.round(k.h) });
  }
  return out;
}

const REGLES = [['page', 'D1 page de côté'], ['hors', 'D2 hors de l\u2019écran'], ['coupes', 'D3 texte coupé'], ['cibles', 'C1 cible < 44 px'], ['chevauche', 'R1 chevauchement']];
module.exports = { mesurer, ECRANS, CONTEXTE };

if (require.main === module) (async () => {
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  // `BANC_URL` (un serveur de développement, quand la compilation ne tient pas en mémoire) : attentes longues.
  const ATTENTE = process.env.BANC_URL ? 600000 : 30000;
  const nouveau = nav.newContext.bind(nav);
  nav.newContext = async (o) => { const c = await nouveau(o); c.setDefaultTimeout(ATTENTE); c.setDefaultNavigationTimeout(ATTENTE); return c; };
  let rouges = 0, verts = 0;
  const total = Object.fromEntries(REGLES.map(([k]) => [k, 0]));
  try {
    for (const theme of THEMES) for (const [nomE, url, sansSession] of ECRANS) {
      if (VOULUS.length && !VOULUS.includes(nomE)) continue;
      const suf = `${nomE}-360-${theme}`;
      let o;
      try {
        o = await P.ouvrir(nav, { W: 360, sombre: theme === 'sombre', b: P.base(), url, sansSession: !!sansSession, contexte: CONTEXTE });
        await o.pg.waitForSelector(sansSession ? '#root *' : '.vrm-main', { timeout: ATTENTE }).catch(() => {});
        await o.pg.waitForTimeout(process.env.BANC_URL ? 8000 : 2800);
        // Preuve par mutation (racine §6.1) : le défaut réintroduit, le banc doit rougir.
        //   MUTATION=debord ⇒ un titre qui ne passe plus à la ligne, 420 px (D1/D2/D3) ; MUTATION=cible ⇒ boutons à 30 px (C1).
        if (MUTATION === 'debord') await o.pg.addStyleTag({ content: ':is(.vrm-main, #root) :is(h1, h2) { white-space: nowrap !important; min-width: 420px !important; }' });
        if (MUTATION === 'cible') await o.pg.addStyleTag({ content: ':is(.vrm-main, #root) button { min-height: 0 !important; height: 30px !important; }' });
        if (MUTATION) await o.pg.waitForTimeout(300);
        await o.pg.screenshot({ path: path.join(P.SHOTS, suf + '.png') });
        for (let i = 1; i <= Number(process.env.SUITE || 0); i++) {
          const ok = await o.pg.evaluate((i) => {
            const c = [document.querySelector('.vrm-main'), document.scrollingElement].filter((x) => x && x.scrollHeight > x.clientHeight + 40)[0];
            if (!c) return false; const av = c.scrollTop; c.scrollTop = Math.round(c.clientHeight * 0.85) * i; return c.scrollTop !== av;
          }, i);
          if (!ok) break;
          await o.pg.waitForTimeout(400); await o.pg.screenshot({ path: path.join(P.SHOTS, `${suf}-suite${i}.png`) });
        }
        await o.pg.evaluate(() => { for (const c of [document.querySelector('.vrm-main'), document.scrollingElement]) if (c) c.scrollTop = 0; });
        const m = await o.pg.evaluate(mesurer);
        const rouge = REGLES.some(([k]) => m[k].length) || o.erreurs.length || m.nTextes < 5;
        console.log(`${rouge ? '✗' : '✓'} ${suf} (${m.nTextes} textes, ${m.nCibles} cibles) : ` + REGLES.map(([k]) => `${k} ${m[k].length}`).join(' · ') + ` · erreurs ${o.erreurs.length}` + (m.ellipses.length ? ` · (… voulus ${m.ellipses.length})` : ''));
        if (m.nTextes < 5) console.log('    ✗ rien à mesurer (écran pas rendu ?)');
        for (const [k, l] of REGLES) { total[k] += m[k].length; for (const d of m[k].slice(0, DETAIL)) console.log(`    ${l} : ${JSON.stringify(d)}`); }
        for (const e of o.erreurs.slice(0, 3)) console.log('    E erreur de page : ' + e);
        if (process.env.ELLIPSES) for (const d of m.ellipses.slice(0, DETAIL)) console.log(`    (…) ${JSON.stringify(d)}`);
        if (rouge) rouges++; else verts++;
      } catch (e) { rouges++; console.log(`✗ ${suf} : ${String(e.message || e).slice(0, 200)}`); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\nsamsung-360 : ${verts} écrans verts · ${rouges} rouges · ` + REGLES.map(([k]) => `${k} ${total[k]}`).join(' · ') + `  (captures : ${P.SHOTS})`);
  process.exit(rouges ? 1 : 0);
})();
