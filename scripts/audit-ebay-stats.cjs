// ═════════════════════════════════════════════════════════════════════════════
//  eBAY · STATISTIQUES (22 déc. 2026, lot ebay-stats — docs/etudes/stats-ebay.md)
//  On EXÉCUTE les vraies règles (src/ebay/stats/regles.js) et la vraie route (api/_lib/ebay-stats.js) sur un jeu
//  INVENTÉ dont chaque chiffre attendu est recalculé À LA MAIN ci-dessous (aucune donnée réelle, aucun appel à eBay).
//   1. BÉNÉFICE VRAI : reçu − pub de CETTE commande − achat ; remboursée ou achat inconnu ⇒ pas de bénéfice, « sur k ».
//   2. PÉRIODE ET VARIATION, PANIER, ACHETEURS NOUVEAUX / REVENUS (par identifiant), HEURE × JOUR (Paris).
//   3. TRAFIC : taux de clic = vues recherche ÷ impressions recherche ; conversion = ventes ÷ vues ; « pas su » ⇒ partiel.
//   4. ARGENT : ROAS = ventes ÷ frais de pub ; commandes attribuées non lues ⇒ partiel ; retours, offres, stock.
//   5. VINTED / eBAY : la règle `margesPar` des deux côtés.
//   6. ROUTE : formes documentées lues par clé, `applicable:false` ⇒ null, aucun acheteur rendu par les offres,
//      rangée 3 h (eBay pas rappelé), « Relire » pas avant 10 min, une lecture ratée n'écrase pas la rangée.
//   7. CÂBLAGE : action `stats` hors de l'offre à 10 € (porte unique), 12 fonctions api/ au plus, textes tr() en 5
//      langues, aucun nom d'outil concurrent dans l'app.
//  Usage : node scripts/audit-ebay-stats.cjs [--mutation]   (VRM_RACINE=<dossier> : juger un autre arbre)
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = process.env.VRM_RACINE ? path.resolve(process.env.VRM_RACINE) : path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');
const lire = (f, R = RACINE) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

const FICHIERS = ['src/ebay/stats/regles.js', 'src/ebay/prixLigne.js', 'src/statsVentes.js', 'src/ebay/commandesCompte.js', 'src/dateParis.js', 'api/_lib/ebay-stats.js', 'api/_lib/fetch-delai.js', 'api/_lib/ebay-offres-forme.js', 'src/celluleCsv.js'];   // (29 déc.) + la cellule sans formule (revue sécurité v18)   // (24 déc.) + la lecture des offres (ebay-finitions3)
function copie(mut) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ebst-'));
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  for (const f of FICHIERS) {
    let t = lire(f);
    if (!t && f === 'api/_lib/fetch-delai.js') t = 'export const fetchAvecDelai = () => { throw new Error("réseau interdit"); };';
    if (mut && mut.fichier === f) { const t2 = mut.fn(t); if (t2 === t) throw new Error('mutation sans effet : ' + mut.nom); t = t2; }
    fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true });
    fs.writeFileSync(path.join(dir, f), t);
  }
  // fetch-delai réel importe d'autres modules serveur : on le remplace (aucun appel réseau dans l'audit, jamais).
  fs.writeFileSync(path.join(dir, 'api/_lib/fetch-delai.js'), 'export const fetchAvecDelai = () => { throw new Error("réseau interdit"); };');
  return dir;
}

