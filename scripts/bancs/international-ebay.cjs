process.env.BANC_PROPRIETAIRE = process.env.BANC_PROPRIETAIRE || '1';   // eBay est fermé aux clients (« Bientôt », 22 déc.) : le banc juge l'écran tel que le propriétaire le voit
// Banc : UN VENDEUR BRITANNIQUE SUR eBay.co.uk (23 déc. 2026, lot international-ebay-23dec), RENDU.
// Rendu réel (dist/), FAUX eBay, données INVENTÉES (l'infrastructure d'ebay-argent-vente.cjs). 390 px tactile et 1512 px, clair et
// sombre ; captures dans BANC_CAPTURES (sinon scripts/bancs/captures/, ignoré par git) — à REGARDER (§6.2).
//   NODE_OPTIONS="--require=./scripts/bancs/_porte-banc.cjs --require=./scripts/bancs/_garde-reseau.cjs" BANC_PORT=… node scripts/bancs/international-ebay.cjs
// Le vendeur a CHOISI le Royaume-Uni (`vrm_pays`), son compte eBay est sur eBay.co.uk (GBP). On exige :
//   G. eBay → Chiffres → Par commande : la vente en livres COMPTÉE en livres (reçu 85,40 £ aux data-*, « £ » écrit, aucun « € »
//      dans le reçu) ; la commande en euros sur ce compte À PART et nommée (jamais convertie) ;
//   D. Argent → Déclarer : « Cette année » — le reçu eBay en GBP (data-fisc-recu="GBP"), la trading allowance (1 000 £, année
//      fiscale 6 avril → 5 avril) avec son lien gov.uk, « au moins » jamais « en dessous », « VRM n'est pas un conseiller
//      fiscal » ; aucune carte URSSAF ;
//   M. rien ne déborde ; aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.VITESSE_DIST || path.join(__dirname, '..', '..', 'dist');
const CAPT = process.env.BANC_CAPTURES || path.join(__dirname, 'captures');   // ⚠️ dossier ignoré par git
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7967;
const MAINTENANT = Date.parse('2026-12-09T09:00:00.000Z');
const PAYS_GB = { pays: 'GB', at: '2026-12-01T10:00:00.000Z', source: 'parametres' };
const JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const eur = (v, c) => ({ value: String(v), currency: c || 'EUR' });
// (10 déc.) Des PHOTOS d'articles INVENTÉES (dessinées ici, aucune vraie photo) : une chaussure de profil sur un fond studio, une
// couleur par article — les vignettes de l'écran ne sont plus des silhouettes vides sur les captures.
const PHOTOS = { p1: ['#E9E7E3', '#F7F7F5', '#C8C3BA'], p2: ['#DCE6EF', '#FFFFFF', '#2F5D8A'], p3: ['#ECE4DA', '#1E1E1E', '#F2F2F2'], p4: ['#E4ECE6', '#7FA88A', '#FFFFFF'], p5: ['#EFE6E1', '#B9503E', '#F4EEE8'], p6: ['#E7E3EE', '#3B3550', '#E9E4F2'] };
const svgChaussure = (k) => { const [fond, tige, sem] = PHOTOS[k] || PHOTOS.p1; return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
<defs><radialGradient id="f" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="${fond}" stop-opacity="1"/></radialGradient>
<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tige}"/><stop offset="1" stop-color="${tige}" stop-opacity=".82"/></linearGradient></defs>
<rect width="400" height="400" fill="${fond}"/><rect width="400" height="400" fill="url(#f)"/>
<ellipse cx="205" cy="292" rx="150" ry="14" fill="#000" opacity=".13"/>
<path d="M62 262 C60 228 78 214 104 206 L150 168 C162 158 178 156 190 166 L214 186 C236 200 268 208 300 214 C330 220 346 236 346 258 L346 266 Z" fill="url(#t)" stroke="#000" stroke-opacity=".18" stroke-width="2"/>
<path d="M150 170 L170 198 M166 160 L188 190 M184 158 L204 184" stroke="${sem}" stroke-width="7" stroke-linecap="round" opacity=".9"/>
<path d="M118 214 C170 230 250 236 318 228" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/>
<path d="M56 262 L350 262 C352 276 346 284 334 286 L72 286 C60 286 54 276 56 262 Z" fill="${sem}" stroke="#000" stroke-opacity=".15" stroke-width="2"/>
<path d="M60 274 L348 274" stroke="#000" stroke-opacity=".1" stroke-width="2"/></svg>`); };
const PHOTO_URL = (k) => `https://i.ebayimg.com/images/g/${k}/s-l500.jpg`;
const CMD = (id, titre, sku, ful, c, ph) => ({ orderId: id, creationDate: iso(MAINTENANT - 6 * JOUR), orderPaymentStatus: 'PAID', orderFulfillmentStatus: ful || 'NOT_STARTED', lineItems: [{ sku, title: titre, quantity: 1, legacyItemId: '110000000044', image: PHOTO_URL(ph || 'p1') }], pricingSummary: { total: eur('106.50', c), priceSubtotal: eur('98.00', c) }, paymentSummary: { totalDueSeller: eur('98.00', c) }, totalMarketplaceFee: eur('12.60', c) });
const OFFRES = [
  { id: '9100000001', itemId: '110000000001', titre: 'Nike Air Max 90 blanche', buyer: 'acheteur_un', price: '70.00', currency: 'EUR', quantity: 1, status: 'Pending', expiresAt: iso(MAINTENANT + 2 * JOUR), message: 'Bonjour, possible ?' },
  { id: '9100000002', itemId: '110000000077', titre: 'Nike Air Max 90 blanche', buyer: 'acheteur_deux', price: '88.00', currency: 'EUR', quantity: 1, status: 'Pending', expiresAt: iso(MAINTENANT + 2 * JOUR), message: '' },
];

