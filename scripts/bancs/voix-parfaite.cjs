// ═══════════════════════════════════════════════════════════════════════════
// BANC : LA RECHERCHE À LA VOIX, « parfaite, sans friction » (1er déc. 2026)
//        (node scripts/bancs/voix-parfaite.cjs — après le build)
//        BANC_PORT=… pour un autre port · BANC_DIST=… pour un autre build
// ═══════════════════════════════════════════════════════════════════════════
// La reconnaissance vocale n'existe PAS dans le Chromium du banc (et n'est pas du code
// de VRM) : une FAUSSE `SpeechRecognition` que le banc pilote (transcriptions données).
// Données INVENTÉES (le dépôt est public). Il exige, à 390 px tactile et 1512 px sombre :
//   · pendant l'écoute : l'ONDE et « Je t’écoute… » ; l'onde s'anime quand une voix est entendue ;
//   · « Hey, cherche le numéro cent vingt-quatre s’il te plaît » ⇒ la fiche N°124 ;
//   · « un deux quatre » (chiffre par chiffre) ⇒ la fiche N°124 ;
//   · SILENCE après « B cent vingt-cinq » (aucune tranche finale) ⇒ l'écoute s'arrête SEULE
//     et la fiche B125 s'ouvre ;
//   · « vente Nike d’hier » ⇒ une recherche (jamais une action) : la phrase comprend
//     ventes · Nike · hier, aucun mot « d’hier » cherché ;
//   · rien entendu ⇒ l'écoute s'arrête seule et le dit ;
//   · iPhone « service-not-allowed » ⇒ SA phrase (écran d'accueil), plus de micro ;
//   · VRM en anglais : la reconnaissance écoute en en-GB, « Listening… », « number one hundred
//     twenty-four » ⇒ la fiche N°124 ;
//   · le champ NATIF d'Annonces (celui que l'écran montre) : un micro, l'onde à la place de la loupe, N° lu ;
//   · à l'ordinateur, la recherche ouverte (⌘K) a son micro ;
//   · aucune erreur de page, aucun débordement.
// Captures : $TMPDIR/vrm-bancs/voix-parfaite/*.png (À REGARDER).
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const SHOTS = path.join(os.tmpdir(), 'vrm-bancs', 'voix-parfaite');
fs.mkdirSync(SHOTS, { recursive: true });

