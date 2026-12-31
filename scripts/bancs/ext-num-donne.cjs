// ════════════════════════════════════════════════════════════════════════
//  BANC « N° DONNÉ TOUT SEUL, DANS LE PANNEAU » (30 déc. soir, décision de Julien : « Donner le N° tout seul » par défaut).
//  Le VRAI vrm-ui.js + vrm-badge.js (harnais de grand-panneau.cjs) ; le fond répond `numerosProposes` (forme de background.js) :
//   D1. défaut (toujours ≠ false) : AUCUNE carte à trancher ; une ligne discrète par N° donné (« Donné à Veste en jean »), sa plaque
//       FRAPPÉE une fois (vrm-frappe, `vrmNumFrappes` « panneau:142 ») ;
//   D2. rouvert (même stockage) : rien ne rejoue ;  D3. mouvement réduit : un fondu ;
//   D4. « Me demander à chaque fois » (toujours: false) : la carte « VRM propose un N° » revient, aucune ligne « donné » ;
//   D5. Paramètres → Numéros : l'interrupteur « Donner le N° tout seul », allumé.
//  Captures : captures/ext-num-donne/<largeur>-*.png — à REGARDER. Rien de réel : tout est inventé.
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const pw = require('playwright');
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const LOGO = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'logo-vrm-96.png'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-num-donne') : path.join(__dirname, 'captures', 'ext-num-donne');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const GP = fs.readFileSync(path.join(__dirname, 'grand-panneau.cjs'), 'utf8');
const i0 = GP.indexOf('const MIN = 60000'), i1 = GP.indexOf('const lire = (pg)');
// La réponse de `numerosProposes` est posée AVANT que le panneau démarre (le panneau la lit à l'ouverture) : `?np=<json>` dans l'URL.
const GP2 = GP.slice(i0, i1).replace("if (msg.action === 'etat') rep = copie(e);", "if (msg.action === 'numerosProposes' && /[?&]np=/.test(location.search)) rep = JSON.parse(decodeURIComponent(/[?&]np=([^&]*)/.exec(location.search)[1])); else if (msg.action === 'etat') rep = copie(e);");
if (GP2 === GP.slice(i0, i1)) throw new Error('harnais : ancre etat introuvable');
const { ouvrir } = new Function('BADGE', 'UI', 'LOGO', 'require', GP2 + '\nreturn { ouvrir, LISTES };')(BADGE, UI, LOGO, require);
const montrer = async (pg, mobile) => {
  const b = await pg.evaluate(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (mobile) await pg.touchscreen.tap(b.x, b.y); else { await pg.mouse.move(5, 5); await pg.mouse.move(b.x, b.y); await pg.mouse.click(b.x, b.y); }
  await pg.waitForTimeout(400);
};
const clic = async (pg, sel) => { await pg.evaluate((s) => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector(s); if (b) b.click(); }, sel); await pg.waitForTimeout(260); };

const brancher = (pg, store, rep) => pg.evaluate(({ store, rep }) => {
  window.__store = store;
  window.chrome.storage.local.get = (k, cb) => { const ks = Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || {}); const v = {}; for (const x of ks) if (x in window.__store) v[x] = JSON.parse(JSON.stringify(window.__store[x])); if (cb) setTimeout(() => cb(v), 0); return Promise.resolve(v); };
  window.chrome.storage.local.set = (o, cb) => { Object.assign(window.__store, JSON.parse(JSON.stringify(o))); if (cb) setTimeout(cb, 0); return Promise.resolve(); };
  const avant = window.chrome.runtime.sendMessage;
  window.chrome.runtime.sendMessage = (msg, cb) => { if (msg && msg.action === 'numerosProposes') { setTimeout(() => cb && cb(JSON.parse(JSON.stringify(rep))), 0); return; } return avant(msg, cb); };
}, { store, rep });
const lire = (pg) => pg.evaluate(() => {
  const r = document.getElementById('vrm-badge').shadowRoot;
  return { carte: !!r.querySelector('[data-num-proposes]:not([data-num-proposes="0"])'), lignes: [...r.querySelectorAll('[data-num-donne]')].map((e) => { const p = e.querySelector('.plaque'); return { id: e.getAttribute('data-num-donne'), t: e.textContent.replace(/\s+/g, ' ').trim(), cls: !!p && p.classList.contains('vrm-frappe'), f: p && p.getAttribute('data-frappe'), anim: p ? getComputedStyle(p).animationName : '' }; }), store: window.__store };
});
const DONNE = { ok: true, uid: '111', toujours: true, l: [], donnes: [{ id: '7001', n: '142', ti: 'Veste en jean', at: Date.now() - 60000 }] };
const MOI = { ok: true, uid: '111', toujours: false, l: [{ id: '7002', n: '143', ti: 'Basket blanche' }], donnes: [] };
const U = (r) => 'https://www.vinted.fr/catalog?np=' + encodeURIComponent(JSON.stringify(r));
const attendreLigne = (pg) => pg.waitForFunction(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-num-donne] .plaque[data-frappe]'), null, { timeout: 8000 }).catch(() => {});

