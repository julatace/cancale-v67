// ════════════════════════════════════════════════════════════════════════════
//  LES ÉCRANS DE LANCEMENT DE L'APP INSTALLÉE SUR L'IPHONE (public/demarrage/)
//  (15 nov., chantier « ouverture ») — refaits en « Verre dépoli ».
//
//  iOS montre ces images entre le toucher sur l'icône et la première image de la
//  page. Elles sont RENDUES ici depuis l'écran de démarrage d'index.html lui-même
//  (ses styles, son logo, son dégradé `--vrm-verre-fond` / `-nuit`) : le logo est
//  au même endroit, le fond est le même — l'icône, l'image de lancement, l'écran de
//  démarrage puis l'app se suivent sans un éclair blanc. Seuls le rail et les
//  phrases sont retirés (une image ne bouge pas).
//  (8 déc., écran « barre ») L'image est l'IMAGE 0 de l'app installée : le mot VRM seul (src/marque/vrmMot.js), à
//  la place exacte où index.html le pose, sur le même fond — ni barre ni pourcentage. Noms neufs `vrm3-*` (une
//  image publiée ne change jamais de contenu : iOS la garde sous son nom). `--verifier` rend chaque image et la
//  compare au fichier publié (écart moyen par pixel) : scripts/audit-chargement-barre.cjs (A3) l'appelle.
//  ⚠️ iOS choisit l'image claire ou sombre selon le thème du SYSTÈME (pas le choix
//  `vinted_dark` de l'app) : c'est la limite connue (2026-11-11-app-installable.md).
//
//    node scripts/demarrage-images.cjs        (réécrit public/demarrage/*.jpg)
//    node scripts/demarrage-images.cjs --verifier   (compare, n'écrit rien)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const { chromium } = require(path.join(R, 'node_modules', 'playwright'));
// JPEG (qualité 88) : un dégradé en PNG pèse 1,4 Mo par image (23 Mo les 24) ; en JPEG ≈ 120 Ko. iOS lit
// une image de lancement JPEG comme une PNG (seules les dimensions exactes comptent : audit-app-installable).
const { jpegjs, PNG } = require(path.join(R, 'node_modules', 'playwright-core', 'lib', 'utilsBundle.js'));
const QUALITE = 88;
const PREFIXE = 'vrm3';

const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
const styles = [...html.matchAll(/<style>([\s\S]*?)<\/style>/g)].map((m) => m[1]).find((c) => c.includes('--vrm-verre-fond') && c.includes('#vrm-demarrage'));
const div = (/<div id="vrm-demarrage"[\s\S]*?\n<\/div>/.exec(html) || [])[0];
if (!styles || !div) { console.log('❌ écran de démarrage introuvable dans index.html'); process.exit(1); }
const IPHONES = [[440, 956, 3], [430, 932, 3], [402, 874, 3], [393, 852, 3], [428, 926, 3], [390, 844, 3], [414, 896, 3], [375, 812, 3], [414, 896, 2], [414, 736, 3], [375, 667, 2], [320, 568, 2]];
const page = (theme) => `<!doctype html><html lang="fr" data-theme="${theme}" data-vrm-boot><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>body{margin:0}${styles}
#vrm-demarrage .vrm-boot-rail,#vrm-demarrage .vrm-boot-pc,#vrm-demarrage .vrm-boot-mot,#vrm-demarrage .vrm-boot-lent{display:none!important}
#vrm-demarrage .vrm-boot-vrm{opacity:1!important;animation:none!important}</style></head><body>${div}</body></html>`;

// Rend les images (toutes, ou `tailles`) ; `verifier` : n'écrit rien, rend l'écart moyen (0–255) de chaque image
// au fichier publié (null si le fichier manque).
async function rendre({ verifier = false, tailles = IPHONES, executable = '/opt/pw-browsers/chromium' } = {}) {
  const b = await chromium.launch({ executablePath: executable, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  const ecarts = [];
  try {
    for (const [w, h, r] of tailles) for (const [theme, nom] of [['light', 'clair'], ['dark', 'sombre']]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: r, colorScheme: theme });
      const pg = await ctx.newPage();
      await pg.setContent(page(theme));
      await pg.waitForTimeout(80);
      const img = PNG.sync.read(await pg.screenshot({ type: 'png' }));
      const f = path.join(R, 'public', 'demarrage', `${PREFIXE}-${w}x${h}@${r}-${nom}.jpg`);
      if (verifier) {
        let e = null;
        if (fs.existsSync(f)) {
          const j = jpegjs.decode(fs.readFileSync(f), { useTArray: true });
          if (j.width === img.width && j.height === img.height) { let s = 0; for (let k = 0; k < j.data.length; k += 4) s += Math.abs(j.data[k] - img.data[k]) + Math.abs(j.data[k + 1] - img.data[k + 1]) + Math.abs(j.data[k + 2] - img.data[k + 2]); e = s / (j.data.length / 4 * 3); }
          else e = 255;
        }
        ecarts.push({ f: path.basename(f), e });
      } else {
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, jpegjs.encode({ data: img.data, width: img.width, height: img.height }, QUALITE).data);
        ecarts.push({ f: path.basename(f), e: 0 });
      }
      await ctx.close();
    }
  } finally { await b.close(); }
  return ecarts;
}
module.exports = { PREFIXE, IPHONES, rendre };

if (require.main === module) {
  const verifier = process.argv.includes('--verifier');
  rendre({ verifier }).then((r) => {
    if (!verifier) { console.log(`✅ ${r.length} images écrites dans public/demarrage/`); return; }
    const mauvais = r.filter((x) => x.e == null || x.e > 2);
    for (const x of r) console.log(`${x.e != null && x.e <= 2 ? '✅' : '❌'} ${x.f} écart ${x.e == null ? 'fichier absent' : x.e.toFixed(2)}`);
    process.exit(mauvais.length ? 1 : 0);
  }).catch((e) => { console.error(e); process.exit(1); });
}
