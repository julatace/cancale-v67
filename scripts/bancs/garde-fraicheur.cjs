// ════════════════════════════════════════════════════════════════════════════
//  LA GARDE DE FRAÎCHEUR, À L'ÉCRAN (1er déc., lot garde-fraicheur)
//  La VRAIE app (`dist`), une fausse base (projections `select=`), données INVENTÉES.
//  La ligne `vrm_fraicheur` (écrite par le serveur, api/_lib/garde-fraicheur.js) dit :
//    « casse » : ventes et achats arrêtés le 23 nov. sur deux comptes ⇒
//      · « Tout va bien ? » : UNE rangée « Ventes et Achats en retard » · « Vinted a changé,
//        on corrige. Lu le 23 nov. », neutre (rien à faire de son côté), le résumé
//        « Des données sont en retard » (jamais « Tout va bien ») ;
//      · Ventes et Achats : « données du 23 nov. » neutre sous le titre ;
//    « vide » : aucun incident ⇒ ni rangée, ni date.
//  390 et 1512 px, clair et sombre : captures dans BANC_CAPTURES (défaut scripts/bancs/captures/), à REGARDER.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), http = require('http');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT || 4413);
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
const ATTENDUE = (/const EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8')) || [])[1];
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + d : '')); };
const H = 3600e3;
const iso = (ilYa) => new Date(Date.now() - ilYa).toISOString();
const LE_23 = Date.parse('2026-11-23T08:12:00Z');
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'shop_test', domain: 'www.vinted.fr', updated_at: iso(0) },
  { id: 2, vinted_user_id: '222', login: 'second_compte', domain: 'www.vinted.fr', updated_at: iso(0) },
];
function base(scen) {
  const rows = [
    { id: 'harvest_111_profile', data: { capturedAt: iso(H) } }, { id: 'harvest_111_listings', data: { capturedAt: iso(H) } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: new Date(LE_23).toISOString(), payload: { my_orders: [] } } },
    { id: 'harvest_222_profile', data: { capturedAt: iso(H) } }, { id: 'harvest_222_listings', data: { capturedAt: iso(H) } },
    { id: 'harvest_222_orders_sold', data: { capturedAt: new Date(LE_23).toISOString(), payload: { my_orders: [] } } },
    { id: 'panel_comptes_etat', data: { comptes: {} } },
    { id: 'ext_appareil_0f1e2d3c4b5a6978', data: { v: 1, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: ATTENDUE, code: ATTENDUE, at: iso(H), atMs: Date.now() - H,
      flux: { vinted: { okAt: Date.now() - H, koAt: null, refus: [] } }, vus: { vinted: { 111: Date.now() - H } } } },
    { id: 'panel_diag_capture', data: { ver: ATTENDUE, verCode: ATTENDUE, majAt: iso(H), n: {}, rates: {} } },
  ];
  if (scen === 'casse') rows.push({ id: 'vrm_fraicheur', data: { at: iso(H), incidents: {
    'casse:vinted:ventes': { cle: 'casse:vinted:ventes', type: 'casse', site: 'vinted', flux: ['ventes'], cause: 'site', depuis: LE_23, comptes: 2, ouvertLe: iso(8 * 24 * H), notifieLe: iso(8 * 24 * H) },
    'casse:vinted:achats': { cle: 'casse:vinted:achats', type: 'casse', site: 'vinted', flux: ['achats'], cause: 'site', depuis: LE_23 - 2 * H, comptes: 2, ouvertLe: iso(8 * 24 * H), notifieLe: iso(8 * 24 * H) },
  } } });
  else rows.push({ id: 'vrm_fraicheur', data: { at: iso(H), incidents: {} } });
  return rows;
}
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = null; continue; }
    const texte = /->>[^>]*$/.test(src);
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (texte && v != null && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};
const PONT = (version) => {
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (ev) => {
    const d = ev.data; if (ev.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version });
    if (d.__vmr === 'authEtat') post({ __vmr: 'authEtat:result', reqId: d.reqId, etat: { ok: true, connecte: true, expiree: false, email: '', user_id: '', cloisonne: false } });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, vrm: { ok: true, connecte: true, email: '', user_id: '' }, vinted: null, cmds: {} } });
  });
  setTimeout(() => post({ __vmr: 'ready', version }), 50);
};

