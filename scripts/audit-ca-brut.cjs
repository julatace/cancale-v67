#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// LE CA DÉCLARÉ AU PRIX DE VENTE — eBay et Vestiaire (18 déc. 2026, revue de lancement B1)
// ═══════════════════════════════════════════════════════════════════════════
// Décision de Julien (18 déc.) : le chiffre d'affaires déclaré à l'URSSAF est le PRIX DE VENTE (brut) ; les frais eBay
// et la commission Vestiaire sont des CHARGES, jamais retirés du CA. L'argent REÇU (`eur`) reste le net.
// Ce banc EXÉCUTE la vraie règle :
//   · `ventesDeclarables` du miroir serveur (api/_lib/ventes-regle.js — identique à App.jsx au jeton près, jugé par
//     audit-bilan-semaine) avec les règles Vestiaire (api/_lib/vestiaire-regle.js, un propriétaire) ;
//   · `caLigne` et `caDeclarableParMois` d'App.jsx (extraits par l'analyseur Babel) : le mois publié à l'URSSAF ;
//   · le livre des recettes (src/registres.js) et le relevé eBay du mois (src/ebay/chiffres.js).
// Il échoue si le CA d'une vente eBay ou Vestiaire vaut son versé, et si un prix de vente pas lu est remplacé par le versé.
//   node scripts/audit-ca-brut.cjs              → la règle
//   node scripts/audit-ca-brut.cjs --mutation   → la règle d'avant (CA = versé) rejouée en mémoire : doit passer au ROUGE
// Aucune donnée réelle : tout est inventé ici.
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const R = path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };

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
  // Le miroir serveur, rejoué depuis un dossier temporaire (pour la mutation : la règle d'avant, CA = versé).
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ca-brut-'));
  let miroir = fs.readFileSync(path.join(R, 'api/_lib/ventes-regle.js'), 'utf8');
  if (MUTATION) miroir = miroir.replace(/\bca: caE\b/g, 'ca: eur').replace(/\bca: brut\.eur\b/g, 'ca: recu.eur').replace('const brut = caBrutVc(v);', 'const brut = { eur: recu.eur };');
  for (const f of ['vestiaire-regle.js', 'plan-regle.js']) fs.copyFileSync(path.join(R, 'api/_lib', f), path.join(tmp, f));
  fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
  miroir = miroir.replace(/'\.\.\/\.\.\/src\//g, `'${path.join(R, 'src').replace(/\\/g, '/')}/`);
  fs.writeFileSync(path.join(tmp, 'ventes-regle.mjs'), miroir);
  // Les imports relatifs de vestiaire-regle.js (s'il en a) pointent vers le dépôt.
  for (const f of ['vestiaire-regle.js', 'plan-regle.js']) { const p = path.join(tmp, f); fs.renameSync(p, p.replace(/\.js$/, '.mjs')); let s = fs.readFileSync(p.replace(/\.js$/, '.mjs'), 'utf8'); s = s.replace(/from '\.\/([\w-]+)\.js'/g, (m, n) => fs.existsSync(path.join(tmp, n + '.mjs')) ? `from './${n}.mjs'` : `from '${path.join(R, 'api/_lib', n + '.js').replace(/\\/g, '/')}'`).replace(/from '\.\.\/\.\.\/src\//g, `from '${path.join(R, 'src').replace(/\\/g, '/')}/`); fs.writeFileSync(p.replace(/\.js$/, '.mjs'), s); }
  fs.writeFileSync(path.join(tmp, 'ventes-regle.mjs'), fs.readFileSync(path.join(tmp, 'ventes-regle.mjs'), 'utf8').replace(/from '\.\/([\w-]+)\.js'/g, (m, n) => fs.existsSync(path.join(tmp, n + '.mjs')) ? `from './${n}.mjs'` : `from '${path.join(R, 'api/_lib', n + '.js').replace(/\\/g, '/')}'`));
  const srv = await import('file://' + path.join(tmp, 'ventes-regle.mjs'));
  const vc = await import('file://' + path.join(tmp, 'vestiaire-regle.mjs'));

  // Les règles de l'app : le CA d'une ligne et le mois publié.
  const app = require('./_source-app.cjs').sourceApp();
  const D = declarations(app);
  const ctx = vm.createContext({});
  dit(!!D.caLigne && !!D.caDeclarableParMois, 'App.jsx porte `caLigne` et `caDeclarableParMois`');
  let caLigneTxt = D.caLigne || 'const caLigne = (l) => Number(l && l.eur);';
  if (MUTATION) caLigneTxt = 'const caLigne = (l) => Number(l && l.eur);';
  vm.runInContext(caLigneTxt + '\n' + (D.caDeclarableParMois || 'const caDeclarableParMois = () => ({});') + '\nthis.caDeclarableParMois = caDeclarableParMois; this.caLigne = caLigne;', ctx);
  const reg = await import('file://' + path.join(R, 'src/registres.js'));
  const ebc = await import('file://' + path.join(R, 'src/ebay/chiffres.js'));

  // ── Les ventes inventées : une eBay à 100 € (frais 13 €), une Vestiaire à 200 € (versé 170 €), une Vestiaire au
  //    prix de vente PAS lu (versé 90 €), une Leboncoin à 50 €. Toutes payées / versées en novembre 2026.
  const T = Date.parse('2026-11-12T12:00:00Z');
  const ebay = [{ orderId: '11-00001-00001', orderPaymentStatus: 'PAID', creationDate: new Date(T).toISOString(),
    paymentSummary: { totalDueSeller: { value: '100.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '13.00', currency: 'EUR' },
    lineItems: [{ title: 'Article inventé A', sku: 'VRM-1' }] }];
  const vestiaire = [
    { id: 'V1', etat: 'Versée', verseLe: '2026-11-14', date: '2026-11-02', montant: { valeur: 170, devise: 'EUR', cle: 'sellerEarning' }, prixVente: { valeur: 200, devise: 'EUR', cle: 'sellerPrice' } },
    { id: 'V2', etat: 'Versée', verseLe: '2026-11-15', date: '2026-11-03', montant: { valeur: 90, devise: 'EUR', cle: 'sellerEarning' } },
  ];
  const lbc = [{ txId: 'L1', isSeller: true, price: 5000, dateVente: new Date(T).toISOString(), stepStatus: 'done' }];
  const decl = srv.ventesDeclarables({ ebay, vestiaire, lbc, versements: {} });
  const ligne = (id) => decl.lignes.find((l) => l.id === id);
  const le = ligne('ebay:11-00001-00001'), lv = ligne('vestiaire:V1');

  console.log('── 1. La règle : CA au prix de vente, reçu au net');
  dit(le && le.ca === 100 && le.eur === 87 && le.frais === 13, 'eBay : CA 100 € (avant frais), reçu 87 €, frais 13 € en charge', le ? `ca ${le.ca} · eur ${le.eur} · frais ${le.frais}` : 'ligne absente');
  dit(lv && lv.ca === 200 && lv.eur === 170 && lv.frais === 30, 'Vestiaire : CA 200 € (prix de vente), reçu 170 €, commission 30 € en charge', lv ? `ca ${lv.ca} · eur ${lv.eur} · frais ${lv.frais}` : 'ligne absente');
  const v2 = (decl.ecartees || []).find((x) => x.id === 'vestiaire:V2');
  dit(!ligne('vestiaire:V2') && v2 && v2.manque === true, 'Vestiaire au prix de vente pas lu : mise à part et NOMMÉE, jamais le versé à sa place', v2 ? v2.raison : 'comptée au versé');
  dit(vc.caBrutVc({ prixVente: { valeur: 50, devise: 'EUR', cle: 'sellerPrice' }, montant: { valeur: 60, devise: 'EUR', cle: 'sellerEarning' } }).eur === null, 'Vestiaire : un prix de vente sous le versé n’est pas cru');
  dit(vc.caBrutVc({ prixVente: { valeur: 80, devise: 'EUR', cle: 'price' } }).eur === null, 'Vestiaire : une clé qui ne dit pas « prix de vente » n’est pas crue');

  console.log('── 2. Le mois publié (URSSAF), le livre des recettes, le relevé eBay');
  const mois = ctx.caDeclarableParMois(decl.lignes)['2026-11'];
  const c = (x) => Math.round(Number(x) * 100);
  dit(mois && c(mois.ca) === 35000, 'CA de novembre = 100 + 200 + 50 = 350 € (jamais 87 + 170 + 50 = 307 €)', mois ? String(mois.ca) : 'mois absent');
  dit(mois && c(mois.par.eBay.ca) === 10000 && c(mois.par.Vestiaire.ca) === 20000, 'la part de chaque site est au prix de vente');
  const livre = reg.livreDesRecettes({ decl, periode: '2026-11' });
  const rE = livre && livre.lignes.find((l) => l.id === 'ebay:11-00001-00001');
  dit(rE && rE.montant === 100 && rE.frais === 13, 'livre des recettes : eBay 100 €, frais 13 € à côté', rE ? `${rE.montant} · ${rE.frais}` : 'ligne absente');
  const rel = ebc.releveMoisEbay({ decl, ym: '2026-11', publie: { n: 1, c: 10000 } });
  dit(rel && rel.accord === true && rel.cRecu === 8700, 'relevé eBay : le reçu reste 87 €, et il s’accorde avec le CA publié (100 €)', rel ? `accord ${rel.accord} · reçu ${rel.cRecu}` : '');

  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ko ? '❌' : '✅'} audit-ca-brut${MUTATION ? ' (mutation : la règle d’avant)' : ''} : ${ok} ✅ · ${ko} ❌`);
  if (MUTATION) { console.log(ko ? '✅ la mutation est vue (le banc sait échouer)' : '❌ la mutation passe : le banc ne mesure rien'); process.exit(ko ? 0 : 1); }
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
