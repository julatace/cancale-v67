// AUDIT : « qu'il n'y ait rien à faire sur la vraie app eBay » (11 déc., lot ebay-tout-dans-vrm).
// Exécute la VRAIE route `api/ebay.js` (§4.10) contre un FAUX eBay (Post-Order, Fulfillment) qui garde l'état
// d'une réclamation, d'un retour et d'une commande, et l'applique comme eBay. Données inventées.
//   node scripts/audit-ebay-tout-dans-vrm.cjs            (le dépôt)
//   node scripts/audit-ebay-tout-dans-vrm.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-ebay-tout-dans-vrm.cjs --avant    (origin/main doit rougir)
// On exige :
//   R1-R3 les réclamations « objet non reçu » ouvertes, le suivi de LEUR commande lu chez eBay, aucun acheteur rendu ;
//   S1-S9 donner le suivi : rien sans son clic ; le suivi part de la COMMANDE (jamais tapé ni choisi parmi plusieurs) ;
//         suivi changé ⇒ rien ; « fait » seulement relu ; pas de réponse ⇒ incertain ; close ⇒ rien ;
//   M1-M3 rembourser : montant vu = montant relu, sinon rien ; « fait » relu clos ;
//   T1-T2 retour reçu : pas avant l'acceptation ; « fait » relu ;
//   A1-A7 annulation par le vendeur : vérifiée, motifs du vendeur seulement (pas l'impayé), total vu = relu, refus d'eBay
//         ⇒ rien ; « fait » seulement relu CANCELED, alors la commande rangée est marquée ;
//   J1 chaque geste confirmé journalisé ; X1-X2 §2.8 aucune étiquette achetée ; U1-U3 l'app branche les gestes derrière confirm.
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000;

