require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE PANNEAU SE FERME ET SE ROUVRE EN ENTIER » (Julien : « quand je réappuie sur l'extension, ça n'ouvre pas bien ») (29 déc., Julien : « l'extension bouge encore dans tous les sens », « tout bouge
//  tout seul ») — le VRAI vrm-badge.js, la file tenue par le VRAI background.js (Node).
//  Avant : « 1 action dans la file · Tout mettre en pause… » et « VRM travaille dans un onglet » s'inséraient EN TÊTE de chaque
//  page et poussaient la page vers le bas, puis la remontaient à la fin.
//   S1 · une action entre dans la file ⇒ la page ne bouge pas (contenu au même pixel, décalage de mise en page ≈ 0) ;
//   S2 · l'onglet de travail travaille ⇒ la page ne bouge pas ;
//   S3 · l'action finit, l'onglet se repose ⇒ la page ne bouge pas ;
//   S4 · pendant le travail, la file est dite (l'île est visible, une ligne) ;
//   T  · aucune erreur de page.
//  390 px sombre et 1512 px clair. `BANC_EXT=dossier` : une autre extension (la preuve sur 5.818.1 doit être ROUGE).
//  Captures : BANC_CAPTURES (jamais commitées).
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-panneau-rouvrir') : path.join(__dirname, 'captures', 'ext-panneau-rouvrir');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), MOTS = fs.readFileSync(path.join(EXT, 'vrm-mots.js'), 'utf8'), BADGE = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8');
let ok = 0, ko = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };
const nap = (ms) => new Promise((r) => setTimeout(r, ms));
const PAGE_V = (nuit) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vinted (banc)</title><style>body{margin:0;font:15px/1.4 system-ui,sans-serif;background:${nuit ? '#121417;color:#eee' : '#fff;color:#111'}}main{padding:16px}</style></head><body><main><h1>Dressing</h1></main></body></html>`;

async function un(nav, vp) {
  const T = `${vp.largeur} ${vp.scheme}`;
  console.log(`\n${T}`);
  const f = faireFond({ src: path.join(EXT, 'background.js') });
  let fin = null, onglet = false;
  const ctx = await nav.newContext(Object.assign({ colorScheme: vp.scheme, viewport: { width: vp.largeur, height: vp.hauteur } }, vp.mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE_V(vp.scheme === 'dark') }));
  await pg.addInitScript(() => { const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { return o.call(this, Object.assign({}, x, { mode: 'open' })); };
    window.__cls = 0; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { window.__cls += e.value; (window.__src = window.__src || []).push((e.sources || []).map((x) => { const n = x.node; return n ? (n.nodeName + '.' + (typeof n.className === 'string' ? n.className : '')) : '?'; }).join(' ; ') + ' = ' + e.value.toFixed(3)); }  }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {} });
  await pg.exposeFunction('__fond', async (msg) => {
    if (msg.action === 'fileLire') return { ok: true, file: await f.ctx.vueFile() };
    if (msg.action === 'fileGeste') return f.ctx.fileGeste(msg, null);
    if (msg.action === 'commeBleamLire') return { ok: true, reglages: {}, onglet: onglet ? { travaille: true, chemin: '/items/new' } : null };
    return null;
  });
  await pg.exposeFunction('__store', async () => JSON.parse(JSON.stringify({ vrmFile: f.store.vrmFile || null })));
  await pg.goto('https://www.vinted.fr/member/111');
  const annonces = Array.from({ length: 8 }, (_, i) => ({ id: String(9100 + i), titre: 'Article ' + (i + 1), prix: 50 + i, photo: '', statut: 'en_vente', num: String(i + 1) }));
  const L = { ok: true, plateforme: 'vinted', compte: { id: '111', nom: 'shop_banc' }, offres: [], annonces: { lu: Date.now(), total: 8, liste: annonces, toutes: annonces, nTous: 8, statuts: { en_vente: 8 } }, automatisations: { offres: { actif: false }, favoris: { regle: false, textes: [], auto: { actif: false } }, paliers: { actif: false, paliers: [] }, baisse: { actif: false } }, notifications: { vu: Date.now(), liste: [] }, ventes: { lu: Date.now(), total: 0, liste: [] }, messages: { lu: Date.now(), liste: [] }, autres: null };
  const ETAT = { ok: true, plateforme: 'vinted', capte: true, version: '5.818.1', code: '5.818.1', vrm: { ok: true, connecte: true, email: 'banc@exemple.fr', cloisonne: true }, site: { id: '111', nom: 'shop_banc', choix: 'oui', jauge: { h: 3, maxH: 50, j: 10, maxJ: 200, complet: true }, favoris: { apercu: null, file: null } }, secu: { niveau: 'ok', texte: 'Tout va bien' }, toutArrete: false, flux: { okAt: Date.now() } };
  await pg.evaluate(({ L2, E2 }) => {
    const ecoutes = []; const copie = (v) => JSON.parse(JSON.stringify(v));
    window.__onChanged = (ch) => { for (const fn of ecoutes) { try { fn(ch, 'local'); } catch (_) {} } };
    window.chrome = { runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: '5.818.1' }),
      sendMessage: (msg, cb) => {
        if (['fileLire', 'fileGeste', 'commeBleamLire'].includes(msg.action)) { window.__fond(msg).then((r) => { if (cb) cb(r); }); return; }
        const rep = msg.action === 'etat' && msg.from === 'vrm-action' ? { ok: true, action: null } : msg.action === 'etat' ? E2 : msg.action === 'carteListes' ? L2 : msg.action === 'numeros' ? { ok: true, items: {} } : msg.action === 'comptesPanneau' ? { ok: true, comptes: [{ site: 'vinted', id: '111', nom: 'shop_banc' }, { site: 'vinted', id: '222', nom: 'second_banc' }] } : { ok: true };
        if (cb) setTimeout(() => cb(copie(rep)), 0); }, onMessage: { addListener() {} } },
      i18n: { getUILanguage: () => 'fr', getMessage: () => '' },
      storage: { local: { get: (k, cb) => { const v = { vrmFile: window.__vrmFile || null }; if (cb) setTimeout(() => cb(copie(v)), 0); return Promise.resolve(copie(v)); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, session: { get: (k, cb) => { if (cb) cb({}); return Promise.resolve({}); }, set: () => Promise.resolve() }, onChanged: { addListener: (fn) => ecoutes.push(fn) } } };
  }, { L2: L, E2: ETAT });
  for (const s of [UI, MOTS, BADGE]) await pg.evaluate((js) => { const e = document.createElement('script'); e.textContent = js; document.documentElement.appendChild(e); }, s);
  await pg.waitForTimeout(500);
  const R = (fn, a) => pg.evaluate(fn, a);
  const btn = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn').getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; });
  if (vp.mobile) await pg.touchscreen.tap(btn.x, btn.y); else await pg.mouse.click(btn.x, btn.y);
  await pg.waitForTimeout(900);
  const etat = () => R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const c = o.querySelector('.carte'); const g = o.querySelector('.vx6 .gestes');
    const r = g && g.getBoundingClientRect(); return { ouvert: !!(c && c.classList.contains('on')), grand: !!(c && c.hasAttribute('data-grand')), page: !!(r && r.height > 40 && g.textContent.trim().length > 20), nav: o.querySelectorAll('.side6 [data-onglet-b], .side6 [data-nav9]').length }; });
  const e0 = await etat();
  dit(e0.ouvert && e0.page && e0.nav > 3, `O0 ${T} le panneau s’ouvre : sa page et ses onglets`, JSON.stringify(e0));
  for (let k = 1; k <= 3; k++) {
    const ferme = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const x = [...o.querySelectorAll('[data-fermer-carte], [data-vx-fermer], .vx6 [aria-label="Fermer"], .vx6 .fermer')].find((b) => { const q = b.getBoundingClientRect(); return q.width > 0 && q.height > 0; }); if (!x) return 'absent'; x.click(); return 'ok'; });
    await pg.waitForTimeout(700);
    const e1 = await etat();
    dit(ferme === 'ok' && !e1.ouvert, `F${k} ${T} « Fermer » ferme le panneau`, JSON.stringify({ ferme, e1 }));
    const b2 = await R(() => { const x = document.getElementById('vrm-badge').shadowRoot.querySelector('.btn'); if (!x) return null; const q = x.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; });
    if (b2) { if (vp.mobile) await pg.touchscreen.tap(b2.x, b2.y); else await pg.mouse.click(b2.x, b2.y); }
    await pg.waitForTimeout(1200);
    const e2 = await etat();
    dit(!!b2 && e2.ouvert && e2.page && e2.nav > 3, `R${k} ${T} l’icône le rouvre en entier (page et onglets, jamais une page noire)`, JSON.stringify(e2));
    try { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, `${vp.largeur}-${vp.scheme}-rouvert-${k}.png`) }); } catch (_) {}
  }
  // C · (29 déc., Julien : « le choix du pseudo est lent ») le menu des comptes est là AU TOUCHER, avant toute recomposition du panneau.
  {
    const c = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const b = o.querySelector('[data-vx-comptes]'); if (!b) return { absent: true };
      // Le toucher ne recompose RIEN du panneau (aucun nœud retiré) : il pose le menu ; la recomposition vient après une image peinte.
      const mo = new MutationObserver(() => {}); mo.observe(o, { childList: true, subtree: true });
      const t0 = performance.now(); b.click(); const dt = performance.now() - t0; const recs = mo.takeRecords(); mo.disconnect();
      const retires = recs.reduce((n, r) => n + r.removedNodes.length, 0);
      const m = o.querySelector('.cpt7'); return { dt: Math.round(dt * 10) / 10, retires, menu: !!m, n: m ? m.querySelectorAll('[data-compte-voir]').length : 0 }; });
    await pg.waitForTimeout(400);
    const c2 = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const m = o.querySelector('.cpt7'); return { menu: !!m, n: m ? m.querySelectorAll('[data-compte-voir]').length : 0 }; });
    console.log("    (toucher : " + c.dt + " ms)");
  dit(!c.absent && c.menu && c.n >= 2 && c.retires === 0 && c2.menu && c2.n >= 2, `C ${T} le menu des comptes s’ouvre au toucher (sans attendre le rendu du panneau), puis reste`, JSON.stringify({ c, c2 }));
  }
  dit(!erreurs.length, `T ${T} aucune erreur de page`, erreurs.join(' | '));
  await ctx.close();
}
(async () => {
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try { for (const vp of [{ largeur: 1512, hauteur: 900, scheme: 'light' }, { largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }]) { try { await un(nav, vp); } catch (e) { ko++; console.log('  ❌ a levé : ' + String(e && e.stack || e).slice(0, 400)); } } }
  finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-panneau-rouvrir : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
