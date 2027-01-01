// Audit (1er janv. 2027) : le prix vendu d'une ligne eBay est celui d'APRÈS la remise du vendeur, partout (facture, TVA sur marge, notification,
// statistiques). Commandes inventées (scripts/_vendeur-ebay-invente.cjs). Exécute les vrais modules ; rouge sur le code d'avant.
//   node scripts/audit-ebay-prix-remise.cjs [--mutation]
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..'), { cmd, JEU } = require('./_vendeur-ebay-invente.cjs');
const m = (v) => ({ value: String(v), currency: 'EUR' });
(async () => {
  let ko = 0; const dit = (c, t, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + t + (c ? '' : ' — ' + JSON.stringify(d))); };
  const S = await import(path.join(R, 'src/facturePro/sources.js')), jour = '2026-12-15T10:00:00Z';
  const c = (o) => { const v = S.venteEbay(o); return v.ok ? v.centimes : v.code; };
  const avec = (n, ligne, o = {}) => { const x = cmd(n, jour, 100, o); Object.assign(x.lineItems[0], ligne); return x; };
  dit(c(JEU()[0]) === 10000, 'P1 sans remise : 100 €', c(JEU()[0]));
  dit(c(JEU()[5]) === 8000, 'P2 remise de 20 € lue sur la commande d’un article : facture et TVA à 80 €, jamais 100 €', c(JEU()[5]));
  dit(c(avec(21, { discountedLineItemCost: m(85) })) === 8500, 'P3 eBay donne le prix après remise : c’est lui', c(avec(21, { discountedLineItemCost: m(85) })));
  dit(c(avec(22, { appliedPromotions: [{ promotionId: '1' }] })) === 'prix', 'P4 une promotion sans son montant : pas de facture, jamais le prix d’avant', c(avec(22, { appliedPromotions: [{ promotionId: '1' }] })));
  const deux = (a, b) => { const x = cmd(23, jour, 180, { remise: 20 }); x.lineItems = [{ title: 'A', quantity: 1, lineItemCost: m(100), ...a }, { title: 'B', quantity: 1, lineItemCost: m(100), ...b }]; return x; };
  dit(c(deux({}, {})) === 'prix', 'P5 deux articles, une remise pas attribuée : pas de facture', c(deux({}, {})));
  dit(c(deux({ discountedLineItemCost: m(80) }, {})) === 18000, 'P6 deux articles, la remise portée par l’un : 180 €', c(deux({ discountedLineItemCost: m(80) }, {})));
  const src = (p) => fs.readFileSync(path.join(R, p), 'utf8').replace(/\/\/.*$/gm, '');
  for (const p of ['api/_lib/ventes-sites-notif.js', 'src/ebay/stats/regles.js', 'src/ebay/ventesCategorie.js', 'src/ebayParite.js', 'src/sneakers/lectures.js', 'src/ebayParcours.js', 'src/facturePro/sources.js']) dit(/prixLigneEbay\(/.test(src(p)), `P7 ${p} prend la règle commune`);
  if (process.argv.includes('--mutation')) {
    const P = await import(path.join(R, 'src/ebay/prixLigne.js')), code = fs.readFileSync(path.join(R, 'src/ebay/prixLigne.js'), 'utf8');
    for (const [nom, a, b] of [['remise ignorée', 'const remise = plein(r) ? Math.abs(num(r)) : 0', 'const remise = 0'], ['prix après remise ignoré', 'return li.discountedLineItemCost', 'return li.lineItemCost']]) {
      const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'px-')), 'm.mjs'); if (!code.includes(a)) { dit(false, 'mutation introuvable', nom); continue; } fs.writeFileSync(f, code.replace(a, b));
      const M = await import(f), o = nom[0] === 'r' ? JEU()[5] : avec(21, { discountedLineItemCost: m(85) });
      dit(Number(M.prixLigneEbay(o.lineItems[0], o).value) !== Number(P.prixLigneEbay(o.lineItems[0], o).value), `MUTATION « ${nom} » est vue`);
    }
  }
  console.log(ko ? `\n❌ audit-ebay-prix-remise : ${ko}` : '\n✅ audit-ebay-prix-remise'); process.exit(ko ? 1 : 0);
})();
