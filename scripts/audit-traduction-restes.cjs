// ════════════════════════════════════════════════════════════════════════════
// AUDIT « LE FRANÇAIS QUE LES GARDES NE VOYAIENT PAS » (17 déc., audit des traductions S1-6 —
// docs/audits/2026-12-17-traductions.md). Lecture seule.
//
// `audit-traduction` (F1-F3) lit le texte JSX des écrans migrés et plafonne celui des autres. Trois angles morts
// laissaient 300 à 470 textes français par langue à l'écran :
//  P  les PROPRIÉTÉS qui portent un texte : `l="Ventes"`, `desc="…"`, `titre=`, `libelle=`, `sous=`, `phrase=`,
//     `detail=`, `resume=`, `label=`, `title=`, `placeholder=`, `aria-label=`, `alt=`, `porte=`, `hors=` — dans TOUS
//     les fichiers .jsx/.js de src/ (hors src/i18n/) ;
//  M  les MODULES .js purs qui fabriquent des phrases (`smsColis.js`, `tesDonnees.js`, `plateformes.js`…) : chaque
//     chaîne ou morceau de gabarit qui est une phrase française ;
//  (les FORMATS — `'fr-FR'`, `undefined` — sont gardés par audit-traduction-formats.)
// Un texte est FRANÇAIS s'il porte au moins un mot d'une liste FIXE de mots propres au français (`MOTS_FR`) et deux mots
// au moins (ou un seul mot accentué). Les journaux (`console.*`), les erreurs levées (`throw new Error`), les clés
// d'objet, les imports et les appels `tr()`/`t()` ne comptent pas.
//
// Le compte, fichier par fichier, ne peut que BAISSER : plafonds dans scripts/traduction-restes-plafonds.json. Un
// fichier qui monte, ou un fichier neuf qui en porte, est ROUGE. `--relever` réécrit les plafonds au niveau mesuré
// (refuse de monter sans `--forcer`). `--prouve` : chaque mutation doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
let parser;
try { parser = require(path.join(__dirname, '..', 'node_modules', '@babel', 'parser')); } catch (_) { parser = require('@babel/parser'); }
const R = process.env.TRAD_RACINE || path.join(__dirname, '..');
const PLAFONDS_F = path.join(__dirname, 'traduction-restes-plafonds.json');
const PROPS = new Set(['l', 'desc', 'titre', 'libelle', 'sous', 'phrase', 'detail', 'resume', 'label', 'title', 'placeholder', 'aria-label', 'alt', 'porte', 'hors', 'texte', 'sousTitre', 'consigne', 'vide']);
// Les modules qui ne sont PAS de l'interface : données, règles serveur recopiées, textes envoyés tels quels ailleurs.
// (23 déc., intégration IA — décision du coordinateur) `src/ia/consignes*.js` : les consignes envoyées au MODÈLE, le vocabulaire
// comparé au texte des acheteurs, les messages écrits dans la langue de l'ACHETEUR, les sources citées — jamais l'interface.
// (24 déc., train app 7 — décision de Julien relayée par le coordinateur, AUCUN plafond relevé) Même logique que `src/ia/consignes` :
// les CONSIGNES envoyées au modèle d'IA (jamais affichées) et le VOCABULAIRE DES SITES (mots officiels d'état d'eBay et de Vinted,
// textes écrits DANS l'annonce, dans la langue du site, et comparés à ce que le site ou l'acheteur écrit) — pas l'interface.
const TEXTE_MACHINE = ['src/ebay/publierIa/passe.js', 'src/favorisIa.js', 'src/etiquetage/lirePhoto.js', 'src/serie/vrac/verifierIA.js',
  'src/atelier/iaFiche.js', 'src/publier/annonceVinted.js', 'src/publier/prixIA.js',
  'src/ebay/publierIa/etatsEbay.js', 'src/ebay/justesse.js', 'src/publier/etatTolerant.js', 'src/masse/modelesAnnonce.js',
  'src/ebay/titreRecherche.js', 'src/ebay/complet.js', 'src/ebay/faqAnnonce.js'];
