require('./_garde-reseau.cjs');   // rien ne joint la vraie base ni Internet
// ════════════════════════════════════════════════════════════════════════════
//  BANC « CODE DE L'E-MAIL TAPÉ FAUX » — 16 déc. (audit de l'inscription d'un nouveau).
//
//  Un nouveau crée son compte, reçoit l'e-mail de confirmation et TAPE le code (6 à 10
//  chiffres) dans « Vérifie ta boîte ». Une faute de frappe ⇒ GoTrue répond 403
//  `otp_expired` « Token has expired or is invalid » (forme réelle). L'app disait
//  « Lien expiré ou déjà utilisé… colle le PLUS RÉCENT » : il n'a collé aucun lien, il
//  a tapé un code — il cherchait un lien qui n'existe pas. Le banc exige, à 390 px
//  (tactile) et 1512 px, en français ET en anglais :
//   1. le bouton parle d'un CODE dès que le champ ne porte que des chiffres ;
//   2. un code faux dit « code incorrect ou expiré » (la clé cx.lien.codeFaux, rendue
//      dans la langue), jamais le texte du lien expiré ;
//   3. le code juste ouvre l'app (le champ disparaît) ;
//   4. aucune erreur JavaScript.
//  Aucune fixture : un faux GoTrue, une base vide, un vendeur inventé.
//  Usage : npm run build ; BANC_PORT=6411 node scripts/bancs/inscription-code-faux.cjs
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');

const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 6411;
const SORTIE = process.env.BANC_SORTIE || path.join(require('os').tmpdir(), 'banc-inscription-code');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const UID = '99999999-8888-7777-6666-555555555555', EMAIL = 'lea@exemple.test';
const TEXTES = {
  fr: { faux: /Code incorrect ou expiré/, lien: /Lien expiré|colle le PLUS RÉCENT/, bouton: /Confirmer le code/ },
  en: { faux: /Wrong or expired code/, lien: /Link expired|paste the MOST RECENT/, bouton: /Confirm the code/ },
};

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + detail : ''}`); } };

const srv = http.createServer((q, r) => {
  let f = decodeURIComponent(q.url.split('?')[0]);
  if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end('nope'); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  r.end(fs.readFileSync(p));
});

async function scenario(nav, largeur, langue) {
  const tel = largeur < 600;
  const ctx = await nav.newContext(tel ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : { viewport: { width: largeur, height: 950 } });
  const pg = await ctx.newPage();
  const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 160)));
  await pg.addInitScript((lg) => { try { localStorage.setItem('vrm_langue', lg); } catch (_) {} }, langue);
  let verifie = 'faux';
  await pg.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await pg.route('**/auth/v1/**', (route) => {
    const u = new URL(route.request().url());
    const j = (st, b) => route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify(b) });
    if (/\/settings$/.test(u.pathname)) return j(200, { external: { email: true, google: false, discord: false }, disable_signup: false, mailer_autoconfirm: false });
    if (/\/signup$/.test(u.pathname)) return j(200, { id: UID, aud: 'authenticated', role: '', email: EMAIL, confirmation_sent_at: new Date().toISOString(), identities: [{ id: UID }], user_metadata: {} });
    if (/\/verify$/.test(u.pathname)) {
      if (verifie !== 'ok') return j(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' });
      return j(200, { access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, token_type: 'bearer', user: { id: UID, email: EMAIL, email_confirmed_at: new Date().toISOString(), created_at: new Date().toISOString(), factors: [] } });
    }
    if (/\/factors|\/user$/.test(u.pathname)) return j(200, { id: UID, email: EMAIL, factors: [] });
    return j(200, { access_token: 'jeton-de-banc', refresh_token: 'r', expires_in: 3600, user: { id: UID, email: EMAIL } });
  });
  await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '*/0' }, body: r.request().method() === 'GET' ? '[]' : '[]' }));
  await pg.route('**/api/**', (r) => {
    const u = r.request().url();
    const json = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (/mode=confidentialite/.test(u)) return json({ ok: true, uid: UID });
    if (/mode=abonnement/.test(u)) return json({ ok: true, configure: false, obligatoire: false, proprietaire: false, acces: true, essaiDispo: false });
    return json({});
  });
  const v = `${largeur}-${langue}`;
  await pg.goto(`http://localhost:${PORT}/`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-cta="inscription"]', { timeout: 30000 });
  await pg.click('[data-cta="inscription"]');
  await pg.waitForSelector('#vrm-cx-password', { timeout: 30000 });
  const prenom = await pg.$('#vrm-cx-prenom, input[autocomplete="given-name"]'); if (prenom) await prenom.fill('Léa');
  await pg.fill('input[type="email"]', EMAIL);
  await pg.fill('#vrm-cx-password', 'Sneakers2026');
  await pg.click('[data-auth-valider]');
  const champ = pg.locator('.vrm-cx-aide-confirmation input');
  await champ.waitFor({ timeout: 15000 }).catch(() => {});
  if (!(await champ.count())) { dit(false, `${v} : le champ du code est affiché après l'inscription`); await ctx.close(); return; }
  await champ.fill('123 456');
  const bouton = pg.locator('.vrm-cx-aide-confirmation button').first();
  const libelle = (await bouton.innerText()).trim();
  dit(TEXTES[langue].bouton.test(libelle), `${v} : des chiffres dans le champ ⇒ le bouton parle d'un code`, `« ${libelle} »`);
  await bouton.click();
  await pg.waitForTimeout(1500);
  if (!fs.existsSync(SORTIE)) fs.mkdirSync(SORTIE, { recursive: true });
  await pg.screenshot({ path: path.join(SORTIE, `${v}-code-faux.png`) });
  const t = await pg.evaluate(() => document.body.innerText);
  dit(TEXTES[langue].faux.test(t), `${v} : un code faux est dit « code incorrect ou expiré »`, (t.match(TEXTES[langue].lien) || ['(ni l’un ni l’autre)'])[0]);
  dit(!TEXTES[langue].lien.test(t), `${v} : jamais « lien expiré » à qui a tapé un code`, (t.match(TEXTES[langue].lien) || [''])[0]);
  verifie = 'ok';
  await champ.fill('654321');
  await bouton.click();
  await pg.waitForTimeout(3000);
  dit(!(await pg.locator('.vrm-cx-aide-confirmation input').count()), `${v} : le code juste ouvre l'app`);
  dit(!erreurs.length, `${v} : aucune erreur JavaScript`, erreurs.slice(0, 2).join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('❌ dist/ absent — lance d’abord `npm run build`.'); process.exit(1); }
  await new Promise((res, rej) => { srv.once('error', rej); srv.listen(PORT, res); });
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [largeur, langue] of [[390, 'fr'], [1512, 'fr'], [390, 'en'], [1512, 'en']]) {
      try { await scenario(nav, largeur, langue); } catch (e) { dit(false, `${largeur}-${langue}`, e.message.slice(0, 200)); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
