// ════════════════════════════════════════════════════════════════════════════
//  « CRÉER UNE NOUVELLE ANNONCE » SE TROUVE, ET LE STUDIO S'OUVRE D'ABORD (23 déc., créer-une-annonce)
//  Julien : « je vois pas où est l'endroit pour publier » ; « Studio n'apparaît que quand je vais dans Photos et que je fais
//  Annuler ». La VRAIE app (`dist`), base de démonstration INVENTÉE (`_base-demo-v4`, rien de réel).
//    E1 · chaque entrée (Annonces, Aujourd'hui, la colonne à l'ordinateur, le disque « + ») est un geste NOMMÉ, entier, en vue,
//         trouvé en moins de 2 s après l'arrivée sur l'écran, et ouvre la MÊME 1re étape : les trois sources (`data-na-sources`) ;
//    E2 · « Photos » (menu au téléphone, et l'action du « + ») ouvre l'écran Studio (`data-atv`) SANS l'appareil
//         (`data-stu-viseur` absent) ; l'appareil vient sur SON geste « Prendre des photos ». Rouge sur le code d'avant
//         (l'appareil s'ouvrait seul, le Studio derrière « Annuler »).
//  On juge par attributs (`data-na-creer`, `data-na-sources`, `data-stu-gestes`), jamais par un libellé écrit ici.
//    node scripts/bancs/creer-annonce-entrees.cjs   (BANC_DIST=<dist> · VUES=390-sombre,… · BANC_CAPTURES=<dossier>)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
fs.mkdirSync(CAPT, { recursive: true });
const VUES = String(process.env.VUES || '390-sombre,390-clair,1512-sombre,1512-clair').split(',').filter(Boolean);

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
const fermerFeuilles = async (pg) => { for (let i = 0; i < 3; i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(250); } };
// Le geste nommé `sel`, visible, entier (aucun texte coupé), dans l'écran : sa mesure, sinon null.
const enVue = (sel) => {
  const b = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length); if (!b) return null;
  const q = b.getBoundingClientRect(); const t = (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
  // (1er janv. 2027) On juge LE TEXTE : chaque morceau de texte tient dans l'élément qui le rogne (le sien ou un parent jusqu'au geste). Avant, la
  // seule boîte suffisait : la rangée d'Aujourd'hui (4 px d'un décor qui dépasse, le nom écrit en entier à l'écran) était dite « coupée ».
  const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let coupe = false;
  for (let n = w.nextNode(); n; n = w.nextNode()) { if (!n.textContent.trim()) continue; const g = document.createRange(); g.selectNodeContents(n); const m = g.getBoundingClientRect(); if (!m.width) continue;
    for (let x = n.parentElement; x; x = x.parentElement) { const s = getComputedStyle(x), c = x.getBoundingClientRect();
      if (s.overflow !== 'visible' && s.display !== 'inline' && (m.right > c.right + 1 || m.left < c.left - 1 || m.bottom > c.bottom + 4 || m.top < c.top - 4 || (x === n.parentElement && x.scrollWidth > x.clientWidth + 1))) coupe = true;
      if (x === b) break; } }
  // La hauteur du geste DESSINÉ : une rangée seule dans sa carte a le cadre de la carte (34 + ses deux filets).
  const carte = b.parentElement && b.parentElement.classList.contains('n-groupe-carte') && b.parentElement.children.length === 1 ? b.parentElement.getBoundingClientRect() : q;
  return { t, h: Math.round(Math.max(q.height, carte.height)), haut: Math.round(q.top), bas: Math.round(q.bottom), dedans: q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth, coupe };
};
const sourcesOuvertes = () => { const s = [...document.querySelectorAll('[data-na-sources]')].find((e) => e.getClientRects().length); return s ? s.querySelectorAll('[data-na-source]').length : 0; };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--disable-gpu', '--disable-dev-shm-usage', '--use-angle=swiftshader'] });
  try {
    for (const vue of VUES) {
      const [Ws, theme] = vue.split('-'); const W = Number(Ws); const sombre = theme !== 'clair'; const tel = W < 760;
      const entrees = tel ? [['annonces', '/?tab=annonces'], ['aujourdhui', '/?tab=journee']] : [['annonces', '/?tab=annonces'], ['aujourdhui', '/?tab=journee'], ['colonne', '/?tab=journee']];
      for (const [ou, url] of entrees) {
        let o = null;
        try {
          o = await P.ouvrir(nav, { W, sombre, b: fabriquerDemo(), url, dsf: tel ? 2 : 1, ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
          const pg = o.pg;
          await pg.waitForSelector(ou === 'annonces' ? '[data-eg-ecran]' : '[data-v2-ecran="aujourdhui"], [data-espace="journee"]', { timeout: 30000 }).catch(() => {});
          // E1 : trouvé en moins de 2 s après l'arrivée de l'écran.
          const sel = ou === 'annonces' && !tel ? '[data-eg-publier]' : `[data-na-creer="${ou}"]`;
          const t0 = Date.now(); let m = null;
          const vu = (x) => !!(x && x.dedans && x.t.length > 10);   // en vue ET nommé (un texte encore vide n'est pas trouvé)
          while (Date.now() - t0 < 2000 && !vu(m)) { m = await pg.evaluate(enVue, sel); if (!vu(m)) await pg.waitForTimeout(100); }
          const delai = Date.now() - t0;
          // 44 px au doigt, toujours ; 36 à la SOURIS (26 déc., Julien, maquette de l'ordinateur validée — « à la souris les contrôles font 36 »,
          // src/natif/refonte-ordi.css).
          const mini = await pg.evaluate(() => (matchMedia('(hover: hover) and (pointer: fine)').matches ? 36 : 44)).catch(() => 44);
          dit(!!m && m.dedans && !m.coupe && m.h >= (tel ? 44 : mini) && m.t.length > 10 && delai < 2000, `${vue} E1 ${ou} : « Créer une nouvelle annonce » nommé, entier, en vue, trouvé en ${delai} ms`, m);
          await pg.screenshot({ path: path.join(CAPT, `creer-annonce-${vue}-${ou}.png`) });
          await pg.locator(sel).filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
          await pg.waitForFunction(sourcesOuvertes, null, { timeout: 10000 }).catch(() => {});
          await pg.waitForTimeout(500);
          const n = await pg.evaluate(sourcesOuvertes);
          dit(n === 3, `${vue} E1 ${ou} : ouvre la 1re étape, les trois sources`, n);
          if (ou === 'annonces') await pg.screenshot({ path: path.join(CAPT, `creer-annonce-${vue}-sources.png`) });
          await fermerFeuilles(pg);
        } catch (e) { dit(false, `${vue} ${ou} : le parcours a planté`, String(e && e.message || e).slice(0, 200)); }
        finally { if (o) await o.ctx.close().catch(() => {}); }
      }
      // E1 « + » et E2 Studio d'abord.
      let o = null;
      try {
        o = await P.ouvrir(nav, { W, sombre, b: fabriquerDemo(), url: '/?tab=journee', dsf: tel ? 2 : 1, ls: { vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
        const pg = o.pg;
        await pg.waitForSelector('[data-nav-plus]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const avecPlus = await pg.evaluate(() => [...document.querySelectorAll('[data-nav-plus]')].some((e) => e.getClientRects().length));
        if (!avecPlus) console.log(`·  ${vue} : pas de disque « + » affiché sur cet écran (réglage de la barre) — E1/E2 « + » non jugés ici`);
        if (avecPlus) {
        await pg.locator('[data-nav-plus]').filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
        await pg.waitForSelector('[data-nv-action="creer"]', { timeout: 8000 }).catch(() => {});
        await pg.waitForTimeout(500);
        const plus = await pg.evaluate(enVue, '[data-nv-action="creer"]');
        dit(!!plus && plus.dedans && plus.t.length > 10, `${vue} E1 « + » : « Créer une nouvelle annonce » en tête du disque`, plus);
        await pg.screenshot({ path: path.join(CAPT, `creer-annonce-${vue}-plus.png`) });
        // E2 : l'action « Photos » du « + » ⇒ le Studio, pas l'appareil.
        await pg.locator('[data-nv-action="photos"]').filter({ visible: true }).first().click({ timeout: 8000 }).catch(() => {});
        await pg.waitForSelector('[data-atv]', { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const st = await pg.evaluate(() => ({ studio: !!document.querySelector('[data-atv]'), viseur: !!document.querySelector('[data-stu-viseur]'),
          gestes: [...document.querySelectorAll('[data-stu-gestes] [data-stu-geste]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-stu-geste')) }));
        dit(st.studio && !st.viseur, `${vue} E2 « + » → Photos : l'écran Studio, SANS l'appareil ouvert tout seul`, st);
        dit(st.gestes.includes('prendre') && st.gestes.includes('importer'), `${vue} E2 en haut du Studio : « Prendre des photos » et « Importer de la galerie »`, st.gestes);
        await pg.screenshot({ path: path.join(CAPT, `creer-annonce-${vue}-studio.png`) });
        await fermerFeuilles(pg);
        }
        if (tel) {
          // E2 (téléphone) : la tuile « Photos » du menu, même règle.
          // L'écran Menu de l'app (le rond « ▦ » de la tête y mène) : on y va par le même chemin que l'app (`vrm:aller`).
          await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=menu' })));
          await pg.waitForSelector('[data-menu-studio]', { timeout: 8000 }).catch(() => {});
          await pg.waitForTimeout(600);
          await pg.screenshot({ path: path.join(CAPT, `creer-annonce-${vue}-menu.png`) });
          const nStudio = await pg.evaluate(() => document.querySelectorAll('[data-menu-studio]').length);
          dit(nStudio > 0, `${vue} E2 la tuile « Photos » (Studio) est dans le menu`, nStudio);
          await pg.locator('[data-menu-studio]').first().scrollIntoViewIfNeeded().catch(() => {});
          await pg.locator('[data-menu-studio]').first().click({ timeout: 8000 }).catch(() => {});
          await pg.waitForSelector('[data-atv]', { timeout: 10000 }).catch(() => {});
          await pg.waitForTimeout(1200);
          const s2 = await pg.evaluate(() => ({ studio: !!document.querySelector('[data-atv]'), viseur: !!document.querySelector('[data-stu-viseur]') }));
          dit(s2.studio && !s2.viseur, `${vue} E2 menu → Photos : l'écran Studio, SANS l'appareil ouvert tout seul`, s2);
        }
      } catch (e) { dit(false, `${vue} « + » / Studio : le parcours a planté`, String(e && e.message || e).slice(0, 200)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
