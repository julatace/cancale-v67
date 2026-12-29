// ════════════════════════════════════════════════════════════════════════
//  BANC « LA FRAPPE DU N° DANS L'EXTENSION » (29 déc., v18-extnum) — comme l'app (src/natif/frappeNumero.js) : un N° que VRM vient de
//  donner SEUL est frappé UNE fois par N° et par endroit. Le VRAI vrm-ui.js + vrm-badge.js (harnais de grand-panneau.cjs) et le VRAI
//  vinted-capture.js dans une fausse page Vinted ; `chrome.storage.local` tenu par le banc (il survit à la réouverture et au rechargement).
//   N1. l'île du panneau : un lot `numerotes` (« 7001:128 », « 7002:129 ») écrit chaque N° (`<span data-n>N° 128</span>`), frappé
//       (classe `vrm-frappe`, animation `vrmFrappe`), noté dans `vrmNumFrappes` ;
//   N2. le panneau rouvert (nouvelle page, même stockage) : le même N° n'est PAS refrappé ;
//   N3. `prefers-reduced-motion` : un fondu (`vrmFondu`), aucun reflet ;
//   N4. la pastille sur Vinted : seul le N° donné seul (`vrmNumNeufs`) est frappé, un N° ancien jamais ; noté « page:128 » ;
//   N5. la page rechargée (même stockage) : rien ne rejoue ; N6. 400 entrées au plus, une entrée de plus de 48 h oubliée.
//  Captures : captures/ext-num-frappe/<largeur>-*.png — à REGARDER. `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : rouge.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const CAPTURE = fs.readFileSync(path.join(EXT, 'vinted-capture.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-num-frappe') : path.join(__dirname, 'captures', 'ext-num-frappe');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
const { ouvrir } = new Function('BADGE', 'UI', 'LOGO', 'require', GP.slice(i0, i1) + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);

// Le stockage tenu par le banc, et le lot du fond (forme de `annoncerCapte` : n, ids « <annonce>:<N°> »).
const brancherIle = (pg, store, lotId) => pg.evaluate(({ store, lotId }) => {
  window.__store = store;
  window.chrome.storage.local.get = (k, cb) => { const ks = Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || {}); const v = {}; for (const x of ks) if (x in window.__store) v[x] = JSON.parse(JSON.stringify(window.__store[x])); if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); };
  window.chrome.storage.local.set = (o, cb) => { Object.assign(window.__store, JSON.parse(JSON.stringify(o))); if (cb) setTimeout(cb, 0); return Promise.resolve(); };
  const avant = window.chrome.runtime.sendMessage;
  window.chrome.runtime.sendMessage = (msg, cb) => {
    if (msg && msg.action === 'capteLot') { setTimeout(() => cb && cb({ ok: true, lot: { lot: lotId, p: 'vinted', compte: '111', nom: 'shop_sophie', relie: false, n: { numerotes: 2 }, ids: { numerotes: ['7001:128', '7002:129'] }, at: Date.now(), maj: Date.now(), vu: false } }), 0); return; }
    return avant(msg, cb);
  };
}, { store, lotId });
const lireIle = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot, c = r.querySelector('.capte');
  const spans = [...r.querySelectorAll('.capte [data-capte-nums] > [data-n]')];
  return { vue: !!(c && !c.hidden), spans: spans.map((e) => ({ n: e.getAttribute('data-n'), t: e.textContent, cls: e.classList.contains('vrm-frappe'), f: e.getAttribute('data-frappe'), anim: getComputedStyle(e).animationName, apres: getComputedStyle(e, '::after').content })), store: window.__store };
});