const C1 = '12-11111-22222', C0 = '12-33333-44444', C2 = '12-55555-66666', CA = '12-77777-88888', CX = '12-99999-00000';
let ROWS = {}, ECRITS = [], APPELS = [], EB = {}, INQ = {}, RET = {}, ORD = {}, FUL = {};
const remettre = () => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
    ebay_orders: { orders: [{ orderId: CA, orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' }, lineItems: [{ sku: 'VRM-12', title: 'Nike Air Max 90' }] }] },
  };
  INQ = {
    '5100000001': { inquiryStatusEnum: 'WAITING_SELLER_RESPONSE', orderId: C1, claimAmount: { value: '98.00', currency: 'EUR' }, buyer: 'acheteur_secret' },
    '5100000002': { inquiryStatusEnum: 'WAITING_SELLER_RESPONSE', orderId: C0, claimAmount: { value: '50.00', currency: 'EUR' }, buyer: 'b2' },
    '5100000003': { inquiryStatusEnum: 'WAITING_SELLER_RESPONSE', orderId: C2, claimAmount: { value: '40.00', currency: 'EUR' }, buyer: 'b3' },
    '5100000009': { inquiryStatusEnum: 'CLOSED', orderId: CX, claimAmount: { value: '10.00', currency: 'EUR' }, buyer: 'b9' },
  };
  FUL = {
    [C1]: [{ fulfillmentId: 'F1', shippingCarrierCode: 'COLISSIMO', shipmentTrackingNumber: '6A12345678901' }],
    [C0]: [],
    [C2]: [{ shippingCarrierCode: 'COLISSIMO', shipmentTrackingNumber: '6A00000000001' }, { shippingCarrierCode: 'MONDIAL_RELAY', shipmentTrackingNumber: 'MR99999999' }],
  };
  RET = { '5200000001': { state: 'ITEM_SHIPPED' }, '5200000002': { state: 'RETURN_REQUESTED' } };
  const cmd = (extra) => ({ orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' }, pricingSummary: { total: { value: '98.00', currency: 'EUR' } }, paymentSummary: { payments: [{ paymentDate: new Date(MAINTENANT - 2 * JOUR).toISOString() }] }, ...extra });
  ORD = { [CA]: cmd({ orderId: CA, legacyOrderId: CA }), [CX]: cmd({ orderId: CX, legacyOrderId: CX, orderFulfillmentStatus: 'FULFILLED' }) };
  ECRITS = []; APPELS = [];
  EB = { applique: true, eligible: true, coupure: '' };
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
global.fetch = async (url, opts = {}) => {
  const u = String(url), h = opts.headers || {}, m = (opts.method || 'GET').toUpperCase();
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: 'AT', expires_in: 7200 });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
    if (m !== 'GET') {
      let corps = null; try { corps = JSON.parse(opts.body); } catch (_) {}
      const ligne = Array.isArray(corps) ? corps[0] : corps; const lid = id || (ligne && ligne.id);
      ECRITS.push({ id: lid, data: ligne && ligne.data }); if (lid && ligne && ligne.data) ROWS[lid] = ligne.data;
      return m === 'PATCH' ? json([{ id: lid }]) : json([], 201);
    }
    if (/select=owner&limit=1/.test(u)) return json([{ owner: PROPRIO }]);
    if (!id || !(id in ROWS)) return json([]);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || 'data';
    if (/^rev:/.test(sel)) return json([{ rev: ROWS[id].rev != null ? String(ROWS[id].rev) : null }]);
    if (/->>/.test(sel)) { const o = {}; for (const p of decodeURIComponent(sel).split(',')) { const x = /^(?:([^:]+):)?data->>(\w+)$/.exec(p); if (x) o[x[1] || x[2]] = ROWS[id][x[2]] == null ? null : String(ROWS[id][x[2]]); } return json([o]); }
    return json([{ data: ROWS[id] }]);
  }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    const chemin = new URL(u).pathname;
    let corps = null; try { corps = opts.body ? JSON.parse(opts.body) : null; } catch (_) {}
    APPELS.push({ m, chemin, corps, auth: String(h.Authorization || '') });
    if (EB.coupure && chemin.endsWith(EB.coupure) && m === 'POST') throw new TypeError('fetch failed');
    let x;
    if (chemin === '/post-order/v2/inquiry/search') return json({ members: Object.entries(INQ).map(([k, v]) => ({ inquiryId: k, ...v })), total: Object.keys(INQ).length });
    if ((x = /^\/post-order\/v2\/inquiry\/(\d+)$/.exec(chemin))) return INQ[x[1]] ? json({ inquiryId: x[1], ...INQ[x[1]] }) : json({}, 404);
    if ((x = /^\/post-order\/v2\/inquiry\/(\d+)\/provide_shipment_info$/.exec(chemin))) { const i = INQ[x[1]]; if (!i) return json({}, 404); if (EB.applique) { i.inquiryStatusEnum = 'WAITING_BUYER_RESPONSE'; i.shipment = { trackingNumber: corps && corps.trackingNumber }; } return json(undefined, 200); }
    if ((x = /^\/post-order\/v2\/inquiry\/(\d+)\/issue_refund$/.exec(chemin))) { const i = INQ[x[1]]; if (!i) return json({}, 404); if (EB.applique) i.inquiryStatusEnum = 'CLOSED'; return json({ refundResult: 'SUCCESS' }); }
    if ((x = /^\/post-order\/v2\/return\/(\d+)$/.exec(chemin))) return RET[x[1]] ? json({ summary: { returnId: x[1], state: RET[x[1]].state } }) : json({}, 404);
    if ((x = /^\/post-order\/v2\/return\/(\d+)\/mark_as_received$/.exec(chemin))) { if (EB.applique) RET[x[1]].state = 'ITEM_RECEIVED'; return json(undefined, 200); }
    if (chemin === '/post-order/v2/cancellation/check_eligibility') return json({ eligible: EB.eligible, ...(EB.eligible ? {} : { failureReason: ['ORDER_SHIPPED'] }) });
    if (chemin === '/post-order/v2/cancellation' && m === 'POST') { const o = ORD[corps && corps.legacyOrderId]; if (o && EB.applique) o.cancelStatus = { cancelState: 'CANCELED' }; return json({ cancelId: '5300000001' }, 201); }
    if ((x = /^\/sell\/fulfillment\/v1\/order\/([^/]+)\/shipping_fulfillment$/.exec(chemin))) { const f = FUL[decodeURIComponent(x[1])]; return f ? json({ fulfillments: f, total: f.length }) : json({}, 404); }
    if ((x = /^\/sell\/fulfillment\/v1\/order\/([^/]+)$/.exec(chemin))) { const o = ORD[decodeURIComponent(x[1])]; return o ? json(o) : json({}, 404); }
    return json({}, 404);
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
async function charger(racine) {
  const mod = await import(pathToFileURL(path.join(racine, 'api', 'ebay.js')).href + '?t=' + Math.random());
  return (body) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res).then(() => res); };
}
const posts = (re) => APPELS.filter((a) => a.m === 'POST' && re.test(a.chemin));
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || !d ? '' : '  → ' + String(d).slice(0, 260))); if (!c) ko++; };
  let route; try { route = await charger(racine); } catch (e) { dit(false, 'la route se charge', e.message); return { ko, out }; }
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };
  const PSI = /\/provide_shipment_info$/, REF = /\/inquiry\/\d+\/issue_refund$/, CAN = /^\/post-order\/v2\/cancellation$/;

  await essai('R', async () => {
    remettre();
    const r = await route({ action: 'reclamations' });
    const l = (r.corps && r.corps.reclamations) || [];
    const par = Object.fromEntries(l.map((x) => [x.id, x]));
    dit(r.corps && r.corps.ok === true && l.length === 3 && !par['5100000009'], 'R1. les réclamations OUVERTES seulement (la close n’est pas rendue)', JSON.stringify(r.corps).slice(0, 200));
    dit(par['5100000001'] && par['5100000001'].suivi && par['5100000001'].suivi.numero === '6A12345678901' && par['5100000002'] && par['5100000002'].suivi === 'aucun' && par['5100000003'] && par['5100000003'].suivi === 'plusieurs',
      'R2. le suivi de LEUR commande, lu chez eBay : un · aucun · plusieurs (jamais choisi)', JSON.stringify(l.map((x) => x.suivi)));
    dit(!JSON.stringify(r.corps).includes('acheteur_secret'), 'R3. aucun pseudo d’acheteur n’est rendu');
  });

  await essai('S', async () => {
    remettre();
    let r = await route({ action: 'reclamationsuivi', inquiryId: '5100000001', numeroVu: '6A12345678901' });
    dit(r.corps && r.corps.ok === false && APPELS.length === 0, 'S1. sans son clic (confirme) : rien, pas un appel à eBay', JSON.stringify(r.corps));
    r = await route({ action: 'reclamationsuivi', inquiryId: '5100000001', numeroVu: '6A12345678901', suivi: 'FAUX-TAPE', confirme: true });
    const p = posts(PSI)[0];
    dit(p && p.corps && p.corps.trackingNumber === '6A12345678901' && p.corps.shippingCarrierName === 'COLISSIMO' && /^IAF /.test(p.auth), 'S2. le suivi qui part est celui de la COMMANDE (jamais un suivi tapé)', JSON.stringify(p && p.corps));
    dit(r.corps && r.corps.ok === true && r.corps.fait === true, 'S3. relu chez eBay ⇒ « fait »', JSON.stringify(r.corps));
    remettre();
    r = await route({ action: 'reclamationsuivi', inquiryId: '5100000002', confirme: true });
    dit(r.corps && r.corps.reason === 'sans-suivi' && posts(PSI).length === 0, 'S4. aucun suivi sur la commande ⇒ rien, et le geste dit (enregistrer l’expédition)', JSON.stringify(r.corps));
    r = await route({ action: 'reclamationsuivi', inquiryId: '5100000003', confirme: true });
    dit(r.corps && r.corps.reason === 'plusieurs-suivis' && posts(PSI).length === 0, 'S5. plusieurs suivis ⇒ VRM ne choisit pas, rien envoyé', JSON.stringify(r.corps));
    r = await route({ action: 'reclamationsuivi', inquiryId: '5100000001', numeroVu: 'AUTRE', confirme: true });
    dit(r.corps && r.corps.reason === 'suivi-change' && posts(PSI).length === 0, 'S6. le suivi vu n’est plus celui d’eBay ⇒ rien', JSON.stringify(r.corps));
    remettre(); EB.applique = false;
    r = await route({ action: 'reclamationsuivi', inquiryId: '5100000001', numeroVu: '6A12345678901', confirme: true });
    dit(r.corps && r.corps.ok === true && r.corps.fait === false && r.corps.envoye === true, 'S7. eBay accepte sans que la relecture le montre ⇒ « envoyé », jamais « fait »', JSON.stringify(r.corps));
    remettre(); EB.coupure = '/provide_shipment_info';
    r = await route({ action: 'reclamationsuivi', inquiryId: '5100000001', numeroVu: '6A12345678901', confirme: true });
    dit(r.code === 504 && r.corps.reason === 'incertain', 'S8. pas de réponse ⇒ incertain (504), jamais « fait » ni « refusé »', `${r.code} ${JSON.stringify(r.corps)}`);
    remettre(); INQ['5100000001'].inquiryStatusEnum = 'CLOSED';
    r = await route({ action: 'reclamationsuivi', inquiryId: '5100000001', confirme: true });
    dit(r.corps && r.corps.reason === 'close' && posts(PSI).length === 0, 'S9. réclamation close ⇒ rien', JSON.stringify(r.corps));
  });

  await essai('M', async () => {
    remettre();
    let r = await route({ action: 'reclamationrembourser', inquiryId: '5100000001', montantVu: '90.00', devise: 'EUR', confirme: true });
    dit(r.corps && r.corps.reason === 'montant-change' && posts(REF).length === 0, 'M1. le montant vu n’est plus celui d’eBay ⇒ rien ne part', JSON.stringify(r.corps));
    r = await route({ action: 'reclamationrembourser', inquiryId: '5100000001', montantVu: '98.00', devise: 'EUR' });
    dit(r.corps && r.corps.reason === 'confirmation' && posts(REF).length === 0, 'M2. sans son clic ⇒ rien');
    r = await route({ action: 'reclamationrembourser', inquiryId: '5100000001', montantVu: '98.00', devise: 'EUR', confirme: true });
    dit(posts(REF).length === 1 && r.corps.ok === true && r.corps.fait === true, 'M3. son clic, le même montant ⇒ remboursé, relu clos ⇒ « fait »', JSON.stringify(r.corps));
  });

  await essai('T', async () => {
    remettre();
    let r = await route({ action: 'retourrecu', returnId: '5200000002', confirme: true });
    dit(r.corps && r.corps.reason === 'etat' && posts(/mark_as_received/).length === 0, 'T1. retour pas encore accepté ⇒ rien', JSON.stringify(r.corps));
    r = await route({ action: 'retourrecu', returnId: '5200000001', confirme: true });
    dit(posts(/mark_as_received/).length === 1 && r.corps.fait === true, 'T2. retour arrivé : envoyé, relu ⇒ « fait »', JSON.stringify(r.corps));
  });

  await essai('A', async () => {
    remettre();
    let r = await route({ action: 'annulerverif', orderId: CA });
    dit(r.corps && r.corps.annulable === true && r.corps.total && r.corps.total.value === '98.00' && posts(CAN).length === 0, 'A1. la vérification dit « annulable » et le total, sans rien annuler', JSON.stringify(r.corps));
    r = await route({ action: 'annulerverif', orderId: CX });
    dit(r.corps && r.corps.annulable === false && r.corps.raison === 'expediee', 'A2. commande expédiée ⇒ pas annulable, dit', JSON.stringify(r.corps));
    r = await route({ action: 'annulervendeur', orderId: CA, motif: 'BUYER_NOT_PAID', totalVu: '98.00', confirme: true });
    dit(r.corps && r.corps.ok === false && posts(CAN).length === 0, 'A3. le motif « impayé » n’est pas un motif du vendeur ici ⇒ rien', JSON.stringify(r.corps));
    r = await route({ action: 'annulervendeur', orderId: CA, motif: 'BUYER_ASKED_CANCEL', totalVu: '80.00', confirme: true });
    dit(r.corps && r.corps.reason === 'montant-change' && posts(CAN).length === 0, 'A4. le total vu n’est plus celui de la commande ⇒ rien', JSON.stringify(r.corps));
    EB.eligible = false;
    r = await route({ action: 'annulervendeur', orderId: CA, motif: 'BUYER_ASKED_CANCEL', totalVu: '98.00', confirme: true });
    dit(r.corps && r.corps.reason === 'refus-ebay' && posts(CAN).length === 0, 'A5. eBay ne la dit pas annulable ⇒ rien envoyé', JSON.stringify(r.corps));
    remettre(); EB.applique = false;
    r = await route({ action: 'annulervendeur', orderId: CA, motif: 'OUT_OF_STOCK_OR_CANNOT_FULFILL', totalVu: '98.00', confirme: true });
    dit(r.corps && r.corps.fait === false && r.corps.envoye === true && !ECRITS.some((e) => e.id === 'ebay_orders'), 'A6. envoyée mais pas relue CANCELED ⇒ « envoyé », la commande rangée n’est pas touchée', JSON.stringify(r.corps));
    remettre();
    r = await route({ action: 'annulervendeur', orderId: CA, motif: 'OUT_OF_STOCK_OR_CANNOT_FULFILL', totalVu: '98.00', confirme: true });
    const p = posts(CAN)[0];
    dit(p && p.corps.cancelReason === 'OUT_OF_STOCK_OR_CANNOT_FULFILL' && p.corps.buyerPaid === true && r.corps.fait === true && ECRITS.some((e) => e.id === 'ebay_orders') && r.corps.commandeRangee === true,
      'A7. son clic : annulée, relue CANCELED ⇒ « fait », la commande rangée marquée', `${JSON.stringify(p && p.corps)} ${JSON.stringify(r.corps)}`);
    dit(ECRITS.some((e) => e.id === 'ebay_agent_journal'), 'J1. le geste confirmé est journalisé (« Ce que VRM a fait »)', JSON.stringify(ECRITS.map((e) => e.id)));
  });

  await essai('X', async () => {
    dit(!APPELS.some((a) => /\/sell\/logistics\/|initiate_shipping_label|shipping_label/.test(a.chemin)), 'X1. §2.8 : aucune étiquette achetée (ni Logistics, ni étiquette retour)');
    const mod = sansCommentaires(fs.readFileSync(path.join(racine, 'api/_lib/ebay-tout.js'), 'utf8'));
    dit(!/logistics|initiate_shipping_label|shipping_quote/i.test(mod), 'X2. le module n’appelle aucune API d’achat d’étiquette');
  });

  await essai('U', async () => {
    const g = sansCommentaires(fs.readFileSync(path.join(racine, 'src/ebayGestion.jsx'), 'utf8'));
    dit(/<ReclamationsEbay\s/.test(g) && /<RetourRecuEbay\s/.test(g) && /<AnnulerCommandeEbay\s/.test(g), 'U1. les trois gestes sont montés (retours, commande)');
    const c = sansCommentaires(fs.readFileSync(path.join(racine, 'src/ebay/GestesApresVenteEbay.jsx'), 'utf8'));
    const iC = c.indexOf('await confirm('), iA = c.indexOf('appelerEbay(action');
    dit(iC > 0 && iA > iC, 'U2. chaque geste passe par SA confirmation avant l’appel');
    dit(/confirme:\s*true/.test(c) && !/appelerEbay\('(reclamationsuivi|reclamationrembourser|retourrecu|annulervendeur)'/.test(c), 'U3. aucun geste d’écriture n’est appelé hors du chemin confirmé');
  });
  return { ko, out };
}

