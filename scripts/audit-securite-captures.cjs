// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « AUCUNE CAPTURE D'UN COMPTE CONNECTÉ DANS UN ARTEFACT PUBLIC »
//  (17 déc., lot securite-captures — Julien : « Améliore la sécurité de VRM »)
//
//  Le dépôt est PUBLIC : les artefacts des workflows GitHub (captures d'écran)
//  se téléchargent par n'importe quel compte GitHub. `verif-prod.yml` garde les
//  captures de `scripts/verif-prod.cjs` quand il échoue — y compris celles du
//  COMPTE DE DÉMONSTRATION connecté (secrets VRM_DEMO_*), qui peut être un vrai
//  compte : ventes, noms d'acheteurs, adresses à l'écran. `controle-prod-quotidien`
//  avait déjà la règle (« la capture d'un vrai compte n'est PAS gardée »).
//
//  S1. La VRAIE fonction `capture` de verif-prod.cjs, exécutée (vm) : l'exemple
//      (données inventées) écrit sa capture ; le compte de démo, RIEN.
//  S2. controle-prod-quotidien.cjs : la partie « compte de démo » n'appelle pas
//      `capture(` (entre son titre et la fermeture du navigateur).
//  S3. Les workflows qui publient ces captures sont bien ceux-là (rien d'autre
//      ne publie un dossier de captures de vrm.center connecté).
//
//  Mutation (§6.1) : --mutation=demo  la garde de verif-prod.cjs est retirée ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, n = 0;
const dit = (bon, quoi, detail) => { n++; if (!bon) ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${detail ? ' — ' + detail : ''}`); };
const MUTATIONS = { demo: ['scripts/verif-prod.cjs', "if (!SHOTS || quoi !== 'exemple') return;", 'if (!SHOTS) return;'] };
if (MUT && !MUTATIONS[MUT]) { console.error('mutation inconnue : ' + MUT); process.exit(2); }
function lire(rel) {
  let t = fs.readFileSync(path.join(RACINE, rel), 'utf8');
  const m = MUTATIONS[MUT];
  if (m && m[0] === rel) { if (!t.includes(m[1])) { console.error(`mutation ${MUT} : texte introuvable`); process.exit(2); } t = t.split(m[1]).join(m[2]); }
  return t;
}

(async () => {
  console.log('── S1. verif-prod.cjs : la vraie `capture`, exécutée');
  const vp = lire('scripts/verif-prod.cjs');
  const ligne = (vp.match(/\n\s*const capture = async \(nom\) => \{[^\n]*\};/) || [''])[0].trim();
  dit(!!ligne, '`capture` trouvée dans verif-prod.cjs');
  if (ligne) {
    const jouer = async (quoi) => {
      const ecrits = [];
      const ctx = { SHOTS: '/tmp/captures-banc', W: 390, quoi, path, fs: { mkdirSync: () => {} }, pg: { screenshot: async (o) => { ecrits.push(o.path); } } };
      vm.createContext(ctx);
      await vm.runInContext(`(async () => { ${ligne}\n await capture('ecran-ventes'); })()`, ctx);
      return ecrits;
    };
    const ex = await jouer('exemple');
    dit(ex.length === 1, 'l\'exemple (données inventées) garde sa capture', JSON.stringify(ex));
    const demo = await jouer('démo');
    dit(demo.length === 0, 'le compte de démonstration CONNECTÉ : aucune capture écrite (artefact public)', JSON.stringify(demo));
    const autre = await jouer('demo');
    dit(autre.length === 0, 'tout autre passage que l\'exemple : aucune capture (liste blanche, pas liste noire)', JSON.stringify(autre));
  }

  console.log('── S2. controle-prod-quotidien.cjs : la partie connectée ne capture rien');
  const cq = lire('scripts/controle-prod-quotidien.cjs');
  const debut = cq.indexOf('── C. Compte de démo');
  const fin = debut < 0 ? -1 : cq.indexOf('await ctx.close();', debut);
  const partie = debut >= 0 && fin > debut ? cq.slice(debut, fin) : '';
  dit(!!partie, 'partie « compte de démo » trouvée');
  dit(partie && !/\bcapture\(|\.screenshot\(/.test(partie), 'aucun `capture(` ni `screenshot(` pendant la visite connectée');

  console.log('── S3. Les workflows qui publient des captures de vrm.center');
  const dossier = path.join(RACINE, '.github/workflows');
  const publient = fs.readdirSync(dossier).filter((f) => /\.ya?ml$/.test(f)).filter((f) => { const t = fs.readFileSync(path.join(dossier, f), 'utf8'); return /upload-artifact/.test(t) && /(PROD_DEMO|VRM_DEMO)_/.test(t); });
  dit(publient.every((f) => ['verif-prod.yml', 'controle-prod-quotidien.yml'].includes(f)), 'seuls verif-prod.yml et controle-prod-quotidien.yml mêlent compte de démo et artefact (tous deux couverts ici)', publient.join(', '));

  console.log(`\n${ko ? '❌' : '✅'} ${n - ko}/${n}${MUT ? ` (mutation ${MUT})` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