async function scenario(b, scen, largeur, sombre) {
  const rows = base(scen);
  const nom = `${scen}-${largeur}-${sombre ? 'sombre' : 'clair'}`;
  const ctx = await b.newContext({ viewport: { width: largeur, height: 900 }, deviceScaleFactor: 2, hasTouch: largeur < 600, colorScheme: sombre ? 'dark' : 'light', locale: 'fr-FR', timezoneId: 'Europe/Paris' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_je_vends', JSON.stringify({ choix: 'sneakers', at: '2026-11-01T10:00:00Z', vu: 'banc' })); localStorage.setItem('vrm_configuration', JSON.stringify({ etat: 'fait', at: '2026-11-01T10:00:00.000Z', statut: null, version: 1 })); localStorage.setItem('vrm_bienvenue_vue', JSON.stringify({ at: new Date().toISOString() })); { const t = new Date().toISOString(); localStorage.setItem('vrm_parcours_plus_tard', JSON.stringify({ extension: t, emails: t, vinted: t, premiere: t, configuration: t, at: Date.now() })); } localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, sombre);
  await pg.addInitScript(PONT, ATTENDUE);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  const lus = [];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/vrm_fraicheur/.test(u)) lus.push(u);
    if (/select=owner/.test(u) && !/vinted_accounts/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map((r) => projette(r, sel)));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map((r) => projette(r, sel))); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) }));

  // 1. « Tout va bien ? »
  await pg.goto(`http://localhost:${PORT}/?tab=settings&reglage=toutvabien`, { waitUntil: 'domcontentloaded' });
  const vu = await pg.waitForSelector('[data-tout-va-bien]:not([data-tout-va-bien="lecture"])', { state: 'visible', timeout: 30000 }).then(() => true).catch(() => false);
  dit(vu, `${nom} : « Tout va bien ? » s’affiche`);
  await pg.waitForTimeout(1200);
  const rangee = pg.locator('[data-tvb-fraicheur]');
  const n = await rangee.count();
  const resume = ((await pg.locator('[data-tvb-resume]').first().innerText().catch(() => '')) || '').split('\n')[0].trim();
  if (scen === 'casse') {
    const t = n ? await rangee.first().innerText() : '';
    dit(n === 1 && /Ventes et Achats en retard/.test(t) && /Vinted a changé, on corrige\. Lu le 23 nov\./.test(t), `${nom} : UNE rangée « Ventes et Achats en retard · Vinted a changé, on corrige. Lu le 23 nov. »`, `${n} · ${t}`);
    dit(!/Tout va bien/.test(resume), `${nom} : le résumé ne dit jamais « Tout va bien »`, resume);
    await rangee.first().scrollIntoViewIfNeeded().catch(() => {});
  } else {
    dit(n === 0, `${nom} : aucun incident ⇒ aucune rangée`, String(n));
  }
  dit(lus.length >= 1 && lus.every((u) => /select=incidents:data->incidents/.test(u)), `${nom} : la ligne est lue en projection`, lus.join(' | '));
  await pg.waitForTimeout(300);
  fs.mkdirSync(CAPT, { recursive: true });
  await pg.screenshot({ path: path.join(CAPT, `fraicheur-tvb-${nom}.png`) }).catch(() => {});

  // 2. Ventes, puis Achats.
  for (const [tab, flux] of [['ventes', 'ventes'], ['achats', 'achats']]) {
    await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
    if (scen === 'casse') await pg.waitForSelector('[data-donnees-du]', { state: 'visible', timeout: 40000 }).catch(() => {});
    else { await pg.waitForSelector('[data-ecran-achats], .vrm-main h1, [data-screen-head]', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3000); }
    await pg.waitForTimeout(600);
    const d = pg.locator('[data-donnees-du]:visible');
    const m = await d.count();
    if (scen === 'casse') {
      const t = m ? ((await d.first().textContent()) || '').trim() : '';
      dit(m >= 1 && t === 'données du 23 nov.', `${nom} : ${tab} porte « données du 23 nov. »`, `${m} · ${t}`);
      if (m) {
        const c = await d.first().evaluate((e) => getComputedStyle(e).color);
        const f = /srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/.exec(c);
        const rgb = f ? f.slice(1).map((x) => Number(x) * 255) : (/(\d+),\s*(\d+),\s*(\d+)/.exec(c) || []).slice(1).map(Number);
        dit(rgb.length === 3 && Math.max(...rgb) - Math.min(...rgb) <= 24, `${nom} : ${tab} — la date est NEUTRE (gris, ni ambre ni rouge)`, c);
        await d.first().scrollIntoViewIfNeeded().catch(() => {});
      }
    } else dit(m === 0, `${nom} : ${tab} sans incident ⇒ aucune date`, String(m));
    void flux;
    await pg.screenshot({ path: path.join(CAPT, `fraicheur-${tab}-${nom}.png`) }).catch(() => {});
  }
  dit(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${nom} : pas de débordement horizontal`);
  dit(!errs.length, `${nom} : aucune erreur d’app`, errs.join(' | ').slice(0, 200));
  await ctx.close();
}

(async () => {
  const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
  const srv = http.createServer((q, r) => {
    let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
    const p = path.join(DIST, f);
    if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
  });
  await new Promise((ok2, ko2) => { srv.on('error', ko2); srv.listen(PORT, ok2); }).catch((e) => { dit(false, `port ${PORT} libre`, e.code); });
  const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
  let b;
  try {
    b = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    const liste = (process.env.SCENARIOS || 'casse,vide').split(',');
    for (const scen of liste) for (const [l, s] of (scen === 'vide' ? [[390, false]] : [[390, false], [1512, false], [390, true], [1512, true]])) {
      try { await scenario(b, scen, l, s); } catch (e) { dit(false, `${scen}-${l}-${s ? 'sombre' : 'clair'} s’exécute`, String(e.message || e).slice(0, 200)); }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ garde-fraicheur : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ garde-fraicheur : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
