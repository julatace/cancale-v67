// ════════════════════════════════════════════════════════════════════════════
//  LA CLÉ DE « COMMANDES À VÉRIFIER » PORTE TOUT CE QUE LE CALCUL LIT (18 nov., moteur-rapide)
//  node scripts/audit-cle-verifier.cjs            → vérifie (rouge si un nom lu manque à la clé)
//  node scripts/audit-cle-verifier.cjs --ecrire   → réécrit la liste entre ⟦cle-verifier⟧ … ⟦/cle-verifier⟧
//  node scripts/audit-cle-verifier.cjs --prouve   → mutations : chaque entrée retirée tour à tour ⇒ rouge
//
//  `commandesAVerifier` (Ma journée, src/App.jsx) n'est refait que si sa clé change. Une clé
//  à qui il manque une entrée montrerait un résultat PÉRIMÉ sans que rien ne le dise. Cet
//  audit refait l'analyse du code de `commandesAVerifierCalc` (babel) :
//   · tout nom de la portée de `Comptabilite` qu'il lit, directement ou par les fonctions
//     et constantes dérivées de cette portée qu'il appelle (développées, à toute profondeur) :
//     les RACINES sont les résultats de hooks (`use…`), les props, les `let` du composant ;
//   · tout `let`/`var` de module et toute table de module remplie en place (`new Map()`,
//     `{}`, `[]`) lus par les fonctions de module qu'il appelle (à toute profondeur) ;
//  et exige que chacune soit dans la clé, ou dans EXEMPTS avec sa raison. La clé porte en
//  plus `versionMemoire()` (src/versionDonnees.js) et la tranche de 10 s ; les clés du STOCKAGE lues sont
//  notées pendant le calcul (`suivreStockage`) et vérifiées à chaque rendu (`stockageInchange`) — exigé ici aussi.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const path = require('path');
const R = path.join(__dirname, '..');
const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
const traverse = require(path.join(R, 'node_modules', '@babel', 'traverse')).default;
// (24 nov., main-vert) `Comptabilite` (et `commandesAVerifierCalc`) a déménagé dans src/ecrans/Comptabilite.jsx (découpe
// d'App.jsx) : on analyse l'app RECOLLÉE (_source-app.cjs, chemins vus de src/, comme avant la découpe) ; `--ecrire`
// réécrit la clé dans le fichier qui PORTE ses marqueurs.
const { sourceAppCode, fichierQuiPorte } = require('./_source-app.cjs');
const FICHIER = path.join(R, 'src', 'App.jsx');
// (17 déc., demarrage-leger) DEUX clés vérifiées par la même analyse : « commandes à vérifier » (Ma journée) et les lignes du
// tableau d'Achats (`lignesAchatsCalc`). `--cible=achats` choisit la seconde (pour --ecrire / --prouve) ; sans `--cible`, les deux
// sont vérifiées (la seconde par un second passage de ce script).
const CIBLES = {
  verifier: { cible: 'commandesAVerifierCalc', marque: 'cle-verifier', nom: 'commandes à vérifier' },
  achats: { cible: 'lignesAchatsCalc', marque: 'cle-achats', nom: 'lignes du tableau d\'Achats' },
};
const CHOIX = ((process.argv.find((x) => x.startsWith('--cible=')) || '').slice(8)) || 'verifier';
if (!CIBLES[CHOIX]) { console.log('cible inconnue : ' + CHOIX); process.exit(2); }
const CIBLE = CIBLES[CHOIX].cible;
const DEBUT = `/* ⟦${CIBLES[CHOIX].marque}⟧ */`, FIN = `/* ⟦/${CIBLES[CHOIX].marque}⟧ */`;

