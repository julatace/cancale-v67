// ══════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — ADMINISTRATION → « ANIMATIONS » (27 déc. 2026, src/admin/animations/)
//  Julien : « un onglet avec toutes les animations du début, pour l'utilisateur, sur mon compte administrateur ».
//  C1 chaque ligne du catalogue désigne un fichier qui existe, ses `aussi` aussi ; ids uniques ; un nom, un « quand » dans les 5 langues ;
//  C2 chaque ligne jouable a sa scène (./Scenes.jsx), chaque scène a sa ligne ; « ne se joue pas ici » dit OÙ la revoir ;
//  C3 TOUT fichier animé du début (dossiers `DEBUT`) est dans le catalogue, ou dans HORS_CATALOGUE avec sa raison ;
//  C4 SÛRETÉ : ni `save`, ni `load`, ni fetch, ni base, ni `sendMessage` réel dans les fichiers de l'onglet ; le cadre porte le nom du
//     bac à sable, son adresse est /apercu-nouveau ; le bac (EXÉCUTÉ) met le stockage en mémoire et ne laisse partir aucune écriture ;
//  C5 l'onglet est derrière la porte du propriétaire et chargé à la demande ; le mouvement réduit est respecté ET dit.
//  `--mutation` : chaque règle réaffaiblie doit rougir.
// ══════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
// Les fichiers animés du début qui n'ont PAS leur ligne, et pourquoi (l'audit refuse un fichier muet).
const HORS_CATALOGUE = Object.freeze({
  'src/premiersPas/VideRienLu.jsx': "l'écran vide d'un compte relié dont rien n'est encore lu : une phrase et un geste, rien ne bouge",
  'src/premiersPas/VideAccompagne.jsx': "l'écran vide d'un compte neuf : trois lignes qui montent une fois (280 ms), aucune scène à rejouer",
  'src/premiersPas/vide-accompagne.css': "le style de cet écran vide (la même montée de trois lignes)",
  'src/reconnu/Decouverte.jsx': 'la feuille ouverte par la ligne « filigrane » du début : son avant / après se joue sur SA photo, pas une animation du parcours',
  'src/accueil/TempsGagne.jsx': 'un calculateur : rien ne bouge',
  'src/accueil/ConsentementMesure.jsx': 'une question fixe : rien ne bouge',
  'src/vu/LienEntreprise.jsx': 'un réglage : rien ne bouge',
  'src/premierResultat/regle.js': 'une règle, sans dessin (sa page : parcours-resultat)',
  'src/parcoursNouveau/NouveauxComptes.jsx': "l'aperçu du propriétaire, jamais vu par un utilisateur",
  'src/parcoursNouveau/IaOrdinateur.jsx': 'une rangée fixe du parcours',
  'src/demos/DemoFeuille.jsx': 'la feuille autour des films (film-…)',
  'src/demos/DemoVideo.jsx': 'la page de tournage des films, hors de l’app',
  'src/guides/GuidesPremiereFois.jsx': 'les mêmes bulles que visite-ecran, sur d’autres écrans',
  'src/reconnu/Pourquoi.jsx': 'une phrase fixe',
  'src/accueilNouveaux/LangueDetectee.jsx': 'une question fixe (garder la langue, ou changer), sortie de AccueilNouveaux.jsx : rien ne bouge',
  'src/AccueilFilm.jsx': 'l’outil de tournage du film (?film) : aucun utilisateur ne le voit',
  'src/accueil-scenes.jsx': 'les scènes de cet outil de tournage',
  'src/accueil-carte.jsx': 'la carte de cet outil de tournage',
});
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'), D = 'src/admin/animations/';
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
// Les dossiers et fichiers de ce qu'un NOUVEAU voit. Un composant ou une feuille animée ajoutée là doit avoir sa ligne.
const DEBUT = ['src/accueil', 'src/premiersPas', 'src/accueilReste', 'src/accueilNouveaux', 'src/bienDemarrer', 'src/parcoursNouveau', 'src/parcoursEssai', 'src/compteAjoute', 'src/vu', 'src/reconnu', 'src/guides', 'src/demos', 'src/codeEmail', 'src/premierResultat'];
const DEBUT_FICHIERS = ['src/Accueil.jsx', 'src/AccueilFilm.jsx', 'src/accueil-scenes.jsx', 'src/accueil-carte.jsx', 'src/accueil-mouvement.js', 'src/Bienvenue.jsx', 'src/CompteRelie.jsx', 'src/CompteProSiret.jsx', 'src/VisiteBulles.jsx', 'src/ConfigurationDepart.jsx', 'src/GuideIphone.jsx', 'src/StudioTuto.jsx', 'src/TutoBoite.jsx', 'src/Chargement.jsx', 'src/ecrans/Connexion.jsx'];
const lireDisque = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-anims-'));
let no = 0;

