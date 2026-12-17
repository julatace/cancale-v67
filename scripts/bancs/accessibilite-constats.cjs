// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES CONSTATS DE L'AUDIT D'ACCESSIBILITÉ DU 28 NOV. » (lot boutons-donnees).
//
//  L'audit WCAG 2.1 AA du 28 nov. (axe-core : 0 violation) a relevé ce qu'axe ne voit pas. Ce banc les MESURE, sur l'app
//  RENDUE (le vrai `dist/`, base inventée `ecrans-verre-2.baseFiches()`, garde réseau : rien ne sort) :
//   F1 titre du document par écran (WCAG 2.4.2) : « <Écran> · VRM », différent d'un écran à l'autre ;
//   F2 contour d'un contrôle ≥ 3:1 (1.4.11) : le filet du champ de recherche contre son fond, en clair et en sombre ;
//   F3 interrupteur sur « non » (Paramètres) : son contour ≥ 3:1 contre la carte ;
//   F4 segmenté : le choix actif a un filet ≥ 3:1 contre le rail ;
//   F5 niveaux de titres (1.3.1) : aucun titre AVANT le h1 de l'écran (barre latérale), aucun niveau sauté sous le h1
//      (Argent, Ventes), aucun titre en double du h1 ;
//   F6 volet de vente à 1512 (2.4.3) : toucher une vente ⇒ le focus ENTRE dans le volet ; Échap le ferme ; le focus revient ;
//   F7 (lecture du code) l'erreur du code de double vérification est annoncée (role=alert) et reliée au champ ; les
//      champs de connexion portent aria-invalid / aria-describedby ;
//   F8 (lecture du code) les anciennes fenêtres de Republier, Compta (factures), Paramètres (suppression), l'éditeur
//      photo passent par `useModaleAccessible` / `ModaleAccessible` (role=dialog, aria-modal, focus piégé, Échap) ;
//   F9 la croix « × » d'une ancienne fenêtre a un nom (aria-label) dans les fichiers de F8.
//   (28 nov., boutons-donnees-2) F10 (lecture de TOUT src/, par l'arbre : scripts/bancs/_voiles-anciens.cjs) aucun voile fait
//      main sans role=dialog, aucune croix « × » / « ✕ » sans nom ; F11 les <nav> d'Argent (1512) ont chacune un nom, tous
//      différents ; F12 segmenté au clavier (→ choisit le suivant, y met le focus, un seul arrêt de Tab) ; F13 la limite
//      des champs de connexion ≥ 3:1 contre la carte (clair et sombre).
//   (17 déc., accessibilite-17dec) F14 les gris faibles du v4 (`--n-v3-faible` texte ≥ 4,5:1, `--n-v3-gt` et `--n-bord-controle` ≥ 3:1)
//      contre la carte et la page ; F2/F4 retrouvent leur cible du v4 (la loupe de Ventes, la rangée de choix) ; F15 les bâtons du CA
//      de Ma journée ≥ 3:1 contre leur fond (clair et sombre).
//  `BANC_DIST=…` juge un autre build (avant : origin/main) ; F7–F9 lisent `SRC=<dossier src>` (défaut : src/ du dépôt).
//  `BANC_PORT`, `SORTIE` (captures). Rouge (sortie 1) au premier constat qui revient.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');

const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-accessibilite-constats');
fs.mkdirSync(SORTIE, { recursive: true });
const SRC = process.env.SRC || path.join(__dirname, '..', '..', 'src');
const res = [];
const ok = (id, vrai, quoi) => { res.push({ id, vrai: !!vrai, quoi }); console.log(`${vrai ? '✅' : '❌'} ${id} ${quoi}`); };

