// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — revue de l'écran « Menu » (29 déc.)
//  Juge les RÈGLES corrigées, exécutées quand c'est possible (esbuild + react-dom/server,
//  un faux React minimal pour les crochets), lues dans le code sinon (commentaires retirés) :
//   P1 « Publications en attente » : le nombre gardé sur l'appareil n'est jamais montré comme lu ;
//   P2 une relecture ratée ⇒ « pas su » (null), jamais le vieux nombre ;
//   P3 un signal forcé (« aussifile ») pendant une lecture est relu après elle ;
//   T1 la tuile du Menu rend `point` (sans nombre) et `nouveaux` (sans pastille) ;
//   C1 la feuille du Menu ratée ⇒ promesse REJETÉE (jamais un Menu sans styles) ;
//   V1 la feuille de l'extension, jamais vue / pas sue / sans compte ⇒ un geste « Brancher VRM » ;
//   N1 le nom de la carte du compte (Menu, colonne, aria-label) = `nomCoque.texte` seul (« Masquer mon nom ») ;
//   B1 un écran de la barre d'origine RETIRÉ de SA barre est « ouvert depuis le Menu » (‹ Menu) ;
//   D1 le dernier toucher gagne : une entrée ouverte tout de suite annule la demande d'écran en vol ;
//   A1 « Automatismes » sans extension prête ⇒ l'écran Automatismes de VRM ; Favoris se tait sans Vinted ni Vestiaire ;
//   M1 Menu : réglages rendus seulement s'ils ont des rangées, sans attendre les sites ; attente des sites au module ;
//      Notifications et Recherche dans UN groupe ;
//   S1 CSS (couche gagnante) : pas de tuile orpheline au téléphone, « Automatisations » réduit, pastille au bout de la ligne ;
//   I1 de « Meine Plattformen » (= le groupe « Plattformen »), es/it « … foto ».
//  `--mutation` : réaffaiblit chaque règle ⇒ l'audit DOIT être rouge. Aucune donnée réelle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), Module = require('module');
const R = path.resolve(__dirname, '..');
const { sansCommentaires } = require('./_sans-commentaires.cjs');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const MUTATION = process.argv.includes('--mutation');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let rouges = 0;
const ok = (nom, cond, detail = '') => { if (cond) console.log('  ✓ ' + nom); else { rouges++; console.log('  ✗ ' + nom + (detail ? ' — ' + detail : '')); } };

// Charge un module de src/ compilé en mémoire ; `stubs` : nom de fichier (basename) ⇒ texte du module de remplacement.
async function charger(rel, { stubs = {}, texte = null, fauxReact = false } = {}) {
  const plugin = { name: 'stubs', setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => {
      const base = path.basename(a.path);
      if (fauxReact && (a.path === 'react' || a.path === 'react/jsx-runtime')) return { path: 'react', namespace: 'stub' };
      if (Object.prototype.hasOwnProperty.call(stubs, base)) return { path: base, namespace: 'stub' };
      if (/\.css$/.test(a.path)) return { path: base, namespace: 'vide' };
      return undefined;
    });
    b.onLoad({ filter: /.*/, namespace: 'stub' }, (a) => ({ contents: a.path === 'react' ? FAUX_REACT : stubs[a.path], loader: 'jsx', resolveDir: path.join(R, 'src') }));
    b.onLoad({ filter: /.*/, namespace: 'vide' }, () => ({ contents: '', loader: 'js' }));
  } };
  const res = await esbuild.build({
    ...(texte != null ? { stdin: { contents: texte, resolveDir: path.dirname(path.join(R, rel)), sourcefile: path.basename(rel), loader: 'jsx' } } : { entryPoints: [path.join(R, rel)] }),
    bundle: true, write: false, platform: 'node', format: 'cjs', outfile: path.join(R, 'src', '__audit-menu.cjs'), jsx: 'automatic',
    loader: { '.png': 'empty', '.svg': 'empty', '.woff2': 'empty' }, external: fauxReact ? [] : ['react', 'react-dom'], logLevel: 'silent', plugins: [plugin],
    nodePaths: [path.join(R, 'node_modules')],
  });
  const f = path.join(R, 'src', '__audit-menu.cjs');
  const mod = new Module(f, module); mod.filename = f; mod.paths = Module._nodeModulePaths(R);
  mod._compile(res.outputFiles[0].text, f);
  return mod.exports;
}
// Un React minimal pour exécuter un crochet hors navigateur : useState rend la valeur et un poseur qui la note ; useEffect s'exécute tout de suite.
const FAUX_REACT = `
const etat = globalThis.__fauxReact = globalThis.__fauxReact || { vals: [] };
export function useState(i) { const v = typeof i === 'function' ? i() : i; const k = etat.vals.length; etat.vals.push(v); return [v, (x) => { etat.vals[k] = typeof x === 'function' ? x(etat.vals[k]) : x; }]; }
export function useEffect(f) { f(); }
export const useMemo = (f) => f(), useCallback = (f) => f, useRef = (v) => ({ current: v }), useId = () => 'id';
export const jsx = () => null, jsxs = () => null, Fragment = 'f';
const React = { useState, useEffect, useMemo, useCallback, useRef, useId, createElement: () => null, Fragment };
export default React;`;

