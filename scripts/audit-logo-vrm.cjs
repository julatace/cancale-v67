#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE LOGO DE VRM (30 déc. 2026) — décision de Julien : « Le noir avec le logo blanc, c'est magnifique.
//  C'est ça qu'il me faut en carré. » Les trois lettres PLATES, en blanc, sur un carré NOIR.
//  Le logo de verre (v6, 27 déc.) et les tuiles ardoise d'avant (v2-v5) ne sont plus servis nulle part.
//
//  A  aucune adresse d'une ancienne icône (v2-v6, verre) dans index.html, les manifestes, le service worker,
//     src/, api/, le code et le manifeste de l'extension ;
//  B  index.html, le manifeste de l'app : chaque icône est une v7, le fichier existe, sa taille est celle annoncée ;
//     apple-touch 180/152/167, favicon PNG 32 et favicon SVG ;
//  C  les icônes de l'extension (barre 16/32/48/128, logo du panneau) ne sont plus celles de verre (octet pour octet)
//     et sont dessinées comme les v7 (noir pur, blanc au centre) ;
//  D  chaque PNG v7 est NOIR PUR (#000) avec du BLANC, rendu depuis public/vrm-marque-icone.svg
//     (scripts/export-icones-v7.cjs) : coins transparents (tuile arrondie) ou noirs (carré plein : iOS, maskable) ;
//     le dessin est centré (écart du centre de l'encre ≤ 4 % du côté) ;
//  E  la maskable garde les lettres dans la zone sûre (cercle de 80 %).
//    node scripts/audit-logo-vrm.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), crypto = require('crypto');
const R = process.env.RACINE ? path.resolve(process.env.RACINE) : path.join(__dirname, '..');
let verts = 0, rouges = 0;
const dit = (ok, quoi, pourquoi = '') => { if (ok) { verts++; console.log('✅ ' + quoi); } else { rouges++; console.log('❌ ' + quoi + (pourquoi ? ' — ' + pourquoi : '')); } };
const lire = (rel) => { try { return fs.readFileSync(path.join(R, rel), 'utf8'); } catch (_) { return null; } };
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex').slice(0, 16);

// ── un lecteur PNG minimal (8 bits, RGB/RGBA, non entrelacé : ce que rend Chromium) ──
function png(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('pas un PNG');
  let o = 8, w, h, bits, type, inter; const idat = [];
  while (o < buf.length) {
    const n = buf.readUInt32BE(o), t = buf.toString('ascii', o + 4, o + 8), d = buf.subarray(o + 8, o + 8 + n);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); bits = d[8]; type = d[9]; inter = d[12]; }
    if (t === 'IDAT') idat.push(d);
    if (t === 'IEND') break; o += 12 + n;
  }
  if (bits !== 8 || ![2, 6].includes(type) || inter) return { w, h, px: null };
  const c = type === 6 ? 4 : 3, raw = zlib.inflateSync(Buffer.concat(idat)), ligne = w * c, px = Buffer.alloc(w * h * 4);
  let prec = Buffer.alloc(ligne);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (ligne + 1)], l = Buffer.from(raw.subarray(y * (ligne + 1) + 1, (y + 1) * (ligne + 1)));
    for (let i = 0; i < ligne; i++) {
      const a = i >= c ? l[i - c] : 0, b = prec[i], cc = i >= c ? prec[i - c] : 0;
      const p = a + b - cc, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - cc);
      l[i] = (l[i] + [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : cc][f]) & 255;
    }
    for (let x = 0; x < w; x++) { const s = x * c, t = (y * w + x) * 4; px[t] = l[s]; px[t + 1] = l[s + 1]; px[t + 2] = l[s + 2]; px[t + 3] = c === 4 ? l[s + 3] : 255; }
    prec = l;
  }
  return { w, h, px };
}
const taillePng = (rel) => { try { const b = fs.readFileSync(path.join(R, rel)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; } catch (_) { return null; } };
// Analyse d'une icône : coins, couleurs, centre de l'encre blanche.
function analyse(rel) {
  const { w, h, px } = png(fs.readFileSync(path.join(R, rel)));
  if (!px) return null;
  const at = (x, y) => { const i = (y * w + x) * 4; return [px[i], px[i + 1], px[i + 2], px[i + 3]]; };
  let noir = 0, opaque = 0, autre = 0, sb = 0, sx = 0, sy = 0, minx = w, maxx = -1, miny = h, maxy = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const [r, g, b, a] = at(x, y); if (a < 250) continue; opaque++;
    const gris = Math.abs(r - g) < 3 && Math.abs(g - b) < 3;
    if (!gris) autre++;
    if (r === 0 && g === 0 && b === 0) noir++;
    const blanc = r / 255; sb += blanc; sx += blanc * (x + .5); sy += blanc * (y + .5);
    if (r > 200) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
  }
  return { w, h, coin: at(0, 0), noir: noir / opaque, autre, cx: sb ? sx / sb / w : null, cy: sb ? sy / sb / h : null, blanc: sb / opaque, boite: maxx < 0 ? null : { x0: minx / w, x1: (maxx + 1) / w, y0: miny / h, y1: (maxy + 1) / h } };
}

