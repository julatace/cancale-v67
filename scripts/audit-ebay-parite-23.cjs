// ════════════════════════════════════════════════════════════════════════════
//  eBAY AU NIVEAU DE VINTED, SUITE (23 déc., lot ebay-parite) — les règles des chantiers 1, 2, 5, 6, 13
//        node scripts/audit-ebay-parite-23.cjs [--src dossier] [--mutation=nom]
//
//  Exécute les VRAIS modules (aucune copie de règle), avec des réponses eBay de la FORME officielle :
//   · Trading `VerifyRelistFixedPriceItem` / `RelistFixedPriceItem` / `GetItem` (FeesType : <Fees><Fee><Name>ListingFee…),
//   · Post-Order v2 `GET /post-order/v2/return/{returnId}` (ReturnDetail : `summary.state` ∈ ReturnStateEnum,
//     `creationInfo.item.itemId`, `returnShipmentInfo.shipmentTracking.trackingNumber`).
//  Ce qui doit rester vrai :
//   2. offres aux observateurs en série : une pause AU HASARD entre deux envois (20–60 s, jamais deux fois la même,
//      aucune avant le premier), « Tout arrêter » coupe PENDANT la pause ; le serveur refuse au-delà de 15/h par compte ;
//   13. retour remis en vente : seulement si eBay dit l'article REVENU (ITEM_DELIVERED… ; CLOSED exige un colis retour
//      suivi ; ITEM_KEPT ⇒ non), « reçu et vérifié » + confirmation exigés, sous le SKU VRM-n° d'origine (le N° de la
//      demande doit être celui du SKU), frais lus à blanc et plafonnés (0 par défaut), noté « en cours » AVANT l'envoi,
//      jamais deux fois ;
//   5. absence eBay : AUCUN appel à GetStore/GetStorePreferences/SetStorePreferences (décommissionnés le 30/09/2022) ;
//   1. bordereaux à la suite : une étiquette au PDF rangé n'est jamais renvoyée chez eBay, les autres s'ouvrent dans
//      l'ordre, une seule fois chacune, sur un domaine eBay seulement ; §2.8 : aucune route d'achat d'étiquette.
//  Mutations (chacune doit rendre ROUGE) : pause-fixe · pause-avant · plafond-heure · clos-sans-colis · garde ·
//  sans-verifie · frais-ignores · note-apres · absence-appel · suite-pdf.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const iSrc = process.argv.indexOf('--src');
const RACINE0 = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, 'a levé : ' + String((e && e.message) || e).slice(0, 200)); } };

