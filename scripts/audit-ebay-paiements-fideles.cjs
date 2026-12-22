// AUDIT : eBay — paiements en attente, acheteurs qui reviennent, lien fournitures (9 déc. 2026,
// lot ebay-paiements-fideles ; récit : docs/passation/2026-12-09-ebay-paiements-fideles.md).
// EXÉCUTE la vraie route `api/ebay.js` (§4.10) contre un FAUX eBay à la forme de la documentation
// (Finances API : seller_funds_summary, payout, transaction filtré FUNDS_ON_HOLD — appels SIGNÉS,
// signature VÉRIFIÉE par le faux eBay) et une fausse base. Aucun appel réel, données inventées.
//   node scripts/audit-ebay-paiements-fideles.cjs            (le code du dépôt : vert)
//   node scripts/audit-ebay-paiements-fideles.cjs --prouve   (chaque mutation doit rougir)
//   node scripts/audit-ebay-paiements-fideles.cjs --avant    (origin/main : doit rougir)
// On exige :
//   P. `paiements` : retenu lu (montant, raison = texte d'eBay, libération = date écrite par eBay,
//      sinon « pas su ») ; prochain versement = le versement LANCÉ, avec sa date ; derniers = arrivés,
//      plus récent d'abord ; une autre devise À PART, jamais additionnée ; couverture dite (entière /
//      partielle) ; solde pas lu ⇒ ok:false sans aucun chiffre ; détail pas lu ⇒ null + raison, jamais
//      [] ; tout signé, GET seulement, rien écrit en base, aucun acheteur rendu ;
//   F. acheteurs qui reviennent : par IDENTIFIANT eBay seul (casse ignorée, pseudo masqué jamais
//      regroupé, même nom ≠ même acheteur) ; annulée pas comptée ; paiement pas confirmé NOMMÉ, pas
//      compté ; nombre et dates ; information seule (aucun automatisme ne lit la fidélité) ;
//   U. écrans : « — » et « Réessayer » sur une lecture ratée, jamais « encaissé » ; la marque
//      « Revient » et ses dates ; le lien fournitures est un simple lien externe vers eBay (aucun
//      appel, aucun achat), du marché du vendeur ; textes en 5 langues, ≤ 8 mots, sans « paire ».
const path = require('path'), fs = require('fs'), os = require('os'), crypto = require('crypto');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const PROPRIO = '11111111-1111-1111-1111-111111111111';
process.env.VRM_OWNER_UID = PROPRIO;
process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
const MAINTENANT = Date.now(), JOUR = 86400000;
const iso = (t) => new Date(t).toISOString();

const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
process.env.EBAY_SIGNATURE_PRIVEE = privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64');
const JWE = 'eyJ.banc-jwe.cle-publique';
process.env.EBAY_SIGNATURE_JWE = JWE;

const cmd = (n, { acheteur, nom = 'Camille Durand', jours = 1, paye = 'PAID', annule = 'NONE_REQUESTED' } = {}) => ({
  orderId: `27-0000${String(n).padStart(4, '0')}-0000`, creationDate: new Date(MAINTENANT - jours * JOUR).toISOString(),
  buyer: { username: acheteur, buyerRegistrationAddress: { fullName: nom } },
  orderPaymentStatus: paye, orderFulfillmentStatus: 'FULFILLED', cancelStatus: { cancelState: annule },
  pricingSummary: { total: { value: '30.00', currency: 'EUR' } },
  lineItems: [{ lineItemId: String(9000 + n), legacyItemId: String(110000000000 + n), title: `Article ${n}`, quantity: 1 }],
});