async function ile(nav, largeur, hauteur, mobile) {
  fs.mkdirSync(SORTIE, { recursive: true });
  // N1
  let t = await ouvrir(nav, { scheme: 'dark', largeur, hauteur, mobile, apparence: 'sombre' });
  await brancherIle(t.pg, {}, 'L1');
  await t.pg.waitForFunction(() => { const r = document.getElementById('vrm-badge').shadowRoot; return !!r.querySelector('.capte [data-capte-nums]'); }, null, { timeout: 6000 }).catch(() => {});
  await t.pg.waitForTimeout(260);
  await t.pg.screenshot({ path: path.join(SORTIE, `${largeur}-ile-frappe.png`) });
  await t.pg.waitForTimeout(700);
  const a = await lireIle(t.pg);
  await t.pg.screenshot({ path: path.join(SORTIE, `${largeur}-ile-fin.png`) });
  dit(a.vue && a.spans.length === 2 && a.spans[0].t === 'N° 128' && a.spans[1].n === '129', `${largeur} N1 l'île écrit chaque N° donné seul (« N° 128 », « N° 129 »)`, a.spans);
  dit(a.spans.length === 2 && a.spans.every((x) => x.cls && x.f === 'jouee' && x.anim === 'vrmFrappe'), `${largeur} N1 chaque N° est frappé (vrm-frappe, animation vrmFrappe)`, a.spans);
  const m = (a.store && a.store.vrmNumFrappes) || {};
  dit(Number(m['128']) > 0 && Number(m['129']) > 0, `${largeur} N1 noté dans vrmNumFrappes { "<N°>": ts }`, m);
  dit(!t.erreurs.length, `${largeur} N1 aucune erreur de page`, t.erreurs);
  const store = a.store; await t.ctx.close();
  // N2 : rouvert, même stockage, un nouveau lot qui redit les mêmes N°
  t = await ouvrir(nav, { scheme: 'dark', largeur, hauteur, mobile, apparence: 'sombre' });
  await brancherIle(t.pg, store, 'L2');
  await t.pg.waitForFunction(() => { const r = document.getElementById('vrm-badge').shadowRoot; return !!r.querySelector('.capte [data-capte-nums] [data-frappe]'); }, null, { timeout: 6000 }).catch(() => {});
  await t.pg.waitForTimeout(200);
  const b = await lireIle(t.pg);
  dit(b.spans.length === 2 && b.spans.every((x) => !x.cls && x.f === 'deja' && x.anim !== 'vrmFrappe'), `${largeur} N2 panneau rouvert : aucun N° refrappé`, b.spans);
  await t.ctx.close();
  // N3 : mouvement réduit
  t = await ouvrir(nav, { scheme: 'dark', largeur, hauteur, mobile, apparence: 'sombre' });
  await t.pg.emulateMedia({ reducedMotion: 'reduce' });
  await brancherIle(t.pg, {}, 'L3');
  await t.pg.waitForFunction(() => { const r = document.getElementById('vrm-badge').shadowRoot; return !!r.querySelector('.capte [data-capte-nums] [data-frappe]'); }, null, { timeout: 6000 }).catch(() => {});
  await t.pg.waitForTimeout(100);
  const c = await lireIle(t.pg);
  dit(c.spans.length === 2 && c.spans.every((x) => x.cls && x.anim === 'vrmFondu' && (x.apres === 'none' || x.apres === 'normal')), `${largeur} N3 mouvement réduit : un fondu, aucun reflet`, c.spans);
  await t.ctx.close();
}

