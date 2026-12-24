// scripts/audit-ebay-surveiller.cjs — eBay à surveiller (23 déc. 2026, lot ebay-huit).
// EXÉCUTE les vrais modules avec les FORMES de la documentation d'eBay :
//   A. santé : `santeVendeur` (Analytics seller_standards_profile — exemple de la doc : MIN_TXN_COUNT, `thresholdLowerBound`,
//      `type: NUMBER` ; une mesure en fraction `{numerator, denominator}` avec `thresholdUpperBound`) donne le SENS du seuil ;
//      `conseilsSante` : dépassé / proche / bon / pas su, le geste, la baisse prévue ; jamais « bon » sans seuil ;
//   B. date limite d'envoi : `alertesDelaiEnvoi` sur des commandes Fulfillment (`lineItems[].lineItemFulfillmentInstructions
//      .shipByDate`) : 24 h puis 4 h, UNE fois chacune ; passée, sans date, postée ⇒ rien ; plafond par passage ;
//   C. la VEILLE (vrai `creerVeilleEbay`, faux eBay, fausse base) : la notification part après une relecture réussie
//      seulement, mémo écrit AVANT ; le passage d'après ne redit rien ; le mémo des nouveautés ne l'efface pas (ni la fin
//      de jeton déjà dite) ;
//   D. sommes de la pub fermées à 9,99 : `fermerMontantsPub` garde taux et nombre de ventes, met les sommes à null ; la
//      route `pubrapport` passe par la porte (plan lu par le serveur) ;
//   E. tailles de vêtements : lettre / jean posés, chiffre jamais converti, liste fermée respectée, rien d'inventé ;
//   F. authenticité : toutes les familles connues (chaussures, sacs, montres), « pas su » sans seuil vérifié.
// RACINE : `AUDIT_RACINE` (un autre arbre, pour prouver le rouge sur l'avant), sinon ce dépôt.
const path = require('path');
const fs = require('fs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const url = (p) => 'file://' + path.join(R, p);
let ko = 0, ok = 0;
const dit = (c, m) => { if (c) ok++; else { ko++; console.log('  ✗ ' + m); } };
const essai = async (p) => { try { return await import(url(p)); } catch (e) { console.log('  ✗ module absent : ' + p); ko++; return {}; } };

(async () => {
  const S = await essai('api/_lib/ebay-surveiller.js');
  const T = await essai('api/_lib/ebay-tableau.js');
  const V = await essai('api/_lib/ebay-veille.js');
  const TV = await essai('src/ebay/taillesVetements.js');
  const VVE = await essai('src/ebay/vintedVersEbay.js');
  const AG = await essai('src/ebay/authenticite.js');
  const bloc = async (nom, f) => { try { await f(); } catch (e) { ko++; console.log('  ✗ ' + nom + ' : ' + e.message.split('\n')[0]); } };

  // ── A. LA SANTÉ ─────────────────────────────────────────────────────────
  await bloc('A', async () => {
    const reponse = { standardsProfiles: [
      { program: 'PROGRAM_GLOBAL', defaultProgram: true, standardsLevel: 'ABOVE_STANDARD', cycle: { cycleType: 'CURRENT', evaluationDate: '2026-12-20T07:00:00.000Z' }, metrics: [
        { metricKey: 'MIN_TXN_COUNT', name: 'Transactions', value: 720, level: 'TOP_RATED', type: 'NUMBER', thresholdLowerBound: 100, thresholdMetaData: '(UPPER,LOWER]' },
        { metricKey: 'DEFECTIVE_TRANSACTION_RATE', name: 'Transaction defect rate', value: { numerator: 4, denominator: 250, value: '1.6' }, level: 'ABOVE_STANDARD', type: 'RATE', thresholdUpperBound: { value: 2 } },
        { metricKey: 'SHIPPING_MISS_RATE', name: 'Late shipment rate', value: { value: '1' }, level: 'TOP_RATED', type: 'RATE', thresholdUpperBound: { value: 3 } },
        { metricKey: 'CLAIMS_SAF_RATE', name: 'Cases closed without seller resolution', value: { value: '0.5' }, level: 'BELOW_STANDARD', type: 'RATE', thresholdUpperBound: { value: 0.3 } },
        { metricKey: 'VALID_TRACKING_UPLOADED_WITHIN_HANDLING_RATE', name: 'Tracking uploaded on time and validated', value: { value: '93' }, level: 'ABOVE_STANDARD', type: 'RATE', thresholdLowerBound: { value: 90 } },
        { metricKey: 'NOUVELLE_MESURE', name: 'Something new', value: 3, level: 'TOP_RATED', type: 'NUMBER' },
      ] },
      { program: 'PROGRAM_GLOBAL', standardsLevel: 'BELOW_STANDARD', cycle: { cycleType: 'PROJECTED' }, metrics: [] },
    ] };
    const niv = T.santeVendeur(reponse);
    const m = (k) => niv.metriques.find((x) => x.cle === k);
    dit(m('MIN_TXN_COUNT').borne === 'min' && m('DEFECTIVE_TRANSACTION_RATE').borne === 'max' && m('NOUVELLE_MESURE').borne === null, 'A1 le sens du seuil (plafond / plancher / aucun) est lu');
    const c = S.conseilsSante({ niveau: niv, nonConforme: { note: 'HIGH', lignes: [] }, nonRecu: { note: 'LOW', lignes: [] } });
    const l = (f) => c.lignes.find((x) => x.famille === f);
    dit(l('defauts').etat === 'proche' && l('defauts').geste === 'defauts', 'A2 1,6 sur 2 au plus ⇒ proche, avec son geste');
    dit(l('retard').etat === 'bon' && l('retard').geste === null, 'A3 1 sur 3 au plus ⇒ bon, aucun geste');
    dit(l('cas').etat === 'depasse', 'A4 « sous le standard » dit par eBay ⇒ dépassé');
    dit(l('suivi').etat === 'proche', 'A5 93 pour un plancher de 90 ⇒ proche');
    dit(l('volume').etat === 'bon', 'A6 720 ventes pour 100 au moins ⇒ bon');
    dit(l('autre').etat === 'pas-su' && l('autre').geste === null, 'A7 une mesure sans seuil ⇒ pas su, aucun conseil inventé');
    dit(l('nonConforme').etat === 'proche' && l('nonRecu').etat === 'bon', 'A8 les notes de réclamations (HIGH ⇒ proche, LOW ⇒ bon)');
    dit(c.baisse === true && l('baisse').etat === 'depasse' && c.etat === 'depasse', 'A9 niveau prévu « sous le standard » ⇒ baisse dite, état général dépassé');
    dit(c.lignes[0].etat === 'depasse' && c.lignes[c.lignes.length - 1].etat === 'pas-su', 'A10 tri : dépassé d’abord, pas su en dernier');
    dit(S.conseilsSante({ niveau: { ko: { raison: 'scope' } } }) === null && S.conseilsSante(null) === null, 'A11 rien de lu ⇒ null (jamais « bon »)');
    dit(S.conseilsSante({ niveau: { niveau: null, programme: '', metriques: [] } }).etat === 'pas-su', 'A12 pas encore évalué (204) ⇒ pas su');
  });

  // ── B. LA DATE LIMITE D'ENVOI ────────────────────────────────────────────
  const T0 = Date.parse('2026-12-23T08:00:00.000Z'), H = 3600e3;
  const cmd = (id, dans, extra = {}) => ({ orderId: id, orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', cancelStatus: { cancelState: 'NONE_REQUESTED' },
    fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO' }], lineItems: [{ title: 'Veste en jean ' + id, sku: 'VRM-' + id.slice(-2), legacyItemId: '110000000001', lineItemFulfillmentStatus: 'NOT_STARTED',
      ...(dans == null ? {} : { lineItemFulfillmentInstructions: { shipByDate: new Date(T0 + dans).toISOString() } }) }], ...extra });
  const orders = [cmd('01-00001-00001', 20 * H), cmd('01-00002-00002', 3 * H), cmd('01-00003-00003', 50 * H), cmd('01-00004-00004', -2 * H), cmd('01-00005-00005', null),
    cmd('01-00006-00006', 2 * H, { orderFulfillmentStatus: 'FULFILLED' })];
  await bloc('B', async () => {
    const a1 = S.alertesDelaiEnvoi(orders, null, T0);
    const ids = a1.aPousser.map((x) => x.orderId + ':' + x.palier).sort();
    dit(JSON.stringify(ids) === JSON.stringify(['01-00001-00001:j1', '01-00002-00002:h4']), 'B1 à 20 h ⇒ 24 h, à 3 h ⇒ 4 h ; à 50 h, passée, sans date, postée ⇒ rien (' + ids.join(',') + ')');
    const a2 = S.alertesDelaiEnvoi(orders, a1.memoApres, T0 + 10 * 60e3);
    dit(a2.aPousser.length === 0, 'B2 le passage d’après ne redit rien');
    const a3 = S.alertesDelaiEnvoi(orders, a1.memoApres, T0 + 17 * H);
    dit(a3.aPousser.length === 1 && a3.aPousser[0].orderId === '01-00001-00001' && a3.aPousser[0].palier === 'h4', 'B3 la même commande sonne encore UNE fois à 4 h');
    dit(S.alertesDelaiEnvoi(null, null, T0) === null, 'B4 commandes pas lues ⇒ null');
    const beaucoup = Array.from({ length: 9 }, (_, i) => cmd('02-0000' + i + '-00000', 5 * H));
    const a4 = S.alertesDelaiEnvoi(beaucoup, {}, T0);
    dit(a4.aPousser.length === S.DELAIS_PAR_PASSAGE && a4.attente === 9 - S.DELAIS_PAR_PASSAGE && Object.keys(a4.memoApres).length === S.DELAIS_PAR_PASSAGE, 'B5 au plus ' + S.DELAIS_PAR_PASSAGE + ' par passage ; le reste attend (pas marqué dit)');
    const n = S.notifDelai(a1.aPousser.find((x) => x.palier === 'h4'), 'boutique');
    dit(/À poster avant 12:00/.test(n.title) && n.cat === 'vente' && /tab=colis/.test(n.url) && /tx=01-00002-00002/.test(n.url) && !/acheteur/i.test(n.body), 'B6 la notification : heure de Paris, Colis, la commande, jamais l’acheteur (' + n.title + ')');
  });

  // ── C. LA VEILLE ─────────────────────────────────────────────────────────
  await bloc('C', async () => {
    const base = {}; const poussees = [];
    const modifierDonnee = async (id, owner, f) => { const avant = base[id] === undefined ? null : JSON.parse(JSON.stringify(base[id])); const apres = f(avant); if (apres === undefined) return true; base[id] = apres; return true; };
    const deps = (relu) => ({ accessToken: async () => ({ ok: true, token: 'jeton' }), relireCommandes: async () => relu, lireDonnee: async (id) => base[id] ?? null, modifierDonnee, storeData: async () => true,
      pousser: async (x) => { poussees.push(x); }, tradingCall: async () => ({ ok: false }), fetcher: async () => ({ status: 204, ok: true, text: async () => '' }), maintenant: () => T0,
      lireEtatJeton: async () => null, lireAPoster: async () => orders });
    const delais = (l) => l.filter((x) => /^ebay-delai-/.test(String(x.tag || '')));
    base.ebay_veille = { finJetonDite: 12345, v: 1, sortes: {}, vus: {} };
    await V.creerVeilleEbay(deps({ ok: false, reason: 'ebay' })).passerCompte({ owner: 'u1', compte: { suffixe: '', pseudo: 'boutique' } });
    dit(delais(poussees).length === 0, 'C1 relecture des commandes RATÉE ⇒ aucune alerte de délai');
    const b1 = await V.creerVeilleEbay(deps({ ok: true })).passerCompte({ owner: 'u1', compte: { suffixe: '', pseudo: 'boutique' } });
    dit(delais(poussees).length === 2 && b1.delais === 2, 'C2 relecture réussie ⇒ 2 alertes (24 h et 4 h)');
    dit(base.ebay_veille && base.ebay_veille.delais && base.ebay_veille.delais['01-00002-00002'] === 'h4', 'C3 le mémo est écrit');
    dit(base.ebay_veille && base.ebay_veille.finJetonDite === 12345, 'C4 la fin de jeton déjà dite SURVIT à la réécriture du mémo');
    await V.creerVeilleEbay(deps({ ok: true })).passerCompte({ owner: 'u1', compte: { suffixe: '', pseudo: 'boutique' } });
    dit(delais(poussees).length === 2, 'C5 le passage d’après ne redit rien');
    const p2 = []; const dd = deps({ ok: true }); dd.modifierDonnee = async () => null; dd.pousser = async (x) => p2.push(x);
    await V.creerVeilleEbay(dd).passerCompte({ owner: 'u2', compte: { suffixe: '_b', pseudo: 'b' } });
    dit(delais(p2).length === 0, 'C6 mémo pas écrit ⇒ aucune notification');
  });

  // ── D. LES SOMMES DE LA PUB FERMÉES À 9,99 ─────────────────────────────────
  await bloc('D', async () => {
    const rapport = { ok: true, campagnes: [{ id: '1', nom: 'Promo', statut: 'RUNNING', taux: '5.0' }], annonces: [{ listingId: '110000000001', taux: '5.0', sponsorisee: true, ventes: 2, pub: 9.4, recu: 120.5, recuSur: 2 }], sansAnnonce: { n: 1, total: 3.2 }, devise: 'EUR' };
    const f = S.fermerMontantsPub(rapport);
    dit(f.montantsFermes === true && f.annonces[0].pub === null && f.annonces[0].recu === null && f.sansAnnonce.total === null, 'D1 frais et argent reçu fermés (null, jamais 0)');
    dit(f.annonces[0].taux === '5.0' && f.annonces[0].ventes === 2 && f.campagnes[0].taux === '5.0', 'D2 taux (le coût avant de promouvoir) et nombre de ventes gardés');
    dit(S.fermerMontantsPub({ ok: false, error: 'x' }).montantsFermes === undefined, 'D3 une erreur passe telle quelle');
  });
  const route = fs.readFileSync(path.join(R, 'api/ebay.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  const blocRoute = (route.match(/pubrapport\s*:[\s\S]{0,700}/) || [''])[0];
  dit(/planServeur\(/.test(blocRoute) && /compta\s*===\s*true/.test(blocRoute) && /fermerMontantsPub\(/.test(blocRoute), 'D4 la route pubrapport décide côté serveur (plan lu, compta, sommes fermées)');

  // ── E. LES TAILLES DE VÊTEMENTS ────────────────────────────────────────────
  await bloc('E', async () => {
    const tailleFermee = { nom: 'Taille', mode: 'SELECTION_ONLY', valeurs: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '38', '40'] };
    dit(TV.valeurTailleVetement(tailleFermee, 'M / 38 / 10').valeur === 'M', 'E1 « M / 38 / 10 » ⇒ M (la lettre, la seule certaine)');
    dit(TV.valeurTailleVetement(tailleFermee, '2XL').valeur === 'XXL', 'E2 2XL = XXL');
    const r38 = TV.valeurTailleVetement(tailleFermee, '38');
    dit(r38.valeur === '' && r38.raison === 'chiffre-sans-table', 'E3 un chiffre seul dans une liste fermée sans système ⇒ vide, raison dite (jamais converti)');
    dit(TV.valeurTailleVetement({ nom: 'Taille FR', mode: 'SELECTION_ONLY', valeurs: ['38', '40'] }, '38', { sysTaille: 'FR' }).valeur === '38', 'E4 un chiffre dans SON système ⇒ posé');
    dit(TV.valeurTailleVetement({ nom: 'Taille UK', mode: 'SELECTION_ONLY', valeurs: ['10', '12'] }, '38', { sysTaille: 'FR' }).valeur === '', 'E5 FR 38 jamais converti en UK');
    dit(TV.valeurTailleVetement({ nom: 'Size', mode: 'FREE_TEXT', valeurs: [] }, 'W32 L34').valeur === 'W32 L34', 'E6 un jean en pouces ⇒ tel quel');
    dit(TV.valeurTailleVetement({ nom: 'Pointure', mode: 'FREE_TEXT' }, 'M').raison === 'pas-taille', 'E7 une pointure n’est pas une taille de vêtement');
    const ax = VVE.aspectsDepuisFiche([{ nom: 'Taille', mode: 'SELECTION_ONLY', valeurs: ['S', 'M', 'L'], requis: true }, { nom: 'Marque', mode: 'FREE_TEXT', valeurs: [] }], { taille: '40', marque: 'Levi’s' });
    dit(!ax.aspects.Taille && ax.manquants.includes('Taille') && ax.aspects.Marque === 'Levi’s', 'E8 la fiche : taille pas sûre ⇒ vide et dite manquante, la marque posée');
    const ax2 = VVE.aspectsDepuisFiche([{ nom: 'Taille', mode: 'SELECTION_ONLY', valeurs: ['S', 'M', 'L'], requis: true }], { taille: 'M / 38 / 10' });
    dit(ax2.aspects.Taille === 'M', 'E9 la fiche : « M / 38 / 10 » ⇒ M dans la liste d’eBay');
  });

  // ── F. L'AUTHENTICITÉ ─────────────────────────────────────────────────────
  await bloc('F', async () => {
    dit(AG.familleAG('169291') === 'sacs' && AG.familleAG('31387') === 'montres' && AG.familleAG('15709') === 'chaussures', 'F1 sacs, montres, chaussures reconnus');
    dit(AG.propositionAG({ categorieId: '169291', prixC: 90000, devise: 'EUR' }, 'DE') === 'pas-su' && AG.propositionAG({ categorieId: '31387', prixC: 900000 }, 'FR') === 'pas-su', 'F2 sac ou montre sans seuil vérifié ⇒ pas su (jamais « éligible »)');
    dit(AG.propositionAG({ categorieId: '15709', prixC: 15000, devise: 'EUR' }, 'DE') === 'pas-su' && AG.propositionAG({ categorieId: '11450', prixC: 50000 }, 'DE') === 'non', 'F3 chaussures eBay.de : seuil de presse retiré (24 déc., point 41) ⇒ pas su ; hors programme ⇒ non');
    dit(AG.agDitParEbay({ itemId: 'v1|1|0', qualifiedPrograms: ['AUTHENTICITY_GUARANTEE'] }) === true, 'F4 le badge vient de la réponse d’eBay, quelle que soit la catégorie');
  });

  console.log(`audit-ebay-surveiller : ${ok} ok, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
