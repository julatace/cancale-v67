// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE TABLEAU D'ACHATS NE REFAIT PAS, À CHAQUE LIGNE, CE QUI NE DÉPEND QUE DU COMPTE OU DU TITRE
//         node scripts/audit-achats-rendu-leger.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (3 déc., vitesse-3dec — docs/passation/2026-12-03-vitesse-3dec.md) Mesuré au banc iphone-rapide (profil des
// changements d'onglet, build lisible) : chaque rendu du tableau d'Achats (~800 lignes) relisait l'étiquette du compte
// dans le stockage de l'appareil (`accNameOf`, 3 fois par ligne) et compilait ~80 expressions régulières par titre
// (`extractColors`). Le rendu est refait en arrivant sur Achats ET en le quittant (vers Argent).
//   A. `memoParTexte` (src/memoParTexte.js), EXÉCUTÉ : la règle de l'app (`extractColors` de src/App.jsx, exécutée telle
//      quelle) donne le MÊME résultat par la mémoire, sur des titres inventés (6 langues, bicolores, vides) ; la règle
//      n'est appelée qu'une fois par texte ; le résultat rendu est une copie (le modifier ne touche pas la mémoire) ;
//      la mémoire est bornée.
//   B. Le bloc du tableau (src/ecrans/Comptabilite.jsx, commentaires retirés) : le nom d'un compte passe par `nomCpt`
//      (une lecture par compte et par rendu, la règle `accNameOf` elle-même) et les couleurs par `couleursDuTitre`
//      (= memoParTexte(extractColors)) ; plus aucun `accNameOf(o._acc)` ni `extractColors(` par ligne.
// `--prouve` : mutations (copie partagée rendue ; mémoire qui ignore le texte ; `accNameOf` remis par ligne ;
// `extractColors` remis par ligne) ⇒ chacune doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');

