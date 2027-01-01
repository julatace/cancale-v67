// ── L'EXEMPLE QUE VOIT UN VISITEUR : UNE BOUTIQUE QUI TOURNE (1er janv. 2027) ─────────────────────────────────────────
// « Voir en exemple » (src/modeExemple.js) montrait le jeu de quatre ventes de src/exempleDonnees.js : « il manque 2 comptes »,
// « 1 compte sur 2 », panier moyen « — », « aucun bordereau à imprimer »… L'écran disait vrai : ces lectures MANQUAIENT au jeu.
// Ici, les MÊMES formes que range l'extension, au complet : les deux comptes lus (annonces, ventes, achats, porte-monnaie,
// messages), une vente au moins chaque jour depuis onze semaines, chaque vente reliée à son annonce, à son N° et à son achat par
// identité, trois bordereaux prêts, deux colis au point relais avec leur code, une boutique eBay.
// ⚠️ AUCUN CHIFFRE N'EST ÉCRIT ICI : l'app calcule tout de ces lignes. Un écran faux avec ce jeu est un écran faux.
// ⚠️ TOUT EST INVENTÉ (§2.3, dépôt public) et ne vit que dans la mémoire de la page.
// ⚠️ TOUTES LES DATES partent de `now`, à l'heure du visiteur, jamais dans le futur : un lundi, un 1er janvier ou à 0 h 05 la
//    semaine et le mois restent justes (scripts/audit-exemple-complet.cjs joue ces instants).
// `jeuExemple` (exempleDonnees.js) ne bouge pas : une quinzaine de bancs le servent tel quel.
import { ST_BORDEREAU, ST_ROUTE, RELAIS_ST, jeuExemple, ligneDUnSiteFerme, LIEU_EXEMPLE } from './exempleDonnees.js';
import { photoDeLaPaire, descriptionDeLaPaire } from './exemplePhotos.js';
import { UID_EXEMPLE } from './exempleIdentite.js';
import { jourFr } from './registres.js';   // « 31/12/2026 », comme l'e-mail du bordereau : lu par la règle, jamais selon la langue
import { CLE_STATS_ACHATS, depuisPublication, ligneStatsAchat } from './achats/statsAchatsLigne.js';
import { vuesFavorisEnLigne, CLE_VUES_FAVORIS } from './vuesFavoris.js';

const U1 = '111', U2 = '222';
const LOGIN = { [U1]: 'vendeuse_a', [U2]: 'vendeuse_b' };
const JOURS_HISTORIQUE = 76;
const NB_EBAY = 5;                                    // les cinq premiers N° sont ceux des articles vendus sur eBay
const TX_VENTE = 6299999, TX_ACHAT = 7399999;           // hors de la plage de Vinted ; le plus récent porte le plus grand
const FINAL = 'Commande finalisée';
// francais-differe: repli dit — un texte d'exemple traduit par l'app (crochet `__vrmTrOu`) ; lu seul par un audit, le français.
const dit = (cle, fr, v) => { const f = typeof globalThis !== 'undefined' ? globalThis.__vrmTrOu : null; return typeof f === 'function' ? f(cle, fr, v) : (v ? String(fr).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m)) : fr); };
// Les articles sans photo propre (une photo n'est JAMAIS prêtée à un second article, src/exemplePhotos.js).
const SANS_PHOTO = [
  ['Nike', 'Blazer Mid blanche'], ['Adidas', 'Gazelle bleue'], ['New Balance', '2002R grise'], ['Puma', 'Palermo verte'], ['Asics', 'Gel-1130 argent'],
  ['Converse', 'Chuck 70 noire'], ['Reebok', 'Club C blanche'], ['Salomon', 'XT-6 grise'], ['Vans', 'Old Skool noire'], ['Veja', 'V-10 blanche'],
  ['Nike', 'Air Max 95 grise'], ['Asics', 'Gel-Kayano 14 crème'], ['New Balance', '530 argent'],
];
const PRIX = [64, 52, 78, 58, 89, 46, 69, 55, 95, 49, 72, 60, 84];
const cout = (prix) => Math.round(prix * 0.45);
// Un achat = le montant du REÇU (article + port + frais) : le prix d'achat de la fiche est ce total, au centime.
const PORT = 288, frais = (c) => 70 + Math.round(c * 0.05), eur = (c) => (c / 100).toFixed(2).replace('.', ',') + ' €';
const paye = (prix) => { const c = Math.round(prix * 100); return c + PORT + frais(c); };
const virgule = (c) => (c / 100).toFixed(2).replace('.', ',');

