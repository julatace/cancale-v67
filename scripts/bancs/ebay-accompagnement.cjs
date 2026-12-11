// Banc : L'ACCOMPAGNEMENT eBAY (9 déc., lot ebay-accompagnement). Rendu réel (dist/), FAUX eBay, données INVENTÉES (aucune réelle).
// 390 px tactile et 1512 px, clair ET sombre ; captures dans BANC_CAPTURES (sinon scripts/bancs/captures/ebay-accompagnement-*.png),
// à REGARDER (§6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/ebay-accompagnement.cjs
// On exige :
//   B. la première ouverture de l'onglet : 3 bulles, une à la fois ; un toucher passe, la dernière ferme ; l'écran est noté vu DANS
//      LA LIGNE SYNCHRONISÉE (`main`, clé vrm_ebay_accompagnement) ; rechargé : plus aucune bulle ; « Revoir l'aide » les rend ;
//      mouvement réduit : la bulle ne fait qu'un fondu ;
//   M. le mode simple par défaut : Commandes, Offres, Messages, Argent + « Publier un article », ni trafic ni santé ; « Expert » :
//      toutes les rubriques, trafic et santé ; rechargé : toujours expert ;
//   P. l'assistant : photos (envoyées chez eBay) → titre (catégories PROPOSÉES par eBay, SON toucher choisit) → état et détails →
//      prix → livraison → aperçu ; rien de vérifié ni publié avant SON toucher ; « Publier » ⇒ `pubverify`, la feuille dit les frais ;
//      « Oui, publier » ⇒ UN `publish` (`confirme: true`, uuid, livraison gérée, jamais gratuite) ; « En ligne sur eBay » ;
//   A. l'aperçu acheteur porte le titre, le prix, l'état et les détails de l'item envoyé (le même) ;
//   X. 390 : rien ne déborde, chaque cible de l'assistant ≥ 44 px, au plus un bouton plein hors feuille ; aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.VITESSE_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7963;
const MAINTENANT = Date.parse('2026-12-09T09:00:00.000Z');
const JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const eur = (v, c) => ({ value: String(v), currency: c || 'EUR' });
const CMD = (id, titre, sku, ful) => ({ orderId: id, creationDate: iso(MAINTENANT - 2 * JOUR), orderPaymentStatus: 'PAID', orderFulfillmentStatus: ful || 'NOT_STARTED', lineItems: [{ sku, title: titre, quantity: 1, legacyItemId: '110000000044' }], pricingSummary: { total: eur(98) }, totalMarketplaceFee: eur(12.6), totalDueSeller: eur(98) });
let IMAGES = [];   // fabriquées par le navigateur (une photo d'objet neutre, dessinée) : servies pour i.ebayimg.com

let rows = [], envois = [], ecritures = [];
const remettre = () => {
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'atelier_martin', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { items: [{ itemId: '110000000001', title: 'Lampe de bureau laiton', price: '65.0', sku: 'VRM-12', observateurs: 4 }, { itemId: '110000000002', title: 'Sac cabas en toile', price: '35.0', sku: '', observateurs: 2 }], capturedAt: MAINTENANT } },
    { id: 'ebay_orders', data: { orders: [CMD('07-11111-22222', 'Lampe de bureau laiton', 'VRM-12'), CMD('07-33333-44444', 'Sac cabas en toile', 'VRM-13', 'FULFILLED')], capturedAt: MAINTENANT } },
    { id: 'ebay_messages', data: { nonLus: 2, complet: true, capturedAt: MAINTENANT } },
  ];
  envois = []; ecritures = [];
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

