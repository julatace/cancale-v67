// AUDIT — GLISSER LE N° SUR L'ÉTIQUETTE (9 déc., lot v4-bordereaux ; maquette « Déplacer le N° » validée par Julien)
// Juge les RÈGLES pures de src/impression/glisserNumero.js (exécutées) et leur branchement dans SceneTampons :
//   G1 loin de toute cible, la boîte suit le pointeur 1:1 (aucun aimant, aucun écart) ;
//   G2 l'aimant est DOUX : à mi-portée la boîte n'est ni restée ni collée (0 < écart < portée), plus près elle colle plus ;
//      le repère (trait, cadre) porte la force 0..1 ;
//   G3 jamais hors de l'étiquette : pendant le geste l'élastique retient (dépassement vu < dépassement du doigt, jamais
//      au-delà de 15 mm) ; au lâcher `borner` la remet DEDANS ;
//   G4 jamais sous 12 mm de chiffre : `largeurMini` + `redimensionner` ; un pincement plus petit est retenu (`auMini`) ;
//      en classique le plancher est 12 mm même si le N° d'origine était plus petit ;
//   G5 le cadre est l'ÉTIQUETTE (« il ne sort JAMAIS de l'étiquette ») ; une place automatique posée À CÔTÉ reste permise, jamais la page ;
//   G6 SceneTampons : le geste peint par requestAnimationFrame + transform (aucun setState de boîte pendant le geste),
//      il appelle aimanterDoux / borneElastique / borner / largeurMini, et le PDF porte le corps du N° (`tn`).
// `--prouve` : chaque règle réaffaiblie dans une copie ⇒ l'audit DOIT rougir.
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');