async function un(nav, largeur, hauteur, mobile) {
  fs.mkdirSync(SORTIE, { recursive: true });
  const o = { scheme: 'dark', largeur, hauteur, mobile, apparence: 'sombre' };
  let t = await ouvrir(nav, Object.assign({}, o, { url: U(DONNE) })); await brancher(t.pg, {}, DONNE);
  await montrer(t.pg, mobile); await clic(t.pg, '[data-onglet-b="parametres"]'); await clic(t.pg, '[data-onglet-b="accueil"]');
  await attendreLigne(t.pg); await t.pg.waitForTimeout(250);
  await t.pg.screenshot({ path: path.join(SORTIE, `${largeur}-donne-frappe.png`) });
  await t.pg.waitForTimeout(800);
  const a = await lire(t.pg);
  await t.pg.screenshot({ path: path.join(SORTIE, `${largeur}-donne-fin.png`) });
  dit(!a.carte && a.lignes.length === 1 && /142/.test(a.lignes[0].t) && /Donné à Veste en jean/.test(a.lignes[0].t), `${largeur} D1 défaut : aucune carte, une ligne « N°142 · Donné à Veste en jean »`, a);
  dit(a.lignes[0] && a.lignes[0].cls && a.lignes[0].f === 'jouee' && a.lignes[0].anim === 'vrmFrappe' && Number((a.store.vrmNumFrappes || {})['panneau:142']) > 0, `${largeur} D1 la plaque est frappée une fois (vrmFrappe, « panneau:142 »)`, a);
  dit(!t.erreurs.length, `${largeur} D1 aucune erreur de page`, t.erreurs);
  const store = a.store; await t.ctx.close();
  t = await ouvrir(nav, Object.assign({}, o, { url: U(DONNE) })); await brancher(t.pg, store, DONNE);
  await montrer(t.pg, mobile); await clic(t.pg, '[data-onglet-b="parametres"]'); await clic(t.pg, '[data-onglet-b="accueil"]'); await attendreLigne(t.pg);
  const b = await lire(t.pg);
  dit(b.lignes[0] && !b.lignes[0].cls && b.lignes[0].f === 'deja', `${largeur} D2 rouvert : rien ne rejoue`, b.lignes); await t.ctx.close();
  t = await ouvrir(nav, Object.assign({}, o, { url: U(DONNE) })); await t.pg.emulateMedia({ reducedMotion: 'reduce' }); await brancher(t.pg, {}, DONNE);
  await montrer(t.pg, mobile); await clic(t.pg, '[data-onglet-b="parametres"]'); await clic(t.pg, '[data-onglet-b="accueil"]'); await attendreLigne(t.pg);
  const c = await lire(t.pg);
  dit(c.lignes[0] && c.lignes[0].anim === 'vrmFondu', `${largeur} D3 mouvement réduit : un fondu`, c.lignes); await t.ctx.close();
  t = await ouvrir(nav, Object.assign({}, o, { url: U(MOI) })); await brancher(t.pg, {}, MOI);
  await montrer(t.pg, mobile); await clic(t.pg, '[data-onglet-b="parametres"]'); await clic(t.pg, '[data-onglet-b="accueil"]');
  await t.pg.waitForFunction(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-num-proposes]'), null, { timeout: 8000 }).catch(() => {});
  const d = await lire(t.pg); await t.pg.screenshot({ path: path.join(SORTIE, `${largeur}-me-demander.png`) });
  dit(d.carte && !d.lignes.length, `${largeur} D4 « Me demander à chaque fois » : la carte « VRM propose un N° », aucune ligne « donné »`, d); await t.ctx.close();
  t = await ouvrir(nav, Object.assign({}, o, { url: U(DONNE) })); await brancher(t.pg, {}, DONNE);
  await montrer(t.pg, mobile); await clic(t.pg, '[data-onglet-b="parametres"]'); await clic(t.pg, '[data-par-groupe="compte"]'); await clic(t.pg, '[data-par-sous-b="numeros"]');
  await t.pg.waitForFunction(() => !!document.getElementById('vrm-badge').shadowRoot.querySelector('[data-np-reglage="on"]'), null, { timeout: 8000 }).catch(() => {});
  const e = await t.pg.evaluate(() => { const r = document.getElementById('vrm-badge').shadowRoot, s = r.querySelector('[data-np-reglage]'); return s ? { etat: s.getAttribute('data-np-reglage'), t: s.textContent.replace(/\s+/g, ' ').trim(), aria: (s.querySelector('[role="switch"]') || {}).getAttribute && s.querySelector('[role="switch"]').getAttribute('aria-checked') } : null; });
  await t.pg.screenshot({ path: path.join(SORTIE, `${largeur}-reglage.png`) });
  dit(e && e.etat === 'on' && e.aria === 'true' && /Donner le N° tout seul/.test(e.t), `${largeur} D5 Paramètres → Numéros : « Donner le N° tout seul », allumé`, e); await t.ctx.close();
}

(async () => {
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try { for (const [l, h, m] of [[1512, 900, false], [390, 844, true]]) { try { await un(nav, l, h, m); } catch (e) { dit(false, `${l} a tourné`, e && e.stack); } } } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-num-donne : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
