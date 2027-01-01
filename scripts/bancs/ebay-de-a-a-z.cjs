// Banc (1er janv. 2027) : LE VENDEUR eBAY DE LA COMMANDE À LA DÉCLARATION, dans la vraie app (dist/), horloge au 1er février 2027.
// Commandes INVENTÉES (scripts/_vendeur-ebay-invente.cjs), totaux comptés à la main ; PARTICULIER puis PRO. Il exige :
//   la ligne publiée par l'app et l'écran « Cotisations » disent 580 € en décembre, 200 € en janvier (centimes, data-*) ; pro : le mois est
//   « peut-être » pris par eBay, puis « fait » quand il recopie le prélèvement ; jamais compté deux fois.
//   BANC_PORT=6352 SHOTS=<dossier> node scripts/bancs/ebay-de-a-a-z.cjs
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const { metaVersData } = require('./_meta.cjs');
const { allerSegment } = require('./_compta.cjs');
const { corpsEcrit } = require('./_ecriture-representee.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const { JEU } = require('../_vendeur-ebay-invente.cjs');
const PORT = Number(process.env.BANC_PORT) || 6352;
const SHOTS = process.env.SHOTS || '';
const MAINTENANT = '2027-02-10T10:00:00+01:00';
const ACCOUNTS = [];   // il ne vend que sur eBay
// Les profils Vinted (la forme réelle : `payload.user.business`, mesurée le 22 déc. — 17 false, 3 true, 2 sans le champ).
const PROFIL = (uid, login, business) => ({ id: `harvest_${uid}_profile`, data: { uid, payload: { user: { login, ...(business === undefined ? {} : { business, business_account: business ? { id: 9 } : null, business_account_id: business ? 9 : null }) } } } });
const PROFILS_PART = [PROFIL('111', 'atelier_test', false)];
const mainDe = (extra = {}) => ({ vrm_questions_posees: { q: { 'comptePro:222': { at: 1 } } }, vinted_regime: 'micro', vinted_urssaf_taux: 12.3, vinted_urssaf_freq: 'mensuel', ...extra });

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + d : '')); };
const SEUL = process.env.CAS ? new RegExp(process.env.CAS) : null;   // CAS='^B' : quelques scénarios seulement (mise au point)
const essaie = async (nom, f) => { if (SEUL && !SEUL.test(nom)) return; try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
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
    if (/->>/.test(src) && v != null && typeof v !== 'object') v = String(v);
    out[alias] = v == null ? null : v;
  }
  return out;
};
async function rendre(b, vp, opts) {
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(opts.maintenant || MAINTENANT));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} });   // l'écran SERVI, jamais le DOM d'avant que la porte des bancs pose
  if (opts.clair) await pg.addInitScript(() => { try { localStorage.setItem('vrm_apparence', JSON.stringify('clair')); } catch (_) {} });   // sinon : sombre (le défaut)
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => r.abort());   // rien ne sort d'ici : les routes servies sont posées ensuite
  const ROWS = [{ id: 'ebay_comptes', data: { comptes: opts.registre } }, { id: 'ebay_orders', data: { orders: JEU(), capturedAt: Date.parse(opts.maintenant || MAINTENANT) } }, { id: 'lbc_ventes', data: { ventes: {} } }, ...(opts.profils || [])];
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); const versMain = /[?&]id=eq\.main(&|$)/.test(decodeURIComponent(route.request().url())); for (const x of [].concat(corps || [])) if (x && (x.id === 'main' || (versMain && route.request().method() === 'PATCH')) && x.data && typeof x.data === 'object') opts.main = x.data; } catch (_) {}
      return route.fulfill({ status: route.request().method() === 'PATCH' ? 200 : 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: corpsEcrit(route.request()) });
    }
    if (/select=owner&limit=1/.test(u)) return j([{ owner: 'x' }]);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: '2027-02-10T08:00:00Z', cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([forme({ id: 'main', data: opts.main || {} })]);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    if (/id=like\.harvest_\*_profile/.test(u)) return j(ROWS.filter((r) => /^harvest_\d+_profile$/.test(r.id)).map(forme));
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (31 déc.) Argent attend l'offre LUE : le propriétaire abonné, comme declare-urssaf
  return { ctx, pg, errs };
}
const ouvrirDeclarer = async (pg) => {
  await pg.goto(`http://localhost:${PORT}/?tab=argent_declarer`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => [...document.querySelectorAll('[data-cot]')].some((x) => x.getClientRects().length) || /pas pu s'afficher/.test(document.body.innerText), null, { timeout: 90000 }).catch(() => {});
  await pg.waitForTimeout(3500);   // les types des comptes, la publication ; « Bravo, compte Pro » (une feuille à part) se ferme comme lui
  for (let k = 0; k < 4 && await pg.locator('.n-feuille-couche:visible').count(); k++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(700); }
};
// L'écran « Cotisations » tel que rendu : son état, ses nombres (centimes), une ligne par compte, son bouton.
const vue = (pg) => pg.evaluate(() => {
  const vus = (s, r = document) => [...r.querySelectorAll(s)].filter((x) => x.getClientRects().length), e = vus('[data-cot]')[0]; if (!e) return { etat: null };
  const a = (n) => e.getAttribute(n), g = vus('[data-cot-geste]', e)[0], h = (x) => (x ? Math.round(x.getBoundingClientRect().height) : 0), c = vus('.cot-centre', e)[0];
  return { etat: a('data-cot'), periode: a('data-cot-periode-vue'), ventes: a('data-cot-ventes'), couvert: a('data-cot-couvert'), moins: a('data-cot-moins') === '1', zero: a('data-cot-zero') === '1' && vus('[data-cot-zero-geste]', e).length === 1,
    comptes: Object.fromEntries(vus('[data-cot-compte]', e).map((x) => [x.closest('[data-cot-groupe]').getAttribute('data-cot-groupe') + ' ' + x.getAttribute('data-cot-compte'), [x.getAttribute('data-cot-etat'), x.getAttribute('data-cot-ca') || x.getAttribute('data-cot-pris') || '', x.getAttribute('data-cot-taux') || '', x.getAttribute('data-cot-approx') ? '≈' : ''].join('|')])),
    toi: vus('[data-cot-toi="fait"]', e).length, geste: g ? g.getAttribute('data-cot-geste') : null, cumul: vus('[data-cot-cumul]', e).map((x) => x.getAttribute('data-cot-cumul'))[0], part: Number(e.querySelector('[data-cot-part]').getAttribute('data-cot-part')), suivante: vus('[data-cot-suivante]', e).map((x) => x.getAttribute('data-cot-suivante'))[0] || null,
    pleins: vus('.cot-b.is-plein', e).length, hG: h(g), hR: vus('.cot-r', e).map(h), centre: c ? c.innerText : '', question: !!document.querySelector('[data-cot="question"]'), coupes: vus('.cot-r-nom', e).filter((x) => x.scrollWidth > x.clientWidth + 1 || getComputedStyle(x).textOverflow === 'ellipsis').length, liens: vus('a.cot-r', e).map((x) => x.getAttribute('href')) };
});
// Une écriture part au nuage après un court regroupement : on attend l'effet (20 s au plus), jamais un délai fixe (§6.5).
const jusqua = async (pg, f) => { let x = null; for (let i = 0; i < 50; i++) { x = await f(); if (x) return x; await pg.waitForTimeout(400); } return x; };
const toucher = async (pg, s) => { const l = pg.locator(s).filter({ visible: true }).first(); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 25000, noWaitAfter: true }); await pg.waitForTimeout(900); };
const sain = async (pg, quoi, errs) => {
  const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
  dit(r.sw <= r.cw + 1, `${quoi} : aucun débordement horizontal`, `${r.sw} > ${r.cw}`);
  const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(r.t);
  dit(!m && !errs.length, `${quoi} : l'écran n'est pas tombé sur le garde-fou, aucune erreur de page`, (m && m[0]) || errs.join(' | ').slice(0, 200));
  dit(!/encaiss/i.test(r.t), `${quoi} : jamais « encaissé » à l'écran`);
};
const capture = async (pg, nom) => {
  if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
  await pg.evaluate(() => window.scrollTo(0, 0)).catch(() => {}); await pg.waitForTimeout(900);
  await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {});
};

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const J = (x) => JSON.stringify(x), at = '2027-02-01T09:00:00+01:00';
  const CAS = [['particulier', 'particulier', null, 'autres eBay:principal', 'a-declarer|20000||', '20000'], ['pro', 'pro', null, 'autres eBay:principal', 'peut-etre|20000||', '20000'],
    ['pro-preleve', 'pro', { '2027-01': { eBay: { ca: 200, cot: 24.6, at: Date.parse(at) } } }, 'pros eBay:principal', 'fait|2460||', '0']];
  for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) for (const [nom, type, preleve, cle, attendu, reste] of CAS) await essaie(`${nom} ${vp.width}`, async () => {
    const T = `${nom} ${vp.width} px`, opts = { maintenant: at, registre: [{ principal: true, cle: 'principal', pseudo: 'atelier', type }], main: mainDe(preleve ? { vrm_urssaf_precompte: preleve } : {}) };
    const { ctx, pg, errs } = await rendre(b, vp, opts);
    await ouvrirDeclarer(pg);
    const publie = async () => { const l = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vinted_urssaf_mois')); } catch (_) { return null; } }); return Object.fromEntries(((l && l.mois) || []).map((x) => [x.ym, [x.n, x.ca]])); };
    const p = await jusqua(pg, async () => { const x = await publie(); return x['2026-12'] ? x : null; }) || await publie();
    dit(J(p['2026-12']) === '[6,580]' && J(p['2027-01']) === '[2,200]', `A ${T} : l'app publie décembre 6 ventes 580 €, janvier 2 ventes 200 €`, J(p));
    const choisir = async (ym) => { const s = pg.locator('[data-cot-periode]').filter({ visible: true }).first(); if (await s.count()) await s.selectOption(ym); await pg.waitForTimeout(900); return vue(pg); };
    const jan = await choisir('2027-01');
    dit(jan.ventes === reste && jan.comptes[cle] === attendu, `B ${T} : janvier sur « Cotisations »`, J(jan));
    dit(await pg.locator('[data-cot-manque]').filter({ visible: true }).count() === 0, `B ${T} : janvier n'a rien qui manque (celles de décembre n'y débordent pas)`);
    await sain(pg, `B ${T}`, errs); await capture(pg, `${nom}-janvier-${vp.width}`);
    const dec = await choisir('2026-12');
    const nManque = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-cot-manque]')].find((x) => x.getClientRects().length); return e ? e.getAttribute('data-cot-manque') : null; });
    dit(nManque === '3', `D ${T} : décembre dit ses 3 ventes pas encore dedans (remboursée en partie, livres, frais pas lus)`, String(nManque));
    dit(dec.ventes === '58000' && dec.couvert === '0', `C ${T} : décembre 2026 entier à déclarer soi-même, 580 €`, J(dec)); await capture(pg, `${nom}-decembre-${vp.width}`);
    await ctx.close();
  });
  await b.close(); srv.close(); console.log(ko ? `\n❌ ebay-de-a-a-z : ${ko} rouge(s)` : '\n✅ ebay-de-a-a-z'); process.exit(ko ? 1 : 0);
})();
