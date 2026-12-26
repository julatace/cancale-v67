// Banc : eBay — « Photos préparées dans VRM » en tête du bloc Photos du formulaire (11 déc., Julien : « sur eBay, quand je veux
// ajouter un article, je vais pouvoir prendre les photos […] que j'ai prises dans l'application que j'ai déjà préparée »).
// Rendu réel (dist/), FAUX eBay, données INVENTÉES (images = aplats de couleur). 390 px tactile clair et sombre, 1512 px.
// Jugé sur les data-* (§6.5) ; captures BANC_CAPTURES (sinon scripts/bancs/captures/photos-vrm-*.png), à REGARDER (§6.2).
//   1. article connu (N°31, 3 photos dans son dossier) : cochées seules, dans l'ordre (1 = principale), › range, « Ajouter » ⇒ 3
//      photos confiées à la file du formulaire (action `photo`), à la suite de la liste ; plus proposées ensuite ; rien publié ;
//   2. (23 déc.) article sans dossier (N°32) : AUCUN dossier d'un autre article ; les sources communes (galerie · prise de vue) ;
//      (l'ancien « 3. aucune » est fondu dans le 2) ;
//   390 : cibles ≥ 44 px, aucun débordement ; aucune erreur de page.
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-photos-vrm.cjs
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7951;
const MAINTENANT = Date.parse('2026-11-11T09:00:00.000Z');
const JOUR = 86400000;
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: new Date(MAINTENANT).toISOString() }];
const PAIRES = [[31, 'Nike Air Max 90 taille 42', 'Nike', '42', 95], [32, 'Adidas Samba taille 40', 'Adidas', '40', 80], [33, 'Objet bizarre sans nom', '', '', 30]];
const idDe = (n) => 7000 + n;
const LISTINGS = { capturedAt: new Date(MAINTENANT).toISOString(), payload: { items: PAIRES.map(([n, t, m, tl, p]) => ({ id: idDe(n), title: t, brand: m, size: tl, status: 'Très bon état', price: { amount: String(p), currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, nPhotos: 1, photos: [{ url: `https://img.test/v${idDe(n)}.jpg` }] })) } };
const FICHES = Object.fromEntries(PAIRES.map(([n, t]) => [String(idDe(n)), { numero: String(n), title: t, photo: `https://img.test/v${idDe(n)}.jpg` }]));
const DETAILS = Object.fromEntries(PAIRES.map(([n]) => [String(idDe(n)), { photos: [`https://img.test/v${idDe(n)}.jpg`] }]));
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const JETON = (savedJ) => ({ enregistreLe: MAINTENANT - savedJ * JOUR, expireLe: MAINTENANT + (548 - savedJ) * JOUR, joursRestants: 548 - savedJ, etat: 548 - savedJ <= 0 ? 'expire' : 548 - savedJ <= 30 ? 'bientot' : 'ok' });

const zlib = require('zlib');
const crc32 = (b) => { let c, t = []; for (let n = 0; n < 256; n++) { c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } let x = 0xFFFFFFFF; for (const o of b) x = t[(x ^ o) & 0xFF] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; };
const bloc = (type, data) => { const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc32(td)); return Buffer.concat([l, td, c]); };
const pngUni = ([r, g, bl], cote = 48) => { const ih = Buffer.alloc(13); ih.writeUInt32BE(cote, 0); ih.writeUInt32BE(cote, 4); ih[8] = 8; ih[9] = 2;
  const ligne = Buffer.concat([Buffer.from([0]), Buffer.from(Array.from({ length: cote }, () => [r, g, bl]).flat())]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(Buffer.concat(Array(cote).fill(ligne)))), bloc('IEND', Buffer.alloc(0))]); };
