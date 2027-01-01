// ════════════════════════════════════════════════════════════════════════════
//  UN MORCEAU N'EST PRÊT QU'AVEC LA FEUILLE DE STYLE QUE LA COPIE A DEMANDÉE (1er janv. 2027)
//  Le vrai `lazySur` (src/chargementSur.js), exécuté : une feuille est en route (src/feuillesEnRoute.js), le morceau est déjà là.
//   1. préchargé (`precharger`, le chemin d'Achats) : pas prêt tant que la feuille n'est pas arrivée ;  2. prêt dès qu'elle arrive ;
//   3. prêt aussi si elle échoue ;  4. rien en route ⇒ aucune attente.
//  Usage : node scripts/audit-feuilles-en-route.cjs
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
let ko = 0; const dit = (c, m) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}`); };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'feuilles-')), sortie = path.join(dir, 'm.mjs');
  require('esbuild').buildSync({ stdin: { contents: "export { lazySur } from './src/chargementSur.js'; export { feuilleEnRoute } from './src/feuillesEnRoute.js';", resolveDir: RACINE }, bundle: true, format: 'esm', platform: 'node', outfile: sortie, loader: { '.js': 'jsx' }, logLevel: 'error', banner: { js: "import { createRequire } from 'module'; const require = createRequire(import.meta.url);" } });
  const { lazySur, feuilleEnRoute } = await import(pathToFileURL(sortie).href);
  const lien = () => { const e = {}; return { addEventListener: (n, f) => { e[n] = f; }, dire: (n) => e[n]() }; };
  const tours = () => new Promise((r) => setTimeout(r, 30));
  const charge = () => Promise.resolve({ default: () => null });
  for (const fin of ['load', 'error']) {
    const l = lien(); feuilleEnRoute(l); let pret = false; lazySur(charge).precharger().then(() => { pret = true; });
    await tours(); dit(!pret, `préchargé, la feuille en route : pas encore prêt (${fin})`);
    l.dire(fin); await tours(); dit(pret, `la feuille ${fin === 'load' ? 'arrivée' : 'en échec'} : prêt`);
  }
  let pret = false; lazySur(charge).precharger().then(() => { pret = true; }); await tours(); dit(pret, 'rien en route : aucune attente');
  console.log(ko ? `❌ audit-feuilles-en-route : ${ko} défaut(s)` : '✅ audit-feuilles-en-route'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.message)); process.exit(1); });
