// (26 déc.) CE QU'UN ACHETEUR A DÉJÀ PRIS (panneau, Pro) : le VRAI fond (_fond-vm.cjs, <acheteurs-vinted-regle>), données INVENTÉES.
//  A1 par identifiants : transaction ⇒ acheteur, sinon conversation ⇒ personne ; deux pseudos pareils ne se mêlent jamais · A2 seule une vente
//  PROUVÉE compte · A3 pas su ⇒ dit (sansPersonne, partiel, null) · A4 litiges de SES transactions · A5 Starter : rien, aucune lecture ·
//  A6 une lecture ratée ⇒ « pas su », jamais des nombres.   --prouve : mutations ⇒ rouge
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), FOND = path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'); const { faireFond } = require('./_fond-vm.cjs');
const MUT = { prouvee: ["|| !prouvees.has(tx)) continue; vus.add(tx);", ") continue; vus.add(tx);"], double: ["if (!tx || vus.has(tx) ||", "if (!tx ||"], devise: ["(!p.devise || p.devise === 'EUR')) { g.c +=", "true) { g.c +="], porte: ["planTout(o.plan)))) return { ok: false, code: 'offre' };\n  const c = await cloudCompte(sender); if (c.refus) return c.refus; const u", "true))) return { ok: false, code: 'offre' };\n  const c = await cloudCompte(sender); if (c.refus) return c.refus; const u"] };
async function jouer(src, muet) {
  let ko = 0; const ok = (c, m, d) => { if (!c) ko++; if (!muet) console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
  const X = faireFond({ src }).ctx, vm = require('vm'), S = vm.runInContext('Set', X), T = Date.now();
  const cmd = (tx, conv, prix, x) => Object.assign({ transaction_id: tx, conversation_id: conv, price: { amount: String(prix), currency_code: 'EUR' }, date: '2026-12-0' + (tx % 9 + 1) + 'T10:00:00Z', title: 'Même article' }, x);
  const commandes = [cmd(1, 11, 20), cmd(2, 12, 30), cmd(2, 12, 30), cmd(3, 13, 40), cmd(4, 14, 50), cmd(5, 15, 60), cmd(6, 16, 70, { price: { amount: '70', currency_code: 'GBP' } })];
  const o = { commandes, prouvees: new S(['1', '2', '3', '5', '6']), txs: [{ id: 'harvest_9_txn_1', ach: '700', login: 'lea' }, { id: 'harvest_9_txn_2', ach: '700' }, { id: 'harvest_9_txn_3', ach: '701', login: 'lea' }, { id: 'harvest_9_txn_4', ach: '700' }, { id: 'harvest_9_txn_6', ach: '702' }], convs: [{ cid: '15', opp: '703', login: 'max' }, { cid: '14', opp: '700' }], litiges: new S(['3']), notes: { 700: { e: 4.9, n: 12, at: T } } };
  const r = X.compterAcheteurs(o);
  ok(r.gens['700'].n === 2 && r.gens['700'].c === 5000 && r.gens['701'].n === 1, 'A1 — deux acheteurs au même pseudo, deux comptes : jamais mêlés ; une commande lue deux fois compte une fois', r.gens);
  ok(r.gens['703'] && r.gens['703'].n === 1 && r.parTx['5'] === '703', 'A1 — sans acheteur dans la transaction : la personne de SA conversation');
  ok(!r.parTx['4'], 'A2 — une vente pas prouvée ne fait pas un achat', r.parTx);
  ok(r.gens['702'].c === null && r.gens['702'].partiel === true, 'A3 — une autre devise n’est jamais convertie : montant pas su');
  ok(r.gens['701'].litiges === 1 && r.gens['700'].litiges === 0 && r.gens['700'].note && r.gens['701'].note === null, 'A4 — litige de SA transaction ; note seulement si elle est lue');
  const s = X.compterAcheteurs(Object.assign({}, o, { convs: [] })); ok(s.sansPersonne === 1 && !s.gens['703'], 'A3 — une vente sans personne lue est comptée à part, jamais attribuée');
  let lues = 0; X.sbGet = async () => { lues++; return []; }; X.sbGetTout = async () => { lues++; return []; }; X.compteConnecte = async () => '9'; X.lireVentesProuvees = async () => ({ echec: false, tx: new S() });
  const moi = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
  X.offrePanneau = async () => ({ etat: 'lu', plan: 'extension' }); const st = await X.acheteursVue({}, moi); ok(!st.ok && st.code === 'offre' && lues === 0, 'A5 — Starter : refusé, aucune lecture', { st, lues });
  X.offrePanneau = async () => ({ etat: 'lu', plan: 'pro' }); const p = await X.acheteursVue({}, moi); ok(p.ok === true, 'A5 — Pro : ouvert', p);
  X.sbGetTout = async () => null; const n = await X.acheteursVue({}, moi); ok(!n.ok && n.code === 'pas-su', 'A6 — une lecture ratée ⇒ « pas su »', n);
  return ko;
}
(async () => {
  let ko = await jouer(FOND, false);
  if (process.argv.includes('--prouve')) for (const [k, [a, b]] of Object.entries(MUT)) { const s = fs.readFileSync(FOND, 'utf8'); if (s.split(a).length !== 2) { console.log('❌ mutation introuvable ' + k); ko++; continue; } const f = path.join(os.tmpdir(), 'mut-ach-' + process.pid + '.js'); fs.writeFileSync(f, s.replace(a, () => b)); const n = await jouer(f, true).catch(() => 1); fs.unlinkSync(f); if (!n) ko++; console.log(`${n ? '✅' : '❌'} mutation « ${k} » ${n ? '⇒ rouge' : 'PAS VUE'}`); }
  console.log(ko ? `\n❌ ${ko}` : '\ntout vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
