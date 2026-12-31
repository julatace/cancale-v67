// AUDIT « PHOTOS NETTES PARTOUT » (29 déc., lot photos-nettes-29dec) — EXÉCUTE src/photoTaille.js et src/photoNetteGlobale.js.
// Julien : « les photos des articles que j'ai sont toutes floues ». La règle : une case ne reçoit JAMAIS une image plus petite
// que sa taille affichée × les pixels réels par point de l'écran, quand une plus grande taille du MÊME fichier est connue (adresse
// LUE, jamais fabriquée) ; une petite case garde une petite image ; rien ne saute.
//   A1 « f800 » = 600 px de large (mesuré : width 600 × height 800) : une case qui veut 700 px prend la pleine taille, pas la f800 ;
//   A2 la largeur donnée par Vinted avec l'adresse est crue (paysage f800 = 800) ; la vignette « thumb428x624 » (321) n'efface pas la f800 ;
//   A3 une <img> ORDINAIRE (le Stock, les cartes) trop petite pour sa case reçoit la plus petite taille connue qui suffit, une
//      fois chargée (préchargée à côté : jamais un trou) ;
//   A4 une petite case (56 pt × 3) garde sa 310x430 (aucune pleine taille dans une liste) ;
//   A5 une image qui prend sa taille d'elle-même n'est jamais changée (elle grandirait : la page sauterait) ;
//   A6 une photo laissée à son composant (`data-photo-geree`) n'est pas touchée ; un autre site n'est pas touché ;
//   A7 rien de plus grand connu ⇒ l'image reste la sienne, et la reprend quand le registre apprend une plus grande taille ;
//   A8 la page la pose une fois (App.jsx `poserPhotosNettes`), `PhotoVinted` et `VignetteV4` se disent gérées ;
//   A9 écran à ×2 (ordinateur) : 2 px réels par point.
//   A11 l'iPhone au « mur » (Vinted refuse tout chargement direct) : PhotoVinted demande la plus grande au secours de VRM,
//       VignetteV4 passe par la photo de l'app (sinon : la silhouette, ou la vignette 150 px agrandie pour toujours).
// `MUTATION=nom` réaffaiblit la règle (doit rougir) : f800-800 · sans-filet · grandit · ignore-geree · toujours-pleine · ebay-ignore.
//   A10 eBay : la « GalleryURL » (s-l140) prend la plus petite largeur d'eBay qui suffit (s-l64 … s-l1600), jamais un autre hôte.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = path.join(__dirname, '..');
const MUTATION = process.env.MUTATION || '';
const MUTER = {
  'f800-800': { f: 'photoTaille.js', m: (s) => s.replace('export const PORTRAIT = 3 / 4;', 'export const PORTRAIT = 1;') },
  'sans-filet': { f: 'photoNetteGlobale.js', m: (s) => s.replace('    img.src = cand;\n', '\n') },
  'grandit': { f: 'photoNetteGlobale.js', m: (s) => s.replace('if (Math.abs(r.width - img.naturalWidth) < 1 && Math.abs(r.height - img.naturalHeight) < 1) return 0;', '') },
  'ignore-geree': { f: 'photoNetteGlobale.js', m: (s) => s.replace(" || img.hasAttribute('data-photo-geree')", '') },
  'ebay-ignore': { f: 'photoNetteGlobale.js', m: (s) => s.replace('return VINTED.test(s) || EBAY.test(s) ? s : \'\';', 'return VINTED.test(s) ? s : \'\';') },
  'toujours-pleine': { f: 'photoTaille.js', m: (s) => s.replace('const assez = L.find((t) => t.largeur >= besoin);', 'const assez = null;') },
};
let ko = 0, ok = 0;
const dit = (b, q, d) => { if (b) ok++; else ko++; console.log(`${b ? '  ✅ ' : '  ❌ '}${q}${!b && d ? ' — ' + d : ''}`); };
const attendre = () => new Promise((o) => setTimeout(o, 5));

