// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : UNE CLÉ DE RANGEMENT NE TIRE PAS SON MODULE DANS LE DÉMARRAGE (4 déc., audit-vitesse)
//         node scripts/audit-cles-demarrage.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Un module vit dans UN morceau du build, avec tout ce que les autres écrans lui empruntent. La coque (src/App.jsx)
// importait de src/importStock.js, src/bilanMinute.js, src/notifsBonMoment.js et src/idees29/prixMiniCalcul.js une
// seule CLÉ de rangement (une chaîne) : ces quatre modules entiers partaient au démarrage (mesuré : le morceau App
// 951 → 941 Ko compressés une fois les clés sorties). Leurs clés vivent dans src/importStockCles.js et
// src/clesDemarrage.js ; chaque module les ré-exporte.
//   1. EXÉCUTÉ : chaque module rend EXACTEMENT la valeur du fichier de clés (une clé ne change jamais de nom en base) ;
//   2. ni src/App.jsx ni un écran chargé avec Ma journée (src/ecrans/Comptabilite.jsx) n'importe ces modules ;
//      Stock et la recherche prennent la clé du stock importé dans le fichier de clés.
// `--prouve` : l'import du module remis dans App.jsx ⇒ rouge ; une clé redéfinie autrement dans son module ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const CLES = [
  ['src/importStock.js', 'src/importStockCles.js', ['CLE_STOCK_IMPORTE', 'CLE_VENTES_IMPORTEES', 'CLE_IMPORTS']],
  ['src/bilanMinute.js', 'src/clesDemarrage.js', ['CLE_BILAN_MINUTE']],
  ['src/notifsBonMoment.js', 'src/clesDemarrage.js', ['CLE_NOTIFS_DEMANDE']],
  ['src/idees29/prixMiniCalcul.js', 'src/clesDemarrage.js', ['CLE_MARGE']],
];
const DEMARRAGE = ['src/App.jsx', 'src/ecrans/Comptabilite.jsx'];
const PAR_CLE = ['src/ecrans/Stock.jsx', 'src/ecrans/PanneauRecherche.jsx'];
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const importe = (texte, cible, depuis) => {
  const rel = path.relative(path.dirname(depuis), cible).replace(/\\/g, '/');
  const motif = (rel.startsWith('.') ? rel : './' + rel).replace(/\.js$/, '');
  return new RegExp(`from\\s+['"]${motif.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\.js)?['"]`).test(sansCommentaires(texte));
};

async function juger(racine, dire) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
  for (const [mod, cles, noms] of CLES) {
    let a = null, b = null;
    try { a = await import(pathToFileURL(path.join(racine, mod)).href + '?t=' + Date.now()); b = await import(pathToFileURL(path.join(racine, cles)).href + '?t=' + Date.now()); } catch (e) { dit(false, `${mod} et ${cles} se chargent`, String(e.message).slice(0, 160)); continue; }
    for (const n of noms) dit(typeof b[n] === 'string' && b[n] && a[n] === b[n], `${mod} rend la clé ${n} du fichier de clés`, `${JSON.stringify(a[n])} / ${JSON.stringify(b[n])}`);
  }
  for (const f of DEMARRAGE) {
    const t = fs.readFileSync(path.join(racine, f), 'utf8');
    for (const [mod] of CLES) dit(!importe(t, path.join(racine, mod), path.join(racine, f)), `${f} n'importe pas ${mod} (le module entier partirait au démarrage)`);
  }
  for (const f of PAR_CLE) {
    const t = fs.readFileSync(path.join(racine, f), 'utf8');
    dit(!importe(t, path.join(racine, 'src/importStock.js'), path.join(racine, f)) && importe(t, path.join(racine, 'src/importStockCles.js'), path.join(racine, f)), `${f} prend la clé du stock importé dans src/importStockCles.js`);
  }
  return ko;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    let rouges = 0;
    const MUT = [
      ['src/App.jsx', /from "\.\/importStockCles\.js"/, 'from "./importStock.js"', 'l’import du module remis dans App.jsx'],
      ['src/bilanMinute.js', /import \{ CLE_BILAN_MINUTE \} from '\.\/clesDemarrage\.js';[^\n]*\nexport \{ CLE_BILAN_MINUTE \};/, "export const CLE_BILAN_MINUTE = 'vrm_bilan_minute_2';", 'une clé redéfinie autrement dans son module'],
    ];
    for (const [f, re, rep, nom] of MUT) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cles-dem-'));
      fs.cpSync(path.join(R, 'src'), path.join(dir, 'src'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
      const t = fs.readFileSync(path.join(dir, f), 'utf8');
      if (!re.test(t)) { console.log(`  ❌ mutation « ${nom} » : motif introuvable`); continue; }
      fs.writeFileSync(path.join(dir, f), t.replace(re, rep));
      const ko = await juger(dir, false);
      console.log((ko ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${ko ? 'rouge' : 'VERT'}`);
      if (ko) rouges++;
    }
    console.log(rouges === 2 ? '\n✅ audit-cles-demarrage --prouve : 2/2 mutations rouges' : '\n❌ audit-cles-demarrage --prouve : une mutation reste verte');
    process.exit(rouges === 2 ? 0 : 1);
  }
  const ko = await juger(R, true);
  console.log(ko ? `\n❌ audit-cles-demarrage : ${ko} rouge(s)` : '\n✅ audit-cles-demarrage : les clés seules, les modules hors du démarrage');
  process.exit(ko ? 1 : 0);
})();
