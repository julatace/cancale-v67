// ════════════════════════════════════════════════════════════════════════════
//  BANC « CSS IDENTIQUE » (5 déc., allègement de la feuille de style)
//  Une règle CSS retirée ou déplacée ne doit RIEN changer à l'écran. Ce banc capture les écrans principaux d'un build,
//  aux deux largeurs (390 tactile, 1512) et aux deux thèmes (clair, sombre), mouvement réduit, données inventées
//  (design-passe.cjs) — puis compare deux séries de captures AU PIXEL.
//    BANC_DIST=<build> CAPTURES=<dossier> node scripts/bancs/css-identique.cjs           → capture
//    COMPARER=<dossierA>,<dossierB> node scripts/bancs/css-identique.cjs                  → compare (rouge au 1er pixel)
//  ECRANS=journee,ventes,… pour un sous-ensemble ; STYLES=1 relève aussi le style calculé de chaque élément (::selection,
//  ::before, ::after compris) — comparé élément par élément ; FEUILLES=1 ajoute les feuilles et confirmations (portails) de
//  l'écran quand le banc sait les ouvrir. Rien ne sort de la machine (garde réseau des bancs).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const ECRANS = (process.env.ECRANS || 'journee,ventes,annonces,achats,messages,stats,garage,settings').split(',').filter(Boolean);
const LARGEURS = [390, 1512];
const THEMES = ['clair', 'sombre'];

async function capturer(dossier) {
  process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
  require('./_porte-banc.cjs');
  const P = require('./design-passe.cjs');
  fs.mkdirSync(dossier, { recursive: true });
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
  let n = 0;
  for (const e of ECRANS) for (const W of LARGEURS) for (const t of THEMES) {
    // Une base NEUVE par capture : ce qu'une ouverture écrit (le thème, le pool des N°) ne doit pas déteindre sur la
    // suivante — mesuré après l'écriture de `main` par return=representation : « clair » rendu sombre, N° décalés.
    const b = P.base();
    // L'heure d'une ligne ne bouge pas sans écriture (comme la vraie base) : la base du banc la refabrique à chaque lecture,
    // et la veille de `main` (5 déc.) relit alors tout à chaque tour — l'écran changeait pendant la capture.
    { const fixe = new Date().toISOString(); for (const l of [...b.main, ...b.rows]) if (!l.updated_at) l.updated_at = fixe; }
    const { ctx, pg } = await P.ouvrir(nav, { W, sombre: t === 'sombre', b, url: '/?tab=' + e });
    await pg.emulateMedia({ reducedMotion: 'reduce' });
    await pg.waitForTimeout(6000);
    // Ce qui change d'une ouverture à l'autre sans rapport avec le style (l'heure de la dernière lecture, un curseur) : masqué.
    await pg.addStyleTag({ content: '*{caret-color:transparent!important}' }).catch(() => {});
    const nom = `${e}-${W}-${t}.png`;
    // Une heure affichée (« Mis à jour à 16:56 ») change d'une ouverture à l'autre : son élément est masqué (le même cache des
    // deux côtés ; le style comparé reste celui de la page).
    // Les ronds d'en-tête (↻, loupe, cloche) : le liseré haut de leur anneau varie de 1 à 4 niveaux d'une ouverture à l'autre du
    // MÊME build (mesuré : 36 pixels, verre de l'en-tête) — masqués, sinon le banc ne pourrait rien prouver.
    // De même la pastille « en direct » (« Mis à jour à l'instant » / « il y a 1 min ») : son texte, donc sa largeur, suit l'horloge.
    const heures = pg.getByText(/\b\d{1,2}[:h]\d{2}\b/);
    // L'écran doit être AU REPOS : une pastille qui arrive tard (le « 30 » des ventes dans la barre latérale de Messages, mesuré)
    // ferait différer deux ouvertures du même build. On capture jusqu'à deux images de suite identiques (20 s au plus).
    const opts = { fullPage: false, animations: 'disabled', mask: [heures, pg.locator('.n-direct-puce'), pg.locator('.n-tb-droite .n-tb-rond')], maskColor: '#FF00FF' };
    let img = await pg.screenshot(opts), stable = false;
    for (let k = 0; k < 20 && !stable; k++) { await pg.waitForTimeout(1000); const n2 = await pg.screenshot(opts); stable = n2.equals(img); img = n2; }
    if (!stable) console.log(`⚠️ ${nom} : l'écran bouge encore après 20 s`);
    fs.writeFileSync(path.join(dossier, nom), img);
    // STYLES=1 : le style CALCULÉ de chaque élément (toutes les propriétés, plus ::selection, ::before, ::after), pour ce
    // que les pixels ne montrent pas (une sélection de texte, un état). Comparé élément par élément.
    if (process.env.STYLES) {
      const styles = await pg.evaluate(() => {
        // Triées : l'ordre des propriétés personnalisées change d'une ouverture à l'autre (mesuré), pas leurs valeurs.
        const props = (cs) => { const t = []; for (let i = 0; i < cs.length; i++) t.push(cs[i] + ':' + cs.getPropertyValue(cs[i])); return t.sort().join('\n'); };
        return [...document.querySelectorAll('*')].map((el) => {
          const sel = getComputedStyle(el, '::selection'), av = getComputedStyle(el, '::before'), ap = getComputedStyle(el, '::after');
          return { el: el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 3).join('.') : ''),
            s: props(getComputedStyle(el)), sel: sel.backgroundColor + '|' + sel.color, av: av.content === 'none' ? '' : props(av), ap: ap.content === 'none' ? '' : props(ap) };
        });
      });
      fs.writeFileSync(path.join(dossier, nom.replace(/\.png$/, '.styles.json')), JSON.stringify(styles));
    }
    n++;
    await ctx.close();
  }
  await nav.close(); P.srv.close();
  console.log(`✅ ${n} captures dans ${dossier}`);
}

