require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES : GLISSER POUR IMPRIMER PROPRE, N° ET RETARD JUSTES » (7 déc. 2026)
//  Capture iPhone de Julien (sombre, 390) : « À envoyer 4 » — une carte restée À MOITIÉ glissée, le bouton révélé un
//  bloc BLANC rectangulaire dont le libellé « Imprimer » était coupé par le bas (le pied « ✓ Relié · 21,39 € », opaque et
//  au-dessus, le recouvrait ; il ne glissait pas avec la carte) ; deux ventes sans plaque N° (« Attente Vinted ») ; et une
//  paire EXPÉDIÉE depuis longtemps encore « à envoyer · 4 j de retard ».
//  Base inventée (_base-volume.cjs), aucune donnée réelle. 390 tactile, sombre ET clair. Ce banc juge :
//   A. une vente connue par son seul BORDEREAU (la liste Vinted ne répond plus : 404 depuis le 23 nov.) dont le DÉTAIL
//      relu de la transaction (plus frais) dit le colis PARTI sort de « À envoyer » ; sa voisine sans preuve y reste ;
//   B. une vente à envoyer sans N° le DIT avec le geste (« N° à écrire ») et sa fiche offre « Poser le N° » ;
//   C. « N j de retard » seulement sur une limite LUE (jamais une estimation) ;
//   D. le glisser : relâché à mi-course, la rangée se pose franchement (fermée ou ouverte, jamais entre deux) ; ouverte,
//      l'action révélée a la hauteur de la rangée, son libellé est entier et visible (rien ne le recouvre), sa cible fait
//      44 px, son fond n'est pas blanc la nuit ; le pied de la rangée glisse avec elle ; défiler la referme ;
//   E. « Relié » n'est plus un gros bouton sous la carte : une information de la rangée.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const { fabriquer, repondre } = require('./_base-volume.cjs');
const R = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(R, 'dist');
const CAPTURES = process.env.BANC_CAPTURES || path.join(require('os').tmpdir(), 'vrm-ventes-glisser');
fs.mkdirSync(CAPTURES, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let f = decodeURIComponent((q.url || '/').split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== '' ? ' — ' + d : ''}`); };
const J = 86400000;
const iso = (ms) => new Date(Date.now() - ms).toISOString();

// La base : le compte 1 n'a plus de liste relue depuis 10 jours (404) ; deux ventes connues par leur seul bordereau.
const TX_PARTIE = '29000000001', TX_ATTEND = '29000000002', TX_LISTE = '29000000003';
function base() {
  const b = fabriquer({ volumeReel: true });
  const uid = String(b.accounts[0].vinted_user_id);
  const liste = b.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  liste.data.capturedAt = iso(10 * J);
  const bord = (tx, recu, limite, article) => ({ id: `email_bord_${tx}`, data: { uid, filename: `bordereau-${tx}.pdf`, transaction: tx, receivedAt: iso(recu), suivi: 'MR' + tx,
    article, account: b.accounts[0].login, transporteur: 'Mondial Relay', dateLimite: iso(limite), pdfB64: 'JVBERi0' + 'x'.repeat(2000) } });
  b.rows.push(bord(TX_PARTIE, 8 * J, 4 * J, 'Adidas Handball Spezial marron taille 37,5'));
  b.rows.push(bord(TX_ATTEND, 2 * J, -3 * J, 'Nike p-6000 noir taille 42'));
  // Le DÉTAIL de la transaction relu par l'extension (`relireVentesParDetail`) il y a une heure : colis parti (400), côté vendeur.
  b.rows.push({ id: `harvest_${uid}_txn_${TX_PARTIE}`, data: { type: 'transaction', uid, capturedAt: iso(3600000), payload: { transaction: { id: Number(TX_PARTIE), status: 230,
    status_title: 'Colis expédié', user_side: 'seller', shipment: { status: 400, status_title: 'Colis expédié', status_updated_at: iso(6 * J) } } } } });
  // A2. (la forme demandée) une vente « à expédier » dans la liste PÉRIMÉE (10 j, 404 depuis) SANS e-mail de bordereau, et le
  //     détail de SA transaction relu il y a une heure (ouvert par la page) : colis expédié, côté vendeur.
  liste.data.payload.my_orders.unshift({ transaction_id: Number(TX_LISTE), title: 'Adidas Samba blanc taille 41', price: { amount: '64.0', currency_code: 'EUR' },
    status: 'Le paiement a été validé', date: iso(12 * J), item_id: 39000000001, transaction_user_status: 'needs_action' });
  liste.data.nItems = liste.data.payload.my_orders.length;
  if (!process.env.SANS_TXN) b.rows.push({ id: `harvest_${uid}_txn_${TX_LISTE}`, data: { type: 'transaction', uid, capturedAt: iso(3600000), payload: { transaction: { id: Number(TX_LISTE), status: 300,
    status_title: 'Commande expédiée', user_side: 'seller', item_id: 39000000001, shipment: { status: 300, status_title: 'Commande expédiée et en cours d’acheminement', status_updated_at: iso(9 * J) } } } } });
  return b;
}

async function toucher(cdp, type, x, y) {
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
}
// Glisse de `dx` px (négatif = vers la gauche), lentement (aucun coup de doigt), puis relâche.
async function glisser(pg, cdp, x0, y, dx, pas = 14) {
  await toucher(cdp, 'touchStart', x0, y);
  for (let i = 1; i <= pas; i++) { await toucher(cdp, 'touchMove', x0 + (dx * i) / pas, y + (i % 2)); await pg.waitForTimeout(24); }
  await pg.waitForTimeout(160);    // le doigt s'arrête avant de se lever : vitesse ≈ 0
  await toucher(cdp, 'touchMove', x0 + dx, y);
  await pg.waitForTimeout(60);
  await toucher(cdp, 'touchEnd', x0 + dx, y);
}
const position = (pg, sel) => pg.evaluate((s) => {
  const r = document.querySelector(s); const c = r && r.querySelector(':scope > .n-rangee-corps'); if (!c) return null;
  const t = getComputedStyle(c).transform; const m = /matrix\(([^)]+)\)/.exec(t); const x = m ? Number(m[1].split(',')[4]) : 0;
  const a = r.querySelector(':scope > .n-rangee-actions'); return { x, largeur: a ? a.offsetWidth : 0 };
}, sel);

(async () => {
  await new Promise((r) => srv.listen(0, r)); const PORT = srv.address().port;
  const B = base();
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader'] });
  try {
    for (const sombre of [true, false]) {
      const T = sombre ? 'sombre' : 'clair';
      const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', serviceWorkers: 'block' });
      const pg = await ctx.newPage();
      const erreurs = []; pg.on('pageerror', (e) => { if (!/^\s*at <anonymous>/m.test(String(e.stack || '').split('\n')[1] || '')) erreurs.push(e.message); });
      await pg.addInitScript((s) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', s ? 'true' : 'false'); localStorage.setItem('vrm_glisse_indice_vu', '1'); } catch (_) {} }, sombre);
      await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/supabase\.co/.test(r.request().url()) ? r.fallback() : r.abort()));
      await pg.route('**/rest/v1/**', async (route) => {
        const rq = route.request();
        if (rq.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[]' }).catch(() => {});
        const h = await rq.allHeaders().catch(() => ({}));
        const rep = repondre(rq.url(), h.range, B);
        return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }).catch(() => {});
      });
      await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=abonnement/.test(r.request().url()) ? '{"ok":true,"acces":true,"statut":"active","configure":true}' : '{}' }));
      await pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('[data-vn-rang]', { timeout: 45000 }).catch(() => {});
      await pg.waitForTimeout(4000);
      await pg.screenshot({ path: path.join(CAPTURES, `ventes-${T}-liste.png`) });

      // ── A. la vente partie (détail relu) sort ; l'autre reste.
      const rangs = await pg.evaluate(() => [...document.querySelectorAll('[data-vn-rang]')].map((e) => e.getAttribute('data-vn-rang')));
      dit(rangs.length > 0, `[${T}] « À envoyer » a des rangées`, String(rangs.length));
      dit(!rangs.includes('v:' + TX_PARTIE), `[${T}] A · la vente que le DÉTAIL relu dit partie n'est plus « à envoyer »`, rangs.join(' '));
      dit(!rangs.includes('v:' + TX_LISTE), `[${T}] A · la vente de la liste PÉRIMÉE que SA transaction relue dit expédiée n'est plus « à envoyer »`, rangs.join(' '));
      dit(rangs.includes('v:' + TX_ATTEND), `[${T}] A · la vente sans preuve de départ reste « à envoyer »`, rangs.join(' '));

      // ── B. sans N° : dit, avec le geste.
      const sansNum = await pg.evaluate((k) => { const r = document.querySelector(`[data-vn-rang="v:${k}"]`); if (!r) return null;
        const g = r.querySelector('[data-vn-num-a-poser]'); return { plaque: !!r.querySelector('.n-plaque, [data-n-plaque]'), dit: g ? g.textContent.trim() : '', visible: !!(g && g.getBoundingClientRect().height > 0) }; }, TX_ATTEND);
      dit(!!(sansNum && sansNum.visible && sansNum.dit), `[${T}] B · une vente à envoyer sans N° le dit avec le geste`, JSON.stringify(sansNum));
      if (sansNum) {
        await pg.locator(`[data-vn-rang="v:${TX_ATTEND}"] > .n-rangee-corps`).first().click({ timeout: 4000 }).catch(() => {});
        await pg.waitForTimeout(1200);
        const geste = await pg.evaluate(() => !!document.querySelector('[data-vn-geste="poser-num"], [data-vn-geste="relier"]'));   // avec bordereau : « Choisir la vente de ce bordereau » ; sans : « Poser le N° »
        dit(geste, `[${T}] B · sa fiche offre le geste qui pose le N° (relier la vente du bordereau, ou poser le N°)`);
        dit(await pg.evaluate(() => !!document.querySelector('[data-vn-pourquoi-num]')), `[${T}] B · sa fiche dit pourquoi le N° manque (jamais deviné)`);
        await pg.screenshot({ path: path.join(CAPTURES, `ventes-${T}-fiche-sans-num.png`) });
        await pg.keyboard.press('Escape').catch(() => {});
        await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=ventes' })));
        await pg.waitForTimeout(1200);
      }

      // ── C. « retard » seulement sur une limite LUE.
      const retards = await pg.evaluate(() => [...document.querySelectorAll('[data-vn-rang]')].filter((e) => e.getAttribute('data-vn-limite-code') === 'retard').map((e) => e.getAttribute('data-vn-limite')));
      dit(retards.every((s) => s === 'lue'), `[${T}] C · « N j de retard » seulement sur une limite lue (${retards.length})`, retards.join(','));

      // ── E. « Relié » : pas un bouton sous la carte.
      const gros = await pg.evaluate(() => [...document.querySelectorAll('[data-vn-rang] > .n-rangee-pied [data-vt-relier="relie"]')].length);
      dit(gros === 0, `[${T}] E · aucun bouton « Relié » sous une carte (${gros})`);

      // ── D. le glisser.
      const sel = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-vn-rang][data-n-balayage]')].find((e) => { const b = e.getBoundingClientRect(); return b.top > 120 && b.bottom < 760; });
        return r ? `[data-vn-rang="${r.getAttribute('data-vn-rang')}"]` : null; });
      dit(!!sel, `[${T}] D · une rangée glissable à l'écran`);
      if (sel) {
        const cdp = await ctx.newCDPSession(pg);
        const boite = await pg.evaluate((s) => { const b = document.querySelector(s + ' > .n-rangee-corps').getBoundingClientRect(); return { x: b.right - 40, y: b.top + b.height / 2 }; }, sel);
        const w0 = (await position(pg, sel)).largeur || 76;
        // 1) relâchée à 40 % des actions : elle se referme, franchement.
        await glisser(pg, cdp, boite.x, boite.y, -Math.round(w0 * 0.4));
        await pg.waitForTimeout(800);
        let p = await position(pg, sel);
        dit(p && Math.abs(p.x) < 0.5, `[${T}] D · relâchée à 40 % : refermée (x = ${p && p.x})`);
        // 2) relâchée à 70 % : ouverte, exactement de la largeur des actions.
        await glisser(pg, cdp, boite.x, boite.y, -Math.round(w0 * 0.7));
        await pg.waitForTimeout(800);
        p = await position(pg, sel);
        dit(p && Math.abs(p.x + p.largeur) < 1.5, `[${T}] D · relâchée à 70 % : ouverte en entier (x = ${p && p.x}, actions ${p && p.largeur})`);
        await pg.screenshot({ path: path.join(CAPTURES, `ventes-${T}-glissee.png`) });
        // (7 déc., la parenthèse claire) Le BORD DROIT du corps glissé, en PIXELS : une bande de 9 px à cheval sur son bord (4 dedans, 5 dehors, avant la 1re action), au milieu de
        //    sa hauteur. La nuit, rien de clair n'y est dessiné (l'anneau de focus du corps déplacé y laissait un trait blanc courbé).
        const bord = await pg.evaluate((s) => { const b = document.querySelector(s + ' > .n-rangee-corps').getBoundingClientRect();
          return { x: Math.max(0, b.right - 4), y: b.top + 10, width: 9, height: Math.max(4, b.height - 20) }; }, sel);
        const png = await pg.screenshot({ clip: bord });
        const lumBord = await pg.evaluate(async (b64) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
          const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
          const d = x.getImageData(0, 0, c.width, c.height).data; let max = 0;
          for (let k = 0; k < d.length; k += 4) { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
            const L = 0.2126 * f(d[k]) + 0.7152 * f(d[k + 1]) + 0.0722 * f(d[k + 2]); if (L > max) max = L; }
          return Math.round(max * 1000) / 1000; }, png.toString('base64'));
        const anneau = await pg.evaluate((s) => { const c = getComputedStyle(document.querySelector(s + ' > .n-rangee-corps')); return c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) > 0; }, sel);
        if (sombre) dit(lumBord < 0.3, `[${T}] D · aucun trait clair au bord du corps glissé (luminance max ${lumBord} < 0,3)`, String(lumBord));
        dit(!anneau, `[${T}] D · aucun anneau de focus sur le corps déplacé`);
        const m = await pg.evaluate((s) => {
          const r = document.querySelector(s); const rb = r.getBoundingClientRect();
          const acts = [...r.querySelectorAll(':scope > .n-rangee-actions > .n-rangee-action')];
          const lum = (c) => { const v = (c.match(/[\d.]+/g) || []).map(Number); if (v.length < 3) return null; const a = v.length > 3 ? v[3] : 1; if (a === 0) return null; const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(v[0]) + 0.7152 * f(v[1]) + 0.0722 * f(v[2]); };
          const out = acts.map((a) => { const ab = a.getBoundingClientRect(); const l = a.querySelector('.n-rangee-action-libelle'); const lb = l.getBoundingClientRect();
            const cx = lb.left + lb.width / 2, cy = lb.top + lb.height / 2; const ici = document.elementFromPoint(cx, cy); const basG = document.elementFromPoint(lb.left + 2, lb.bottom - 2);
            return { h: ab.height, w: ab.width, haut: ab.top - rb.top, bas: rb.bottom - ab.bottom, libDedans: lb.top >= ab.top - 0.5 && lb.bottom <= ab.bottom + 0.5 && lb.left >= ab.left - 0.5 && lb.right <= ab.right + 0.5,
              libVu: !!(ici && a.contains(ici)) && !!(basG && a.contains(basG)), coupe: l.scrollHeight > l.clientHeight + 1 || l.scrollWidth > l.clientWidth + 1, fond: getComputedStyle(a).backgroundColor, lum: lum(getComputedStyle(a).backgroundColor), texte: l.textContent.trim() }; });
          const pied = r.querySelector(':scope > .n-rangee-pied'); const corps = r.querySelector(':scope > .n-rangee-corps');
          return { rh: rb.height, acts: out, piedSuit: pied ? Math.abs(pied.getBoundingClientRect().left - (corps.getBoundingClientRect().left - (r.querySelector(':scope > .n-rangee-case') ? 0 : 0))) : null,
            piedX: pied ? (/matrix\(([^)]+)\)/.exec(getComputedStyle(pied).transform) || [null, '0,0,0,0,0'])[1].split(',')[4] * 1 : null, corpsX: (/matrix\(([^)]+)\)/.exec(getComputedStyle(corps).transform) || [null, '0,0,0,0,0'])[1].split(',')[4] * 1 };
        }, sel);
        const a = m.acts;
        dit(a.length > 0, `[${T}] D · des actions révélées (${a.map((x) => x.texte).join(', ')})`);
        dit(a.every((x) => x.h >= m.rh - 16.5), `[${T}] D · l'action a la hauteur de la rangée (rangée ${Math.round(m.rh)}, actions ${a.map((x) => Math.round(x.h)).join('/')})`);
        dit(a.every((x) => x.haut >= -0.5 && x.bas >= -0.5), `[${T}] D · l'action ne dépasse pas la rangée`, JSON.stringify(a.map((x) => [x.haut, x.bas])));
        dit(a.every((x) => x.libDedans && x.libVu && !x.coupe), `[${T}] D · le libellé est entier et visible (rien ne le recouvre)`, JSON.stringify(a.map((x) => ({ d: x.libDedans, v: x.libVu, c: x.coupe }))));
        dit(a.every((x) => x.w >= 44 && x.h >= 44), `[${T}] D · cible ≥ 44 px`, JSON.stringify(a.map((x) => [x.w, x.h])));
        if (sombre) dit(a.every((x) => x.lum != null && x.lum < 0.45), `[${T}] D · fond de l'action pas blanc la nuit`, a.map((x) => x.fond).join(' '));
        if (m.piedX != null) dit(Math.abs(m.piedX - m.corpsX) < 1, `[${T}] D · le pied glisse avec la rangée (pied ${m.piedX}, corps ${m.corpsX})`);
        // 3) défiler la referme.
        await pg.mouse.wheel(0, 200).catch(() => {});
        await pg.evaluate(() => { const s = document.scrollingElement; s.scrollTop += 120; window.dispatchEvent(new Event('scroll')); });
        await pg.waitForTimeout(800);
        p = await position(pg, sel);
        dit(p && Math.abs(p.x) < 0.5, `[${T}] D · défiler la referme (x = ${p && p.x})`);
        // 4) toucher ailleurs la referme.
        await pg.evaluate(() => { document.scrollingElement.scrollTop = 0; });
        await pg.waitForTimeout(300);
        const b2 = await pg.evaluate((s) => { const b = document.querySelector(s + ' > .n-rangee-corps').getBoundingClientRect(); return { x: b.right - 40, y: b.top + b.height / 2 }; }, sel);
        await glisser(pg, cdp, b2.x, b2.y, -Math.round(w0 * 0.8));
        await pg.waitForTimeout(700);
        await toucher(cdp, 'touchStart', 30, 60); await toucher(cdp, 'touchEnd', 30, 60);
        await pg.waitForTimeout(800);
        p = await position(pg, sel);
        dit(p && Math.abs(p.x) < 0.5, `[${T}] D · toucher ailleurs la referme (x = ${p && p.x})`);
      }
      dit(!erreurs.length, `[${T}] aucune erreur`, erreurs.join(' ¦ '));
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\nCaptures : ${CAPTURES}\n${ok} OK · ${ko} KO`);
  process.exit(ko ? 1 : 0);
})();