// ── A : aucune ancienne icône servie ──
const ANCIENNE = /vrm-(?:icon|logo|maskable)-v[2-6]-\d+\.png|vrm-apple-touch-icon(?:-v[2-6])?(?:-\d+)?\.png|vrm-boot-v5-\d+\.png|vrm-verre-\d+\.jpe?g|\/logo-vrm(?:-96|-192)?\.png|\/vrm-(?:icon|logo)-(?:192|512|96)\.png|\/apple-touch-icon\.png|\/icon(?:-maskable)?-(?:192|512)\.png/g;
const fichiersCode = [];
const parcourir = (rel, re) => {
  const p = path.join(R, rel); if (!fs.existsSync(p)) return;
  if (fs.statSync(p).isFile()) { fichiersCode.push(rel); return; }
  for (const f of fs.readdirSync(p)) { if (f === 'node_modules' || f.startsWith('.')) continue; const r2 = path.join(rel, f); if (fs.statSync(path.join(R, r2)).isDirectory()) parcourir(r2, re); else if (re.test(f)) fichiersCode.push(r2); }
};
['index.html', 'public/manifest.webmanifest', 'public/sw.js', 'vinted-sync-extension/manifest.json'].forEach(f => parcourir(f));
parcourir('src', /\.(jsx?|mjs|css|html)$/); parcourir('api', /\.(js|mjs)$/); parcourir('vinted-sync-extension', /\.(js|html|css)$/);
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const trouvees = [];
for (const f of fichiersCode) { const s = lire(f); if (s == null) continue; for (const m of sansCommentaires(s).matchAll(ANCIENNE)) trouvees.push(`${f} : ${m[0]}`); }
dit(fichiersCode.length > 50 && fichiersCode.includes('index.html') && fichiersCode.includes('vinted-sync-extension/manifest.json'), `A ${fichiersCode.length} fichiers lus (index.html, manifestes, service worker, src/, api/, l'extension)`);
dit(trouvees.length === 0, 'A aucune ancienne icône (verre v6, ardoise v2-v5) n’est servie', trouvees.slice(0, 8).join(' · ') + (trouvees.length > 8 ? ` … (+${trouvees.length - 8})` : ''));

// ── B : index.html et le manifeste de l'app ──
const idx = lire('index.html') || '';
const liens = [...idx.matchAll(/<link\b[^>]*>/g)].map(m => m[0]);
const attr = (l, a) => (l.match(new RegExp(`\\b${a}="([^"]*)"`)) || [])[1];
const touch = liens.filter(l => attr(l, 'rel') === 'apple-touch-icon');
const tailles = new Set(touch.map(l => attr(l, 'sizes') || 'defaut'));
dit(touch.length >= 3 && ['152x152', '167x167', '180x180'].every(t => tailles.has(t)) && touch.every(l => /^\/vrm-apple-touch-icon-v7(?:-\d+)?\.png$/.test(attr(l, 'href'))),
  'B index.html : apple-touch 180/152/167, toutes v7', touch.map(l => attr(l, 'href')).join(', '));
for (const l of touch) { const s = attr(l, 'sizes'), t = taillePng('public' + attr(l, 'href')); dit(t && (!s || s === `${t[0]}x${t[1]}`), `B ${attr(l, 'href')} existe${s ? ' et fait ' + s : ''}`, t ? `${t[0]}x${t[1]}` : 'absent'); }
const icones = liens.filter(l => attr(l, 'rel') === 'icon');
dit(icones.some(l => attr(l, 'type') === 'image/svg+xml' && attr(l, 'href') === '/vrm-icon-v7.svg') && fs.existsSync(path.join(R, 'public/vrm-icon-v7.svg')), 'B favicon vectoriel /vrm-icon-v7.svg posé et présent');
dit(icones.some(l => attr(l, 'href') === '/vrm-icon-v7-32.png' && attr(l, 'sizes') === '32x32'), 'B favicon PNG 32 px v7');
dit(icones.every(l => /-v7[-.]/.test(attr(l, 'href') || '')), 'B chaque <link rel=icon> est une v7', icones.map(l => attr(l, 'href')).join(', '));
let man = null; try { man = JSON.parse(lire('public/manifest.webmanifest')); } catch (_) {}
const iconesMan = man ? [...(man.icons || []), ...(man.shortcuts || []).flatMap(s => s.icons || [])] : [];
const fautes = iconesMan.filter(i => { const t = taillePng('public' + i.src); return !/^\/vrm-(?:icon|maskable)-v7-\d+\.png$/.test(i.src) || !t || i.sizes !== `${t[0]}x${t[1]}`; });
dit(man && iconesMan.length >= 10 && fautes.length === 0, `B manifeste de l'app : ${iconesMan.length} icônes, toutes v7, chaque fichier présent à la taille annoncée`, fautes.map(i => i.src + ' ' + i.sizes).join(', '));
dit(man && (man.icons || []).some(i => i.purpose === 'maskable' && i.sizes === '512x512'), 'B manifeste : une maskable 512');
const sw = lire('public/sw.js') || '';
dit(/ICONE_VRM\s*=\s*'\/vrm-icon-v7-192\.png'/.test(sw), 'B service worker : l’icône des notifications est la v7');

