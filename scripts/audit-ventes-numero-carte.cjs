#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE N° D'UNE VENTE D'UN ARTICLE AU PANNEAU (onglets Ventes et Bordereaux), POUR CHAQUE OFFRE (30 déc., v18-tampon)
//
//  Julien (Elite) : « dans l'onglet bordereaux, on n'a pas les numéros des articles avec l'abonnement à 24,99 et 19,99 »,
//  « il n'y a pas non plus dans vente les numéros des articles quand ils sont individuels. Ils le sont quand ils sont en lot ».
//  La cause : `carteListes` cherchait le N° par `item_id` de la liste « Mes commandes » (`my_orders`) — que Vinted ne donne PAS
//  (mesuré : la liste porte transaction_id, title, price, photo, status… jamais item_id). Le lot, lui, lit SA transaction.
//  La règle : le N° d'une vente d'UN article vient de SA transaction (`item_id`, identité) → la fiche de CETTE annonce, de CE
//  compte ; jamais par titre (deux ventes au même titre, une seule numérotée ⇒ l'autre n'a pas de N°) ; un lot n'en prend pas.
//  Cet audit EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs), une fois par offre (Gratuit, Starter, Pro, Elite).
//  `--src <background.js>` : une autre copie (preuve sur le code d'avant). `--mutations` : chaque règle réaffaiblie rougit.
//  Données inventées (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource();
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
if (process.argv.includes('--mutations')) {
  const M = [
    ["if (x.num || x.lot || /^\\s*lot\\b/i.test(x.titre)) continue;", "continue;", 'la transaction n’est plus lue pour le N°'],
    ["String(fiches[it].accountId || '') === u ? fiches[it] : null;\n        if (f && f.numero", "true ? fiches[it] : null;\n        if (f && f.numero", 'la fiche d’un AUTRE compte compte'],
    ["it = t0 && t0.lot !== 'true' &&", "it = t0 &&", 'un lot prend le N° de sa transaction'],
  ];
  let rate = 0; const s = fs.readFileSync(path.join(EXT, 'background.js'), 'utf8');
  for (const [a, b, nom] of M) {
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + nom); rate++; continue; }
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vnc-')); fs.writeFileSync(path.join(d, 'background.js'), s.split(a).join(b));
    const r = cp.spawnSync(process.execPath, [__filename, '--src', path.join(d, 'background.js')], { encoding: 'utf8' }); fs.rmSync(d, { recursive: true, force: true });
    if (r.status === 0) { console.log('❌ mutation restée verte : ' + nom); rate++; } else console.log('✅ rouge · ' + nom);
  }
  process.exit(rate ? 1 : 0);
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); } };
const T0 = Date.now(), iso = (ms) => new Date(ms).toISOString();
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/my_orders/sold' } };
// La FORME de « Mes commandes » (vendues) : aucun item_id.
const cmd = (tx, titre, status) => ({ transaction_id: tx, conversation_id: 50000 + tx, title: titre, price: { amount: '30.0', currency_code: 'EUR' }, date: iso(T0 - tx * 1000), status, transaction_user_status: status === 'Bordereau envoyé au vendeur' ? 'needs_action' : 'completed', photo: { url: '' } });
const txn = (tx, item, extra) => ({ capturedAt: iso(T0 - 30000), payload: { transaction: { id: tx, item_id: item, item_title: 'x', status: 230, status_title: 'Bordereau envoyé au vendeur', ...(extra || {}) } } });
const PLANS = { gratuit: 'gratuit', starter: 'extension', pro: 'pro', elite: 'illimite' };