const P = (iso) => Date.parse(iso);
const MAINTENANT = P('2026-12-22T11:00:00Z');   // 12 h à Paris
const LI = (itemId, sku, prix, props) => ({ legacyItemId: itemId, sku, title: 'Article ' + sku, quantity: 1, lineItemCost: { value: String(prix), currency: 'EUR' }, purchaseMarketplaceId: 'EBAY_FR', ...(props ? { properties: props } : {}) });
const CMD = (id, iso, buyer, pays, li) => ({ orderId: id, creationDate: iso, orderPaymentStatus: 'PAID', buyer: { username: buyer }, lineItems: [li], fulfillmentStartInstructions: [{ shippingStep: { shipTo: { contactAddress: { countryCode: pays } } } }] });
const COMMANDES = [
  CMD('A', '2026-12-20T10:00:00Z', 'alice', 'FR', LI('100000000001', 'VRM-1', 100, { fromBestOffer: true, soldViaAdCampaign: true })),
  CMD('B', '2026-12-15T09:00:00Z', 'bob', 'FR', LI('100000000002', 'VRM-2', 60, { fromBestOffer: false })),
  CMD('C', '2026-12-10T09:00:00Z', 'carol', 'DE', LI('100000000003', 'VRM-3', 50)),
  CMD('D', '2026-11-30T09:00:00Z', 'alice', 'FR', LI('100000000004', 'VRM-4', 80)),
  CMD('E', '2026-10-01T09:00:00Z', 'bob', 'FR', LI('100000000005', 'VRM-5', 30)),
  CMD('F', '2026-11-10T09:00:00Z', 'dan', 'IT', LI('100000000006', 'VRM-6', 40)),
];
const DL = (id, iso, ca, eur, frais) => ({ id: 'ebay:' + id, plateforme: 'eBay', ts: P(iso), tsVente: P(iso), ca, eur, frais });
const DECL = { lignes: [DL('A', '2026-12-20T10:00:00Z', 100, 87, 13), DL('B', '2026-12-15T09:00:00Z', 60, 52, 8), DL('C', '2026-12-10T09:00:00Z', 50, 44, 6), DL('D', '2026-11-30T09:00:00Z', 80, 70, 10), DL('E', '2026-10-01T09:00:00Z', 30, 26, 4), DL('F', '2026-11-10T09:00:00Z', 40, 35, 5)],
  ecartees: [{ id: 'ebay:G', plateforme: 'eBay', raison: 'frais eBay inconnus', ts: P('2026-12-01T09:00:00Z') }] };
const FIN = { A: { autresFrais: 5 }, B: { autresFrais: 0 }, C: { autresFrais: 0, rembourse: true }, D: { autresFrais: 2 }, E: {}, F: {} };
const ACHATS = { 'VRM-1': 40, 'VRM-3': 20, 'VRM-4': 30, 'VRM-5': 10, 'VRM-6': 10 };   // VRM-2 : prix d'achat pas saisi

