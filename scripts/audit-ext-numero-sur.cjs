#!/usr/bin/env node
// audit-ext-numero-sur (1er janv. 2027) — SUR VINTED, UN N° DONNÉ D'OFFICE NE SE MONTRE PAS SANS PREUVE.
// Une vente à la transaction pas encore lue reçoit un N° neuf (27) ; le carton porte 24. L'extension le recopiait tel quel (`lireNumerosPourAffichage`).
// La VRAIE fonction est exécutée avec des lectures inventées. `--prouve` : sans la garde, rouge. `--src <background.js>` : le fond d'avant est rouge.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const i0 = process.argv.indexOf('--src'), F = i0 > 0 ? path.resolve(process.argv[i0 + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const src = fs.readFileSync(F, 'utf8'), a = src.indexOf('async function lireNumerosPourAffichage(owner)'), b = src.indexOf('\n}\n', a) + 3;
if (a < 0 || b < a) { console.log('❌ lireNumerosPourAffichage introuvable'); process.exit(1); }
const corps = src.slice(a, b);
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${c ? '' : ' → ' + JSON.stringify(d)}`); };
async function jouer(code) {
  const main = { vinted_annonce_numeros: { a24: { numero: '24', accountId: '111' }, a31: { numero: '31', accountId: '111' }, a50: { accountId: '111' } },
    vinted_sale_overrides: { 9204: { numero: '27', autoAssigned: true, autoShip: true }, 9205: { numero: '28', autoAssigned: true, autoShip: true }, 9206: { numero: '29', autoAssigned: true, autoShip: true }, 9207: { numero: '40' }, 9208: { numero: '41', autoAssigned: false } } };
  // 9204 : transaction pas lue · 9205 : elle vend a31 · 9206 : elle vend a50, sans N° · 9207, 9208 : N° posés par lui, transactions pas lues
  const index = { txs: [['9205', '111', 'a31'], ['9206', '111', 'a50']], convs: [['c4', '9204', '111'], ['c5', '9205', '111'], ['c6', '9206', '111'], ['c7', '9207', '111']] };
  const ctx = vm.createContext({ console, Date, Object, String, _numsAffichage: null, lireMain: async () => main, lireResa: async () => null, indexVentes: async () => index, loadSession: async () => ({ user_id: 'u' }) });
  vm.runInContext(code + '\nglobalThis.f = lireNumerosPourAffichage;', ctx); return ctx.f('u');
}
(async () => {
  const r = await jouer(corps);
  dit(!r.parTx[9204] && !r.parConv.c4, 'transaction pas lue ⇒ le N° donné d’office (27) ne se montre ni sur la vente ni dans la conversation', r.parTx);
  dit(r.parTx[9205] === '31' && r.parConv.c5 === '31', 'son annonce a SON N° ⇒ 31, jamais le 28 donné d’office', r.parTx[9205]);
  dit(r.parTx[9206] === '29', 'annonce connue sans N° ⇒ le N° donné est le bon', r.parTx[9206]);
  dit(r.parTx[9207] === '40' && r.parTx[9208] === '41' && r.parConv.c7 === '40', 'un N° posé par lui se montre toujours', r.parTx);
  if (process.argv.includes('--prouve')) {
    const g = corps.replace(/\n[^\n]*e\.autoAssigned === true[^\n]*continue;/, ''); const p = g === corps ? null : await jouer(g);
    dit(!!p && p.parTx[9204] === '27' && p.parTx[9205] === '28', 'mutation : sans la garde, 27 et 28 reviennent (ce contrôle rougit)', p && p.parTx);
  }
  console.log(ko ? `\n❌ audit-ext-numero-sur : ${ko} rouge(s)` : '\n✅ audit-ext-numero-sur : vert'); process.exit(ko ? 1 : 0);
})();
