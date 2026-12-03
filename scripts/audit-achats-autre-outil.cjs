#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-achats-autre-outil — ext. 5.515.0 (`achatsautreoutil`, 3 déc.) : les ACHATS SÛRS lus sur un autre outil Vinted
//
//  EXÉCUTE le vrai tiers-forme.js (monde de la page) dans une fausse page de l'outil (fetch, XMLHttpRequest, WebSocket et
//  l'écran servis par le banc), le vrai tiers-relais.js, le vrai background.js (scripts/_fond-vm.cjs), puis la vraie règle
//  de l'app (src/achatsAutreOutil.js + src/importAchatsCsv.js). Tout est INVENTÉ (dépôt public). Juge :
//   A  éteint par défaut : rien n'est rangé ; les motifs facultatifs portent kops.gg et les deux adresses de l'autre outil ;
//   B  un achat n'est rangé QUE s'il porte un n° de transaction sous un nom explicite ET un montant en EUR, et qu'il se dit
//      achat (rôle, ou page d'achats) : autre devise, devise pas dite, vente, sans n° ⇒ RIEN (comptés, jamais rangés) ;
//   C  les champs utiles arrivent (photo, titre, taille, prix, frais, total, statut, transporteur, n° de suivi, point relais
//      et SON adresse, dates, date limite, code de retrait, compte d'ACHAT) ;
//   D  rien de l'autre personne : ni pseudo ni id du vendeur, ni « adressé à », ni adresse de livraison, ni message — dans les
//      messages de la page, du relais, la base et le stockage ;
//   E  dédoublonnage par n° de transaction (deux réponses, WebSocket compris) ; une ligne déjà en base (autre appareil) est
//      gardée (relire-fusionner-réécrire) ; une LECTURE ratée n'écrit rien ;
//   F  le complément lu à l'écran (« Dépassé », code affiché) ne touche qu'un achat DÉJÀ rangé, sur une rangée qui porte UNE
//      seule de ses identités ; un message forgé (autre devise, champ vendeur) envoyé au fond n'est pas rangé ;
//   G  côté app : l'achat déjà capté par Vinted garde tout (aucun doublon), le nouveau rejoint la liste avec `_autreOutil`,
//      son compte d'achat, son suivi ; deux achats au MÊME titre restent deux ; le reçu = le TOTAL payé seulement ; un lot
//      n'est jamais un prix seul ; lecture ratée ⇒ `null` ;
//   H  aucune requête vers l'outil (fond) ; la page reçoit ses réponses ORIGINALES.
//  `--mutations` : chaque garde réaffaiblie dans une copie ⇒ ROUGE. `--ext dossier` / `--app dossier` : un autre arbre
//  (preuve sur le code d'avant : `git archive origin/main …`).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');

