// ═══════════════════════════════════════════════════════════
//  AUDIT — LE « + » UNIQUE ET LA RAFALE (1er déc., lot rafale-plus)
//  Julien : « Je n'aime pas trop le bouton + pour publier. Enlève-le de Ma journée. Fusionne tout avec le bouton + du milieu » ;
//  « une rafale de 15 photos d'affilée ». Règles lues dans le SOURCE (commentaires retirés), jamais un libellé :
//   J1 Ma journée ne porte plus « Publier » (+) : ni l'élément `publier`, ni `data-v2-publier`, ni la prop `onPublier` (écran et appelant) ;
//   J2 AUCUNE action perdue : (gestes de Ma journée) ∪ (feuille du « + ») ⊇ les gestes de Ma journée d'avant
//      (imprimer, scanner, publier, relier, messages) ; Publier dans la feuille ouvre LE même parcours (`vrm:publier-ailleurs`) ;
//   P1 le « + » (en haut au téléphone, à côté du Scan — 4 déc.) ET « Nouveau » de la barre latérale ouvrent la feuille (`ouvrirNouveau`), montée une fois (`HoteNouveau`) ;
//   P2 la feuille : Photos (l'appareil, en premier, en grand), Préparer, Publier, Scanner, Relier ;
//   R1 PHOTOS_MAX_PAR_PAIRE = 20, la SEULE constante (taille d'une page studio) ; le dossier garde toutes ses photos en pages ;
//   R2 l'appareil ARRÊTE son flux à la fermeture ; ses textes passent par tr().
//  `--mutation` : Publier remis sur Ma journée, Relier retiré de la feuille, le plafond remis à 12 ⇒ l'audit DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
let rouges = 0, verts = 0;
const MUT = process.argv.includes('--mutation');
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!MUT) console.log('  ✅ ' + quoi); } else { rouges++; if (!MUT) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 400) : '')); } };

