// ═══════════════════════════════════════════════════════════
//  BANC — LA QUALITÉ DES ANNONCES DANS L'APP, À 390 ET À 1512, CLAIR ET SOMBRE (23 déc., ext-qualite, idées 4, 5, 6)
//
//  Construit outils/ext-qualite/ (esbuild, hors paquet de prod) : les VRAIS écrans (Annonces, PhotoEnDouble, AnnoncesFroides,
//  PhotosAvantPublier) nourris par les VRAIES règles (annoncesFroides, photosEnDouble + la `photoKey` d'App.jsx, qualitePhoto)
//  sur une base INVENTÉE : 50 annonces au même titre (photos différentes, vues et favoris ordinaires), 2001/2002 à la même
//  photo EXACTE, 2001 (412 vues, 0 favori, 21 j) et 2003 (268 vues, 1 favori, 15 j) qui ne plaisent pas, 2004 (900 vues,
//  0 favori, 3 j) trop récente. Mesures (data-* et nombres, jamais un libellé) :
//   F. Annonces · en ligne : « Ne plaisent pas » REPLIÉ (data-froides = 2), aucune rangée tant qu'il ne l'ouvre pas ; ouvert :
//      2001 puis 2003 (les plus vues d'abord), 44 px, jamais 2004 ni les 50 ; un toucher ouvre LA fiche ; aucun bouton plein ;
//   D. « Photo en double » : un groupe (2001, 2002), jamais les 50 ; « Garder celle-ci » sur 2001 ⇒ l'AUTRE (2002) part au panneau ;
//   P. « Tes photos » : 4 photos fabriquées ⇒ à revoir : la 2e (sombre), la 3e (petite), la 4e (floue) ; la 1re rien ;
//   E. aucune erreur de page ; pas de débordement horizontal à 390.
//  SHOTS : le dossier des captures. Sur l'arbre d'avant (git archive) : ROUGE (les modules n'existent pas).
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = process.env.BANC_RACINE ? path.resolve(process.env.BANC_RACINE) : path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(__dirname, '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));   // les adresses de public/ (/brands/*) restent externes, la même règle pour tous les bancs
const PORT = Number(process.env.BANC_PORT) || 4797;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ext-qualite');
const DOSSIER = path.join(os.tmpdir(), 'banc-ext-qualite-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/); if (!m) throw new Error('ICON_PATHS introuvable');
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx'); fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const d = app.indexOf('const photoKey = (url) => {'); if (d < 0) throw new Error('photoKey introuvable');
  const genPk = path.join(DOSSIER, 'photokey.gen.js'); fs.writeFileSync(genPk, 'export ' + app.slice(d, app.indexOf('\n};\n', d) + 3) + '\n');
  esbuild.buildSync({ entryPoints: [path.join(RACINE, 'outils', 'ext-qualite', 'ecran.jsx')], bundle: true, outfile: path.join(DOSSIER, 'ecran.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    external: ['/brands/*'], alias: { 'vrm-icones-app': gen, 'vrm-photokey-app': genPk }, nodePaths: [NM], logLevel: 'error' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'ext-qualite', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((res) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
  if (/^\/brands\/[a-z]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { r.writeHead(200, { 'content-type': 'image/svg+xml' }); return r.end(fs.readFileSync(path.join(RACINE, 'public', u))); }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); }); s.listen(PORT, () => res(s)); });

(async () => {
  try { construire(); } catch (e) { console.log('❌ construction du banc impossible : ' + String(e.message).slice(0, 400)); process.exit(1); }
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of [390, 1512]) for (const sombre of [false, true]) {
    const tel = W < 600, T = `${W}${sombre ? ' sombre' : ''}`, suf = `${W}${sombre ? '-sombre' : ''}`;
    const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: 1512, height: 900 } }), deviceScaleFactor: tel ? 2 : 1, colorScheme: sombre ? 'dark' : 'light' });
    const ouvrir = async (vue, attente = 900) => {
      const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e).slice(0, 200)));
      await pg.goto(`http://localhost:${PORT}/?vue=${vue}${sombre ? '&theme=dark' : ''}`, { waitUntil: 'load' }); await pg.waitForTimeout(attente);
      return { pg, erreurs };
    };
    const largeur = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    const touche = (pg) => (tel ? pg.tap.bind(pg) : pg.click.bind(pg));
    console.log(`── ${T}`);
    // F — Ne plaisent pas
    { const { pg, erreurs } = await ouvrir('annonces');
      // (1er janv. 2027, v25) Depuis le 31 déc. (« trier par marque, par taille »), au TÉLÉPHONE, ce groupe vit dans la feuille de la vue
      // d'ensemble (« Détail », FeuilleRepartition `haut`) : on l'ouvre de SON geste ; à l'ordinateur il reste au-dessus de la liste.
      if (tel) { const d = await pg.$('[data-ens-detail]'); dit(!!d, `${T} F « Détail » est là`); if (d) { await d.click(); await pg.waitForTimeout(700); } dit(!!(await pg.$('[data-ens-haut] [data-froides]')), `${T} F la feuille porte le groupe`); }
      const g = await pg.$('[data-froides]');
      dit(!!g && (await g.getAttribute('data-froides')) === '2' && (await g.getAttribute('data-froides-ouvert')) === '0', `${T} F « Ne plaisent pas » : 2, replié par défaut`, g ? [await g.getAttribute('data-froides'), await g.getAttribute('data-froides-ouvert')] : 'absent');
      dit((await pg.$$('[data-froide]')).length === 0, `${T} F replié : aucune rangée (jamais une carte qui s’impose)`);
      await pg.screenshot({ path: path.join(SHOTS, `froides-replie-${suf}.png`) });
      const bascule = await pg.$('[data-froides] [aria-expanded], [data-froides] button');
      if (bascule) await bascule.click();
      await pg.waitForTimeout(250);
      const L = await pg.evaluate(() => [...document.querySelectorAll('[data-froide]')].map((e) => ({ id: e.getAttribute('data-froide'), vues: +e.getAttribute('data-froide-vues'), fav: +e.getAttribute('data-froide-favoris'), j: +e.getAttribute('data-froide-jours'), h: Math.round(e.getBoundingClientRect().height) })));
      dit(L.map((l) => l.id).join() === '2001,2003', `${T} F ouvert : 2001 (412 vues) puis 2003 (268 vues) ; ni 2004 (3 j) ni les 50`, L.map((l) => l.id));
      dit(L.length && L.every((l) => l.vues >= 150 && l.fav <= 1 && l.j >= 7 && l.h >= 44), `${T} F chaque rangée : ≥ 150 vues, ≤ 1 favori, ≥ 7 j, 44 px`, L);
      dit(!(await pg.$('.n-bouton[data-n-variante="plein"]')), `${T} F aucun bouton plein`);
      const gr = await pg.$('[data-froides]'); if (gr) await gr.scrollIntoViewIfNeeded();
      await pg.screenshot({ path: path.join(SHOTS, `froides-ouvert-${suf}.png`) });
      if (L.length) await touche(pg)('[data-froide="2001"]');
      dit((await pg.evaluate(() => document.documentElement.getAttribute('data-banc-fiche'))) === '2001', `${T} F un toucher ouvre LA fiche de l’annonce`);
      if (tel) dit((await largeur(pg)) <= 0, `${T} E aucun débordement horizontal (Annonces)`, await largeur(pg));
      dit(!erreurs.length, `${T} E aucune erreur de page (Annonces)`, erreurs);
      await pg.close(); }
    // D — Publiée deux fois : Garder celle-ci
    { const { pg, erreurs } = await ouvrir('photodouble');
      const G = await pg.evaluate(() => [...document.querySelectorAll('[data-photo-double-groupe]')].map((g) => [...g.querySelectorAll('[data-photo-double-annonce]')].map((a) => a.getAttribute('data-photo-double-annonce')).sort().join()));
      dit(G.length === 1 && G[0] === '2001,2002', `${T} D un groupe : 2001 et 2002 (même photo exacte) — jamais les 50 au même titre`, G);
      const b = await pg.$('[data-photo-double-garder="2001"]');
      const hb = b ? await b.evaluate((e) => Math.round(e.getBoundingClientRect().height)) : 0;
      dit(!!b && hb >= 44, `${T} D « Garder celle-ci » sur chaque annonce, 44 px`, hb);
      await pg.screenshot({ path: path.join(SHOTS, `deux-fois-${suf}.png`), fullPage: true });
      if (b) await touche(pg)('[data-photo-double-garder="2001"]');
      dit((await pg.evaluate(() => document.documentElement.getAttribute('data-banc-garder'))) === '2002', `${T} D garder 2001 ⇒ c’est 2002 qui part au panneau (sa suppression, confirmée là-bas)`);
      if (tel) dit((await largeur(pg)) <= 0, `${T} E aucun débordement horizontal (Photo en double)`, await largeur(pg));
      dit(!erreurs.length, `${T} E aucune erreur de page (Photo en double)`, erreurs);
      await pg.close(); }
    // P — Tes photos
    { const { pg, erreurs } = await ouvrir('photos', 300);
      await pg.waitForFunction(() => { const e = document.querySelector('[data-pap]'); return e && ['ok', 'revoir'].includes(e.getAttribute('data-pap-etat')) && e.getAttribute('data-pap-mesurees') === '4'; }, null, { timeout: 15000 }).catch(() => {});
      const e = await pg.evaluate(() => { const r = document.querySelector('[data-pap]'); return r ? { etat: r.getAttribute('data-pap-etat'), n: r.getAttribute('data-pap-n'), m: r.getAttribute('data-pap-mesurees'), ph: [...r.querySelectorAll('[data-pap-photo]')].map((x) => x.getAttribute('data-pap-photo') + ':' + x.getAttribute('data-pap-mots')) } : null; });
      dit(!!e && e.etat === 'revoir' && e.m === '4', `${T} P les 4 photos mesurées dans le navigateur, état « à revoir »`, e);
      dit(!!e && e.ph.join('|') === '2:sombre|3:petite|4:floue', `${T} P nommées : la 2e sombre, la 3e petite, la 4e floue ; la 1re rien`, e && e.ph);
      await pg.screenshot({ path: path.join(SHOTS, `tes-photos-${suf}.png`) });
      if (tel) dit((await largeur(pg)) <= 0, `${T} E aucun débordement horizontal (Tes photos)`, await largeur(pg));
      dit(!erreurs.length, `${T} E aucune erreur de page (Tes photos)`, erreurs);
      await pg.close(); }
    await ctx.close();
  }
  await nav.close(); srv.close();
  try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ko ? '❌' : '✅'} banc ext-qualite-app : ${ok} vert(s), ${ko} rouge(s) — captures dans ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
