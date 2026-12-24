// ── BANC : « NE PAS TOUCHER » SUR LA FICHE (24 déc., proposition 212) — bâti sur fiche-mini-auto ─────────────────────
// A. le groupe « Ne pas toucher » est sur la fiche du N°118, ÉTEINT par défaut, 44 px au doigt ; B. le toucher le pose SANS
// confirmation et ÉCRIT `vrm_ne_pas_toucher` avec le N° 118 et l'annonce vinted:6118 ; C. le retirer DEMANDE (confirmation),
// « Garder protégé » ⇒ toujours protégé ; D. aucune erreur, aucun débordement ; captures 390 et 1512 regardées.
// L'en-tête d'origine (gardé pour mémoire) :
// Julien (20 déc.) : « un prix minimum à accepter, et l'extension accepte toute seule les offres dès qu'une personne a fait
// une offre supérieure à ce prix ». Sur la fiche d'une annonce Vinted qui porte un prix mini, à côté du N° :
//   A. le groupe « Accepter seul les offres » est là, la phrase dit SON prix (« Dès 40 € … ») — le prix lu, jamais inventé ;
//   B. ÉTEINT par défaut (data-fd-mini-auto="off"), l'interrupteur se touche (44 px au doigt) ;
//   C. allumer DEMANDE (la confirmation du moteur) ; « Annuler » ⇒ toujours éteint, rien d'écrit ;
//   D. une fiche SANS prix mini : la phrase invite à poser un prix mini d'abord (aucun prix inventé) ;
//   E. aucune erreur, aucun débordement ; captures (390 et 1512) regardées.
// Données INVENTÉES (le dépôt est public).
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 9243);
const SHOTS = process.env.SHOTS || os.tmpdir();

