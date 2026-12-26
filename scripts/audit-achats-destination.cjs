require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — 5.714 (19 déc., `achatsdest`) : « ARRIVE À » — LE POINT D'UN ACHAT, LU AVEC SON N° DE SUIVI
//  (node scripts/audit-achats-destination.cjs [--src background.js] [--mutation nom])
//
//  Julien : « sur tous les achats, je veux qu'on puisse voir où ça va aller, la case comme dans Kops » ; « ça doit capter
//  où ça va arriver, comme quand ça capte le numéro de suivi : le point relais et le numéro de suivi, avec toutes les
//  informations » ; « ça me propose des points relais que je n'ai même pas choisis ».
//  MESURÉ (vraie base, lecture seule, 19 déc.) : 66 lignes de suivi d'achats, AUCUNE avec un point (0 %).
//  Ce banc EXÉCUTE le vrai `background.js` (`scripts/_fond-vm.cjs`), le bloc <suivi-regle> du vrai inject.js et la règle
//  de l'app (`src/destinationAchat.js`), sur des réponses INVENTÉES de la forme mesurée (dépôt public), et exige :
//    R. la règle de la page lit, sous le point SEULEMENT : son identifiant, ses horaires, sa sorte (consigne) — jamais un
//       `code` (le code de retrait) pris pour l'identifiant ;
//    A. voie active : un achat PAYÉ pas encore expédié lit l'expédition de SA commande (le point est choisi au paiement) ;
//       un achat expédié range son n° ET son point dans la MÊME ligne, à la même visite ; livré à domicile ⇒ « domicile »
//       sans aucune adresse ; une expédition d'une AUTRE transaction ou d'un autre destinataire ⇒ rien ;
//       un achat arrivé sans point lit l'expédition une fois, sans relire son suivi ;
//    P. voie passive : la page dit « domicile » pour CET achat ⇒ rangé ; pour une vente ⇒ rien ;
//    D. la règle de l'app : l'arrivée lue gagne, le même point complète, un autre point est « changé », domicile sans
//       itinéraire, inconnu ⇒ le seul geste qui sert (et aucun quand l'extension ne peut pas le lire).
//  `--src` : la preuve sur le code d'AVANT (§6.1) ; `--mutation` : réaffaiblir la règle ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const iS = process.argv.indexOf('--src');
const SRC = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const INJ = path.join(path.dirname(SRC), 'inject.js');
const REGLE_APP = iS > 0 ? path.join(path.dirname(SRC), '..', 'src', 'destinationAchat.js') : path.join(__dirname, '..', 'src', 'destinationAchat.js');
let bg = fs.readFileSync(SRC, 'utf8');
let inj = fs.existsSync(INJ) ? fs.readFileSync(INJ, 'utf8') : '';
let app = fs.existsSync(REGLE_APP) ? fs.readFileSync(REGLE_APP, 'utf8') : '';
const MUTATIONS = {
  // le point n'est plus lu avec le détail de la transaction (achat payé pas encore expédié : le code d'avant)
  transaction: ['bg', "        if (!ct.relais && pointALire(derniers.get(tx)) && n < max) {", "        if (false) {"],
  // un achat arrivé n'est plus jamais relu pour son point (le code d'avant)
  arrive: ['bg', "      if (da0.nu && pointALire(da0) && (livre0 || SUIVI_ARRIVE.test(da0.t || '')) && !listeARelire(o, da0)) {", "      if (false) {"],
  // « domicile » n'est plus reconnu
  domicile: ['bg', "  if (!(typeof ex.to_address_id === 'number' && ex.to_address_id > 0)) return false;", "  return false;"],
  // les horaires ne sont plus lus
  horaires: ['both', "  if (src == null) return '';\n  if (typeof src === 'string') return suiviTexteLieu(src, 300);", "  return '';"],
  // le code de retrait serait pris pour l'identifiant du point
  code: ['both', "for (const k of ['point_id', 'pickup_point_id', 'external_id', 'carrier_point_id', 'shop_id', 'id']) {", "for (const k of ['point_id', 'pickup_point_id', 'external_id', 'carrier_point_id', 'shop_id', 'code', 'id']) {"],
  // l'expédition d'une AUTRE transaction donnerait son point (identité)
  identite: ['bg', "      const autreTx = ex.transaction_id != null && String(ex.transaction_id) !== String(tx);", "      const autreTx = false;"],
  // dans l'app, le point PRÉVU gagnerait sur le lieu LU à l'arrivée
  priorite: ['app', "  const base = a || v || o;", "  const base = v || a || o;"],
  // dans l'app, le geste serait proposé même quand l'extension ne sait pas lire le point
  geste: ['app', "  if (ext !== 'ok') return { cle: 'extension', raison: ext === 'retard' ? 'retard' : 'absente' };", ""],
};
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';
if (MUT) {
  const m = MUTATIONS[MUT]; if (!m) { console.log('mutation inconnue : ' + MUT + ' (' + Object.keys(MUTATIONS).join(', ') + ')'); process.exit(2); }
  const appliquer = (t, nom) => { const n = t.split(m[1]).length - 1; if (n !== 1) { console.log(`❌ mutation ${MUT} : ancre trouvée ${n} fois dans ${nom}`); process.exit(1); } return t.replace(m[1], m[2]); };
  if (m[0] === 'bg' || m[0] === 'both') bg = appliquer(bg, 'background.js');
  if (m[0] === 'both') inj = appliquer(inj, 'inject.js');
  if (m[0] === 'app') app = appliquer(app, 'destinationAchat.js');
  console.log(`(mutation « ${MUT} »)`);
}
const BG = path.join(os.tmpdir(), `vrm-achats-dest-${process.pid}.js`);
fs.writeFileSync(BG, bg);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det != null ? ' — ' + String(det).slice(0, 300) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const H = (h) => new Date(T0 - h * 3600000).toISOString();

