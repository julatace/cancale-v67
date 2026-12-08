// Banc : UNE VENTE LUE PAR LA NOUVELLE LISTE DE VINTED, VUE DANS VENTES (3 déc., extension 5.510.0).
// Vinted répond 404 sur `/api/v2/my_orders` depuis le 23 nov. ; la page « Mes commandes » charge
// `/escrow-orders/api/v2/current-user/escrow-orders` (forme mesurée le 3 déc., noms et types).
// De bout en bout, sans rien inventer au milieu :
//   1. le VRAI `background.js` (`../_fond-vm.cjs`) tourne une moisson : `my_orders` à 404, la nouvelle liste
//      servie dans la forme mesurée avec des valeurs INVENTÉES (dépôt public) ;
//   2. la ligne `harvest_111_orders_sold` qu'il a ÉCRITE est servie telle quelle à l'app (vrai `dist/`) ;
//   3. Ventes (390 tactile et 1512) montre la vente neuve (« Banc Nouvelle Liste 7101 ») ET l'ancienne
//      (« Banc Ancienne 7001 », rangée avant le 23 nov.) ; aucune erreur, rien ne déborde.
// Rouge sur le code d'avant (`BANC_FOND=chemin/vers/background.js` d'origin/main) : la vente neuve n'est jamais lue.
// (7 déc.) Rouge aussi sans le modèle appris (`BANC_SANS_MODELE=1`) : depuis la 5.533 la moisson ne rejoue que la requête que SA page a
// envoyée — le banc d'avant n'en donnait aucune et restait rouge sur main.
// Lancer : construire dist/, puis node scripts/bancs/commandes-nouvelle-liste.cjs   (BANC_PORT 9071, SHOTS=dossier)
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const { faireFond } = require('../_fond-vm.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT || 9071);
const SHOTS = process.env.SHOTS || '';
const FOND = process.env.BANC_FOND || path.join(__dirname, '..', '..', 'vinted-sync-extension', 'background.js');
const MS = Date.now(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const UID = '111', PID = 990111;
const ACCOUNTS = [{ id: 1, vinted_user_id: UID, login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(MS) }];
const AVANT = iso(MS - 10 * J);
const ancienne = (tx) => ({ transaction_id: tx, title: 'Banc Ancienne ' + tx, status: "Commande finalisée - l'acheteur a validé la commande", transaction_user_status: 'completed', date: AVANT, price: { amount: '40.0', currency_code: 'EUR' } });
const nouvelle = (tx, titre, statut, tus) => ({ transaction_id: tx, escrow_order_id: 880000 + tx, escrow_order_uuid: 'uuid-factice-' + tx, conversation_id: String(660000 + tx),
  title: titre, status: statut, transaction_user_status: tus, kind: 'genre_factice', date: iso(MS - 3600000), photo_url: null, price: { amount: '65.0', currency_code: 'EUR' } });

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — le contrôle a pu s’exécuter', String(e && e.message).split('\n')[0].slice(0, 160)); } };

// ── 1. Le vrai fond lit la nouvelle liste et écrit la ligne des ventes ──
async function ligneEcriteParLeFond() {
  const lignes = {
    [`harvest_${UID}_profile`]: { type: 'profile', capturedAt: AVANT, payload: { user: { id: PID, login: 'compte_a' } } },
    [`harvest_${UID}_orders_sold`]: { type: 'orders_sold', uid: UID, domain: 'www.vinted.fr', capturedAt: AVANT, nItems: 1, payload: { my_orders: [ancienne(7001)], pagination: { total_entries: 1, total_pages: 1 } } },
  };
  const f = faireFond({ src: FOND, lignes, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_a', domain: 'www.vinted.fr', access_token: 'jeton' }],
    onglets: [{ id: 7, url: 'https://www.vinted.fr/member/' + PID, status: 'complete' }],
    vinted: (r) => {
      const ch = r.chemin;
      if (/\/api\/v2\/users\/current/.test(ch)) return { status: 200, body: { user: { id: PID, login: 'compte_a' } } };
      if (/\/api\/v2\/wardrobe\//.test(ch)) return { status: 200, body: { items: [], pagination: { total_entries: 0, total_pages: 1 } } };
      if (/\/api\/v2\/my_orders/.test(ch)) return { status: 404, body: { code: 404 } };
      if (/^\/escrow-orders\/api\/v2\/current-user\/escrow-orders\?/.test(ch)) {
        const type = new URL('https://www.vinted.fr' + ch).searchParams.get('type');
        const l = type === 'sold' ? [nouvelle(7101, 'Banc Nouvelle Liste 7101', 'Bordereau envoyé au vendeur', 'needs_action')] : [];
        return { status: 200, body: { my_orders: l, order_details_enabled: true, pagination: { current_page: 1, per_page: 20, total_entries: l.length, total_pages: 1, time: 1764662400 } } };
      }
      if (/\/api\/v2\/inbox/.test(ch)) return { status: 200, body: { conversations: [], pagination: { current_page: 1, total_entries: 0 } } };
      return { status: 404, body: {} };
    } });
  f.ctx.domaineVintedOuvert = async () => 'www.vinted.fr';
  // (7 déc.) Depuis la 5.533, AUCUNE requête devinée : la moisson ne rejoue que ce que SA page « Mes commandes » a
  // envoyé (modèle appris par la capture passive, `apprendreParametresNouvelleListe`). La page l'envoie ici une fois.
  // Sans ce modèle (le banc d'avant), rien ne part — c'est la règle, et le banc était rouge sur main pour ça.
  if (!process.env.BANC_SANS_MODELE) await f.ctx.apprendreParametresNouvelleListe('https://www.vinted.fr/escrow-orders/api/v2/current-user/escrow-orders?page=1&per_page=20&type=sold');
  await f.ctx.runActiveUnPassage();
  return f.lignes[`harvest_${UID}_orders_sold`];
}

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = iso(MS); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};
async function ouvrir(b, vp, LIGNES) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', JSON.stringify(true)); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const h = { 'access-control-allow-origin': '*' };
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: h, body: '[]' });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: h, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || iso(MS), cap: r.data.capturedAt });
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1]).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await pg.goto(`http://localhost:${PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs };
}
const shot = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: true }); };
// Le texte de « À envoyer » (segment ouvert d'office) puis de « Toutes » (l'ancienne vente est terminée).
async function texteVentes(pg) {
  let t = await pg.evaluate(() => document.body.innerText);
  await pg.getByText('Toutes', { exact: true }).first().click({ timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  t += '\n' + await pg.evaluate(() => document.body.innerText);
  return t;
}

(async () => {
  let b;
  try {
    console.log('── 1. le vrai fond (moisson : my_orders à 404, nouvelle liste servie)');
    let ligne = null;
    await essaie('fond', async () => { ligne = await ligneEcriteParLeFond(); });
    const mo = (ligne && ligne.payload && ligne.payload.my_orders) || [];
    dit(mo.some((o) => String(o.transaction_id) === '7101'), '1. la vente neuve est écrite dans `harvest_111_orders_sold`', mo.map((o) => o.transaction_id).join(','));
    dit(mo.some((o) => String(o.transaction_id) === '7001'), '1. l’ancienne y reste (fusion)');
    const LIGNES = [
      { id: 'main', data: {} },
      { id: `harvest_${UID}_orders_sold`, data: ligne || { capturedAt: AVANT, payload: { my_orders: [] } } },
      { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: AVANT, payload: { my_orders: [] } } },
    ];
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      const k = vp.width;
      console.log(`── 2-3. Ventes, ${k} px`);
      const { ctx, pg, errs } = await ouvrir(b, vp, LIGNES);
      await essaie('Ventes', async () => {
        await pg.waitForFunction(() => /Banc (Nouvelle Liste|Ancienne)/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2500);
        const t = await texteVentes(pg);
        dit(/Banc Nouvelle Liste 7101/.test(t), '3. Ventes montre la vente lue par la nouvelle liste', (t.match(/Banc [^\n]{0,30}/g) || []).join(' | ').slice(0, 200));
        dit(/Banc Ancienne 7001/.test(t), '3. Ventes montre encore la vente rangée avant le 23 nov.');
        await shot(pg, `commandes-nouvelle-liste-ventes-${k}`);
        const r = await pg.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, t: document.body.innerText }));
        dit(r.sw <= r.cw + 1, 'Ventes : aucun débordement horizontal', `${r.sw} > ${r.cw}`);
        const m = /n'a pas pu s'afficher|n’a pas pu s’afficher|Cannot access|is not defined/.exec(r.t);
        dit(!m, 'Ventes : l’écran n’est pas tombé sur le garde-fou', m && m[0]);
      });
      dit(errs.length === 0, 'aucune erreur de page', errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ commandes par la nouvelle liste : ${ko} rouge(s) sur ${ok + ko}` : `\n✅ commandes par la nouvelle liste : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
srv.listen(PORT);