// Trois photos d'objets NEUTRES, dessinées par le navigateur (aucune photo réelle, aucune marque).
async function fabriquerImages(b) {
  const ctx = await b.newContext({ viewport: { width: 800, height: 800 } });
  const pg = await ctx.newPage();
  const dessins = [
    ['#E9E4DC', '#CFC6B8', '<ellipse cx="400" cy="640" rx="230" ry="26" fill="#000" opacity=".10"/><path d="M250 330h300l-28 300H278z" fill="#2F4A3A"/><path d="M310 330c0-90 40-140 90-140s90 50 90 140" fill="none" stroke="#2F4A3A" stroke-width="22" stroke-linecap="round"/><path d="M250 330h300" stroke="#1F3328" stroke-width="10"/><rect x="360" y="420" width="80" height="54" rx="6" fill="#E9E4DC" opacity=".85"/>'],
    ['#DCE3EA', '#BCC7D3', '<ellipse cx="400" cy="650" rx="200" ry="24" fill="#000" opacity=".10"/><rect x="300" y="300" width="200" height="330" rx="26" fill="#C9A86A"/><path d="M300 360h200M300 560h200" stroke="#A8884E" stroke-width="8"/><circle cx="400" cy="250" r="70" fill="#F4F1EA"/><path d="M400 180v-40" stroke="#C9A86A" stroke-width="12" stroke-linecap="round"/>'],
    ['#EFE7E1', '#D9CBC0', '<ellipse cx="400" cy="640" rx="210" ry="24" fill="#000" opacity=".10"/><path d="M270 300h220v280a40 40 0 0 1-40 40H310a40 40 0 0 1-40-40z" fill="#F7F4EF" stroke="#C8B9AA" stroke-width="6"/><path d="M490 360c70 0 80 120 0 130" fill="none" stroke="#C8B9AA" stroke-width="22"/><path d="M300 340h160" stroke="#B5523B" stroke-width="16" stroke-linecap="round"/>'],
  ];
  const out = [];
  for (const [a, c, svg] of dessins) {
    await pg.setContent(`<html><body style="margin:0"><svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800"><defs><radialGradient id="g" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${c}"/></radialGradient></defs><rect width="800" height="800" fill="url(#g)"/>${svg}</svg></body></html>`);
    out.push(await pg.screenshot({ type: 'png' }));
  }
  await ctx.close();
  return out;
}