function comparer(a, b) {
  const { PNG } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright-core', 'lib', 'utilsBundle.js'));
  const noms = fs.readdirSync(a).filter((f) => /\.png$/.test(f)).sort();
  let ko = 0;
  for (const f of noms) {
    if (!fs.existsSync(path.join(b, f))) { console.log(`❌ ${f} : absente de ${b}`); ko++; continue; }
    const x = PNG.sync.read(fs.readFileSync(path.join(a, f))), y = PNG.sync.read(fs.readFileSync(path.join(b, f)));
    if (x.width !== y.width || x.height !== y.height) { console.log(`❌ ${f} : tailles ${x.width}×${x.height} / ${y.width}×${y.height}`); ko++; continue; }
    let diff = 0, premier = null, ecart = 0;
    for (let i = 0; i < x.data.length; i += 4) if (x.data[i] !== y.data[i] || x.data[i + 1] !== y.data[i + 1] || x.data[i + 2] !== y.data[i + 2] || x.data[i + 3] !== y.data[i + 3]) { diff++; for (let c = 0; c < 4; c++) ecart = Math.max(ecart, Math.abs(x.data[i + c] - y.data[i + c])); if (!premier) { const p = i / 4; premier = `${p % x.width},${Math.floor(p / x.width)}`; } }
    // L'écart le plus grand d'un canal est DIT (1 niveau = le lissage du rendu logiciel, mesuré sur le même build) ; le
    // verdict reste au pixel exact.
    console.log(`${diff ? '❌' : '✅'} ${f}${diff ? ` : ${diff} pixels différents (premier en ${premier}, écart max ${ecart} niveau${ecart > 1 ? 'x' : ''})` : ' : identique au pixel'}`);
    if (diff) ko++;
  }
  // Les styles calculés (STYLES=1 à la capture), élément par élément.
  const js = fs.readdirSync(a).filter((f) => /\.styles\.json$/.test(f)).sort();
  for (const f of js) {
    if (!fs.existsSync(path.join(b, f))) { console.log(`❌ ${f} : absente de ${b}`); ko++; continue; }
    // Le port du serveur de banc (tiré au hasard) apparaît dans les adresses des images : retiré.
    // Les identifiants que React fabrique (`:r1:`) et les compteurs de dégradés (`…-2`) changent d'une ouverture à l'autre.
    const lire = (d) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8').replace(/localhost:\d+/g, 'localhost')).map((e) => { const n = (t) => t.replace(/#:[\w]+:[\w-]*/g, '#:r:').replace(/(#[\w-]+?)-\d+\b/g, '$1-n'); return { el: n(e.el), s: n(e.s), sel: e.sel, av: n(e.av), ap: n(e.ap) }; });
    const x = lire(a), y = lire(b);
    if (x.length !== y.length) { console.log(`❌ ${f} : ${x.length} / ${y.length} éléments (le DOM diffère)`); ko++; continue; }
    const diff = [];
    if (x.every((e, i) => e.el === y[i].el)) {
      for (let i = 0; i < x.length; i++) for (const k of ['s', 'sel', 'av', 'ap']) if (x[i][k] !== y[i][k]) { diff.push(`${x[i].el} (${k}${k === 'sel' ? ' ' + x[i].sel + ' → ' + y[i].sel : ''})`); break; }
    } else {
      // Deux éléments de même rang échangés d'une ouverture à l'autre (une notification, un portail) : comparé comme un
      // ensemble — chaque relevé (élément + style) de A doit se retrouver dans B.
      const cle = (e) => JSON.stringify(e), sac = new Map();
      for (const e of y) sac.set(cle(e), (sac.get(cle(e)) || 0) + 1);
      for (const e of x) { const k = cle(e), n = sac.get(k) || 0; if (n) sac.set(k, n - 1); else diff.push(`${e.el} (ordre différent, style absent de B)`); }
    }
    console.log(`${diff.length ? '❌' : '✅'} ${f}${diff.length ? ` : ${diff.length} élément(s) au style différent, ex. ${diff.slice(0, 3).join(' · ')}` : ` : ${x.length} éléments au même style calculé`}`);
    if (diff.length) ko++;
  }
  console.log(ko ? `\n❌ css-identique : ${ko} capture(s) différente(s) sur ${noms.length + js.length}` : `\n✅ css-identique : ${noms.length} captures identiques au pixel${js.length ? `, ${js.length} relevés de style identiques` : ''}`);
  return ko;
}

(async () => {
  if (process.env.COMPARER) { const [a, b] = process.env.COMPARER.split(','); process.exit(comparer(a, b) ? 1 : 0); }
  const dossier = process.env.CAPTURES || path.join(__dirname, '..', '..', 'tmp-css-identique');
  await capturer(dossier);
})().catch((e) => { console.error(e); process.exit(1); });
