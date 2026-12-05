// ════════════════════════════════════════════════════════════════════════
//  BANC « CE QUE L'EXTENSION CAPTE, EN DIRECT » (3 déc., capte-en-direct)
//
//  Julien : « je veux que on soit informé des infos captées en plus à chaque nouvelle session et que les données
//  s'actualisent quand on est sur Vinted ». Les VRAIS composants `src/capteNotif/FeuilleArrivee.jsx` (la feuille
//  « Depuis ta dernière visite ») et `src/capteNotif/CapteNotif.jsx` (le toast d'une ligne), assemblés par esbuild dans
//  une page qui imite la coque. La base est imitée par `lire(query)` : les lignes `capte_journal_*` à la forme réelle
//  (`{ id, e }`, projection `e:data->e`) ; le signal de la veille (`vrm:neuf`, famille `capte`) est celui que
//  src/tempsReel.js diffuse quand la ligne change (prouvé à part : scripts/tests/capte-en-direct.test.mjs).
//  Il juge :
//   D1 VRM visible, le journal change ⇒ le toast d'une ligne dit ce qui vient d'être capté (par compte), aucune
//      feuille ; le marqueur « vu » avance (rien n'est redit à l'arrivée suivante) ;
//   D2 un signal d'une autre famille (ventes…) ne lit pas le journal ;
//   D3 VRM caché pendant la capture ⇒ rien ; au RETOUR : (4 déc., Julien : « arrêter les pop-up ») AUCUNE feuille ni
//      toast, le marqueur « vu » avance en silence (la feuille « Depuis ta dernière visite » est retirée ; banc
//      `sans-feuille-seule` sur l'app entière) ;
//   D4 un refus de Vinted (pause) que le toast ne sait pas dire ⇒ rien ne s'ouvre, le marqueur avance ;
//   D5 rien de neuf ⇒ rien ; réglage coupé ⇒ rien ; aucune erreur ; cibles ≥ 44 px, rien ne déborde.
//  `BANC_MUTANT=direct|retour|depuis` : la règle affaiblie ⇒ rouge. Captures : `SHOTS`.
// ════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8791;
const MUTANT = process.env.BANC_MUTANT || '';
const SHOTS = process.env.SHOTS || path.join(__dirname, 'captures', 'capte-en-direct');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d != null && d !== '' ? '  → ' + String(d).slice(0, 300) : '')); } };
const MUTATIONS = {
  direct: ['capteNotif/FeuilleArrivee.jsx', "window.addEventListener('vrm:neuf', surNeuf);", "window.addEventListener('vrm:neuf-coupe', surNeuf);"],
  retour: ['capteNotif/FeuilleArrivee.jsx', "if (document.visibilityState === 'visible' && neufCache.current)", 'if (false)'],
};

