// ════════════════════════════════════════════════════════════════════════════
//  audit-accueil-unique — UN compte neuf voit UNE carte d'accueil (18 déc., B3)
//
//  Revue des experts (18 déc.) : « Compte neuf : quatre accueils empilés »
//  (« Configure VRM », « Démarrer 1 sur 3 » qui affiche l'étape 2, « Importer »,
//  « Exemples », plus une visite guidée par-dessus), avec deux boutons pleins.
//  Décision de Julien (18 déc., « applique tout ») : une seule carte, un seul
//  plein, « Étape 2 sur 3 » ; la visite guidée ne part plus seule par-dessus.
//
//  Juge la RÈGLE, rendue (esbuild + react-dom/server) et lue dans App.jsx :
//   U1 la carte du parcours, à l'étape 2 sur 3, dit « Étape 2 sur 3 » (jamais
//      « 1 sur 3 » au-dessus de l'étape 2) ;
//   U2 elle porte UN seul bouton plein ;
//   U3 « Ma configuration » à reprendre est un lien DANS la carte (jamais un second plein) ;
//   U4 `CarteParcoursApp` ne pose plus « Configure VRM » à côté de la carte du
//      parcours (seulement quand la carte se tait, `cachee`) ;
//   U5 la fin de Bienvenue d'un compte neuf note la visite vue (elle ne part
//      pas seule par-dessus) — fermer ET terminer passent par la même fin.
//  `--mutation` : réaffaiblit chaque règle ⇒ l'audit DOIT être rouge.
//  Aucune donnée réelle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const R = path.join(__dirname, '..');
const { sourceApp } = require('./_source-app.cjs');
const MUTATION = process.argv.includes('--mutation');

async function rendreCarte(sourceParcours, plus = {}) {
  const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
  const sortie = path.join(R, 'src', `__audit-accueil-unique-${process.pid}.cjs`);   // jamais écrit : compilé en mémoire
  const res = await esbuild.build({
    stdin: { contents: sourceParcours, resolveDir: path.join(R, 'src'), sourcefile: 'ParcoursArrivee.jsx', loader: 'jsx' },
    bundle: true, write: false, platform: 'node', format: 'cjs', outfile: sortie, jsx: 'automatic',
    loader: { '.css': 'empty', '.png': 'empty', '.svg': 'empty', '.woff2': 'empty' }, external: ['react', 'react-dom'], logLevel: 'silent',
    nodePaths: [path.join(R, 'node_modules')],
  });
  global.window = global.window || { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }), innerWidth: 390, addEventListener() {}, removeEventListener() {} };
  const React = require(path.join(R, 'node_modules', 'react'));
  const RDS = require(path.join(R, 'node_modules', 'react-dom', 'server'));
  const Module = require('module');
  const mod = new Module(sortie, module);
  mod.filename = sortie; mod.paths = Module._nodeModulePaths(R);
  mod._compile(res.outputFiles[0].text, sortie);
  const { CarteParcours } = mod.exports;
  const etat = {
    total: 3, faites: 1, courante: 'extension', fini: false,
    etapes: [
      { cle: 'compte', etat: 'fait', titre: 'Ton compte', court: 'Ton compte' },
      { cle: 'extension', etat: 'afaire', titre: 'Installe l’extension', court: 'L’extension', pourquoi: 'Ajoute l’extension.' },
      { cle: 'vinted', etat: 'afaire', titre: 'Ouvre Vinted', court: 'Vinted', pourquoi: 'Ouvre Vinted.' },
    ],
  };
  const err0 = console.error; console.error = () => {};
  try {
    return RDS.renderToStaticMarkup(React.createElement(CarteParcours, { etat, mode: 'etape', onContinuer() {}, onPlusTard() {}, onImporter() {}, onExemple() {}, ...plus }));
  } finally { console.error = err0; }
}

const texte = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#x27;|&#39;/g, '\'').replace(/&amp;/g, '&').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ');

// Le corps d'une fonction de premier niveau (accolades équilibrées), lue dans App.jsx.
function corps(src, entete) {
  const i = src.indexOf(entete);
  if (i < 0) return '';
  let k = src.indexOf(') {', i) + 2, n = 0;
  for (let j = k; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}') { n--; if (!n) return src.slice(i, j + 1); } }
  return '';
}