// Lus mais sans effet sur le résultat d'un rendu à l'autre — chacun avec sa raison.
const EXEMPTS = {
  _cloudReady: 'état de module d\'App.jsx, hors de portée de l\'écran (une référence à lui y lève « _cloudReady is not defined ») : sa VALEUR est dans la clé par `isCloudReady()` (EN_PLUS) — (8 déc.)',
  _expeditionsMemo: 'mémoire interne de `expeditions()`, elle-même rangée par sa propre clé',
  _listeEnvoyesMemo: 'mémoire d\'UN calcul synchrone de `listeEnvoyes()`, vidée à la microtâche suivante (comme liensColis.js:memo)',
  memosVersion: 'référence stable (useRef) : la mémoire de `memoVersion`, rangée par version',
  INV_STATUS: 'table constante (jamais modifiée)',
  ETATS_HORS_PARCOURS: 'table constante (jamais modifiée)',
  choixAchatsSC: 'objet neuf à chaque rendu (src/achats/FiltreAchats.jsx `useChoixAchats`) : remplacé par ce que le calcul des lignes d\'Achats en lit, le CONTENU de `choixAchatsSC.comptes` (une liste de clés de comptes refaite à chaque rendu : `JSON.stringify` la compare par valeur ; `voitCompte` n\'en lit que le contenu) — (17 déc.)',
  boiteRecus: 'objet neuf à chaque rendu (src/mentor/useBoite.js) : remplacé par ce que le calcul des lignes d\'Achats en lit, `boiteRecus.boite` et `boiteRecus.emails` (mémo et état) — (17 déc.)',
  vcLoc0: 'remplacé par ce qu\'il porte et que le calcul lit : `vcLoc0.departs` (la carte des départs) ; le reste vient du stockage (clés lues suivies : suivreStockage) et de `_vcMem` (versionMemoire)',
  _vcMem: 'copie en mémoire des clés Vestiaire : chaque changement passe par `signalerVc` ⇒ versionMemoire',
  TXN_ETATS: 'états des transactions : remplis par `noterEtatsTxn` ⇒ versionMemoire',
  // (8 déc., fix-ventes-glisser) lu par `txnPartiPlusFrais` (la liste de SON compte relue après le détail) : vérifié plus bas,
  // aucune écriture hors de `poserHarvestSeen` (qui appelle toucherMemoire).
  _harvestSeen: 'heures de lecture des moissons : chaque écriture passe par `poserHarvestSeen` ⇒ versionMemoire',
  _departsCarte: 'lu par `departsCarte()` : `vcLoc0.departs` est cette même carte',
  // (28 nov., ebay-livraison) Atteints par `numLigneEbay` (App.jsx, le N° d'une commande eBay par son SKU) : des noms du MODULE
  // App.jsx, hors de portée de Comptabilite.jsx (les poser dans la clé fait tomber l'écran : audit-variables). Les N° eBay
  // changent avec `ebayCmd` et la numérotation, déjà dans la clé.
  KNOWN_BRANDS: 'table constante d\'App.jsx (les marques connues de `extractBrand`, jamais modifiée), hors de portée de l\'écran : la poser dans la clé fait tomber l\'écran (audit-variables) — (17 déc.)',
  PANNE_NUMEROS: 'table constante d\'App.jsx (les dates de la panne de `main`, jamais modifiée)',
  _fichesEbayMemo: 'mémoire interne de `numLigneEbay` (App.jsx), hors de portée de l\'écran ; `ebayCmd` est dans la clé',
  _depuisEbay: 'mémoire interne de `numLigneEbay` (App.jsx), hors de portée de l\'écran ; `ebayCmd` est dans la clé',
};
// Ce que la clé porte en plus des noms (vérifié présent).
// Les fichiers IMPORTÉS que le calcul atteint : un état de module (`let`, table vide remplie en place, `new …`)
// n'y est admis qu'ici, avec sa raison (sinon il serait lu figé). Clé : « fichier:nom ».
const MODULES_ADMIS = {
  'impression/lecturesTampon.js:accepteLe': 'versionné (toucherMemoire) et lu seulement AU TOUCHER d’« Imprimer » (attendreOffre), jamais pour écrire une ligne',
  // (28 déc., v18-defauts) Ventes ne montre plus les ventes d'un site fermé (« Bientôt ») : `estBientotIci` lit l'état du module ;
  // la liste ouverte est DANS la clé (`clePlateformes` = plateformesOuvertesIci()), `ecoutes` n'est que l'ensemble des écouteurs.
  'plateformesOuvertesApp.js:ecoutes': 'ensemble des écouteurs, jamais lu par le calcul ; les plateformes ouvertes sont dans la clé (`clePlateformes`)',
  'liensColis.js:memo': 'mémoire d\'UN calcul synchrone, vidée à la microtâche suivante',
  // (30 nov., S5) La mémoire du stockage de l'appareil (src/memoireLocale.js).
  'memoireLocale.js:_memo': 'lu par `load()` (via `lireValeur`) : la copie EXACTE du stockage, oubliée à chaque écriture ; chaque lecture passe d\'abord par `localStorage.getItem`, noté par `suivreStockage` (la clé du stockage le porte, audit-memoire-locale M7/M9)',
  'memoireLocale.js:_ls': 'lu par `load()` (via `lireValeur`) : la copie EXACTE du stockage, oubliée à chaque écriture ; chaque lecture passe d\'abord par `localStorage.getItem`, noté par `suivreStockage` (la clé du stockage le porte, audit-memoire-locale M7/M9)',
  'memoireLocale.js:_garde': 'lu par `load()` (via `lireValeur`) : la copie EXACTE du stockage, oubliée à chaque écriture ; chaque lecture passe d\'abord par `localStorage.getItem`, noté par `suivreStockage` (la clé du stockage le porte, audit-memoire-locale M7/M9)',
  'memoireLocale.js:_get': 'lu par `load()` (via `lireValeur`) : la copie EXACTE du stockage, oubliée à chaque écriture ; chaque lecture passe d\'abord par `localStorage.getItem`, noté par `suivreStockage` (la clé du stockage le porte, audit-memoire-locale M7/M9)',
  'transporteursVisuels.js:_emailsParSuivi': 'WeakMap rangée par la liste elle-même (une autre liste = une autre entrée)',
  'departVente.js:_partis': 'publiée par `publierDepartsVinted`, qui appelle toucherMemoire() (versionMemoire est dans la clé)',
  'beneficePaire.js:FORFAIT_EMBALLAGE': 'posé par `reposerForfaitEmballage`, qui appelle toucherMemoire() (versionMemoire est dans la clé)',
  'dateParis.js:_fmt': 'formateur de date créé une fois',
  '../api/_lib/limite-envoi.js:_fmt': 'formateur de date créé une fois',
  '../api/_lib/transporteurs.js:VG_RETOUR_GROUPES': 'ensemble constant', '../api/_lib/transporteurs.js:VG_GROUPES_DE_ROUTE': 'ensemble constant',
  '../api/_lib/transporteurs.js:ETATS_A_RELIRE': 'ensemble constant', '../api/_lib/transporteurs.js:AMBRE': 'ensemble constant',
  '../api/_lib/depart-colis.js:CP_PAS_DEPART': 'ensemble constant', '../api/_lib/depart-colis.js:VG_PAS_DEPART': 'ensemble constant',
  // (18 nov., train — #1258 design-v2-ventes ajoute src/friseTransporteur.js) deux `new Set([...])` jamais modifiés.
  'friseTransporteur.js:LIVRE_T': 'ensemble constant', 'friseTransporteur.js:LIVRE_E': 'ensemble constant',
  // (10 déc., achats-trois-etats) `achatAnnule` (src/registres.js) est lu par la règle des colis au relais : son fichier porte un
  // `new Set([...])` jamais modifié (aucun .add / .delete dans src ni api).
  'registres.js:DATEE_AU_VERSEMENT': 'ensemble constant',
  // (11 déc., train des oubliés — #1869 « vendu, payé, pas à envoyer ») `etapeVente` lit la vente « à vérifier » publiée par Colis
  // (`douteEnvoiPublie`) et la dit par `tr()` (texte de la langue, `dateLangueCR`).
  'departVente.js:_doutes': 'publiée par `publierDoutesEnvoi`, qui appelle toucherMemoire() (versionMemoire est dans la clé)',
  // (17 déc., demarrage-leger) Atteints par les lignes du tableau d'Achats (`lignesAchatsCalc`) : quatre `new Set([...])` jamais
  // modifiés (aucun .add / .delete / .clear dans src ni api), et le lecteur du vendeur d'Achats.
  'achatsColis.js:SORTES_RETIRER': 'ensemble constant', 'relaisColis.js:MOTS_TYPE': 'ensemble constant',
  'suggestionsAchat.js:MOTS_VIDES': 'ensemble constant', 'achatsKops.js:HORS_TOUTES': 'ensemble constant',
  'achats/FiltreAchats.jsx:lireVendeur': 'lu seulement par le hook `useChoixAchats` (son résultat, `choixAchatsSC`, est dans la clé) ; posé une fois au démarrage (App.jsx : la session VRM)',
  // (17 déc., fiabilité des données D6) L'index du prix d'achat par l'identité du N° (`prixAchatParNum`), rangé par objet.
  'fichePaire.js:_indexPrixNum': 'index versionné : une entrée ne sert que si `versionMemoire()` et `versionCle(\'vinted_buyprice_by_num\')` n\'ont pas bougé ; un objet changé en place appelle `oublierIndexPrixNum`, qui appelle toucherMemoire() (versionMemoire est dans la clé) — vérifié plus bas',
  'i18n/index.js:langue': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:dict': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:abonnes': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:appDansLaPage': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:resteArrive': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:resteDemande': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:enAttente': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:partielles': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:completions': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:regles': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:_formateurs': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:horsSneakers': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
  'i18n/index.js:enAttenteTextes': 'textes de la langue : `langueCourante()` est dans la clé ; un texte encore en route se lit en français, la tranche de 10 s le refait',
};
// (11 déc., train des oubliés — #1869) `etapeVente` (App.jsx) écrit « À vérifier » par `tr()` : la langue est dans la clé.
const EN_PLUS = CHOIX === 'achats'
  // (17 déc.) `boiteRecus` est un objet NEUF à chaque rendu (src/mentor/useBoite.js) : la clé porte ce que le calcul en lit.
  ? ['boiteRecus.boite', 'boiteRecus.emails', 'JSON.stringify(choixAchatsSC.comptes)', 'versionMemoire()', 'langueCourante()', 'Math.floor(Date.now() / 10000)']
  : ['vcLoc0.departs', 'isCloudReady()', 'versionMemoire()', 'langueCourante()', 'Math.floor(Date.now() / 10000)'];