const ph = (id, rgb) => ({ id, img: 'data:image/png;base64,' + pngUni(rgb).toString('base64'), at: '2026-11-10T18:00:00.000Z' });
let rows = [], envois = [], SC = {};
const remettre = (sc = {}) => {
  SC = sc;
  rows = [
    { id: 'main', data: { vinted_annonce_numeros: FICHES } },
    { id: 'harvest_111_listings', data: LISTINGS },
    { id: 'vinted_item_details', data: DETAILS },
    { id: 'ebay_listings', data: { items: [{ itemId: '110000000044', title: 'Nike Air Max 90 taille 42', price: '95.0', sku: 'VRM-99' }], capturedAt: MAINTENANT } },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_pro', type: 'pro', site: 'FR' }] } },
    // Une vente payée : l'acheteur a payé 106,50 € (port compris) ; dû au vendeur 105, frais eBay 5 ⇒ REÇU 100 €.
    { id: 'ebay_orders', data: { orders: [{ orderId: '07-11111-22222', creationDate: '2026-11-10T10:00:00.000Z', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', lineItems: [{ sku: 'VRM-99', title: 'Nike Air Max 90 taille 42', quantity: 1 }], pricingSummary: { priceSubtotal: { value: '100.00', currency: 'EUR' }, total: { value: '106.50', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '105.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '5.00', currency: 'EUR' } }], capturedAt: MAINTENANT } },
  ];
  // (11 déc.) Les dossiers photo préparés dans VRM (studio, « + », En attente) : `studio_photos_{N°}`, la vraie forme
  // ({ numero, majAt, photos: [{ id, img: dataURL, at }] }), images INVENTÉES (aplats de couleur).
  if (!sc.sansStudio) rows.push(
    { id: 'studio_photos_31', data: { numero: '31', cle: '31', majAt: '2026-11-10T18:00:00.000Z', photos: [ph('p31a', [40, 40, 44]), ph('p31b', [200, 200, 205]), ph('p31c', [120, 90, 60])] } },
    { id: 'studio_photos_40', data: { numero: '40', cle: '40', majAt: '2026-11-11T08:00:00.000Z', photos: [ph('p40a', [30, 80, 140]), ph('p40b', [180, 40, 40])] } });
  envois = [];
};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { if (process.env.BANC_SEUL && !quoi.endsWith(process.env.BANC_SEUL)) return null; try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.onnx': 'application/octet-stream' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT'); process.exit(1); });
srv.listen(PORT);
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg.replace(/^"|"$/g, '')];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v);
  }
  return out;
};
const ASPECTS_31 = [
  { nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: ['Nike', 'Adidas'] },
  { nom: 'Couleur', requis: true, mode: 'SELECTION_ONLY', valeurs: ['Noir', 'Blanc', 'Bleu'] },
];
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([fiches, sombre]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_annonce_numeros', JSON.stringify(fiches));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); } catch (_) {} }, [FICHES, !!sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data(,|$)/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: new Date(MAINTENANT).toISOString(), cap: r.data && r.data.capturedAt });
    // La lecture d'un dossier ENTIER (src/studioPhoto.js lireStudioTout) : `or=(id.eq.X,id.like.X\_s*)`.
    const ou = /or=\(id\.eq\.([^,]*),id\.like\.([^)]*)\)/.exec(u);
    if (ou) { const re = new RegExp('^' + ou[2].replace(/\\_/g, '_').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => r.id === ou[1] || re.test(r.id)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\_/g, '_').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  // (23 déc.) eBay est « Bientôt » pour un client : ce banc joue le PROPRIÉTAIRE de l'installation (eBay ouvert), réponse du serveur.
  await pg.route('**/api/compte**', (r) => (/mode=abonnement/.test(r.request().url())
    ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, ouvertes: ['vinted', 'ebay', 'leboncoin', 'vestiaire'], plan: 'illimite', statut: 'active', proprietaire: true }) })
    : r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' })));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(JSON.parse(JSON.stringify(body)));
    if (body.action === 'status') return SC.nonRelie ? j({ ok: true, connected: false, comptes: [] })
      : j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_pro', principal: true, relie: true, type: 'pro', site: 'FR', siteLu: true, jeton: JETON(530) }, ...(SC.unSeul ? [] : [{ cle: 'bbbbbbbbbbbbbbbb', pseudo: 'vendeur_perso', principal: false, relie: true, type: 'particulier', site: 'FR', siteLu: true, jeton: JETON(10) }])] });
    if (body.action === 'photo') return j({ ok: true, url: `https://i.ebayimg.com/images/g/banc${envois.filter((e) => e.action === 'photo').length}/s-l1600.jpg` });
    if (body.action === 'authurl') return j({ ok: false, error: 'banc : aucun départ vers eBay' });
    if (body.action === 'parametres') {
      if (body.q) return j({ ok: true, categories: [{ id: '15709', nom: 'Baskets', chemin: 'Mode › Chaussures homme' }, { id: '11450', nom: 'Vêtements', chemin: 'Mode' }], categoryId: null, aspects: null, conditions: null, compte: null });
      return j({ ok: true, categories: null, aspects: null, conditions: null, compte: { type: 'pro', politiquesActivees: true, paiement: [{ id: '6200000001', nom: 'Paiement immédiat' }], retour: [{ id: '6200000002', nom: 'Retours 30 jours' }], expedition: [{ id: '6200000009', nom: 'Livraison standard' }], emplacements: [] } });
    }
    if (body.action === 'pubinfo') {
      if (/bizarre/i.test(body.title || '') && !body.categoryId) return j({ ok: true, categorie: { categoryId: '', suggeree: null }, categories: [], conditions: [], attributs: [] });
      const attributs = /Nike/.test(body.title || '') ? ASPECTS_31 : [{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: [] }];
      return j({ ok: true, categorie: { categoryId: body.categoryId || '15709', suggeree: { categoryId: body.categoryId || '15709', categoryName: 'Baskets' } }, categories: [{ categoryId: '15709', categoryName: 'Baskets' }], conditions: [{ id: '3000', label: "D'occasion" }], attributs, attributsObligatoires: attributs.filter((a) => a.requis).map((a) => a.nom) });
    }
    if (body.action === 'pubverify') {
      if (SC.refusCarac) return j({ ok: false, error: 'The item specific Brand is missing.', erreurs: [{ code: '21919303', severite: 'Error', message: 'The item specific Brand is missing.', params: ['Brand'] }] });
      return j({ ok: true, fees: 0.35, frais: { total: 0.35, insertion: 0.35, programmation: null, remises: null, devise: 'EUR', lignes: [] } });
    }
    if (body.action === 'publish') return j({ ok: true, itemId: '110000000031', url: 'https://www.ebay.fr/itm/110000000031', sku: 'VRM-' + ((body.item && body.item.numero) || '') });
    if (body.action === 'promouvoir') return j({ ok: true, taux: body.taux, campagne: '1' });
    if (body.action === 'remises') return j({ ok: true, remises: [{ id: '9001', nom: 'Soldes', etat: 'RUNNING', type: 'periode', debut: '2026-11-01T00:00:00Z', fin: '2026-11-20T10:00:00Z' }] });
    if (body.action === 'poserremise') return j({ ok: true, id: '9100', type: body.type, fin: body.fin, n: (body.listingIds || []).length });
    // (9 déc., lot ebay-marketing) l'aperçu du plancher avant SA confirmation : ici, rien n'est écarté.
    if (body.action === 'remiseapercu') return j({ ok: true, retenus: body.listingIds || [], ecartes: [], pct: body.remise });
    if (body.action === 'messages') return j({ ok: true, page: 1, totalPages: 1, messages: [{ id: '5550001', itemId: '110000000044', titre: 'Nike Air Max 90 taille 42', sender: 'acheteur_x', subject: 'Question', body: 'Elle taille grand ?', responses: [], status: 'Unanswered', date: '2026-11-11T08:00:00Z', type: 'AskSellerQuestion' }] });
    if (body.action === 'repondre') return j({ ok: true });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const capt = async (pg, nom) => { try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `${nom}.png`) }); } catch (_) {} };
