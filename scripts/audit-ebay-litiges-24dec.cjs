// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : eBAY — LITIGES DANS VRM, LITIGE DE PAIEMENT ACCEPTÉ, TRANSPORTEUR AJOUTÉ, PAYS EXCLUS (24 déc. 2026, lot ebay-litiges)
//        node scripts/audit-ebay-litiges-24dec.cjs            (le dépôt)
//        node scripts/audit-ebay-litiges-24dec.cjs --prouve   (chaque mutation doit rougir)
//        node scripts/audit-ebay-litiges-24dec.cjs --avant    (l'arbre d'avant le lot doit rougir)
//  La VRAIE route `api/ebay.js` (§4.10 : une fonction serverless n'est vérifiée que si un banc l'EXÉCUTE) contre un FAUX eBay
//  (Fulfillment payment_dispute, Account fulfillment_policy, Trading GeteBayDetails) et une fausse base. Données INVENTÉES.
//  On exige :
//    L  litige de PAIEMENT : relu (`crmlitige`) ; « accepter » (`crmaccepter`) seulement sur SON clic confirmé, relu juste
//       avant : eBay attend le vendeur, propose ACCEPT, ne demande AUCUNE pièce, même montant que celui VU ; envoyé avec SA
//       version, SANS adresse de retour ; « fait » seulement relu ; réponse perdue ⇒ « incertain » ;
//    C  « Répondre » : un retour / un litige de paiement / une réclamation s'ouvre DANS VRM (src/ebay/litigeCible.js : une
//       demande, prise une fois, par SON compte, fraîche) ; un « cas » garde le lien eBay ; le retour de l'écran Litiges porte
//       `vrm` (src/litiges.js) ;
//    E  livraison : les transporteurs et pays d'eBay lus (GeteBayDetails) ; « ajouter un transporteur » seulement un service
//       de la liste d'eBay, à un prix > 0 payé par l'acheteur, jamais `freeShipping` ; « exclure des pays » seulement des pays
//       de la liste d'eBay ⇒ `regionExcluded` ; confirmé ; « fait » relu ; jamais d'appel d'achat d'étiquette (§2.8) ;
//    A  aucune 13e fonction `api/` (les gestes passent par `api/ebay.js`) ;
//    M  mutations : chaque règle affaiblie sur une copie ⇒ au moins un contrôle ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const AVANT = 'd4755cac0';   // la tête d'avant le lot (train app 7)
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';

let ROWS, APPELS, EB;
const remettre = () => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: Date.now(), site: 'FR', ajouteLe: Date.now() - 300 * 864e5, vuLe: Date.now() }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: Date.now() - 10 * 864e5, refresh_expires_days: 548 },
    ebay_orders: { orders: [] },
  };
  APPELS = [];
  EB = { litiges: {}, accepte: 'ok', politiques: {}, details: 'ok' };
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
const DETAILS = '<GeteBayDetailsResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack>'
  + '<ShippingServiceDetails><Description>Colissimo domicile</Description><ShippingService>FR_ColissimoLabel</ShippingService><ShippingCarrier>Colissimo</ShippingCarrier><ServiceType>Flat</ServiceType><ValidForSellingFlow>true</ValidForSellingFlow></ShippingServiceDetails>'
  + '<ShippingServiceDetails><Description>Mondial Relay</Description><ShippingService>FR_MondialRelay</ShippingService><ShippingCarrier>Mondial Relay</ShippingCarrier><ServiceType>Flat</ServiceType><ValidForSellingFlow>true</ValidForSellingFlow></ShippingServiceDetails>'
  + '<ShippingServiceDetails><Description>Colissimo international</Description><ShippingService>FR_ColissimoInternational</ShippingService><InternationalService>true</InternationalService><ServiceType>Flat</ServiceType><ValidForSellingFlow>true</ValidForSellingFlow></ShippingServiceDetails>'
  + '<ShippingServiceDetails><Description>Ancien service</Description><ShippingService>FR_Ancien</ShippingService><ServiceType>Flat</ServiceType><ValidForSellingFlow>false</ValidForSellingFlow></ShippingServiceDetails>'
  + '<ExcludeShippingLocationDetails><Description>Russie</Description><Location>RU</Location><Region>Eastern Europe</Region></ExcludeShippingLocationDetails>'
  + '<ExcludeShippingLocationDetails><Description>Brésil</Description><Location>BR</Location><Region>South America</Region></ExcludeShippingLocationDetails>'
  + '<ExcludeShippingLocationDetails><Description>Boîte postale</Description><Location>PO_Box</Location><Region>Domestic Location</Region></ExcludeShippingLocationDetails>'
  + '</GeteBayDetailsResponse>';
