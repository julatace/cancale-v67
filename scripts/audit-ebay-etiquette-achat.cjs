// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTIQUETTE eBAY ACHETÉE — SEULEMENT SI LE VENDEUR L'A CHOISI (22 déc. 2026, lot ebay-poli)
//        node scripts/audit-ebay-etiquette-achat.cjs [--mutation=nom] [--prouve]
//  Julien (22 déc.) assouplit §2.8 : achat permis SI le vendeur l'active (éteint par défaut), route officielle d'eBay,
//  prix exact vu puis SON toucher, jamais deux achats pour une même commande. EXÉCUTE le vrai module
//  (api/_lib/ebay-etiquette-achat.js) à travers le vrai `fetchAvecDelai` : un FAUX eBay (globalThis.fetch) compte chaque
//  appel Logistics ; une fausse base en comparer-et-échanger. Aucun appel réel.
//  Mutations : `reglage` (l'achat oublie le réglage), `confirme` (l'achat oublie la confirmation), `double` (un achat fait
//  se rachète), `permis` (fetch-delai laisse passer l'API Logistics sans permis), `prix` (le prix vu n'est plus comparé).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTATIONS = ['reglage', 'confirme', 'double', 'permis', 'prix', 'num-reclame', 'sans-bouton-ebay', 'sans-bouton-ebay-bureau', 'plancher-perdu'];
if (process.argv.includes('--prouve')) {
  let r = 0;
  for (const m of MUTATIONS) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore' }); } catch (e) { c = e.status || 1; } console.log((c === 1 ? '✅ rouge : ' : '❌ reste vert : ') + m); if (c === 1) r++; }
  console.log(`\n${r}/${MUTATIONS.length} mutations rouges`); process.exit(r === MUTATIONS.length ? 0 : 1);
}
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-etiq-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b, tous) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, tous ? s.split(a).join(b) : s.replace(a, b)); };
  const M = 'api/_lib/ebay-etiquette-achat.js';
  if (MUT === 'reglage') remplace(M, "    if (!r.actif) return refus('reglage-eteint', 403);\n    const registre = await d.lireDonnee(reg(ctx), ctx.owner);\n    if (registre === undefined) return refus('base', 503);\n    const now", "    const registre = await d.lireDonnee(reg(ctx), ctx.owner);\n    if (registre === undefined) return refus('base', 503);\n    const now");
  if (MUT === 'confirme') remplace(M, "if (!b || b.confirme !== true) return refus('confirmer', 400);\n    if (lots.length", "if (lots.length");
  if (MUT === 'double') remplace(M, "if (e.etat === 'achete') return { ok: false, raison: 'deja-achete' };", "");
  if (MUT === 'permis') remplace('api/_lib/fetch-delai.js', "if (estAchatEtiquette(url) && !(", "if (false && estAchatEtiquette(url) && !(");
  if (MUT === 'prix') remplace(M, "if (t.prixC !== x.prixVuC) return", "if (false) return");
  if (MUT === 'num-reclame') remplace('src/ventes/modeleVentes.js', "numAttendu: !str(f.num) && f.numAttendu !== false,", "numAttendu: !str(f.num),");
  if (MUT === 'sans-bouton-ebay') remplace('src/natif/ecrans/Ventes.jsx', "{surEnvoyer && E.lu && ebaySansEtiquette.length ?", "{false ?");
  if (MUT === 'sans-bouton-ebay-bureau') remplace('src/natif/ecrans/VentesBureau.jsx', "{ebaySansEtiquette.length ? <Bouton ", "{false ? <Bouton ");
  if (MUT === 'plancher-perdu') remplace('src/ebay/AutomatismesEbay.jsx', "trOu('eauto.raison.' + x.raison, { p: eur(x.plancherC) }, x.raison)", "trOu('eauto.raison.' + x.raison, {}, x.raison)");
  RACINE = tmp;
  process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const PDF = Buffer.from('%PDF-1.4\n% faux\n%%EOF');

