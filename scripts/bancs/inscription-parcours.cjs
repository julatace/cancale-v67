require('./_garde-reseau.cjs');   // rien ne joint la vraie base ni Internet
// ════════════════════════════════════════════════════════════════════════════
//  BANC « INSCRIPTION : TOUS LES CHEMINS DU LIEN » (18 déc., inscription-connexion)
//
//  Julien : « les codes de confirmation, les liens de connexion, tout ne marchait pas ».
//  Mesuré dans les journaux de Supabase le 12 déc. : le lien de confirmation touché
//  confirme le compte (GET /verify 303), le même rouvert 13 s plus tard revient en
//  `otp_expired`. Et sur iPhone, VRM installé sur l'écran d'accueil n'a PAS le même
//  stockage que Safari, où Mail ouvre le lien. Le banc sert la VRAIE forme de GoTrue
//  (fragment `#access_token=…&type=signup`, `#error=access_denied&error_code=otp_expired`,
//  400 `email_not_confirmed` sur /token) et exige, en 390 tactile sombre (fr) et en
//  1512 clair (en) :
//   A. lien touché AILLEURS : l'app restée sur « Vérifie ton e-mail » se connecte SEULE
//      au retour (focus), sans rien retaper (POST /token, puis l'app) ;
//   B. lien ouvert dans un AUTRE navigateur : « adresse confirmée » (une phrase, pas une
//      alerte), l'adresse déjà tapée ; la session du lien n'est PAS adoptée ;
//   C. lien déjà servi : une phrase qui dit le geste (« connecte-toi »), pas une alerte ;
//      puis la connexion d'un compte pas confirmé ouvre l'étape du code ET un code neuf
//      part tout seul (POST /resend, type signup, une fois) ;
//   D. l'étape du code dit aussi « ou touche le bouton de l'e-mail ».
//  Usage : npm run build ; BANC_PORT=6413 node scripts/bancs/inscription-parcours.cjs
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 6413;
const SORTIE = process.env.BANC_SORTIE || path.join(require('os').tmpdir(), 'banc-inscription-parcours');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2', '.webp': 'image/webp' };
const UID = '99999999-8888-7777-6666-555555555555', EMAIL = 'lea@exemple.test', MDP = 'Sneakers2026';

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]);
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  r.end(fs.readFileSync(p));
});

// Le faux GoTrue : `etat.confirme` dit si l'adresse a été confirmée (par le lien, ailleurs).
async function brancher(pg, etat) {
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await pg.route('**/auth/v1/**', async (route) => {
    const req = route.request(), u = new URL(req.url());
    let corps = {}; try { corps = JSON.parse(req.postData() || '{}'); } catch (_) {}
    const j = (st, b) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    const session = () => ({ access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, token_type: 'bearer', user: { id: UID, email: EMAIL, email_confirmed_at: new Date().toISOString(), created_at: new Date().toISOString(), identities: [{ provider: 'email' }], factors: [] } });
    if (/\/settings$/.test(u.pathname)) return j(200, { external: { email: true, google: false, discord: false }, disable_signup: false, mailer_autoconfirm: false });
    if (/\/signup$/.test(u.pathname)) return j(200, { id: UID, aud: 'authenticated', role: '', email: EMAIL, confirmation_sent_at: new Date().toISOString(), identities: [{ id: UID }], user_metadata: {} });
    if (/\/resend$/.test(u.pathname)) { etat.resend.push(corps); return j(200, {}); }
    if (/\/token$/.test(u.pathname) && u.searchParams.get('grant_type') === 'password') {
      etat.token++;
      if (!etat.confirme) return j(400, { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' });
      return j(200, session());
    }
    if (/\/token$/.test(u.pathname)) return j(200, session());
    if (/\/verify$/.test(u.pathname)) return j(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
    if (/\/user$/.test(u.pathname)) return j(200, { id: UID, email: EMAIL, email_confirmed_at: new Date().toISOString(), factors: [] });
    if (/\/factors/.test(u.pathname)) return j(200, []);
    return j(200, {});
  });
  await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: '[]' }));
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    const json = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (/mode=confidentialite/.test(u)) return json({ ok: true, uid: UID });
    if (/mode=abonnement/.test(u)) return json({ ok: true, configure: false, obligatoire: false, proprietaire: false, acces: true, essaiDispo: false });
    return json({});
  });
}

async function contexte(nav, vue) {
  const tel = vue.largeur < 600;
  const ctx = await nav.newContext({ ...(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: vue.largeur, height: 950 } }), colorScheme: vue.sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage(); await require('./_case-majeur.cjs').cocherMajeur(pg);
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.addInitScript(({ lg, sombre }) => { try { localStorage.setItem('vrm_langue', lg); localStorage.setItem('vinted_dark', JSON.stringify(!!sombre)); localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); } catch (_) {} }, { lg: vue.langue, sombre: vue.sombre });
  const etat = { confirme: false, token: 0, resend: [] };
  await brancher(pg, etat);
  if (!fs.existsSync(SORTIE)) fs.mkdirSync(SORTIE, { recursive: true });
  const nom = `${vue.largeur}-${vue.sombre ? 'sombre' : 'clair'}-${vue.langue}`;
  const cliche = (n) => pg.screenshot({ path: path.join(SORTIE, `${nom}-${n}.png`) }).catch(() => {});
  return { ctx, pg, etat, erreurs, nom, cliche };
}
const dansApp = (pg) => pg.evaluate(() => !document.querySelector('[data-connexion]') && !document.querySelector('[data-code-email]') && !!document.querySelector('#root') && document.querySelector('#root').children.length > 0);

