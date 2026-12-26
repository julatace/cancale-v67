// ════════════════════════════════════════════════════════════════════════════
// AUDIT « LES FORMATS SUIVENT LA LANGUE » (17 déc., audit des traductions S1-6, S2-1, S2-2 —
// docs/audits/2026-12-17-traductions.md). Lecture seule.
//
// Mesuré le 17 déc. : 393 appels de date ou de nombre écrits en `'fr-FR'` et 70 en `undefined` (la langue du
// NAVIGATEUR, pas celle choisie dans Paramètres → Langue) ; `montant()` écrivait « 183,00 € » en anglais. Les
// gardes de la traduction ne regardaient que le texte JSX : ce français-là passait.
//
//  M1 `montant()` (src/format.js) EXÉCUTÉ dans chaque langue : « €183.00 » (en), « 1.680,50 € » (de), le
//     français inchangé (« 1 680,50 € »), l'euro jamais converti, une devise étrangère dite par son code.
//  M2 aucun format de date ou de nombre de src/ (hors src/i18n/) n'est figé en `'fr-FR'`, en `undefined` ou sans
//     langue : `toLocaleDateString` · `toLocaleTimeString` · `toLocaleString` · `new Intl.DateTimeFormat` ·
//     `NumberFormat` · `RelativeTimeFormat` · `ListFormat` · `dateLocale(d, 'fr-FR')`. La langue est
//     `localeCourante()` (src/i18n). Exceptions NOMMÉES ci-dessous (une donnée rangée, un document en français) ou
//     marquées sur la ligne par `format-fr :` suivi de la raison.
//  M3 aucun formateur construit UNE fois au chargement d'un module avec `localeCourante()` (la langue de ce
//     moment-là resterait figée) : construit à l'appel, ou gardé par langue.
//  M4 les titres des quatre tâches (Ventes, Annonces, Messages, Achats — App.jsx `TITRES_TACHE`) passent par tr().
//
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// (18 déc., B6) Le choix de la langue est caché au lancement (src/i18n/index.js `choixLangueOuvert`) : ce contrôle juge les
// cinq langues, il ouvre le crochet de banc (le verrou lui-même : scripts/audit-langue-lancement.cjs).
globalThis.__vrmBancLangues = true;
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = process.env.TRAD_RACINE || path.join(__dirname, '..');

