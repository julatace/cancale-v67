// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'ÉCRAN VRAI DERRIÈRE SA COPIE, À L'OUVERTURE (29 nov., lot vitesse-4).
//  Récit et mesures : docs/passation/2026-11-29-vitesse-4.md.
//
//  Mesuré (banc iphone-rapide, 1512, ouverture au chaud, ×4) : l'écran vrai d'Aujourd'hui, monté caché derrière sa copie
//  dès 3,6 s, se rendait une dizaine de fois pendant que la liste des comptes attendait son tour sur le fil (lue par la base
//  à 2,5 s, reçue par la page à 6,2 s) ; puis, Ma journée gelée tant qu'elle est cachée gardait les lignes de chargement de
//  « À faire » — l'écran ne se concluait « peint » qu'au plafond, 6 s après ses données. Ce que l'audit tient, EXÉCUTÉ
//  (le vrai src/AttenteEcran.jsx, esbuild + React, Chromium) :
//    A. derrière une copie, l'écran vrai n'est MONTÉ qu'une fois les comptes et le nuage de la coque là (avant : à l'image
//       suivante) ; sans copie, il est monté tout de suite ;
//    B. un hôte VIDE (l'écran vrai pas encore rendu) n'est jamais conclu « peint » : la copie reste jusqu'à son contenu,
//       et un contenu qui arrive avec ses lignes de chargement ne prend pas la place de la copie ;
//    C. un écran qui se dit EN LECTURE (`useLectureEcran`) ne prend pas la place de sa copie ; sa lecture finie, il la prend ;
//       sans copie, la lecture ne retient rien ;
//    D. (source) Ma journée cachée se recalcule quand « À faire » est rangé et quand elle sort de sa lecture (clé du gel),
//       et se dit en lecture pendant sa lecture (`chargementJournee`, la règle de son `loading`) ;
//    E. (source) un morceau d'écran encore en route (`MorceauAttente`, son squelette `.vrm-skeleton`) dit l'écran en lecture.
//  `node scripts/audit-attente-copie.cjs` · `--mutation` (chaque règle affaiblie doit rougir).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const NM = path.join(RACINE, 'node_modules');
const lire = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, a) => a + ' '.repeat(m.length - a.length));

// D. La source de Ma journée (la règle, commentaires retirés).
function regleSource(compta, app) {
  const s = sansCommentaires(compta);
  const def = [];
  const morceau = /function MorceauAttente\(\{ feuille = false(?:, ecran = null)? \}\) \{([\s\S]*?)\n\}/.exec(sansCommentaires(app));
  if (!morceau || !/useLectureEcran\(!feuille\);/.test(morceau[1])) def.push('E un morceau d\'écran encore en route (MorceauAttente) ne dit pas l\'écran en lecture : derrière sa copie, son squelette prendrait sa place');
  const gel = /if \(!ecranMontre && g && ([^\n]*?)\) return g\.el;/.exec(s);
  if (!gel) def.push('D le gel de Ma journée est introuvable');
  else {
    if (!/g\.alertesLues === alertesLues/.test(gel[1])) def.push('D le gel de Ma journée ne se recalcule pas quand « À faire » est rangé (alertesLues)');
    if (!/g\.chargement === chargementJournee/.test(gel[1])) def.push('D le gel de Ma journée ne se recalcule pas à la fin de sa lecture');
  }
  if (!/gelJournee\.current = ecranMontre \? null : \{[^}]*alertesLues[^}]*chargement: chargementJournee/.test(s)) def.push('D le gel ne retient pas alertesLues / chargement');
  if (!/useLectureEcran\(chargementJournee\);/.test(s)) def.push('D Ma journée ne se dit pas en lecture pendant sa lecture (`chargementJournee`)');
  if (!/const chargementJournee = curSub==='journee' && accounts\.length>0 && sales\.items===null && buys\.items===null && listings\.items===null && convs\.items===null;/.test(s)) def.push('D `chargementJournee` n\'est plus la règle de `loading` de Ma journée');
  if (!/const loading = accounts\.length>0 && sales\.items===null && buys\.items===null && listings\.items===null && convs\.items===null;/.test(s)) def.push('D `loading` de Ma journée a changé : `chargementJournee` doit suivre');
  return def;
}