async function cas({ parcours, app }) {
  const fautes = [];
  const dit = (c, m) => { if (!c) fautes.push(m); };
  const html = await rendreCarte(parcours);
  const t = texte(html);
  // U1
  dit(/Étape 2 sur 3/.test(t) && !/\b1 sur 3\b/.test(t), `U1 la carte de l'étape 2 dit « Étape 2 sur 3 » (${(t.match(/(?:Étape )?\d sur \d/) || [''])[0]})`);
  // U2
  const pleins = (html.match(/vrm-b-primaire|data-n-variante="plein"|sb-btn-plein|n-v4-plein/g) || []).length;
  dit(pleins === 1, `U2 un seul bouton plein (${pleins})`);
  // U3 « Ma configuration » à reprendre : un lien DANS la carte, jamais un second plein.
  const html2 = await rendreCarte(parcours, { configuration: { etat: 'plustard', ouvrir() {} } });
  const pleins2 = (html2.match(/vrm-b-primaire|data-n-variante="plein"|sb-btn-plein|n-v4-plein/g) || []).length;
  dit(/data-reprendre-configuration="plustard"[\s\S]*data-configuration-ouvrir/.test(html2) && pleins2 === 1, `U3 « Ma configuration » est un lien dans la carte, un seul plein (${pleins2})`);
  // U4
  const cpa = corps(app, 'function CarteParcoursApp(');
  const reprises = (cpa.match(/<ReprendreConfiguration\s*\/>/g) || []).length;
  // (22 déc., premier résultat) Elle vient APRÈS le reste (ses chiffres d'abord), toujours seulement quand la carte se tait.
  const seuleCachee = /if \(mode === 'cachee'\) return <>\{sinon\}<ReprendreConfiguration\/>/.test(cpa);
  dit(cpa && reprises === 1 && seuleCachee, `U4 « Configure VRM » seulement quand la carte du parcours se tait (${reprises} pose(s))`);
  // U5
  const fin = /const finBienvenue=\(\)=>\{[\s\S]{0,400}?if\(premierJour&&!load\(CLE_VISITE,null\)\)\{ save\(CLE_VISITE,/.test(app);
  const ferme = /<GardeEcran nom="bienvenue" feuille onFermer=\{finBienvenue\}>/.test(app);
  const termine = /onTerminer=\{\(\)=>\{ finBienvenue\(\);/.test(app);
  dit(fin && ferme && termine, `U5 la fin de Bienvenue d'un compte neuf note la visite vue (fin ${fin}, fermer ${ferme}, terminer ${termine})`);
  return fautes;
}

(async () => {
  const parcours = fs.readFileSync(path.join(R, 'src', 'ParcoursArrivee.jsx'), 'utf8');
  const app = sourceApp();
  if (MUTATION) {
    const mut = [
      ['U1', { parcours: parcours.replace("trOu('dm.rang', 'Étape {n} sur {total}', { n: i + 1, total: etat.total })", '`${etat.faites} sur ${etat.total}`'), app }],
      ['U3', { parcours: parcours.replace('<BoutonBase variante="discret" data-configuration-ouvrir=""', '<BoutonBase variante="primaire" data-configuration-ouvrir=""'), app }],
      ['U4', { parcours, app: app.replace('  return (<>\n    <CarteParcours etat={etat} mode={mode}', '  return (<>\n    <ReprendreConfiguration/>\n    <CarteParcours etat={etat} mode={mode}') }],
      ['U5', { parcours, app: app.replace('<GardeEcran nom="bienvenue" feuille onFermer={finBienvenue}>', '<GardeEcran nom="bienvenue" feuille onFermer={()=>setBienvenue(false)}>') }],
    ];
    let ok = true;
    for (const [nom, m] of mut) {
      if (m.parcours === parcours && m.app === app) { console.log(`❌ mutation ${nom} : rien remplacé`); ok = false; continue; }
      const f = await cas(m);
      if (f.some((x) => x.startsWith(nom))) console.log(`✅ mutation ${nom} : rouge`); else { console.log(`❌ mutation ${nom} : reste vert`); ok = false; }
    }
    process.exit(ok ? 0 : 1);
  }
  const fautes = await cas({ parcours, app });
  for (const f of fautes) console.log('❌ ' + f);
  console.log(fautes.length ? `❌ audit-accueil-unique : ${fautes.length} rouge(s)` : '✅ audit-accueil-unique : une carte, un plein, « Étape 2 sur 3 », aucune visite par-dessus');
  process.exit(fautes.length ? 1 : 0);
})().catch((e) => { console.log('❌ audit-accueil-unique a levé : ' + (e && e.stack || e)); process.exit(1); });
