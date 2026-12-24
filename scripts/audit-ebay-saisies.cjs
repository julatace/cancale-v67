// ════════════════════════════════════════════════════════════════════════════
//  eBay → GÉRER : LES SAISIES EN FEUILLE VRM, PLUS DE window.prompt (23 déc. 2026, lot finitions-ebay)
//        node scripts/audit-ebay-saisies.cjs           (+ mutations : chaque garde réaffaiblie ⇒ ROUGE)
//  Décision de Julien (« oui fais tout ») : répondre à un avis négatif ou neutre, nommer ou renommer un rayon de boutique,
//  proposer un prix sous une question passent par une vraie feuille VRM (src/ebay/gerer/FeuilleSaisie.jsx) :
//    S1 aucun `prompt(` du navigateur dans les écrans eBay (src/ebay/, src/ecrans/Ebay.jsx, src/crm/ ; le code jugé sans ses commentaires ; la méthode `.prompt(` de l'IA de
//       Chrome n'est pas visée) ;
//    S2 chaque geste d'écriture (gererrepondreavis, gererrayon, gereroffrequestion) part du `onValider` de la feuille,
//       puis de SA confirmation — jamais au toucher de la rangée ;
//    S3 la feuille est celle de src/natif/Feuille.jsx (portail, FermeAuRetour), le champ et les boutons font 44 px au moins,
//       les limites sont celles d'eBay (80 pour un avis : LONGUEUR_EVALUATION ; 35 pour un rayon : RAYON_MAX), le bouton
//       du geste est éteint tant que la saisie n'est pas valable, avec la raison ;
//    S4 tout texte passe par tr(), dans les 5 langues.
//  Le rendu (390, 360×780, 1512) : scripts/bancs/ebay-saisies.cjs.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 300))); };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return null; } };
const sansCom = (s) => String(s || '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
// Les écrans eBay (et la fiche acheteur du CRM eBay). Le repli générique `askPrompt` d'App.jsx (sans écouteur monté) n'est
// pas un geste eBay et n'est pas visé ici.
const fichiers = [path.join(RACINE, 'src/ecrans/Ebay.jsx')];
(function w(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) { if (f.name !== 'langues') w(p); } else if (/\.(jsx?|mjs)$/.test(f.name)) fichiers.push(p); } })(path.join(RACINE, 'src/ebay'));
(function w(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) if (/\.(jsx?|mjs)$/.test(f)) fichiers.push(path.join(d, f)); })(path.join(RACINE, 'src/crm'));

