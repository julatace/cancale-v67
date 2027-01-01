// ═══════════════════════════════════════════════════════════
//  AUDIT — LA CAMÉRA DES PHOTOS EST DANS VRM, TÉLÉPHONE COMPRIS (31 déc. 2026)
//  Remplace la règle du 12 déc. (« au téléphone, l'appareil du téléphone »). Julien, iPhone, écran BLANC : « ça me demande à chaque
//  photo "Utiliser la photo"… j'ai essayé de revenir en arrière, ça m'a amené sur un écran blanc ». La règle :
//   R. `cameraNative()` (src/atelier/camera.js, EXÉCUTÉ tel quel) dit toujours « appareil tactile » (iPhone, iPad qui se dit
//      « Macintosh », Android, écran au doigt sans souris) ; `cameraDirectPossible()` ne dépend QUE de getUserMedia ;
//   F. `ouvrirFlux` : au téléphone qui sait photographier (`takePhoto`), 1920 × 1440, sans micro ; sinon 4032 × 3024 ;
//   G. seuls les appareils connus ouvrent la caméra (le studio, la rafale, l'ancien studio, le lecteur de codes-barres) ;
//   C. aucun écran de photos d'ARTICLE ne porte de champ `capture` (Studio, Rafale, StudioPhoto, Atelier, SourcesPhotos, EnAttente,
//      PhotosArticle) ; sans caméra, la photothèque (`multiple`) est proposée et dite ;
//   S. aucune vue imposée ni mot de chaussure sur les écrans de prise (Studio.jsx, Rafale.jsx, StudioPhoto.jsx, commentaires
//      retirés) : ni photosGuidees, ni CadreFantome, ni pg.vue, ni « semelle »…
//  `--prouve` : chaque règle réaffaiblie ⇒ l'audit DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
// (16 déc.) Un « /* » collé à un mot (accept="image/*") n'ouvre pas un commentaire : il mangeait le Viseur jusqu'au prochain « */ ».
const sansCommentaires = (s) => String(s || '').replace(/(^|[^\w"'\/])\/\*[\s\S]*?\*\//g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

const APPAREILS = {
  iphone: { ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', points: 5, coarse: true, fine: false, attendu: true },
  ipad: { ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', points: 5, coarse: true, fine: false, attendu: true },
  android: { ua: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36', points: 5, coarse: true, fine: false, attendu: true },
  doigt: { ua: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', points: 1, coarse: true, fine: false, attendu: true },
  // Une vue web d'app (sans matchMedia) sur iPhone ; un iPad avec clavier et pavé tactile (pointeur fin) ; une Surface
  // (écran tactile ET clavier/pavé : un ordinateur, sa webcam).
  iphoneVueWeb: { ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148', points: 5, sansMedia: true, attendu: true },
  ipadClavier: { ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15', points: 5, coarse: false, fine: true, attendu: true },
  surface: { ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', points: 10, coarse: true, fine: true, attendu: false },
  mac: { ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', points: 0, coarse: false, fine: true, attendu: false },
  pc: { ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', points: 0, coarse: false, fine: true, attendu: false },
  pcTactile: { ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36', points: 10, coarse: false, fine: true, attendu: false },
};

async function charger(source) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-camnat-'));
  const f = path.join(d, 'camera.mjs'); fs.writeFileSync(f, source);
  try { return await import(pathToFileURL(f).href + '?' + Math.random()); } finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
}
function poserAppareil(a, compteur) {
  const nav = { userAgent: a.ua, maxTouchPoints: a.points, mediaDevices: { getUserMedia: async (c) => { compteur.n++; compteur.c.push(c); return { getTracks: () => [], getVideoTracks: () => [] }; } } };
  Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true, writable: true });
  globalThis.window = a.sansMedia ? {} : { matchMedia: (q) => ({ matches: /any-pointer:\s*fine/.test(q) ? a.fine : /pointer:\s*coarse/.test(q) ? a.coarse : false }) };
}

async function verifier(src, ecrire) {
  let rouges = 0, verts = 0;
  const dit = (ok, quoi, d) => { if (ok) { verts++; if (ecrire) console.log('  ✅ ' + quoi); } else { rouges++; if (ecrire) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 400) : '')); } };
  let M = null; try { M = await charger(src.camera); } catch (e) { dit(false, 'R. camera.js se charge', String(e.message || e)); return { rouges, verts }; }
  // R — la règle, exécutée
  for (const [nom, a] of Object.entries(APPAREILS)) {
    const c = { n: 0, c: [] }; poserAppareil(a, c);
    const nat = M.cameraNative && M.cameraNative(), dir = M.cameraDirectPossible && M.cameraDirectPossible();
    dit(nat === a.attendu && dir === true, `R. ${nom} : ${a.attendu ? 'tactile' : 'ordinateur'}, la caméra de la page possible`, { nat, dir });
    Object.defineProperty(globalThis, 'navigator', { value: { userAgent: a.ua, maxTouchPoints: a.points }, configurable: true, writable: true });
    dit(M.cameraDirectPossible() === false, `R. ${nom} : sans getUserMedia, pas de caméra promise`);
  }
  // F — ce qui est demandé
  for (const [nom, photo, w, h] of [['iphone', true, 1920, 1440], ['iphone', false, 4032, 3024], ['mac', true, 4032, 3024]]) {
    const c = { n: 0, c: [] }; poserAppareil(APPAREILS[nom], c);
    if (photo) { globalThis.ImageCapture = class { takePhoto() {} }; } else delete globalThis.ImageCapture;
    let leve = false; try { await M.ouvrirFlux(); } catch (_) { leve = true; }
    const d = c.c[0] || {}, v = d.video || {};
    dit(!leve && c.n === 1 && d.audio === false && v.width && v.width.ideal === w && v.height.ideal === h, `F. ${nom}${photo ? '' : ' sans takePhoto'} : ${w} × ${h}, une demande, sans micro`, d);
    delete globalThis.ImageCapture;
  }
  try { delete globalThis.window; } catch (_) {}
  const stu = sansCommentaires(src.studio), raf = sansCommentaires(src.raf), sp = sansCommentaires(src.sp);
  const viseur = (/export function Viseur\([\s\S]*?\n\}\n/.exec(stu) || [''])[0];
  const app = (/export function Appareil\([\s\S]*?\n\}\n/.exec(raf) || [''])[0];
  // G — qui ouvre la caméra
  const appelants = Object.entries(src.tous).filter(([f, t]) => /getUserMedia\s*\(|ouvrirFlux\s*\(/.test(sansCommentaires(t))).map(([f]) => f).sort();
  const admis = ['src/ScannerColis.jsx', 'src/StudioPhoto.jsx', 'src/atelier/Studio.jsx', 'src/atelier/camera.js', 'src/enAttente/Rafale.jsx'];
  dit(appelants.every((f) => admis.includes(f)), 'G. aucun autre écran n’ouvre la caméra en direct (sauf le lecteur de codes-barres)', appelants.filter((f) => !admis.includes(f)));
  // C — les champs
  for (const [nom, t] of Object.entries({ studio: src.studio, rafale: src.raf, 'ancien studio': src.sp, atelier: src.tous['src/atelier/Atelier.jsx'], sources: src.tous['src/enAttente/SourcesPhotos.jsx'], 'nouvelle annonce': src.tous['src/enAttente/EnAttente.jsx'], 'photos d’un article': src.tous['src/enAttente/PhotosArticle.jsx'] }))
    dit(!!t && !/\bcapture=/.test(sansCommentaires(t)), `C. ${nom} : aucun champ capture`);
  dit(/<input type="file" accept="image\/\*" multiple=\{reste > 1\}[^>]*data-stu-choisir-input/.test(viseur) && /'ea\.raf\.' \+ etat \+ 'Sous'/.test(viseur), 'C. studio : sans caméra, dit, et la photothèque (plusieurs)');
  dit(/<input type="file" accept="image\/\*" multiple[^>]*data-ea-raf-fichiers/.test(app) && /'ea\.raf\.' \+ etat \+ 'Sous'/.test(app), 'C. rafale : sans caméra, dit, et la photothèque (plusieurs)');
  dit(/poserAppareilPartout\(\);/.test(src.tous['src/main.jsx'] || '') && /if \(!aIntercepter\(e\.target\)\) return; e\.preventDefault\(\); ouvrir\(e\.target\);/.test(src.tous['src/atelier/appareilPartout.js'] || '') && /cameraNative\(\) && cameraDirectPossible\(\)/.test(src.tous['src/atelier/appareilPartout.js'] || ''), 'C. photos uniques (ticket, carton, message…) : au téléphone, le champ `capture` ouvre le viseur de VRM');
  dit(/data-studio-fichier/.test(sp) && /accept="image\/\*" multiple data-studio-fichier/.test(sp), 'C. ancien studio : la photothèque (plusieurs)');
  // P — la liste des prises fait foi dans sa référence : recopiée de l'état pendant un rendu, des photos prises à la suite se perdaient (WebKit).
  for (const [nom, t, q] of [['studio', viseur, 'refPrises'], ['rafale', app, 'refPrises'], ['atelier', sansCommentaires(src.tous['src/atelier/Atelier.jsx'] || ''), 'refPhotos']])
    dit(new RegExp('const ' + q + ' = React\\.useRef\\(').test(t) && !new RegExp('const ' + q + ' = [^\\n]*' + q + '\\.current = |useDernier\\(pr|const ' + q + ' = useDernier').test(t), `P. ${nom} : la liste des photos n’est jamais recopiée de l’état pendant un rendu`);
  // S — aucune vue imposée
  const MOTS = /photosGuidees|CadreFantome|tr\('pg\.|data-pg-|semelle|chaussure|sneaker|étiquette|arrière|'face'|'cote'/i;
  for (const [nom, t] of [['studio', viseur], ['appareil en rafale', app], ['ancien studio', sp]]) { const m = MOTS.exec(t); dit(!m, `S. ${nom} : aucune vue imposée ni mot de chaussure`, m && m[0]); }
  return { rouges, verts };
}

(async () => {
  const tous = {};
  const parcourir = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const p = d + '/' + e.name; if (e.isDirectory()) parcourir(p); else if (/\.(jsx?|mjs)$/.test(e.name)) tous[p] = lire(p); } };
  parcourir('src');
  const src = { camera: lire('src/atelier/camera.js'), studio: lire('src/atelier/Studio.jsx'), raf: lire('src/enAttente/Rafale.jsx'), sp: lire('src/StudioPhoto.jsx'), tous };
  if (!PROUVE) {
    console.log('Audit — la caméra des photos est dans VRM, téléphone compris');
    const { rouges, verts } = await verifier(src, true);
    console.log(`\n${rouges ? '❌' : '✅'} ${verts} vert(s), ${rouges} rouge(s)`);
    process.exit(rouges ? 1 : 0);
  }
  const rep = (cle, de, vers) => (s) => ({ ...s, [cle]: s[cle].split(de).join(vers) });
  const MUTATIONS = [
    ['iPhone traité comme un ordinateur', rep('camera', "if (/iPhone|iPad|iPod/i.test(ua)) return true;", '')],
    ['iPad (Macintosh + toucher) oublié', rep('camera', "if (/Macintosh/i.test(ua) && points > 1) return true;", '')],
    ['un PC tactile avec souris traité comme un téléphone', rep('camera', " && !mm('(any-pointer: fine)')", '')],
    ['le téléphone privé de la caméra', rep('camera', 'export const cameraDirectPossible = () => { try', 'export const cameraDirectPossible = () => { if (cameraNative()) return false; try')],
    ['le micro demandé au téléphone', rep('camera', "CONTRAINTES_TELEPHONE = Object.freeze({\n  audio: false", "CONTRAINTES_TELEPHONE = Object.freeze({\n  audio: true")],
    ['un aperçu trop petit', rep('camera', 'width: { ideal: 1920 }, height: { ideal: 1440 }', 'width: { ideal: 1280 }, height: { ideal: 960 }')],
    ['studio : l’appareil du téléphone remis', rep('studio', 'multiple={reste > 1} className="atv-fichier" onChange={galerie} data-stu-choisir-input=""', 'capture="environment" className="atv-fichier" onChange={galerie} data-stu-choisir-input=""')],
    ['atelier : un champ capture remis', (s) => ({ ...s, tous: { ...s.tous, 'src/atelier/Atelier.jsx': s.tous['src/atelier/Atelier.jsx'] + '\n<input type="file" capture="environment"/>' } })],
    ['la liste recopiée de l’état', rep('studio', '  const refPrises = React.useRef(prises);', '  const refPrises = React.useRef(prises); refPrises.current = prises;')],
    ['les photos uniques rendues à l’appareil du téléphone', (s) => ({ ...s, tous: { ...s.tous, 'src/main.jsx': s.tous['src/main.jsx'].replace('poserAppareilPartout();', '') } })],
    ['rafale : cadre de semelle remis', rep('raf', '<div className="ea-raf-vue">', '<div className="ea-raf-vue"><CadreFantome forme="semelle"/>')],
    ['un autre écran ouvre la caméra', (s) => ({ ...s, tous: { ...s.tous, 'src/Autre.jsx': 'navigator.mediaDevices.getUserMedia({ video: true });' } })],
  ];
  let tout = true;
  for (const [nom, f] of MUTATIONS) {
    const m = f(src);
    if (JSON.stringify(m) === JSON.stringify(src)) { console.log(`  ❌ mutation « ${nom} » non appliquée`); tout = false; continue; }
    const { rouges } = await verifier(m, false);
    console.log(rouges ? `  ✅ mutation « ${nom} » : ${rouges} rouge(s)` : `  ❌ mutation « ${nom} » : rien n'a rougi`);
    if (!rouges) tout = false;
  }
  console.log(tout ? '\n✅ l\'audit sait échouer' : '\n❌ une mutation passe');
  process.exit(tout ? 0 : 1);
})();