function globauxNavigateur() {
  const ecouteurs = {};
  const magasin = new Map();
  global.localStorage = { getItem: (k) => (magasin.has(k) ? magasin.get(k) : null), setItem: (k, v) => magasin.set(k, String(v)), removeItem: (k) => magasin.delete(k) };
  global.window = { addEventListener: (t, f) => { (ecouteurs[t] = ecouteurs[t] || []).push(f); }, removeEventListener() {}, dispatchEvent() {} };
  global.document = { visibilityState: 'visible', addEventListener() {}, removeEventListener() {} };
  return { ecouteurs, magasin };
}
const attendre = (ms = 0) => new Promise((r) => setTimeout(r, ms));

async function publications() {
  console.log('Publications en attente (src/enAttente/publicationsEntree.jsx)');
  let src = lire('src/enAttente/publicationsEntree.jsx');
  if (MUTATION) {
    src = src.replace('const [n, setN] = React.useState(() => nb);', 'const [n, setN] = React.useState(() => (nb == null ? memoire() : nb));')
      .replace("if (!lu) { poserNbPublications(null); luA = 0; }", 'if (!lu) { }')
      .replace('if (enVol) { if (force) relireApres = true; return; }', 'if (enVol) return;');
  }
  const { ecouteurs, magasin } = globauxNavigateur();
  magasin.set('vrm_local_owner', 'u1'); magasin.set('vrm_pub_n', JSON.stringify({ o: 'u1', n: 3 }));
  const reponses = []; let appels = 0;
  global.__fileAussi = async () => { appels++; const r = reponses.shift(); return typeof r === 'function' ? r() : r; };
  const M = await charger('src/enAttente/publicationsEntree.jsx', { texte: src, fauxReact: true, stubs: {
    'fileAussiApp.js': 'export const lireFileAussi = (m) => globalThis.__fileAussi(m);',
    'publications.js': 'export const pbNombre = (j) => j.n;',
    'index.js': 'export const tr = (k) => k;', 'Groupe.jsx': 'export const Groupe = () => null;', 'Rangee.jsx': 'export const Rangee = () => null;', 'icones.jsx': 'export const Glyphe = () => null;',
  } });
  globalThis.__fauxReact.vals = [];
  const n0 = M.useNbPublications();
  ok('P1 le nombre gardé sur l\'appareil (3, hier) n\'est pas montré comme lu', n0 !== 3, 'premier rendu = ' + n0);
  M.poserModulePublications({});
  const aussifile = () => (ecouteurs['vrm:ext'] || []).forEach((f) => f({ detail: { quoi: 'aussifile' } }));
  reponses.push({ n: 3 }); aussifile(); await attendre(20);
  let vu = null; const ab = (v) => { vu = v; };
  globalThis.__fauxReact.vals = []; M.useNbPublications(); const k = globalThis.__fauxReact.vals.length - 1; void ab;
  ok('P1b une lecture réussie pose son nombre (3)', globalThis.__fauxReact.vals[k] === 3, 'vu ' + globalThis.__fauxReact.vals[k]);
  reponses.push(null); aussifile(); await attendre(20);
  globalThis.__fauxReact.vals = []; vu = M.useNbPublications();
  ok('P2 relecture ratée ⇒ pas su (null), jamais le vieux 3', vu === null, 'vu ' + vu);
  // P3 : un signal pendant une lecture en vol.
  let lacher; const tenue = new Promise((r) => { lacher = r; });
  appels = 0; reponses.push(() => tenue.then(() => ({ n: 1 }))); reponses.push({ n: 2 });
  aussifile(); await attendre(5); aussifile(); await attendre(5); lacher(); await attendre(30);
  globalThis.__fauxReact.vals = []; vu = M.useNbPublications();
  ok('P3 « aussifile » pendant une lecture ⇒ relu après elle (2 lectures, nombre 2)', appels === 2 && vu === 2, 'appels ' + appels + ', vu ' + vu);
}