const POLITIQUE = () => ({ fulfillmentPolicyId: '6200000001', name: 'Standard', marketplaceId: 'EBAY_FR', categoryTypes: [{ name: 'ALL_EXCLUDING_MOTORS_VEHICLES' }], handlingTime: { unit: 'DAY', value: 2 },
  shippingOptions: [{ optionType: 'DOMESTIC', costType: 'FLAT_RATE', shippingServices: [{ shippingServiceCode: 'FR_ColissimoLabel', shippingCost: { value: '6.50', currency: 'EUR' }, freeShipping: false, sortOrder: 1 }] }],
  shipToLocations: { regionIncluded: [{ regionName: 'FR' }], regionExcluded: [{ regionName: 'PO_Box' }] } });
global.fetch = async (url, opts = {}) => {
  const u = String(url), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: 'AT', expires_in: 7200 });
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const ud = decodeURIComponent(u);
    const id = (/id=eq\.([^&]*)/.exec(ud) || [])[1];
    if (opts.method && opts.method !== 'GET') {
      let corps = null; try { corps = JSON.parse(opts.body); } catch (_) {}
      const ligne = Array.isArray(corps) ? corps[0] : corps; const lid = id || (ligne && ligne.id);
      if (lid && ligne && ligne.data) ROWS[lid] = JSON.parse(JSON.stringify(ligne.data));
      return opts.method === 'PATCH' ? json([{ id: lid }]) : json([], 201);
    }
    if (/select=owner&limit=1/.test(ud)) return json([{ owner: PROPRIO }]);
    if (!id || !(id in ROWS)) return json([]);
    const sel = (/[?&]select=([^&]*)/.exec(ud) || [])[1] || 'data';
    if (/^rev:/.test(sel)) return json([{ rev: ROWS[id].rev != null ? String(ROWS[id].rev) : null }]);
    if (/->>/.test(sel)) { const o = {}; for (const p of sel.split(',')) { const m = /^(?:([^:]+):)?data->>(\w+)$/.exec(p); if (m) o[m[1] || m[2]] = ROWS[id][m[2]] == null ? null : String(ROWS[id][m[2]]); } return json([o]); }
    return json([{ data: ROWS[id] }]);
  }
  if (u.includes('/ws/api.dll')) {
    const nom = h['X-EBAY-API-CALL-NAME'] || '';
    APPELS.push({ nom, corps: String(opts.body || '') });
    if (nom === 'GeteBayDetails') return EB.details === 'panne' ? new Response('<html>503</html>', { status: 503 }) : xml(DETAILS);
    return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
  }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    const p = new URL(u).pathname, m = opts.method || 'GET';
    APPELS.push({ chemin: p, methode: m, corps: opts.body || '' });
    let r;
    if ((r = /^\/sell\/fulfillment\/v1\/payment_dispute\/([^/]+)\/accept$/.exec(p))) {
      if (EB.accepte === 'panne') return new Response('', { status: 503 });
      const d = EB.litiges[r[1]]; if (d && EB.accepte !== 'sans-effet') { d.paymentDisputeStatus = 'UNDER_REVIEW'; d.sellerResponse = 'ACCEPT'; delete d.availableChoices; }
      return new Response(null, { status: 204 });
    }
    if ((r = /^\/sell\/fulfillment\/v1\/payment_dispute\/([^/]+)$/.exec(p))) return EB.litiges[r[1]] ? json(EB.litiges[r[1]]) : json({}, 404);
    if (p === '/sell/account/v1/fulfillment_policy' && m === 'GET') return json({ fulfillmentPolicies: Object.values(EB.politiques) });
    if ((r = /^\/sell\/account\/v1\/fulfillment_policy\/(\d+)$/.exec(p))) {
      if (m === 'PUT') { const c = JSON.parse(opts.body); EB.politiques[r[1]] = { ...c, fulfillmentPolicyId: r[1] }; return json({ ...c, fulfillmentPolicyId: r[1] }); }
      return EB.politiques[r[1]] ? json(EB.politiques[r[1]]) : json({}, 404);
    }
    return json({}, 404);
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
const imp = (racine, f) => import(pathToFileURL(path.join(racine, f)).href + '?t=' + Math.random());
async function charger(racine) {
  const mod = await imp(racine, 'api/ebay.js');
  const route = (body) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res).then(() => res); };
  return { route };
}
const accepts = () => APPELS.filter((a) => /\/accept$/.test(a.chemin || ''));
const puts = () => APPELS.filter((a) => a.methode === 'PUT' && /fulfillment_policy/.test(a.chemin || ''));
const LITIGE = (o = {}) => ({ paymentDisputeId: 'PD-77', paymentDisputeStatus: 'ACTION_NEEDED', availableChoices: ['ACCEPT', 'CONTEST'], revision: 4, amount: { value: '89.00', currency: 'EUR' }, reason: 'ITEM_NOT_RECEIVED', orderId: '27-00001-00001', ...o });

