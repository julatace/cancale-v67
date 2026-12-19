#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// « VENDU AILLEURS » N'EST JAMAIS COMPTÉ DEUX FOIS (18 déc. 2026, revue de lancement B2)
// ═══════════════════════════════════════════════════════════════════════════
// Le cas mesuré : l'article N°12 est vendu sur Leboncoin (ou eBay, SKU VRM-12 ; ou Vestiaire) avant que VRM n'ait lu la
// vente. Le vendeur touche « Vendu ailleurs · 80 € ». Puis la vente du site arrive (75 €) : `ventesFaites` rendait
// [Leboncoin 75, Ailleurs 80] = 155 € au lieu de 75 € — vendu, CA déclaré et URSSAF du mois gonflés, sans signal.
// La règle (src/venteAilleurs.js + `numerosVendusSites` d'App.jsx) : une décision dont le N° a une vente COMPTÉE sur un
// autre site, par IDENTITÉ (SKU eBay relu, annonce Leboncoin reliée, N° de vente Vestiaire), ne compte plus.
// Ce contrôle EXÉCUTE :
//   A. la règle pure (`ventesAilleursPour`, src/venteAilleurs.js) ;
//   B. `numerosVendusSites` d'App.jsx (analyseur Babel) — ses lectures d'identité (`numerosLigneEbay`,
//      `numeroLbcIdentite`) remplacées par des lectures de SKU / lien posées ici, le reste tel quel ;
//   C. `ventesFaites` du miroir serveur (= App.jsx, audit-bilan-semaine) sur le cas mesuré : 75 €, jamais 155 € ;
//   D. chaque appel de `ventesAilleursDe` dans l'app lui passe les ventes des autres sites.
//   node scripts/audit-vendu-ailleurs.cjs --mutation → la règle d'avant (le N° ignoré) : doit passer au ROUGE.
// Aucune donnée réelle : tout est inventé ici.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + d : ''}`); };
let parser;
try { parser = require(path.join(R, 'node_modules', '@babel', 'parser')); }
catch (e) { console.log('❌ analyseur Babel introuvable — ' + e.message); process.exit(1); }
function declarations(src) {
  const out = {};
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  for (const n of ast.program.body) {
    const d0 = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
    if (!d0 || d0.type !== 'VariableDeclaration') continue;
    for (const d of d0.declarations) if (d.id && d.id.name && !out[d.id.name]) out[d.id.name] = 'const ' + src.slice(d.start, d.end) + ';';
  }
  return out;
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vendu-ailleurs-'));
  let va = fs.readFileSync(path.join(R, 'src/venteAilleurs.js'), 'utf8');
  if (MUTATION) va = va.replace(/\n\s*if \(autres && typeof autres\.has === 'function'[^\n]*/, '');
  fs.writeFileSync(path.join(tmp, 'venteAilleurs.mjs'), va);
  const V = await import(pathToFileURL(path.join(tmp, 'venteAilleurs.mjs')).href);

  // La décision « Vendu ailleurs » de l'annonce Vinted A12 (N°12, 80 €), et celle de A13 (N°13, 40 €), le 10 déc.
  const decisions = {
    A12: { choix: 'vendu-main', numero: '12', at: '2026-12-10T10:00:00Z', montant: 80, date: '2026-12-10', ailleurs: true },
    A13: { choix: 'vendu-main', numero: '13', at: '2026-12-10T10:00:00Z', montant: 40, date: '2026-12-10', ailleurs: true },
    A14: { choix: 'vendu-main', numero: 'B12', at: '2026-12-10T10:00:00Z', montant: 30, date: '2026-12-10', ailleurs: true },
  };
  console.log('── A. La règle pure');
  const sans = V.ventesAilleursPour(decisions, [], {}, () => 'completed');
  dit(sans.length === 3, 'sans vente lue ailleurs : les trois décisions comptent', sans.length);
  const avec = V.ventesAilleursPour(decisions, [], {}, () => 'completed', new Map([['12', 'Leboncoin']]));
  dit(!avec.some((x) => x.id === 'A12'), 'N°12 vendu sur Leboncoin (par identité) : sa décision « Vendu ailleurs » ne compte plus', JSON.stringify(avec.map((x) => x.id)));
  dit(avec.some((x) => x.id === 'A13') && avec.some((x) => x.id === 'A14'), 'les autres N° comptent toujours, et « B12 » n’est pas « 12 » (identité exacte)', JSON.stringify(avec.map((x) => x.id)));

  console.log('── B. Les N° vendus sur les autres sites (App.jsx `numerosVendusSites`)');
  const app = require('./_source-app.cjs').sourceApp();
  const D = declarations(app);
  dit(!!D.numerosVendusSites && !!D.ventesAilleursDe, 'App.jsx porte `numerosVendusSites` et `ventesAilleursDe`');
  const ctx = vm.createContext({
    load: (k, d) => (k === 'vrm_lbc_liens' ? { L900: '12' } : d), _lbcAnnoncesSession: null,
    // Lectures d'identité posées ici (le SKU `VRM-{n°}` lu tel quel, le lien Leboncoin posé à la main) : la RÈGLE jugée est
    // celle de `numerosVendusSites` (quelles ventes comptent, quel N°), pas ces lectures (audit-identite, audit-ebay-*).
    numerosLigneEbay: (o, li) => { const m = /^VRM-(\w+)$/.exec(String((li && li.sku) || '')); return m ? [m[1]] : []; },
    numeroLbcIdentite: (v, items, liens) => (liens && liens[String(v.itemId)]) || '',
  });
  for (const n of ['cleNum', 'commandeEbayEngagee', 'lbcAnnulee', 'numerosVendusSites']) if (D[n]) vm.runInContext(D[n].replace(/^const /, 'var '), ctx);
  const vc = await import(pathToFileURL(path.join(R, 'api/_lib/vestiaire-regle.js')).href);
  ctx.vcVenteAnnulee = vc.vcVenteAnnulee;
  const lbc = [{ txId: 'T1', itemId: 'L900', isSeller: true, price: 7500, dateVente: '2026-12-12T12:00:00Z', stepStatus: 'done', title: 'Article inventé' }];
  const ebay = [{ orderId: 'E1', orderPaymentStatus: 'PAID', creationDate: '2026-12-12T12:00:00Z', lineItems: [{ sku: 'VRM-13' }] },
    { orderId: 'E2', orderPaymentStatus: 'FULLY_REFUNDED', creationDate: '2026-12-12T12:00:00Z', lineItems: [{ sku: 'VRM-14' }] }];
  const vestiaire = [{ id: 'V1', num: '15', etat: 'Versée' }, { id: 'V2', num: '16', etat: 'Annulée' }];
  const m = typeof ctx.numerosVendusSites === 'function' ? ctx.numerosVendusSites({ lbc, ebay, vestiaire }) : new Map();
  dit(m.get('12') === 'Leboncoin' && m.get('13') === 'eBay' && m.get('15') === 'Vestiaire', 'Leboncoin (annonce reliée), eBay (SKU), Vestiaire (N° de vente) : chacun par identité', JSON.stringify([...m]));
  dit(!m.has('14') && !m.has('16'), 'une commande eBay remboursée, une vente Vestiaire annulée ne comptent pas', JSON.stringify([...m]));

  console.log('── C. Le cas mesuré : vendu ailleurs 80 € puis la vente Leboncoin 75 €');
  const srv = await import(pathToFileURL(path.join(R, 'api/_lib/ventes-regle.js')).href);
  const un = { A12: decisions.A12 };
  const main = V.ventesAilleursPour(un, [], {}, () => 'completed', m);
  const vf = srv.ventesFaites({ lbc, main });
  const total = vf.lignes.reduce((t, l) => t + Math.round(l.eur * 100), 0) / 100;
  dit(total === 75 && vf.lignes.length === 1, 'vendu du mois : 75 € (la vente Leboncoin), jamais 155 €', `${total} € · ${vf.lignes.map((l) => l.plateforme + ' ' + l.eur).join(', ')}`);
  const vd = srv.ventesDeclarables({ lbc, main, versements: {} });
  const ca = vd.lignes.reduce((t, l) => t + Math.round(l.eur * 100), 0) / 100;
  dit(ca === 75, 'CA déclaré du mois : 75 €, la vente comptée une fois', `${ca} €`);

  console.log('── D. Chaque appel de l’app passe les ventes des autres sites');
  // Chaque appel (hors commentaires), ses arguments lus en équilibrant les parenthèses.
  const appels = [];
  for (const mm of app.matchAll(/ventesAilleursDe\(/g)) {
    const debutLigne = app.lastIndexOf('\n', mm.index) + 1;
    if (/^\s*\/\//.test(app.slice(debutLigne, mm.index)) || /\/\/[^\n]*$/.test(app.slice(debutLigne, mm.index))) continue;
    let i = mm.index + mm[0].length, prof = 1;
    while (i < app.length && prof > 0) { const c = app[i]; if (c === '(') prof++; else if (c === ')') prof--; i++; }
    appels.push(app.slice(mm.index + mm[0].length, i - 1));
  }
  const sansSites = appels.filter((a) => !/\{\s*lbc[\s\S]*ebay[\s\S]*vestiaire/.test(a));
  dit(appels.length >= 9 && !sansSites.length, `les ${appels.length} appels de \`ventesAilleursDe\` reçoivent { lbc, ebay, vestiaire }`, JSON.stringify(sansSites));

  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ko ? '❌' : '✅'} audit-vendu-ailleurs${MUTATION ? ' (mutation : le N° ignoré)' : ''} : ${ok} ✅ · ${ko} ❌`);
  if (MUTATION) { console.log(ko ? '✅ la mutation est vue (le contrôle sait échouer)' : '❌ la mutation passe : le contrôle ne mesure rien'); process.exit(ko ? 0 : 1); }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
