require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris) pour ce banc
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — 5.411 (21 nov.) : LE POINT RELAIS OÙ VA ARRIVER UN ACHAT
//  (node scripts/audit-relais-dest.cjs [--src background.js] [--mutation nom])
//
//  Julien : « l'extension peut essayer de capter le nom des points relais dans lesquels les colis vont arriver
//  pour pouvoir prévoir ». MESURÉ (lecture seule, 21 nov.) : aucune des 49 lignes de suivi n'avait de point ; le
//  suivi (`journey_summary`) n'en porte pas ; l'expédition d'une commande (`escrow_orders/{id}/shipment`) porte
//  `pickup_point_name`, `pickup_point_address`, `carrier.name`, `receiver_id` (forme PLATE) et était jetée.
//  Ce banc EXÉCUTE le vrai `background.js` (`scripts/_fond-vm.cjs`) et le bloc `<suivi-regle>` du vrai inject.js
//  sur des réponses de CETTE forme (valeurs inventées — dépôt public) et exige :
//    R. la règle lit la forme plate (nom, rue, code postal, ville ; « , France » en fin) ; un nom exigé ;
//       la période `estimated_detail.time_period` est lue ; deux points ⇒ rien ;
//    P. voie passive : la page d'une commande ⇒ la ligne `harvest_{uid}_suivi_{tx}` reçoit le point, même sans
//       étape ; la transaction est trouvée par IDENTITÉ (`transaction.order.id`), jamais deux ; un destinataire
//       qui n'est pas ce compte (une vente) ⇒ rien ; pas de point ⇒ rien ;
//    A. voie active : un achat en route sans point lit l'expédition de SA commande (id de commande lu, jamais
//       deviné), dans les mêmes bornes (une requête à la fois, ≤ 3 par visite) ; la période est rangée ;
//       une lecture de la base ratée n'écrit rien.
//  `--src` : la preuve sur le code d'AVANT (§6.1) ; `--mutation` : réaffaiblir la règle ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const iS = process.argv.indexOf('--src');
const SRC = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const INJ = path.join(path.dirname(SRC), 'inject.js');
let bg = fs.readFileSync(SRC, 'utf8');
const MUTATIONS = {
  // la forme plate n'est plus lue (le code d'avant)
  plate: ["    if (!interdit && typeof v.pickup_point_name === 'string') {", "    if (false) {"],
  // le destinataire n'est plus vérifié (une VENTE donnerait le point de l'acheteur)
  destinataire: ["  if (rc && membre && rc !== String(membre)) { noterDiag('suivi_relais_pas_le_destinataire'); return null; }", "  if (false) { return null; }"],
  // deux transactions pour la même commande : la première est prise
  identite: ["    return txs.length === 1 && achats && achats.has(txs[0]) ? txs[0] : '';", "    return txs.length >= 1 && achats && achats.has(txs[0]) ? txs[0] : '';"],
  // un point lu sans étape n'ouvre plus la ligne (le code d'avant)
  sansEtape: ["    const relaisNeuf = (!!rel || contrat.domicile === true) && (!r0 || lieuChange);", "    const relaisNeuf = false;"],
  // la voie active ne lit plus l'expédition
  actif: ["const oid = commandeDeTx(tx), membre", "const oid = '', membre"],
  // 5.806 : le destinataire comparé à l'id de session (le code d'avant : plus aucun point)
  session: ["  if (v) { if (_membres.size > 100) _membres.clear(); _membres.set(k, String(v)); return String(v); }", "  if (v) return k;"],
  // 5.645 : l'adresse apprise n'est plus retenue (le code d'avant : l'ancienne adresse, point toujours null)
  appris: ["    if (quoi === 'escrow' && (relaisPage || nettoyerRelaisSuivi(msg.relais))) await apprendreModeleExpedition(msg.modele);", "    if (false) {}"],
  // 5.645 : la lecture active n'utilise plus l'adresse apprise
  apprise: ["    const apprise = await adresseExpeditionApprise(acc, oid);", "    const apprise = '';"],
  // 5.645 : n'importe quelle adresse serait apprise (même hors de l'expédition)
  nimporte: ["!/\\/escrow[_-]orders\\/\\{id\\}\\/shipment\\/?$/.test(chemin)) return null;", "false) return null;"],
};
const iM = process.argv.indexOf('--mutation');
const MUT = iM > 0 ? process.argv[iM + 1] : '';
if (MUT) {
  const m = MUTATIONS[MUT]; if (!m) { console.log('mutation inconnue : ' + MUT + ' (' + Object.keys(MUTATIONS).join(', ') + ')'); process.exit(2); }
  const n = bg.split(m[0]).length - 1; if (n !== 1) { console.log(`❌ mutation ${MUT} : ancre trouvée ${n} fois`); process.exit(1); }
  bg = bg.replace(m[0], m[1]); console.log(`(mutation « ${MUT} »)`);
}
const BG = path.join(os.tmpdir(), `vrm-relais-dest-${process.pid}.js`);
fs.writeFileSync(BG, bg);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det != null ? ' — ' + String(det).slice(0, 300) : ''}`); } };
const essaie = async (quoi, fn) => { try { return await fn(); } catch (e) { ko++; console.log(`  ❌ ${quoi} — a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); return null; } };
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const T0 = Date.now();
const H = (h) => new Date(T0 - h * 3600000).toISOString();

