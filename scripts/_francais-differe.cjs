// ══════════════════════════════════════════════════════════════════════════
// LE FRANÇAIS DES ÉCRANS À LA DEMANDE, CHARGÉ AVEC EUX (17 nov., lot vitesse-poids)
// ══════════════════════════════════════════════════════════════════════════
// Le dictionnaire français de l'app (src/i18n/langues/fr.js, 8 700 clés, ≈ 520 Ko)
// partait EN ENTIER dans le morceau App, au démarrage — y compris les textes des
// écrans qui ne se chargent qu'à la demande (Compta, Stats, eBay, Réglages…).
//
// Au BUILD seulement (vite.config.js, `francaisDiffere`), le fr.js qu'importe
// src/App.jsx est remplacé par la part « démarrage » : chaque clé qu'un module du
// démarrage PEUT lire. Le reste part dans src/i18n/langues/fr-reste.js, un morceau
// importé EN PREMIER par chaque module chargé à la demande qui peut en lire une clé :
// il arrive avec l'écran, avant que l'écran ne s'évalue. Le dépôt ne change pas :
// fr.js reste le dictionnaire complet (les audits le lisent ainsi) et, sans build
// (vite dev), l'app le charge entier.
//
// « Peut lire » est jugé LARGE (mieux vaut une clé de trop au démarrage qu'une clé
// brute à l'écran) :
//   · le démarrage = le graphe des imports STATIQUES de src/main.jsx et de src/App.jsx,
//     plus celui de chaque module que main.jsx charge à la demande (ils s'ouvrent
//     avant l'app, on ne les alourdit pas) ;
//   · une clé y est lue si une chaîne d'un de ces modules (littéral ou morceau de
//     gabarit) EST la clé, en est un PRÉFIXE (`'compta.' + x`, `compta.${x}`) ou un
//     SUFFIXE (`x + '.titre'`), ou si un mot d'une phrase est la clé ;
//   · tout fichier de api/, public/ et de l'extension compte aussi (une clé qu'un
//     serveur renverrait).
// Filet : une clé demandée avant l'arrivée de fr-reste est notée
// (`window.__vrmClesEnAttente`) et fr-reste est alors chargé (src/i18n/index.js).
// La garde : scripts/audit-francais-differe.cjs.
// ══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const EXTS = ['', '.js', '.jsx', '.mjs', '/index.js', '/index.jsx'];
const CLE = /^[A-Za-z0-9_.-]+$/;
const estDico = (f) => /[\\/]src[\\/]i18n[\\/]langues[\\/]/.test(f);

