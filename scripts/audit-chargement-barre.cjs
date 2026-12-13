// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « ÉCRAN D'OUVERTURE : LE MOT VRM, LA BARRE ET SON POURCENTAGE »
//  (8 déc., #1864 claude/chargement-barre — Julien : une barre avec le logo et un pourcentage ; repris EN PARTIE le
//  11 déc., lot interface-oublies : seulement ce qui tient les règles du démarrage d'aujourd'hui.)
//
//    node scripts/audit-chargement-barre.cjs [--mutation]
//
//  Ce qui est jugé (règles, aucun libellé) :
//   A1 · le mot d'index.html est LE tracé de src/marque/vrmMot.js (une seule source), même cadre ;
//   A2 · ce tracé, rempli, recouvre public/vrm-wordmark-v3.png (IoU ≥ 0,985 au seuil 50 %) ;
//   P1 · le pourcentage est la MÊME valeur que la barre : `--vrm-boot-pc` = `--vrm-boot-p` × 100 (entier enregistré par
//        `@property`), écrit par un compteur CSS ; le span est VIDE dans le HTML (aucun nombre écrit d'avance) ;
//   P2 · sans `@property`, le pourcentage est CACHÉ (`opacity: var(--vrm-boot-ok, 0)`) : jamais un « 0 % » qui mentirait ;
//   P3 · AUCUN octet de JS : aucun script (src/, public/) ne nomme le pourcentage ; src/demarrage.js ne pose la barre
//        qu'aux jalons (aucune minuterie ne fait avancer `--vrm-boot-p`) ;
//   P4 · rien de main n'est masqué : le squelette natif (`data-vrm-boot-forme`) et la copie instantanée (`data-apercu`)
//        cachent toujours le centre (mot, barre, pourcentage) ; la phrase « lente » et ses 8 s restent.
//  Le banc scripts/bancs/chargement-barre.cjs MESURE le même écran dans Chromium (le chiffre suit les jalons, ne passe
//  jamais devant la barre, ne recule pas, n'atteint jamais 100 tant que l'écran est là).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

