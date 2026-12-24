// ════════════════════════════════════════════════════════════════════════════════════════════════════
//  eBAY PLUS (22 déc. 2026, lot ebay-plus-22dec) — node scripts/audit-ebay-plus-22dec.cjs [--mutation=nom] [--prouve]
//  EXÉCUTE les vraies règles (aucun appel réel à eBay : `fetch` simulé, réponses dans la forme de la documentation) :
//   P  le prix eBay selon SON choix (src/ebay/prixMemeNet.js) :
//      P1 frais LUS sur les commandes du compte (part frais ÷ dû au vendeur, la règle de `tauxDesSites`) ;
//      P2 pas de commandes / aucune aux frais lus ⇒ « pas su » (jamais un taux 0) ; table estimée VIDE, une ligne sans
//         source officielle ignorée, une ligne officielle marquée « estimé » ;
//      P3 le prix « même net » laisse AU MOINS le net Vinted (1 € → 3 000 €, plusieurs taux, fixe compris) ;
//      P4 jamais sous le plancher (remonté et dit à l'écran ; gardé « sous » pour l'automatique ; jamais l'achat — 23 déc.) ;
//      P5 le choix : défaut « même prix », ancienne majoration ⇒ « + X % », UN réglage (`vrm_ebay_majoration`) :
//         `majorationDe` se tait hors « + X % », `avecMajoration` garde le choix ;
//      P6 la publication automatique lit le MÊME choix : « à chaque fois » ⇒ rien ne part, « même net » sans frais
//         publiés ⇒ rien ne part, frais publiés ⇒ prix ≥ net, plancher jamais franchi, pas de choix ⇒ comme avant.
//   R  l'étiquette de retour (api/_lib/ebay-retour-etiquette.js), faux eBay :
//      R1 sans confirmation : aucun appel ; R2 retour clos ou pas accepté : rien n'est envoyé ; R3 suivi déjà là : rien ne
//      repart ; R4 le bon envoi (add_shipping_label, corps) puis « fait » RELU ; R5 jamais `initiate_shipping_label` (§2.8) ;
//      R6 pas de réponse ⇒ « incertain » ; R7 listes de transporteurs identiques app = serveur.
//   L  la date limite d'un retour : lue, dépassée, « délai pas lu » si eBay attend sa décision.
//   B  bénéfice par plateforme : reçu, achat connu, frais sommés sur ce qui est LU, couverture ; frais pas sus ≠ 0.
//   W  le branchement : action `etiquetteretour` (journal des gestes), réponses rapides sur les questions eBay,
//      prix selon le choix à la publication, choix lu par la publication automatique.
//  Mutations (`--prouve`) : `zero` (frais pas lus ⇒ 0), `plancher` (plancher ignoré), `confirme` (étiquette sans
//  confirmation), `achat` (la route qui achète une étiquette), `auto` (l'automatique ignore le choix), `frais0` (frais pas
//  sus comptés 0).
// ════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTATIONS = ['zero', 'plancher', 'confirme', 'achat', 'auto', 'frais0'];
if (process.argv.includes('--prouve')) {
  let r = 0;
  for (const m of MUTATIONS) { let c = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore' }); } catch (e) { c = e.status || 1; } console.log((c === 1 ? '✅ rouge : ' : '❌ reste vert : ') + m); if (c === 1) r++; }
  console.log(`\n${r}/${MUTATIONS.length} mutations rouges`); process.exit(r === MUTATIONS.length ? 0 : 1);
}
// Une mutation : une COPIE mutée du fichier, posée À CÔTÉ de l'original (mêmes imports relatifs), effacée à la fin.
const copies = [];
function fichier(rel) {
  const p = path.join(RACINE, rel);
  const m = MUTS[MUT] && MUTS[MUT][rel];
  if (!m) return p;
  const s = fs.readFileSync(p, 'utf8');
  if (!s.includes(m[0])) { console.log('mutation introuvable : ' + m[0]); process.exit(2); }
  const q = path.join(path.dirname(p), '.mut-' + MUT + '-' + path.basename(p));
  fs.writeFileSync(q, s.replace(m[0], m[1])); copies.push(q);
  return q;
}
process.on('exit', () => { for (const q of copies) { try { fs.unlinkSync(q); } catch (_) {} } });
const MUTS = {
  zero: { 'src/ebay/prixMemeNet.js': ["return { etat: 'pasLu', raison: !Array.isArray(commandes) ? 'commandesPasLues' : 'aucuneVenteLue', marketplace };", "return { etat: 'lu', taux: 0, n: 0, source: 'lu', marketplace };"] },
  plancher: { 'src/ebay/prixMemeNet.js': ["const sous = !!(pl && brutC < pl.c);", "const sous = false;"] },
  confirme: { 'api/_lib/ebay-retour-etiquette.js': ["if (!b || b.confirme !== true) return { ok: false, raison: 'confirmation' };", "if (!b) return { ok: false, raison: 'confirmation' };"] },
  achat: { 'api/_lib/ebay-retour-etiquette.js': ["/add_shipping_label`, a.token", "/initiate_shipping_label`, a.token"] },
  auto: { 'src/ebay/vintedVersEbay.js': ["if (choix && choix.pose) {", "if (false && choix && choix.pose) {"] },
  frais0: { 'src/margePlateforme.js': ["if (l.frais !== null) { const fr", "if (true) { const fr"] },
};

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const imp = (rel) => import(require('url').pathToFileURL(fichier(rel)).href);

(async () => {
  const P = await imp('src/ebay/prixMemeNet.js');
  const A = await import(require('url').pathToFileURL(path.join(RACINE, 'src/ebay/automatismes.js')).href);
  const cmd = (id, du, f, extra = {}) => ({ orderId: id, orderPaymentStatus: 'PAID', creationDate: '2026-12-01T10:00:00Z', paymentSummary: { totalDueSeller: { value: du, currency: 'EUR' } }, totalMarketplaceFee: { value: f, currency: 'EUR' }, ...extra });

  // ── P1 ──
  const m = P.modeleFraisEbay({ commandes: [cmd('1', '100.00', '12.00'), cmd('2', '50.00', '6.35')], marketplace: 'EBAY_DE' });
  dit(m.etat === 'lu' && m.taux === 1223 && m.n === 2 && m.marketplace === 'EBAY_DE', 'P1 frais LUS sur ses commandes : part 12,23 %, 2 ventes, son marché', JSON.stringify(m));
  const mFrais = P.modeleFraisEbay({ commandes: [cmd('3', '80.00', '9.00', { totalMarketplaceFee: undefined })] });
  // ── P2 ──
  const m0 = P.modeleFraisEbay({ commandes: null }), mV = P.modeleFraisEbay({ commandes: [] });
  dit(m0.etat === 'pasLu' && mV.etat === 'pasLu' && mFrais.etat === 'pasLu' && m0.taux === undefined, 'P2 commandes pas lues / aucune / frais pas lus ⇒ « pas su », jamais un taux 0', [m0.raison, mV.raison, mFrais.raison].join(','));
  const pn0 = P.prixMemeNet({ prixVinted: 80, modele: m0 });
  dit(pn0.etat === 'pasLu' && pn0.proposeC === undefined, 'P2 « pas su » ⇒ aucun prix proposé', pn0.etat);
  // (22 déc., lot ebay-fini) La table est remplie depuis les pages OFFICIELLES d'ebay.fr lues ce jour : chaque ligne a sa
  // source ebay.fr, sa date, son statut ; aucune ligne ne s'applique sans statut connu (jamais « particulier » par défaut).
  const T = P.TABLE_FRAIS_EBAY;
  dit(Array.isArray(T) && T.length >= 2 && T.every((x) => /^https:\/\/www\.ebay\.fr\/help\//.test(x.source) && /^\d{4}-\d{2}-\d{2}$/.test(x.depuis) && /^\d{4}-\d{2}-\d{2}$/.test(x.lu) && (x.statut === 'pro' || x.statut === 'particulier')),
    'P2 table estimée : chaque ligne a sa source ebay.fr, sa date et son statut', String(T.length));
  const sansStatut = P.modeleFraisEbay({ commandes: [], statut: '' }), proSansCat = P.modeleFraisEbay({ commandes: [], statut: 'pro' });
  const proBasket = P.modeleFraisEbay({ commandes: [], statut: 'pro', categorieId: '15709' }), part = P.modeleFraisEbay({ commandes: [], statut: 'particulier' });
  dit(sansStatut.etat === 'pasLu' && proSansCat.etat === 'pasLu' && proBasket.etat === 'estime' && proBasket.taux === 1235 && proBasket.fixeC === 35 && proBasket.ht === true && part.etat === 'estime' && part.taux === 0 && part.fixeC === 0,
    'P2 statut pas su ⇒ « pas su » ; pro hors baskets ⇒ « pas su » ; pro baskets 12,35 % + 0,35 € HT ; particulier 0', [sansStatut.etat, proSansCat.etat, proBasket.taux, part.taux].join('/'));
  const tSans = P.modeleFraisEbay({ commandes: [], statut: 'pro', table: [{ marketplace: 'EBAY_FR', statut: 'pro', depuis: '2026-09-01', source: 'https://un-blog.example/frais', taux: 900, fixeC: 35 }] });
  const tOff = P.modeleFraisEbay({ commandes: [], statut: 'pro', table: [{ marketplace: 'EBAY_FR', statut: 'pro', depuis: '2026-09-01', source: 'https://www.ebay.fr/help/x', taux: 900, fixeC: 35 }] });
  dit(tSans.etat === 'pasLu' && tOff.etat === 'estime' && tOff.fixeC === 35, 'P2 une ligne sans source officielle est ignorée ; une ligne officielle est « estimé »', tSans.etat + '/' + tOff.etat);
  const lu = P.modeleFraisEbay({ commandes: [cmd('9', '100.00', '12.00')], statut: 'particulier' });
  dit(lu.etat === 'lu', 'P2 des frais LUS sur ses ventes passent avant la table', lu.etat);

  // ── P3 ──
  let pire = null;
  for (const taux of [0, 1, 500, 1223, 1500, 2999]) for (const fixe of [0, 35]) for (let e = 100; e <= 300000; e += (e < 5000 ? 37 : 997)) {
    const mod = fixe ? { etat: 'estime', taux, fixeC: fixe, depuis: '2026-09-01', source: 'https://www.ebay.fr/x' } : { etat: 'lu', taux, n: 3 };
    const r = P.prixMemeNet({ prixVinted: (e / 100).toFixed(2), modele: mod });
    if (r.etat !== 'ok' || r.netProposeC < e || r.proposeC % 100 !== 0 || r.exactC > r.arrondiC) { pire = { taux, fixe, e, r: r.etat, net: r.netProposeC }; break; }
    // Le prix exact est le PLUS PETIT : un centime de moins ne suffit plus.
    if (r.exactC > e && P.netAvecFixe(r.exactC - 1, taux, fixe) >= e) { pire = { taux, fixe, e, plusPetit: false }; break; }
  }
  dit(!pire, 'P3 « même net » : le net laissé ≥ le prix Vinted, prix exact le plus petit, arrondi à l’euro (1 € → 3 000 €, fixe compris)', pire ? JSON.stringify(pire) : '');

  // ── P4 ──
  const sp = P.prixSelonChoix({ choix: { mode: 'net' }, prixVinted: 80, modele: m, plancher: { c: 9500, de: 'mini' } });
  const spA = P.prixSelonChoix({ choix: { mode: 'meme' }, prixVinted: 40, mini: '55', relever: false });
  const spB = P.prixSelonChoix({ choix: { mode: 'pct', pct: 10 }, prixVinted: 40, achat: '60' });
  dit(sp.etat === 'ok' && sp.prixC === 9500 && sp.releve && spA.sousPlancher && spA.prixC === 4000 && spB.prixC === 4400 && !spB.sousPlancher && !spB.releve,
    'P4 jamais sous le plancher : remonté et dit (écran), gardé « sous » pour l’automatique ; (23 déc.) le prix d’achat seul n’en est plus un', [sp.prixC, spA.prixC, spB.prixC].join(','));
  const ch = P.prixSelonChoix({ choix: { mode: 'choisir' }, prixVinted: 80, mini: 50 });
  dit(ch.etat === 'choisir' && ch.prixC === undefined && ch.plancherC === 5000, 'P4 « je choisis à chaque fois » : aucun prix pré-rempli, le plancher dit', JSON.stringify(ch));

  // ── P5 ──
  const d = P.choixPrixEbay(null, 'principal'), leg = P.choixPrixEbay({ v: 1, comptes: { principal: 10 } }, 'principal');
  dit(d.mode === 'meme' && !d.pose && leg.mode === 'pct' && leg.pct === 10 && leg.pose, 'P5 défaut « même prix » (pas encore demandé) ; ancienne majoration ⇒ « + 10 % »', d.mode + '/' + leg.mode);
  const v1 = P.avecChoixPrix({ v: 1, comptes: { principal: 10, k2: 5 } }, 'principal', 'net');
  dit(A.majorationDe(v1, 'principal') === 0 && A.majorationDe(v1, 'k2') === 5 && v1.comptes.principal === 10 && P.choixPrixEbay(v1, 'principal').mode === 'net',
    'P5 UN réglage : « même net » fait taire la majoration de CE compte, l’autre compte et le + x % rangé restent', JSON.stringify(v1));
  const v2 = A.avecMajoration(v1, 'k2', 8);
  dit(v2.modes && v2.modes.principal === 'net' && v2.comptes.k2 === 8, 'P5 changer le + x % garde le choix de prix', JSON.stringify(v2));
  const v3 = P.avecFraisPublies(v1, 'principal', m, 1e12);
  const mp = P.modeleDesFraisPublies(P.choixPrixEbay(v3, 'principal'), 1e12 + 1000);
  const mpVieux = P.modeleDesFraisPublies(P.choixPrixEbay(v3, 'principal'), 1e12 + P.FRAIS_AGE_MAX_MS + 1);
  dit(mp.etat === 'lu' && mp.taux === 1223 && mpVieux.etat === 'pasLu' && P.avecFraisPublies(v1, 'principal', m0, 1e12) === v1, 'P5 frais publiés pour le serveur (seulement LUS), trop vieux ⇒ « pas su »', mp.etat + '/' + mpVieux.etat);

  // ── P6 ── la publication automatique (src/ebay/vintedVersEbay.js `prixPourEbay`)
  const V = await imp('src/ebay/vintedVersEbay.js');
  const t = 1.8e12;
  const planchers = { v: 1, at: t - 1000, parNum: { 7: [6000, null] }, presents: null };
  const base = { prix: { amount: '80.00', currency_code: 'EUR' }, pct: 0, planchers, num: '7', maintenant: t };
  const sansChoix = V.prixPourEbay({ ...base });
  const aChoisir = V.prixPourEbay({ ...base, choix: { mode: 'choisir', pose: true } });
  const netSans = V.prixPourEbay({ ...base, choix: { mode: 'net', pose: true, frais: null } });
  const netAvec = V.prixPourEbay({ ...base, choix: { mode: 'net', pose: true, frais: { taux: 1223, n: 4, at: t - 5000 } } });
  const sous = V.prixPourEbay({ ...base, prix: { amount: '40.00', currency_code: 'EUR' }, choix: { mode: 'meme', pose: true } });
  dit(sansChoix.ok && sansChoix.prixC === 8000, 'P6 pas encore de choix : comme avant (le + x % du moteur)', String(sansChoix.prixC));
  dit(!aChoisir.ok && aChoisir.raison === 'prix-a-choisir', 'P6 « je choisis à chaque fois » : rien ne part seul', aChoisir.raison);
  dit(!netSans.ok && netSans.raison === 'frais-pas-lus', 'P6 « même net » sans frais publiés : rien ne part (jamais un taux 0)', netSans.raison);
  dit(netAvec.ok && netAvec.prixC === 9200 && Math.round(netAvec.prixC * (1 - 0.1223)) >= 8000, 'P6 « même net » avec frais lus : 92 € (≥ 80 € nets)', String(netAvec.prixC));
  dit(!sous.ok && sous.raison === 'sous-plancher', 'P6 le plancher n’est jamais franchi par l’automatique', sous.raison);

  // ── R ── l'étiquette de retour
  const E = await imp('api/_lib/ebay-retour-etiquette.js');
  const journal = [];
  let etat = 'RETURN_ACCEPTED', suiviLu = null, panne = false;
  const repondre = (status, data) => ({ status, text: async () => (data == null ? '' : JSON.stringify(data)) });
  const fetcher = async (url, init = {}) => {
    journal.push({ url: String(url), method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null, mk: init.headers && init.headers['X-EBAY-C-MARKETPLACE-ID'] });
    if (/add_shipping_label|initiate_shipping_label/.test(url)) { if (panne) return repondre(503, null); const b = JSON.parse(init.body); suiviLu = b.trackingNumber; return repondre(200, {}); }
    if (/\/return\/\d+$/.test(url)) return repondre(200, { summary: { returnId: '5001', orderId: '12-34567-89012', state: etat, creationInfo: { item: { itemId: '111', itemTitle: 'Air Max' } }, ...(suiviLu ? { returnShipmentInfo: { shipmentTracking: { trackingNumber: suiviLu, carrierEnum: 'COLISSIMO' } } } : {}) } });
    return repondre(404, null);
  };
  const route = E.creerEtiquetteRetourEbay({ accessToken: async () => ({ ok: true, token: 'jeton' }), fetcher, marketplace: () => 'EBAY_IT' });
  const corps = { returnId: '5001', transporteur: 'COLISSIMO', suivi: '6A 1234 5678 9', confirme: true };
  let r = await route.etiquetteRetour({ ...corps, confirme: undefined }, {});
  dit(r.body.ok === false && r.body.reason === 'confirmation' && journal.length === 0, 'R1 sans SA confirmation : aucun appel à eBay', r.body.reason);
  etat = 'CLOSED'; journal.length = 0;
  r = await route.etiquetteRetour(corps, {});
  const r2etat = (etat = 'RETURN_REQUESTED', await route.etiquetteRetour(corps, {}));
  dit(r.body.reason === 'close' && r2etat.body.reason === 'etat' && !journal.some((j) => j.method === 'POST'), 'R2 retour clos / pas encore accepté : rien n’est envoyé', r.body.reason + '/' + r2etat.body.reason);
  etat = 'RETURN_ACCEPTED'; journal.length = 0;
  r = await route.etiquetteRetour(corps, {});
  const post = journal.find((j) => j.method === 'POST');
  dit(r.body.ok && r.body.fait === true && post && /\/post-order\/v2\/return\/5001\/add_shipping_label$/.test(post.url) && post.body.carrierEnum === 'COLISSIMO' && post.body.labelAction === 'PURCHASE_LABEL' && post.body.trackingNumber === '6A123456789' && post.mk === 'EBAY_IT',
    'R4 le bon envoi (add_shipping_label, transporteur, suivi sans espaces, marché du compte) puis « fait » RELU', post ? post.url : 'aucun POST');
  journal.length = 0;
  r = await route.etiquetteRetour(corps, {});
  dit(r.body.deja === true && !journal.some((j) => j.method === 'POST'), 'R3 suivi de retour déjà là : rien ne repart', JSON.stringify(r.body));
  dit(!journal.concat(post ? [post] : []).some((j) => /initiate_shipping_label/.test(j.url)), 'R5 jamais la route qui ACHÈTE une étiquette (§2.8)', '');
  suiviLu = null; panne = true; journal.length = 0;
  r = await route.etiquetteRetour(corps, {});
  dit(r.status === 504 && r.body.reason === 'incertain', 'R6 eBay ne répond pas : « incertain », jamais « fait » ni « refusé »', r.body.reason);
  panne = false;
  const bad = await route.etiquetteRetour({ ...corps, transporteur: 'PIGEON' }, {});
  dit(bad.body.reason === 'transporteur', 'R7 un transporteur hors liste ne part pas', bad.body.reason);
  const app = fs.readFileSync(path.join(RACINE, 'src/ebay/EtiquetteRetourEbay.jsx'), 'utf8');
  const listeApp = JSON.parse((app.match(/TRANSPORTEURS_RETOUR_APP = Object\.freeze\((\[[^\]]+\])/) || [])[1].replace(/'/g, '"'));
  dit(JSON.stringify(listeApp) === JSON.stringify(E.TRANSPORTEURS_RETOUR), 'R7 listes de transporteurs identiques app = serveur', listeApp.length + '/' + E.TRANSPORTEURS_RETOUR.length);
  // (22 déc., lot ebay-fini) ShippingCarrierEnum officiel : Chronopost, DPD, GLS n'y sont pas ⇒ OTHER + leur nom.
  const cChrono = E.corpsEtiquetteRetour({ transporteur: 'CHRONOPOST', suivi: 'XY123456', commentaire: '' });
  const cColis = E.corpsEtiquetteRetour({ transporteur: 'COLISSIMO', suivi: 'XY123456', commentaire: '' });
  dit(cChrono.carrierEnum === 'OTHER' && cChrono.carrierName === 'Chronopost' && cColis.carrierEnum === 'COLISSIMO' && !('carrierName' in cColis)
    && E.TRANSPORTEURS_RETOUR.every((t) => E.CARRIER_ENUM_DOC.includes(E.corpsEtiquetteRetour({ transporteur: t, suivi: 'XY123456' }).carrierEnum)) && cColis.labelAction === 'PURCHASE_LABEL',
    'R8 corps conforme à la doc : labelAction obligatoire, transporteur hors liste eBay ⇒ OTHER + nom', JSON.stringify(cChrono));

  // ── L ── (module de l'app : i18n chargé, tr rendu en français)
  const L = await import(require('url').pathToFileURL(path.join(RACINE, 'src/ebay/retoursLimite.js')).href);
  const n0 = Date.parse('2026-12-22T10:00:00Z');
  const l1 = L.limiteRetour({ etat: 'RETURN_REQUESTED', limite: '2026-12-24T10:00:00Z' }, n0), l2 = L.limiteRetour({ etat: 'RETURN_REQUESTED', limite: '2026-12-20T10:00:00Z' }, n0);
  const l3 = L.limiteRetour({ etat: 'RETURN_REQUESTED' }, n0), l4 = L.limiteRetour({ etat: 'CLOSED', limite: '2026-12-24T10:00:00Z' }, n0);
  dit(l1.cle === 'avant' && l2.cle === 'passe' && l3.cle === 'pasLu' && l4.cle === '', 'L la date limite : à venir, dépassée, « délai pas lu » (jamais devinée), rien pour un retour clos', [l1.cle, l2.cle, l3.cle, l4.cle || '∅'].join(','));

  // ── B ──
  const M = await imp('src/margePlateforme.js');
  const ts = Date.parse('2026-12-10T12:00:00Z');
  const R = M.margeParPlateforme({ vendu: [{ plateforme: 'eBay', ts, eur: 90 }, { plateforme: 'eBay', ts, eur: 50 }], releve: [
    { plateforme: 'eBay', ts, eur: 90, achat: 40, frais: 0 }, { plateforme: 'eBay', ts, eur: 50, achat: null, frais: 2 }, { plateforme: 'eBay', ts, eur: null, achat: 30, frais: null },
  ], de: ts - 1e9, a: ts + 1e9 });
  const e = R.plateformes.find((p) => p.plat === 'eBay');
  dit(e.recu === 14000 && e.nRecu === 2 && e.achat === 7000 && e.nAchat === 2 && e.frais === 200 && e.nFrais === 2 && e.nFin === 3 && e.total === 5000 && e.nConnu === 1,
    'B reçu, achat connu, frais sommés sur ce qui est LU (frais pas sus jamais 0), bénéfice sur 1 connue', JSON.stringify({ recu: e.recu, achat: e.achat, frais: e.frais, nFrais: e.nFrais, total: e.total }));

  // ── W ── le branchement (commentaires retirés avant de chercher)
  const sans = (rel) => fs.readFileSync(path.join(RACINE, rel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const ebay = sans('api/ebay.js');
  dit(/etiquetteretour:\s*\(ctx\)\s*=>\s*etiquetteRetourEbay\.etiquetteRetour\(b, ctx\)/.test(ebay) && /commerciales=new Set\(\[[^\]]*'etiquetteretour'/.test(ebay), 'W1 action `etiquetteretour` branchée et journalisée (« Ce que VRM a fait »)', '');
  dit(/<ReponsesRapidesEbay\b/.test(sans('src/ebayGestion.jsx')) && /<ReponsesRapidesApp\b[^>]*site="ebay"/.test(sans('src/ebay/ReponsesRapidesEbay.jsx')), 'W2 réponses rapides de Vinted sur une question eBay (même règle, mêmes modèles)', '');
  const pub = sans('src/ecrans/Ebay.jsx');
  dit(/prixSelonChoix\(/.test(pub) && /<ChoixPrixEbay\b[^>]*premiere/.test(pub) && /<LignePrixChoix\b/.test(pub) && !/prixMajore\(/.test(pub), 'W3 publication : prix selon SON choix, question de la première fois, ligne « Pourquoi ? »', '');
  dit(/choix:\s*k\.choixPrix/.test(sans('api/_lib/ebay-vinted-auto.js')) && /choixPrix:\s*choixPrixEbay\(lv\.majoration, ref\)/.test(sans('api/_lib/ebay-automatismes.js')), 'W4 la publication automatique lit le MÊME réglage', '');
  dit(/<ChoixPrixEbay\b/.test(sans('src/ebay/AutomatismesEbay.jsx')), 'W5 le choix se règle par compte dans eBay › Automatismes', '');

  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-plus-22dec : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(3); });
