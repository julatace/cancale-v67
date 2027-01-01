// ════════════════════════════════════════════════════════════════════════════
//  OUVRIR LE VRAI PANNEAU SUR LA BOUTIQUE INVENTÉE (images du Chrome Web Store, 1er janv. 2027)
//  Le paquet photographié est CELUI DE LA BOUTIQUE : une copie de l'extension avec PAQUET_BOUTIQUE = true (`boutiquer`, la
//  même fonction que le zip), pour ne jamais montrer un automatisme que la boutique n'a pas.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const RACINE = path.join(__dirname, '..');
// L'heure de la boutique inventée : un jeudi, 18 h 30 à Paris. Les mêmes images quelle que soit l'heure où on les fabrique, et
// « vendu aujourd'hui » a toujours sa journée. L'horloge est DÉCALÉE (elle avance), dans Node, dans le fond et dans la page.
process.env.TZ = 'Europe/Paris';
const DECALAGE = Date.parse('2026-12-17T18:30:00+01:00') - Date.now();
const decaler = (D, d) => { const V = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + d); } static now() { return D.now() + d; } }; return V; };
globalThis.Date = decaler(Date, DECALAGE);
const COPIE = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-vitrine-'));
fs.cpSync(path.join(RACINE, 'vinted-sync-extension'), COPIE, { recursive: true });
{ const f = path.join(COPIE, 'background.js'); fs.writeFileSync(f, require('./zip-extension.cjs').boutiquer(fs.readFileSync(f, 'utf8'))); }
process.env.BANC_EXT = COPIE;
process.on('exit', () => fs.rmSync(COPIE, { recursive: true, force: true }));
const P = require('./bancs/_pont-panneau.cjs'), D = require('./_boutique-donnees.cjs'), T = require('./bancs/ext-tour-complet.cjs');

async function navigateur(chromium) { return chromium.launch({ executablePath: '/opt/pw-browsers/chromium', env: process.env, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] }); }
/** Le panneau ouvert, en `langue`, dans une fenêtre de largeur × hauteur, à `zoom` points par pixel. */
async function panneau(nav, { langue = 'fr', largeur, hauteur, zoom = 2, store = {}, lignes = null } = {}) {
  const nouveau = nav.newContext.bind(nav);
  const n2 = new Proxy(nav, { get: (o, k) => (k === 'newContext' ? async (x) => { const c = await nouveau({ ...x, deviceScaleFactor: zoom, reducedMotion: 'reduce', timezoneId: 'Europe/Paris' }); await c.addInitScript(`window.Date = (${decaler})(Date, ${DECALAGE})`); return c; } : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) });
  const T0 = Date.now(), d = D.lignes(T0, langue), abo = await T.vrmDe('plein');
  const ctx = { T0, d };
  let m = null;
  const st = typeof store === 'function' ? store(ctx) : store;
  m = await P.monde({ lignes: Object.assign(d.lignes, lignes ? lignes(ctx) : {}), vrm: async (q) => (q.mode === 'abonnement' ? abo : m ? m.sv.vrm(q) : null), store: { vrmApparence: 'sombre', vrmChoixComptes: { [D.UID]: { choix: 'oui', login: D.NOM, at: T0 - D.J } }, ...st } });
  require('vm').runInContext(`globalThis.Date = (${decaler})(Date, ${DECALAGE})`, m.f.ctx);
  for (const c of Object.keys(m.base.lignes)) if (/harvest_222/.test(c)) delete m.base.lignes[c];
  { const lire = m.f.ctx.getStoredAccounts; m.f.ctx.getStoredAccounts = async (...a) => (await lire(...a)).filter((c) => String(c.vinted_user_id) === D.UID).map((c) => ({ ...c, login: D.NOM })); }
  m.base.notifs.splice(0, 99, ...d.notifs); m.base.items.splice(0, 99, ...d.items);
  const t = await P.ouvrir(n2, m, { largeur, hauteur, langue, scheme: 'dark', robot: true, complet: true });
  await t.pg.route(/vinted\.net\/banc/, (r) => { const b = D.octets(d.C, r.request().url()); return b ? r.fulfill({ status: 200, contentType: 'image/webp', body: b }) : r.fallback(); });
  t.m = m; t.T0 = T0; t.d = d; t.calme = () => T.calme(t.pg);
  await t.montrer(); await t.calme();
  // Touche un élément VISIBLE du panneau, comme un doigt ; rend faux s'il n'existe pas.
  t.touche = async (sel) => { const ok = await t.pg.evaluate((s) => { const r = document.getElementById('vrm-badge').shadowRoot; const b = [...r.querySelectorAll(s)].find((x) => x.getClientRects().length); if (b) b.click(); return !!b; }, sel); await t.calme(); return ok; };
  return t;
}
module.exports = { navigateur, panneau, D, RACINE };