async function juger(dir) {
  const R = await import(pathToFileURL(path.join(dir, 'src/ebay/stats/regles.js')).href + '?' + Math.random());
  const S = await import(pathToFileURL(path.join(dir, 'api/_lib/ebay-stats.js')).href + '?' + Math.random());
  let ok = 0, ko = 0; const rapport = [];
  const voir = (cond, quoi) => { if (cond) ok++; else { ko++; rapport.push('❌ ' + quoi); } };
  const proche = (x, y) => x != null && y != null && Math.abs(x - y) < 1e-9;

  const L = R.lignesStats({ decl: DECL, commandes: COMMANDES, finances: FIN, achatDe: (i, s) => (s in ACHATS ? ACHATS[s] : null), categorieDe: () => '' });
  const by = Object.fromEntries((L || []).map((l) => [l.id, l]));
  // 1. Bénéfice vrai — A : 87 − 5 − 40 = 42 ; D : 70 − 2 − 30 = 38 ; B : achat inconnu ⇒ null ; C : remboursée ⇒ null.
  voir(proche(by.A && by.A.benefice, 42), 'A : bénéfice 87 − 5 (pub) − 40 = 42');
  voir(proche(by.D && by.D.benefice, 38), 'D : bénéfice 70 − 2 − 30 = 38');
  voir(by.B && by.B.benefice === null && by.B.achatManque === 1, 'B : achat pas saisi ⇒ bénéfice null');
  voir(by.C && by.C.benefice === null && by.C.rembourse === true, 'C : remboursée ⇒ bénéfice null');
  voir(R.lignesStats({ decl: DECL, commandes: COMMANDES, finances: null, achatDe: (i, s) => ACHATS[s] ?? null }).every((l) => l.pub === null && l.benefice === null), 'versements pas lus ⇒ pub et bénéfice « pas su »');
  // (29 déc., revue eBay) une commande que Finances n'a pas vue : pub PAS SUE (jamais 0), donc bénéfice pas sûr.
  voir(R.lignesStats({ decl: DECL, commandes: COMMANDES, finances: {}, achatDe: (i, s) => ACHATS[s] ?? null }).every((l) => l.pub === null && l.benefice === null), 'commande absente des versements ⇒ pub et bénéfice « pas su » (jamais 0)');
  voir(R.lignesStats({ decl: undefined, commandes: COMMANDES }) === undefined && R.lignesStats({ decl: null, commandes: COMMANDES }) === null, 'trois états (en cours, pas su)');

  // 2. Période de 30 j (23 nov. → 22 déc. inclus) : A, B, C, D. CA 290, reçu 253, frais 37, pub 7 (k 4), bénéfice 80 sur 2, panier 72,5.
  const b = R.bornes(30, MAINTENANT);
  const r = R.resume(L, b.de, b.a, DECL.ecartees);
  voir(r && r.n === 4 && proche(r.ca, 290) && proche(r.recu, 253) && proche(r.frais, 37), 'résumé : 4 commandes, 290 / 253 / 37');
  voir(r && proche(r.pub.v, 7) && r.pub.k === 4, 'résumé : pub 7 sur 4');
  voir(r && proche(r.benefice.v, 80) && r.benefice.k === 2 && r.benefice.n === 4, 'résumé : bénéfice 80 sur 2 commandes de 4');
  voir(r && proche(r.panier, 72.5) && r.rembourses === 1 && r.ecartees === 1, 'résumé : panier 72,5, 1 remboursée, 1 écartée nommée');
  const rp = R.resume(L, b.dePrec, b.aPrec, []);
  voir(rp && rp.n === 1 && proche(rp.ca, 40), 'période précédente : F seule (40)');
  voir(proche(R.variation(r.ca, rp.ca), 625), 'variation (290 − 40) ÷ 40 = 625 %');
  voir(R.variation(10, 0) === null && R.variation(null, 5) === null, 'variation sur 0 ou inconnu ⇒ null');
  const ac = R.acheteurs(L, b.de, b.a);
  voir(ac && ac.total === 3 && ac.nouveaux === 2 && ac.revenus === 1 && ac.plusieurs === 1, 'acheteurs : 3, 2 nouveaux (alice, carol), 1 revenu (bob), 1 deux fois');
  const g = R.grilleHeures(L, b.de, b.a);
  voir(g && g.n === 4 && g.grille[6][11] === 1, 'heure × jour : A dimanche 11 h (Paris)');
  const pa = R.parAxe(L, 'pays', b.de, b.a);
  voir(pa && pa[0].cle === 'FR' && pa[0].n === 3 && proche(pa[0].ca, 240) && pa[1].cle === 'DE', 'par pays : FR 3 commandes 240, puis DE');
  const se = R.serie(L, b.de, b.a, 'jour', 'ca');
  voir(se && se.length === 30 && proche(se.reduce((s, x) => s + x.v, 0), 290), 'série par jour : 30 cases, somme 290');

  // 3. Trafic : impressions recherche 800 + 200, vues recherche 40 + 10 ⇒ 5 % ; ventes 3 ÷ vues 75 ⇒ 4 %.
  const rap = { lignes: [{ cle: '2026-12-20', impressions: 1000, impressionsRecherche: 800, impressionsBoutique: 100, vues: 50, vuesRecherche: 40, vuesBoutique: 5, vuesDirect: 3, vuesHorsEbay: 1, vuesAutres: 1, ventes: 2 },
    { cle: '2026-12-21', impressions: 500, impressionsRecherche: 200, impressionsBoutique: null, vues: 25, vuesRecherche: 10, vuesBoutique: 5, vuesDirect: 5, vuesHorsEbay: 5, vuesAutres: 0, ventes: 1 }] };
  const t = R.totalTrafic(rap);
  voir(t && proche(t.tauxClic, 5) && proche(t.conversion, 4), 'trafic : clic 5 %, conversion 4 %');
  voir(t && t.partiel === true, 'trafic : une valeur « pas su » ⇒ total partiel');
  voir(R.totalTrafic({ ko: { raison: 'scope' } }) === null && R.tauxClic({ impressionsRecherche: 0, vuesRecherche: 3 }) === null, 'trafic : ko ⇒ null, dénominateur 0 ⇒ null');
  const so = R.sourcesTrafic(t);
  voir(so && so[0].cle === 'recherche' && proche(so[0].part, 66.7), 'source : la recherche fait 50 vues sur 75 = 66,7 %');

  // 4. Argent : pub 5 (A) + 2 (D, X) = 7 ; ventes lues A 100 + D 80 = 180 ⇒ ROAS 25,71 ; X pas lue ⇒ partiel.
  const sp = R.sponsorisation({ ok: true, annonces: [{ pub: 5, commandes: ['A'] }, { pub: 2, commandes: ['D', 'X'] }] }, L);
  voir(sp && proche(sp.cout, 7) && proche(sp.ventes, 180) && proche(sp.roas, 25.71) && sp.partiel === true, 'sponsorisation : coût 7, ventes 180, ROAS 25,71, partiel');
  const re = R.retoursStats([{ orderId: 'C', motif: 'NOT_AS_DESCRIBED' }, { orderId: 'Z', motif: 'X' }], L, b.de, b.a);
  voir(re && re.n === 1 && re.commandes === 4 && re.taux === null && re.horsPeriode === 1 && re.motifs[0].motif === 'NOT_AS_DESCRIBED', 'retours : 1 sur 4, taux tu (moins de 5), 1 hors période');
  const of = R.offresStats({ n: 6, parEtat: { Accepted: 3, Declined: 1, Expired: 1, Countered: 0, Active: 1 }, remises: [0.1, 0.2, null], complet: true }, L, b.de, b.a);
  voir(of && proche(of.taux, 60) && proche(of.remise, 15) && of.kRemise === 2 && of.tranchees === 5, 'offres : 3 acceptées sur 5 tranchées = 60 %, remise moyenne 15 % sur 2');
  voir(of && of.ventesParOffre === null && of.lusOffre === 2, 'offres : part des ventes tue sous 5 cas');
  const st = R.stock([{ itemId: '200000000001', price: '50', currency: 'EUR', qty: '1', depuis: '2026-09-13T11:00:00Z', sku: 'VRM-7' }, { itemId: '200000000002', price: '30', currency: 'EUR', qty: '1', depuis: '2026-12-12T11:00:00Z' }, { itemId: '200000000003', price: '20', qty: '0', depuis: '2026-12-01T11:00:00Z' }], L, { de: b.de, a: b.a, maintenant: MAINTENANT });
  voir(st && st.enLigne === 2 && st.ruptures.length === 1 && st.dort.seuils[90].n === 1 && st.tauxVente === 67 && st.joursStock === null, 'stock : 2 en vente, 1 rupture, 1 dort > 90 j, taux 4 ÷ 6 = 67 %, jours tus');

  // 5. Vinted / eBay : Vinted 30 + 20 (net 30 − 10 − 0 = 20 sur 1) ; eBay 100 − 40 − 13 = 47.
  const releve = [{ plateforme: 'Vinted', ts: P('2026-12-01T10:00:00Z'), eur: 30, achat: 10, frais: 0 }, { plateforme: 'Vinted', ts: P('2026-12-02T10:00:00Z'), eur: 20, achat: null, frais: 0 }, { plateforme: 'eBay', ts: P('2026-12-03T10:00:00Z'), eur: 100, achat: 40, frais: 13 }];
  const cs = R.comparerSites(releve, b.de, b.a);
  voir(cs && cs[0].n === 2 && proche(cs[0].montant, 50) && proche(cs[0].panier, 25) && proche(cs[0].benefice, 20) && cs[0].kBenefice === 1, 'Vinted : 2 ventes, 50, panier 25, bénéfice 20 sur 1');
  voir(cs && proche(cs[1].benefice, 47), 'eBay : bénéfice 100 − 40 − 13 = 47');
  const csv = R.csvStats(L, b.de, b.a);
  const lb = csv.split('\n').find((x) => x.includes(';B;'));
  voir(csv.split('\n').filter(Boolean).length === 5 && lb && /;;;$|;;$/.test(lb.replace(/;?$/, ';')), 'CSV : 4 commandes + en-tête ; « pas su » = cellule vide');

  // 6. Route — formes documentées.
  const docDay = { header: { metrics: [{ key: 'LISTING_IMPRESSION_TOTAL' }, { key: 'TRANSACTION' }, { key: 'LISTING_VIEWS_TOTAL' }] }, records: [{ dimensionValues: [{ value: '20261220' }], metricValues: [{ value: 120, applicable: true }, { value: 2, applicable: true }, { value: 9, applicable: false }] }], lastUpdatedDate: '2026-12-21T08:00:00.000Z' };
  const lr = S.lireRapportTrafic(docDay, 'DAY');
  voir(lr && lr.lignes[0].cle === '2026-12-20' && lr.lignes[0].impressions === 120 && lr.lignes[0].ventes === 2 && lr.lignes[0].vues === null && lr.lignes[0].vuesRecherche === null, 'route : lu par CLÉ, applicable:false ⇒ null, métrique absente ⇒ null');
  const off = S.lireOffres({ ItemBestOffersArray: { ItemBestOffers: [{ Item: { ItemID: '1', BuyItNowPrice: { '#text': '100', '@_currencyID': 'EUR' } }, BestOffers: { BestOffer: [{ BestOfferID: 'o1', Status: 'Accepted', Price: { '#text': '80', '@_currencyID': 'EUR' }, Buyer: { UserID: 'zoe' } }, { BestOfferID: 'o2', Status: 'Declined', Price: { '#text': '50', '@_currencyID': 'EUR' } }] } }] } });
  voir(off && off.n === 2 && off.parEtat.Accepted === 1 && proche(off.remises[0], 0.2) && !JSON.stringify(off).includes('zoe'), 'route : offres comptées, remise 20 %, aucun acheteur rendu');
  // Cache : on compte les appels.
  let appels = 0, rangee;
  const fetcher = async () => { appels++; return { status: 200, text: async () => JSON.stringify(docDay) } };
  const trading = async () => { appels++; return { ok: true, xml: '<x/>' }; };
  const mk = (t0, lireRet) => S.creerStatsEbay({ accessToken: async () => ({ ok: true, token: 't' }), tradingCall: trading, lireXml: () => ({ ItemBestOffersArray: { ItemBestOffers: [] }, PaginationResult: { TotalNumberOfPages: '1' } }), fetcher,
    lire: async () => lireRet(), ranger: async (ctx, fn) => { rangee = fn(rangee); return true; }, maintenant: () => t0 });
  const s1 = await mk(MAINTENANT, () => rangee).stats({ jours: 30 }, {});
  const a1 = appels;
  voir(s1.body.ok && a1 === 4 && s1.body.cache === false, 'route : première lecture = 3 rapports + 1 page d\'offres');
  const s2 = await mk(MAINTENANT + 3600000, () => rangee).stats({ jours: 30 }, {});
  voir(s2.body.cache === true && appels === a1, 'route : rangée depuis 1 h ⇒ resservie, eBay pas rappelé');
  await mk(MAINTENANT + 3600000 + 1000, () => rangee).stats({ jours: 30, relire: true }, {});
  voir(appels > a1, 'route : « Relire » après 10 min ⇒ relu');
  const a2 = appels;
  await mk(MAINTENANT + 3600000 + 60000, () => rangee).stats({ jours: 30, relire: true }, {});
  voir(appels === a2, 'route : « Relire » moins de 10 min après ⇒ pas d\'appel');
  const f = S.fusionCache({ par: { 30: { at: 1, trafic: { lignes: [{ cle: 'x' }] } } } }, 30, { periode: {}, trafic: { ko: { raison: 'quota' } }, precedent: { ko: {} }, annonces: { ko: {} }, offres: { ko: {} } }, 2);
  voir(f.par[30].trafic && Array.isArray(f.par[30].trafic.lignes) && f.par[30].trafic.ancien === true, 'route : une lecture ratée n\'écrase pas la partie rangée (dite « ancienne »)');
  voir(S.plages(30, MAINTENANT).fin === '2026-12-21' && S.plages(999, MAINTENANT).jours === 30, 'route : 30 j jusqu\'à hier ; période inconnue ⇒ 30');
  return { ok, ko, rapport };
}

