// ════════════════════════════════════════════════════════════════════════
//  DONNÉES DU BANC « ONGLET ACHATS » (21 déc., ext. 5.744 `ongletachats`) — TOUT EST INVENTÉ (le dépôt est public).
//  `fondAchats(opts)` monte le VRAI background.js (`_fond-vm.cjs`), pose une fausse base À LA FORME RÉELLE
//  (`harvest_{uid}_orders_purchased` → data.payload.my_orders, prix en objet {amount}, `harvest_{uid}_suivi_{tx}`,
//  `panel_colis_relais` indexé par n° de transaction, la copie locale Kops `vrmTiersAchats` { owner, t3 }) et rend
//  la réponse de `carteAchats` — c'est elle que le panneau montre au banc.
//  opts : { src, plan: 'pro'|'extension'|'gratuit'|'muet', baseKO, iciVieux, permisKops, sansKops, liens }
//  Kops « tx:5009998 » ressemble à UN achat (5001004) ⇒ suggestion ; « tx:5009999 » à DEUX (5001001, 5001003) ⇒ il choisit.
// ════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { faireFond } = require('../_fond-vm.cjs');
const MIN = 60000, H = 3600000, J = 86400000;
function donnees(T0) {
  const iso = (ms) => new Date(ms).toISOString();
  const cmd = (tx, titre, prix, status, ilya, extra = {}) => Object.assign({ transaction_id: tx, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status, date: iso(T0 - ilya), item_id: tx + 9000000, photo: { url: `https://images1.vinted.net/banc/a${tx}.jpg` } }, extra);
  const lignes = {
    // Le compte de l'onglet (111) : lu il y a 10 min. 50 % des titres en double exprès (§5 : le titre ne relie rien).
    harvest_111_orders_purchased: { capturedAt: iso(T0 - 10 * MIN), nItems: 31, payload: { my_orders: [
      cmd(5001001, 'Nike Dunk Low Panda 42', 80, 'Colis disponible au point relais', 2 * H),
      cmd(5001003, 'Nike Dunk Low Panda 42', 80, "Bordereau d'envoi envoyé au vendeur", 5 * H, { transaction_user_status: 'needs_action' }),
      cmd(5001002, 'Adidas Samba OG 41', 65, 'Commande finalisée', 3 * J, { transaction_user_status: 'completed' }),
      cmd(5001004, 'New Balance 550 crème 43', 92, 'Zorglub inconnu', 6 * J),
    ] } },
    harvest_111_suivi_5001001: { v: 1, tx: '5001001', transporteur: 'Mondial Relay', suivi: 'MR48291300', relaisNom: 'Tabac du Port', relaisVille: 'Vannes', livraison: 'point', n: 4, capturedAt: iso(T0 - 40 * MIN) },
    // Un autre compte d'achat (222) : lu il y a 3 h.
    harvest_222_orders_purchased: { capturedAt: iso(T0 - 3 * H), nItems: 2, payload: { my_orders: [
      cmd(5002001, 'Asics Gel-Kayano 14 argent 44', 110, 'Colis en transit', 1 * J),
      cmd(5002002, 'Puma Suede bleues 40', 45, 'Commande annulée', 4 * J),
    ] } },
    harvest_222_suivi_5002001: { v: 1, tx: '5002001', transporteur: 'Colissimo', suivi: '6A12345678901', n: 2, capturedAt: iso(T0 - 2 * H) },
    // Les codes de retrait rangés (par n° de transaction) ; « 777777 » porté par DEUX achats : une identité ambiguë.
    panel_colis_relais: {
      5001001: { tx: '5001001', code: '482913', lieu: 'Tabac du Port, 3 quai Est, 56000 Vannes', at: iso(T0 - 30 * MIN), arriveLe: iso(T0 - 30 * MIN) },
      5001002: { tx: '5001002', code: '777777', at: iso(T0 - 3 * J) },
      5002002: { tx: '5002002', code: '777777', at: iso(T0 - 4 * J) },
    },
    // Le compte 333 n'a JAMAIS été lu : aucune ligne.
  };
  const kops = { owner: 'owner-banc', t3: { ecrit: T0 - 5 * MIN, comptes: { 'id:444': { id: '444', pseudo: 'achat_kops_4' }, 'id:111': { id: '111', pseudo: 'shop_sophie' } }, achats: {
    // relié par n° de transaction
    'tx:5001002': { cle: 'tx:5001002', tx: '5001002', titre: 'Samba OG 41', statut: 'Livré', compte: 'shop_sophie', compteId: '111', prixC: 6500, commandee: iso(T0 - 3 * J) },
    // relié par n° de suivi (aucun n° de transaction lu chez Kops)
    'item:88001': { cle: 'item:88001', items: ['88001'], titre: 'Gel-Kayano 14', statut: 'En transit', suivi: '6A12345678901', compte: 'paul_achats', prixC: 11000, commandee: iso(T0 - J) },
    // MÊME TITRE que 5001001, aucune identité commune : ne doit RIEN relier
    'tx:5009999': { cle: 'tx:5009999', tx: '5009999', titre: 'Nike Dunk Low Panda 42', statut: 'Payé', compte: 'shop_sophie', compteId: '111', prixC: 8000, commandee: iso(T0 - 6 * H) },
    // MÊME TITRE qu'un SEUL achat (5001004), aucune identité commune : ne doit RIEN relier non plus
    'tx:5009998': { cle: 'tx:5009998', tx: '5009998', titre: 'New Balance 550 crème 43', statut: 'Payé', compte: 'shop_sophie', compteId: '111', prixC: 9200, commandee: iso(T0 - 6 * J) },
    // seul identifiant : le code « 777777 », porté par deux achats ⇒ ambigu, jamais relié
    'item:88002': { cle: 'item:88002', items: ['88002'], titre: 'Puma Suede 40', statut: 'Disponible', codeRetrait: '777777', compte: 'achat_kops_4', compteId: '444', commandee: iso(T0 - 2 * J) },
    // un compte vu seulement par Kops
    'tx:5004401': { cle: 'tx:5004401', tx: '5004401', titre: 'Salomon XT-6 43', statut: 'Au point relais', point: 'Relais Pickup Gare', villePoint: 'Rennes', codeRetrait: 'K7Q2Z9', suivi: 'XY99887766', transporteur: 'Chronopost', compte: 'achat_kops_4', compteId: '444', prixC: 120000 / 10, commandee: iso(T0 - 8 * H) },
  } } };
  return { lignes, kops };
}
async function fondAchats(opts = {}) {
  const T0 = Date.now();
  const { lignes, kops } = donnees(T0);
  if (opts.iciVieux) lignes.harvest_111_orders_purchased.capturedAt = new Date(T0 - 5 * H).toISOString();
  const store = {};
  if (!opts.sansKops) store.vrmTiersAchats = kops;
  if (opts.liens) store.vrmAchatsLiens = Object.assign({ owner: 'owner-banc', liens: {}, refus: {} }, opts.liens);
  const plan = opts.plan || 'pro';
  const f = faireFond({ src: opts.src, lignes, store, connecte: opts.connecte || '111',   // 31 déc. : `connecte` = le compte de l'onglet (le panneau ne montre que lui)
    comptes: [{ vinted_user_id: '111', login: 'shop_sophie' }, { vinted_user_id: '222', login: 'paul_achats' }, { vinted_user_id: '333', login: 'lea_achats' }],
    lectureKO: (u) => !!opts.baseKO && /\/rest\/v1\/app_data/.test(String(u)),
    permis: opts.permisKops === false ? false : true,
    vrm: (req) => (req.mode !== 'permis' ? null : plan === 'muet' ? { reseau: true } : { status: plan === 'gratuit' ? 403 : 200, body: plan === 'gratuit' ? { ok: false, plan, raison: 'plan' } : { ok: true, plan, quota: null } }) });
  const relus = [];
  f.ctx.retourSurVinted = async (s, o) => { if (o && o.sonde) return { ok: true, fait: false, code: 'partirait' }; relus.push(s && s.tab && s.tab.url); return { ok: true }; };
  f.ctx.loginVu = async () => '';
  if (typeof f.ctx.carteAchats !== 'function') return { rep: null, relus, f, absente: true };
  const lire = async () => JSON.parse(JSON.stringify(await f.ctx.carteAchats({ from: 'vrm-badge', action: 'carteAchats' }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0 })));
  const rep = await lire();
  return { rep, relus, f, lire };
}
module.exports = { fondAchats, donnees };