const MUTATIONS = {
  'plusieurs-choisi': ['api/_lib/ebay-tout.js', 'return vus.size === 1 ?', 'return vus.size >= 1 ?'],
  'sans-clic': ['api/_lib/ebay-tout.js', "if (!b || b.confirme !== true) return echec('Confirme : rien n’a été envoyé.', 400, 'confirmation');\n    const id = String(b.inquiryId", 'const id = String(b.inquiryId'],
  'fait-sans-relire': ['api/_lib/ebay-tout.js', 'return succes({ fait: vu,', 'return succes({ fait: true,'],
  'suivi-tape': ['api/_lib/ebay-tout.js', 'trackingNumber: s.numero } });', 'trackingNumber: String(b.suivi || s.numero) } });'],
  'montant-pas-relu': ['api/_lib/ebay-tout.js', 'if (enCentimes(m.value) !== enCentimes(b.montantVu) || m.currency !== b.devise) return', 'if (false) return'],
  'sans-eligibilite': ['api/_lib/ebay-tout.js', "if (!e.oui) return echec('eBay refuse l’annulation de cette commande.', 409, 'refus-ebay');", ''],
  'annulee-sans-preuve': ['api/_lib/ebay-tout.js', "const fait = !!apres && maj(apres.cancelStatus && apres.cancelStatus.cancelState) === 'CANCELED';", 'const fait = true;'],
  'non-journalise': ['api/ebay.js', "'retourrecu','annulervendeur',", "'retourrecu',"],
  'debranche': ['src/ebayGestion.jsx', '  <ReclamationsEbay compte={compte} headers={headers} confirm={confirm}/>\n', ''],
};
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-tout-'));
  for (const sous of ['api', 'src']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  const [f, a, b] = MUTATIONS[mut];
  const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
  if (!t.includes(a)) throw new Error(`ancre absente dans ${f}`);
  fs.writeFileSync(p, t.replace(a, b));
  return d;
}
function arbreAvant() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-tout-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', 'origin/main', 'api', 'src'], { cwd: RACINE, maxBuffer: 1 << 28 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
(async () => {
  if (process.argv.includes('--avant')) { const { ko, out } = await verifier(arbreAvant()); out.forEach((l) => console.log(l)); console.log(`\norigin/main : ${ko} rouge(s) (attendu : beaucoup)`); process.exit(ko ? 0 : 1); }
  if (!process.argv.includes('--prouve')) {
    const { ko, out } = await verifier(RACINE);
    out.forEach((l) => console.log(l));
    console.log(`\n${out.length - ko} contrôle(s) OK, ${ko} en échec`);
    process.exit(ko ? 1 : 0);
  }
  let vertes = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let d; try { d = copie(m); } catch (e) { console.log(`KO  ${m} : ${e.message}`); vertes++; continue; }
    const { ko, out } = await verifier(d);
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
