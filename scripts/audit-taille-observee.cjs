// Une mesure de taille qui écrit dans la page part à l'image SUIVANTE (src/tailleObservee.js) : écrite dans le rappel de ResizeObserver,
// elle fait bouger `document.body` (observé par la grille d'Annonces) ⇒ « ResizeObserver loop… » sous Safari (toucher-webkit W2).
// node scripts/audit-taille-observee.cjs [--mutation]
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const src = lire('src/tailleObservee.js');
let rouges = 0; const ok = (v, t) => { if (!v) rouges++; if (!muet) console.log((v ? '✅ ' : '❌ ') + t); }; let muet = false;
function jouer(code) {
  const images = []; let ro = null, n = 0, casse = 0;
  const g = { requestAnimationFrame: (f) => images.push(f), cancelAnimationFrame: (i) => { images[i - 1] = null; }, ResizeObserver: class { constructor(f) { this.f = f; this.c = []; ro = this; } observe(c) { this.c.push(c); } disconnect() { casse++; } } };
  const f = new Function(...Object.keys(g), code.replace('export function', 'function') + ';return observerTaille;')(...Object.values(g));
  const fin = f([{}, null, {}], () => { n++; });
  ok(ro && ro.c.length === 2, 'T1 observe les cibles présentes, ignore les absentes');
  ro.f(); ro.f(); ro.f();
  ok(n === 0, 'T2 rien n’est écrit pendant le rappel de ResizeObserver');
  images.forEach((x) => x && x()); ok(n === 1, 'T3 trois changements dans une image = une écriture');
  images.length = 0; ro.f(); ok(images.length === 1, 'T4 un changement suivant repart');
  fin(); images.forEach((x) => x && x()); ok(n === 1 && casse === 1, 'T5 démonté : débranché, plus rien écrit');
}
jouer(src);
for (const [f, v] of [['src/App.jsx', '--vrm-barre-bas'], ['src/natif/PastilleEtat.jsx', '--vrm-pastille-h'], ['src/natif/ecrans/Annonces.jsx', 'setPilulesDeborde'], ['src/natif/FiltrePlateformes.jsx', '--n-fsc-fondu']]) {
  const s = lire(f); ok(s.includes(v) && /observerTaille\(\[/.test(s), `T6 ${f} : ${v} passe par observerTaille`);
}
// T7 (1er janv., toucher-webkit W2 dans Annonces : le titre qui se resserre change la hauteur de la boîte qu'il observe) TOUTE l'app : un rappel
// nommé de ResizeObserver qui écrit un style, un attribut ou une classe passe par observerTaille (ou attend lui-même l'image suivante).
const fichiers = (d) => fs.readdirSync(path.join(R, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? fichiers(d + '/' + e.name) : /\.jsx?$/.test(e.name) ? [d + '/' + e.name] : []));
function ecrivains(f, s) {
  const out = [];
  for (const m of s.matchAll(/new ResizeObserver\((?:\(\) => )?(\w+)(?:\([\w, ]*\))?\)/g)) {
    let i = Math.max(s.lastIndexOf('const ' + m[1] + ' = ', m.index), s.lastIndexOf('const ' + m[1] + '=', m.index)), borne = m.index;
    if (i < 0) { i = s.indexOf('const ' + m[1] + ' = ', m.index); borne = i + 4000; }   // (1er janv.) le rappel est parfois écrit APRÈS l'observateur (src/natif/panneau)
    if (i < 0) continue;
    const c = s.slice(i, borne).replace(/^\s*\/\/.*$/gm, ''), fin = c.search(/\n\s{2,4}\};|\};\s*(?:\n|$|\w)/), corps = fin > 0 ? c.slice(0, fin) : c;
    if (/\.style\.(?:setProperty|\w+ = )|\.setAttribute\(|classList\.(?:add|remove|toggle)/.test(corps) && !/requestAnimationFrame|setTimeout/.test(corps)) out.push(f + ' : ' + m[1]);
  }
  return out;
}
const E = fichiers('src').filter((f) => f !== 'src/tailleObservee.js').flatMap((f) => ecrivains(f, lire(f)));
ok(!E.length, 'T7 aucun rappel de ResizeObserver n’écrit la mise en page dans son propre tour' + (E.length ? ' → ' + E.join(' · ') : ''));
ok(ecrivains('x', "const ajuster = () => {\n  h.setAttribute('a', '1');\n  };\n ro = new ResizeObserver(() => ajuster()); ro.observe(h);").length === 1, 'T7 le contrôle voit l’ancien `ajuster` du titre (src/natif/Page.jsx)');
if (process.argv.includes('--mutation')) {
  const base = rouges; muet = true;
  for (const [nom, a, b] of [['écrit dans le rappel', 'if (image) return; image = plusTard(() => { image = 0; rappel(); });', 'rappel();'], ['une par changement', 'if (image) return; ', ''], ['jamais annulé', 'if (image) annuler(image); image = 0;', '']]) {
    const m = src.replace(a, b); rouges = 0; if (m === src) rouges = -1; else jouer(m);
    console.log((rouges > 0 ? '✅ ' : '❌ ') + 'mutation « ' + nom + ' » rouge'); if (rouges <= 0) process.exitCode = 1;
  }
  rouges = base;
}
console.log(rouges ? `❌ ${rouges} rouge(s)` : '✅ audit-taille-observee : 0 rouge(s)'); if (rouges) process.exitCode = 1;
