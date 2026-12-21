// ═══════════════════════════════════════════════════════════
//  AUDIT — AU TÉLÉPHONE, L'APPAREIL PHOTO DU TÉLÉPHONE (12 déc. soir, lot studio-qualite-12dec)
//  Julien, capture de son iPhone (pastille ROUGE de la caméra en direct, cadre de chaussure, « Face · Côté · Arrière ·
//  Semelle · Étiquette · Défaut ») : « Toujours le même pb de merde ». La règle :
//   R. `cameraNative()` (src/atelier/camera.js, EXÉCUTÉ tel quel) est VRAI pour un iPhone, un iPad (iPadOS se dit
//      « Macintosh » avec des points de toucher), un Android tactile, un écran au doigt sans souris ; FAUX pour un Mac, un PC,
//      un PC à écran tactile qui a une souris. Et `cameraDirectPossible()` est FAUX dès que `cameraNative()` est vrai ;
//   F. `ouvrirFlux` sur un iPhone n'appelle JAMAIS getUserMedia (il refuse), même si un écran l'appelait ;
//   G. chaque appareil photo de l'app ne demande le flux qu'APRÈS avoir écarté le téléphone : le studio (Studio.jsx `Viseur`,
//      `cameraDirectPossible`), l'appareil en rafale (Rafale.jsx `Appareil`, `cameraNative`), l'ancien studio
//      (StudioPhoto.jsx, `cameraNative` ⇒ le champ `capture`) ; aucun autre fichier de src/ n'appelle getUserMedia, sauf le
//      lecteur de codes-barres des colis (src/ScannerColis.jsx : il lit une vidéo, ce n'est pas une photo) ;
//   C. au téléphone, le déclencheur est `<input type="file" accept="image/*" capture="environment">` et « Importer » un
//      champ `multiple` (Studio.jsx et Rafale.jsx) ;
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
  const nav = { userAgent: a.ua, maxTouchPoints: a.points, mediaDevices: { getUserMedia: async () => { compteur.n++; return { getTracks: () => [], getVideoTracks: () => [] }; } } };
  Object.defineProperty(globalThis, 'navigator', { value: nav, configurable: true, writable: true });
  globalThis.window = a.sansMedia ? {} : { matchMedia: (q) => ({ matches: /any-pointer:\s*fine/.test(q) ? a.fine : /pointer:\s*coarse/.test(q) ? a.coarse : false }) };
}

