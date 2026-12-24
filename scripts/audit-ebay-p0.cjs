// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : eBAY OUVRE AUX CLIENTS — LES 18 FINITIONS P0 (24 déc. 2026, lot ebay-p0-24dec)
//        node scripts/audit-ebay-p0.cjs                 (règles + route + écrans + mutations)
//        node scripts/audit-ebay-p0.cjs --sans-mutations
//        RACINE=<arbre> node <ce fichier> --sans-mutations   (l'arbre d'AVANT doit être ROUGE)
// ════════════════════════════════════════════════════════════════════════════
// Une annonce fausse, une identité perdue, de l'argent mal dit (propositions-ebay-50.md, n° 1 à 18). Ce qui est EXÉCUTÉ :
//   J  src/ebay/justesse.js (les règles pures) : symbole « £ », état par identifiant Vinted, mots sanctionnés par eBay,
//      recherche de Gérer, fuseau du site, N° du premier article, pays prérempli par l'emplacement ;
//   R  la VRAIE route api/ebay.js, autour d'elle de faux eBay et de fausse base À LA FORME RÉELLE (Trading XML avec
//      <Errors><ErrorCode>, Taxonomy/Account en JSON, registre `ebay_comptes` avec `site`) :
//      R1–R2 l'état exigé (publish, pubverify) · R3 la liste `erreurs` d'un refus · R4 <Country> = pays de l'objet ·
//      R5–R6 la langue du site (pubinfo, parametres, categories) · R7 les règles de vente (program/opt_in, confirmé) ·
//      R8 « En rupture de stock » (SetUserPreferences, confirmé, relu) ;
//   C  les règles de l'app (parametres.js, erreursClaires.js, ventesEtats.js, programmationEbay.js) et le câblage des écrans ;
//   T  les textes : cinq langues, aucun « paire », aucun « € » écrit en dur dans les libellés visés, plus de prix d'achat-plancher.
// Données INVENTÉES (le dépôt est public). Aucun réseau, aucune base réelle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); return c; };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href + '?t=' + Math.random());
const sansCommentaires = (t) => String(t || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
async function essaie(nom, f) { try { await f(); } catch (e) { dit(false, nom + ' s’exécute', String((e && e.stack) || e).split('\n').slice(0, 2).join(' ')); } }

// ── J. LES RÈGLES PURES ─────────────────────────────────────────────────────
async function sectionJ() {
  const J = await imp('src/ebay/justesse.js');
  dit(J.symboleDevise('GBP') === '£' && J.symboleDevise('EUR') === '€', 'J1 (17) la devise se dit « £ », jamais « GBP »', J.symboleDevise('GBP'));
  dit(J.etatEbayDeVinted('Neu mit Etikett') === '1000' && J.etatEbayDeVinted('', null, 6) === '1000' && J.etatEbayDeVinted('quelque chose', null, 2) === '3000' && J.etatEbayDeVinted('New without tags') === '1500',
    'J2 (10) l’état part de l’IDENTIFIANT Vinted (6 ⇒ 1000, 2 ⇒ 3000), sinon du libellé exact dans ses langues');
  dit(J.etatEbayDeVinted('Neuf avec étiquette', [{ id: '3000' }]) === null && J.etatEbayDeVinted('Très abîmé') === null, 'J3 (10) un état qu’eBay ne propose pas, ou inconnu ⇒ rien (jamais forcé)');
  const d = 'Baskets propres #nike #sneakers. Dispo aussi sur Vinted. Remise en main propre à Lyon. Appelle le 06 12 34 56 78.';
  const s = J.signauxHorsEbay(d).map((x) => x.type).sort().join(',');
  dit(s === 'hashtag,mainPropre,telephone,vinted', 'J4 (7) hashtags, « dispo sur Vinted », « main propre », téléphone : signalés', s);
  const net = J.nettoyerPourEbay(d);
  dit(!/#|vinted|main propre|06 12/i.test(net) && /Baskets propres/.test(net) && J.signauxHorsEbay(net).length === 0, 'J5 (7) retirés sur SON toucher, le reste de la description intact', net);
  const L = [{ itemId: '1', sku: 'VRM-12', titre: 'Veste en jean' }, { itemId: '2', sku: 'VRM-120', titre: 'Robe d’été' }, { itemId: '3', sku: '', titre: 'Veste en cuir' }];
  dit(J.filtrerAnnoncesGerer(L, '12').map((x) => x.itemId).join() === '1' && J.filtrerAnnoncesGerer(L, 'veste').length === 2 && J.filtrerAnnoncesGerer(L, 'ete').map((x) => x.itemId).join() === '2' && J.filtrerAnnoncesGerer(L, '').length === 3,
    'J6 (14) la recherche de Gérer : le N° par le SKU exact (12 ≠ 120), le titre mot à mot');
  dit(J.fuseauDuSite('GB') === 'Europe/London' && J.fuseauDuSite('EBAY_GB') === 'Europe/London' && J.fuseauDuSite('FR') === 'Europe/Paris', 'J7 (18) le fuseau du site : Londres pour eBay.co.uk');
  const servis = new Set(['12', 'B7']);
  const p = [J.planNumeroPremier('', servis), J.planNumeroPremier('12', servis), J.planNumeroPremier('40', servis), J.planNumeroPremier('B9', servis), J.planNumeroPremier('12', null), J.planNumeroPremier('x!', servis)];
  dit(p[0].mode === 'auto' && p[1].mode === 'relier' && p[1].numero === '12' && p[2].mode === 'creer' && p[3].mode === 'refus' && p[3].raison === 'archive' && p[4].mode === 'refus' && p[5].mode === 'refus',
    'J8 (1) le N° du premier article : relié au stock, créé, ou donné par VRM ; jamais un « B », jamais sans les N° relus', p);
  const e = J.lieuDepuisEmplacement({ lieu: '', codePostal: '' }, [{ ville: 'Bruxelles', codePostal: '1000', pays: 'BE' }]);
  const garde = J.lieuDepuisEmplacement({ lieu: 'Liège', codePostal: '4000', pays: 'BE' }, [{ ville: 'Bruxelles', codePostal: '1000', pays: 'BE' }]);
  const deux = J.lieuDepuisEmplacement({}, [{ ville: 'Bruxelles', codePostal: '1000', pays: 'BE' }, { ville: 'Paris', codePostal: '75001', pays: 'FR' }]);
  dit(e && e.pays === 'BE' && e.lieu === 'Bruxelles' && e.codePostal === '1000' && garde === null && deux === null, 'J9 (4) l’emplacement eBay préremplit ce qui est vide (jamais une saisie écrasée, deux lieux ⇒ rien)', { e, garde, deux });
}

// ── R. LA ROUTE, EXÉCUTÉE ───────────────────────────────────────────────────
const PROPRIO = '11111111-1111-1111-1111-111111111111';
let ROWS = {}, APPELS = [], EB = {};
const remettre = (site = 'FR') => {
  ROWS = {
    ebay_comptes: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_banc', type: 'particulier', typeLuLe: Date.now(), site, ajouteLe: Date.now() - 300 * 86400000, vuLe: Date.now() }] },
    ebay_tokens: { refresh_token: 'RT', saved_at: Date.now() - 10 * 86400000, refresh_expires_days: 548 },
  };
  APPELS = [];
  EB = { refusAjout: false, politiques: false, politiquesApres: true, rupture: 'false', ruptureApres: 'true' };
};
const json = (o, st = 200) => new Response(o === undefined ? '' : JSON.stringify(o), { status: st, headers: { 'content-type': 'application/json' } });
const xml = (s) => new Response('<?xml version="1.0" encoding="utf-8"?>' + s, { status: 200 });
function installerFaux() {
  process.env.VRM_OWNER_UID = PROPRIO; process.env.EBAY_APP_ID = 'app'; process.env.EBAY_CERT_ID = 'cert'; process.env.EBAY_RUNAME = 'ru'; process.env.SUPABASE_SERVICE_KEY = 'svc';
  process.env.SUPABASE_URL = process.env.SUPABASE_URL || 'https://base.banc.test';
  global.fetch = async (url, opts = {}) => {
    const u = String(url), h = opts.headers || {};
    if (u.includes('/auth/v1/user')) return json({ id: PROPRIO, email: 'p@exemple.test' });
    if (u.includes('identity/v1/oauth2/token')) return json({ access_token: 'AT', expires_in: 7200 });
    if (u.includes('/rest/v1/rpc/vrm_acces') && !u.includes('vrm_acces_pour')) return json({ proprietaire: false, obligatoire: false, acces: true, lecture: true });
    if (u.includes('/rest/v1/rpc/')) return json(true);
    if (u.includes('/rest/v1/app_data')) {
      const id = (/id=eq\.([^&]*)/.exec(u) || [])[1];
      if (opts.method && opts.method !== 'GET') return opts.method === 'PATCH' ? json([{ id }]) : json([], 201);
      if (/select=owner&limit=1/.test(u)) return json([{ owner: PROPRIO }]);
      if (!id || !(id in ROWS) || ROWS[id] == null) return json([]);
      const sel = decodeURIComponent((/[?&]select=([^&]*)/.exec(u) || [])[1] || 'data');
      if (/^rev:/.test(sel)) return json([{ rev: null }]);
      if (/->/.test(sel)) { const o = {}; for (const p of sel.split(',')) { const m = /^(?:([^:]+):)?data->(>?)(\w+)$/.exec(p); if (m) { const v = ROWS[id][m[3]]; o[m[1] || m[3]] = v == null ? null : (m[2] ? String(v) : v); } } return json([o]); }
      return json([{ data: ROWS[id] }]);
    }
    if (u.includes('/ws/api.dll')) {
      const nom = h['X-EBAY-API-CALL-NAME'] || '', corps = String(opts.body || '');
      APPELS.push({ hote: 'trading', nom, corps });
      if (nom === 'VerifyAddFixedPriceItem') return xml('<VerifyAddFixedPriceItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><Fees><Fee><Name>InsertionFee</Name><Fee currencyID="EUR">0.00</Fee></Fee></Fees></VerifyAddFixedPriceItemResponse>');
      if (nom === 'AddFixedPriceItem') {
        if (EB.refusAjout) return xml('<AddFixedPriceItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Failure</Ack><Errors><ShortMessage>Item specific Marque is missing.</ShortMessage><LongMessage>The item specific Marque is missing. Add Marque to this listing, enter a valid value, and then try again.</LongMessage><ErrorCode>21919303</ErrorCode><SeverityCode>Error</SeverityCode><ErrorParameters ParamID="0"><Value>Marque</Value></ErrorParameters><ErrorClassification>RequestError</ErrorClassification></Errors></AddFixedPriceItemResponse>');
        return xml('<AddFixedPriceItemResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><ItemID>110000000777</ItemID><StartTime>2026-12-24T10:00:00.000Z</StartTime><EndTime>2027-01-24T10:00:00.000Z</EndTime></AddFixedPriceItemResponse>');
      }
      if (nom === 'GetUserPreferences') { const v = APPELS.some((a) => a.nom === 'SetUserPreferences') ? EB.ruptureApres : EB.rupture; return xml(`<GetUserPreferencesResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack><OutOfStockControlPreference>${v}</OutOfStockControlPreference></GetUserPreferencesResponse>`); }
      return xml(`<${nom}Response xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>Success</Ack></${nom}Response>`);
    }
    if (/^https:\/\/apiz?\.ebay\.com\//.test(u)) {
      const U = new URL(u);
      APPELS.push({ hote: U.host, chemin: U.pathname, methode: opts.method || 'GET', langue: h['Accept-Language'] || '', corps: opts.body ? String(opts.body) : '' });
      if (U.pathname.endsWith('/get_default_category_tree_id')) return json({ categoryTreeId: '77', categoryTreeVersion: '1' });
      if (U.pathname.endsWith('/get_category_suggestions')) return json({ categorySuggestions: [{ category: { categoryId: '15709', categoryName: 'Turnschuhe' }, categoryTreeNodeAncestors: [] }] });
      if (U.pathname.endsWith('/get_item_aspects_for_category')) return json({ aspects: [{ localizedAspectName: 'Marke', aspectConstraint: { aspectRequired: true, aspectMode: 'FREE_TEXT' }, aspectValues: [] }] });
      if (U.pathname.includes('/get_item_condition_policies')) return json({ itemConditionPolicies: [{ categoryId: '15709', itemConditions: [{ conditionId: '1000', conditionDescription: 'Neu' }] }] });
      if (/\/category_tree\/77$/.test(U.pathname)) return json({ categoryTreeId: '77', categoryTreeVersion: '1', rootCategoryNode: { category: { categoryId: '0', categoryName: 'Root' }, childCategoryTreeNodes: [{ category: { categoryId: '15709', categoryName: 'Turnschuhe' }, leafCategoryTreeNode: true }] } });
      if (U.pathname.endsWith('/program/get_opted_in_programs')) { const apres = APPELS.some((a) => a.chemin && a.chemin.endsWith('/program/opt_in')); return json({ programs: (apres ? EB.politiquesApres : EB.politiques) ? [{ programType: 'SELLING_POLICY_MANAGEMENT' }] : [] }); }
      if (U.pathname.endsWith('/program/opt_in')) return new Response('', { status: 200 });
      if (/_policy$/.test(U.pathname)) return json({ total: 0 });
      if (U.pathname.endsWith('/location')) return json({ locations: [] });
      return json({}, 404);
    }
    return json({}, 404);
  };
}
const faireRes = () => { const r = { code: null, corps: null }; r.status = (c) => { r.code = c; return r; }; r.json = (o) => { r.corps = o; return r; }; r.end = () => r; r.setHeader = () => r; return r; };
async function sectionR() {
  installerFaux();
  const mod = await imp('api/ebay.js');
  const appel = async (body) => { const res = faireRes(); await mod.default({ method: 'POST', query: {}, headers: { authorization: 'Bearer eyJh.banc-proprio.sig' }, body }, res); return res; };
  const item = { title: 'Veste inventée bleue', categoryId: '15709', price: '80', quantity: '1', conditionId: '3000', photos: ['https://i.ebayimg.com/x1.jpg'], aspects: { Marque: 'Marque' }, ebayGere: true };
  const ajout = () => APPELS.filter((a) => a.nom === 'AddFixedPriceItem');
  remettre();
  const r1 = await appel({ action: 'publish', confirme: true, item: { ...item, conditionId: '' } });
  dit(r1.code === 400 && r1.corps && r1.corps.reason === 'etat' && !ajout().length, 'R1 (2) publier sans état : refusé, rien n’est ajouté chez eBay (jamais « Occasion » en silence)', `HTTP ${r1.code} ${JSON.stringify(r1.corps).slice(0, 140)} · ajouts ${ajout().length}`);
  remettre();
  const r2 = await appel({ action: 'pubverify', item: { ...item, conditionId: undefined } });
  dit(r2.code === 400 && r2.corps && r2.corps.reason === 'etat' && !APPELS.some((a) => a.nom === 'VerifyAddFixedPriceItem'), 'R2 (2) la vérification à blanc aussi exige l’état', `HTTP ${r2.code}`);
  remettre(); EB.refusAjout = true;
  const r3 = await appel({ action: 'publish', confirme: true, item });
  const er = r3.corps && Array.isArray(r3.corps.erreurs) ? r3.corps.erreurs : [];
  dit(r3.corps && r3.corps.ok === false && er.some((e) => String(e.code) === '21919303' && Array.isArray(e.params) && e.params.includes('Marque')), 'R3 (5) un refus de publication rend `erreurs` (code 21919303, paramètre « Marque »)', JSON.stringify(r3.corps).slice(0, 200));
  remettre();
  await appel({ action: 'publish', confirme: true, item: { ...item, parametres: { pays: 'BE', lieu: 'Bruxelles', codePostal: '1000' } } });
  const xBe = (ajout()[0] || {}).corps || '';
  remettre();
  await appel({ action: 'publish', confirme: true, item });
  const xFr = (ajout()[0] || {}).corps || '';
  dit(/<Country>BE<\/Country>/.test(xBe) && /<Location>Bruxelles<\/Location>/.test(xBe) && /<Country>FR<\/Country>/.test(xFr), 'R4 (4) <Country> : le pays de l’objet (BE) ; sans réglage, le pays du site (FR)', (xBe.match(/<Country>[^<]*<\/Country>/) || ['—'])[0] + ' / ' + (xFr.match(/<Country>[^<]*<\/Country>/) || ['—'])[0]);
  remettre();
  const r4b = await appel({ action: 'publish', confirme: true, item: { ...item, parametres: { pays: 'ZZ' } } });
  dit(r4b.code === 400 && !ajout().length, 'R4b (4) un pays illisible est refusé avant eBay', `HTTP ${r4b.code}`);
  remettre('DE');
  const r5 = await appel({ action: 'pubinfo', title: 'Turnschuhe blau', categoryId: '15709' });
  const tax = APPELS.filter((a) => a.chemin && /commerce\/taxonomy|sell\/metadata/.test(a.chemin));
  dit(r5.code === 200 && tax.length >= 2 && tax.every((a) => a.langue === 'de-DE'), 'R5 (3) pubinfo sur eBay.de : catégories et caractéristiques lues en de-DE', `HTTP ${r5.code} ` + tax.map((a) => a.chemin.split('/').pop() + ':' + a.langue).join(' '));
  remettre('DE');
  await appel({ action: 'parametres', q: 'Turnschuhe', categoryId: '15709' });
  const tax2 = APPELS.filter((a) => a.chemin && /commerce\/taxonomy|sell\/metadata/.test(a.chemin));
  dit(tax2.length >= 2 && tax2.every((a) => a.langue === 'de-DE'), 'R5b (3) parametres sur eBay.de : en de-DE', tax2.map((a) => a.langue).join(' '));
  remettre('GB');
  await appel({ action: 'categories' });
  const arb = APPELS.filter((a) => a.chemin && /commerce\/taxonomy/.test(a.chemin));
  dit(arb.length >= 1 && arb.every((a) => a.langue === 'en-GB'), 'R6 (3) l’arbre des catégories sur eBay.co.uk : en en-GB', arb.map((a) => a.langue).join(' '));
  remettre();
  const r7a = await appel({ action: 'politiquesactiver' });
  const optin = () => APPELS.filter((a) => a.chemin && a.chemin.endsWith('/program/opt_in'));
  dit(r7a.code === 400 && !optin().length, 'R7 (12) sans confirmation : rien n’est demandé à eBay', `HTTP ${r7a.code}`);
  remettre();
  const r7 = await appel({ action: 'politiquesactiver', confirme: true });
  const o = optin()[0];
  dit(r7.code === 200 && r7.corps && r7.corps.ok && r7.corps.etat === 'fait' && o && o.methode === 'POST' && JSON.parse(o.corps || '{}').programType === 'SELLING_POLICY_MANAGEMENT', 'R7b (12) confirmé : POST program/opt_in { SELLING_POLICY_MANAGEMENT }, relu activé', `HTTP ${r7.code} ` + JSON.stringify(r7.corps));
  remettre(); EB.politiquesApres = false;
  const r7c = await appel({ action: 'politiquesactiver', confirme: true });
  dit(r7c.corps && r7c.corps.etat === 'demande', 'R7c (12) pas encore ouvert à la relecture : « demandé », jamais « fait »', JSON.stringify(r7c.corps));
  remettre();
  const r8a = await appel({ action: 'ruptureactiver' });
  const sets = () => APPELS.filter((a) => a.nom === 'SetUserPreferences');
  dit(r8a.code === 400 && !sets().length, 'R8 (13) sans confirmation : rien n’est posé chez eBay', `HTTP ${r8a.code}`);
  remettre();
  const r8 = await appel({ action: 'ruptureactiver', confirme: true });
  dit(r8.corps && r8.corps.ok === true && r8.corps.rupture === true && sets().length === 1 && /<OutOfStockControlPreference>true<\/OutOfStockControlPreference>/.test(sets()[0].corps), 'R8b (13) confirmé : SetUserPreferences OutOfStockControlPreference=true, relue activée', `HTTP ${r8.code} ` + JSON.stringify(r8.corps));
  remettre(); EB.ruptureApres = 'false';
  const r8c = await appel({ action: 'ruptureactiver', confirme: true });
  dit(r8c.corps && r8c.corps.ok === false && r8c.corps.reason === 'incertain', 'R8c (13) relue éteinte après l’écriture : « incertain », jamais « fait »', JSON.stringify(r8c.corps));
}

// ── C. LES RÈGLES DE L'APP ET LE CÂBLAGE DES ÉCRANS ─────────────────────────
async function sectionC() {
  const P = await imp('src/ebay/parametres.js');
  const EC = await imp('src/ebay/erreursClaires.js');
  const anciens = ['931', '932', '17470', '16110', '21916984', '87', '107', '21919136', '21919303', '21919301', '21919308', '21916884', '21917091', '21919189', '21919144', '21916589', '10007', '21919188', '21919165', '21916829', '21920214', '21919151', '21919067'];
  const ecarts = anciens.filter((c) => { const t = P.traduireErreur({ erreurs: [{ code: c, severite: 'Error', message: 'x' }] }); const e = EC.erreurEbayClaire(c); return !e || !P.clesErreur || P.clesErreur(t).phrase !== 'eec.' + e.cle; });
  dit(!ecarts.length, 'C1 (6) une seule table : chaque code lu dans Publier a le texte de Gérer (eec.*)', ecarts.join(','));
  dit(!/new Map\(\[\s*\[\d+,\s*'/.test(sansCommentaires(lire('src/ebay/parametres.js'))), 'C1b (6) plus de seconde table de codes dans src/ebay/parametres.js');
  const fr = (await imp('src/i18n/langues/fr.js')).default;
  const manq = EC.CLES_ERREURS_EBAY.filter((k) => !fr['eec.' + k] || !fr['eec.' + k + '.geste']);
  dit(!manq.length, 'C1c (6) chaque clé de la table a son texte et son geste', manq.join(','));
  dit(P.raisonConnexion('erreur', 'un-seul-compte') === 'un-seul-compte' && !!fr['ebay.cx.err.un-seul-compte'] && !!fr['ebay.cx.err.un-seul-compte.geste'], 'C2 (11) « un seul compte » : sa phrase et son geste (plus « La connexion a échoué »)');
  dit(/code !== 'un-seul-compte' && onReessayer/.test(lire('src/ebay/ConnexionEbayBelle.jsx')), 'C2b (11) pas de bouton « Réessayer » quand réessayer ne change rien');
  const ps = P.parametresServeur({ pays: 'BE' }, {});
  dit(ps && ps.pays === 'BE' && P.defautsDepuis({ pays: 'zz' }).pays === '', 'C3 (4) le pays de l’objet part dans les réglages (code de la liste seulement)', JSON.stringify(ps));
  const fp = lire('src/ebay/FeuilleParametresEbay.jsx');
  dit(/data-ebay-pays/.test(fp) && /lieuDepuisEmplacement\(v, empl\)/.test(fp) && /data-ebay-pays-manque/.test(fp), 'C3b (4) la feuille : le pays, prérempli par l’emplacement eBay, demandé s’il manque');
  const V = await imp('src/ebay/ventesEtats.js');
  const expediee = { orderId: '1', orderFulfillmentStatus: 'FULFILLED', orderPaymentStatus: 'PAID', paymentSummary: { payments: [{ paymentStatus: 'PAID' }] } };
  const retenue = { ...expediee, paymentSummary: { payments: [{ paymentStatus: 'PAID', paymentHolds: [{ holdReason: 'SELLER_PERFORMANCE', holdState: 'HELD' }] }] } };
  dit(typeof V.retenueEnCours === 'function' && V.retenueEnCours(expediee) === false && V.retenueEnCours(retenue) === true, 'C4 (9) la retenue se LIT (paymentHolds) : sans elle, pas de « eBay garde l’argent »');
  const eb = sansCommentaires(lire('src/ecrans/Ebay.jsx'));
  dit(/sousEtatEnCours\(o\)==='enroute' && retenueEnCours\(o\) \? tr\('ebe\.v\.enroute'\)/.test(eb), 'C4b (9) la ligne de vente ne le dit que si la retenue est lue');
  dit(!/conditionId: d\.etat \|\| '3000'/.test(eb) && !/useState\('3000'\)/.test(eb) && /ebp0\.etat\.manque/.test(eb), 'C5 (2) le formulaire : état vide par défaut, exigé avant l’envoi');
  dit(!/neuf avec\/\.test/.test(eb) && /etatEbayDeVinted\(p\.etat, conds, p\.etatId\)/.test(eb) && /etatId\[id\] = Number\(it\.status_id\)/.test(lire('src/App.jsx')), 'C6 (10) l’état eBay part de `status_id` (plus d’expression régulière en français)');
  dit(/const symboleEbayDeRef = \(ref\) => symboleDevise\(/.test(eb), 'C7 (17) « 45 £ » : le symbole lu par Intl, plus « GBP »');
  const acc = lire('src/ebay/Accompagnement.jsx');   // (pas de retrait des commentaires : « image/* » ouvrirait un faux commentaire)
  dit(!/monnaie\([^)]*'EUR'\)/.test(acc.replace(/m\.devise \|\| 'EUR'/g, '')) && /<em data-eba-devise=\{devise\}>\{symboleDevise\(devise\)\}<\/em>/.test(acc), 'C8 (15) « Premier article » : prix et frais dans la devise du compte, jamais « € » en dur');
  dit(/const it = \{ \.\.\.it0, numero: n\.numero \}/.test(acc) && /numerotation: v/.test(acc) && /if \(!n\.numero\)/.test(acc) && /data-eba-champ="numero"/.test(acc), 'C9 (1) « Premier article » : l’annonce part avec SON N° (sinon rien ne part)');
  const app = lire('src/App.jsx');
  dit(/creerArticle: \(c\)=>creerArticleEnAttente\(/.test(app) && /numerosServis: async\(\)=>/.test(app) && /versionNumerotation, deviseDe:/.test(app), 'C9b (1) l’app lui donne de quoi créer l’article et relire les N° servis');
  const A = await imp('src/ebay/accompagnement.js');
  dit(A.prixLu('45 £') === 45 && A.prixLu('45 €') === 45, 'C9c (15) un prix tapé « 45 £ » se lit');
  const rp = lire('src/ebay/RecapPublierEbay.jsx');
  dit(/data-ebay-recap-nettoyer/.test(rp) && /horsEbay=\{recapOuvert \? signauxHorsEbay\(desc\) : null\} onNettoyer=\{\(\) => \{ setDesc\(\(d\) => nettoyerPourEbay\(d\)\)/.test(lire('src/ecrans/Ebay.jsx')), 'C10 (7) le récapitulatif signale ces mots, « Retirer de la description » sur SON toucher');
  dit(!/monnaie\(n, 'EUR'\)/.test(rp) && /devise = 'EUR'/.test(rp), 'C10b (16) le récapitulatif dit la devise du compte');
  const cx = lire('src/ebay/ConnexionEbayBelle.jsx');
  dit(/data-ecx-pol-activer/.test(cx) && /activation === 'confirmer'/.test(cx) && /politiquesactiver', \{ confirme: true/.test(lire('src/ecrans/Ebay.jsx')), 'C11 (12) « Activer les règles de vente » : un toucher, confirmé');
  const ru = lire('src/ebay/RuptureEbay.jsx');
  dit(/confirmer && !\(await confirmer\(/.test(ru) && /action: 'ruptureactiver', confirme: true/.test(ru) && /\{rangeesRupture\}/.test(lire('src/ecrans/Ebay.jsx')), 'C12 (13) « En rupture de stock » : lue, activée sur SON toucher confirmé');
  const ge = sansCommentaires(lire('src/ebay/gerer/GererEbay.jsx'));
  dit(!/slice\(0, 50\)/.test(ge) && /filtrerAnnoncesGerer\(toutes, q\)/.test(ge) && /data-ebg-suite/.test(ge) && /ebp0\.gerer\.compte/.test(ge), 'C13 (14) Gérer : « {vues} sur {n} », une recherche, « Voir la suite »');
  const PE = await imp('src/ebay/programmationEbay.js');
  const londres = PE.msDepuisSaisieParis('2027-01-10T19:00', 'Europe/London'), paris = PE.msDepuisSaisieParis('2027-01-10T19:00');
  dit(londres === Date.UTC(2027, 0, 10, 19, 0) && paris === Date.UTC(2027, 0, 10, 18, 0) && PE.saisieParisDepuisMs(londres, 'Europe/London') === '2027-01-10T19:00', 'C14 (18) « 19 h » sur eBay.co.uk = 19 h à Londres (pas 18 h)', `${londres} / ${paris}`);
  dit(/poserFuseauEbay\(fuseauDuSite\(\(marcheEbayDeRef\(compteLot\)/.test(eb) && /fuseauDuSite\(\(\(typeof M\.marcheEbayDeRef/.test(lire('src/publier/PublierDeuxSites.jsx')), 'C14b (18) le planificateur et « Publier sur 2 sites » prennent le fuseau du site du compte');
}

// ── T. LES TEXTES ───────────────────────────────────────────────────────────
async function sectionT() {
  const L = {}; for (const l of ['fr', 'en', 'es', 'it', 'de']) L[l] = (await imp(`src/i18n/langues/${l}.js`)).default;
  const cles = Object.keys((await imp('src/i18n/langues/fr/ebayP0.js')).default);
  const manque = []; for (const l of ['en', 'es', 'it', 'de']) for (const k of cles) if (!L[l][k]) manque.push(l + ':' + k);
  dit(cles.length >= 40 && !manque.length, 'T1 chaque texte du lot existe dans les cinq langues', manque.slice(0, 6).join(','));
  dit(!cles.some((k) => /paire|pointure/i.test(String(L.fr[k]))), 'T2 aucun « paire » ni « pointure »');
  const devise = ['eauto.masse.nouveauPrix', 'eauto.grp.montantLib', 'evente.ench.depart', 'evente.ench.reserve', 'ebst.csv.vente', 'ebst.csv.recu', 'ebst.csv.frais', 'ebst.csv.pub', 'ebst.csv.achat', 'ebst.csv.benefice'];
  const durs = []; for (const l of Object.keys(L)) for (const k of devise) if (!L[l][k] || /€/.test(String(L[l][k])) || !/\{devise\}/.test(String(L[l][k]))) durs.push(l + ':' + k);
  dit(!durs.length, 'T3 (16) aucun « (€) » écrit en dur : la devise du compte, `{devise}`', durs.slice(0, 6).join(','));
  const plancher = ['eauto.masse.sansPlancher', 'eauto.raison.sans-plancher', 'ebaySoldes.raison.sans-plancher'];
  const achat = []; for (const l of Object.keys(L)) for (const k of plancher) if (!L[l][k] || /achat|purchase|compra|acquisto|Einkauf/i.test(String(L[l][k]))) achat.push(l + ':' + k);
  dit(!achat.length, 'T4 (8) le plancher : prix mini, sinon SA règle générale — plus le prix d’achat (décision du 23 déc.)', achat.slice(0, 6).join(','));
  const callers = [['src/ebay/AutomatismesEbay.jsx', "tr('eauto.masse.nouveauPrix', { devise:"], ['src/ebay/DormantesGroupeEbay.jsx', "'eauto.grp.montantLib', { devise:"], ['src/ebay/ReglagesVenteEbay.jsx', "tr('evente.ench.depart', { devise:"], ['src/ebay/stats/StatsEbay.jsx', "tr('ebst.csv.' + k, { devise:"]];
  const sans = callers.filter(([f, m]) => !lire(f).includes(m)).map(([f]) => f);
  dit(!sans.length, 'T5 (16) chaque libellé reçoit la devise', sans.join(','));
}

// ── MUTATIONS ───────────────────────────────────────────────────────────────
function copieArbre() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ebay-p0-'));
  for (const sous of ['api', 'src', 'scripts']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/node_modules|\/fx\/|\/captures\/|\/bancs\//.test(s) });
  for (const f of ['package.json']) if (fs.existsSync(path.join(RACINE, f))) fs.copyFileSync(path.join(RACINE, f), path.join(d, f));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
const remplace = (d, rel, a, b) => { const f = path.join(d, rel); const s = fs.readFileSync(f, 'utf8'); if (!s.includes(a)) throw new Error('mutation sans prise : ' + rel); fs.writeFileSync(f, s.split(a).join(b)); };
const MUTATIONS = {
  'occasion-silencieux': (d) => remplace(d, 'api/ebay.js', "  if (!ETAT_OK.test(String(it00.conditionId || ''))) return { status: 400, body: { ok: false, reason: 'etat',", "  if (false) return { status: 400, body: { ok: false, reason: 'etat',"),
  'erreurs-avalees': (d) => remplace(d, 'api/ebay.js', "ack: r.ack, erreurs: Array.isArray(r.erreurs) ? r.erreurs : [] } };", 'ack: r.ack } };'),
  'pays-du-site': (d) => remplace(d, 'api/ebay.js', '<Country>${X.pays || marcheCourant().pays}</Country>', '<Country>${marcheCourant().pays}</Country>'),
  'francais-partout': (d) => remplace(d, 'api/ebay.js', "const enteteLangueSite = () => { const l = (marcheCourant() && marcheCourant().langue) || 'fr-FR';", "const enteteLangueSite = () => { const l = 'fr-FR';"),
  'optin-sans-confirme': (d) => remplace(d, 'api/_lib/ebay-activer.js', "    if (!b || b.confirme !== true) return refus(400, 'confirmation', 'Confirme l\\'activation des règles de vente.' + RIEN);", ''),
  'gbp-ecrit': (d) => remplace(d, 'src/ebay/justesse.js', "  for (const affichage of ['narrowSymbol', 'symbol']) {", "  return d;\n  for (const affichage of ['narrowSymbol', 'symbol']) {"),
  'deux-tables': (d) => remplace(d, 'src/ebay/parametres.js', "return { cle: k, eec: c.cle,", 'return { cle: k,'),
  'londres-a-paris': (d) => remplace(d, 'src/ebay/programmationEbay.js', "export function msDepuisSaisieParis(v, fuseau = 'Europe/Paris') {", "export function msDepuisSaisieParis(v, fuseau0 = 'Europe/Paris') { const fuseau = 'Europe/Paris';"),
};

(async () => {
  for (const [nom, f] of [['J', sectionJ], ['R', sectionR], ['C', sectionC], ['T', sectionT]]) await essaie('section ' + nom, f);
  if (!process.env.RACINE && !process.argv.includes('--sans-mutations')) {
    for (const nom of Object.keys(MUTATIONS)) {
      const d = copieArbre();
      try {
        MUTATIONS[nom](d);
        let rouge = false, sortie = '';
        try { sortie = execFileSync(process.execPath, [path.join(d, 'scripts', 'audit-ebay-p0.cjs'), '--sans-mutations'], { env: { ...process.env, RACINE: d }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 240000 }); }
        catch (e) { rouge = true; sortie = String(e.stdout || ''); }
        const kos = (sortie.match(/^KO /gm) || []).length;
        dit(rouge && kos > 0, `M mutation « ${nom} » ⇒ ROUGE`, `${kos} contrôle(s) rouge(s)`);
      } catch (e) { dit(false, `M mutation « ${nom} »`, String(e.message)); }
      finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-p0 : ${n - ko}/${n} verts`);
  process.exit(ko ? 1 : 0);
})();