const MAINTENANT = Date.now(), H = 3600000;
const ilYaH = (h) => new Date(MAINTENANT - h * H).toISOString();
const T = 'Nike Dunk Low Panda taille 42';
const NUMEROS = {};
for (let i = 0; i < 50; i++) NUMEROS['p' + (201 + i)] = { numero: String(201 + i), title: T, price: '80', accountId: '111' };
NUMEROS['9124'] = { numero: '124', title: 'Asics Gel-Kayano 14 argent', price: '90', accountId: '111' };
NUMEROS.b125 = { numero: 'B125', title: 'Adidas Samba OG blanche', price: '70', accountId: '111' };
NUMEROS.n125 = { numero: '125', title: 'Puma Speedcat rouge', price: '75', accountId: '111' };
NUMEROS.n7 = { numero: '7', title: 'Salomon XT-6 noire', price: '60', accountId: '111' };
NUMEROS.n007 = { numero: '007', title: 'Salomon XT-6 grise', price: '60', accountId: '111' };
const ITEMS = [{ id: 9124, title: 'Asics Gel-Kayano 14 argent', brand_title: 'Asics', price: { amount: '90.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, photo: null, size_title: '42', status: 'Très bon état', view_count: 3, favourite_count: 0, created_at_ts: MAINTENANT - 3 * 86400000, nPhotos: 2 }];
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: ilYaH(0) }];
const ROWS = [
  { id: 'main', data: { vinted_annonce_numeros: NUMEROS, vinted_dark: false } },
  { id: 'harvest_111_listings', data: { capturedAt: ilYaH(0.2), payload: { items: ITEMS } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: ilYaH(0.2), nItems: 0, payload: { my_orders: [] } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: ilYaH(0.2), nItems: 0, payload: { my_orders: [] } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).replace(/\s+/g, ' ').slice(0, 300)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul (BANC_PORT)'); process.exit(1); });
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
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};
const motif = (p) => new RegExp('^' + p.replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');

// La fausse reconnaissance, pilotée par le banc.
const FAUSSE = () => {
  const V = window.__voix = { vues: [], derniere: null };
  class FausseSR {
    constructor() { V.vues.push(this); V.derniere = this; }
    start() { this.demarree = true; this.arrets = 0; }
    stop() { this.arrets++; setTimeout(() => this.onend && this.onend(), 0); }
    abort() { this.onend && this.onend(); }
  }
  V.dire = (tr) => { const r = V.derniere; r && r.onresult && r.onresult({ results: tr.map(([t, f]) => Object.assign([{ transcript: t }], { isFinal: f })) }); };
  V.parle = () => { const r = V.derniere; r && r.onspeechstart && r.onspeechstart(); };
  V.fin = () => { const r = V.derniere; r && r.onend && r.onend(); };
  V.erreur = (c) => { const r = V.derniere; r && r.onerror && r.onerror({ error: c }); r && r.onend && r.onend(); };
  window.webkitSpeechRecognition = FausseSR;
  window.SpeechRecognition = FausseSR;
};

async function preparer(b, vp, { sombre = false, voix = true, onglet = 'journee', langue = null } = {}) {
  const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ s, l }) => { try { localStorage.setItem('vrm_acces_direct', '1'); if (s) localStorage.setItem('vinted_dark', 'true'); if (l) localStorage.setItem('vrm_langue', JSON.stringify(l)); } catch (_) {} }, { s: sombre, l: langue });
  if (voix) await pg.addInitScript(FAUSSE);
  else await pg.addInitScript(() => { try { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', async (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j([]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || ilYaH(0), cap: r.data.capturedAt });
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(ROWS.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = motif(lk[1]); let l = ROWS.filter((r) => re.test(r.id)); const rg = req.headers()['range']; if (rg) { const m = /(\d+)-(\d+)/.exec(rg); if (m) l = l.slice(+m[1], +m[2] + 1); } return j(l.map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=${onglet}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(2200);
  return { ctx, pg, errs };
}
const attendre = (pg, f, arg, ms = 6000) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const pret = async (pg, tel) => {
  const sel = tel ? 'button[data-recherche-loupe]' : '[data-barre-recherche]';
  for (let i = 0; i < 80; i++) { const ok = await pg.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width) return false; const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!(t && (e === t || e.contains(t))); }, sel); if (ok) return true; await pg.waitForTimeout(250); }
  return false;
};
const ouvrirLoupe = async (pg, tel) => {
  if (await pg.$('[data-recherche-panneau]')) return;   // déjà ouverte (une fiche refermée laisse la loupe ouverte)
  await pret(pg, tel);
  if (tel) await pg.locator('button[data-recherche-loupe]').first().tap();
  else { await pg.locator('body').click({ position: { x: 5, y: 400 } }).catch(() => {}); await pg.keyboard.press('ControlOrMeta+k'); }
  await attendre(pg, () => { const p = document.querySelector('[data-recherche-panneau]'); return p && p.getAttribute('data-recherche-pret') === '1'; });
};
const micLoupe = (tel) => tel ? '.vrm-hdr-recherche [data-mic-dictee]' : '[data-barre-recherche] [data-mic-dictee]';
const champ = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-recherche-champ]'); return e ? e.value : null; });
const fermerFiche = async (pg) => { await pg.keyboard.press('Escape'); await attendre(pg, () => !document.querySelector('[data-fiche-paire]'), null, 3000); };
const debord = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

const fiche = (pg) => pg.evaluate(() => { const f = document.querySelector('[data-fiche-paire]'); return f ? f.getAttribute('data-fiche-paire') : null; });
const dire = async (pg, tel, texte) => { await pg.locator(micLoupe(tel)).first().click(); await pg.evaluate((t) => { window.__voix.dire([[t, true]]); window.__voix.fin(); }, texte); };

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 1512, height: 950 }, true]]) {
      const tel = vp.width < 600; const TT = `[${vp.width}${sombre ? ' sombre' : ''}]`; const suf = `${vp.width}${sombre ? '-sombre' : ''}`;
      console.log(`── ${vp.width} px${sombre ? ' · sombre' : ''}`);
      const { ctx, pg, errs } = await preparer(b, vp, { sombre });
      await essaie('onde', async () => {
        await ouvrirLoupe(pg, tel);
        await pg.locator(micLoupe(tel)).first().click();
        const x = await pg.evaluate(() => { const l = document.querySelector('[data-voix-ecoute="1"]'); const o = l && l.querySelector('[data-voix-onde]'); const j = l && l.querySelector('[data-voix-jecoute]');
          const anim = o ? getComputedStyle(o.querySelector('i')).animationName : ''; return l ? { onde: o ? o.getAttribute('data-voix-onde') : null, barres: o ? o.children.length : 0, anim, j: j ? j.textContent : null } : null; });
        dit(x && x.onde === 'attend' && x.barres === 5 && /vrm-voix-onde/.test(x.anim) && x.j === 'Je t’écoute…', `${TT} pendant l’écoute : l’onde (5 barres animées) et « Je t’écoute… »`, JSON.stringify(x));
        await pg.screenshot({ path: path.join(SHOTS, `ecoute-${suf}.png`) });
        await pg.evaluate(() => window.__voix.parle());
        const p = await attendre(pg, () => { const o = document.querySelector('[data-voix-ecoute="1"] [data-voix-onde]'); return o && o.getAttribute('data-voix-onde') === 'parle'; }, null, 3000);
        dit(p, `${TT} une voix entendue ⇒ l’onde s’anime plus (data-voix-onde="parle")`);
        await pg.evaluate(() => window.__voix.dire([['Hey, cherche le numéro cent vingt', false]]));
        await pg.screenshot({ path: path.join(SHOTS, `entends-${suf}.png`) });
        await pg.evaluate(() => { window.__voix.dire([['Hey, cherche le numéro cent vingt-quatre s’il te plaît', true]]); window.__voix.fin(); });
        await attendre(pg, () => !!document.querySelector('[data-fiche-paire]'));
        const n = await fiche(pg);
        dit(n === '124', `${TT} « Hey, cherche le numéro cent vingt-quatre s’il te plaît » ⇒ la fiche N°124`, String(n));
        await fermerFiche(pg);
      });
      await essaie('chiffre par chiffre', async () => {
        await ouvrirLoupe(pg, tel);
        await dire(pg, tel, 'un deux quatre');
        await attendre(pg, () => !!document.querySelector('[data-fiche-paire]'));
        const n = await fiche(pg);
        dit(n === '124', `${TT} « un deux quatre » (chiffre par chiffre) ⇒ la fiche N°124 (jamais la 7)`, String(n));
        await fermerFiche(pg);
      });
      await essaie('silence', async () => {
        await ouvrirLoupe(pg, tel);
        await pg.locator(micLoupe(tel)).first().click();
        await pg.evaluate(() => window.__voix.dire([['B cent vingt-cinq', false]]));
        await pg.waitForTimeout(1000);
        const avant = await pg.evaluate(() => ({ arrets: window.__voix.derniere.arrets, ecoute: !!document.querySelector('[data-voix-ecoute="1"]') }));
        dit(avant.arrets === 0 && avant.ecoute, `${TT} 1 s après le dernier mot : il écoute encore`, JSON.stringify(avant));
        const ok = await attendre(pg, () => !!document.querySelector('[data-fiche-paire]'), null, 5000);
        const x = await pg.evaluate(() => ({ arrets: window.__voix.derniere.arrets, f: (document.querySelector('[data-fiche-paire]') || { getAttribute: () => null }).getAttribute('data-fiche-paire') }));
        dit(ok && x.arrets >= 1 && x.f === 'B125', `${TT} SILENCE (aucune tranche finale) ⇒ l’écoute s’arrête seule, la fiche B125 s’ouvre`, JSON.stringify(x));
        await fermerFiche(pg);
      });
      await essaie('phrase hier', async () => {
        await ouvrirLoupe(pg, tel);
        await dire(pg, tel, 'Vente Nike d’hier.');
        await attendre(pg, () => !!document.querySelector('[data-recherche-panneau] [data-phrase-filtres]'));
        const x = await pg.evaluate(() => { const p = document.querySelector('[data-recherche-panneau] [data-phrase-filtres]'); return { filtres: p ? p.getAttribute('data-phrase-filtres') : null, v: (document.querySelector('[data-recherche-champ]') || {}).value, fiche: !!document.querySelector('[data-fiche-paire]') }; });
        const f = (x.filtres || '').split(' ');
        dit(f.includes('jour') && f.includes('quoi') && f.includes('marque') && !f.includes('mots') && !x.fiche && x.v === 'Vente Nike d’hier', `${TT} « vente Nike d’hier » ⇒ une recherche : ventes · Nike · hier, aucun mot cherché, rien d’ouvert`, JSON.stringify(x));
        dit((await debord(pg)) <= 1, `${TT} aucun débordement`);
        await pg.screenshot({ path: path.join(SHOTS, `hier-${suf}.png`) });
      });
      await essaie('rien entendu', async () => {
        await pg.locator(micLoupe(tel)).first().click();
        const ok = await attendre(pg, () => { const e = document.querySelector('[data-recherche-panneau] [data-voix-erreur="aucun-son"]'); return e && /rien entendu/.test(e.innerText); }, null, 12000);
        dit(ok, `${TT} rien entendu ⇒ l’écoute s’arrête seule et le dit`);
        await pg.screenshot({ path: path.join(SHOTS, `rien-${suf}.png`) });
      });
      await essaie('service', async () => {
        await pg.locator(micLoupe(tel)).first().click();
        await pg.evaluate(() => window.__voix.erreur('service-not-allowed'));
        const ok = await attendre(pg, () => { const e = document.querySelector('[data-recherche-panneau] [data-voix-erreur="service"]'); return e && /écran d’accueil/.test(e.innerText); });
        dit(ok && !(await pg.$(micLoupe(tel))), `${TT} iPhone « service-not-allowed » ⇒ SA phrase (écran d’accueil, réglages), plus de micro`);
        await pg.screenshot({ path: path.join(SHOTS, `service-${suf}.png`) });
      });
      dit(!errs.length, `${TT} aucune erreur de page`, errs.join(' | ').slice(0, 300));
      await ctx.close();

      // ── VRM en anglais ──────────────────────────────────────────────────
      const { ctx: c2, pg: p2, errs: e2 } = await preparer(b, vp, { sombre, langue: 'en' });
      await essaie('anglais', async () => {
        await ouvrirLoupe(p2, tel);
        await p2.locator(micLoupe(tel)).first().click();
        const x = await p2.evaluate(() => ({ lang: window.__voix.derniere && window.__voix.derniere.lang, j: (document.querySelector('[data-voix-jecoute]') || {}).textContent }));
        dit(x.lang === 'en-GB' && x.j === 'Listening…', `${TT} VRM en anglais : la reconnaissance écoute en en-GB, « Listening… »`, JSON.stringify(x));
        await p2.screenshot({ path: path.join(SHOTS, `anglais-${suf}.png`) });
        await p2.evaluate(() => { window.__voix.dire([['number one hundred twenty-four please', true]]); window.__voix.fin(); });
        await attendre(p2, () => !!document.querySelector('[data-fiche-paire]'));
        const n = await fiche(p2);
        dit(n === '124', `${TT} « number one hundred twenty-four please » ⇒ la fiche N°124`, String(n));
      });
      dit(!e2.length, `${TT} anglais : aucune erreur de page`, e2.join(' | ').slice(0, 300));
      await c2.close();

      // ── Un champ de liste : Annonces ─────────────────────────────────────
      const { ctx: c3, pg: p3, errs: e3 } = await preparer(b, vp, { onglet: 'cat_annonces', sombre });
      await essaie('champ Annonces', async () => {
        const sel = 'form[data-n-recherche] [data-n-recherche-micro]';   // le champ natif que l'écran montre
        await p3.waitForSelector(sel, { timeout: 10000 }).catch(() => {});
        await p3.locator(sel).first().click();
        const onde = await attendre(p3, () => !!document.querySelector('form[data-n-recherche] .n-recherche-loupe [data-voix-onde]'), null, 3000);
        dit(onde, `${TT} Annonces : pendant l’écoute, l’onde remplace la loupe du champ`);
        await p3.evaluate(() => window.__voix.dire([['numéro cent', false]]));
        await p3.screenshot({ path: path.join(SHOTS, `annonces-onde-${suf}.png`) });
        await p3.evaluate(() => { window.__voix.dire([['numéro cent vingt-quatre', true]]); window.__voix.fin(); });
        await p3.waitForTimeout(300);
        const v = await p3.$eval('form[data-n-recherche] input', (e) => e.value);
        const loupe = await p3.evaluate(() => !document.querySelector('form[data-n-recherche] [data-voix-onde]'));
        dit(v === '124' && loupe, `${TT} Annonces : « numéro cent vingt-quatre » ⇒ « 124 », la loupe revient`, JSON.stringify({ v, loupe }));
      });
      dit(!e3.length, `${TT} Annonces : aucune erreur de page`, e3.join(' | ').slice(0, 300));
      await c3.close();
    }
  } catch (e) { dit(false, 'le banc a pu tourner', String(e && e.message).slice(0, 300)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(`\nCaptures : ${SHOTS}`);
  console.log(ko ? `\n❌ recherche à la voix : ${ko} rouge(s).` : `\n✅ recherche à la voix : tout est vert`);
  process.exit(ko ? 1 : 0);
})();
