// Le vendeur INVENTÉ du banc ventes-coherentes : la base au volume, plus des colis d'autres transporteurs, un litige et un retour sur
// deux comptes différents, des prix d'achat connus sur une PARTIE des ventes. Aucune donnée réelle.
'use strict';
const B = require('./_bt-commun.cjs');
const J = 864e5;
const TR = [['mondialrelay', (t) => String(t).slice(-8)], ['chronopost', (t) => 'XW' + String(t).slice(-9) + 'FR'], ['ups', (t) => '1Z' + 'A9' + String(t).padStart(14, '0')], ['dpd', (t) => '0' + String(t).padStart(13, '5')]];
// Des photos à la place des cases vides : celles du mode exemple (public/exemple, CC0 / domaine public), une par article.
const fs = require('fs'), path = require('path'), DIR = path.join(__dirname, '..', '..', 'public', 'exemple');
const FICHIERS = fs.readdirSync(DIR).filter((f) => /-400\.webp$/.test(f));
const titreDe = (item) => { const n = FICHIERS[Number(item) % FICHIERS.length].replace(/-400\.webp$/, '').replace(/-/g, ' '); return n.charAt(0).toUpperCase() + n.slice(1); };
function monde({ comptes = 3 } = {}) {
  const b = B.fabriquer({ comptes, ventesNumerotees: true });
  const sold = b.rows.filter((r) => /_orders_sold$/.test(r.id));
  const parTx = new Map();
  for (const r of sold) for (const o of r.data.payload.my_orders) parTx.set(String(o.transaction_id), o);
  const main = b.main[0].data; let k = 0;
  // Le titre dit la chaussure de la photo ; un colis en route n'est « Livré » chez Vinted qu'une fois sur trois (la fausse base le disait de tous).
  let v = 0;
  for (const o of parTx.values()) {
    o.title = titreDe(o.item_id) + ' ' + ((o.title.match(/taille \d+/) || [''])[0]);
    const f = main.vinted_annonce_numeros[o.item_id]; if (f && f.title) f.title = o.title;
    const tx = b.rows.find((r) => r.id.endsWith('_txn_' + o.transaction_id)); if (/acheminement/.test(o.status) && tx) tx.data.payload.transaction.shipment.status_title = v++ % 3 ? 'En transit' : 'Livré';
  }
  for (const r of b.rows) {
    const m = /^email_bord_(\d+)$/.exec(r.id); if (!m) continue;
    const [cle, n] = TR[k++ % TR.length]; r.data.transporteur = cle; r.data.suivi = n(m[1]); r.data.type = 'bordereau';
  }
  // Un prix d'achat connu pour deux ventes sur trois (la couverture du bénéfice doit se lire).
  let i = 0; main.vinted_buyprice_by_num = {};
  for (const f of Object.values(main.vinted_annonce_numeros)) if (i++ % 3) main.vinted_buyprice_by_num[f.num || f.numero] = '18';
  // Trois colis en route, chacun à SON étape lue chez Chronopost (ligne `depart_` de SON n° de suivi) : au point relais, retiré.
  const enRoute = sold.flatMap((r) => r.data.payload.my_orders).filter((o) => /acheminement/.test(o.status)).slice(0, 6);
  enRoute.slice(0, 3).forEach((o, k2) => {
    const bord = b.rows.find((r) => r.id === 'email_bord_' + o.transaction_id); if (!bord) return;
    const n = 'XW' + String(o.transaction_id).slice(-9) + 'FR', h = (x) => new Date(Date.now() - x * 36e5).toISOString();
    bord.data.transporteur = 'chronopost'; bord.data.suivi = n; const pris = new Date(Math.max(Date.parse(o.date) + 36e5, Date.now() - 60 * 36e5)).toISOString();
    b.rows.push({ id: 'depart_chronopost_' + n, data: { v: 1, sens: 'sortant', suivi: n, carrier: 'chronopost', essai: h(1), essaiRes: 'ok', essais: 0, priseAt: pris, lu: h(1), etat: k2 < 2 ? 'disponible' : 'livre', etatAt: h(5), arriveeAt: h(5), lieuNom: 'Tabac de l’Exemple', lieuVille: 'Rennes' } });
  });
  const d = (j) => new Date(Date.now() - j * J).toISOString();
  const poser = (a, idx, x) => { const o = sold[a].data.payload.my_orders[idx]; Object.assign(o, x);
    const t = b.rows.find((r) => r.id.endsWith('_txn_' + o.transaction_id)); if (t) Object.assign(t.data.payload.transaction, { status: x.etat || 300, status_title: x.status, status_updated_at: x.date || o.date }); return String(o.transaction_id); };
  const cles = {
    litige1: poser(0, 1, { status: 'Transaction suspendue - en attente', etat: 430, transaction_user_status: 'waiting', title: 'Asics gel nyc crème taille 42', date: d(3) }),
    litige2: poser(1, 1, { status: 'Transaction suspendue - en attente', etat: 430, transaction_user_status: 'waiting', title: 'Salomon xt-4 noir taille 41', date: d(4) }),
    retour: poser(1, 2, { status: 'Retour en cours', etat: 440, transaction_user_status: 'waiting', title: 'Veja campo blanc taille 40', date: d(5) }),
    annulee: poser(0, 2, { status: 'Commande annulée par l’acheteur', etat: 400, transaction_user_status: 'failed', title: 'Puma palermo bleu taille 39', date: d(2) }),
  };
  return { b, cles, parTx, sold };
}
// Une offre qui calcule (« Tout VRM ») : sans elle les sommes sont au cadenas.
async function offreComplete(pg) { await pg.route(/\/api\/.*mode=abonnement/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, acces: true, statut: 'active', configure: true, plan: 'illimite', droits: { calculs: true } }) })); }
async function photos(pg) {
  await pg.route(/^https:\/\/images\d*\.vinted\.net\//, (r) => { const n = Number((/\/t\/(\d+)/.exec(r.request().url()) || [])[1] || 0); return r.fulfill({ status: 200, contentType: 'image/webp', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(DIR, FICHIERS[n % FICHIERS.length])) }); });
}
module.exports = { photos, monde, offreComplete, B };
