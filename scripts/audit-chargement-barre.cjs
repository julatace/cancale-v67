// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « ÉCRAN DE CHARGEMENT : LE MOT VRM ET SA BARRE » (8 déc. — Julien : « on fait une barre de progression »
//  avec le logo et un pourcentage, « lent au début puis vite », « ça doit pas rester trop longtemps », « le logo doit
//  se fondre avec le fond »). Récit : docs/passation/historique-interface-stock.md (8 déc.).
//
//    node scripts/audit-chargement-barre.cjs            (A3 rend deux images de lancement : Chromium)
//
//  Les RÈGLES exécutées, aucun libellé jugé :
//   A1 · le mot d'index.html est LE tracé de src/marque/vrmMot.js (une seule source), même cadre ;
//   A2 · ce tracé, rempli, recouvre public/vrm-wordmark-v3.png (IoU ≥ 0,985 au seuil 50 %) ;
//   A3 · les images de lancement iOS (index.html → public/demarrage/vrm3-*) existent et sont l'image 0 de l'écran :
//        rendue à nouveau (scripts/demarrage-images.cjs `rendre`), écart moyen ≤ 2 / 255 ;
//   B1 · src/demarrage.js, exécuté (faux document, horloge et images simulées) : la valeur montrée et le pourcentage
//        ne reculent JAMAIS, même quand un jalon plus bas arrive après un plus haut ;
//   B2 · 100 % n'est écrit qu'au départ de l'écran (`finDemarrage`) — un jalon « pret » ou 1 avant reste sous 100 ;
//        la sortie entière (course + départ) tient sous 250 ms, garantie par le compositeur (`data-fin`, B2d) ;
//   B3 · rien ne se montre avant 300 ms : le mot, la barre et le pourcentage partent à opacité 0 avec 300 ms de retard
//        (index.html) ; une app prête avant (l'écran ne se voit pas) le retire sur-le-champ, sans course ;
//   B4 · « réduire les animations » : aucun glissé, sortie immédiate, apparition sans fondu (index.html).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

