// Banc : « PREMIER ARTICLE » eBAY — SON PRIX MINI À CÔTÉ DU N° (24 déc., lot ebay-finitions3, point 28). Repris du banc
// ebay-accompagnement (même faux eBay, même base). On exige : le champ « Prix mini » (facultatif, en euros) à l'étape prix ;
// au-dessus du prix ⇒ l'étape le dit et « Continuer » attend ; la confirmation le montre ; « Oui, publier » ⇒ le prix mini part
// dans la ligne `vrm_reglages_auto` (`vrm_prix_mini.parNum[N°]`) AVANT le `publish` ; l'écran « En ligne » le dit.
// Base : Banc L'ACCOMPAGNEMENT eBAY (9 déc., lot ebay-accompagnement). Rendu réel (dist/), FAUX eBay, données INVENTÉES (aucune réelle).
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

let rows = [], envois = [], ecritures = [], SEQ = 0;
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
    // (24 déc.) la ligne du prix mini répond « écrite » (Prefer: return=representation), comme PostgREST.
    if (req.method() !== 'GET') { ecritures.push({ url: u, corps: req.postData() || '', seq: ++SEQ }); return j(/vrm_reglages_auto/.test(u + (req.postData() || '')) ? [{ id: 'vrm_reglages_auto' }] : []); }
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
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (24 déc.) eBay fermé aux clients : le banc est le propriétaire
  let photo = 0;
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body); body.__seq = ++SEQ;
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
const capt = async (pg, nom, plein = true) => { try { await pg.waitForTimeout(500); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-premier-mini-${nom}.png`), fullPage: plein }); } catch (_) {} };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t }).catch(async (e) => { try { await pg.screenshot({ path: path.join(CAPT, 'ebay-premier-mini-echec.png') }); } catch (_) {} throw new Error('attendu ' + sel + ' : ' + String(e.message).split('\n')[0]); });
const touche = async (pg, sel) => { if (!/data-eba-bulle/.test(sel)) await fermerBulles(pg); const el = await pg.waitForSelector(sel, { timeout: 15000 }).catch(async (e) => { try { await pg.screenshot({ path: path.join(CAPT, 'ebay-premier-mini-echec.png') }); } catch (_) {} throw new Error('touche ' + sel); }); await el.scrollIntoViewIfNeeded(); await el.click({ timeout: 6000 }).catch(async () => { await fermerBulles(pg); await pg.waitForTimeout(300); return el.click({ timeout: 6000 }).catch(() => el.evaluate((x) => x.click())); /* l'île « Envoi en cours » du banc peut couvrir la rangée */ }).catch(async () => { try { await pg.screenshot({ path: path.join(CAPT, 'ebay-premier-mini-echec.png') }); } catch (_) {} throw new Error('clic ' + sel); }); };
// (10 déc., revue) « Affichage » et « Revoir l'aide » sont dans la feuille du « ⋯ » (tête au téléphone, à côté du titre à l'ordinateur).
const feuille = async (pg) => { if (await pg.$('[data-ebe-feuille]')) return; const o = await pg.$('[data-ebe-plus-ordi]'); if (o && await o.isVisible()) await o.click(); else if (await pg.$('[data-ebe-reglages]')) await touche(pg, '[data-ebe-reglages]'); else await touche(pg, '[data-v4-rond="menu"]'); await pg.waitForSelector('[data-ebe-feuille]', { timeout: 10000 }); };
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
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre, { accomp: { v: 1, jour: true, publier: true, mode: 'simple' } });
  const tel = vp.width < 600;
  await essaie(nom + ' P', async () => {
    await aller(pg, 'tab=ebay');
    await attendre(pg, '[data-espace-ebay]');
    await pg.waitForSelector('[data-eba-bulles]', { timeout: 6000 }).catch(() => {}); await pg.waitForTimeout(400); await fermerBulles(pg);
    // « Pas à pas » (l'assistant « Premier article ») vit dans la feuille du « ⋯ » (les boutons pleins ouvrent le formulaire complet).
    await feuille(pg); await touche(pg, '[data-ebe-feuille] [data-ebe-publier]');
    await attendre(pg, '[data-eba-assistant="photos"]');
    await pg.waitForTimeout(400); await fermerBulles(pg);
    const input = await pg.$('[data-eba-ajout] input[type="file"]');
    await input.setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: IMAGES[0] }, { name: 'b.png', mimeType: 'image/png', buffer: IMAGES[1] }]);
    await attendre(pg, '[data-eba-photos="2"]');
    await touche(pg, '[data-eba-continuer="photos"]');
    await attendre(pg, '[data-eba-champ="titre"] input');
    await pg.fill('[data-eba-champ="titre"] input', 'Sac cabas en toile vert, anses cuir');
    await attendre(pg, '[data-eba-cats="3"]');
    await touche(pg, '[data-eba-cat="169291"]');
    await touche(pg, '[data-eba-continuer="titre"]');
    await attendre(pg, '[data-eba-details="2"]');
    await touche(pg, '[data-eba-etat="3000"]');
    await pg.fill('[data-eba-detail="Marque"] input', 'Atelier Martin');
    await pg.selectOption('[data-eba-detail="Couleur"] select', 'Vert');
    await pg.fill('[data-eba-champ="description"] textarea', 'Toile épaisse, anses en cuir.');
    await touche(pg, '[data-eba-continuer="etat"]');
    await attendre(pg, '[data-eba-champ="prix"] input');
    await pg.fill('[data-eba-champ="prix"] input', '34,50');
    dit(!!(await pg.$('[data-eba-champ="mini"] input')), `P1 ${nom} : le champ « Prix mini » (facultatif) à l'étape prix`);
    await pg.fill('[data-eba-champ="mini"] input', '40');
    await pg.waitForTimeout(200);
    dit((await pg.$eval('[data-eba-continuer="prix"]', (x) => x.disabled)) && (await pg.$eval('[data-eba-manque]', (x) => x.getAttribute('data-eba-manque'))) === 'ebf3.manque.miniHaut', `P2 ${nom} : 40 au-dessus de 34,50 ⇒ dit, « Continuer » attend`);
    await capt(pg, nom + '-mini-haut');
    await pg.fill('[data-eba-champ="mini"] input', '28');
    await pg.waitForTimeout(200);
    dit(!(await pg.$eval('[data-eba-continuer="prix"]', (x) => x.disabled)) && (await pg.$eval('[data-eba-champ="mini"] input', (x) => x.getAttribute('data-eba-mini'))) === 'ok', `P3 ${nom} : 28 ⇒ lu, on continue`);
    if (tel) { const m = await mesures(pg); dit(m.horiz <= 0 && m.pleins <= 1 && !m.petites.length, `X1 ${nom} : étape prix — rien ne déborde, un plein, cibles ≥ 44`, JSON.stringify(m)); }
    await capt(pg, nom + '-mini');
    await touche(pg, '[data-eba-continuer="prix"]');
    await attendre(pg, '[data-eba-colis]');
    await touche(pg, '[data-eba-continuer="livraison"]');
    await attendre(pg, '[data-eba-apercu]');
    await touche(pg, '[data-eba-publier]');
    await attendre(pg, '[data-eba-frais]');
    await pg.waitForTimeout(400);
    dit((await pg.$eval('[data-eba-conf-mini]', (x) => x.getAttribute('data-eba-conf-mini')).catch(() => '')) === '2800', `P4 ${nom} : la confirmation montre le prix mini (28 €)`);
    await capt(pg, nom + '-confirmation', false);
    const e0 = ecritures.length, a0 = envois.length;
    await touche(pg, '[data-eba-oui]');
    await pg.waitForSelector('[data-eba-reussi], [data-eba-issue]', { timeout: 20000 });
    await pg.waitForTimeout(800);
    const w = ecritures.slice(e0).filter((x) => /vrm_reglages_auto/.test(x.url + x.corps));
    const corps = w.map((x) => x.corps).join(' ');
    const num = (/"parNum":\{"([^"]+)":\{"min":28/.exec(corps) || [])[1] || '';
    const pub = envois.slice(a0).find((x) => x.action === 'publish');
    dit(!!num && pub && pub.item && String(pub.item.numero) === num, `P5 ${nom} : « Oui, publier » ⇒ le prix mini (28) rangé À CÔTÉ DU N°${num || '?'} (ligne vrm_reglages_auto), l'annonce part avec ce N°`, corps.slice(0, 200) + ' | ' + JSON.stringify(pub && pub.item && pub.item.numero));
    const ecr = ecritures.slice(e0).filter((x) => /vrm_reglages_auto/.test(x.url + x.corps) && /vrm_prix_mini/.test(x.corps)).map((x) => x.seq);
    dit(ecr.length >= 1 && pub && Math.max(...ecr) < pub.__seq, `P6 ${nom} : le prix mini est écrit AVANT le \`publish\` (ordre des requêtes)`, JSON.stringify({ ecr, pub: pub && pub.__seq }));
    const iss = await pg.$eval('[data-eba-mini-issue]', (x) => x.getAttribute('data-eba-mini-issue')).catch(() => '');
    dit(iss === 'pose', `P7 ${nom} : l'écran « En ligne » dit que le prix mini est posé`, iss || (await pg.$eval('[data-eba-issue]', (x) => x.textContent).catch(() => '')));
    await capt(pg, nom + '-publiee');
  });
  dit(!errs.length, `X2 ${nom} : aucune erreur de page`, errs.join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    IMAGES = await fabriquerImages(b);
    const quoi = (process.env.SCENARIOS || '390-clair,1512-sombre').split(',');
    if (quoi.includes('390-clair')) await parcours(b, { width: 390, height: 844 }, false, '390-clair');
    if (quoi.includes('390-sombre')) await parcours(b, { width: 390, height: 844 }, true, '390-sombre');
    if (quoi.includes('1512-clair')) await parcours(b, { width: 1512, height: 982 }, false, '1512-clair');
    if (quoi.includes('1512-sombre')) await parcours(b, { width: 1512, height: 982 }, true, '1512-sombre');
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? 'KO' : 'OK'}  ebay-premier-mini : ${okc} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
