// ════════════════════════════════════════════════════════════════════════════
//  UNE SEULE VOIX SUR LA FRAÎCHEUR D'UN COMPTE (11 déc., urgence ventes — revue de la capture vpr-390-sombre)
//  La VRAIE app (`dist`), une fausse base qui applique la projection `select=`. Données inventées (dépôt public).
//  compte_a : sa liste des ventes lue il y a 20 jours, ses annonces relues il y a 5 min (preuve (b) de
//  src/ventes/ventesPasRelues.js). À 390 px tactile sombre et 1512 px clair :
//   A. Ventes : la note « compte_a · ventes lues le … » est là, UNE fois, et le robot ne redit PAS la fraîcheur de
//      compte_a (aucun conseil `compte-a-relire`, aucune phrase « n'a pas été relu »), ni « Tout est à jour » à côté — jamais
//      deux messages, jamais deux messages contraires ;
//   B. la note n'est pas coupée (aucun texte en ellipse dedans : le geste ne disparaît jamais) ;
//   C. Achats (pas de note) : si le robot parle de compte_a, il nomme ce qui est vieux (« Ventes de compte_a lues le »),
//      jamais « n'a pas été relu depuis ».
//   D. rien à dire ici ⇒ la place du robot se REFERME (écart titre → 1re case ≤ celui sans aucune place du robot).
//  Captures dans BANC_CAPTURES (défaut : scripts/bancs/captures/), à REGARDER (§6.2).
// ════════════════════════════════════════════════════════════════════════════
process.env.BANC_CONSEILS = '1';   // (12 déc.) ce banc juge les conseils : _porte-banc.cjs ne les tait pas
const path = require('path'), fs = require('fs'), http = require('http');
const { metaVersData } = require('./_meta.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4473;
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
fs.mkdirSync(CAPT, { recursive: true });
const ATTENDUE = (/const EXT_ATTENDUE = '([\d.]+)'/.exec(fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8')) || [])[1];

const H = 3600e3, M = 60e3, J = 864e5;
const iso = (ilYa) => new Date(Date.now() - ilYa).toISOString();
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(0) },
];
const appareil = (id, ap, ilYa) => ({ id: 'ext_appareil_' + id, data: { v: 1, appareil: ap, ver: ATTENDUE, code: ATTENDUE, at: iso(ilYa), atMs: Date.now() - ilYa, flux: { vinted: { okAt: Date.now() - ilYa, koAt: null, refus: [] } }, vus: {} } });
function base() {
  const sold = [1, 2, 3].map((i) => ({ transaction_id: 900 + i, title: `Samba taille 4${i}`, price: { amount: (60 + i * 5).toFixed(1), currency_code: 'EUR' }, status: 'Commande finalisée', date: iso((21 + i) * J), item_id: 800 + i, transaction_user_status: 'completed' }));
  return [
    { id: 'harvest_111_profile', data: { capturedAt: iso(5 * M) } },
    { id: 'harvest_111_listings', data: { capturedAt: iso(5 * M), nItems: 0, payload: { items: [], pagination: { total_entries: 0 } } } },
    { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(5 * M), nItems: 0, payload: { my_orders: [] } } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: iso(20 * J), nItems: sold.length, payload: { my_orders: sold } } },
    { id: 'panel_comptes_etat', data: { comptes: {} } },
    appareil('0f1e2d3c4b5a6978', { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, 5 * M),
    { id: 'panel_diag_capture', data: { ver: ATTENDUE, verCode: ATTENDUE, majAt: iso(5 * M), n: {}, rates: {} } },
  ];
}

