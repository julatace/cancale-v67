#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// audit-republier-choix — « Republier » : UN bouton, puis LE CHOIX (14 déc., republier-main-cote)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « quand tu appuies sur publier, tu choisis avec l'extension ou à la main. Et après, bien sûr, ça te dit si
// l'extension est connectée » ; « à chaque fois l'animation où le filigrane s'applique sur les nouvelles photos » ;
// « une fois que les photos sont prêtes, ça va directement dans la galerie de l'utilisateur ».
//   C  le composant du choix (src/agir/ChoixRepublier.jsx) : deux voies, l'extension tenue par la porte, raison + geste dits ;
//   R  aucun bouton « Republier » ne lance un chemin sans passer par ce choix (ancien écran, Actions, Studio, dormantes,
//      fiche, Annonces, liste du jour, plan) ;
//   A  la pose du filigrane, sur les VRAIES photos produites, jouée à chaque préparation finie, mouvement réduit respecté ;
//   G  l'envoi dans la galerie dès qu'elles sont prêtes, chaque issue dite.
// `--mutation` : chaque règle affaiblie dans une copie de src/ doit rougir (CLAUDE.md §6, règle 1).
// La règle se juge sur le code sans commentaires (règle 4), jamais sur un libellé.
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const SRC = process.env.AUDIT_SRC || path.join(RACINE, 'src');
const lire = (r) => { try { return fs.readFileSync(path.join(SRC, r), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\s*\}/g, '{}');
const src = (r) => sansCommentaires(lire(r));
let ok = 0, ko = 0;
const dit = (c, t, d = '') => { if (c) { ok++; console.log('✅ ' + t); } else { ko++; console.log('❌ ' + t + (d ? ' — ' + d : '')); } };
const tranche = (s, a, b) => { const i = s.indexOf(a); if (i < 0) return ''; const j = s.indexOf(b, i + a.length); return j < 0 ? s.slice(i) : s.slice(i, j); };

function juger() {
  const CH = src('agir/ChoixRepublier.jsx'), CPT = src('ecrans/Comptabilite.jsx'), EG = src('ecrans/AnnoncesEgalite.jsx'),
    AP = src('App.jsx'), AC = src('annulerCommandes.js'), RP = src('ecrans/Republier.jsx'), CSS = lire('republier-feuille.css');
  // ── C. le choix ────────────────────────────────────────────────────────────────────────────────────────────────
  dit(/export function ChoixRepublier\(/.test(CH), 'C1 le composant du choix existe (src/agir/ChoixRepublier.jsx)');
  // (18 déc., republier-choix, ext. 5.705 `repubchoix` — Julien : « publier tout de suite », « brouillon puis en ligne », « laisser
  // en brouillon ») : « Automatique » = TROIS voies au lancement (remplace « en ligne → brouillon · en ligne → en ligne » du 15 déc.).
  dit(['main', 'auto-vite', 'auto-enligne', 'auto-horsligne'].every((k) => CH.includes(`data-choix-republier-option': '${k}'`)) && !CH.includes("data-choix-republier-option': 'auto-brouillon'"),
    'C2 quatre rangées : « À la main » ; « Automatique » : tout de suite · brouillon puis en ligne · laisser en brouillon');
  dit(/useJugerCibles\(cibles, 'republier'\)/.test(CH) && /useJugerCibles\(cibles, 'republierChoix'\)/.test(CH) && /const peutEnvoyer = typeof envoyer === 'function' \|\| typeof onExtension === 'function';/.test(CH) && /const autoOk = !!\(ext && ext\.ok && j\.ok && peutEnvoyer\)/.test(CH) && /const choixOk = autoOk && jC\.ok;/.test(CH),
    'C3 les voies automatiques passent la PORTE de leurs comptes (et la règle de la sélection) ; « tout de suite » et « laisser en brouillon » la leur en plus (5.705)');
  // Les TROIS suppriment l'ancienne : chacune ouvre l'ÉCRAN de confirmation (l'ordre dessiné) et ne part QUE par son « Oui »
  // (`data-rs-confirmer-ok`), avec SON mode ; une voie éteinte n'appelle rien.
  dit(/onClick=\{choixOk \? prendre\('auto-vite', confirmer\('vite'\)\) : null\}/.test(CH)
    && /onClick=\{autoOk \? prendre\('auto-enligne', confirmer\(''\)\) : null\}/.test(CH)
    && /onClick=\{choixOk \? prendre\('auto-horsligne', confirmer\('horsligne'\)\) : null\}/.test(CH)
    && /onClick=\{mainOk \? prendre\('main', onMain\) : null\}/.test(CH)
    && /const confirmer = \(mode\) => \(\) => \{ if \(typeof envoyer === 'function'\) \{ setModeConf\(mode\); setEcran\('confirmer'\); \} else partir\(mode\); \};/.test(CH)
    && (CH.match(/partir\(/g) || []).length === 2 && /onClick=\{\(\) => partir\(modeConf\)\} attrs=\{\{ 'data-rs-confirmer-ok': modeConf \|\| 'enligne' \}\}/.test(CH),
    'C4 une voie éteinte n\'appelle rien ; chaque voie automatique ne part que par SA confirmation, avec SON mode (jamais un chemin lancé sans son « oui »)');
  dit(/<OrdreRepublier horsLigne=\{modeConf === 'horsligne'\}\/>/.test(CH) && /horsLigne \? ORDRE_REPUBLIER\.filter\(\(k\) => k !== 'enligne'\) : ORDRE_REPUBLIER/.test(CH),
    'C4b « Laisser en brouillon » : l\'ordre dessiné s\'arrête à la suppression (rien en ligne), jamais inversé');
  dit(/<PasConnectee verdict=\{j\.verdict\}\/>/.test(CH) && /texteRaison\(j\.verdict\)/.test(CH), 'C5 éteinte : la ligne courte ET le geste à faire sont dits');
  dit(/<Feuille [^>]*z=\{Z_CHOIX_REPUBLIER\}/.test(CH) && /Z_CHOIX_REPUBLIER = 20000/.test(CH), 'C6 une feuille (portail, retour) au plan des confirmations');
  // ── R. aucun « Republier » sans le choix ─────────────────────────────────────────────────────────────────────────
  const lancer = tranche(CPT, "const lancerActionSel=(k, choisies, modeRepub='')=>{", '\n  };');
  dit(/if \(k==='republier'\) \{[^}]*setChoixRepub\(choisies\)/.test(lancer), "R1 `lancerActionSel('republier')` ouvre le choix");
  dit(/<ChoixRepublier [\s\S]{0,600}onExtension=\{\(mode\)=>\{ setChoixRepub\(null\); lancerActionSel\('recreer', ch, mode==='vite' \|\| mode==='horsligne' \? mode : ''\); \}\}[\s\S]{0,600}envoyer=\{\(mode(?:, plans, options)?\)=>republierDansApp\([\s\S]{0,600}onMain=\{\(\)=>\{ setChoixRepub\(null\); lancerActionSel\('main', ch\); \}\}/.test(CPT),
    'R2 le choix est rendu ; ses voies rappellent les chemins existants (recreer, main)');   // (20 déc.) + SES photos et SES réglages (repub-photos)
  dit((CPT.match(/republierAgir\(/g) || []).length === 2, "R3 `republierAgir` (l'automatique) n'est lancé QUE par la voie « extension » du choix", String((CPT.match(/republierAgir\(/g) || []).length));
  const vue = tranche(CPT, 'function ChoixAnnoncesVinted(', '\nfunction ActionsSelectionFeuille(');
  dit(!/data-republier-lancer|data-republier-main-lancer/.test(vue) && /data-republier-choix=\{aRepublier\.length\}/.test(vue) && /onChoisirRepublier\(aRepublier\)/.test(vue),
    'R4 vue Republier : UN bouton « Republier » qui ouvre le choix (plus « VRM » + « À la main »)');
  dit(!/aRepublier\.length > 0 &&\s*<div className="vrm-sel-barre/.test(vue) && /disabled=\{!aRepublier\.length\}/.test(vue), 'R5 vue Republier : le bouton se voit avant de cocher (éteint, « Coche des annonces »)');
  const feuille = tranche(CPT, 'function ActionsSelectionFeuille(', '\n}\n');
  dit(/k === 'recreer' \? null/.test(feuille) && !/onLancer\('main'\)/.test(feuille) && /onLancer\('republier'\)/.test(feuille), 'R6 feuille Actions : « Republier » ouvre le choix (plus de tuile extension ni de lien « à la main »)');
  dit(/if \(act === 'recreer'\) \{[^\n]*setChoixRepub\(\[ch\]\)/.test(CPT) && !/act === 'recreer'\) \{ republierAgir/.test(CPT), 'R7 articles qui dorment : « Republier » ouvre le choix');
  dit(/data-sb-avant-republier=\{String\(it\.id\)\} data-republier-choix="1" onClick=\{republier\}/.test(CPT) && /fermer\(\); setChoixRepub\(\[a\]\);/.test(CPT), 'R8 Studio (la paire au premier plan) : « Republier » ouvre le choix');
  dit(/if\(d\.choix\)\{ d\.choix=false; setChoixRepub\(c\); return; \}/.test(CPT) && /id: 'republier-num', num: String\(n\), choix: true/.test(AP)
    && /DEMANDE_REPUB_MAIN\.choix = !!d\.choix/.test(AP) && /feuille: 'repub-main', num: a\.num, \.\.\.\(a\.choix \? \{ choix: true \} : \{\}\)/.test(AC), 'R9 fiche d\'un article : « Republier » ouvre le choix');
  dit(/demanderActionAnnonces\(k === 'recreer' \|\| k === 'main' \? 'republier' : k, sel\)/.test(EG) && !/cle: 'main'/.test(EG), 'R10 Annonces : UN geste « Republier » (plus « à la main » à part), qui ouvre le choix');
  dit(/const republierPrio = \(\{ ids, compte \}\) => demanderActionAnnonces\('republier'/.test(EG) && /const republierUne = \(x\) => demanderActionAnnonces\('republier'/.test(EG)
    && /demanderActionAnnonces\('republier', \[\{ uid: String\(l\.compte/.test(EG) && !/republierDansApp\(/.test(EG), 'R11 liste du jour, plus vues, plan des dormantes : le choix, jamais l\'automatique direct');
  dit(/if \(A\.choix\) return \{ ok: true \};/.test(EG) && /geste === 'republier' \? \{ ok: true \}/.test(EG), 'R12 « Republier » n\'est plus éteint d\'avance par la porte (« à la main » reste possible) : le choix le dit');
  // ── A. la pose du filigrane ─────────────────────────────────────────────────────────────────────────────────────
  const prep = tranche(RP, 'function PreparationPhotos(', '\n// (1er déc., republier-main — Julien : « belle et pratique ») LE TRAVAIL LOURD');
  dit(/const revele = etat === 'pret' && verif > 0;/.test(prep) && /data-rgm-revele=\{revele \? '1' : undefined\}/.test(prep), 'A1 la pose se joue quand la préparation est FINIE et vérifiée, à chaque préparation');
  dit(/revele && ap && e0? === 'verifie' \? <><span className="rgm-scan"/.test(prep) && /className="rgm-tuile-apres" src=\{ap\}/.test(prep), 'A2 sur les VRAIES photos produites (`apercus` : le JPEG filigrané relu), photo par photo');
  dit(/\[data-rgm-revele\][^{]*\.rgm-tuile-apres \{\s*animation: rgm-decouvre/.test(CSS) && /@keyframes rgm-decouvre \{ from \{ clip-path: inset\(0 0 100% 0\)/.test(CSS) && /\.rgm-sceau \{[^}]*animation: rgm-sceau/.test(CSS),
    'A3 le trait découvre la photo filigranée, puis le sceau se pose');
  const reduit = tranche(CSS, '@media (prefers-reduced-motion: reduce) {\n  .rg2-feuille .rgm-scan', '\n}');
  dit(/\.rgm-scan \{ display: none; \}/.test(reduit) && /rgm-decouvre|\.rgm-tuile-apres \{ animation: none !important; \}/.test(reduit), 'A4 mouvement réduit : pas de balayage, le sceau en fondu');
  // Exécuter la durée : ~1–1,5 s au total dès 3 photos, jamais plus de 1,3 s jusqu'à 20.
  try {
    const m = /export function animPose\(n\) \{[\s\S]*?\n\}/.exec(RP); const P = /const POSE_MS = (\d+);/.exec(RP);
    const f = new Function('POSE_MS', m[0].replace('export ', '') + '\nreturn animPose;')(Number(P[1]));
    const t = [3, 6, 12, 20].map((n) => f(n).total);
    dit(t.every((x) => x >= 800 && x <= 1300), 'A5 la pose dure ~1–1,3 s (3, 6, 12, 20 photos)', t.join(' / '));
  } catch (e) { dit(false, 'A5 animPose s\'exécute', e && e.message); }
  // ── G. la galerie ───────────────────────────────────────────────────────────────────────────────────────────────
  dit(/autoEnvoi: mode === 'republier' && !!filigrane && filigrane !== 'manque'/.test(RP), 'G1 « Republier à la main » envoie seul dans la galerie (filigrane posé)');
  const auto = tranche(RP, 'const envoyerAuto = async () => {', '\n  useEffect(');
  dit(/if \(!peutPartagerFichiers\(fichiers\.slice\(0, 1\)\)\) \{[\s\S]*?await telechargerTout\(fichiers\)/.test(auto), 'G2 ordinateur : téléchargées sans toucher de plus');
  dit(/navigator\.userActivation && navigator\.userActivation\.isActive/.test(auto) && /await navigator\.share\(\{ files: lot/.test(auto), 'G3 téléphone : la feuille de partage (Photos) quand le navigateur l\'autorise');
  // (16 déc., republier-galerie) Hors geste (presque toujours sur iPhone après la préparation) : « prêtes · touche Enregistrer
  // dans Photos » (`auto: 'pret'`), dit dans la tête du bloc ; partage fermé, refus : notés.
  dit(/poser\(\{ auto: 'pret' \}\)/.test(auto) && /\{ auto: 'ferme' \}/.test(auto) && /: \{ auto: 'pret' \}\); \}/.test(auto) && /gal === 'pret' \? tr\('rgm\.galerie\.pret'\)/.test(RP), 'G4 refusé sans toucher / partage fermé : l\'issue est notée, et dite');
  // iPhone : un titre ou un texte avec les images retire « Enregistrer N images » de la feuille ⇒ les FICHIERS seuls, partout.
  dit(!/navigator\.share\(\{[^}]*\b(title|text|url)\b/.test(RP) && /navigator\.share\(\{ files \}\)/.test(RP), 'G8 iPhone : le partage ne porte QUE les fichiers (ni titre ni texte) — sinon pas de « Enregistrer N images »');
  dit(/data-rgm-galerie="toucher">\{tr\('rgm\.galerie\.toucher'\)\}/.test(RP) && /data-rgm-galerie="ferme">\{tr\('rgm\.galerie\.ferme'\)\}/.test(RP), 'G5 chaque issue se dit en une phrase');
  dit(/animPose\(ph\.total \|\| ph\.fichiers\.length\)\.total/.test(RP), 'G6 l\'envoi part une fois la pose du filigrane jouée');
  // ── (14 déc., capture de Julien) TOUTES les photos, la qualité, le temps réel, un seul « Pourquoi ? » ─────────────────
  const taille = tranche(RP, 'const tailleLot = (ph) => {', '\n};');
  dit(/return f\.length <= LOT_PARTAGE \|\| peutPartagerFichiers\(f\) \? Math\.max\(1, f\.length\) : LOT_PARTAGE;/.test(taille) && /const lot = fichiers\.slice\(0, tailleLot\(ph\)\)/.test(auto)
    && /const lot = ph\.fichiers\.slice\(debut, debut \+ taille\)/.test(RP) && /lotMax: lotApresRefus\(lot\.length\), auto: 'lots'/.test(RP) && /data-rgm-galerie="lots"/.test(RP),
    'G7 TOUTES les photos en un partage (« Enregistrer dans Photos ») ; un lot plus petit (la moitié) seulement si le téléphone refuse, et c\'est dit');
  const QJ = /export const QUALITE_JPEG = ([0-9.]+);/.exec(RP);
  dit(!!QJ && Number(QJ[1]) >= 0.92 && /cv\.toBlob\(ok, 'image\/jpeg', QUALITE_JPEG\)/.test(RP) && /ctx\.imageSmoothingQuality = 'high'/.test(RP) && /cv\.width = w; cv\.height = h;/.test(RP) && /const w = img\.naturalWidth, h = img\.naturalHeight;/.test(RP),
    'Q1 qualité : pleine résolution d\'origine, lissage haute qualité, JPEG ≥ 0,92', QJ ? QJ[1] : '');
  const cur = tranche(RP, 'function CurseursPresentation(', '\nfunction RepublierALaMain(');
  const surInput = tranche(cur, '<input id={id}', '/>');
  dit(/requestAnimationFrame\(/.test(cur) && /onChange=\{\(ev\) => poserVif\(c\.cle, Number\(ev\.target\.value\)\)\}/.test(surInput) && !/poserRegs/.test(surInput)
    && /addEventListener\('change'/.test(cur) && /setPointerCapture/.test(cur),
    'T1 temps réel : l\'aperçu suit le doigt (rAF), le réglage s\'écrit au relâché (pas à chaque pas)');
  dit(!/vrm-rg-pres-couv/.test(cur) && /className="rg2-ap-calque"/.test(cur) && /\.rg2-avant-apres \{[^}]*aspect-ratio: 4 \/ 5/.test(CSS), 'T2 le GRAND aperçu « Après » (plus la vignette de 72 px qui le vidait)');
  dit(/className="rg2-avant-apres"[^>]*data-sans-visionneuse=""/.test(cur), 'T2b maintenir l’aperçu n’ouvre pas la visionneuse (data-sans-visionneuse)');
  // (intégration) le pas d'AFFICHAGE vit à part (PAS_REDRESSER) : CURSEURS_PHOTO est copiée dans l'extension (GARDES_APP).
  const RR = lire('republierReglages.js'); const pasRot = /export const PAS_REDRESSER = ([0-9.]+);/.exec(RR);
  dit(!!pasRot && Number(pasRot[1]) <= 0.1 && /const pasCurseur = \(c\) => \(c && c\.cle === 'rot' \? PAS_REDRESSER : c\.pas\);/.test(RP) && /step=\{pasCurseur\(c\)\}/.test(RP), 'T3 redresser au dixième de degré', pasRot ? pasRot[1] : '');
  const repli = tranche(RP, 'const reglagePhotos = photos.length > 0 ? (', ') : null;');
  dit(repli && !/<Pourquoi/.test(repli) && /pourquoiReglages=\{/.test(RP), 'T4 un seul « Pourquoi ? » à l\'étape Photos');
  dit(!/onRepublier=\{[^\n]*setRepubMainOuvert\(/.test(CPT) && (CPT.match(/setChoixRepub\(\[a\]\); \}\}/g) || []).length >= 2, 'R13 photos entre comptes : « Republier » ouvre le choix (aucun onRepublier vers « à la main » direct)');
}

if (process.argv.includes('--mutation')) {
  // Chaque mutation retire UNE règle dans une copie de src/ : l'audit doit rougir.
  const MUT = [
    ['agir/ChoixRepublier.jsx', 'ext.ok && j.ok && typeof', 'ext.ok && typeof'],
    ['ecrans/Comptabilite.jsx', "if (k==='republier') { if (choisies && choisies.length) setChoixRepub(choisies); return; }", ''],
    ['ecrans/Comptabilite.jsx', 'onClick={() => { if (aRepublier.length && onChoisirRepublier) onChoisirRepublier(aRepublier); }}', 'data-republier-lancer onClick={() => {}}'],
    ['ecrans/AnnoncesEgalite.jsx', "demanderActionAnnonces(k === 'recreer' || k === 'main' ? 'republier' : k, sel);", 'demanderActionAnnonces(k, sel);'],
    ['ecrans/Comptabilite.jsx', "if(d.choix){ d.choix=false; setChoixRepub(c); return; }", ''],
    ['ecrans/Republier.jsx', "const revele = etat === 'pret' && verif > 0;", 'const revele = false;'],
    ['ecrans/Republier.jsx', "autoEnvoi: mode === 'republier' && !!filigrane && filigrane !== 'manque'", 'autoEnvoi: false'],
    ['republier-feuille.css', '  .rg2-feuille .rgm-scan { display: none; }\n', ''],
    ['ecrans/Republier.jsx', 'return f.length <= LOT_PARTAGE || peutPartagerFichiers(f) ? Math.max(1, f.length) : LOT_PARTAGE;', 'return LOT_PARTAGE;'],
    ['ecrans/Republier.jsx', 'export const QUALITE_JPEG = 0.95;', 'export const QUALITE_JPEG = 0.8;'],
    ['ecrans/Republier.jsx', 'onChange={(ev) => poserVif(c.cle, Number(ev.target.value))}', 'onChange={(ev) => { const n = Number(ev.target.value); poserRegs((x) => ({ photo: { ...x.photo, [c.cle]: n } })); }}'],
    ['republierReglages.js', "export const PAS_REDRESSER = 0.1;", "export const PAS_REDRESSER = 0.5;"],
    ['ecrans/Republier.jsx', "step={pasCurseur(c)}", "step={c.pas}"],
    ['ecrans/Comptabilite.jsx', 'setPhotosComptesOuvert(false); setChoixRepub([a]); }}', 'setPhotosComptesOuvert(false); setRepubMainOuvert(a); }}'],    ['ecrans/Republier.jsx', 'data-rg-avant-apres="" data-sans-visionneuse=""', 'data-rg-avant-apres=""'],
  ];
  let rouges = 0;
  for (const [f, de, vers] of MUT) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rcx-'));
    fs.cpSync(SRC, path.join(dir, 'src'), { recursive: true, filter: (p) => !/node_modules/.test(p) });
    const cible = path.join(dir, 'src', f); const s = fs.readFileSync(cible, 'utf8');
    if (!s.includes(de)) { console.log('❌ mutation introuvable : ' + f + ' « ' + de.slice(0, 60) + ' »'); rouges = -999; continue; }
    fs.writeFileSync(cible, s.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_SRC: path.join(dir, 'src') }, encoding: 'utf8' });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log((rouge ? '✅ rougit : ' : '❌ RESTE VERT : ') + f + ' « ' + de.slice(0, 70).replace(/\n/g, ' ') + ' »');
    fs.rmSync(dir, { recursive: true, force: true });
  }
  const tout = rouges === MUT.length;
  console.log(tout ? `\n✅ mutation : ${MUT.length}/${MUT.length} rougissent` : `\n❌ mutation : ${Math.max(0, rouges)}/${MUT.length}`);
  process.exit(tout ? 0 : 1);
}
juger();
console.log(`\n${ko ? '❌' : '✅'} audit-republier-choix : ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