async function monde(plan) {
  const my = [cmd(1, 'Polaire sherpa moutarde – Femme M', 'Bordereau envoyé au vendeur'), cmd(2, 'Polaire sherpa moutarde – Femme M', 'Bordereau envoyé au vendeur'), cmd(3, 'Veste en jean bleue', 'Bordereau envoyé au vendeur'), cmd(4, 'Lot 2 articles', 'Bordereau envoyé au vendeur'), cmd(5, 'Jean droit 38', 'Commande finalisée'), cmd(6, 'Ensemble deux pièces', 'Bordereau envoyé au vendeur')];
  const lignes = {
    main: { vinted_annonce_numeros: { 9001: { numero: '41', accountId: '111', itemId: '9001' }, 9003: { numero: '77', accountId: '222', itemId: '9003' }, 9005: { numero: 'B12', accountId: '111', itemId: '9005' }, 9006: { numero: '237', accountId: '111' }, 9007: { numero: '273', accountId: '111' }, 9008: { numero: '99', accountId: '111' } } },
    harvest_111_orders_sold: { type: 'orders_sold', capturedAt: iso(T0 - 60000), nItems: my.length, payload: { my_orders: my } },
    // 1 : SON annonce numérotée (41) · 2 : même titre, AUTRE annonce sans N° · 3 : annonce d'un AUTRE compte · 4 : lot · 5 : finalisée, B12.
    harvest_111_txn_1: txn(1, 9001), harvest_111_txn_2: txn(2, 9002), harvest_111_txn_3: txn(3, 9003),
    harvest_111_txn_4: txn(4, 9006, { is_bundle: true, order: { items: [{ id: 9006, title: 'Polaire' }, { id: 9007, title: 'Jean' }] } }),
    harvest_111_txn_5: txn(5, 9005, { status: 450, status_title: 'Commande finalisée' }),
    // 6 : un LOT dont le titre ne dit pas « Lot » : sa transaction porte l'item_id d'UN de ses articles — jamais le N° de la vente.
    harvest_111_txn_6: txn(6, 9008, { is_bundle: true }),
  };
  const f = faireFond({ src: SRC, connecte: '111', lignes, comptes: [{ vinted_user_id: '111', login: 'shop_test', domain: 'www.vinted.fr' }],
    vrm: (req) => (/mode=permis/.test(req.url) ? { status: 200, body: { ok: true, plan, quota: null } } : null) });
  f.ctx.compteConnecte = async () => '111';
  f.ctx.retourSurVinted = async () => ({ ok: true });
  return f;
}
(async () => {
  for (const [nom, plan] of Object.entries(PLANS)) {
    console.log(`— ${nom} (${plan})`);
    try {
      const f = await monde(plan);
      const r = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ONGLET);
      const l = (r && r.ventes && r.ventes.liste) || [], de = (tx) => l.find((x) => x.tx === String(tx)) || {};
      dit(l.length === 6, `${nom} : les 6 ventes rendues`, { n: l.length, ok: r && r.ok });
      dit(de(1).num === '41', `${nom} : vente d'UN article, N° 41 par SA transaction (la liste n'a pas d'item_id)`, de(1));
      dit(!de(2).num, `${nom} : même titre, AUTRE annonce sans N° ⇒ aucun N° (jamais le 41)`, de(2));
      dit(!de(3).num, `${nom} : annonce d'un AUTRE compte ⇒ aucun N°`, de(3));
      dit(de(5).num === 'B12', `${nom} : vente finalisée ⇒ son N° (B12) aussi`, de(5));
      dit(!de(6).num, `${nom} : un lot (is_bundle) sans « Lot » au titre ⇒ jamais le N° d'un de ses articles`, de(6));
      dit(de(4).lot && de(4).lot.articles && de(4).lot.articles.map((y) => y.num).join(',') === '237,273' && de(4).num === '237 · 273', `${nom} : le lot garde ses articles, chacun SON N°`, de(4));
    } catch (e) { dit(false, `${nom} : exception`, e && e.stack); }
  }
  console.log(ko ? `\n❌ audit-ventes-numero-carte : ${ko} rouge(s), ${ok} verts` : `\n✅ audit-ventes-numero-carte : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