async function juger(mut = {}) {
  const rouges = [];
  const lire = (p) => (Object.prototype.hasOwnProperty.call(mut, p) ? mut[p] : lireDisque(p));
  const dit = (bon, quoi, det) => { if (!bon) rouges.push(quoi + (det ? ' — ' + String(det).slice(0, 400) : '')); juger.n++; };
  const module = async (p, extra = {}) => {   // un module pur, ses imports relatifs remplacés par leur vrai chemin
    let t = lire(p).replace(/from '(\.[^']+)'/g, (m, r) => `from '${extra[r] || pathToFileURL(path.join(R, path.dirname(p), r)).href}'`);
    const f = path.join(TMP, `m${++no}.mjs`); fs.writeFileSync(f, t); return import(pathToFileURL(f).href);
  };
  const faux = path.join(TMP, 'ile.mjs'); if (!fs.existsSync(faux)) { const m = /SORTES_ARRIVEE = Object\.freeze\(\{([\s\S]*?)\n\}\);/.exec(lireDisque('src/natif/ileArrivees.js')); fs.writeFileSync(faux, `export const SORTES_ARRIVEE = {${m[1]}};`); }
  const C = await module(D + 'catalogue.js', { '../../natif/ileArrivees.js': pathToFileURL(faux).href });
  const A = C.ANIMATIONS, existe = (p) => fs.existsSync(path.join(R, p));

  // C1
  const perdus = A.flatMap((a) => [a.source, ...(a.aussi || [])].filter((p) => !existe(p)).map((p) => a.id + ' → ' + p));
  dit(!perdus.length, 'C1 chaque ligne désigne un fichier qui existe', perdus.join(', '));
  dit(new Set(A.map((a) => a.id)).size === A.length, 'C1 ids uniques');
  dit(A.every((a) => C.GROUPES_ANIM.includes(a.groupe)), 'C1 chaque ligne a son groupe');
  const absents = [];
  for (const l of LANGUES) {
    const f = path.join(TMP, `l${++no}.mjs`); fs.writeFileSync(f, lire(`src/i18n/langues/${l}/animations.js`)); const T = (await import(pathToFileURL(f).href)).default;
    for (const a of A) { if (!a.film) for (const k of ['n', 'q']) if (!T[`anim.${k}.${a.id}`]) absents.push(`${l}:anim.${k}.${a.id}`); if (!C.seJoue(a) && !T['anim.o.' + a.id]) absents.push(`${l}:anim.o.${a.id}`); }
    for (const [k, v] of Object.entries(T)) if (/^anim\.[nqo]\./.test(k) && String(v).split(/[\s ]+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length > 10) absents.push(`${l}:${k} trop long`);
  }
  dit(!absents.length, 'C1 un nom, un « quand » (et un « où ») dans les 5 langues', absents.join(', '));

  // C2
  const S = lire(D + 'Scenes.jsx'), bloc = (/export const SCENES = \{([\s\S]*?)\n\};/.exec(S) || [])[1] || '';
  const scenes = [...bloc.matchAll(/^ {2}'?([a-z-]+)'?: \(/gm)].map((m) => m[1]);
  const voulues = A.filter((a) => a.sorte === 'scene' && !a.film && !a.arrivee).map((a) => a.id);
  dit(!voulues.filter((x) => !scenes.includes(x)).length && !scenes.filter((x) => !voulues.includes(x)).length, 'C2 une scène par ligne, une ligne par scène', [voulues.filter((x) => !scenes.includes(x)), scenes.filter((x) => !voulues.includes(x))].join(' / '));
  dit(A.filter((a) => a.sorte === 'app').every((a) => a.voir && (a.evt || a.onglet)), 'C2 chaque ligne « app » a son geste et la preuve qu’elle est à l’écran');
  const evts = A.filter((a) => a.evt && !/^vrm:comptes-relies-revoir$/.test(a.evt)).filter((a) => !lire('src/App.jsx').includes(`'${a.evt}'`) && ![a.source, ...(a.aussi || [])].some((p) => lire(p).includes(`addEventListener('${a.evt}'`) || (p === a.source && lire(p).includes(`'${a.evt}'`))));   // (1er janv.) les scènes se chargent à l'ouverture : l'écoute vit dans la coque (`aussi`)
  dit(!evts.length, 'C2 chaque événement joué est écouté par l’app', evts.map((a) => a.evt).join(', '));
  // la scène monte le VRAI fichier : `source` importé par Scenes.jsx (ou, dans l'extension, par fichiersExtension.js)
  // (28 déc., budget-vitesse) ses pièces de l'app passent par ./piecesApp.js (demandées depuis le morceau App) : le vrai fichier y est importé
  const imp = S + lire(D + 'fichiersExtension.js') + lire(D + 'piecesApp.js');
  const copies = A.filter((a) => ['scene', 'ext'].includes(a.sorte) && a.source !== 'index.html').filter((a) => !imp.includes(path.posix.relative('src/admin/animations', a.source)));
  dit(!copies.length, 'C2 chaque scène importe le vrai composant', copies.map((a) => a.id + ' ' + a.source).join(', '));
  // (28 déc., budget-vitesse) Scenes.jsx est un morceau ouvert SANS l'app (src/main.jsx) : une pièce de l'app qu'il demande lui-même
  // devient une entrée à part, et ce qu'elle partage avec l'app sort du morceau App (téléchargé en plus à CHAQUE ouverture de l'app).
  // Seuls permis ici : App.jsx, la page publique (accueil/) et ./fichiersExtension.js ; le reste par `depuisApp` (./piecesApp.js).
  const directs = [...sansCommentaires(S).matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]).filter((x) => !/^(\.\.\/\.\.\/App\.jsx|\.\.\/\.\.\/accueil\/[\w.-]+|\.\/fichiersExtension\.js)$/.test(x));
  const pieces = lire(D + 'piecesApp.js'), appExporte = /export \{ PIECES_ANIM \} from '\.\/admin\/animations\/piecesApp\.js'/.test(lire('src/App.jsx'));
  dit(!directs.length && appExporte && !/^import\s/m.test(sansCommentaires(pieces)), 'C2 Scenes.jsx ne demande aucune pièce de l’app lui-même (le morceau App reste entier)', directs.join(', ') || (appExporte ? 'piecesApp.js importe en statique' : 'App.jsx ne réexporte pas PIECES_ANIM'));

  // C3
  const animes = [];
  const parcourir = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) parcourir(p); else animes.push(p); } };
  DEBUT.forEach(parcourir);
  for (const p of Object.keys(mut)) if (DEBUT.some((d) => p.startsWith(d + '/')) && !animes.includes(p)) animes.push(p);
  const connus = new Set([...A.flatMap((a) => [a.source, ...(a.aussi || [])]), ...Object.keys(HORS_CATALOGUE)]);
  const muets = [...animes, ...DEBUT_FICHIERS].filter((p) => (/\.jsx$/.test(p) || (/\.css$/.test(p) && /@keyframes/.test(lire(p)))) && !connus.has(p));
  dit(!muets.length, 'C3 toute animation du début a sa ligne (ou sa raison dans HORS_CATALOGUE)', muets.join(', '));
  dit(Object.entries(HORS_CATALOGUE).every(([p, r]) => existe(p) && String(r).length > 8), 'C3 chaque exception désigne un fichier et dit pourquoi');
  dit(C.suiteDuDebut().length >= 20 && C.suiteDuDebut().every((a) => a.duree > 0), 'C3 « Tout voir à la suite » : tout le début, chacune sa durée');

  // C4
  for (const f of ['catalogue.js', 'Scenes.jsx', 'EcranAnimations.jsx', 'fichiersExtension.js', 'piecesApp.js']) {
    const t = sansCommentaires(lire(D + f));
    const interdits = [...t.matchAll(/\bfetch\s*\(|\bsbAuth\b|SUPABASE|\/api\/|enTeteSession|indexedDB|import\s*\{[^}]*\b(?:save|load)\b[^}]*\}\s*from|sendBeacon|XMLHttpRequest/g)].map((m) => m[0]);
    dit(!interdits.length, `C4 ${f} : aucune lecture ni écriture réelle`, interdits.join(', '));
    const stock = [...t.matchAll(/(local|session)Storage\.\w+\([^)]*/g)].map((m) => m[0]);
    dit(f === 'Scenes.jsx' ? stock.every((x) => /vrm_robot_ventes_vues/.test(x)) : !stock.length, `C4 ${f} : le stockage n’est pas touché hors du cadre`, stock.join(', '));
  }
  const E = lire(D + 'EcranAnimations.jsx');
  dit(/name=\{NOM_CADRE_BAC\}/.test(E) && /src=\{src\}/.test(E) && /adresseAnimation\(/.test(E), 'C4 le lecteur est le cadre du bac à sable');
  dit(!/import .*Scenes/.test(E), 'C4 une scène ne se monte jamais hors du cadre');
  dit(A.every((a) => C.adresseAnimation(a, {}).startsWith('/apercu-nouveau?')), 'C4 chaque adresse est celle du bac à sable');
  const M = lire('src/main.jsx'); dit(/if \(bacASableAnim\(\)\) return/.test(M) && (M.match(/admin\/animations/g) || []).length === 1, 'C4 main.jsx ne monte les scènes que dans le bac à sable');
  // le bac, exécuté
  {
    const parti = [], reel = new Map([['vrm_session', 'la vraie']]);
    const st = (m) => ({ getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { parti.push('stockage ' + k); m.set(k, v); }, removeItem: (k) => { parti.push('stockage -' + k); m.delete(k); } });
    const attrs = {}; const parent = { location: { origin: 'https://exemple' } };
    const win = { name: 'vrm-bac-a-sable-nouveau', parent, top: parent, location: { origin: 'https://exemple', href: 'https://exemple/apercu-nouveau', search: '?bac=bienvenue&anim=robot-bienvenue&theme=clair&donnees=exemple' }, localStorage: st(reel), sessionStorage: st(new Map()),
      fetch: async (u, i) => { parti.push((i && i.method) || 'GET'); return {}; }, postMessage() {}, addEventListener() {}, navigator: {}, history: {}, document: { documentElement: { setAttribute: (k, v) => { attrs[k] = v; } } } };
    const B = await module('src/modeExemple.js');
    const dem = B.demandeBacASable(win);
    B.installerModeExemple(win);
    win.localStorage.setItem('vrm_demos_vues', 'x');
    for (const u of ['https://exemple/api/push', 'https://lgonxzrzjcqthjtbdpzo.supabase.co/auth/v1/token', 'https://ailleurs.exemple/x']) await win.fetch(u, { method: 'POST', body: '{}' });
    dit(!parti.length && reel.get('vrm_session') === 'la vraie' && reel.size === 1, 'C4 dans le cadre, rien n’est écrit ni envoyé', parti.join(', '));
    dit(dem && dem.anim === 'robot-bienvenue' && B.bacASableAnim() === 'robot-bienvenue' && attrs['data-theme'] === 'light' && B.bacASableEtape() === null, 'C4 l’animation et l’apparence demandées sont lues', JSON.stringify(dem));
    dit(B.demandeBacASable({ ...win, name: 'autre' }) === null, 'C4 hors du cadre nommé, aucune animation');
  }

  // C5
  const adm = lire('src/admin/EcranAdministration.jsx');
  dit(/'animations'/.test((/ONGLETS_ADMIN = Object\.freeze\(\[([^\]]*)/.exec(adm) || [])[1] || '') && /lazySur\(\(\) => import\('\.\/animations\/EcranAnimations\.jsx'\)\)/.test(adm), 'C5 l’onglet est dans l’Administration, chargé à la demande');
  const porte = adm.indexOf('{proprio === true ? (\n        <div className={\'vrm-admin-corps'); dit(porte > 0 && adm.indexOf('{montrerPanneau ? panneau', porte) > porte, 'C5 derrière la porte du propriétaire');
  const css = lire(D + 'animations.css');
  dit(/prefers-reduced-motion: reduce/.test(css) && /data-anim-reduit/.test(E), 'C5 mouvement réduit : respecté et dit');
  return rouges;
}
juger.n = 0;

const MUTATIONS = [
  ['un fichier inventé', D + 'catalogue.js', (t) => t.replace("'src/accueil/FilmVente.jsx'", "'src/accueil/FilmAbsent.jsx'")],
  ['une ligne du début retirée', D + 'catalogue.js', (t) => t.replace(/\n {2}\{ id: 'compte-ajoute'.*/, '')],
  ['une scène retirée', D + 'Scenes.jsx', (t) => t.replace(/\n {2}filigrane: .*/, '')],
  ['une copie au lieu du vrai composant', D + 'piecesApp.js', (t) => t.replace("import('../../codeEmail/CodeEmail.jsx')", "import('./CopieCode.jsx')")],
  ['une pièce de l’app demandée par Scenes.jsx', D + 'Scenes.jsx', (t) => t.replace("depuisApp('codeEmail')", "import('../../codeEmail/CodeEmail.jsx')")],
  ['une pièce importée en statique', D + 'piecesApp.js', (t) => "import '../../natif/voyage.js';\n" + t],
  ['App.jsx ne la réexporte plus', 'src/App.jsx', (t) => t.replace("export { PIECES_ANIM } from './admin/animations/piecesApp.js';", '')],
  ['une animation du début sans sa ligne', 'src/premiersPas/nouvelle-fete.css', () => '@keyframes surprise { to { opacity: 1; } }'],
  ['une écriture réelle', D + 'Scenes.jsx', (t) => t + "\nfetch('/api/push', { method: 'POST' });"],
  ['un `save` réel', D + 'EcranAnimations.jsx', (t) => "import { save } from '../../App.jsx';\n" + t],
  ['un « déjà vu » rangé', D + 'EcranAnimations.jsx', (t) => t + "\nlocalStorage.setItem('vrm_vu', '1');"],
  ['un cadre ordinaire', D + 'EcranAnimations.jsx', (t) => t.replace('name={NOM_CADRE_BAC}', 'name="cadre"')],
  ['le stockage réel dans le bac', 'src/modeExemple.js', (t) => t.replace("get: () => lsMem", "get: () => lsReel")],
  ['le réseau réel dans le bac', 'src/modeExemple.js', (t) => t.replace('win.fetch = async (entree', 'win.fetchFaux = async (entree')],
  ['une langue oubliée', 'src/i18n/langues/de/animations.js', (t) => t.replace(/\n {2}"anim\.q\.bilan-minute".*/, '')],
  ['le mouvement réduit muet', D + 'EcranAnimations.jsx', (t) => t.replace(/data-anim-reduit/g, 'data-x')],
  ['l’onglet chargé avec l’app', 'src/admin/EcranAdministration.jsx', (t) => t.replace("lazySur(() => import('./animations/EcranAnimations.jsx'))", 'null')],
];

(async () => {
  let ko = 0;
  const r = await juger();
  r.forEach((x) => console.log('❌ ' + x)); ko += r.length;
  console.log(`${juger.n - r.length} verts, ${r.length} rouge(s)`);
  if (process.argv.includes('--mutation')) for (const [nom, f, m] of MUTATIONS) {
    const avant = fs.existsSync(path.join(R, f)) ? lireDisque(f) : ''; const apres = m(avant);
    let x = []; if (apres !== avant) { try { x = await juger({ [f]: apres }); } catch (e) { x = [String(e)]; } }
    const bon = apres !== avant && x.length > r.length; if (!bon) ko++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » ${bon ? 'rougit : ' + x[0].slice(0, 110) : apres === avant ? 'ne change rien' : 'reste verte'}`);
  }
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(ko ? '❌ audit-v18-animations' : '✅ audit-v18-animations'); process.exit(ko ? 1 : 0);
})();
