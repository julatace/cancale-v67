// ════════════════════════════════════════════════════════════════════════════
//  BANC — « TES DONNÉES SERONT EFFACÉES LE … » + « TOUT TÉLÉCHARGER » (30 déc. 2026, purge des inactifs)
// ════════════════════════════════════════════════════════════════════════════
//  La VRAIE carte de l'aperçu (src/abonnement/ProposerOffre.jsx, montée comme ApercuSansAbonnement de src/App.jsx) avec la
//  VRAIE ligne (src/abonnement/EffacementPrevu.jsx) dans son pied ; la date passe par la VRAIE lecture de l'état
//  (src/abonnement/etatAbonnement.js, réponse du serveur inventée). 390 et 1512 px, clair et sombre, français et allemand.
//    E1 la ligne dit la date (et rien sans date du serveur) ; E2 « Tout télécharger » ≥ 44 px, dans l'écran, touché ⇒ l'action
//    appelée UNE fois, « fait » dit ; E3 teal, jamais rouge, lisible (contraste ≥ 4,5) ; E4 rien ne déborde.
//    node scripts/bancs/purge-effacement.cjs   (captures : SHOTS=<dossier>)
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..'), NM = path.join(RACINE, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-purge-effacement'); fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0; const dit = (c, t, d) => { c ? ok++ : ko++; console.log(`  ${c ? '✅' : '❌'} ${t}${!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : ''}`); };
const LE = '2027-05-04T08:00:00Z';
const entree = (lg) => `import React from 'react'; import { createRoot } from 'react-dom/client';
import { ajouterSourceApp, tr } from './src/i18n/index.js';
import T1 from './src/i18n/langues/${lg}.js';
import './src/natif/index.js'; import { ProposerOffre } from './src/abonnement/ProposerOffre.jsx';
import { EffacementPrevu } from './src/abonnement/EffacementPrevu.jsx'; import { etatAbonnement } from './src/abonnement/etatAbonnement.js';
ajouterSourceApp(T1);
const sans = new URLSearchParams(location.search).get('sans') === '1';
const e = etatAbonnement({ acces: false, lecture: true, statut: 'canceled', peutGerer: true, planAncien: 'pro', effacement: sans ? null : { le: '${LE}' } });
window.__appels = 0;
const telecharger = async () => { window.__appels++; await new Promise((f) => setTimeout(f, 150)); return { ok: true, nom: 'VRM-tout-2026-12-30.json' }; };
createRoot(document.getElementById('r')).render(<ProposerOffre raison="apercu" cible="pro" className="po-flottante" devant
  titre="Ton abonnement a pris fin" phrase={e.effacement ? tr('purge.phrase') : "Tes données sont là, rien n'est supprimé."}
  attrs={{ role: 'region', 'data-carte-apercu': '' }} action={{ libelle: "Reprendre l'abonnement", onClick: () => {}, attrs: { 'data-apercu-reprendre': '' } }}
  pied={<EffacementPrevu effacement={e.effacement} telecharger={telecharger}/>}/>);`;
