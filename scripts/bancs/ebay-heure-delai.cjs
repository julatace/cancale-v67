// Banc : eBAY — HEURES DE VENTE et DÉLAI D'ENVOI (9 déc., lot ebay-heure-delai). Rendu réel (dist/),
// FAUX eBay (/api/ebay), données INVENTÉES (aucune ligne réelle, §2.3). 390 px tactile et 1512 px,
// clair ET sombre ; captures scripts/bancs/captures/ebay-heure-delai-*.png (à REGARDER, §6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-heure-delai.cjs
// On exige :
//   D. Tableau eBay · « Délai d'envoi eBay » : les 3 commandes à poster, la plus proche d'abord (règle colisEbay),
//      « Reste 3 h 0 min », « Reste 2 j 5 h », et « — » + « Date d'eBay pas lue » pour celle sans date ;
//   H. « Tes heures de vente eBay » : 27 ventes, meilleure heure 20 h (Paris), meilleur jour mardi ; avec 5 ventes,
//      « il en faut 20 » et AUCUNE heure proposée ;
//   V. Commandes (Ventes · eBay) : le compte à rebours sur la rangée eBay à poster (`data-vt-delai-ebay`) ;
//   P. Vendre sur eBay : « Programmer à la meilleure heure » DÉCOCHÉE par défaut ; publier sans la cocher n'envoie
//      AUCUN `scheduleTime` ; cochée : vérification à blanc AVEC l'heure, SA confirmation (Annuler ⇒ rien), puis
//      `publish` avec `scheduleTime` = mardi 15 déc. 20 h Paris ; avec 5 ventes : la raison, aucune case ;
//   L. 390 : aucun défilement horizontal ; aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData, fichesDePage } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const CAPT = path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7961;
const MAINTENANT = Date.parse('2026-12-09T09:00:00.000Z');       // un mercredi
const H = 3600000, JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const ATTENDU_PROG = '2026-12-15T19:00:00.000Z';                  // mardi 15 déc., 20 h à Paris
const ACCS = [{ id: 1, vinted_user_id: 'u1', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');

// Une vente passée (payée, partie) à une date donnée.
const VENTE = (i, quand) => ({ orderId: `07-90000-${String(10000 + i)}`, creationDate: iso(quand), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED',
  lineItems: [{ sku: '', title: `Article inventé ${i}`, quantity: 1, legacyItemId: String(120000000000 + i) }],
  pricingSummary: { total: { value: '40.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '36.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '4.00', currency: 'EUR' } });
// Une commande À POSTER, sa date limite lue chez eBay (ou aucune).
const APOSTER = (id, titre, shipBy) => ({ orderId: id, creationDate: iso(MAINTENANT - 20 * H), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED',
  fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO' }],
  lineItems: [{ sku: '', title: titre, quantity: 1, legacyItemId: '130000000001', ...(shipBy ? { lineItemFulfillmentInstructions: { shipByDate: iso(shipBy) } } : {}) }],
  pricingSummary: { total: { value: '55.00', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '50.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '5.00', currency: 'EUR' } });
// 24 ventes passées : 14 le mardi à 19 h UTC (20 h à Paris), 6 à 13 h UTC divers jours, 4 à 8 h UTC divers jours.
const MARDIS = [Date.parse('2026-12-01T19:12:00Z'), Date.parse('2026-11-24T19:40:00Z'), Date.parse('2026-11-17T19:05:00Z'), Date.parse('2026-11-10T19:55:00Z'), Date.parse('2026-11-03T19:30:00Z'), Date.parse('2026-10-27T19:20:00Z'), Date.parse('2026-12-08T19:10:00Z')];   // tous après le passage à l'heure d'hiver (25 oct.)
const VENTES = [];
for (let i = 0; i < 14; i++) VENTES.push(VENTE(i, MARDIS[i % 7] + (i >= 7 ? 3 * 60000 : 0)));
for (let i = 0; i < 6; i++) VENTES.push(VENTE(20 + i, Date.parse('2026-11-05T13:15:00Z') + i * JOUR * 3));
for (let i = 0; i < 4; i++) VENTES.push(VENTE(30 + i, Date.parse('2026-11-06T08:15:00Z') + i * JOUR * 5));
// Dans le désordre exprès : la plus proche doit sortir en tête.
const A_POSTER = [APOSTER('07-80000-00003', 'Lampe de bureau inventée', null), APOSTER('07-80000-00002', 'Veste inventée', MAINTENANT + 2 * JOUR + 5 * H), APOSTER('07-80000-00001', 'Montre inventée', MAINTENANT + 3 * H)];

// L'article à vendre (Vendre sur eBay) : sa fiche numéro + ses photos captées.
const NUMS = { '111': { numero: '401', title: 'Veste en laine bleue', photo: 'https://img.example/cover.jpg', numberedAt: MAINTENANT } };
const DETAILS = { '111': { description: 'Veste', photos: ['https://img.example/1.jpg', 'https://img.example/2.jpg', 'https://img.example/3.jpg'] } };
const LISTINGS = { id: 'harvest_u1_listings', data: { capturedAt: iso(MAINTENANT), payload: { items: [{ id: '111', is_closed: false, nPhotos: 3, status: 'Très bon état', price: { amount: '87.0', currency_code: 'EUR' } }] } } };

let rows = [], envois = [];
const remettre = (peu) => {
  const ventes = peu ? VENTES.slice(0, 2) : VENTES;   // peu : 2 + 3 à poster = 5 ventes
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_orders', data: { orders: [...A_POSTER, ...ventes], capturedAt: MAINTENANT } },
    { id: 'ebay_messages', data: { nonLus: 0, complet: true, capturedAt: MAINTENANT } },
    LISTINGS,
  ];
  envois = [];
};
let ko = 0, okc = 0;
const dit = (c, m, d) => { if (c) okc++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { dit(false, quoi, 'a levé : ' + String((e && e.message) || e).split('\n')[0].slice(0, 200)); return null; } };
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
async function ouvrir(b, vp, sombre) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, nums]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
    localStorage.setItem('vinted_annonce_numeros', JSON.stringify(nums)); localStorage.setItem('vinted_nums_physiques', JSON.stringify(['401']));
    localStorage.setItem('vrm_apparence', sombre ? 'sombre' : 'clair'); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1');
  } catch (_) {} }, [!!sombre, NUMS]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const brut = metaVersData(route.request().url());
    const u = decodeURIComponent(brut);
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    if (/id=eq\.vinted_item_details/.test(u)) return j(fichesDePage(brut, DETAILS));
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/\\_/g, '_').replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
    if (body.action === 'tableau') return j({ ok: true, capturedAt: MAINTENANT, argent: { ko: { raison: 'scope', erreur: 'x' } }, trafic: { ko: { raison: 'scope', erreur: 'x' } }, sante: { ko: { raison: 'scope', erreur: 'x' } }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] }, offres: { n: 0, auMoins: false }, messages: { n: 0, auMoins: false, lu: MAINTENANT } });
    // Les frais d'eBay par nom ; à une heure programmée, eBay ajoute `SchedulingFee` (inventé ici : 0 €).
    if (body.action === 'pubverify') return j({ ok: true, fees: 0.35, frais: { total: 0.35, parNom: body.scheduleTime ? { ListingFee: 0.35, SchedulingFee: 0 } : { ListingFee: 0.35 } }, avertissements: [] });
    if (body.action === 'publish') return j({ ok: true, itemId: '110000000001', url: 'https://www.ebay.fr/itm/110000000001', sku: 'VRM-401', compte: '', avertissements: [],
      ...(body.scheduleTime ? { demande: body.scheduleTime, debut: body.scheduleTime, fin: null, enLigneMaintenant: false, programme: body.scheduleTime } : {}) });
    if (body.action === 'pubinfo') return j({ ok: true, categorie: { categoryId: '57988', suggeree: { categoryId: '57988', categoryName: 'Manteaux, vestes' } },
      categories: [{ categoryId: '57988', categoryName: 'Manteaux, vestes' }],
      conditions: [{ id: '1000', label: 'Neuf' }, { id: '3000', label: "D'occasion" }],
      attributs: [{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: [] }, { nom: 'Couleur', requis: true, mode: 'FREE_TEXT', valeurs: [] }],
      attributsObligatoires: ['Marque', 'Couleur'] });
    return j({ ok: true });
  });
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  return { ctx, pg, errs };
}
const capt = async (pg, nom, plein) => { try { await pg.waitForTimeout(600); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-heure-delai-${nom}.png`), fullPage: !!plein }); } catch (_) {} };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
const horiz = (pg) => pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

async function tableau(b, vp, sombre, nom) {
  remettre(false);
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(`D/H tableau ${nom}`, async () => {
    await aller(pg, 'tab=plat_ebay&section=tableau');
    await attendre(pg, '[data-ebt-groupe="delai"]');
    await attendre(pg, '[data-ebt-groupe="heures"]');
    await pg.waitForTimeout(500);
    const d = await pg.$$eval('[data-ebt-groupe="delai"] [data-ebd-rang]', (l) => l.map((x) => ({ c: x.getAttribute('data-ebd-commande'), l: x.getAttribute('data-ebd-limite'), r: x.getAttribute('data-ebd-reste'), t: x.innerText.replace(/\s+/g, ' ') })));
    dit(d.map((x) => x.c).join(',') === '07-80000-00001,07-80000-00002,07-80000-00003', `D1 ${nom}. la plus proche d'abord, la commande sans date en dernier`, d.map((x) => x.c).join(','));
    dit(d[0] && /Reste 3 h 0 min/.test(d[0].t) && d[0].r === String(3 * H), `D2 ${nom}. « Reste 3 h 0 min » (date lue chez eBay)`, d[0] && d[0].t);
    dit(d[1] && /Reste 2 j 5 h/.test(d[1].t), `D3 ${nom}. « Reste 2 j 5 h »`, d[1] && d[1].t);
    dit(d[2] && d[2].l === 'pas-lue' && d[2].r === 'pas-su' && /—/.test(d[2].t) && /Date d.eBay pas lue/.test(d[2].t) && !/Reste/.test(d[2].t), `D4 ${nom}. sans date lue : « — » et « Date d'eBay pas lue », jamais une estimation`, d[2] && d[2].t);
    const h = await pg.$eval('[data-ebt-groupe="heures"]', (x) => ({ n: x.getAttribute('data-ebh-n'), assez: x.getAttribute('data-ebh-assez'), heure: x.getAttribute('data-ebh-heure'), jour: x.getAttribute('data-ebh-jour'), t: x.innerText.replace(/\s+/g, ' ') }));
    dit(h.n === '27' && h.assez === '1', `H1 ${nom}. 27 ventes comptées (24 passées + 3 à poster)`, JSON.stringify(h).slice(0, 200));
    dit(h.heure === '20' && /20 h – 21 h/.test(h.t) && /14 ventes/.test(h.t), `H2 ${nom}. meilleure heure 20 h – 21 h (Paris), 14 ventes`, h.t.slice(0, 200));
    dit(h.jour === '2' && /mardi/i.test(h.t), `H3 ${nom}. meilleur jour : mardi`, h.t.slice(0, 200));
    if (vp.width < 600) dit((await horiz(pg)) <= 0, `L1 ${nom}. aucun défilement horizontal`);
    await pg.$eval('[data-ebt-groupe="delai"]', (x) => x.scrollIntoView({ block: 'start' }));
    await capt(pg, `${nom}-tableau`);
    await pg.$eval('[data-ebt-groupe="heures"]', (x) => x.scrollIntoView({ block: 'start' }));
    await capt(pg, `${nom}-heures`);
  });
  await essaie(`V commandes ${nom}`, async () => {
    await aller(pg, 'tab=plat_ebay&section=ventes');
    await attendre(pg, '[data-vt-delai-ebay]');
    await pg.waitForTimeout(500);
    const v = await pg.$$eval('[data-vt-delai-ebay]', (l) => l.filter((x) => x.getBoundingClientRect().width > 0).map((x) => x.getAttribute('data-vt-delai-ebay') + ':' + x.textContent.trim()));
    dit(v.some((x) => x === `${3 * H}:Reste 3 h 0 min`) && v.some((x) => /:Reste 2 j 5 h$/.test(x)), `V1 ${nom}. Commandes : le compte à rebours sur les rangées eBay à poster`, v.join(' | '));
    dit(!v.some((x) => /^null:|—/.test(x)), `V2 ${nom}. une date pas lue n'affiche aucun compte à rebours`, v.join(' | '));
    await pg.$eval('[data-vt-delai-ebay]', (x) => x.scrollIntoView({ block: 'center' }));
    await capt(pg, `${nom}-commandes`);
    // La vente ouverte dit aussi le temps qui reste (« Délai d'envoi eBay »).
    const rang = pg.locator('[data-vn-rang]').filter({ has: pg.locator(`[data-vt-delai-ebay="${3 * H}"]`) }).filter({ visible: true }).first();
    await rang.click();
    const fiche = await pg.waitForSelector(`[data-vn-delai-ebay="${3 * H}"]`, { timeout: 10000 }).then((e) => e.innerText()).catch(() => '');
    dit(/Reste 3 h 0 min/.test(fiche), `V3 ${nom}. la vente ouverte : « Délai d'envoi eBay · Reste 3 h 0 min »`, fiche.replace(/\s+/g, ' '));
    await capt(pg, `${nom}-vente`);
  });
  dit(errs.length === 0, `L2 ${nom}. aucune erreur de page`, errs.slice(0, 1).join(''));
  await ctx.close();
}

