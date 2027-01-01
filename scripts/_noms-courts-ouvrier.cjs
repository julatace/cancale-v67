// LES NOMS COURTS, DANS UN FIL À PART (1er janv. 2027) — le fil de `vrm-noms-courts` (vite.config.js). terser garde l'arbre entier d'un morceau
// en mémoire (App, Comptabilite : plusieurs Mo de code) ; ajouté au graphe de Rollup, le tas de Node dépassait ses 4 Go et la construction
// s'arrêtait (« JavaScript heap out of memory »), sur GitHub comme sur Vercel. Un fil a SON tas. Même appel, mêmes options, même texte rendu.
const { parentPort } = require('worker_threads');
const { minify } = require('terser');
parentPort.on('message', async ({ n, code, options }) => {
  try { const r = await minify(code, options); parentPort.postMessage({ n, code: r && r.code }); }
  catch (e) { parentPort.postMessage({ n, erreur: String((e && e.message) || e) }); }
});
