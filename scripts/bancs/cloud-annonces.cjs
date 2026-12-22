// ═══════════════════════════════════════════════════════════════════════════
// BANC : LE « CLOUD » D'ANNONCES ET « REMETTRE EN VENTE » (22 déc., chantier cloud-annonces)
//        npm run build && node -r ./scripts/bancs/_porte-banc.cjs scripts/bancs/cloud-annonces.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Une base INVENTÉE (aucune donnée réelle), horloge fixée au 22 décembre 2026, 15 h. Un compte Vinted (111) :
//   coffre 9001 · en ligne (lecture complète d'il y a une minute)           ⇒ « En ligne », aucun geste de remise
//   coffre 9002 · vente tx 7002, transaction ANNULÉE avant l'envoi (500)     ⇒ « Revenue », « Remettre en vente »
//   coffre 9003 · vente tx 7003 finalisée                                    ⇒ « Vendue », « Remettre en vente »
//   coffre 9004 · ni en ligne ni vendue                                      ⇒ « Plus en ligne », « À la main »
//   50 coffres 9100… au MÊME titre, absents                                  ⇒ 50 lignes, 50 identités
//   une vente tx 7009 au MÊME titre SANS identité                             ⇒ ne désigne AUCUNE des 50
// L'extension du banc est à jour MAIS ne porte pas encore `remiseenvente` (le train de l'extension lui donne sa version) :
// « Remettre en vente » est ÉTEINT avec sa raison, aucune commande ne part. « À la main » ouvre « Republier à la main ».
// Jugé sur des data-*. `BANC_CAPTURE=<dossier>` : captures 390 tactile et 1512, clair et sombre.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4561;
const CAPT = process.env.BANC_CAPTURE || '';

const MAINTENANT = new Date(2026, 11, 22, 15, 0, 0);
const iso = (d) => d.toISOString();
const sec = (d) => Math.floor(d.getTime() / 1000);
const ilya = (j) => new Date(MAINTENANT.getTime() - j * 86400000);
const accounts = [{ id: 1, vinted_user_id: '111', login: 'atelier_sneak', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT), created_at: iso(new Date(2025, 0, 1)), owner: null }];
const MEME = 'Nike Air Force 1 blanche taille 42';
const coffre = (id, titre, prix, j) => ({ id: `coffre_111_${id}`, data: { id: String(id), uid: '111', title: titre, desc: 'Très bon état, boîte d’origine.', brand: 'Nike', size: '42', etat: 'Très bon état', price: prix, photos: [], nPhotos: 4, savedAt: iso(ilya(j)), firstSavedAt: iso(ilya(j + 10)) } });
const COFFRES = [
  coffre(9001, 'Asics Gel Kayano 14 taille 43', 85, 3),
  coffre(9002, 'Salomon XT-6 blanc taille 40', 120, 6),
  coffre(9003, 'New Balance 550 vert taille 41', 95, 9),
  coffre(9004, 'Adidas Samba noire taille 39', 70, 12),
  ...Array.from({ length: 50 }, (_, i) => coffre(9100 + i, MEME, 60, 20)),
];
const annonce = (id, titre) => ({ id, title: titre, price: { amount: '85', currency_code: 'EUR' }, created_at_ts: sec(ilya(3)), is_closed: false, is_hidden: false, is_draft: false, view_count: 10, favourite_count: 1 });
const vente = (tx, titre, status) => ({ transaction_id: tx, id: tx, title: titre, price: { amount: '100', currency_code: 'EUR' }, status, date: iso(ilya(5)) });
const txn = (tx, item, s, titre) => ({ id: `harvest_111_txn_${tx}`, data: { capturedAt: iso(ilya(1)), payload: { transaction: { id: tx, item_id: item, status: s, status_title: titre, status_updated_at: iso(ilya(1)), ship_status_title: '' } } } });
const rows = [
  ...COFFRES,
  { id: 'harvest_111_listings', data: { capturedAt: iso(new Date(MAINTENANT.getTime() - 60000)), payload: { items: [annonce(9001, COFFRES[0].data.title)], pagination: { total_entries: 1 } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(MAINTENANT), payload: { my_orders: [vente(7002, 'Salomon XT-6 blanc taille 40', 'Commande annulée'), vente(7003, 'New Balance 550 vert taille 41', 'Commande finalisée'), vente(7009, MEME, 'Commande finalisée')] } } },
  txn(7002, 9002, 500, 'Commande annulée'),
  txn(7003, 9003, 450, 'Commande finalisée'),
  { id: 'vinted_listing_dates', data: {} },
  { id: 'ebay_orders', data: { orders: [] } },
];
const MAIN = { vinted_annonce_numeros: { '9002': { numero: '41', title: 'Salomon XT-6 blanc taille 40' }, '9003': { numero: '42', title: 'New Balance 550 vert taille 41' } } };

function projette(row, select) {
  if (!select || select === '*') return row;
  const out = {};
  for (const part of select.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const alias = m[1] || m[2].split('->').pop().replace(/^>/, ''); const src = m[2];
    if (src === 'id' || src === 'updated_at') { out[alias] = row[src] || (src === 'updated_at' ? iso(MAINTENANT) : null); continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (/^data(->|->>)/.test(src)) { const reste = src.replace(/^data(->>|->)/, ''); let v = row.data;
      for (const seg of reste.split(/->>|->/)) v = (v == null ? null : v[seg.replace(/^"|"$/g, '')]); out[alias] = (v == null) ? null : (/->>[^>]*$/.test(src) && typeof v !== 'object' ? String(v) : v); continue; }
    out[alias] = row[src] === undefined ? null : row[src];
  }
  return out;
}
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
srv.listen(PORT);

let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e.message || e).slice(0, 200)); } };
const TAILLES = [{ nom: '1512', vp: { width: 1512, height: 950 } }, { nom: '390', vp: { width: 390, height: 844 }, isMobile: true, hasTouch: true }].filter((t) => !process.env.BANC_TAILLE || t.nom === process.env.BANC_TAILLE);

