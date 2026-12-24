// Banc : eBAY À SURVEILLER — la santé du compte « Que faire » (23 déc. 2026, lot ebay-huit). Même faux eBay et même base
// inventée que scripts/bancs/ebay-tableau.cjs (copiés au départ), profil vendeur aux FORMES lues par `santeVendeur` (avec
// `borne`). Rendu réel (dist/). Trois tailles : 390 tactile clair, Samsung 360×780 tactile sombre, 1512 clair ;
// captures scripts/bancs/captures/ebay-surveiller-*.png (à REGARDER, §6.2). On exige :
//   Q1. le groupe « Que faire » rendu, état général « dépassé » (niveau prévu sous le standard) ;
//   Q2. dépassé et proche d'abord AVEC leur geste (défauts 1,6/2 ⇒ proche ; réclamations HIGH ⇒ proche ; baisse) ;
//   Q3. une mesure sans seuil ⇒ « pas su », jamais « bon » ; aucun chiffre répété dans le groupe ;
//   Q4. « Pourquoi ? » replié, s'ouvre au toucher ;
//   V.  aucun défilement horizontal, rien hors de sa carte, cibles ≥ 44 px, aucune erreur de page.
const path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = path.join(__dirname, '..', '..', 'dist');
const CAPT = path.join(__dirname, 'captures');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 7953;
const MAINTENANT = Date.parse('2026-11-15T09:00:00.000Z');
const JOUR = 86400000, iso = (t) => new Date(t).toISOString();
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: iso(MAINTENANT) }];
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAEklEQVR4nGNk+M+ADzCOKgAAV7wDA8mm/lgAAAAASUVORK5CYII=', 'base64');
const CMD = (id, titre, sku, ful) => ({ orderId: id, creationDate: iso(MAINTENANT - 6 * JOUR), orderPaymentStatus: 'PAID', orderFulfillmentStatus: ful || 'NOT_STARTED', lineItems: [{ sku, title: titre, quantity: 1, legacyItemId: '110000000044' }], pricingSummary: { total: { value: '106.50', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '98.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '12.60', currency: 'EUR' } });

const annonces = (n) => Array.from({ length: n }, (_, i) => ({ itemId: String(110000001000 + i), titre: `Paire inventée n° ${i + 1} avec un titre assez long pour être coupé`, affichages: 2000 - i, vues: 90 - (i % 50), ventes: i % 7 === 0 ? 1 : 0, enLigne: true, photo: '', sku: '', debut: iso(MAINTENANT - 40 * JOUR) }));
const TRAFIC = (n) => {
  const a = [
    { itemId: '110000000001', titre: 'Nike Air Max 90 blanche', affichages: 12, vues: 3, ventes: 0, enLigne: true, photo: 'https://i.ebayimg.com/a.jpg', sku: 'VRM-12', debut: iso(MAINTENANT - 40 * JOUR) },
    { itemId: '110000000002', titre: 'Adidas Samba noire', affichages: 940, vues: 61, ventes: 1, enLigne: true, photo: 'https://i.ebayimg.com/b.jpg', sku: 'VRM-13', debut: iso(MAINTENANT - 40 * JOUR) },
    ...annonces(n),
  ];
  return { debut: iso(MAINTENANT - 30 * JOUR), fin: iso(MAINTENANT - JOUR), majLe: iso(MAINTENANT - JOUR), annonces: a, invisibles: { invisibles: [a[0]], sansChiffres: ['110000000004'] } };
};
const ARGENT = {
  solde: { dispo: { v: 120, c: 'EUR' }, enCours: { v: 115.4, c: 'EUR' }, retenu: { v: 0, c: 'EUR' }, total: { v: 235.4, c: 'EUR' } },
  versements: [
    { id: 'P2', statut: 'INITIATED', date: '2026-11-14T03:00:00.000Z', montant: { v: 50, c: 'EUR' }, n: 1, vers: '' },
    { id: 'P1', statut: 'SUCCEEDED', date: '2026-11-10T03:00:00.000Z', montant: { v: 145.4, c: 'EUR' }, n: 3, vers: 'BANK •••• 4321' },
  ],
};
const SANTE = {
  niveau: { niveau: 'ABOVE_STANDARD', programme: 'PROGRAM_GLOBAL', evalueLe: '2026-11-01T00:00:00.000Z', prevu: 'BELOW_STANDARD', metriques: [{ cle: 'DEFECTIVE_TRANSACTION_RATE', nom: 'Transaction defect rate', valeur: 1.6, niveau: 'ABOVE_STANDARD', seuil: 2, borne: 'max', type: 'RATE' }, { cle: 'SHIPPING_MISS_RATE', nom: 'Late shipment rate', valeur: 0.5, niveau: 'TOP_RATED', seuil: 3, borne: 'max', type: 'RATE' }, { cle: 'CLAIMS_SAF_RATE', nom: 'Cases closed without seller resolution', valeur: 0.1, niveau: 'TOP_RATED', seuil: 0.3, borne: 'max', type: 'RATE' }, { cle: 'MIN_TXN_COUNT', nom: 'Transactions', valeur: 720, niveau: 'TOP_RATED', seuil: 100, borne: 'min', type: 'NUMBER' }, { cle: 'NOUVELLE', nom: 'Une mesure nouvelle', valeur: 3, niveau: 'TOP_RATED', seuil: null, borne: null, type: 'NUMBER' }] },
  nonConforme: { note: 'HIGH', lignes: [{ nom: 'Baskets homme', note: 'HIGH', valeur: 0.04 }] },
  nonRecu: { note: null, lignes: [] },
  conformite: [{ type: 'ASPECTS_ADOPTION', n: 1 }],
  aCorriger: [{ itemId: '110000000001', sku: 'VRM-12', type: 'ASPECTS_ADOPTION', problemes: [{ code: 'MISSING_OR_INVALID_REQUIRED_ASPECTS', message: 'Pointure manquante', manque: ['Pointure', 'Couleur'], suggestions: [{ nom: 'Pointure', valeurs: ['42', '43'] }, { nom: 'Couleur', valeurs: ['Blanc'] }], etat: 'OUT_OF_COMPLIANCE' }] }],
};
const LITIGES = {
  paiement: [{ id: '5000000001', orderId: '07-11111-22222', motif: 'ITEM_NOT_RECEIVED', etat: 'ACTION_NEEDED', ouvertLe: iso(MAINTENANT - 2 * JOUR), repondreAvant: iso(MAINTENANT + 5 * JOUR), montant: { v: 98, c: 'EUR' } }],
  reclamations: [{ sorte: 'reclamation', id: '5100000001', itemId: '110000000009', etat: 'OPEN', ouvertLe: iso(MAINTENANT - JOUR), repondreAvant: null, montant: { v: 70, c: 'EUR' } }],
  cas: [],
};
const EVAL = { score: 212, pourcent: 99.1, an: { positives: 140, neutres: 2, negatives: 1 }, dernieres: [
  { id: '9001', type: 'Positive', texte: 'Parfait, merci !', date: '2026-11-10T10:00:00.000Z', itemId: '110000000009', titre: 'Nike Air Max 90', de: 'client', reponse: false },
  { id: '9002', type: 'Negative', texte: 'Pas la bonne taille', date: '2026-11-08T10:00:00.000Z', itemId: '110000000008', titre: 'Adidas Samba', de: 'client', reponse: false }] };

let rows = [], envois = [], SC = {};
const remettre = (sc = {}) => {
  SC = sc;
  rows = [
    { id: 'main', data: {} },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { items: [{ itemId: '110000000001', title: 'Nike Air Max 90 blanche', price: '95.0', sku: 'VRM-12' }], capturedAt: MAINTENANT } },
    { id: 'ebay_orders', data: { orders: [CMD('07-11111-22222', 'Nike Air Max 90 blanche', 'VRM-12'), CMD('07-33333-44444', 'Adidas Samba noire', 'VRM-13', 'FULFILLED')], capturedAt: MAINTENANT } },
    { id: 'ebay_messages', data: { nonLus: 3, complet: true, capturedAt: MAINTENANT } },
    { id: 'ebay_versements', data: { dates: { '07-33333-44444': '2026-11-10' }, versements: ARGENT.versements, capturedAt: MAINTENANT } },
    { id: 'vinted_item_details', data: { '7012': { photos: ['https://images1.vinted.net/t/12a.jpg', 'https://images1.vinted.net/t/12b.jpg', 'https://images1.vinted.net/t/12c.jpg'] } } },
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
    localStorage.setItem('vinted_annonce_numeros', JSON.stringify({ '7012': { numero: '12', title: 'Nike Air Max 90 blanche' } }));
    if (sombre) { localStorage.setItem('vinted_dark', 'true'); localStorage.setItem('vrm_bascule_mineral_v1', '1'); } } catch (_) {} }, [!!sombre]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image'].includes(r.request().resourceType()) ? r.fulfill({ status: 200, contentType: 'image/png', body: PNG }) : r.abort()));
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
  await pg.route('**/api/ebay**', async (route) => {
    const req = route.request();
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) });
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true });
    let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
    envois.push(body);
    const scope = { ko: { raison: 'scope', erreur: "eBay n'a pas autorisé VRM à lire le trafic." } };
    const sig = { ko: { raison: 'signature', erreur: 'eBay exige une signature numérique.' } };
    if (body.action === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', principal: true, relie: true, type: 'particulier', site: 'FR', siteLu: true, marche: { nom: 'eBay.fr', devise: 'EUR', domaine: 'www.ebay.fr', pays: 'FR' }, jeton: null }] });
    if (body.action === 'tableau') return j({ ok: true, capturedAt: MAINTENANT,
      argent: SC.signature ? sig : ARGENT, trafic: SC.scope ? scope : TRAFIC(0), sante: SANTE, evaluations: EVAL, litiges: LITIGES,
      offres: { n: 2, auMoins: false }, messages: { n: 3, auMoins: false, lu: MAINTENANT } });
    if (body.action === 'argent') return SC.signature ? j({ ok: false, reason: 'signature', error: 'eBay exige une signature numérique.' }) : j({ ok: true, ...ARGENT, complet: true, depuis: iso(MAINTENANT - 90 * JOUR),
      commandes: {
        '07-33333-44444': { net: 85.4, frais: 12.6, devise: 'EUR', versement: '2026-11-10T03:00:00.000Z', statut: 'SUCCEEDED', rembourse: false, sur: true, autresFrais: 3.2 },
        '07-11111-22222': { net: 50, frais: 7.1, devise: 'EUR', versement: null, statut: 'INITIATED', rembourse: false, sur: true, autresFrais: 0 },
        '07-55555-66666': { net: 40, frais: 5, devise: 'GBP', versement: '2026-11-10T03:00:00.000Z', statut: 'SUCCEEDED', rembourse: false, sur: true, autresFrais: 0 },
        '07-77777-88888': { net: 60, frais: 8, devise: 'EUR', versement: '2026-11-10T03:00:00.000Z', statut: 'SUCCEEDED', rembourse: true, sur: false, autresFrais: 0 },
      }, horsVente: { EUR: { total: 3.2, n: 1, types: { AD_FEE: 3.2 } }, GBP: { total: 1.5, n: 1, types: { AD_FEE: 1.5 } } } });
    if (body.action === 'paiements') return j({ ok: true, devise: 'EUR', retenu: { v: 0, c: 'EUR' }, dispo: ARGENT.solde.dispo, enCours: ARGENT.solde.enCours, retenues: [], couverture: { n: 0, somme: 0, total: 0, sansMontant: 0, complet: true, entiere: true }, prochain: { id: 'P2', date: ARGENT.versements[0].date, montant: ARGENT.versements[0].montant, statut: 'INITIATED' }, derniers: [ARGENT.versements[1]], apart: [], ko: { versements: null, retenues: null } });
    if (body.action === 'trafic') return SC.scope ? j({ ok: false, reason: 'scope', error: 'droit' }) : j({ ok: true, ...TRAFIC(SC.mille ? 1000 : 0) });
    if (body.action === 'sante') return j({ ok: true, ...SANTE });
    if (body.action === 'litiges') return j({ ok: true, ...LITIGES });
    if (body.action === 'evaluationsrecues') return j({ ok: true, ...EVAL });
    if (body.action === 'diagnostic') return j({ ok: true, annonces: (body.itemIds || []).map((id) => ({ itemId: id, titre: 'Nike Air Max 90 blanche', prix: 120, devise: 'EUR', photos: 2, epid: '',
      propositions: { manque: ['Pointure', 'Couleur'], suggestions: { Pointure: ['42'], Couleur: ['Blanc', 'Gris'] }, epid: '2254990123' }, evidentes: { Pointure: '42' },
      comparables: { n: 8, mediane: 79, min: 70, max: 90, base: 'caracteristiques' }, comparablesBase: 'caracteristiques', conformiteLue: true,
      raisons: [{ cle: 'caracteristiques', manque: ['Pointure', 'Couleur'] }, { cle: 'photos', n: 2 }, { cle: 'prix', prix: 120, mediane: 79, n: 8 }, { cle: 'catalogue', epid: '2254990123' }] })) });
    if (body.action === 'corrigeraspects' || body.action === 'ajouterphotos' || body.action === 'lierproduit') return body.confirme === true ? j({ ok: true, relu: true }) : j({ ok: false, reason: 'confirmation', error: 'non confirmé' }, 400);
    return j({ ok: true });
  });
  return { ctx, pg, errs };
}
const capt = async (pg, nom) => { try { await pg.waitForTimeout(800); fs.mkdirSync(CAPT, { recursive: true }); await pg.screenshot({ path: path.join(CAPT, `ebay-surveiller-${nom}.png`) }); } catch (_) {} };
// Un goto interrompu par la navigation de l'app (ERR_ABORTED) est relancé une fois.
const aller = async (pg, q) => { try { await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } catch (_) { await pg.waitForTimeout(500); await pg.goto(`http://localhost:${PORT}/?${q}`, { waitUntil: 'domcontentloaded' }); } };
const attendre = (pg, sel, t = 25000) => pg.waitForSelector(sel, { timeout: t });
// Mise en page à 390 : rien ne sort de l'écran ni de sa carte, cibles ≥ 44 px, un plein au plus.
const mesures = (pg) => pg.evaluate(() => {
  const r = { horiz: document.documentElement.scrollWidth - window.innerWidth, hors: [], petits: [], pleins: 0 };
  for (const c of document.querySelectorAll('.ebt-carte')) { const bc = c.getBoundingClientRect(); for (const x of c.querySelectorAll('.ebt-rangee, .ebt-valeur, .ebt-nom')) { const b = x.getBoundingClientRect(); if (b.width && (b.right > bc.right + 1 || b.left < bc.left - 1)) r.hors.push((x.className || '') + ':' + (x.textContent || '').slice(0, 30)); } }
  for (const x of document.querySelectorAll('.ebt button, .ebt a')) { const b = x.getBoundingClientRect(); if (b.width && b.height < 43.5 && !x.closest('.vrm-ui-bande')) r.petits.push((x.textContent || '').trim().slice(0, 30) + ' ' + Math.round(b.height)); }
  r.coupes = [...document.querySelectorAll('.ebt .vrm-ui-bande-n, .ebt .vrm-ui-bande-l, .ebt-titre .ebt-lien')].filter((x) => x.getBoundingClientRect().width && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent.trim());
  r.pleins = [...document.querySelectorAll('.sb-btn-plein')].filter((x) => x.getBoundingClientRect().width > 0).length;
  return r;
});