(async () => {
  // ── Le faux eBay ──
  const appels = [];
  let panneAchat = null, refusDevis = null, prochainShip = 1;
  globalThis.fetch = async (url, o = {}) => {
    const u = new URL(String(url)); const h = o.headers || {};
    appels.push({ chemin: u.pathname, method: o.method || 'GET', mp: h['X-EBAY-C-MARKETPLACE-ID'] || '' });
    const json = (j, s = 200) => new Response(JSON.stringify(j), { status: s, headers: { 'Content-Type': 'application/json' } });
    if (/\/sell\/fulfillment\/v1\/order\//.test(u.pathname)) {
      const id = decodeURIComponent(u.pathname.split('/').pop());
      if (id === '11-00000-00009') return json({ orderId: id, fulfillmentStartInstructions: [{ ebaySupportedFulfillment: true, shippingStep: { shipTo: { fullName: 'X' } } }] });
      return json({ orderId: id, fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', shippingStep: { shipTo: { fullName: 'Client Inventé', contactAddress: { addressLine1: '1 rue Imaginaire', city: 'Lyon', postalCode: '69001', countryCode: 'FR' } } } }] });
    }
    if (u.pathname.endsWith('/shipping_quote')) {
      if (refusDevis) return json({ errors: [{ message: 'Insufficient permissions to fulfill the request.' }] }, refusDevis);
      return json({ shippingQuoteId: 'Q' + appels.length, expirationDate: new Date(Date.now() + 3600e3).toISOString(), rates: [
        { rateId: 'R-MR', shippingCarrierName: 'Mondial Relay', shippingServiceName: 'Point Relais', baseShippingCost: { value: '4.95', currency: 'EUR' } },
        { rateId: 'R-CO', shippingCarrierName: 'Colissimo', shippingServiceName: 'Domicile', baseShippingCost: { value: '7.10', currency: 'EUR' } }] });
    }
    if (u.pathname.endsWith('/create_from_shipping_quote')) {
      if (panneAchat === 'muet') throw Object.assign(new Error('délai dépassé'), { name: 'TimeoutError' });
      if (panneAchat === 'coupee') return new Response('{"shipmentId":"S9', { status: 201, headers: { 'Content-Type': 'application/json' } });
      const b = JSON.parse(o.body || '{}');
      return json({ shipmentId: 'S' + (prochainShip++), shipmentTrackingNumber: 'MR' + Date.now(), rate: { rateId: b.rateId, baseShippingCost: { value: b.rateId === 'R-MR' ? '4.95' : '7.10', currency: 'EUR' } } }, 201);
    }
    if (u.pathname.endsWith('/download_label_file')) return new Response(PDF, { status: 200, headers: { 'Content-Type': 'application/pdf' } });
    if (u.pathname.endsWith('/cancel')) return new Response('', { status: 200 });
    return json({}, 404);
  };
  const F = await import(path.join(RACINE, 'api', '_lib', 'fetch-delai.js'));
  const A = await import(path.join(RACINE, 'api', '_lib', 'ebay-etiquette-achat.js'));
  // ── La fausse base (comparer-et-échanger : la fonction s'applique sur la valeur courante, atomiquement) ──
  const base = new Map(); let basePasSu = false;
  const lireDonnee = async (id, owner) => (basePasSu ? undefined : (base.has(owner + '|' + id) ? structuredClone(base.get(owner + '|' + id)) : null));
  const modifierDonnee = async (id, owner, f) => { await new Promise((r) => setTimeout(r, 2)); const k = owner + '|' + id; const n = f(base.has(k) ? structuredClone(base.get(k)) : null); if (n === undefined) return true; base.set(k, n); return true; };
  const storeData = async (id, data, owner) => { base.set(owner + '|' + id, data); return true; };
  let marche = { marketplace: 'EBAY_FR' };
  const E = A.creerAchatEtiquette({ lireDonnee, modifierDonnee, storeData, accessToken: async () => ({ ok: true, token: 'jeton' }), fetcher: (...a) => F.fetchAvecDelai(...a), marche: () => marche,
    lireCommande: async (ctx, id, token) => { const r = await F.fetchAvecDelai('https://api.ebay.com/sell/fulfillment/v1/order/' + encodeURIComponent(id), { headers: { Authorization: 'Bearer ' + token } }); return r.ok ? r.json() : null; } });
  const ctx = { owner: 'vendeur-1', compte: { suffixe: '' } };
  const achats = () => appels.filter((a) => a.chemin.endsWith('/create_from_shipping_quote')).length;
  const devisN = () => appels.filter((a) => a.chemin.endsWith('/shipping_quote')).length;
  const O1 = '11-00000-00001', O2 = '11-00000-00002', O3 = '11-00000-00003', O4 = '11-00000-00004';

  // E1 éteint par défaut
  let r = await E.devis({ orderId: O1 }, ctx);
  dit(r.status === 403 && r.body.reason === 'reglage-eteint' && devisN() === 0, 'E1 éteint par défaut : aucun devis, aucun appel Logistics', r.body.reason);
  r = await E.acheter({ orderId: O1, rateId: 'R-MR', prixVuC: 495, confirme: true }, ctx);
  dit(r.body.reason === 'reglage-eteint' && achats() === 0, 'E1 éteint : aucun achat', r.body.reason);
  basePasSu = true; r = await E.acheter({ orderId: O1, rateId: 'R-MR', prixVuC: 495, confirme: true }, ctx); basePasSu = false;
  dit(r.status === 503 && achats() === 0, 'E2 réglage pas lu ⇒ rien acheté (503)', r.body.reason);
  // E3 allumé sans adresse
  await E.regler({ actif: true }, ctx);
  r = await E.devis({ orderId: O1 }, ctx);
  dit(r.body.reason === 'adresse' && devisN() === 0, 'E3 allumé sans adresse ni colis : la question, jamais rempli à sa place', JSON.stringify(r.body.manques));
  await E.regler({ depart: { nom: 'Boutique Test', ligne1: '2 rue Exemple', codePostal: '75011', ville: 'Paris', pays: 'FR' }, colis: { kg: 1.5, longueur: 35, largeur: 25, hauteur: 14 } }, ctx);
  // E4 devis
  r = await E.devis({ orderId: O1 }, ctx);
  dit(r.status === 200 && r.body.tarifs.length === 2 && devisN() === 1 && !JSON.stringify(r.body).includes('Imaginaire'), 'E4 devis : transporteurs et prix exacts lus chez eBay ; aucune adresse rendue à l’écran', JSON.stringify(r.body.tarifs.map((t) => t.transporteur + ' ' + t.prixC)));
  dit(appels.filter((a) => a.chemin.endsWith('/shipping_quote')).every((a) => a.mp === 'EBAY_FR'), 'E4 le site eBay vient du compte (X-EBAY-C-MARKETPLACE-ID), jamais écrit en dur', '');
  // E5 sans confirmation / E6 prix différent
  r = await E.acheter({ orderId: O1, rateId: 'R-MR', prixVuC: 495 }, ctx);
  dit(r.body.reason === 'confirmer' && achats() === 0, 'E5 sans SON toucher (confirme) : rien acheté', r.body.reason);
  r = await E.acheter({ orderId: O1, rateId: 'R-MR', prixVuC: 400, confirme: true }, ctx);
  dit(r.body.reason === 'prix-change' && achats() === 0, 'E6 prix vu ≠ prix du devis : rien acheté', r.body.reason);
  // E7 achat
  r = await E.acheter({ orderId: O1, rateId: 'R-MR', prixVuC: 495, confirme: true }, ctx);
  const e1 = A.etatRegistre(base.get('vendeur-1|ebay_etiquettes'), O1);
  dit(r.status === 200 && achats() === 1 && e1.etat === 'achete' && e1.cout && e1.cout.c === 495 && e1.cout.devise === 'EUR', 'E7 SON toucher : UN achat, le coût rangé tel qu’eBay le rend', JSON.stringify(e1.cout));
  const pdf = base.get('vendeur-1|ebay_achat_label_' + O1);
  dit(pdf && Buffer.from(pdf.pdfB64, 'base64').slice(0, 5).toString() === '%PDF-' && r.body.faits[0].pdf === true, 'E7 le PDF rangé `ebay_achat_label_{n°}` (même forme que l’e-mail) : il s’imprime avec les bordereaux', '');
  // E8 double
  r = await E.acheter({ orderId: O1, rateId: 'R-MR', prixVuC: 495, confirme: true }, ctx);
  const r2 = await E.devis({ orderId: O1 }, ctx);
  dit(r.body.reason === 'deja-achete' && r2.body.reason === 'deja-achete' && achats() === 1, 'E8 déjà acheté : ni rachat ni nouveau devis', r.body.reason);
  const rp = await E.pdf({ orderId: O1 }, ctx);
  dit(rp.status === 200 && achats() === 1, 'E8 réimprimer : le PDF relu, rien racheté', '');
  // E9 deux touchers en même temps
  await E.devis({ orderId: O2 }, ctx);
  const avant = achats();
  const [p1, p2] = await Promise.all([E.acheter({ orderId: O2, rateId: 'R-CO', prixVuC: 710, confirme: true }, ctx), E.acheter({ orderId: O2, rateId: 'R-CO', prixVuC: 710, confirme: true }, ctx)]);
  dit(achats() - avant === 1, 'E9 deux touchers simultanés sur la même commande : UN seul achat (verrou posé avant l’appel)', JSON.stringify([p1.status, p2.status]));
  // E9b (29 déc., revue eBay) le comparer-et-échanger REJOUE la fonction après un conflit : la 2e lecture voit l'autre
  // requête passée ⇒ rien n'est réservé, donc RIEN acheté (le drapeau du premier essai ne survit pas au second).
  let course = false;
  const modifierRejoue = async (id, owner, f) => { const k = owner + '|' + id; const lire = () => (base.has(k) ? structuredClone(base.get(k)) : null);
    if (course) { course = false; const n0 = f(lire()); if (n0 !== undefined) base.set(k, n0); }   // l'autre requête écrit la première
    const n = f(lire()); if (n === undefined) return true; base.set(k, n); return true; };
  const Eb = A.creerAchatEtiquette({ lireDonnee, modifierDonnee: modifierRejoue, storeData, accessToken: async () => ({ ok: true, token: 'jeton' }), fetcher: (...a) => F.fetchAvecDelai(...a), marche: () => marche,
    lireCommande: async (ctx, id, token) => { const r = await F.fetchAvecDelai('https://api.ebay.com/sell/fulfillment/v1/order/' + encodeURIComponent(id), { headers: { Authorization: 'Bearer ' + token } }); return r.ok ? r.json() : null; } });
  const O7 = '11-00000-00007';
  await Eb.devis({ orderId: O7 }, ctx);
  const av9 = achats(); course = true;
  r = await Eb.acheter({ orderId: O7, rateId: 'R-MR', prixVuC: 495, confirme: true }, ctx);
  dit(achats() === av9 && r.body.faits && r.body.faits[0].reason === 'achat-en-cours', 'E9b conflit puis 2e essai qui voit l’autre achat : aucun achat de plus (drapeau remis à zéro à chaque essai)', JSON.stringify(r.body.faits));
  // E10 eBay muet
  await E.devis({ orderId: O3 }, ctx);
  panneAchat = 'muet';
  r = await E.acheter({ orderId: O3, rateId: 'R-MR', prixVuC: 495, confirme: true }, ctx);
  panneAchat = null;
  const nMuet = achats();
  const r3 = await E.acheter({ orderId: O3, rateId: 'R-MR', prixVuC: 495, confirme: true }, ctx);
  dit(r.body.faits && r.body.faits[0].incertain === true && r3.body.reason === 'incertain' && achats() === nMuet, 'E10 eBay muet : « incertain », aucun rachat avant SA vérification', r3.body.reason);
  await E.verifie({ orderId: O3, confirme: true }, ctx);
  const r4 = await E.devis({ orderId: O3 }, ctx);
  dit(r4.status === 200, 'E10 après « vérifié chez eBay » : un nouveau devis redevient possible', '');
  // E10b (31 déc.) eBay dit OUI (201) mais la réponse est coupée : l'étiquette est peut-être payée ⇒ « incertain », aucun rachat
  const O8 = '11-00000-00008', lot8 = { orderId: O8, rateId: 'R-MR', prixVuC: 495, confirme: true };
  await E.devis({ orderId: O8 }, ctx);
  panneAchat = 'coupee';
  r = await E.acheter(lot8, ctx);
  panneAchat = null;
  const nCoupe = achats();
  const r8 = await E.acheter(lot8, ctx), d8 = await E.devis({ orderId: O8 }, ctx);
  dit(r.body.faits && r.body.faits[0].reason === 'incertain' && r8.body.reason === 'incertain' && d8.body.reason === 'incertain' && achats() === nCoupe, 'E10b réponse d’achat coupée (201 illisible) : « incertain », ni nouveau prix ni second achat', JSON.stringify([r.body.faits, r8.body.reason, d8.body.reason, achats() - nCoupe]));
  // E10c (31 déc.) une réservation restée « achat » (fonction coupée) devient « incertain » après 10 min : à vérifier, jamais rachetée seule
  const enAchat = (min) => ({ etat: 'achat', depuis: Date.now() - min * 60000, devis: { at: Date.now(), tarifs: [] } });
  dit(A.peutAcheter(enAchat(1)).raison === 'achat-en-cours' && A.peutAcheter(enAchat(11)).raison === 'incertain' && A.peutAcheter({ ...enAchat(11), verifie: true }).raison === 'incertain', 'E10c achat coupé en route : « en cours » 10 min, puis « incertain » (vérifiable), jamais libre', '');
  // E10d (1er janv.) SA vérification dans les deux sens : « elle existe » ⇒ jamais rachetée ; « n'existe pas » ⇒ un nouveau prix.
  const v1 = await E.verifie({ orderId: O8, existe: true, confirme: true }, ctx), a1 = await E.acheter(lot8, ctx), d1 = await E.devis({ orderId: O8 }, ctx), nEx = achats();
  const v2 = await E.verifie({ orderId: O8, existe: false, confirme: true }, ctx), d2 = await E.devis({ orderId: O8 }, ctx);
  dit(v1.status === 200 && a1.body.reason === 'deja-ailleurs' && d1.body.reason === 'deja-ailleurs' && v2.body.reason === 'deja-ailleurs' && d2.status !== 200 && achats() === nEx, 'E10d « elle existe » : notée achetée sur eBay, ni nouveau prix ni achat, même après un « n’existe pas »', JSON.stringify([v1, a1.body, d1.body.reason, v2.body]));
  const O9 = '11-00000-00010'; await E.devis({ orderId: O9 }, ctx); panneAchat = 'muet';
  r = await E.acheter({ orderId: O9, rateId: 'R-MR', prixVuC: 495, confirme: true }, ctx); panneAchat = null;
  const sans = await E.verifie({ orderId: O9, existe: false }, ctx), v3 = await E.verifie({ orderId: O9, existe: false, confirme: true }, ctx), d3 = await E.devis({ orderId: O9 }, ctx);
  dit(r.body.reason === 'incertain' && sans.status === 400 && v3.status === 200 && d3.status === 200, 'E10e l’écran reçoit la raison « incertain » ; « elle n’existe pas » (confirmé) ⇒ un nouveau prix', JSON.stringify([r.body, sans.status, v3.status, d3.status]));
  // E11 lot
  await E.devis({ orderId: O4 }, ctx); await E.devis({ orderId: O3 }, ctx);
  const nLot = achats();
  r = await E.acheter({ lots: [{ orderId: O3, rateId: 'R-MR', prixVuC: 495 }, { orderId: O4, rateId: 'R-CO', prixVuC: 710 }], totalVuC: 1000, confirme: true }, ctx);
  dit(r.body.reason === 'total-change' && achats() === nLot, 'E11 lot : total vu faux ⇒ RIEN acheté', r.body.reason);
  r = await E.acheter({ lots: [{ orderId: O3, rateId: 'R-MR', prixVuC: 495 }, { orderId: O4, rateId: 'R-CO', prixVuC: 710 }, { orderId: O1, rateId: 'R-MR', prixVuC: 495 }], totalVuC: 1700, confirme: true }, ctx);
  dit(r.body.reason === 'deja-achete' && achats() === nLot, 'E11 lot avec une commande déjà achetée ⇒ RIEN acheté', r.body.reason);
  r = await E.acheter({ lots: [{ orderId: O3, rateId: 'R-MR', prixVuC: 495 }, { orderId: O4, rateId: 'R-CO', prixVuC: 710 }], totalVuC: 1205, confirme: true }, ctx);
  dit(r.status === 200 && achats() === nLot + 2, 'E11 lot : le total vu confirmé une fois ⇒ deux achats', '');
  // E12 hors permis
  let refuse = false; const n12 = achats();
  try { await F.fetchAvecDelai('https://api.ebay.com/sell/logistics/v1_beta/shipment/create_from_shipping_quote', { method: 'POST', body: '{}' }); } catch (e) { refuse = e && e.name === 'AchatEtiquetteInterdit'; }
  dit(refuse && achats() === n12, 'E12 un appel Logistics HORS du module (sans permis) : refusé par le seul fetch du serveur', '');
  // E13 site DE
  marche = { marketplace: 'EBAY_DE' };
  await E.devis({ orderId: '11-00000-00005' }, ctx);
  dit(appels.filter((a) => a.chemin.endsWith('/shipping_quote')).pop().mp === 'EBAY_DE', 'E13 un compte eBay.de : le devis part sur EBAY_DE', '');
  marche = { marketplace: 'EBAY_FR' };
  // E14 eBay expédie / E15 droit refusé
  r = await E.devis({ orderId: '11-00000-00009' }, ctx);
  dit(r.body.reason === 'gere', 'E14 commande expédiée par eBay (programme) : rien à acheter, dit', r.body.reason);
  refusDevis = 403; r = await E.devis({ orderId: '11-00000-00006' }, ctx); refusDevis = null;
  dit(r.body.reason === 'droit-logistics' && /approuv/.test(r.body.error) && /rien n'a été acheté/.test(r.body.error), 'E15 eBay refuse le droit Logistics : une phrase, rien acheté', r.body.error);
  // E16 annulation
  const nC = appels.filter((a) => a.chemin.endsWith('/cancel')).length;
  r = await E.annuler({ orderId: O1, confirme: true }, ctx);
  dit(r.status === 200 && appels.filter((a) => a.chemin.endsWith('/cancel')).length === nC + 1 && A.etatRegistre(base.get('vendeur-1|ebay_etiquettes'), O1).etat === 'annulee', 'E16 vente annulée : l’étiquette annulée par la route d’eBay, rien racheté', '');
  // E17 l'app lit la 3e source
  const ET = await import(path.join(RACINE, 'src', 'etiquetteEbay.js'));
  const lu = ET.etiquettesEbayDesLignes([{ id: 'ebay_achat_label_' + O1, pdf: true }, { id: 'email_bordebay_' + O2, pdf: true }, { id: 'ebay_achat_label_' + O2, pdf: true }]);
  dit(lu && lu[O1] && lu[O1].source === 'achat' && lu[O2].source === 'email' && /ebay_achat_label_/.test(ET.REQUETE_ETIQUETTES_EBAY), 'E17 Colis lit l’étiquette achetée (l’e-mail gagne s’il existe)', JSON.stringify(lu));

  // E18-E19 (22 déc. soir, regard revendeur — friction 3 : une vendeuse eBay seule, « À envoyer · 2 », aucun bouton, « N° à poser »)
  const MV = await import(path.join(RACINE, 'src', 'ventes', 'modeleVentes.js'));
  const sansNum = MV.rangeeEnvoyer({ cle: 'e1', site: 'ebay', num: '', numAttendu: false });
  const avecOffre = MV.rangeeEnvoyer({ cle: 'e2', site: 'ebay', num: '' });
  const NO = await import(path.join(RACINE, 'src', 'abonnement', 'numerosOffre.js'));
  dit(sansNum.numAttendu === false && avecOffre.numAttendu === true && NO.attributionPermise('gratuit') === false && NO.attributionPermise('gratuit', { moi: true }) === true && NO.attributionPermise('extension') === false && NO.attributionPermise('pro') === true,   // (24 déc., train 7, offre Essentiel) 9,99 : SON N°, pas de N° VRM ; 19,99 : N° VRM
        // (23 déc., train 6) les N° VRM dès 9,99 € : l'offre sans numéros est le Gratuit
    'E18 sans N° de VRM (offre sans numéros, il ne numérote pas) : aucune vente ne réclame « N° à poser » ; sinon comme avant', JSON.stringify([sansNum.numAttendu, avecOffre.numAttendu]));
  const comp = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');
  const vtx = fs.readFileSync(path.join(RACINE, 'src', 'natif', 'ecrans', 'Ventes.jsx'), 'utf8');
  dit(/numAttendu: numeroAttenduAutreSite\(\)/.test(comp) && /const numeroAttenduAutreSite = \(\) => \{ try \{ return attributionPermise\(/.test(comp),
    'E18 l’écran passe la règle des numéros aux ventes Leboncoin, Vestiaire, eBay', '');
  dit(/\{surEnvoyer && E\.lu && ebaySansEtiquette\.length \?/.test(vtx) && /!r\.bordExiste && r\.gestes && r\.gestes\.lien && r\.gestes\.lien\.sorte === 'etiquette-ebay'/.test(vtx) && /sorte === 'etiquette-ebay'/.test(vtx) && /\/sh\/ord\/\?filter=status:AWAITING_SHIPMENT/.test(vtx)
    && /\{ebaySansEtiquette\.length \? <Bouton /.test(fs.readFileSync(path.join(RACINE, 'src', 'natif', 'ecrans', 'VentesBureau.jsx'), 'utf8')),
    'E19 À envoyer (téléphone ET ordinateur), les ventes eBay sans étiquette rangée (528538a04d, eBay parité 5/n : à côté de « Imprimer N »), des ventes eBay sans étiquette : « Étiquettes sur eBay · N » mène chez eBay (une : SA page, plusieurs : à expédier)', '');

  // E20 (23 déc., capture du banc vinted-vers-ebay : « N°44 · sous le plancher ({p}) ») le plancher suit la ligne « À compléter ».
  const RP = await import(path.join(RACINE, 'src', 'ebay', 'recapPublier.js'));
  const ac = RP.aCompleterEbay([{ moteur: 'vinted', vinted: '9', num: '44', etat: 'saute', raison: 'sous-plancher', plancherC: 8000, at: 1 }]);
  const aut = fs.readFileSync(path.join(RACINE, 'src', 'ebay', 'AutomatismesEbay.jsx'), 'utf8');
  dit(ac.length === 1 && ac[0].plancherC === 8000 && /trOu\('eauto\.raison\.' \+ x\.raison, \{ p: eur\(x\.plancherC\) \}/.test(aut),
    'E20 « À compléter pour eBay » : la raison « sous le plancher » reçoit SON plancher (jamais « {p} »)', JSON.stringify(ac));

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