// ── A : le mot ──
const html = lire('index.html');
const boot = (/<div id="vrm-demarrage"[\s\S]*?\n<\/div>/.exec(html) || [''])[0];
const srcMot = lire('src/marque/vrmMot.js');
const motSource = (/d: '([^']+)'/.exec(srcMot) || [])[1] || '';
const largeur = +((/largeur: (\d+)/.exec(srcMot) || [])[1] || 0), hauteur = +((/hauteur: (\d+)/.exec(srcMot) || [])[1] || 0);
const svgBoot = (/<svg class="vrm-boot-vrm" viewBox="([^"]+)"[^>]*><path data-vrm-mot="" fill-rule="evenodd" d="([^"]+)"/.exec(boot) || []);
dit(!!motSource && svgBoot[2] === motSource && svgBoot[1] === `0 0 ${largeur} ${hauteur}`, 'A1 le mot de l’écran de démarrage est le tracé de src/marque/vrmMot.js (même cadre)', { cadre: svgBoot[1], egal: svgBoot[2] === motSource });

// A2 : remplir le tracé (pair-impair, ligne par ligne) et le comparer à l'alpha de l'image source
{
  let iou = 0;
  try {
    const { PNG } = require(path.join(R, 'node_modules', 'playwright-core', 'lib', 'utilsBundle.js'));
    const img = PNG.sync.read(fs.readFileSync(path.join(R, 'public', 'vrm-wordmark-v3.png')));
    const aretes = [];
    for (const m of motSource.matchAll(/M([^Z]+)Z/g)) {
      const v = m[1].trim().split(/[\s,]+/).map(Number); const pts = [];
      for (let i = 0; i + 1 < v.length; i += 2) pts.push([v[i], v[i + 1]]);
      for (let i = 0; i < pts.length; i++) aretes.push([pts[i], pts[(i + 1) % pts.length]]);
    }
    let inter = 0, union = 0;
    for (let y = 0; y < img.height; y++) {
      const yc = y + 0.5, xs = [];
      for (const [[x1, y1], [x2, y2]] of aretes) if ((y1 <= yc) !== (y2 <= yc)) xs.push(x1 + (yc - y1) / (y2 - y1) * (x2 - x1));
      xs.sort((a, b) => a - b);
      let k = 0;
      for (let x = 0; x < img.width; x++) {
        const xc = x + 0.5; while (k < xs.length && xs[k] <= xc) k++;
        const dedans = k % 2 === 1, a = img.data[(y * img.width + x) * 4 + 3] > 127;
        if (dedans && a) inter++; if (dedans || a) union++;
      }
    }
    iou = union ? inter / union : 0;
  } catch (e) { iou = 0; }
  dit(iou >= 0.985, `A2 le tracé recouvre public/vrm-wordmark-v3.png (IoU ${iou.toFixed(4)} ≥ 0,985)`, iou);
}

// ── B : la progression, exécutée ──
function faux({ visible = true, reduit = false } = {}) {
  const clock = { t: 0 }, images = [], minuteries = [];
  const ecrits = [];   // { t, p, pc }
  const pc = { _t: '12 %', set textContent(v) { this._t = v; ecrits.push({ t: clock.t, p: el._p, pc: v }); }, get textContent() { return this._t; } };
  const rail = { _o: visible ? '1' : '0' };
  const centre = { querySelector: (s) => (s === '.vrm-boot-rail' ? rail : null) };
  const attrs = {};
  const el = {
    attrs,
    _p: 0.12, isConnected: true, retireA: null,
    style: { setProperty: (k, v) => { if (k === '--vrm-boot-p') el._p = Number(v); } },
    querySelector: (s) => (s === '[data-vrm-boot-pc]' ? pc : s === '[data-boot-chargement]' ? centre : null),
    hasAttribute: (k) => k in attrs, setAttribute: (k, v) => { attrs[k] = v; },
    remove: () => { if (el.isConnected) { el.isConnected = false; el.retireA = clock.t; } },
  };
  const env = {
    document: { getElementById: (id) => (id === 'vrm-demarrage' && el.isConnected ? el : null), documentElement: { lang: 'fr', removeAttribute() {}, hasAttribute: () => false } },
    window: { matchMedia: () => ({ matches: reduit }), dispatchEvent() {} },
    performance: { now: () => clock.t },
    requestAnimationFrame: (f) => { images.push(f); return images.length; },
    cancelAnimationFrame: () => {},
    getComputedStyle: (n) => ({ opacity: n && n._o != null ? n._o : '1' }),
    setTimeout: (f, ms) => { minuteries.push({ a: clock.t + (ms || 0), f }); return minuteries.length; },
    Event: class { constructor(t) { this.type = t; } },
  };
  // avance l'horloge par images de 16 ms, minuteries comprises
  const avancer = (ms) => {
    const fin = clock.t + ms;
    while (clock.t < fin) {
      clock.t = Math.min(fin, clock.t + 16);
      const f = images.splice(0); for (const g of f) g(clock.t);
      for (const m of minuteries.filter((x) => x.a <= clock.t)) { minuteries.splice(minuteries.indexOf(m), 1); m.f(); }
    }
  };
  return { clock, el, ecrits, env, avancer };
}
let n = 0;
async function scenario(opts, jeu) {
  const f = faux(opts);
  const garde = {}; for (const k of Object.keys(f.env)) { garde[k] = globalThis[k]; Object.defineProperty(globalThis, k, { value: f.env[k], configurable: true, writable: true }); }
  try {
    const mod = await import(pathToFileURL(path.join(R, 'src', 'demarrage.js')).href + '?banc=' + (++n));
    await jeu(mod, f);
  } finally { for (const k of Object.keys(garde)) Object.defineProperty(globalThis, k, { value: garde[k], configurable: true, writable: true }); }
  return f;
}
const pcNombre = (s) => { const m = /(\d+)/.exec(String(s)); return m ? +m[1] : null; };

(async () => {
  // B1 · jamais en arrière
  {
    let api = true;
    const f = await scenario({}, async (m, f) => {
      if (typeof m.etapeDemarrage !== 'function' || typeof m.finDemarrage !== 'function') { api = false; return; }
      m.etapeDemarrage('lancee'); f.avancer(100);
      m.etapeDemarrage('telechargee'); f.avancer(120);
      m.etapeDemarrage('lancee'); m.etapeDemarrage(0.2); f.avancer(200);   // plus bas, après un plus haut
      m.etapeDemarrage('coque'); f.avancer(700);
    });
    const ps = f.ecrits.map((e) => e.p), cs = f.ecrits.map((e) => pcNombre(e.pc));
    const recule = (a) => a.some((v, i) => i && v < a[i - 1] - 1e-9);
    dit(api && ps.length > 3 && !recule(ps) && !recule(cs), 'B1 la barre et le pourcentage ne reculent jamais (jalon plus bas reçu après un plus haut)', { ps: ps.slice(0, 12), cs: cs.slice(0, 12) });
    // le même ordre, « réduire les animations » (la valeur se pose d'un coup, sans glissé qui la protégerait)
    const g = await scenario({ reduit: true }, async (m, g) => { m.etapeDemarrage('telechargee'); m.etapeDemarrage('lancee'); m.etapeDemarrage(0.2); m.etapeDemarrage('coque'); m.etapeDemarrage('lancee'); g.avancer(50); });
    const gs = g.ecrits.map((e) => e.p);
    dit(api && gs.length >= 2 && !recule(gs) && !recule(g.ecrits.map((e) => pcNombre(e.pc))), 'B1c même sans glissé (« réduire les animations »), un jalon plus bas ne fait pas reculer', gs);
    dit(api && f.ecrits.length > 2 && f.ecrits.some((e) => e.p > 0.3 && e.p < 0.6), 'B1b entre deux jalons, la valeur GLISSE (pas de saut d’un coup)', ps.slice(0, 8));
  }
  // B2 · 100 % seulement au départ, sortie ≤ 250 ms
  {
    let finA = null;
    const f = await scenario({}, async (m, f) => {
      m.etapeDemarrage('coque'); f.avancer(600);
      m.etapeDemarrage('pret'); m.etapeDemarrage(1); f.avancer(600);
      finA = f.clock.t; m.finDemarrage('contenu'); f.avancer(600);
    });
    const avant = f.ecrits.filter((e) => e.t < finA);
    dit(avant.length > 0 && avant.every((e) => pcNombre(e.pc) < 100 && e.p < 1), 'B2 avant finDemarrage, jamais 100 % (un jalon « pret » ou 1 reste sous 100)', avant.slice(-3));
    const cent = f.ecrits.filter((e) => pcNombre(e.pc) === 100);
    dit(cent.length >= 1 && cent.every((e) => e.t >= finA), 'B2b 100 % est écrit au départ de l’écran', cent.slice(0, 2));
    const garantie = /#vrm-demarrage\[data-fin\]\{animation:vrmBootPart \.06s linear \.15s forwards/.test(html) && /@keyframes vrmBootPart\{to\{opacity:0;visibility:hidden\}\}/.test(html);
    dit('data-fin' in f.el.attrs && garantie, 'B2d la sortie est garantie même fil principal pris : `data-fin` posé, le compositeur efface l’écran à 150–210 ms (index.html)', Object.keys(f.el.attrs));
    dit(f.el.retireA != null && f.el.retireA - finA <= 250 && f.el.retireA - finA > 0, `B2c la sortie (course jusqu’à 100 % + départ) tient sous 250 ms (${f.el.retireA == null ? '—' : f.el.retireA - finA} ms)`, f.el.retireA);
  }
  // B3 · prête avant de se voir : départ immédiat, sans course
  {
    const f = await scenario({ visible: false }, async (m, f) => { f.avancer(80); m.finDemarrage('contenu'); });
    dit(f.el.retireA === 80, 'B3 prête avant 300 ms (l’écran ne se voit pas encore) ⇒ retiré sur-le-champ, sans course', f.el.retireA);
  }
  const css = (html.match(/<style>[\s\S]*?<\/style>/g) || []).join('\n');
  const regle = (sel) => (new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}').exec(css) || [])[1] || '';
  const cache300 = (r) => /opacity:0[;}]?/.test(r) && /animation:vrmBootVoir(Pc)? \.2s ease-out \.3s forwards/.test(r);
  dit(['#vrm-demarrage .vrm-boot-vrm', '#vrm-demarrage .vrm-boot-rail', '#vrm-demarrage .vrm-boot-pc'].every((s) => cache300(regle(s))),
    'B3b le mot, la barre et le pourcentage partent invisibles et n’apparaissent qu’après 300 ms (fondu de 0,2 s)');
  dit(!/data-boot-squelette|vrm-boot-sq|data-vrm-boot-forme/.test((html + lire('public/demarrage-theme.js')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), 'B3c le squelette de démarrage (data-vrm-boot-forme) n’est plus peint : le mot et sa barre pour tous (décision du 8 déc.)');
  // B4 · réduire les animations
  {
    const f = await scenario({ reduit: true }, async (m, f) => { m.etapeDemarrage('telechargee'); const juste = f.el._p; f.avancer(32); f.juste = juste; m.finDemarrage('contenu'); f.fin = f.clock.t; });
    dit(f.juste === 0.6 && f.el.retireA === f.fin, 'B4 réduire les animations : le jalon se pose d’un coup, la sortie est immédiate', { juste: f.juste, retire: f.el.retireA, fin: f.fin });
    const rm = (/@media \(prefers-reduced-motion: reduce\)\{\n([\s\S]*?)\n    \}/.exec(css) || [])[1] || '';
    dit(/\.vrm-boot-vrm,#vrm-demarrage \.vrm-boot-rail\{animation:vrmBootVoir \.001ms linear \.3s forwards!important\}/.test(rm) && /\.vrm-boot-pc\{animation:vrmBootVoirPc \.001ms linear \.3s forwards!important\}/.test(rm), 'B4b réduire les animations : apparition sans fondu, toujours après 300 ms');
  }
  // A3 · les images de lancement = l'image 0 (rendue à nouveau)
  {
    const liens = [...html.matchAll(/<link rel="apple-touch-startup-image" media="[^"]+" href="\/demarrage\/([^"]+)"/g)].map((m) => m[1]);
    dit(liens.length === 24 && liens.every((f) => /^vrm3-/.test(f) && fs.existsSync(path.join(R, 'public', 'demarrage', f))), 'A3 les 24 images de lancement d’index.html sont les vrm3-* publiées', liens.filter((f) => !fs.existsSync(path.join(R, 'public', 'demarrage', f))).slice(0, 3));
    let ecarts = null;
    try {
      const { rendre } = require(path.join(R, 'scripts', 'demarrage-images.cjs'));
      // un navigateur qui tombe en route (machine chargée) n'est pas un écart : deux essais
      for (let essai = 0; essai < 2 && typeof rendre === 'function'; essai++) {
        try { ecarts = await rendre({ verifier: true, tailles: [[390, 844, 3], [375, 667, 2]] }); break; }
        catch (e) { ecarts = [{ f: 'rendu impossible', e: String(e.message || e).slice(0, 80) }]; }
      }
    } catch (e) { ecarts = [{ f: 'rendu impossible', e: String(e.message || e).slice(0, 80) }]; }
    dit(Array.isArray(ecarts) && ecarts.length === 4 && ecarts.every((x) => typeof x.e === 'number' && x.e <= 2), 'A3b chaque image de lancement est l’image 0 de l’écran (mot seul, même fond), rendue à nouveau : écart ≤ 2/255', ecarts);
  }
  console.log(`\n${rouges ? '❌' : '✅'} audit-chargement-barre : ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