function verifier(src) {
  const auj = sansCommentaires(src.auj), compta = sansCommentaires(src.compta), app = sansCommentaires(src.app), raf = sansCommentaires(src.raf), studio = sansCommentaires(src.studio);
  // J1
  dit(!/cle: 'publier'/.test(auj) && !/data-v2-publier/.test(auj) && !/\bonPublier\b/.test(auj), 'J1 Ma journée : plus de « Publier » (+), ni sa prop');
  // (8 déc.) La carte « N° à écrire » n'est plus passée à Ma journée (décision de Julien : Stock seulement) : l'appel finit à `onColis=`.
  const appel = compta.slice(compta.indexOf('ceMatin={baseKO'), compta.indexOf('onColis={() =>', compta.indexOf('ceMatin={baseKO')));
  dit(appel.length > 0 && !/onPublier=/.test(appel), 'J1 Comptabilite ne passe plus `onPublier` à Ma journée');
  // J2
  const bloc = auj.slice(auj.indexOf('<ActionsRondes'), auj.indexOf('].filter(Boolean)}/>', auj.indexOf('<ActionsRondes')));
  const journee = new Set([...bloc.matchAll(/cle: '([a-z]+)'/g)].map((m) => m[1]));
  const fn = app.slice(app.indexOf('function actionsNouveau()'), app.indexOf('function HoteNouveau()'));
  const plus = [...fn.matchAll(/cle: '([a-z]+)'/g)].map((m) => m[1]);
  const avant = ['imprimer', 'scanner', 'publier', 'relier', 'messages'];
  const perdus = avant.filter((k) => !journee.has(k) && !plus.includes(k));
  dit(!perdus.length, `J2 aucune action perdue (Ma journée : ${[...journee].join(', ')} · « + » : ${plus.join(', ')})`, perdus);
  // (11 déc., studio-photo — Julien : « Publier : je CHOISIS un dossier enregistré ») Publier ouvre le choix d'un dossier du
  // studio ; « Une annonce déjà en ligne » de ce choix ouvre TOUJOURS le parcours d'hier (`vrm:publier-ailleurs`) : rien de perdu.
  const choix = sansCommentaires(lire('src/atelier/Atelier.jsx'));
  dit(/cle: 'publier'[^\n]*(vrm:publier-ailleurs|ouvrirAtelierVente\(\{ publier: true \}\))/.test(fn) && /<ChoixDossier[^\n]*onAutreSite=[^\n]*vrm:publier-ailleurs/.test(choix), 'J2 Publier du « + » : choisir un dossier, et « Une annonce déjà en ligne » ouvre le même parcours (`vrm:publier-ailleurs`)');
  // P1
  const barre = app.slice(app.indexOf('function BottomBar('), app.indexOf('/* ── Sparkline'));
  // (4 déc., bouton + « île du milieu », choix A de Julien) Le « + » BASCULE : fermé ⇒ `ouvrirNouveau`, ouvert ⇒ il referme.
  const prep = sansCommentaires(lire('src/enAttente/preparer.js'));
  const bascule = /export function basculerNouveau\(\)\s*\{\s*if \(_nouveauOuvert\) fermerNouveau\(\); else ouvrirNouveau\(\);\s*\}/.test(prep);
  // (4 déc. soir, Julien : « mets le + en haut de la page à côté du Scan ») Le « + » n'est PLUS dans la barre du bas : il est en HAUT
  // (`BoutonNouveauHaut`, rendu dans la barre du haut juste après le Scan), même geste `basculerNouveau` ; la barre du bas n'a plus de centre.
  // (9 déc., maquette v4 — deux ronds au plus en haut) La tête se lit EN ENTIER (elle a grandi : les ronds des onglets v4) ; sur les
  // onglets v4 du téléphone le « + » est en tête de Gestion du Menu (`nouveauV4`, même geste `basculerNouveau`), ailleurs il reste à
  // côté du Scan. Les deux chemins sont exigés.
  const iTete = app.indexOf('function TeteNative(');
  const tete = app.slice(iTete, app.indexOf('\nfunction ', iTete + 10));
  // (14 déc., barre-laterale) `tuiles: [ordi ? null : nouveauV4…]` était dans la branche ORDINATEUR de groupesMenu (le téléphone
  // rend avant) : du code mort, retiré avec « Dans l'extension ». La tuile reste définie (Menu du téléphone, onglets v4).
  const menuV4 = /const nouveauV4 = \{[^\n]*onChoisir: basculerNouveau/.test(app);
  const haut = app.slice(app.indexOf('function BoutonNouveauHaut('), app.indexOf('function TeteNative('));
  const plusHaut = /onClick=\{basculerNouveau\}/.test(haut) && /data-nav-plus=""/.test(haut) && /data-n-tete-scanner[^\n]*\/>[\s{}]*<BoutonNouveauHaut\/>/.test(tete) && menuV4 && !/centre=\{\{/.test(barre) && bascule;
  dit(plusHaut, 'P1 le « + » (en haut, à côté du Scan ; onglets v4 : en tête du Menu) ouvre la feuille d\'actions (fermé ⇒ ouvrirNouveau) ; la barre du bas n\'en porte plus');
  dit(/className="n-laterale-plus"[^\n]*onClick=\{ouvrirNouveau\}/.test(app), 'P1 « Nouveau » de la barre latérale ouvre la même feuille');
  dit((app.match(/<HoteNouveau\/>/g) || []).length === 1, 'P1 la feuille est montée une fois dans la coque');
  // P2
  // (9 déc., atelier-vente, décision de Julien : « pas de point rouge de caméra ») Photos et Galerie ouvrent l'ATELIER de mise en
  // vente (src/atelier/Atelier.jsx : appareil photo natif, bande, tri, marquage) — mêmes gestes, mêmes arguments ; banc atelier-vente.
  // (14 déc., filigrane-dossiers, Julien : « un dossier où on peut voir les articles qu'on a publiés ») « Mes articles » entre Publier et
  // Scanner : il ouvre le MÊME atelier (`ouvrirAtelierVente({ articles: true })`), aucun parcours de plus.
  // (22 déc., train ext 11 — publier-refonte #2394) « Publier en série » entre Galerie et Publier : il ouvre SON parcours (`ouvrirSerie`).
  // (23 déc., créer-une-annonce — Julien : « quand je fais plus, ça peut pas être plutôt Créer une annonce ? ») EN TÊTE, le plein,
  // « Créer une nouvelle annonce » (`ouvrirPreparerPhotos`) ; « Photos » ouvre le Studio (« Studio n'apparaît que quand je fais
  // Annuler »), jamais l'appareil seul : il s'ouvre sur SON geste « Prendre des photos ».
  dit(plus.join() === 'creer,photos,galerie,serie,publier,articles,scanner,relier,depense' && /cle: 'creer', principal: true[^\n]*onChoisir: \(\) => ouvrirPreparerPhotos\(\)/.test(fn) && /cle: 'photos', [^\n]*onChoisir: \(\) => ouvrirAtelierVente\(\{\}\)/.test(fn) && /cle: 'serie'[^\n]*onChoisir: \(l\) => ouvrirSerie\(\{ fichiers: l \}\)/.test(fn) && /cle: 'depense'[^\n]*onChoisir: ouvrirDepenseDepuisPlus/.test(fn) && /cle: 'articles'[^\n]*ouvrirAtelierVente\(\{ articles: true \}\)/.test(fn) && /cle: 'galerie', fichiers: true[^\n]*ouvrirAtelierVente\(\{ fichiers: l \}\)/.test(fn),
    'P2 la feuille : Créer une annonce (en tête, le plein), Photos (le Studio), Depuis mes photos (la galerie, du geste), Publier en série, Publier, Mes articles, Scanner, Relier, Dépense (15 déc. : Argent, « + Dépense »)', plus);
  dit(/onEnAttente=\{ouvrirEnAttente\}/.test(app) && (app.match(/<HoteEnAttente\/>/g) || []).length === 1, 'P2 « Mes N° en attente » : la feuille du « + » ouvre le dossier (monté une fois)');
  dit(/ouvrirRetrouver\('plus'\)/.test(fn) && /relierDepuisPlus/.test(fn), 'P2 Scanner et Relier ouvrent leurs parcours existants');
  // R1
  dit(/export const PHOTOS_MAX_PAR_PAIRE = 20;/.test(studio) && /decouperPages = \(photos, par = PHOTOS_MAX_PAR_PAIRE\)/.test(studio), 'R1 PHOTOS_MAX_PAR_PAIRE = 20 : LE plafond, la taille d\'une page du dossier');
  const autres = [...studio.matchAll(/export const ([A-Z_]*PHOTO[A-Z_]*) = (\d+)/g)].filter((m) => m[1] !== 'PHOTOS_MAX_PAR_PAIRE');
  dit(!autres.length, 'R1 aucune deuxième constante de plafond de photos', autres.map((m) => m[1]));
  const creer = app.slice(app.indexOf('async function creerArticleEnAttente('), app.indexOf("window.dispatchEvent(new CustomEvent('vrm:en-attente'))", app.indexOf('async function creerArticleEnAttente(')));
  dit(/ajouterPhotosDossier\(/.test(creer) && !/\.slice\(-?\d+\)|\.slice\(0, \d+\)\s*;/.test(creer.slice(creer.indexOf('const photos ='), creer.indexOf('const ids ='))), 'R1 `creerArticleEnAttente` garde TOUTES les photos, rangées en pages (`ajouterPhotosDossier`)');
  const ea = sansCommentaires(src.ea);
  dit(!/PHOTOS_MAX_PAR_PAIRE|12 - photos\.length|\.slice\(0, 12\)/.test(ea) && /const pris = fichiers;/.test(ea), 'R1 la feuille « Préparer » prend toutes les photos (aucun plafond d\'écran)');
  // R2
  // (12 déc., studio-qualite) l'arrêt passe par src/atelier/camera.js `arreterFlux` (chaque piste `.stop()`).
  const cam = fs.readFileSync(path.join(__dirname, '..', 'src', 'atelier', 'camera.js'), 'utf8');
  dit((/getTracks\(\)\.forEach\(\(t\) => t\.stop\(\)\)/.test(raf) || (/arreterFlux\(f\)/.test(raf) && /for \(const t of flux\.getTracks\(\)\) \{ try \{ t\.stop\(\)/.test(cam))), 'R2 l\'appareil arrête son flux à la fermeture');
  const textes = [...raf.matchAll(/>([^<>{}\n]*[A-Za-zÀ-ÿ]{3,}[^<>{}\n]*)</g)].map((m) => m[1].trim()).filter(Boolean);
  dit(!textes.length, 'R2 aucun texte visible en dur dans l\'appareil et la grille (tout par tr())', textes);
}

const src = { auj: lire('src/natif/ecrans/Aujourdhui.jsx'), compta: lire('src/ecrans/Comptabilite.jsx'), app: require('./_source-app.cjs').sourceAppCode(R) /* (17 déc., demarrage-leger) recollé : creerArticleEnAttente vit dans ecrans/GestesDifferes.js */, raf: lire('src/enAttente/Rafale.jsx'), studio: lire('src/studioPhoto.js'), ea: lire('src/enAttente/EnAttente.jsx') };
if (MUT) {
  const muts = {
    'publier-revient': { ...src, auj: src.auj.replace("onRelier ? { cle: 'relier'", "{ cle: 'publier', libelle: 'P', onClick: onPublier, attrs: { 'data-v2-publier': '' } },\n            onRelier ? { cle: 'relier'") },
    'relier-perdu': { ...src, auj: src.auj.replace("onRelier ? { cle: 'relier'", "false ? { cle: 'xrelier'"), app: src.app.replace("{ cle: 'relier', libelle: tr('nv.relier')", "{ cle: 'xx', libelle: tr('nv.relier')") },
    'plafond-12': { ...src, studio: src.studio.replace('export const PHOTOS_MAX_PAR_PAIRE = 20;', 'export const PHOTOS_MAX_PAR_PAIRE = 12;') },
    'flux-pas-arrete': { ...src, raf: src.raf.split('getTracks().forEach((t) => t.stop())').join('getTracks()').split('arreterFlux(f)').join('void f') },
  };
  let tout = true;
  for (const [nom, s] of Object.entries(muts)) {
    if (JSON.stringify(s) === JSON.stringify(src)) { console.log(`  ❌ mutation « ${nom} » non appliquée`); tout = false; continue; }
    rouges = 0; verifier(s);
    console.log(rouges ? `  ✅ mutation « ${nom} » : ${rouges} rouge(s)` : `  ❌ mutation « ${nom} » : rien n'a rougi`);
    if (!rouges) tout = false;
  }
  console.log(tout ? '\n✅ l\'audit sait échouer' : '\n❌ une mutation passe');
  process.exit(tout ? 0 : 1);
}
verifier(src);
console.log(`\n${rouges ? '❌' : '✅'} audit-rafale-plus : ${verts} vert(s), ${rouges} rouge(s)`);
process.exit(rouges ? 1 : 0);
