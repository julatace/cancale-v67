#!/usr/bin/env node
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-regles-article (1er janv. 2027, lot v25-publier) — « APPLIQUER DES RÈGLES SUR DES ARTICLES ET PAS SUR D'AUTRES »
//   R  src/serie/regles.js exécuté : une exception ne touche que son article, se montre, se retire d'un toucher (prix d'avant rendu) ;
//      un prix n'est jamais inventé (pas de prix payé ⇒ rien) ; la forme gardée survit à un aller-retour par le journal ;
//   M  src/serie/vrac/filigranesVrac.js exécuté : même filigrane ⇒ même article, article déjà dans VRM ⇒ mis à part, jamais publié ;
//   T  les textes existent dans les 5 langues.   `--prouve` : mutations ⇒ rouge.
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.VRM_RACINE ? path.resolve(process.env.VRM_RACINE) : path.join(__dirname, '..');
const NM = [path.join(R, 'node_modules'), path.join(__dirname, '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
const arg = (process.argv.find((x) => x.startsWith('--mutation=')) || '').slice(11);
const MUT = {
  'prix-invente': ['src/serie/regles.js', 'if (!(base > 0)) return null;', 'if (!(base > 0)) return 20;', 'R4'],
  'retour-oublie-prix': ['src/serie/regles.js', "if (a.prixRegle) rendrePrix(a, avant);", '', 'R5'],
  'cumul': ['src/serie/regles.js', '(a.prixRegle && a.prixRegle.avant) ||', '', 'R3'],
  'deja-publie': ['src/serie/vrac/filigranesVrac.js', '.filter((g) => !g.deja)', '', 'M2'],
  'marque-ignoree': ['src/serie/vrac/filigranesVrac.js', 'if (id > 0) {', 'if (false) {', 'M1'],
  'journal-oublie': ['src/masse/journal.js', 'Object.assign(out, reglesPropres(a))', '0', 'R6'],
};
if (process.argv.includes('--prouve')) { let ko = 0; for (const [m, [, , , c]] of Object.entries(MUT)) { const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' }); const bon = r.status === 1 && new RegExp('❌ ' + c + '\\b').test(r.stdout); if (!bon) ko++; console.log((bon ? '✅' : '❌') + ` mutation ${m} ⇒ ${bon ? c + ' rouge' : 'PAS VUE ' + r.stdout.slice(-300)}`); } process.exit(ko ? 1 : 0); }
let ok = 0, ko = 0; const dit = (c, m, d) => { c ? ok++ : ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : '  → ' + JSON.stringify(d).slice(0, 500)}`); };
async function charger(f) {
  const o = path.join(os.tmpdir(), `audit-regles-${process.pid}-${path.basename(f)}.cjs`);
  await require(path.join(NM, 'esbuild')).build({ entryPoints: [path.join(R, f)], bundle: true, format: 'cjs', outfile: o, platform: 'node', logLevel: 'silent', loader: { '.js': 'jsx' }, external: ['*/App.jsx'],
    plugins: [{ name: 'm', setup(b) { b.onLoad({ filter: /\.js$/ }, (a) => { const rel = path.relative(R, a.path).split(path.sep).join('/'); if (!arg || MUT[arg][0] !== rel) return null; let s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(MUT[arg][1])) { console.log('mutation introuvable'); process.exit(2); } s = s.replace(MUT[arg][1], () => MUT[arg][2]); return { contents: s, loader: 'jsx', resolveDir: path.dirname(a.path) }; }); } }] });
  const m = require(o); fs.unlinkSync(o); return m;
}
(async () => {
  let S = null, V = null; try { S = await charger('src/serie/regles.js'); V = await charger('src/serie/vrac/filigranesVrac.js'); } catch (e) { dit(false, 'R0 les règles par article existent', String(e && e.message).slice(0, 160)); }
  if (S) {
    const G = { reco: true, visible: false, fond: 'studio', destination: 'ligne', compte: '111', sites: ['vinted'] }, T = 1.8e12;
    const A = { id: 'a', champs: { titre: 'Nike', prix: '40' }, marques: { prix: 'verifier' }, prixPar: 'ia' };
    dit(S.exceptionsDe(A, G).length === 0, 'R1 un article sans exception suit le réglage général');
    const B = S.poserRegles(A, { reco: 'sans', fond: 'sable', quand: T + 3600e3, compte: '222', sites: ['vinted', 'ebay'] }, T).article;
    dit(S.exceptionsDe(B, G).map((x) => x.cle).join() === 'reco,fond,quand,compte,sites' && !A.filigrane && !A.fond, 'R2 les exceptions se lisent sur SA carte ; l’article d’à côté ne bouge pas', S.exceptionsDe(B, G));
    dit(S.exceptionsDe(S.poserRegles(A, { reco: 'avec' }, T).article, G).length === 0, 'R2b une exception qui dit la même chose que le général ne se montre pas');
    const C1 = S.poserRegles(A, { prix: { type: 'moins', v: 10 } }, T).article, C2 = S.poserRegles(C1, { prix: { type: 'moins', v: 10 } }, T).article;
    dit(C1.champs.prix === '36' && C2.champs.prix === '36' && C1.prixPar === 'saisi', 'R3 −10 % posé deux fois reste −10 % (jamais cumulé)', [C1.champs, C2.champs]);
    const D = S.poserRegles(A, { prix: { type: 'marge', v: 2 } }, T), E = S.poserRegles(A, { achat: 15, prix: { type: 'marge', v: 2 } }, T);
    dit(D.prixKo && D.article.champs.prix === '40' && E.article.champs.prix === '30' && S.prixSelon({ type: 'plus', v: 10 }, {}) === null, 'R4 sans prix payé, rien n’est posé : un prix n’est jamais inventé', { D, E });
    const F = S.commeLesAutres(S.poserRegles(B, { prix: { type: 'fixe', v: 99 } }, T).article, T);
    dit(!S.exceptionsDe(F, G).length && F.champs.prix === '40' && F.prixPar === 'ia' && F.marques.prix === 'verifier' && !F.quand, 'R5 « Comme les autres » retire tout, le prix d’avant revient avec son état', F);
    const J = await charger('src/masse/journal.js'); const art = { ...S.poserRegles(B, { achat: 15, prix: { type: 'marge', v: 2 } }, T).article, photos: [0], photosCles: ['p0'] };
    const garde = J.journalPropre({ articles: [{ ...art, id: 'aaaa1' }] }).articles[0];
    dit(garde && garde.filigrane && garde.filigrane.reco === 'sans' && garde.compte === '222' && garde.quand === T + 3600e3 && garde.achat === 15 && garde.prixRegle.avant.prix === '40', 'R6 fermé puis rouvert : ses règles sont gardées (journal)', garde);
    dit(!S.quandValide(T, T) && S.quandValide(T + 120e3, T) && !S.quandValide(T + 8 * 864e5, T), 'R7 une heure passée ou à plus de 7 jours est refusée');
  }
  if (V) {
    const g = (c, photos, x) => ({ cle: c, photos, principale: photos[0], raisons: [], doute: false, ...x }); const L = [g('g0', [0, 1]), g('g1', [2, 3]), g('g2', [4, 5, 6]), g('g3', [7])];
    const r = V.appliquerMarques(L, { 1: 50, 2: 50 }, () => null);
    dit(r.find((x) => x.parMarque && x.photos.join() === '1,2') && r.filter((x) => x.doute).length === 2, 'M1 même filigrane ⇒ même article ; les photos voisines restent, à vérifier', r);
    const d = V.appliquerMarques(L, { 4: 60, 5: 60, 6: 60 }, (id) => (id === 60 ? { numero: '12', titre: 'X' } : null));
    dit(d[2].deja && d[2].deja.numero === '12' && V.aPublier(d).length === 3 && !V.aPublier(d).some((x) => x.deja), 'M2 un article déjà dans VRM est mis à part (N° 12) et ne sera jamais publié', d);
    dit(JSON.stringify(V.appliquerMarques(L, {}, () => null)) === JSON.stringify(L), 'M3 aucune marque lue ⇒ les groupes ne bougent pas');
    const n = V.deplacerPhotos(L, [0, 1, 5], 'g3'); const q = V.deplacerPhotos(L, [0, 4], '+');
    const plat = (l) => l.flatMap((x) => x.photos).sort((a, b) => a - b).join();
    dit(n.find((x) => x.cle === 'g3').photos.length === 4 && n.length === 3 && plat(n) === '0,1,2,3,4,5,6,7' && q.some((x) => x.photos.length === 2 && x.photos.includes(0) && x.photos.includes(4)) && plat(q) === plat(L), 'M4 plusieurs photos d’un geste (fusionner, séparer) : aucune perdue, aucune en double', { n, q });
  }
  const cles = ['fr', 'en', 'es', 'it', 'de'].map((l) => { try { return [...fs.readFileSync(path.join(R, `src/i18n/langues/${l}/reglesArticle.js`), 'utf8').matchAll(/^ {2}"([^"]+)":/gm)].map((x) => x[1]).join(); } catch (_) { return l; } });
  const sues = new Set(String(cles[0]).split(',')); const vus = []; for (const f of ['src/serie/Serie.jsx', 'src/serie/ReglesArticles.jsx', 'src/serie/FiligraneSerie.jsx', 'src/serie/vrac/Vrac.jsx', 'src/filigranePhrase.js']) { let s = ''; try { s = fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) {} for (const m of s.matchAll(/'((?:sr|fg)\.[\w.-]*[\w])'/g)) vus.push(m[1]); }
  const sans = [...new Set(vus)].filter((k) => !sues.has(k) && ![...sues].some((x) => x.startsWith(k + '.')));
  dit(new Set(cles).size === 1 && sues.size > 80 && vus.length > 40 && !sans.length, `T1 ${sues.size} textes, les mêmes en 5 langues, aucun oublié`, sans);
  console.log(`\n${ko ? '❌' : '✅'} audit-regles-article : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ interrompu ' + (e && e.stack || e)); process.exit(1); });
