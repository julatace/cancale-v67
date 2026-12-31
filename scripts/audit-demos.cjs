#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « DÉMOS ANIMÉES » (20 déc. 2026, Julien : « une souris qui va cliquer sur ces endroits, le robot qui va parler,
//  se déplacer », « pour toutes les premières fois »). EXÉCUTE les vraies règles (src/demos/regle.js, scenarios.js) :
//   R  l'offre de la première fois : jamais sur « pas su », jamais en mode exemple, UNE fois (proposée ou vue), la première
//      date gardée ; l'offre attend les feuilles, n'est faite qu'à un compte de moins de 30 jours, notée AVANT l'île ;
//   F  chaque film : 20 à 40 s, commence à 0, étapes dans l'ordre et lisibles (≥ 1,5 s), la dernière laisse 3 s pour lire ;
//      chaque scène existe, chaque cible du curseur est dessinée par sa scène, chaque appui a une cible, chaque légende
//      et chaque île sont traduites (clé présente en français) ;
//   E  les écrans qui proposent une démo dans App.jsx = ceux de la règle (`DEMO_DE`), rien de plus ;
//   P  rien n'est écrit : aucun fetch, aucun localStorage, aucune commande d'extension dans src/demos/ ; seule la clé
//      `vrm_demos_vues` est rangée (par offrir.js et DemoFeuille.jsx) ; les données sont inventées (« _demo », « DEMO ») ;
//   L  tout est À LA DEMANDE : aucun import statique de src/demos/ dans App.jsx ni main.jsx ;
//   M  mouvement réduit : aucun déplacement dans le bloc `prefers-reduced-motion` ; on n'anime que transform et opacity.
//  `--mutation` : chaque règle réaffaiblie doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RAC = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(RAC, f), 'utf8');
async function charger(source, nom) {
  const f = path.join(os.tmpdir(), `demos-${nom}-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(f, source);
  try { return await import('file://' + f); } finally { fs.unlinkSync(f); }
}
const D = 'src/demos/';
const SRC = { regle: lire(D + 'regle.js'), scen: lire(D + 'scenarios.js') };
const FICHIERS = fs.readdirSync(path.join(RAC, D)).map((f) => D + f);

async function verifier(src) {
  const ko = []; const t = (bon, quoi) => { if (!bon) ko.push(quoi); };
  const R = await charger(src.regle, 'regle');
  const S = await charger(src.scen, 'scen');
  const fr = (await import('file://' + path.join(RAC, 'src/i18n/langues/fr/demos.js'))).default;
  const scenesSrc = src.scenes || lire(D + 'DemoScenes.jsx');
  const app = src.app || lire('src/App.jsx');
  const main = lire('src/main.jsx');
  const offrir = src.offrir || lire(D + 'offrir.js');
  const css = src.css || lire(D + 'demos.css');
  // V (coordinateur, 20 déc.) Le vert est réservé à une HAUSSE (décision du 5 déc.) : aucune étiquette d'état verte ni teal
  // dans les films (« En route », « En ligne »… neutres, comme « À poster ») ; la phrase du robot n'est écrite qu'UNE fois
  // (la bulle ; la légende sous le téléphone seulement quand il n'y a pas de bulle).
  t(!/ton="(vert|teal)"/.test(scenesSrc) && !/\.demo-etiquette\.is-(vert|teal)/.test(css), 'V aucune étiquette verte ni teal dans les films');
  const lecteur = (src.fichiers && src.fichiers[D + 'DemoLecteur.jsx']) || lire(D + 'DemoLecteur.jsx');
  t((!/<p className="demo-legende"/.test(lecteur) || /\{robot\.sans \? <p className="demo-legende"/.test(lecteur)) && /demo-robot-bulle[^>]*data-demo-legende/.test(lecteur), 'V la phrase du robot une seule fois (bulle, sinon légende)');
  // R
  t(R.aOffrir(undefined, 'vente') === false, 'R pas su ⇒ rien');
  t(R.aOffrir(null, 'vente') === true, 'R jamais proposée ⇒ proposée');
  t(R.aOffrir(null, 'vente', { exemple: true }) === false, 'R mode exemple ⇒ rien');
  const o = R.noterDemo(null, 'vente', 'offert', Date.parse('2026-12-20T10:00:00Z'));
  t(R.aOffrir(o, 'vente') === false, 'R proposée une fois ⇒ plus jamais');
  t(R.aOffrir(R.noterDemo(null, 'vente', 'vu'), 'vente') === false, 'R vue ⇒ plus proposée');
  t(R.aOffrir(o, 'achat') === true, 'R une démo proposée ne cache pas les autres');
  t(R.noterDemo(o, 'vente', 'offert', Date.parse('2026-12-25T10:00:00Z')).offert.vente === o.offert.vente, 'R première date gardée');
  t(R.aOffrir(null, 'inconnue') === false, 'R démo inconnue ⇒ rien');
  t(/attendre:\s*true/.test(offrir), 'R l’île attend les feuilles');
  t(/JOURS_NOUVEAU\s*=\s*30\b/.test(offrir) && /nouveau\(\)/.test(offrir), 'R seulement un compte de moins de 30 jours');
  const iSave = offrir.indexOf("save(CLE_DEMOS, noterDemo(v, id, 'offert'))"), iIle = offrir.indexOf('montrerIle({');
  t(iSave > 0 && iIle > iSave, 'R notée proposée AVANT l’île (jamais deux fois)');
  // F
  for (const id of R.IDS_DEMOS) {
    const d = S.DEMOS[id];
    if (!d) { ko.push('F démo absente : ' + id); continue; }
    t(d.duree >= 20000 && d.duree <= 40000, `F ${id} : 20 à 40 s`);
    t(d.etapes[0].t === 0, `F ${id} : commence à 0`);
    for (let k = 1; k < d.etapes.length; k++) t(d.etapes[k].t - d.etapes[k - 1].t >= 1500, `F ${id} : étape ${k} lisible (≥ 1,5 s)`);
    t(d.duree - d.etapes[d.etapes.length - 1].t >= 3000, `F ${id} : la dernière légende a 3 s`);
    for (const e of d.etapes) {
      t(new RegExp(`\\b${e.scene}:\\s*[A-Z]`).test(scenesSrc.slice(scenesSrc.indexOf('export const SCENES'))), `F ${id} : scène « ${e.scene} » dessinée`);
      t(!e.clic || !!e.vers, `F ${id} : un appui a une cible`);
      if (e.vers) {
        const pre = e.vers.replace(/-[a-z0-9]+$/, '-');
        t(scenesSrc.includes(`data-demo-cible="${e.vers}"`) || scenesSrc.includes(`cible="${e.vers}"`) || scenesSrc.includes(`'${pre}' + `) || scenesSrc.includes(`['${e.vers}',`), `F ${id} : cible « ${e.vers} » dessinée`);
      }
      t(typeof fr[e.legende] === 'string', `F ${id} : légende « ${e.legende} » traduite`);
      if (e.ile) t(typeof fr[e.ile.t0] === 'string' && typeof fr[e.ile.t1] === 'string', `F ${id} : île traduite`);
    }
    t(typeof fr['demo.titre.' + id] === 'string', `F ${id} : titre traduit`);
  }
  // E
  const m = /const ECRANS_DEMO = new Set\(\[([^\]]*)\]\)/.exec(app);
  const ecransApp = m ? m[1].split(',').map((x) => x.trim().replace(/"/g, '')).filter(Boolean).sort() : [];
  const ecransRegle = Object.keys(R.DEMO_DE).filter((k) => !['republier', 'favoris', 'scanner'].includes(k)).sort();
  t(ecransApp.join() === ecransRegle.join(), 'E les écrans d’App.jsx = la règle', { ecransApp, ecransRegle });
  for (const [f, id] of [['src/favorisPilote/PiloteFavoris.jsx', 'favoris'], ['src/ScannerRetrouver.jsx', 'scanner'], ['src/ecrans/Republier.jsx', 'republier']]) t(lire(f).includes(`offrirDemo('${id}')`), `E ${id} propose sa démo à la première ouverture`);
  // P
  for (const f of FICHIERS) {
    const s = (src.fichiers && src.fichiers[f]) || lire(f);
    const sans = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
    t(!/\bfetch\(|localStorage|sessionStorage|vmrCmd|envoyerGeste|postMessage/.test(sans), `P ${f} : aucune écriture ni commande`);
    const saves = sans.match(/\bsave\(([^,]+),/g) || [];
    t(saves.every((x) => /CLE_DEMOS/.test(x)), `P ${f} : seule vrm_demos_vues est rangée`);
  }
  // Le repère suit le vendeur d'un appareil à l'autre : il est dans SYNC_KEYS (ligne main), sinon la démo serait reproposée.
  { const app = (src.fichiers && src.fichiers['src/App.jsx']) || lire('src/App.jsx'); const m = /const SYNC_KEYS = \[([\s\S]*?)\n\];/.exec(app); t(!!m && /'vrm_demos_vues'/.test(m[1]), 'S vrm_demos_vues est synchronisée (SYNC_KEYS)'); }
  const donnees = lire(D + 'donnees.js');
  const mem = /MEMBRES = Object\.freeze\(\[([^\]]*)\]/.exec(donnees);
  t(mem && mem[1].split(',').every((x) => /_demo'$/.test(x.trim())), 'P pseudos inventés (« _demo »)');
  t(/CODE_RETRAIT = 'DEMO /.test(donnees), 'P code de retrait inventé (« DEMO »)');
  // L
  // (31 déc.) Une seule exception, depuis 43619477c8 : `src/demos/enCours.js`, le DRAPEAU « une page démo est ouverte » (les publications
  // de l'app attendent sa fermeture) — lu au démarrage par nature. Il reste un drapeau : aucun import, moins de 2 Ko. Tout autre module
  // des démos importé au démarrage est rouge, comme avant.
  { const statiques = (t) => [...t.matchAll(/^import[^\n]*['"]\.\/demos\/([^'"]+)['"]/gm)].map((x) => x[1]);
    const enCours = lire(D + 'enCours.js');
    const drapeau = !/^\s*import\b|\bimport\(/m.test(enCours) && Buffer.byteLength(enCours) < 2048;
    const hors = [...statiques(app), ...statiques(main)].filter((f) => !(f === 'enCours.js' && drapeau));
    t(!hors.length, 'L aucun import statique des démos au démarrage (seul le drapeau enCours.js, sans import)', hors.join(', ') || undefined); }
  t(/aLaDemandeFeuille\(\(\) => import\("\.\/demos\/DemoFeuille\.jsx"\)\)/.test(app), 'L la feuille de démo est à la demande');
  // M
  const reduit = css.slice(css.indexOf('prefers-reduced-motion'));
  t(css.includes('prefers-reduced-motion') && !/translate(?!X\(-50%\))|scale\(/.test(reduit.replace(/transform:\s*none/g, '')), 'M mouvement réduit : aucun déplacement');
  t(!/transition:[^;]*\b(width|height|top|left|margin|padding)\b/.test(css), 'M on n’anime que transform et opacity');
  return ko;
}

(async () => {
  const ko = await verifier(SRC);
  ko.forEach((k) => console.log('KO  ' + k));
  if (process.argv.includes('--mutation')) {
    const MUT = [
      ['pas su ⇒ proposée', 'regle', 'if (v === undefined || exemple) return false;', 'if (exemple) return false;'],
      ['proposée deux fois', 'regle', 'return !d.offert[id] && !d.vu[id];', 'return !d.vu[id];'],
      ['date écrasée', 'regle', "[id]: d[quoi][id] || new Date", '[id]: new Date'],
      ['film de 50 s', 'scen', 'duree: 22000,', 'duree: 50000,'],
      ['cible absente', 'scen', "vers: 'imprimer'", "vers: 'imprimer-x'"],
      ['légende absente', 'scen', "legende: 'demo.scanner.l1'", "legende: 'demo.scanner.l9'"],
    ];
    let tues = 0;
    for (const [nom, cle, de, vers] of MUT) {
      if (!SRC[cle].includes(de)) { console.log('KO  mutation introuvable : ' + nom); process.exitCode = 1; continue; }
      const k = await verifier({ ...SRC, [cle]: SRC[cle].replace(de, vers) });
      if (k.length) tues++; else { console.log('KO  mutation survivante : ' + nom); process.exitCode = 1; }
    }
    const autres = [
      ['île sans attente', { offrir: lire(D + 'offrir.js').replace('attendre: true', 'attendre: false') }],
      ['mouvement réduit qui glisse', { css: lire(D + 'demos.css') + '\n@media (prefers-reduced-motion: reduce){ .x{ transform: translateY(8px) } }' }],
      ['étiquette verte', { scenes: lire(D + 'DemoScenes.jsx').replace('<Etiquette>', '<Etiquette ton="vert">') }],
      ['phrase en double', { fichiers: { [D + 'DemoLecteur.jsx']: lire(D + 'DemoLecteur.jsx').replace('{robot.sans ? <p className="demo-legende"', '{true ? <p className="demo-legende"') } }],
      ['une écriture dans le lecteur', { fichiers: { [D + 'DemoLecteur.jsx']: lire(D + 'DemoLecteur.jsx') + '\nfetch("/rest/v1/app_data");' } }],
    ];
    for (const [nom, sub] of autres) { const k = await verifier({ ...SRC, ...sub }); if (k.length) tues++; else { console.log('KO  mutation survivante : ' + nom); process.exitCode = 1; } }
    console.log(`mutations tuées : ${tues}/${MUT.length + autres.length}`);
  }
  if (ko.length) { console.log(`❌ audit-demos : ${ko.length} rouge(s)`); process.exit(1); }
  if (!process.exitCode) console.log('✅ audit-demos : les règles, les films et le câblage tiennent');
})();