async function peu(b) {
  remettre(true);
  const { ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false);
  await essaie('H peu', async () => {
    await aller(pg, 'tab=plat_ebay&section=tableau');
    await attendre(pg, '[data-ebt-groupe="heures"]');
    const h = await pg.$eval('[data-ebt-groupe="heures"]', (x) => ({ n: x.getAttribute('data-ebh-n'), assez: x.getAttribute('data-ebh-assez'), peu: !!x.querySelector('[data-ebh-peu]'), meilleure: !!x.querySelector('[data-ebh-meilleure]'), t: x.innerText.replace(/\s+/g, ' ') }));
    dit(h.n === '5' && h.assez === '0' && h.peu && !h.meilleure && /il en faut 20/.test(h.t), 'H4. 5 ventes : « il en faut 20 », aucune heure proposée', JSON.stringify(h));
    await pg.$eval('[data-ebt-groupe="heures"]', (x) => x.scrollIntoView({ block: 'center' }));
    await capt(pg, '390-clair-peu');
  });
  await essaie('P peu', async () => {
    await ouvrirFormulaire(pg);
    const rien = await pg.waitForSelector('[data-ebh-rien]', { timeout: 15000 }).then((e) => e.getAttribute('data-ebh-rien')).catch(() => null);
    dit(rien === 'peu' && (await pg.locator('[data-ebh-programmer]').count()) === 0, 'P5. Vendre sur eBay avec 5 ventes : la raison, aucune case « Programmer »', String(rien));
  });
  dit(errs.length === 0, 'L3. aucune erreur de page (peu de ventes)', errs.slice(0, 1).join(''));
  await ctx.close();
}