// Le bordereau d'exemple : un VRAI petit PDF (il s'ouvre, s'imprime et se tamponne), barré du mot EXEMPLE, sans nom ni adresse.
function pdfExemple(n) {
  const T = (x, y, t, s) => `BT /F1 ${s} Tf ${x} ${y} Td (${t}) Tj ET\n`;
  let g = 7 + n, x = 52, barres = '';
  for (let i = 0; i < 62; i++) { g = (g * 9301 + 49297) % 233280; const w = 1 + (g % 3); if (i % 2 === 0) barres += `${x} 560 ${w} 90 re f\n`; x += w + 1; }
  const c = `1 w 28 414 270 400 re S\n${T(42, 784, 'BORDEREAU EXEMPLE', 15)}${T(42, 764, 'Livraison en point relais', 9)}${T(42, 736, 'Relais Exemple', 12)}${T(42, 720, '12 rue de l Exemple', 10)}${T(42, 706, '99999 Villexemple', 10)}${barres}${T(108, 540, `EX ${61840000 + n}`, 12)}${T(42, 470, 'EXEMPLE - ne pas poster', 13)}`;
  const obj = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>', `<</Length ${c.length}>>stream\n${c}\nendstream`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold>>'];
  let s = '%PDF-1.4\n'; const pos = [];
  obj.forEach((o, i) => { pos.push(s.length); s += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = s.length;
  s += `xref\n0 6\n0000000000 65535 f \n${pos.map((p) => String(p).padStart(10, '0') + ' 00000 n \n').join('')}trailer<</Size 6/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  return btoa(s);
}

export function jeuExempleComplet(now = Date.now(), options = {}) {
  const { catalogue = null, origine = '' } = options;
  const base = jeuExemple(now, options);
  if (catalogue) return base;   // le catalogue des captures (scripts/accueil-captures.cjs, CATALOGUE=varie) garde son jeu
  const iso = (t) => new Date(t).toISOString();
  const lu = iso(now - 60000);
  // `jour(j, h)` : il y a j jours CALENDAIRES à h heures (heure du visiteur, changements d'heure compris) ; aujourd'hui, ce qui
  // est déjà passé : la part `h/24` du temps écoulé depuis minuit, donc jamais hier, jamais plus tard que maintenant.
  const minuit = (j) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - j); return d.getTime(); };
  const jour = (j, h) => { if (j <= 0) { const m = minuit(0); return m + Math.floor((now - m) * h / 24); } const d = new Date(minuit(j)); d.setHours(Math.floor(h), Math.round((h % 1) * 60)); return d.getTime(); };
  const photo = (k) => (k == null ? null : photoDeLaPaire(k, origine));
  const article = (k, i, taille) => {
    const d = k == null ? null : descriptionDeLaPaire(k);
    const [marque, modele] = d ? [d.marque, `${d.modele} ${d.couleur}`] : SANS_PHOTO[i % SANS_PHOTO.length];
    return { titre: `${marque} ${modele} taille ${taille}`, marque };
  };

  const fiches = {}, ventes = { [U1]: [], [U2]: [] }, achats = { [U1]: [], [U2]: [] }, details = [], bordereaux = [], suivis = [], recus = [], declare = {};
  let nAchat = 0; const pubAchats = [];   // la publication de l'écran Achats (sa forme : `ligneStatsAchat`)
  const acheter = (uid, { titre, marque, taille, prix, t, statut = FINAL, tus = 'completed', ph = null }) => {
    const n = nAchat++, tx = TX_ACHAT - n;
    achats[uid].push({ transaction_id: tx, conversation_id: 84999 - n, title: titre, brand_title: marque, size_title: String(taille), price: { amount: prix.toFixed(2), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: iso(t), photo: ph });
    const c = Math.round(prix * 100), p = paye(prix);
    pubAchats.push(ligneStatsAchat({ t, site: 'vinted', compte: LOGIN[uid], eur: p / 100, marque, marqueLue: true, etat: statut === FINAL ? 'a' : statut === RELAIS_ST ? 'p' : 'r' }));
    recus.push({ id: `email_achat_${tx}`, data: { transaction: String(tx), type: 'vinted', subject: dit('exemple.recu.sujet', 'Ton reçu pour la commande « {titre} »', { titre }), article: titre, prix: virgule(p), account: LOGIN[uid], uid, receivedAt: iso(Math.min(now, t + 120000)), expediteur: 'authentifie',
      texte: `Montant payé ${eur(p)}\nArticle ${eur(c)}\nFrais de port ${eur(PORT)}\nFrais Vinted ${eur(frais(c))}\nMode de paiement : Porte-monnaie\nN° de transaction ${tx}` } });
    return tx;
  };

  // 1. LES ANNONCES (les douze du jeu de base) : toutes numérotées, toutes avec leur prix d'achat et leur prix mini.
  const listes = base.lignes.filter((l) => /_listings$/.test(l.id) && /^harvest_/.test(l.id)).map((l) => ({ ...l, data: { ...l.data, capturedAt: lu, nItems: l.data.payload.items.length, payload: { ...l.data.payload, pagination: { current_page: 1, total_pages: 1, total_entries: l.data.payload.items.length } } } }));
  // 2. LES VENTES : de la plus récente à la plus ancienne. Deux aujourd'hui et cinq de plus dans les six jours d'avant ; une par
  //    jour la semaine d'avant ; puis un peu moins : la boutique grandit.
  const PHOTO_VENTE = [12, 13, 14, 15, 19, 20];
  const parJour = (j) => (j === 0 || j === 1 || j === 3 || j === 5 ? 2 : j < 21 ? 1 : j < 46 ? (j % 4 ? 1 : 0) : (j % 3 ? 1 : 0));
  const attente = { [U1]: 0, [U2]: 0 }, dispo = { [U1]: 0, [U2]: 0 };
  const vendues = [], parMois = {};
  for (let j = 0; j < JOURS_HISTORIQUE; j++) for (let r = 0; r < parJour(j); r++) vendues.push([j, r]);
  const total = vendues.length;
  vendues.forEach(([j, r], i) => {
    const uid = i % 3 === 1 ? U2 : U1, tx = TX_VENTE - i, item = 51999 - i, k = i < PHOTO_VENTE.length ? PHOTO_VENTE[i] : null;
    const taille = 38 + ((i * 5) % 7), prix = PRIX[i % PRIX.length], a = article(k, i, taille), ph = photo(k), t = jour(j, r ? 9.5 : 11 + (i % 8));
    const aEnvoyer = i < 3, enRoute = !aEnvoyer && j < 3, verse = jour(Math.max(0, j - 3), 10);
    const statut = aEnvoyer ? ST_BORDEREAU : enRoute ? ST_ROUTE : FINAL;
    ventes[uid].push({ transaction_id: tx, conversation_id: 86999 - i, item_id: item, title: a.titre, brand_title: a.marque, size_title: String(taille), price: { amount: prix.toFixed(2), currency_code: 'EUR' }, status: statut, transaction_user_status: aEnvoyer ? 'needs_action' : enRoute ? 'waiting' : 'completed', date: iso(t), photo: ph });
    details.push({ id: `harvest_${uid}_txn_${tx}`, data: { capturedAt: lu, payload: { transaction: { id: tx, item_id: item, status: aEnvoyer ? 230 : enRoute ? 320 : 450, status_title: statut, status_updated_at: iso(aEnvoyer || enRoute ? t : verse) } } } });
    const cree = minuit(j + 6);
    fiches[item] = { numero: String(NB_EBAY + total - i), title: a.titre, price: prix, buyPrice: virgule(paye(cout(prix))), photo: ph ? ph.url : null, accountId: uid, numberedAt: iso(cree) };
    fiches[item].buyFromId = String(acheter(uid, { ...a, taille, prix: cout(prix), t: jour(j + 11, 13 + (i % 6)), ph }));
    if (statut === FINAL) { const m = new Date(verse), ym = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`; (parMois[ym] = parMois[ym] || []).push(['vinted:' + tx, prix]); }
    if (aEnvoyer || enRoute) attente[uid] += prix; else if (j < 9) dispo[uid] += prix;
    if (aEnvoyer) bordereaux.push({ id: `email_bord_${tx}`, data: { transaction: String(tx), filename: 'bordereau-' + tx + '.pdf', pdfB64: pdfExemple(i + 1), suivi: String(61840001 + i), modele: a.titre, account: LOGIN[uid], receivedAt: iso(Math.min(now, t + 600000)), dateLimite: jourFr(minuit(-6 + i) + 12 * 3600000) + ' 23 h 59', type: 'vinted', transporteur: 'mondialrelay' } });
  });
  // Les N° des annonces suivent ceux des articles vendus (jamais un N° redonné, §5).
  listes.forEach((l) => { const uid = l.id.split('_')[1]; l.data.payload.items.forEach((x) => {
    const n = NB_EBAY + Object.keys(fiches).length + 1, prix = Number(x.price.amount), taille = x.size_title, cree = Number(x.created_at_ts) * 1000, j = Math.round((minuit(0) - cree) / 86400000);
    fiches[x.id] = { numero: String(n), title: x.title, price: prix, buyPrice: virgule(paye(cout(prix))), min: String(prix - 5), photo: x.photo ? x.photo.url : null, accountId: uid, numberedAt: iso(cree) };
    fiches[x.id].buyFromId = String(acheter(uid, { titre: x.title, marque: x.brand_title, taille, prix: cout(prix), t: jour(Math.max(6, j + 5), 17), ph: x.photo }));
  }); });

  // 3. LES ACHATS EN COURS : un colis Vinted au point relais (son code), trois en route avec leur suivi.
  const enCours = [[16, U1, 4, 36, RELAIS_ST, 'needs_action', 41], [17, U2, 2, 41, 'Le vendeur a expédié la commande', 'waiting', 42], [18, U1, 1, 33, 'Le vendeur a expédié la commande', 'waiting', 43], [null, U1, 0, 28, 'Le vendeur a expédié la commande', 'waiting', 40]];
  const txEnCours = enCours.map(([k, uid, j, prix, statut, tus, taille]) => acheter(uid, { ...article(k, 9, taille), taille, prix, t: jour(j, 12), statut, tus, ph: photo(k) }));
  enCours.forEach(([, uid, j], i) => { const tx = String(txEnCours[i]), at = iso(jour(j, 18)), pas = { t: dit('exemple.suivi.pris', 'Colis pris en charge'), at };
    suivis.push({ id: `harvest_${uid}_suivi_${tx}`, data: { tx, suivi: `EX${tx}`, transporteur: 'Mondial Relay', capturedAt: lu, etapes: [pas], dernier: pas, relaisNom: LIEU_EXEMPLE[0], relaisRue: LIEU_EXEMPLE[1], relaisCp: '99999', relaisVille: 'Villexemple' } }); });

  // 4. eBay : la boutique de la même vendeuse (les deux sites ouverts à tous).
  const argent = (v) => ({ value: v.toFixed(2), currency: 'EUR' });
  const EBAY = [[2, 74], [6, 88], [12, 59], [19, 92], [34, 66]].slice(0, NB_EBAY);
  const fraisEbay = (prix) => Math.round(prix * 0.08), noEbay = (i) => `01-0000${i}-0000${i}`;
  const surEbay = listes[0].data.payload.items.slice(0, 3);   // trois articles de Vinted aussi sur eBay, reliés par leur N° (SKU)
  const ebay = [
    { id: 'ebay_comptes', data: { rev: 1, comptes: [{ cle: 'e0e0e0e0e0e0e0e1', pseudo: 'vendeuse_a', principal: true, deconnecteLe: null, ajouteLe: jour(90, 10) }] } },
    { id: 'ebay_listings', data: { complet: true, capturedAt: lu, items: surEbay.map((x, i) => ({ itemId: String(910000001 + i), title: x.title, price: x.price.amount, currency: 'EUR', sku: 'VRM-' + fiches[x.id].numero, depuis: iso(jour(2 + i, 10)), observateurs: 3 + i, photo: x.photo ? x.photo.url : null })) } },
    { id: 'ebay_orders', data: { rev: 1, complet: true, total: EBAY.length, capturedAt: lu, orders: EBAY.map(([j, prix], i) => ({ orderId: noEbay(i), creationDate: iso(jour(j, 15)), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', cancelStatus: { cancelState: 'NONE_REQUESTED' }, buyer: { username: 'acheteur_' + (i + 4) },
      lineItems: [{ title: `${SANS_PHOTO[i][0]} ${SANS_PHOTO[i][1]} taille ${40 + i}`, sku: 'VRM-' + (NB_EBAY - i), legacyItemId: String(910000100 + i) }], pricingSummary: { priceSubtotal: argent(prix), deliveryCost: argent(4.9), total: argent(prix + 4.9) }, paymentSummary: { totalDueSeller: argent(prix), payments: [{ paymentStatus: 'PAID' }] }, totalMarketplaceFee: argent(fraisEbay(prix)) })) } },
  ];

  // 5. LE RESTE : les deux porte-monnaie (ce qui attend = les ventes pas encore versées), messages, extension vue à l'instant.
  const conv = (id, login, desc, unread, h) => ({ id, unread, updated_at: iso(now - h * 3600000), description: desc, opposite_user: { id: 5000 + id, login }, item_count: 1 });
  const boite = (uid, conversations) => ({ id: `harvest_${uid}_inbox`, data: { capturedAt: lu, payload: { conversations, pagination: { current_page: 1, total_pages: 1 } } } });
  const billet = (uid) => ({ id: `harvest_${uid}_billing`, data: { capturedAt: lu, payload: { main: { amount: dispo[uid].toFixed(2), currency_code: 'EUR' }, escrow: { amount: attente[uid].toFixed(2), currency_code: 'EUR' } } } });
  EBAY.forEach(([j, prix], i) => { const m = new Date(jour(j, 15)), ym = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`; (parMois[ym] = parMois[ym] || []).push(['ebay:' + noEbay(i), prix - fraisEbay(prix)]);
    fiches[51899 - i] = { numero: String(NB_EBAY - i), title: `${SANS_PHOTO[i][0]} ${SANS_PHOTO[i][1]} taille ${40 + i}`, price: prix, buyPrice: virgule(paye(cout(prix))), photo: null, accountId: U1, numberedAt: iso(minuit(j + 9)) }; });
  // Les mois d'avant le mois dernier sont déclarés (le mois dernier, lui, reste à faire : c'est ce que montre Argent).
  const d0 = new Date(now), ymDe = (n) => { const d = new Date(d0.getFullYear(), d0.getMonth() - n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  for (const [ym, l] of Object.entries(parMois)) if (ym < ymDe(1)) { const ca = l.reduce((t, x) => t + x[1], 0); declare[ym] = { ids: l.map((x) => x[0]), n: l.length, ca, montant: null, paye: null, regle: 'versement', at: now - 86400000 }; }
  const enLigne = listes.flatMap((l) => l.data.payload.items.map((x) => ({ ...x, uid: l.id.split('_')[1] })));
  // Les favoris : autant de notifications que les annonces disent de favoris.
  const notifs = (uid) => enLigne.filter((x) => x.uid === uid).flatMap((x, i) => Array.from({ length: Number(x.favourite_count) || 0 }, (_, f) => ({ id: `${x.id}-${f}`, user_id: 7000 + i * 10 + f, body: `acheteur_${10 + i * 3 + f} a ajouté ton article « ${x.title} » à ses favoris.`, link: `/items/${x.id}/want_it/new?receiver_id=${7000 + i * 10 + f}`, created_at: iso(now - (i * 3 + f * 7 + 1) * 1800000) })));
  const favoris = [U1, U2].flatMap((uid) => [
    { id: `harvest_${uid}_notifications`, data: { type: 'notifications', uid, domain: 'www.vinted.fr', capturedAt: lu, payload: { notifications: notifs(uid), pagination: { current_page: 1, total_pages: 1 } } } },
    { id: `harvest_${uid}_favoris_archive`, data: { type: 'notifications', uid, domain: 'www.vinted.fr', capturedAt: lu, archiveVersion: 1, sync: { complete: true }, limite: false, payload: { notifications: [] } } },
  ]);
  // La date de mise en ligne de chaque article vendu (ce que l'extension lit sur sa page) : le délai de vente se calcule.
  const misEnLigne = Object.fromEntries(Object.entries(fiches).map(([id, f]) => [id, { ts: Date.parse(f.numberedAt), text: '' }]));
  const cases = Object.fromEntries([...vendues.slice(0, 3).map((v, i) => fiches[51999 - i].numero), ...enLigne.slice(0, 10).map((x) => fiches[x.id].numero)].map((n, i) => [n, { m: i < 9 ? 'm1' : 'm2', i: i < 9 ? i : i - 9 }]));
  const base0 = (id) => base.lignes.find((l) => l.id === id);
  const vue = { at: iso(jour(90, 10)) };
  const colis = base0('email_track_mondialrelay_40817263');
  const neuves = [
    { id: 'main', data: { ...base0('main').data, vinted_annonce_numeros: fiches, vinted_used_numeros: Object.values(fiches).map((f) => Number(f.numero)), vinted_accounts_hidden: [],
      vrm_meubles: [{ id: 'm1', name: 'Étagère', cols: 4, rows: 3 }, { id: 'm2', name: 'Entrée', cols: 3, rows: 2 }], vrm_slots: cases, vrm_urssaf_declare: declare,
      vrm_configuration: { etat: 'fait', at: vue.at, statut: null, version: 1 }, vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: vue.at }, vrm_parcours: { etat: 'fini', at: vue.at }, vrm_bilan_minute: { vu: vue.at, fin: 'vu' } } },
    ...listes,
    ...[U1, U2].flatMap((uid) => [
      { id: `harvest_${uid}_orders_sold`, data: { capturedAt: lu, nItems: ventes[uid].length, payload: { my_orders: ventes[uid] } } },
      { id: `harvest_${uid}_orders_purchased`, data: { capturedAt: lu, nItems: achats[uid].length, payload: { my_orders: achats[uid].sort((a, b) => (a.date < b.date ? 1 : -1)) } } },
      billet(uid),
    ]),
    boite(U1, [conv(301, 'mme.martin', dit('exemple.msg.offre', 'Vous feriez 50\u00a0€ ?'), true, 1), conv(302, 'm.dupont', dit('exemple.msg.recu', 'Merci, bien reçu !'), false, 26), conv(303, 'acheteur_3', dit('exemple.msg.prends', 'Super, je les prends.'), false, 49)]),
    boite(U2, [conv(401, 'acheteur_2', dit('exemple.msg.dispo', 'Toujours disponible en 42 ?'), true, 3), conv(402, 'acheteur_5', dit('exemple.msg.emballe', 'Colis bien emballé, merci'), false, 52)]),
    { id: 'panel_colis_relais', data: { [txEnCours[0]]: { code: 'K48291', lieu: LIEU_EXEMPLE.join(', ') + ', France', transporteur: 'mondialrelay', at: iso(jour(1, 11)) } } },
    { ...colis, data: { ...colis.data, receivedAt: iso(jour(1, 9)), arriveLe: iso(jour(1, 9)), dateLimite: iso(minuit(-5)) } },
    { id: 'ext_appareil_e0e0e0e0e0e0e0e0', data: { get atMs() { return Date.now() - 20000; }, get ver() { return globalThis.__vrmExtAttendue || ''; }, get code() { return globalThis.__vrmExtAttendue || ''; }, appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, flux: {}, vus: { vinted: { get [U1]() { return Date.now() - 60000; }, get [U2]() { return Date.now() - 60000; } } } } },
    { id: 'presence_e0e0e0e0e0e0e0e0', data: { get atMs() { return Date.now() - 20000; }, get ver() { return globalThis.__vrmExtAttendue || ''; }, appareil: { nav: 'chrome', systeme: 'mac' }, comptes: [{ site: 'vinted', id: U1, nom: LOGIN[U1] }, { site: 'vinted', id: U2, nom: LOGIN[U2] }] } },
    { id: 'panel_comptes_etat', data: { comptes: { [U1]: { etat: 'actif', at: lu }, [U2]: { etat: 'actif', at: lu } } } },
    // Le conseil « déclaration URSSAF » est déjà dit ce jour : il ne tombe pas sur le premier écran du visiteur (Argent le montre).
    { id: 'vrm_robot_conseils', data: { v: 1, rev: 1, ecartes: { urssaf: { f: '', at: now } } } },
    { id: 'vinted_listing_dates', data: misEnLigne },
    { id: 'import_ebay', data: { fini: true, lus: EBAY.length, borne: iso(jour(90, 10)), raisonFin: 'ebay' } }, { id: 'import_ebay_annonces', data: { fini: true, complet: true, lues: surEbay.length, total: surEbay.length } },
    ...favoris, ...details, ...bordereaux, ...suivis, ...recus, ...ebay,
  ].filter((l) => !ligneDUnSiteFerme(l.id)).map((l) => ({ ...l, owner: UID_EXEMPLE, updated_at: lu, created_at: iso(jour(90, 10)) }));
  const refaites = new Set([...neuves.map((l) => l.id), 'email_bord_62000', 'harvest_111_txn_62002', 'harvest_222_txn_62005']);
  // « En ligne » de chaque site, par LA règle de l'écran Annonces.
  const annonces = [...enLigne.map((x) => ({ site: 'vinted', id: String(x.id), etat: 'enligne', vues: x.view_count, favoris: x.favourite_count })), ...surEbay.map((x, i) => ({ site: 'ebay', id: String(910000001 + i), etat: 'enligne', vues: null, favoris: 3 + i }))];
  const publications = { [CLE_VUES_FAVORIS]: { ...vuesFavorisEnLigne(annonces.map((a) => ({ annonces: [a] })), null, { maintenant: now }), owner: UID_EXEMPLE, at: now } };
  publications[CLE_STATS_ACHATS] = { v: 1, owner: UID_EXEMPLE, depuis: depuisPublication(now), L: pubAchats.filter(Boolean).sort((a, b) => b[0] - a[0]), at: now };
  return { publications, lignes: [...neuves, ...base.lignes.filter((l) => !refaites.has(l.id))], comptes: base.comptes };
}
