process.env.BANC_LANGUE_LANCEMENT = '1';   // le verrou du lancement (français seul), pas les cinq langues ouvertes des bancs de traduction
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE PAYS À L'INSCRIPTION » (22 déc., international-22dec)
//  Vraie app (dist/), faux service d'inscription : ni compte ni e-mail de production, aucune écriture en base.
//  Il MESURE (attributs, corps de la demande, jamais un libellé) :
//   I1  le pays est DEVINÉ du navigateur pour pré-remplir (it-IT ⇒ IT ; fr-FR ⇒ FR), toujours montré ;
//   I2  il le change (Allemagne) : la demande d'inscription porte `data.pays = 'DE'`, et la langue envoyée reste celle
//       de l'app (le français : le choix de la langue est CACHÉ, §3) — le pays ne choisit jamais la langue ;
//   I3  aucun débordement à 390 ni à 1512 ; l'écran reste en français même pour un navigateur italien.
//  `SHOTS=dossier` : captures à REGARDER (§6.2).
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const dist = process.env.BANC_DIST || path.join(__dirname, '../../dist');
const SHOTS = process.env.SHOTS || '';
let ko = 0;
const dit = (ok, l, d) => { if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${l}${!ok && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); };
(async () => {
  const serveur = http.createServer((req, res) => {
    let f = new URL(req.url, 'http://localhost').pathname; if (f === '/' || !path.extname(f)) f = '/index.html';
    const p = path.join(dist, f); if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); }
    res.setHeader('Content-Type', p.endsWith('.js') ? 'text/javascript' : p.endsWith('.css') ? 'text/css' : p.endsWith('.html') ? 'text/html' : 'application/octet-stream'); res.end(fs.readFileSync(p));
  });
  await new Promise((r) => serveur.listen(0, '127.0.0.1', r)); const origine = 'http://127.0.0.1:' + serveur.address().port;
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const largeur of [390, 1512]) for (const [locale, attendu] of [['it-IT', 'IT'], ['fr-FR', 'FR']]) {
      const T = `${largeur} px · ${locale}`;
      const ctx = await nav.newContext({ viewport: { width: largeur, height: 900 }, locale, ...(largeur < 600 ? { isMobile: true, hasTouch: true } : {}) });
      const p = await ctx.newPage(); let corps = null; const errs = []; p.on('pageerror', (e) => errs.push(e.message));
      await p.route('**/*', async (r) => {
        const u = r.request().url(), json = (status, data) => r.fulfill({ status, json: data });
        if (u.includes('/auth/v1/signup')) { corps = r.request().postDataJSON(); return json(200, { id: '11111111-1111-4111-8111-111111111111' }); }
        if (u.includes('/auth/v1/settings')) return json(200, { external: {}, mailer_autoconfirm: false });
        if (u.includes('/rest/v1/')) { if (r.request().method() !== 'GET') return json(403, {}); return json(200, []); }
        if (u.includes('/api/')) return json(200, {});
        if (u.startsWith(origine + '/')) return r.continue(); return r.abort();
      });
      await p.goto(origine + '/?inscription');
      await p.locator('[data-inscription-pays]').waitFor({ timeout: 20000 }).catch(() => {});
      const devine = await p.locator('[data-inscription-pays]').getAttribute('data-inscription-pays').catch(() => null);
      dit(devine === attendu, `I1 ${T} : pays deviné du navigateur pour pré-remplir (${attendu}), montré`, devine);
      const lang = await p.evaluate(() => document.documentElement.lang || '');
      const bouton = await p.getByRole('button', { name: 'Créer mon compte', exact: true }).count();
      dit(bouton === 1, `I3 ${T} : l'écran reste en français (choix de la langue caché)`, { lang, bouton });
      if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `inscription-${largeur}-${locale}.png`), fullPage: true }); }
      if (attendu === 'IT') {
        await p.locator('[data-inscription-pays] select').selectOption('DE');
        await p.locator('input[type=email]').fill('client@exemple.test');
        await p.getByPlaceholder('Mot de passe', { exact: true }).fill('Secret1234');
        await p.getByRole('button', { name: 'Créer mon compte', exact: true }).click();
        for (let i = 0; i < 150 && !corps; i++) await p.waitForTimeout(20);
        dit(corps && corps.data && corps.data.pays === 'DE' && corps.data.langue === 'fr', `I2 ${T} : la demande porte le pays CHOISI (DE) et la langue de l'app (fr), jamais celle du pays`, corps && corps.data);
      }
      const r = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
      dit(r.sw <= r.cw + 1 && !errs.length, `I3 ${T} : aucun débordement, aucune erreur de page`, { ...r, errs });
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.message).slice(0, 200)); }
  finally { await nav.close(); await new Promise((r) => serveur.close(r)); }
  console.log(ko ? `\n❌ pays-inscription : ${ko} rouge(s)` : '\n✅ pays-inscription : tout est vert');
  process.exit(ko ? 1 : 0);
})();