// Les fichiers lus (copiés seuls dans un dossier temporaire : le disque est compté).
const FICHIERS = ['src/ebaySeries.js', 'src/ebay/bordereauxSuite.js', 'src/ebay/ebayPlus.js'];
const ENTREES = [...FICHIERS, 'api/_lib/ebay-offre.js', 'api/_lib/ebay-retour-revente.js', 'api/_lib/ebay-plus.js'];
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebp23-'));
// On copie les entrées ET tout ce qu'elles importent (chemins relatifs, de proche en proche) : rien d'autre.
const vus = new Set();
const copier = (rel) => {
  if (vus.has(rel)) return; vus.add(rel);
  const src = path.join(RACINE0, rel); if (!fs.existsSync(src)) return;
  const dst = path.join(tmp, rel); fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst);
  const code = fs.readFileSync(src, 'utf8');
  for (const m of code.matchAll(/(?:import|export)\s[^'"]*?from\s*['"](\.{1,2}\/[^'"]+)['"]|import\(\s*['"](\.{1,2}\/[^'"]+)['"]\s*\)/g)) {
    const r = path.normalize(path.join(path.dirname(rel), m[1] || m[2]));
    if (!/\.(m?js|json)$/.test(r)) continue; copier(r);
  }
};
ENTREES.forEach(copier);
try { fs.symlinkSync(path.join(RACINE0, 'node_modules'), path.join(tmp, 'node_modules'), 'dir'); } catch (_) { /* paquets absents : l'import le dira */ }
fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
const MUTS = {
  'pause-fixe': () => remplace('src/ebaySeries.js', 'const ms = tirerPause(precedente, rythme.hasard || Math.random);', 'const ms = 30000;'),
  'pause-avant': () => remplace('src/ebaySeries.js', 'if (!stop && !arret() && rythme && !premier) {', 'if (!stop && !arret() && rythme) {'),
  'plafond-heure': () => remplace('api/_lib/ebay-offre.js', 'export const OFFRES_PAR_HEURE = 15;', 'export const OFFRES_PAR_HEURE = 1500;'),
  'clos-sans-colis': () => remplace('api/_lib/ebay-retour-revente.js', "if (CLOS_SANS_PREUVE.has(etat) && !(retour && retour.suiviRetour))", 'if (false)'),
  garde: () => remplace('api/_lib/ebay-retour-revente.js', "export const ETATS_REVENU = Object.freeze([", "export const ETATS_REVENU = Object.freeze(['ITEM_KEPT', "),
  'sans-verifie': () => remplace('api/_lib/ebay-retour-revente.js', 'if (b.recuVerifie !== true)', 'if (false)'),
  'frais-ignores': () => remplace('api/_lib/ebay-retour-revente.js', 'if (f && f.c > max)', 'if (false)'),
  'note-apres': () => remplace('api/_lib/ebay-retour-revente.js', "if (w !== true) return refus(503, 'note',", "if (false) return refus(503, 'note',"),
  'absence-appel': () => remplace('api/_lib/ebay-plus.js', '  async function absenceLire(b, ctx) {\n', "  async function absenceLire(b, ctx) {\n    const at0 = await accessToken(ctx); if (at0 && at0.token) await tradingCall(at0.token, 'GetStorePreferences', '');\n"),
  'suite-pdf': () => remplace('src/ebay/bordereauxSuite.js', "const surEbay = ebay.filter((r) => !(r.bordExiste || r.pdf === true) && ", 'const surEbay = ebay.filter((r) => '),
};
if (MUT) { if (!MUTS[MUT]) { console.log('mutation inconnue : ' + MUT); process.exit(2); } MUTS[MUT](); }
const imp = (f) => import('file://' + path.join(tmp, f));

// ── Les réponses eBay, forme officielle ──
const XML = (call, inner, ack = 'Success') => `<?xml version="1.0" encoding="UTF-8"?><${call}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Timestamp>2026-12-23T10:00:00.000Z</Timestamp><Ack>${ack}</Ack><Version>1349</Version>${inner}</${call}Response>`;
const FEES = (eur) => `<Fees><Fee><Name>InsertionFee</Name><Fee currencyID="EUR">${eur}</Fee></Fee><Fee><Name>ListingFee</Name><Fee currencyID="EUR">${eur}</Fee></Fee></Fees>`;
const ITEM = (id, { sku = 'VRM-41', prix = '80.0', vendus = 1, statut = 'Completed' } = {}) => `<Item><ItemID>${id}</ItemID><Title>Article inventé</Title><SKU>${sku}</SKU><Currency>EUR</Currency><StartPrice currencyID="EUR">${prix}</StartPrice><ListingType>FixedPriceItem</ListingType><Quantity>1</Quantity><SellingStatus><CurrentPrice currencyID="EUR">${prix}</CurrentPrice><QuantitySold>${vendus}</QuantitySold><ListingStatus>${statut}</ListingStatus></SellingStatus><ListingDetails><StartTime>2026-12-01T09:00:00.000Z</StartTime></ListingDetails></Item>`;
const RETOUR = (state, { suivi = '', itemId = '110000000041' } = {}) => ({ summary: { returnId: '5000012345', orderId: '12-34567-89012', buyerLoginName: 'acheteur_banc', state, status: state,
  creationInfo: { item: { itemId, itemTitle: 'Article inventé', returnQuantity: 1 }, reason: 'NO_LONGER_NEED_ITEM', creationDate: { value: '2026-12-10T10:00:00.000Z' } },
  ...(suivi ? { returnShipmentInfo: { shipmentTracking: { trackingNumber: suivi, carrierEnum: 'COLISSIMO' } } } : {}) } });

