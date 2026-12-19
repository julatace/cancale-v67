#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA COLONNE « FINALISÉ » EST AU JOUR DE LA VENTE (4 déc., chasse chiffres)
//          node scripts/audit-finalise-jour-vente.cjs [--mutation=vestiaire|ebay|importee]
// ════════════════════════════════════════════════════════════════════════════
// Argent → « Vendu et reçu » (CaParPeriodeCarte, src/ecrans/Compta.jsx) titre sa
// colonne « Finalisé » « ventes finalisées, au jour de la vente ». Elle datait
// pourtant une vente Vestiaire, eBay (versement lu) ou importée au jour de son
// VERSEMENT (`ts` des lignes de `ventesDeclarables`) : une vente Vestiaire du
// 28 novembre versée le 4 décembre était « Vendue » en novembre et « Finalisée »
// en décembre. Cet audit EXÉCUTE la vraie `ventesDeclarables` (App.jsx) et la
// vraie ligne de datation de la colonne (extraite de Compta.jsx) sur des ventes
// INVENTÉES, à la vraie forme. La colonne « Reçu » (au versement) ne change pas.
// `--mutation=…` réaffaiblit la règle dans une copie : rouge exigé.
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

let app = require('./_source-app.cjs').sourceApp();
let compta = fs.readFileSync(path.join(R, 'src', 'ecrans', 'Compta.jsx'), 'utf8');
const muter = (txt, avant, apres) => { if (!txt.includes(avant)) { console.log('❌ mutation impossible : motif absent — ' + avant.slice(0, 90)); process.exit(2); } return txt.replace(avant, apres); };
if (MUT === 'vestiaire') app = muter(app, "masquee: false, tsVente: tsVenteV };", 'masquee: false };');
// (15 déc., dates-argent) `ebay` : la recette eBay re-datée au VIREMENT vers la banque (`_versementEbay`, la faute corrigée
// ce jour-là) — « Reçu » doit rougir. L'ancienne mutation (retirer `tsVente`) ne pouvait plus échouer : vente et reçu eBay
// tombent désormais le même jour.
else if (MUT === 'ebay') app = muter(app, "const t = Date.parse(e.creationDate || '');", "const t = Date.parse(e._versementEbay || e.creationDate || '');");
else if (MUT === 'importee') app = muter(app, 'importee: true, tsVente: tsVenteI };', 'importee: true };');
else if (MUT) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }

