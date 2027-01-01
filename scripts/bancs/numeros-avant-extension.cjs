// ════════════════════════════════════════════════════════════════════════════
//  BANC « LES ARTICLES PUBLIÉS AVANT L'EXTENSION » (1er janv. 2027, v20-stock) — Julien, 31 déc. : « un N° pour chaque article,
//  même publié avant ». Données INVENTÉES, vrai `dist/`, base cloisonnée à la vraie forme (`routeMain`).
//   1. compte neuf (aucun N°) : rien avant SA réponse à « Commencer avec l'étiquetage ? » (décision du 24 déc.), que la question
//      arrive quel que soit le premier écran ouvert ; « oui » ⇒ chaque article présent reçoit UN N°, tous différents, même à titre égal ; ni le vendu ni le brouillon ;
//   2. rouvert : aucun N° ne bouge, aucun n'est ajouté ;
//   3. compte qui a déjà servi 1-7, 40 et B12 (articles partis) : les nouveaux partent APRÈS 40 — jamais un trou, jamais un servi ;
//   4. la même chose en ouvrant VRM directement sur le Stock, sans passer par Annonces.
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { routeMain, ecritesMain, attendre } = require('./_base-ecritures.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');   // jamais un chemin absolu (§6.1)
const PORT = Number(process.env.BANC_PORT) || 4517;
const auj = new Date();
const IL_Y_A = (j) => new Date(Date.now() - j * 86400e3);
// 24 articles publiés entre 2 jours et 3 ans AVANT la première lecture (l'extension n'existait pas), dont 6 au MÊME titre ; un vendu
// (`is_closed`), un masqué par Vinted, un brouillon. Rendus par Vinted du plus récent au plus ancien.
const ITEMS = Array.from({ length: 24 }, (_, i) => { const d = IL_Y_A(2 + i * 45); return { id: 9500 - i, title: i % 4 === 0 ? 'Nike Air Force 1 blanche' : `Article inventé ${i}`, price: { amount: '49.0', currency_code: 'EUR' }, is_closed: i === 5, is_hidden: i === 6, is_draft: i === 7,
  photo: null, brand_title: 'Nike', size_title: '42', status: 'Très bon état', view_count: 3, favourite_count: 0, created_at_ts: Math.floor(d / 1000), url: 'https://www.vinted.fr/items/' + (9500 - i) }; });
const PRESENTS = ITEMS.filter((x) => !x.is_closed && !x.is_draft).map((x) => String(x.id));
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const SHOTS = process.env.SHOTS; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`  ${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log(`  ❌ le port ${PORT} est pris (${e.code}) — relance le banc seul`); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (src.includes('->>') && typeof v === 'object' ? JSON.stringify(v) : v);
  }
  return out;
};

async function rendre(b, main, onglet, ctx0 = null) {
  // (5 nov.) `main` à la VRAIE forme (`routeMain`) sur une base CLOISONNÉE (la
  // production) : avant, la sonde répondait 400 (base non cloisonnée) — l'app
  // n'écrit alors jamais `main`, et « B125 reste dans le pool de ce qui repart
  // au nuage » ne jugeait aucune écriture.
  const base = { main, maj: new Date(Date.now() - 86400e3).toISOString(), ecritures: [] };
  const rows = [
    { id: 'harvest_111_listings', data: { capturedAt: auj.toISOString(), nItems: ITEMS.length, payload: { items: ITEMS, pagination: { total_entries: ITEMS.length } } } },
  ];
  const ctx = await b.newContext({ viewport: { width: 1512, height: 950 } });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, st = 200) => route.fulfill({ status: st, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof d === 'string' ? d : JSON.stringify(d) });
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'banc' }]);
    const mm = routeMain(req, base); if (mm) return j(mm.body, mm.status);
    if (req.method() !== 'GET') return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: auj.toISOString(), cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=${onglet}`, { waitUntil: 'domcontentloaded' });
  // Attendre la CONDITION, pas un délai (§6.5) : la fiche neuve 9203 numérotée,
  // puis son écriture au nuage (sur une base cloisonnée, plus de lectures
  // précèdent la numérotation qu'avec l'ancienne base non cloisonnée).
  const compte = () => Object.values((base.main || {}).vinted_annonce_numeros || {}).filter((f) => f && f.numero).length;
  await attendre(() => compte() >= PRESENTS.length, 9000); await pg.waitForTimeout(1500);
  return { pg, ctx, errs, base };
}