async function ouvrirFormulaire(pg) {
  // Depuis Annonces natif, l'écran eBay s'ouvre par « Tout l'écran eBay » (bouton du tableau à l'ordinateur,
  // « ⋯ › Avancé » au téléphone) — même chemin que ebay-annonces.cjs.
  await aller(pg, 'tab=annonces');
  await pg.waitForSelector('[data-eg-ecran]', { timeout: 25000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const vu = (q) => pg.locator(q).filter({ visible: true }).first();
  // (11 déc., v4) Au téléphone, « Tout l'écran eBay » est une rangée de la feuille du « ⋯ » de la barre du haut (maquette 04).
  if ((pg.viewportSize() || { width: 1512 }).width < 700 && !(await vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) {
    await vu('[data-v4-rond="menu"]').click({ timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(500);
  }
  if (!(await vu('[data-eg-ecran-site="ebay"]').isVisible().catch(() => false))) {
    await vu('[data-eg-actions]').click({ timeout: 15000 }).catch(() => {});
    await vu('[data-eg-avance]').click({ timeout: 5000 }).catch(() => {});
  }
  await vu('[data-eg-ecran-site="ebay"]').click({ timeout: 15000 }).catch(() => {});
  try { await attendre(pg, '[data-poster="ebay"]'); } catch (e) {
    await capt(pg, 'echec-formulaire');
    console.log('    (écran : ' + (await pg.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 400))) + ')');
    throw e;
  }
  await pg.waitForTimeout(800);
  await pg.click('[data-poster="ebay"]');
  await attendre(pg, 'text=N°401', 15000);
  await pg.click('text=N°401');
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => { const labs = [...document.querySelectorAll('label')];
    const set = (re, v) => { const l = labs.find((x) => re.test(x.textContent.trim())); const box = l && l.parentElement; const el = box && (box.querySelector('select') || box.querySelector('input')); if (!el) return; const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
    set(/^marque/i, 'Maison inventée'); set(/^couleur/i, 'Bleu'); set(/^état/i, '3000'); });
  await pg.waitForTimeout(400);
}

async function formulaire(b, vp, sombre, nom) {
  remettre(false);
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(`P formulaire ${nom}`, async () => {
    await ouvrirFormulaire(pg);
    const lab = await attendre(pg, '[data-ebh-programmer]', 15000);
    const etat = await lab.getAttribute('data-ebh-programmer'), quand = await lab.getAttribute('data-ebh-quand');
    const coche = await pg.$eval('[data-ebh-programmer] input', (x) => x.checked);
    dit(etat === '0' && !coche, `P1 ${nom}. « Programmer à la meilleure heure » est DÉCOCHÉE par défaut`);
    dit(quand === ATTENDU_PROG && /mar\.? 15 déc\.?, 20:00/i.test(await lab.innerText()) && /14 ventes à 20 h/.test(await lab.innerText()), `P2 ${nom}. l'heure proposée : mardi 15 déc. 20 h (Paris), « 14 ventes à 20 h »`, quand + ' · ' + (await lab.innerText()).replace(/\s+/g, ' '));
    await lab.scrollIntoViewIfNeeded();
    await capt(pg, `${nom}-programmer`);
    if (vp.width < 600) dit((await horiz(pg)) <= 0, `L4 ${nom}. formulaire : aucun défilement horizontal`);
    if (nom !== '1512-clair') return;
    // Cochée : vérification AVEC l'heure, puis SA confirmation ; « Annuler » n'envoie rien.
    await pg.click('[data-ebh-programmer] input');
    await pg.waitForTimeout(200);
    const nPub = () => envois.filter((x) => x.action === 'publish').length;
    const n0 = nPub();
    await pg.click('[data-publier-ebay="1"]'); await pg.click('[data-ebay-recap-publier="1"]', { timeout: 15000 });   // (11 déc.) par le récapitulatif
    const feuille = pg.locator('div[style*="z-index: 2000"]');
    await feuille.waitFor({ timeout: 8000 });
    const ft = (await feuille.innerText()).replace(/\s+/g, ' ');
    const verif = envois.filter((x) => x.action === 'pubverify').pop();
    dit(!!verif && verif.scheduleTime === ATTENDU_PROG, 'P3. cochée : la vérification à blanc part AVEC l\'heure (frais de CETTE heure)', verif && verif.scheduleTime);
    dit(/Programmer pour/.test(ft) && /0,35\s*€/.test(ft) && nPub() === n0, 'P4. SA confirmation dit l\'heure et les frais d\'eBay ; rien n\'est parti avant', ft.slice(0, 160));
    await capt(pg, `${nom}-confirmation`);
    await feuille.getByRole('button', { name: 'Annuler' }).click();
    await pg.waitForTimeout(500);
    dit(nPub() === n0, 'P6. « Annuler » : AUCUN publish');
    await pg.click('[data-publier-ebay="1"]'); await pg.click('[data-ebay-recap-publier="1"]', { timeout: 15000 });   // (11 déc.) par le récapitulatif
    await feuille.waitFor({ timeout: 8000 });
    await feuille.getByRole('button', { name: 'Oui, programmer' }).click();
    const prog = await pg.waitForSelector('[data-publie-programme]', { timeout: 10000 }).then((e) => e.innerText()).catch(() => '');
    const pub = envois.filter((x) => x.action === 'publish').pop();
    dit(!!pub && pub.scheduleTime === ATTENDU_PROG && typeof pub.uuid === 'string' && pub.fraisVus === 0.35, 'P7. publish part avec scheduleTime, son uuid et les frais vus', pub && JSON.stringify({ s: pub.scheduleTime, u: !!pub.uuid, f: pub.fraisVus }));
    dit(/Programmée pour/.test(prog), 'P8. après : « Programmée pour … »', prog.replace(/\s+/g, ' '));
    await capt(pg, `${nom}-programmee`);
  });
  dit(errs.length === 0, `L5 ${nom}. aucune erreur de page (formulaire)`, errs.slice(0, 1).join(''));
  await ctx.close();
}

async function sansCase(b) {
  // Publier SANS cocher : aucun scheduleTime ne part (le geste d'avant, intact).
  remettre(false);
  const { ctx, pg, errs } = await ouvrir(b, { width: 1512, height: 1000 }, false);
  await essaie('P sans case', async () => {
    await ouvrirFormulaire(pg);
    await attendre(pg, '[data-ebh-programmer]', 15000);
    await pg.click('[data-publier-ebay="1"]'); await pg.click('[data-ebay-recap-publier="1"]', { timeout: 15000 });   // (11 déc.) par le récapitulatif
    await pg.waitForTimeout(2000);
    const pub = envois.filter((x) => x.action === 'publish').pop();
    const verifs = envois.filter((x) => x.action === 'pubverify' && x.scheduleTime);
    dit(!!pub && !('scheduleTime' in pub) && verifs.length === 0 && (await pg.locator('[data-publie-programme]').count()) === 0, 'P9. case décochée : publish SANS scheduleTime, en ligne tout de suite', pub ? Object.keys(pub).join(',') : 'aucun publish');
  });
  dit(errs.length === 0, 'L6. aucune erreur de page (sans case)', errs.slice(0, 1).join(''));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  // BANC_SEUL=formulaire : seulement la partie « Vendre sur eBay » (pour la mettre au point).
  const seulForm = process.env.BANC_SEUL === 'formulaire';
  try {
    if (!seulForm) {
      await tableau(b, { width: 390, height: 844 }, false, '390-clair');
      await tableau(b, { width: 390, height: 844 }, true, '390-sombre');
      await tableau(b, { width: 1512, height: 1000 }, false, '1512-clair');
      await tableau(b, { width: 1512, height: 1000 }, true, '1512-sombre');
    }
    await peu(b);
    await formulaire(b, { width: 390, height: 844 }, false, '390-clair');
    await formulaire(b, { width: 390, height: 844 }, true, '390-sombre');
    await formulaire(b, { width: 1512, height: 1000 }, true, '1512-sombre');
    await formulaire(b, { width: 1512, height: 1000 }, false, '1512-clair');
    await sansCase(b);
  } finally { await b.close(); srv.close(); }
  console.log(`\n${okc} OK, ${ko} KO`);
  console.log(ko ? `${ko} contrôle(s) non conforme(s).` : 'Heures de vente comptées, délai d\'envoi lu chez eBay, programmation sur SON choix.');
  process.exit(ko ? 1 : 0);
})();
