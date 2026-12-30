require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA PAGE DU PANNEAU NE SAUTE PLUS » (29 déc., Julien : « l'extension bouge encore dans tous les sens », « tout bouge
//  tout seul ») — le VRAI vrm-badge.js, la file tenue par le VRAI background.js (Node).
//  Avant : « 1 action dans la file · Tout mettre en pause… » et « VRM travaille dans un onglet » s'inséraient EN TÊTE de chaque
//  page et poussaient la page vers le bas, puis la remontaient à la fin.
//   S1 · une action entre dans la file ⇒ la page ne bouge pas (contenu au même pixel, décalage de mise en page ≈ 0) ;
//   S2 · l'onglet de travail travaille ⇒ la page ne bouge pas ;
//   S3 · l'action finit, l'onglet se repose ⇒ la page ne bouge pas ;
//   S4 · pendant le travail, la file est dite — 30 déc. : par la PASTILLE d'activité de l'en-tête (le nombre lu dans la vraie file),
//        plus aucune bande en bas ni en tête de page ;
//   P1 · touchée, la pastille ouvre la fenêtre : chaque ligne de la VRAIE file (`vueFile`) y est, celle qui passe dite « en cours » ;
//   P2 · un geste marche DANS la fenêtre : « retirer » une action en attente la retire de la vraie file, la fenêtre reste ouverte ;
//   P3 · « Tout mettre en pause » est dans la fenêtre ; Échap la ferme et rend le focus à la pastille ;
//   T  · aucune erreur de page.
//  390 px sombre et 1512 px clair. `BANC_EXT=dossier` : une autre extension (la preuve sur 5.818.1 doit être ROUGE).
//  Captures : BANC_CAPTURES (jamais commitées).
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-ile-sans-saut') : path.join(__dirname, 'captures', 'ext-ile-sans-saut');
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
        const rep = msg.action === 'etat' && msg.from === 'vrm-action' ? { ok: true, action: null } : msg.action === 'etat' ? E2 : msg.action === 'carteListes' ? L2 : msg.action === 'numeros' ? { ok: true, items: {} } : { ok: true };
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
  const pousser = async () => { const s = await R(() => window.__store ? window.__store() : null); await R((st) => { window.__vrmFile = st.vrmFile; window.__onChanged({ vrmFile: { newValue: st.vrmFile } }); }, s); await pg.waitForTimeout(5000); };
  // Ce qui est mesuré : la page elle-même (le premier bloc de `.gestes`) et tout décalage de mise en page.
  const mesure = () => R(() => { const o = document.getElementById('vrm-badge').shadowRoot; const g = o.querySelector('.vx6 .gestes'); const r = g && g.getBoundingClientRect();
    const ile = o.querySelector('[data-act30]'); const ir = ile && ile.getBoundingClientRect(), bas = o.querySelector('.ile7:not([hidden])');
    return { y: r ? Math.round(r.top) : null, cls: Math.round(window.__cls * 1000) / 1000, file: !!(ile && ir.height > 0 && ile.closest('.tete6')), n: ile ? Number(ile.getAttribute('data-act30-n')) : null, etat: ile ? ile.getAttribute('data-act30-etat') : null, fileH: ir ? Math.round(ir.height) : 0, src: (window.__src || []).slice(-6), enTete: !!o.querySelector('.ext6 [data-file-bande], .ext6 [data-onglet-travail]'), bas: !!(bas && bas.getBoundingClientRect().height > 0) }; });
  const m0 = await mesure();
  const c0 = m0.cls;
  const p = f.ctx.dansFile({ sorte: 'republier', site: 'vinted', uid: '111', num: '253' }, () => new Promise((ok2) => { fin = () => ok2({ accepte: true, etape: 'fait' }); }));
  await nap(200); await pousser();
  const m1 = await mesure();
  dit(m0.y != null && m1.y === m0.y && m1.cls - c0 < 0.05, `S1 ${T} une action entre dans la file : la page ne bouge pas`, JSON.stringify({ m0, m1 }));
  const vraie = async () => (await R(() => window.__store())).vrmFile;
  const lignesFond = async () => { const v = await pg.evaluate(() => new Promise((ok3) => chrome.runtime.sendMessage({ from: 'vrm-badge', action: 'fileLire' }, ok3))); return (v && v.file && v.file.lignes) || []; };
  const L1 = await lignesFond();
  dit(m1.file && m1.fileH <= 44 && m1.n === L1.length && L1.length === 1 && m1.etat === 'cours' && !m1.enTete && !m1.bas, `S4 ${T} la file est dite par la pastille de l'en-tête (le nombre de la vraie file), aucune bande`, JSON.stringify({ m1, L1: L1.length }));
  try { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, `${vp.largeur}-${vp.scheme}-travail.png`) }); } catch (_) {}
  // P1-P3 — la fenêtre de la pastille, sur la VRAIE file.
  const toucher = async (sel) => { const b = await R((q) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(q); if (!e) return null; const x = e.getBoundingClientRect(); return { x: x.left + x.width / 2, y: x.top + x.height / 2 }; }, sel); if (!b) return false; if (vp.mobile) await pg.touchscreen.tap(b.x, b.y); else await pg.mouse.click(b.x, b.y); await pg.waitForTimeout(600); return true; };
  const fen = () => R(() => { const o = document.getElementById('vrm-badge').shadowRoot, p = o.querySelector('[data-act30-p]'), r = p && p.getBoundingClientRect();
    return { ouverte: !!(p && r.height > 0), dedans: !!(p && r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1), exp: (o.querySelector('[data-act30]') || { getAttribute: () => null }).getAttribute('aria-expanded'),
      lignes: p ? [...p.querySelectorAll('[data-q7]')].map((x) => ({ id: x.getAttribute('data-q7'), etat: x.getAttribute('data-q7-etat'), txt: x.textContent.replace(/\s+/g, ' ').trim().slice(0, 60) })) : [], pause: !!(p && p.querySelector('[data-pt-geste="pause"]')) }; });
  await toucher('[data-act30]');
  const F1 = await fen();
  dit(F1.ouverte && F1.dedans && F1.exp === 'true' && F1.lignes.length === L1.length && F1.lignes.every((x, i) => x.id === L1[i].id) && F1.lignes[0].etat === 'cours' && /253/.test(F1.lignes[0].txt), `P1 ${T} la pastille ouvre la fenêtre : chaque ligne de la vraie file, celle qui passe « en cours »`, JSON.stringify({ F1, L1 }));
  try { await pg.screenshot({ path: path.join(SORTIE, `${vp.largeur}-${vp.scheme}-fenetre.png`) }); } catch (_) {}
  // une 2e action attend son tour ; « retirer » DANS la fenêtre la retire de la vraie file
  const p2 = f.ctx.dansFile({ sorte: 'baisse', site: 'vinted', uid: '111', num: '254' }, () => Promise.resolve({ accepte: true, etape: 'fait' })).catch(() => null);
  await nap(200); await pousser();
  const L2 = await lignesFond(), F2 = await fen(), id2 = (L2.find((x) => x.etat !== 'cours') || {}).id;
  await toucher(`[data-act30-p] [data-q7-geste="retirer"][data-q7-id="${id2}"]`); await pg.waitForTimeout(800); await pousser();
  const L3 = await lignesFond(), F3 = await fen();
  dit(L2.length === 2 && F2.lignes.length === 2 && !!id2 && L3.length === 1 && !L3.some((x) => x.id === id2) && F3.ouverte && F3.lignes.length === 1, `P2 ${T} « retirer » dans la fenêtre retire l’action de la vraie file ; la fenêtre reste ouverte`, JSON.stringify({ L2: L2.length, F2: F2.lignes.length, id2, L3: L3.map((x) => x.id), F3: F3.lignes.length, ouverte: F3.ouverte }));
  void p2; void vraie;
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
  const F4 = await fen(), foc = await R(() => { const o = document.getElementById('vrm-badge').shadowRoot; return !!(o.activeElement && o.activeElement.matches('[data-act30]')); });
  dit(F1.pause && !F4.ouverte && F4.exp === 'false' && foc, `P3 ${T} « Tout mettre en pause » dans la fenêtre ; Échap la ferme et rend le focus à la pastille`, JSON.stringify({ pause: F1.pause, F4: F4.ouverte, exp: F4.exp, foc }));
  onglet = true; await R(() => { window.__onChanged({ vrmCommeBleam: { newValue: {} } }); }); await pousser();
  const m2 = await mesure();
  dit(m2.y === m0.y && m2.cls - c0 < 0.05, `S2 ${T} l’onglet de travail travaille : la page ne bouge pas`, JSON.stringify({ m0, m2 }));
  if (fin) fin(); await p.catch(() => {}); onglet = false; await nap(200); await pousser();
  const m3 = await mesure();
  dit(m3.y === m0.y && m3.cls - c0 < 0.05, `S3 ${T} l’action finit : la page ne bouge pas`, JSON.stringify({ m0, m3 }));
  dit(!erreurs.length, `T ${T} aucune erreur de page`, erreurs.join(' | '));
  await ctx.close();
}
(async () => {
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try { for (const vp of [{ largeur: 1512, hauteur: 900, scheme: 'light' }, { largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }]) { try { await un(nav, vp); } catch (e) { ko++; console.log('  ❌ a levé : ' + String(e && e.stack || e).slice(0, 400)); } } }
  finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ext-ile-sans-saut : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