// Une extension à jour dans la page : elle note chaque commande (aucune ne doit partir).
const PONT = () => {
  window.__cmds = [];
  const version = '5.754.0';
  const post = (m) => window.postMessage(m, '*');
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') post({ __vmr: 'ready', version, id: 'ext-banc' });
    if (d.__vmr === 'etat') post({ __vmr: 'etat:result', reqId: d.reqId, resp: { ok: true, version, code: version, ext: 'ext-banc', vrm: { ok: true, connecte: true, email: '' }, vinted: { uid: '111', domain: 'www.vinted.fr' }, cmds: {} } });
    if (d.__vmr === 'cmd') { window.__cmds.push(d.cmd || '?'); setTimeout(() => post({ __vmr: 'cmd:result', reqId: d.reqId, resp: { accepte: false, code: 'banc', raison: 'banc' } }), 50); }
  });
  post({ __vmr: 'ready', version, id: 'ext-banc' });
};
async function page(b, T, opts = {}) {
  const ctx = await b.newContext({ viewport: T.vp, isMobile: !!T.isMobile, hasTouch: !!T.hasTouch, locale: 'fr-FR', colorScheme: opts.sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  await pg.clock.setFixedTime(MAINTENANT);
  const errs = [], posts = [], lectures = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sombre) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_langue', JSON.stringify('fr')); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); } catch (_) {} }, !!opts.sombre);
  await pg.addInitScript(PONT);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', 'content-range': `0-${Math.max(0, d.length - 1)}/${d.length}` }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET' && route.request().method() !== 'HEAD') {
      try { const corps = JSON.parse(route.request().postData() || 'null'); for (const x of [].concat(corps || [])) if (x && x.id) posts.push(String(x.id)); } catch (_) {}
      return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }); }
    if (/coffre_/.test(u)) lectures.push(u);
    if (/select=owner/.test(u)) return j([{ owner: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }]);
    const S = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(accounts);
    const eq = /[?&]id=eq\.([^&]*)/.exec(u);
    if (eq && eq[1] === 'main') return j([projette({ id: 'main', data: MAIN }, S)]);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map((r) => projette(r, S)));
    const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(',').map((x) => x.replace(/^"|"$/g, '')); return j(rows.filter((r) => ids.includes(r.id)).map((r) => projette(r, S))); }
    const lk = /[?&]id=like\.([^&]*)/.exec(u); if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$');
      return j(rows.filter((r) => re.test(r.id)).map((r) => projette(r, S))); }
    return j([]);
  });
  await pg.route('**/api/**', (r2) => r2.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
  return { ctx, pg, errs, posts, lectures };
}
const capture = async (pg, nom) => { if (!CAPT) return; fs.mkdirSync(CAPT, { recursive: true }); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); };
const lire = (pg) => pg.evaluate(() => {
  const f = document.querySelector('[data-cloud]'); if (!f) return null;
  const lignes = [...f.querySelectorAll('[data-cloud-ligne]')].map((e) => ({ cle: e.getAttribute('data-cloud-ligne'), etat: e.getAttribute('data-cloud-etat'), voie: e.getAttribute('data-cloud-voie'),
    remettre: !!e.querySelector('[data-cloud-remettre]'), eteint: (e.querySelector('[data-cloud-remettre]') || { getAttribute: () => null }).getAttribute('data-agir') === 'lecture', main: !!e.querySelector('[data-cloud-main]'), h: Math.round(e.getBoundingClientRect().height) }));
  return { n: f.getAttribute('data-cloud'), presentes: f.getAttribute('data-cloud-presentes'), gardees: (f.querySelector('[data-cloud-n]') || { getAttribute: () => null }).getAttribute('data-cloud-n'), lignes,
    deb: document.documentElement.scrollWidth - document.documentElement.clientWidth };
});

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const T of TAILLES) {
      for (const sombre of CAPT ? [false, true] : [false]) {
        const suf = `${T.nom}${sombre ? '-sombre' : ''}`;
        console.log(`\n══ ${T.nom} px${T.hasTouch ? ' (tactile)' : ''}${sombre ? ' · sombre' : ''}`);
        await essaie('A' + suf, async () => {
          const { ctx, pg, errs, posts, lectures } = await page(b, T, { sombre });
          await pg.goto(`http://localhost:${PORT}/?tab=cloud`, { waitUntil: 'domcontentloaded' });
          await pg.waitForSelector('[data-cloud-ligne]', { timeout: 30000 }).catch(() => {});
          await pg.waitForFunction(() => { const f = document.querySelector('[data-cloud]'); return f && f.getAttribute('data-cloud-presentes') === 'lu' && document.querySelector('[data-cloud-ligne="coffre_111_9002"][data-cloud-etat="revenue"]'); }, null, { timeout: 30000 }).catch(() => {});
          await pg.waitForTimeout(800);
          let r = await lire(pg);
          dit(r && r.n === '54', '?tab=cloud ouvre la feuille : 54 annonces gardées lues (projetées)', r && r.n);
          dit(lectures.length > 0 && lectures.every((u) => !/select=data(&|$)/.test(u)), 'la lecture du coffre est PROJETÉE (jamais select=data)', lectures[0] && lectures[0].slice(0, 160));
          const L = (c) => r && r.lignes.find((x) => x.cle === c);
          dit(r && r.presentes === 'lu' && L('coffre_111_9002') && L('coffre_111_9002').etat === 'revenue' && L('coffre_111_9003') && L('coffre_111_9003').etat === 'vendue' && L('coffre_111_9004') && L('coffre_111_9004').etat === 'absente' && !L('coffre_111_9001'),
            '« À remettre » : 9002 revenue (transaction annulée avant l’envoi), 9003 vendue, 9004 plus en ligne ; 9001 (en ligne) n’y est pas', r && JSON.stringify(r.lignes.slice(0, 4)));
          dit(r && r.lignes[0] && r.lignes[0].cle === 'coffre_111_9002', 'la revenue d’abord', r && r.lignes[0] && r.lignes[0].cle);
          const memes = r ? r.lignes.filter((x) => /^coffre_111_91\d\d$/.test(x.cle)) : [];
          dit(memes.length === 50 && new Set(memes.map((x) => x.cle)).size === 50 && memes.every((x) => x.etat === 'absente' && x.voie === 'main'),
            '50 annonces au même titre : 50 lignes, 50 identités, aucune rendue « vendue » par la vente sans identité', `${memes.length} · ${[...new Set(memes.map((x) => x.etat))].join(',')}`);
          dit(L('coffre_111_9002') && L('coffre_111_9002').remettre && L('coffre_111_9002').eteint && L('coffre_111_9003') && L('coffre_111_9003').remettre && L('coffre_111_9003').eteint && L('coffre_111_9004') && L('coffre_111_9004').main && !L('coffre_111_9004').remettre,
            '« Remettre en vente » ÉTEINT (l’extension ne porte pas encore `remiseenvente`) ; « À la main » pour la plus en ligne', r && JSON.stringify([L('coffre_111_9002'), L('coffre_111_9004')]));
          dit(r && r.lignes.every((x) => x.h >= 44), 'chaque ligne fait 44 px ou plus', r && Math.min(...r.lignes.map((x) => x.h)));
          dit(r && r.deb <= 0, 'aucun défilement horizontal', r && r.deb);
          await capture(pg, `cloud-${suf}`);
          await pg.locator('[data-cloud-remettre="coffre_111_9002"]').first().click({ force: true }).catch(() => {});
          await pg.waitForTimeout(400);
          let cmds = await pg.evaluate(() => window.__cmds || []);
          dit(cmds.length === 0 && !posts.some((x) => /^cmd_|^vrm_cmd|relais/.test(x)), 'toucher le bouton éteint : rien ne part', JSON.stringify(cmds));
          // L'onglet « Tout » : l'en ligne y est, sans geste de remise.
          await pg.locator('[data-cloud] [role="radiogroup"] [role="radio"]').nth(1).click().catch(() => {});
          await pg.waitForTimeout(400); r = await lire(pg);
          dit(r && L('coffre_111_9001') && L('coffre_111_9001').etat === 'en-ligne' && !L('coffre_111_9001').remettre && !L('coffre_111_9001').main && r.lignes.length === 54, '« Tout » : 54 lignes ; 9001 en ligne, aucun geste de remise', r && r.lignes.length);
          // La fiche : un toucher sur la ligne.
          await pg.locator('[data-cloud-ligne="coffre_111_9002"] .n-rangee-corps').first().click();
          await pg.waitForSelector('[data-cloud-fiche="coffre_111_9002"] [data-cloud-desc="lue"]', { timeout: 8000 }).catch(() => {});
          const fiche = await pg.evaluate(() => { const e = document.querySelector('[data-cloud-fiche="coffre_111_9002"]'); return e ? { desc: (e.querySelector('[data-cloud-desc]') || { getAttribute: () => null }).getAttribute('data-cloud-desc'), texte: e.innerText.slice(0, 400) } : null; });
          dit(fiche && fiche.desc === 'lue' && /boîte d’origine/.test(fiche.texte), 'la fiche lit la description de CETTE annonce à la demande', fiche && JSON.stringify(fiche).slice(0, 200));
          await capture(pg, `cloud-fiche-${suf}`);
          await pg.keyboard.press('Escape'); await pg.waitForTimeout(400);
          // « À la main » : ouvre « Republier à la main » (l'accompagnement), rien n'est envoyé.
          await pg.locator('[data-cloud] [role="radiogroup"] [role="radio"]').nth(0).click().catch(() => {});
          await pg.waitForTimeout(300);
          await pg.locator('[data-cloud-main="coffre_111_9004"]').first().click().catch(() => {});
          await pg.waitForTimeout(1200);
          const main = await pg.evaluate(() => ({ cloud: !!document.querySelector('[data-cloud]'), repub: !!document.querySelector('[data-main-bloc], [data-main-telecharger], [data-rg-garde]') }));
          dit(main.cloud === false && main.repub === true, '« À la main » ferme le Cloud et ouvre « Republier à la main »', JSON.stringify(main));
          await capture(pg, `cloud-main-${suf}`);
          cmds = await pg.evaluate(() => window.__cmds || []);
          dit(cmds.length === 0, 'aucune commande envoyée à l’extension', JSON.stringify(cmds));
          dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 200));
          await ctx.close();
        });
      }
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e.message || e).slice(0, 200)); }
  finally {
    if (b) await b.close(); srv.close();
    console.log(ko ? `\n❌ cloud-annonces : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ cloud-annonces : ${ok} verts, 0 rouge`);
    process.exit(ko ? 1 : 0);
  }
})();