(async () => {
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'pe-')); let nav, srv;
  try {
    for (const lg of ['fr', 'de']) await esbuild.build({ stdin: { contents: entree(lg), resolveDir: RACINE, loader: 'jsx' }, bundle: true, outfile: path.join(D, lg + '.js'), loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file', '.png': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [NM], logLevel: 'error' });
    srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'); const f = path.join(D, u.pathname.slice(1)); if (u.pathname !== '/' && fs.existsSync(f)) { r.writeHead(200, { 'content-type': /css$/.test(f) ? 'text/css' : /js$/.test(f) ? 'text/javascript' : 'application/octet-stream' }); return r.end(fs.readFileSync(f)); }
      if (u.pathname !== '/') { r.writeHead(404); return r.end(); }
      const lg = u.searchParams.get('lg'), th = u.searchParams.get('theme'); r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(`<!doctype html><html lang="${lg}" data-theme="${th}"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="${lg}.css"><style>html,body{margin:0;background:var(--n-fond);min-height:100vh}</style><div id="r"></div><script src="${lg}.js"></script></html>`); });
    await new Promise((f) => srv.listen(0, f)); const port = srv.address().port;
    nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [w, th, lg] of [[390, 'light', 'fr'], [390, 'dark', 'fr'], [1512, 'light', 'fr'], [1512, 'dark', 'fr'], [390, 'dark', 'de']]) {
      const pg = await nav.newPage({ viewport: { width: w, height: w === 390 ? 844 : 900 }, hasTouch: w === 390 }), err = []; pg.on('pageerror', (x) => err.push(x.message));
      await pg.goto(`http://localhost:${port}/?theme=${th}&lg=${lg}`); await pg.waitForSelector('[data-effacement-prevu]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600);
      const n = `${w} ${th} ${lg}`;
      await pg.screenshot({ path: path.join(SHOTS, `purge-${w}-${th}-${lg}.png`) });
      const m = await pg.evaluate(() => {
        const L = (c) => { const v = c.map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
        const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
        const fond = (e) => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length >= 3 && (c[3] == null || c[3] > 0.9)) return c; } return [255, 255, 255]; };
        const a = document.querySelector('[data-effacement-prevu]'); if (!a) return null;
        const li = a.querySelector('[data-effacement-ligne]'), b = a.querySelector('[data-tout-telecharger]'), r = b.getBoundingClientRect();
        const cl = rgb(getComputedStyle(li).color), x = L(cl.slice(0, 3)), y = L(fond(li).slice(0, 3));
        return { ligne: li.innerText, h: r.height, dansEcran: r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, couleur: cl, contraste: (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05),
          deborde: document.documentElement.scrollWidth - innerWidth, coupe: [...a.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').length, le: a.getAttribute('data-effacement-le') };
      });
      // (les textes allemands sont posés comme source, la langue reste « fr » : la DATE est écrite à la française — c'est la
      // longueur des mots qu'on mesure ici ; la date dans la langue choisie vient de `localeCourante`, src/abonnement/etatAbonnement.js)
      const date = /4 mai 2027/;
      dit(m && !err.length && date.test(m.ligne) && !/\{|purge\./.test(m.ligne) && m.le === new Date('2027-05-04T08:00:00Z').toISOString(), `E1 ${n} · « ${m && m.ligne} »`, { m, err });
      const rougeDominant = m && m.couleur[0] > 150 && m.couleur[1] < 90 && m.couleur[2] < 90;
      dit(m && !rougeDominant && m.contraste >= 4.5, `E3 ${n} · teal, lisible (${m && m.contraste.toFixed(1)})`, m && m.couleur);
      dit(m && m.deborde <= 0 && m.coupe === 0, `E4 ${n} · rien ne déborde`, m);
      dit(m && m.h >= 44 && m.dansEcran, `E2 ${n} · « Tout télécharger » ≥ 44 px, dans l’écran`, m);
      await pg.locator('[data-tout-telecharger]').click();
      await pg.waitForSelector('[data-tout-telecharger-fait]', { timeout: 4000 }).catch(() => {});
      const apres = await pg.evaluate(() => ({ appels: window.__appels, fait: (document.querySelector('[data-tout-telecharger-fait]') || {}).innerText || '' }));
      dit(apres.appels === 1 && /VRM-tout-2026-12-30\.json/.test(apres.fait), `E2 ${n} · touché ⇒ l’action une fois, « fait » dit`, apres);
      if (w === 390 && th === 'light') await pg.screenshot({ path: path.join(SHOTS, `purge-${w}-${th}-${lg}-fait.png`) });
      await pg.close();
    }
    const pg = await nav.newPage({ viewport: { width: 390, height: 844 } });
    await pg.goto(`http://localhost:${port}/?theme=light&lg=fr&sans=1`); await pg.waitForSelector('[data-carte-apercu]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(400);
    const rien = await pg.evaluate(() => ({ carte: !!document.querySelector('[data-carte-apercu]'), ligne: !!document.querySelector('[data-effacement-prevu]') }));
    dit(rien.carte && !rien.ligne, 'E1 sans date rendue par le serveur (accès offert, SMTP pas prêt…) : AUCUNE ligne', rien);
    await pg.close();
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e)); }
  if (nav) await nav.close(); if (srv) srv.close(); fs.rmSync(D, { recursive: true, force: true });
  console.log(`${ko ? '❌' : '✅'} banc purge-effacement : ${ok} verts, ${ko} rouge(s) · captures ${SHOTS}`); process.exit(ko ? 1 : 0);
})();