const juger = async (pg, nom) => {
  await aller(pg, 'tab=plat_ebay&section=sante');
  await attendre(pg, '[data-ebs="que-faire"]').catch(async (e) => { if (process.env.BANC_DEBUG) { await pg.screenshot({ path: '/tmp/claude-0/aff5/ebs-' + nom + '.png' }); console.log('URL', pg.url(), (await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText.slice(0, 400))).replace(/\s+/g, ' ')); } throw e; });
  await pg.waitForTimeout(500);
  const g = await pg.evaluate(() => {
    const q = document.querySelector('[data-ebs="que-faire"]');
    const lignes = [...q.querySelectorAll('[data-ebs-ligne]')].map((x) => ({ f: x.getAttribute('data-ebs-ligne'), e: x.getAttribute('data-ebs-ligne-etat'), d: (x.querySelector('.ebt-detail') || {}).textContent || '' }));
    return { etat: q.getAttribute('data-ebs-etat'), aFaire: Number(q.getAttribute('data-ebs-a-faire')), lignes, chiffres: /\d+[,.]\d+\s*%/.test(q.textContent), ouvert: !!q.querySelector('[data-ebs-pourquoi][open]') };
  });
  const f = (k) => g.lignes.find((x) => x.f === k) || {};
  dit(g.etat === 'depasse', `Q1 ${nom} : état général dépassé (baisse prévue)`, g.etat);
  const ordre = g.lignes.map((x) => x.e);
  dit(f('baisse').e === 'depasse' && f('defauts').e === 'proche' && f('nonConforme').e === 'proche' && f('defauts').d.length > 0 && ordre.indexOf('bon') > ordre.lastIndexOf('proche'), `Q2 ${nom} : dépassé, proche d'abord, avec leur geste`, JSON.stringify(g.lignes));
  dit(f('autre').e === 'pas-su' && f('retard').e === 'bon' && !g.chiffres, `Q3 ${nom} : sans seuil ⇒ pas su ; aucun chiffre répété`, JSON.stringify(f('autre')));
  dit(!g.ouvert, `Q4 ${nom} : « Pourquoi ? » replié`);
  const m = await mesures(pg);
  dit(m.horiz <= 0 && m.hors.length === 0 && m.petits.length === 0, `V ${nom} : rien ne déborde, cibles ≥ 44 px`, JSON.stringify(m));
  await pg.evaluate(() => document.querySelector('[data-ebs="que-faire"]').scrollIntoView({ block: 'start' }));
  await capt(pg, nom);
};
(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build'); process.exit(1); }
  const b = await chromium.launch({ executablePath: process.env.PW_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [vp, sombre, nom] of [[{ width: 390, height: 844 }, false, '390-clair'], [{ width: 360, height: 780 }, true, 'samsung-360-sombre'], [{ width: 1512, height: 900 }, false, '1512-clair']]) {
      remettre();
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await essaie('santé ' + nom, () => juger(pg, nom));
      await essaie('pourquoi ' + nom, async () => {
        await pg.click('[data-ebs-pourquoi] summary, [data-ebs-pourquoi] button');
        await pg.waitForTimeout(300);
        const vu = await pg.evaluate(() => { const p = document.querySelector('[data-ebs-pourquoi]'); return !!p && /seuil|threshold/i.test(p.textContent) && p.getBoundingClientRect().height > 40; });
        dit(vu, `Q4b ${nom} : « Pourquoi ? » s'ouvre au toucher`);
        if (nom === '390-clair') await capt(pg, nom + '-pourquoi');
      });
      dit(errs.length === 0, `V ${nom} : aucune erreur de page`, errs.join(' | '));
      await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${okc} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
