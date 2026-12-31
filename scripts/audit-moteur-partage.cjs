// (31 déc., v19-vitesse) UN SEUL MOTEUR : les calculs de `Comptabilite` partagés entre les écrans montés (src/moteurPartage.js, posés au build par
// scripts/_moteur-partage.cjs). Exécute la règle et l'analyse ; données inventées.   node scripts/audit-moteur-partage.cjs [--prouve]
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let ko = 0; const dire = (ok, m) => { console.log((ok ? '✅ ' : '❌ ') + m); if (!ok) ko++; };
// Un composant INVENTÉ, chaque cas une fois.
const CAS = `function Comptabilite({ comptes, sales }) {
  const [n, setN] = useState(0); const [tic] = useState(0); const garde = useRef(null); const finsAchatVues = useRef(null); const SEUIL = 3;
  const aide = (o) => o.prix > SEUIL && comptes.length;
  const memoLie = memoVersion(() => n);
  const pur = useMemo(() => sales.items.filter((o) => aide(o)), [sales.items]);
  const avecTic = useMemo(() => sales.items.length + lireModule(), [sales.items, tic]);
  const parRef = useMemo(() => [garde.current, n], [n]);
  const parPoseur = useMemo(() => ({ f: () => setN(1), n }), [n]);
  const parLie = useMemo(() => memoLie() + n, [n]);
  const reserve = useMemo(() => new Map(), []);
  const parPlusBas = useMemo(() => () => plusBas + n, [n]);
  const parModule = useMemo(() => compteurModule + n, [n]);
  const parReserve = useMemo(() => [finsAchatVues.current, n].length, [n]);
  const paresse = useMemoParesseux(() => ({ n: n + comptes.length }), [n], 'paresse', 'x');
  const plusBas = n + 1;
  return null;
}
let compteurModule = 0; compteurModule++;
function lireModule() { return compteurModule; }`;
function analyse(P, D) {
  const L = new Map(P.analyser(CAS).map((o) => [o.nom, o]));
  const partage = (n) => L.has(n) && !L.get(n).raisons.length;
  D(partage('pur') && L.get('pur').lus.join() === 'comptes,sales', 'un calcul de valeurs est partagé, et CE QU\'IL LIT PAR UNE FONCTION sans le dire (`comptes`) entre dans la clé');
  D(!partage('avecTic'), 'une dépendance que le calcul ne lit pas (un tic : un état caché) : jamais partagé');
  D(!partage('parRef'), 'une `ref` : jamais partagé'); D(!partage('parPoseur'), 'un poseur d\'état d\'un moteur : jamais servi à un autre');
  D(!partage('parLie'), 'une fonction mémorisée du moteur : jamais partagé'); D(!partage('reserve'), 'une réserve propre (`new Map()`) : jamais commune');
  D(!partage('parPlusBas'), 'une valeur déclarée plus bas : jamais lue trop tôt'); D(!partage('parModule'), 'un `let` de module : jamais partagé');
  D(partage('parReserve') && partage('paresse') && L.get('paresse').lus.join() === 'comptes', 'une réserve admise et un calcul paresseux : partagés, clé complète');
  const c = P.partager(CAS).code; D(/const pur = __vrmMM\([^\n]*\[sales\.items\], "m:pur", \[comptes, sales\]\);/.test(c) && /const avecTic = __vrmMI\([^\n]*, "m:avecTic"\);/.test(c) && /const paresse = __vrmMP\([^\n]*'x', \[comptes\]\);/.test(c), 'le code livré porte ces clés');
}
async function regle(M, V, C, D) {
  M.oublierMoteur(); let n = 0; const f = () => { n++; return { v: n }; };
  const a = {}, b = {}; const x = M.calculPartage('t', [a, 1], f), y = M.calculPartage('t', [a, 1], f);
  D(x === y && n === 1, 'deux moteurs, mêmes entrées : fait une fois, la même valeur');
  M.calculPartage('t', [b, 1], f); M.calculPartage('t', [a, 2], f); D(n === 3, 'une seule entrée d\'une autre identité : refait');
  localStorage.setItem('vrm_x', '1'); let m = 0; const g = () => { m++; return localStorage.getItem('vrm_x') + ':' + m; }; M.calculPartage('s', [1], g); M.calculPartage('s', [1], g); const avant = m; localStorage.setItem('vrm_x', '2'); const apres = M.calculPartage('s', [1], g);
  D(avant === 1 && m === 2 && apres === '2:2', 'une clé du stockage lue par le calcul puis écrite : refait');
  let p = 0; const h = () => { p++; return {}; }; M.calculPartage('v', [1], h); V.toucherMemoire(); M.calculPartage('v', [1], h); D(p === 2, 'une table de module changée (`toucherMemoire`) : refait');
  const vrai = Date.now; let q = 0; const i = () => { q++; return {}; }; M.calculPartage('d', [1], i); const t0 = vrai(); Date.now = () => t0 + 61000; M.calculPartage('d', [1], i); Date.now = vrai; D(q === 2, 'plus de 60 s : refait');
  M.calculPartage('t', [a, 1], f); const k0 = n; M.calculPartage('t', [a, 1], f); if (n !== k0) D(false, 'le témoin est gardé'); M.oublierMoteur(); M.calculPartage('t', [a, 1], f); D(n === k0 + 1, 'un autre vendeur (`oublierMoteur`) : rien ne passe');
  const i1 = M.identitePartagee('i', [{ a: 1 }]), i2 = M.identitePartagee('i', [{ a: 1 }]), i3 = M.identitePartagee('i', [{ a: 2 }]); D(i1 === i2 && i3 !== i1 && i3[0].a === 2, 'un calcul toujours refait : même contenu, même identité ; un écart, la valeur neuve');
  let z = 0; const pf = () => { z++; return { ok: z }; }; const p1 = M.paresseuxPartage('pp', [a], pf, 'x'), p2 = M.paresseuxPartage('pp', [a], pf, 'y'); D(p1 === p2 && z === 0 && p1.ok === 1 && p2.ok === 1 && z === 1, 'un calcul paresseux : fait au premier accès, une seule fois pour tous');
  V.toucherMemoire(); const p3 = M.paresseuxPartage('pp', [a], pf, 'x'); D(p3 !== p1 && p3.ok === 2, '… et refait quand une table de module a changé');
}
const importer = (f) => import(pathToFileURL(f).href);
(async () => {
  const boite = new Map(); class Storage { getItem(k) { return boite.has(String(k)) ? boite.get(String(k)) : null; } setItem(k, v) { boite.set(String(k), String(v)); } removeItem(k) { boite.delete(String(k)); } clear() { boite.clear(); } }
  global.localStorage = new Storage(); global.window = { Storage, localStorage: global.localStorage, addEventListener() {} };
  const P = require('./_moteur-partage.cjs'); analyse(P, dire);
  const V = await importer(path.join(R, 'src/versionDonnees.js')), M = await importer(path.join(R, 'src/moteurPartage.js')); await regle(M, V, null, dire);
  const cfg = fs.readFileSync(path.join(R, 'vite.config.js'), 'utf8'), app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
  dire(/sectionsDifferees\(\), moteurPartage\(\), piecesEclatees\(\)/.test(cfg), 'le greffon est posé, entre les sections et l\'éclatement');
  dire(/const wipeLocalData = [\s\S]{0,3500}?oublierMoteur\(\);/.test(app), 'le changement de vendeur vide les calculs partagés');
  const L = P.analyser(fs.readFileSync(P.FICHIER, 'utf8')); const ok = L.filter((o) => !o.raisons.length); dire(ok.length >= 180, `le vrai moteur : ${ok.length} calculs partagés sur ${L.length} (au moins 180)`);
  if (process.argv.includes('--prouve')) {
    const sp = fs.readFileSync(path.join(__dirname, '_moteur-partage.cjs'), 'utf8'), sm = fs.readFileSync(path.join(R, 'src/moteurPartage.js'), 'utf8');
    const rouge = async (nom, ou, a, b) => { const s = ou === 'P' ? sp : sm; if (!s.includes(a)) { dire(false, `mutation « ${nom} » introuvable`); return; } const f = path.join(ou === 'P' ? __dirname : path.join(R, 'src'), `.mut-${process.pid}-${nom}.${ou === 'P' ? 'cjs' : 'js'}`); let n = 0; const D = (x) => { if (!x) n++; };
      try { fs.writeFileSync(f, s.replace(a, b)); if (ou === 'P') analyse(require(f), D); else await regle(await importer(f), V, null, D); } catch (_) { n++; } finally { try { fs.unlinkSync(f); } catch (_) {} } dire(n > 0, `mutation « ${nom} » rougit`); };
    await rouge('tic-partage', 'P', "&& !(B[e.name] && ['fn', 'const'].includes(genre(e.name)))) raisons", '&& false) raisons'); await rouge('ref', 'P', "if (!RESERVES.has(n)) refus.add('ref ' + n);", ''); await rouge('poseur', 'P', "refus.add('poseur ' + n);", ''); await rouge('plus-bas', 'P', "raisons.push('déclarée plus bas ' + n)", 'void 0'); await rouge('tait', 'P', 'const lus = [...vals].filter((n) => !D.has(n)).sort();', 'const lus = [];'); await rouge('vide', 'P', "if (!vals.size) raisons.push('ne lit rien');", '');
    await rouge('identite', 'M', 'a.every((x, i) => Object.is(x, b[i]))', 'true'); await rouge('stockage', 'M', '&& memes(g.k, k) && stockageInchange(g.lu)) { noterCles', '&& memes(g.k, k)) { noterCles'); await rouge('memoire', 'M', '&& g.mem === m &&', '&&'); await rouge('age', 'M', '&& t >= g.at && t - g.at < DUREE_MS && memes(g.k, k) && stockage', '&& memes(g.k, k) && stockage'); await rouge('vendeur', 'M', 'gardes.clear(); identites.clear();', '');
  }
  console.log(ko ? `\n${ko} défaut(s)` : '\nTout est vert.'); process.exit(ko ? 1 : 0);
})();