// ── La pastille sur Vinted : le VRAI vinted-capture.js dans une fausse page ──
async function page(nav, largeur, hauteur, mobile, store, reduit) {
  const ctx = await nav.newContext(Object.assign({ viewport: { width: largeur, height: hauteur }, reducedMotion: reduit ? 'reduce' : 'no-preference' }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  const PIX = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
  await pg.route('**/*', (r) => /\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PIX })
    : r.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;font-family:sans-serif;background:#fff"><header style="height:64px;border-bottom:1px solid #ddd;padding:20px">Mon dressing</header><main style="display:grid;grid-template-columns:repeat(${mobile ? 2 : 4},1fr);gap:12px;padding:16px">${['7001', '7003', '7004', '7005'].map((id) => `<div style="position:relative"><a href="/items/${id}-paire" style="display:block"><img src="/p${id}.png" style="width:100%;height:200px;object-fit:cover;background:#cfd8dc;display:block"></a><p>Article ${id}</p></div>`).join('')}</main></body></html>` }));
  await pg.goto('https://www.vinted.fr/member/111');
  await pg.evaluate(({ store, ui, cap }) => {
    window.__store = store;
    window.chrome = { runtime: { id: 'ext', lastError: null, getURL: (p) => '/' + p, sendMessage: (msg, cb) => { let rep = { ok: true }; if (msg && msg.action === 'numeros') rep = { ok: true, items: { 7001: '128', 7003: '55' }, convs: {}, txs: {} }; else if (msg && msg.action === 'reserverNumero') rep = { ok: false }; setTimeout(() => cb && cb(rep), 0); } },
      storage: { local: { get: (k, cb) => { const ks = Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || {}); const v = {}; for (const x of ks) if (x in window.__store) v[x] = JSON.parse(JSON.stringify(window.__store[x])); if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); }, set: (o, cb) => { Object.assign(window.__store, JSON.parse(JSON.stringify(o))); if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener() {} } } };
    for (const js of [ui, cap]) { const s = document.createElement('script'); s.textContent = js; document.documentElement.appendChild(s); }
  }, { store, ui: UI, cap: CAPTURE });
  await pg.waitForFunction(() => document.querySelectorAll('[data-vrm-num-pour]').length >= 2, null, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(300);
  const r = await pg.evaluate(() => ({ p: [...document.querySelectorAll('[data-vrm-num-pour]')].map((e) => ({ t: e.textContent, n: e.getAttribute('data-n'), cls: e.classList.contains('vrm-frappe'), f: e.getAttribute('data-frappe'), anim: getComputedStyle(e).animationName })), store: window.__store }));
  return { ctx, pg, r, erreurs };
}
async function pastille(nav, largeur, hauteur, mobile) {
  const neufs = { vrmNumNeufs: { 128: Date.now() - 5 * 60000 } };
  let p = await page(nav, largeur, hauteur, mobile, JSON.parse(JSON.stringify(neufs)), false);
  await p.pg.screenshot({ path: path.join(SORTIE, `${largeur}-pastille.png`) });
  const a = p.r, un = a.p.find((x) => /128/.test(x.t)), vieux = a.p.find((x) => /55/.test(x.t));
  dit(un && un.cls && un.f === 'jouee' && un.anim === 'vrmFrappe' && un.n === '128', `${largeur} N4 la pastille du N° donné seul est frappée`, a.p);
  dit(vieux && !vieux.cls && !vieux.f, `${largeur} N4 un N° ancien n'est jamais frappé`, a.p);
  dit(a.store.vrmNumFrappes && Number(a.store.vrmNumFrappes['page:128']) > 0 && !('page:55' in a.store.vrmNumFrappes), `${largeur} N4 noté « page:128 » (un endroit, un N°)`, a.store.vrmNumFrappes);
  dit(!p.erreurs.length, `${largeur} N4 aucune erreur de page`, p.erreurs);
  const store = a.store; await p.ctx.close();
  p = await page(nav, largeur, hauteur, mobile, store, false);
  const b = p.r.p.find((x) => /128/.test(x.t));
  dit(b && !b.cls && b.f === 'deja', `${largeur} N5 page rechargée : rien ne rejoue`, p.r.p);
  await p.ctx.close();
  p = await page(nav, largeur, hauteur, mobile, JSON.parse(JSON.stringify(neufs)), true);
  const c = p.r.p.find((x) => /128/.test(x.t));
  dit(c && c.cls && c.anim === 'vrmFondu', `${largeur} N3 la pastille sous mouvement réduit : un fondu`, p.r.p);
  await p.ctx.close();
}
async function bornes(nav) {
  const ctx = await nav.newContext(); const pg = await ctx.newPage();
  await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>b</title>' }));
  await pg.goto('https://www.vinted.fr/');
  const r = await pg.evaluate(async (ui) => {
    const t = Date.now(), m = { vieux: t - 49 * 3600000 }; for (let i = 0; i < 450; i++) m[String(1000 + i)] = t - (450 - i) * 1000;
    window.__store = { vrmNumFrappes: m };
    window.chrome = { runtime: { id: 'ext', lastError: null }, storage: { local: { get: (k, cb) => setTimeout(() => cb({ vrmNumFrappes: JSON.parse(JSON.stringify(window.__store.vrmNumFrappes)) }), 0), set: (o, cb) => { Object.assign(window.__store, JSON.parse(JSON.stringify(o))); setTimeout(cb, 0); } } } };
    const s = document.createElement('script'); s.textContent = ui; document.documentElement.appendChild(s);
    const F = globalThis.VRM_FRAPPE; if (!F) return null;
    const [a, b] = await Promise.all([F.aFrapper(['77'], 'ile'), F.aFrapper(['77'], 'ile')]);
    const s2 = window.__store.vrmNumFrappes; return { a, b, n: Object.keys(s2).length, vieux: 'vieux' in s2, dernier: '77' in s2, premier: '1000' in s2 };
  }, UI);
  dit(r && r.n === 400 && !r.vieux && r.dernier && !r.premier, 'N6 vrmNumFrappes : 400 entrées au plus, plus de 48 h oubliée, les plus anciennes partent', r);
  dit(r && r.a.length === 1 && r.b.length === 0, 'N6 deux pastilles du même N° au même instant : une seule frappe', r);
  await ctx.close();
}

(async () => {
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [largeur, hauteur, mobile] of [[1512, 900, false], [390, 844, true]]) {
      try { await ile(nav, largeur, hauteur, mobile); } catch (e) { dit(false, `${largeur} île a tourné`, e && e.stack); }
      try { await pastille(nav, largeur, hauteur, mobile); } catch (e) { dit(false, `${largeur} pastille a tourné`, e && e.stack); }
    }
    try { await bornes(nav); } catch (e) { dit(false, 'bornes a tourné', e && e.stack); }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-num-frappe : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