async function ouvrir(nav, W, sombre, url) {
  const o = await P.ouvrir(nav, { W, sombre, b: E.baseFiches(), url, api: B.apiVolume });
  await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  await o.pg.waitForTimeout(800);
  return o;
}
// Le contraste entre deux couleurs CSS calculées (rgb/rgba posées sur un fond).
const CONTRASTE = () => {
  window.__rgba = (s) => { const m = String(s || '').match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  window.__ratio = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  window.__melange = (h, bas) => ({ r: h.r * h.a + bas.r * (1 - h.a), g: h.g * h.a + bas.g * (1 - h.a), b: h.b * h.a + bas.b * (1 - h.a), a: 1 });
  window.__fond = (el) => { const cs = []; for (let p = el; p; p = p.parentElement) { const c = window.__rgba(getComputedStyle(p).backgroundColor); if (c && c.a > 0) { cs.push(c); if (c.a >= 1) break; } } let f = { r: 255, g: 255, b: 255, a: 1 }; for (let i = cs.length - 1; i >= 0; i--) f = window.__melange(cs[i], f); return f; };
  // La couleur d'un filet `inset 0 0 0 Npx <couleur>` dans un box-shadow (la dernière ombre « inset » qui en est un).
  window.__filet = (bs) => { const parts = String(bs || '').split(/,(?![^(]*\))/); for (const p of parts.reverse()) if (/inset/.test(p) && /0px 0px 0px [\d.]+px/.test(p)) return window.__rgba(p); return null; };
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    // ── F1 titre du document ──
    const titres = {};
    for (const [cle, url] of [['ventes', '/?tab=ventes'], ['annonces', '/?tab=annonces'], ['argent', '/?tab=dashboard'], ['parametres', '/?tab=settings']]) {
      const o = await ouvrir(nav, 1512, false, url);
      titres[cle] = await o.pg.title();
      await o.ctx.close();
    }
    const vals = Object.values(titres);
    ok('F1', vals.every((t) => / · VRM$/.test(t)) && new Set(vals).size === vals.length, `titre du document par écran : ${JSON.stringify(titres)}`);

    for (const sombre of [false, true]) {
      const th = sombre ? 'sombre' : 'clair';
      // ── F2 champ de recherche, F4 segmenté (Ventes 390) ──
      const o = await ouvrir(nav, 390, sombre, '/?tab=ventes');
      // (17 déc., accessibilite-17dec A-12) Depuis le v4, Ventes au téléphone range sa recherche derrière la loupe de la tête :
      // `.n-recherche` n'était plus dans la page, F2 mesurait `null` (rouge muet, cible perdue). La loupe l'ouvre d'abord.
      if (!(await o.pg.locator('.n-recherche').filter({ visible: true }).count())) {
        await o.pg.locator('.vrm-main button[aria-label="Chercher"]').filter({ visible: true }).first().click({ timeout: 5000 }).catch(() => {});
        await o.pg.waitForTimeout(900);
      }
      await o.pg.evaluate(CONTRASTE);
      const m = await o.pg.evaluate(() => {
        const vis = (e) => e && e.getClientRects().length;
        const r = [...document.querySelectorAll('.n-recherche')].find(vis);
        // La limite du champ : un filet `inset 0 0 0 Npx` OU une bordure (comme F13).
        const limite = (el) => { const cs = getComputedStyle(el); return window.__filet(cs.boxShadow) || (parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' ? window.__rgba(cs.borderTopColor) : null); };
        const champ = r ? { filet: limite(r), fond: window.__fond(r.parentElement || r), trouve: true } : null;
        // F4 : le choix actif. L'ancien segmenté (`.n-segmente-curseur`) ou, depuis le v4, la rangée de choix de Ventes
        // (`.n-v3-tuile[aria-pressed="true"]`, son filet `inset 0 0 0 2px`) contre le fond qui la porte.
        const cur = [...document.querySelectorAll('.n-segmente-curseur, .n-v3-tuile[aria-pressed="true"], [role="radiogroup"] [role="radio"][aria-checked="true"]')].find(vis);
        const seg = cur ? { filet: limite(cur), rail: window.__fond(cur.parentElement) } : null;
        return {
          champ: champ && champ.filet ? window.__ratio(window.__melange(champ.filet, champ.fond), champ.fond) : null,
          champTrouve: !!champ, segTrouve: !!seg,
          seg: seg && seg.filet ? window.__ratio(window.__melange(seg.filet, seg.rail), seg.rail) : null,
        };
      });
      ok('F2', m.champ != null && m.champ >= 3, `(${th}) filet du champ de recherche contre son fond : ${m.champTrouve ? (m.champ == null ? 'aucun filet' : m.champ + ':1') : '— champ introuvable'}`);
      ok('F4', m.seg != null && m.seg >= 3, `(${th}) filet du choix actif du segmenté contre le rail : ${m.segTrouve ? (m.seg == null ? 'aucun filet' : m.seg + ':1') : '— choix actif introuvable'}`);
      await o.pg.screenshot({ path: path.join(SORTIE, `ventes-390-${th}.png`) }).catch(() => {});
      await o.ctx.close();
      // ── F3 interrupteur « non » (Paramètres, la 1re page qui en porte) ──
      const p = await ouvrir(nav, 1512, sombre, '/?tab=settings');
      await p.pg.evaluate(CONTRASTE);
      let sw = null;
      for (let i = 0; i < 12 && !sw; i++) {
        sw = await p.pg.evaluate(() => {
          const s = [...document.querySelectorAll('.vrm-switch:not([aria-checked="true"])')].find((x) => x.getClientRects().length);
          if (!s) return null;
          const av = getComputedStyle(s, '::before'); const f = window.__fond(s.parentElement || s);
          const filet = window.__filet(av.boxShadow); const rail = window.__rgba(av.backgroundColor);
          const railR = rail ? window.__ratio(window.__melange(rail, f), f) : 0;
          const filetR = filet ? window.__ratio(window.__melange(filet, f), f) : 0;
          return { r: Math.max(railR, filetR) };
        });
        if (!sw) { const n = p.pg.locator('#vrm-contenu .n-rangee[data-n-fin="chevron"], #vrm-contenu [data-param-section], #vrm-contenu .vrm-pm-cat-ligne').nth(i); if (await n.count()) { await n.click({ timeout: 3000 }).catch(() => {}); await p.pg.waitForTimeout(900); } }
      }
      ok('F3', sw && sw.r >= 3, `(${th}) contour de l'interrupteur « non » : ${sw ? sw.r : '— (aucun interrupteur trouvé)'}:1`);
      await p.ctx.close();
    }

    // ── F5 niveaux de titres (1512 clair) ──
    for (const [cle, url] of [['argent', '/?tab=dashboard'], ['ventes', '/?tab=ventes'], ['parametres', '/?tab=settings']]) {
      const o = await ouvrir(nav, 1512, false, url);
      const h = await o.pg.evaluate(() => {
        const hs = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((x) => x.getClientRects().length && !x.closest('[aria-hidden="true"], [inert], [hidden]'));
        const i1 = hs.findIndex((x) => x.tagName === 'H1');
        const avant = i1 > 0 ? hs.slice(0, i1).map((x) => x.tagName + ' ' + x.textContent.trim().slice(0, 30)) : [];
        const sauts = []; let prec = 1;
        for (const x of hs.slice(Math.max(0, i1))) { const n = Number(x.tagName[1]); if (n > prec + 1) sauts.push(`${'h' + prec}→${x.tagName.toLowerCase()} « ${x.textContent.trim().slice(0, 30)} »`); prec = n; }
        const t1 = i1 >= 0 ? hs[i1].textContent.trim() : '';
        const doubles = hs.filter((x, i) => i !== i1 && t1 && x.textContent.trim() === t1).map((x) => x.tagName);
        return { avant, sauts: sauts.slice(0, 5), doubles, h1: t1 };
      });
      ok('F5', h.avant.length === 0 && h.sauts.length === 0 && h.doubles.length === 0, `(${cle}) h1 « ${h.h1} » · avant le h1 : ${JSON.stringify(h.avant)} · sauts : ${JSON.stringify(h.sauts)} · doublons du h1 : ${JSON.stringify(h.doubles)}`);
      await o.ctx.close();
    }

    // ── F6 volet de vente (1512) ──
    {
      const o = await ouvrir(nav, 1512, false, '/?tab=ventes');
      // (28 nov.) Toucher LA VENTE (sa cellule d'article) : le premier bouton d'une rangée est désormais « Relier » (l'achat),
      // qui ouvre sa propre feuille — ce n'est pas le volet de la vente.
      const ligne = o.pg.locator('[data-vn="ventes"] .n-tt-tr').first();
      let r = { entre: false, ferme: false, revient: false };
      if (await ligne.count()) {
        await ligne.click({ timeout: 4000, position: { x: 300, y: 30 } }).catch(() => {});
        await o.pg.waitForTimeout(700);
        r.entre = await o.pg.evaluate(() => { const a = document.querySelector('aside[data-vn-detail]'); return !!(a && a.contains(document.activeElement)); });
        await o.pg.screenshot({ path: path.join(SORTIE, 'volet-1512.png') }).catch(() => {});
        await o.pg.keyboard.press('Escape');
        await o.pg.waitForTimeout(500);
        r.ferme = await o.pg.evaluate(() => !document.querySelector('aside[data-vn-detail]'));
        r.revient = await o.pg.evaluate(() => !!(document.activeElement && document.activeElement !== document.body && document.activeElement.closest('[data-vn="ventes"]')));
      }
      ok('F6', r.entre && r.ferme && r.revient, `volet de vente : focus entré ${r.entre} · Échap ferme ${r.ferme} · focus rendu à la liste ${r.revient}`);
      await o.ctx.close();
    }

    // ── (28 nov., boutons-donnees-2) F11 repères nommés : chaque <nav> de l'écran Argent (1512) a un nom, et deux <nav> n'ont
    // jamais le même (R1 de l'audit : trois <nav> dont les noms étaient « à vérifier ») ──
    {
      const o = await ouvrir(nav, 1512, false, '/?tab=dashboard');
      const navs = await o.pg.evaluate(() => [...document.querySelectorAll('nav')].filter((n) => n.getClientRects().length).map((n) => {
        const lb = n.getAttribute('aria-labelledby'); return (n.getAttribute('aria-label') || (lb && document.getElementById(lb) ? document.getElementById(lb).textContent : '') || '').trim(); }));
      ok('F11', navs.length > 0 && navs.every(Boolean) && new Set(navs).size === navs.length, `(argent) repères <nav> : ${JSON.stringify(navs)}`);
      await o.ctx.close();
    }
    // ── F12 segmenté au clavier (pattern radio) : → choisit le suivant et y met le focus ──
    {
      const o = await ouvrir(nav, 1512, false, '/?tab=ventes');
      // Le segmenté natif (.n-segmente), focalisé, puis une VRAIE touche → du clavier.
      const i = await o.pg.evaluate(() => {
        const g = [...document.querySelectorAll('.n-segmente[role="radiogroup"]')].find((x) => x.getClientRects().length && x.querySelectorAll('[role="radio"]').length > 1);
        if (!g) return -1; g.setAttribute('data-banc-seg', '');
        const radios = [...g.querySelectorAll('[role="radio"]')]; const k = radios.findIndex((x) => x.getAttribute('aria-checked') === 'true'); radios[k].focus(); return k;
      });
      if (i >= 0) { await o.pg.keyboard.press('ArrowRight'); await o.pg.waitForTimeout(500); }
      const r = i < 0 ? { trouve: false } : await o.pg.evaluate((i) => {
        const g = document.querySelector('[data-banc-seg]') || document.querySelector('.n-segmente[role="radiogroup"]');
        const apres = [...g.querySelectorAll('[role="radio"]')]; const j = apres.findIndex((x) => x.getAttribute('aria-checked') === 'true');
        return { trouve: true, avant: i, apres: j, focus: apres.indexOf(document.activeElement), n: apres.length, tabindex: apres.map((x) => x.tabIndex) };
      }, i);
      ok('F12', r.trouve && r.apres === (r.avant + 1) % r.n && r.focus === r.apres && r.tabindex.filter((t) => t === 0).length === 1, `segmenté au clavier : ${JSON.stringify(r)}`);
      await o.ctx.close();
    }
    // ── F13 champs de connexion (P2) : la limite du champ ≥ 3:1 contre la carte, clair et sombre ──
    for (const sombre of [false, true]) {
      const o = await P.ouvrir(nav, { W: 390, sombre, b: E.baseFiches(), url: '/', sansSession: true });
      // L'écran de connexion : la porte des bancs range une session quand il n'y en a pas — `vrm_banc_sans_session` l'en empêche.
      await o.pg.evaluate(() => { try { localStorage.setItem('vrm_banc_sans_session', '1'); localStorage.removeItem('vrm_session'); localStorage.removeItem('vrm_acces_direct'); } catch (_) {} });
      await o.pg.reload({ waitUntil: 'domcontentloaded' });
      // La page d'accueil publique d'abord : « Se connecter » ouvre la carte de connexion.
      if (!(await o.pg.locator('input[type="email"]').count())) { await o.pg.getByText('Se connecter', { exact: true }).first().click({ timeout: 8000 }).catch(() => {}); }
      await o.pg.waitForSelector('input[type="email"]', { timeout: 25000 }).catch(() => {});
      await o.pg.screenshot({ path: path.join(SORTIE, `connexion-${sombre ? 'sombre' : 'clair'}.png`) }).catch(() => {});
      await o.pg.evaluate(CONTRASTE);
      const r = await o.pg.evaluate(() => [...document.querySelectorAll('input[type="email"], input[type="password"]')].filter((x) => x.getClientRects().length).map((x) => {
        const cs = getComputedStyle(x); const fond = window.__fond(x.parentElement);
        const bord = parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' ? window.__rgba(cs.borderTopColor) : null;
        const filet = window.__filet(cs.boxShadow); const lim = filet || bord;
        const champ = window.__rgba(cs.backgroundColor);
        const rLim = lim ? window.__ratio(lim.a < 1 ? window.__melange(lim, fond) : lim, fond) : 0;
        const rFond = champ && champ.a > 0 ? window.__ratio(champ.a < 1 ? window.__melange(champ, fond) : champ, fond) : 0;
        return { type: x.type, r: Math.max(rLim, rFond) };
      }));
      ok('F13', r.length >= 1 && r.every((x) => x.r >= 3), `(${sombre ? 'sombre' : 'clair'}) limite des champs de connexion : ${JSON.stringify(r)}`);
      await o.ctx.close();
    }
    // ── F14 (17 déc., accessibilite-17dec A-4) le gris « faible » du v4 se LIT : texte ≥ 4,5:1, chevron et limite d'un contrôle
    //    ≥ 3:1, contre la carte ET la page, en sombre (390 et 1512) et en clair. `--n-v3-faible` valait #5C5C63 en sombre (2,70:1
    //    sur la carte) : jours de la semaine de Ma journée, indices des champs de recherche, compteurs des segments.
    for (const [W, sombre] of [[390, true], [1512, true], [390, false]]) {
      const o = await ouvrir(nav, W, sombre, '/?tab=journee');
      await o.pg.evaluate(CONTRASTE);
      const r = await o.pg.evaluate(() => {
        const hote = document.querySelector('.vrm-main') || document.body;
        const resoudre = (v) => { const t = document.createElement('span'); t.style.color = `var(${v})`; hote.appendChild(t); const c = window.__rgba(getComputedStyle(t).color); t.remove(); return c; };
        const brut = (v) => getComputedStyle(hote).getPropertyValue(v).trim();
        const carte = resoudre('--n-v3-surface'), page = resoudre('--n-v3-fond');
        const out = {};
        for (const [v, min] of [['--n-v3-faible', 4.5], ['--n-v3-gt', 3], ['--n-bord-controle', 3]]) {
          const c = resoudre(v); if (!brut(v) || !c) { out[v] = { manque: true, min }; continue; }
          out[v] = { val: brut(v), min, carte: window.__ratio(c, carte), page: window.__ratio(c, page) };
        }
        return out;
      });
      const rouges = Object.entries(r).filter(([, x]) => x.manque || x.carte < x.min || x.page < x.min);
      ok('F14', rouges.length === 0, `(${W} ${sombre ? 'sombre' : 'clair'}) gris faibles du v4 contre carte et page : ${JSON.stringify(r)}`);
      await o.ctx.close();
    }
    // ── F15 (17 déc., accessibilite-17dec, audit clair) les bâtons du CA de Ma journée (« 7 derniers jours ») se voient : un graphique
    //    ≥ 3:1 (WCAG 1.4.11) contre le fond qui les porte, en clair et en sombre (l'encre à 24 % : ≈ 1,7:1). La variable est lue et
    //    résolue sur le bloc lui-même (color-mix posé sur un fond), indépendamment de la hauteur des bâtons du jour.
    for (const [W, sombre] of [[1512, false], [1512, true], [390, false], [390, true]]) {
      const o = await ouvrir(nav, W, sombre, '/?tab=journee');
      await o.pg.waitForSelector('.n-v4-ind-tout', { timeout: 15000 }).catch(() => {});
      await o.pg.evaluate(CONTRASTE);
      const r = await o.pg.evaluate(() => {
        const bloc = [...document.querySelectorAll('.n-v4-ind-tout')].find((e) => e.getClientRects().length);
        if (!bloc) return null;
        const t = document.createElement('i'); t.style.cssText = 'position:absolute;width:4px;height:4px;background:var(--n-v4-ind-ca)'; bloc.appendChild(t);
        // La couleur calculée d'un color-mix() se lit `color(srgb r g b / a)` : un canevas la rend en octets RGBA.
        const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d');
        cx.fillStyle = getComputedStyle(t).backgroundColor; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data;
        const ca = d[3] ? { r: d[0], g: d[1], b: d[2], a: d[3] / 255 } : null; const fond = window.__fond(bloc); t.remove();
        return ca ? { ratio: window.__ratio(window.__melange(ca, fond), fond), ca, fond } : { ratio: 0 };
      });
      ok('F15', r && r.ratio >= 3, `(${W} ${sombre ? 'sombre' : 'clair'}) bâtons du CA contre leur fond : ${r ? r.ratio + ':1' : '— bloc des indicateurs introuvable'}`);
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }

  // ── F10 (28 nov., boutons-donnees-2) : TOUTES les anciennes fenêtres et TOUTES leurs croix, dans tout src/ ──
  {
    const { analyser } = require('./_voiles-anciens.cjs');
    const r = analyser(SRC);
    ok('F10', r.voiles.length === 0 && r.croix.length === 0, `voiles faits main sans role=dialog : ${r.voiles.length}${r.voiles.length ? ' (' + r.voiles.slice(0, 6).map((x) => x.f + ':' + x.ligne).join(', ') + ')' : ''} · croix sans nom : ${r.croix.length}${r.croix.length ? ' (' + r.croix.slice(0, 6).map((x) => x.f + ':' + x.ligne).join(', ') + ')' : ''}`);
  }

  // ── F7–F9 : le code ──
  const lire = (f) => { try { return fs.readFileSync(path.join(SRC, f), 'utf8'); } catch (_) { return ''; } };
  const cx = lire('ecrans/Connexion.jsx');
  const mfa = /data-mfa-erreur=""[^>]*role="alert"/.test(cx) && /data-mfa-code=""[\s\S]{0,400}aria-describedby=/.test(cx);
  const champs = /autoComplete="email"[\s\S]{0,300}aria-invalid=/.test(cx) && /id="vrm-cx-password"[\s\S]{0,400}aria-invalid=/.test(cx);
  ok('F7', mfa && champs, `erreur du code annoncée et reliée : ${mfa} · champs de connexion reliés à l'erreur : ${champs}`);
  const F8 = { 'ecrans/Republier.jsx': /const VoileAtelier[\s\S]{0,400}useModaleAccessible/, 'ecrans/Compta.jsx': /function InvoiceForm[\s\S]{0,200}useModaleAccessible[\s\S]*function InvoiceSettings[\s\S]{0,200}useModaleAccessible/,
    'ecrans/Reglages.jsx': /<ModaleAccessible onFermer=\{\(\)=>!delBusy/, 'ecrans/PhotoEditor.jsx': /<ModaleAccessible onFermer=\{onClose\}/ };
  const manque8 = Object.entries(F8).filter(([f, re]) => !re.test(lire(f))).map(([f]) => f);
  ok('F8', manque8.length === 0, `anciennes fenêtres accessibles${manque8.length ? ' — manquent : ' + manque8.join(', ') : ''}`);
  const sansNom = [];
  for (const f of Object.keys(F8)) { const s = lire(f); for (const m of s.matchAll(/<button\b[^>]*>\s*×\s*<\/button>/g)) if (!/aria-label=/.test(m[0])) sansNom.push(f); }
  ok('F9', sansNom.length === 0, `croix « × » sans nom : ${sansNom.length}${sansNom.length ? ' (' + [...new Set(sansNom)].join(', ') + ')' : ''}`);

  const rouges = res.filter((x) => !x.vrai);
  console.log(`\n${res.length - rouges.length}/${res.length} verts · captures : ${SORTIE}`);
  process.exitCode = rouges.length ? 1 : 0;
})().catch((e) => { console.error(e); process.exitCode = 2; });
