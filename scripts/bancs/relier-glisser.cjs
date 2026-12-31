// ════════════════════════════════════════════════════════════════════════════
// BANC : RELIER EN GLISSANT (16 nov., lot relier-glisser)
//        node scripts/bancs/relier-glisser.cjs
// ════════════════════════════════════════════════════════════════════════════
// Julien : « faire comme quand on reste appuyé sur une app sur iPhone : ça vibre, et après tu places
// [l'achat] sur la vente ou l'annonce ». Jugé sur l'app RENDUE :
//   390 tactile — VRAIS évènements tactiles (CDP `Input.dispatchTouchEvent`, qui produit touch ET
//   pointer et laisse le navigateur défiler) :
//     défile   un doigt qui file sur la liste des achats : la liste DÉFILE, aucun achat ne se lève ;
//     vide     appui long ⇒ l'achat se lève (capture pendant) ; lâché dans le vide ⇒ aucune question, rien écrit ;
//     bord     levé près du bas de la liste cible ⇒ elle défile toute seule ;
//     relier   appui long + glisser sur l'annonce N°2 ⇒ elle s'éclaire (capture), « Relier N°2 à cet
//              achat de 40,00 € ? » ; « Oui » ⇒ le lien est sur la fiche N°2 (son identifiant), aucune autre ;
//     annuler  « Annuler » de la pilule ⇒ le lien est retiré, l'annonce revient dans la liste.
//   1512 souris — glisser à la souris (même jugement), molette sur la liste ⇒ aucun glisser ; clavier :
//   choisir un achat (Entrée), « Relier ici » ⇒ la même question.
// Base INVENTÉE (dépôt PUBLIC). Un banc ne meurt pas, il rapporte. `BANC_DIST=` le build ; `SHOTS=` les captures.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const sc = require('./_scenario-colis.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (21000 + Math.floor(Math.random() * 18000));
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-relier-glisser');
fs.mkdirSync(SHOTS, { recursive: true });
const J = 86400e3, U = sc.UID[0], T1_TX = '7100001';
const MODELES = ['Adidas Spezial noir 42', 'Nike Air Force 1 blanc 43', 'Asics Gel Kayano 14 argent 44', 'New Balance 550 blanc vert 41', 'Salomon XT-6 noir 42', 'Puma Suede bleu 40',
  'Nike Dunk Low panda 39', 'Adidas Samba OG 38', 'Vans Old Skool noir 41', 'Converse Chuck 70 beige 42', 'Reebok Club C 43', 'Onitsuka Tiger Mexico 66 jaune 40', 'Asics Gel 1130 blanc 42', 'Nike Air Max 90 gris 44'];
const annonces = MODELES.map((t, i) => ({ ...sc.annonce({ id: 'pa' + i, titre: t, prix: 70 + i, taille: 42, marque: require('./_marque-banc.cjs')(t) }), created_at_ts: Math.floor((sc.NOW - (20 + i) * J) / 1000) }));
const fiches = Object.fromEntries(annonces.map((a, i) => ['pa' + i, { numero: String(i + 1), title: a.title, price: 70 + i }]));
const achat = (i, titre, prix = 40) => sc.ordre({ tx: String(7100001 + i), conv: 'c' + i, titre, prix, statut: sc.STATUT_FINAL, dateMs: sc.NOW - (40 + i) * J });
const ACHATS = ['Nike Air Force 1 blanche 43', 'Converse basse', 'Paire running', 'Lot chaussures', 'Baskets cuir', 'Chaussures ville', 'Sneakers montantes', 'Tennis toile',
  'Baskets daim', 'Chaussures sport', 'Mocassins', 'Bottines'].map((t, i) => achat(i, i === 3 ? 'Baskets sans marque' : t, 40 + i));