// Les phrases SOURCES traduites par une table vérifiée : src/aideEtapes.js (GÉNÉRÉ, les gestes du « ? ») est traduit phrase à
// phrase par src/i18n/aideContenu.js, et scripts/audit-aide-langues.cjs rougit si une phrase n'y a pas ses 4 traductions.
TEXTE_MACHINE.push('src/aideEtapes.js');
const HORS_MODULES = [/^src\/i18n\//, /^src\/nouveautes(Langues)?\.js$/, /^src\/legal\//, /\.test\.m?js$/, /^src\/ia\/consignes[A-Za-z]*\.js$/, /^src\/bordereaux\/gardeConversation\.js$/,
  ...TEXTE_MACHINE.map((f) => new RegExp('^' + f.replace(/[.\/]/g, (c) => '\\' + c) + '$'))];
// (18 déc., train #2226) EXCEPTIONS APPROUVÉES PAR JULIEN le 18 déc. (question du coordinateur, réponse « Oui, ces 3 ») : plafond
// EXACTEMENT 1, pour ces 3 fichiers seulement — des textes jamais montrés à l'écran, que le lexique prend pour du français.
// Un plafond plus haut pour l'un d'eux, ou un autre fichier ajouté ici, est ROUGE (contrôle E plus bas).
const EXCEPTIONS_JULIEN = {
  // le CHEMIN d'une donnée (`chemin: 'comptes.*.actif'`, lu par l'app dans vinted_baisse_regle), jamais affiché
  'src/automatisations/cles.js': 1,
  // la liste de POLICES du canevas de l'image « Partager mon mois » (`system-ui, …, sans-serif`), jamais affichée
  'src/natif/partageMoisImage.js': 1,
  // PREFIXE_RAISON_ANNUL : le repère interne comparé aux raisons ENREGISTRÉES (« connu, sans action · annulation : ») —
  // le traduire casserait la reconnaissance des ventes annulées déjà rangées
  'src/annulationNonReliee.js': 1,
};

// (28 déc.) Les TABLES FABRIQUÉES à cinq langues : une entrée dont les 5 textes sont là EST traduite ; une seule langue absente ou vide ⇒ elle compte.
const TABLES_5_LANGUES = new Set(['src/retourAction/textes.gen.js']);
const entree5Langues = (n) => n.type === 'ObjectExpression' && ['fr', 'en', 'es', 'it', 'de'].every((l) => n.properties.some((p) => p.type === 'ObjectProperty'
  && (p.key.name || p.key.value) === l && p.value.type === 'StringLiteral' && p.value.value.trim()));

