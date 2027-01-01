require('./_garde-reseau.cjs');
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC — LA CAISSE FERMÉE, À L'ÉCRAN (1er janv. 2027) : la VRAIE app et le VRAI api/compte.js, interrupteur absent.
//   C1 un client : les offres et leurs prix restent lisibles, « pas encore ouvert » dit, aucun « S'abonner », aucun essai, aucune
//      remise — même en touchant une carte ; C2 le propriétaire : « Mon compte » et « Ouvrir les paiements » nomment l'interrupteur.
//     BANC_DIST=<dist> BANC_CAPTURES=<dossier> node scripts/bancs/caisse-fermee.cjs
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const { creerMonde, appeler, brancherEnv, remplirMentions } = require(path.join(__dirname, '..', '_monde-paiement.cjs'));
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT) || 4561;
const CAPTURES = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-caisse-fermee');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).split('\n')[0].slice(0, 200)); } };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

(async () => {
  const ex = await import('file://' + path.join(RACINE, 'src', 'exempleDonnees.js'));
  const exBase = await import('file://' + path.join(RACINE, 'src', 'exempleBase.js'));
  const jeu = ex.jeuExemple(Date.now());
  const main = jeu.lignes.find((l) => l.id === 'main');
  if (main) main.data.vrm_configuration = { etat: 'fait', at: new Date().toISOString(), statut: null, version: 1 };
  const M = creerMonde({ proprio: ex.UID_EXEMPLE, obligatoire: false });
  brancherEnv(M, { STRIPE_SECRET_KEY: 'sk_live_monde' }); delete process.env.VRM_PAIEMENTS_OUVERTS;   // tout est prêt, SAUF l'interrupteur
  await remplirMentions(RACINE);
  global.fetch = M.fetch;
  const compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default;
  const jeton = (id, email) => { const j = `eyJhbGciOiJub25lIn0.${b64({ sub: id, email, exp: Math.floor(Date.now() / 1000) + 3600 })}.sig`; M.users[j] = { id, email, created_at: new Date().toISOString() }; return j; };
  const PROPRIO = { id: ex.UID_EXEMPLE, email: 'proprio@exemple.test' }; PROPRIO.jeton = jeton(PROPRIO.id, PROPRIO.email);
  const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const cgv = fs.readFileSync(path.join(RACINE, 'public', 'legal', 'cgv.html'), 'utf8');
  const CLIENTE = { id: '11111111-1111-4111-8111-111111111111', email: 'cliente@exemple.test' }; CLIENTE.jeton = jeton(CLIENTE.id, CLIENTE.email);
  async function ouvrir({ qui = PROPRIO, largeur = 1512, sombre = false, vue = 'reglages', proprio = true }) {
    const mobile = largeur < 600;
    const ctx = await nav.newContext({ viewport: { width: largeur, height: mobile ? 844 : 950 }, isMobile: mobile, hasTouch: mobile, colorScheme: sombre ? 'dark' : 'light' });
    const pg = await ctx.newPage();
    const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
    const session = { access_token: qui.jeton, refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: qui.id, email: qui.email } };
    await pg.addInitScript(({ s, vue, sombre }) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_mfa_plus_tard_' + s.user.id, String(Date.now())); localStorage.setItem('vrm_reglages_vue', vue); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: new Date().toISOString() })); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ at: Date.now() })); } catch (_) {} }, { s: session, vue, sombre });
    await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue());
    await pg.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ access_token: qui.jeton, refresh_token: 'r', expires_in: 3600, user: session.user }) }));
    await pg.route('**/rest/v1/**', async (r) => {
      const u = r.request().url(), m = r.request().method();
      if (/rpc\/vrm_acces/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ obligatoire: false, proprietaire: proprio, acces: true, lecture: true }) });
      if (/\/rpc\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: 'null' });
      const url = new URL(u), table = url.pathname.slice('/rest/v1/'.length).split('/')[0];
      const t = table === 'app_data' ? { lignes: jeu.lignes } : table === 'vinted_accounts' ? { lignes: jeu.comptes } : { lignes: [] };
      const x = exBase.servirTable(t, { methode: m, url: url.pathname + url.search, entetes: r.request().headers(), corps: r.request().postData(), owner: ex.UID_EXEMPLE });
      return r.fulfill({ status: x.status, headers: x.headers, body: x.status === 204 || x.body == null ? '' : (typeof x.body === 'string' ? x.body : JSON.stringify(x.body)) });
    });
    await pg.route('**/legal/cgv.html', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: cgv }));
    await pg.route('**/api/**', async (r) => {
      const q = r.request(), url = new URL(q.url());
      if (url.pathname === '/api/compte' && /^(abonnement|parrainage|factures|places-lancement|checkout|essai-sans-carte)$/.test(url.searchParams.get('mode') || '')) {
        const res = await appeler(compte, { method: q.method(), query: Object.fromEntries(url.searchParams), headers: q.headers(), corps: q.postData() });
        const corps = res.corps || {};
        // Un VENDEUR : la base ne le dit pas propriétaire (rpc ci-dessus) ; la route non plus.
        return r.fulfill({ status: res.code || 200, contentType: 'application/json', body: JSON.stringify(proprio ? corps : { ...corps, proprietaire: false, ouverture: undefined }) });
      }
      return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await pg.goto(`http://localhost:${PORT}/${vue === 'admin' ? '?tab=administration&onglet=paiements' : '?tab=settings' + (vue === 'abonnement' ? '&vue=abonnement' : '')}`, { waitUntil: 'domcontentloaded' });
    await pg.waitForTimeout(3800);
    return { ctx, pg, erreurs };
  }
  const tap = async (pg, sel, mobile) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded(); if (mobile) await l.tap(); else await l.click(); };
  const capture = (pg, nom) => pg.screenshot({ path: path.join(CAPTURES, nom + '.png') }).catch(() => {});

  try {
    for (const [largeur, sombre] of [[390, false], [1440, true]]) {
      const T = `${largeur}${sombre ? ' sombre' : ''}`;
      await essaie('C1 ' + T, async () => {
        M.appels.length = 0;
        const { ctx, pg, erreurs } = await ouvrir({ qui: CLIENTE, proprio: false, largeur, sombre, vue: 'abonnement' });
        await pg.locator('[data-abonnement]:not([data-abonnement="chargement"])').first().waitFor({ timeout: 20000 });
        await pg.waitForTimeout(800);
        const lire = () => pg.evaluate(() => { const w = document.querySelector('[data-abonnement]'); return { etat: w.getAttribute('data-abonnement'), t: w.innerText, cartes: w.querySelectorAll('.co-carte').length, note: (document.querySelector('[data-caisse-fermee]') || {}).innerText || '',
          payer: document.querySelectorAll('[data-sabonner]').length, essai: document.querySelectorAll('[data-essai-sans-carte]').length, places: document.querySelectorAll('[data-places-premiers],[data-places-lancement]').length, ferme: document.querySelectorAll('[data-forfait-ferme]').length, deborde: document.documentElement.scrollWidth - innerWidth }; });
        const a = await lire(); await capture(pg, `client-${largeur}`);
        dit(a.etat === 'sans' && a.cartes >= 3 && /9,99/.test(a.t) && /19,99/.test(a.t) && /24,99/.test(a.t), `${T} · les offres et leurs prix restent lisibles`, a.etat + ' ' + a.cartes);
        dit(/Le paiement n’est pas encore ouvert : VRM reste gratuit pour l’instant, rien n’a été prélevé\./.test(a.note), '  la phrase est dite', a.note);
        dit(!a.payer && !a.essai && !a.places && !/jours? gratuits?|S’abonner/.test(a.t), '  ni « S’abonner », ni essai, ni remise', JSON.stringify([a.payer, a.essai, a.places]));
        const b = pg.locator('[data-forfait-choisir="pro"]').first();
        if (await b.count()) { await b.scrollIntoViewIfNeeded(); await b.click(); await pg.waitForTimeout(600); }
        const c = await lire(); await capture(pg, `client-choisi-${largeur}`);
        dit(c.ferme === 1 && !c.payer && !c.essai, '  une carte touchée : « pas encore ouvert », toujours aucun paiement', JSON.stringify([c.ferme, c.payer]));
        dit(a.deborde <= 0 && !erreurs.length, '  rien ne déborde, aucune erreur', erreurs.join('|'));
        dit(!M.appels.some((x) => /api\.stripe\.com/.test(x.u)), '  aucun appel à Stripe', JSON.stringify(M.appels.filter((x) => /stripe/.test(x.u)).slice(0, 3)));
        await ctx.close();
      });
      await essaie('C2 ' + T, async () => {
        let { ctx, pg, erreurs } = await ouvrir({ largeur, sombre, vue: 'abonnement' });
        await pg.locator('[data-abonnement="proprietaire"]').first().waitFor({ timeout: 20000 });
        const e = await pg.evaluate(() => ({ t: document.body.innerText, n: (document.querySelector('[data-proprio-paiement]') || { getAttribute: () => null }).getAttribute('data-proprio-paiement') }));
        dit(e.n === '1' && !erreurs.length, `${T} · « Mon compte » : un seul geste reste`, e.n + erreurs.join('|'));
        await tap(pg, '[data-proprio-paiement] button', largeur < 600); await pg.waitForTimeout(700);
        const d = await pg.evaluate(() => ({ k: [...document.querySelectorAll('[data-proprio-etape]')].map((x) => x.dataset.proprioEtape), visible: (document.querySelector('[data-proprio-etape="caisse"]') || {}).innerText || '', t: (document.querySelector('[data-caisse-fermee]') || {}).textContent || '' })); await capture(pg, `mon-compte-${largeur}`);
        dit(d.k.join() === 'caisse' && /ouvre les paiements/.test(d.visible) && /VRM_PAIEMENTS_OUVERTS/.test(d.t), '  c’est la caisse, avec le mot à dire', JSON.stringify(d).slice(0, 300));
        await ctx.close();
        ({ ctx, pg, erreurs } = await ouvrir({ largeur, sombre, vue: 'admin' }));
        // Au téléphone, l'Administration s'ouvre sur ses sections.
        const sec = pg.locator('[data-admin-onglet="paiements"]').first(); if (!(await pg.locator('[data-ouvrir-paiements]').count()) && await sec.count()) { await sec.scrollIntoViewIfNeeded(); await sec.click(); }
        const l = pg.locator('[data-etape-paiement="caisse"]').first(); await l.waitFor({ timeout: 15000 });
        await l.scrollIntoViewIfNeeded(); await l.locator('button').click(); await pg.waitForTimeout(300); await capture(pg, `ouvrir-paiements-${largeur}`);
        const o = await l.innerText();
        dit(/À faire/.test(o) && /VRM_PAIEMENTS_OUVERTS/.test(o) && /valeur 1/.test(o) && /Redeploy/.test(o), '  « Ouvrir les paiements » : l’interrupteur « À faire », et où cliquer', o.slice(0, 300));
        await ctx.close();
      });
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
