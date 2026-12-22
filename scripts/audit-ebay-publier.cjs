// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : PUBLIER SUR eBAY — LA LIVRAISON CHOISIE, LE RÉCAPITULATIF, LA PUBLICATION AUTOMATIQUE (11 déc., lot ebay-publier)
//         node scripts/audit-ebay-publier.cjs                  (règles + vraie route + mutations)
//         node scripts/audit-ebay-publier.cjs --sans-mutations
// ═══════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « que la livraison soit bien mise dans l'application pour que les acheteurs puissent parfaitement
// choisir ce qu'ils veulent, que l'on puisse bien valider ce que l'on veut au moment de poster l'article, que la
// publication automatique se fasse si on l'a activé ». §2.8 : l'ACHETEUR paie le port ; VRM ne pose jamais « livraison
// gratuite » et n'achète jamais d'étiquette. Tout est INVENTÉ ici ; aucun réseau.
//   L. les règles de la livraison (src/ebay/livraisonEbay.js) : lue, jamais choisie par VRM, « pas su » bloque
//   R. le récapitulatif (src/ebay/recapPublier.js) : blocages en haut, « Publier » éteint tant qu'il en reste,
//      refus d'eBay jamais avalé, article vendu jamais publié, titre jugé sans IA
//   A. « À compléter pour eBay » (aCompleterEbay) : par identité, la dernière ligne du journal fait foi
//   X. la VRAIE route api/ebay.js (`pubverify`) : SA règle ⇒ <SellerShippingProfile>, aucun <ShippingDetails>,
//      jamais FreeShipping ; livraison gérée inchangée ; règle illisible ⇒ rien n'est envoyé
//   E. les refus d'eBay sur l'expédition traduits en geste ; un code inconnu ⇒ « autre » (le message d'eBay gardé)
//   U. le câblage de l'écran : « Publier sur eBay » ouvre le récapitulatif ; seul le récap publie
//   V. la publication automatique (audit-vinted-vers-ebay.cjs, exécuté) : relue chez eBay, jamais deux, jamais en
//      « Mes règles » sans lui
// Mutations (copie de l'arbre mutée, l'audit relancé DEPUIS elle, doit être ROUGE) :
//   gratuite  : la route pose « livraison gratuite »         choix-seul : VRM choisit la règle à sa place
//   offerte   : l'auto accepte une règle qui offre le port   refus      : le refus d'eBay est avalé
//   bloque    : « Publier » s'allume malgré un blocage       vendu      : un article vendu (garde) se publie
//   serie     : un « incertain » ne coupe plus la série (risque de double)
//   + celles de la publication automatique : deux (double publication), relecture (« publiée » sans relecture),
//     politique (publiée seule en « Mes règles »).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — exécuté', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ').slice(0, 300)); } };
const imp = (rel) => import('file://' + path.join(RACINE, rel));
const lire = (rel) => fs.readFileSync(path.join(RACINE, rel), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

// Des règles d'expédition telles que l'Account API les rend (`fulfillmentPolicies[]`) — inventées.
const POL_RELAIS = { fulfillmentPolicyId: '6100000001', name: 'Relais et domicile', handlingTime: { value: 2, unit: 'DAY' },
  shippingOptions: [{ optionType: 'DOMESTIC', costType: 'FLAT_RATE', shippingServices: [
    { shippingServiceCode: 'FR_MondialRelay', shippingCost: { value: '4.90', currency: 'EUR' } },
    { shippingServiceCode: 'FR_ColissimoLabel', shippingCost: { value: '7.50', currency: 'EUR' } }] },
  { optionType: 'INTERNATIONAL', costType: 'FLAT_RATE', shippingServices: [{ shippingServiceCode: 'FR_ColissimoInternational', shippingCost: { value: '19.00', currency: 'EUR' } }] }] };
const POL_OFFERTE = { fulfillmentPolicyId: '6100000002', name: 'Port offert', handlingTime: { value: 1, unit: 'DAY' },
  shippingOptions: [{ optionType: 'DOMESTIC', costType: 'FLAT_RATE', shippingServices: [{ shippingServiceCode: 'FR_ColissimoLabel', freeShipping: true }] }] };
const POL_CALCULE = { fulfillmentPolicyId: '6100000003', name: 'Calculé', shippingOptions: [{ optionType: 'DOMESTIC', costType: 'CALCULATED', shippingServices: [{ shippingServiceCode: 'FR_Chronopost' }] }] };

// ── L. LA LIVRAISON ─────────────────────────────────────────────────────────
async function sectionL() {
  const L = await imp('src/ebay/livraisonEbay.js');
  const pols = L.lireExpeditions({ fulfillmentPolicies: [POL_RELAIS, POL_OFFERTE, POL_CALCULE, { fulfillmentPolicyId: 'x' }] });
  const [r, o, c] = pols || [];
  dit(pols && pols.length === 3, 'L1 les règles lues chez eBay ; une forme illisible est écartée (jamais inventée)', JSON.stringify(pols && pols.map((p) => p.id)));
  dit(r && r.delai === 2 && r.services.length === 3 && r.services[0].prixC === 490 && r.services[0].relais === true && r.services[1].relais === false && r.international === true && r.relais === true && !r.portOffert,
    'L2 une règle se lit : services, prix, point relais SEULEMENT si le code d\'eBay le dit, l\'étranger, le délai', JSON.stringify(r && r.services));
  dit(o && o.portOffert === true && c && c.calcule === true && c.portOffert === false && c.services[0].prixC === null, 'L3 « port offert » lu tel qu\'eBay le dit ; un tarif calculé n\'est PAS offert (prix « — »)', JSON.stringify({ o: o && o.portOffert, c: c && c.services }));
  dit(L.lireExpeditions({}) === null && L.lireExpeditions(null) === null, 'L4 rien lu ⇒ null (« pas su »), jamais une liste vide');
  const g = L.choixLivraison({ compte: L.livraisonCompte(null, 'principal'), politiques: undefined });
  dit(g.mode === 'geree' && g.etat === 'pret' && !g.blocage && L.livraisonCompte({}, 'x').mode === 'geree', 'L5 par défaut : livraison GÉRÉE par eBay (son compte, §2.8), prête sans rien lire', JSON.stringify(g));
  const pol = { mode: 'politique', politique: '' };
  const lect = L.choixLivraison({ compte: pol, politiques: undefined }), ps = L.choixLivraison({ compte: pol, politiques: null }), aucune = L.choixLivraison({ compte: pol, politiques: [] });
  dit(lect.blocage && lect.blocage.cle === 'lecture' && ps.blocage && ps.blocage.cle === 'passu' && aucune.blocage && aucune.blocage.cle === 'aucune',
    'L6 « Mes règles » : en lecture / pas su / aucune ⇒ BLOQUÉ avec sa raison (rien n\'est inventé)', [lect.etat, ps.etat, aucune.etat].join(','));
  // (11 déc., choix de Julien) Sans SON choix : SA PREMIÈRE règle telle qu'eBay la liste, dite (`parDefaut`) ; une première
  // règle qui OFFRE le port n'est jamais prise (§2.8) — c'est alors SON toucher.
  const premiere = L.choixLivraison({ compte: pol, politiques: [r, o] }), premOff = L.choixLivraison({ compte: pol, politiques: [o, r] });
  dit(premiere.etat === 'pret' && premiere.parDefaut === true && premiere.politique && premiere.politique.id === r.id && !premiere.blocage
    && premOff.etat === 'a-choisir' && premOff.blocage && premOff.blocage.cle === 'choisir' && !premOff.politique,
    'L7 sans son choix : SA première règle eBay (dite) ; une première règle qui offre le port n\'est jamais prise seule', JSON.stringify([premiere.etat, premiere.politique && premiere.politique.id, premOff.etat]));
  const art = L.choixLivraison({ compte: { mode: 'politique', politique: r.id }, article: { mode: 'politique', politique: o.id }, politiques: pols });
  const intro = L.choixLivraison({ compte: { mode: 'politique', politique: '6199999999' }, politiques: pols });
  dit(art.etat === 'pret' && art.politique.id === o.id && intro.blocage && intro.blocage.cle === 'introuvable', 'L8 le choix de CET article gagne sur le défaut du compte ; une règle disparue chez eBay ⇒ « introuvable », bloqué', [art.politique && art.politique.id, intro.etat].join(','));
  const ch = L.choixLivraison({ compte: { mode: 'politique', politique: r.id }, politiques: pols });
  dit(ch.ligne.cle === 'politique' && ch.ligne.services.length === 2 && ch.ligne.services.every((s) => !s.offert) && ch.ligne.etranger === true, 'L9 la ligne « L\'acheteur choisit » vient de la règle lue (services du pays, l\'étranger)', JSON.stringify(ch.ligne));
  dit(JSON.stringify(L.itemLivraison(g)) === '{}' && JSON.stringify(L.itemLivraison(ch)) === JSON.stringify({ livraison: 'politique', politiqueExpedition: r.id }) && L.itemLivraison(ps) === null,
    'L10 l\'item : livraison gérée = rien de neuf (l\'item d\'avant) ; SA règle = son identifiant ; pas prêt ⇒ rien');
  const reg = L.avecLivraisonCompte({ autre: { mode: 'geree' } }, 'pro', { mode: 'politique', politique: r.id });
  dit(reg.autre && reg.pro && reg.pro.mode === 'politique' && L.livraisonCompte(reg, 'pro').politique === r.id && L.livraisonCompte(reg, 'autre').mode === 'geree', 'L11 un défaut PAR compte eBay, gardé sans toucher aux autres comptes', JSON.stringify(reg));
  const a1 = L.livraisonAuto({ mode: 'geree' }), a2 = L.livraisonAuto({ mode: 'politique', politique: o.id }, pols), a3 = L.livraisonAuto({ mode: 'politique', politique: r.id }, null);
  dit(a1.ok && !a2.ok && a2.raison === 'livraison-offerte' && !a3.ok && a3.raison === 'livraison-pas-su', 'L12 la publication automatique : jamais une règle qui offre le port, jamais sur « pas su »', JSON.stringify([a1, a2, a3]));
  // L14 (11 déc.) LE NOM À L'ÉCRAN, partagé avec la feuille Colissimo : transporteur + sorte, jamais le libellé brut ;
  //  « relais » seulement si le code le dit ; un transporteur inconnu garde les mots du code (rien d'inventé).
  { const n = (c) => L.nomServiceLisible(c);
    dit(n('FR_ColissimoLabel') === 'Colissimo domicile' && n('FR_MondialRelay') === 'Mondial Relay relais' && n('FR_ChronopostShop2Shop') === 'Chronopost relais'
      && n('FR_ColissimoInternational') === 'Colissimo international' && n('FR_Chronopost') === 'Chronopost domicile' && n('FR_TransporteurInconnu') === 'Transporteur Inconnu'
      && L.nomServiceLisible('FR_MondialRelay', { relais: 'pickup point' }) === 'Mondial Relay pickup point',
      'L14 nom de service lisible et partagé : « Colissimo domicile », « Mondial Relay relais », jamais le libellé brut',
      ['FR_ColissimoLabel', 'FR_MondialRelay', 'FR_ChronopostShop2Shop', 'FR_TransporteurInconnu'].map(n).join(' | ')); }
  dit(!/freeShipping\s*[:=]\s*true|FreeShipping>true/.test(sansCommentaires(lire('src/ebay/livraisonEbay.js')).replace("sv.freeShipping === true", '')), 'L13 aucune règle de VRM n\'écrit « livraison gratuite » (seulement la lire)');
}

// ── R. LE RÉCAPITULATIF ─────────────────────────────────────────────────────
async function sectionR() {
  const R = await imp('src/ebay/recapPublier.js');
  const L = await imp('src/ebay/livraisonEbay.js');
  const liv = L.choixLivraison({ compte: { mode: 'geree' } });
  const base = { item: { title: 'Nike Air Max 1 Bleu 42', price: '74.00' }, photos: ['https://x.test/1.jpg', 'https://x.test/2.jpg'], titre: 'Nike Air Max 1 Bleu 42', prix: '74', etat: 'Très bon état',
    categorie: { id: '15709', nom: 'Baskets' }, aspects: { Marque: 'Nike', Pointure: '42' }, problemes: [], livraison: liv, site: { code: 'FR', nom: 'ebay.fr' }, compte: '',
    offre: { accepte: 70, refuse: 60 }, numero: '41', garde: null, verif: { ok: true, frais: 0 }, faits: { marque: 'Nike', modele: 'Air Max 1', taille: '42' } };
  const ok = R.recapPublication(base);
  const cles = ok.lignes.map((l) => l.cle);
  dit(ok.pret && !ok.blocages.length && ['photos', 'titre', 'prix', 'etat', 'categorie', 'aspects', 'livraison', 'site', 'offre', 'numero', 'frais'].every((k) => cles.includes(k)),
    'R1 complet ⇒ prêt ; chaque ligne est là (photos, titre, prix, état, catégorie, caractéristiques, livraison, site, offre, N°, frais)', cles.join(','));
  const num = ok.lignes.find((l) => l.cle === 'numero');
  dit(num && num.vars.sku === 'VRM-41' && ok.lignes.find((l) => l.cle === 'photos').vars.premiere === 'https://x.test/1.jpg', 'R2 le N° et son SKU VRM-{n°} ; la 1re photo est la principale');
  const prix = ok.lignes.find((l) => l.cle === 'prix');
  dit(prix && prix.vars.prix === 74 && !('conseille' in prix.vars) && !/conseill/i.test(sansCommentaires(lire('src/ebay/recapPublier.js'))), 'R3 le prix est SON prix, jamais un prix conseillé');
  const jt = R.jugerTitre('Nike Bleu 42,5', { marque: 'nike', modele: 'Air Max 1', taille: '42.5' });
  const long = R.jugerTitre('x'.repeat(81), {});
  dit(jt.manquants.length === 1 && jt.manquants[0].quoi === 'modele' && long.trop && long.n === 81 && long.max === 80, 'R4 le titre jugé SANS IA : /80, les mots manquants parmi marque, modèle, taille (« 42,5 » = « 42.5 »)', JSON.stringify(jt.manquants));
  const vendu = R.recapPublication({ ...base, garde: { k: 'vendue', t: 'Cet article est vendu sur Vinted.' } });
  dit(!vendu.pret && vendu.blocages[0].cle === 'garde' && vendu.blocages[0].vars.k === 'vendue', 'R5 un article VENDU (ou déjà sur eBay, ou pas su) : bloqué, et c\'est le premier blocage', JSON.stringify(vendu.blocages[0]));
  const vide = R.recapPublication({ ...base, item: null, err: 'x', photos: [], titre: '', prix: '', categorie: null, verif: undefined });
  const cv = vide.blocages.map((b) => b.cle);
  dit(!vide.pret && cv.includes('photos') && cv.includes('titreVide') && cv.includes('prix') && cv.includes('categorie') && vide.blocages.every((b) => b.bloc), 'R6 ce qui manque est un blocage, chacun avec le bloc où le corriger', cv.join(','));
  const asp = R.recapPublication({ ...base, problemes: [{ cle: 'manque', nom: 'Pointure' }] });
  dit(!asp.pret && asp.blocages.some((b) => b.cle === 'aspectManque' && b.vars.nom === 'Pointure'), 'R7 une caractéristique obligatoire vide bloque, nommée');
  const livPs = R.recapPublication({ ...base, livraison: L.choixLivraison({ compte: { mode: 'politique', politique: '6100000001' }, politiques: null }) });
  dit(!livPs.pret && livPs.blocages.some((b) => b.cle === 'livraison' && b.vars.k === 'passu'), 'R8 règles d\'expédition « pas su » ⇒ bloqué, la raison dite');
  const encours = R.recapPublication({ ...base, verif: 'en-cours' }), sans = R.recapPublication({ ...base, verif: undefined });
  dit(!encours.pret && !sans.pret && encours.blocages[0].cle === 'verifEnCours', 'R9 « Publier » attend la vérification à blanc d\'eBay (jamais publié sans elle)');
  const refus = R.recapPublication({ ...base, verif: { err: 'The shipping service FR_Xyz is invalid.', ebay: { code: 21915 } } });
  const reseau = R.recapPublication({ ...base, verif: { err: 'injoignable', reseau: true } });
  dit(!refus.pret && refus.blocages.some((b) => b.cle === 'refusEbay' && b.vars.texte === 'The shipping service FR_Xyz is invalid.') && !reseau.pret && reseau.blocages[0].cle === 'verifPasSu',
    'R10 un refus d\'eBay n\'est JAMAIS avalé : bloqué, son message gardé tel quel ; eBay muet ⇒ « pas su », réessayer', JSON.stringify(refus.blocages));
}

// ── A. À COMPLÉTER POUR eBAY ───────────────────────────────────────────────
async function sectionA() {
  const R = await imp('src/ebay/recapPublier.js');
  const j = [
    { moteur: 'vinted', vinted: '1', num: '41', etat: 'saute', raison: 'a-completer', at: 10 },
    { moteur: 'vinted', vinted: '1', num: '41', etat: 'fait', at: 20 },                       // publiée depuis : sort
    { moteur: 'vinted', vinted: '2', num: '42', etat: 'saute', raison: 'sans-photo', at: 30 },
    { moteur: 'vinted', vinted: '3', num: '43', etat: 'refuse', raison: 'Catégorie invalide (eBay)', at: 40 },
    { moteur: 'vinted', vinted: '4', num: '44', etat: 'saute', raison: 'deja-sur-ebay', at: 50 },  // pas un geste à lui
    { moteur: 'vinted', vinted: '5', num: '45', etat: 'saute', raison: 'agent-categorie', at: 60 },
    { moteur: 'baisse', vinted: '6', num: '46', etat: 'saute', raison: 'a-completer', at: 70 },   // autre moteur
    { moteur: 'vinted', vinted: '7', num: '', etat: 'saute', raison: 'a-completer', at: 80 },      // sans identité
  ];
  const a = R.aCompleterEbay(j);
  dit(a.map((x) => x.num).join(',') === '45,43,42' && a.find((x) => x.num === '43').raison === 'ebay' && a.find((x) => x.num === '43').texte === 'Catégorie invalide (eBay)',
    'A1 « À compléter » : la DERNIÈRE ligne de chaque annonce fait foi, seuls les gestes à lui, le refus d\'eBay tel quel, du plus récent au plus ancien', JSON.stringify(a));
  dit(Array.isArray(R.aCompleterEbay(null)) && !R.aCompleterEbay(null).length, 'A2 journal absent ⇒ liste vide (rien d\'inventé)');
}

// ── X. LA VRAIE ROUTE ───────────────────────────────────────────────────────
async function sectionX() {
  const PROPRIO = '11111111-1111-1111-1111-111111111111';
  process.env.VRM_OWNER_UID = PROPRIO; process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
  const envois = [];
  global.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url)); const h = opts.headers || {};
    if (u.includes('/auth/v1/user')) return new Response(JSON.stringify({ id: PROPRIO, email: 'p@exemple.test' }), { status: 200 });
    if (u.includes('identity/v1/oauth2/token')) return new Response(JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_in: 7200 }), { status: 200 });
    if (u.includes('/rest/v1/app_data')) { if (/select=owner/.test(u)) return new Response('{"message":"column app_data.owner does not exist"}', { status: 400 }); if (opts.method === 'POST' || opts.method === 'PATCH') return new Response('', { status: 201 }); if (/ebay_tokens/.test(u)) return new Response(JSON.stringify([{ refresh_token: 'RT' }]), { status: 200 }); return new Response('[]', { status: 200 }); }
    // (22 déc., train ext 11) `vrm_acces` rend sa VRAIE forme (migration 027 : un objet { obligatoire, proprietaire, acces, lecture }), pas `true` :
    // depuis les offres finales, un accès qui n'a pas cette forme vaut « pas su » (503) — la production rend l'objet.
    if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('/rest/v1/rpc/vrm_acces_')) return new Response(JSON.stringify({ obligatoire: false, proprietaire: false, acces: true, lecture: true }), { status: 200 });
    if (u.includes('/rest/v1/rpc/')) return new Response('true', { status: 200 });
    if (u.includes('/ws/api.dll')) { const appel = h['X-EBAY-API-CALL-NAME'] || ''; if (/AddFixedPriceItem/.test(appel)) envois.push(String(opts.body || ''));
      if (appel === 'VerifyAddFixedPriceItem') return new Response('<?xml version="1.0"?><r xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><Fees><Fee><Name>InsertionFee</Name><Fee currencyID="EUR">0.00</Fee></Fee></Fees></r>', { status: 200 });
      return new Response('<?xml version="1.0"?><r xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></r>', { status: 200 }); }
    return new Response('{}', { status: 200 });
  };
  const mod = await imp('api/ebay.js');
  const faireRes = () => { const r = { code: null, corps: null }; r.status = (c) => { r.code = c; return r; }; r.json = (o2) => { r.corps = o2; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
  const appel = async (body) => { const res = faireRes(); await mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc.sig' }, body }, res); return res; };
  const item = { title: 'Nike Air Max 1 bleu 42', categoryId: '15709', price: '74', quantity: '1', conditionId: '3000', photos: ['https://x.test/1.jpg'], aspects: { Marque: 'Nike' }, ebayGere: true };
  const PASDEPORT = (x) => !/<ShippingDetails>|FreeShipping|ShippingServiceCost/i.test(x);

  envois.length = 0;
  const p = await appel({ action: 'pubverify', item: { ...item, livraison: 'politique', politiqueExpedition: '6100000001' } });
  const xp = envois[envois.length - 1] || '';
  dit(p.code === 200 && /<SellerShippingProfile><ShippingProfileID>6100000001<\/ShippingProfileID><\/SellerShippingProfile>/.test(xp) && PASDEPORT(xp),
    'X1 SA règle : l\'annonce part avec <SellerShippingProfile> (son identifiant), aucun <ShippingDetails>, jamais « gratuite » écrit par VRM', `HTTP ${p.code}`);
  envois.length = 0;
  const g = await appel({ action: 'pubverify', item: { ...item, parametres: { politiques: { expedition: '6100000001' } } } });
  const xg = envois[envois.length - 1] || '';
  dit(g.code === 200 && PASDEPORT(xg) && !/SellerShippingProfile/.test(xg), 'X2 livraison GÉRÉE (le défaut) : ni <ShippingDetails> ni règle d\'expédition, même si le navigateur en envoie une', `HTTP ${g.code}`);
  envois.length = 0;
  const bad = await appel({ action: 'pubverify', item: { ...item, livraison: 'politique', politiqueExpedition: 'abc' } });
  dit(bad.code === 400 && !envois.length, 'X3 une règle illisible ⇒ refusée AVANT eBay, rien n\'est envoyé', `HTTP ${bad.code}`);
  envois.length = 0;
  const zero = await appel({ action: 'pubverify', item: { ...item, ebayGere: false, shippingCost: '0' } });
  dit(zero.code === 400 && !envois.length, 'X4 un port à 0 posé par VRM est toujours refusé (§2.8)', `HTTP ${zero.code}`);
  envois.length = 0;
  const mix = await appel({ action: 'pubverify', item: { ...item, livraison: 'politique', politiqueExpedition: '6100000001', shippingCost: '0', ebayGere: false } });
  const xm = envois[envois.length - 1] || '';
  dit(mix.code === 200 && PASDEPORT(xm), 'X5 SA règle + un port glissé par le navigateur : le port est ignoré, la règle seule part', `HTTP ${mix.code}`);
  // Les règles se LISENT par la route `parametres` (détail : services, relais, offert).
  const pp = await imp('api/_lib/ebay-parametres.js');
  dit(/lireExpedition/.test(lire('api/_lib/ebay-parametres.js')) && typeof pp.lirePolitiques === 'function', 'X6 la route lit les règles d\'expédition en détail (services, relais, port offert) pour l\'écran');
}

// ── E. LES REFUS D'eBAY TRADUITS ────────────────────────────────────────────
async function sectionE() {
  const P = await imp('src/ebay/parametres.js');
  const e1 = P.traduireErreur({ error: 'The shipping service FR_Xyz is not available.', erreurs: [{ code: 99999, message: 'The shipping service FR_Xyz is not available.' }] });
  const e2 = P.traduireErreur({ error: 'Seller Shipping Profile not found', erreurs: [] });
  const e3 = P.traduireErreur({ error: 'Quelque chose de nouveau chez eBay.', erreurs: [{ code: 424242, message: 'Quelque chose de nouveau chez eBay.' }] });
  dit(e1.cle === 'expedition' && e2.cle === 'expedition' && e3.cle === 'autre', 'E1 un refus d\'expédition ⇒ son geste (« Livraison ») ; un code inconnu ⇒ « autre »', [e1.cle, e2.cle, e3.cle].join(','));
  const fr = (await imp('src/i18n/langues/fr/ebayPublier.js')).default;
  dit(fr['ebay.err.expedition'] && fr['ebay.err.expedition.geste'], 'E2 le refus d\'expédition a sa phrase ET son geste');
  const eb = sansCommentaires(lire('src/ecrans/Ebay.jsx'));
  dit(/brut/.test(eb) && /erreurEbay/.test(eb), 'E3 un refus inconnu garde le message d\'eBay tel quel (`erreurEbay` → brut)');
}

// ── U. LE CÂBLAGE DE L'ÉCRAN ───────────────────────────────────────────────
async function sectionU() {
  const eb = sansCommentaires(lire('src/ecrans/Ebay.jsx'));
  const rc = sansCommentaires(lire('src/ebay/RecapPublierEbay.jsx'));
  // (11 déc.) Le bouton est un bouton natif : on lit TOUT son élément, de « <BoutonNatif » à « </BoutonNatif> ».
  const ib = eb.indexOf("'data-publier-ebay': '1'"); const db = ib < 0 ? -1 : eb.lastIndexOf('<BoutonNatif', ib);
  const bouton = db < 0 ? '' : eb.slice(db, eb.indexOf('</BoutonNatif>', ib));
  dit(/setRecapOuvert\(true\)/.test(bouton) && !/publier\(\)/.test(bouton), 'U1 « Publier sur eBay » OUVRE le récapitulatif (il ne publie pas seul)', bouton.slice(0, 160));
  dit(/indisponible=\{!recap\.pret/.test(rc) && /if \(!recap \|\| !recap\.pret\) return;/.test(eb), 'U2 « Publier » du récap éteint tant qu\'un blocage reste, et ne part pas même forcé');
  dit(/variante="plein"/.test(rc) && (rc.match(/variante="plein"/g) || []).length === 1, 'U3 un seul bouton plein dans le récapitulatif');
  dit(!/askConfirm\(\s*texteConf/.test(eb), 'U4 aucune confirmation EN PLUS du récapitulatif (l\'ancienne fenêtre de texte remplacée)');
  dit(/<ChoixLivraisonEbay/.test(eb) && /ancre="livraison"/.test(eb), 'U5 le choix de la livraison est un bloc du formulaire (le récap y mène)');
  dit(/'vrm_ebay_livraison'/.test(lire('src/App.jsx')), 'U6 le défaut par compte est synchronisé (SYNC_KEYS), donc lu par le serveur');
}

// ── V. LA PUBLICATION AUTOMATIQUE (exécutée) ───────────────────────────────
async function sectionV() {
  let sortie = '', vert = true;
  try { sortie = execFileSync(process.execPath, [path.join(RACINE, 'scripts', 'audit-vinted-vers-ebay.cjs')], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 180000 }); }
  catch (e) { vert = false; sortie = String(e.stdout || ''); }
  const g = (re) => re.test(sortie);
  dit(vert && g(/✅ C4 /) && g(/✅ D1 /) && g(/✅ G1 /) && g(/✅ G2 /) && g(/✅ G3 /),
    'V1 publication automatique : « fait » seulement relue chez eBay (sinon « incertain »), jamais deux, « Mes règles » avec SA règle (ou sa première, jamais une qui offre le port)', (sortie.match(/❌[^\n]*/g) || []).slice(0, 3).join(' | '));
}

// ── S. LA PUBLICATION EN SÉRIE : UN RÉSULTAT PAR ARTICLE ───────────────────
async function sectionS() {
  const I = await imp('src/ebay/importVinted.js');
  const vus = [];
  const r = await I.publierLot([{ id: 1 }, { id: 2 }, { id: 3 }], { suite: true, faire: async (e) => { vus.push(e.id); return e.id === 2 ? { ok: false, raison: 'refus', geste: 'Catégorie refusée' } : { ok: true }; } });
  dit(vus.join() === '1,2,3' && r.faits.length === 2 && r.refus.length === 1 && r.refus[0].element.id === 2 && r.refus[0].geste === 'Catégorie refusée' && !r.arret,
    'S1 en série : un refus net d\'eBay est noté avec son geste et la suite part (un résultat par article)', JSON.stringify({ vus, refus: r.refus }));
  const vus2 = [];
  const r2 = await I.publierLot([{ id: 1 }, { id: 2 }, { id: 3 }], { suite: true, faire: async (e) => { vus2.push(e.id); return e.id === 2 ? { ok: false, incertain: true, raison: 'incertain' } : { ok: true }; } });
  dit(vus2.join() === '1,2' && r2.arret && r2.arret.incertain && r2.restants === 2, 'S2 un « incertain » (peut-être parti) ARRÊTE toujours la série : rien ne repart en double', vus2.join());
  const vus3 = [];
  const r3 = await I.publierLot([{ id: 1 }, { id: 2 }], { suite: true, avant: (e) => (e.id === 1 ? { ok: false, raison: 'plancher', geste: 'Sous ton plancher' } : { ok: true }), faire: async (e) => { vus3.push(e.id); return { ok: true }; } });
  dit(vus3.join() === '2' && r3.refus.length === 1 && r3.refus[0].raison === 'plancher', 'S3 une garde qui refuse : RIEN n\'est envoyé pour cet article, la suite part');
  const r4 = await I.publierLot([{ id: 1 }, { id: 2 }], { faire: async (e) => (e.id === 1 ? { ok: false, raison: 'refus' } : { ok: true }) });
  dit(r4.arret && r4.faits.length === 0, 'S4 sans `suite` (l\'import Vinted) : le premier échec arrête toujours');
  const eb = sansCommentaires(lire('src/ecrans/Ebay.jsx'));
  dit(/publierLot\(lot, \{\s*suite: true/.test(eb) && /data-brouillons-pub-refus/.test(eb), 'S5 « Publier les brouillons » : en série, chaque refus dit sur sa ligne');
}

// ── MUTATIONS ──────────────────────────────────────────────────────────────
function copieArbre() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ebay-pub-'));
  for (const sous of ['api', 'src', 'scripts']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/node_modules|\/fx\//.test(s) });
  for (const f of ['package.json']) if (fs.existsSync(path.join(RACINE, f))) fs.copyFileSync(path.join(RACINE, f), path.join(d, f));
  let nm = RACINE; while (!fs.existsSync(path.join(nm, 'node_modules')) && path.dirname(nm) !== nm) nm = path.dirname(nm);
  try { fs.symlinkSync(path.join(nm, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
const remplace = (d, f, a, b) => { const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 60)); fs.writeFileSync(p, s.split(a).join(b)); };
const MUTATIONS = {
  gratuite: (d) => remplace(d, 'api/ebay.js', "(it.ebayGere || it.livraison === 'politique'\n      ? ''", "(it.ebayGere || it.livraison === 'politique'\n      ? '<ShippingDetails><ShippingServiceOptions><FreeShipping>true</FreeShipping></ShippingServiceOptions></ShippingDetails>'"),
  'premiere-offerte': (d) => remplace(d, 'src/ebay/livraisonEbay.js', "if (!p0 || p0.portOffert) return", "if (!p0) return"),
  'sans-premiere': (d) => remplace(d, 'src/ebay/livraisonEbay.js', "const p0 = politiques[0] || null;", "const p0 = null;"),
  offerte: (d) => remplace(d, 'src/ebay/livraisonEbay.js', "if (ch.politique.portOffert) return { ok: false, raison: 'livraison-offerte' };", ''),
  refus: (d) => remplace(d, 'src/ebay/recapPublier.js', "else if (v && v.err) bloque(v.reseau ? 'verifPasSu' : 'refusEbay', 'verif', { texte: String(v.err || ''), ebay: v.ebay || null });", ''),
  bloque: (d) => remplace(d, 'src/ebay/recapPublier.js', 'pret: !blocages.length && !!e.item', 'pret: !!e.item'),
  vendu: (d) => remplace(d, 'src/ebay/recapPublier.js', "if (e.garde && e.garde.k) bloque('garde', 'article', { texte: String(e.garde.t || ''), k: String(e.garde.k) });", ''),
  serie: (d) => remplace(d, 'src/ebay/importVinted.js', 'if (suite && !a.incertain) { refus.push(a); continue; }', 'if (suite) { refus.push(a); continue; }'),
  // La publication automatique : ses mutations vivent dans audit-vinted-vers-ebay.cjs ; on les applique ICI à la copie.
  deux: (d) => remplace(d, 'src/ebay/vintedVersEbay.js', 'if (dejaTente([V, ...arr(vves)], id, num)) continue;', ''),
  relecture: (d) => remplace(d, 'api/_lib/ebay-vinted-auto.js', "if (!rl.ok) { etat = 'incertain'; raison = rl.raison; }", ''),
  politique: (d) => remplace(d, 'api/_lib/ebay-vinted-auto.js', "if (!la.ok || la.mode !== 'politique' || !la.politique) { await saute('vinted', '', '', la.raison || 'livraison-politique'); return; }", ''),
};

(async () => {
  for (const [nom, f] of [['L', sectionL], ['R', sectionR], ['A', sectionA], ['X', sectionX], ['E', sectionE], ['U', sectionU], ['V', sectionV], ['S', sectionS]]) await essaie('section ' + nom, f);
  if (!process.env.RACINE && !process.argv.includes('--sans-mutations')) {
    for (const nom of Object.keys(MUTATIONS)) {
      const d = copieArbre();
      try {
        MUTATIONS[nom](d);
        let rouge = false, sortie = '';
        try { sortie = execFileSync(process.execPath, [path.join(d, 'scripts', 'audit-ebay-publier.cjs'), '--sans-mutations'], { env: { ...process.env, RACINE: d }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 240000 }); }
        catch (e) { rouge = true; sortie = String(e.stdout || ''); }
        const kos = (sortie.match(/^KO /gm) || []).length;
        dit(rouge && kos > 0, `M mutation « ${nom} » ⇒ ROUGE`, `${kos} contrôle(s) rouge(s) : ${(sortie.match(/^KO [^\n—]*/gm) || []).slice(0, 2).join(' | ').slice(0, 160)}`);
      } catch (e) { dit(false, `M mutation « ${nom} »`, String(e.message || e)); }
      finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-publier : ${n - ko}/${n} verts`);
  process.exit(ko ? 1 : 0);
})();
