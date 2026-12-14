// ════════════════════════════════════════════════════════════════════════════
//  LES VENTES DE TOUS LES SITES (4 déc. 2026) — Julien : « les stats journalières doivent prendre en compte les ventes de TOUS
//  les sites ». Ma journée (« vendu hier », la frise, le mois), la carte des chiffres et Statistiques lisent UNE règle :
//  `ventesFaites` (App.jsx), appelée par la coque (`liveStats.venduLignes`). Cet audit EXÉCUTE la vraie règle (extraite d'App.jsx
//  au jeton près, dans un bac à sable) avec UNE vente HIER sur chaque site, et vérifie aussi que la coque lui passe les quatre :
//    T1 Vinted + Leboncoin + eBay + Vestiaire hier ⇒ 4 lignes, une par site, la somme exacte ;
//    T2 une vente dont le montant reçu n'est pas su (eBay, frais pas lus) est NOMMÉE (`nonComptees`, son site, sa date), jamais 0 € ;
//    T3 `resumeVendu` (la règle des bornes d'Ma journée) compte les 4 sites dans le mois ;
//    T4 la coque appelle `ventesFaites` avec `vinted`, `lbc`, `ebay` ET `vestiaire` (et la carte lit `venduLignes`).
//  `--mutation` : un site retiré de l'appel de la coque ⇒ T4 rouge ; la boucle eBay retirée de la règle ⇒ T1 rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
const NOMS = ['classifyOrderStatus', 'tsCommande', 'montantCommande', 'montantCommandeLu', 'lbcAnnulee', 'commandeEbayEngagee', 'montantRecuEbay', 'STATUT_FINALISEE_VERSEMENT', 'ETAT_VENTE_DEFINITIF', 'finaliseeAuVersement', 'ventesAuVersement', 'ventesFaites', 'resumeVendu', 'bilanLignes'];
function declarations(src) {
  const out = {}; const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  for (const n of ast.program.body) { const d0 = n.type === 'ExportNamedDeclaration' ? n.declaration : n; if (!d0) continue;
    if (d0.type === 'VariableDeclaration') for (const d of d0.declarations) { const nom = d.id && d.id.name; if (nom && !out[nom]) out[nom] = 'const ' + src.slice(d.start, d.end) + ';'; }
    if (d0.type === 'FunctionDeclaration' && d0.id && !out[d0.id.name]) out[d0.id.name] = src.slice(d0.start, d0.end); }
  return out;
}
async function controler(app) {
  let ok = 0, ko = 0; const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
  const decl = declarations(app);
  const ctx = vm.createContext({ console, Date, Math, Number, String, Set, Map, Array, Object, JSON, isFinite, parseFloat });
  const vc = await import(pathToFileURL(path.join(R, 'api/_lib/vestiaire-regle.js')).href);
  for (const k of Object.keys(vc)) ctx[k] = vc[k];
  for (const n of NOMS) { if (!decl[n]) { dit(false, `${n} trouvé dans App.jsx`); continue; } try { vm.runInContext(decl[n] + `\nthis.${n} = ${n};`, ctx); } catch (e) { dit(false, `${n} s'exécute`, String(e.message)); } }
  if (typeof ctx.ventesFaites !== 'function') return { ok, ko: ko + 1 };
  const hier = new Date(); hier.setDate(hier.getDate() - 1); hier.setHours(12, 0, 0, 0);
  const isoH = hier.toISOString(); const p2 = (x) => String(x).padStart(2, '0');
  const vcDate = `${hier.getFullYear()}-${p2(hier.getMonth() + 1)}-${p2(hier.getDate())} 12:00:00`;
  const vinted = [{ transaction_id: 9001, status: 'Commande finalisée', date: isoH, price: { amount: '50.0', currency_code: 'EUR' } }];
  const lbc = [{ isSeller: true, txId: 'L1', price: 4000, dateVente: isoH, account: 'boutique' }];
  const ebayOk = { orderId: 'E1', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', creationDate: isoH, paymentSummary: { totalDueSeller: { value: '80.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' } };
  const ebayFrais = { orderId: 'E2', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', creationDate: isoH, paymentSummary: { totalDueSeller: { value: '60.00', currency: 'EUR' } } };
  const vestiaire = [{ id: 'V1', date: vcDate, montant: { valeur: 90, cle: 'payout', devise: 'EUR' } }];
  const r = ctx.ventesFaites({ vinted, lbc, ebay: [ebayOk, ebayFrais], vestiaire, cachee: () => false });
  const sites = (r.lignes || []).map((l) => l.plateforme).sort();
  const somme = (r.lignes || []).reduce((t, l) => t + l.eur, 0);
  dit(JSON.stringify(sites) === JSON.stringify(['Leboncoin', 'Vestiaire', 'Vinted', 'eBay']) && Math.round(somme * 100) === 25000, 'T1 une vente par site hier ⇒ 4 lignes (Vinted, Leboncoin, eBay, Vestiaire), 250 €', { sites, somme });
  const nc = (r.nonComptees || []).find((x) => x.plateforme === 'eBay');
  dit(!!nc && /frais/.test(nc.raison) && nc.ts === Date.parse(isoH) && !(r.lignes || []).some((l) => l.tx === 'E2'), 'T2 eBay aux frais pas lus : nommée (« frais eBay inconnus », sa date), jamais 0 €', r.nonComptees);
  if (typeof ctx.resumeVendu === 'function') { const s = ctx.resumeVendu(r.lignes, Date.now()); const n = s && s.mois ? s.mois.n : null;
    const memeMois = hier.getMonth() === new Date().getMonth();
    dit(!memeMois || n === 4, 'T3 le mois de Ma journée compte les 4 sites', s && s.mois); }
  const appel = (app.match(/const v = ventesFaites\(\{[^\n]*\}\);/) || [''])[0];
  dit(/vinted:/.test(appel) && /\blbc:/.test(appel) && /\bebay:/.test(appel) && /\bvestiaire:/.test(appel) && /venduLignes: v\.lignes/.test(app), 'T4 la coque passe les 4 sites à ventesFaites, et publie ses lignes (venduLignes)', appel.slice(0, 200));
  return { ok, ko };
}
(async () => {
  const app = require('./_source-app.cjs').sourceApp();
  console.log('── la règle de l’app');
  const r = await controler(app);
  if (process.argv.includes('--mutation')) {
    console.log('── mutation 1 : la coque oublie eBay');
    const m1 = await controler(app.replace(/(const v = ventesFaites\(\{[^\n]*?)ebay: Array\.isArray\(ebayCommandes\) \? ebayCommandes : \[\], /, '$1'));
    console.log(m1.ko ? '  ✅ mutation 1 détectée' : '  ❌ mutation 1 PAS détectée');
    console.log('── mutation 2 : la règle saute eBay');
    const m2 = await controler(app.replace('if (!commandeEbayEngagee(e)) continue;   // annulée : rien de vendu (même règle que le CA déclaré)', 'continue;'));
    console.log(m2.ko ? '  ✅ mutation 2 détectée' : '  ❌ mutation 2 PAS détectée');
    if (!m1.ko || !m2.ko) r.ko++;
  }
  console.log(`\n${r.ok} ✅ · ${r.ko} ❌`);
  process.exitCode = r.ko ? 1 : 0;
})();
