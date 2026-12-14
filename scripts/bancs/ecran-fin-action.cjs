// ════════════════════════════════════════════════════════════════════════
//  BANC « L'ÉCRAN QUI BLOQUE S'EN VA QUAND L'EXTENSION A FINI » (8 déc., ext. 5.583)
//
//  Julien : « quand l'extension a fini elle doit enlever le message qui bloque ». Le VRAI vrm-action.js + vrm-ui.js dans
//  une FAUSSE page vinted.fr (faux `chrome` : le fond répond l'état rangé, puis — F3 — se tait : l'écran relit alors
//  `chrome.storage.local`, le cas d'un service worker mort). Tout est inventé. On mesure la page (l'ombre est fermée) :
//   F1  une action fraîche « en cours » ⇒ l'écran couvre la page (elementFromPoint = l'hôte VRM, défilement retenu)
//   F2  l'extension pose la fin ⇒ en moins de 4 s plus rien ne couvre la page, le défilement est rendu
//   F3  le fond meurt pendant un geste « en cours » : pouls tu depuis 70 s ⇒ l'écran s'en va seul
//   F4  une vérification (captcha) pendant l'action ⇒ aucun voile bloquant (la page reste touchable)
//  Captures 1512 px (sombre et clair du système) dans `captures/ecran-fin-action`.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` ⇒ rouge attendu (F3).
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const ACTION = fs.readFileSync(path.join(EXT, 'vrm-action.js'), 'utf8');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ecran-fin-action') : path.join(__dirname, 'captures', 'ecran-fin-action');
fs.mkdirSync(SORTIE, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const PAGE = '<!doctype html><html><head><meta charset="utf-8"><title>Vinted (banc)</title></head><body style="margin:0;font:16px system-ui;background:#fff"><main style="padding:24px;height:3000px"><h1>Mon dressing (banc)</h1><button id="vinted-bouton" style="padding:12px">Un bouton de Vinted</button></main></body></html>';
const FAUX_CHROME = (etat) => `(() => {
  const store = { vrmActionEnCours: ${JSON.stringify(etat)} };
  const ecouteurs = []; window.__fondVivant = true;
  window.__poser = (a) => { const old = store.vrmActionEnCours; store.vrmActionEnCours = a; for (const f of ecouteurs) try { f({ vrmActionEnCours: { oldValue: old, newValue: a } }, 'local'); } catch (_) {} };
  window.chrome = { runtime: { id: 'banc', lastError: null, getURL: (p) => 'chrome-extension://banc/' + p,
      sendMessage: (m, cb) => { if (typeof cb !== 'function') return; if (window.__fondVivant && m && m.action === 'etat') { setTimeout(() => cb({ ok: true, action: JSON.parse(JSON.stringify(store.vrmActionEnCours)) }), 5); return; }
        window.chrome.runtime.lastError = { message: 'endormi' }; setTimeout(() => { cb(undefined); window.chrome.runtime.lastError = null; }, 5); } },
    storage: { local: { get: (k, cb) => { const o = {}; for (const x of [].concat(k)) if (x in store) o[x] = JSON.parse(JSON.stringify(store[x])); setTimeout(() => cb(o), 1); }, set: (o, cb) => { Object.assign(store, o); if (cb) cb(); } },
      onChanged: { addListener: (f) => ecouteurs.push(f) } } };
})();`;
const action = (o) => Object.assign({ v: 1, actif: true, enCours: true, sorte: 'republier', uid: '111', fait: 1, total: 3, debut: Date.now() - 60000, maj: Date.now(), item: { id: '7001', num: '12' } }, o);
async function ouvrir(nav, etat, theme) {
  const ctx = await nav.newContext({ viewport: { width: 1512, height: 900 }, colorScheme: theme });
  const pg = await ctx.newPage();
  await pg.route('https://www.vinted.fr/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE }));
  await pg.addInitScript(FAUX_CHROME(etat));
  await pg.goto('https://www.vinted.fr/member/items');
  await pg.addScriptTag({ content: UI });
  await pg.addScriptTag({ content: ACTION });
  await pg.waitForTimeout(900);
  return { ctx, pg };
}
const couvre = (pg) => pg.evaluate(() => { const pts = [[756, 450], [100, 100], [1400, 800]]; return pts.some(([x, y]) => { const e = document.elementFromPoint(x, y); return !!e && e.id === 'vrm-action'; }); });
const retenu = (pg) => pg.evaluate(() => getComputedStyle(document.documentElement).overflow === 'hidden' || getComputedStyle(document.body).overflow === 'hidden');
(async () => {
  const nav = await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const theme of ['dark', 'light']) {
      console.log(`— ${theme}`);
      { const { ctx, pg } = await ouvrir(nav, action({}), theme);
        const c1 = await couvre(pg), r1 = await retenu(pg);
        await pg.screenshot({ path: path.join(SORTIE, `1-pendant-${theme}.png`) });
        dit(c1 && r1, 'F1 action fraîche en cours ⇒ l’écran couvre la page et retient le défilement', JSON.stringify({ c1, r1 }));
        await pg.evaluate(() => window.__poser(Object.assign({}, { v: 1, actif: false, enCours: false, sorte: 'republier', uid: '111', fait: 3, total: 3, maj: Date.now(), fin: { at: Date.now(), raison: 'fini' } })));
        await pg.waitForTimeout(600);
        await pg.screenshot({ path: path.join(SORTIE, `2-fin-coche-${theme}.png`) });
        await pg.waitForTimeout(3400);
        const c2 = await couvre(pg), r2 = await retenu(pg);
        await pg.screenshot({ path: path.join(SORTIE, `3-apres-${theme}.png`) });
        dit(!c2 && !r2, 'F2 la fin posée ⇒ en moins de 4 s plus rien ne couvre la page, défilement rendu', JSON.stringify({ c2, r2 }));
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, action({}), theme);
        const avant = await couvre(pg);
        await pg.evaluate(() => { window.__fondVivant = false; const a = { v: 1, actif: true, enCours: true, sorte: 'republier', uid: '111', fait: 1, total: 3, maj: Date.now() - 70000, item: { id: '7001' } }; window.__poser(a); });
        await pg.waitForTimeout(4500);
        const c = await couvre(pg), r = await retenu(pg);
        await pg.screenshot({ path: path.join(SORTIE, `4-pouls-tu-${theme}.png`) });
        dit(avant && !c && !r, 'F3 le fond meurt pendant un geste « en cours » (pouls tu depuis 70 s) ⇒ l’écran s’en va seul', JSON.stringify({ avant, c, r }));
        await ctx.close(); }
      { const { ctx, pg } = await ouvrir(nav, action({ verification: true }), theme);
        const c = await couvre(pg), r = await retenu(pg);
        await pg.screenshot({ path: path.join(SORTIE, `5-verification-${theme}.png`) });
        dit(!c && !r, 'F4 vérification pendant l’action ⇒ aucun voile bloquant (la page reste touchable)', JSON.stringify({ c, r }));
        await ctx.close(); }
      // F5 (5.583, Julien 8 déc. : l'écran noir pendant « Pause Vinted · 403 ») : une série de favoris en pause posée par Vinted ⇒
      //   une petite note, rien ne couvre la page, le défilement est rendu ; la note dit le code et l'heure de reprise.
      { const j = Date.now() + 15 * 60000;
        const { ctx, pg } = await ouvrir(nav, action({ sorte: 'favoris', enCours: false, attente: 'pause', pauseVintedJusqua: j, pauseVintedCause: { statut: 403, quoi: 'favori' }, item: { id: '7001' } }), theme);
        const c = await couvre(pg), r = await retenu(pg);
        const note = await pg.evaluate(() => { const h = document.getElementById('vrm-action'); return h && h.hasAttribute('data-pause-note') ? { code: h.getAttribute('data-pause-note') } : null; });
        await pg.screenshot({ path: path.join(SORTIE, `6-pause-vinted-note-${theme}.png`) });
        dit(!c && !r && note && note.code === '403', 'F5 pause Vinted 403 ⇒ une petite note (code, reprise), rien ne couvre la page', JSON.stringify({ c, r, note }));
        await ctx.close(); }
    }
  } catch (e) { dit(false, 'le banc a tourné', e && e.stack); }
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} écran de fin d’action : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