function cablage() {
  let ok = 0, ko = 0; const rapport = [];
  const voir = (c, q) => { if (c) ok++; else { ko++; rapport.push('❌ ' + q); } };
  const ebay = lire('api/ebay.js');
  voir(/stats:\s*\(ctx\)\s*=>\s*statsEbay\.stats\(b, ctx\)/.test(ebay), 'api/ebay.js : action `stats`');
  const plan = lire('api/_lib/plan-regle.js');
  const m = /ACTIONS_EBAY_EXTENSION\s*=\s*Object\.freeze\(\[([^\]]*)\]/.exec(plan);
  voir(!m || !/'stats'/.test(m[1]), '`stats` hors de ACTIONS_EBAY_EXTENSION (stats complètes à partir de 20 €)');
  const n = fs.readdirSync(path.join(RACINE, 'api')).filter((f) => f.endsWith('.js')).length;
  voir(n <= 12, `12 fonctions api/ au plus (${n})`);
  const ecran = lire('src/ebay/stats/StatsEbay.jsx');
  voir(/lignesStats\(/.test(ecran) && /ventesDeclarables/.test(ecran) && /appelerEbay\('stats'|'stats'/.test(ecran), 'écran : consomme ventesDeclarables et la route stats');
  voir(/sec===['"]stats['"]/.test(lire('src/App.jsx')) && /cle: 'stats'/.test(lire('src/ebay/espace.js')), 'App : la rubrique Statistiques est rendue');
  const cles = [...new Set([...ecran.matchAll(/tr\('(ebst\.[\w.]+)'/g)].map((x) => x[1]).filter((k) => !k.endsWith('.')))];   // une clé fabriquée (« ebst.motif. + … ») se juge par ses valeurs, ci-dessous
  voir(cles.length > 20, `écran : textes par tr() (${cles.length} clés)`);
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${lg}/ebaystats.js`);
    const manq = cles.filter((k) => !t.includes(`'${k}'`) && !t.includes(`"${k}"`));
    voir(t && !manq.length, `${lg} : toutes les clés ebst.* (${manq.slice(0, 3).join(', ')})`);
  }
  const app = [ecran, lire('src/ebay/stats/regles.js'), lire('src/i18n/langues/fr/ebaystats.js'), lire('src/i18n/langues/en/ebaystats.js')].join('\n').toLowerCase();
  const noms = ['vendoo', 'flippd', 'flipwise', 'reseller genie', 'terapeak', 'zik', 'accelerlist', 'crosslist', 'sellbrite', 'billbee', 'afterbuy', 'list perfectly'];
  voir(!noms.some((x) => app.includes(x)), 'aucun nom d\'outil concurrent dans l\'app');
  return { ok, ko, rapport };
}

const MUTATIONS = [
  { nom: 'bénéfice sans la pub', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace('recuC - pubC - achatC', 'recuC - achatC') },
  { nom: 'remboursée comptée', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace('const benefC = rembourse || ', 'const benefC = ') },
  { nom: 'taux de clic sur les vues', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace('(t.vuesRecherche / t.impressionsRecherche)', '(t.vues / t.impressionsRecherche)') },
  { nom: 'variation divisée par la nouvelle valeur', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace('((v - ref) / Math.abs(ref))', '((v - ref) / Math.abs(v))') },
  { nom: 'acheteur revenu mal daté', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace('if (premiere.get(l.acheteur) < de) revenus++', 'if (premiere.get(l.acheteur) <= l.ts) revenus++') },
  { nom: 'offres expirées oubliées', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace(" + (p.Expired || 0)", '') },
  { nom: 'ROAS inversé', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace('(ventes / cout)', '(cout / ventes)') },
  { nom: 'pub pas lue = 0', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace('const pubC = finances == null || !f ? null :', 'const pubC = finances == null ? 0 : !f ? null :') },
  { nom: 'commande absente des versements = pub 0', fichier: 'src/ebay/stats/regles.js', fn: (t) => t.replace('const pubC = finances == null || !f ? null :', 'const pubC = finances == null ? null : !f ? 0 :') },
  { nom: 'taux de vente sans les vendues', fichier: 'src/statsVentes.js', fn: (t) => t.replace('const d = Number(vendusMois) + Number(enLigne);', 'const d = Number(enLigne);') },
  { nom: 'lecture ratée écrase la rangée', fichier: 'api/_lib/ebay-stats.js', fn: (t) => t.replace("const garde = (k) => (lu[k] && !lu[k].ko ? lu[k] : (vieux[k] && !vieux[k].ko ? { ...vieux[k], ancien: true } : lu[k]));", 'const garde = (k) => lu[k];') },
  { nom: 'cache ignoré', fichier: 'api/_lib/ebay-stats.js', fn: (t) => t.replace('age < CACHE_MS && !force', 'false') },
  { nom: 'acheteur rendu', fichier: 'api/_lib/ebay-stats.js', fn: (t) => t.replace("parEtat[ETATS_OFFRE.includes(etat) ? etat : 'autre']++;", "parEtat[ETATS_OFFRE.includes(etat) ? etat : 'autre']++; parEtat.qui = (parEtat.qui || '') + texte(o && o.Buyer && o.Buyer.UserID);") },
];

(async () => {
  const dir = copie(null);
  const j = await juger(dir);
  const c = cablage();
  for (const x of [...j.rapport, ...c.rapport]) console.log(x);
  console.log(`${j.ko + c.ko ? '❌' : '✅'} statistiques eBay : ${j.ok + c.ok} vérifiés, ${j.ko + c.ko} en échec`);
  let rouge = j.ko + c.ko;
  if (MUTATION) {
    let mOk = 0;
    for (const mu of MUTATIONS) {
      let r;
      try { r = await juger(copie(mu)); } catch (e) { r = { ko: 1, err: e.message }; }
      if (r.ko > 0) { mOk++; console.log(`✅ mutation « ${mu.nom} » ⇒ rouge (${r.ko})`); } else { rouge++; console.log(`❌ mutation « ${mu.nom} » reste verte`); }
    }
    console.log(`${mOk}/${MUTATIONS.length} mutations rougissent`);
  }
  process.exit(rouge ? 1 : 0);
})();
