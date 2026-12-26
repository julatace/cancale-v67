// BASE INVENTÉE pour l'écran Achats (26 déc. 2026, cartes du téléphone) : points lus et pas lus, plusieurs achats au même point, un colis en
// retard, un retrait par QR, des « prêts, d'après Vinted », des retirés sur trois mois. Aucun vrai nom, commerce, n° ni adresse (dépôt public).
//   PREP="require('<dépôt>/scripts/bancs/_base-achats-tel.cjs')(b)" node scripts/bancs/outils/vue-ordi.cjs …
'use strict';
const J = 86400000, H = 3600000;
const POINTS = {
  tabac: { transporteur: 'mondialrelay', relaisNom: 'TABAC DU BANC', relaisRue: '12 rue des Essais', relaisCp: '35000', relaisVille: 'RENNES', relaisPointId: '000123', relaisSorte: 'relais', livraison: 'point' },
  presse: { transporteur: 'chronopost', relaisNom: 'Maison de la presse du Test', relaisRue: '4 place du Modele', relaisCp: '22100', relaisVille: 'DINAN', relaisSorte: 'relais', livraison: 'point' },
  casier: { transporteur: 'vintedgo', relaisNom: 'Consigne Vinted Go Supermarche Exemple', relaisRue: '88 boulevard de la Maquette Tres Longue', relaisCp: '35400', relaisVille: 'SAINT-MALO', relaisSorte: 'consigne', livraison: 'point' },
  maison: { transporteur: 'colissimo', livraison: 'domicile' },
};
const ROUTE = "Commande expédiée et en cours d'acheminement ! ", PRET = 'Le colis est prêt à être retiré au point relais', DEPOT = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
module.exports = (b, { maintenant = Date.now(), identiques = 0 } = {}) => {
  const iso = (j, h = 0) => new Date(maintenant - j * J - h * H).toISOString(), jour = (j) => iso(j).slice(0, 10);
  const uids = b.accounts.map((a) => String(a.vinted_user_id));
  const L = uids.map(() => []);
  let tx = 88000000;
  const achat = (c, titre, prix, status, tus, j, o = {}) => {
    const t = ++tx, uid = uids[c % uids.length];
    L[c % uids.length].push({ transaction_id: t, conversation_id: 77000000 + (t % 100000), title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status, transaction_user_status: tus, date: iso(j, 3), ...(o.sansPhoto ? {} : { photo: { url: `https://images1.vinted.net/t/a${t}/f800/p.jpeg?s=abc` } }) });
    if (o.point || o.suivi) b.rows.push({ id: `harvest_${uid}_suivi_${t}`, data: { n: 1, v: 1, tx: String(t), source: 'escrow', capturedAt: iso(0, 1), lieuLuAt: iso(0, 1), ...(o.suivi ? { suivi: o.suivi, suivisVinted: [o.suivi], suivisLusAt: iso(0, 1) } : {}), ...(o.point ? POINTS[o.point] : {}), ...(o.arrivee != null ? { arriveeEstimee: jour(o.arrivee) } : {}), etapes: [] } });
    if (o.retire != null) { const car = o.point ? POINTS[o.point].transporteur.replace('vintedgo', 'vinted') : 'mondialrelay'; b.rows.push({ id: `transp_${car}_${o.suivi}`, data: { suivi: o.suivi, carrier: car, etat: 'retire', etatAt: iso(o.retire), lu: iso(0, 1), libelle: 'Colis livré au destinataire' } }); }
    if (o.email) b.rows.push({ id: `email_track_${o.email.carrier}_${o.suivi}`, data: { type: 'suivi', carrier: o.email.carrier, suivi: o.suivi, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${o.suivi} est disponible`, receivedAt: iso(o.email.j), emailAt: iso(o.email.j), arriveLe: iso(o.email.j), code: o.email.code || '', lieu: o.email.lieu, limite: o.email.limite == null ? '' : jour(o.email.limite), account: '', ...(o.email.qr ? { qrType: 'image/png', qrB64: QR } : {}) } });
    return t;
  };
  if (identiques) for (let i = 0; i < identiques; i++) achat(i, 'Nike Dunk Low 42', 30, i % 5 === 0 ? PRET : ROUTE, i % 5 === 0 ? 'needs_action' : 'waiting', 2 + i / 20, i % 5 === 0 ? {} : i % 3 === 0 ? { suivi: '4400' + (100000 + i) } : { suivi: '4400' + (100000 + i), point: ['tabac', 'presse', 'casier'][i % 3] });
  else {
    // À retirer : deux au même tabac, un par QR à la consigne, un en retard (date limite demain)
    achat(0, 'Adidas Samba OG noir et blanc 42', 38, DEPOT, 'needs_action', 6, { suivi: '55100001', point: 'tabac', email: { carrier: 'mondialrelay', j: 2, code: '735519', lieu: 'TABAC DU BANC, 12 RUE DES ESSAIS, 35000 RENNES', limite: -3 } });
    achat(1, 'New Balance 2002R gris 43', 52.5, DEPOT, 'needs_action', 7, { suivi: '55100002', point: 'tabac', email: { carrier: 'mondialrelay', j: 4, code: '208844', lieu: 'TABAC DU BANC, 12 RUE DES ESSAIS, 35000 RENNES', limite: -1 } });
    achat(2, 'Salomon XT-6 Gore-Tex vert olive, très bon état 44', 71, DEPOT, 'needs_action', 5, { suivi: 'XW551000003TS', point: 'presse', email: { carrier: 'chronopost', j: 1, code: 'B4821', lieu: 'MAISON DE LA PRESSE DU TEST, 4 PLACE DU MODELE, 22100 DINAN', limite: -5, qr: true } });
    // Prêts, d'après Vinted : aucun n° lu ; le dernier est trop vieux
    achat(0, 'Nike Air Max 95 Neon 42,5', 64, PRET, 'needs_action', 5); achat(1, 'Asics Gel-Kayano 14 argent 43', 49, PRET, 'needs_action', 6);
    achat(1, 'Puma Speedcat rouge 41', 33, PRET, 'needs_action', 8); achat(2, 'Veste Carhartt Detroit beige L', 58, PRET, 'needs_action', 9, { sansPhoto: true }); achat(0, 'Vans Old Skool 40', 12, PRET, 'needs_action', 48);
    // En route
    achat(0, 'Nike Air Max Plus Tn noir 43', 45, ROUTE, 'waiting', 2, { suivi: '55200001', point: 'tabac', arrivee: -1 }); achat(1, 'Converse Chuck 70 écru 41', 22, ROUTE, 'waiting', 3, { suivi: '55200002', point: 'tabac', arrivee: -1 });
    achat(2, 'Asics GT-2160 blanc argent 42', 56, ROUTE, 'waiting', 3, { suivi: 'XW552000003TS', point: 'presse', arrivee: -3 }); achat(0, 'Adidas Gazelle Indoor bleu 42', 41, ROUTE, 'waiting', 4, { suivi: 'VG55200000004', point: 'casier' });
    achat(1, 'Salomon Speedcross 3 noir 44', 39, ROUTE, 'waiting', 4, { suivi: '6A55200000005', point: 'maison', arrivee: -2 }); achat(2, 'New Balance 990v5 gris 43', 88, ROUTE, 'waiting', 12, { suivi: '55200006', point: 'tabac', arrivee: 4 });
    achat(0, 'Reebok Club C 85 vintage 41', 19, ROUTE, 'waiting', 3); achat(1, 'Nike Vomero 5 beige 42', 62, ROUTE, 'waiting', 4); achat(2, 'Autry Medalist blanc vert 40', 54, ROUTE, 'waiting', 5, { suivi: '55200009' });
    achat(0, 'Jordan 1 Mid gris 44', 48, 'Paiement validé', 'waiting', 0.3, { point: 'presse' }); achat(1, 'Nike Cortez blanc rouge 42', 27, 'Paiement validé', 'waiting', 0.5);
    // Retirés : ce mois-ci, le mois d'avant, celui d'avant
    [['Nike Shox TL noir 43', 47, 1, 'Commande livrée !', 'tabac'], ['Adidas Campus 00s marron 42', 31, 3, 'Commande livrée !', 'presse'], ['Salomon XT-4 blanc 42', 66, 9, 'Commande finalisée', 'casier'], ['Nike Pegasus 2005 argent 43', 58, 31, 'Commande finalisée', 'tabac'], ['Veste The North Face noire M', 72, 38, 'Commande finalisée', 'presse'], ['Asics Gel-NYC gris 44', 61, 62, 'Commande finalisée', 'tabac']]
      .forEach(([ti, p, j, st, pt], i) => achat(i, ti, p, st, st === 'Commande finalisée' ? 'completed' : 'needs_action', j + 6, { suivi: '5530000' + i, point: pt, retire: j }));
    achat(0, 'Puma Suede bleu 41', 24, 'Commande finalisée', 'completed', 20); achat(1, 'Nike Blazer Mid 42', 35, 'Commande annulée', 'failed', 15); achat(2, 'Diadora N9000 43', 29, 'Commande annulée. Remboursement effectué', 'failed', 22);
  }
  uids.forEach((u, i) => { const r = b.rows.find((x) => x.id === `harvest_${u}_orders_purchased`); r.data.capturedAt = iso(i === 1 ? 3 : 0, 1); r.data.payload.my_orders = L[i]; r.data.nItems = L[i].length; });
  b.rows = b.rows.filter((r) => !/^email_track_(mondialrelay_10|chronopost_XW4)/.test(r.id));
  return b;
};
// Un faux QR (damier de 21 × 21, ne code rien), en PNG.
const QR = (() => { const z = require('zlib'); const n = 21, k = 6, W = n * k; const crc = (buf) => { let c = ~0; for (const x of buf) { c ^= x; for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return (~c) >>> 0; };
  const bloc = (t, d) => { const h = Buffer.alloc(4); h.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const q = Buffer.alloc(4); q.writeUInt32BE(crc(td)); return Buffer.concat([h, td, q]); };
  const coin = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([a, c]) => x >= a && x < a + 7 && y >= c && y < c + 7 && (x === a || x === a + 6 || y === c || y === c + 6 || (x > a + 1 && x < a + 5 && y > c + 1 && y < c + 5)));
  const zone = (x, y) => (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
  const L = []; for (let y = 0; y < W; y++) { const r = Buffer.alloc(W + 1); for (let x = 0; x < W; x++) { const a = Math.floor(x / k), c = Math.floor(y / k); r[x + 1] = (zone(a, c) ? coin(a, c) : ((a * 7 + c * 13 + a * c) % 5) < 2) ? 0 : 255; } L.push(r); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(W, 4); ih[8] = 8; return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', z.deflateSync(Buffer.concat(L))), bloc('IEND', Buffer.alloc(0))]).toString('base64'); })();