function juger(S, { muet = false } = {}) {
  let rouges = 0;
  const dit = (ok, quoi, detail) => { if (!ok) rouges++; if (!muet) console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); };
  const html = S.html;
  const boot = (/<div id="vrm-demarrage"[\s\S]*?\n<\/div>/.exec(html) || [''])[0];
  // ── A : le mot ──
  const motSource = (/d: '([^']+)'/.exec(S.mot) || [])[1] || '';
  const largeur = +((/largeur: (\d+)/.exec(S.mot) || [])[1] || 0), hauteur = +((/hauteur: (\d+)/.exec(S.mot) || [])[1] || 0);
  const svgBoot = (/<svg class="vrm-boot-logo vrm-boot-vrm" viewBox="([^"]+)"[^>]*><path data-vrm-mot="" fill-rule="evenodd" d="([^"]+)"/.exec(boot) || []);
  dit(!!motSource && svgBoot[2] === motSource && svgBoot[1] === `0 0 ${largeur} ${hauteur}`, 'A1 le mot de l’écran d’ouverture est le tracé de src/marque/vrmMot.js (même cadre)', { cadre: svgBoot[1], egal: svgBoot[2] === motSource });
  dit(!/<img class="vrm-boot-logo"/.test(boot), 'A1b plus d’image PNG pour le logo (le mot en vecteur, à l’encre du thème)');
  if (S.iou !== undefined) dit(S.iou >= 0.985, `A2 le tracé recouvre public/vrm-wordmark-v3.png (IoU ${S.iou.toFixed(4)} ≥ 0,985)`, S.iou);
  // ── P : le pourcentage ──
  const span = (/<span class="vrm-boot-pc"[^>]*>([^<]*)<\/span>/.exec(boot) || []);
  const regle = (/#vrm-demarrage \.vrm-boot-pc\{([^}]*)\}/.exec(html) || [])[1] || '';
  dit(!!span[0] && span[1] === '' && /aria-hidden="true"/.test(span[0]), 'P1 le pourcentage est un span VIDE (aucun nombre écrit d’avance), caché aux lecteurs d’écran (la barre l’est aussi)', span[0]);
  dit(/@property --vrm-boot-pc\{syntax:'<integer>';inherits:false;initial-value:0\}/.test(html)
    && /--vrm-boot-pc:calc\(var\(--vrm-boot-p\) \* 100\)/.test(regle) && /counter-reset:vrm-boot-pc var\(--vrm-boot-pc\)/.test(regle)
    && /\.vrm-boot-pc::before\{content:counter\(vrm-boot-pc\)/.test(html),
    'P1 le chiffre = --vrm-boot-p × 100 (la valeur de la barre, posée aux vrais jalons), entier, écrit par un compteur CSS', regle);
  dit(/@property --vrm-boot-ok\{syntax:'<number>';inherits:true;initial-value:1\}/.test(html) && /opacity:var\(--vrm-boot-ok,0\)/.test(regle),
    'P2 sans @property (le chiffre ne pourrait pas suivre la barre) : caché, jamais « 0 % »', regle);
  const scripts = S.scripts.filter(([, t]) => /vrm-boot-pc|data-vrm-boot-pc/.test(t)).map(([f]) => f);
  dit(!scripts.length, 'P3 aucun script ne touche le pourcentage (zéro octet de JS avant l’app)', scripts);
  const dem = S.demarrage.replace(/\/\/[^\n]*/g, '');
  const posesP = [...dem.matchAll(/setProperty\('--vrm-boot-p'/g)].length;
  dit(posesP >= 1 && !/setInterval|requestAnimationFrame/.test(dem) && !/setTimeout\([^)]*etapeDemarrage/.test(dem),
    'P3 src/demarrage.js pose la barre aux jalons seulement : aucune minuterie, aucune image animée ne la fait avancer', { posesP });
  dit(/html\[data-vrm-boot-forme\] #vrm-demarrage:not\(\[data-apercu\]\) > \.vrm-boot-centre\{display:none\}/.test(html) && /class="vrm-boot-sq" data-boot-squelette=""/.test(boot),
    'P4 le squelette natif de main reste, et cache le centre (mot, barre, pourcentage)');
  dit(/#vrm-demarrage\[data-apercu\]/.test(html) && /#vrm-demarrage\[data-boot-lent\] \.vrm-boot-lent\{opacity:1;visibility:visible\}/.test(html) && /demarrage-lent\.js/.test(html), 'P4 la copie instantanée (data-apercu) et la phrase « lente » à 8 s restent (minuterie, 13 déc.)');
  return rouges;
}

function iouMot(mot) {
  try {
    const { PNG } = require(path.join(R, 'node_modules', 'playwright-core', 'lib', 'utilsBundle.js'));
    const img = PNG.sync.read(fs.readFileSync(path.join(R, 'public', 'vrm-wordmark-v3.png')));
    const d = (/d: '([^']+)'/.exec(mot) || [])[1] || '';
    const aretes = [];
    for (const m of d.matchAll(/M([^Z]+)Z/g)) {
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
    return union ? inter / union : 0;
  } catch (_) { return 0; }
}

function scriptsDe() {
  const out = [];
  const marche = (dir) => { let l = []; try { l = fs.readdirSync(path.join(R, dir), { withFileTypes: true }); } catch (_) { return; }
    for (const e of l) { const p = path.join(dir, e.name); if (e.isDirectory()) { if (!/node_modules|\.git|i18n/.test(e.name)) marche(p); } else if (/\.(jsx?|mjs)$/.test(e.name)) out.push([p, lire(p)]); } };
  marche('src'); for (const f of fs.readdirSync(path.join(R, 'public'))) if (/\.js$/.test(f)) out.push(['public/' + f, lire('public/' + f)]);
  return out;
}

const S0 = { html: lire('index.html'), mot: lire('src/marque/vrmMot.js'), demarrage: lire('src/demarrage.js'), scripts: scriptsDe() };
S0.iou = iouMot(S0.mot);
const rouges = juger(S0);
let ko = rouges;
if (process.argv.includes('--mutation')) {
  console.log('\n── mutations (chacune doit rougir) ──');
  const M = [
    ['le chiffre figé (n’écoute plus la barre)', (s) => { s.html = s.html.replace('--vrm-boot-pc:calc(var(--vrm-boot-p) * 100)', '--vrm-boot-pc:42'); }],
    ['un nombre écrit d’avance dans le HTML', (s) => { s.html = s.html.replace('data-vrm-boot-pc=""></span>', 'data-vrm-boot-pc="">12 %</span>'); }],
    ['visible sans @property (« 0 % » possible)', (s) => { s.html = s.html.replace('opacity:var(--vrm-boot-ok,0)', 'opacity:1'); }],
    ['un script pose le pourcentage', (s) => { s.scripts = s.scripts.concat([['src/demarrage.js', "el.querySelector('[data-vrm-boot-pc]').textContent = '50 %'"]]); }],
    ['une minuterie fait avancer la barre', (s) => { s.demarrage += "\nsetInterval(() => el.style.setProperty('--vrm-boot-p', '0.5'), 200);"; }],
    ['le squelette de main retiré', (s) => { s.html = s.html.replace('class="vrm-boot-sq" data-boot-squelette=""', 'class="vrm-boot-x"'); }],
    ['le logo redevient une image', (s) => { s.html = s.html.replace('<svg class="vrm-boot-logo vrm-boot-vrm"', '<img class="vrm-boot-logo"'); }],
  ];
  for (const [nom, f] of M) {
    const s = { ...S0, scripts: S0.scripts.slice() }; f(s);
    const r = juger(s, { muet: true });
    if (r > 0) console.log(`✅ mutation « ${nom} » ⇒ rouge (${r})`); else { ko++; console.log(`❌ mutation « ${nom} » ⇒ RESTE VERT`); }
  }
}
console.log(ko ? `\n❌ audit-chargement-barre : ${ko} rouge(s)` : '\n✅ audit-chargement-barre : tout est vert');
process.exit(ko ? 1 : 0);