(async () => {
  let dir = path.join(R, 'src');
  if (MUTATION) {
    if (!MUTER[MUTATION]) { console.log('mutation inconnue : ' + Object.keys(MUTER).join(', ')); process.exit(2); }
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'photos-partout-'));
    fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
    for (const f of ['visionneuse.js', 'economieDonnees.js', 'photoTaille.js', 'photoNetteGlobale.js']) {
      let s = fs.readFileSync(path.join(R, 'src', f), 'utf8');
      if (MUTER[MUTATION].f === f) { const t = MUTER[MUTATION].m(s); if (t === s) { console.log('❌ la mutation ne trouve pas son texte'); process.exit(2); } s = t; }
      fs.writeFileSync(path.join(dir, f), s);
    }
  }
  // Un écran ×3 (iPhone), une page sans réseau : Image() « charge » à la vraie largeur de la taille demandée.
  globalThis.devicePixelRatio = 3;
  const REELLE = (u) => /ebayimg/.test(u) ? Number((/s-l(\d+)/.exec(u) || [0, 140])[1]) : /\/tc\//.test(u) ? 1200 : /\/f800\//.test(u) ? (/Paysage/.test(u) ? 800 : 600) : /\/310x430\//.test(u) ? 310 : /\/150x210\//.test(u) ? 150 : 70;
  const charges = [];
  globalThis.Image = class { set src(u) { this._s = u; charges.push(u); this.naturalWidth = REELLE(u); setTimeout(() => this.onload && this.onload(), 0); } get src() { return this._s; } };
  globalThis.getComputedStyle = (el) => ({ objectFit: el._fit || 'cover' });
  const img = ({ src, l, h, fit = 'cover', geree = false, nat = null }) => {
    const attrs = new Map([['src', src]]); if (geree) attrs.set('data-photo-geree', '');
    const o = { nodeName: 'IMG', isConnected: true, complete: true, _fit: fit,
      get currentSrc() { return attrs.get('src'); }, get src() { return attrs.get('src'); }, set src(v) { attrs.set('src', v); o.naturalWidth = REELLE(v); o.naturalHeight = Math.round(o.naturalWidth * 4 / 3); },
      getAttribute: (k) => (attrs.has(k) ? attrs.get(k) : null), hasAttribute: (k) => attrs.has(k), setAttribute: (k, v) => attrs.set(k, String(v)),
      getBoundingClientRect: () => ({ width: l, height: h }) };
    o.naturalWidth = nat || REELLE(src); o.naturalHeight = Math.round(o.naturalWidth * 4 / 3);
    return o;
  };
  const T = await import(path.join(dir, 'photoTaille.js'));
  const G = await import(path.join(dir, 'photoNetteGlobale.js'));
  const V = (seg, t, s) => t === 'tc' ? `https://images1.vinted.net/tc/${seg}/17.jpeg?s=${s}` : `https://images1.vinted.net/t/${seg}/${t}/17.jpeg?s=${s}`;
  const obj = (seg) => ({ url: V(seg, 'f800', 'c'), width: 600, height: 800, full_size_url: V(seg, 'tc', 'd'),
    thumbnails: [{ url: V(seg, '70x100', 'a0'), width: 70 }, { url: V(seg, '150x210', 'a'), width: 150 }, { url: V(seg, '310x430', 'b'), width: 310 }, { url: V(seg, 'f800', 'c'), width: 321, type: 'thumb428x624' }] });

  // A1 / A2
  dit(T.largeurReelle(V('01_Seul', 'f800', 'z')) === 600, 'A1 une f800 seule (sans largeur donnée) vaut 600 px de large (portrait 3:4, la forme mesurée)', String(T.largeurReelle(V('01_Seul', 'f800', 'z'))));
  T.noterPhotos(obj('01_A'));
  dit(T.largeurReelle(V('01_A', 'f800', 'c')) === 600, 'A2 la vignette « thumb428x624 » (321) n’efface pas la vraie largeur de la f800 (600)', String(T.largeurReelle(V('01_A', 'f800', 'c'))));
  dit(T.photoPour(V('01_A', '150x210', 'a'), 700) === V('01_A', 'tc', 'd'), 'A1 une case qui veut 700 px réels prend la pleine taille, pas la f800 (600 px)', T.photoPour(V('01_A', '150x210', 'a'), 700));
  dit(T.photoPour(V('01_A', '150x210', 'a'), 580) === V('01_A', 'f800', 'c'), 'A1 580 px ⇒ la f800 suffit (la plus petite qui suffit)');
  T.noterPhotos({ url: V('01_Paysage', 'f800', 'p'), width: 800, height: 600, full_size_url: V('01_Paysage', 'tc', 'q') });
  dit(T.largeurReelle(V('01_Paysage', 'f800', 'p')) === 800 && T.photoPour(V('01_Paysage', 'f800', 'p'), 780) === V('01_Paysage', 'f800', 'p'), 'A2 une photo en paysage : la largeur donnée par Vinted (800) est crue');

  // A3 Stock : la fiche f800 dans une case de 300 pt ×3 = 900 px ⇒ la pleine taille ; une case de 180 pt ⇒ 540 ⇒ la f800 reste.
  const s1 = img({ src: V('01_A', 'f800', 'c'), l: 300, h: 300 });
  G.nettoyer(s1); await attendre();
  dit(s1.getAttribute('src') === V('01_A', 'tc', 'd'), 'A3 une <img> ordinaire de 300 pt (900 px réels) reçoit la pleine taille du même fichier', s1.getAttribute('src'));
  const s2 = img({ src: V('01_A', '310x430', 'b'), l: 180, h: 180 });
  G.nettoyer(s2); await attendre();
  dit(s2.getAttribute('src') === V('01_A', 'f800', 'c'), 'A3 une case de 180 pt (540 px) passe de la 310x430 à la f800 — la plus petite qui suffit, pas la pleine taille', s2.getAttribute('src'));
  // A4
  const s3 = img({ src: V('01_A', '310x430', 'b'), l: 56, h: 56 });
  G.nettoyer(s3); await attendre();
  dit(s3.getAttribute('src') === V('01_A', '310x430', 'b'), 'A4 une vignette de 56 pt (168 px) garde sa 310x430', s3.getAttribute('src'));
  // A5
  const s4 = img({ src: V('01_A', '150x210', 'a'), l: 150, h: 200 });
  G.nettoyer(s4); await attendre();
  dit(s4.getAttribute('src') === V('01_A', '150x210', 'a'), 'A5 une image à sa taille naturelle (150 × 200) n’est pas changée (elle grandirait)', s4.getAttribute('src'));
  // A6
  const s5 = img({ src: V('01_A', '150x210', 'a'), l: 300, h: 300, geree: true });
  G.nettoyer(s5); await attendre();
  const s6 = img({ src: 'https://img.leboncoin.fr/api/v1/x.jpg', l: 300, h: 300, nat: 150 });
  G.nettoyer(s6); await attendre();
  dit(s5.getAttribute('src') === V('01_A', '150x210', 'a') && s6.getAttribute('src') === 'https://img.leboncoin.fr/api/v1/x.jpg', 'A6 une photo gérée par son composant, ou d’un autre site, n’est pas touchée');
  // A7 : rien de plus grand connu, puis le registre apprend.
  const s7 = img({ src: V('01_B', '150x210', 'a'), l: 200, h: 200 });
  dit(G.poserPhotosNettes({ addEventListener() {}, querySelectorAll: () => [] }) === true, 'A8 la pose (une fois) écoute la page');
  G.nettoyer(s7); await attendre();
  const avant = s7.getAttribute('src');
  T.noterPhotos(obj('01_B')); await attendre(); await attendre();
  dit(avant === V('01_B', '150x210', 'a') && s7.getAttribute('src') === V('01_B', 'f800', 'c'), 'A7 rien de plus grand ⇒ la sienne ; le registre apprend les tailles ⇒ la case de 200 pt (600 px réels) prend la f800', `${avant} → ${s7.getAttribute('src')}`);
  const tous = new Set(charges.filter((u) => /vinted/.test(u)));
  const lues = new Set([obj('01_A'), obj('01_B')].flatMap((o) => [o.url, o.full_size_url, ...o.thumbnails.map((t) => t.url)]));
  dit([...tous].every((u) => lues.has(u)), 'A3 toute adresse chargée a été LUE (jamais fabriquée)', [...tous].filter((u) => !lues.has(u)).join(' | '));
  // A9 ordinateur ×2
  globalThis.devicePixelRatio = 2;
  const s8 = img({ src: V('01_A', '310x430', 'b'), l: 200, h: 200 });
  G.nettoyer(s8); await attendre();
  dit(s8.getAttribute('src') === V('01_A', 'f800', 'c'), 'A9 à l’ordinateur (×2) une case de 200 pt (400 px) prend la f800', s8.getAttribute('src'));

  // A10 eBay : la GalleryURL (s-l140) dans une case de 200 pt ×2 (400 px) ⇒ s-l400 ; une petite case garde s-l140 ; un autre chemin ⇒ rien.
  const e1 = img({ src: 'https://i.ebayimg.com/thumbs/images/g/AbC123~xyz/s-l140.jpg', l: 200, h: 200, nat: 140 });
  G.nettoyer(e1); await attendre();
  const e2 = img({ src: 'https://i.ebayimg.com/thumbs/images/g/AbC123~xyz/s-l140.jpg', l: 48, h: 48, nat: 140 });
  G.nettoyer(e2); await attendre();
  dit(e1.getAttribute('src') === 'https://i.ebayimg.com/thumbs/images/g/AbC123~xyz/s-l400.jpg' && e2.getAttribute('src').endsWith('/s-l140.jpg'), 'A10 eBay : la photo de 140 px d’une case de 200 pt (×2) prend s-l400 ; une vignette de 48 pt garde s-l140', e1.getAttribute('src'));
  dit(G.ebayPour('https://i.ebayimg.com/images/g/AbC123/s-l1600.jpg', 3000) === 'https://i.ebayimg.com/images/g/AbC123/s-l1600.jpg' && G.ebayPour('https://exemple.fr/s-l140.jpg', 400) === '', 'A10 eBay : jamais au-delà de s-l1600, jamais un autre hôte');

  // A8 statique : la pose et les marques des composants qui font déjà le travail.
  const app = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8'), v4 = fs.readFileSync(path.join(R, 'src', 'natif', 'v4.jsx'), 'utf8');
  dit(/^import \{ poserPhotosNettes \} from "\.\/photoNetteGlobale\.js";/m.test(app) && /\n\s*if \(typeof window !== 'undefined'\) \{ try \{ poserPhotosNettes\(document\); \} catch \(_\) \{\} \}/.test(app), 'A8 App.jsx pose le filet une fois, pour toute la page');
  dit(/<PhotoVintedBase \{\.\.\.props\} src=\{courant\}[^>]*data-photo-geree=""/.test(app) && /data-photo-geree=""\/>/.test(v4), 'A8 PhotoVinted et VignetteV4 se disent gérées (pas deux préchargements)');
  dit(/noterPhotos\(it\.photo && typeof it\.photo === 'object' \? it\.photo : \(Array\.isArray\(it\.photos\) \? it\.photos\[0\] : null\)\)/.test(app), 'A8 la lecture du dressing range les tailles de la couverture (le Stock les connaît)');
  // A11 l'iPhone au « mur » (Vinted refuse le direct) : la plus grande taille passe par le MÊME secours, et la vignette v4 aussi.
  const sansCom = (t) => t.replace(/\/\/[^\n]*/g, '');
  const pv = sansCom(app.slice(app.indexOf('function PhotoVinted({ mieux'), app.indexOf('function PhotoVintedBase(')));
  dit(/if \(photosVinted\.estPhotoVinted\(url\) && \(photosVinted\.murNatif\(\) \|\| photosVinted\.etat\(courant\) === 'ok'\)\) \{[\s\S]*?photosVinted\.monter\(url, verifier\);[\s\S]*?photosVinted\.voir\(url, qui, true\);[\s\S]*?return;\s*\}\s*const im = new Image\(\);/.test(pv), 'A11 PhotoVinted : au « mur », la plus grande taille est demandée au secours (pas un new Image() voué à l’échec)');
  dit(/const parApp = src && photosVinted\.estPhotoVinted\(src\) && \(ko \|\| photosVinted\.murNatif\(\)\) \? photoParApp\(nette \|\| src\) : null;/.test(sansCom(v4)), 'A11 VignetteV4 : au « mur » ou refusée en direct, la photo passe par celle de l’app (jamais la silhouette)');
  console.log(`\n${ko ? '❌' : '✅'} audit-photos-nettes-partout : ${ok} bon(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