const RACINE = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : null; };
const OWNER = '0a1b2c3d-2222-4333-8444-955566667777';
const LIGNE = `harvest_${OWNER}_achats_tiers_t1`;
const TX1 = '77700011122', TX7 = '77700099988', TXUSD = '77700033344', TXSANS = '77700055566', TXVENTE = '77700066677', TXBASE = '77700088899';
// L'autre personne (jamais stockée) — et des mots qui ne doivent jamais sortir.
const SECRETS = ['vendeur_banc_secret', '99911122', 'Personne Inventée Banc', '1 rue Secrète du Banc', 'message secret du banc', 'acheteur_tiers_banc'];
const achat1 = {
  transaction_id: TX1, item_id: 5550001, title: 'Baskets inventées 42', size_title: '42',
  photo: { url: 'https://images1.vinted.net/t/banc/f800/photo1.jpeg?s=1' },
  price: { amount: '45.00', currency_code: 'EUR' }, service_fee: { amount: '2.95', currency_code: 'EUR' }, shipping_fee: { amount: '3.50', currency_code: 'EUR' },
  total_price: { amount: '51.45', currency_code: 'EUR' },
  status: 'À retirer', created_at: '2026-11-28T10:15:00Z',
  account: { login: 'compte_achat_banc', id: 123456 },
  seller: { login: 'vendeur_banc_secret', id: 99911122 },
  addressed_to: 'Personne Inventée Banc', shipping_address: { name: 'Personne Inventée Banc', street: '1 rue Secrète du Banc', city: 'Nulle-Part' },
  messages: [{ body: 'message secret du banc' }],
  shipment: { carrier: { name: 'Mondial Relay' }, tracking_number: 'MR12345678', pickup_deadline: '2026-12-06T23:59:00+01:00',
    pickup_point: { name: 'Relais Banc Inventé', address: { street: '9 avenue du Banc', zip: '35000', city: 'Bancville' } } },
};
const achat7 = { // camelCase, centimes, lot de deux, pas de total
  transactionId: TX7, itemIds: [5550007, 5550008], itemCount: 2, title: 'Lot inventé deux paires', priceCents: 6000, currency: 'EUR',
  role: 'buyer', status: 'Terminé', trackingNumber: 'CP99887766FR', carrier: 'Colissimo', account_login: 'compte_achat_banc',
  buyer: { login: 'acheteur_tiers_banc', address: '1 rue Secrète du Banc' },
  // Pas de photo d'article : l'avatar du vendeur ne doit JAMAIS la remplacer (branche de l'autre personne).
  seller: { login: 'vendeur_banc_secret', photo: { url: 'https://images1.vinted.net/avatar/vendeur_banc_secret.jpg' } },
};
const CORPS = { data: { purchases: [achat1, achat7,
  { transaction_id: TXUSD, title: 'Achat en dollars', price: { amount: '30.00', currency_code: 'USD' } },
  { transaction_id: TXSANS, title: 'Achat sans devise', price: 30 },
  { transaction_id: TXVENTE, role: 'seller', title: 'Une vente', price: { amount: '20.00', currency_code: 'EUR' } },
  { title: 'Sans identité', price: { amount: '12.00', currency_code: 'EUR' }, tracking_number: 'ZZ00000000' },
] }, meta: { page: 1 } };

function lire(dir, f) { return fs.readFileSync(path.join(dir, f), 'utf8'); }
const attendre = (ms = 20) => new Promise((r) => setTimeout(r, ms));

// La fausse page de l'outil : fetch / XHR / WebSocket de la PAGE servis ici ; un écran (rangées) ; postMessage relevé ; le relais.
function pageOutil(dir, { hote = 'kops.gg', chemin = '/purchases?tab=ready_for_pickup', reponses, rangees = [] }) {
  const posts = [], appelsPage = [], ecoutes = [], envoisRelais = [], rendus = [], sockets = [];
  const repOf = (url) => { const r = reponses(url); const texte = typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
    const o = { ok: true, status: 200, headers: { get: (k) => (String(k).toLowerCase() === 'content-type' ? (r.ct || 'application/json') : null) }, text: async () => texte, json: async () => JSON.parse(texte) };
    o.clone = () => ({ ...o }); return o; };
  class FauxXHR {
    constructor() { this.l = {}; this.status = 0; this.responseType = ''; }
    open(m, u) { this.m = m; this.u = u; }
    send() { appelsPage.push({ url: this.u, xhr: true }); const r = reponses(this.u); this.status = 200; this.responseText = typeof r.body === 'string' ? r.body : JSON.stringify(r.body); this.response = this.responseText; setTimeout(() => (this.l.load || []).forEach((f) => f()), 0); }
    addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); }
  }
  class FauxWS {
    constructor(url) { this.url = url; this.l = {}; sockets.push(this); appelsPage.push({ url, ws: true }); }
    addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); }
    recevoir(data) { for (const f of this.l.message || []) f({ data }); }
  }
  FauxWS.OPEN = 1;
  const doc = { documentElement: {}, querySelectorAll: () => rangees.map((t) => ({ innerText: t })) };
  const loc = new URL(`https://${hote}${chemin}`);
  const win = {
    location: loc, document: doc,
    fetch: async (u) => { appelsPage.push({ url: String(u) }); const r = repOf(String(u)); rendus.push(r); return r; },
    XMLHttpRequest: FauxXHR, WebSocket: FauxWS,
    postMessage: (d, origine) => { posts.push({ d: JSON.parse(JSON.stringify(d)), origine }); for (const f of ecoutes) f({ source: win, data: d }); },
    addEventListener: (t, f) => { if (t === 'message') ecoutes.push(f); },
  };
  win.window = win; win.self = win;
  const ctx = vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, setTimeout, clearTimeout, console: { log() {} } }));
  vm.runInContext(lire(dir, 'tiers-forme.js'), ctx, { filename: 'tiers-forme.js' });
  const iso = { window: win, chrome: { runtime: { id: 'x', lastError: null, sendMessage: (m, cb) => { envoisRelais.push(JSON.parse(JSON.stringify(m))); if (cb) cb({ ok: true }); } } }, JSON, Array, Number, String, Object, console: { log() {} } };
  vm.runInContext(lire(dir, 'tiers-relais.js'), vm.createContext(iso), { filename: 'tiers-relais.js' });
  return { win, posts, appelsPage, envoisRelais, rendus, sockets, FauxWS };
}