// La règle de la PAGE (le bloc <suivi-regle> du vrai inject.js), pour fabriquer le message comme la page le fait.
const RI = (() => {
  try {
    const t = fs.readFileSync(INJ, 'utf8'); const i = t.indexOf('// <suivi-regle>'), j = t.indexOf('// </suivi-regle>');
    if (i < 0 || j < i) return null;
    const noms = ['allegerSuivi', 'relaisDestination', 'periodeEstimeeSuivi', 'formeSuivi'].filter((n) => new RegExp('function ' + n + '\\(').test(t.slice(i, j)));
    return vm.runInContext(t.slice(i, j) + `\n;({ ${noms.join(', ')} })`, vm.createContext({ console }));
  } catch (e) { console.log('inject.js illisible : ' + e.message); return null; }
})();

// ── Données INVENTÉES, de la forme mesurée ─────────────────────────────────
// (26 déc., MESURÉ : rapports de l'Observateur) L'expédition se demande par le n° de TRANSACTION (16/16) ; `order.id` est un AUTRE numéro (0/1500) ;
//   le destinataire est l'id du PROFIL (`user.id`), jamais l'id de session `uid` (0/22 égaux).
const UID = '111', PID = '7000111', TX = '31800000001', TX2 = '31800000002', OID = TX, OID2 = TX2, ORD = '7700000001', ORD2 = '7700000002';
const profil = { type: 'profile', payload: { user: { id: Number(PID), login: 'banc' } } };
const commande = (tx, status, tus, h = 30) => ({ transaction_id: Number(tx), title: `Achat banc ${tx.slice(-3)}`, status, transaction_user_status: tus, date: H(h), conversation_id: 900000 + Number(tx.slice(-3)) });
const txn = (tx, oid) => ({ type: 'transaction', payload: { transaction: { id: Number(tx), status: 230, order: { id: Number(oid === tx ? ORD + tx.slice(-1) : oid), transaction_id: Number(tx), title: 'banc' }, shipment: { id: Number('55' + tx.slice(-6)), status: 200, status_title: 'banc' } } } });
// L'expédition d'une commande, forme PLATE mesurée dans `panel_formes_suivi.escrow` (valeurs inventées).
const expedition = ({ nom = 'Tabac du Banc', adresse = '12 Rue du Banc, 35000 Rennes, France', receveur = Number(PID), transp = 'Relais Banc' } = {}) => ({
  id: 5500000001, code: 0, type: 1, status: 200, sender_id: 222, entry_type: 1, pickup_type: 2, receiver_id: receveur,
  carrier: { icon: 'https://exemple.test/i.png', name: transp, reservation_link: null, drop_off_point_url: null, drop_off_map_available: false },
  to_address_id: null, pickup_point_name: nom, shipping_order_id: 6600000001, pickup_point_address: adresse,
});
// 5.645 (13 déc.) La NOUVELLE adresse de « Détails » (`api.vinted.fr/escrow-order-fulfilment/app/v1/escrow_orders/{id}/shipment`),
//    forme MESURÉE (noms et types, `harvest_*_seen_urls`) : le point dans un OBJET `pickup_point {name, address}` ; l'adresse
//    écrite comme sur sa capture (« RUE, CP, VILLE », virgule après le code postal). Valeurs inventées.
const expeditionNouvelle = ({ receveur = Number(PID) } = {}) => ({
  id: 5500000009, type: 'parcel', status: 'in_transit', ship_by: H(-48), flow_type: 'standard', sender_id: 222, pickup_type: 'pickup_point', receiver_id: receveur,
  carrier: { name: 'Relais Banc', icon_url: 'https://exemple.test/i.png', reservation_link: null },
  pickup_point: { name: 'CASIER 24/7 DU BANC', address: 'LE BANC, 35350, SAINT BANC DES ONDES' },
  shipping_order_id: 6600000009, delivery_period: { from_days: 2, to_days: 4 },
});
const NOUV = (oid) => `https://api.vinted.fr/escrow-order-fulfilment/app/v1/escrow_orders/${oid}/shipment`;
// Les adresses reconnues par la page (le vrai `RE_SUIVI` d'inject.js).
const RE_SUIVI = (() => { try { const t = fs.readFileSync(INJ, 'utf8'); const i = t.indexOf('const RE_SUIVI = ['); const j = t.indexOf('];', i); return i < 0 ? null : vm.runInNewContext('(' + t.slice(i + 'const RE_SUIVI = '.length, j + 1) + ')'); } catch (_) { return null; } })();
const quoiDe = (url) => { const p = new URL(url).pathname; for (const [re, q] of RE_SUIVI || []) { const m = re.exec(p); if (m) return q + ':' + m[1]; } return ''; };
// Le suivi (`journey_summary`), forme mesurée (valeurs inventées) : étapes, transporteurs, `estimated_detail`.
const trajet = (periode = '24 – 26 nov.') => ({ code: 0, journey_summary: {
  status: 'in_transit', user_side: 'buyer', actions: [],
  carriers: [{ code: 'BANC', tracking_code: 'BN10000001FR', tracking_url: 'https://suivi.exemple.test/a', is_current: true, priority: 1, logo_url: 'https://exemple.test/l.png', network_party_type: 'last_mile' }],
  current_carrier: { code: 'BANC', tracking_code: 'BN10000001FR', is_current: true, priority: 1, logo_url: 'https://exemple.test/l.png', tracking_url: 'https://suivi.exemple.test/a', network_party_type: 'last_mile' },
  details: [{ status: 'in_transit', message: 'Colis en transit', timestamp: H(6), cell_type: 'event', delivery_information: null, carrier: { code: 'BANC', tracking_code: 'BN10000001FR' } },
    { status: 'picked_up', message: 'Colis pris en charge', timestamp: H(20), cell_type: 'event', delivery_information: null, carrier: { code: 'BANC', tracking_code: 'BN10000001FR' } }],
  estimated_detail: periode ? { status: 'estimated', message: null, time_period: periode } : null,
} });
const ligne = (lignes, tx) => lignes[`harvest_${UID}_suivi_${tx}`];
const TAB = { tab: { id: 7, url: 'https://www.vinted.fr/transaction/1' }, url: 'https://www.vinted.fr/transaction/1' };
const msgEscrow = (oid, j) => {
  const m = { from: 'cancale-content', domain: 'www.vinted.fr', kind: 'suivi', quoi: 'escrow', id: oid, forme: RI.formeSuivi(j), allege: RI.allegerSuivi(j) };
  const rl = RI.relaisDestination(j); if (rl) m.relais = rl;
  if (j.receiver_id != null) m.receveur = String(j.receiver_id);
  if (j.carrier && j.carrier.name) m.transp = j.carrier.name;
  return m;
};