function analyser(src) {
  const ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx'], errorRecovery: true });
  let prog = null, compta = null;
  traverse(ast, {
    Program(p) { prog = p; },
    FunctionDeclaration(p) { if (p.node.id && p.node.id.name === 'Comptabilite') compta = p; },
  });
  if (!compta) throw new Error('fonction Comptabilite introuvable');
  const cScope = compta.scope, mScope = prog.scope;
  const b0 = cScope.getBinding(CIBLE);
  if (!b0) throw new Error(CIBLE + ' introuvable dans Comptabilite');
  const dans = (p, a) => { for (let x = p; x; x = x.parentPath) if (x === a) return true; return false; };
  const dansCompta = (s) => { for (let x = s; x; x = x.parent) if (x === cScope) return true; return false; };
  const estHook = (n) => n && n.type === 'CallExpression' && ((n.callee.type === 'Identifier' && /^use[A-Z]/.test(n.callee.name))
    || (n.callee.type === 'MemberExpression' && n.callee.property && /^use[A-Z]/.test(n.callee.property.name || '')));
  const racines = new Set(), modules = new Set(), imports = new Set();
  const vus = new Set();
  const pile = [b0.path.isFunctionDeclaration() ? b0.path : b0.path.get('init')];
  while (pile.length) {
    const corps = pile.pop();
    corps.traverse({
      'Identifier|JSXIdentifier'(ip) {
        if (ip.isIdentifier() && !ip.isReferencedIdentifier()) return;
        const nom = ip.node.name; const b = ip.scope.getBinding(nom);
        if (!b || dans(b.path, corps)) return;
        const cle = (b.scope === mScope ? 'm:' : 'c:') + nom;
        if (b.scope === mScope) {
          if (b.kind === 'module') { imports.add(nom); return; }   // import : son fichier est vérifié plus bas
          if (b.kind === 'let' || b.kind === 'var') { modules.add(nom); return; }
          const ini = b.path.node && b.path.node.init;
          if (ini && (ini.type === 'ObjectExpression' || ini.type === 'ArrayExpression' || ini.type === 'NewExpression')) { modules.add(nom); return; }
          if (vus.has(cle)) return; vus.add(cle);
          if (b.path.isFunctionDeclaration()) pile.push(b.path);
          else if (ini && /Function/.test(ini.type)) pile.push(b.path.get('init'));
          return;
        }
        if (!dansCompta(b.scope)) return;
        if (vus.has(cle)) return; vus.add(cle);
        if (b.kind === 'param') { racines.add(nom); return; }
        if (b.path.isFunctionDeclaration()) { pile.push(b.path); return; }
        const n = b.path.node;
        if (n.type === 'VariableDeclarator') {
          // (25 nov., vitesse-lectures-toucher) `useCalculParVersion(() => xCalc(), cle, …)` (src/calculParesseux.js) rend la valeur
          // de SON calcul pour la version des données qu'il lit (identité neuve à chaque rendu : ce n'est pas une racine à poser dans
          // la clé) : on développe le calcul, comme une fonction du composant. Sa propre clé est vérifiée par audit-calcul-par-version.
          if (n.init && n.init.type === 'CallExpression' && n.init.callee.type === 'Identifier' && n.init.callee.name === 'useCalculParVersion' && n.init.arguments[0]) { pile.push(b.path.get('init.arguments.0')); return; }
          if (estHook(n.init)) { racines.add(nom); return; }
          if (b.kind === 'let' || b.kind === 'var') { racines.add(nom); return; }
          if (n.init) { pile.push(b.path.get('init')); return; }   // fonction ou dérivée : développée
        }
        racines.add(nom);
      },
    });
  }
  // Les fichiers importés atteints : leurs états de module (hors MODULES_ADMIS).
  const source = {};
  for (const n of prog.node.body) if (n.type === 'ImportDeclaration') for (const sp of n.specifiers) source[sp.local.name] = n.source.value;
  const etatsImportes = [];
  for (const f of new Set([...imports].map((n) => source[n]).filter((f) => f && f.startsWith('.')))) {
    let fp = path.resolve(path.dirname(FICHIER), f);
    if (!fs.existsSync(fp)) continue;
    let a2; try { a2 = parser.parse(fs.readFileSync(fp, 'utf8'), { sourceType: 'module', plugins: ['jsx'], errorRecovery: true }); } catch (_) { continue; }
    for (const n of a2.program.body) {
      const d = n.type === 'ExportNamedDeclaration' ? n.declaration : n;
      if (!d || d.type !== 'VariableDeclaration') continue;
      for (const v of d.declarations) {
        const i = v.init; const nom = v.id && v.id.name; if (!nom) continue;
        const etat = d.kind !== 'const' || (i && (i.type === 'NewExpression' || (i.type === 'ObjectExpression' && !i.properties.length) || (i.type === 'ArrayExpression' && !i.elements.length)));
        if (etat) etatsImportes.push(f.replace(/^\.\//, '') + ':' + nom);
      }
    }
  }
  return { racines: [...racines].sort(), modules: [...modules].sort(), etatsImportes };
}

function cleAttendue(a) {
  const noms = [...a.racines, ...a.modules].filter((n) => !EXEMPTS[n]);
  return [...noms, ...EN_PLUS];
}
function lireCle(src) {
  const i = src.indexOf(DEBUT), j = src.indexOf(FIN);
  if (i < 0 || j < 0 || j < i) return null;
  const t = src.slice(i + DEBUT.length, j).trim().replace(/^\[|\]$/g, '');
  return t.split(',').map((x) => x.trim()).filter(Boolean);
}
function ecrireCle(src, liste) {
  const i = src.indexOf(DEBUT), j = src.indexOf(FIN);
  return src.slice(0, i + DEBUT.length) + ' [' + liste.join(', ') + '] ' + src.slice(j);
}
function verifier(src) {
  const a = analyser(src);
  const cle = lireCle(src);
  const rouges = [];
  if (!cle) return { rouges: ['marqueurs ⟦cle-verifier⟧ introuvables'], a, cle };
  const dansCle = new Set(cle);
  for (const n of cleAttendue(a)) if (!dansCle.has(n)) rouges.push(`« ${n} » est lu par ${CIBLE} mais absent de la clé`);
  for (const e of a.etatsImportes) if (!MODULES_ADMIS[e]) rouges.push(`état de module « ${e} » lu par ${CIBLE} (fichier importé) : ni dans la clé ni admis — le versionner (toucherMemoire) puis l'admettre avec sa raison`);
  for (const n of Object.keys(EXEMPTS)) if (dansCle.has(n)) rouges.push(`« ${n} » est exempté (${EXEMPTS[n]}) mais dans la clé`);
  return { rouges, a, cle };
}


// (17 déc., fiabilité des données D6) `fichePaire.js:_indexPrixNum` n'est admis que parce qu'il est VERSIONNÉ : on l'EXÉCUTE.
// Un objet des prix par N° changé EN PLACE (même identité, l'index aurait servi l'ancien prix) : (a) `oublierIndexPrixNum()`
// fait monter versionMemoire, donc un calcul mémorisé dont la clé porte `versionMemoire()` (comme « Commandes à vérifier »)
// est refait et lit le NOUVEAU prix ; (b) une écriture de la clé `vinted_buyprice_by_num` au stockage suffit aussi.
// `fichier` : le module à charger (le vrai, ou un mutant posé à côté par --prouve). Rend la liste des rouges.
function verifierIndexPrixNum(fichier) {
  const { execFileSync } = require('child_process');
  const { pathToFileURL } = require('url');
  const code = `
    class Storage { constructor() { this.m = new Map(); } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { this.m.set(String(k), String(v)); } removeItem(k) { this.m.delete(k); } clear() { this.m.clear(); } }
    globalThis.Storage = Storage; const ls = new Storage();
    globalThis.window = { localStorage: ls, Storage, addEventListener() {} };
    const F = await import(${JSON.stringify(pathToFileURL(fichier).href)});
    const V = await import(${JSON.stringify(pathToFileURL(path.join(R, 'src', 'versionDonnees.js')).href)});
    const r = [];
    if (typeof F.oublierIndexPrixNum !== 'function') r.push('oublierIndexPrixNum absente de src/fichePaire.js');
    const b = { B7: '10' };
    let cle = null, val, calculs = 0;   // le calcul mémorisé, comme commandesAVerifier : clé = [prix par N°, versionMemoire()]
    const memo = () => { const k = [b, V.versionMemoire()]; if (!cle || k.some((x, i) => x !== cle[i])) { cle = k; val = F.prixAchatParNum(b, 'b7'); calculs++; } return val; };
    if (memo() !== '10') r.push('témoin : « b7 » ne lit pas le prix posé sous « B7 » (' + val + ')');
    b.B7 = '25'; if (F.oublierIndexPrixNum) F.oublierIndexPrixNum();
    if (memo() !== '25' || calculs !== 2) r.push('prix changé en place + oublierIndexPrixNum : le calcul mémorisé rend ' + val + ' (' + calculs + ' calcul(s)) au lieu de 25 recalculé');
    b.B7 = '30'; ls.setItem('vinted_buyprice_by_num', JSON.stringify(b));
    if (F.prixAchatParNum(b, 'b7') !== '30') r.push('prix changé puis écrit au stockage : l\\'index rend ' + F.prixAchatParNum(b, 'b7') + ' au lieu de 30');
    process.stdout.write(JSON.stringify(r));`;
  try {
    const out = execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: R, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    return JSON.parse(out).map((x) => '`fichePaire.js:_indexPrixNum` : ' + x);
  } catch (e) { return ['`fichePaire.js:_indexPrixNum` : le contrôle ne s\'exécute pas (' + String(e.stderr || e.message).slice(0, 200) + ')']; }
}
function avecMutantFiche(remplacer, f) {
  const vrai = path.join(R, 'src', 'fichePaire.js'), mutant = path.join(R, 'src', `.fichePaire-mutant-${process.pid}.js`);
  const t = fs.readFileSync(vrai, 'utf8'), m = remplacer(t);
  if (m === t) return ['mutation sans effet (texte introuvable)'];
  fs.writeFileSync(mutant, m);
  try { return f(mutant); } finally { try { fs.unlinkSync(mutant); } catch (_) {} }
}

const src = sourceAppCode(R);
if (process.argv.includes('--ecrire')) {
  const a = analyser(src);
  const porte = fichierQuiPorte(DEBUT, R);
  fs.writeFileSync(porte, ecrireCle(fs.readFileSync(porte, 'utf8'), cleAttendue(a)));
  console.log(`clé réécrite : ${cleAttendue(a).length} entrées (${a.racines.length} de l'écran, ${a.modules.length} de module)`);
  process.exit(0);
}
if (process.argv.includes('--prouve')) {
  const cle = lireCle(src) || [];
  let rougies = 0;
  for (const n of cle.filter((x) => !EN_PLUS.includes(x))) {
    const r = verifier(ecrireCle(src, cle.filter((x) => x !== n)));
    if (r.rouges.length) rougies++; else console.log(`  ✗ retirer « ${n} » ne rougit pas`);
  }
  // Un état de module importé non admis : rouge.
  { const E = CHOIX === 'achats' ? 'achatsColis.js:SORTES_RETIRER' : 'departVente.js:_partis';   // (17 déc.) un état que CE calcul atteint
    const sauve = MODULES_ADMIS[E]; delete MODULES_ADMIS[E]; const rr = verifier(src); MODULES_ADMIS[E] = sauve;
    console.log(`état importé non admis (${E}) ⇒ ${rr.rouges.length ? 'rouge' : 'VERT (défaut)'}`); if (!rr.rouges.length) rougies = -1e9; }
  // L'index du prix par N° rendu non versionné (une entrée sert quoi qu'il arrive), ou un oubli qui ne touche plus la mémoire : rouge.
  { const temoin = verifierIndexPrixNum(path.join(R, 'src', 'fichePaire.js'));
    const m1 = avecMutantFiche((t) => t.replace('if (e && e.v === v && e.c === c) return e.ix;', 'if (e) return e.ix;'), verifierIndexPrixNum);
    const m2 = avecMutantFiche((t) => t.replace('export const oublierIndexPrixNum = () => { toucherMemoire(); };', 'export const oublierIndexPrixNum = () => {};'), verifierIndexPrixNum);
    console.log(`index du prix par N° : vrai ⇒ ${temoin.length ? 'ROUGE (défaut) ' + temoin.join(' ; ') : 'vert'} ; non versionné ⇒ ${m1.length ? 'rouge' : 'VERT (défaut)'} ; oubli sans toucherMemoire ⇒ ${m2.length ? 'rouge' : 'VERT (défaut)'}`);
    if (temoin.length || !m1.length || !m2.length) rougies = -1e9; }
  // Et un nom lu ajouté au calcul sans la clé : rouge.
  const mutant = src.replace(`const ${CIBLE} = () => {`, `const ${CIBLE} = () => { void cycleRepondus;`);
  const rm = verifier(mutant);
  console.log(`mutations : ${rougies}/${cle.length - EN_PLUS.length} entrées retirées ⇒ rouge ; nom lu ajouté sans la clé ⇒ ${rm.rouges.length ? 'rouge' : 'VERT (défaut)'}`);
  process.exit(rougies === cle.length - EN_PLUS.length && rm.rouges.length ? 0 : 1);
}
const r = verifier(src);
if (!/stockageInchange\(m\.lu\)/.test(src) || !src.includes(`suivreStockage(${CIBLE})`)) r.rouges.push('le stockage lu par le calcul n\'est plus suivi (suivreStockage / stockageInchange)');
for (const x of EN_PLUS) if (!(r.cle || []).includes(x)) r.rouges.push(`la clé ne porte pas « ${x} »`);
// (8 déc.) `_harvestSeen` n'est exempté que parce que CHAQUE écriture fait monter versionMemoire : une écriture directe
// (`_harvestSeen[k] = …`) hors de `poserHarvestSeen`, ou un `poserHarvestSeen` sans toucherMemoire, laisserait le calcul figé.
{
  const sansCom = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  const pose = /const poserHarvestSeen = \(k, t\) => \{ if \(_harvestSeen\[k\] !== t\) \{ _harvestSeen\[k\] = t; toucherMemoire\(\); captureNotee\(\); \} \};/;   // (31 déc.) + l'heure des données se redit (src/heureDonnees.js)
  if (!pose.test(sansCom)) r.rouges.push('`poserHarvestSeen` ne fait plus monter versionMemoire (toucherMemoire) : `_harvestSeen` ne peut plus être exempté');
  const directes = (sansCom.replace(pose, '').match(/_harvestSeen\[[^\]]*\]\s*=(?!=)/g) || []);
  if (directes.length) r.rouges.push(`${directes.length} écriture(s) directe(s) de \`_harvestSeen\` hors de \`poserHarvestSeen\` (versionMemoire ne monte pas)`);
}
r.rouges.push(...verifierIndexPrixNum(path.join(R, 'src', 'fichePaire.js')));
if (r.rouges.length) { for (const x of r.rouges) console.log('  ❌ ' + x); console.log(`\naudit-cle-verifier : ${r.rouges.length} rouge(s) — \`node scripts/audit-cle-verifier.cjs --ecrire\` refait la liste`); process.exit(1); }
console.log(`  ✅ la clé des « ${CIBLES[CHOIX].nom} » porte les ${r.a.racines.length} entrées de l'écran et les ${r.a.modules.length} de module lues (${Object.keys(EXEMPTS).length} exemptées, raison dite) ; états de module des fichiers importés : ${r.a.etatsImportes.length}, tous admis avec leur raison`);
if (CHOIX === 'verifier' && !process.argv.some((x) => x.startsWith('--cible='))) {
  const r2 = require('child_process').spawnSync(process.execPath, [__filename, '--cible=achats'], { encoding: 'utf8' });
  process.stdout.write((r2.stdout || '').replace(/\naudit-cle-verifier : vert\n?$/, '\n'));
  if (r2.status !== 0) { console.log('\naudit-cle-verifier : rouge (lignes d\'Achats)'); process.exit(1); }
}
console.log('\naudit-cle-verifier : vert');