async function juger(ext, app) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  if (!fs.existsSync(path.join(ext, 'tiers-forme.js'))) return ['A · tiers-forme.js absent : la lecture d’un autre outil n’existe pas'];
  const man = JSON.parse(lire(ext, 'manifest.json'));
  const motifs = man.optional_host_permissions || [];
  ok(['https://kops.gg/*', 'https://*.kops.gg/*', 'https://dashboard.v-tools.com/*', 'https://custom.v-tools.com/*'].every((m) => motifs.includes(m)), 'A · kops.gg ou les adresses de l’autre outil manquent aux droits FACULTATIFS : ' + JSON.stringify(motifs));
  ok(!(man.host_permissions || []).some((m) => /kops|v-tools/i.test(m)), 'A · droit d’hôte FIXE sur un outil tiers');

  let lectureKO = false;
  const F = faireFond({ src: path.join(ext, 'background.js'), permis: true, permisAccorde: true, lectureKO: (u) => lectureKO && /achats_tiers/.test(u),
    lignes: { [LIGNE]: { type: 'achats_tiers', outil: 't1', v: 1, achats: { ['tx:' + TXBASE]: { cle: 'tx:' + TXBASE, tx: TXBASE, devise: 'EUR', prixC: 1000, titre: 'Rangé par un autre appareil' } } } },
    store: { vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', user_id: OWNER, email: 'banc@vrm.test', expires_at: Date.now() + 864e5 } } });
  const { ctx, j, store, lignes, envoyer } = F;
  ctx.chrome.scripting.registerContentScripts = async () => {};
  ctx.chrome.scripting.getRegisteredContentScripts = async () => [];
  ctx.chrome.scripting.unregisterContentScripts = async () => {};
  const senderOutil = { id: 'x', tab: { id: 41, url: 'https://kops.gg/purchases?tab=ready_for_pickup' }, frameId: 0, url: 'https://kops.gg/purchases?tab=ready_for_pickup' };

  // ── La page ──────────────────────────────────────────────────────────────
  const corpsWs = { purchases: [{ ...achat1, status: 'Terminé', tracking_number: 'MR12345678' }] };
  const P = pageOutil(ext, {
    reponses: (u) => (/stats\.exemple\.net/.test(u) ? { body: { n: 1 } } : { body: CORPS }),
    rangees: [
      'Baskets inventées 42 · Mondial Relay MR12345678 · Dépassé · Code de retrait : AB12CD',
      'Inconnu · ZZ99999999 · Dépassé · Code : QQ77QQ',
      `Deux identités ${TX7} MR12345678 Dépassé Code : RR88RR`,
    ],
  });
  const r1 = await P.win.fetch('https://api.kops.gg/v1/purchases?tab=ready_for_pickup');
  await P.win.fetch('https://stats.exemple.net/collect.json');
  if (P.win.WebSocket !== P.FauxWS) { const ws = new P.win.WebSocket('wss://ws.kops.gg/socket'); ws.recevoir('42' + JSON.stringify(['purchases', corpsWs])); }
  else ok(false, 'E · les trames WebSocket de la page ne sont pas lues');
  await attendre(1700);   // le complément de l'écran part 1,5 s après les achats
  ok(r1 === P.rendus[0] && (await r1.json()).data.purchases[0].transaction_id === TX1, 'H · la page n’a pas reçu sa réponse ORIGINALE');
  ok(P.appelsPage.length === 3, 'H · la page a fait des requêtes en plus des siennes : ' + JSON.stringify(P.appelsPage));
  const relaisAchats = P.envoisRelais.filter((m) => m.action === 'achats');
  ok(relaisAchats.length >= 2, 'B · aucun achat transmis par le relais : ' + JSON.stringify(P.envoisRelais.map((m) => m.action)));

  // A : éteint ⇒ rien.
  for (const m of relaisAchats) { const r = await envoyer(m, senderOutil); ok(r && r.ok === false && r.code === 'eteint', 'A · éteint : un achat a été accepté ' + JSON.stringify(r)); }
  ok(JSON.stringify(Object.keys(lignes[LIGNE].achats)) === JSON.stringify(['tx:' + TXBASE]), 'A · éteint : la ligne a changé');

  // Allumé ; 1re réponse avec une LECTURE ratée ⇒ rien d'écrit.
  store.vrmTiersActif = { on: true, at: Date.now() };
  lectureKO = true;
  const rk = await envoyer(relaisAchats[0], senderOutil);
  ok(rk && rk.ecrit === false && JSON.stringify(Object.keys(lignes[LIGNE].achats)) === JSON.stringify(['tx:' + TXBASE]), 'E · lecture ratée : la ligne a été réécrite ' + JSON.stringify(rk));
  lectureKO = false;
  for (const m of P.envoisRelais.filter((x) => x.action === 'achats')) await envoyer(m, senderOutil);
  const L = lignes[LIGNE] || {};
  const cles = Object.keys(L.achats || {}).sort();
  ok(JSON.stringify(cles) === JSON.stringify(['tx:' + TX1, 'tx:' + TX7, 'tx:' + TXBASE].sort()), 'B/E · achats rangés ≠ attendus : ' + JSON.stringify(cles));
  ok(L.ecartes && L.ecartes['autre-devise'] >= 1 && L.ecartes['devise-inconnue'] >= 1 && L.ecartes.vente >= 1, 'B · les écartés ne sont pas comptés : ' + JSON.stringify(L.ecartes));
  const a1 = (L.achats || {})['tx:' + TX1] || {}, a7 = (L.achats || {})['tx:' + TX7] || {};
  const attendu1 = { tx: TX1, items: [ '5550001' ], titre: 'Baskets inventées 42', tailles: ['42'], photo: 'https://images1.vinted.net/t/banc/f800/photo1.jpeg?s=1', prixC: 4500, totalC: 5145, protectionC: 295, portC: 350, devise: 'EUR',
    transporteur: 'Mondial Relay', suivi: 'MR12345678', point: 'Relais Banc Inventé', adressePoint: '9 avenue du Banc 35000 Bancville', commandee: '2026-11-28T10:15:00.000Z', limite: '2026-12-06T22:59:00.000Z', compte: 'compte_achat_banc', compteId: '123456', codeRetrait: 'AB12CD', depasse: true };
  for (const [k, v] of Object.entries(attendu1)) ok(JSON.stringify(a1[k]) === JSON.stringify(v), `C · achat 1 : ${k} = ${JSON.stringify(a1[k])}, attendu ${JSON.stringify(v)}`);
  ok(/Termin/.test(a1.statut || '') , 'E · le statut le plus avancé (WebSocket « Terminé ») n’a pas gagné : ' + a1.statut);
  ok(a7.prixC === 6000 && a7.nb === 2 && JSON.stringify(a7.items) === JSON.stringify(['5550007', '5550008']) && a7.compte === 'compte_achat_banc' && a7.suivi === 'CP99887766FR' && a7.totalC === undefined, 'C · achat 7 (centimes, lot) mal lu : ' + JSON.stringify(a7));
  ok(!a7.codeRetrait && !a7.depasse, 'F · une rangée à DEUX identités a complété un achat : ' + JSON.stringify(a7));
  ok((L.achats || {})['tx:' + TXBASE] && L.achats['tx:' + TXBASE].titre === 'Rangé par un autre appareil', 'E · l’achat déjà en base (autre appareil) a été perdu');
  const tout = JSON.stringify(lignes) + JSON.stringify(store) + JSON.stringify(P.envoisRelais) + JSON.stringify(P.posts.filter((p) => p.d && p.d.__vrmTiersAchats1));
  const fuites = SECRETS.filter((s) => tout.includes(s));
  ok(fuites.length === 0, 'D · une donnée de l’autre personne est sortie : ' + fuites.join(', '));
  ok(!/ZZ00000000|ZZ99999999|QQ77QQ|RR88RR|Sans identité|Achat en dollars|Achat sans devise|Une vente/.test(JSON.stringify(lignes)), 'B/F · un achat sans identité, en dollars, sans devise, une vente ou un code d’une autre rangée est rangé');

  // F : le relais seul — un message forgé par la page (champ vendeur, autre devise) ne passe pas tel quel.
  const P3 = pageOutil(ext, { reponses: () => ({ body: {} }) });
  P3.win.postMessage({ __vrmTiersAchats1: 1, achats: [{ tx: '77700024680', devise: 'EUR', prixC: 100, vendeur: 'vendeur_banc_secret' }, { tx: '77700024681', devise: 'USD', prixC: 100 }] }, 'https://kops.gg');
  const r3 = JSON.stringify(P3.envoisRelais);
  ok(!/vendeur_banc_secret|USD/.test(r3) && /77700024680/.test(r3), 'F · le relais transmet un champ hors liste blanche ou une autre devise : ' + r3);
  // F : message forgé directement au fond (relais contourné).
  const avant = JSON.stringify(lignes[LIGNE].achats);
  await envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ tx: '77700012345', devise: 'USD', prixC: 100 }, { tx: 'abc', devise: 'EUR', prixC: 100 }, { tx: '77700054321', devise: 'EUR' }], complements: [{ cle: 'tx:77700011111', codeRetrait: 'XX11XX' }] }, senderOutil);
  await envoyer({ from: 'vrm-tiers', action: 'achats', achats: [{ tx: '77700013579', devise: 'EUR', prixC: 100, vendeur: 'vendeur_banc_secret', adresse: '1 rue Secrète du Banc' }] }, senderOutil);
  const apres = lignes[LIGNE].achats;
  ok(!apres['tx:77700012345'] && !apres['tx:77700054321'] && !apres['tx:77700011111'] && !/abc/.test(Object.keys(apres).join()), 'F · un achat forgé (autre devise, sans montant, complément sans achat) a été rangé');
  ok(apres['tx:77700013579'] && !/vendeur_banc_secret|Secrète/.test(JSON.stringify(apres)), 'F · le fond garde un champ hors liste blanche (vendeur, adresse) ou refuse un achat sain : ' + JSON.stringify(apres['tx:77700013579']));
  void avant;
  const f2 = await envoyer(relaisAchats[0], { id: 'x', tab: { id: 9, url: 'https://www.vinted.fr/' }, frameId: 0 });
  ok(f2 && f2.ok === false, 'F · un achat venu d’un onglet hors outil a été accepté');
  ok(!j.ailleurs.some((a) => /kops|v-tools/i.test(a.url)), 'H · le fond a appelé l’outil : ' + JSON.stringify(j.ailleurs));
  const etat = await envoyer({ from: 'vrm-badge', action: 'tiers', quoi: 'etat' }, { id: 'x' });
  ok(etat && etat.achats >= 3 && etat.import === 'pret', 'C · le panneau ne dit pas le nombre d’achats lus : ' + JSON.stringify(etat));

  // ── G : l'app ────────────────────────────────────────────────────────────
  let M;
  try { M = await import(pathToFileURL(path.join(app, 'achatsAutreOutil.js')).href + '?v=' + Math.random()); } catch (e) { ko.push('G · src/achatsAutreOutil.js absent ou illisible : ' + e.message); return ko; }
  const lu = M.achatsDesLignes([{ id: LIGNE, achats: lignes[LIGNE].achats }, { id: 'harvest_123_orders_purchased', achats: { ['tx:' + '77700000001']: { cle: 'tx:77700000001', tx: '77700000001', devise: 'EUR', prixC: 1 } } }]);
  ok(lu && !lu['tx:77700000001'] && lu['tx:' + TX1], 'G · une ligne qui n’est pas une ligne d’achats lus ailleurs est prise : ' + JSON.stringify(Object.keys(lu || {})));
  ok(M.achatsDesLignes(null) === null, 'G · une lecture ratée ne rend pas « pas su » (null)');
  const captes = [{ transaction_id: TX1, title: 'Capté par Vinted', price: { amount: '45.00', currency_code: 'EUR' }, status: 'Commande finalisée', date: '2026-11-28T10:15:00Z', _acc: { vinted_user_id: '4242', login: 'compte_vrm' } }];
  const deuxMemeTitre = { ...lu, 'tx:77700000002': { cle: 'tx:77700000002', tx: '77700000002', devise: 'EUR', prixC: 4500, titre: 'Baskets inventées 42' } };
  const liste = M.avecAchatsAutreOutil(captes, deuxMemeTitre, { exclus: new Set() });
  const de = (tx) => liste.filter((o) => String(o.transaction_id) === tx);
  ok(de(TX1).length === 1 && de(TX1)[0].title === 'Capté par Vinted' && !de(TX1)[0]._autreOutil && de(TX1)[0]._suiviImporte && de(TX1)[0]._suiviImporte.suivi === 'MR12345678', 'G · l’achat capté par Vinted ne garde pas tout (ou en double) : ' + JSON.stringify(de(TX1)));
  const o7 = de(TX7)[0];
  ok(o7 && o7._autreOutil === true && o7._acc && o7._acc.login === 'compte_achat_banc' && o7.lot === true && o7._nbArticles === 2, 'G · l’achat lu ailleurs n’a pas rejoint la liste (pastille, compte, lot) : ' + JSON.stringify(o7));
  ok(de('77700000002').length === 1 && de(TX1).length === 1, 'G · deux achats au même titre ont été confondus');
  ok(M.ventilationAutreOutil(o7) === null, 'G · un achat sans TOTAL payé donne un reçu (le prix seul n’est pas le reçu)');
  const oBase = M.avecAchatsAutreOutil([], { ['tx:' + TX1]: lu['tx:' + TX1] })[0];
  const v1 = M.ventilationAutreOutil(oBase);
  ok(v1 && v1.paye === 5145, 'G · le reçu d’un achat lu ailleurs n’est pas son total payé : ' + JSON.stringify(v1));
  ok(M.avecAchatsAutreOutil(captes, lu, { exclus: new Set([TX7]) }).every((o) => String(o.transaction_id) !== TX7), 'G · un achat masqué / transfert revient par l’autre outil');
  return ko;
}