const numerosDe = (base) => Object.fromEntries(Object.entries((base.main || {}).vinted_annonce_numeros || {}).filter(([, f]) => f && f.numero).map(([id, f]) => [id, String(f.numero)]));
(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const onglet of ['journee', 'cat_annonces', 'garage']) {
      console.log(`\n── compte neuf, ouvert d'abord sur ${onglet}`);
      const r = await rendre(b, { vinted_annonce_numeros: {}, vinted_used_numeros: [] }, onglet);
      dit(!Object.keys(numerosDe(r.base)).length, 'rien n’est numéroté avant SA réponse (décision du 24 déc.)');
      if (SHOTS) await r.pg.screenshot({ path: path.join(SHOTS, `neuf-${onglet}.png`) });
      if (onglet !== 'journee') { await r.pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' }); }
      const q = await r.pg.waitForSelector('[data-depart-oui]', { timeout: 15000 }).then(() => true, () => false);
      if (SHOTS) await r.pg.screenshot({ path: path.join(SHOTS, `question-${onglet}.png`) });
      dit(q, 'Aujourd’hui pose la question « Commencer avec l’étiquetage ? »');
      const mot = q ? await r.pg.textContent('[data-depart-oui]') : ''; dit(mot.includes(String(PRESENTS.length)), `le bouton dit combien d’articles (${PRESENTS.length})`, mot);
      if (q) await r.pg.click('[data-depart-oui]');
      await attendre(() => Object.keys(numerosDe(r.base)).length >= PRESENTS.length, 20000); await r.pg.waitForTimeout(1500);
      const N = numerosDe(r.base), sans = PRESENTS.filter((id) => !N[id]), vals = Object.values(N);
      dit(!sans.length, `« oui » ⇒ ${PRESENTS.length} articles présents, chacun son N°, sans quitter Aujourd’hui`, sans.length ? 'sans N° : ' + sans.join(',') : vals.join(' '));
      dit(new Set(vals).size === vals.length, 'aucun N° partagé, même à titre égal');
      const ferme = ITEMS.filter((x) => x.is_closed || x.is_draft).filter((x) => N[x.id]); dit(!ferme.length, 'ni le vendu ni le brouillon ne prennent un N°', ferme.map((x) => x.id + '=' + N[x.id]).join(' '));
      const pool = ((r.base.main || {}).vinted_used_numeros || []).map(String); dit(vals.every((v) => pool.includes(v)), 'chaque N° donné est au registre des N° servis', `${pool.length}`);
      dit(!r.errs.length, 'aucune erreur de page', r.errs.join(' | ').slice(0, 160)); const gardee = JSON.parse(JSON.stringify(r.base.main)); await r.ctx.close();
      if (onglet === 'journee') continue;
      const r2 = await rendre(b, gardee, onglet); await r2.pg.waitForTimeout(2500); const N2 = numerosDe(r2.base);
      dit(JSON.stringify(N2) === JSON.stringify(N), 'rouvert sur un autre appareil : aucun N° ne bouge'); await r2.ctx.close();
      const r3 = await rendre(b, { vinted_annonce_numeros: {}, vinted_used_numeros: [1, 2, 3, 4, 5, 6, 7, 40, 'B12'] }, onglet); await attendre(() => Object.keys(numerosDe(r3.base)).length >= PRESENTS.length, 30000); /* l'écriture au nuage, pas un délai (§6.5) */ const V3 = Object.values(numerosDe(r3.base));
      dit(V3.length === PRESENTS.length && V3.every((v) => Number(v) > 40) && new Set(V3).size === V3.length, 'un compte qui a servi 1-7 et 40 : les articles d’avant partent après 40, sans rien demander, jamais un trou', V3.join(' ')); await r3.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ les articles d’avant l’extension : tout est vert'); process.exit(ko ? 1 : 0);
})();