(async () => {
  // Un module absent (code d'avant) ⇒ son chantier est ROUGE, dit ; les autres sont jugés quand même.
  const charge = async (f) => { try { return await imp(f); } catch (e) { dit(false, 'module ' + f, 'absent ou illisible : ' + String((e && e.message) || e).slice(0, 160)); return {}; } };
  const S = await charge('src/ebaySeries.js');
  const O = await charge('api/_lib/ebay-offre.js');
  const RR = await charge('api/_lib/ebay-retour-revente.js');
  const P = await charge('api/_lib/ebay-plus.js');
  const B = await charge('src/ebay/bordereauxSuite.js');
  const A = await charge('src/ebay/ebayPlus.js');

  // ── 2. Le rythme des offres en série ──
  await essaie('2. rythme', async () => {
    const vus = []; let prec = null; let memeDeuxFois = false, horsPlage = false;
    const des = [0, 0, 0.5, 0.5, 0.999, 0.999, 0.25];
    let i = 0; const hasard = () => des[i++ % des.length];
    for (let k = 0; k < 7; k++) { const ms = S.tirerPause(prec, hasard); if (ms === prec) memeDeuxFois = true; if (ms < 20000 || ms > 60000 || ms % 1000) horsPlage = true; vus.push(ms); prec = ms; }
    dit(!memeDeuxFois && !horsPlage, 'tirerPause : 20 à 60 s à la seconde, jamais deux fois la même (même tirage répété)', vus.join(','));
    const lignes = [{ cle: 'a' }, { cle: 'b' }, { cle: 'c' }];
    const ordre = []; const pauses = [];
    await S.enSerie(lignes, async (l) => { ordre.push('envoi:' + l.cle); return { code: 200, j: { ok: true } }; },
      { rythme: { hasard: Math.random, attendre: async (ms) => { ordre.push('dort:' + ms); }, surPause: (ms, cle) => { if (ms) pauses.push([ms, cle]); } } });
    dit(ordre[0] === 'envoi:a', 'aucune pause avant le premier envoi', ordre.slice(0, 3).join(','));
    dit(pauses.length === 2 && pauses[0][0] !== pauses[1][0] && pauses.every(([ms]) => ms >= 20000 && ms <= 60000), 'une pause au hasard ENTRE chaque envoi (2 pour 3), deux pauses différentes', JSON.stringify(pauses));
    let stop = false, appels = 0;
    const iss = await S.enSerie(lignes, async () => { appels++; return { code: 200, j: { ok: true } }; },
      { arret: () => stop, rythme: { attendre: async () => { stop = true; } } });
    dit(appels === 1 && iss.b.etat === 'pas-envoye' && iss.c.etat === 'pas-envoye', '« Tout arrêter » PENDANT la pause ⇒ rien de plus ne part', JSON.stringify(iss));
    const T = Date.parse('2026-12-23T12:00:00Z');
    // La forme du journal relu (`noterOffre`) : { items: { [listingId]: { at: ISO, etat } } }.
    const iso = (t) => new Date(t).toISOString();
    const l15 = Array.from({ length: 15 }, (_, k) => [String(110000000100 + k), { at: iso(T - (59 - k) * 60000), etat: k % 2 ? 'envoyee' : 'incertaine' }]);
    const h = O.offresDerniereHeure({ items: Object.fromEntries(l15) }, T);
    dit(h.n === 15 && h.n >= O.OFFRES_PAR_HEURE && h.libreA === iso(T - 59 * 60000 + 3600000), 'plafond serveur : 15 offres (envoyées ou incertaines) dans l’heure ⇒ plein, libre à la plus ancienne + 60 min', JSON.stringify(h) + ' / plafond ' + O.OFFRES_PAR_HEURE);
    const hv = O.offresDerniereHeure({ items: Object.fromEntries([...l15.slice(1), ['110000000900', { at: iso(T - 61 * 60000), etat: 'envoyee' }], ['110000000901', { at: iso(T), etat: 'refusee' }]]) }, T);
    dit(hv.n === 14 && hv.n < O.OFFRES_PAR_HEURE, 'une offre de plus de 60 min ou refusée ne compte pas', JSON.stringify(hv));
    const src = fs.readFileSync(path.join(RACINE0, 'api', 'ebay.js'), 'utf8');
    const hO = src.slice(src.indexOf('async function handleOffre'), src.indexOf('async function handleOffre') + 6000);
    const iPlaf = hO.indexOf('offresDerniereHeure('), iEnvoi = hO.indexOf('send_offer_to_interested_buyers');
    dit(iPlaf > 0 && (iEnvoi < 0 || iPlaf < iEnvoi) && /plafond-heure/.test(hO) && /429/.test(hO), 'la route refuse (429 plafond-heure) AVANT tout envoi à eBay', `plafond@${iPlaf} envoi@${iEnvoi}`);
  });

  // ── 13. Le retour remis en vente ──
  const banc = ({ state = 'ITEM_DELIVERED', suivi = '', item = {}, fraisEur = '0.0', fraisMuets = false, note = true } = {}) => {
    const appels = [], base = {}; let relu = null;
    const d = {
      accessToken: async () => ({ ok: true, token: 'jeton-banc' }), apiOrigin: 'https://api.ebay.com',
      json: async (url) => { appels.push('GET ' + url.replace('https://api.ebay.com', '')); return { status: 200, ok: true, data: RETOUR(state, { suivi }) }; },
      tradingCall: async (_t, call, inner) => {
        appels.push(call);
        if (call === 'GetItem') { const id = (/<ItemID>(\d+)<\/ItemID>/.exec(inner) || [])[1]; return { ok: true, ack: 'Success', status: 200, xml: XML('GetItem', id === '110000000099' ? ITEM(id, { statut: 'Active', vendus: 0, ...(relu || {}) }) : ITEM(id, item)) }; }
        if (call === 'VerifyRelistFixedPriceItem') return { ok: true, ack: 'Success', status: 200, xml: XML(call, '<ItemID>0</ItemID>' + (fraisMuets ? '' : FEES(fraisEur))) };
        if (call === 'RelistFixedPriceItem') return { ok: true, ack: 'Success', status: 200, xml: XML(call, '<ItemID>110000000099</ItemID>' + FEES(fraisEur)) };
        return { ok: false, ack: 'Failure', status: 200, xml: XML(call, '', 'Failure') };
      },
      lireDonnee: async (id) => (base[id] === undefined ? null : base[id]),
      modifierDonnee: async (id, _o, f) => { if (!note) return false; base[id] = f(base[id] || null); appels.push('note:' + base[id].items['5000012345'].etat); return true; },
      ligneDe: (b) => b, numerotation: async () => ({ ok: true, mk: null }), deja: async () => null, devise: () => 'EUR', lien: (id) => 'https://www.ebay.fr/itm/' + id,
    };
    return { R: RR.creerRetourRevente(d), appels, base };
  };
  const ctx = { owner: '11111111-1111-4111-8111-111111111111' };
  const DEM = { returnId: '5000012345', numero: '41', prixVu: '80.00', confirme: true, recuVerifie: true };
  await essaie('13. retour remis en vente', async () => {
    dit(RR.articleRevenu({ etat: 'ITEM_DELIVERED' }).ok === true, 'ITEM_DELIVERED (le vendeur a reçu l’article) ⇒ revenu');
    dit(RR.articleRevenu({ etat: 'ITEM_KEPT' }).raison === 'garde', 'ITEM_KEPT (l’acheteur garde l’article) ⇒ PAS revenu', JSON.stringify(RR.articleRevenu({ etat: 'ITEM_KEPT' })));
    dit(RR.articleRevenu({ etat: 'CLOSED' }).ok === false && RR.articleRevenu({ etat: 'CLOSED', suiviRetour: '6A12345678901' }).ok === true, 'CLOSED : revenu seulement avec un colis retour SUIVI', JSON.stringify(RR.articleRevenu({ etat: 'CLOSED' })));
    dit(RR.articleRevenu({ etat: 'ITEM_SHIPPED' }).raison === 'en-route', 'ITEM_SHIPPED ⇒ encore en route');
    let b = banc(); let r = await b.R.revendre({ ...DEM, recuVerifie: false }, ctx);
    dit(r.status === 400 && r.body.reason === 'verifie' && !b.appels.length, 'sans « reçu et vérifié » ⇒ rien lu, rien envoyé', JSON.stringify(r.body));
    b = banc(); r = await b.R.revendre({ ...DEM, confirme: false }, ctx);
    dit(r.status === 400 && !b.appels.length, 'sans confirmation ⇒ rien envoyé');
    b = banc({ state: 'ITEM_KEPT' }); r = await b.R.revendre(DEM, ctx);
    dit(r.body.reason === 'garde' && !b.appels.some((x) => /Relist|note:/.test(x)), 'l’acheteur garde l’article ⇒ aucune remise en vente', JSON.stringify(r.body));
    b = banc({ state: 'CLOSED' }); r = await b.R.revendre(DEM, ctx);
    dit(r.body.reason === 'clos-sans-colis' && !b.appels.includes('RelistFixedPriceItem'), 'clos sans colis retour suivi ⇒ rien', JSON.stringify(r.body));
    b = banc(); r = await b.R.revendre({ ...DEM, numero: '42' }, ctx);
    dit(r.body.reason === 'identite' && !b.appels.includes('RelistFixedPriceItem'), 'le N° demandé (42) n’est pas celui du SKU (VRM-41) ⇒ rien', JSON.stringify(r.body));
    b = banc({ item: { sku: '' } }); r = await b.R.revendre(DEM, ctx);
    dit(r.body.reason === 'sans-identite' && !b.appels.includes('RelistFixedPriceItem'), 'annonce sans SKU VRM-n° ⇒ rien (le N° d’origine n’est pas prouvé)', JSON.stringify(r.body));
    b = banc({ fraisEur: '0.35' }); r = await b.R.revendre(DEM, ctx);
    dit(r.body.reason === 'frais' && r.body.fraisC === 35 && !b.appels.includes('RelistFixedPriceItem'), 'eBay demande 0,35 € non vus (plafond 0) ⇒ rien envoyé, frais dits', JSON.stringify(r.body));
    b = banc({ fraisMuets: true }); r = await b.R.revendre(DEM, ctx);
    dit(r.body.reason === 'frais-pas-lus' && !b.appels.includes('RelistFixedPriceItem'), 'frais pas dits par eBay ⇒ rien envoyé', JSON.stringify(r.body));
    b = banc({ note: false }); r = await b.R.revendre(DEM, ctx);
    dit(r.body.reason === 'note' && !b.appels.includes('RelistFixedPriceItem'), '« en cours » pas noté dans VRM ⇒ rien envoyé à eBay', JSON.stringify(r.body));
    b = banc({ fraisEur: '0.35' }); r = await b.R.revendre({ ...DEM, fraisMaxC: 35 }, ctx);
    const iNote = b.appels.indexOf('note:en-cours'), iRel = b.appels.indexOf('RelistFixedPriceItem');
    dit(r.status === 200 && r.body.itemId === '110000000099' && r.body.sku === 'VRM-41' && r.body.num === '41' && r.body.verifie === true && r.body.fraisC === 35, 'reçu, vérifié, confirmé, frais vus ⇒ reparti sous VRM-41, relu chez eBay', JSON.stringify(r.body));
    dit(iNote >= 0 && iRel > iNote && b.appels[b.appels.length - 1] === 'note:fait', 'noté « en cours » AVANT l’envoi, « fait » après', b.appels.join(','));
    const r2 = await b.R.revendre({ ...DEM, fraisMaxC: 35 }, ctx);
    dit(r2.status === 409 && r2.body.reason === 'deja' && b.appels.filter((x) => x === 'RelistFixedPriceItem').length === 1, 'un 2e toucher ⇒ « déjà reparti », jamais deux fois', JSON.stringify(r2.body));
    b = banc(); const v = await b.R.verifier({ returnId: '5000012345', numero: '41' }, ctx);
    dit(v.status === 200 && v.body.fraisC === 0 && v.body.num === '41' && !b.appels.some((x) => /^RelistFixed|^EndFixed|^note:/.test(x)), 'la lecture à blanc (verifier) : N° et frais, aucune écriture', JSON.stringify(v.body));
    const rel = b.appels.find((x) => /Relist/.test(x));
    dit(rel === 'VerifyRelistFixedPriceItem', 'à blanc : seulement VerifyRelist (lecture de frais)', b.appels.join(','));
  });

  // ── 5. L'absence eBay ──
  await essaie('5. absence', async () => {
    const appels = [];
    const plus = P.creerEbayPlus({ accessToken: async () => ({ ok: true, token: 't' }), jetonApplicationScope: async () => ({ ok: false }), tradingCall: async (_t, call) => { appels.push(call); return { ok: true, xml: XML(call, '') }; },
      apiOrigin: 'https://api.ebay.com', marche: () => ({ domaine: 'www.ebay.de', marketplace: 'EBAY_DE', devise: 'EUR' }), fetcher: async (u) => { appels.push('fetch ' + u); return new Response('{}'); } });
    const l = await plus.absenceLire({}, ctx);
    const r = await plus.absenceRegler({ actif: true, confirme: true, retour: '2027-01-05T00:00:00Z' }, ctx);
    const morts = appels.filter((c) => /GetStore|SetStore/.test(c));
    dit(!morts.length && !appels.length, 'aucun appel GetStore/GetStorePreferences/SetStorePreferences (décommissionnés le 30/09/2022), aucun appel du tout', appels.join(',') || 'aucun');
    dit(l.status === 200 && l.body.api === false && l.body.lien === 'https://www.ebay.de/sh/settings/time-away', 'lire ⇒ « pas d’API » + lien Seller Hub du bon domaine', JSON.stringify(l.body));
    dit(r.status === 410 && r.body.reason === 'api-retiree', 'régler ⇒ 410 api-retiree, dit', JSON.stringify(r.body));
    dit(A.etatAbsence({ ok: true, api: false }) === 'seller-hub', 'l’écran : état « seller-hub »', A.etatAbsence({ ok: true, api: false }));
  });

  // ── 1. Les bordereaux à la suite ──
  await essaie('1. bordereaux à la suite', async () => {
    const lien = (o) => ({ sorte: 'etiquette-ebay', url: `https://www.ebay.fr/sh/ord/details?orderid=${o}` });
    const rangs = [
      { cle: 'v1', site: 'vinted', num: '3', gestes: {} },
      { cle: 'e1', site: 'ebay', num: '41', titre: 'A', bordExiste: true, gestes: { lien: lien('12-00001-00001') } },
      { cle: 'e2', site: 'ebay', num: '42', titre: 'B', gestes: { lien: lien('12-00002-00002') } },
      { cle: 'e3', site: 'ebay', num: '43', titre: 'C', gestes: { lien: lien('12-00003-00003') } },
      { cle: 'e4', site: 'ebay', num: '44', titre: 'D', gestes: { lien: { sorte: 'etiquette-ebay', url: 'https://ebay.fr.exemple.test/x' } } },
    ];
    const s = B.bordereauxEbaySuite(rangs);
    dit(s.dansPdf === 1 && s.surEbay.map((x) => x.cle).join(',') === 'e2,e3', 'le PDF rangé reste dans « Imprimer » ; chez eBay : e2, e3 (un domaine non-eBay écarté)', JSON.stringify(s));
    dit(s.lienTous === 'https://www.ebay.fr/sh/ord/?filter=status:AWAITING_SHIPMENT', '« Toutes sur eBay » : la liste à expédier de Seller Hub', s.lienTous);
    const a = B.suivante(s.surEbay, new Set()), b2 = B.suivante(s.surEbay, new Set(['e2'])), c = B.suivante(s.surEbay, ['e2', 'e3']);
    dit(a.cle === 'e2' && a.rang === 1 && a.total === 2 && b2.cle === 'e3' && b2.rang === 2 && c === null, 'à la suite : 1/2 puis 2/2, puis fini (chacune une fois)', JSON.stringify([a, b2, c]));
    const src = ['src/ebay/bordereauxSuite.js', 'src/ebay/BordereauxEbaySuite.jsx'].map((f) => fs.readFileSync(path.join(RACINE0, f), 'utf8').replace(/\/\/.*$/gm, '')).join('\n');
    dit(!/logistics|shipping_quote|create_from_shipping_quote|download_label_file/i.test(src), '§2.8 : aucune route d’achat ou de téléchargement d’étiquette');
  });

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  process.exit(ko ? 1 : 0);
})();