const MUTATIONS = [
  ['éteint ignoré', 'ext', 'background.js', "  if (!(await tiersActif())) return { ok: false, code: 'eteint' };\n  const achats = achatsTiersCertains", "  const achats = achatsTiersCertains"],
  ['autre devise acceptée', 'ext', 'tiers-forme.js', "    if (devises.some((d) => d && d !== 'EUR')) return { ecarte: 'autre-devise' };\n", ''],
  ['devise pas dite acceptée', 'ext', 'tiers-forme.js', "    if (!devises.length || !devises.every((d) => d === 'EUR')) return { ecarte: 'devise-inconnue' };\n", ''],
  ['vente acceptée', 'ext', 'tiers-forme.js', "    if (RE_VEND.test(role)) return { ecarte: 'vente' };\n", ''],
  ['branches de l’autre personne parcourues', 'ext', 'tiers-forme.js', "  const INTERDIT = /^(?:sellers?|", "  const INTERDIT = /^(?:zzzz|"],
  ['fond sans revérification', 'ext', 'background.js', 'function achatsTiersCertains(recs) { return (Array.isArray(recs) ? recs : []).map(tiersAchatNet).filter(Boolean); }', 'function achatsTiersCertains(recs) { return (Array.isArray(recs) ? recs : []).map((r) => ({ ...r, cle: "tx:" + r.tx })); }'],
  ['relais sans contrôle', 'ext', 'tiers-relais.js', ".slice(0, 100).map(recPropre).filter(Boolean);", ".slice(0, 100);"],
  ['lecture ratée écrit quand même', 'ext', 'background.js', '    if (!Array.isArray(lu)) {', '    if (false) {'],
  ['complément crée un achat', 'ext', 'background.js', '    const rec = o.achats[c.cle];\n    if (!rec) continue;', '    const rec = o.achats[c.cle] || (o.achats[c.cle] = { cle: c.cle });'],
  ['complément sur une rangée à deux identités', 'ext', 'tiers-forme.js', '        if (cles.size !== 1) continue;', '        if (!cles.size) continue;'],
  ['WebSocket pas lu', 'ext', 'tiers-forme.js', '      window.WebSocket = W;', ''],
  ['reçu = prix seul', 'app', 'achatsAutreOutil.js', '  if (!Number.isSafeInteger(o._totalImporteC)) return null;\n', ''],
  ['lecture ratée de l’app = aucun', 'app', 'achatsAutreOutil.js', '  if (!Array.isArray(lignes)) return null;', '  if (!Array.isArray(lignes)) return {};'],
];

