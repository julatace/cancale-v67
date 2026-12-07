// Banc : LA NUMÉROTATION VESTIAIRE APPELÉE DEUX FOIS EN MÊME TEMPS (5 déc. 2026, lot vc-numeros). Données INVENTÉES.
// Depuis #1745, `useNumerotationVestiaire` est montée par la coque (`AppCoeur`). La coordination demande la preuve qu'un
// double appel simultané ne donne JAMAIS deux N° différents à la même annonce, ni le même N° à deux annonces.
//   · 50 annonces Vestiaire SANS référence (vc1…vc50) + 2 annonces qui ont DÉJÀ un N° donné par VRM (vcA = 20, vcB = 21) ;
//   · des N° déjà servis : fiches Vinted 1 à 5, pool 1…5, 20, 21 ;
//   · l'app s'ouvre sur Aujourd'hui puis sur Annonces → Vestiaire (les écrans qui montaient AUSSI la numérotation) ;
//   · on tire 10 rafales de 3 signaux « Vestiaire relu » (`vrm:ext` maj vestiaire) dans le MÊME tour de boucle.
// Exige, à 390 et 1512 :
//   D1  les 52 annonces ont un N°, une seule entrée chacune ;
//   D2  vcA = 20 et vcB = 21, inchangés (un N° donné ne bouge jamais) ;
//   D3  les 50 N° neufs sont tous DIFFÉRENTS, et aucun n'est un N° déjà servi (1…5, 20, 21) ;
//   D4  chaque N° neuf est au pool (`vinted_used_numeros`, append-only) ; le pool n'a perdu aucun N° ;
//   D4b le pool a pris EXACTEMENT 50 N° de plus : une annonce numérotée deux fois y laisserait un N° servi pour rien ;
//   D5  le nuage (`main`, réécrite par PATCH sur `rev`) porte la MÊME carte que l'appareil ;
//   D6  aucune erreur de page.
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 7461;
const CHROME = process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium';
const now = Date.now();
const iso = (h) => new Date(now - h * 3600e3).toISOString();