async function construire() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'capte-en-direct-'));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
import React from 'react';
import { createRoot } from 'react-dom/client';
import FeuilleArrivee from ${JSON.stringify(path.join(RACINE, 'src', 'capteNotif', 'FeuilleArrivee.jsx'))};
import CapteNotif from ${JSON.stringify(path.join(RACINE, 'src', 'capteNotif', 'CapteNotif.jsx'))};
${fs.existsSync(path.join(RACINE, 'src', 'natif', 'Ile.jsx')) ? `import { Ile } from ${JSON.stringify(path.join(RACINE, 'src', 'natif', 'Ile.jsx'))};` : 'const Ile = () => null;'}
// (3 déc., popups-beaux, île) Les nouveautés passent une à une dans l'île : le banc note CHAQUE île qui s'ouvre.
window.__vus = [];
// L'île réutilise son nœud d'une île à l'autre : on note par CLÉ (data-capte-toast), la dernière forme d'une clé gagne
// (un lot qui grandit se rafraîchit sur place).
new MutationObserver(() => { for (const e of document.querySelectorAll('[data-capte-toast]')) { const k = e.getAttribute('data-capte-toast');
  const v = { k, texte: e.innerText.replace(/\\s+/g, ' '), ventes: e.getAttribute('data-capte-ventes'), messages: e.getAttribute('data-capte-messages'), offres: e.getAttribute('data-capte-offres') };
  const i = window.__vus.findIndex((x) => x.k === k); if (i < 0) window.__vus.push(v); else if (v.texte.trim()) window.__vus[i] = v; } })
  .observe(document.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
import { brancherExtensionCapte } from ${JSON.stringify(path.join(RACINE, 'src', 'capteNotif', 'regle.js'))};
import { ajouterSourceApp } from ${JSON.stringify(path.join(RACINE, 'src', 'i18n', 'index.js'))};
import frApp from ${JSON.stringify(path.join(RACINE, 'src', 'i18n', 'langues', 'fr.js'))};
ajouterSourceApp(frApp);
window.__coupe = window.__coupeInit === true;
brancherExtensionCapte({ coupe: () => window.__coupe, regler: async (c) => { window.__coupe = c; return { ok: true }; } });
window.__allers = []; window.__lectures = 0;
window.addEventListener('vrm:aller', (e) => window.__allers.push(e.detail));
window.__nuage = Object.assign({}, window.__nuageInit || {});
window.__saves = [];
const load = (k, d) => (k in window.__nuage ? window.__nuage[k] : d);
const save = (k, v) => { window.__nuage[k] = v; window.__saves.push([k, v]); };
const lire = async (q) => { window.__lectures++; return JSON.parse(JSON.stringify(window.__rows)); };
// La visibilité de la page, réglée par le banc (un onglet caché pendant qu'il est sur vinted.fr).
window.__cache = false;
Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (window.__cache ? 'hidden' : 'visible') });
window.__poserCache = (v) => { window.__cache = v; document.dispatchEvent(new Event('visibilitychange')); };
window.__signal = (quoi) => window.dispatchEvent(new CustomEvent('vrm:neuf', { detail: { uid: 'u', ids: ['capte_journal_aaaaaaaaaaaaaaaa'], quoi: [{ quoi, uid: null }], at: Date.now() } }));
const nom = (p, c) => (c === '111' ? 'shop_sophie' : c === '222' ? 'shop_julie' : '');
createRoot(document.getElementById('r')).render(<div><main style={{ padding: 20 }}><h1>Aujourd’hui</h1>{Array.from({ length: 20 }, (_, i) => <p key={i}>Ligne {i}</p>)}</main>
  <CapteNotif feuilleOuverte={() => false} abonnerFeuilles={() => () => {}}/><Ile/>
  <FeuilleArrivee pret lire={lire} load={load} save={save} onCloudReady={() => () => {}} nomCompte={nom} exclu={() => false}
    feuilleOuverte={() => false} abonnerFeuilles={() => () => {}}/></div>);