const vente = sc.ordre({ tx: '7200001', titre: 'Salomon Speedcross gris 43', prix: 90, statut: sc.STATUT_FINAL, dateMs: sc.NOW - 5 * J });
const main = (sombre) => sc.ligneMain({ vinted_dark: sombre, vinted_annonce_numeros: fiches });
const RECU = { id: 'email_achat_r1', data: { subject: 'Ton reçu pour « Nike Air Force 1 blanche 43 »', article: 'Nike Air Force 1 blanche 43', prix: '40,00', transaction: T1_TX, receivedAt: new Date(sc.NOW - 39 * J).toISOString(), texte: 'Reçu de commande\nNike Air Force 1 blanche 43\nN° de transaction : ' + T1_TX + '\nMontant payé : 40,00 €' } };
const rows = [RECU, { ...sc.ligneListings(U, annonces), data: { capturedAt: new Date(sc.NOW - 60e3).toISOString(), payload: { items: annonces, pagination: null } } }, sc.lignePurch(U, ACHATS), sc.ligneSold(U, [vente])];
const projette = (row, sel) => {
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
// Le rectangle de la pilule ne doit couvrir aucune ligne visible des deux listes.
const recouvre = (pg) => pg.evaluate(() => {
  const p = document.querySelector('[data-pilule]'); if (!p) return { pilule: false };
  const a = p.getBoundingClientRect(); const lignes = [...document.querySelectorAll('[data-glisser-cible], [data-glisser-achat]')];
  const sous = lignes.filter((l) => { const b = l.getBoundingClientRect(); const ul0 = l.closest('.vrm-rg-liste').getBoundingClientRect(); const fe = document.querySelector('[data-glisser-defile]'); const fr = fe && getComputedStyle(fe).overflowY !== 'visible' ? fe.getBoundingClientRect() : ul0; const ul = { top: Math.max(ul0.top, fr.top), bottom: Math.min(ul0.bottom, fr.bottom, window.innerHeight) }; const vis = b.bottom > ul.top && b.top < ul.bottom; return vis && b.left < a.right && b.right > a.left && Math.min(b.bottom, ul.bottom) > a.top && Math.max(b.top, ul.top) < a.bottom; });
  return { pilule: true, n: sous.length, quoi: sous.map((l) => l.getAttribute('data-glisser-cible') || l.getAttribute('data-glisser-achat')).slice(0, 3) };
});
// (16 nov., reprise) Ce que la pilule MONTRE : titre + ligne du dessous, et si l'un des deux est coupé (« … » ou
// lignes cachées : scrollWidth/scrollHeight au-delà de la boîte). innerText rend le texte même coupé : il ne suffit pas.
const piluleLue = async (pg) => { await pg.waitForSelector('[data-pilule-etat="enregistre"]', { timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(250); return lirePilule(pg); };
const lirePilule = (pg) => pg.evaluate(() => {
  const p = document.querySelector('[data-pilule]'); if (!p) return { pilule: false };
  const nb = (x) => (x ? x.textContent : '').replace(/\u00a0|\u202f/g, ' ').trim();
  const t = p.querySelector('.vrm-pil-titre'), s = p.querySelector('.vrm-pil-sous');
  const coupe = [t, s].filter(Boolean).some((e) => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
  return { pilule: true, etat: p.getAttribute('data-pilule-etat'), titre: nb(t), sous: nb(s), coupe };
});
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ')'); process.exit(1); });
srv.listen(PORT);
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
const T1 = '7100001';

async function servir(pg, sombre) {
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), u = decodeURIComponent(metaVersData(req.url()));
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(sc.comptes ? sc.comptes() : []);
    if (/id=eq\.main/.test(u)) return j(main(sombre));
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || '';
    const forme = (r) => (/^email_/.test(r.id) && sel && sel !== 'data' ? projette(r, sel) : r);
    const eq = /id=eq\.([^&]*)/.exec(u); if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const m = /id=like\.([^&]*)/.exec(u); if (m) { const re = new RegExp('^' + m[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true,"devices":1}' }));
}
async function ouvrir(b, nom, ctxOpts, sombre) {
  const ctx = await b.newContext({ locale: 'fr-FR', ...ctxOpts });
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript((sb) => { try { localStorage.setItem('vrm_acces_direct', '1'); if (sb) localStorage.setItem('vinted_dark', 'true'); } catch (_) {} }, sombre);
  await servir(pg, sombre);
  await pg.goto(`http://localhost:${PORT}/?tab=achats&site=vinted`, { waitUntil: 'domcontentloaded' });
  const bouton = pg.locator('[data-glisser-ouvrir="achats"]').first();
  // (23 nov., revue UX #7) Au téléphone, « Relier achats et ventes » est rangé sous « ⋯ » d'Achats : on l'ouvre d'abord (même geste, même chemin).
  const plus = pg.locator('[data-achats-plus="ferme"]').first();
  await Promise.race([bouton.waitFor({ timeout: 25000 }), plus.waitFor({ timeout: 25000 })]).catch(() => {});
  if (!(await bouton.count()) && await plus.count()) { await plus.click().catch(() => {}); }
  await bouton.waitFor({ timeout: 10000 }).catch(() => {});
  dit(await bouton.count() > 0, `${nom} · Achats : « Relier en glissant » est là`);
  if (!(await bouton.count())) { await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-ko.png`), fullPage: true }); return { ctx, pg, errs, ko: true }; }
  await bouton.click();
  await pg.locator(`[data-glisser-achat="${T1}"]`).waitFor({ timeout: 20000 }).catch(() => {});
  await pg.locator('[data-glisser-cible="a:pa1"]').waitFor({ timeout: 10000 }).catch(() => {});
  dit(await pg.locator('[data-relier-glisser]').count() === 1, `${nom} · le mode s'ouvre en plein écran`);
  const nA = Number(await pg.locator('[data-glisser-achats]').getAttribute('data-glisser-achats').catch(() => '0'));
  const nC = Number(await pg.locator('[data-glisser-cibles]').getAttribute('data-glisser-cibles').catch(() => '0'));
  dit(nA === ACHATS.length && nC === MODELES.length + 1, `${nom} · ${ACHATS.length} achats libres, ${MODELES.length} annonces + 1 vente sans achat`, `${nA} / ${nC}`);
  return { ctx, pg, errs };
}
const centre = async (pg, sel) => { const bb = await pg.locator(sel).first().boundingBox(); return bb ? { x: bb.x + bb.width / 2, y: bb.y + bb.height / 2, bb } : null; };
const lien = (pg, id) => pg.evaluate((k) => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return f[k] ? (f[k].buyFromId || '') : null; } catch (_) { return null; } }, id);
const liensTous = (pg) => pg.evaluate(() => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return Object.entries(f).filter(([, v]) => v && v.buyFromId).map(([k, v]) => `${k}:${v.buyFromId}`); } catch (_) { return null; } });