function creer(R) {
  const parser = require(path.join(R, 'node_modules', '@babel', 'parser'));
  const resoudre = (de, spec) => {
    if (typeof spec !== 'string' || !spec.startsWith('.')) return null;
    const b = path.resolve(path.dirname(de), spec.split('?')[0]);
    for (const e of EXTS) { try { if (fs.statSync(b + e).isFile()) return b + e; } catch (_) {} }
    return null;
  };
  const cache = new Map();
  // Un module : ses imports statiques, ses imports à la demande, ses chaînes.
  function lire(f, textes) {
    const cle = f;
    if (cache.has(cle)) return cache.get(cle);
    const o = { stat: [], dyn: [], exacts: new Set(), prefixes: new Set(), suffixes: new Set(), paires: new Set(), erreur: null };
    let src = '';
    try { src = textes && textes[f] != null ? textes[f] : fs.readFileSync(f, 'utf8'); } catch (e) { o.erreur = e.message; }
    if (!/\.(m?js|jsx|cjs)$/.test(f)) {
      for (const w of src.match(/[A-Za-z0-9_.-]+/g) || []) o.exacts.add(w);
      cache.set(cle, o);
      return o;
    }
    let ast = null;
    try { ast = parser.parse(src, { sourceType: 'unambiguous', plugins: ['jsx'], errorRecovery: true }); } catch (e) { o.erreur = e.message; }
    if (!ast) { for (const w of src.match(/[A-Za-z0-9_.-]+/g) || []) { o.exacts.add(w); if (/[._-]$/.test(w)) o.prefixes.add(w); } cache.set(cle, o); return o; }
    const chaine = (v) => {
      v = String(v == null ? '' : v);
      if (CLE.test(v)) { o.exacts.add(v); if (/[._-]$/.test(v)) o.prefixes.add(v); if (/^[._-]/.test(v)) o.suffixes.add(v); return; }
      for (const w of v.match(/[A-Za-z0-9_.-]+/g) || []) { o.exacts.add(w); o.exacts.add(w.replace(/[._-]+$/, '').replace(/^[._-]+/, '')); }
    };
    const SAUTE = new Set(['loc', 'start', 'end', 'leadingComments', 'trailingComments', 'innerComments', 'extra']);
    // (1er déc.) Une clé bâtie avec un DÉBUT et une FIN connus (`nouveaux.parcours.${k}.titre`, 'acc.' + cle + '.titre')
    // ne lit que les clés qui ont CE début ET CETTE fin : la paire, pas « toute clé finissant par .titre ».
    // Sans elle, chaque nouvelle clé `….titre` / `….geste` / `….pourquoi` de l'app partait au démarrage.
    const dejaVus = new Set();
    const debutFin = (a, b) => CLE.test(a) && CLE.test(b) && /[._-]$/.test(a) && /^[._-]/.test(b) && /[A-Za-z0-9]/.test(a) && /[A-Za-z0-9]/.test(b);
    const plat = (n, acc) => { if (n && n.type === 'BinaryExpression' && n.operator === '+') { plat(n.left, acc); plat(n.right, acc); } else acc.push(n); return acc; };
    // (17 déc., traductions) Une clé passée à `trOu('cle', 'français')` — ou à une enveloppe que le module DÉCLARE
    // (`// francais-differe: repli dire, dit`) — porte son français dans le code : en français l'app ne lit pas le
    // dictionnaire (src/i18n/index.js `trOu`), la clé n'a rien à faire au démarrage. Le premier argument est sauté.
    const replis = new Set(['trOu', ...((/francais-differe:\s*repli\s+([\w ,]+)/.exec(src) || [])[1] || '').split(/[\s,]+/).filter(Boolean)]);
    const visiter = (n) => {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'CallExpression' && n.callee && n.callee.type === 'Identifier' && replis.has(n.callee.name) && n.arguments.length >= 2) { for (const x of n.arguments.slice(1)) visiter(x); return; }
      if (n.type === 'TemplateLiteral' && n.quasis.length >= 2) {
        const q0 = n.quasis[0], qz = n.quasis[n.quasis.length - 1], v = (q) => (q.value.cooked != null ? q.value.cooked : q.value.raw);
        if (debutFin(v(q0), v(qz))) { o.paires.add(v(q0) + '\u0000' + v(qz)); dejaVus.add(q0); dejaVus.add(qz); }
      }
      if (n.type === 'BinaryExpression' && n.operator === '+' && !dejaVus.has(n)) {
        const morceaux = plat(n, []);
        const a = morceaux[0], z = morceaux[morceaux.length - 1];
        if (morceaux.length >= 3 && a && z && a.type === 'StringLiteral' && z.type === 'StringLiteral' && debutFin(a.value, z.value)) { o.paires.add(a.value + '\u0000' + z.value); dejaVus.add(a); dejaVus.add(z); }
        const marquer = (m) => { if (m && m.type === 'BinaryExpression' && m.operator === '+') { dejaVus.add(m); marquer(m.left); } };
        marquer(n.left);
      }
      if (dejaVus.has(n) && (n.type === 'StringLiteral' || n.type === 'TemplateElement')) return;
      if (n.type === 'StringLiteral') chaine(n.value);
      else if (n.type === 'TemplateElement') chaine(n.value.cooked != null ? n.value.cooked : n.value.raw);
      if (n.type === 'ImportExpression' || (n.type === 'CallExpression' && n.callee && n.callee.type === 'Import')) {
        const a = n.source || (n.arguments && n.arguments[0]);
        if (a && a.type === 'StringLiteral') { const p = resoudre(f, a.value); if (p) o.dyn.push(p); }
      }
      for (const k in n) {
        if (SAUTE.has(k)) continue;
        const v = n[k];
        if (Array.isArray(v)) { for (const x of v) visiter(x); } else if (v && typeof v.type === 'string') visiter(v);
      }
    };
    for (const s of ast.program.body) {
      if ((s.type === 'ImportDeclaration' && s.importKind !== 'type') || ((s.type === 'ExportNamedDeclaration' || s.type === 'ExportAllDeclaration') && s.source)) {
        const p = resoudre(f, s.source.value); if (p) o.stat.push(p);
      }
    }
    visiter(ast.program);
    cache.set(cle, o);
    return o;
  }
  return { lire, resoudre };
}