(async () => {
  const ext = arg('--ext') || path.join(RACINE, 'vinted-sync-extension');
  const app = arg('--app') || path.join(RACINE, 'src');
  const ko = await juger(ext, app);
  if (ko.length) { console.log('✗ audit-achats-autre-outil'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-achats-autre-outil : éteint ⇒ rien ; rangé seulement avec n° de transaction + EUR + achat dit ; champs utiles lus ; rien de l’autre personne ; dédoublonné (WebSocket compris), base relue avant d’écrire ; complément sur UNE identité ; app : capté garde tout, pastille, reçu = total');
  if (!process.argv.includes('--mutations')) return;
  let rouges = 0;
  for (const [nom, ou, f, a, b] of MUTATIONS) {
    const src = ou === 'ext' ? ext : app;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'autre-outil-mut-'));
    try {
      if (ou === 'ext') fs.cpSync(src, tmp, { recursive: true, filter: (p) => !/\.(png|jpe?g|onnx|wasm|zip)$/i.test(p) });
      else for (const x of ['achatsAutreOutil.js', 'importAchatsCsv.js']) fs.copyFileSync(path.join(src, x), path.join(tmp, x));
      const s = fs.readFileSync(path.join(tmp, f), 'utf8');
      if (!s.includes(a)) { console.log('  ? mutation « ' + nom + ' » : ancre introuvable'); continue; }
      fs.writeFileSync(path.join(tmp, f), s.replace(a, b));
      let k; try { k = await juger(ou === 'ext' ? tmp : ext, ou === 'app' ? tmp : app); } catch (e) { k = ['exception : ' + e.message]; }
      if (k.length) { rouges++; console.log('  ✓ mutation « ' + nom + ' » ⇒ rouge (' + k[0].slice(0, 100) + ')'); }
      else console.log('  ✗ mutation « ' + nom + ' » ⇒ VERT (l’audit ne la voit pas)');
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(rouges === MUTATIONS.length ? `✓ ${rouges}/${MUTATIONS.length} mutations rouges` : `✗ ${rouges}/${MUTATIONS.length} mutations rouges`);
  if (rouges !== MUTATIONS.length) process.exit(1);
})().catch((e) => { console.log('✗ audit-achats-autre-outil : ' + (e && e.stack || e)); process.exit(1); });