async function verifier(src, ecrire) {
  let rouges = 0, verts = 0;
  const dit = (ok, quoi, d) => { if (ok) { verts++; if (ecrire) console.log('  ✅ ' + quoi); } else { rouges++; if (ecrire) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 400) : '')); } };
  let M = null; try { M = await charger(src.camera); } catch (e) { dit(false, 'R. camera.js se charge', String(e.message || e)); return { rouges, verts }; }
  // R — la règle, exécutée
  for (const [nom, a] of Object.entries(APPAREILS)) {
    const c = { n: 0 }; poserAppareil(a, c);
    const nat = M.cameraNative && M.cameraNative(), dir = M.cameraDirectPossible && M.cameraDirectPossible();
    dit(nat === a.attendu && dir === !a.attendu, `R. ${nom} : ${a.attendu ? 'appareil du téléphone, aucun flux' : 'caméra en direct possible'}`, { nat, dir });
  }
  // F — ouvrirFlux sur un iPhone
  { const c = { n: 0 }; poserAppareil(APPAREILS.iphone, c); let leve = false; try { await M.ouvrirFlux(); } catch (_) { leve = true; }
    dit(leve && c.n === 0, 'F. iPhone : ouvrirFlux refuse, getUserMedia jamais appelé', c); }
  { const c = { n: 0 }; poserAppareil(APPAREILS.ipad, c); let leve = false; try { await M.ouvrirFlux(); } catch (_) { leve = true; }
    dit(leve && c.n === 0, 'F. iPad : ouvrirFlux refuse, getUserMedia jamais appelé', c); }
  try { delete globalThis.window; } catch (_) {}
  // G — chaque appareil photo écarte le téléphone AVANT le flux
  const stu = sansCommentaires(src.studio), raf = sansCommentaires(src.raf), sp = sansCommentaires(src.sp);
  const viseur = (/export function Viseur\([\s\S]*?\n\}\n/.exec(stu) || [''])[0];
  const iDir = viseur.indexOf('if (!directPossible)'), iFlux = viseur.indexOf('ouvrirFlux(');
  dit(/const directPossible = cameraDirectPossible\(\)/.test(viseur) && iDir > 0 && iFlux > iDir && /cameraNative\(\) \? 'natif'/.test(viseur), 'G. studio : le téléphone est écarté avant ouvrirFlux (état « natif »)', { iDir, iFlux });
  const app = (/export function Appareil\([\s\S]*?\n\}\n/.exec(raf) || [''])[0];
  const iNat = app.indexOf("if (cameraNative()) { setEtat('natif'); return undefined; }"), iFluxR = app.indexOf('ouvrirFlux(');
  dit(iNat > 0 && iFluxR > iNat, 'G. appareil en rafale : le téléphone est écarté avant ouvrirFlux', { iNat, iFluxR });
  const oc = (/const ouvrirCamera = async \(\) => \{[\s\S]*?\n  \};/.exec(sp) || [''])[0];
  const iNatS = oc.indexOf('if (cameraNative())'), iFluxS = oc.indexOf('ouvrirFlux(');
  dit(iNatS > 0 && iFluxS > iNatS && /fichierRef\.current\.click\(\)/.test(oc.slice(iNatS, iFluxS)), 'G. ancien studio : au téléphone, le champ capture s’ouvre, jamais ouvrirFlux', { iNatS, iFluxS });
  const appelants = Object.entries(src.tous).filter(([f, t]) => /getUserMedia\s*\(|ouvrirFlux\s*\(/.test(sansCommentaires(t))).map(([f]) => f).sort();
  const admis = ['src/ScannerColis.jsx', 'src/StudioPhoto.jsx', 'src/atelier/Studio.jsx', 'src/atelier/camera.js', 'src/enAttente/Rafale.jsx'];
  dit(appelants.every((f) => admis.includes(f)), 'G. aucun autre écran n’ouvre la caméra en direct (sauf le lecteur de codes-barres)', appelants.filter((f) => !admis.includes(f)));
  // C — les champs
  const champCapture = /<input type="file" accept="image\/\*" capture="environment"/;
  dit(champCapture.test(viseur) && /<input type="file" accept="image\/\*" multiple/.test(viseur), 'C. studio : déclencheur capture="environment" + « Importer » multiple');
  dit(champCapture.test(app) && /<input type="file" accept="image\/\*" multiple[^>]*onChange=\{natif\}/.test(app), 'C. appareil en rafale : déclencheur capture="environment" + « Importer » multiple');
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
    console.log('Audit — au téléphone, l’appareil photo du téléphone');
    const { rouges, verts } = await verifier(src, true);
    console.log(`\n${rouges ? '❌' : '✅'} ${verts} vert(s), ${rouges} rouge(s)`);
    process.exit(rouges ? 1 : 0);
  }
  const rep = (cle, de, vers) => (s) => ({ ...s, [cle]: s[cle].split(de).join(vers) });
  const MUTATIONS = [
    ['iPhone traité comme un ordinateur', rep('camera', "if (/iPhone|iPad|iPod/i.test(ua)) return true;", '')],
    ['iPad (Macintosh + toucher) oublié', rep('camera', "if (/Macintosh/i.test(ua) && points > 1) return true;", '')],
    ['un PC tactile avec souris traité comme un téléphone', rep('camera', " && !mm('(any-pointer: fine)')", '')],
    ['ouvrirFlux sans garde', rep('camera', "  if (cameraNative()) { const e = new Error('appareil photo du téléphone'); e.name = 'NotFoundError'; throw e; }\n", '')],
    ['le direct possible même au téléphone', rep('camera', 'export const cameraDirectPossible = () => { if (cameraNative()) return false; try', 'export const cameraDirectPossible = () => { try')],
    ['rafale : flux avant la garde', rep('raf', "    if (cameraNative()) { setEtat('natif'); return undefined; }\n", '')],
    ['ancien studio : flux au téléphone', rep('sp', "    if (cameraNative()) { if (fichierRef.current) fichierRef.current.click(); return; }\n", '')],
    ['studio : déclencheur sans capture', rep('studio', 'accept="image/*" capture="environment"', 'accept="image/*"')],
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