let rows = [], envois = [];
// Trois commandes INVENTÉES sur le compte eBay.co.uk : une vente en livres (prix 98, frais 12,60 ⇒ reçu 85,40 £), une en euros
// (À PART : une autre devise que celle du compte), une dont eBay n'a pas rendu les frais (à part, jamais « 0,00 »).
const SANS_FRAIS = (() => { const c = CMD('07-22222-33333', 'Adidas Samba noire', 'VRM-13', 'FULFILLED', 'GBP', 'p3'); delete c.totalMarketplaceFee; return c; })();
const remettre = () => {
  rows = [
    { id: 'main', data: { vrm_pays: PAYS_GB } },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'seller_uk', type: 'particulier', site: 'GB' }] } },
    { id: 'ebay_listings', data: { items: [], capturedAt: MAINTENANT, complet: true } },
    { id: 'ebay_orders', data: { orders: [CMD('07-11111-22222', 'Nike Air Max 90 blanche', 'VRM-12', 'FULFILLED', 'GBP'), SANS_FRAIS, CMD('07-55555-66666', 'New Balance 550', '', 'FULFILLED', 'EUR', 'p4')], capturedAt: MAINTENANT } },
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
  await pg.addInitScript(([sombre]) => { try {
    localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_ebay_guide_vu', '1');
    localStorage.setItem('vinted_annonce_numeros', JSON.stringify({ '7012': { numero: '12', title: 'Nike Air Max 90 blanche', min: 80, buyPrice: 45 } }));
    localStorage.setItem('vrm_ebay_liens', JSON.stringify({ '110000000001': { numero: '12', propre: true } }));
    localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_pays', JSON.stringify({ pays: 'GB', at: '2026-12-01T10:00:00.000Z', source: 'parametres' })); localStorage.setItem('vrm_bascule_mineral_v1', '1');
    // L'accompagnement (9 déc.) a son banc : ici, mode expert (toutes les rubriques) et chaque bulle déjà vue.
    localStorage.setItem('vrm_ebay_accompagnement', JSON.stringify({ mode: 'expert', vues: Object.fromEntries('jour publier annonces offres commandes argent acheteurs retours auto messages sante trafic promo analyse'.split(' ').map((k) => [k, true])) }));
  } catch (_) {} }, [!!sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { const m = /i\.ebayimg\.com\/images\/g\/(p\d)\//.exec(r.request().url()); if (m) return r.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: svgChaussure(m[1]) }); return ['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort(); });
  await pg.route('**/rest/v1/**', (route) => {
    const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) });
    if (route.request().method() !== 'GET') return j([]);
    if (/select=owner/.test(u)) return j({ m: 1 }, 400);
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
  await require('./_ebay-ouvert.cjs').ebayOuvertBanc(pg);   // (1er janv. 2027) les chiffres et Argent attendent l'offre LUE : le banc joue le propriétaire abonné
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'seller_uk', principal: true, relie: true, type: 'particulier', site: 'GB', siteLu: true, marche: { nom: 'eBay.co.uk', devise: 'GBP', domaine: 'www.ebay.co.uk', pays: 'GB' }, jeton: null }] });
    if (body.action === 'tableau') return j({ ok: true, capturedAt: MAINTENANT, argent: { solde: { dispo: { v: 85.4, c: 'GBP' }, enCours: { v: 0, c: 'GBP' }, retenu: { v: 0, c: 'GBP' }, total: { v: 85.4, c: 'GBP' } }, versements: [] },
      trafic: { debut: iso(MAINTENANT - 30 * JOUR), fin: iso(MAINTENANT - JOUR), annonces: [], invisibles: { invisibles: [], sansChiffres: [] } },
      sante: { niveau: null, aCorriger: [], conformite: [] }, evaluations: null, litiges: { paiement: [], reclamations: [], cas: [] },
      offres: { n: 2, auMoins: false }, messages: { n: 3, auMoins: false, lu: MAINTENANT } });
    if (body.action === 'offresrecues') return j({ ok: true, offres: OFFRES, page: 1, totalPages: 1 });
    if (body.action === 'offreinfo') return j({ ok: true, eligibles: ['110000000001', '110000000077'], complet: true, enCours: {} });
    if (body.action === 'argent') return j({ ok: true, solde: { dispo: { v: 85.4, c: 'GBP' }, enCours: { v: 0, c: 'GBP' }, retenu: { v: 0, c: 'GBP' }, total: { v: 85.4, c: 'GBP' } }, versements: [{ id: 'P1', statut: 'SUCCEEDED', date: '2026-12-05T03:00:00.000Z', montant: { v: 85.4, c: 'GBP' }, n: 1, vers: 'BANK •••• 4321' }], complet: true, depuis: iso(MAINTENANT - 90 * JOUR),
      commandes: { '07-11111-22222': { net: 85.4, frais: 12.6, devise: 'GBP', versement: '2026-12-05T03:00:00.000Z', statut: 'SUCCEEDED', rembourse: false, sur: true, autresFrais: 0 } }, horsVente: {} });
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}