let ko = 0, ok = 0, ecartsJuges = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ port ' + PORT + ' pris (' + e.code + ')'); process.exit(1); });
srv.listen(PORT);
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
    let v = row.data; for (const seg of src.replace(/^(data|meta)(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    if (texte && v != null && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};

async function scenario(b, scen, largeur, sombre) {
  const rows = base();
  const ctx = await b.newContext({ viewport: { width: largeur, height: 900 }, hasTouch: largeur < 600, colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, sombre);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u) && !/vinted_accounts/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return scen === 'baseko' ? route.fulfill({ status: 522, contentType: 'text/html', body: '<html>522</html>' }) : j(ACCOUNTS);
    if (scen === 'passu' && /ext_appareil_/.test(u)) return route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map((r) => projette(r, sel)));
    const lk = /[?&]id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map((r) => projette(r, sel))); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const nom = `${largeur}-${sombre ? 'sombre' : 'clair'}`;
  const robot = () => pg.evaluate(() => ({ ids: [...document.querySelectorAll('[data-robot-conseil]')].map((e) => e.getAttribute('data-robot-conseil')),
    texte: [...document.querySelectorAll('.vrm-rc-place, [data-robot-conseil]')].map((e) => e.innerText).join(' | ').replace(/\s+/g, ' ') }));
  // A. Ventes
  await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
  const vu = await pg.waitForSelector('[data-ventes-pas-relues]', { timeout: 30000 }).then(() => true).catch(() => false);
  dit(vu, `${nom} Ventes : la note « ventes lues le … » est là (preuve : annonces relues après la liste des ventes)`);
  await pg.waitForFunction(() => document.querySelector('.vrm-rc-place [data-robot-conseil], .vrm-rc-place [data-robot-ajour], .vrm-rc-place .vrm-rc-ligne') || document.querySelector('[data-robot-conseil]'), null, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const note = await pg.evaluate(() => { const L = [...document.querySelectorAll('[data-ventes-pas-relues]')].filter((e) => e.getClientRects().length); const e = L[0];
    const coupes = e ? [...e.querySelectorAll('*')].concat([e]).filter((x) => { const cs = getComputedStyle(x); return x.childNodes.length && [...x.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && x.scrollWidth > x.clientWidth + 1 && (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden' || cs.overflowX === 'hidden'); }).map((x) => x.textContent.slice(0, 60)) : [];
    return { n: L.length, texte: e ? e.innerText.replace(/\s+/g, ' ').trim() : '', coupes }; });
  dit(note.n === 1, `${nom} Ventes : UNE note`, String(note.n));
  dit(/compte_a · (ventes lues le |pas à jour \()\d+/.test(note.texte), `${nom} Ventes : la note nomme le compte et ce qui est vieux (« compte_a · ventes lues le … »)`, note.texte);
  dit(!note.coupes.length, `${nom} Ventes : la note n'est pas coupée (le geste ne disparaît pas)`, note.coupes.join(' | '));
  const r1 = await robot();
  dit(!r1.ids.includes('compte-a-relire'), `${nom} Ventes : le robot ne redit pas la fraîcheur de compte_a (une seule voix)`, r1.ids.join(','));
  dit(!/compte_a/.test(r1.texte), `${nom} Ventes : aucune autre phrase du robot sur compte_a`, r1.texte.slice(0, 200));
  const aJour = await pg.evaluate(() => /Tout est à jour/.test((document.querySelector('[data-robot-ligne]') || {}).innerText || ''));
  dit(!aJour, `${nom} Ventes : le robot ne dit pas « Tout est à jour » à côté de la note`);
  // D. La place du robot, sans rien à dire ici, se REFERME : l'écart titre → première case n'excède pas celui de l'écran
  //    sans aucune place du robot (la même page, la place retirée du DOM).
  const ecart = () => pg.evaluate(() => { const cs = [...document.querySelectorAll('[data-vq-case]')].filter((e) => e.getClientRects().length); const c = cs[0];
    const ts = [...document.querySelectorAll('h1, [role="heading"], .n-titre, .n-v3-titre')].filter((e) => e.getClientRects().length && /^\s*Ventes\s*$/.test(e.textContent || ''));
    const t = ts[0]; return c && t ? Math.round(c.getBoundingClientRect().top - t.getBoundingClientRect().bottom) : null; });
  const g1 = await ecart();
  const etatRobot = await pg.evaluate(() => { const p = document.querySelector('[data-robot-ligne]'); return p ? p.getAttribute('data-robot-etat') : null; });
  await pg.screenshot({ path: path.join(CAPT, `ventes-une-voix-${nom}-ventes.png`) });
  await pg.evaluate(() => document.querySelectorAll('.vrm-rc-ici, [data-robot-ligne]').forEach((e) => e.remove()));
  await pg.waitForTimeout(100);
  const g0 = await ecart();
  // Le robot peut avoir AUTRE chose à dire ici (à l'ordinateur sans extension : « L'extension n'est pas dans ce navigateur ») :
  // sa ligne est alors légitime. Le contrôle porte sur l'état « rien à dire ici » ; au téléphone il est EXIGÉ (aucune autre règle).
  if (etatRobot !== 'conseils') {
    ecartsJuges++;
    dit(etatRobot === 'ailleurs', `${nom} Ventes : le robot est « ailleurs » (la note le dit), pas « à jour »`, etatRobot);
    dit(g1 != null && g0 != null && g1 <= g0 + 1, `${nom} Ventes : la place du robot se referme (écart titre → 1re case ${g1} px, sans place ${g0} px)`, `${g1} > ${g0}`);
  } else console.log(`   (${nom} : le robot dit autre chose ici — ${r1.texte.slice(0, 80)} — l'écart n'est pas jugé)`);
  if (largeur < 600) dit(etatRobot !== 'conseils', `${nom} Ventes : au téléphone, rien d'autre à dire ⇒ l'écart est jugé`, etatRobot);
  // C. Achats
  await pg.goto(`http://localhost:${PORT}/?tab=achats`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => document.querySelector('[data-robot-conseil]'), null, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const r2 = await robot();
  dit(!/n.a pas été relu depuis/.test(r2.texte), `${nom} Achats : le robot ne dit jamais « n'a pas été relu depuis » pour une liste des ventes`, r2.texte.slice(0, 200));
  if (/compte_a/.test(r2.texte)) dit(/Ventes de compte_a (lues|pas à jour depuis) le \d+/.test(r2.texte), `${nom} Achats : le robot nomme ce qui est vieux`, r2.texte.slice(0, 200));
  await pg.screenshot({ path: path.join(CAPT, `ventes-une-voix-${nom}-achats.png`) });
  dit(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${nom} : pas de débordement horizontal`);
  dit(!errs.length, `${nom} : aucune erreur d’app`, errs.join(' | ').slice(0, 200));
  await ctx.close();
}

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [l, sombre] of [[390, true], [1512, false]]) {
      try { await scenario(b, 'ventes', l, sombre); } catch (e) { dit(false, `${l} s’exécute`, String(e.message || e).slice(0, 200)); }
    }
    dit(ecartsJuges >= 1, 'l’écart titre → 1re case a été jugé au moins une fois', String(ecartsJuges));
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\n❌ ventes-une-voix : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ ventes-une-voix : ${ok} verts`);
    process.exit(ko ? 1 : 0);
  }
})();