async function executer(attenteSrc) {
  const { chromium } = require(path.join(NM, 'playwright'));
  const esbuild = require(path.join(NM, 'esbuild'));
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-attente-copie-'));
  const src = attenteSrc
    .replace(/from '\.\/Squelette\.jsx'/, "from './stub-squelette.jsx'")
    .replace(/from '\.\/drapeauxRacine\.js'/, "from './stub-drapeaux.js'")
    .replace(/from '\.\/copieEcran\.js'/, "from './stub-copie.js'")
    .replace(/from '\.\/lecturesEcran\.js'/, "from './stub-lectures-ecran.js'")   // (10 déc., chargement-rapide)
    .replace(/from '\.\/baseJoignable\.js'/, "from './stub-base.js'").replace(/from '\.\/(horsLigneEtat|horsLigneRegle)\.js'/g, (m, n) => `from ${JSON.stringify(require('path').join(__dirname, '..', 'src', n + '.js'))}`);   // (17 déc., etats-erreur) la base répond, ici
  fs.writeFileSync(path.join(d, 'AttenteEcran.jsx'), src);
  fs.writeFileSync(path.join(d, 'stub-squelette.jsx'), "import React from 'react'; export function Squelette(p) { return <div className=\"squelette-banc\" data-demarrage-attente=\"\"><span className=\"vrm-sq-barre\" style={{display:'block',height:10,width:100}}/></div>; }");
  fs.writeFileSync(path.join(d, 'stub-drapeaux.js'), 'export function rafraichirDrapeaux() {}');
  fs.writeFileSync(path.join(d, 'stub-copie.js'), "export const MUTATION_COPIE = '';");
  fs.writeFileSync(path.join(d, 'stub-lectures-ecran.js'), 'export function noterEcranPret() {}');
  fs.writeFileSync(path.join(d, 'stub-base.js'), 'export const useBaseKO = () => false;');
  fs.writeFileSync(path.join(d, 'entree.jsx'), `
import React from 'react'; import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom';
import * as A from './AttenteEcran.jsx';
const { AttenteEcran } = A; const useLectureEcran = A.useLectureEcran || (() => {});   // l'arbre d'avant ne l'a pas : il est jugé sur ce qu'il fait
window.journal = { montes: 0 };
function Enfant({ mode }) {
  React.useEffect(() => { window.journal.montes++; }, []);
  useLectureEcran(mode.lecture);
  if (mode.vide) return null;
  return <div style={{ height: 300 }}>{mode.brique ? <span className="vrm-sq-barre" style={{ display: 'block', height: 12, width: 80 }}/> : 'contenu'}</div>;
}
const Copie = () => <div id="copie">copie</div>;
let poser = null;
function Banc() {
  const [e, setE] = React.useState(window.depart);
  poser = setE;
  return <AttenteEcran key={e.cle} ecran="banc" memoire={e.cle} attendus={['comptes', 'nuage']} donnees={e.donnees} instantane={e.copie ? <Copie/> : null}>
    <Enfant mode={e.mode}/>
  </AttenteEcran>;
}
window.changer = (f) => flushSync(() => poser((x) => ({ ...x, ...f(x) })));
window.etat = () => { const a = document.querySelector('.vrm-attente'); return { attente: a && a.getAttribute('data-attente'), montes: window.journal.montes, copie: !!document.getElementById('copie') }; };
window.lancer = (depart) => { window.depart = depart; window.journal = { montes: 0 }; const r = document.getElementById('r'); r.innerHTML = ''; const h = document.createElement('div'); r.appendChild(h); createRoot(h).render(<Banc/>); };
`);
  esbuild.buildSync({ entryPoints: [path.join(d, 'entree.jsx')], bundle: true, outfile: path.join(d, 'e.js'), loader: { '.jsx': 'jsx', '.js': 'jsx' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [NM], logLevel: 'error' });
  fs.writeFileSync(path.join(d, 'index.html'), '<!doctype html><meta charset="utf-8"><style>.vrm-attente{position:relative}.vrm-attente-cache{position:absolute;left:0;right:0;top:0;height:0;overflow:hidden;visibility:hidden}</style><div id="r"></div><script src="e.js"></script>');
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const def = [];
  const attendre = (pg, ms) => pg.waitForTimeout(ms);
  try {
    const pg = await (await nav.newContext({ viewport: { width: 800, height: 900 } })).newPage();
    await pg.goto('file://' + path.join(d, 'index.html'));
    const lancer = (o) => pg.evaluate((o) => window.lancer(o), o);
    const etat = () => pg.evaluate(() => window.etat());
    const changer = (code) => pg.evaluate(code);
    // A. Derrière une copie, comptes pas encore lus : pas monté ; comptes là : monté.
    await lancer({ cle: 'a1', copie: true, donnees: { comptes: undefined, nuage: true }, mode: {} });
    await attendre(pg, 400);
    let e = await etat();
    if (e.montes !== 0) def.push('A derrière sa copie, l\'écran vrai est monté avant les comptes de la coque');
    if (!e.copie) def.push('A la copie n\'est pas montrée pendant l\'attente');
    await changer(() => window.changer(() => ({ donnees: { comptes: true, nuage: true } })));
    await attendre(pg, 400);
    e = await etat();
    if (e.montes !== 1) def.push('A comptes et nuage là, l\'écran vrai n\'est pas monté (' + e.montes + ')');
    if (e.attente !== 'pret') def.push('A comptes et nuage là, écran rempli, il ne prend pas la place de sa copie (' + e.attente + ')');
    // A'. Sans copie : monté tout de suite, même sans les comptes.
    await lancer({ cle: 'a2', copie: false, donnees: { comptes: undefined, nuage: true }, mode: {} });
    await attendre(pg, 200);
    e = await etat();
    if (e.montes !== 1) def.push('A sans copie, l\'écran vrai attend les comptes pour être monté (il ne doit pas)');
    // B. Hôte vide (l'écran vrai pas encore rendu) : jamais « peint » ; son contenu arrive avec une ligne de chargement : la copie reste.
    await lancer({ cle: 'b1', copie: true, donnees: { comptes: true, nuage: true }, mode: { vide: true } });
    await attendre(pg, 500);
    e = await etat();
    if (e.attente === 'pret') def.push('B un hôte VIDE a été conclu « peint » : la copie a cédé la place à rien');
    await changer(() => window.changer(() => ({ mode: { brique: true } })));
    await attendre(pg, 400);
    e = await etat();
    if (e.attente === 'pret') def.push('B un écran avec ses lignes de chargement a pris la place de sa copie');
    await changer(() => window.changer(() => ({ mode: {} })));
    await attendre(pg, 400);
    e = await etat();
    if (e.attente !== 'pret') def.push('B l\'écran rempli ne prend pas la place de sa copie (' + e.attente + ')');
    // C. En lecture : la copie reste ; lecture finie : l'écran prend sa place.
    await lancer({ cle: 'c1', copie: true, donnees: { comptes: true, nuage: true }, mode: { lecture: true } });
    await attendre(pg, 500);
    e = await etat();
    if (e.attente === 'pret') def.push('C un écran EN LECTURE a pris la place de sa copie');
    await changer(() => window.changer(() => ({ mode: { lecture: false } })));
    await attendre(pg, 400);
    e = await etat();
    if (e.attente !== 'pret') def.push('C la lecture finie, l\'écran ne prend pas la place de sa copie (' + e.attente + ')');
    // C'. (30 nov., apparition fluide) Sans copie, la lecture retient AUSSI l'écran (son squelette reste : il arrive d'un bloc,
    // complet), mais BORNÉE : au plus PLAFOND_PEINT_MS + PLAFOND_LECTURE_MS après ses données — jamais un écran bloqué.
    await lancer({ cle: 'c2', copie: false, donnees: { comptes: true, nuage: true }, mode: { lecture: true } });
    await attendre(pg, 500);
    e = await etat();
    if (e.attente === 'pret') def.push('C sans copie, un écran EN LECTURE s\'est montré à moitié (il doit garder son attente, bornée)');
    await attendre(pg, 4200);
    e = await etat();
    if (e.attente !== 'pret' && e.attente !== 'plafond') def.push('C sans copie, la lecture retient l\'écran au-delà de sa borne (' + e.attente + ')');
  } finally { await nav.close(); fs.rmSync(d, { recursive: true, force: true }); }
  return def;
}

const MUTATIONS = [
  ['A montage sans attendre les comptes', 'src/AttenteEcran.jsx', (s) => s.replace("const coquePrete = !donnees ||", 'const coquePrete = true ||')],
  ['B hôte vide conclu peint', 'src/AttenteEcran.jsx', (s) => s.replace('try { return el.scrollHeight > 0; }', 'try { return true; }')],
  ['C la lecture ne retient plus', 'src/AttenteEcran.jsx', (s) => s.replace('const retenuParLecture = () => avecInstantaneRef.current && lectures.current.size > 0;', 'const retenuParLecture = () => false;')],
  ['C la lecture retient aussi sans copie', 'src/AttenteEcran.jsx', (s) => s.replace('const retenuParLecture = () => avecInstantaneRef.current && lectures.current.size > 0;', 'const retenuParLecture = () => lectures.current.size > 0;')],
  ['D gel sans alertesLues', 'src/ecrans/Comptabilite.jsx', (s) => s.replace(' && g.alertesLues === alertesLues', '')],
  ['D Ma journée ne se dit plus en lecture', 'src/ecrans/Comptabilite.jsx', (s) => s.replace('useLectureEcran(chargementJournee);', 'useLectureEcran(false);')],
  ['E un morceau en route ne se dit plus en lecture', 'src/App.jsx', (s) => s.replace('  useLectureEcran(!feuille);\n', '')],
];

async function juger(srcs) {
  return [...regleSource(srcs['src/ecrans/Comptabilite.jsx'], srcs['src/App.jsx']), ...(await executer(srcs['src/AttenteEcran.jsx']))];
}

(async () => {
  const srcs = { 'src/AttenteEcran.jsx': lire('src/AttenteEcran.jsx'), 'src/ecrans/Comptabilite.jsx': lire('src/ecrans/Comptabilite.jsx'), 'src/App.jsx': lire('src/App.jsx') };
  if (process.argv.includes('--mutation')) {
    let ok = true;
    for (const [nom, f, m] of MUTATIONS) {
      const s2 = { ...srcs, [f]: m(srcs[f]) };
      if (s2[f] === srcs[f]) { console.log('  ✗ mutation sans effet : ' + nom); ok = false; continue; }
      const def = await juger(s2).catch((e) => ['erreur ' + e.message]);
      console.log((def.length ? '  ✓ rouge : ' : '  ✗ VERT : ') + nom + (def.length ? ' — ' + def[0] : ''));
      if (!def.length) ok = false;
    }
    console.log(ok ? 'audit-attente-copie --mutation : chaque règle affaiblie rougit.' : 'audit-attente-copie --mutation : une mutation passe.');
    process.exit(ok ? 0 : 1);
  }
  const def = await juger(srcs);
  if (def.length) { console.log('audit-attente-copie : ' + def.length + ' défaut(s)'); for (const x of def) console.log('  ✗ ' + x); process.exit(1); }
  console.log('audit-attente-copie : vert (montage après les comptes derrière la copie, hôte vide jamais peint, lecture qui retient, gel de Ma journée).');
})().catch((e) => { console.error(e); process.exit(1); });