const N = 50;
const vcIt = (titre, extra = {}) => ({ titre, statut: 'on_sale', vuAt: iso(1), photo: null, prix: { valeur: 90, devise: 'EUR', cle: 'price' }, compte: 'vc_compte', ...extra });
const ITEMS = {};
for (let i = 1; i <= N; i++) ITEMS['vc' + i] = vcIt('Paire inventée Vestiaire ' + i);
ITEMS.vcA = vcIt('Paire inventée déjà numérotée A'); ITEMS.vcB = vcIt('Paire inventée déjà numérotée B');
const DEJA = { vcA: { numero: '20', numberedAt: iso(48), auto: true }, vcB: { numero: '21', numberedAt: iso(48), auto: true } };
const FICHES = {}; for (let i = 1; i <= 5; i++) FICHES[String(1000 + i)] = { numero: String(i), title: 'Paire inventée ' + i, accountId: '111' };
const POOL = ['1', '2', '3', '4', '5', '20', '21'];
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', updated_at: iso(0), created_at: iso(500) }];
const lignes = () => [
  { id: 'main', data: { vinted_annonce_numeros: FICHES, vinted_used_numeros: POOL.slice(), vrm_vc_numeros: JSON.parse(JSON.stringify(DEJA)), vrm_je_vends: { choix: 'sneakers' } } },
  { id: 'vc_listings', data: { items: ITEMS, liens: {}, capturedAt: iso(1), complet: true, total: Object.keys(ITEMS).length } },
  { id: 'vc_ventes', data: { ventes: {} } },
  { id: 'harvest_111_listings', data: { uid: '111', capturedAt: iso(0.1), nItems: 0, payload: { items: [], pagination: { total_entries: 0, total_pages: 1 } } } },
  { id: 'harvest_111_orders_sold', data: { uid: '111', capturedAt: iso(0.1), nItems: 0, payload: { my_orders: [], pagination: { total_pages: 1 } } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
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

async function rendre(b, vp) {
  const L = lignes();
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { if (sessionStorage.getItem('banc_pose')) return; sessionStorage.setItem('banc_pose', '1'); localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, s = 200) => route.fulfill({ status: s, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    // `main` se réécrit ENTIÈRE par un PATCH conditionnel sur `data.rev` : servi comme Supabase (la ligne rendue = faite).
    if (req.method() === 'PATCH' && /\/rest\/v1\/app_data/.test(u)) {
      const id = (/[?&]id=eq\.([^&]*)/.exec(u) || [])[1]; let body = null; try { body = JSON.parse(req.postData() || 'null'); } catch (_) {}
      const i = L.findIndex((x) => x.id === id);
      if (!id || i < 0 || !body || !body.data) return j([]);
      L[i] = { id, data: body.data };
      return j([{ id }]);
    }
    if (req.method() !== 'GET') {
      if (/\/rest\/v1\/app_data/.test(u)) { try { const body = JSON.parse(req.postData() || '[]'); for (const r of (Array.isArray(body) ? body : [body])) { if (!r || !r.id) continue; const i = L.findIndex((x) => x.id === r.id); if (i >= 0) L[i] = { id: r.id, data: r.data }; else L.push({ id: r.id, data: r.data }); } } catch (_) {} }
      return j([]);
    }
    if (/select=owner/.test(u)) return j([{ owner: 'x' }]);   // base cloisonnée : sans elle, `main` n'est jamais envoyée
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data|^data$|^data,/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: (r.data && r.data.capturedAt) || iso(0) });
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(L.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(L.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(L.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  return { ctx, pg, errs, L };
}
const carte = (v) => { try { const o = typeof v === 'string' ? JSON.parse(v) : v; return o && typeof o === 'object' ? o : {}; } catch (_) { return {}; } };
const num = (x) => String(x && typeof x === 'object' ? x.numero : x || '');
const rafales = (pg) => pg.evaluate(async () => {
  for (let r = 0; r < 10; r++) {
    for (let k = 0; k < 3; k++) window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'vestiaire' } }));
    await new Promise((ok) => setTimeout(ok, 120));
  }
});

(async () => {
  const b = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  for (const vp of [{ width: 1512, height: 900 }, { width: 390, height: 844 }]) {
    const T = ' [' + vp.width + ']';
    try {
      const { ctx, pg, errs, L } = await rendre(b, vp);
      // Aujourd'hui (qui montait la numérotation), puis Annonces → Vestiaire (aussi) : tous les montages d'hier sont là.
      await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(2500);
      await rafales(pg);
      await pg.goto(`http://localhost:${PORT}/?tab=vinted_annonces`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(1500);
      await rafales(pg);
      const tous = await (async () => { const t0 = Date.now(); while (Date.now() - t0 < 30000) { const c = carte(await pg.evaluate(() => localStorage.getItem('vrm_vc_numeros'))); if (Object.keys(c).length >= N + 2) return true; await pg.waitForTimeout(400); } return false; })();
      await rafales(pg);
      await pg.waitForTimeout(3000);
      const ici = carte(await pg.evaluate(() => localStorage.getItem('vrm_vc_numeros')));
      const pool = carte(await pg.evaluate(() => localStorage.getItem('vinted_used_numeros')));
      const poolL = Array.isArray(pool) ? pool.map(String) : Object.values(pool).map(String);
      const ids = Object.keys(ITEMS);
      dit(tous && ids.every((id) => num(ici[id])) && Object.keys(ici).length === ids.length, 'D1 — les 52 annonces ont un N°, une entrée chacune' + T, Object.keys(ici).length + ' entrées');
      dit(num(ici.vcA) === '20' && num(ici.vcB) === '21', 'D2 — vcA = 20 et vcB = 21 inchangés' + T, num(ici.vcA) + ',' + num(ici.vcB));
      const neufs = ids.filter((id) => !DEJA[id]).map((id) => num(ici[id])).filter(Boolean);
      const servis = new Set(POOL);
      dit(neufs.length === N && new Set(neufs).size === N && !neufs.some((n) => servis.has(n)), 'D3 — 50 N° neufs, tous différents, aucun déjà servi' + T, neufs.length + ' / ' + new Set(neufs).size + ' distincts');
      dit(neufs.every((n) => poolL.includes(n)) && POOL.every((n) => poolL.includes(n)), 'D4 — chaque N° neuf au pool, aucun N° perdu' + T, poolL.length + ' au pool');
      dit(poolL.length === POOL.length + N && new Set(poolL).size === poolL.length, 'D4b — le pool a pris exactement 50 N° (aucun servi deux fois ni pour rien)' + T, poolL.length + ' au pool');
      await pg.waitForTimeout(2500);
      const nuage = carte((((L.find((r) => r.id === 'main') || {}).data) || {}).vrm_vc_numeros);
      dit(ids.every((id) => num(nuage[id]) === num(ici[id])), 'D5 — le nuage porte la même carte que l’appareil' + T, Object.keys(nuage).length + ' au nuage');
      dit(!errs.length, 'D6 — aucune erreur de page' + T, errs.join(' | ').slice(0, 300));
      await ctx.close();
    } catch (e) { dit(false, 'le scénario a pu s’exécuter' + T, String(e && e.message || e).split('\n')[0]); }
  }
  await b.close(); srv.close();
  console.log(ko ? `❌ vc-numeros-double : ${ko} rouge(s)` : '✅ vc-numeros-double : appels simultanés, un N° par annonce, aucun N° deux fois');
  process.exit(ko ? 1 : 0);
})();