const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function verifier({ memoSrc, comptaSrc, appSrc }, dire) {
  let ok = 0, ko = 0;
  const dit = (c, m) => { if (c) ok++; else ko++; if (dire) console.log((c ? '✅ ' : '❌ ') + m); };
  // A — la mémoire, exécutée
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'achats-leger-'));
  try {
    fs.writeFileSync(path.join(d, 'memo.mjs'), memoSrc);
    const { memoParTexte } = await import(pathToFileURL(path.join(d, 'memo.mjs')).href + '?t=' + Date.now());
    const bout = (debut, fin) => { const a = appSrc.indexOf(debut); const b = appSrc.indexOf(fin, a); if (a < 0 || b < 0) throw new Error('introuvable : ' + debut); return appSrc.slice(a, b + fin.length); };
    const ctx = {};
    vm.runInNewContext([bout('const COULEURS = {', '\n};'), bout('function extractColors(text){', '\n}'), 'this.extractColors=extractColors;'].join('\n'), ctx);
    const regle = ctx.extractColors;
    let appels = 0;
    const memo = memoParTexte((t) => { appels++; return regle(t); });
    const titres = ['Nike Air Max 90 noir taille 42', 'Adidas Spezial NOIR ET VERT 38', 'Nike zoom fly 5 maat 41 ORANJE', 'New Balance 550 blanc / vert',
      'Asics gel lyte iii grigio 43', 'Puma suede rosso', 'Converse chuck 70 Schwarz 44', 'Vans old skool', '', 'Air Jordan 1 mineral green 40', 'Salomon XT-6 crème et beige'];
    let pareil = true;
    for (let tour = 0; tour < 3; tour++) for (const t of titres) if (JSON.stringify(memo(t)) !== JSON.stringify(regle(t))) pareil = false;
    dit(pareil, `A1 mêmes couleurs que la règle de l'app (${titres.length} titres inventés, 3 tours)`);
    dit(appels === new Set(titres).size, `A2 la règle appelée une fois par titre (${appels} appels pour ${new Set(titres).size} titres)`);
    const r1 = memo(titres[1]); r1.push('violet'); r1.length = 0;
    dit(JSON.stringify(memo(titres[1])) === JSON.stringify(regle(titres[1])), 'A3 le résultat rendu est une copie (le modifier ne touche pas la mémoire)');
    let n2 = 0; const petit = memoParTexte((t) => { n2++; return [t]; }, 3);
    for (const t of ['a', 'b', 'c', 'd', 'e', 'a']) petit(t);
    dit(n2 === 6 && JSON.stringify(petit('e')) === '["e"]', 'A4 la mémoire est bornée et reste juste au-delà de sa borne');
  } catch (e) { dit(false, 'A la mémoire ne s\'exécute pas : ' + String(e.message || e).slice(0, 160)); }
  finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
  // B — le bloc du tableau
  const S = sansCommentaires(comptaSrc);
  const a = S.indexOf('if (tableauAchats && !modeRetraits && !achatsVidePur) {');
  const b = a < 0 ? -1 : S.indexOf('const enCoursA', a);
  const fin = b < 0 ? -1 : S.indexOf('\n', b);
  // (17 déc., train #2226) Les lignes du tableau sont bâties dans `lignesAchatsCalc` (déplacées telles quelles par #2185,
  // demarrage-leger) : le bloc jugé = le tableau + le corps de ce calcul, sinon B3/B4 ne regardent plus les lignes.
  const c0 = S.indexOf('const lignesAchatsCalc = () => {');
  const c1 = c0 < 0 ? -1 : S.indexOf('\n  };\n', c0);
  const calc = c0 >= 0 && c1 > c0 ? S.slice(c0, c1) : '';
  const bloc = a >= 0 && fin > a ? S.slice(a, fin) + '\n' + calc : '';
  dit(!S.includes('const lignesAchatsCalc') || !!calc, 'B0b le calcul des lignes (lignesAchatsCalc) est trouvé');
  dit(!!bloc, 'B0 le bloc du tableau d\'Achats est trouvé');
  dit(/const couleursDuTitre = memoParTexte\(\(t\) => extractColors\(t\)\)/.test(S) && /import \{ memoParTexte \} from '\.\.\/memoParTexte\.js'/.test(S), 'B1 couleursDuTitre = memoParTexte(extractColors)');
  dit(/const nomCpt = \(acc\) => \{[^\n]*accNameOf\(acc\)/.test(bloc), 'B2 nomCpt lit le nom par la règle accNameOf, une fois par compte');
  dit(!/accNameOf\(o\._acc\)/.test(bloc), 'B3 plus aucun accNameOf(o._acc) par ligne dans le tableau');
  dit(!/extractColors\(/.test(bloc) && /couleursDuTitre\(titre\)/.test(bloc), 'B4 les couleurs d\'une ligne passent par couleursDuTitre');
  return { ok, ko };
}

(async () => {
  const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };   // absent ⇒ rouge, jamais un plantage
  const base = { memoSrc: lire('src/memoParTexte.js'), comptaSrc: lire('src/ecrans/Comptabilite.jsx'), appSrc: lire('src/App.jsx') };
  const r = await verifier(base, true);
  let rouge = r.ko > 0;
  if (PROUVE) {
    const muts = [
      ['copie partagée', { memoSrc: base.memoSrc.replace('return Array.isArray(v) ? v.slice() : v;', 'return v;') }],
      ['mémoire qui ignore le texte', { memoSrc: base.memoSrc.replace("const k = texte == null ? '' : String(texte);", "const k = '';") }],
      ['accNameOf remis par ligne', { comptaSrc: base.comptaSrc.replace("compte: o._acc ? nomCpt(o._acc) : '', compteCle", "compte: o._acc ? accNameOf(o._acc) : '', compteCle") }],
      ['extractColors remis par ligne', { comptaSrc: base.comptaSrc.replace('const c = couleursDuTitre(titre);', 'const c = extractColors(titre);') }],
    ];
    for (const [nom, m] of muts) {
      const src = { ...base, ...m };
      const change = Object.keys(m).some((k) => m[k] !== base[k]);
      const x = change ? await verifier(src, false) : { ko: 0 };
      const bon = change && x.ko > 0;
      console.log((bon ? '✅ ' : '❌ ') + `mutation « ${nom} » ${bon ? 'rougit' : (change ? 'reste VERTE' : ': motif introuvable')}`);
      if (!bon) rouge = true;
    }
  }
  console.log(rouge ? '\n❌ audit-achats-rendu-leger : rouge' : `\n✅ audit-achats-rendu-leger : ${r.ok} vert(s)`);
  process.exit(rouge ? 1 : 0);
})();