async function tuile() {
  console.log('Tuile du Menu (src/natif/GrilleMenu.jsx)');
  let src = lire('src/natif/GrilleMenu.jsx');
  if (MUTATION) src = src.replace("{pastille || point || !nouveaux ? null : <span className=\"n-tuile-menu-nouveau\" data-n-tuile-nouveau=\"\">{nouveaux}</span>}", '').replace(': point ? <span className="n-tuile-menu-point"', ': false ? <span className="n-tuile-menu-point"');
  const M = await charger('src/natif/GrilleMenu.jsx', { texte: src });
  const React = require(path.join(R, 'node_modules', 'react'));
  const RDS = require(path.join(R, 'node_modules', 'react-dom', 'server'));
  const html = (p) => RDS.renderToStaticMarkup(React.createElement(M.TuileMenu, { libelle: 'E-mails', onChoisir() {}, ...p }));
  ok('T1 un badge `true` dessine le point (sans nombre)', /data-n-tuile-point/.test(html({ point: true, libellePoint: 'À voir' })));
  ok('T1b « Nouveau » est dessiné sans pastille', /data-n-tuile-nouveau[^>]*><b>Nouveau<\/b>/.test(html({ nouveaux: React.createElement('b', null, 'Nouveau') })));
  ok('T1c une pastille gagne (ni point ni « Nouveau » à côté)', !/data-n-tuile-(point|nouveau)/.test(html({ pastille: 3, point: true, nouveaux: React.createElement('b', null, 'Nouveau') })));
}

async function cssMenu() {
  console.log('Feuille du Menu (src/natif/cssArgentV4.js)');
  let src = lire('src/natif/cssArgentV4.js');
  if (MUTATION) src = src.replace('(e) => { promesseMenu = null; throw e; }', '() => { promesseMenu = null; }');
  const M = await charger('src/natif/cssArgentV4.js', { texte: src, stubs: { 'v4-menu.css': 'throw new Error("404");', 'v4-argent.css': '', 'refonte-onglets.css': '' } });
  let rejetee = false; try { await M.chargerCssMenuV4(); } catch (_) { rejetee = true; }
  ok('C1 feuille ratée ⇒ promesse rejetée (le Menu ne se dessine pas sans elle)', rejetee && M.cssMenuV4Pret() === false);
  const menu = sansCommentaires(lire('src/ecrans/EcransRares.jsx'));
  ok('C1b le Menu dit « pas pu se charger » + Réessayer', /cssRate \?[\s\S]{0,300}?tr\('menu\.pasCharge'\)[\s\S]{0,400}?tr\('menu\.reessayer'\)/.test(MUTATION ? menu.replace("tr('menu.pasCharge')", "''") : menu));
}