function listerFichiers(dossier, acc, filtre) {
  let ents = [];
  try { ents = fs.readdirSync(dossier, { withFileTypes: true }); } catch (_) { return acc; }
  for (const e of ents) {
    const p = path.join(dossier, e.name);
    if (/(^|[\\/])(node_modules|dist|\.git)([\\/]|$)/.test(p)) continue;
    if (e.isDirectory()) listerFichiers(p, acc, filtre); else if (filtre.test(e.name)) acc.push(p);
  }
  return acc;
}

// Le dictionnaire complet (ESM) : lu par import, comme l'app le lit.
async function dictionnaire(R) {
  const u = pathToFileURL(path.join(R, 'src', 'i18n', 'langues', 'fr.js')).href + '?t=' + Date.now();
  const m = await import(u);
  return m.default;
}

// L'analyse. `textes` : { cheminAbsolu: texte } pour remplacer un fichier (mutations de l'audit).
// `sources` (11 déc., budget-stable) : des modules livrés hors du dépôt (les sections de Comptabilite découpées au build,
// leur texte dans `textes`) : leurs imports à la demande sont aussi des entrées (RecusEmail, demandé par une section).
function analyser(R, fr, textes, sources, { partCompta = false } = {}) {
  const { lire } = creer(R);
  const L = (f) => lire(f, textes);
  const fermer = (racines) => {
    const vus = new Set(); const pile = [...racines];
    while (pile.length) { const f = pile.pop(); if (vus.has(f)) continue; vus.add(f); for (const g of L(f).stat) pile.push(g); }
    return vus;
  };
  const MAIN = path.join(R, 'src', 'main.jsx'), APP = path.join(R, 'src', 'App.jsx');
  const grapheMain = fermer([MAIN]);
  const demarrage = new Set([...grapheMain, ...fermer([APP])]);
  // les modules que main.jsx ouvre à la demande (avant l'app) : comptés au démarrage
  for (const f of grapheMain) for (const d of L(f).dyn) if (d !== APP) for (const g of fermer([d])) demarrage.add(g);
  // (21 nov., lot personnel-compta) les écrans qu'App DEMANDE dès son évaluation (préchargés par index.html,
  // `data-js-ensuite`) : src/ecrans/Comptabilite.jsx rend Aujourd'hui — son français est celui du démarrage.
  // (27 nov., budget-vitesse) « À relancer » de Ventes (src/natif/ecrans/RelancesVentes.jsx, monté par Comptabilite dès que
  // la liste a une ligne) : quelques clés, qui faisaient télécharger TOUT le reste du français (≈ 150 Ko) à l'ouverture de Ventes.
  // Et la feuille « Depuis ta dernière visite » (src/capteNotif/FeuilleArrivee.jsx), montée par la coque dès la connexion :
  // selon le moment où elle arrive, elle faisait télécharger le reste du français à l'ouverture de n'importe quel écran.
  for (const p of [path.join(R, 'src', 'ecrans', 'Comptabilite.jsx'), path.join(R, 'src', 'natif', 'ecrans', 'RelancesVentes.jsx'), path.join(R, 'src', 'capteNotif', 'FeuilleArrivee.jsx')]) { try { if (fs.statSync(p).isFile()) for (const g of fermer([p])) demarrage.add(g); } catch (_) {} }
  // toutes les entrées à la demande atteignables
  const entrees = new Set();
  const aVoir = [...demarrage];
  for (const f of sources || []) for (const g of fermer([f])) if (!demarrage.has(g)) aVoir.push(g);
  const vusE = new Set();
  while (aVoir.length) {
    const f = aVoir.pop(); if (vusE.has(f)) continue; vusE.add(f);
    for (const d of L(f).dyn) { if (!demarrage.has(d)) entrees.add(d); for (const g of fermer([d])) aVoir.push(g); }
  }
  // le vocabulaire du démarrage
  const exacts = new Set(), prefixes = new Set(), suffixes = new Set(), paires = new Set();
  const verser = (o) => { for (const w of o.exacts) exacts.add(w); for (const w of o.prefixes) prefixes.add(w); for (const w of o.suffixes) suffixes.add(w); for (const w of o.paires) paires.add(w); };
  for (const f of demarrage) if (!estDico(f)) verser(L(f));
  const ailleurs = [];
  for (const d of ['api', 'public', 'vinted-sync-extension']) listerFichiers(path.join(R, d), ailleurs, /\.(m?js|cjs|html|json)$/);
  for (const f of Object.keys(textes || {})) if (/[\\/](api|public|vinted-sync-extension)[\\/]/.test(path.relative(R, f).replace(/^/, '/')) && !ailleurs.includes(f)) ailleurs.push(f);
  // (28 déc., v18-rouges2) Un DICTIONNAIRE de l'app recopié tel quel dans l'extension (le paquet des gardes, esbuild : un bloc
  // « // src/i18n/langues/xx/… » jusqu'au module suivant) ne LIT aucune clé : il les définit pour l'extension. Ses mots ne
  // retiennent rien au démarrage de l'app (le 28 déc., robotFavoris15dec en 5 langues y retenait ~1,7 Ko gz de robotfav.*).
  const sansDicosRecopies = (t) => t.replace(/^[ \t]*\/\/ src\/i18n\/langues\/[^\n]*\n[\s\S]*?(?=^[ \t]*\/\/ (?:src|api|vinted-sync-extension|node_modules)\/|(?![\s\S]))/gm, '');
  const exactsAilleurs = new Set();
  for (const f of ailleurs) { let s = ''; try { s = textes && textes[f] != null ? textes[f] : fs.readFileSync(f, 'utf8'); } catch (_) {} for (const w of sansDicosRecopies(s).match(/[A-Za-z0-9_.-]+/g) || []) { exacts.add(w); exactsAilleurs.add(w); } }
  const P = [...prefixes], S = [...suffixes], D = [...paires].map((w) => w.split('\u0000'));
  const lue = (k, ex, pr, su, pa = []) => ex.has(k) || pr.some((p) => k.startsWith(p)) || su.some((s) => k.endsWith(s))
    || pa.some(([a, z]) => k.length >= a.length + z.length && k.startsWith(a) && k.endsWith(z));
  const base = {}, reste = {};
  for (const [k, v] of Object.entries(fr)) (lue(k, exacts, P, S, D) ? base : reste)[k] = v;
  // (26 nov., vocabulaire-article) `cle.art` (la forme « article » d'une clé, choisie par t() hors Sneakers)
  // part AVEC sa clé : t() la lit chaque fois qu'il lit `cle`.
  // (27 déc.) `cle@unSite`, `cle@ebayOuvert` (src/i18n/index.js) de même : arrivée après sa clé, la variante laissait lire
  // « Publier partout » au lieu de « Publier sur eBay » à la première ouverture (banc publier-partout, scénario J).
  for (const k of Object.keys(fr)) {
    if (!/\.art$|@[A-Za-z]+$/.test(k)) continue;
    const b = k.replace(/\.art$|@[A-Za-z]+$/, '');
    if (!(b in fr)) continue;
    if (b in base) { base[k] = fr[k]; delete reste[k]; } else { reste[k] = fr[k]; delete base[k]; }
  }
  const clesReste = Object.keys(reste);
  // les entrées qui PEUVENT lire une clé du reste (elles importent fr-reste en premier)
  // (11 déc., budget-stable) … et LEUR part du reste (`parEntree`) : les clés du reste que l'entrée et ses imports
  // statiques (hors démarrage) peuvent lire, avec leur forme « article ». Le build pose cette part avant l'entrée au
  // lieu du reste entier (≈ 250 Ko gz) : un écran ne télécharge que le français qu'il peut montrer. Une clé que
  // l'analyse n'aurait pas vue passe par le filet (src/i18n/index.js), qui charge alors le reste entier.
  const injecter = new Set();
  const parEntree = new Map();
  for (const e of entrees) {
    const ex = new Set(), pr = new Set(), su = new Set(), pa = new Set();
    for (const g of fermer([e])) { if (estDico(g) || demarrage.has(g)) continue; const o = L(g); o.exacts.forEach((w) => ex.add(w)); o.prefixes.forEach((w) => pr.add(w)); o.suffixes.forEach((w) => su.add(w)); o.paires.forEach((w) => pa.add(w)); }
    const PP = [...pr], SS = [...su], PA = [...pa].map((w) => w.split('\u0000'));
    const lues = clesReste.filter((k) => lue(k, ex, PP, SS, PA));
    if (!lues.length) continue;
    injecter.add(e);
    const part = {};
    for (const k of lues) { part[k] = reste[k]; for (const v of ['.art', '@unSite', '@ebayOuvert']) if (reste[k + v] != null) part[k + v] = reste[k + v]; }
    parEntree.set(e, part);
  }
  // (30 déc., v18-allege) LA PART DE COMPTABILITE. Le français que SEUL le Comptabilite livré (et ce qu'il est seul à importer)
  // peut lire quittait le démarrage d'App : il partait aussi à l'ouverture d'E-mails, de Stock, d'Argent, qui ne chargent pas
  // Comptabilite (≈ 20 Ko compressés). Il part maintenant AVEC Comptabilite (`baseCompta`, importée EN PREMIER par le morceau,
  // vite.config.js `sectionsDifferees`) : évaluée avant lui, aucune clé brute. Une clé n'y va que si TOUS ses lecteurs sont
  // « à Comptabilite seul » : un module qu'App/main (et ce qu'ils ouvrent avant l'app), « À relancer », « Depuis ta dernière
  // visite » ou une entrée à la demande (son graphe statique ENTIER) n'atteignent pas ; une clé qu'un fichier de api/, public/
  // ou de l'extension nomme reste au démarrage. Le reste (le filet) les porte aussi : une clé demandée trop tôt s'y trouve.
  const baseCompta = {};
  const COMPTA = path.join(R, 'src', 'ecrans', 'Comptabilite.jsx');
  if (partCompta && demarrage.has(COMPTA)) {
    const gApp = new Set(grapheMain);
    for (const g of fermer([APP])) gApp.add(g);
    for (const f of grapheMain) for (const d of L(f).dyn) if (d !== APP) for (const g of fermer([d])) gApp.add(g);
    for (const p of [path.join(R, 'src', 'natif', 'ecrans', 'RelancesVentes.jsx'), path.join(R, 'src', 'capteNotif', 'FeuilleArrivee.jsx')]) { try { if (fs.statSync(p).isFile()) for (const g of fermer([p])) gApp.add(g); } catch (_) {} }
    // Une entrée à la demande qu'ouvrent SEULS des modules « à Comptabilite seul » (une section, un écran demandé par
    // Comptabilite) ne s'ouvre qu'après lui : son graphe compte du côté de Comptabilite (point fixe).
    const gCompta = fermer([COMPTA]);
    const gSections = fermer(sources || []);
    const clos = new Map();
    for (const e of entrees) clos.set(e, fermer([e]));
    const tous = new Set([...demarrage, ...gSections]);
    for (const c of clos.values()) for (const g of c) tous.add(g);
    const dynDe = new Map();
    for (const f of tous) for (const d of L(f).dyn) { if (!dynDe.has(d)) dynDe.set(d, new Set()); dynDe.get(d).add(f); }
    const cotéCompta = new Set();
    const compte = new Map();   // module -> nombre d'entrées (hors côté Comptabilite) qui l'atteignent
    const recompter = () => { compte.clear(); for (const [e, c] of clos) if (!cotéCompta.has(e)) for (const g of c) compte.set(g, (compte.get(g) || 0) + 1); };
    for (let tour = 0; tour < 100; tour++) {
      recompter();
      const chez = new Set([...gCompta, ...gSections]);
      for (const e of cotéCompta) for (const g of clos.get(e)) chez.add(g);
      let neuf = false;
      for (const e of entrees) {
        if (cotéCompta.has(e)) continue;
        const par = dynDe.get(e), ce = clos.get(e);
        // chaque module qui l'ouvre ne se charge qu'avec Comptabilite : ni App, ni une AUTRE entrée qui n'est pas de son côté
        if (par && par.size && [...par].every((f) => chez.has(f) && !gApp.has(f) && (compte.get(f) || 0) - (ce.has(f) ? 1 : 0) === 0)) { cotéCompta.add(e); neuf = true; }
      }
      if (!neuf) break;
    }
    recompter();
    const seul = (f) => !gApp.has(f) && !compte.get(f);
    // Les lecteurs : tout module qu'on peut charger SANS Comptabilite (App, main, une entrée qui n'est pas de son côté),
    // et les mots de api/, public/, de l'extension. Une clé qu'un seul d'entre eux peut lire reste au démarrage.
    const ex2 = new Set(exactsAilleurs), pr2 = new Set(), su2 = new Set(), pa2 = new Set();
    for (const f of tous) {
      if (estDico(f) || seul(f)) continue;
      const o = L(f); o.exacts.forEach((w) => ex2.add(w)); o.prefixes.forEach((w) => pr2.add(w)); o.suffixes.forEach((w) => su2.add(w)); o.paires.forEach((w) => pa2.add(w));
    }
    const P2 = [...pr2], S2 = [...su2], D2 = [...pa2].map((w) => w.split('\u0000'));
    const variante = (k) => /\.art$|@[A-Za-z]+$/.test(k) && (k.replace(/\.art$|@[A-Za-z]+$/, '') in fr);
    for (const k of Object.keys(base)) if (!variante(k) && !lue(k, ex2, P2, S2, D2)) baseCompta[k] = base[k];
    for (const k of Object.keys(base)) if (variante(k) && (k.replace(/\.art$|@[A-Za-z]+$/, '') in baseCompta)) baseCompta[k] = base[k];
    for (const k of Object.keys(baseCompta)) delete base[k];
  }
  return { base, reste, demarrage, entrees, injecter, parEntree, baseCompta };
}