const ouvrirVendre = async (pg) => {
  await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
  await pg.waitForTimeout(1500);
  for (let i = 0; i < 3; i++) { const f = pg.locator('button:has-text("Plus tard"), button[aria-label="Fermer"], button:has-text("Fermer")').filter({ visible: true }).first(); if (await f.count()) { await f.click().catch(() => {}); await pg.waitForTimeout(400); } }
  await pg.waitForSelector('[data-eg-ecran]', { timeout: 25000 }).catch(async (e) => { await capt(pg, 'echec-eg-ecran'); throw e; });
  const tel = (pg.viewportSize() || { width: 1512 }).width < 700;
  const vu = (q) => pg.locator(q).filter({ visible: true }).first();
  // (11 déc., v4) Au téléphone, « Tout l'écran eBay » est une rangée de la feuille du « ⋯ » de la barre du haut (maquette 04) ;
  // l'ancien chemin (puce eBay, ⋯ › Avancé) reste en repli.
  const ecranVu = () => vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false);
  if (tel && !(await ecranVu())) { await vu('[data-v4-rond="menu"]').click({ timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(500); }
  if (tel && !(await ecranVu())) { await vu('[data-fp-site="ebay"]').click({ timeout: 3000 }).catch(() => {}); await vu('[data-eg-actions]').click({ timeout: 15000 }).catch(() => {}); await vu('[data-eg-avance]').click({ timeout: 5000 }).catch(() => {}); }
  // (5 déc.) À l'ordinateur aussi, le site se choisit dans la rangée Plateformes · Comptes du haut (src/natif/FiltrePlateformes.jsx).
  if (!tel && !(await ecranVu())) { await vu('[data-fsc="annonces"] button[data-fp-site="ebay"]').click({ timeout: 5000 }).catch(() => {}); }
  await vu('[data-eg-ecran-site="ebay"]').click({ timeout: 15000 });
  await pg.waitForSelector('[data-poster="ebay"]', { timeout: 25000 }).catch(async (e) => { await capt(pg, 'echec-poster'); throw e; });
  await pg.click('[data-poster="ebay"]');
  await pg.waitForSelector('[data-choix-paire="31"]', { timeout: 15000 });
};

const vu = (pg, q) => pg.locator(q).filter({ visible: true }).first();
const lireEphv = (pg) => pg.evaluate(() => { const s = document.querySelector('[data-ephv]'); if (!s) return null;
  const vis = (e) => e.getClientRects().length;
  return { etat: s.getAttribute('data-ephv'), choix: Number(s.getAttribute('data-ephv-choix')), places: Number(s.getAttribute('data-ephv-places')),
    photos: [...s.querySelectorAll('[data-ephv-photo]')].filter(vis).map((e) => e.getAttribute('data-ephv-photo') + ':' + e.getAttribute('data-ephv-rang')),
    groupes: [...s.querySelectorAll('[data-ephv-groupe]')].filter(vis).map((e) => e.getAttribute('data-ephv-groupe')),
    avantCamera: (() => { const c = document.querySelector('[data-na-sources]'); return !!c && !!(s.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_FOLLOWING); })(),
    petites: [...s.querySelectorAll('button')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return [e.getAttribute('aria-label') || e.innerText.slice(0, 20), Math.round(r.width), Math.round(r.height)]; }).filter((x) => x[1] < 44 || x[2] < 44),
    sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }; });