async function voyant() {
  console.log('Feuille de l\'extension (src/etatExtension/FeuilleVoyant.jsx, sa règle exécutée)');
  let src = lire('src/etatExtension/FeuilleVoyant.jsx');
  if (MUTATION) src = src.replace('{bouton || sit.code', '{false && sit.code');
  const M = await charger('src/etatExtension/FeuilleVoyant.jsx', { texte: src, stubs: {
    'index.js': "import React from 'react'; export const tr = (k) => k; export const localeCourante = () => 'fr'; const boite = ({ children, attrs }) => React.createElement('div', attrs, children); export const Feuille = boite, Groupe = boite, Rangee = () => null, Attente = () => null; export const Bouton = ({ children, attrs }) => React.createElement('button', attrs, children);",
    'Actions.jsx': 'export const Pourquoi = () => null;', 'Agir.jsx': 'export const texteCourt = (x) => String(x);', 'fraicheurTextes.js': 'export const ageTraduit = () => "";', 'fraicheurComptes.js': 'export const quandRelu = () => "";',
    'discretion.js': 'export const avecToutArrete = (x) => x, CLE_DISCRETION = "d";', 'demandeCompte.js': 'export const demanderCompte = () => {};',
    'App.jsx': 'export const brancherExtensionApp = () => {}, raisonBranchement = () => null, changerCompteVrm = () => {}, relireEtatExtBientot = () => {}, vmrCmd = () => {}, load = () => null, save = () => {};',
    'useArretTout.jsx': 'export const poserArretTout = async () => null;',
    'porte.js': 'export const dire = () => {};',
    'captures.js': 'export const detailCapturesVoyant = () => null;', 'relecture.js': 'export const relectureDuCompte = () => null;', 'comptes.js': 'export const rangerComptes = () => ({ visibles: [], replies: [] });',
    'feuilleDonnees.js': 'export const useDonneesFeuille = () => ({ infos: null, gardes: null, fini: true });', 'RangeeCompte.jsx': 'export const RangeeCompte = () => null, ListeComptes = () => null;', 'chargementSur.js': 'export const lazySur = () => () => null;',
  } });
  const { situationVoyant } = await charger('src/etatExtension/regle.js');
  const React = require(path.join(R, 'node_modules', 'react'));
  const RDS = require(path.join(R, 'node_modules', 'react-dom', 'server'));
  const maintenant = Date.UTC(2026, 11, 31, 12);
  // [niveau, faits, geste attendu] : aucune situation bloquée n'est un cul-de-sac, avec ou sans compte connu.
  for (const [nom, niveau, F, geste] of [
    ['pas su', 'passu', { presences: null, ext: {} }, 'recharger'],
    ['jamais vue, à l\'ordinateur', 'eteint', { presences: [], ext: {} }, 'installer'],
    ['jamais vue, au téléphone', 'eteint', { presences: [], ext: {}, telephone: true }, 'ordinateur'],
  ]) {
    const e = { niveau, comptes: [] }, sit = situationVoyant(F, e, maintenant);
    const h = RDS.renderToStaticMarkup(React.createElement(M.default, { e, sit, F, caps: null, maintenant, Icon: () => null, onMaj() {}, onFermer() {} }));
    ok('V1 ' + nom + ', aucun compte ⇒ la phrase de la situation et SON geste (' + geste + ')', h.includes('data-voyant-phrase') && h.includes('voy.s.' + sit.code) && h.includes(`data-voyant-geste="${geste}"`), sit.code + ' ' + h.slice(0, 200));
  }
}

