// BANC — UNE ANNONCE VINTED DE 14 PHOTOS VERS eBAY, 390 TACTILE (27 déc. 2026, lot vers-ebay)
//   BANC_DIST=<paquet> [SHOTS=<dossier>] node scripts/bancs/v18-vers-ebay.cjs     données INVENTÉES, eBay simulé, rien n'est publié
//   BANC_RAPIDE=1 : un paquet esbuild (sans empreinte dans l'index) — l'empreinte est posée par le banc
//   P  l'article N°801 : la fiche de sa page n'existe pas, l'annonce enregistrée a ses 14 photos ⇒ les 14, dans l'ordre ; jusqu'au
//      récapitulatif (le dernier écran avant « Publier »), l'`item` vérifié chez eBay porte les 14 ; AUCUNE publication ;
//   M  l'article N°802 : VRM n'a que la couverture ⇒ « 1 / 14 », « Publier » fermé ; l'extension les range pendant l'attente ⇒ elles arrivent seules ;
//   I  « prêtes pour eBay » ne compte que celles qui ont toutes leurs photos ;
//   R  une nouvelle version mise en ligne, il quitte l'app et y revient : la page ne se recharge pas, rien de perdu ;
//   B  Annonces laissé ouvert 60 s : le nombre de lectures et de remontages est dit et borné.
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData, fichesDePage } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist'), PUBLIC = path.join(__dirname, '..', '..', 'public');
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'banc-vers-ebay-')); fs.mkdirSync(SHOTS, { recursive: true });
const PORT = Number(process.env.BANC_PORT) || 4397, BASE = `http://localhost:${PORT}`, RAPIDE = process.env.BANC_RAPIDE === '1', UID = '7700001';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let versionServie = null, chargements = 0;
const srv = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = [path.join(DIST, f), path.join(PUBLIC, f)].find((x) => fs.existsSync(x) && fs.statSync(x).isFile()); if (!p) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
const ph = (a, n = 14) => Array.from({ length: n }, (_, i) => `https://images1.vinted.net/tc/${a}_${String(i).padStart(2, '0')}/x${i}.jpeg?s=${i}`);
const art = (id, titre, prix) => ({ id, title: titre, is_closed: false, is_hidden: false, is_draft: false, nPhotos: 14, brand: 'Marque Inventée', size: '43', status: 'Très bon état', status_id: 2, price: { amount: String(prix), currency_code: 'EUR' }, photo: { url: ph(id)[0] } });
const LISTE = [art('90000801', 'Derbies cuir marron 43', 60), art('90000802', 'Mocassins vernis noirs 43', 55)];
const fic = (x, n) => ({ numero: n, title: x.title, photo: x.photo.url, numberedAt: Date.now(), accountId: UID });
const NUMS = { 90000801: fic(LISTE[0], '801'), 90000802: fic(LISTE[1], '802') };
const LIGNES = { [`harvest_${UID}_listings`]: { uid: UID, capturedAt: new Date().toISOString(), nItems: 2, payload: { items: LISTE } }, [`coffre_${UID}_90000801`]: { id: '90000801', photos: ph('90000801'), nPhotos: 14 },
  ebay_comptes: { comptes: [{ principal: true, pseudo: 'vendeur_banc', type: 'particulier', site: 'FR' }] }, ebay_listings: { items: [], capturedAt: new Date().toISOString(), complet: true }, ebay_programmees: { items: [], capturedAt: new Date().toISOString() }, ebay_orders: { orders: [], capturedAt: new Date().toISOString() }, ebay_brouillons: { items: {} } };