(async () => {
  try {
    console.log('── R. La règle lit la forme PLATE de l’expédition (inject.js, la page)');
    await essaie('R', async () => {
      dit(!!RI && typeof RI.relaisDestination === 'function', 'le bloc <suivi-regle> d’inject.js se charge');
      const r = RI.relaisDestination(expedition());
      dit(!!r && r.nom === 'Tabac du Banc' && r.rue === '12 Rue du Banc' && r.cp === '35000' && r.ville === 'Rennes', 'nom, rue, code postal, ville lus (« , France » retiré)', JSON.stringify(r));
      dit(RI.relaisDestination({ ...expedition(), pickup_point_name: null }) === null, 'sans nom de point ⇒ rien (pas su)');
      dit(RI.relaisDestination({ a: expedition(), b: expedition({ nom: 'Autre Tabac', adresse: '3 Rue Autre, 29200 Brest' }) }) === null, 'deux points différents ⇒ rien (on ne choisit pas)');
      dit(RI.relaisDestination({ sender: expedition() }) === null, 'un point sous l’EXPÉDITEUR ⇒ rien');
      dit(typeof RI.periodeEstimeeSuivi === 'function' && RI.periodeEstimeeSuivi(trajet()) === '24 – 26 nov.', 'la période d’arrivée `estimated_detail.time_period` est lue', RI.periodeEstimeeSuivi && RI.periodeEstimeeSuivi(trajet()));
      dit(typeof RI.periodeEstimeeSuivi === 'function' && RI.periodeEstimeeSuivi(trajet(null)) === null, 'sans période ⇒ rien');
    });

    console.log('\n── N. 5.645 : la NOUVELLE adresse de « Détails » (Vinted a changé) est suivie seule');
    await essaie('N', async () => {
      dit(!!RE_SUIVI, 'les adresses de la page (`RE_SUIVI` d’inject.js) se chargent');
      dit(quoiDe(NOUV(OID)) === 'escrow:' + OID, 'nouvelle adresse (api.vinted.fr/escrow-order-fulfilment/app/v1) reconnue', quoiDe(NOUV(OID)));
      dit(quoiDe(`https://api.vinted.fr/escrow-order-fulfilment/app/v1/escrow_orders/${OID}/shipment_journey`) === 'escrow:' + OID, '`shipment_journey` reconnue');
      dit(quoiDe(`https://www.vinted.fr/api/v2/escrow_orders/${OID}/shipment`) === 'escrow:' + OID, 'l’ancienne adresse toujours reconnue');
      dit(quoiDe(`https://api.vinted.fr/un-autre/app/v9/escrow-orders/${OID}/shipment`) === 'escrow:' + OID, 'une adresse FUTURE (autre préfixe, autre version) reconnue par sa fin');
      dit(quoiDe(`https://core.vinted.fr/api/v2/transactions/${TX}/shipment/journey_summary`) === 'journey:' + TX, 'le suivi reconnu sur l’hôte core');
      dit(quoiDe(`https://www.vinted.fr/api/v2/shipments/${OID}/label_url`) === '' && quoiDe(`https://api.vinted.fr/escrow-order-fulfilment/app/v1/escrow_orders/${OID}/shipment/carrier_disruptions`) === '', 'les autres adresses ne sont pas prises pour une expédition');
      const r = RI.relaisDestination(expeditionNouvelle());
      dit(!!r && r.nom === 'CASIER 24/7 DU BANC' && r.cp === '35350' && r.ville === 'SAINT BANC DES ONDES', 'point lu dans l’objet `pickup_point` (nom, code postal, ville)', JSON.stringify(r));
    });
    await essaie('N2', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } }, [`harvest_${UID}_txn_${TX}`]: txn(TX, OID) };
      const f = faireFond({ src: BG, lignes });
      const m = msgEscrow(OID, expeditionNouvelle()); m.modele = { hote: 'api.vinted.fr', chemin: '/escrow-order-fulfilment/app/v1/escrow_orders/{id}/shipment' };
      await f.envoyer(m, TAB);
      await pause(300);
      const d = ligne(lignes, TX);
      dit(!!d && d.relaisNom === 'CASIER 24/7 DU BANC' && d.relaisCp === '35350', 'voie passive : le point de la nouvelle forme est rangé sur SON achat', d && JSON.stringify([d.relaisNom, d.relaisCp, d.relaisVille]));
      const mo = f.store.vrmModeleExpedition;
      dit(!!mo && mo.sous === 'api' && mo.chemin === '/escrow-order-fulfilment/app/v1/escrow_orders/{id}/shipment', 'l’adresse qui a donné un point est APPRISE', JSON.stringify(mo));
      dit(f.j.vinted.length === 0, 'voie passive : aucune requête', f.j.vinted.length);
      const f2 = faireFond({ src: BG, lignes: { [`harvest_${UID}_orders_purchased`]: lignes[`harvest_${UID}_orders_purchased`], [`harvest_${UID}_txn_${TX}`]: txn(TX, OID) } });
      const m2 = msgEscrow(OID, expeditionNouvelle()); m2.modele = { hote: 'evil.example.test', chemin: '/escrow_orders/{id}/shipment' };
      await f2.envoyer(m2, TAB); const m3 = msgEscrow(OID, expeditionNouvelle()); m3.modele = { hote: 'api.vinted.fr', chemin: '/api/v2/users/{id}' };
      await f2.envoyer(m3, TAB); await pause(300);
      dit(!f2.store.vrmModeleExpedition, 'un hôte qui n’est pas vinted, ou une adresse qui n’est pas une expédition, n’est jamais apprise', JSON.stringify(f2.store.vrmModeleExpedition));
    });
    await essaie('N3', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } }, [`harvest_${UID}_txn_${TX}`]: txn(TX, OID) };
      const vinted = (req) => {
        if (/\/journey_summary$/.test(req.chemin)) return { status: 200, body: trajet() };
        if (req.hote === 'api.vinted.fr' && req.chemin === `/escrow-order-fulfilment/app/v1/escrow_orders/${OID}/shipment`) return { status: 200, body: expeditionNouvelle() };
        if (new RegExp(`/escrow_orders/${OID}/shipment$`).test(req.chemin)) return { status: 200, body: { ...expedition(), pickup_point_name: null, pickup_point_address: null } };
        if (/\/transactions\/\d+$/.test(req.chemin)) return { status: 200, body: { transaction: { id: Number(TX) } } };
        return { status: 404, body: {} };
      };
      const f = faireFond({ src: BG, lignes, vinted, store: { vrmModeleExpedition: { sous: 'api', chemin: '/escrow-order-fulfilment/app/v1/escrow_orders/{id}/shipment', at: Date.now() } } });
      await f.ctx.capterSuivisAchats(UID);
      const d = ligne(lignes, TX);
      const lus = f.j.vinted.map((v) => v.hote + v.chemin);
      dit(lus.some((c) => c === `api.vinted.fr/escrow-order-fulfilment/app/v1/escrow_orders/${OID}/shipment`), 'voie active : l’expédition est lue par l’adresse APPRISE, sur l’hôte de Vinted', lus.join(' '));
      dit(!lus.some((c) => /\/api\/v2\/escrow_orders\//.test(c)), 'et pas par l’ancienne (point toujours vide)', lus.join(' '));
      dit(!!d && d.relaisNom === 'CASIER 24/7 DU BANC', 'le point est rangé', d && d.relaisNom);
      dit(f.j.maxEnVol <= 1 && f.j.vinted.every((v) => !v.methode || v.methode === 'GET'), 'une lecture à la fois, GET seulement', f.j.maxEnVol);
    });

    console.log('\n── P. Voie passive : la page d’une commande range le point de l’ACHAT');
    await essaie('P1', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } }, [`harvest_${UID}_txn_${TX}`]: txn(TX, OID) };
      const f = faireFond({ src: BG, lignes });
      await f.envoyer(msgEscrow(OID, expedition()), TAB);
      await pause(300);
      const d = ligne(lignes, TX);
      dit(!!d, 'une ligne de suivi est ouverte pour l’achat (sans étape)', Object.keys(lignes).join(' '));
      dit(!!d && d.relaisNom === 'Tabac du Banc' && d.relaisRue === '12 Rue du Banc' && d.relaisCp === '35000' && d.relaisVille === 'Rennes', 'le point de destination est rangé en SCALAIRES', d && JSON.stringify([d.relaisNom, d.relaisRue, d.relaisCp, d.relaisVille]));
      dit(!!d && d.transporteur === 'Relais Banc', 'le transporteur de l’expédition est rangé', d && d.transporteur);
      dit(!!d && Array.isArray(d.etapes) && d.etapes.length === 0 && d.dernier == null, 'aucune étape inventée', d && JSON.stringify(d.etapes));
      dit(!!d && !!d.lieuLuAt, '`lieuLuAt` daté', d && d.lieuLuAt);
      dit(f.j.vinted.length === 0, 'voie passive : AUCUNE requête Vinted', f.j.vinted.length);
    });
    await essaie('P2', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } }, [`harvest_${UID}_txn_${TX}`]: txn(TX, OID) };
      const f = faireFond({ src: BG, lignes });
      await f.envoyer(msgEscrow(OID, expedition({ receveur: 999 })), TAB);
      await pause(300);
      dit(!ligne(lignes, TX), 'un DESTINATAIRE qui n’est pas le compte de l’onglet (une vente) ⇒ rien', JSON.stringify(ligne(lignes, TX)));
    });
    await essaie('P3', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting'), commande(TX2, 'Colis expédié', 'waiting')] } },
        [`harvest_${UID}_txn_${TX}`]: txn(TX, ORD), [`harvest_${UID}_txn_${TX2}`]: txn(TX2, ORD) };
      const f = faireFond({ src: BG, lignes });
      await f.envoyer(msgEscrow(ORD, expedition()), TAB);
      await pause(300);
      dit(!ligne(lignes, TX) && !ligne(lignes, TX2), 'deux transactions pour la même commande ⇒ personne (identité unique)', Object.keys(lignes).filter((k) => /suivi/.test(k)).join(' '));
    });
    await essaie('P4', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } }, [`harvest_${UID}_txn_${TX}`]: txn(TX, ORD2) };
      const f = faireFond({ src: BG, lignes });
      await f.envoyer(msgEscrow(ORD, expedition()), TAB);
      await f.envoyer(msgEscrow(OID, { ...expedition(), pickup_point_name: null, pickup_point_address: null }), TAB);
      await pause(300);
      // 5.449 (mesuré : la forme réelle sans point était TOUJOURS « inattendue ») : le point pas dit n'invente aucun point,
      //    mais le transporteur de l'achat prouvé est rangé (audit-suivi-escrow-forme.cjs) ; la commande d'aucun achat, rien.
      const d4 = ligne(lignes, TX);
      dit(!!d4 && !d4.relaisNom && !d4.relaisRue && d4.transporteur === 'Relais Banc' && d4.etapes.length === 0, 'commande d’aucun achat ⇒ rien ; point pas dit ⇒ aucun point, le transporteur seul', JSON.stringify(d4));
    });

    console.log('\n── A. Voie active : un achat en route lit l’expédition de SA commande');
    await essaie('A1', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } }, [`harvest_${UID}_txn_${TX}`]: txn(TX, OID) };
      const vinted = (req) => {
        if (/\/journey_summary$/.test(req.chemin)) return { status: 200, body: trajet() };
        if (new RegExp(`/escrow_orders/${OID}/shipment$`).test(req.chemin)) return { status: 200, body: expedition() };
        if (/\/transactions\/\d+$/.test(req.chemin)) return { status: 200, body: { transaction: { id: Number(TX) } } };
        return { status: 404, body: {} };
      };
      const f = faireFond({ src: BG, lignes, vinted });
      await f.ctx.capterSuivisAchats(UID);
      const d = ligne(lignes, TX);
      const lus = f.j.vinted.map((v) => v.chemin);
      dit(lus.some((c) => c.endsWith(`/escrow_orders/${OID}/shipment`)), 'l’expédition est lue par l’identifiant de SA commande (lu, jamais deviné)', lus.join(' '));
      dit(!!d && d.relaisNom === 'Tabac du Banc' && d.relaisCp === '35000', 'le point est rangé sur la ligne de suivi', d && JSON.stringify([d.relaisNom, d.relaisCp]));
      dit(!!d && d.arriveePeriode === '24 – 26 nov.', 'la période d’arrivée écrite par Vinted est rangée (`arriveePeriode`)', d && d.arriveePeriode);
      dit(!!d && d.etapes && d.etapes.length >= 1, 'les étapes du suivi restent rangées', d && JSON.stringify(d.etapes));
      dit(f.j.maxEnVol <= 1, 'une requête Vinted à la fois', f.j.maxEnVol);
      dit(lus.length <= 3, 'au plus 3 lectures pour cette visite (le budget « suivi »)', lus.length);
      dit(f.j.vinted.every((v) => !v.methode || v.methode === 'GET'), 'des lectures seulement (GET)', f.j.vinted.map((v) => v.methode).join(','));
      // la visite suivante : le point est connu, l'expédition n'est plus relue
      const memo = f.store.vrmSuiviFaits || {}; for (const k of Object.keys(memo)) memo[k] = Date.now() - 10 * 3600000;
      const avant = f.j.vinted.length;
      await f.ctx.capterSuivisAchats(UID);
      dit(!f.j.vinted.slice(avant).some((v) => /escrow_orders/.test(v.chemin)), 'point déjà connu ⇒ l’expédition n’est plus relue', f.j.vinted.slice(avant).map((v) => v.chemin).join(' '));
    });
    await essaie('A2', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } } };
      const vinted = (req) => /\/journey_summary$/.test(req.chemin) ? { status: 200, body: trajet() } : /escrow_orders/.test(req.chemin) ? { status: 200, body: expedition() } : { status: 404, body: {} };
      const f = faireFond({ src: BG, lignes, vinted });
      await f.ctx.capterSuivisAchats(UID);
      dit(f.j.vinted.some((v) => v.chemin.endsWith(`/escrow_orders/${TX}/shipment`)) && !f.j.vinted.some((v) => v.chemin.includes(ORD)), 'sans la transaction rangée : l’expédition est lue quand même, par le n° de transaction de SA liste d’achats (jamais `order.id`)', f.j.vinted.map((v) => v.chemin).join(' '));
      const d = ligne(lignes, TX);
      dit(!!d && d.relaisNom === 'Tabac du Banc', 'et le point est rangé', d && d.relaisNom);
    });
    await essaie('A3', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } }, [`harvest_${UID}_txn_${TX}`]: txn(TX, OID) };
      const vinted = (req) => /\/journey_summary$/.test(req.chemin) ? { status: 200, body: trajet() } : /escrow_orders/.test(req.chemin) ? { status: 200, body: expedition({ receveur: 999 }) } : { status: 404, body: {} };
      const f = faireFond({ src: BG, lignes, vinted });
      await f.ctx.capterSuivisAchats(UID);
      const d = ligne(lignes, TX);
      dit(!!d && !d.relaisNom, 'voie active, destinataire qui n’est pas ce compte ⇒ suivi rangé, AUCUN point', d && d.relaisNom);
    });
    await essaie('A4', async () => {
      const lignes = { [`harvest_${UID}_profile`]: profil, [`harvest_${UID}_orders_purchased`]: { type: 'orders_purchased', payload: { my_orders: [commande(TX, 'Colis expédié', 'waiting')] } }, [`harvest_${UID}_txn_${TX}`]: txn(TX, OID) };
      const f = faireFond({ src: BG, lignes, lectureKO: (u) => /_suivi_31800000001&select=d:/.test(u) });
      await f.envoyer(msgEscrow(OID, expedition()), TAB);
      await pause(300);
      dit(!ligne(lignes, TX), 'la relecture de la ligne ratée ⇒ RIEN d’écrit (lire-fusionner-réécrire gardé)', JSON.stringify(ligne(lignes, TX)));
    });
  } finally {
    try { fs.unlinkSync(BG); } catch (_) {}
    console.log(`\n${ko ? '❌' : '✅'} audit-relais-dest : ${ok} vert(s), ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
})();
