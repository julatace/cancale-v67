require('./_garde-reseau.cjs');   // rien ne joint la vraie base ni Internet
require('./_porte-banc.cjs');
// BANC « L'ESSAI N'EST PROMIS QUE SI LE PAIEMENT EST OUVERT » (1er janv. 2027) — accueil et /tarifs, 5 langues, 390 et 1440.
// Le serveur répond `paiementOuvert` true, false, ou ne répond pas. Seul `true` laisse dire « 3 jours gratuits » et « Essayer … ».
//   BANC_DIST=<dist> SHOTS=<dossier> LANGUES=fr BANC_PORT=… node scripts/bancs/essai-selon-paiement.cjs
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const RAC = path.join(__dirname, '..', '..'), DIST = process.env.BANC_DIST || path.join(RAC, 'dist');
const PORT = Number(process.env.BANC_PORT || 9851), SHOTS = process.env.SHOTS || '';
const LANGUES = (process.env.LANGUES || 'fr,en,es,it,de').split(',');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.json': 'application/json' };
let etat = true, ok = 0, ko = 0;
const dit = (v, quoi, detail) => { if (v) { ok++; console.log('OK  ' + quoi); } else { ko++; console.log('KO  ' + quoi + (detail ? ' — ' + detail : '')); } };
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x');
  if (u.pathname.startsWith('/api/')) {
    if (u.searchParams.get('mode') === 'places-lancement' && etat !== null) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ ok: true, paiementOuvert: etat, prixGaranti: false, proLePlusUtilise: false, iaEnLigne: false, lancement: null })); }
    r.writeHead(503); return r.end('{}');
  }
  let f = path.join(DIST, u.pathname === '/' ? 'index.html' : u.pathname);
  if (!f.startsWith(DIST)) { r.writeHead(403); return r.end(); }
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) f = fs.existsSync(f + '.html') ? f + '.html' : path.join(DIST, 'index.html');
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
// Le texte du dictionnaire EST la référence (une traduction reformulée ne casse pas le banc).
const mot = (l, cle) => { for (const f of [`${l}/cartesOffres.js`, `${l}-accueil.js`]) { const s = fs.readFileSync(path.join(RAC, 'src/i18n/langues', f), 'utf8'); const m = s.match(new RegExp('"' + cle.replace(/\./g, '\\.') + '": (?:"([^"]*)"|\\{ one: "[^"]*", other: "([^"]*)" \\})')); if (m) return (m[1] || m[2]).replace('{n}', '3'); } throw new Error('clé absente ' + cle); };
(async () => {
  await new Promise((f) => srv.listen(PORT, '127.0.0.1', f));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  for (const e of [false, null, true]) for (const W of [390, 1440]) for (const l of LANGUES) for (const page of ['/', '/tarifs']) {
    etat = e;
    const ctx = await nav.newContext({ viewport: { width: W, height: 900 }, locale: l, deviceScaleFactor: 1 });
    await ctx.addInitScript((x) => { try { localStorage.setItem('vrm_langue', x); } catch (_) {} }, l);
    const pg = await ctx.newPage(); const err = []; pg.on('pageerror', (x) => err.push(String(x)));
    const q = `[${page} ${W} ${l} paiement=${e}]`;
    try {
      await pg.goto(`http://127.0.0.1:${PORT}${page}?langue=${l}`, { waitUntil: 'load' });
      await pg.waitForSelector('[data-offre-cta="extension"]', { state: 'attached', timeout: 30000 }); await pg.waitForTimeout(700);
      const v = await pg.evaluate(() => ({ lang: document.documentElement.lang, txt: document.body.textContent.replace(/\s+/g, ' '), boutons: [...document.querySelectorAll('[data-offre-cta]')].map((b) => [b.dataset.offreCta, b.textContent.trim(), b.scrollWidth <= b.clientWidth + 1]), suites: [...document.querySelectorAll('.co-suite')].map((x) => x.textContent), large: document.documentElement.scrollWidth <= innerWidth + 1, ferme: !!document.querySelector('[data-paiement-ferme]') }));
      const dedans = (c) => v.txt.includes(mot(l, c));
      const promis = ['co.essai3', ...(page === '/' ? ['accueil.risque.essai'] : [])], ouverture = ['co.essaiOuverture', ...(page === '/' ? ['accueil.risque.essaiOuverture'] : [])];
      for (const c of e === true ? promis : ouverture) dit(dedans(c), `${q} dit « ${mot(l, c)} »`, v.lang);
      for (const c of e === true ? ouverture : promis) dit(!dedans(c), `${q} ne dit pas « ${mot(l, c)} »`);
      const att = mot(l, e === true ? 'co.essayer' : 'co.choisirNom').replace('{nom}', 'Starter');
      dit(v.boutons.some((b) => b[0] === 'extension' && b[1] === att), `${q} bouton « ${att} »`, JSON.stringify(v.boutons));
      dit(v.boutons.every((b) => b[2]) && v.large, `${q} rien ne déborde`);
      if (page === '/tarifs' && e === false) dit(v.ferme, `${q} « Le paiement n'est pas encore ouvert »`);
      // La ligne du parrainage (toujours affichée) ne promet pas de jours : elle disait « 3 jours offerts ».
      if (page === '/') dit(!/(^|\D)3(\D|$)/.test(await pg.locator('[data-parrainage]').first().textContent()), `${q} le parrainage ne promet pas de jours`);
      dit(!err.length, `${q} aucune erreur`, err.join('|'));
      if (SHOTS && l === 'fr') { fs.mkdirSync(SHOTS, { recursive: true }); const n = `${page === '/' ? 'accueil' : 'tarifs'}-${W}-${e}`; await pg.screenshot({ path: path.join(SHOTS, n + '.png') }); await pg.locator('.co-grille').first().scrollIntoViewIfNeeded(); await pg.waitForTimeout(900); await pg.screenshot({ path: path.join(SHOTS, n + '-cartes.png') }); }
    } catch (x) { dit(false, `${q} page lue`, String(x).slice(0, 160)); }
    await ctx.close();
  }
  await nav.close(); srv.close(); console.log(`\n${ok} OK, ${ko} KO`); process.exit(ko ? 1 : 0);
})();
