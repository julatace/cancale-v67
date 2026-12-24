#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════
//  AUDIT — L'HISTOIRE D'UN ARTICLE DIT SA SOURCE EN MOTS (19 déc. 2026, repris de #2080, audit visuel #14)
//  La frise de la fiche (« Histoire ») écrivait les identifiants techniques de la preuve à l'écran (« annonce 7000000002 »,
//  « transaction 23000000002 »). L'écran dit la source en mots (« ton annonce », « ta commande ») ; les identifiants restent
//  dans la bulle (`title`) et dans `data-fiche-hist-ids`. Rien n'est retiré de l'identité (§5) : seulement de la vue.
//  Le VRAI module (src/paireHistoire/LigneDeTemps.jsx, empaqueté par esbuild), une frise INVENTÉE.
//  Mutations : `--mutation=ids-visibles` (la vue reprend `l.reste`), `--mutation=sans-mots` (sourceLisible rend le brut).
// ═══════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); };

const T = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-histoire-ids-'));
const copier = (f) => { fs.mkdirSync(path.dirname(path.join(T, f)), { recursive: true }); fs.copyFileSync(path.join(R, f), path.join(T, f)); };
const MUTS = {
  'ids-visibles': ['src/natif/ecrans/Fiche.jsx', '{l.resteTexte != null ? l.resteTexte : l.reste}', '{l.reste}'],
  'sans-mots': ['src/paireHistoire/LigneDeTemps.jsx', "  if (!ids.length) return { texte: String(reste || ''), ids: '' };", "  return { texte: String(reste || ''), ids: '' };"],
};
const lire = (f) => fs.readFileSync(path.join(T, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

(async () => {
  // Une copie de src/ : la mutation ne touche jamais l'arbre de travail.
  fs.cpSync(path.join(R, 'src'), path.join(T, 'src'), { recursive: true });
  // (24 déc.) i18n/index.js lit la liste ouverte chez le serveur (../../api/_lib/plateformes-ouvertes.js) : le vrai module, à sa place.
  fs.mkdirSync(path.join(T, 'api', '_lib'), { recursive: true }); fs.copyFileSync(path.join(R, 'api', '_lib', 'plateformes-ouvertes.js'), path.join(T, 'api', '_lib', 'plateformes-ouvertes.js'));
  if (MUT) {
    const m = MUTS[MUT];
    if (!m) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }
    const s = lire(m[0]);
    if (!s.includes(m[1])) { console.log('❌ mutation impossible : motif absent — ' + m[1].slice(0, 90)); process.exit(2); }
    fs.writeFileSync(path.join(T, m[0]), s.replace(m[1], m[2]));
    console.log('… mutation « ' + MUT + ' » posée');
  }
  const entree = path.join(T, 'entree.jsx');
  fs.writeFileSync(entree, "export { lignesFrise, sourceLisible } from './src/paireHistoire/LigneDeTemps.jsx';\nexport { tr } from './src/i18n/index.js';\n");
  const sortie = path.join(T, 'paquet.mjs');
  let L = null;
  try {
    const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
    await esbuild.build({ entryPoints: [entree], bundle: true, format: 'esm', platform: 'node', outfile: sortie, loader: { '.css': 'empty', '.js': 'jsx' }, jsx: 'automatic', logLevel: 'silent', nodePaths: [path.join(R, 'node_modules')] });
    L = await import(pathToFileURL(sortie).href);
  } catch (e) { dit(false, 'LigneDeTemps.jsx se charge', String(e.message || e).slice(0, 300)); return fin(); }
  dit(typeof L.lignesFrise === 'function', 'lignesFrise existe');
  dit(typeof L.sourceLisible === 'function', 'sourceLisible existe (la source en mots)');
  if (typeof L.sourceLisible !== 'function') return fin();

  // H1 — la règle : des identifiants seuls ⇒ les mots ; d'autres mots présents ⇒ ces mots ; aucun identifiant ⇒ inchangé.
  const a = L.sourceLisible('annonce 7000000002');
  dit(a.texte === L.tr('fd.src.annonce') && a.ids === 'annonce 7000000002', 'H1 « annonce 7000000002 » ⇒ « ton annonce », l’identifiant gardé à part', a);
  const b = L.sourceLisible('Vinted · transaction 23000000002');
  dit(b.texte === 'Vinted' && b.ids === 'transaction 23000000002', 'H1 un mot déjà là (« Vinted ») reste seul à l’écran', b);
  const c = L.sourceLisible('fiche 7100000002 · commande 99887766');
  dit(c.texte === [L.tr('fd.src.fiche'), L.tr('fd.src.transaction')].join(' · ') && c.ids === 'fiche 7100000002 · commande 99887766', 'H1 deux identifiants ⇒ deux mots, dans l’ordre', c);
  const d = L.sourceLisible('chez lucas_92 · Reçu');
  dit(d.texte === 'chez lucas_92 · Reçu' && d.ids === '', 'H1 sans identifiant : rien ne change', d);
  const e = L.sourceLisible('annonce 12');
  dit(e.texte === 'annonce 12' && e.ids === '', 'H1 un nombre court n’est pas un identifiant (jamais deviné)', e);

  // H2 — la frise : chaque ligne porte resteTexte (sans identifiant), resteIds et la bulle.
  const frise = { pasSu: [], lignes: [
    { quoi: 'publiee', ordre: 1, sue: true, at: '2026-12-01T10:00:00Z', preuve: 'annonce 7000000002', site: 'Vinted' },
    { quoi: 'vendue', ordre: 2, sue: true, at: '2026-12-05T10:00:00Z', preuve: 'transaction 23000000002', site: 'Vinted' },
  ] };
  const { lignes } = L.lignesFrise(frise, () => '1 déc.');
  const longs = lignes.filter((l) => /\d{5,}/.test(String(l.resteTexte)));
  dit(lignes.length === 2 && !longs.length, 'H2 la frise : aucun identifiant à 5 chiffres ou plus dans le texte visible', lignes.map((l) => l.resteTexte));
  dit(lignes.every((l) => /\d{5,}/.test(String(l.resteIds)) && !!l.resteBulle), 'H2 les identifiants restent : `resteIds` et la bulle', lignes.map((l) => [l.resteIds, l.resteBulle]));

  // H3 — la fiche dessine `resteTexte`, et les identifiants en bulle + data-*.
  const f = sansCommentaires(lire('src/natif/ecrans/Fiche.jsx'));
  dit(/\{l\.resteTexte != null \? l\.resteTexte : l\.reste\}/.test(f), 'H3 la fiche affiche la source en mots (`resteTexte`)');
  dit(/data-fiche-hist-ids=\{l\.resteIds/.test(f) && /title=\{l\.resteBulle/.test(f), 'H3 la fiche garde les identifiants en bulle et en data-fiche-hist-ids');

  // H4 — les quatre mots dans les cinq langues.
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${lg}/fiched.js`);
    const manque = ['fd.src.fiche', 'fd.src.annonce', 'fd.src.transaction', 'fd.src.ids'].filter((k) => !t.includes(`"${k}"`));
    dit(!manque.length, `H4 ${lg} : les mots de la source`, manque);
  }
  fin();
})().catch((e) => { dit(false, 'l’audit a levé', String(e && e.stack || e)); fin(); });

function fin() {
  try { fs.rmSync(T, { recursive: true, force: true }); } catch (_) {}
  console.log(ko ? `\n❌ audit-histoire-sans-identifiants : ${ok} vert(s), ${ko} rouge(s)` : `\n✅ audit-histoire-sans-identifiants : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
}