const M = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr', updated_at: iso(M) }];
const FICHES = {
  6118: { numero: '118', title: 'New Balance 990 taille 43', numberedAt: '2026-10-21T10:00:00Z', auto: false, min: '40', accountId: '111' },
  6119: { numero: '119', title: 'Asics Gel-Lyte III taille 42', numberedAt: '2026-10-21T10:00:00Z', auto: false, accountId: '111' },
};
const item = (id, title) => ({ id: Number(id), title, price: { amount: '60.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, favourite_count: 3, view_count: 40 });
const LISTINGS = [item(6118, FICHES[6118].title), item(6119, FICHES[6119].title)];
const ROWS = [
  { id: 'main', data: { vinted_annonce_numeros: FICHES, vinted_used_numeros: ['118', '119'] } },
  { id: 'harvest_111_listings', data: { capturedAt: iso(M - 600e3), payload: { items: LISTINGS, pagination: { total_entries: LISTINGS.length } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(M), payload: { my_orders: [] } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };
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
    let x = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) x = x == null ? null : x[seg];
    out[alias] = x == null ? null : (/->>/.test(src) && typeof x !== 'object' ? String(x) : x);
  }
  return out;
};
const ecrits = [];
async function rendre(b, vp) {
  const ctx = await b.newContext({ viewport: vp, timezoneId: 'Europe/Paris', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(({ n }) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(n)); } catch (_) {} }, { n: FICHES });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') { const pd = route.request().postData() || ''; if (/vrm_ne_pas_toucher/.test(pd)) ecrits.push(pd); return j([]); }
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data$/.test(sel) && sel !== 'data') ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || iso(M), cap: r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(ROWS.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(ROWS.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.goto(`http://localhost:${PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(6000);   // (24 déc.) machine chargée : le temps que la coque monte
  return { ctx, pg, errs };
}
async function fiche(pg, n) {
  await pg.evaluate(() => { const b = document.querySelector('[data-fiche-fermer]'); if (b) b.click(); });
  await pg.waitForTimeout(150);
  await pg.evaluate((n) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: n })), n);
  await pg.waitForSelector('[data-fiche-paire]', { timeout: 30000 });
  for (let i = 0; i < 60; i++) { const l = await pg.evaluate(() => (document.querySelector('[data-fiche-paire]') || { getAttribute: () => '1' }).getAttribute('data-fiche-lecture-en-cours')); if (l === '0') break; await pg.waitForTimeout(250); }
  await pg.waitForTimeout(300);
}
const lireMini = (pg) => pg.evaluate(() => {
  const g = document.querySelector('[data-fiche-paire] [data-fd-mini-auto]');
  if (!g) return null;
  const i = g.querySelector('[data-fd-mini-auto-interrupteur]');
  const r = i ? i.getBoundingClientRect() : null;
  const sc = g.closest('[data-fiche-paire]');
  return { etat: g.getAttribute('data-fd-mini-auto'), mini: g.getAttribute('data-fd-mini-auto-mini'), texte: g.innerText.replace(/\s+/g, ' ').trim(),
    h: r ? Math.round(r.height) : 0, w: r ? Math.round(r.width) : 0, deborde: sc ? sc.scrollWidth > sc.clientWidth + 1 : false };
});

const lireNpt = (pg) => pg.evaluate(() => {
  const g = document.querySelector('[data-fiche-paire] [data-fd-npt]');
  if (!g) return null;
  const i = g.querySelector('[data-fd-npt-interrupteur]');
  const r = i ? i.getBoundingClientRect() : null;
  const sc = g.closest('[data-fiche-paire]');
  return { etat: g.getAttribute('data-fd-npt'), texte: g.innerText.replace(/\s+/g, ' ').trim(), h: r ? Math.round(r.height) : 0, deborde: sc ? sc.scrollWidth > sc.clientWidth + 1 : false };
});
(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent — npm run build d’abord'); srv.close(); process.exit(1); }
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      const T = vp.width + 'px';
      console.log('── ' + T);
      const { ctx, pg, errs } = await rendre(b, vp);
      await essaie('A', async () => {
        await fiche(pg, '118');
        const g = await lireNpt(pg);
        dit(!!g && /Ne pas toucher/.test(g.texte), `A ${T} « Ne pas toucher » sur la fiche du N°118`, g && g.texte);
        dit(!!g && g.etat === 'off', `A ${T} éteint par défaut`, g && g.etat);
        dit(!!g && g.h >= (vp.width < 600 ? 44 : 24) && !g.deborde, `A ${T} l'interrupteur se touche, rien ne déborde`, g && String(g.h));
        await pg.evaluate(() => { const g = document.querySelector('[data-fd-npt]'); if (g) g.scrollIntoView({ block: 'center' }); });
        await pg.waitForTimeout(250);
        await pg.screenshot({ path: path.join(SHOTS, `ne-pas-toucher-${vp.width}-off.png`) });
        const n0 = ecrits.length;
        await pg.click('[data-fd-npt-interrupteur]');
        let g2 = null;
        for (let i = 0; i < 20; i++) { await pg.waitForTimeout(250); g2 = await lireNpt(pg); if (g2 && g2.etat === 'on') break; }
        const conf0 = await pg.$('[data-confirmation]');
        // L'écriture : la valeur rangée sur l'appareil (la synchronisation vers la base part ensuite, regroupée).
        let ec = '';
        for (let i = 0; i < 40; i++) { ec = (await pg.evaluate(() => localStorage.getItem('vrm_ne_pas_toucher') || '')) + ' ' + ecrits.slice(n0).join(' '); if (/vinted:6118/.test(ec)) break; await pg.waitForTimeout(250); }
        dit(!conf0 && !!g2 && g2.etat === 'on', `B ${T} protéger ne demande rien : allumé`, g2 && g2.etat);
        dit(/"118"\s*:/.test(ec) && /vinted:6118/.test(ec), `B ${T} écrit le N° 118 et l'annonce vinted:6118 (identités, jamais le titre)`, ec.slice(0, 200));
        await pg.screenshot({ path: path.join(SHOTS, `ne-pas-toucher-${vp.width}-on.png`) });
        const n1 = ecrits.length;
        await pg.click('[data-fd-npt-interrupteur]');
        const conf = await pg.waitForSelector('[data-confirmation]', { timeout: 4000 }).then(() => true, () => false);
        if (conf) await pg.screenshot({ path: path.join(SHOTS, `ne-pas-toucher-${vp.width}-confirmer.png`) });
        dit(conf, `C ${T} le rendre aux automatismes DEMANDE d'abord`);
        if (conf) {
          await pg.evaluate(() => { const c = document.querySelector('[data-confirmation]'); const bt = c && [...c.querySelectorAll('button')].find((x) => !x.hasAttribute('data-confirmer-ok')); if (bt) bt.click(); });
          await pg.waitForTimeout(500);
          const g3 = await lireNpt(pg);
          dit(!!g3 && g3.etat === 'on' && ecrits.length === n1 && /vinted:6118/.test(await pg.evaluate(() => localStorage.getItem('vrm_ne_pas_toucher') || '')), `C ${T} « Garder protégé » ⇒ toujours protégé, rien d'écrit`, g3 && g3.etat);
        }
      });
      dit(errs.length === 0, `D ${T} aucune erreur de page`, errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
  } finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ ne-pas-toucher : ${ko} rouge(s)` : '\n✅ ne-pas-toucher : vert');
  process.exit(ko ? 1 : 0);
})();