async function juger(dir) {
  const res = [];
  const dit = (c, m) => res.push([!!c, m]);
  const G = await import(path.join(dir, 'glisserNumero.js') + '?v=' + Math.random());
  const scene = fs.readFileSync(path.join(dir, 'SceneTampons.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  const app = fs.readFileSync(path.join(dir, 'App.jsx'), 'utf8');
  const MM = G.MM_PT;
  // Une étiquette 10×15 posée sur une A4 (points), le N° d'origine dans son blanc (corps 50 pt = 12,3 mm de chiffre).
  const pose = { W: 595.28, H: 841.89, format: 'a4', etiquette: { x: 34, y: 34, w: 283.46, h: 425.2 }, codes: [], interdits: [] };
  const b0 = { x: 60, y: 330, w: 120, h: 70, tn: 50 };
  const cadre = G.cadrePermis(pose, b0);
  const cibles = G.ciblesAimant(pose, cadre, b0);
  const rayon = 10;
  // G1
  const brut = { ...b0, x: 150, y: 180 };
  const a1 = G.aimanterDoux(brut, cibles, rayon, 16);
  dit(Math.abs(a1.x - 150) < 1e-9 && Math.abs(a1.y - 180) < 1e-9 && !a1.guides.v && !a1.guides.h && !a1.guides.place, 'G1 loin des cibles, 1:1 (aucun écart)');
  // G2 : bord gauche du cadre + 3 mm = 34 + 8.5 ; à mi-portée
  const bordX = cadre.x + 3 * MM;
  const mi = G.aimanterDoux({ ...b0, x: bordX + rayon / 2, y: 180 }, cibles, rayon, 16);
  const pres = G.aimanterDoux({ ...b0, x: bordX + rayon / 5, y: 180 }, cibles, rayon, 16);
  const ecMi = mi.x - bordX, ecPres = pres.x - bordX;
  dit(ecMi > 0.2 && ecMi < rayon / 2 - 0.2 && ecPres >= 0 && ecPres < ecMi && mi.guides.v && mi.guides.v.k > 0 && mi.guides.v.k < 1, `G2 aimant doux (mi-portée ${ecMi.toFixed(2)} pt, plus près ${ecPres.toFixed(2)} pt, force ${mi.guides.v ? mi.guides.v.k.toFixed(2) : '—'})`);
  const pl = G.aimanterDoux({ ...b0, x: b0.x + 4, y: b0.y + 3 }, cibles, rayon, 16);
  dit(pl.guides.place && pl.guides.place.k > 0 && Math.hypot(pl.x - b0.x, pl.y - b0.y) < 5 && Math.hypot(pl.x - b0.x, pl.y - b0.y) > 0.01, 'G2 la place d’origine attire doucement, son cadre pointillé a sa force');
  // G3
  const loin = { ...b0, x: cadre.x + cadre.w - b0.w + 80 };
  const el = G.borneElastique(loin, cadre);
  const dep = el.x - (cadre.x + cadre.w - b0.w);
  dit(dep > 0 && dep < 80 && dep < 15 * MM, `G3 l’élastique retient (doigt +80 pt, vu +${dep.toFixed(1)} pt)`);
  const bo = G.borner(el, cadre);
  dit(bo.x + bo.w <= cadre.x + cadre.w + 1e-6 && bo.x >= cadre.x - 1e-6 && G.borner({ ...b0, y: -50 }, cadre).y >= cadre.y - 1e-6, 'G3 au lâcher, borné DANS l’étiquette');
  // G4
  const wMin = G.largeurMini(b0, false);
  const r = G.redimensionner(b0, 0.3, wMin, cadre);
  dit(r.auMini && Math.abs(r.w - wMin) < 1e-6 && r.tn >= G.TN_12MM - 1e-6, `G4 pincé à 30 % ⇒ retenu à 12 mm (corps ${r.tn.toFixed(1)} pt ≥ ${G.TN_12MM.toFixed(1)})`);
  const petit = { ...b0, tn: 20 };
  dit(G.redimensionner(petit, 1, G.largeurMini(petit, false), cadre).tn >= G.TN_12MM - 1e-6, 'G4 classique : un N° d’origine plus petit remonte à 12 mm');
  dit(Math.abs(G.redimensionner(b0, 1.5, wMin, cadre).w - b0.w * 1.5) < 1e-6, 'G4 agrandir suit le geste (×1,5)');
  // G5
  const E = pose.etiquette;
  const sur = { ...b0, x: E.x + 20, y: E.y + 200 };   // place automatique SUR l'étiquette
  const c1 = G.cadrePermis(pose, sur);
  const cote = { ...b0, x: 340, y: 60 };   // place automatique À CÔTÉ de l'étiquette, dans la marge de la feuille
  const c3 = G.cadrePermis(pose, cote);
  const dans = (b, c) => b.x >= c.x - 1e-6 && b.y >= c.y - 1e-6 && b.x + b.w <= c.x + c.w + 1e-6 && b.y + b.h <= c.y + c.h + 1e-6;
  dit(Math.abs(c1.x - E.x) < 1e-6 && Math.abs(c1.y - E.y) < 1e-6 && Math.abs(c1.w - E.w) < 1e-6 && Math.abs(c1.h - E.h) < 1e-6,
    'G5 N° posé sur l’étiquette : le cadre est l’ÉTIQUETTE seule, il n’en sort jamais');
  dit(dans(cote, c3) && dans(E, c3) && c3.x + c3.w <= cote.x + cote.w + 1e-6 && c3.y >= Math.min(E.y, cote.y) - 1e-6 && c3.w < pose.W - 1 && c3.h < pose.H - 1,
    'G5 N° posé à côté : le cadre va de l’étiquette à SA place automatique, jamais la page');
  const c2 = G.cadrePermis(pose, null);
  // G7 (9 déc.) : ramené par le bord sur un code, le N° prend la place libre la plus proche DANS l'étiquette, jamais sur le code
  const touche = (a, z) => a.x < z.x + z.w && a.x + a.w > z.x && a.y < z.y + z.h && a.y + a.h > z.y;
  const zoneCode = { x: E.x, y: E.y, w: E.w, h: 40 };
  const ramene = G.borner({ ...b0, x: E.x - 60, y: E.y - 60 }, c2);
  const libre = G.placeLibre(ramene, c2, [zoneCode], touche);
  dit(touche(ramene, zoneCode) && libre && !touche(libre, zoneCode) && libre.x >= E.x - 1e-6 && libre.y >= E.y - 1e-6 && libre.x + libre.w <= E.x + E.w + 1e-6 && libre.y + libre.h <= E.y + E.h + 1e-6 && libre.y - (zoneCode.y + zoneCode.h) < 2.01,
    'G7 ramené sur un code : la place libre la plus proche, DANS l’étiquette');
  dit(G.placeLibre(ramene, c2, [{ x: E.x, y: E.y, w: E.w, h: E.h }], touche) === null, 'G7 aucune place libre ⇒ null (le geste est refusé)');
  // G6
  dit(/requestAnimationFrame\(image\)/.test(scene) && /style\.transform = `translate\(/.test(scene), 'G6 le geste est peint par requestAnimationFrame + transform');
  const bouge = (/const bouge = \(e\) => \{([\s\S]*?)\n  \};/.exec(scene) || [])[1] || '';
  dit(bouge && !/setBoites/.test(bouge) && /demanderImage\(\)/.test(bouge), 'G6 aucun rendu React de la boîte pendant le geste (pointermove ⇒ une image demandée)');
  dit(/aimanterDoux\(/.test(scene) && /borneElastique\(/.test(scene) && /borner\(/.test(scene) && /largeurMini\(/.test(scene), 'G6 SceneTampons applique aimant doux, élastique, bornes, plancher 12 mm');
  dit(/tn: corpsNumero\(pl\.c, pl\.k\)/.test(app) && (app.match(/tn: corpsNumero\(/g) || []).length >= 4, 'G6 le PDF porte le corps du N° de chaque place (`tn`)');
  return res;
}

function copie() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'glisser-'));
  fs.copyFileSync(path.join(R, 'src/impression/glisserNumero.js'), path.join(d, 'glisserNumero.js'));
  fs.copyFileSync(path.join(R, 'src/impression/SceneTampons.jsx'), path.join(d, 'SceneTampons.jsx'));
  fs.copyFileSync(path.join(R, 'src/App.jsx'), path.join(d, 'App.jsx'));
  return d;
}
const MUTATIONS = [
  ['aimant qui saute (k = 1)', 'glisserNumero.js', /const k = sm\(1 - bx\.d \/ rayon\);/, 'const k = 1;'],
  ['sans élastique', 'glisserNumero.js', /if \(x < x0\) x = x0 - elastique\(x0 - x, dim, 0\.25\); else if \(x > x1\) x = x1 \+ elastique\(x - x1, dim, 0\.25\);/, ''],
  ['bornes retirées', 'glisserNumero.js', /return \{ \.\.\.b, x: Math\.max\(cadre\.x, Math\.min\(cadre\.x \+ cadre\.w - w, b\.x\)\), y: Math\.max\(cadre\.y, Math\.min\(cadre\.y \+ cadre\.h - h, b\.y\)\) \};/, 'return b;'],
  ['plancher 12 mm retiré', 'glisserNumero.js', /const w = Math\.max\(wMin, Math\.min\(wMax, b0\.w \* f\)\)/, 'const w = Math.min(wMax, b0.w * f)'],
  ['cadre élargi à la place courante', 'glisserNumero.js', /  if \(b0 && b0\.w > 0 && b0\.h > 0\) \{/, '  b0 = b0 && { ...b0, x: b0.x - 200, y: b0.y - 200, w: b0.w + 400, h: b0.h + 400 };\n  if (b0 && b0.w > 0 && b0.h > 0) {'],
  ['place automatique à côté oubliée', 'glisserNumero.js', /  if \(b0 && b0\.w > 0 && b0\.h > 0\) \{/, '  if (false) {'],
  ['cadre = la page', 'glisserNumero.js', /if \(!e \|\| !\(e\.w > 40 && e\.h > 40\)\) return page;/, 'return page;'],
  ['place libre sur le code', 'glisserNumero.js', /      if \(\(zones \|\| \[\]\)\.some\(\(z\) => touche\(c, z\)\)\) continue;\n/, ''],
  ['setState à chaque mouvement', 'SceneTampons.jsx', /    demanderImage\(\);\n  \};/, '    demanderImage(); setBoites((x) => x);\n  };'],
];

(async () => {
  const res = await juger(copie());
  let ko = 0;
  for (const [c, m] of res) { console.log((c ? 'OK  ' : 'KO  ') + m); if (!c) ko++; }
  if (PROUVE) {
    for (const [nom, f, re, par] of MUTATIONS) {
      const d = copie(); const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
      if (!re.test(s)) { console.log(`KO  --prouve « ${nom} » : motif absent`); ko++; continue; }
      fs.writeFileSync(p, s.replace(re, par));
      const r2 = await juger(d); const rouges = r2.filter(([c]) => !c).length;
      console.log(`${rouges ? 'OK  ' : 'KO  '}--prouve « ${nom} » ⇒ ${rouges} rouge(s)`); if (!rouges) ko++;
    }
  }
  console.log(`\n${ko ? 'KO' : 'OK'} audit-glisser-numero : ${res.length} contrôles${PROUVE ? ' + mutations' : ''}, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