// S1 aucun prompt du navigateur
const prompts = fichiers.filter((f) => fs.existsSync(f) && /(^|[^.\w$])(window\s*\.\s*)?prompt\s*\(/.test(sansCom(fs.readFileSync(f, 'utf8')).replace(/async\s+prompt\s*\(/g, ''))).map((f) => path.relative(RACINE, f));
dit(!prompts.length, 'S1 aucun window.prompt dans les écrans eBay (src/ebay/, Ebay.jsx, CRM) : les saisies sont des feuilles VRM', prompts.join(', '));

// S2 les gestes partent de la feuille
const G = sansCom(lire('src/ebay/gerer/GererEbay.jsx') || ''), Q = sansCom(lire('src/ebay/gerer/QuestionGestes.jsx') || '');
const corps = (src, nom) => { const m = new RegExp(`const ${nom} = [^\\n]*`).exec(src); if (!m) return null; const i = m.index; let j = src.indexOf('\n  };', i); if (j < 0 || src.slice(i, src.indexOf('\n', i)).trim().endsWith(';')) j = src.indexOf('\n', i); return src.slice(i, j); };
const ra = corps(G, 'repondreAvis'), ry = corps(G, 'rayon'), sv = corps(G, 'saisieValidee');
dit(ra && ry && /setSaisie\(\{ sorte: 'avis'/.test(ra) && /setSaisie\(\{ sorte: 'rayon'/.test(ry) && !/geste\(/.test(ra + ry), 'S2 toucher un avis ou un rayon OUVRE la feuille (rien n’est écrit)', (ra || '') + ' | ' + (ry || ''));
dit(sv && /geste\('gererrepondreavis'[^\n]*\{ title: tr\('ebg\.avis\.repondre'\), desc: tr\('ebg\.avis\.conf'\)/.test(sv) && /geste\('gererrayon'/.test(sv) && (G.match(/geste\('gererrepondreavis'/g) || []).length === 1 && (G.match(/geste\('gererrayon'/g) || []).length === 1,
  'S2 la réponse et le rayon partent du « onValider » de la feuille (la réponse publique avec SA confirmation)');
dit(/<FeuilleSaisie[^>]*sorte === 'avis'|saisie\.sorte === 'avis' \? <FeuilleSaisie[^]*?onValider=\{saisieValidee\}/.test(G) && /saisie\.sorte === 'rayon' \? <FeuilleSaisie[^]*?onValider=\{saisieValidee\}/.test(G), 'S2 GererEbay monte les deux feuilles (avis, rayon)');
const pv = corps(Q, 'prixValide'), pr = corps(Q, 'proposer');
dit(pr && /setPrixOuvert\(true\)/.test(pr) && !/envoyer\(/.test(pr) && pv && /envoyer\('gereroffrequestion'/.test(pv) && (Q.match(/'gereroffrequestion'/g) || []).length === 1 && /<FeuilleSaisie[^]*?onValider=\{prixValide\}/.test(Q),
  'S2 « Proposer un prix » ouvre la feuille ; l’offre part de son « onValider », puis SA confirmation');

// S3 la feuille : natif (portail, retour), 44 px, limites d'eBay, bouton éteint + raison
const F = sansCom(lire('src/ebay/gerer/FeuilleSaisie.jsx') || ''), FN = sansCom(lire('src/natif/Feuille.jsx') || ''), css = lire('src/ebay/gerer/gerer.css') || '';
dit(/import \{[^}]*\bFeuille\b[^}]*\} from '\.\.\/\.\.\/natif\/index\.js'/.test(F) && /<Feuille ouverte onFermer=\{onFermer\}/.test(F) && /createPortal\(/.test(FN) && /<FermeAuRetourUi fermer=\{fermer\}\/>/.test(FN),
  'S3 la feuille de saisie est la Feuille VRM (portail + FermeAuRetour)');
const h44 = (sel) => { const m = new RegExp(sel.replace('.', '\\.') + '\\s*\\{([^}]*)\\}').exec(css); const h = m && /min-height:\s*(\d+)px/.exec(m[1]); return h ? Number(h[1]) : 0; };
dit(h44('.efin-saisie-champ') >= 44, 'S3 le champ fait 44 px au moins', h44('.efin-saisie-champ'));
dit(/indisponible: !ok, raison: /.test(F) && /const ok = !raison && !pareil;/.test(F) && /const valider = \(\) => \{ if \(ok\) onValider\(t\); \};/.test(F) && /t\.length > max \? tr\('efin\.saisie\.trop'/.test(F),
  'S3 le bouton du geste est éteint tant que la saisie n’est pas valable (vide, trop longue, refusée), avec la raison');
dit(/max=\{LONGUEUR_EVALUATION\}/.test(G) && /import \{ LONGUEUR_EVALUATION \} from '\.\.\/\.\.\/\.\.\/api\/_lib\/ebay-crm-regle\.js'/.test(G) && /max=\{RAYON_MAX\}/.test(G)
  && /export const RAYON_MAX = 35;/.test(lire('src/ebay/gerer/regles.js') || '') && /n\.length <= RAYON_MAX\)/.test(lire('src/ebay/gerer/regles.js') || ''),
  'S3 les limites sont celles d’eBay, d’une seule source (80 pour un avis, 35 pour un rayon)');
dit(/verifier=\{\(t\) => \(\/\^\\d\{1,6\}\(\?:\[\.,\]\\d\{1,2\}\)\?\$\/\.test\(t\) && Number\(t\.replace\(',', '\.'\)\) > 0 \? '' : tr\('efin\.prix\.invalide'\)\)\}/.test(Q), 'S3 un prix qui n’en est pas un est refusé et dit');

// S4 tr() partout, dans les 5 langues
const jsx = F.slice(F.indexOf('  return (')).replace(/\{[^{}]*\}/g, '').replace(/\{[^{}]*\}/g, '');
dit(!/>\s*[A-Za-zÀ-ÿ][^<{]{2,}</.test(jsx) && !/(placeholder|libelle|libelleOk|titre)(=|:\s*)["'][A-Za-zÀ-ÿ]/.test(F), 'S4 aucun texte écrit en dur dans la feuille');
const CLES = ['efin.saisie.vide', 'efin.saisie.trop', 'efin.saisie.pareil', 'efin.saisie.restant', 'efin.avis.libelle', 'efin.avis.envoyer', 'efin.rayon.libelle', 'efin.rayon.enregistrer', 'efin.prix.invalide', 'efin.annuler'];
const manque = [];
for (const l of ['fr', 'en', 'es', 'it', 'de']) { const s = lire(`src/i18n/langues/${l}/ebayFinitions.js`) || ''; for (const k of CLES) if (!s.includes(`"${k}":`)) manque.push(`${l}:${k}`); }
dit(!manque.length, 'S4 les textes des feuilles existent dans les 5 langues', manque.join(', '));

const ed = (d, rel, a, b) => { const f = path.join(d, rel); const s = fs.readFileSync(f, 'utf8'); if (!s.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 50)); fs.writeFileSync(f, s.replace(a, b)); };
const MUTATIONS = {
  'prompt remis': (d) => ed(d, 'src/ebay/gerer/GererEbay.jsx', "const rayon = (quoi, r) => setSaisie({ sorte: 'rayon', quoi, r: r || null });", "const rayon = (quoi, r) => { const nom = window.prompt('x'); geste('gererrayon', { quoi, nom }); };"),
  'avis écrit au toucher': (d) => ed(d, 'src/ebay/gerer/GererEbay.jsx', "const repondreAvis = (a) => setSaisie({ sorte: 'avis', a });", "const repondreAvis = (a) => geste('gererrepondreavis', { feedbackId: a.id, texte: '' });"),
  'prix envoyé au toucher': (d) => ed(d, 'src/ebay/gerer/QuestionGestes.jsx', 'const proposer = () => setPrixOuvert(true);', "const proposer = () => envoyer('gereroffrequestion', { prix: '1' }, {});"),
  'sans confirmation': (d) => ed(d, 'src/ebay/gerer/GererEbay.jsx', "{ feedbackId: s.a.id, texte }, { title: tr('ebg.avis.repondre'), desc: tr('ebg.avis.conf'), ok: tr('ebg.oui'), cancel: tr('ebg.non') });", '{ feedbackId: s.a.id, texte });'),
  'bouton toujours actif': (d) => ed(d, 'src/ebay/gerer/FeuilleSaisie.jsx', 'const valider = () => { if (ok) onValider(t); };', 'const valider = () => { onValider(t); };'),
  'limite inventée': (d) => ed(d, 'src/ebay/gerer/GererEbay.jsx', 'max={LONGUEUR_EVALUATION} multiligne', 'max={500} multiligne'),
  'champ trop petit': (d) => ed(d, 'src/ebay/gerer/gerer.css', '.efin-saisie-champ { width: 100%; min-height: 44px;', '.efin-saisie-champ { width: 100%; min-height: 32px;'),
  'sans portail': (d) => ed(d, 'src/natif/Feuille.jsx', '{ouverte ? <FermeAuRetourUi fermer={fermer}/> : null}', 'null'),
  'texte en dur': (d) => ed(d, 'src/ebay/gerer/FeuilleSaisie.jsx', "libelle: tr('efin.annuler')", "libelle: 'Annuler'"),
  'langue manquante': (d) => ed(d, 'src/i18n/langues/it/ebayFinitions.js', '"efin.rayon.enregistrer":', '"efin.rayon.salva":'),
  'prix non vérifié': (d) => ed(d, 'src/ebay/gerer/QuestionGestes.jsx', "? '' : tr('efin.prix.invalide'))}", "? '' : '')}"),
};
if (!process.env.RACINE) {
  console.log('\n── mutations (chacune doit rougir) ──');
  for (const [nom, f] of Object.entries(MUTATIONS)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebsai-'));
    try {
      fs.cpSync(path.join(RACINE, 'src'), path.join(d, 'src'), { recursive: true });
      fs.mkdirSync(path.join(d, 'scripts')); fs.copyFileSync(__filename, path.join(d, 'scripts', path.basename(__filename)));
      f(d);
      let rouge = false;
      try { execFileSync(process.execPath, [path.join(d, 'scripts', path.basename(__filename))], { env: { ...process.env, RACINE: d }, stdio: 'ignore' }); } catch (_) { rouge = true; }
      dit(rouge, `mutation « ${nom} » ⇒ ROUGE`);
    } catch (e) { dit(false, `mutation « ${nom} » : ${e.message}`); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
}
console.log(`\n${ko ? '❌' : '✅'} audit-ebay-saisies : ${n - ko}/${n} verts`);
process.exit(ko ? 1 : 0);