const choisir = async (pg, n) => { await pg.click(`[data-choix-paire="${n}"]`); await pg.waitForSelector('[data-ephv]', { timeout: 20000 }); };
const voirSection = async (pg) => { await pg.evaluate(() => { const s = document.querySelector('[data-ephv]'); if (s) s.scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); }); await pg.waitForTimeout(400); };

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  pas de dist/ : npm run build d’abord'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  for (const [vp, sombre] of [[{ width: 390, height: 844 }, false], [{ width: 390, height: 844 }, true], [{ width: 1512, height: 950 }, false]].slice(0, Number(process.env.BANC_VUES) || 3)) {
    const tag = vp.width + (sombre ? '-sombre' : '-clair');
    // 1. Article CONNU avec des photos préparées : SES photos cochées seules, dans SON ordre ; ranger ; « Ajouter » ⇒ la file.
    await essaie(tag + ' connu', async () => {
      remettre();
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await ouvrirVendre(pg); await choisir(pg, 31);
      await pg.waitForSelector('[data-ephv="article"]', { timeout: 20000 });
      let s = await lireEphv(pg);
      dit(s.choix === 3 && s.photos.join() === 'p31a:1,p31b:2,p31c:3', tag + ' : article N°31 connu ⇒ SES 3 photos cochées seules, dans l’ordre du dossier (la 1re = principale)', JSON.stringify(s));
      dit(s.avantCamera, tag + ' : les photos de VRM D’ABORD, l’appareil et la galerie dessous');
      if (vp.width < 600) dit(!s.petites.length && s.sw <= s.cw + 1, tag + ' : cibles ≥ 44 px, aucun débordement', JSON.stringify({ p: s.petites.slice(0, 4), sw: s.sw, cw: s.cw }));
      await voirSection(pg); await capt(pg, `photos-vrm-${tag}-connu`);
      await pg.click('[data-ephv-apres="p31a"]');
      s = await lireEphv(pg);
      dit(s.photos.join() === 'p31a:2,p31b:1,p31c:3', tag + ' : › range (p31b devient la principale)', s.photos.join());
      const avant = envois.filter((e) => e.action === 'photo').length;
      const urlsAvant = await pg.$$eval('[data-ebay-photo]', (l) => l.length);
      await pg.click('[data-ephv-ajouter]');
      await pg.waitForFunction((n) => document.querySelectorAll('[data-ebay-photo]').length >= n, urlsAvant + 3, { timeout: 20000 });
      const ph = envois.filter((e) => e.action === 'photo').slice(avant);
      const urls = await pg.$$eval('[data-ebay-photo]', (l) => l.map((e) => e.getAttribute('data-ebay-photo-url')));
      dit(ph.length === 3 && ph.every((e) => typeof e.image === 'string' && e.image.length > 50), tag + ' : « Ajouter 3 photos » ⇒ 3 photos confiées à l’hébergement d’eBay (la file du formulaire)', ph.length);
      dit(urls.length === urlsAvant + 3 && urls.slice(-3).every((u) => /^https:\/\/i\.ebayimg\.com\//.test(u)), tag + ' : elles rejoignent la liste de l’annonce, à la suite', JSON.stringify(urls));
      s = await lireEphv(pg);
      dit(s.photos.length === 0 && s.choix === 0, tag + ' : une photo ajoutée n’est plus proposée (jamais deux fois)', JSON.stringify(s.photos));
      dit(!envois.some((e) => e.action === 'publish' || e.action === 'pubverify'), tag + ' : rien n’est publié avant « Publier »');
      await voirSection(pg); await capt(pg, `photos-vrm-${tag}-connu-ajoute`);
      dit(!errs.length, tag + ' : aucune erreur de page (connu)', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
    // 2. (23 déc., capture de Julien) Article SANS photo préparée : jamais les dossiers d'AUTRES articles (une capture d'écran,
    //    une page de carnet s'y glissaient) ; seules les sources communes (galerie, prise de vue), le bloc VRM se tait.
    await essaie(tag + ' neuf', async () => {
      remettre();
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await ouvrirVendre(pg); await pg.click('[data-choix-paire="32"]');
      await pg.waitForSelector('[data-na-sources]', { timeout: 20000 });
      await pg.waitForTimeout(1200);
      const m = await pg.evaluate(() => ({ ephv: !!document.querySelector('[data-ephv]'), groupes: document.querySelectorAll('[data-ephv-groupe]').length,
        sources: (document.querySelector('[data-na-sources]') || { getAttribute: () => null }).getAttribute('data-na-sources'),
        ancienne: !!document.querySelector('[data-ebay-prendre-photo], [data-ebay-galerie]') }));
      dit(!m.ephv && m.groupes === 0, tag + ' : article sans photo préparée ⇒ AUCUN dossier d’un autre article proposé', JSON.stringify(m));
      dit(m.sources === '2' && !m.ancienne, tag + ' : les sources communes (galerie · prise de vue), pas les deux boutons d’avant', JSON.stringify(m));
      await capt(pg, `photos-vrm-${tag}-neuf`);
      dit(!errs.length, tag + ' : aucune erreur de page (neuf)', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
    // 3. (23 déc., capture de Julien) Le formulaire : le titre ne propose qu'un EXEMPLE (« Ex. : … », jamais une fausse donnée) ;
    //    sans photo, UNE consigne au plus (les tuiles des sources se suffisent) ; la fiche amenée en vue s'arrête SOUS l'en-tête collant.
    await essaie(tag + ' formulaire', async () => {
      remettre({ sansStudio: true });
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await ouvrirVendre(pg);
      // Une feuille d'accueil (« Compte pro détecté ») se ferme d'abord, comme le vendeur le fait.
      await pg.waitForTimeout(1200);
      for (let i = 0; i < 3; i++) { const f = pg.locator('button:has-text("Plus tard")').filter({ visible: true }).first(); if (await f.count()) { await f.click().catch(() => {}); await pg.waitForTimeout(500); } }
      if (process.env.BANC_SONDE) await pg.evaluate(() => { window.__s = []; const t0 = performance.now(); const m = document.querySelector('.vrm-main');
        const note = (k) => { const r = document.querySelector('[data-publier-brouillon-id]'); window.__s.push([k, Math.round(performance.now() - t0), m ? Math.round(m.scrollTop) : -1, r ? Math.round(r.getBoundingClientRect().top) : null]); };
        if (m) m.addEventListener('scroll', () => note('s'), { passive: true }); [100, 300, 600, 900, 1200, 1700, 2200].forEach((d) => setTimeout(() => note('t'), d)); });
      await pg.click('[data-choix-paire="32"]');
      await pg.waitForSelector('[data-ebay-photos-editeur]', { timeout: 20000 });
      await pg.waitForTimeout(2600);   // la page posée (défilement doux fini)
      const m = await pg.evaluate(() => {
        const ed = document.querySelector('[data-ebay-photos-editeur]');
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const consignes = ed ? [...ed.querySelectorAll('div, p')].filter((e) => vis(e) && !e.querySelector('div, p, button, img') && e.innerText.trim().length > 12 && !e.closest('button')).map((e) => e.innerText.trim()) : null;
        const tit = [...document.querySelectorAll('input[maxlength="80"]')].find(vis);
        const r = document.querySelector('[data-publier-brouillon-id]');
        let bas = 0; for (const e of document.querySelectorAll('body *')) { const cs = getComputedStyle(e); if (cs.position !== 'fixed' && cs.position !== 'sticky') continue; const b = e.getBoundingClientRect(); if (b.top <= 4 && b.height > 20 && b.height < 200 && b.width > 200) bas = Math.max(bas, b.bottom); }
        let sc = r && r.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
        return { consignes, ph: tit ? tit.getAttribute('placeholder') : null, haut: r ? Math.round(r.getBoundingClientRect().top) : null, entete: Math.round(bas), smt: r ? getComputedStyle(r).scrollMarginTop : null, y: Math.round(window.scrollY), sc: sc ? (sc.className || sc.tagName) + ':' + Math.round(sc.scrollTop) : 'window', sonde: (window.__s || []).filter((x, i, l) => x[0] === 't' || i % 4 === 0 || i === l.length - 1).slice(0, 40) };
      });
      dit(Array.isArray(m.consignes) && m.consignes.length <= 1, tag + ' : sans photo, une consigne au plus dans le bloc Photos', JSON.stringify(m.consignes));
      dit(m.ph == null || /^Ex\. : /.test(m.ph), tag + ' : le titre propose un exemple marqué « Ex. : », jamais une fausse donnée', m.ph);
      dit(m.haut != null && m.haut >= m.entete - 1, tag + ' : le formulaire amené en vue commence SOUS l’en-tête collant', JSON.stringify(m));
      await capt(pg, `photos-vrm-${tag}-formulaire`);
      dit(!errs.length, tag + ' : aucune erreur de page (formulaire)', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
    // 4. (23 déc., coordinateur) « Compte pro détecté » : jamais par-dessus le formulaire eBay ouvert ; fermé une fois ⇒ jamais
    //    revu, ni sur ce parcours ni après un rechargement (`vrm_comptes_pro.vus`). Le vendeur du banc a un compte eBay pro LU.
    if (vp.width < 600 && !sombre) await essaie(tag + ' compte-pro', async () => {
      remettre({ sansStudio: true });
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      // La lecture de « Ma facture » (que le moment attend) est TENUE jusqu'à ce que le formulaire soit ouvert : le moment
      // arrive donc forcément pendant le formulaire, sans dépendre d'un délai (règle 5 des bancs).
      let lacher; const tenue = new Promise((r) => { lacher = r; });
      await pg.route(/vrm_pro_facture/, async (route) => { await tenue; return route.fallback(); });
      const feuille = () => pg.locator('[data-mpro]').filter({ visible: true }).count();
      try {
        await ouvrirVendre(pg); await pg.click('[data-choix-paire="32"]');
        await pg.waitForSelector('[data-publier-brouillon-id]', { timeout: 20000 });
      } catch (e) { await capt(pg, `compte-pro-${tag}-echec`); lacher(); throw e; }
      lacher();
      await pg.waitForTimeout(9000);   // la lecture rendue, puis au-delà d'une relecture (5 s)
      const surForm = await feuille();
      await capt(pg, `compte-pro-${tag}-formulaire`);
      dit(surForm === 0, tag + ' : formulaire eBay ouvert ⇒ « Compte pro détecté » ne passe PAS par-dessus', surForm);
      // Ailleurs, sans geste en cours : le moment se montre (le banc voit bien la feuille), puis « Plus tard ».
      await pg.goto(`http://localhost:${PORT}/?tab=aujourdhui`, { waitUntil: 'domcontentloaded' });
      const vu1 = await pg.waitForSelector('[data-mpro-fermer]', { state: 'visible', timeout: 20000 }).then(() => true).catch(() => false);
      dit(vu1, tag + ' : sans formulaire ouvert, le moment se montre une fois (le banc voit bien la feuille)');
      if (vu1) { await pg.click('[data-mpro-fermer]'); await pg.waitForTimeout(900); }
      dit(await feuille() === 0, tag + ' : « Plus tard » la ferme');
      // Le parcours eBay (Annonces) après : jamais revue.
      await pg.goto(`http://localhost:${PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(9000);
      const n2 = await feuille();
      dit(n2 === 0, tag + ' : fermée une fois ⇒ jamais revue sur le parcours eBay', n2);
      // Rechargement : jamais revue.
      await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(9000);
      const n3 = await feuille();
      await capt(pg, `compte-pro-${tag}-recharge`);
      dit(n3 === 0, tag + ' : fermée une fois ⇒ jamais revue après un rechargement', n3);
      dit(!errs.length, tag + ' : aucune erreur de page (compte pro)', errs.slice(0, 2).join(' | '));
      await ctx.close();
    });
  }
  await b.close(); srv.close();
  console.log(`\n${okc} OK · ${ko} KO — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