async function ouvrir(b, vp, sombre, opts = {}) {
  const ctx = await b.newContext({ viewport: vp, locale: 'fr-FR', timezoneId: 'Europe/Paris', deviceScaleFactor: vp.width < 600 ? 2 : 1, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}), ...(opts.reduit ? { reducedMotion: 'reduce' } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.setFixedTime(new Date(MAINTENANT));
  await pg.addInitScript(([sombre, accomp]) => { try {
    if (!localStorage.getItem('__banc_init')) {
      localStorage.setItem('__banc_init', '1');
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
      localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_bascule_mineral_v1', '1');
      if (accomp) localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify(accomp));
    }
  } catch (_) {} }, [!!sombre, opts.accomp || null]);
  let n = 0;
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: IMAGES[(n++) % IMAGES.length] }) : r.abort()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (req.method() !== 'GET') { ecritures.push({ url: u, corps: req.postData() || '' }); return j([]); }
    if (/select=owner/.test(u)) return j([]);   // base cloisonnée : les réglages synchronisés partent au nuage
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: iso(MAINTENANT), cap: r.data && r.data.capturedAt });
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(rows.filter((r) => r.id === eq[1]).map(forme));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(rows.filter((r) => ids.includes(r.id)).map(forme)); }
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(rows.filter((r) => re.test(r.id)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  let photo = 0;
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'atelier_martin', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr' } }] });
    if (body.action === 'tableau') return j({ ok: true, capturedAt: MAINTENANT, argent: { solde: { dispo: { v: 85.4, c: 'EUR' }, enCours: { v: 0, c: 'EUR' }, retenu: { v: 0, c: 'EUR' }, total: { v: 85.4, c: 'EUR' } }, versements: [] },
      trafic: { debut: iso(MAINTENANT - 30 * JOUR), fin: iso(MAINTENANT - JOUR), annonces: [], invisibles: { invisibles: [], sansChiffres: [] } },
      sante: { niveau: null, aCorriger: [], conformite: [] }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] },
      offres: { n: 1, auMoins: false }, messages: { n: 2, auMoins: false, lu: MAINTENANT } });
    if (body.action === 'photo') { photo++; return j({ ok: true, url: `https://i.ebayimg.com/images/g/banc${photo}/s-l1600.jpg` }); }
    if (body.action === 'pubinfo' && !body.categoryId) return j({ ok: true, categorie: { suggeree: { categoryId: '11450', categoryName: 'Sacs et sacoches' }, categoryId: '11450' }, categories: [{ categoryId: '11450', categoryName: 'Sacs et sacoches' }, { categoryId: '169291', categoryName: 'Sacs à main et sacs cabas' }, { categoryId: '20625', categoryName: 'Rangement, maison' }], conditions: [], attributs: [] });
    if (body.action === 'pubinfo') return j({ ok: true, categorie: { categoryId: body.categoryId }, categories: [], conditions: [{ id: '1000', label: 'Neuf avec étiquettes' }, { id: '3000', label: 'Occasion' }],
      attributs: [{ nom: 'Marque', requis: true, mode: 'FREE_TEXT', valeurs: [] }, { nom: 'Couleur', requis: true, mode: 'SELECTION_ONLY', valeurs: ['Vert', 'Beige', 'Noir'] }] });
    if (body.action === 'pubverify') return j({ ok: true, fees: 0.35, frais: { total: 0.35 }, avertissements: [] });
    if (body.action === 'publish') return j({ ok: true, itemId: '110000000099', url: 'https://www.ebay.fr/itm/110000000099', sku: null, compte: 'atelier_martin' });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const capt = async (pg, nom, plein = true) => { try { await pg.waitForTimeout(500); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-accompagnement-${nom}.png`), fullPage: plein }); } catch (_) {} };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
const touche = async (pg, sel) => { const el = await pg.waitForSelector(sel, { timeout: 15000 }); await el.scrollIntoViewIfNeeded(); await el.click(); };
// (10 déc., revue) « Affichage » et « Revoir l'aide » sont dans la feuille du « ⋯ » (tête au téléphone, à côté du titre à l'ordinateur).
const feuille = async (pg) => { if (await pg.$('[data-ebe-feuille]')) return; const o = await pg.$('[data-ebe-plus-ordi]'); if (o && await o.isVisible()) await o.click(); else await touche(pg, '[data-v4-rond="menu"]'); await pg.waitForSelector('[data-ebe-feuille]', { timeout: 10000 }); };
const choisirMode = async (pg, m) => { await feuille(pg); await touche(pg, `[data-ebe-mode-choix="${m}"]`); await pg.waitForSelector(`[data-ebe-mode-actif="${m}"]`, { timeout: 10000 }); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); };
const fermerBulles = async (pg) => { for (let k = 0; k < 4; k++) { const v = await pg.$('[data-eba-bulles]'); if (!v) return; await pg.click('[data-eba-bulle-ok]'); await pg.waitForTimeout(150); } };
const mesures = (pg) => pg.evaluate(() => {
  const visible = (x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(x).visibility !== 'hidden'; };
  const zone = document.querySelector('[data-eba-assistant]');
  const petites = zone ? [...zone.querySelectorAll('button, [role="radio"], label.eba-photo-ajout, input, select, textarea')].filter(visible).filter((x) => !x.closest('.n-feuille')).map((x) => { const r = x.getBoundingClientRect(); return [x.getAttribute('data-eba-continuer') || x.className || x.tagName, Math.round(r.width), Math.round(r.height)]; }).filter(([, w, h]) => h < 43.5 || w < 43.5) : [];
  return {
    horiz: document.documentElement.scrollWidth - window.innerWidth,
    pleins: [...document.querySelectorAll('.n-v4-plein, .sb-btn-plein')].filter((x) => visible(x) && !x.closest('.n-feuille, [role="dialog"]')).length,
    petites,
  };
});
// (10 déc. soir) La pile « Plus » (et « Publier un article ») vit dans la feuille du « ⋯ » : on l'ouvre, on lit, on la ferme.
const rubriques = async (pg) => { await feuille(pg); const r = await pg.$$eval('[data-ebe-feuille] [data-ebe-rubrique]', (l) => l.map((x) => x.getAttribute('data-ebe-rubrique'))); const pub = !!(await pg.$('[data-ebe-feuille] [data-ebe-publier]')); await pg.keyboard.press('Escape'); await pg.waitForTimeout(400); r.publier = pub; return r; };
const accompagnementEcrit = () => ecritures.map((e) => e.corps).filter((c) => /vrm_ebay_accompagnement/.test(c));

async function parcours(b, vp, sombre, nom) {
  remettre();
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  const tel = vp.width < 600;
  await essaie(nom + ' B', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-espace-ebay="jour"] [data-ebe-tuiles]');
    await attendre(pg, '[data-eba-bulles="3"]');
    await pg.waitForTimeout(450);
    await capt(pg, nom + '-bulle-1', false);
    const vus = [];
    for (let k = 0; k < 3; k++) { vus.push(await pg.$eval('[data-eba-bulle]', (x) => x.getAttribute('data-eba-bulle'))); if (k === 1) await capt(pg, nom + '-bulle-2', false); await pg.click(k === 0 ? '.eba-voile' : '[data-eba-bulle-ok]', k === 0 ? { position: { x: 8, y: 8 } } : {}); await pg.waitForTimeout(250); }
    dit(vus.join() === 'eba.aide.jour.1,eba.aide.jour.2,eba.aide.jour.3', `B1 ${nom} : trois bulles, une à la fois (un toucher n'importe où passe)`, vus.join());
    dit(!(await pg.$('[data-eba-bulles]')), `B2 ${nom} : la dernière fermée, plus rien`);
    await pg.waitForTimeout(1500);
    const w = accompagnementEcrit();
    dit(w.length >= 1 && /"jour":true/.test(w[w.length - 1].replace(/\\"/g, '"')), `B3 ${nom} : noté vu dans la ligne SYNCHRONISÉE (main)`, w.slice(-1)[0] && w.slice(-1)[0].slice(0, 160));
    const rub = await rubriques(pg);
    // (10 déc., Julien : « un onglet eBay dédié ») Les quatre PARTIES (Annonces · Ventes · Messages · Chiffres) portent commandes,
    // offres, messages et argent dans les DEUX modes ; « Plus » ne les redit pas. Simple : « Publier un article » et rien d'autre.
    const parts = await pg.$$eval('[data-ebe-partie-choix]', (l) => l.map((x) => x.getAttribute('data-ebe-partie-choix')).join());
    dit(parts === 'annonces,ventes,echanges,chiffres' && !rub.length && rub.publier && !(await pg.$('[data-ebe-rubrique]')), `M1 ${nom} : mode simple — les quatre parties, et « Publier un article »`, parts + ' | ' + rub.join());
    dit(!rub.includes('trafic') && !rub.includes('sante') && !!(await pg.$('[data-ebe-partie-choix="chiffres"]')), `M2 ${nom} : ni trafic ni santé en simple, l'argent reste (Chiffres)`);
    if (tel) { const m = await mesures(pg); dit(m.horiz <= 0 && m.pleins <= 1, `X1 ${nom} : tableau du jour, rien ne déborde, au plus un plein`, JSON.stringify(m)); }
    await capt(pg, nom + '-simple');
    await choisirMode(pg, 'expert');
    const rub2 = await rubriques(pg);
    // (10 déc., onglet eBay v4 — banc espace-ebay J3) expert = LA liste de l'onglet ; offres et messages sont des cases, santé,
    // trafic et promotion des liens des écrans eBay (jamais une seconde liste « Plus »).
    // (10 déc.) expert = « Plus » ajoute Acheteurs, Automatismes, Santé, Trafic, Promotion (ce que les parties ne portent pas).
    dit(rub2.join() === 'acheteurs,auto,analyse,sante,trafic,promo' && !(await pg.$('[data-ebe-rubriques="plus"]')), `M3 ${nom} : expert — « Plus » porte ce que les parties n'ont pas`, rub2.join());
    await capt(pg, nom + '-expert');
    await pg.waitForTimeout(1200);
    await pg.reload({ waitUntil: 'domcontentloaded' });
    await attendre(pg, '[data-espace-ebay="jour"] [data-ebe-tuiles]');
    await pg.waitForTimeout(1600);
    dit((await pg.$eval('[data-ebe-mode-actif]', (x) => x.getAttribute('data-ebe-mode-actif'))) === 'expert' && !(await pg.$('[data-eba-bulles]')), `M4/B4 ${nom} : rechargé — toujours expert, aucune bulle revue`);
    await feuille(pg); await touche(pg, '[data-ebe-revoir]');
    await attendre(pg, '[data-eba-bulles="3"]');
    dit(true, `B5 ${nom} : « Revoir l'aide » rend les bulles`);
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(300);
    dit(!(await pg.$('[data-eba-bulles]')), `B6 ${nom} : Échap les ferme`);
    await choisirMode(pg, 'simple');
  });

  await essaie(nom + ' P', async () => {
    const avant = envois.length;
    await feuille(pg); await touche(pg, '[data-ebe-feuille] [data-ebe-publier]');
    await attendre(pg, '[data-eba-assistant="photos"]');
    await attendre(pg, '[data-eba-bulles="2"]');
    await pg.waitForTimeout(400);
    await capt(pg, nom + '-assistant-bulle', false);
    await fermerBulles(pg);
    dit(!!(await pg.$('[data-eba-astuce="photos"]')) && (await pg.$eval('[data-eba-continuer="photos"]', (x) => x.disabled)), `P1 ${nom} : étape 1, son astuce ; « Continuer » attend une photo`);
    const input = await pg.$('[data-eba-ajout] input[type="file"]');
    await input.setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: IMAGES[0] }, { name: 'b.png', mimeType: 'image/png', buffer: IMAGES[1] }, { name: 'c.png', mimeType: 'image/png', buffer: IMAGES[2] }]);
    await attendre(pg, '[data-eba-photos="3"]');
    await pg.waitForTimeout(300);
    if (tel) { const m = await mesures(pg); dit(m.horiz <= 0 && m.pleins <= 1 && !m.petites.length, `X2 ${nom} : photos — rien ne déborde, un plein, cibles ≥ 44`, JSON.stringify(m)); }
    await capt(pg, nom + '-etape-photos');
    await touche(pg, '[data-eba-continuer="photos"]');
    await attendre(pg, '[data-eba-champ="titre"] input');
    await pg.fill('[data-eba-champ="titre"] input', 'Sac cabas en toile vert, anses cuir');
    await attendre(pg, '[data-eba-cats="3"]');
    dit(!(await pg.$('[data-eba-cat] [aria-checked="true"], [data-eba-cat][aria-checked="true"]')) && (await pg.$eval('[data-eba-continuer="titre"]', (x) => x.disabled)), `P2 ${nom} : catégories proposées par eBay, AUCUNE choisie d'office`);
    await touche(pg, '[data-eba-cat="169291"]');
    await pg.waitForTimeout(400);
    await capt(pg, nom + '-etape-titre');
    await touche(pg, '[data-eba-continuer="titre"]');
    await attendre(pg, '[data-eba-details="2"]');
    await touche(pg, '[data-eba-etat="3000"]');
    await pg.fill('[data-eba-detail="Marque"] input', 'Atelier Martin');
    await pg.selectOption('[data-eba-detail="Couleur"] select', 'Vert');
    await pg.fill('[data-eba-champ="description"] textarea', 'Toile épaisse, anses en cuir, une petite marque au fond.');
    await capt(pg, nom + '-etape-etat');
    await touche(pg, '[data-eba-continuer="etat"]');
    await attendre(pg, '[data-eba-champ="prix"] input');
    await pg.fill('[data-eba-champ="prix"] input', '1.250');
    dit(!!(await pg.$('[data-eba-prix-illisible]')) && (await pg.$eval('[data-eba-continuer="prix"]', (x) => x.disabled)), `P3 ${nom} : un prix illisible ne passe pas`);
    await pg.fill('[data-eba-champ="prix"] input', '34,50');
    await capt(pg, nom + '-etape-prix');
    await touche(pg, '[data-eba-continuer="prix"]');
    await attendre(pg, '[data-eba-colis]');
    await touche(pg, '[data-eba-colis-choix="petit"]');
    await capt(pg, nom + '-etape-livraison');
    await touche(pg, '[data-eba-continuer="livraison"]');
    await attendre(pg, '[data-eba-apercu]');
    const ap = await pg.$eval('[data-eba-apercu]', (x) => [x.getAttribute('data-titre'), x.getAttribute('data-prix'), x.getAttribute('data-etat'), x.getAttribute('data-photos'), x.querySelector('[data-eba-ap-carac]') && x.querySelector('[data-eba-ap-carac]').getAttribute('data-eba-ap-carac')]);
    dit(ap.join('|') === 'Sac cabas en toile vert, anses cuir|34.5|3000|3|2', `A1 ${nom} : l'aperçu acheteur — titre, prix, état, 3 photos, 2 détails`, ap.join('|'));
    const tot = envois.slice(avant);
    dit(!tot.some((x) => x.action === 'publish' || x.action === 'pubverify'), `P4 ${nom} : rien de vérifié ni publié avant SON toucher`, tot.map((x) => x.action).join(','));
    if (tel) { const m = await mesures(pg); dit(m.horiz <= 0 && m.pleins <= 1 && !m.petites.length, `X3 ${nom} : aperçu — rien ne déborde, un plein, cibles ≥ 44`, JSON.stringify(m)); }
    await capt(pg, nom + '-apercu');
    await touche(pg, '[data-eba-publier]');
    await attendre(pg, '[data-eba-frais]');
    await pg.waitForTimeout(450);
    dit((await pg.$eval('[data-eba-frais]', (x) => x.getAttribute('data-eba-frais'))) === '0.35' && !envois.slice(avant).some((x) => x.action === 'publish'), `P5 ${nom} : eBay vérifie à blanc, la feuille dit les frais (0,35 €) ; rien publié encore`);
    await capt(pg, nom + '-confirmation', false);
    await touche(pg, '[data-eba-oui]');
    await attendre(pg, '[data-eba-reussi]');
    const pubs = envois.slice(avant).filter((x) => x.action === 'publish');
    const it = pubs[0] && pubs[0].item || {};
    dit(pubs.length === 1 && pubs[0].confirme === true && /^[0-9A-F]{32}$/.test(String(pubs[0].uuid || '')) && it.ebayGere === true && !('freeShipping' in it) && it.price === '34.50' && it.categoryId === '169291' && it.conditionId === '3000' && it.aspects.Marque === 'Atelier Martin' && it.parametres && it.parametres.colis && it.parametres.colis.poids === 500,
      `P6 ${nom} : UN publish, confirmé, uuid, livraison gérée, l'item de l'aperçu`, JSON.stringify(pubs.map((x) => ({ ...x, item: { ...x.item, photos: (x.item.photos || []).length } }))));
    await pg.waitForTimeout(900);
    await capt(pg, nom + '-publiee');
  });
  dit(!errs.length, `X4 ${nom} : aucune erreur de page`, errs.join(' | '));
  await ctx.close();
}