(async () => {
  // ── Les règles de l'app, extraites et exécutées (jamais recopiées à la main)
  const parser = require('@babel/parser');
  const ast = parser.parse(app, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  const NOMS = ['classifyOrderStatus', 'tsCommande', 'montantCommande', 'montantCommandeLu', 'lbcAnnulee', 'lbcFinalisee', 'lbcExpediee', 'venteFinalisee', 'commandeEbayEngagee', 'montantRecuEbay', 'ymDeTs', 'indexDeclarations', 'moisDeclare', 'STATUT_FINALISEE_VERSEMENT', 'ETAT_VENTE_DEFINITIF', 'finaliseeAuVersement', 'ventesAuVersement', 'ventesDeclarables'];
  const decl = {};
  for (const n of ast.program.body) {
    const d0 = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
    if (!d0 || d0.type !== 'VariableDeclaration') continue;
    for (const d of d0.declarations) if (d.id && NOMS.includes(d.id.name) && !decl[d.id.name]) decl[d.id.name] = 'const ' + app.slice(d.start, d.end) + ';';
  }
  const ctx = vm.createContext({});
  const vcR = await import('file://' + path.join(R, 'api', '_lib', 'vestiaire-regle.js'));
  for (const k of Object.keys(vcR)) ctx[k] = vcR[k];
  for (const n of NOMS) { if (!decl[n]) { dit(false, n + ' existe dans App.jsx'); process.exit(1); } vm.runInContext(decl[n] + `\nthis.${n} = ${n};`, ctx); }

  // ── La ligne qui date une vente dans la colonne « Finalisé » (CaParPeriodeCarte)
  const i = compta.indexOf('for (const l of [...decl.lignes, ...decl.aDater]) {');
  const bloc = i < 0 ? '' : compta.slice(i, i + 1200);
  const m = /\n\s*(const t = [^\n]*;)\s*\n\s*if \(t\) finalise\.push/.exec(bloc);
  dit(!!m, 'la colonne « Finalisé » date chaque ligne par une seule instruction (`const t = …`)', m ? m[1] : 'introuvable');
  if (!m) { console.log(`\n❌ audit-finalise-jour-vente : ${ko} rouge(s)`); process.exit(1); }
  const tFinalise = vm.runInContext(`(function (l) { ${m[1]} return t; })`, ctx);

  // ── Des ventes INVENTÉES, à la vraie forme
  const VENTE = '2026-11-28T15:00:00+01:00', VERSE = '2026-12-04T10:00:00+01:00';
  const tVente = Date.parse(VENTE);
  const vestiaire = [{ id: 'VC1', etat: 'Argent versé', date: VENTE, verseLe: VERSE, montant: { valeur: 120, devise: 'EUR', cle: 'sellerEarning' }, prixVente: { valeur: 140, devise: 'EUR', cle: 'sellerPrice' } }];
  const ebay = [{ orderId: 'E1', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', creationDate: '2026-11-28T14:00:00Z', _versementEbay: '2026-12-04',
    pricingSummary: { total: { value: '106', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '100', currency: 'EUR' } }, totalMarketplaceFee: { value: '10', currency: 'EUR' }, lineItems: [{ title: 'Paire inventée' }] }];
  const importees = [{ id: 'I1', plateforme: 'Vinted', ref: 'X9', prix: '50', date: '2026-11-28', versement: '2026-12-04' }];
  const D = ctx.ventesDeclarables({ vinted: [], lbc: [], ebay, vestiaire, importees, versements: {}, declare: {} });
  const par = Object.fromEntries([...D.lignes, ...D.aDater].map((l) => [l.id, l]));
  const jour = (t) => (t ? new Date(t).toISOString().slice(0, 10) : String(t));

  const lv = par['vestiaire:VC1'];
  dit(!!lv && jour(lv.ts) === '2026-12-04', 'Vestiaire : « Reçu » reste au jour du VERSEMENT (4 déc.)', lv && jour(lv.ts));
  dit(!!lv && jour(tFinalise(lv)) === jour(tVente), 'Vestiaire : « Finalisé » au jour de la VENTE (28 nov.), pas du versement', lv && jour(tFinalise(lv)));
  const le = par['ebay:E1'];
  dit(!!le && jour(le.ts) === '2026-11-28', 'eBay : « Reçu » au jour de la COMMANDE (28 nov.) — jamais du virement vers la banque (15 déc.)', le && jour(le.ts));
  dit(!!le && jour(tFinalise(le)) === '2026-11-28', 'eBay : « Finalisé » au jour de la COMMANDE (28 nov.)', le && jour(tFinalise(le)));
  const li = par['importe:I1'];
  dit(!!li && jour(li.ts) === '2026-12-04', 'vente importée : « Reçu » au versement de son fichier (4 déc.)', li && jour(li.ts));
  dit(!!li && jour(tFinalise(li)) === '2026-11-28', 'vente importée : « Finalisé » à la date de VENTE de son fichier (28 nov.)', li && jour(tFinalise(li)));

  // Une vente Vestiaire versée SANS date de versement : « à dater » côté reçu, mais sa date de
  // vente est connue ⇒ elle est dans une période « Finalisé » (avant : dans aucune).
  const D2 = ctx.ventesDeclarables({ vinted: [], vestiaire: [{ id: 'VC2', etat: 'Argent versé', date: VENTE, montant: { valeur: 80, devise: 'EUR', cle: 'sellerEarning' }, prixVente: { valeur: 95, devise: 'EUR', cle: 'sellerPrice' } }], versements: {}, declare: {} });
  const a2 = D2.aDater.find((l) => l.id === 'vestiaire:VC2');
  dit(!!a2 && jour(tFinalise(a2)) === jour(tVente), 'Vestiaire versée sans date de versement : « Finalisé » à sa date de vente, jamais hors de toute période', a2 && jour(tFinalise(a2)));
  // Une vente importée sans date de vente : aucune date (un blanc), jamais celle du versement.
  const D3 = ctx.ventesDeclarables({ vinted: [], importees: [{ id: 'I2', plateforme: 'Vinted', ref: 'X8', prix: '40', versement: '2026-12-04' }], versements: {}, declare: {} });
  const l3 = D3.lignes.find((l) => l.id === 'importe:I2');
  dit(!!l3 && !tFinalise(l3), 'vente importée sans date de vente : « Finalisé » sans date (comptée à part), jamais au versement', l3 && jour(tFinalise(l3)));
  // Leboncoin (déjà daté à la vente) ne bouge pas.
  const D4 = ctx.ventesDeclarables({ vinted: [], lbc: [{ txId: 'L1', isSeller: true, price: 3000, stepStatus: 'done', dateVente: VENTE }], versements: {}, declare: {} });
  const l4 = D4.lignes.find((l) => l.id === 'lbc:L1');
  dit(!!l4 && jour(tFinalise(l4)) === jour(tVente), 'Leboncoin : « Finalisé » à sa date de vente, comme avant', l4 && jour(tFinalise(l4)));

  console.log(ko ? `\n❌ audit-finalise-jour-vente${MUT ? ' (mutation ' + MUT + ')' : ''} : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-finalise-jour-vente : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit-finalise-jour-vente : ' + (e && e.stack || e)); process.exit(1); });