// (17 nov., Julien : « je dois rester appuyé sur l'achat ; les trois petits points ne proposent pas de relier ; on ne voit
// pas ce que j'ai sélectionné ») RELIER EN TOUCHANT, au doigt (390), sans aucun appui long.
async function toucher(b) {
  const nom = '390-toucher';
  console.log(`\n── ${nom}`);
  const ctx = await b.newContext({ locale: 'fr-FR', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
  await servir(pg, false);
  await pg.goto(`http://localhost:${PORT}/?tab=achats&site=vinted`, { waitUntil: 'domcontentloaded' });
  // (30 déc., v18-relier-unique) Au téléphone, la carte de l'achat ouvre SA fiche ; « Relier à une vente ou une annonce » ouvre LE
  // tableau, CET achat choisi (il n'y a plus de « ⋯ » sur la carte : le menu de ligne est celui du tableau d'ordinateur).
  const ligne = pg.locator(`[data-achat-tx="${T1}"]`).first();
  await ligne.waitFor({ timeout: 25000 }).catch(() => {});
  const ouvrir = ligne.locator('.ak-ct-ouvrir, .vrm-buy-more').first();
  dit(await ouvrir.count() === 1, `${nom} · la carte de l'achat s'ouvre (sa fiche)`);
  if (await ouvrir.count()) { await ouvrir.scrollIntoViewIfNeeded(); await ouvrir.tap(); }
  const it = pg.locator(`[data-fiche-relier-achat="${T1}"], [data-achat-relier="${T1}"]`).first();
  await it.waitFor({ timeout: 8000 }).catch(() => {});
  dit(await it.count() > 0, `${nom} · sa fiche propose « Relier à une vente ou une annonce » (CET achat, par son n°)`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-${nom}-menu.png`) });
  if (await it.count()) await it.tap();
  dit(await pg.locator('[data-relier-glisser]').count() <= 1 && !(await pg.locator('[data-relier-cible-titre], [data-relier-depuis]:not([data-relier-glisser])').count()), `${nom} · LE tableau, aucune autre feuille de liaison`);
  await pg.locator(`[data-glisser-choisi="${T1}"]`).waitFor({ timeout: 20000 }).catch(() => {});
  const vis = (sel) => pg.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.height > 1 && r.right > 0 && r.bottom > 0 && r.top < innerHeight && cs.display !== 'none' && cs.visibility !== 'hidden'; }, sel);
  dit(await vis(`[data-glisser-choisi="${T1}"]`), `${nom} · le mode s'ouvre, l'achat CHOISI dans un bandeau fixe en haut`);
  // (2 déc., lot relier-attente) Au téléphone, les deux listes côte à côte (plus d'onglets).
  dit(await vis('.vrm-rg-achats') && await vis('.vrm-rg-cibles'), `${nom} · au téléphone, les deux listes côte à côte`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-${nom}-choisi.png`) });
  await pg.evaluate(() => document.querySelector('[data-glisser-cible="a:pa1"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(200);
  dit(await vis(`[data-glisser-choisi="${T1}"]`), `${nom} · …toujours visible après avoir fait défiler la liste`);
  await pg.locator('[data-glisser-cible="a:pa1"]').tap(); await pg.waitForTimeout(300);
  const q = await pg.locator('[data-glisser-question]').getAttribute('data-glisser-question').catch(() => null);
  dit(q === `${T1}>a:pa1`, `${nom} · un toucher sur N°2 ⇒ la question (cet achat, cette annonce)`, String(q));
  dit(await vis(`[data-glisser-choisi="${T1}"]`), `${nom} · …le bandeau reste pendant la question`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-${nom}-question.png`) });
  if (await pg.locator('[data-glisser-oui]').count()) await pg.locator('[data-glisser-oui]').tap(); await pg.waitForTimeout(900);
  dit(await lien(pg, 'pa1') === T1, `${nom} · « Oui » : N°2 relié à ${T1} (menu, choix, cible, Oui — aucun appui long)`, String(await lien(pg, 'pa1')));
  const pt = await piluleLue(pg);
  // (29 déc., 1cde92bf8d, décision : une annonce pas vendue n'a pas de bénéfice) la pilule dit « viendra avec la vente », jamais un montant.
  dit(pt.titre === 'Achat relié' && pt.sous === 'Le bénéfice viendra avec la vente' && !/€/.test(pt.sous || '') && await pg.locator(`[data-pilule-autre="${T1}"]`).count() === 1, `${nom} · relié à une ANNONCE : « le bénéfice viendra avec la vente » (aucun montant) et « Reçu » s'affichent`, JSON.stringify(pt));
  await pg.screenshot({ path: path.join(SHOTS, `relier-${nom}-relie.png`) });
  const an = pg.locator('[data-pilule-annuler]').first(); if (await an.count()) { await an.tap(); await pg.waitForTimeout(900); }
  dit(!(await lien(pg, 'pa1')), `${nom} · « Annuler » retire le lien`);
  // 3 touchers dans le mode : l'achat, la vente / l'annonce, « Oui »
  await pg.evaluate((t) => document.querySelector(`[data-glisser-achat="${t}"]`) && document.querySelector(`[data-glisser-achat="${t}"]`).scrollIntoView({ block: 'center' }), T1); await pg.waitForTimeout(200);
  let n = 0;
  if (await pg.locator(`[data-glisser-achat="${T1}"]`).count()) { await pg.locator(`[data-glisser-achat="${T1}"]`).tap(); n++; }
  await pg.waitForTimeout(250);
  dit(await vis(`[data-glisser-choisi="${T1}"]`) && await pg.locator(`[data-glisser-achat="${T1}"][aria-pressed="true"]`).count() === 1, `${nom} · un toucher simple sur l'achat le choisit (bandeau + ligne surlignée)`);
  // (17 nov.) Au téléphone, une liste à la fois : l'onglet « Sans achat relié » d'abord.
  if (await pg.locator('[data-glisser-onglet="cibles"]').count()) { await pg.locator('[data-glisser-onglet="cibles"]').tap(); await pg.waitForTimeout(250); }
  await pg.evaluate(() => document.querySelector('[data-glisser-cible="a:pa1"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(200);
  await pg.locator('[data-glisser-cible="a:pa1"]').tap(); n++; await pg.waitForTimeout(300);
  if (await pg.locator('[data-glisser-oui]').count()) { await pg.locator('[data-glisser-oui]').tap(); n++; } await pg.waitForTimeout(900);
  dit(n === 3 && await lien(pg, 'pa1') === T1, `${nom} · relié en 3 touchers (achat, annonce, Oui)`, `${n} touchers, lien ${await lien(pg, 'pa1')}`);
  const an2 = pg.locator('[data-pilule-annuler]').first(); if (await an2.count()) { await an2.tap(); await pg.waitForTimeout(900); }
  // dans l'autre sens : l'annonce d'abord, puis l'achat
  // (17 nov.) Au téléphone, une liste à la fois : l'onglet « Sans achat relié » d'abord.
  if (await pg.locator('[data-glisser-onglet="cibles"]').count()) { await pg.locator('[data-glisser-onglet="cibles"]').tap(); await pg.waitForTimeout(250); }
  await pg.evaluate(() => document.querySelector('[data-glisser-cible="a:pa1"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(200);
  await pg.locator('[data-glisser-cible="a:pa1"]').tap(); await pg.waitForTimeout(250);
  dit(await vis('[data-glisser-choisi="a:pa1"]') && await vis('.vrm-rg-achats'), `${nom} · dans l'autre sens : l'annonce choisie (bandeau), la liste des achats à côté`);
  await pg.evaluate((t) => document.querySelector(`[data-glisser-achat="${t}"]`).scrollIntoView({ block: 'center' }), T1); await pg.waitForTimeout(200);
  await pg.locator(`[data-glisser-achat="${T1}"]`).tap(); await pg.waitForTimeout(300);
  dit(await pg.locator('[data-glisser-question]').getAttribute('data-glisser-question').catch(() => null) === `${T1}>a:pa1`, `${nom} · …un toucher sur l'achat ⇒ la même question`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-${nom}-inverse.png`) });
  dit(!errs.length, `${nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
  await ctx.close();
}

async function tactile(b) {
  const nom = '390';
  console.log(`\n── ${nom} (doigt)`);
  const o = await ouvrir(b, nom, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, false);
  if (o.ko) { await o.ctx.close(); return; }
  const { pg, errs } = o;
  const cdp = await o.ctx.newCDPSession(pg);
  const t = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y), id: 1 }] });
  const pause = (ms) => pg.waitForTimeout(ms);
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-ouvert.png`) });
  // ── défile : un doigt qui file vers le haut sur la liste des achats ──
  const a3 = await centre(pg, '[data-glisser-achat="7100003"]');
  // (17 nov., relier-tout-achat) Au téléphone c'est la FEUILLE qui défile (un seul défilement), plus la liste.
  const defile = () => pg.evaluate(() => { const f = document.querySelector('[data-glisser-defile]'); return (f ? f.scrollTop : 0) + document.querySelector('[data-glisser-achats]').scrollTop; });
  const sc0 = await defile();
  let leveVu = false;
  await t('touchStart', a3.x, a3.y + 60);
  for (let i = 1; i <= 6; i++) { await t('touchMove', a3.x, a3.y + 60 - i * 30); await pause(16); if (await pg.locator('[data-glisser-flotte]').count()) leveVu = true; }
  await t('touchEnd'); await pause(500);
  const sc1 = await defile();
  dit(!leveVu && !(await pg.locator('[data-glisser-flotte]').count()), `${nom} · défilement rapide : aucun achat ne se lève`);
  dit(sc1 > sc0 + 20, `${nom} · …et la liste des achats DÉFILE normalement`, `${sc0} → ${sc1}`);
  dit(!(await pg.locator('[data-glisser-question]').count()), `${nom} · …aucune question posée`);
  await pg.evaluate(() => { const f = document.querySelector('[data-glisser-defile]'); if (f) f.scrollTop = 0; document.querySelector('[data-glisser-achats]').scrollTop = 0; }); await pause(200);
  // ── vide : appui long, lâché dans le vide ──
  let a1 = await centre(pg, `[data-glisser-achat="${T1}"]`);
  await t('touchStart', a1.x, a1.y); await pause(650);
  const flotte = await pg.locator(`[data-glisser-flotte="${T1}"]`).count();
  dit(flotte === 1, `${nom} · appui long (650 ms) : l'achat se lève`);
  const tete = await centre(pg, '.vrm-rg-tete');
  for (let i = 1; i <= 8; i++) { await t('touchMove', a1.x, a1.y - (a1.y - tete.y) * i / 8); await pause(16); }
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-leve-vide.png`) });
  await t('touchEnd'); await pause(400);
  dit(!(await pg.locator('[data-glisser-question]').count()) && !(await pg.locator('[data-glisser-flotte]').count()), `${nom} · lâché dans le vide : rien (aucune question, l'achat retombe)`);
  dit(JSON.stringify(await liensTous(pg)) === '[]', `${nom} · …rien n'est écrit`, JSON.stringify(await liensTous(pg)));
  // ── bord : levé près du bas de la liste cible ⇒ elle défile seule (au téléphone : la feuille, où la liste d'en face
  //    apparaît dès que l'achat se soulève) ──
  a1 = await centre(pg, `[data-glisser-achat="${T1}"]`);
  await t('touchStart', a1.x, a1.y); await pause(650);
  const zone = () => pg.evaluate(() => { const f = document.querySelector('[data-glisser-defile]'); const l = document.querySelector('[data-glisser-cibles]'); const e = f && getComputedStyle(f).overflowY !== 'visible' && f.scrollHeight > f.clientHeight + 1 ? f : l; const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, sc: e.scrollTop }; });
  const lc = await zone(); const scC0 = lc.sc;
  for (let i = 1; i <= 8; i++) { await t('touchMove', a1.x, a1.y + (lc.bottom - 12 - a1.y) * i / 8); await pause(16); }
  await pause(700);
  const scC1 = (await zone()).sc;
  dit(scC1 > scC0 + 40, `${nom} · près du bord bas de la liste cible : elle défile toute seule`, `${scC0} → ${scC1}`);
  for (let i = 1; i <= 6; i++) { await t('touchMove', a1.x, lc.bottom - 12 - (lc.bottom - 12 - lc.top - 10) * i / 6); await pause(16); }
  await pause(900);   // remonte (bord haut) jusqu'en haut
  await t('touchMove', 20, 30); await t('touchEnd'); await pause(300);
  await pg.evaluate(() => { const f = document.querySelector('[data-glisser-defile]'); if (f) f.scrollTop = 0; document.querySelector('[data-glisser-cibles]').scrollTop = 0; }); await pause(200);
  // ── relier : glisser sur l'annonce N°2 (repérée une fois l'achat soulevé : c'est là qu'elle est à l'écran) ──
  a1 = await centre(pg, `[data-glisser-achat="${T1}"]`);
  await t('touchStart', a1.x, a1.y); await pause(650);
  await pg.evaluate(() => document.querySelector('[data-glisser-cible="a:pa1"]').scrollIntoView({ block: 'center' }));
  await pause(250);
  const c2 = await centre(pg, '[data-glisser-cible="a:pa1"]');
  for (let i = 1; i <= 12; i++) { await t('touchMove', a1.x + (c2.x - a1.x) * i / 12, a1.y + (c2.y - a1.y) * i / 12); await pause(20); }
  await pause(150);
  const eclaire = await pg.locator('[data-glisser-cible="a:pa1"][data-glisser-survol="1"]').count();
  dit(eclaire === 1, `${nom} · au-dessus de l'annonce N°2 : elle s'éclaire`);
  dit(await pg.locator('[data-glisser-survol="1"]').count() === 1, `${nom} · …et elle seule`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-pendant.png`) });
  await t('touchEnd'); await pause(400);
  const q = await pg.locator('[data-glisser-question]').getAttribute('data-glisser-question').catch(() => null);
  const qt = await pg.locator('.vrm-rg-question-texte').innerText().catch(() => '');
  dit(q === `${T1}>a:pa1`, `${nom} · lâché : la question porte CET achat et CETTE annonce`, String(q));
  dit(/^Relier N°2 à cet achat de 40,00\s€ \?$/.test(qt.replace(/\u00a0|\u202f/g, ' ')), `${nom} · « Relier N°2 à cet achat de 40,00 € ? »`, JSON.stringify(qt));
  dit(JSON.stringify(await liensTous(pg)) === '[]', `${nom} · rien n'est écrit avant « Oui »`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-question.png`) });
  if (await pg.locator('[data-glisser-oui]').count()) await pg.locator('[data-glisser-oui]').tap(); await pause(900);
  dit(await lien(pg, 'pa1') === T1, `${nom} · « Oui » : la fiche N°2 porte le lien vers ${T1}`, String(await lien(pg, 'pa1')));
  const pt = await piluleLue(pg);
  dit(pt.titre === 'Achat relié' && pt.sous === 'Le bénéfice viendra avec la vente' && !/€/.test(pt.sous || ''), `${nom} · la pilule dit le résultat : relié à une ANNONCE pas vendue ⇒ « le bénéfice viendra avec la vente », aucun montant (29 déc.)`, JSON.stringify(pt));
  dit(pt.pilule && !pt.coupe, `${nom} · …et le bénéfice se lit EN ENTIER (rien de coupé par « … »)`, JSON.stringify(pt));
  dit(await pg.locator(`[data-pilule-autre="${T1}"]`).count() === 1, `${nom} · …et offre « Reçu » (CET achat)`);
  const rc = await recouvre(pg);
  dit(rc.pilule && rc.n === 0, `${nom} · la pilule ne recouvre aucune ligne (rectangles)`, JSON.stringify(rc));
  dit(JSON.stringify(await liensTous(pg)) === JSON.stringify([`pa1:${T1}`]), `${nom} · …et aucune autre fiche`, JSON.stringify(await liensTous(pg)));
  dit(!(await pg.locator('[data-glisser-cible="a:pa1"]').count()) && !(await pg.locator(`[data-glisser-achat="${T1}"]`).count()), `${nom} · l'annonce et l'achat sortent des listes`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-relie.png`) });
  // ── annuler ──
  const an = pg.locator('[data-pilule-annuler]').first();
  await an.waitFor({ timeout: 3000 }).catch(() => {});
  dit(await an.count() === 1, `${nom} · la pilule « Annuler » est là (5 s)`);
  if (await an.count()) { await an.tap().catch(() => an.click()); await pause(900); }
  dit(!(await lien(pg, 'pa1')), `${nom} · « Annuler » : le lien est retiré`, String(await lien(pg, 'pa1')));
  dit(await pg.locator('[data-glisser-cible="a:pa1"]').count() === 1, `${nom} · …l'annonce revient dans la liste`);
  dit(!(await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)), `${nom} · aucun défilement horizontal`);
  dit(!errs.length, `${nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
  await o.ctx.close();
}

async function souris(b) {
  const nom = '1512-sombre';
  console.log(`\n── ${nom} (souris, clavier)`);
  const o = await ouvrir(b, nom, { viewport: { width: 1512, height: 950 }, colorScheme: 'dark' }, true);
  if (o.ko) { await o.ctx.close(); return; }
  const { pg, errs } = o;
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-ouvert.png`) });
  const cote = await pg.evaluate(() => { const a = document.querySelector('.vrm-rg-achats').getBoundingClientRect(), c = document.querySelector('.vrm-rg-cibles').getBoundingClientRect(); return a.right <= c.left + 1; });
  dit(cote, `${nom} · ordinateur : achats à gauche, annonces et ventes à droite`);
  // molette : aucun glisser
  const a5 = await centre(pg, '[data-glisser-achat="7100005"]');
  await pg.mouse.move(a5.x, a5.y); await pg.mouse.wheel(0, 300); await pg.waitForTimeout(300);
  dit(!(await pg.locator('[data-glisser-flotte]').count()), `${nom} · molette sur la liste : aucun glisser`);
  await pg.waitForTimeout(500); await pg.evaluate(() => { document.querySelector('[data-glisser-achats]').scrollTop = 0; }); await pg.waitForTimeout(300);
  await pg.evaluate((t) => document.querySelector(`[data-glisser-achat="${t}"]`).scrollIntoView({ block: 'center' }), T1); await pg.waitForTimeout(200);
  // lâché dans le vide
  let a1 = await centre(pg, `[data-glisser-achat="${T1}"]`);
  await pg.mouse.move(a1.x, a1.y); await pg.mouse.down(); await pg.mouse.move(a1.x + 40, a1.y + 10, { steps: 4 });
  dit(await pg.locator(`[data-glisser-flotte="${T1}"]`).count() === 1, `${nom} · à la souris, un glisser franc lève l'achat`);
  await pg.mouse.move(a1.x, 20, { steps: 6 }); await pg.mouse.up(); await pg.waitForTimeout(300);
  dit(!(await pg.locator('[data-glisser-question]').count()) && JSON.stringify(await liensTous(pg)) === '[]', `${nom} · lâché dans le vide : rien`);
  // relier sur la VENTE (sans fiche) — puis Annuler
  await pg.evaluate(() => document.querySelector('[data-glisser-cible="v:7200001"]').scrollIntoView({ block: 'center' })); await pg.waitForTimeout(300);
  await pg.evaluate((t) => document.querySelector(`[data-glisser-achat="${t}"]`).scrollIntoView({ block: 'center' }), T1); await pg.waitForTimeout(200);
  a1 = await centre(pg, `[data-glisser-achat="${T1}"]`);
  const cv = await centre(pg, '[data-glisser-cible="v:7200001"]');
  await pg.mouse.move(a1.x, a1.y); await pg.mouse.down(); await pg.mouse.move(cv.x, cv.y, { steps: 14 }); await pg.waitForTimeout(150);
  dit(await pg.locator('[data-glisser-cible="v:7200001"][data-glisser-survol="1"]').count() === 1, `${nom} · au-dessus de la vente : elle s'éclaire`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-pendant.png`) });
  await pg.mouse.up(); await pg.waitForTimeout(300);
  const qv = (await pg.locator('.vrm-rg-question-texte').innerText().catch(() => '')).replace(/\u00a0|\u202f/g, ' ');
  const qa = await pg.locator('[data-glisser-question]').getAttribute('data-glisser-question').catch(() => null);
  dit(qa === `${T1}>v:7200001` && /^Relier (N°\d+|« Salomon Speedcross gris 43 ») à cet achat de 40,00 € \?$/.test(qv), `${nom} · la question porte CET achat et CETTE vente (son N° ou son titre)`, `${qa} ${JSON.stringify(qv)}`);
  if (await pg.locator('[data-glisser-oui]').count()) await pg.locator('[data-glisser-oui]').click(); await pg.waitForTimeout(900);
  const ov = await pg.evaluate(() => { try { const v = JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}'); return v['7200001'] ? v['7200001'].buyFromId : ''; } catch (_) { return null; } });
  dit(ov === T1, `${nom} · « Oui » : la vente (son n° de transaction) porte le lien`, String(ov));
  const ptv = await piluleLue(pg);
  dit(ptv.titre === 'Achat relié' && ptv.sous === 'Bénéfice au plus +50 €', `${nom} · la pilule : vente 90 € − achat 40 € ⇒ « au plus +50 € » (la règle de la ligne)`, JSON.stringify(ptv));
  dit(ptv.pilule && !ptv.coupe, `${nom} · …et le bénéfice se lit EN ENTIER (rien de coupé par « … »)`, JSON.stringify(ptv));
  const rcv = await recouvre(pg);
  dit(rcv.pilule && rcv.n === 0, `${nom} · la pilule ne recouvre aucune ligne (rectangles)`, JSON.stringify(rcv));
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-pilule.png`) });
  const an = pg.locator('[data-pilule-annuler]').first(); await an.waitFor({ timeout: 3000 }).catch(() => {});
  if (await an.count()) { await an.click(); await pg.waitForTimeout(900); }
  const ov2 = await pg.evaluate(() => { try { const v = JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}'); return v['7200001'] ? (v['7200001'].buyFromId || '') : ''; } catch (_) { return null; } });
  dit(ov2 === '', `${nom} · « Annuler » : le lien de la vente est retiré`, String(ov2));
  // clavier : choisir un achat, « Relier ici »
  await pg.locator(`[data-glisser-achat="${T1}"]`).focus(); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
  dit(await pg.locator(`[data-glisser-achat="${T1}"][aria-pressed="true"]`).count() === 1, `${nom} · clavier : Entrée choisit l'achat`);
  const ici = pg.locator('[data-glisser-ici="a:pa1"]');
  await ici.scrollIntoViewIfNeeded().catch(() => {});
  dit(await ici.count() === 1, `${nom} · …chaque cible offre « Relier ici »`);
  if (await ici.count()) { await ici.focus(); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); }
  dit(await pg.locator('[data-glisser-question]').getAttribute('data-glisser-question').catch(() => null) === `${T1}>a:pa1`, `${nom} · …la même question (rien relié avant « Oui »)`);
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-clavier.png`) });
  if (await pg.locator('[data-glisser-non]').count()) await pg.locator('[data-glisser-non]').click(); await pg.waitForTimeout(200);
  dit(!(await pg.locator('[data-glisser-question]').count()) && JSON.stringify(await liensTous(pg)) === '[]', `${nom} · « Annuler » de la question : rien écrit`);
  // « Reçu » depuis la pilule : le reçu de CET achat (son n° de transaction)
  if (!(await pg.locator(`[data-glisser-achat="${T1}"][aria-pressed="true"]`).count())) await pg.locator(`[data-glisser-achat="${T1}"]`).click(); await pg.waitForTimeout(150);
  const iciV = pg.locator('[data-glisser-ici="v:7200001"]'); await iciV.scrollIntoViewIfNeeded().catch(() => {});
  if (await iciV.count()) await iciV.click(); await pg.waitForTimeout(250);
  if (await pg.locator('[data-glisser-oui]').count()) await pg.locator('[data-glisser-oui]').click(); await pg.waitForTimeout(400);
  const br = pg.locator(`[data-pilule-autre="${T1}"]`);
  if (await br.count()) await br.click();
  await pg.waitForSelector('[data-recu-feuille]', { timeout: 10000 }).catch(() => {});
  const fr = await pg.evaluate(() => { const x = document.querySelector('[data-recu-feuille]'); return x ? x.innerText : null; });
  dit(fr != null && fr.includes(T1_TX), `${nom} · « Reçu » ouvre le reçu de CET achat (n° ${T1_TX})`, fr == null ? 'aucune feuille' : JSON.stringify(fr.slice(0, 120)));
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-recu.png`) });
  await pg.keyboard.press('Escape'); await pg.evaluate(() => { const b = document.querySelector('[data-recu-retour]'); if (b) b.click(); }); await pg.waitForTimeout(300);
  // La LIGNE de la vente reliée : son bénéfice (la règle), dans Ventes (au tableau de l'ordinateur : la colonne Net, `data-vt-net` en centimes)
  if (await pg.locator('[data-glisser-fermer]').count()) await pg.locator('[data-glisser-fermer]').click().catch(() => {});
  const nv = pg.locator('[data-nav-entree="ventes"]').first();
  if (await nv.count()) await nv.click().catch(() => {});
  for (let i = 0; i < 30 && !(await pg.locator('[data-benef-ligne]').count()); i++) await pg.waitForTimeout(300);
  const vt = pg.locator('[data-tache-site="vinted"], [data-site="vinted"]').first(); if (await vt.count()) { await vt.click().catch(() => {}); await pg.waitForTimeout(800); }
  const toutes = pg.locator('button', { hasText: /^Toutes$/ }).first(); if (await toutes.count()) { await toutes.click().catch(() => {}); await pg.waitForTimeout(800); }
  const bl = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-fiche-ligne], tr')].find((x) => /Salomon Speedcross/.test(x.innerText) && x.querySelector('[data-benef-ligne], [data-vt-net]')); if (!r) return null; const b0 = r.querySelector('[data-benef-ligne]'); const b = b0 || { getAttribute: () => { const n = r.querySelector('[data-vt-net]'); return n ? n.getAttribute('data-vt-net') : null; } }; const su = r.querySelector('[data-fu-benef-su]'); return { b: b ? b.getAttribute('data-benef-ligne') : null, su: su ? su.innerText : null }; });
  dit(bl && bl.b === '5000', `${nom} · Ventes : la ligne de la vente reliée porte son bénéfice (50 €, la règle)`, JSON.stringify(bl));
  await pg.screenshot({ path: path.join(SHOTS, `relier-glisser-${nom}-ventes.png`) });
  dit(!errs.length, `${nom} · aucune erreur de page`, errs.slice(0, 2).join(' | '));
  await o.ctx.close();
}

(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const passes = String(process.env.PASSES || 'toucher,390,1512').split(',');
  if (passes.includes('toucher')) await toucher(b);
  if (passes.includes('390')) await tactile(b);
  if (passes.includes('1512')) await souris(b);
  await b.close(); srv.close();
  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
