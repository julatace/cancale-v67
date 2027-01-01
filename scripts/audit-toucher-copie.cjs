// ═════════════════════════════════════════════════════════════════════════════
//  audit-toucher-copie.cjs — (1er janv. 2027) Un toucher posé sur la copie retrouve son vrai bouton (src/toucherCopie.js).
//
//      node scripts/audit-toucher-copie.cjs
//
//  La copie (src/copieEcran.js) retire des repères `data-*`. Tout repère retiré et pourtant comparé rend le vrai bouton introuvable :
//  `data-n-onglet` l'était, et un toucher sur la barre pendant l'ouverture se perdait. Seuls les repères qui disent QUEL article
//  (`fiche-ligne`, `fiche-paire`) restent comparés exprès : sans eux, rien ne doit être touché.
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const lire = (f) => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const m1 = /const DATA_INTERDITS = (\/.*\/);/.exec(lire('copieEcran.js')), m2 = /const IGNORES = (\/.*\/);/.exec(lire('toucherCopie.js'));
let ko = 0; const dit = (ok, q) => { if (!ok) ko++; console.log(`  ${ok ? '✅' : '❌'} ${q}`); };
dit(!!m1 && !!m2, 'les deux règles se lisent');
if (m1 && m2) {
  const re = (x) => new RegExp(x.slice(1, -1)); const interdits = re(m1[1]), ignores = re(m2[1]);
  const noms = /\^data-\(([^)]*)\)/.exec(m1[1])[1].split('|');
  const ARTICLE = ['fiche-ligne', 'fiche-paire'];
  for (const n of noms) { const a = 'data-' + n; dit(interdits.test(a) && ignores.test(a) === !ARTICLE.includes(n), ARTICLE.includes(n) ? `${a} : dit quel article, reste comparé (jamais un autre article touché)` : `${a} : retiré de la copie, donc pas comparé`); }
  dit(!ignores.test('data-nav-cible') && !ignores.test('data-nav-entree') && !ignores.test('data-tx'), 'ce que la copie garde reste comparé (onglet visé, transaction)');
}
// Ouvrir une conversation n'engage rien, même quand son aperçu dit « accepté » ; un vrai geste qui engage n'est toujours jamais refait.
{ const src = lire('toucherCopie.js').replace(/^import .*$/gm, '').replace(/^demarrerToucherCopie\(\);$/m, '').replace(/^export /gm, '');
  const { engage, signature } = new Function('document', src + '\nreturn { engage, signature };')({ body: null });
  const bouton = (attrs, texte) => ({ tagName: 'BUTTON', textContent: texte, attributes: Object.entries(attrs).map(([name, value]) => ({ name, value })), getAttribute: (n) => (n in attrs ? attrs[n] : null), closest: () => null, parentElement: null });
  const avant = bouton({ 'data-fil': 'vinted:7300003', 'data-nonlu': '1' }, 'Offre acceptée · 12:04'), apres = bouton({ 'data-fil': 'vinted:7300003' }, 'Colis envoyé · 12:09'), autre = bouton({ 'data-fil': 'vinted:7300004' }, 'Offre acceptée · 12:04');
  const sg = (e) => JSON.stringify(signature(e, null));
  dit(!engage(avant), 'une conversation dont l’aperçu dit « accepté » : l’ouvrir n’engage rien');
  dit(sg(avant) === sg(apres) && sg(avant) !== sg(autre), 'la même conversation se reconnaît après un nouveau message, jamais une autre');
  for (const t of ['Accepter', 'Supprimer', 'Envoyer', 'Imprimer 4 bordereaux', 'Republier', 'Payer']) dit(engage(bouton({ 'data-x': '1' }, t)), `« ${t} » engage : jamais refait`); }
console.log(ko ? `❌ audit-toucher-copie : ${ko} non conforme(s)` : '✅ audit-toucher-copie : le toucher retrouve son bouton, jamais celui d’un autre article'); process.exit(ko ? 1 : 0);