async function mouvementReduit(b) {
  remettre();
  const { ctx, pg, errs } = await ouvrir(b, { width: 390, height: 844 }, false, { reduit: true });
  await essaie('R', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-eba-bulles="3"]');
    const an = await pg.$eval('.eba-bulle', (x) => getComputedStyle(x).animationName);
    dit(an === 'eba-fondu', 'R1 mouvement réduit : la bulle ne fait qu’un fondu', an);
  });
  dit(!errs.length, 'R2 aucune erreur de page', errs.join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    IMAGES = await fabriquerImages(b);
    const quoi = (process.env.SCENARIOS || '390-clair,390-sombre,1512-clair,1512-sombre,reduit').split(',');
    if (quoi.includes('390-clair')) await parcours(b, { width: 390, height: 844 }, false, '390-clair');
    if (quoi.includes('390-sombre')) await parcours(b, { width: 390, height: 844 }, true, '390-sombre');
    if (quoi.includes('1512-clair')) await parcours(b, { width: 1512, height: 982 }, false, '1512-clair');
    if (quoi.includes('1512-sombre')) await parcours(b, { width: 1512, height: 982 }, true, '1512-sombre');
    if (quoi.includes('reduit')) await mouvementReduit(b);
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'}  ebay-accompagnement : ${okc} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