`);
  const mutant = MUTANT && MUTATIONS[MUTANT];
  const plugins = mutant ? [{ name: 'mutant', setup(b) {
    b.onLoad({ filter: new RegExp(mutant[0].replace(/[./]/g, (c) => '\\' + c) + '$') }, (a) => {
      let t = fs.readFileSync(a.path, 'utf8');
      for (let i = 1; i < mutant.length; i += 2) { if (!t.includes(mutant[i])) throw Error('mutation introuvable : ' + MUTANT); t = t.replace(mutant[i], mutant[i + 1]); }
      return { contents: t, loader: 'jsx' };
    });
  } }] : [];
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: path.join(dir, 'out'), format: 'esm', jsx: 'automatic', plugins, external: ['/brands/*'],
    loader: { '.js': 'jsx', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl' }, nodePaths: [NM], logLevel: 'error', define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{"MODE":"production","PROD":true,"DEV":false}' } });
  fs.writeFileSync(path.join(dir, 'out', 'index.html'), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel="stylesheet" href="/entree.css"></head><body style="margin:0;font-family:-apple-system,system-ui,sans-serif"><div id="r"></div><script type="module" src="/entree.js"></script></body></html>');
  return path.join(dir, 'out');
}
const T0 = Date.now(), MIN = 60000;
const VU = T0 - 10 * MIN;   // la dernière visite : il y a 10 min (le même jour ⇒ « depuis hh:mm »)
const ANCIEN = { id: 'capte_journal_aaaaaaaaaaaaaaaa', e: [{ p: 'vinted', c: '111', s: 'ventes', id: '91000000000', t: VU - 30 * MIN }] };
// Ce que l'extension range pendant qu'il est sur Vinted (deux comptes, deux Chrome).
const NEUF = (t) => [
  { id: 'capte_journal_aaaaaaaaaaaaaaaa', e: [...ANCIEN.e, { p: 'vinted', c: '111', s: 'ventes', id: '91000000001', t }, { p: 'vinted', c: '111', s: 'messages', id: '60000@2026', t }] },
  { id: 'capte_journal_bbbbbbbbbbbbbbbb', e: [{ p: 'vinted', c: '222', s: 'offres', id: '70000:1', t }, { p: 'vinted', c: '111', s: 'ventes', id: '91000000001', t: t + 2000 }] },
];
const etat = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-capte-arrivee]');
  const toast = document.querySelector('[data-capte-toast]');
  const vis = (el) => !!(el && el.getClientRects().length);
  const ctl = Array.from(document.querySelectorAll('[data-capte-arrivee] button, [data-capte-toast] button')).filter(vis);
  return { feuille: !!f && vis(f), n: f ? Number(f.getAttribute('data-capte-arrivee')) : 0,
    entete: (document.querySelector('[data-capte-compteur]') || {}).textContent || '',
    vus: (() => { const v = window.__vus || []; if (!v.length) return null; const n = (k) => String(v.reduce((a, x) => a + (Number(x[k]) || 0), 0)); return { texte: v.map((x) => x.texte).join(' | '), ventes: n('ventes'), messages: n('messages'), offres: n('offres'), n: v.length }; })(),
    toast: toast ? { texte: toast.innerText.replace(/\s+/g, ' '), ventes: toast.getAttribute('data-capte-ventes'), messages: toast.getAttribute('data-capte-messages'), offres: toast.getAttribute('data-capte-offres') } : null,
    petits: ctl.filter((b) => b.getBoundingClientRect().height < 44 && !b.closest('[data-capte-toast]')).map((b) => (b.innerText || b.getAttribute('aria-label') || '').slice(0, 20) + ':' + Math.round(b.getBoundingClientRect().height)),
    vu: (window.__nuage.vrm_capte_vu || {}).at || null, lectures: window.__lectures, debord: document.documentElement.scrollWidth > window.innerWidth };
});

(async () => {
  const out = await construire();
  const srv = http.createServer((q, r) => { const f = path.join(out, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : f.endsWith('.css') ? 'text/css' : 'text/html' }); r.end(fs.readFileSync(f)); });
  await new Promise((ok2) => srv.listen(PORT, ok2));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const ouvrir = async (W, Hh, mobile, scheme, init) => {
    const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: W, height: Hh } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}));
    const pg = await ctx.newPage();
    const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
    await pg.addInitScript((o) => { window.__rows = o.rows; window.__nuageInit = o.nuage; window.__coupeInit = o.coupe; if (o.sombre) { const poser = () => document.documentElement && document.documentElement.setAttribute('data-theme', 'dark'); if (document.documentElement) poser(); else document.addEventListener('readystatechange', poser, { once: true }); } }, init);
    await pg.goto(`http://127.0.0.1:${PORT}/`);
    await pg.waitForTimeout(1800);
    return { ctx, pg, erreurs };
  };
  const poserRows = (pg, rows) => pg.evaluate((r) => { window.__rows = r; }, rows);
  try {
    for (const [W, Hh, mobile, scheme] of [[390, 844, true, 'light'], [390, 844, true, 'dark'], [1512, 900, false, 'light']]) {
      const T = `${W} ${scheme}`; console.log('\n' + T);
      const sombre = scheme === 'dark';
      // D1 — VRM visible : la capture arrive, le toast le dit en direct.
      let t = await ouvrir(W, Hh, mobile, scheme, { rows: [ANCIEN], nuage: { vrm_capte_vu: { at: VU } }, sombre });
      let a = await etat(t.pg);
      dit(!a.feuille && !a.toast, `${T} D5 : à l’ouverture, rien de neuf ⇒ rien`, JSON.stringify(a));
      const tNeuf = Date.now();
      await poserRows(t.pg, NEUF(tNeuf));
      const avant = a.lectures;
      await t.pg.evaluate(() => window.__signal('ventes'));
      await t.pg.waitForTimeout(3800);
      a = await etat(t.pg);
      dit(a.lectures === avant && !a.toast, `${T} D2 : un signal « ventes » ne lit pas le journal`, JSON.stringify({ l: a.lectures, avant }));
      await t.pg.evaluate(() => window.__signal('capte'));
      await t.pg.waitForTimeout(4200);
      await t.pg.screenshot({ path: path.join(SHOTS, `direct-${W}-${scheme}.png`) });
      // (île) Une à la fois : le banc attend que les trois soient passées (12 s au plus).
      { const t0 = Date.now(); while (Date.now() - t0 < 12000) { const v = await t.pg.evaluate(() => (window.__vus || []).length); if (v >= 3) break; await t.pg.waitForTimeout(200); } }
      // (3 déc., popups-beaux) Plusieurs nouveautés s'empilent : un toucher les déplie, une carte chacune (les deux comptes).
      await t.pg.click('[data-capte-deplier]', { timeout: 3000 }).catch(() => {});
      await t.pg.waitForTimeout(400);
      a = await etat(t.pg);
      dit(!!a.vus && !a.feuille, `${T} D1 : VRM visible ⇒ le toast (l'île), pas de feuille`, JSON.stringify(a));
      dit(!!a.vus && a.vus.ventes === '1' && a.vus.messages === '1' && a.vus.offres === '1' && /shop_sophie/.test(a.vus.texte) && /shop_julie/.test(a.vus.texte), `${T} D1 : il dit TOUT ce qui vient d’être capté, les deux comptes nommés (une vente vue par deux Chrome = 1)`, JSON.stringify(a.vus));
      dit(Number(a.vu) >= tNeuf, `${T} D1 : le marqueur « vu » avance (rien de redit à l’arrivée suivante)`, JSON.stringify({ vu: a.vu, tNeuf }));
      dit(!a.debord, `${T} D5 : rien ne déborde`);
      // Le même signal rejoué : rien de neuf ⇒ aucune feuille.
      await t.pg.click('[data-capte-replier]', { timeout: 3000 }).catch(() => {});
      // (La souris restée sur le toast le retient, comme un survol : on l'écarte, le temps reprend.)
      await t.pg.mouse.move(W / 2, Hh - 150).catch(() => {});
      await t.pg.waitForTimeout(8000);
      await t.pg.evaluate(() => { window.__vus = []; });
      await t.pg.evaluate(() => window.__signal('capte'));
      await t.pg.waitForTimeout(3800);
      a = await etat(t.pg);
      dit(!a.toast && !a.vus && !a.feuille, `${T} D1 : une fois vu, il disparaît et ne revient pas`, JSON.stringify(a));
      dit(t.erreurs.length === 0, `${T} D5 : aucune erreur de page`, JSON.stringify(t.erreurs));
      await t.ctx.close();
      // D3 — VRM caché (il est sur vinted.fr) : rien ; au retour 10 s plus tard, rien non plus (marqueur avancé).
      t = await ouvrir(W, Hh, mobile, scheme, { rows: [ANCIEN], nuage: { vrm_capte_vu: { at: VU } }, sombre });
      await t.pg.evaluate(() => window.__poserCache(true));
      const tCache = Date.now();
      await poserRows(t.pg, NEUF(tCache));
      await t.pg.evaluate(() => window.__signal('capte'));
      await t.pg.waitForTimeout(3800);
      a = await etat(t.pg);
      dit(!a.toast && !a.feuille, `${T} D3 : VRM caché ⇒ rien ne s’affiche`, JSON.stringify(a));
      await t.pg.waitForTimeout(6000);
      await t.pg.evaluate(() => window.__poserCache(false));
      await t.pg.waitForTimeout(1500);
      a = await etat(t.pg);
      await t.pg.screenshot({ path: path.join(SHOTS, `retour-${W}-${scheme}.png`) });
      dit(!a.feuille && !a.toast, `${T} D3 : au retour (10 s après), aucune feuille ni toast ne s’ouvre seul`, JSON.stringify(a));
      dit(Number(a.vu) >= tCache, `${T} D3 : au retour, le marqueur « vu » avance en silence jusqu’à ce qui a été capté (rien ne sera redit)`, JSON.stringify({ vu: a.vu, tCache }));
      dit(a.petits.length === 0 && !a.debord, `${T} D5 : cibles ≥ 44 px, rien ne déborde`, JSON.stringify(a.petits));
      await t.ctx.close();
      // D4 — un refus de Vinted pendant qu'il regarde VRM ⇒ rien ne s'ouvre (le toast ne sait pas le dire).
      t = await ouvrir(W, Hh, mobile, scheme, { rows: [ANCIEN], nuage: { vrm_capte_vu: { at: VU } }, sombre });
      await poserRows(t.pg, [{ id: ANCIEN.id, e: [...ANCIEN.e, { p: 'vinted', c: '111', s: 'refus', id: 'pause@1', q: 'pause', t: Date.now() }] }]);
      await t.pg.evaluate(() => window.__signal('capte'));
      await t.pg.waitForTimeout(4500);
      a = await etat(t.pg);
      if (W === 390 && scheme === 'light') await t.pg.screenshot({ path: path.join(SHOTS, `refus-${W}-${scheme}.png`) });
      dit(!a.feuille && !a.toast && Number(a.vu) > VU, `${T} D4 : un refus de Vinted ⇒ aucune feuille ni toast, le marqueur avance`, JSON.stringify(a));
      await t.ctx.close();
      // D5 — réglage coupé.
      t = await ouvrir(W, Hh, mobile, scheme, { rows: [ANCIEN], nuage: { vrm_capte_vu: { at: VU } }, coupe: true, sombre });
      await poserRows(t.pg, NEUF(Date.now()));
      await t.pg.evaluate(() => window.__signal('capte'));
      await t.pg.waitForTimeout(4200);
      a = await etat(t.pg);
      dit(!a.toast && !a.feuille, `${T} D5 : réglage « Dire ce que l’extension capte » coupé ⇒ rien`, JSON.stringify(a));
      await t.ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ capte-en-direct : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ capte-en-direct : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
