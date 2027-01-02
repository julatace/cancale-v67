// Base et réponses INVENTÉES de l'espace eBay au téléphone (banc ebay-telephone.cjs). Rien de réel.
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design que voit le vendeur
require('./_porte-banc.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { metaVersData } = require('./_meta.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || process.env.PORT) || 6841;
const h = (x) => new Date(Date.now() - x * 3600e3).toISOString();
const b = { rows: [] }; require('./_base-ebay-tel.cjs')(b);
for (const r of b.rows) if (r.id === 'ebay_orders') r.data.orders = r.data.orders.map((o) => ({ ...o, paymentSummary: { totalDueSeller: { value: (Number(o.pricingSummary.total.value) - 4).toFixed(2), currency: 'EUR' } }, totalMarketplaceFee: { value: '0.00', currency: 'EUR' } }));
for (const r of b.rows) if (r.id === 'ebay_listings') r.data.items = r.data.items.map((x) => ({ ...x, currency: 'EUR' }));
const EUR = (value) => ({ value, currency: 'EUR' });
const LISTES = {
  retours: [
    { returnId: '5000123', orderId: '12-11111-22222', acheteur: 'acheteur_demo_1', etat: 'RETURN_REQUESTED', itemId: '110000000100', titre: 'Asics Gel-1130 blanc argent taille 42 très bon état', motif: 'DOES_NOT_FIT', commentaire: 'Trop petit pour moi, je dois malheureusement le renvoyer.', remboursementPrevu: EUR('80.00'), rembourse: null, date: h(20) },
    { returnId: '5000999', orderId: '12-11111-33333', acheteur: 'acheteur_demo_2', etat: 'ITEM_DELIVERED', itemId: '110000000101', titre: 'New Balance 550 taille 37', motif: 'NOT_AS_DESCRIBED', commentaire: '', remboursementPrevu: EUR('56.00'), rembourse: null, date: h(80) }],
  annulations: [{ cancelId: '7000456', orderId: '12-33333-44444', acheteur: 'acheteur_demo_3', etat: 'CANCEL_REQUESTED', montant: EUR('55.00'), date: h(9) }],
  reclamations: [{ id: '8000111', orderId: '12-66666-77777', montant: EUR('64.00'), limite: h(-60), suivi: { transporteur: 'Colissimo', numero: '6A00000000001' } }],
  tasks: [
    { id: 'order:12-55555-66666', section: 'ventes', label: 'Préparer l’expédition', ref: '12-55555-66666', title: 'Salomon XT-4 taille 43 noir et gris, boîte d’origine', deadline: h(-20), urgent: true, price: '72.00', currency: 'EUR' },
    { id: 'order:12-55555-77777', section: 'ventes', label: 'Préparer l’expédition', ref: '12-55555-77777', title: 'Adidas Samba OG taille 41', deadline: h(-44), price: '49.00', currency: 'EUR' },
    { id: 'message:91', section: 'messages', label: 'Répondre à la question', ref: '110000000102', title: 'Nike Dunk Low taille 40' },
    { id: 'offer:71', section: 'offres', label: 'Répondre à l’offre', ref: '110000000103', title: 'Salomon XT-4 taille 43', deadline: h(-30), price: '51.00', currency: 'EUR' }],
  journal: [{ id: 'j1', action: 'expedier', ref: '12-55555-11111', at: h(50), etat: 'reussi' }, { id: 'j2', action: 'repondre', ref: '110000000104', at: h(70), etat: 'incertain' }],
  evaluations: [{ itemId: '110000000105', transactionId: '1', titre: 'Adidas Spezial taille 39 bleu marine', buyer: 'acheteur_demo_4' }, { itemId: '110000000106', transactionId: '2', titre: 'Nike Air Max 1 taille 44', buyer: 'acheteur_demo_5' }],
  messages: Array.from({ length: 7 }, (_, i) => ({ id: 'm' + i, itemId: String(110000000100 + (i % 5)), sender: 'acheteur_demo_' + i, subject: 'Question sur l’annonce', titre: ['Asics Gel-1130 taille 42', 'New Balance 550 taille 37', 'Nike Dunk Low taille 40', 'Salomon XT-4 taille 43', 'Adidas Samba OG taille 41'][i % 5], body: ['Bonjour, quelle est la longueur de la semelle intérieure s’il vous plaît ?', 'Est-ce que vous envoyez en Belgique ?', 'La boîte est fournie ?'][i % 3], date: h(3 + i * 17), type: 'AskSellerQuestion', status: i % 2 ? 'Answered' : 'Unanswered', responses: i % 2 ? ['Oui, sans problème.'] : [] })),
  offres: Array.from({ length: 4 }, (_, i) => ({ id: '7' + i, itemId: String(110000000100 + i), titre: ['Asics Gel-1130 blanc argent taille 42 très bon état', 'New Balance 550 taille 37', 'Nike Dunk Low taille 40', 'Salomon XT-4 taille 43'][i], buyer: 'acheteur_demo_' + i, buyerScore: 12 + i * 40, price: String(30 + i * 7) + '.00', prixAnnonce: String(38 + i * 9) + '.00', currency: 'EUR', quantity: 1, status: i === 3 ? 'Expired' : 'Pending', expiresAt: h(i === 3 ? 2 : -20 - i * 9), message: i === 0 ? 'Bonjour, je peux payer tout de suite.' : '' })),
};
const MIME = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
const projette = (row, sel) => { if (!sel || sel === '*') return row; const out = {};
  for (const part of sel.split(',')) { const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue; const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; } if (src === 'data') { out[alias] = row.data; continue; }
    let v = row.data; for (const s of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[s]; out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' ? String(v) : v); }
  return out; };
const PHOTO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4" fill="#8a949c"/><path d="M1 3l1-2h1l.5 2z" fill="#3c4650"/></svg>';
// etat : 'charge' · 'vide' · 'attente' (eBay ne répond pas encore : requêtes TENUES, `lacher()` les rend) · 'panne' (refus à dire).
async function ouvrir(nav, { W = 390, H = 844, etat = 'charge', section = 'agent', clair = false, lignes = [], retourConnu = false } = {}) {   // `lignes` : des lignes de app_data en plus (ex. ebay_brouillons)
  const ctx = await nav.newContext({ viewport: { width: W, height: H }, locale: 'fr-FR', deviceScaleFactor: Number(process.env.DSF) || 1, serviceWorkers: 'block', ...(W < 600 ? { isMobile: true, hasTouch: true } : {}) });
  const pg = await ctx.newPage(); const erreurs = [], recus = [], tenues = []; pg.on('pageerror', (e) => erreurs.push(e.message)); let tenir = etat === 'attente';
  await pg.addInitScript((c) => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_dark', c ? 'false' : 'true'); } catch (_) {} }, clair);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (/i\.ebayimg\.com/.test(r.request().url()) ? r.fulfill({ contentType: 'image/svg+xml', body: PHOTO }) : r.abort()));
  const vide = etat === 'vide';
  const rows = [{ id: 'main', data: { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: h(900) } } }, ...b.rows.map((r) => (vide && r.id === 'ebay_orders' ? { ...r, data: { ...r.data, orders: [] } } : vide && r.id === 'ebay_listings' ? { ...r, data: { ...r.data, items: [] } } : r)), ...lignes];
  // `retourConnu` : la commande du 1er retour (inventée) est aussi dans ses ventes lues, partie (un retour n'existe pas avant l'envoi).
  if (retourConnu) for (const [k, r] of rows.entries()) if (r.id === 'ebay_orders' && r.data && Array.isArray(r.data.orders)) { const c = JSON.parse(JSON.stringify(r.data.orders.find((o) => o.orderFulfillmentStatus === 'FULFILLED'))); c.orderId = LISTES.retours[0].orderId; rows[k] = { ...r, data: { ...r.data, orders: [...r.data.orders, c] } }; }
  const tenue = (rep) => (tenir ? new Promise((ok) => tenues.push(() => ok(rep()))) : rep());
  await pg.route('**/rest/v1/**', (route) => { const u = decodeURIComponent(metaVersData(route.request().url()));
    const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(d) }).catch(() => {});
    if (route.request().method() !== 'GET') return j([]); if (/select=owner/.test(u)) return j({ m: 1 }, 400);
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j([{ id: 1, vinted_user_id: '111', login: 'compte_demo', domain: 'www.vinted.fr', updated_at: h(1) }]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null, forme = (r) => (sel && !/^id,data/.test(sel) ? projette(r, sel) : { ...r, updated_at: h(1) });
    const eq = /id=eq\.([^&]*)/.exec(u), lk = /id=like\.([^&]*)/.exec(u), inn = /id=in\.\(([^)]*)\)/.exec(u);
    let l = []; if (eq) l = rows.filter((r) => r.id === eq[1]); else if (inn) { const s = inn[1].replace(/"/g, '').split(','); l = rows.filter((r) => s.includes(r.id)); } else if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); l = rows.filter((r) => re.test(r.id)); }
    return /ebay_(orders|listings)/.test(u) ? tenue(() => j(l.map(forme))) : j(l.map(forme)); });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  await pg.route('**/api/ebay**', (route) => { const req = route.request(); const j = (d, st) => route.fulfill({ status: st || 200, contentType: 'application/json', body: JSON.stringify(d) }).catch(() => {});
    if (req.method() !== 'POST') return j({ ok: true, ready: true, canConsent: true }); let c = {}; try { c = JSON.parse(req.postData() || '{}'); } catch (_) {} const a = c.action; recus.push(c); const L = (k) => (vide ? [] : LISTES[k]);
    if (a === 'status') return j({ ok: true, connected: true, comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'atelier_demo', principal: true, relie: true }] });
    const LUES = { retours: () => ({ ok: true, retours: L('retours') }), annulations: () => ({ ok: true, annulations: L('annulations') }), reclamations: () => ({ ok: true, reclamations: L('reclamations') }),
      litiges: () => ({ ok: true, paiement: LISTES.koLitiges ? { ko: { raison: LISTES.koLitiges } } : vide ? [] : LISTES.paiement || [], cas: [], reclamations: L('reclamations').map((x) => ({ id: x.id, orderId: x.orderId, etat: 'OPEN', repondreAvant: x.limite })) }), evaluations: () => ({ ok: true, evaluations: L('evaluations') }),
      taches: () => ({ ok: true, tasks: L('tasks'), sources: [{ nom: 'Commandes', ok: true, partiel: false, at: h(1) }, { nom: 'Messages', ok: true, partiel: false, at: h(1) }], journal: L('journal'), journalLisible: true }),
      messages: () => ({ ok: true, messages: L('messages'), totalPages: 1 }), offresrecues: () => ({ ok: true, offres: L('offres'), totalPages: 1 }) };
    if (!LUES[a]) return j({ ok: true, eligibles: [], complet: true });
    if (etat === 'panne') return j({ ok: false, reason: 'reconnecter', error: 'eBay a refusé la connexion de ce compte. Reconnecte-le pour relire tes demandes.' }, 401);
    return tenue(() => j(LUES[a]())); });
  await pg.goto(`http://localhost:${PORT}/?tab=plat_ebay&section=${section}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
  return { ctx, pg, erreurs, recus, retenir: () => { tenir = true; }, lacher: () => { tenir = false; tenues.splice(0).forEach((f) => f()); } };
}
const naviguer = () => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
module.exports = { ouvrir, naviguer, srv, PORT, LISTES };