let ROWS = {}, ECRITS = [], APPELS = [], EB = {};
const remettre = () => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', typeLuLe: MAINTENANT, site: 'FR', ajouteLe: MAINTENANT - 300 * JOUR, vuLe: MAINTENANT }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: MAINTENANT - 10 * JOUR, refresh_expires_days: 548 },
    ebay_orders: { orders: [
      cmd(1, { acheteur: 'Client_Fidele', jours: 40 }), cmd(2, { acheteur: 'client_fidele', jours: 10 }), cmd(3, { acheteur: 'CLIENT_FIDELE', jours: 2 }),
      cmd(4, { acheteur: 'client_fidele', jours: 1, annule: 'CANCELED' }),
      cmd(5, { acheteur: 'client_fidele', jours: 1, paye: 'PENDING' }),
      cmd(6, { acheteur: 'une_fois', jours: 5 }),
      cmd(7, { acheteur: 'c***e', jours: 6 }), cmd(8, { acheteur: 'c***e', jours: 7 }),
      cmd(9, { acheteur: 'homonyme_a', nom: 'Jean Martin', jours: 3 }), cmd(10, { acheteur: 'homonyme_b', nom: 'Jean Martin', jours: 4 }),
      cmd(11, { acheteur: 'annule_deux', jours: 3 }), cmd(12, { acheteur: 'annule_deux', jours: 2, annule: 'CANCELED' }),
    ] },
  };
  ECRITS = []; APPELS = [];
  EB = { solde: 'ok', payout: 'ok', retenues: 'ok', retenuTotal: '25.00' };
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
function signatureValide(url, opts) {
  const h = opts.headers || {};
  const si = h['Signature-Input'] || '', sg = h['Signature'] || '', jwe = h['x-ebay-signature-key'] || '';
  const m = /^sig1=(\((?:"[^"]+"\s?)+\);created=(\d+))$/.exec(si), s = /^sig1=:([A-Za-z0-9+/=]+):$/.exec(sg);
  if (!m || !s || jwe !== JWE) return false;
  const comps = [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
  const u = new URL(url);
  const val = { 'x-ebay-signature-key': jwe, '@method': String(opts.method || 'GET').toUpperCase(), '@path': u.pathname, '@authority': u.host };
  for (const c of ['x-ebay-signature-key', '@method', '@path', '@authority']) if (!comps.includes(c)) return false;
  const base = comps.map((c) => `"${c}": ${val[c]}`).concat(`"@signature-params": ${m[1]}`).join('\n');
  try { return crypto.verify(null, Buffer.from(base), publicKey, Buffer.from(s[1], 'base64')); } catch (_) { return false; }
}
const RETENUES = { total: 3, transactions: [
  { transactionId: 'H1', transactionType: 'SALE', transactionStatus: 'FUNDS_ON_HOLD', bookingEntry: 'CREDIT', orderId: '27-00000001-0000', buyer: { username: 'acheteur_secret' }, amount: { value: '15.00', currency: 'EUR' }, transactionDate: iso(MAINTENANT - 3 * JOUR), transactionMemo: 'Funds on hold until delivery is confirmed. Estimated release 2026-12-15.' },
  { transactionId: 'H2', transactionType: 'SALE', transactionStatus: 'FUNDS_ON_HOLD', bookingEntry: 'CREDIT', orderId: '27-00000002-0000', buyer: { username: 'acheteur_secret' }, amount: { value: '10.00', currency: 'EUR' }, transactionDate: iso(MAINTENANT - 2 * JOUR), transactionMemo: 'Funds on hold: new seller.' },
  { transactionId: 'H3', transactionType: 'SALE', transactionStatus: 'FUNDS_ON_HOLD', bookingEntry: 'CREDIT', orderId: '27-00000003-0000', buyer: { username: 'acheteur_secret' }, amount: { value: '40.00', currency: 'GBP' }, transactionDate: iso(MAINTENANT - 2 * JOUR), transactionMemo: 'Funds on hold.' },
] };
global.fetch = async (url, opts = {}) => {
  const u = String(url), ud = decodeURIComponent(u), h = opts.headers || {};
  if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
  if (u.includes('identity/v1/oauth2/token')) return json({ access_token: 'AT', expires_in: 7200 });
  // (21 déc., offres finales) le CRM lit l'offre : vrm_acces rend un OBJET (la forme réelle) ; paiements pas exigés ⇒ plan libre.
  if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false });
  if (u.includes('/rest/v1/rpc/')) return json(true);
  if (u.includes('/rest/v1/app_data')) {
    const id = (/id=eq\.([^&]*)/.exec(ud) || [])[1];
    if (opts.method && opts.method !== 'GET') { let c = null; try { c = JSON.parse(opts.body); } catch (_) {} const l = Array.isArray(c) ? c[0] : c; ECRITS.push({ id: id || (l && l.id) }); return opts.method === 'PATCH' ? json([{ id }]) : json([], 201); }
    if (/select=owner&limit=1/.test(ud)) return json([{ owner: PROPRIO }]);
    if (/id=like\.ebay_orders/.test(ud)) return json(Object.keys(ROWS).filter((k) => /^ebay_orders/.test(k)).map((k) => ({ id: k, orders: ROWS[k].orders })));
    if (!id || !(id in ROWS)) return json([]);
    const sel = (/[?&]select=([^&]*)/.exec(ud) || [])[1] || 'data';
    if (/^rev:/.test(sel)) return json([{ rev: ROWS[id].rev != null ? String(ROWS[id].rev) : null }]);
    if (/->>/.test(sel)) { const o = {}; for (const p of sel.split(',')) { const m = /^(?:([^:]+):)?data->>(\w+)$/.exec(p); if (m) o[m[1] || m[2]] = ROWS[id][m[2]] == null ? null : String(ROWS[id][m[2]]); } return json([o]); }
    return json([{ data: ROWS[id] }]);
  }
  if (u.includes('/ws/api.dll')) { const nom = h['X-EBAY-API-CALL-NAME'] || ''; APPELS.push({ hote: 'trading', nom, methode: 'POST' }); return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`); }
  if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
    const signe = !!h['Signature'];
    APPELS.push({ hote: new URL(u).host, chemin: new URL(u).pathname, requete: ud.split('?')[1] || '', methode: opts.method || 'GET', signe, valide: signe ? signatureValide(u, opts) : false });
    if (/\/sell\/finances\//.test(u)) {
      if (!u.startsWith('https://apiz.ebay.com/')) return json({ errors: [{ message: 'Not found' }] }, 404);
      if (!signe || !signatureValide(u, opts)) return json({ errors: [{ errorId: 215120, message: 'Signature validation failed' }] }, 403);
    }
    if (u.includes('/sell/finances/v1/seller_funds_summary')) return EB.solde === 'panne' ? json({}, 500) : json({ totalFunds: { value: '145.00', currency: 'EUR' }, availableFunds: { value: '80.00', currency: 'EUR' }, processingFunds: { value: '40.00', currency: 'EUR' }, fundsOnHold: { value: EB.retenuTotal, currency: 'EUR' } });
    if (u.includes('/sell/finances/v1/payout')) return EB.payout === 'panne' ? json({}, 500) : json({ total: 5, payouts: [
      { payoutId: 'P1', payoutStatus: 'SUCCEEDED', payoutDate: iso(MAINTENANT - 20 * JOUR), amount: { value: '60.00', currency: 'EUR' }, transactionCount: 2 },
      { payoutId: 'P2', payoutStatus: 'SUCCEEDED', payoutDate: iso(MAINTENANT - 6 * JOUR), amount: { value: '70.00', currency: 'EUR' }, transactionCount: 2, payoutInstrument: { instrumentType: 'BANK', accountLastFourDigits: '4321' } },
      { payoutId: 'P3', payoutStatus: 'INITIATED', payoutDate: iso(MAINTENANT - JOUR), amount: { value: '33.00', currency: 'EUR' }, transactionCount: 1 },
      { payoutId: 'P4', payoutStatus: 'SUCCEEDED', payoutDate: iso(MAINTENANT - 3 * JOUR), amount: { value: '99.00', currency: 'GBP' }, transactionCount: 1 },
      { payoutId: 'P5', payoutStatus: 'TERMINAL_FAILED', payoutDate: iso(MAINTENANT - 9 * JOUR), amount: { value: '12.00', currency: 'EUR' } } ] });
    if (u.includes('/sell/finances/v1/transaction')) {
      if (EB.retenues === 'panne') return json({}, 500);
      if (!/transactionStatus:\{FUNDS_ON_HOLD\}/.test(ud)) return json({ total: 0, transactions: [] });
      return json(RETENUES);
    }
    return json({}, 404);
  }
  return json({}, 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
async function charger(racine) {
  const mod = await import(pathToFileURL(path.join(racine, 'api', 'ebay.js')).href + '?t=' + Math.random());
  return (body) => { const res = faireRes(); return mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res).then(() => res); };
}
const lire = (racine, f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

async function verifier(racine) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || d === undefined ? '' : '  → ' + String(d).slice(0, 240))); if (!c) ko++; };
  let route;
  try { route = await charger(racine); } catch (e) { dit(false, 'la route se charge', e.message); return { ko, out }; }
  const essai = async (titre, f) => { try { await f(); } catch (e) { dit(false, titre + ' : exception', e && e.stack ? e.stack.split('\n').slice(0, 3).join(' ') : e); } };

  // ── P : les paiements en attente ─────────────────────────────────────────────
  await essai('P', async () => {
    remettre();
    const r = await route({ action: 'paiements' });
    const b = r.corps || {};
    dit(b.ok === true && b.retenu && b.retenu.v === 25 && b.retenu.c === 'EUR' && b.devise === 'EUR', 'P1. `paiements` rend l’argent retenu LU chez eBay (25,00 €)', JSON.stringify(b).slice(0, 300));
    const h1 = (b.retenues || []).find((x) => x.id === 'H1'), h2 = (b.retenues || []).find((x) => x.id === 'H2');
    dit(!!h1 && /delivery is confirmed/.test(h1.raison) && h1.liberation === '2026-12-15' && h1.orderId === '27-00000001-0000', 'P2. une retenue porte la raison d’eBay mot pour mot et SA date de libération', JSON.stringify(h1));
    dit(!!h2 && h2.liberation === null && /new seller/.test(h2.raison), 'P3. sans date écrite par eBay, la libération reste « pas su » (jamais devinée)', JSON.stringify(h2));
    dit(b.prochain && b.prochain.montant && b.prochain.montant.v === 33 && b.prochain.date && b.prochain.date.slice(0, 10) === iso(MAINTENANT - JOUR).slice(0, 10), 'P4. le prochain versement = le versement LANCÉ, avec sa date', JSON.stringify(b.prochain));
    dit(Array.isArray(b.derniers) && b.derniers.map((x) => x.id).join(',') === 'P2,P1', 'P5. les derniers versements = arrivés seulement, le plus récent d’abord, même devise', JSON.stringify((b.derniers || []).map((x) => x.id)));
    const gbp = (b.apart || []).find((a) => a.devise === 'GBP');
    dit(!!gbp && gbp.retenu === 40 && gbp.verse === 99 && !(b.retenues || []).some((x) => x.montant && x.montant.c !== 'EUR') && !(b.derniers || []).some((x) => x.montant.c !== 'EUR'), 'P6. une autre devise (GBP) est À PART, jamais mêlée à l’euro', JSON.stringify(b.apart));
    dit(b.couverture && b.couverture.entiere === true && b.couverture.somme === 25 && b.couverture.total === 25, 'P7. couverture dite : le détail lu explique tout le retenu', JSON.stringify(b.couverture));
    const fin = APPELS.filter((a) => /\/sell\/finances\//.test(a.chemin || ''));
    dit(fin.length >= 3 && fin.every((a) => a.hote === 'apiz.ebay.com' && a.signe && a.valide && a.methode === 'GET'), 'P8. chaque appel Finances part vers apiz.ebay.com, SIGNÉ (vérifié), en GET', JSON.stringify(fin.map((a) => [a.hote, a.signe, a.valide, a.methode])));
    dit(fin.some((a) => /transactionStatus:\{FUNDS_ON_HOLD\}/.test(a.requete)), 'P9. le détail des retenues est demandé à eBay par l’état FUNDS_ON_HOLD');
    dit(!ECRITS.filter((e) => !/^ebay_tokens/.test(e.id || '')).length && !APPELS.some((a) => a.methode !== 'GET' && a.hote !== 'trading'), 'P10. rien n’est écrit, ni en base (hors cache du jeton) ni chez eBay', JSON.stringify(ECRITS));
    dit(!JSON.stringify(b).includes('acheteur_secret'), 'P11. aucun acheteur dans la réponse');

    remettre(); EB.retenuTotal = '40.00';
    const r2 = await route({ action: 'paiements' });
    dit(r2.corps && r2.corps.couverture && r2.corps.couverture.entiere === false && r2.corps.couverture.somme === 25 && r2.corps.couverture.total === 40, 'P12. détail qui ne couvre pas tout ⇒ couverture PARTIELLE nommée (25 sur 40)', JSON.stringify(r2.corps && r2.corps.couverture));

    remettre(); EB.solde = 'panne';
    const r3 = await route({ action: 'paiements' });
    dit(r3.corps && r3.corps.ok === false && r3.corps.retenu === undefined && r3.corps.prochain === undefined && !!r3.corps.reason, 'P13. solde pas lu ⇒ ok:false et sa raison, AUCUN chiffre (jamais 0)', JSON.stringify(r3.corps));

    remettre(); EB.retenues = 'panne';
    const r4 = await route({ action: 'paiements' });
    const b4 = r4.corps || {};
    dit(b4.ok === true && b4.retenues === null && b4.couverture === null && b4.ko && b4.ko.retenues && b4.retenu && b4.retenu.v === 25 && b4.prochain && b4.prochain.montant.v === 33, 'P14. détail des retenues pas lu ⇒ null + raison (jamais []), le reste garde ce qui est lu', JSON.stringify(b4).slice(0, 300));

    remettre(); EB.payout = 'panne';
    const r5 = await route({ action: 'paiements' });
    dit(r5.corps && r5.corps.ok === true && r5.corps.prochain === null && r5.corps.derniers === null && r5.corps.ko && r5.corps.ko.versements, 'P15. versements pas lus ⇒ « pas su » nommé, jamais une liste vide', JSON.stringify(r5.corps && { p: r5.corps.prochain, d: r5.corps.derniers, ko: r5.corps.ko }));
  });

  // ── F : les acheteurs qui reviennent ─────────────────────────────────────────
  await essai('F', async () => {
    remettre();
    const r = await route({ action: 'crmacheteurs' });
    const l = (r.corps && r.corps.acheteurs) || [];
    const fid = l.find((a) => String(a.acheteur).toLowerCase() === 'client_fidele');
    dit(!!fid && fid.revient === true && fid.achats === 3, 'F1. un acheteur à 3 achats (identifiant eBay, casse ignorée) est marqué « revient »', JSON.stringify(fid));
    dit(!!fid && Array.isArray(fid.dates) && fid.dates.length === 3 && fid.dates.every((d, i, t) => !i || Date.parse(t[i - 1]) <= Date.parse(d)) && fid.dates[0].slice(0, 10) === iso(MAINTENANT - 40 * JOUR).slice(0, 10), 'F2. ses dates d’achat sont rendues, dans l’ordre', JSON.stringify(fid && fid.dates));
    dit(!!fid && fid.aVerifier === 1, 'F3. annulée pas comptée ; paiement pas confirmé NOMMÉ (à vérifier), pas compté', JSON.stringify(fid));
    const une = l.find((a) => a.acheteur === 'une_fois');
    dit(!!une && une.revient === false && une.achats === 1, 'F4. un seul achat ⇒ pas marqué', JSON.stringify(une));
    dit(!l.some((a) => String(a.acheteur).includes('*')), 'F5. un pseudo masqué n’est jamais regroupé (ni marqué)');
    const ha = l.find((a) => a.acheteur === 'homonyme_a'), hb = l.find((a) => a.acheteur === 'homonyme_b');
    dit(!!ha && !!hb && ha.revient === false && hb.revient === false, 'F6. même NOM, identifiants différents ⇒ deux acheteurs, aucun « revient »');
    const ad = l.find((a) => a.acheteur === 'annule_deux');
    dit(!!ad && ad.revient === false && ad.achats === 1, 'F7. une 2e commande annulée ne fait pas « revenir »', JSON.stringify(ad));
    const f = await route({ action: 'crmfiche', acheteur: 'client_fidele' });
    dit(f.corps && f.corps.fidelite && f.corps.fidelite.revient === true && f.corps.fidelite.achats === 3 && f.corps.fidelite.dates.length === 3, 'F8. la fiche de l’acheteur porte sa fidélité (nombre et dates)', JSON.stringify(f.corps && f.corps.fidelite));
    dit(!APPELS.some((a) => a.methode !== 'GET' && a.hote !== 'trading') && !APPELS.some((a) => a.hote === 'trading' && !/^Get/.test(a.nom)), 'F9. aucune écriture chez eBay (aucun message, aucune offre)', JSON.stringify(APPELS.map((a) => a.nom || a.chemin)));
    const crm = sansCommentaires(lire(racine, 'api/_lib/ebay-crm.js'));
    const regle = sansCommentaires(lire(racine, 'api/_lib/ebay-crm-regle.js'));
    const jugement = (/export function jugerAutomatisme[\s\S]*?\n\}/.exec(regle) || [''])[0];
    dit(!/revient|fidelite/i.test(jugement) && (crm.match(/fideliteAcheteur|\.revient\b/g) || []).length <= 2, 'F10. information SEULE : aucun automatisme ne lit la fidélité');
  });

  // ── U : les écrans et les textes ─────────────────────────────────────────────
  await essai('U', async () => {
    const esp = lire(racine, 'src/ebay/EspaceEbay.jsx');
    const pe = (/export function PaiementsEbay[\s\S]*?\n\}\n/.exec(esp) || [''])[0];
    const brancheKo = (/if \(!p \|\| p\.ok === false\) return \([\s\S]*?\n  \);/.exec(pe) || [''])[0];
    dit(/valeur="—"/.test(brancheKo) && /reessayer/.test(brancheKo) && !/valeur=\{?["']?0/.test(brancheKo), 'U1. lecture ratée : « — » et « Réessayer », jamais 0', brancheKo.slice(0, 200));
    dit(/<PaiementsEbay /.test((/export function ArgentEbay[\s\S]*?\n\}\n/.exec(esp) || [''])[0]), 'U2. les paiements en attente sont montrés dans Argent · eBay');
    const ar = sansCommentaires((/export function ArgentEbay[\s\S]*?\n\}\n/.exec(esp) || [''])[0]);
    dit(!/<CalendrierVersements/.test(ar) && /dejaMontres/.test(ar) && /autresVersements\.slice/.test(ar), 'U2b. Argent : un versement montré par « Paiements en attente » ne se répète pas (calendrier retiré, historique sans doublon)');
    dit(/data-ebp-apart/.test(pe) && /ebp\.apart\.pied/.test(pe), 'U3. une autre devise a son groupe à part');
    dit(/ebp\.couverture\.(entiere|partielle|enPartie|passu)/.test(pe), 'U4. la couverture est dite sous le retenu');
    const cl = lire(racine, 'src/crm/ClientsEbay.jsx'), fa = lire(racine, 'src/crm/FicheAcheteur.jsx');
    dit(/a\.revient \? tr\('crm\.revient\.sous'/.test(cl) && /data-crm-revient/.test(cl) && /crm\.fiche\.revient/.test(fa), 'U5. l’annuaire et la fiche marquent l’acheteur qui revient, avec ses dates');
    let lien = null;
    try { lien = await import(pathToFileURL(path.join(racine, 'src', 'ebay', 'fournitures.js')).href + '?t=' + Math.random()); } catch (_) {}
    const L = lien && lien.lienFournituresEbay;
    dit(!!L && L('www.ebay.com') === 'https://www.ebay.com/str/ebayshippingsupplies' && /^https:\/\/www\.ebay\.fr\/sch\//.test(L('www.ebay.fr')) && /^https:\/\/www\.ebay\.de\//.test(L('www.ebay.de')) && /^https:\/\/www\.ebay\.fr\//.test(L('exemple.test')), 'U6. le lien fournitures mène à eBay, sur le marché du vendeur (un inconnu retombe sur eBay.fr)', L ? [L('www.ebay.com'), L('www.ebay.fr'), L('exemple.test')].join(' ') : 'absent');
    const fe = (/export function FournituresEbay[\s\S]*?\n\}\n/.exec(esp) || [''])[0];
    dit(!!fe && /href=\{href\}/.test(fe) && !/onClick|appelerEbay|fetch\(/.test(fe) && /<FournituresEbay domaine=\{domaine\}/.test(esp) && /<TableauEbay [^>]*domaine=\{domaine\}/.test(lire(racine, 'src/App.jsx')), 'U7. fournitures : un SIMPLE lien externe (aucun appel, aucun achat), montré au tableau eBay');
    const cles = ['ebp.titre', 'ebp.versements', 'ebp.autresVersements', 'ebp.retenu', 'ebp.raison.passu', 'ebp.liberation', 'ebp.liberation.passu', 'ebp.couverture.entiere', 'ebp.couverture.partielle', 'ebp.prochain', 'ebp.prochain.sansDate', 'ebp.apart', 'ebp.apart.pied', 'ebp.pied', 'ebfo.titre', 'ebfo.lien', 'ebfo.detail', 'crm.revient', 'crm.revient.sous', 'crm.fiche.revient', 'crm.fiche.revient.pied'];
    const manque = [], longs = [], mots = [];
    for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
      const txt = lire(racine, `src/i18n/langues/${lg}/ebaytableau.js`) + lire(racine, `src/i18n/langues/${lg}/ebayCrm.js`);
      for (const k of cles) {
        const m = new RegExp('"' + k.replace(/\./g, '\\.') + '":\\s*("(?:[^"\\\\]|\\\\.)*"|\\{.*\\})').exec(txt);
        if (!m) { manque.push(lg + ':' + k); continue; }
        const vals = m[1].startsWith('{') ? Object.values(JSON.parse(m[1])) : [JSON.parse(m[1])];
        for (const v of vals) {
          const n = v.replace(/\{[a-z]+\}/gi, 'X').split(/[\s·]+/).filter((w) => /\p{L}|\d/u.test(w)).length;
          if (n > 8) longs.push(lg + ':' + k + ' (' + n + ')');
          if (/\bpaires?\b|pointure|sneaker|encaiss/i.test(v)) mots.push(lg + ':' + k);
        }
      }
    }
    dit(!manque.length, 'U8. chaque texte existe dans les 5 langues', manque.join(' '));
    // Une clé déjà prise ailleurs (« ebf.titre » = « Mes favoris eBay ») afficherait l'autre texte : chaque clé une seule fois.
    const tousFr = fs.readdirSync(path.join(racine, 'src/i18n/langues/fr')).filter((f) => f.endsWith('.js')).map((f) => lire(racine, 'src/i18n/langues/fr/' + f)).join('\n') + lire(racine, 'src/i18n/langues/fr.js') + lire(racine, 'src/i18n/langues/fr-reste.js');
    const doubles = cles.filter((k) => (tousFr.match(new RegExp('["\']' + k.replace(/\./g, '\\.') + '["\']\\s*:', 'g')) || []).length !== 1);
    dit(!doubles.length, 'U8b. aucune clé de texte n’en écrase une autre (chaque clé une seule fois)', doubles.join(' '));
    dit(!longs.length, 'U9. une phrase par bloc, 8 mots au plus', longs.join(' '));
    dit(!mots.length && !/encaiss/i.test(sansCommentaires(pe + fe)), 'U10. ni « paire », ni « pointure », ni « encaissé »', mots.join(' '));
    const nv = lire(racine, 'src/nouveautes.js');
    dit(/id: 'ebay-paiements-fideles'/.test(nv), 'U11. une ligne dans « Quoi de neuf »');
  });
  return { ko, out };
}

const MUTATIONS = {
  'liberation-devinee': ['api/_lib/ebay-paiements.js', "  if (!m) return null;\n  const t = Date.parse", "  if (!m) return new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);\n  const t = Date.parse"],
  'raison-oubliee': ['api/_lib/ebay-paiements.js', '      raison: memo,', "      raison: '',"],
  'prochain-arrive': ['api/_lib/ebay-paiements.js', "principaux.filter((p) => p.statut === 'INITIATED')", "principaux.filter((p) => p.statut === 'SUCCEEDED')"],
  'devise-melangee': ['api/_lib/ebay-paiements.js', "      if (devise && r.montant.c !== devise) { const a = aPart(r.montant.c);", "      if (false) { const a = aPart(r.montant.c);"],
  'couverture-toujours-entiere': ['api/_lib/ebay-paiements.js', '&& Math.abs(total - somme) < 0.01 };', '|| true };'],
  'retenues-vide': ['api/_lib/ebay-tableau.js', '    if (koRetenues) retenues = null;', '    if (koRetenues) retenues = [];'],
  'solde-zero': ['api/_lib/ebay-tableau.js', "    if (!solde) { const x = s.ok ?", "    if (false) { const x = s.ok ?"],
  'non-signe': ['api/_lib/ebay-tableau.js', "json(url, a.token, { signer: true });\n      if (!r.ok) { koRetenues", "json(url, a.token, { signer: false });\n      if (!r.ok) { koRetenues"],
  'par-nom': ['api/_lib/ebay-crm-regle.js', "    const c = acheteurDeCommande(o);\n    if (!c || acheteurMasque(c)) continue;\n    if (qq && !c.includes(qq)) continue;\n    const x = par.get(c)", "    const c = String((o.buyer && o.buyer.buyerRegistrationAddress && o.buyer.buyerRegistrationAddress.fullName) || '').toLowerCase() || acheteurDeCommande(o);\n    if (!c) continue;\n    if (qq && !c.includes(qq)) continue;\n    const x = par.get(c)"],
  'annulee-comptee': ['api/_lib/ebay-crm-regle.js', "    if (k === 'cancelled') continue;", ''],
  'seuil-un': ['api/_lib/ebay-crm-regle.js', 'export const SEUIL_REVIENT = 2;', 'export const SEUIL_REVIENT = 1;'],
  'fiche-sans-fidelite': ['api/_lib/ebay-crm.js', ' fidelite: fideliteAcheteur(siennes),', ''],
  'ko-zero': ['src/ebay/EspaceEbay.jsx', "      <Rangee nom={tr('ebp.retenu')} valeur=\"—\" gris attrs={{ 'data-ebp-retenu': 'pas-su' }}/>", "      <Rangee nom={tr('ebp.retenu')} valeur={0} gris attrs={{ 'data-ebp-retenu': 'pas-su' }}/>"],
  'lien-qui-achete': ['src/ebay/EspaceEbay.jsx', "      <Rangee nom={tr('ebfo.lien')} detail={tr('ebfo.detail')} href={href} attrs={{ 'data-ebf-lien': href }}/>", "      <Rangee nom={tr('ebfo.lien')} detail={tr('ebfo.detail')} onClick={() => appelerEbay('acheterfournitures', {})} attrs={{ 'data-ebf-lien': href }}/>"],
  'boutique-autre-pays': ['src/ebay/fournitures.js', "  const q = RECHERCHE[d] ? d : 'www.ebay.fr';", "  const q = 'www.ebay.co.uk';"],
  'versements-en-double': ['src/ebay/EspaceEbay.jsx', '{autresVersements.length ? autresVersements.slice(0, 20).map(', '{a.versements.length ? a.versements.slice(0, 20).map('],
  'cle-deja-prise': ['src/i18n/langues/fr/ebaytableau.js', '"ebfo.titre": ', '"ebf.titre": '],
  'texte-paire': ['src/i18n/langues/fr/ebaytableau.js', '"ebfo.lien": "Cartons et enveloppes sur eBay"', '"ebfo.lien": "Cartons pour tes paires sur eBay"'],
};
function copie(mut) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-paiements-'));
  for (const sous of ['api', 'src']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  const [f, a, b] = MUTATIONS[mut];
  const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
  if (!t.includes(a)) throw new Error(`ancre absente dans ${f}`);
  fs.writeFileSync(p, t.replace(a, b));
  return d;
}
function arbreAvant() {
  if (process.env.AVANT) return process.env.AVANT;
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-paiements-avant-'));
  execFileSync('tar', ['-x', '-C', d], { input: execFileSync('git', ['archive', process.env.AVANT_REF || 'origin/main', 'api', 'src'], { cwd: RACINE, maxBuffer: 1 << 28 }) });
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
const nettoyer = (d) => { if (d && d !== RACINE && d.startsWith(os.tmpdir())) try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} };

(async () => {
  if (process.argv.includes('--avant')) {
    const d = arbreAvant();
    const { ko, out } = await verifier(d);
    out.forEach((l) => console.log(l));
    if (!process.env.AVANT) nettoyer(d);
    console.log(`\nArbre de départ : ${ko} rouge(s) (attendu : beaucoup)`);
    process.exit(ko ? 0 : 1);
  }
  if (!process.argv.includes('--prouve')) {
    const { ko, out } = await verifier(RACINE);
    out.forEach((l) => console.log(l));
    console.log(`\n${out.length - ko} contrôle(s) OK, ${ko} en échec`);
    console.log(ko ? `❌ audit-ebay-paiements-fideles : ${ko} rouge(s)` : '✅ audit-ebay-paiements-fideles : tout est vert');
    process.exit(ko ? 1 : 0);
  }
  let vertes = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let d; try { d = copie(m); } catch (e) { console.log(`KO  ${m} : ${e.message}`); vertes++; continue; }
    const { ko, out } = await verifier(d);
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)${ko ? ' — ' + out.filter((l) => l.startsWith('KO')).map((l) => l.slice(4, 70)).slice(0, 2).join(' | ') : ''}`);
    if (!ko) vertes++;
    nettoyer(d);
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`);
  process.exit(vertes ? 1 : 0);
})();