// (21 déc., dico-demarrage) L'ANALYSE DU BUILD, EN UN SEUL ENDROIT. vite.config.js (`francaisDiffere.buildStart`) et
// scripts/audit-francais-differe.cjs appellent CETTE fonction : la part du démarrage mesurée par l'audit est celle que le
// build pose dans le morceau App (`BASE`), jamais une autre. Le démarrage se juge sur le Comptabilite LIVRÉ (ses sections
// découpées par scripts/_sections-differees.cjs, leur français parti avec elles) ; `sansSections` (VRM_SANS_SECTIONS=1)
// livre Comptabilite d'un seul tenant. `textes` : des fichiers remplacés en mémoire (témoins et mutations de l'audit) ;
// le texte de Comptabilite qu'on découpe est celui de `textes` s'il y est.
function analyserCommeLeBuild(R, dico, { textes = {}, sansSections = false, sections = null } = {}) {
  const COMPTA = path.join(R, 'src', 'ecrans', 'Comptabilite.jsx');
  const S = sansSections ? null : (sections || require('./_sections-differees.cjs'));
  const srcCompta = textes[COMPTA] != null ? textes[COMPTA] : fs.readFileSync(COMPTA, 'utf8');
  const rs = S ? S.decouperUneFois(R, COMPTA, srcCompta) : null;
  const morceauxTextes = {};
  if (rs && rs.faites.length) for (const [f, c] of Object.entries(rs.morceaux)) morceauxTextes[path.join(rs.dirMorceau, f)] = c;
  const decoupe = !!(rs && rs.faites.length);
  const tx = decoupe ? { ...textes, [COMPTA]: rs.code, ...morceauxTextes } : textes;
  const a = analyser(R, dico, Object.keys(tx).length ? tx : undefined, decoupe ? Object.keys(morceauxTextes) : undefined, { partCompta: decoupe });
  const francaisSections = new Map();
  // (30 déc.) une section ne s'ouvre qu'avec Comptabilite : la part de Comptabilite est déjà là (elle ne la répète pas)
  if (decoupe) for (const [f, d] of Object.entries(S.francaisDesMorceaux(R, rs, dico, { ...a.base, ...a.baseCompta }, a.demarrage))) francaisSections.set(f, d);
  return { a, rs: decoupe ? rs : null, francaisSections, COMPTA };
}

module.exports = { analyser, analyserCommeLeBuild, dictionnaire, creer };