// Fichiers où le français est VOULU (la raison dit pourquoi). Rien d'autre.
const EXCEPTIONS = {
  'src/inventaireSynchro.js': 'soldAt est une DONNÉE rangée (jamais selon la langue de l’écran)',
  'src/exempleDonnees.js': 'données d’exemple rangées',
  'src/dossierLitige.js': 'le dossier de litige est un document en français',
  'src/copieAnnonces.js': 'la date est dans une phrase française du fichier téléchargé, à traduire avec son texte',
  'src/sauvegardeDonnees.js': 'idem : phrase française du fichier de sauvegarde',
  'src/ecrans/Impression.js': 'idem : « Établi le … » d’un document imprimé en français',
  'src/accueil-demo.js': 'page publique (budget de l’accueil, sa propre langue)',
  'src/tvaMarge.js': 'mention légale de facture (régime de la marge), en français',
  'src/calculetteAchat.js': 'copié tel quel dans l’extension (vrm-regles-achat.js, scripts/regles-achat-extension.cjs) : la copie publiée ne change pas',
  'src/coutVente.js': 'idem : copié dans l’extension avec la calculette (vrm-regles-achat.js)',
  'src/format.js': 'la règle elle-même (le français y est écrit à la main, les autres langues par Intl)',
};
const exceptionDe = (rel) => (rel.startsWith('src/facturePro/') ? 'facture : document légal en français' : EXCEPTIONS[rel] || null);

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 900) : ''}`); };

function lireSources(racine) {
  const out = {};
  (function marche(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules') marche(p); } else if (/\.(js|jsx|mjs)$/.test(e.name)) out[path.relative(racine, p).replace(/\\/g, '/')] = fs.readFileSync(p, 'utf8');
    }
  })(path.join(racine, 'src'));
  return out;
}
// Les commentaires retirés (un format cité dans un commentaire n'est pas un appel), les chaînes gardées.
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, (m) => (/format-fr\s*:/.test(m) ? m : m.replace(/[^\n]/g, ' '))).replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, a) => (/format-fr\s*:/.test(m) ? m : a));

const FIGE = `(?:'fr-FR'|"fr-FR"|undefined)`;
const MOTIFS = [
  ['toLocale*String(fr-FR|undefined)', new RegExp(`\\.toLocale(?:Date|Time)?String\\(\\s*${FIGE}`, 'g')],
  ['toLocale*String() sans langue', /\.toLocale(?:Date|Time)?String\(\s*\)/g],
  ['new Intl.*(fr-FR|undefined)', new RegExp(`new\\s+Intl\\.(?:DateTimeFormat|NumberFormat|RelativeTimeFormat|ListFormat|PluralRules)\\(\\s*(?:${FIGE}|\\))`, 'g')],
  ["dateLocale(d, 'fr-FR')", /\bdateLocale\((?:[^(),]|\([^()]*\))+,\s*(?:'fr-FR'|"fr-FR"|undefined)/g],
];

function m2(sources) {
  const fautes = [];
  for (const [rel, src] of Object.entries(sources)) {
    if (rel.startsWith('src/i18n/') || exceptionDe(rel)) continue;
    const lignes = sansCommentaires(src).split('\n');
    lignes.forEach((l, i) => {
      if (/format-fr\s*:/.test(l)) return;
      for (const [nom, re] of MOTIFS) { re.lastIndex = 0; if (re.test(l)) fautes.push(`${rel}:${i + 1} (${nom})`); }
    });
  }
  return fautes;
}
function m3(sources) {
  const fautes = [];
  for (const [rel, src] of Object.entries(sources)) {
    if (rel.startsWith('src/i18n/')) continue;
    sansCommentaires(src).split('\n').forEach((l, i) => {
      // au niveau du module (colonne 0) : `const X = new Intl.…(localeCourante()` ou une IIFE qui le rend
      if (/^(?:export\s+)?(?:const|let|var)\s+\w+\s*=\s*(?:\(\s*\(\s*\)\s*=>\s*\{\s*try\s*\{\s*return\s+)?new\s+Intl\.\w+\(\s*\[?\s*localeCourante\(\)/.test(l)) fautes.push(`${rel}:${i + 1}`);
    });
  }
  return fautes;
}
function m4(sources) {
  const app = sources['src/App.jsx'] || '';
  const m = /const TITRES_TACHE\s*=\s*\{([^}]*)\}/.exec(app);
  if (!m) return ['TITRES_TACHE introuvable'];
  const fautes = [];
  for (const k of ['ventes', 'annonces', 'messages', 'achats']) {
    const v = new RegExp(`\\b${k}\\s*:\\s*([^,}]+)`).exec(m[1]);
    if (!v || !/^\s*tr\(\s*'[^']+'\s*\)\s*$/.test(v[1])) fautes.push(`${k} : ${v ? v[1].trim() : 'absent'}`);
  }
  return fautes;
}

// M1 : la vraie fonction, exécutée (un dossier à part : src/format.js et src/i18n/index.js, rien d'autre).
async function m1(sources, etiquette) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-trad-formats-'));
  try {
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
    fs.mkdirSync(path.join(dir, 'i18n', 'langues'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'format.js'), sources['src/format.js']);
    fs.writeFileSync(path.join(dir, 'i18n', 'index.js'), sources['src/i18n/index.js']);
    require('./_i18n-copie.cjs').pointerServeurI18n(path.join(dir, 'i18n', 'index.js'));   // (24 déc.) l'import du serveur, vers le vrai module
    for (const f of fs.readdirSync(path.join(R, 'src/i18n/langues'))) if (/-accueil\.js$/.test(f)) fs.copyFileSync(path.join(R, 'src/i18n/langues', f), path.join(dir, 'i18n', 'langues', f));
    for (const l of ['en', 'es', 'it', 'de']) fs.writeFileSync(path.join(dir, 'i18n', 'langues', l + '.js'), 'export default {};');
    // un dossier neuf par jugement : les deux modules sont neufs (aucune requête `?x`, sinon format.js lirait une AUTRE instance d'i18n)
    const F = await import(pathToFileURL(path.join(dir, 'format.js')).href);
    const I = await import(pathToFileURL(path.join(dir, 'i18n', 'index.js')).href);
    const nb = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ');
    const res = {};
    for (const l of ['fr', 'en', 'de', 'it', 'es']) {
      await I.appliquerLangue(l);
      res[l] = [F.montant(183), F.montant(1680.5), F.montant(-5), F.montant(12, { signe: true }), F.montant({ amount: '12.5', currency_code: 'GBP' }), F.montant(null), F.montant(-0.001)].map(nb);
    }
    await I.appliquerLangue('fr');
    return res;
  } finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}
const ATTENDU = {
  fr: ['183,00 €', '1 680,50 €', '-5,00 €', '+12,00 €', '12,50 GBP', '—', '0,00 €'],
  en: ['€183.00', '€1,680.50', '-€5.00', '+€12.00', 'GBP 12.50', '—', '€0.00'],
  de: ['183,00 €', '1.680,50 €', '-5,00 €', '+12,00 €', '12,50 GBP', '—', '0,00 €'],
  it: ['183,00 €', '1.680,50 €', '-5,00 €', '+12,00 €', '12,50 GBP', '—', '0,00 €'],
  es: ['183,00 €', '1.680,50 €', '-5,00 €', '+12,00 €', '12,50 GBP', '—', '0,00 €'],
};

async function juger(sources, etiquette, bavard) {
  const avant = ko;
  let r = null; try { r = await m1(sources, etiquette); } catch (e) { r = { erreur: e.message }; }
  for (const l of Object.keys(ATTENDU)) {
    const vu = r && r[l];
    const bon = Array.isArray(vu) && ATTENDU[l].every((x, i) => vu[i] === x);
    if (bavard || !bon) dit(bon, `M1 montant() en ${l} : ${ATTENDU[l].slice(0, 2).join(' · ')}…`, vu ? JSON.stringify(vu) : JSON.stringify(r));
  }
  const f2 = m2(sources);
  if (bavard || f2.length) dit(!f2.length, `M2 aucun format de date ou de nombre figé en français ou sur la langue du navigateur (${f2.length})`, f2.slice(0, 25).join(' · ') + (f2.length > 25 ? ` … (+${f2.length - 25})` : ''));
  const f3 = m3(sources);
  if (bavard || f3.length) dit(!f3.length, 'M3 aucun formateur construit au chargement d’un module (langue figée)', f3.join(' · '));
  const f4 = m4(sources);
  if (bavard || f4.length) dit(!f4.length, 'M4 les titres des tâches (Ventes, Annonces, Messages, Achats) passent par tr()', f4.join(' · '));
  return ko > avant;
}

(async () => {
  const sources = lireSources(R);
  if (!process.argv.includes('--prouve')) {
    await juger(sources, 'reel', true);
    console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
    process.exit(ko ? 1 : 0);
  }
  // Chaque mutation réaffaiblit UNE règle : l'audit doit rougir.
  const avec = (rel, f) => ({ ...sources, [rel]: f(sources[rel]) });
  const MUT = [
    ['montant() redevient français partout', avec('src/format.js', (s) => s.replace("if (loc !== 'fr-FR')", 'if (false)'))],
    ["une date figée en 'fr-FR'", avec('src/MaSemaine.jsx', (s) => s + "\nexport const _mut = (d) => d.toLocaleDateString('fr-FR', { day: 'numeric' });\n")],
    ['une date sur la langue du navigateur', avec('src/MaSemaine.jsx', (s) => s + '\nexport const _mut = (d) => new Intl.DateTimeFormat(undefined, { day: "numeric" }).format(d);\n')],
    ['un nombre sans langue', avec('src/MaSemaine.jsx', (s) => s + '\nexport const _mut = (n) => n.toLocaleString();\n')],
    ['un formateur figé au chargement', avec('src/MaSemaine.jsx', (s) => s + "\nconst _MUT = new Intl.NumberFormat(localeCourante(), { style: 'percent' });\n")],
    ['le titre « Achats » en dur', avec('src/App.jsx', (s) => s.replace("achats:tr('nav.achats')", "achats:'Achats'"))],
  ];
  let manque = 0;
  for (const [nom, src] of MUT) {
    const avantKo = ko;
    const rouge = await juger(src, 'mut', false);
    ko = avantKo;
    if (!rouge) manque++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'reste VERT (la garde ne voit rien)'}`);
  }
  console.log(manque ? `\n❌ ${manque} mutation(s) non vue(s)` : '\n✅ chaque mutation rougit l’audit');
  process.exit(manque ? 1 : 0);
})();
