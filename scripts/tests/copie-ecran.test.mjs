// ════════════════════════════════════════════════════════════════════════════
//  LA COPIE D'UN ÉCRAN — les règles du stockage (src/copieEcran.js), sans navigateur.
//    node scripts/tests/copie-ecran.test.mjs            → vert attendu
//    node scripts/tests/copie-ecran.test.mjs --prouve   → la MUTATION « compte » (une copie qui n'est plus par compte)
//                                                          doit rendre ROUGE les contrôles du compte.
//  Le rendu, la capture, le nettoyage et « aucune écriture » se jugent dans le navigateur : scripts/bancs/copie-ecran.cjs.
// ════════════════════════════════════════════════════════════════════════════
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const prouve = process.argv.includes('--prouve');
if (prouve) globalThis.__VRM_COPIE_MUTATION_TEST__ = 'compte';
const M = await import(pathToFileURL(path.join(ICI, '..', '..', 'src', 'copieEcran.js')).href + '?t=' + Date.now());

let verts = 0, rouges = 0;
const dit = (ok, quoi) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi); } };
// Un localStorage en mémoire (l'index synchrone).
const lsMem = () => { const m = new Map(); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), m }; };
globalThis.localStorage = lsMem();

const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const MIDI = new Date(); MIDI.setHours(12, 0, 0, 0);
const T = MIDI.getTime();
const copie = (owner, ecran, extra = {}) => ({ v: M.SCHEMA_COPIE, owner, ecran, t: T - 3 * 60000, jour: (() => { const d = new Date(T); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })(),
  largeur: 390, theme: '', hauteur: 1600, html: `<div class="n-groupe"><div class="n-rangee">Nike ${owner.slice(0, 4)}</div></div>`, rangees: [{ id: 'vinted#1', titre: 'Nike', photo: '', num: '12', prix: '30 €', statut: '' }], coque: { html: '<div class="vrm-app-shell"><div class="vrm-copie-zone"></div></div>', vw: 390, vh: 844 }, ...extra });

console.log('Copie d\'un écran — règles du stockage' + (prouve ? ' (MUTATION « compte » : rouge attendu)' : ''));
const stock = M.stockageMemoireCopies();
M.poserStockageCopies(stock);