function regles() {
  console.log('Règles lues dans le code (App.jsx, EcransRares.jsx, CSS, textes)');
  let app = sansCommentaires(lire('src/App.jsx'));
  let menu = sansCommentaires(lire('src/ecrans/EcransRares.jsx'));
  let css = sansCommentaires(lire('src/natif/refonte-onglets.css'));
  if (MUTATION) {
    app = app.replace('return !hors.includes(g);', 'return true;').replace('annulerDemandeEcran(); setTab(t.id);', 'setTab(t.id);')
      .replace("revenirSurOnglet(); ouvrirEcranMenu('automatisations', setTab);", '').replace('<span className="n-laterale-compte-nom vrm-sensible">{nomCoque.texte}</span>', '<span className="n-laterale-compte-nom vrm-sensible">{prenomCoque || nomCoque.texte}</span>')
      .replace('const favoris = !aFavoris ? null :', 'const favoris =');
    menu = menu.replace('{uid ? nomCoque.texte : tr(', '{uid ? (prenomCoque || nomCoque.texte) : tr(').replace('rangeesReglages.length ?', 'true ?').replace('React.useState(() => ATTENTE_MENU.finie)', 'React.useState(false)');
    css = css.replace(':last-child:nth-child(odd) { grid-column: 1 / -1 !important; }', ':last-child:nth-child(odd) { }');
  }
  // N1
  ok('N1 Menu : le nom de la carte = nomCoque.texte seul (jamais `prenomCoque ||`)', /nom=\{<span className="vrm-sensible">\{uid \? nomCoque\.texte : tr\('menu\.compte'\)\}/.test(menu) && !/prenomCoque \|\|\s*nomCoque/.test(menu));
  ok('N1b colonne de l\'ordinateur : texte et aria-label = nomCoque.texte seul', !/prenomCoque \|\|\s*nomCoque/.test(app) && /aria-label=\{`\$\{nomCoque\.texte\} \$\{sousCompte\}/.test(app));
  // B1 : `dansSaBarre` exécuté.
  const m = app.match(/const dansSaBarre = \(t\) => \{[\s\S]*?\n\};\n/);
  if (!m) ok('B1 dansSaBarre présente', false);
  else {
    const essai = (n1, hors, t) => vm.runInNewContext(m[0] + '; dansSaBarre(T);', {
      T: t, groupeBarre: (x) => ({ annonces: 'paires', dashboard: 'compta' }[x] || x), BAR_GROUPE: {}, BARRE_DU_BAS: ['journee', 'paires', 'ventes', 'achats', 'compta'],
      idsNiveau1: () => n1, tabsBarreN1: () => n1, horsBarreNiveau1: () => hors, contexteOnglets: () => ({ sites: ['vinted'] }), Array });
    ok('B1 Argent retiré de SA barre ⇒ pas une place de la barre (‹ Menu)', essai(['journee', 'vinted', 'garage'], ['compta'], 'compta') === false);
    ok('B1b Argent dans SA barre ⇒ place de la barre', essai(['journee', 'vinted', 'garage', 'compta'], [], 'compta') === true);
    ok('B1c Ventes (espace Vinted) reste une place de la barre', essai(['journee', 'vinted', 'garage'], ['compta'], 'ventes') === true);
    ok('B1d depuisMenu, empile et la croix du Menu lisent dansSaBarre', /const depuisMenu = !ordi && !dansSaBarre\(tab\)/.test(app) && /const empile = !dansSaBarre\(tab\)/.test(app) && /const deBarre = \(t\) => !!t && t !== 'menu' && dansSaBarre\(t\)/.test(app));
  }
  // D1 : demanderEcran / ouvrirEntree exécutés.
  const bout = (re) => { const x = app.match(re); return x ? x[0] : ''; };
  const code = bout(/const NAV_TACHE = [^\n]*\n/) + bout(/function fermerDemandeEcran\(\) \{[^\n]*\n/) + bout(/function demanderEcran\(tab, faire[^)]*\) \{[\s\S]*?\n\}\n/) + bout(/function ouvrirEntree\(t, setTab\) \{[\s\S]*?\n\}\n/) + (bout(/function annulerDemandeEcran\(\) \{[^\n]*\n/) || '');
  const file = [], transitions = [];
  let tab = 'menu';
  const ctx = { React: { startTransition: (f) => transitions.push(f) }, apresLImage: (f) => file.push(f), noterNavigationSimple() {}, poserApercuEcran() {}, retirerApercuEcran() {}, noterSuspens() {}, flushSync: (f) => f(), demanderVue() {}, setTimeout: () => 0, clearTimeout() {}, window: { dispatchEvent() {} }, CustomEvent: function () {} };
  try {
    vm.runInNewContext(code + '; this.oe = ouvrirEntree; this.N = NAV_TACHE;', ctx);
    const setTab = (x) => { tab = x; ctx.N.montre = x; };
    ctx.N.montre = 'menu';
    ctx.oe({ id: 'garage' }, setTab);                 // « Stock » : la demande part après l'image
    ctx.oe({ id: 'messites', vue: 'x' }, setTab);     // « Mes sites » (à vue) touché tout de suite après
    file.splice(0).forEach((f) => f()); transitions.splice(0).forEach((f) => f());
    ok('D1 le dernier toucher gagne (Mes sites, pas Stock)', tab === 'messites', 'écran final ' + tab);
  } catch (e) { ok('D1 demanderEcran exécutable', false, e.message); }
  ok('D1b les tuiles du Menu (Mes sites, IA, Administration, Bientôt) passent par demanderEcran', !/setTab\('(messites|ia|administration)'\)/.test(app.slice(app.indexOf('function groupesMenu'), app.indexOf('function groupesMenu') + 30000)) && /ouvrirEcranMenu\(cible, setTab\)/.test(app));
  // A1
  const auto = bout(/const ouvrirAutomatismes = \(\) => \{[\s\S]*?\n  \};/);
  ok('A1 Automatismes : panneau si l\'extension est prête, sinon l\'écran Automatismes de VRM', /agirMaintenant\('vinted', '\*', 'automatisations', 'panneau'\)/.test(auto) && /ouvrirEcranMenu\('automatisations', setTab\)/.test(auto));
  ok('A1b Favoris se tait sans Vinted ni Vestiaire (sites lus)', /const aFavoris = aVinted \|\| sites\.has\('vestiaire'\);/.test(app) && /const favoris = !aFavoris \? null :/.test(app));
  // M1
  ok('M1 réglages : un groupe seulement s\'il a des rangées, sans attendre les sites', /\{rangeesReglages\.length \? <Natif\.Groupe attrs=\{\{ 'data-n-menu-reglages': '' \}\}>/.test(menu) && !/menuEnAttente \? null : <Natif\.Groupe attrs=\{\{ 'data-n-menu-reglages'/.test(menu));
  ok('M1b l\'attente des sites se paie une fois (état du module)', /const ATTENTE_MENU = \{ debut: 0, finie: false \};/.test(menu) && /React\.useState\(\(\) => ATTENTE_MENU\.finie\)/.test(menu));
  // (31 déc., menu mieux rangé) chercher d'abord, puis les notifications : toujours les deux dans LA même carte, et chacune une seule fois.
  const carteM1 = (/<Natif\.Groupe attrs=\{\{ 'data-n-menu-notifs'[^}]*'data-n-menu-recherche': '' \}\}>([\s\S]{0,1400}?)<\/Natif\.Groupe>/.exec(menu) || [, ''])[1];
  ok('M1c Notifications et Recherche dans UN groupe', carteM1.split("tr('rechu.menu')").length === 2 && /data-menu-ouvrir-centre/.test(carteM1) && menu.split("titre={tr('rechu.menu')}").length === 2);
  // S1
  const tel = (css.match(/@media \(max-width: 743px\) \{\s*\.vrm-main \.n-menu\.n-menu-v4 \{[\s\S]*?\n  \}/) || [''])[0];
  ok('S1 téléphone : une dernière tuile seule prend la ligne', /\.n-grille-menu-tuiles > \.n-tuile-menu:last-child:nth-child\(odd\) \{ grid-column: 1 \/ -1 !important; \}/.test(tel));
  ok('S1b « Automatisations » réduit dans la couche gagnante', /\[data-n-plus-entree="automatisations-ext"\] \.n-tuile-menu-libelle \{ font-size: 12\.5px !important;/.test(css));
  ok('S1c la pastille de la tuile couchée au bout de la ligne (pas en absolu)', /\.n-pastille\.n-tuile-menu-pastille, [^{]*\{ position: static !important;[^}]*margin: 0 0 0 auto !important; \}/.test(css));
  // I1
  const de = lire('src/i18n/langues/de/mesSites.js'), es = lire('src/i18n/langues/es/scannerFiligrane.js'), it = lire('src/i18n/langues/it/scannerFiligrane.js');
  ok('I1 de : « Meine Plattformen » (le mot du groupe « Plattformen »)', /"ms\.titre": "Meine Plattformen"/.test(MUTATION ? de.replace('Meine Plattformen', 'Meine Seiten') : de));
  ok('I1b es / it : le scanner de photo dit « foto »', /"fgs\.menu": "Escanear foto"/.test(es) && /"fgs\.menu": "Scansiona foto"/.test(it));
}

(async () => {
  try { await publications(); } catch (e) { ok('publications exécutable', false, e.message); }
  try { await tuile(); } catch (e) { ok('tuile exécutable', false, e.message); }
  try { await cssMenu(); } catch (e) { ok('feuille du Menu exécutable', false, e.message); }
  try { await voyant(); } catch (e) { ok('voyant exécutable', false, e.message); }
  try { regles(); } catch (e) { ok('règles lisibles', false, e.message); }
  if (MUTATION) {
    if (rouges) { console.log(`\nMutation : ${rouges} contrôle(s) rouge(s) — l'audit voit la règle affaiblie.`); process.exit(0); }
    console.log('\nMutation : AUCUN contrôle rouge — l\'audit ne voit rien'); process.exit(1);
  }
  console.log(rouges ? `\n${rouges} contrôle(s) rouge(s)` : '\naudit-revue-menu-29dec : tout est vert');
  process.exit(rouges ? 1 : 0);
})();
