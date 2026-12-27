// LES FEUILLES DE L'ORDINATEUR PARTENT ENSEMBLE (27 déc., vitesse).
//   node scripts/audit-feuilles-ordinateur.cjs [--prouve]
// Les huit feuilles de la refonte étaient demandées l'une APRÈS l'autre (`import(css).then(() => import(css))…`) : huit allers-retours, la
// page entière repeinte à chaque arrivée, l'écran ouvert dans l'ancien dessin puis changé par étapes. CI, Ventes à 1512, réouverture : le
// recalcul de style était passé de 0,8 s à 1,4–2 s. Désormais un seul fichier (src/natif/refonte-large.css), attendu avec l'app.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..'), lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const nu = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
const FEUILLES = ['ordi', 'ventes', 'reglages', 'messages', 'achats', 'argent', 'modifier', 'communaute'];

function juger({ main, barre, large }) {
  const r = []; const dit = (ok, m) => r.push([ok, m]);
  const M = nu(main), B = nu(barre), L = nu(large);
  const chaine = /import\(\s*'[^']+\.css'\s*\)\s*\.then\(\s*\(\)\s*=>\s*import\(\s*'[^']+\.css'/;
  dit(!chaine.test(B) && !chaine.test(M), 'aucune feuille n’attend la précédente');
  const lues = [...L.matchAll(/@import\s+'\.\/refonte-([a-z-]+)\.css'/g)].map((m) => m[1]);
  dit(FEUILLES.every((f, i) => lues[i] === f), 'le fichier unique porte les huit feuilles, dans leur ordre (même couche : l’ordre décide)');
  dit(!L.replace(/@import\s+'[^']+';/g, '').trim(), 'rien d’autre dans le fichier unique (une règle avant un @import l’annulerait)');
  dit(/import\('\.\/refonte-large\.css'\)/.test(B), 'la colonne le demande (fenêtre agrandie après coup)');
  const app = (M.match(/const feuilleEcranLarge = [^\n]*/) || [''])[0];
  dit(/MQ_ORDINATEUR/.test(app) && /v4-ordinateur\.css/.test(app) && /refonte-large\.css/.test(app) && /feuilleEcranLarge\(\)\]\)/.test(M), 'l’app attend les deux avant sa première image, à l’ordinateur seulement');
  dit((app.match(/\.catch\(/g) || []).length >= 2, 'une feuille ratée ne bloque pas l’ouverture');
  return r;
}
const src = { main: lire('src/main.jsx'), barre: lire('src/natif/BarreLaterale.jsx'), large: lire('src/natif/refonte-large.css') };
let ko = 0;
for (const [ok, m] of juger(src)) { console.log((ok ? '✅ ' : '❌ ') + m); if (!ok) ko++; }
if (process.argv.includes('--prouve')) {
  const mut = [
    ['chaîne revenue', { barre: src.barre.replace("Promise.all([import('./v4-ordinateur.css'), import('./refonte-large.css')])", "import('./v4-ordinateur.css').then(() => import('./refonte-large.css'))") }],
    ['ordre changé', { large: src.large.replace("'./refonte-ordi.css'", "'./refonte-x.css'") }],
    ['l’app n’attend plus', { main: src.main.replace("import('./natif/refonte-large.css').catch(() => null)", 'null') }],
  ];
  for (const [nom, m] of mut) { const rouge = juger({ ...src, ...m }).some(([ok]) => !ok); console.log((rouge ? '✅ ' : '❌ ') + 'mutation « ' + nom + ' » ⇒ rouge'); if (!rouge) ko++; }
}
console.log(ko ? `❌ ${ko} défaut(s)` : '✅ feuilles de l’ordinateur : une demande, avant la première image'); process.exit(ko ? 1 : 0);