const capt = async (pg, nom) => { try { fs.mkdirSync(CAPT, { recursive: true });
  const el = await pg.$(nom.includes('declarer') ? '[data-pays-chiffres]' : '[data-ebe-recu]'); if (el) await el.scrollIntoViewIfNeeded();
  await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(CAPT, `international-ebay-${nom}.png`) }); } catch (_) {} };
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };

async function parcours(b, vp, sombre, nom) {
  remettre();
  const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
  await essaie(nom + ' eBay', async () => {
    await aller(pg, 'tab=ebay');
    await pg.waitForSelector('[data-espace-ebay="jour"]', { timeout: 30000 }).catch(async (e) => { try { fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `international-ebay-${nom}-echec.png`) }); } catch (_) {} throw e; });
    if (await pg.locator('[data-ebe-partie-choix="chiffres"]').count()) await pg.locator('[data-ebe-partie-choix="chiffres"]').first().click();
    await pg.locator('[data-ebe-chiffres-choix="commandes"]').first().click({ timeout: 15000 });
    await pg.waitForSelector('[data-ebe-recu-ligne]', { timeout: 25000 });
    const s = await pg.evaluate(() => {
      const a = (e, k) => (e ? e.getAttribute(k) : null);
      const v = document.querySelector('[data-ebe-recu-ligne="07-11111-22222"]');
      const ec = [...document.querySelectorAll('[data-ebe-ecartee]')].map((e) => ({ id: a(e, 'data-ebe-ecartee'), t: e.innerText.replace(/\s+/g, ' ') }));
      const recu = [...document.querySelectorAll('[data-ebe-recu]')].map((e) => e.innerText).join('\n');
      return { eur: a(v, 'data-eur'), txt: v ? v.innerText.replace(/\s+/g, ' ') : '', lignes: [...document.querySelectorAll('[data-ebe-recu-ligne]')].map((e) => a(e, 'data-ebe-recu-ligne')),
        ec, euroDansRecu: /€/.test(recu), livre: /£/.test(recu), total: a(document.querySelector('[data-ebe-recu]'), 'data-ebe-recu-total'), horiz: document.documentElement.scrollWidth - window.innerWidth };
    });
    dit(s.eur === '85.4' && s.total === '85.4' && s.lignes.length === 1, `G1 ${nom} : la vente en livres comptée en livres — reçu 85,40 (aux data-*), une seule ligne`, JSON.stringify(s));
    dit(s.livre && !s.euroDansRecu && /85[.,]40/.test(s.txt), `G2 ${nom} : le reçu s'écrit en £, aucun « € »`, s.txt);
    const eu = s.ec.find((x) => x.id === '07-55555-66666'), sf = s.ec.find((x) => x.id === '07-22222-33333');
    dit(!!eu && /EUR/.test(eu.t) && !s.lignes.includes('07-55555-66666'), `G3 ${nom} : la commande en euros À PART et nommée, jamais convertie`, JSON.stringify(s.ec));
    dit(!!sf && /—/.test(sf.t), `G4 ${nom} : frais pas rendus ⇒ à part, « — »`, JSON.stringify(sf));
    dit(s.horiz <= 1, `M1 ${nom} eBay : rien ne déborde`, String(s.horiz));
    // (23 déc.) Le sélecteur de mois de « Frais eBay par vente » reste dans son en-tête : il ne mord pas sur la carte du dessous.
    await pg.waitForSelector('[data-eif-frais]:not([data-eif-frais="lecture"]) [data-eif-mois]', { timeout: 15000 }).catch(() => {});
    const sel = await pg.evaluate(() => {
      const m = document.querySelector('[data-eif-mois]'); const g = m && m.closest('.n-groupe');
      const tete = g && g.querySelector(':scope > .n-groupe-tete'); const corps = tete && tete.nextElementSibling;
      if (!m || !corps) return null;
      const a = m.getBoundingClientRect(), c = corps.getBoundingClientRect();
      return { bas: Math.round(a.bottom), haut: Math.round(c.top), h: Math.round(a.height) };
    });
    dit(!!sel && sel.bas <= sel.haut + 1 && sel.h >= 44, `M3 ${nom} : le sélecteur de mois des frais eBay (44 px) ne mord pas sur la carte du dessous`, JSON.stringify(sel));
    await capt(pg, nom + '-ebay');
  });
  await essaie(nom + ' Déclarer', async () => {
    await aller(pg, 'tab=argent_declarer');
    await pg.waitForSelector('[data-pays-chiffres="GB"]', { timeout: 30000 });
    await pg.waitForFunction(() => document.querySelector('[data-fisc-recu="GBP"]'), null, { timeout: 25000 });
    const d = await pg.evaluate(() => {
      const vis = (e) => !!e && !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
      const bloc = [...document.querySelectorAll('[data-pays-chiffres="GB"]')].find(vis);
      const a = (sel, k) => { const e = bloc && bloc.querySelector(sel); return e ? e.getAttribute(k) : null; };
      const j = bloc && bloc.querySelector('[data-fisc-jauge="gb.trading"]');
      return { visible: !!bloc, gbp: a('[data-fisc-recu="GBP"]', 'data-n'), etat: j && j.getAttribute('data-etat'), valeur: j && j.getAttribute('data-valeur'), lien: j && (j.querySelector('a') || {}).href,
        txtJauge: j ? j.innerText.replace(/\s+/g, ' ') : '', conseiller: !!(bloc && bloc.querySelector('[data-fisc-conseiller]')), sous: !!(bloc && bloc.querySelector('[data-etat="sous"]')),
        urssaf: !!document.querySelector('[data-declarer-pays="GB"][data-urssaf-cache]'),
        horiz: document.documentElement.scrollWidth - window.innerWidth };
    });
    dit(d.visible && d.gbp === '85.4', `D1 ${nom} : « Cette année » montre le reçu eBay en GBP (85,40)`, JSON.stringify(d));
    dit(d.etat === 'auMoins' && d.valeur === '85.4' && /1[,.\s\u202f]?000/.test(d.txtJauge) && /2026-27/.test(d.txtJauge) && /^https:\/\/www\.gov\.uk\//.test(d.lien || ''), `D2 ${nom} : trading allowance 1 000 £ (2026-27), « au moins », lien gov.uk`, JSON.stringify(d));
    dit(d.conseiller && !d.sous && d.urssaf, `D3 ${nom} : « VRM n'est pas un conseiller fiscal », jamais « en dessous », aucune carte URSSAF`, JSON.stringify(d));
    dit(d.horiz <= 1, `M1 ${nom} Déclarer : rien ne déborde`, String(d.horiz));
    await capt(pg, nom + '-declarer');
  });
  dit(!errs.length, `M2 ${nom} : aucune erreur de page`, errs.join(' | '));
  await ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 390, height: 844 }, true, '390-sombre'], [{ width: 1512, height: 982 }, false, '1512-clair'], [{ width: 1512, height: 982 }, true, '1512-sombre']]) {
      if (process.env.BANC_SEUL && !nom.startsWith(process.env.BANC_SEUL)) continue;
      await parcours(b, vp, sombre, nom);
    }
  } finally { await b.close(); srv.close(); console.log(`\n${ko ? 'KO' : 'OK'}  international-ebay : ${okc} verts, ${ko} rouges — captures : ${CAPT}`); }
  process.exit(ko ? 1 : 0);
})();