async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || !d ? '' : '  → ' + String(d).slice(0, 260))); if (!c) ko++; };
  const essai = async (t, f) => { try { await f(); } catch (e) { dit(false, t + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 2).join(' ') : e); } };
  let route; try { ({ route } = await charger(racine)); } catch (e) { dit(false, 'la route se charge', e.message); return { ko, out }; }

  // ── L : le litige de paiement ──
  await essai('L', async () => {
    remettre(); EB.litiges['PD-77'] = LITIGE();
    const d = await route({ action: 'crmlitige', sorte: 'paiement', id: 'PD-77' });
    dit(d.corps && d.corps.ok && d.corps.litige && d.corps.litige.acceptable === true && d.corps.litige.pieces === 0, 'L1. le détail relu dit « acceptable » : ACTION_NEEDED, ACCEPT proposé, aucune pièce', JSON.stringify(d.corps));
    const a0 = await route({ action: 'crmaccepter', id: 'PD-77', montantVu: { value: '89.00', currency: 'EUR' } });
    dit(a0.corps && a0.corps.reason === 'confirmation' && !accepts().length, 'L2. accepter sans SON clic confirmé : rien n’est envoyé', JSON.stringify(a0.corps));
    EB.litiges['PD-77'] = LITIGE({ evidenceRequests: [{ evidenceId: 'E1', evidenceType: 'PROOF_OF_DELIVERY' }] });
    const dp = await route({ action: 'crmlitige', sorte: 'paiement', id: 'PD-77' });
    const a1 = await route({ action: 'crmaccepter', id: 'PD-77', montantVu: { value: '89.00', currency: 'EUR' }, confirme: true });
    dit(dp.corps.litige && dp.corps.litige.acceptable === false && dp.corps.litige.raison === 'pieces' && a1.corps.reason === 'pieces' && !accepts().length, 'L3. eBay demande une pièce : « accepter » n’existe pas, rien n’est envoyé', JSON.stringify(a1.corps));
    EB.litiges['PD-77'] = LITIGE({ availableChoices: ['CONTEST'] });
    const a2 = await route({ action: 'crmaccepter', id: 'PD-77', montantVu: { value: '89.00', currency: 'EUR' }, confirme: true });
    dit(a2.corps.reason === 'choix' && !accepts().length, 'L4. eBay ne propose pas ACCEPT : rien n’est envoyé', JSON.stringify(a2.corps));
    EB.litiges['PD-77'] = LITIGE({ paymentDisputeStatus: 'UNDER_REVIEW' });
    const a3 = await route({ action: 'crmaccepter', id: 'PD-77', montantVu: { value: '89.00', currency: 'EUR' }, confirme: true });
    dit(a3.corps.reason === 'etat' && !accepts().length, 'L5. eBay n’attend plus le vendeur : rien n’est envoyé', JSON.stringify(a3.corps));
    EB.litiges['PD-77'] = LITIGE({ amount: { value: '120.00', currency: 'EUR' } });
    const a4 = await route({ action: 'crmaccepter', id: 'PD-77', montantVu: { value: '89.00', currency: 'EUR' }, confirme: true });
    dit(a4.corps.reason === 'montant-change' && !accepts().length, 'L6. le montant a changé chez eBay : rien n’est envoyé', JSON.stringify(a4.corps));
    EB.litiges['PD-77'] = LITIGE();
    const a5 = await route({ action: 'crmaccepter', id: 'PD-77', montantVu: { value: '89.00', currency: 'EUR' }, confirme: true });
    const env = accepts()[0]; let corps = null; try { corps = JSON.parse(env && env.corps); } catch (_) {}
    dit(a5.corps.ok && a5.corps.accepte && a5.corps.verifie === true && accepts().length === 1 && corps && corps.revision === 4 && !('returnAddress' in corps), 'L7. accepté : relu, envoyé avec SA version, sans adresse de retour, « fait » relu', JSON.stringify({ r: a5.corps, corps }));
    remettre(); EB.litiges['PD-77'] = LITIGE(); EB.accepte = 'sans-effet';
    const a7 = await route({ action: 'crmaccepter', id: 'PD-77', montantVu: { value: '89.00', currency: 'EUR' }, confirme: true });
    dit(a7.corps.ok && a7.corps.verifie === false, 'L9. eBay a répondu mais le litige relu n’a pas bougé : « envoyé », jamais « fait »', JSON.stringify(a7.corps));
    remettre(); EB.litiges['PD-77'] = LITIGE(); EB.accepte = 'panne';
    const a6 = await route({ action: 'crmaccepter', id: 'PD-77', montantVu: { value: '89.00', currency: 'EUR' }, confirme: true });
    dit(a6.code === 504 && a6.corps.reason === 'incertain', 'L8. eBay muet après l’envoi : « incertain », jamais « fait »', JSON.stringify(a6.corps));
  });

  // ── C : « Répondre » ouvre CE litige dans VRM ──
  await essai('C', async () => {
    let C; try { C = await imp(racine, 'src/ebay/litigeCible.js'); } catch (e) { dit(false, 'C0. src/ebay/litigeCible.js se charge', e.message); return; }
    const t0 = 1_000_000;
    dit(C.vrmSaitRepondre({ sorte: 'retour', id: '5001' }) && C.vrmSaitRepondre({ sorte: 'paiement', id: 'PD-77' }) && C.vrmSaitRepondre({ sorte: 'reclamation', id: '7001' }) && !C.vrmSaitRepondre({ sorte: 'cas', id: '9001' }) && !C.vrmSaitRepondre({ sorte: 'retour', id: 'x' }),
      'C1. retour, litige de paiement, réclamation ⇒ dans VRM ; un « cas » ou un n° illisible ⇒ le lien eBay');
    C.demanderLitigeEbay({ sorte: 'retour', id: '5001', compte: 'bbbbbbbbbbbbbbbb' }, t0);
    const autre = C.prendreLitigeEbay('principal', t0 + 10);
    const sien = C.prendreLitigeEbay('bbbbbbbbbbbbbbbb', t0 + 20);
    const encore = C.prendreLitigeEbay('bbbbbbbbbbbbbbbb', t0 + 30);
    dit(autre === null && sien && sien.sorte === 'retour' && sien.id === '5001' && encore === null, 'C2. la demande est prise UNE fois, par SON compte seulement', JSON.stringify({ autre, sien, encore }));
    C.demanderLitigeEbay({ sorte: 'paiement', id: 'PD-77', compte: 'principal' }, t0);
    dit(C.prendreLitigeEbay('principal', t0 + C.DEMANDE_MAX_MS + 1) === null, 'C3. une demande périmée n’ouvre rien');
    let L; try { L = await imp(racine, 'src/litiges.js'); } catch (e) { dit(false, 'C4. src/litiges.js se charge', e.message); return; }
    const g = L.gesteDe({ plateforme: 'ebay', returnId: '5001', compte: 'principal' });
    dit(g && g.vrm && g.vrm.sorte === 'retour' && g.vrm.id === '5001' && /ReturnDetails\?returnId=5001/.test(g.url), 'C4. le retour eBay de l’écran Litiges porte `vrm` (et garde le lien eBay)', JSON.stringify(g));
  });

  // ── E : la livraison ──
  await essai('E', async () => {
    remettre(); EB.politiques['6200000001'] = POLITIQUE();
    const c = await route({ action: 'expeditionchoix' });
    const codes = c.corps && Array.isArray(c.corps.services) ? c.corps.services.map((s) => (s.international ? 'I:' : 'D:') + s.code) : [];
    const pays = c.corps && Array.isArray(c.corps.pays) ? c.corps.pays.map((p) => p.code) : [];
    dit(c.corps.ok && codes.includes('D:FR_MondialRelay') && codes.includes('I:FR_ColissimoInternational') && !codes.includes('D:FR_Ancien') && pays.join(',') === 'RU,BR', 'E1. transporteurs et pays lus chez eBay (service fermé à la vente écarté, « PO_Box » n’est pas un pays)', JSON.stringify(c.corps));
    remettre(); EB.details = 'panne';
    const cp = await route({ action: 'expeditionchoix' });
    dit(!cp.corps.ok && cp.corps.reason === 'pas-su', 'E2. eBay muet : « pas su », jamais une liste vide', JSON.stringify(cp.corps));
    const lire = async () => { const l = await route({ action: 'expeditionlire' }); return l.corps.regles[0]; };
    const vu = (r) => ({ nom: r.nom, delai: r.delai, services: r.services.map((s) => ({ code: s.code, international: s.international, prixC: s.prixC, offert: s.offert })), exclus: r.exclus });
    remettre(); EB.politiques['6200000001'] = POLITIQUE();
    let r0 = await lire();
    const s0 = await route({ action: 'expeditionmodifier', politiqueId: r0.id, avantVu: vu(r0), changements: { ajouter: { 'D:FR_MondialRelay': 450 } } });
    dit(s0.corps.reason === 'confirmation' && !puts().length, 'E3. ajouter un transporteur sans SON clic confirmé : rien', JSON.stringify(s0.corps));
    const s1 = await route({ action: 'expeditionmodifier', politiqueId: r0.id, avantVu: vu(r0), changements: { ajouter: { 'D:FR_Invente': 450 } }, confirme: true });
    dit(!s1.corps.ok && !puts().length, 'E4. un service absent de la liste d’eBay : rien n’est envoyé', JSON.stringify(s1.corps));
    const s2 = await route({ action: 'expeditionmodifier', politiqueId: r0.id, avantVu: vu(r0), changements: { ajouter: { 'D:FR_MondialRelay': 0 } }, confirme: true });
    dit(!s2.corps.ok && !puts().length, 'E5. un transporteur ajouté à 0 € (« livraison gratuite ») : refusé, rien n’est envoyé (§2.8)', JSON.stringify(s2.corps));
    const s3 = await route({ action: 'expeditionmodifier', politiqueId: r0.id, avantVu: vu(r0), changements: { ajouter: { 'D:FR_MondialRelay': 450 }, exclure: ['RU'] }, confirme: true });
    const corps = puts()[0] ? JSON.parse(puts()[0].corps) : null;
    const svc = corps ? corps.shippingOptions[0].shippingServices.find((x) => x.shippingServiceCode === 'FR_MondialRelay') : null;
    const ex = corps ? corps.shipToLocations.regionExcluded : [];
    dit(s3.corps.ok && s3.corps.fait === true && svc && svc.shippingCost.value === '4.50' && svc.freeShipping === false && ex.some((x) => x.regionName === 'RU' && x.regionType === 'COUNTRY') && ex.some((x) => x.regionName === 'PO_Box'),
      'E6. transporteur ajouté (4,50 € payés par l’acheteur, jamais offert) et Russie exclue (le reste gardé) ; « fait » relu', JSON.stringify({ r: s3.corps, svc, ex }));
    dit(!puts().some((p) => /"freeShipping":true/.test(p.corps)), 'E7. aucune requête n’a posé « livraison gratuite »');
    r0 = await lire();
    const s4 = await route({ action: 'expeditionmodifier', politiqueId: r0.id, avantVu: vu(r0), changements: { exclure: ['ZZ'] }, confirme: true });
    dit(!s4.corps.ok && puts().length === 1, 'E8. un pays absent de la liste d’eBay : rien n’est envoyé', JSON.stringify(s4.corps));
    const s5 = await route({ action: 'expeditionmodifier', politiqueId: r0.id, avantVu: vu(r0), changements: { inclure: ['RU'], exclure: ['BR'] }, confirme: true });
    const r1 = await lire();
    dit(s5.corps.ok && s5.corps.fait && r1.exclus.includes('BR') && !r1.exclus.includes('RU') && r1.exclus.includes('PO_BOX'), 'E9. Russie remise, Brésil exclu, relu chez eBay', JSON.stringify({ r: s5.corps, exclus: r1.exclus }));
    const s6 = await route({ action: 'expeditionmodifier', politiqueId: r0.id, avantVu: vu(r0), changements: { exclure: ['RU'] }, confirme: true });
    dit(s6.corps.reason === 'regle-changee', 'E10. les pays VUS ne sont plus ceux d’eBay : rien n’est envoyé', JSON.stringify(s6.corps));
    dit(!APPELS.some((a) => /\/sell\/logistics\//.test(a.chemin || '')), 'E11. aucun appel d’achat d’étiquette (§2.8)');
  });

  // ── A : aucune 13e fonction ──
  const fonctions = fs.readdirSync(path.join(racine, 'api')).filter((f) => f.endsWith('.js'));
  dit(fonctions.length <= 12, `A1. ${fonctions.length} fonctions dans api/ (12 au plus)`);
  return { ko, out };
}

const MUTATIONS = {
  'accepter-sans-clic': ['api/_lib/ebay-crm.js', "  async function accepterPaiement(b, ctx) {\n    if (b.confirme !== true) return", "  async function accepterPaiement(b, ctx) {\n    if (false) return"],
  'pieces-ignorees': ['api/_lib/ebay-crm.js', "!choix.includes('ACCEPT') ? 'choix' : pieces !== 0 ? 'pieces' :", "!choix.includes('ACCEPT') ? 'choix' :"],
  'choix-ignore': ['api/_lib/ebay-crm.js', "!choix.includes('ACCEPT') ? 'choix' :", ''],
  'montant-pas-compare': ['api/_lib/ebay-crm.js', "    if (!d.montant || d.montant.value !== vu.value || d.montant.currency !== vu.currency) return", '    if (false) return'],
  'fait-sans-relire': ['api/_lib/ebay-crm.js', "verifie: !!r && (r.reponse === 'ACCEPT' || r.etat !== 'ACTION_NEEDED')", 'verifie: true'],
  'incertain-pris-pour-refus': ['api/_lib/ebay-crm.js', "if (!w.ok) return w.coupure || w.status >= 500 ? echec('eBay n’a pas répondu — je ne sais pas si le litige est accepté.", "if (!w.ok) return false ? echec('eBay n’a pas répondu — je ne sais pas si le litige est accepté."],
  'cas-dans-vrm': ['src/ebay/litigeCible.js', "export const SORTES_VRM = Object.freeze(['retour', 'paiement', 'reclamation']);", "export const SORTES_VRM = Object.freeze(['retour', 'paiement', 'reclamation', 'cas']);"],
  'demande-pour-tous': ['src/ebay/litigeCible.js', "  if (!d || d.compte !== String(compte || 'principal')) return null;", '  if (!d) return null;'],
  'service-hors-liste': ['api/_lib/ebay-expedition.js', "    if (!catalogue.services.some((s) => s.code === code && s.international === inter)) return { err: 'service-inconnu' };", ''],
  'ajout-gratuit': ['api/_lib/ebay-expedition.js', "    const n = Number(v); if (!Number.isInteger(n) || n < 1 || n > 100000) return { err: 'prix' };\n    if (out.prix[k] != null", "    const n = Number(v); if (!Number.isInteger(n) || n < 0 || n > 100000) return { err: 'prix' };\n    if (out.prix[k] != null"],
  'pays-hors-liste': ['api/_lib/ebay-expedition.js', "    if ([...(ch.exclure || []), ...(ch.inclure || [])].some((c) => !connus.has(c))) return { err: 'pays-inconnu' };", ''],
  'pays-vus-ignores': ['api/_lib/ebay-expedition.js', "  if (Array.isArray(v.exclus) && [...v.exclus]", '  if (false && Array.isArray(v.exclus) && [...v.exclus]'],
  'exclusions-ecrasees': ['api/_lib/ebay-expedition.js', "    const garde = avant.filter(", "    const garde = [].filter("],
};
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-litiges-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(d, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true, filter: (s) => !/\/(node_modules|dist)(\/|$)/.test(s) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  const [f, a, b] = MUTATIONS[mut];
  const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
  if (!t.includes(a)) throw new Error(`ancre absente dans ${f}`);
  fs.writeFileSync(p, t.replace(a, b));
  return d;
}
function arbreAvant() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-litiges-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', AVANT, 'api', 'src'], { cwd: RACINE, maxBuffer: 1 << 29 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
(async () => {
  if (process.argv.includes('--avant')) { const d = arbreAvant(); const { ko, out } = await verifier(d); out.forEach((l) => console.log(l)); fs.rmSync(d, { recursive: true, force: true }); console.log(`\nArbre d'avant : ${ko} rouge(s) (attendu : beaucoup)`); process.exit(ko ? 0 : 1); }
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
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