// 1) Par compte : la copie de A n'est jamais rendue à B.
await M.ecrireCopie(copie(A, 'annonces'), stock);
const pourA = await M.lireCopie(A, 'annonces', { maintenant: T, largeur: 390, stock });
const pourB = await M.lireCopie(B, 'annonces', { maintenant: T, largeur: 390, stock });
dit(!!pourA && pourA.owner === A, 'A relit SA copie d\'Annonces');
dit(pourB === null, 'B ne reçoit JAMAIS la copie de A (clé et valeur portent l\'owner)');
// Une valeur d'un autre owner rangée sous la clé de B (une base abîmée) : refusée à la lecture.
stock.m.set(M.cleCopie(B, 'ventes'), { ...copie(A, 'ventes'), k: M.cleCopie(B, 'ventes') });
dit((await M.lireCopie(B, 'ventes', { maintenant: T, largeur: 390, stock })) === null, 'une valeur d\'un autre owner sous la clé de B est refusée');
// 2) Écrire pour B efface tout ce qui est à A (un seul compte sur l'appareil).
await M.ecrireCopie(copie(B, 'achats'), stock);
dit(![...stock.m.values()].some((e) => e.owner === A), 'écrire une copie de B efface les copies de A');
dit(Object.keys(M.lireIndexCopies(A)).length === 0, 'l\'index de A part quand B écrit');
// 3) L'effacement (déconnexion, changement de compte) vide tout.
await M.ecrireCopie(copie(B, 'ventes'), stock);
await M.effacerCopiesEcrans({ stock });
dit(stock.m.size === 0 && Object.keys(M.lireIndexCopies(B)).length === 0, 'effacerCopiesEcrans vide la base et l\'index');
// 4) Jamais présentée comme fraîche : seulement le jour de sa capture, datée.
const hier = copie(A, 'annonces', { t: T - 86400000, jour: '2000-01-01' });
dit(M.copieMontrable(hier, { owner: A, ecran: 'annonces', maintenant: T, largeur: 390 }) === null, 'une copie d\'un autre jour n\'est pas montrée');
dit(M.copieMontrable(copie(A, 'annonces'), { owner: A, ecran: 'annonces', maintenant: T, largeur: 390 }) !== null, 'une copie du jour est montrée');
dit(M.ageCopieMin(copie(A, 'annonces'), T) === 3, 'son âge est dit (3 min)');
dit(M.copieMontrable(copie(A, 'annonces'), { owner: A, ecran: 'annonces', maintenant: T, largeur: 1512 }) === null, 'une autre largeur de fenêtre : pas montrée (elle sauterait)');
dit(M.copieMontrable({ ...copie(A, 'annonces'), v: 0 }, { owner: A, ecran: 'annonces', maintenant: T, largeur: 390 }) === null, 'une autre version de schéma : pas montrée');
dit(M.copieMontrable(copie(A, 'ventes'), { owner: A, ecran: 'annonces', maintenant: T, largeur: 390 }) === null, 'la copie d\'un autre écran : pas montrée');
// 5) Rien de lourd : un HTML trop gros n'est pas montré.
dit(M.copieMontrable({ ...copie(A, 'annonces'), html: 'x'.repeat(M.MAX_HTML + 1) }, { owner: A, ecran: 'annonces', maintenant: T, largeur: 390 }) === null, `au-delà de ${M.MAX_HTML} caractères : jamais`);
// 7) (30 nov., copie fraîche) Un changement AU MILIEU de l'écran, de même longueur (« À envoyer 2 » → « 5 »), est réécrit :
//    avant, l'empreinte ne regardait que la longueur et les deux bouts — l'ouverture suivante montrait le 2, puis le 5.
{
  const st = M.stockageMemoireCopies();
  const milieu = (n) => ({ ...copie(A, 'journee'), html: '<div>' + 'a'.repeat(300) + `<b>À envoyer ${n}</b>` + 'z'.repeat(600) + '</div>' });
  await M.ecrireCopie(milieu(2), st);
  await M.ecrireCopie(milieu(5), st);
  const lu = await st.lire(A, 'journee');
  dit(!!lu && lu.html.includes('À envoyer 5'), 'un chiffre changé au milieu de l\'écran (même longueur) est réécrit : la copie dit 5, pas 2');
  // 8) La version du code : une copie prise par un autre build est reconnue (ses numéros de version ne sont pas montrés).
  if (typeof M.copieAutreBuild === 'function') {
    dit(M.copieAutreBuild({ build: 'x' }, 'y') && !M.copieAutreBuild({ build: 'y' }, 'y'), 'une copie d\'un autre build est reconnue, celle du même build non');
    dit(M.RE_VERSION_CODE.test('installe la 5.465.0') && !M.RE_VERSION_CODE.test('8 680 €') && !M.RE_VERSION_CODE.test('Semaine du 23 nov.'), 'un numéro de version se reconnaît (pas un prix, pas une date)');
  } else dit(false, 'la copie retient le build qui l\'a prise (copieAutreBuild absent)');
}
// 9) (17 déc., ouverture instantanée) Une copie de la VERSION D'AVANT : montrée seulement si chacune de ses feuilles existe ici
//    sous le même nom de morceau (posée d'ici, jamais celle d'hier), avec la même table de drapeaux ; sinon jamais.
if (typeof M.feuillesIci === 'function') {
  const doc = (css, noms) => ({ querySelector: (q) => (q === 'script[data-css-noms]' ? { getAttribute: (a) => (a === 'data-css' ? css : a === 'data-css-noms' ? noms : null) } : null) });
  const ici = doc('/assets/App-AAAAAAAA.css', 'v4-argent-BBBBBBBB,Ventes-CCCCCCCC');
  const hier = { build: 'hier', dt: M.SIG_DRAPEAUX, feuilles: ['/assets/App-aaaaaaaa.css', '/assets/v4-argent-bbbbbbbb.css'] };
  const l = M.feuillesIci(hier, ici);
  dit(Array.isArray(l) && l.join() === '/assets/App-AAAAAAAA.css,/assets/v4-argent-BBBBBBBB.css', 'une copie d\'hier : les feuilles de CETTE version, sous les mêmes noms (' + JSON.stringify(l) + ')');
  dit(M.feuillesIci({ ...hier, feuilles: [...hier.feuilles, '/assets/Stock-dddddddd.css'] }, ici) === null, 'une copie d\'hier dont une feuille n\'existe plus sous son nom : jamais montrée');
  dit(M.feuillesIci({ ...hier, dt: '0:x' }, ici) === null && M.feuillesIci({ ...hier, dt: undefined }, ici) === null, 'une copie d\'hier d\'une autre table de drapeaux (ou sans table) : jamais montrée');
  dit(M.feuillesIci(hier, doc('', '')) === null, 'sans la liste des feuilles de la version (index.html d\'avant) : jamais montrée');
  dit(M.feuillesIci(hier, doc('/assets/App-AAAAAAAA.css', 'v4-argent-BBBBBBBB,v4-argent-EEEEEEEE')) === null, 'un nom porté par deux morceaux (ambigu) : jamais montrée');
} else dit(false, 'feuillesIci absent (la copie d\'une autre version ne sait pas ses feuilles)');
// 6) Le module n'exporte rien qui rende une donnée à décider (un N°, un prix) : seulement des copies À MONTRER.
const exportes = Object.keys(M).sort();
dit(!exportes.some((k) => /prix|numero|num\b|envoi|ecrireLigne|save/i.test(k)), 'aucune fonction de décision exportée (' + exportes.length + ' exports)');

console.log(`\n${rouges ? '❌' : '✅'} copie-ecran : ${verts} vert(s), ${rouges} rouge(s)`);
if (prouve) { console.log(rouges ? '✅ la mutation est vue (rouge attendu)' : '❌ la mutation passe inaperçue'); process.exit(rouges ? 0 : 1); }
process.exit(rouges ? 1 : 0);