const norm = (s) => String(s).replace(/[\u00a0\u202f]/g, ' ').replace(/[’]/g, "'").replace(/\s+/g, ' ').trim();
const mots = (s) => (norm(s).toLowerCase().match(/[a-zà-ÿœæ]+(?:'[a-zà-ÿœæ]+)?/g) || []);

// (17 déc.) Le lexique est FIXE (une liste de mots propres au français, 4 lettres au moins), pas déduit des dictionnaires :
// sinon chaque traduction ajoutée (de nouveaux mots français dans fr.js) ferait MONTER les comptes et le cliquet mentirait.
const MOTS_FR = `aucun aucune aussi autre autres avant avec avoir bientôt bonne cela celle celui cette ceux chaque chez choisis choisir
combien comme compte comptes dans demain depuis derniers dernier dernière déjà donc dont elle elles encore enregistrer ensuite
entre être était fait faire faut fois ici jamais jour jours leur leurs lire lues lus mais même mois moins notre nous ouvre ouvrir
parce pendant personne peut peux plus pour pourquoi première prix puis quand quel quelle quelque rien rangé reçu relié reliée
semaine sans selon sera seront seul seule seulement sont sous suivant suivre tant toujours tous tout toute toutes très trop vendu
vendue vendues ventes vers votre vous colis annonce annonces achat achats envoi envoyé envoyée bordereau bordereaux livraison
réessaie réessayer modifier supprimer ajouter fermer annuler valider télécharger vérifier vérifié lecture lu pas encore cet ton tes
ta ses leurs aujourd'hui hier semaine mois année l'extension l'app l'annonce n'est n'a d'achat d'un d'une qu'il c'est j'ai`.split(/\s+/).filter((m) => m.length >= 4 || m.includes("'"));
async function lexique() { return new Set(MOTS_FR); }
function francais(s, LEX) {
  const n = norm(s);
  if (n.length < 4 || /^[a-z0-9_.-]+$/i.test(n) || /^(https?:|\/|#|\.|data:|[@[{(<])/.test(n) || /[{};]\s*$|=>|\$\{/.test(n)) return false;
  if (!/\s/.test(n) && /[:_\-/]/.test(n)) return false;   // un identifiant (« vrm:vitesse-envoi », « mes_annonces »)
  const ms = mots(n); if (!ms.length) return false;
  const fr = ms.filter((m) => LEX.has(m));
  if (!fr.length) return false;
  return ms.length >= 2 || /[éèêàçùûôîœ]/i.test(n);
}

function lireSources() {
  const out = {};
  (function marche(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (e.name !== 'node_modules') marche(p); }
      else if (/\.(js|jsx)$/.test(e.name)) out[path.relative(R, p).replace(/\\/g, '/')] = fs.readFileSync(p, 'utf8');
    }
  })(path.join(R, 'src'));
  return out;
}
const ENFANTS = (n) => Object.keys(n).filter((k) => !['loc', 'start', 'end', 'leadingComments', 'trailingComments', 'innerComments', 'extra'].includes(k));
// Parcours de l'arbre ; `ignore(n, parent, cle)` coupe une branche.
function marcher(n, f, parent = null, cle = null) {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) { for (const x of n) marcher(x, f, parent, cle); return; }
  if (typeof n.type !== 'string') return;
  if (f(n, parent, cle) === false) return;
  for (const k of ENFANTS(n)) marcher(n[k], f, n, k);
}
const nomAppel = (c) => { const x = c && c.callee; if (!x) return ''; if (x.type === 'Identifier') return x.name; if (x.type === 'MemberExpression') return (x.object.name || (x.object.type === 'MemberExpression' && x.object.property && x.object.property.name) || '') + '.' + (x.property.name || ''); return ''; };
const coupe = (n) => {
  if (n.type === 'CallExpression') { const a = nomAppel(n); if (/^(console\.\w+|tr|t|trEbt|tf|aCle|require|import|RegExp|document\.querySelector(All)?|\w+\.querySelector(All)?|\w+\.(closest|matches|getAttribute|setAttribute|getItem|setItem|removeItem|addEventListener|removeEventListener|dispatchEvent|includes|startsWith|endsWith|test|match|replace|split|indexOf))$/.test(a)) return true; }
  if (n.type === 'NewExpression' && n.callee && /^(Error|TypeError|RangeError|RegExp|CustomEvent|Event)$/.test(n.callee.name || '')) return true;
  if (n.type === 'ThrowStatement' || n.type === 'ImportDeclaration' || n.type === 'ExportAllDeclaration' || n.type === 'TSTypeAnnotation') return true;
  if (n.type === 'ObjectProperty' && n.computed === false) return false;   // la clé ne compte pas, la valeur oui (voir plus bas)
  return false;
};

// (31 déc., 5.823.2) LA FACTURE a SA table de traduction (src/facturePro/langues.js, `TABLES` : en, es, it, de), hors de src/i18n
// parce que sa langue est celle de l'ACHETEUR. Une phrase de src/facturePro/ traduite dans les QUATRE langues par cette table n'est
// pas du français resté : lue dans la source jugée (une langue manquante ⇒ elle recompte ; mutations plus bas).
const DOSSIER_FACTURE = 'src/facturePro/';
function traduitesFacture(src) {
  const parLangue = {};
  let ast; try { ast = parser.parse(src || '', { sourceType: 'module', errorRecovery: true }); } catch (_) { return new Set(); }
  marcher(ast.program, (n) => {
    if (n.type !== 'ObjectProperty' || n.value.type !== 'ObjectExpression') return;
    const l = n.key.name || n.key.value; if (!['en', 'es', 'it', 'de'].includes(l)) return;
    const S = (parLangue[l] = parLangue[l] || new Set());
    for (const p of n.value.properties) if (p.type === 'ObjectProperty' && p.value.type === 'StringLiteral' && p.value.value.trim()) S.add(norm(p.key.name || p.key.value));
  });
  const L = ['en', 'es', 'it', 'de'].map((l) => parLangue[l] || new Set());
  return new Set([...L[0]].filter((k) => L.every((S) => S.has(k))));
}
// Une pile de polices (« -apple-system,… ») ou un sélecteur CSS (« >.n-v4-pp … ») n'est pas une phrase.
const texteCss = (t) => /^-apple-system,/.test(String(t)) || /^>\s*[.#\[][\w-]/.test(String(t));

function compter(sources, LEX) {
  const FACTURE = traduitesFacture(sources['src/facturePro/langues.js']);
  const props = {}, modules = {}, exemples = {};
  for (const [rel, src] of Object.entries(sources)) {
    if (rel.startsWith('src/i18n/')) continue;
    const jsx = /\.jsx$/.test(rel);
    let ast; try { ast = parser.parse(src, { sourceType: 'module', plugins: ['jsx', 'importMeta', 'topLevelAwait', 'classProperties', 'optionalChaining', 'nullishCoalescingOperator', 'dynamicImport'], errorRecovery: true }); } catch (_) { continue; }
    let nP = 0, nM = 0; const ex = [];
    const estModule = /\.js$/.test(rel) && !HORS_MODULES.some((re) => re.test(rel));
    // P — les propriétés JSX
    marcher(ast.program, (n) => {
      if (n.type !== 'JSXAttribute' || !n.name) return;
      const nom = n.name.type === 'JSXNamespacedName' ? n.name.namespace.name + ':' + n.name.name.name : n.name.name;
      if (!PROPS.has(nom) || !n.value) return;
      const v = n.value;
      const textes = v.type === 'StringLiteral' ? [v.value]
        : v.type === 'JSXExpressionContainer' && v.expression.type === 'StringLiteral' ? [v.expression.value]
        : v.type === 'JSXExpressionContainer' && v.expression.type === 'TemplateLiteral' ? [v.expression.quasis.map((q) => q.value.cooked).join(' ')]
        : [];
      for (const t of textes) if (francais(t, LEX)) { nP++; if (ex.length < 4) ex.push(`${nom}="${norm(t).slice(0, 60)}"`); }
    });
    // M — les phrases des modules .js purs (hors JSX, hors appels de journal, d'erreur, de tr())
    // Le français passé à `trOu('cle', 'français')` (ou à l'enveloppe que le module déclare : `// francais-differe: repli dit`)
    // est le REPLI d'un texte traduit : il ne compte pas.
    const replis = new Set(['trOu', ...((/francais-differe:\s*repli\s+([\w ,]+)/.exec(src) || [])[1] || '').split(/[\s,]+/).filter(Boolean)]);
    if (estModule && !jsx) {
      marcher(ast.program, (n, parent, cle) => {
        if (coupe(n)) return false;
        if (TABLES_5_LANGUES.has(rel) && entree5Langues(n)) return false;
        if (n.type === 'CallExpression' && n.callee && n.callee.type === 'Identifier' && replis.has(n.callee.name)) return false;
        if (parent && parent.type === 'ObjectProperty' && cle === 'key') return;
        if (parent && (parent.type === 'MemberExpression' || parent.type === 'OptionalMemberExpression') && cle === 'property') return;
        if (parent && /^(Binary|Logical)Expression$/.test(parent.type) && /^(===|!==|==|!=|in)$/.test(parent.operator || '')) return;
        if (parent && parent.type === 'SwitchCase') return;
        if (parent && parent.type === 'JSXAttribute') return;   // compté en P
        const t = n.type === 'StringLiteral' ? n.value : n.type === 'TemplateLiteral' ? n.quasis.map((q) => q.value.cooked).join(' ') : null;
        if (t == null) return;
        if (francais(t, LEX) && !texteCss(t) && !(rel.startsWith(DOSSIER_FACTURE) && FACTURE.has(norm(t)))) { nM++; if (ex.length < 4) ex.push(`« ${norm(t).slice(0, 60)} »`); }
        if (n.type === 'TemplateLiteral') return false;
      });
    }
    if (nP) props[rel] = nP;
    if (nM) modules[rel] = nM;
    if (ex.length) exemples[rel] = ex;
  }
  return { props, modules, exemples };
}

function juger(C, PL, bavard) {
  const fautes = [];
  // E — les exceptions de Julien (18 déc.) : chacune à 1 au plus, et la liste ne s'allonge pas en silence.
  for (const [f, max] of Object.entries(EXCEPTIONS_JULIEN)) { const v = PL && PL.modules ? PL.modules[f] : undefined; if (v != null && v > max) fautes.push(`exception ${f} : plafond ${v} > ${max} approuvé par Julien le 18 déc.`); }
  if (Object.keys(EXCEPTIONS_JULIEN).length !== 3) fautes.push('exceptions de Julien : exactement 3 fichiers approuvés le 18 déc.');
  for (const cat of ['props', 'modules']) {
    const pl = (PL && PL[cat]) || {};
    for (const [f, n] of Object.entries(C[cat])) if (n > (pl[f] || 0)) fautes.push(`${cat} ${f} : ${n} > plafond ${pl[f] || 0} (${(C.exemples[f] || []).join(' · ')})`);
  }
  const tot = (o) => Object.values(o).reduce((a, x) => a + x, 0);
  if (bavard) {
    console.log(`P  propriétés à texte français : ${tot(C.props)} dans ${Object.keys(C.props).length} fichiers (plafond total ${tot((PL && PL.props) || {})})`);
    console.log(`M  phrases françaises des modules .js : ${tot(C.modules)} dans ${Object.keys(C.modules).length} fichiers (plafond total ${tot((PL && PL.modules) || {})})`);
  }
  return fautes;
}

(async () => {
  const LEX = await lexique();
  const sources = lireSources();
  const PL = (() => { try { return JSON.parse(fs.readFileSync(PLAFONDS_F, 'utf8')); } catch (_) { return null; } })();
  const arg = process.argv;
  if (arg.includes('--relever')) {
    const C = compter(sources, LEX);
    if (PL && !arg.includes('--forcer')) { const f = juger(C, PL, false); if (f.length) { console.log('❌ des plafonds monteraient (--forcer pour le vouloir) :\n  ' + f.slice(0, 20).join('\n  ')); process.exit(1); } }
    const tri = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
    fs.writeFileSync(PLAFONDS_F, JSON.stringify({ props: tri(C.props), modules: tri(C.modules) }, null, 1) + '\n');
    console.log('plafonds réécrits : ' + path.relative(R, PLAFONDS_F)); process.exit(0);
  }
  if (!PL) { console.log('❌ scripts/traduction-restes-plafonds.json absent'); process.exit(1); }
  if (!arg.includes('--prouve')) {
    const C = compter(sources, LEX);
    const f = juger(C, PL, true);
    console.log(f.length ? `❌ ${f.length} fichier(s) au-dessus de leur plafond :\n  ${f.slice(0, 30).join('\n  ')}` : '✅ aucun fichier ne regagne du français (propriétés, modules .js)');
    // Un plafond au-dessus de la mesure : à baisser (dit, pas rouge — `--relever`).
    let haut = 0; for (const cat of ['props', 'modules']) for (const [k, v] of Object.entries(PL[cat] || {})) if ((C[cat][k] || 0) < v) haut++;
    if (haut) console.log(`ℹ️  ${haut} plafond(s) au-dessus de la mesure : node scripts/audit-traduction-restes.cjs --relever`);
    process.exit(f.length ? 1 : 0);
  }
  const avec = (rel, f) => ({ ...sources, [rel]: f(sources[rel] || '') });
  const MUT = [
    ['une propriété l= en français', avec('src/MaSemaine.jsx', (s) => s + '\nexport const _M = () => <Widget l="Bénéfice brut de la semaine"/>;\n')],
    ['un desc= en français', avec('src/MaSemaine.jsx', (s) => s + '\nexport const _M = () => <Ecran desc="Tout ce que tu as vendu cette semaine"/>;\n')],
    ['une phrase dans un module .js', avec('src/libelles.js', (s) => s + "\nexport const _M = (n) => `Tes annonces ne sont pas encore lues (${n})`;\n")],
    ['un fichier neuf qui fabrique une phrase', { ...sources, 'src/_mutationNeuve.js': "export const phrase = () => 'Aucun compte eBay relié pour l’instant.';\n" }],
    // (31 déc.) la table de la facture n'excuse que ce qu'elle traduit vraiment, dans les quatre langues.
    ['une phrase de la facture absente de sa table', avec('src/facturePro/pdf.js', (s) => s + "\nexport const _M = ['Tous les prix sont dans votre devise', 'Merci pour votre achat chez nous', 'Vendu par votre boutique'];\n")],
    ['la facture sans allemand', avec('src/facturePro/langues.js', (s) => s.replace(/'Votre facture': '[^']*Rechnung[^']*',?/g, '').replace(/'Votre avoir': '[^']*Storno[^']*',?/g, '').replace(/'Facture générée avec': '[^']*(erstellt|Rechnung)[^']*',?/g, ''))],
  ];
  let manque = 0;
  for (const [nom, src] of MUT) {
    const f = juger(compter(src, LEX), PL, false);
    if (!f.length) manque++;
    console.log(`${f.length ? '✅' : '❌'} mutation « ${nom} » ⇒ ${f.length ? 'ROUGE' : 'reste VERT'}`);
  }
  console.log(manque ? `\n❌ ${manque} mutation(s) non vue(s)` : '\n✅ chaque mutation rougit l’audit');
  process.exit(manque ? 1 : 0);
})();