// A. lien touché ailleurs ⇒ l'app se connecte seule au retour.
async function ailleurs(nav, vue) {
  const { ctx, pg, etat, erreurs, nom, cliche } = await contexte(nav, vue);
  await pg.goto(`http://localhost:${PORT}/?inscription`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('#vrm-cx-password', { timeout: 30000 });
  await pg.fill('input[type="email"]', EMAIL);
  await pg.fill('#vrm-cx-password', MDP);
  await pg.click('[data-auth-valider]');
  await pg.waitForSelector('[data-code-email] [data-code-champ]', { timeout: 15000 }).catch(() => {});
  await pause(700);
  await cliche('A1-code');
  const ouLien = await pg.locator('[data-code-oulien]').count();
  dit(ouLien === 1, `${nom} D : l'étape du code dit aussi « ou touche le bouton de l'e-mail »`);
  // Le lien est touché dans Safari / sur un autre appareil : Supabase confirme l'adresse. Puis il revient sur VRM.
  etat.confirme = true;
  await pg.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); });
  // (1er janv.) On attend l'app elle-même, pas un délai fixe : la session relue puis la page rechargée (20 s au plus).
  let app = false;
  for (let i = 0; i < 40 && !app; i++) { await pause(500); app = etat.token >= 1 && await dansApp(pg).catch(() => false) && await pg.evaluate(() => !!document.querySelector('.vrm-app-shell, [data-parcours-nouveau], .pps-visite')).catch(() => false); }
  await cliche('A2-retour');
  dit(etat.token >= 1 && app, `${nom} A : lien touché ailleurs ⇒ au retour, l'app se connecte seule`, JSON.stringify({ token: etat.token, app }));
  dit(!erreurs.length, `${nom} A : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
  await ctx.close();
}

// B. lien de confirmation ouvert dans un AUTRE navigateur (aucune demande notée ici).
async function autreNavigateur(nav, vue) {
  const { ctx, pg, erreurs, nom, cliche } = await contexte(nav, vue);
  await pg.goto(`http://localhost:${PORT}/#access_token=jeton-du-lien&expires_at=${Math.floor(Date.now() / 1000) + 3600}&expires_in=3600&refresh_token=r-lien&token_type=bearer&type=signup`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-connexion]', { timeout: 30000 }).catch(() => {});
  await pause(900);
  await cliche('B-autre-navigateur');
  const lu = await pg.evaluate(() => ({ info: !!document.querySelector('[data-auth-info]'), alerte: (document.querySelector('[data-connexion] [role="alert"]') || {}).innerText || '',
    email: (document.querySelector('[data-connexion] input[type="email"]') || {}).value || '', session: !!localStorage.getItem('vrm_session'), hash: location.hash }));
  dit(lu.info && !lu.alerte, `${nom} B : autre navigateur ⇒ « adresse confirmée », pas une alerte`, JSON.stringify(lu));
  dit(lu.email === EMAIL, `${nom} B : l'adresse est déjà tapée`, JSON.stringify(lu));
  dit(!lu.session && !/access_token/.test(lu.hash), `${nom} B : la session du lien n'est pas adoptée, l'adresse nettoyée`, JSON.stringify(lu));
  dit(!erreurs.length, `${nom} B : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
  await ctx.close();
}

// C. lien déjà servi, puis connexion d'un compte pas confirmé ⇒ code neuf envoyé seul.
async function dejaServi(nav, vue) {
  const { ctx, pg, etat, erreurs, nom, cliche } = await contexte(nav, vue);
  await pg.goto(`http://localhost:${PORT}/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-connexion]', { timeout: 30000 }).catch(() => {});
  await pause(900);
  await cliche('C1-lien-deja-servi');
  const lu = await pg.evaluate(() => ({ info: (document.querySelector('[data-auth-info]') || {}).innerText || '', alerte: (document.querySelector('[data-connexion] [role="alert"]') || {}).innerText || '' }));
  dit(!!lu.info && !lu.alerte, `${nom} C : lien déjà servi ⇒ une phrase qui dit le geste, pas une alerte`, JSON.stringify(lu));
  await pg.fill('input[type="email"]', EMAIL);
  await pg.fill('#vrm-cx-password', MDP);
  await pg.click('[data-auth-valider]');
  await pg.waitForSelector('[data-code-email] [data-code-champ]', { timeout: 15000 }).catch(() => {});
  await pause(1500);
  await cliche('C2-code-neuf');
  const etape = await pg.locator('[data-code-email]').count();
  dit(etape === 1, `${nom} C : compte pas confirmé ⇒ l'étape du code`);
  dit(etat.resend.length === 1 && etat.resend[0].type === 'signup' && etat.resend[0].email === EMAIL, `${nom} C : un code neuf part tout seul, une fois`, JSON.stringify(etat.resend));
  const attente = await pg.evaluate(() => { const e = document.querySelector('[data-code-attente]'); return e ? Number(e.getAttribute('data-code-attente')) : null; });
  dit(attente != null && attente >= 50, `${nom} C : « Renvoyer » attend ensuite (pas de double envoi)`, String(attente));
  dit(!erreurs.length, `${nom} C : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — lance d’abord `npm run build`.'); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    const vues = (process.env.VUES || '390-sombre-fr,1512-clair-en').split(',').filter(Boolean).map((v) => { const [l, t, lg] = v.split('-'); return { largeur: Number(l), sombre: t === 'sombre', langue: lg }; });
    for (const vue of vues) {
      for (const f of [ailleurs, autreNavigateur, dejaServi]) { try { await f(nav, vue); } catch (e) { dit(false, `${f.name} ${vue.largeur}`, e.message.slice(0, 200)); } }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
