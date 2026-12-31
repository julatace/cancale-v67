// Le vendeur INVENTÉ du banc ventes-coherentes : la base au volume, plus des colis d'autres transporteurs, un litige et un retour sur
// deux comptes différents, des prix d'achat connus sur une PARTIE des ventes. Aucune donnée réelle.
'use strict';
const B = require('./_bt-commun.cjs');
const J = 864e5;
const TR = [['mondialrelay', (t) => String(t).slice(-8)], ['chronopost', (t) => 'XW' + String(t).slice(-9) + 'FR'], ['ups', (t) => '1Z' + 'A9' + String(t).padStart(14, '0')], ['dpd', (t) => '0' + String(t).padStart(13, '5')]];
function monde({ comptes = 3 } = {}) {
  const b = B.fabriquer({ comptes, ventesNumerotees: true });
  const sold = b.rows.filter((r) => /_orders_sold$/.test(r.id));
  const parTx = new Map();
  for (const r of sold) for (const o of r.data.payload.my_orders) parTx.set(String(o.transaction_id), o);
  const main = b.main[0].data; let k = 0;
  for (const r of b.rows) {
    const m = /^email_bord_(\d+)$/.exec(r.id); if (!m) continue;
    const [cle, n] = TR[k++ % TR.length]; r.data.transporteur = cle; r.data.suivi = n(m[1]); r.data.type = 'bordereau';
  }
  // Un prix d'achat connu pour deux ventes sur trois (la couverture du bénéfice doit se lire).
  let i = 0; main.vinted_buyprice_by_num = {};
  for (const f of Object.values(main.vinted_annonce_numeros)) if (i++ % 3) main.vinted_buyprice_by_num[f.num || f.numero] = '18';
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
module.exports = { monde, offreComplete, B };