const A = (nom, x = {}) => ({ nom, requis: false, recommande: false, multi: false, mode: 'FREE_TEXT', longueurMax: 65, valeurs: [], complete: true, ...x });
const ATT = [A('Marque', { requis: true }), A('Pointure EU', { requis: true, valeurs: ['42', '43', '44'] })];
const CONDITIONS = [{ id: '1000', label: 'Neuf avec boîte' }, { id: '2990', label: 'Occasion - Excellent état' }, { id: '3000', label: 'Occasion - Très bon état' }];
const vig = (u) => { let h = 0; for (const c of u) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="hsl(${h % 360},20%,40%)"/></svg>`; };
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 600) : '')); };
const envois = []; let lectures = [];
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const pg = await b.newPage({ viewport: { width: 390, height: 844 }, locale: 'fr-FR', timezoneId: 'Europe/Paris', hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: 'dark', serviceWorkers: 'block' });
  pg.setDefaultTimeout(120000); pg.on('framenavigated', (f) => { if (f === pg.mainFrame()) chargements++; });
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([nums]) => { try { const s = (k, v) => localStorage.setItem(k, v); s('vrm_acces_direct', '1'); s('vrm_banc_vends', '1'); s('vrm_ebay_guide_vu', 'true'); s('vinted_annonce_numeros', JSON.stringify(nums)); s('vinted_nums_physiques', '["801","802"]'); s('vinted_dark', 'true');
    for (const k of ['vrm_bienvenue_vue', 'vrm_visite_vue']) s(k, '{"at":"banc"}'); s('vrm_aide_installation_vue', '1'); } catch (_) {} }, [NUMS]);
  const J = (r, d) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (r.request().resourceType() === 'image' ? r.fulfill({ status: 200, contentType: 'image/svg+xml', body: vig(r.request().url()) }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => { const u = decodeURIComponent(metaVersData(route.request().url())); lectures.push(u.replace(/^.*\/rest\/v1\//, '').slice(0, 160));
    if (/\/vinted_accounts/.test(u)) return J(route, [{ vinted_user_id: UID, login: 'atelier_banc' }]);
    if (/id=eq\.vinted_item_details/.test(u)) return J(route, fichesDePage(u, {}));
    const f = (/[?&]id=([^&]+)/.exec(u) || [])[1] || '';
    const ids = Object.keys(LIGNES).filter((id) => (f.startsWith('eq.') ? f.slice(3) === id : f.startsWith('in.(') ? f.slice(4, -1).split(',').includes(id) : f.startsWith('like.') ? new RegExp('^' + f.slice(5).replace(/[%*]/g, '.*') + '$').test(id) : false));
    const cols = ((/[?&]select=([^&]+)/.exec(u) || [])[1] || 'data').split(',');
    return J(route, ids.map((id) => { const o = {}; for (const c of cols) { const i = c.search(/:(?!:)/), al = i > 0 ? c.slice(0, i) : c, ex = i > 0 ? c.slice(i + 1) : c;
      o[al] = ex === 'id' ? id : ex === 'data' ? LIGNES[id] : /^data->/.test(ex) ? ex.replace(/^data->>?/, '').split(/->>?/).reduce((v, k) => (v == null ? null : v[k.replace(/"/g, '')] ?? null), LIGNES[id]) : null; } return o; })); });
  await pg.route('**/api/**', (r) => (/_lib\//.test(r.request().url()) ? r.continue() : /mode=demarrage/.test(r.request().url()) ? r.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' }) : J(r, { ok: true, acces: true, proprietaire: true })));
  await pg.route('**/api/ebay**', (route) => { const q = route.request(); if (q.method() !== 'POST') return J(route, { ready: true, canConsent: true }); let c = {}; try { c = JSON.parse(q.postData() || '{}'); } catch (_) {} envois.push(c);
    if (c.action === 'status') return J(route, { ok: true, connected: true }); if (c.action === 'pubverify') return J(route, { ok: true, fees: '0.00', frais: { total: 0, parNom: { ListingFee: 0 } }, avertissements: [] });
    if (c.action === 'pubinfo') return J(route, { ok: true, categorie: { categoryId: '53120', suggeree: { categoryId: '53120', categoryName: 'Chaussures' } }, categories: [{ categoryId: '53120', categoryName: 'Chaussures' }], conditions: CONDITIONS, attributs: ATT, attributsObligatoires: ATT.map((a) => a.nom) });
    return J(route, { ok: true }); });
  // La version en ligne ; l'empreinte du paquet chargé (un paquet rapide n'en a pas : posée pour le jugement de `autoUpdate`).
  await pg.route('**/version-app.json**', (r) => (versionServie ? J(r, { index: versionServie }) : r.abort()));
  if (RAPIDE) await pg.addInitScript(() => { const o = new MutationObserver(() => { if (!document.head) return; o.disconnect(); const x = document.createElement('script'); x.type = 'text/plain'; x.setAttribute('src', '/assets/index-Banc0.js'); document.head.appendChild(x); }); o.observe(document, { childList: true, subtree: true }); });
  const SEUL = process.env.BANC_SEUL || '';   // BANC_SEUL=R : s'arrêter après le rechargement
  const F = '[data-publier-brouillon-id]';
  const ouvrir = async () => { await pg.goto('about:blank').catch(() => {}); await pg.waitForTimeout(500); await pg.goto(`${BASE}/?tab=annonces&site=ebay`, { waitUntil: 'domcontentloaded' }); await pg.waitForSelector('[data-poster="ebay"]', { timeout: 240000 }); await pg.waitForTimeout(2500); };
  const formulaire = async () => { for (let i = 0; i < 6 && !(await pg.$('[data-choix-paire]')); i++) { await pg.click('[data-poster="ebay"]', { timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(1500); } await pg.waitForSelector('[data-choix-paire]'); };
  const etat = () => pg.evaluate((F) => { const f = document.querySelector(F); if (!f) return null; const n = f.querySelector('[data-ebay-photos-n]'), p = f.querySelector('[data-ebay-photos="partielles"], [data-ebay-photos="echec"]');
    return { n: n ? Number(n.getAttribute('data-ebay-photos-n')) : null, partielles: p ? p.textContent.trim() : '', ok: !!f.querySelector('[data-ebay-photos-partielles-ok]'), saisie: f.getAttribute('data-saisie-en-cours') || '', bloque: (f.querySelector('[data-publier-bloque]') || {}).textContent || '' }; }, F);
  try {
    await ouvrir();
    const imp = await pg.waitForSelector('[data-ebay-import-entree]', { timeout: 40000 }).then((e) => e.getAttribute('data-ebay-import-entree'), () => null);
    dit(imp === '1', 'I 1 annonce prête sur 2 (l’autre n’a que sa couverture)', imp);
    // (1er janv. 2027) Aucune annonce eBay : UNE entrée (pas deux boutons vers la même feuille), détachée de la barre du dessus, et elle ouvre la feuille.
    const ent = await pg.evaluate(() => { const v = (q) => [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length); const e = v('[data-ebay-import-entree]')[0], b = v('[data-ebay-recherche]')[0]; const r = e && e.getBoundingClientRect();
      return { n: v('[data-ebay-import-entree], [data-ebay-brouillons-importer]').length, h: r ? Math.round(r.height) : 0, ecart: r && b ? Math.round(r.top - b.getBoundingClientRect().bottom) : null }; });
    dit(ent.n === 1 && ent.h >= 44 && ent.ecart >= 4, 'I une seule entrée « Importer », au doigt, détachée de la recherche', ent);
    await pg.locator('[data-ebay-import-entree]:visible').first().tap().catch(() => {});
    dit(await pg.waitForSelector('[data-ebay-import-feuille], [data-eimp-feuille], [data-ebay-import]', { timeout: 8000 }).then(() => true, () => false), 'I toucher l’entrée ouvre la feuille d’import');
    await ouvrir();
    await formulaire(); await pg.click('[data-choix-paire="801"]'); await pg.waitForSelector('[data-ebay-aspect="requis"]'); await pg.waitForTimeout(2500);
    let e = await etat(); dit(e && e.n === 14 && !e.partielles, 'P les 14 photos de l’annonce sont là', e);
    await pg.screenshot({ path: path.join(SHOTS, 'p-14-photos.png') });
    const avant = chargements; versionServie = 'assets/index-AutreVersion1.js'; await pg.evaluate(() => { window.__vivant = 1; if (document.activeElement) document.activeElement.blur(); 
      // Il change d'app, puis revient (iPhone) : la page passe cachée, puis visible.
      const poser = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); };
      poser(true); setTimeout(() => poser(false), 700); }); await pg.waitForTimeout(8000);
    const vivant = await pg.evaluate(() => window.__vivant === 1).catch(() => false); e = await etat();
    dit(chargements === avant && vivant && e && e.n === 14, 'R nouvelle version pendant la saisie : aucun rechargement, rien de perdu', { chargements: chargements - avant, vivant, e });
    versionServie = null;
    if (SEUL === 'R') throw new Error('BANC_SEUL=R : la suite n’est pas jouée');
    const oui = await pg.$('[data-epia-prix-oui]'); if (oui) { await oui.click().catch(() => {}); await pg.waitForTimeout(800); }   // SON accord sur le prix proposé
    const pleins = await pg.$$(`${F} [data-n-variante="plein"]`); if (pleins.length) await pleins[pleins.length - 1].click().catch(() => {});
    await pg.waitForSelector('[data-ebay-recap="pret"]', { timeout: 30000 }).catch(() => {});
    const rec = await pg.evaluate(() => { const r = document.querySelector('[data-ebay-recap]'); return r ? { etat: r.getAttribute('data-ebay-recap'), bloque: [...r.querySelectorAll('[data-ebay-recap-bloque]')].map((x) => x.textContent.trim().slice(0, 140)) } : { pasOuvert: [...document.querySelectorAll('[data-publier-brouillon-id] [data-n-variante="plein"], [data-publier-brouillon-id] [data-ebay-erreur]')].map((x) => x.outerHTML.slice(0, 200)) }; });
    const v = envois.filter((x) => x.action === 'pubverify').pop();
    dit(rec && rec.etat === 'pret', 'P le dernier écran avant « Publier » est prêt', rec);
    dit(v && v.item && v.item.photos.join() === ph('90000801').join(), 'P l’annonce vérifiée chez eBay porte les 14 photos, dans l’ordre de Vinted', v && v.item && v.item.photos.length);
    dit(!envois.some((x) => /^publish$|programmer/.test(x.action)), 'P rien n’a été publié');
    await pg.screenshot({ path: path.join(SHOTS, 'p-recap.png') });
    await ouvrir(); await formulaire(); await pg.click('[data-choix-paire="802"]'); await pg.waitForSelector('[data-ebay-aspect="requis"]'); await pg.waitForTimeout(2000);
    e = await etat(); dit(e && e.n === 1 && /1 \/ 14/.test(e.partielles) && e.ok, 'M 1 / 14 photos : dit, avec le geste', e);
    await pg.evaluate(() => { const p = document.querySelector('[data-ebay-photos="partielles"]'); if (p) p.scrollIntoView({ block: 'center' }); }); await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(SHOTS, 'm-1-sur-14.png') });
    LIGNES[`coffre_${UID}_90000802`] = { id: '90000802', photos: ph('90000802'), nPhotos: 14 };   // Vinted ouvert à l'ordinateur : l'extension range
    await pg.waitForFunction((F) => { const n = document.querySelector(F + ' [data-ebay-photos-n]'); return n && n.getAttribute('data-ebay-photos-n') === '14'; }, F, { timeout: 45000 }).catch(() => {});
    e = await etat(); dit(e && e.n === 14 && !e.partielles, 'M les autres arrivent seules, sans un geste', e);
    await ouvrir(); await pg.waitForTimeout(15000); lectures = [];
    await pg.evaluate(() => { window.__r = { mut: 0, montes: 0 }; const a = document.querySelector('.vrm-main') || document.body; new MutationObserver((l) => { for (const m of l) { window.__r.mut++; for (const n of m.addedNodes) if (n.nodeType === 1 && n.querySelectorAll('*').length > 200) window.__r.montes++; } }).observe(a, { subtree: true, childList: true }); });
    await pg.waitForTimeout(60000); const r = await pg.evaluate(() => window.__r); const par = {}; for (const l of lectures) { const k = l.replace(/[&?]select=.*/, '').slice(0, 70); par[k] = (par[k] || 0) + 1; }
    console.log('   60 s sur Annonces : ' + lectures.length + ' lectures, ' + r.montes + ' remontages, ' + r.mut + ' changements · ' + JSON.stringify(par).slice(0, 1200));
    dit(lectures.length <= 40 && r.montes === 0, 'B Annonces ne relit ni ne se remonte en boucle', { lectures: lectures.length, r });
    dit(!errs.length, 'aucune erreur de page', errs);
  } catch (x) { dit(false, 'le banc va au bout', String(x && x.message).slice(0, 400)); await pg.screenshot({ path: path.join(SHOTS, 'arret.png') }).catch(() => {}); }
  await b.close(); srv.close(); console.log(`\n${ko ? '❌' : '✅'} v18-vers-ebay : ${ko} rouge(s) · ${SHOTS}`); process.exit(ko ? 1 : 0);
})();