// La règle de la PAGE (le bloc <suivi-regle> du vrai inject.js).
const RI = (() => {
  try {
    const i = inj.indexOf('// <suivi-regle>'), j = inj.indexOf('// </suivi-regle>');
    if (i < 0 || j < i) return null;
    return vm.runInContext(inj.slice(i, j) + '\n;({ relaisDestination, formeSuivi, allegerSuivi })', vm.createContext({ console }));
  } catch (e) { console.log('inject.js illisible : ' + e.message); return null; }
})();

// ── Données INVENTÉES, de la forme mesurée (aucune vraie personne, aucun vrai commerce) ─────────────
// (26 déc., MESURÉ : rapports de l'Observateur) L'expédition se demande par le n° de TRANSACTION (16/16) ; `order.id` est un AUTRE numéro (0/1500) ;
//   le destinataire est l'id du PROFIL (`user.id`), jamais l'id de session `uid` (0/22 égaux).
const UID = '111', PID = '7000111', TX = '31900000001', TX2 = '31900000002', OID = TX, OID2 = TX2, ORD = '7900000001', ORD2 = '7900000002';
const profil = { type: 'profile', payload: { user: { id: Number(PID), login: 'banc' } } };
const ADRESSE_PERSO = '9 Allée Inventée';
const commande = (tx, status, tus, h = 30) => ({ transaction_id: Number(tx), title: `Achat banc ${tx.slice(-3)}`, status, transaction_user_status: tus, date: H(h), conversation_id: 900000 + Number(tx.slice(-3)) });
const txn = (tx, oid) => ({ type: 'transaction', payload: { transaction: { id: Number(tx), status: 230, order: { id: Number(oid === tx ? ORD + tx.slice(-1) : oid), transaction_id: Number(tx), title: 'banc' }, shipment: { id: Number('55' + tx.slice(-6)), status: 200, status_title: 'banc' } } } });
// L'expédition, forme PLATE mesurée (`panel_formes_suivi.escrow`) ; `point: null` = livraison sans point.
const expedition = ({ nom = 'Tabac du Banc', adresse = '12 Rue du Banc, 35000 Rennes, France', receveur = Number(PID), aDomicile = false, txId } = {}) => ({
  id: 5500000001, code: 0, type: 1, status: 200, sender_id: 222, entry_type: 1, pickup_type: aDomicile ? null : 2, receiver_id: receveur,
  carrier: { icon: 'https://exemple.test/i.png', name: 'Relais Banc', reservation_link: null, drop_off_point_url: null, drop_off_map_available: false },
  to_address_id: aDomicile ? 4400000001 : null, pickup_point_name: aDomicile ? null : nom, shipping_order_id: 6600000001, pickup_point_address: aDomicile ? null : adresse,
  ...(txId ? { transaction_id: Number(txId) } : {}),
});
// La nouvelle adresse de « Détails » : le point dans un OBJET, avec un identifiant, des horaires et une sorte (inventés).
const expeditionObjet = () => ({
  id: 5500000009, type: 'parcel', status: 'in_transit', sender_id: 222, pickup_type: 'pickup_point', receiver_id: Number(PID),
  carrier: { name: 'Relais Banc', icon_url: 'https://exemple.test/i.png' },
  pickup_point: { id: 'FR-12345', name: 'Consigne du Banc', address: '4 Place du Banc, 35000 Rennes', type: 'locker',
    opening_hours: [{ day: 'lun', opens: '09:00', closes: '19:00' }, { day: 'dim', closed: true }] },
});
const trajet = () => ({ code: 0, journey_summary: {
  status: 'in_transit', user_side: 'buyer', actions: [],
  carriers: [{ code: 'BANC', tracking_code: 'BN10000001FR', tracking_url: 'https://suivi.exemple.test/a', is_current: true, priority: 1, logo_url: 'https://exemple.test/l.png', network_party_type: 'last_mile' }],
  current_carrier: { code: 'BANC', tracking_code: 'BN10000001FR', is_current: true, priority: 1, logo_url: 'https://exemple.test/l.png', tracking_url: 'https://suivi.exemple.test/a', network_party_type: 'last_mile' },
  details: [{ status: 'in_transit', message: 'Colis en transit', timestamp: H(6), cell_type: 'event', delivery_information: null, carrier: { code: 'BANC', tracking_code: 'BN10000001FR' } }],
  estimated_detail: null,
} });
const ligne = (lignes, tx) => lignes[`harvest_${UID}_suivi_${tx}`];
const TAB = { tab: { id: 7, url: 'https://www.vinted.fr/transaction/1' }, url: 'https://www.vinted.fr/transaction/1' };
const base = (cmds, txns) => ({ [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: cmds } }, ...Object.fromEntries(txns.map(([t, o]) => [`harvest_${UID}_txn_${t}`, txn(t, o)])) });
const vintedDe = (escrow) => (req) => {
  if (/\/journey_summary$/.test(req.chemin)) return { status: 200, body: trajet() };
  if (/\/escrow_orders\/\d+\/shipment$/.test(req.chemin)) { const oid = /escrow_orders\/(\d+)\//.exec(req.chemin)[1]; const b = escrow(oid); return b ? { status: 200, body: b } : { status: 404, body: {} }; }
  if (/\/transactions\/\d+$/.test(req.chemin)) return { status: 200, body: { transaction: { id: Number(/(\d+)$/.exec(req.chemin)[1]) } } };
  return { status: 404, body: {} };
};

(async () => {
  try {
    console.log('── R. La règle de la page : identifiant, horaires, sorte — sous le point seulement');
    await essaie('R', async () => {
      dit(!!RI, 'le bloc <suivi-regle> d’inject.js se charge');
      const r = RI.relaisDestination(expeditionObjet());
      dit(!!r && r.nom === 'Consigne du Banc' && r.cp === '35000' && r.ville === 'Rennes', 'le point de l’objet `pickup_point` (nom, code postal, ville)', JSON.stringify(r));
      dit(!!r && r.pointId === 'FR-12345', 'son IDENTIFIANT chez le transporteur', r && r.pointId);
      dit(!!r && r.horaires === 'lun 09:00–19:00 · dim fermé', 'ses HORAIRES mis bout à bout', r && r.horaires);
      dit(!!r && r.sorte === 'consigne', 'sa SORTE dite par une clé (`type: locker`) ⇒ consigne', r && r.sorte);
      const rc = RI.relaisDestination({ pickup_point: { name: 'Relais Banc', address: '3 avenue des Tilleuls, 35000 Rennes', code: 'C48291' } });
      dit(!!rc && !rc.pointId && !JSON.stringify(rc).includes('C48291'), 'un `code` sous le point (le CODE DE RETRAIT) n’est jamais pris pour l’identifiant', JSON.stringify(rc));
      const rp = RI.relaisDestination({ ...expedition(), pickup_point_id: 'PT-777' });
      dit(!!rp && rp.pointId === 'PT-777', 'forme plate : `pickup_point_id` lu', JSON.stringify(rp));
      dit(!!rp && !rp.sorte, 'sans clé ni nom qui la dise : aucune sorte devinée (le nombre `pickup_type` n’est pas interprété)', rp && rp.sorte);
    });

    console.log('\n── A. Voie active : le point lu AVEC le n° de suivi, dès le paiement, par identité');
    await essaie('A1', async () => {
      const lignes = base([commande(TX, 'Paiement validé', 'waiting')], [[TX, OID]]);
      const f = faireFond({ src: BG, lignes, vinted: vintedDe((oid) => (oid === OID ? expeditionObjet() : null)) });
      await f.ctx.capterSuivisAchats(UID);
      const d = ligne(lignes, TX);
      dit(f.j.vinted.some((v) => new RegExp(`/escrow_orders/${OID}/shipment$`).test(v.chemin)), 'payé, pas encore expédié : l’expédition de SA commande est lue', f.j.vinted.map((v) => v.chemin).join(' '));
      dit(!!d && d.relaisNom === 'Consigne du Banc' && d.relaisPointId === 'FR-12345' && d.relaisSorte === 'consigne' && /lun 09:00/.test(d.relaisHoraires || '') && d.livraison === 'point',
        'rangé dès le paiement : nom, identifiant, sorte, horaires, « point »', d && JSON.stringify([d.relaisNom, d.relaisPointId, d.relaisSorte, d.relaisHoraires, d.livraison]));
      dit(f.j.maxEnVol <= 1 && f.j.vinted.every((v) => !v.methode || v.methode === 'GET'), 'une lecture à la fois, GET seulement', f.j.maxEnVol);
    });
    await essaie('A2', async () => {
      const lignes = base([commande(TX, 'Colis expédié', 'waiting')], [[TX, OID]]);
      const f = faireFond({ src: BG, lignes, vinted: vintedDe((oid) => (oid === OID ? expedition() : null)) });
      await f.ctx.capterSuivisAchats(UID);
      const d = ligne(lignes, TX);
      dit(!!d && d.suivi === 'BN10000001FR' && d.relaisNom === 'Tabac du Banc' && d.relaisRue === '12 Rue du Banc' && d.relaisCp === '35000',
        'expédié : le n° de suivi ET le point dans la MÊME ligne, à la même visite', d && JSON.stringify([d.suivi, d.relaisNom, d.relaisRue, d.relaisCp]));
    });
    await essaie('A3', async () => {
      const lignes = base([commande(TX, 'Colis expédié', 'waiting')], [[TX, OID]]);
      const f = faireFond({ src: BG, lignes, vinted: vintedDe((oid) => (oid === OID ? expedition({ aDomicile: true }) : null)) });
      await f.ctx.capterSuivisAchats(UID);
      const d = ligne(lignes, TX);
      dit(!!d && d.livraison === 'domicile' && !d.relaisNom && !d.relaisRue, 'livré à domicile : « domicile », aucun point', d && JSON.stringify([d.livraison, d.relaisNom]));
      dit(!!d && !JSON.stringify(d).includes('4400000001') && !JSON.stringify(d).includes(ADRESSE_PERSO), 'aucune adresse ni identifiant d’adresse rangé', d && JSON.stringify(d).slice(0, 200));
    });
    await essaie('A4', async () => {
      const lignes = base([commande(TX, 'Colis expédié', 'waiting'), commande(TX2, 'Colis expédié', 'waiting')], [[TX, OID], [TX2, OID2]]);
      const f = faireFond({ src: BG, lignes, vinted: vintedDe((oid) => (oid === OID ? expedition({ txId: TX2 }) : oid === OID2 ? expedition({ receveur: 999, nom: 'Tabac Acheteur' }) : null)) });
      await f.ctx.capterSuivisAchats(UID);
      const a = ligne(lignes, TX), b = ligne(lignes, TX2);
      dit(!(a && a.relaisNom), 'une expédition qui dit une AUTRE transaction ne donne pas son point', a && a.relaisNom);
      dit(!(b && b.relaisNom), 'un autre DESTINATAIRE (le point d’un acheteur) n’est jamais rangé sur un achat', b && b.relaisNom);
    });
    await essaie('A5', async () => {
      const lignes = base([commande(TX, "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", 'needs_action')], [[TX, OID]]);
      lignes[`harvest_${UID}_suivi_${TX}`] = { v: 1, tx: TX, source: 'journey', capturedAt: H(2), etapes: [{ t: 'Colis disponible au point relais', at: H(3), code: 'at_pickup' }], dernier: { t: 'Colis disponible au point relais', at: H(3), code: 'at_pickup' }, transporteur: 'Relais Banc', suivi: 'BN10000001FR', suivisLusAt: H(2), forme: {} };
      const f = faireFond({ src: BG, lignes, vinted: vintedDe((oid) => (oid === OID ? expedition() : null)) });
      await f.ctx.capterSuivisAchats(UID);
      const d = ligne(lignes, TX);
      dit(!!d && d.relaisNom === 'Tabac du Banc' && d.suivi === 'BN10000001FR', 'arrivé, son point jamais lu : lu une fois, le n° gardé', d && JSON.stringify([d.relaisNom, d.suivi]));
      dit(!f.j.vinted.some((v) => /journey_summary/.test(v.chemin)), 'sans relire son suivi (une lecture, pas deux)', f.j.vinted.map((v) => v.chemin).join(' '));
    });

    console.log('\n── P. Voie passive : la page dit « domicile » pour CET achat');
    await essaie('P', async () => {
      const lignes = base([commande(TX, 'Colis expédié', 'waiting')], [[TX, OID]]);
      const f = faireFond({ src: BG, lignes });
      const j = expedition({ aDomicile: true });
      const m = { from: 'cancale-content', domain: 'www.vinted.fr', kind: 'suivi', quoi: 'escrow', id: OID, forme: RI.formeSuivi(j), allege: RI.allegerSuivi(j), receveur: PID, transp: 'Relais Banc', domicile: true };
      await f.envoyer(m, TAB); await pause(300);
      const d = ligne(lignes, TX);
      dit(!!d && d.livraison === 'domicile', 'achat de CE compte : « domicile » rangé', d && d.livraison);
      const l2 = base([commande(TX, 'Colis expédié', 'waiting')], [[TX, OID]]);
      const f2 = faireFond({ src: BG, lignes: l2 });
      await f2.envoyer({ ...m, receveur: '999' }, TAB); await pause(300);
      dit(!ligne(l2, TX), 'une vente (autre destinataire) : rien', JSON.stringify(ligne(l2, TX)));
      const injOk = /msg\.domicile = true/.test(inj);
      dit(injOk, 'la page (inject.js) dit « domicile » — un oui, jamais l’adresse');
    });

    console.log('\n── D. La règle de l’app (src/destinationAchat.js)');
    await essaie('D', async () => {
      if (!app) { dit(false, 'src/destinationAchat.js existe'); return; }
      const fichier = path.join(os.tmpdir(), `vrm-destination-${process.pid}.mjs`);
      fs.writeFileSync(fichier, app);
      const R = await import('file://' + fichier);
      const prevu = { nom: 'Tabac du Banc', rue: '12 Rue du Banc', cp: '35000', ville: 'Rennes', pointId: 'PT-1', horaires: 'lun 09:00–19:00', sorte: '', livraison: 'point', transporteur: 'Relais Banc' };
      const d1 = R.destinationAchat({ prevu });
      dit(d1.connu && d1.nom === 'Tabac du Banc' && d1.adresse === '12 Rue du Banc, 35000 Rennes' && d1.sorte === 'relais' && d1.pointId === 'PT-1' && d1.source === 'vinted', 'en route : le point de SA commande, adresse entière', JSON.stringify(d1));
      const d2 = R.destinationAchat({ prevu, arrive: { nom: 'TABAC DU BANC', adresse: '12 RUE DU BANC, 35000 RENNES', code: 'K7Q2', qr: 'https://qr.exemple.test/a', limite: '2026-12-24', transporteur: 'Relais Banc' } });
      dit(d2.source === 'email' && d2.code === 'K7Q2' && d2.limite === '2026-12-24' && d2.pointId === 'PT-1' && d2.horaires === 'lun 09:00–19:00' && !d2.change, 'arrivé : le lieu LU gagne, le MÊME point complète (identifiant, horaires), code et date limite', JSON.stringify(d2));
      const d3 = R.destinationAchat({ prevu, arrive: { nom: 'Autre Tabac', adresse: '3 Rue Autre, 29200 Brest' } });
      dit(d3.nom === 'Autre Tabac' && d3.change && !d3.pointId && !d3.horaires, 'un AUTRE point lu à l’arrivée : il gagne, dit « changé », ne prend rien de l’ancien', JSON.stringify(d3));
      const d4 = R.destinationAchat({ prevu: { livraison: 'domicile', transporteur: 'Relais Banc' } });
      dit(d4.connu && d4.sorte === 'domicile' && !d4.adresse && R.itineraireDestination(d4) === '', 'domicile : connu, aucune adresse, aucun itinéraire', JSON.stringify(d4));
      dit(R.destinationAchat({}).connu === false && R.destinationAchat({ prevu: { nom: '' } }).connu === false, 'rien de lu ⇒ « pas encore connu » (jamais un point deviné)');
      dit(R.destinationAchat({ prevu: { nom: 'Consigne Vinted Go Banc' } }).sorte === 'consigne', 'le NOM dit la consigne');
      dit(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/.test(R.itineraireDestination(d1)) && /^https:\/\/maps\.apple\.com\/\?daddr=/.test(R.itineraireDestination(d1, { apple: true })), 'Itinéraire : Google Maps, Plans sur Apple');
      dit(R.gesteDestination({ site: 'vinted', ext: 'ok', lien: 'https://www.vinted.fr/inbox/1' }).cle === 'vinted', 'extension à jour : ouvrir SA commande sur vinted.fr');
      dit(R.gesteDestination({ site: 'vinted', ext: 'retard', lien: 'https://www.vinted.fr/inbox/1' }).cle === 'extension', 'extension en retard : la mettre à jour (aucune page ne servirait)');
      dit(R.gesteDestination({ site: 'leboncoin', ext: 'ok' }).cle === 'aucun' && R.gesteDestination({ site: 'outil', ext: 'ok' }).cle === 'aucun', 'un autre site, un outil : AUCUN geste (l’extension ne peut pas le lire)');
      try { fs.unlinkSync(fichier); } catch (_) { /* rien */ }
      // ── W : l'app LIT les nouveaux scalaires et rend la case dans la fiche de suivi d'un achat (commentaires retirés) ──
      const racine = path.join(path.dirname(REGLE_APP), '..');
      const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
      const lireSrc = (f) => { try { return sansCom(fs.readFileSync(path.join(racine, f), 'utf8')); } catch (_) { return ''; } };
      const compta = lireSrc('src/ecrans/Comptabilite.jsx');
      const fen = lireSrc('src/natif/ecrans/AchatsSuivi.jsx');
      dit(['ri:meta->>relaisPointId', 'rh:meta->>relaisHoraires', 'rs:meta->>relaisSorte', 'lv:meta->>livraison'].every((k) => compta.includes(k)), "W1 l'app lit l'identifiant, les horaires, la sorte et la livraison en scalaires (meta->>), jamais select=data");
      dit(/destination:\s*\(\(\)\s*=>\s*\{\s*try\s*\{[\s\S]{0,1500}?destinationAchat\(\{\s*prevu:\s*pr,\s*arrive:\s*ar,\s*outil:\s*ou/.test(compta) && /extSait\('achatsdest'\)/.test(compta) && /gesteDest:\s*gesteDestination\(\{\s*site:/.test(compta), "W2 chaque ligne d'achat porte SA destination (règle par identité) et le geste, selon l'extension (achatsdest)");
      // (19 déc. soir, mis à jour : Julien a refusé l'itinéraire — « pas un lien vers l'itinéraire » ; la garde vit dans audit-point-verifie I1.)
      dit(/<ArriveA\s+d=\{[^}]*l\.destination/.test(fen) && !/itineraireDestination\(/.test(fen), 'W3 la fiche « Suivi du colis » rend la case « Arrive à », sans itinéraire');
    });
  } finally {
    try { fs.unlinkSync(BG); } catch (_) { /* rien */ }
    console.log(`\n${ko ? '❌' : '✅'} audit-achats-destination : ${ok} vert(s), ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
