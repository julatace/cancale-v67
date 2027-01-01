// (31 déc., v19-vitesse) « L'achat proposé » se calcule PAR MORCEAUX (src/liaisonAchat.js `affecterParMorceaux`, src/calculMorceaux.js) :
// le MÊME résultat que d'un trait, la main rendue entre deux tranches, rien de posé quand l'écran est parti. Données inventées.
//   node scripts/audit-affectation-morceaux.cjs [--prouve]   (--prouve : chaque mutation doit rougir)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let ko = 0; const dire = (ok, m) => { console.log((ok ? '✅ ' : '❌ ') + m); if (!ok) ko++; };
const COUL = ['rouge', 'bleu', 'noir', 'blanc', 'vert'], MODELES = ['gel kayano 14', 'jazz 81', 'samba og', 'dunk low', 'air max 90', 'xt6 gtx'], MARQUES = ['Asics', 'Saucony', 'Adidas', 'Nike', 'Nike', 'Salomon'];
const regles = { marqueDe: (t) => MARQUES.find((m) => String(t).toLowerCase().includes(m.toLowerCase())) || '', couleursDe: (t) => COUL.filter((c) => String(t).toLowerCase().includes(c)), modeleDe: null };
const jour = (n) => new Date(Date.UTC(2026, 0, 1) + n * 864e5).toISOString();
const titre = (i) => `${MARQUES[i % 6]} ${MODELES[i % 6]} ${COUL[i % 5]} taille ${38 + (i % 8)}`;
const jeu = (n) => ({ achats: Array.from({ length: n }, (_, i) => ({ transaction_id: 5000 + i, title: titre(i), price: { amount: String(20 + (i % 50)) }, date: jour(i % 200), status: 'Commande finalisée' })),
  cibles: Array.from({ length: n }, (_, i) => ({ key: 'a:' + i, titre: titre(i * 7), taille: String(38 + ((i * 7) % 8)), dateRef: jour(20 + (i % 220)), prix: { amount: '80' } })) });
async function controler(L, M, muet) {
  const res = []; const D = (ok, m) => { res.push(ok); if (!muet) dire(ok, m); };
  const j = jeu(400); const o = () => ({ ...j, liens: new Map(), ...regles });
  const net = (r) => JSON.stringify(r);
  const trait = net(L.affecterPropositions(o()));
  let pauses = 0; const par = await M.parMorceaux(L.affecterParMorceaux(o()), { budgetMs: 0, pause: async () => { pauses++; } });
  D(net(par) === trait && JSON.parse(trait).stats.couples > 0, `même résultat par morceaux que d'un trait (${JSON.parse(trait).stats.couples} couples pesés)`);
  D(pauses >= 20, `la main est rendue pendant le calcul (${pauses} fois pour 400 articles × 400 achats)`);
  let n = 0; const arrete = await M.parMorceaux(L.affecterParMorceaux(o()), { budgetMs: 0, encore: () => ++n < 3, pause: async () => {} });
  D(arrete === undefined, 'l\'écran parti (ou une donnée changée) : arrêté, rien n\'est rendu');
  let tache = false; setTimeout(() => { tache = true; }, 0); const t0 = Date.now(); while (Date.now() - t0 < 5); for (let i = 0; i < 50 && !tache; i++) await M.ceder();
  D(tache, 'céder laisse vraiment passer une autre tâche (pas une micro-tâche)');
  return res.every(Boolean);
}
const importer = (f) => import(pathToFileURL(f).href);
(async () => {
  const L = await importer(path.join(R, 'src/liaisonAchat.js')), M = await importer(path.join(R, 'src/calculMorceaux.js'));
  await controler(L, M, false);
  const app = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8');
  dire(/await parMorceaux\(affecterParMorceaux\(\{ cibles/.test(app) && /encore: \(\) => !parti \}\);\s*if \(parti \|\| !r\) return;/.test(app) && /return \(\) => \{ parti = true; clearTimeout\(id\); \};\s*\}, \[vueLiaison,/.test(app), 'l\'écran la calcule par morceaux et ne pose rien une fois parti');
  dire(!/affecterPropositions\(\{/.test(app), 'aucun calcul d\'un bloc ne reste dans l\'écran');
  if (process.argv.includes('--mesure')) { const g = jeu(1800); const o = { ...g, liens: new Map(), ...regles }; for (let k = 0; k < 3; k++) { let t = performance.now(); L.affecterPropositions(o); const bloc = performance.now() - t; let pire = 0, d = performance.now(); await M.parMorceaux(L.affecterParMorceaux(o), { pause: async () => { pire = Math.max(pire, performance.now() - d); await M.ceder(); d = performance.now(); } }); console.log(`   mesure (1 800 × 1 800, inventés) : d'un bloc ${bloc.toFixed(0)} ms · par morceaux, la plus longue tranche ${pire.toFixed(0)} ms`); } }
  if (process.argv.includes('--prouve')) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-morceaux-')); fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true, filter: (f) => fs.statSync(f).isDirectory() || /\.js$/.test(f) }); fs.cpSync(path.join(R, 'api/_lib'), path.join(d, 'api/_lib'), { recursive: true }); fs.writeFileSync(path.join(d, 'package.json'), '{"type":"module"}');
    const mut = async (nom, f, av, ap) => { const p = path.join(d, 'src', f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(av)) { dire(false, `mutation « ${nom} » introuvable`); return; } const q = p.replace(/\.js$/, `.${nom}.js`); fs.writeFileSync(q, s.replace(av, ap)); const X = await importer(q); const vert = await controler(f === 'liaisonAchat.js' ? X : L, f === 'calculMorceaux.js' ? X : M, true).catch(() => false); dire(!vert, `mutation « ${nom} » rougit`); };
    await mut('jamais-cede', 'liaisonAchat.js', 'if (++faits % MORCEAU_ARTICLES === 0) yield;\n    const P', 'const P'); await mut('saute-un', 'liaisonAchat.js', 'if (++faits % MORCEAU_ARTICLES === 0) yield;\n    const P', 'if (++faits % MORCEAU_ARTICLES === 0) { yield; continue; }\n    const P');
    await mut('pas-arrete', 'calculMorceaux.js', 'if (!encore())', 'if (false)'); await mut('micro-tache', 'calculMorceaux.js', 'return new Promise((ok) => {', 'return new Promise((ok) => { ok(); return;');
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(ko ? `\n${ko} défaut(s)` : '\nTout est vert.'); process.exit(ko ? 1 : 0);
})();
