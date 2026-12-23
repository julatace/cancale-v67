// AUDIT — le « ? » de chaque écran dans la langue choisie (19 déc., clic-partout).
//   node scripts/audit-aide-langues.cjs [--prouve]
// Trouvé par le banc clic-partout en anglais (C8) : la feuille d'aide de Communauté (gestes, questions, « Tout le centre d'aide »)
// restait en français. Ici :
//   1. chaque geste (src/aideEtapes.js), chaque question et réponse (src/aideEcrans.js) et chaque titre d'article a sa traduction
//      dans src/i18n/aideContenu.js, en anglais, espagnol, italien, allemand — non vide, et pas le français recopié ;
//   2. la feuille (src/composants/AideEcranFeuille.jsx) passe ses gestes, ses questions, ses réponses et son article par la table ;
//   3. ses titres et ses boutons passent par tr() (aucun des mots d'avant en dur).
// Un nouveau texte d'aide sans traduction rend l'audit rouge : il faut l'écrire dans les quatre langues.
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const L4 = ['en', 'es', 'it', 'de'];
let n = 0;
async function importer(rel, texte) {
  const f = path.join(R, path.dirname(rel), `.audit-aide-${process.pid}-${n++}-${path.basename(rel)}`);
  fs.writeFileSync(f, texte);
  try { return await import(pathToFileURL(f).href); } finally { try { fs.unlinkSync(f); } catch (_) {} }
}
async function juger(S) {
  const ko = []; const dit = (ok, m) => { if (!ok) ko.push(m); };
  const { ETAPES_ECRANS } = await import(pathToFileURL(path.join(R, 'src/aideEtapes.js')).href);
  const { AIDE_ECRANS, ARTICLES_AIDE } = await import(pathToFileURL(path.join(R, 'src/aideEcrans.js')).href);
  const textes = new Set();
  for (const k in ETAPES_ECRANS) for (const x of ETAPES_ECRANS[k]) textes.add(x);
  for (const k in AIDE_ECRANS) for (const [q, r] of AIDE_ECRANS[k].questions) { textes.add(q); textes.add(r); }
  for (const k in ARTICLES_AIDE) textes.add(ARTICLES_AIDE[k]);
  // (22 déc., train app 5) les 3 questions du support et leurs étapes (src/i18n/aideSupport.js) : traduites elles aussi.
  const { TEXTES_SUPPORT } = await import(pathToFileURL(path.join(R, 'src/i18n/aideSupport.js')).href);
  for (const k in TEXTES_SUPPORT) { textes.add(TEXTES_SUPPORT[k].q); for (const e of TEXTES_SUPPORT[k].etapes) textes.add(e); }
  let T = null;
  try { T = (await importer('src/i18n/aideContenu.js', S.table)).AIDE_TRADUITE; } catch (e) { dit(false, '1 src/i18n/aideContenu.js absent ou illisible : ' + e.message.slice(0, 60)); }
  if (T) for (const l of L4) {
    const manque = [...textes].filter((x) => !(T[l] && typeof T[l][x] === 'string' && T[l][x].trim() && T[l][x] !== x));
    dit(!manque.length, `1 ${manque.length} texte(s) d’aide sans traduction en ${l} (${manque.slice(0, 2).join(' · ')})`);
  }
  const f = sansCommentaires(S.feuille);
  dit(/const texteAide = \(fr\) => traduit\(fr\) \|\| pourVendeur\(phraseVendeur\(fr, vend\), vend\);/.test(f), '2 la feuille traduit par la table, sinon la phrase « article »');
  dit(/ETAPES_ECRANS\[cle\] : \[\]\)\.map\(texteAide\)/.test(f), '2 les gestes passent par la table');
  dit(/<summary><span>\{texteAide\(qq\)\}<\/span>/.test(f) && /<p>\{texteAide\(r\)\}<\/p>/.test(f), '2 les questions et les réponses passent par la table');
  dit(/traduit\(ARTICLES_AIDE\[a\.article\]\)/.test(f), '2 le titre de l’article passe par la table');
  for (const mot of ['Tout le centre d’aide', 'Questions fréquentes', 'Les questions les plus posées', 'Signaler un problème</Bouton>', 'En quelques gestes', 'Quelque chose ne marche pas']) dit(!f.includes(mot), `3 « ${mot} » en dur dans la feuille`);
  return ko;
}
const S0 = { table: (() => { try { return lire('src/i18n/aideContenu.js'); } catch (_) { return ''; } })(), feuille: lire('src/composants/AideEcranFeuille.jsx') };
(async () => {
  const ko = await juger(S0);
  if (process.argv.includes('--prouve')) {
    const M = [
      ['une réponse sans traduction allemande', (S) => ({ ...S, table: S.table.replace('"Mit dem Code, den dir ihr Ersteller gibt. Du kannst sie verlassen, wann du willst."', '""') })],
      ['le français recopié en anglais', (S) => ({ ...S, table: S.table.replace('"Is the ranking public?"', '"Le classement est-il public ?"') })],
      ['les questions en dur', (S) => ({ ...S, feuille: S.feuille.replace('<summary><span>{texteAide(qq)}</span>', '<summary><span>{pourVendeur(phraseVendeur(qq, vend), vend)}</span>') })],
      ['les gestes en dur', (S) => ({ ...S, feuille: S.feuille.replace('.map(texteAide);', '.map((e) => pourVendeur(phraseVendeur(e, vend), vend));') })],
      ['« Tout le centre d’aide » en dur', (S) => ({ ...S, feuille: S.feuille.replace("<span>{tr('aideF.centre')}</span>", '<span>Tout le centre d’aide</span>') })],
    ];
    let r = 0;
    for (const [nom, mu] of M) { const k = await juger(mu(S0)); if (k.length) { r++; console.log(`  ✅ mutation « ${nom} » : rouge (${k[0]})`); } else console.log(`  ❌ mutation « ${nom} » : reste vert`); }
    if (r !== M.length) { console.log('❌ audit-aide-langues --prouve : une mutation reste verte'); process.exit(1); }
  }
  if (ko.length) { for (const m of ko) console.log('  ❌ ' + m); console.log(`❌ audit-aide-langues : ${ko.length} défaut(s)`); process.exit(1); }
  console.log('✅ audit-aide-langues : tout est vert');
})();