// ── C : l'extension ──
const VERRE_EXT = new Set(['f0a1a2af325e57c7', '33319c3b18b1b15e', '03ae03c8719ae530', '2245cbc17d02c4ec', 'ee04544ccb7ac1a1', '45e9439a614b9209']);
for (const f of fs.readdirSync(path.join(R, 'public'))) if (/^vrm-.*-v6.*\.png$/.test(f)) VERRE_EXT.add(sha(fs.readFileSync(path.join(R, 'public', f))));
let mext = null; try { mext = JSON.parse(lire('vinted-sync-extension/manifest.json')); } catch (_) {}
const iconesExt = new Set([...Object.values((mext && mext.icons) || {}), ...Object.values((mext && mext.action && mext.action.default_icon) || {})]);
dit(['icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-128.png'].every(f => iconesExt.has(f)), 'C manifeste de l’extension : icônes 16/32/48/128', [...iconesExt].join(', '));
for (const f of ['icon-16.png', 'icon-32.png', 'icon-48.png', 'icon-128.png', 'logo-vrm-96.png', 'logo-vrm.png']) {
  const rel = 'vinted-sync-extension/' + f, b = fs.readFileSync(path.join(R, rel)), a = analyse(rel);
  dit(!VERRE_EXT.has(sha(b)), `C ${f} n’est plus le logo de verre`, sha(b));
  dit(a && a.autre === 0 && a.noir > 0.55 && a.blanc > 0.04, `C ${f} : noir pur et blanc, sans couleur (${a ? Math.round(a.noir * 100) : '?'} % noir)`, a ? `${a.autre} pixels colorés` : 'illisible');
}

{ // 1er janv. : l'icône 128 de la boutique garde 16 px transparents tout autour (règle de Google) ; les petites remplissent leur carré.
  const { w, h, px } = png(fs.readFileSync(path.join(R, 'vinted-sync-extension/icon-128.png')));
  let bord = 0, opaque = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = px[(y * w + x) * 4 + 3] > 0; if (o && (x < 16 || y < 16 || x >= w - 16 || y >= h - 16)) bord++; if (o) opaque++; }
  dit(w === 128 && h === 128 && bord === 0 && opaque > 7000, 'C icon-128.png : 16 px transparents tout autour, dessin de 96 px', `${bord} pixels dans la marge, ${opaque} opaques`);
}

// ── D : chaque PNG v7 ──
const PLEIN = /apple-touch|maskable/;
const v7 = fs.readdirSync(path.join(R, 'public')).filter(f => /^vrm-.*-v7.*\.png$/.test(f));
dit(v7.length >= 16, `D ${v7.length} icônes v7 dans public/`);
for (const f of v7) {
  const a = analyse('public/' + f);
  if (!a) { dit(false, `D ${f} lisible`); continue; }
  const plein = PLEIN.test(f), [r, g, b, al] = a.coin;
  const coinOk = plein ? r === 0 && g === 0 && b === 0 && al === 255 : al === 0;
  const centre = Math.abs(a.cx - .5) <= .04 && Math.abs(a.cy - .5) <= .04;
  dit(coinOk && a.autre === 0 && a.noir > 0.55 && a.blanc > 0.03 && centre,
    `D ${f} ${a.w}px : ${plein ? 'carré plein' : 'tuile arrondie'}, noir #000 et blanc, encre centrée (${(a.cx * 100).toFixed(1)} %, ${(a.cy * 100).toFixed(1)} %)`,
    `coin ${a.coin.join(',')} · noir ${Math.round(a.noir * 100)} % · ${a.autre} pixels colorés`);
}
// ── E : maskable, zone sûre ──
for (const f of v7.filter(f => /maskable/.test(f))) {
  const a = analyse('public/' + f), bt = a && a.boite;
  const coins = bt ? [[bt.x0, bt.y0], [bt.x1, bt.y0], [bt.x0, bt.y1], [bt.x1, bt.y1]] : [];
  const loin = Math.max(0, ...coins.map(([x, y]) => Math.hypot(x - .5, y - .5)));
  dit(bt && loin <= 0.4, `E ${f} : les lettres tiennent dans le cercle sûr (${(loin * 100).toFixed(1)} % ≤ 40 %)`);
}
// La source : le générateur lit SVG de la marque
const gen = lire('scripts/export-icones-v7.cjs') || '';
dit(/vrm-marque-icone\.svg/.test(gen) && /#000000/.test(gen) && /#FFFFFF/.test(gen), 'D le générateur lit public/vrm-marque-icone.svg (blanc sur noir)');

console.log(`\n${rouges ? '❌' : '✅'} logo VRM : ${verts} vert(s), ${rouges} rouge(s)`);
process.exitCode = rouges ? 1 : 0;
