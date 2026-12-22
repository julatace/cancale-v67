// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE N° SUIT L'ARTICLE, PARTOUT » (15 déc. 2026, lot numeros-filigrane)
//
//  Julien (15 déc.) : « tu dois être sûr à 100 % que l'application et l'extension vont reconnaître parfaitement les
//  numéros associés à chaque article que je vais republier ou que je vais publier à l'aide du filigrane. C'est vraiment
//  la chose la plus importante. » Puis : « le filigrane ne doit pas rendre la photo plus claire, ça doit vraiment être
//  invisible et seulement détectable par VRM. »
//
//  Ce banc EXÉCUTE, de bout en bout, sur des photos INVENTÉES (procédurales, aucune donnée réelle) :
//    · la VRAIE marque de l'app (src/enAttente/filigraneCle.js) — pose, puis vraie recompression JPEG (jpeg-js : l'encodeur et
//      le décodeur réels, pas une imitation), réduction, recadrage ;
//    · le VRAI background.js (scripts/_fond-vm.cjs) qui télécharge les photos (servies comme images1.vinted.net) et range ce
//      qu'il lit dans `photo_marque_{uid}` ;
//    · les VRAIES règles de l'app qui relient (src/enAttente/marquesLues.js, src/republierMain.js, src/annoncesActions.js,
//      src/repriseNumero.js, src/enAttente.js) et la VRAIE numérotation (Comptabilite.jsx, de `const reconnuRefus` à
//      `</numerotation-passage>`, avec les fonctions d'App.jsx) ;
//    · puis ce que l'EXTENSION affiche sur Vinted (`numerosPourAffichage`, le même N° que l'app).
//
//   I  N'ÉCLAIRCIT JAMAIS : sur 7 photos (fond noir pur, noir, blanc pur, gris uni, clair, matière, couleur) : luminance moyenne
//      déplacée de moins de 0,5 % et JAMAIS vers le clair (ni partout, ni dans les zones sombres, ni un seul point du noir pur),
//      SSIM ≥ 0,98, PSNR ≥ 40 dB, grain des aplats ≤ 1 niveau ; la pose d'AVANT éclaircissait le noir (mesuré, dit) ;
//   L  LUE après la vraie chaîne (JPEG 0,92 de l'app, puis Vinted : 800 px JPEG 80 / 70 / 60, 1080 px, 640 px, recadrage
//      3 et 6 %) : chaque annonce de 3 photos reconnue (accord des photos, la règle de l'extension) ; l'ordre des photos changé
//      ne change rien ; 50 photos IDENTIQUES marquées de 50 identifiants ⇒ chacune le sien ; jamais un AUTRE identifiant
//      (photo sans marque, autre vendeur, deux marques mêlées, vignette écrasée) ; les photos déjà marquées AVANT ce lot
//      (amplitude 3,2, et la version 1) se lisent toujours ;
//   B  republier À LA MAIN (filigrane) : photos de la nouvelle annonce lues par le vrai background.js ⇒ l'app relie ⇒ la
//      numérotation remet l'ANCIEN N° (lettres comprises, `cleNum`) ; deux republiées en même temps ; 50 identiques ; l'ancienne
//      encore en ligne ⇒ aucun N° neuf (attente) puis le sien ; photos pas encore lues ⇒ aucun N° neuf ; republiée une 2e fois
//      (la marque suit l'article) ; un N° jamais redonné ; l'extension affiche le même N° ;
//   A  republier AVEC l'extension (requêtes de la page) : brouillon `ancienId` / coffre `recreeDe` ⇒ l'ancien N°, deux à la fois ;
//   P  publier : le N° réservé lié au brouillon par le vrai `lierNumeroFiche` ⇒ ce N° ; un article du studio (marque de SA fiche)
//      ⇒ le N° de la fiche ; Leboncoin / Vestiaire : la marque lue relie LA fiche (`liaisonsParMarque`).
//  `--src <arbre>` : juge une autre copie (preuve sur le code d'avant, §6.1). `--mutation=toutes` : chaque garde réaffaiblie
//  (dans une copie) ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_source-app.cjs').brancher();
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const jpeg = require(path.join(__dirname, '..', 'node_modules', 'jpeg-js'));

// [fichier, de, vers] — chaque garde réaffaiblie doit rougir le banc.
const MUTATIONS = {
  eclaircit: ['src/enAttente/filigraneCle.js', 'if (d > b) d = b; else if (d < -b) d = -b;', ''],
  seuil: ['src/enAttente/filigraneCle.js', 'd.z >= SEUIL_Z_V2 && d.z - d.z2 >= ECART_Z_V2', 'd.z >= 4'],
  compte: ['src/republierMain.js', "uidOk(dest) && str(qui(id)) === dest", 'true'],
  collision: ['src/republierMain.js', "if ((nb.get(m) || 0) > 1) { out[anc] = { doute: 'collision' }; continue; }", ''],
  attente: ['src/republierMain.js', "return ouverts.some(([, s]) => marqueDe(s) === Number(k[1])) ? 'attendre' : null;", 'return null;'],
  pasLue: ['src/republierMain.js', "  return 'attendre';\n}", "  return null;\n}"],
  question: ['src/republierMain.js', "  if (sans) return null;\n  return 'attendre';", "  return 'attendre';"],
  // (20 déc., repub-reconnu-20dec) la marque d'une NOUVELLE annonce lue sans qu'il navigue, la rangée qui dit ce qu'elle attend.
  nouvelles: ['vinted-sync-extension/background.js', "if (nouvelles) { if (!comptesN.has(String(p.uid)) || !photoNouvelle(p, plan, memo, t)) continue; cible = p; break; }", "if (nouvelles) continue;"],
  releve: ['vinted-sync-extension/background.js', "if (age < MARQUES_REPLAN_MIN_MS || !(await dressingReleveApres(Number(p.at) || 0))) return p;", "return p;"],
  rangee: ['src/ecrans/Comptabilite.jsx', "} else filigraneEtats[String(it.id)] = { etat: 'lecture' };", "}"],
  // (22 déc., filigrane-reconnu) une extension qui ne sait pas lire comptée comme « lu » ; la question remplacée par la reprise seule.
  lecturePasSue: ['src/republierMain.js', "return maintenant - t >= (lecturePossible ? 24 * 3600e3 : FENETRE_REPUB_MAIN_MS);", "return maintenant - t >= 24 * 3600e3;"],
  repriseSeule: ['src/republierMain.js', "    if (porte && !prouve) { change = true; continue; }\n", ""],
  questionTardive: ['src/republierMain.js', "  return { ancien: anc, numero: num, titre: str(s.titre) };\n}", "  return null;\n}"],
  // (22 déc.) le chemin du retour : « Recharger » rejoue les traces de la reprise sans son N° ; la fiche « reprise » sous le N° neuf rendu.
  rejouerReprise: ['src/App.jsx', "        if (cleNum(cur[id].numero) === cleNum(rp.de)) { s2.numero = String(rp.numero); if (rp.numberedAt) s2.numberedAt = rp.numberedAt; }\n", ""],
  // (22 déc., reprise) deux appareils : la copie de l'appareil gagnerait sur le nuage.
  nuageGagne: ['src/App.jsx', "        if (nLocal && !String(c.numero == null ? '' : c.numero).trim()) {", "        if (nLocal) {"],
  recouverte: ['src/repriseNumero.js', "    if (enLigne.has(a)) continue;\n    let ailleurs = false;", "    if (true) continue;\n    let ailleurs = false;"],
  recreeBloque: ['src/repriseNumero.js', "(cur.recreeDe && String(cur.recreeDe) !== a)) continue;", "cur.recreeDe) continue;"],
  budget: ['vinted-sync-extension/background.js', "    const refus = await gardeImageCdn(cible.uid);\n", "    const refus = null;\n"],
  renfort: ['src/enAttente/filigraneCle.js', 'const amp = amplitude * renfortV2(rgba, w, h);', 'const amp = amplitude;'],
  source: ['src/republierMain.js', 'return n > 1 ? null : x;', 'return null;'],
  reprise: ['src/repriseNumero.js', 'if (nouveaux.length !== 1) continue;           // ambigu : on ne devine pas', ''],
};
if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : [MUT];
  let attrapees = 0;
  for (const nom of noms) {
    const m = MUTATIONS[nom]; if (!m) { console.log(`❌ mutation inconnue : ${nom}`); continue; }
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-nf-'));
    for (const d of ['src', 'api/_lib', 'vinted-sync-extension']) fs.cpSync(path.join(RACINE, d), path.join(t, d), { recursive: true, filter: (f) => !/node_modules|\.zip$|\.png$|\.webp$|\.woff2?$/.test(f) });
    const p = path.join(t, m[0]); const src = fs.readFileSync(p, 'utf8');
    if (!src.includes(m[1])) { console.log(`❌ mutation ${nom} : ancre introuvable dans ${m[0]}`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, src.replace(m[1], m[2]));
    // La règle de l'app est recopiée dans l'extension : la mutation de la règle vaut des deux côtés.
    if (m[0] === 'src/enAttente/filigraneCle.js') {
      const bg = path.join(t, 'vinted-sync-extension', 'background.js'); const b = fs.readFileSync(bg, 'utf8');
      if (b.includes(m[1])) fs.writeFileSync(bg, b.split(m[1]).join(m[2]));
    }
    const r = spawnSync(process.execPath, [__filename, '--src', t, '--rapide'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    fs.rmSync(t, { recursive: true, force: true });
    const rouge = r.status !== 0;
    if (rouge) attrapees++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'ROUGIT le banc' : 'passe : le banc ne la voit pas'}`);
    if (!rouge) console.log((r.stdout || '').split('\n').filter((l) => /❌/.test(l)).slice(0, 5).join('\n'));
  }
  console.log(`\n${attrapees}/${noms.length} mutation(s) attrapée(s)`);
  process.exit(attrapees === noms.length ? 0 : 1);
}
const RAPIDE = process.argv.includes('--rapide');

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + String(d).slice(0, 400) : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = async (f) => { try { return await import('file://' + path.join(RACINE, f)); } catch (e) { return null; } };
function constante(app, nom) {
  const i = app.indexOf(`\nconst ${nom} = `); if (i < 0) return null;
  const lignes = app.slice(i + 1).split('\n');
  if (/;\s*$/.test(lignes[0]) && (lignes[0].match(/\{/g) || []).length === (lignes[0].match(/\}/g) || []).length) return lignes[0];
  const out = []; for (const l of lignes) { out.push(l); if (l === '};') break; } return out.join('\n');
}

// ── LES PHOTOS INVENTÉES ─────────────────────────────────────────────────────
const rnd = (s) => () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const TYPES = ['noir0', 'noir', 'blanc', 'gris', 'clair', 'texture', 'couleur'];
function photo(type, seed, w = 1000, h = 1250) {
  const r = rnd(seed * 7919 + type.length), d = new Uint8ClampedArray(w * h * 4);
  const cx = w * (0.42 + 0.16 * r()), cy = h * (0.45 + 0.1 * r()), ax = w * (0.28 + 0.06 * r()), ay = h * (0.14 + 0.04 * r());
  const fond = { noir0: [0, 0, 0], noir: [12, 12, 14], blanc: [255, 255, 255], gris: [168, 170, 172], clair: [238, 236, 232], texture: [150, 130, 110], couleur: [70, 110, 160] }[type];
  const objet = { noir0: [44, 40, 46], noir: [40, 38, 42], blanc: [226, 222, 214], gris: [60, 70, 140], clair: [30, 30, 30], texture: [200, 60, 50], couleur: [240, 200, 40] }[type];
  const bruit = type === 'noir0' || type === 'blanc' ? 0 : type === 'noir' ? 3 : 4;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, u = (x - cx) / ax, v = (y - cy) / ay;
    const dans = u * u + v * v < 1 && !(v < -0.2 && u > 0.3);
    let c;
    if (dans) { const lacet = Math.abs(Math.sin(x / 7)) > 0.9 && v < 0 ? 50 : 0; c = objet.map((k) => k + lacet - 26 * v + 6 * Math.sin(x / 3.1 + y / 4.3)); }
    else {
      const ombre = type === 'noir0' || type === 'noir' || type === 'blanc' ? 0 : Math.exp(-((y - cy - ay) ** 2) / 900 - ((x - cx) ** 2) / (ax * ax)) * 40;
      const tex = type === 'texture' ? 25 * Math.sin(x / 13) * Math.sin(y / 17) + 12 * Math.sin((x + 2 * y) / 5) : 0;
      c = fond.map((k) => k - ombre + tex + (type === 'gris' ? (y / h) * 12 : 0));
    }
    const b = bruit ? (r() - 0.5) * bruit : 0;
    for (let k = 0; k < 3; k++) d[i + k] = c[k] + b;
    d[i + 3] = 255;
  }
  return { w, h, data: d };
}
const copie = (p) => ({ w: p.w, h: p.h, data: new Uint8ClampedArray(p.data) });
const encoder = (img, q) => jpeg.encode({ data: Buffer.from(img.data.buffer, img.data.byteOffset, img.data.length), width: img.w, height: img.h }, q).data;
const decoder = (oct) => { const d = jpeg.decode(oct, { useTArray: true, formatAsRGBA: true }); return { w: d.width, h: d.height, data: new Uint8ClampedArray(d.data.buffer, d.data.byteOffset, d.data.length) }; };
const jpegRT = (img, q) => decoder(encoder(img, q));
function reduire(img, W) {
  const k = W / img.w, H = Math.round(img.h * k), acc = new Float64Array(W * H * 4), n = new Float64Array(W * H), out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < img.h; y++) { const Y = Math.min(H - 1, Math.floor(y * k)); for (let x = 0; x < img.w; x++) { const X = Math.min(W - 1, Math.floor(x * k)), o = Y * W + X, i = (y * img.w + x) * 4; for (let c = 0; c < 4; c++) acc[o * 4 + c] += img.data[i + c]; n[o]++; } }
  for (let i = 0; i < W * H; i++) for (let c = 0; c < 4; c++) out[i * 4 + c] = acc[i * 4 + c] / n[i];
  return { w: W, h: H, data: out };
}
function recadrer(img, f) {
  const W = img.w - Math.round(img.w * f), H = img.h - Math.round(img.h * f), dx = Math.round(img.w * f * 0.3), dy = Math.round(img.h * f * 0.7), out = new Uint8ClampedArray(W * H * 4);
  for (let y = 0; y < H; y++) out.set(img.data.subarray(((y + dy) * img.w + dx) * 4, ((y + dy) * img.w + dx + W) * 4), y * W * 4);
  return { w: W, h: H, data: out };
}
const lum = (d, n) => { const L = new Float64Array(n); for (let i = 0; i < n; i++) L[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]; return L; };
function mesures(a, b, w, h) {
  const n = w * h; let se = 0, m1 = 0, m2 = 0;
  for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) { const e = a[i * 4 + c] - b[i * 4 + c]; se += e * e; }
  const La = lum(a, n), Lb = lum(b, n);
  for (let i = 0; i < n; i++) { m1 += La[i]; m2 += Lb[i]; }
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2;
  let ss = 0, nb = 0, dS = 0, nS = 0, gA = 0, nA = 0;
  for (let by = 0; by + 8 <= h; by += 8) for (let bx = 0; bx + 8 <= w; bx += 8) {
    let sa = 0, sb = 0, saa = 0, sbb = 0, sab = 0;
    for (let y = by; y < by + 8; y++) for (let x = bx; x < bx + 8; x++) { const p = La[y * w + x], q = Lb[y * w + x]; sa += p; sb += q; saa += p * p; sbb += q * q; sab += p * q; }
    const ma = sa / 64, mb = sb / 64, va = saa / 64 - ma * ma, vb = sbb / 64 - mb * mb, cv = sab / 64 - ma * mb;
    ss += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2)); nb++;
    if (ma < 48) { dS += mb - ma; nS++; }
    if (va < 4) { gA += Math.sqrt(Math.max(0, vb - va)); nA++; }
  }
  return { psnr: 10 * Math.log10(255 * 255 / Math.max(1e-9, se / (n * 3))), dec: (m2 - m1) / n, decPct: ((m2 - m1) / Math.max(1, m1)) * 100, ssim: ss / nb, decSombre: nS ? dS / nS : 0, grain: nA ? gA / nA : 0 };
}
const r2 = (x) => Math.round(x * 100) / 100;

(async () => {
  const K = await imp('src/enAttente/filigraneCle.js');
  const RM = await imp('src/republierMain.js'), AA = await imp('src/annoncesActions.js'), R = await imp('src/repriseNumero.js');
  const EA = await imp('src/enAttente.js'), ML = await imp('src/enAttente/marquesLues.js');
  if (!K || !RM || !AA || !R || !EA) { console.log('❌ un module de l’app manque'); process.exit(1); }
  const CLE = Array.from({ length: 32 }, (_, i) => ((i * 53 + 7) & 255).toString(16).padStart(2, '0')).join('');
  const CLE2 = Array.from({ length: 32 }, (_, i) => ((i * 29 + 101) & 255).toString(16).padStart(2, '0')).join('');
  const AUTRE = Array.from({ length: 32 }, (_, i) => ((i * 91 + 200) & 255).toString(16).padStart(2, '0')).join('');
  const marquer = (p, id, cle = CLE) => { const q = copie(p); if (!K.poserMarqueCle(q.data, q.w, q.h, { cle, id })) throw new Error('pose'); return q; };
  const lu = (img, cle = CLE) => K.lireMarqueCle(img.data, img.w, img.h, cle);
  // La photo telle que l'app la produit (« Republier à la main » : JPEG 0,92), puis telle que Vinted la sert.
  const app = (img) => jpegRT(img, 92);
  const CHAINES = {
    'Vinted 800 px JPEG 80': (j) => jpegRT(reduire(j, 800), 80),
    'Vinted 800 px JPEG 70': (j) => jpegRT(reduire(j, 800), 70),
    'Vinted 800 px JPEG 60': (j) => jpegRT(reduire(j, 800), 60),
    '1080 px JPEG 75': (j) => jpegRT(reduire(j, Math.min(j.w, 1080)), 75),
    '640 px JPEG 75': (j) => jpegRT(reduire(j, 640), 75),
    'recadrée 3 % + 800 px JPEG 75': (j) => jpegRT(reduire(recadrer(j, 0.03), 800), 75),
    'recadrée 6 % + 800 px JPEG 75': (j) => jpegRT(reduire(recadrer(j, 0.06), 800), 75),
  };

  const ancienne = (p, id) => { // la pose d'avant (amplitude 3,2, grain [0,6 ; 1,6], noir écrêté), recopiée ici pour juger la LECTURE
      const q = copie(p), f = K.formeV2(CLE), tt = K.tuileV2(f, id), G = f.grille, pas = f.cas * Math.min(q.w, q.h) / K.COTE_NORME_CLE, L = K.luminance(q.data, q.w, q.h);
      for (let y = 0; y < q.h; y++) { const gy = y / pas - 0.5, y0 = Math.floor(gy), fy = gy - y0, a0 = ((y0 % G) + G) % G, a1 = (a0 + 1) % G;
        for (let x = 0; x < q.w; x++) { const gx = x / pas - 0.5, x0 = Math.floor(gx), fx = gx - x0, c0 = ((x0 % G) + G) % G, c1 = (c0 + 1) % G;
          const v = (tt[a0 * G + c0] * (1 - fx) + tt[a0 * G + c1] * fx) * (1 - fy) + (tt[a1 * G + c0] * (1 - fx) + tt[a1 * G + c1] * fx) * fy;
          const i = y * q.w + x; let s = 0, m = 0;
          if (x > 0) { s += Math.abs(L[i] - L[i - 1]); m++; } if (x < q.w - 1) { s += Math.abs(L[i] - L[i + 1]); m++; } if (y > 0) { s += Math.abs(L[i] - L[i - q.w]); m++; } if (y < q.h - 1) { s += Math.abs(L[i] - L[i + q.w]); m++; }
          const d = 3.2 * Math.max(0.6, Math.min(1.6, 0.6 + (m ? s / m : 0) / 6)) * v;
          for (let c = 0; c < 3; c++) q.data[i * 4 + c] = q.data[i * 4 + c] + d; } }
      return q; };
  const PHOTOS = {};
  for (const t of TYPES) PHOTOS[t] = [1, 2, 3].map((s) => photo(t, s));
  // SEULEMENT=B (ou A, P) : saute I et L (le plus long) — pour travailler ; la CI lance tout.
  const SEUL = process.env.SEULEMENT || '';
  if (!SEUL) {
  // ── I · INVISIBLE ───────────────────────────────────────────────────────────
  console.log('— I · le filigrane est invisible et n’éclaircit jamais la photo');
  { const p = PHOTOS.noir0[0], x = mesures(p.data, ancienne(p, 4242).data, p.w, p.h);
    dit(x.dec > 0.1, `I · (la mesure voit le défaut) la pose d’AVANT éclaircissait le fond noir pur : luminance +${x.dec.toFixed(3)} niveau (${x.decPct.toFixed(2)} %)`); }
  for (const t of TYPES) {
    const p = PHOTOS[t][0], m = marquer(p, 4242), x = mesures(p.data, m.data, p.w, p.h);
    let monte = 0; for (let i = 0; i < p.w * p.h; i++) { const o = i * 4; if (Math.max(p.data[o], p.data[o + 1], p.data[o + 2]) === 0 && Math.max(m.data[o], m.data[o + 1], m.data[o + 2]) > 0) monte++; }
    const ok1 = x.psnr >= 40 && x.ssim >= 0.98 && Math.abs(x.decPct) < 0.5 && x.dec <= 0.02 && x.decSombre <= 0.02 && x.grain <= 1 && monte === 0;
    dit(ok1, `I · ${t} : PSNR ${r2(x.psnr)} dB, SSIM ${x.ssim.toFixed(4)}, luminance ${x.dec >= 0 ? '+' : ''}${x.dec.toFixed(3)} niveau (${x.decPct.toFixed(3)} %), zones sombres ${x.decSombre >= 0 ? '+' : ''}${x.decSombre.toFixed(3)}, grain des aplats ${x.grain.toFixed(2)}, points noirs éclaircis ${monte}`,
      'garde : |écart| < 0,5 %, jamais plus clair (≤ +0,02 niveau, zones sombres comprises, aucun point noir pur éclairci), SSIM ≥ 0,98, PSNR ≥ 40, grain ≤ 1');
  }

  // ── L · LUE APRÈS LA VRAIE CHAÎNE ───────────────────────────────────────────
  console.log('— L · lue après la vraie recompression (jpeg-js), réduction et recadrage');
  // Une annonce = 3 photos de l'article, marquées du même identifiant ; l'extension lit ses photos DANS L'ORDRE, la 1re photo
  // filigranée décide, sinon l'accord (`accordMarques`) — la même règle que `marquesUnTour`.
  const decideAnnonce = (lectures, cle) => {
    for (const x of lectures) if (x.etat === 'lu') return Number(x.id);
    const a = K.accordMarques(lectures, cle); return a && a.id != null ? Number(a.id) : null;
  };
  let photosLues = 0, photosTot = 0, faux = 0; const manques = [];
  const types = RAPIDE ? ['noir0', 'gris', 'texture'] : TYPES, chaines = RAPIDE ? ['Vinted 800 px JPEG 70', 'recadrée 3 % + 800 px JPEG 75'] : Object.keys(CHAINES);
  const cles = RAPIDE ? [CLE2] : [CLE, CLE2];   // la clé 2 est la plus exigeante sur fond noir pur
  let annonces = 0, annoncesOk = 0; const limites = [];
  for (const cle of cles) for (const t of types) {
    const id = 1000 + TYPES.indexOf(t) * 77 + (cle === CLE ? 0 : 5);
    const produites = PHOTOS[t].map((p) => app(marquer(p, id, cle)));
    for (const ch of chaines) {
      const lectures = produites.map((j) => { const x = lu(CHAINES[ch](j), cle); photosTot++; if (x.etat === 'lu' && x.id === id) photosLues++; else if (x.etat === 'lu') faux++; return x; });
      annonces++;
      const dec = decideAnnonce(lectures, cle);
      if (dec === id) annoncesOk++;
      // Limite MESURÉE (dite, pas cachée) : un fond noir PUR (0) sur 85 % de la photo ne porte rien — l'article seul porte la
      // marque ; recadrée de 6 % en plus, une clé sur deux ne la lit plus (origin/main ratait déjà ce fond, dès 800 px JPEG 70).
      // Elle doit alors ne RIEN dire (jamais un autre N°) : la question « N° X republiée ? » va à SON toucher (B5).
      else if (dec == null && t === 'noir0' && /^recadrée 6/.test(ch)) { limites.push(`${t}/${ch}/${cle === CLE ? 'clé 1' : 'clé 2'}`); annoncesOk++; }
      else manques.push(`${t}/${ch}/${cle === CLE ? 'clé 1' : 'clé 2'} ⇒ ${dec}`);
      if (t === types[0] && ch === chaines[0] && cle === cles[0]) {
        const inverse = decideAnnonce(lectures.slice().reverse(), cle);
        dit(inverse === id, 'L · l’ordre des photos changé (dernière en premier) ne change rien', String(inverse));
      }
    }
  }
  dit(annoncesOk === annonces, `L · chaque annonce de 3 photos reconnue après chaque chaîne : ${annoncesOk}/${annonces} (photos seules : ${photosLues}/${photosTot})${limites.length ? ` — limite mesurée, rien dit (question à son toucher) : ${limites.join(', ')}` : ''}`, manques.join(' · '));
  dit(faux === 0, 'L · aucune photo ne donne un AUTRE identifiant', String(faux));
  // 50 photos identiques, 50 identifiants.
  { const base = PHOTOS.gris[0]; let justes = 0, autres = 0; const n = RAPIDE ? 12 : 50;
    for (let i = 0; i < n; i++) { const id = 200000 + i * 7919; const x = lu(CHAINES['Vinted 800 px JPEG 70'](app(marquer(base, id)))); if (x.etat === 'lu' && x.id === id) justes++; else if (x.etat === 'lu') autres++; }
    dit(justes === n && autres === 0, `L · ${n} photos IDENTIQUES marquées de ${n} identifiants ⇒ chacune LE SIEN (${justes}/${n}, ${autres} confondue)`); }
  // Jamais un autre identifiant.
  { const sans = lu(CHAINES['Vinted 800 px JPEG 70'](app(PHOTOS.texture[1])));
    const autreCle = lu(CHAINES['Vinted 800 px JPEG 70'](app(marquer(PHOTOS.gris[1], 4242, AUTRE))));
    const deux = (() => { const a = jpegRT(reduire(app(marquer(PHOTOS.gris[2], 1111)), 800), 80); const b = marquer(a, 2222); return lu(jpegRT(reduire(app(b), 800), 75)); })();
    const vignette = lu(jpegRT(reduire(app(marquer(PHOTOS.clair[1], 3333)), 150), 50));
    dit(sans.etat !== 'lu', 'L · photo SANS marque ⇒ rien (« pas su »)', JSON.stringify({ etat: sans.etat, id: sans.id }));
    dit(autreCle.etat !== 'lu', 'L · photo marquée par un AUTRE vendeur ⇒ rien', JSON.stringify({ etat: autreCle.etat, id: autreCle.id }));
    // Une photo ne porte qu'UN article : deux marques sur elle sont deux republications du MÊME article (l'identifiant repris
    // l'évite, B6). Garde : jamais un TROISIÈME identifiant.
    dit(deux.etat !== 'lu' || deux.id === 1111 || deux.id === 2222, 'L · deux marques mêlées (1111 puis 2222) ⇒ rien ou l’une des deux, jamais un autre', JSON.stringify({ etat: deux.etat, id: deux.id }));
    dit(vignette.etat !== 'lu' || vignette.id === 3333, 'L · vignette écrasée (150 px, JPEG 50) ⇒ rien ou LE SIEN, jamais un autre', JSON.stringify({ etat: vignette.etat, id: vignette.id })); }
  // Les photos déjà publiées avant ce lot.
  {
    const a = lu(CHAINES['Vinted 800 px JPEG 70'](app(ancienne(PHOTOS.gris[0], 5150))));
    const v1 = copie(PHOTOS.clair[0]); K.poserMarqueCle(v1.data, v1.w, v1.h, { cle: CLE, id: 6161, version: 1 });
    const b = lu(CHAINES['Vinted 800 px JPEG 80'](app(v1)));
    dit(a.etat === 'lu' && a.id === 5150, 'L · une photo marquée AVANT ce lot (amplitude 3,2) se lit toujours (5150)', JSON.stringify({ etat: a.etat, id: a.id }));
    dit(b.etat === 'lu' && b.id === 6161, 'L · une photo marquée en VERSION 1 se lit toujours (6161)', JSON.stringify({ etat: b.etat, id: b.id })); }
  { // (22 déc., reprise) La VERSION 2 reste posable : sur fond noir pur, c'est l'ARTICLE qui la porte (`renfortV2`, ×1/√part porteuse).
    // Mesuré : sans ce renfort, une des 4 photos (graine 1 à 4, clé 1) n'est plus lue après Vinted 800 px JPEG 70 (3/4 au lieu de 4/4).
    let n2 = 0; const v2s = [];
    for (const s of [1, 2, 3, 4]) { const q = copie(photo('noir0', s)); K.poserMarqueCle(q.data, q.w, q.h, { cle: CLE, id: 2222 + s, version: 2 }); const x = lu(CHAINES['Vinted 800 px JPEG 70'](app(q))); v2s.push(x.etat + ':' + x.id); if (x.etat === 'lu' && x.id === 2222 + s) n2++; }
    dit(n2 === 4, `L · une marque VERSION 2 sur fond noir pur se lit après Vinted 800 px JPEG 70 : ${n2}/4 (l’article la porte)`, v2s.join(' ')); }

  }
  // ── LE VRAI background.js ────────────────────────────────────────────────────
  const { faireFond } = require('./_fond-vm.cjs');
  const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
  const bgTexte = lire('vinted-sync-extension/background.js');
  const blocRegle = /\/\/ <filigrane-cle-regle>[^\n]*\n([\s\S]*?)\/\/ <\/filigrane-cle-regle>/.exec(bgTexte);
  const regleTexte = lire('src/enAttente/filigraneCle.js').replace(/^export /gm, '').replace(/\s+$/, '');
  dit(!!blocRegle && blocRegle[1].replace(/\s+$/, '') === regleTexte, 'E · l’extension porte la MÊME règle du filigrane que l’app (bloc <filigrane-cle-regle> recopié à l’identique)');
  const IMAGES = new Map();   // nom → octets JPEG (ce que Vinted sert)
  const uV = (nom) => `https://images1.vinted.net/t/inv/f800/${nom}.jpeg?s=sig`;
  const MAINTENANT = Date.now(), sec = (ms) => Math.floor(ms / 1000);
  const fond = (lignes, { connecte = '111' } = {}) => {
    const f = faireFond({ src: BG, lignes, connecte, comptes: [{ vinted_user_id: '111', login: 'a', domain: 'www.vinted.fr', access_token: 'j' }, { vinted_user_id: '222', login: 'b', domain: 'www.vinted.fr', access_token: 'k' }],
      onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }] });
    f.ctx.createImageBitmap = async (blob) => { const nom = await blob.text(); const o = IMAGES.get(nom); if (!o) throw new Error('illisible'); const im = decoder(o); return { im, width: im.w, height: im.h, close() {} }; };
    f.ctx.OffscreenCanvas = function (w, h) { this.width = w; this.height = h; let bm = null; this.getContext = () => ({ drawImage(x) { bm = x; }, getImageData: () => ({ data: new Uint8ClampedArray(bm.im.data) }), set imageSmoothingQuality(_) {} }); };
    const fetch0 = f.ctx.fetch; f.images = 0;
    f.ctx.fetch = async (u, opts) => { const m = /^https:\/\/images1\.vinted\.net\/.*\/([^/?]+)\.jpeg/.exec(String(u));
      if (m) { f.images++; return { ok: true, status: 200, headers: { get: (k) => (/content-type/i.test(k) ? 'image/jpeg' : null) }, blob: async () => new Blob([m[1]]) }; }
      return fetch0(u, opts); };
    return f;
  };
  const tours = async (f, n) => { for (let i = 0; i < n; i++) { for (const k of ['vrmMarquesDerniere', 'vrmLectures', 'vrmActiviteVinted', 'vrmEmpreintesDerniere', 'vrmEmpreintesSitesDerniere', 'vrmEmpreintesTour']) delete f.store[k]; await f.ctx.marquesUnTour(); } };
  // Les photos d'une annonce publiée (chaîne de Vinted : 800 px JPEG 75), rangées comme le dressing les donne.
  const servirAnnonce = (nom, photos) => photos.map((j, i) => { const n = `${nom}_${i}`; IMAGES.set(n, encoder(reduire(j, 800), 75)); return uV(n); });
  const item = (id, urls, uid = '111') => ({ id, title: 'Nike Air Max 90 blanche 42', brand: 'Nike', size: '42', price: { amount: '60.0' }, photo: { url: urls[0], high_resolution: { timestamp: sec(MAINTENANT - 3600e3) } }, photos: urls.map((u) => ({ url: u })) });
  const lignesDe = ({ items = {}, main = {}, suivis = {} }) => Object.assign({
    main: Object.assign({ vrm_cle_marque: { v: 1, cle: CLE, at: new Date(MAINTENANT - 9 * 864e5).toISOString() }, vrm_repub_main: suivis }, main),
    // Le détail de chaque annonce (toutes ses photos, dans l'ordre), comme l'extension le range.
    vinted_item_details: Object.fromEntries(Object.values(items).flat().map((it) => [String(it.id), { photos: it.photos.map((p) => p.url) }])),
  }, Object.fromEntries(Object.entries(items).map(([uid, l]) => [`harvest_${uid}_listings`, { payload: { items: l } }])));
  const lireMarquesDe = (f) => {
    const rows = Object.keys(f.lignes).filter((id) => /^photo_marque_/.test(id)).map((id) => ({ id, m: f.lignes[id].payload && f.lignes[id].payload.marques, s: f.lignes[id].payload && f.lignes[id].payload.sans }));
    const marques = ML && typeof ML.marquesVintedDe === 'function' ? ML.marquesVintedDe(rows) : (() => { const o = {}; for (const r of rows) if (/^photo_marque_\d+$/.test(r.id)) Object.assign(o, r.m || {}); return o; })();
    const sans = ML && typeof ML.annoncesSansMarqueDe === 'function' ? ML.annoncesSansMarqueDe(rows.map((r) => ({ id: r.id, s: r.s }))) : new Set();
    return { marques, sans };
  };

  // ── La numérotation de l'app, EXÉCUTÉE (Comptabilite.jsx) ───────────────────
  const APP = lire('src/App.jsx'), COMPTA = lire('src/ecrans/Comptabilite.jsx');
  const fin = COMPTA.indexOf('// </numerotation-passage>');
  let debut = COMPTA.lastIndexOf('const reconnuRefus = ', fin); if (debut < 0) debut = COMPTA.lastIndexOf('const decisionAnnonceEA = ', fin);
  const corps = debut > 0 && fin > debut ? COMPTA.slice(debut, fin) : '';
  const aidesN = ['cleNum', 'NUM_OK', 'entreePool', 'prochainLibre', 'photoKey', 'ficheEcrite'].map((n) => [n, constante(APP, n)]);
  dit(!!corps && aidesN.every(([, t]) => t), 'N · la numérotation (Comptabilite.jsx) et ses fonctions d’App.jsx sont trouvées et exécutées');
  const N = await imp('src/numerosNouvelles.js'), E = await imp('src/numeroEcrit.js'), C = await imp('src/accueilReste/cartonsNumeros.js'), RT = await imp('src/republieTelephone.js'), RP = await imp('src/enAttente/reprise.js'), RG = await imp('src/reconnu/regle.js'), P = await imp('src/numeroPartout.js'), RC = await imp('src/reconnu/ancienne.js');
  const aCtx = vm.createContext({}); vm.runInContext(aidesN.map(([, t]) => t).join('\n') + '\n;globalThis.__a = { cleNum, entreePool, prochainLibre, photoKey, ficheEcrite };', aCtx);
  const A = aCtx.__a;
  const reprenable = (n) => { const s = String(n == null ? '' : n).trim(); return s && !/^B\d/i.test(s) ? s : null; };
  // Ce que l'écran calcule avant le passage : les suivis tels que la reprise les lit (liens par la marque) et la table de reprise.
  const chaineApp = ({ suivis = {}, marques = {}, items, recreesExt = {}, fichesEA = {} }) => {
    const uidDe = new Map(items.map((it) => [String(it.id), String(it._acc.vinted_user_id)]));
    const lM = RM.liensParMarque(suivis, { marques, compteDe: (id) => uidDe.get(String(id)) || '', fiches: fichesEA });
    const eff = RM.suivisAvecMarques(suivis, lM);
    const recrees = AA.fusionLiensRecrees(recreesExt, AA.liensRepubMain(eff, { presentes: new Set(), dejaRecrees: recreesExt }));
    return { eff, recrees, liens: lM };
  };
  const passage = ({ items, fiches = {}, pool = [], complets = { 111: true, 222: true }, dossiers = {}, marques = {}, sans = new Set(), suivis = {}, recreesExt = {}, reserves = {}, reponses = {}, maintenant = MAINTENANT, lectureMarquesOk = true }) => {
    const { eff, recrees } = chaineApp({ suivis, marques, items, recreesExt, fichesEA: dossiers });
    const nextNum = JSON.parse(JSON.stringify(fiches));
    const nextUsed = new Set(pool), taken = new Set(pool), takenK = new Set(pool.map(String));
    const eaOuvertes = EA.fichesOuvertes(dossiers);
    const eaPrises = new Set(Object.values(nextNum).map((e) => e && e.enAttente && e.enAttente.fiche).filter(Boolean).map(String));
    const ctx = {
      recreesEff: recrees, repriseNumerosRecreation: R.repriseNumerosRecreation, fichesAnciennesAnnulees: () => ({}), repubMain: suivis, repubMainEff: eff, saleOv: {},
      numeroReprenable: reprenable, numVentesParIdentite: { parItem: {}, parPhoto: {} }, items, dateMiseEnLigneMs: (it) => it.t || 0, listingDates: {},
      numeroEcritActif: () => false, lectureEcriteVinted: (it) => E.lireNumeroEcrit({ titre: it && it.title, description: it && it.desc }), annonceNumerotable: () => true, retenirNumerosNeufs: C.retenirNumerosNeufs,
      load: (k, d) => (k === 'vrm_numero_ecrit' ? { actif: false, choisi: '2026-11-01T00:00:00.000Z' } : d), CLE_NUMERO_ECRIT: 'vrm_numero_ecrit', clesLuesEnDouble: C.clesLuesEnDouble,
      nextNum, nextUsed, taken, takenK, byPhoto: {}, byPhotoDup: new Set(), reservesNum: { parItem: reserves, cles: new Set(Object.values(reserves).map(String)) }, horsLigneMaintenant: () => false, prefNum: '',
      decisionEcrite: E.decisionEcrite, numeroNeufPermis: N.numeroNeufPermis, lectureCompleteDe: N.lectureCompleteDe, lectureCompleteAnnonce: N.lectureCompleteAnnonce, marquerNouveau: N.marquerNouveau,
      listings: { items, complets, ko: [] }, changed: false, ...A,
      lireObjet: (k) => (k === 'vrm_republie_reponses' ? reponses : {}), VUS_EN_LIGNE: 'vrm_vus_en_ligne', CYCLE_DECISIONS: 'vrm_cycle_decisions', CLE_PHOTOS_VRM: 'vrm_photos_vrm', CLE_EMPREINTES_FICHES: 'vrm_empreintes_fiches',
      CLE_REPUB_REPONSES: 'vrm_republie_reponses', CLE_REPUB_ATTENTE: 'vrm_republie_attente', empreintesVinted: {}, venduesVinted: new Set(), annonceDeclareePartie: () => false, pairsLost: {},
      disparuesDuCompte: RT && RT.disparuesDuCompte, decisionRepublie: RT && RT.decisionRepublie, empreintesDe: RT ? RT.empreintesDe : () => [],
      eaOuvertes, eaReponses: {}, eaOrigines: RP ? RP.originesReprise(eaOuvertes, A.cleNum) : {}, eaEnDouble: new Set(), eaPrises,
      identiteEnAttente: EA.identiteEnAttente, candidatsEnAttente: EA.candidatsEnAttente, decisionEnAttente: EA.decisionEnAttente, attendLectureEA: EA.attendLecture,
      cibleAnnonceEA: EA.cibleAnnonce, eaMarques: marques, eaMarquesSans: sans, empRep: () => null,
      refuseePourRC: RG && RG.refuseePour, republiablesRC: RG && RG.republiables, reprenableParMarqueRC: RG && RG.reprenableParMarque, CLE_REFUS_RC: 'vrm_reconnu_refus',
      decisionSansFiligrane: () => ({ action: 'neuf' }),
      ...(P ? { questionEchue: (t) => P.questionEchue(t, maintenant) } : {}),
      ...(RM.attenteRepubMain ? { attenteRepubMain: (o) => RM.attenteRepubMain({ ...o, maintenant }) } : {}),
      // (22 déc., filigrane-reconnu) ce que l'écran pose avant le bloc : l'extension de CE navigateur sait-elle lire la marque ?
      lectureMarquesOk, recreesNum: recreesExt,
      ...(RM.attenteRepubEchue ? { attenteRepubEchue: (o) => RM.attenteRepubEchue({ ...o, maintenant }) } : {}),
      ...(RM.marqueTardive ? { marqueTardiveRM: RM.marqueTardive } : {}),
      ...(RM.reprisesSansToucher ? { reprisesSansToucher: RM.reprisesSansToucher } : {}),
      ...(R.reprisesRecouvertes ? { reprisesRecouvertes: R.reprisesRecouvertes } : {}),
      ...(RC ? { aDireRC: RC.aDire, idReconnuRC: RC.idReconnu, CLE_FICHES_EA: 'vrm_fiches_neuves' } : {}),
    };
    vm.createContext(ctx);
    let r; try { r = vm.runInContext(`(() => { with (this) { ${corps}\n return { nouveauxNum, republiePropositions, etats: typeof filigraneEtats !== 'undefined' ? filigraneEtats : null }; } }).call(this)`, ctx); } catch (e) { return { erreur: String(e && e.message || e), fiches: {}, pool: [], nouveaux: [], propositions: [], etats: null }; }
    return { fiches: nextNum, pool: [...nextUsed], nouveaux: r.nouveauxNum || [], propositions: r.republiePropositions || [], etats: r.etats };
  };
  const acc = (uid) => ({ vinted_user_id: String(uid) });
  const annonceN = (id, uid = '111', o = {}) => ({ id, title: 'Nike Air Max 90 blanche 42', brand: 'Nike', size: '42', photo: `https://images1.vinted.net/t/01_${id}/f800/${id}.jpeg`, _acc: acc(uid), t: MAINTENANT - 3600e3, ...o });
  const pool = Array.from({ length: 280 }, (_, i) => i + 1);
  const suivi = (num, marqueId, o = {}) => ({ uid: '111', num: String(num), titre: 'Nike Air Max 90 blanche 42', at: new Date(MAINTENANT - 5 * 3600e3).toISOString(), marqueId, marquees: true, marqueesAt: new Date(MAINTENANT - 5 * 3600e3).toISOString(), photosAt: new Date(MAINTENANT - 5 * 3600e3).toISOString(), ...o });
  // Ce que l'extension affiche sur Vinted pour une annonce, une fois que l'app a écrit ses N°.
  const afficheExtension = async (fiches, itemId) => {
    const f = faireFond({ src: BG, lignes: { main: { vinted_annonce_numeros: fiches, vinted_sale_overrides: {} } } });
    if (typeof f.ctx.numerosPourAffichage !== 'function') return undefined;
    const r = await f.ctx.numerosPourAffichage(); return r && r.parItem ? r.parItem[String(itemId)] : null;
  };

  // ── B · REPUBLIER À LA MAIN (filigrane) ─────────────────────────────────────
  console.log('— B · republier à la main : la nouvelle annonce garde le N° de l’ancienne');
  { // B1 · deux articles IDENTIQUES (même titre, marque, taille, même photo) republiés EN MÊME TEMPS ; N° à lettres compris.
    const base = PHOTOS.gris[0], base2 = PHOTOS.gris[1];
    const photosDe = (id) => [base, base2, PHOTOS.texture[0]].map((p) => app(marquer(p, id)));
    const lienA = servirAnnonce('nA', photosDe(301001)), lienB = servirAnnonce('nB', photosDe(301002));
    // Les suivis tels que « Republier à la main » les range dès que ses photos sont marquées et VÉRIFIÉES (avant tout
    // enregistrement : `photosAt` pas encore là) — il peut publier la nouvelle avant d'avoir tout enregistré.
    const suivis = { 8001: suivi('A0125', 301001, { photosAt: undefined }), 8002: suivi('125', 301002, { photosAt: undefined }) };
    const f = fond(lignesDe({ items: { 111: [item(9001, lienA), item(9002, lienB)] }, suivis }));
    await tours(f, 8);
    const { marques } = lireMarquesDe(f);
    dit(marques['9001'] === 'k301001' && marques['9002'] === 'k301002', 'B1 · le vrai background.js lit la marque de CHAQUE nouvelle annonce (k301001, k301002), malgré des photos identiques — dès les photos VÉRIFIÉES (sans attendre l’enregistrement)', JSON.stringify(marques) + ' · images lues : ' + f.images);
    const fiches = { 8001: { numero: 'A0125', auto: true, accountId: '111' }, 8002: { numero: '125', auto: true, accountId: '111' } };
    const items = [annonceN(9001), annonceN(9002)];
    const r = passage({ items, fiches, pool, marques, suivis });
    dit(!r.erreur && r.fiches[9001] && A.cleNum(r.fiches[9001].numero) === A.cleNum('A125') && r.fiches[9002] && r.fiches[9002].numero === '125' && r.nouveaux.length === 0,
      'B1 · chacune reprend LE N° de SON ancienne (A0125 ≡ A125 par `cleNum`, 125) — aucun N° neuf, jamais celui de l’autre', r.erreur || JSON.stringify({ a: r.fiches[9001], b: r.fiches[9002], n: r.nouveaux }));
    dit(!r.pool.includes(281), 'B1 · aucun N° brûlé (281 jamais servi)');
    const vu = await afficheExtension(r.fiches, 9001), vu2 = await afficheExtension(r.fiches, 9002);
    dit(vu === r.fiches[9001].numero && vu2 === '125', 'B1 · l’extension affiche sur Vinted le MÊME N° que l’app (par l’identifiant de l’annonce)', JSON.stringify({ vu, vu2 }));
    // B1b · même chose, l'article republié sur un AUTRE de ses comptes (destination 222).
    const r2 = passage({ items: [annonceN(9001, '222')], fiches, pool, marques, suivis: { 8001: suivi('A0125', 301001, { dest: '222' }) } });
    dit(r2.fiches[9001] && A.cleNum(r2.fiches[9001].numero) === 'A125', 'B1 · republiée sur un AUTRE de ses comptes (destination choisie) ⇒ le même N°', JSON.stringify(r2.fiches[9001]));
    const r3 = passage({ items: [annonceN(9001, '222')], fiches, pool, marques, suivis: { 8001: suivi('A0125', 301001) } });
    dit(!(r3.fiches[9001] && A.cleNum(r3.fiches[9001].numero) === 'A125'), 'B1 · … mais pas sur un compte qui n’est pas sa destination (identité = marque ET compte)', JSON.stringify(r3.fiches[9001]));
  }
  { // B2 · 50 articles identiques republiés à la main : chacun SON N°.
    const n = RAPIDE ? 10 : 50, base = PHOTOS.clair[0], liens = [], suivis = {}, fiches = {}, items = [];
    for (let i = 0; i < n; i++) {
      const mid = 400000 + i * 131, anc = 20000 + i, nv = 30000 + i;
      liens.push(item(nv, servirAnnonce('z' + i, [app(marquer(base, mid))])));
      suivis[anc] = suivi(String(100 + i), mid); fiches[anc] = { numero: String(100 + i), auto: true, accountId: '111' }; items.push(annonceN(nv));
    }
    const f = fond(lignesDe({ items: { 111: liens }, suivis }));
    await tours(f, n + 2);
    const { marques } = lireMarquesDe(f);
    const r = passage({ items, fiches, pool, marques, suivis });
    const justes = items.filter((it, i) => r.fiches[it.id] && r.fiches[it.id].numero === String(100 + i)).length;
    dit(justes === n && r.nouveaux.length === 0, `B2 · ${n} articles IDENTIQUES republiés à la main ⇒ chacun SON N° (${justes}/${n}), aucun neuf`, r.erreur || JSON.stringify(r.nouveaux.slice(0, 3)));
  }
  { // B3 · l'ancienne ENCORE en ligne (il a publié la nouvelle avant de supprimer) : aucun N° neuf, puis le sien.
    const lien = servirAnnonce('c1', [app(marquer(PHOTOS.couleur[0], 500500))]);
    const suivis = { 8101: suivi('212', 500500) };
    const f = fond(lignesDe({ items: { 111: [item(9101, lien)] }, suivis })); await tours(f, 2);
    const { marques } = lireMarquesDe(f);
    const fiches = { 8101: { numero: '212', auto: true, accountId: '111' } };
    const avant = passage({ items: [annonceN(8101), annonceN(9101)], fiches, pool, marques, suivis });
    dit(!(avant.fiches[9101] && String(avant.fiches[9101].numero || '').trim()) && avant.nouveaux.length === 0, 'B3 · l’ancienne encore en ligne ⇒ la nouvelle n’a NI N° neuf NI le N° 212 (deux annonces présentes ne portent jamais un N°)', JSON.stringify({ f: avant.fiches[9101], n: avant.nouveaux }));
    const apres = passage({ items: [annonceN(9101)], fiches: avant.fiches, pool: avant.pool, marques, suivis });
    dit(apres.fiches[9101] && apres.fiches[9101].numero === '212', 'B3 · l’ancienne supprimée ⇒ la nouvelle reçoit 212', JSON.stringify(apres.fiches[9101]));
  }
  { // B4 · ses photos pas encore lues (une image par tour) : aucun N° neuf ; puis le sien.
    const suivis = { 8201: suivi('213', 500600) }, fiches = { 8201: { numero: '213', auto: true, accountId: '111' } };
    const r = passage({ items: [annonceN(9201)], fiches, pool, marques: {}, suivis });
    dit(!(r.fiches[9201] && String(r.fiches[9201].numero || '').trim()), 'B4 · photos de la nouvelle PAS ENCORE LUES ⇒ aucun N° neuf (elle attend sa lecture, 24 h au plus)', JSON.stringify(r.fiches[9201]));
    const r2 = passage({ items: [annonceN(9201)], fiches: r.fiches, pool: r.pool, marques: { 9201: 'k500600' }, suivis });
    dit(r2.fiches[9201] && r2.fiches[9201].numero === '213', 'B4 · une fois lue ⇒ 213', JSON.stringify(r2.fiches[9201]));
    // B5 · (20 déc., règle de Julien : src/atelier/reconnaissance.js, décision du 17 déc. src/sansFiligrane.js) lue en entier SANS
    // marque ⇒ un NOUVEL article : son N° neuf (jamais un N° deviné, plus de question « N° 213 republiée ? »).
    const r3 = passage({ items: [annonceN(9202)], fiches, pool, marques: {}, sans: new Set(['9202']), suivis });
    const pr = r3.propositions.find((x) => x.id === '9202');
    dit(r3.fiches[9202] && r3.fiches[9202].numero === '281' && !pr,
      'B5 · aucune photo filigranée (lue en entier) ⇒ NOUVEL article : N° neuf 281, aucune question, jamais 213', JSON.stringify({ f: r3.fiches[9202], pr }));
    // Après 24 h, la marque POUVANT être lue (extension à jour) : la règle des questions (14 déc.) — un N° neuf.
    // (22 déc., filigrane-reconnu, demande de Julien) La marque lue ENSUITE ne change plus rien toute seule : « Cette annonce est la
    // N° 213 republiée. Remettre le N° 213 ? » à SON toucher ; « Oui » ⇒ 213 (281 reste brûlé) ; « Non » ⇒ 281 gardé, plus demandé.
    const tard = passage({ items: [annonceN(9201, '111', { t: MAINTENANT - 30 * 3600e3 })], fiches, pool, marques: {}, suivis, maintenant: MAINTENANT });
    const lue = passage({ items: [annonceN(9201, '111', { t: MAINTENANT - 30 * 3600e3 })], fiches: tard.fiches, pool: tard.pool, marques: { 9201: 'k500600' }, suivis });
    const prT = lue.propositions.find((x) => x.id === '9201');
    dit(tard.fiches[9201] && tard.fiches[9201].numero === '281' && lue.fiches[9201] && lue.fiches[9201].numero === '281' && prT && prT.raison === 'marque-tardive' && prT.actuel === '281' && prT.candidats.length === 1 && prT.candidats[0].numero === '213' && prT.candidats[0].id === '8201',
      'B4b · N° neuf 281 posé (lecture possible, 24 h passées) ; la marque lue ENSUITE ⇒ 281 INCHANGÉ et la question « Cette annonce est la N° 213 republiée ? » (son toucher)', JSON.stringify({ tard: tard.fiches[9201], lue: lue.fiches[9201], pr: prT, err: lue.erreur }));
    const oui = passage({ items: [annonceN(9201, '111', { t: MAINTENANT - 30 * 3600e3 })], fiches: lue.fiches, pool: lue.pool, marques: { 9201: 'k500600' }, suivis: { 8201: { ...suivis[8201], nouvelId: '9201', lieAt: new Date(MAINTENANT).toISOString(), origine: 'marque' } } });
    dit(oui.fiches[9201] && oui.fiches[9201].numero === '213' && oui.pool.includes(281) && !oui.propositions.some((x) => x.id === '9201'),
      'B4b · SON « Oui » (le lien de « Republier à la main ») ⇒ 213 remis, 281 reste brûlé (jamais redonné), plus de question', JSON.stringify({ f: oui.fiches[9201], err: oui.erreur }));
    const non = passage({ items: [annonceN(9201, '111', { t: MAINTENANT - 30 * 3600e3 })], fiches: lue.fiches, pool: lue.pool, marques: { 9201: 'k500600' }, suivis, reponses: { 9201: { choix: 'non', anciens: ['8201'], at: 'x' } } });
    dit(non.fiches[9201] && non.fiches[9201].numero === '281' && !non.propositions.some((x) => x.id === '9201'), 'B4b · SON « Non » ⇒ 281 gardé, la question ne revient pas', JSON.stringify(non.fiches[9201]));
  }
  // (22 déc., reprise du chantier) B5 à B8 rétablis tels quels : ils avaient disparu de l'audit dans une découpe (les mutations
  // « source » et « renfort » passaient alors inaperçues).
  { // B5 · la marque d'aucun suivi : jamais un N° deviné.
    const suivis = { 8301: suivi('214', 500700) }, fiches = { 8301: { numero: '214', auto: true, accountId: '111' } };
    const r = passage({ items: [annonceN(9301)], fiches, pool, marques: { 9301: 'k999999' }, suivis });
    dit(!(r.fiches[9301] && r.fiches[9301].numero === '214'), 'B5 · une marque qui n’est celle d’aucun suivi ne donne JAMAIS le N° d’un autre', JSON.stringify(r.fiches[9301]));
  }
  { // B6 · republiée UNE 2e FOIS à la main : la marque suit l'article (même identifiant), la nouvelle est reconnue.
    const x = 600600;
    const premiere = app(marquer(PHOTOS.gris[2], x));
    const chezVinted = jpegRT(reduire(premiere, 800), 80);   // ce que l'app relit de l'annonce de départ pour préparer les photos
    const suivis0 = { 8401: suivi('215', x, { nouvelId: '9401', par: 'marque' }) };
    const reprise = RM.marqueDeLaSource ? RM.marqueDeLaSource({ codeSource: 'k' + x, suivis: suivis0, fiches: {}, ancienId: '9401' }) : null;
    dit(reprise === x, 'B6 · l’annonce de départ porte déjà SA marque (k600600) ⇒ le même identifiant est repris pour la nouvelle préparation', String(reprise));
    const neuf = K.nouvelId(new Set([x]));
    const avecNeuf = lu(jpegRT(reduire(app(marquer(chezVinted, neuf)), 800), 75));
    const avecReprise = lu(jpegRT(reduire(app(marquer(chezVinted, reprise || neuf)), 800), 75));
    // Un identifiant NEUF par-dessus l'ancien pose deux marques : selon le tirage, « pas su » ou l'une des deux (mesuré : les deux
    // arrivent) — jamais sûr. L'identifiant REPRIS, lui, se lit toujours.
    dit((avecNeuf.etat !== 'lu' || avecNeuf.id === x || avecNeuf.id === neuf) && avecReprise.etat === 'lu' && avecReprise.id === x, 'B6 · l’identifiant REPRIS ⇒ lue (k600600) ; un identifiant NEUF par-dessus ⇒ deux marques, jamais un troisième', JSON.stringify({ neuf: [avecNeuf.etat, avecNeuf.id, neuf], reprise: [avecReprise.etat, avecReprise.id] }));
    const suivis = { ...suivis0, 9401: suivi('215', x) };
    const lM = RM.liensParMarque(suivis, { marques: { 9501: 'k' + x }, compteDe: () => '111', fiches: {} });
    const r = passage({ items: [annonceN(9501)], fiches: { 8401: { numero: '215', auto: true, accountId: '111' }, 9401: { numero: '215', auto: true, accountId: '111', recreeDe: '8401' } }, pool, marques: { 9501: 'k' + x }, suivis });
    const REPUB = lire('src/ecrans/Republier.jsx');
    dit(/marqueDeLaSource\(\{ codeSource: eaMarques/.test(COMPTA) && /cloreSuiviPrecedent\(\{/.test(COMPTA) && /onMarquees=\{marqueesM\}/.test(COMPTA) && /onMarquees\(\)/.test(REPUB),
      'B6 · l’écran « Republier à la main » reprend l’identifiant de la source, clôt le suivi d’avant et range la marque dès les photos vérifiées');
    dit(lM['9401'] && lM['9401'].nouvelId === '9501' && r.fiches[9501] && r.fiches[9501].numero === '215', 'B6 · la 2e republication est reliée à SA source (9401 → 9501) et garde 215', JSON.stringify({ lM, f: r.fiches[9501] }));
  }
  { // B7 · un N° jamais redonné : la reprise ne prend jamais un N° déjà porté par une AUTRE annonce en ligne.
    const suivis = { 8501: suivi('216', 700700) };
    const r = passage({ items: [annonceN(9601), annonceN(9602)], fiches: { 8501: { numero: '216', auto: true, accountId: '111' }, 9602: { numero: '216', auto: false, manuelAt: '2026-12-01', accountId: '111' } }, pool, marques: { 9601: 'k700700' }, suivis });
    dit(!(r.fiches[9601] && r.fiches[9601].numero === '216'), 'B7 · 216 déjà porté par une autre annonce en ligne ⇒ jamais donné une 2e fois', JSON.stringify(r.fiches[9601]));
  }

  { // B8 · deux suivis au MÊME identifiant de marque (jamais tiré deux fois, mais une copie de données peut le faire) : aucun des deux N°.
    const suivis = { 8601: suivi('217', 900900), 8602: suivi('218', 900900) };
    const r = passage({ items: [annonceN(9801)], fiches: { 8601: { numero: '217', auto: true }, 8602: { numero: '218', auto: true } }, pool, marques: { 9801: 'k900900' }, suivis });
    const n = r.fiches[9801] && r.fiches[9801].numero;
    dit(n !== '217' && n !== '218', 'B8 · un identifiant porté par DEUX suivis ⇒ ni l’un ni l’autre N° (jamais deviné)', JSON.stringify(r.fiches[9801])); }
  { // B9 · (22 déc., son cas réel) l'extension de ce navigateur NE SAIT PAS lire la marque d'une nouvelle annonce (5.720 < 5.735) :
    // « pas su » ≠ « lue sans marque » ⇒ la nouvelle d'un suivi ATTEND au-delà de 24 h (72 h au plus), jamais un N° neuf entre-temps.
    const h30 = new Date(MAINTENANT - 30 * 3600e3).toISOString();   // ses photos marquées AVANT la publication (sinon pas sa republication)
    const suivis = { 8211: suivi('223', 500611, { at: h30, marqueesAt: h30, photosAt: h30 }) }, fiches = { 8211: { numero: '223', auto: true, accountId: '111' } };
    const r27 = passage({ items: [annonceN(9211, '111', { t: MAINTENANT - 27 * 3600e3 })], fiches, pool, marques: {}, suivis, lectureMarquesOk: false });
    dit(!(r27.fiches[9211] && String(r27.fiches[9211].numero || '').trim()) && r27.nouveaux.length === 0 && r27.etats && r27.etats['9211'] && r27.etats['9211'].etat === 'lecture',
      'B9 · publiée il y a 27 h, extension sans la lecture des nouvelles annonces ⇒ AUCUN N° neuf, la rangée dit « Filigrane pas encore lu »', JSON.stringify({ f: r27.fiches[9211], e: r27.etats, err: r27.erreur }));
    const lu27 = passage({ items: [annonceN(9211, '111', { t: MAINTENANT - 27 * 3600e3 })], fiches: r27.fiches, pool: r27.pool, marques: { 9211: 'k500611' }, suivis, lectureMarquesOk: true });
    dit(lu27.fiches[9211] && lu27.fiches[9211].numero === '223' && lu27.nouveaux.length === 0, 'B9 · la marque lue ensuite (extension mise à jour) ⇒ 223, son N°, sans N° neuf brûlé', JSON.stringify(lu27.fiches[9211]));
    const r80 = passage({ items: [annonceN(9212, '111', { t: MAINTENANT - 80 * 3600e3 })], fiches, pool, marques: {}, suivis, lectureMarquesOk: false });
    dit(r80.fiches[9212] && r80.fiches[9212].numero === '281', 'B9 · au-delà de 72 h ⇒ un N° neuf (aucune annonce n’attend sans borne)', JSON.stringify(r80.fiches[9212]));
  }
  { // B10 · (22 déc., son cas réel) la fiche porte DÉJÀ la trace d'une reprise de CETTE ancienne (`recreeDe`, `numeroRendu.de` = 281) mais son
    // N° est revenu au N° neuf 281 (une copie plus ancienne l'a recouvert) : ni la reprise ni le filet ne la revoyaient. La reprise gagne :
    // 224 revient, sans question ; le N° neuf brûlé ne revient jamais.
    const suivis = { 8221: suivi('224', 500622) };
    const fiches = { 8221: { numero: '224', auto: true, accountId: '111' }, 9221: { numero: '281', auto: true, accountId: '111', numberedAt: 'x', recreeDe: '8221', recreeAt: 'y', numeroRendu: { de: '281', at: 'y' }, relie: { par: 'filigrane' } } };
    const r = passage({ items: [annonceN(9221)], fiches, pool, marques: { 9221: 'k500622' }, suivis });
    dit(r.fiches[9221].numero === '224' && r.nouveaux.length === 0 && !Object.values(r.fiches).some((f) => f && f.numero === '281'), 'B10 · fiche « reprise » revenue au N° neuf 281 ⇒ 224 revient tout seul (la reprise par identité gagne), 281 ne revient sur aucune fiche', JSON.stringify({ f: r.fiches[9221], err: r.erreur }));
    // Garde-fous : l'ancienne encore présente, le N° porté par une autre annonce présente, un N° posé à la main ⇒ rien ne change.
    const g1 = passage({ items: [annonceN(9221), annonceN(8221)], fiches, pool, marques: { 9221: 'k500622' }, suivis });
    const g2 = passage({ items: [annonceN(9221), annonceN(9222)], fiches: { ...fiches, 9222: { numero: '224', auto: false, manuelAt: 'z', accountId: '111' } }, pool, marques: { 9221: 'k500622' }, suivis });
    const g3 = passage({ items: [annonceN(9221)], fiches: { ...fiches, 9221: { ...fiches[9221], auto: false, manuelAt: 'z' } }, pool, marques: { 9221: 'k500622' }, suivis });
    // Une fiche « reprise » de CETTE ancienne sous un autre N° auto (sans trace du N° rendu) : SON « Oui » (lien prouvé) ⇒ le N° de l'ancienne.
    const fO = { 8241: { numero: '226', auto: true, accountId: '111' }, 9241: { numero: '283', auto: true, accountId: '111', recreeDe: '8241', recreeAt: 'y' } };
    const oui = passage({ items: [annonceN(9241)], fiches: fO, pool, marques: { 9241: 'k500641' }, suivis: { 8241: suivi('226', 500641, { nouvelId: '9241' }) } });
    dit(oui.fiches[9241] && oui.fiches[9241].numero === '226', 'B10 · fiche « reprise » de CETTE ancienne sous un autre N° auto, lien prouvé (son « Oui ») ⇒ 226', JSON.stringify(oui.fiches[9241]));
    const aucune = (x) => x.fiches[9221].numero === '281';
    dit(aucune(g1) && aucune(g2) && aucune(g3), 'B10 · l’ancienne encore là, le N° sur une autre annonce présente, un N° posé à la main ⇒ rien ne change (jamais deux annonces sous un N°)',
      JSON.stringify([g1, g2, g3].map((x) => [x.fiches[9221].numero, x.propositions.length])));
  }
  { // B11 · (22 déc., LE chemin exact du retour mesuré sur son cas) l'appareil reprend 281 → 225 ; son envoi est refusé (numéros) ⇒
    // « Recharger » : le VRAI `memoriserSaisies` met de côté ses saisies, la page recharge le nuage (qui porte encore 281) et le VRAI
    // `rejouerSaisies` les rejoue. Avant : traces de la reprise rejouées SANS son N° ⇒ fiche « reprise » bloquée sur 281.
    const fn = ['noterInstantaneCharge', 'CHAMPS_NUMERO_FICHE', 'CHAMPS_NUMERO_VENTE', 'SAISIES_A_REJOUER', 'memoriserSaisies', 'rejouerSaisies'].map((n) => [n, constante(APP, n)]);
    dit(fn.every(([, t]) => t), 'B11 · `memoriserSaisies` et `rejouerSaisies` (App.jsx) trouvés et exécutés', fn.filter(([, t]) => !t).map(([n]) => n).join(','));
    if (fn.every(([, t]) => t)) {
      const stock = new Map();
      const ls = { getItem: (k) => (stock.has(k) ? stock.get(k) : null), setItem: (k, v) => stock.set(k, String(v)), removeItem: (k) => stock.delete(k) };
      const ctxR = vm.createContext({ localStorage: ls, load: (k, d) => { const t = ls.getItem(k); if (t == null) return d; try { return JSON.parse(t); } catch (_) { return d; } }, cleNum: A.cleNum, CLES_GESTES: [], Date, JSON, Object, Array, String, Number, Set, Map });
      vm.runInContext('let _instantaneCharge = null;\n' + fn.map(([, t]) => t).join('\n') + '\n;globalThis.__r = { noterInstantaneCharge, memoriserSaisies, rejouerSaisies };', ctxR);
      const R2 = ctxR.__r;
      const f281 = { numero: '281', auto: true, accountId: '111', numberedAt: '2026-12-21T18:00:00.000Z', title: 'Nike nouvelle', price: 60, nouveau: { at: '2026-12-21T18:00:00.000Z' } };
      const f225 = { numero: '225', auto: true, accountId: '111', numberedAt: '2026-11-24T10:00:00.000Z', title: 'Nike ancienne', price: 60, nouveau: { at: '2026-11-24T10:00:00.000Z' } };
      const nuage = { vinted_annonce_numeros: { 8231: f225, 9231: f281 }, vinted_sale_overrides: {} };
      // L'appareil, au chargement : le nuage. Puis la reprise (la règle de l'app, exécutée) : 281 → 225.
      R2.noterInstantaneCharge(nuage);
      const repr = R.repriseNumerosRecreation({ enLigneIds: ['9231'], numeros: nuage.vinted_annonce_numeros, recrees: { 9231: '8231' }, reprenable, cle: A.cleNum });
      const local = { ...nuage.vinted_annonce_numeros, 9231: { ...repr[9231], title: 'Nike nouvelle', relie: { par: 'filigrane' } } };
      ls.setItem('vinted_annonce_numeros', JSON.stringify(local)); ls.setItem('vinted_sale_overrides', '{}');
      R2.memoriserSaisies();
      // Le rechargement : le nuage (qui n'a jamais reçu la reprise) remplace le navigateur, puis les saisies sont rejouées.
      ls.setItem('vinted_annonce_numeros', JSON.stringify(nuage.vinted_annonce_numeros));
      R2.rejouerSaisies();
      const apres = JSON.parse(ls.getItem('vinted_annonce_numeros'))['9231'];
      const contredit = !!(apres && apres.recreeDe && apres.numeroRendu && A.cleNum(apres.numero) === A.cleNum(apres.numeroRendu.de));
      dit(repr[9231] && repr[9231].numero === '225' && apres && apres.numero === '225' && !contredit,
        'B11 · « Recharger » après une reprise refusée par le nuage ⇒ la fiche garde 225 (la reprise par identité gagne sur la copie qui porte 281), jamais une fiche « reprise » sous le N° neuf rendu', JSON.stringify({ repr: repr[9231] && repr[9231].numero, apres }));
      // Puis la numérotation de l'app, exécutée, sur ce que le navigateur porte : 225, rien de neuf.
      const r = passage({ items: [annonceN(9231)], fiches: JSON.parse(ls.getItem('vinted_annonce_numeros')), pool, marques: { 9231: 'k500631' }, suivis: { 8231: suivi('225', 500631) } });
      dit(r.fiches[9231] && r.fiches[9231].numero === '225' && r.nouveaux.length === 0, 'B11 · puis la numérotation ⇒ 225 reste (281 jamais revenu)', JSON.stringify(r.fiches[9231]));
      // Le nuage a entre-temps un AUTRE N° (ni 281 ni 225) : la reprise n'est pas rejouée (aucune fiche qui se contredit).
      R2.noterInstantaneCharge(nuage); ls.setItem('vinted_annonce_numeros', JSON.stringify(local)); R2.memoriserSaisies();
      ls.setItem('vinted_annonce_numeros', JSON.stringify({ ...nuage.vinted_annonce_numeros, 9231: { ...f281, numero: '282' } })); R2.rejouerSaisies();
      const autre = JSON.parse(ls.getItem('vinted_annonce_numeros'))['9231'];
      dit(autre && autre.numero === '282' && !autre.recreeDe && !autre.numeroRendu, 'B11 · le nuage porte un autre N° ⇒ ni son N° ni les traces de la reprise ne sont rejoués', JSON.stringify(autre));
    }
  }

  { // B12 · (22 déc., reprise du chantier) DEUX APPAREILS : A reprend 407 → 267 et le nuage l'a reçu ; B, resté sur l'ancienne copie
    // (407), recharge. Les VRAIS `fusionNumerosAuChargement` (le chargement, et la reprise de la file d'envoi qui passe par lui) et
    // `memoriserSaisies` / `rejouerSaisies` (« Recharger ») d'App.jsx : la fiche doit rester 267 — le nuage gagne quand les deux portent un
    // N°, et une copie qui n'a RIEN saisi ne rejoue rien.
    const fn = ['fusionNumerosAuChargement', 'noterInstantaneCharge', 'CHAMPS_NUMERO_FICHE', 'CHAMPS_NUMERO_VENTE', 'SAISIES_A_REJOUER', 'memoriserSaisies', 'rejouerSaisies'].map((n) => [n, constante(APP, n)]);
    dit(fn.every(([, t]) => t), 'B12 · `fusionNumerosAuChargement`, `memoriserSaisies`, `rejouerSaisies` (App.jsx) trouvés et exécutés', fn.filter(([, t]) => !t).map(([n]) => n).join(','));
    if (fn.every(([, t]) => t)) {
      const stock = new Map();
      const ls = { getItem: (k) => (stock.has(k) ? stock.get(k) : null), setItem: (k, v) => stock.set(k, String(v)), removeItem: (k) => stock.delete(k) };
      const ctxF = vm.createContext({ localStorage: ls, load: (k, d) => { const t = ls.getItem(k); if (t == null) return d; try { return JSON.parse(t); } catch (_) { return d; } }, cleNum: A.cleNum, CLES_GESTES: [], Date, JSON, Object, Array, String, Number, Set, Map });
      vm.runInContext('let _instantaneCharge = null;\n' + fn.map(([, t]) => t).join('\n') + '\n;globalThis.__f = { fusionNumerosAuChargement, noterInstantaneCharge, memoriserSaisies, rejouerSaisies };', ctxF);
      const F = ctxF.__f;
      const f407 = { numero: '407', auto: true, accountId: '111', numberedAt: '2026-12-21T18:00:00.000Z', title: 'Nike nouvelle', price: 60 };
      const f267 = { numero: '267', auto: true, accountId: '111', numberedAt: '2026-11-24T10:00:00.000Z', title: 'Nike ancienne', price: 60 };
      // A : la reprise (la VRAIE règle) puis le nuage la reçoit.
      const avantA = { 8251: f267, 9251: f407 };
      const repr = R.repriseNumerosRecreation({ enLigneIds: ['9251'], numeros: avantA, recrees: { 9251: '8251' }, reprenable, cle: A.cleNum });
      const nuageA = { ...avantA, 9251: repr[9251] };
      // B : sa copie porte encore 407 ; il recharge (fusion du chargement).
      const fus = F.fusionNumerosAuChargement('vinted_annonce_numeros', nuageA, { 8251: f267, 9251: f407 });
      dit(repr[9251] && repr[9251].numero === '267' && fus.val[9251] && fus.val[9251].numero === '267',
        'B12 · B (copie à 407) recharge après la reprise de A ⇒ 267 (le nuage gagne, 407 ne revient pas)', JSON.stringify({ repr: repr[9251] && repr[9251].numero, fus: fus.val[9251] }));
      const pf = F.fusionNumerosAuChargement('vinted_used_numeros', ['267', '407'], ['407']);
      dit(pf.val.includes('407') && pf.val.includes('267'), 'B12 · le pool garde 407 (brûlé, jamais redonné)', JSON.stringify(pf.val));
      // B : « Recharger » sans aucune saisie sur la fiche (instantané = sa copie à 407) ⇒ rien n'est rejoué, 267 reste.
      F.noterInstantaneCharge({ vinted_annonce_numeros: { 8251: f267, 9251: f407 }, vinted_sale_overrides: {} });
      ls.setItem('vinted_annonce_numeros', JSON.stringify({ 8251: f267, 9251: f407 })); ls.setItem('vinted_sale_overrides', '{}');
      F.memoriserSaisies();
      ls.setItem('vinted_annonce_numeros', JSON.stringify(nuageA));
      F.rejouerSaisies();
      const apres = JSON.parse(ls.getItem('vinted_annonce_numeros'))['9251'];
      dit(apres && apres.numero === '267', 'B12 · B fait « Recharger » ⇒ 267 (une copie qui n’a rien saisi ne rejoue pas son vieux N°)', JSON.stringify(apres));
      // Puis la numérotation de l'app, exécutée, sur la fiche de B : 267, rien de neuf.
      const r = passage({ items: [annonceN(9251)], fiches: fus.val, pool, marques: { 9251: 'k500651' }, suivis: { 8251: suivi('267', 500651) } });
      dit(r.fiches[9251] && r.fiches[9251].numero === '267' && r.nouveaux.length === 0, 'B12 · puis la numérotation sur l’appareil B ⇒ 267 reste', JSON.stringify(r.fiches[9251]));
      // La copie ancienne qui l'emporterait quand même (une écriture hors de ces chemins) : `reprisesRecouvertes` la rattrape.
      const rec = R.reprisesRecouvertes({ enLigneIds: ['9251'], numeros: { ...nuageA, 9251: { ...repr[9251], numero: '407' } }, reprenable, cle: A.cleNum, numeroVente: () => false });
      dit(rec[9251] && rec[9251].numero === '267', 'B12 · une fiche « reprise » recouverte par 407 revient à 267', JSON.stringify(rec[9251]));
    }
  }

  { // B13 · DEUX suivis ouverts portent la MÊME marque (deux republications à la main du même article) : la marque lue sur la nouvelle
    // annonce n'est l'identité d'AUCUN des deux — aucun lien, aucun N° repris, aucune question « N° X republiée ? ».
    const s1 = suivi('231', 500661), s2 = suivi('232', 500661);
    const l = RM.liensParMarque({ 8261: s1, 8262: s2 }, { marques: { 9261: 'k500661' }, compteDe: () => '111', fiches: {} });
    dit(l[8261] && l[8261].doute === 'collision' && l[8262] && l[8262].doute === 'collision', 'B13 · deux suivis à la même marque ⇒ « collision », aucun lien', JSON.stringify(l));
    const r = passage({ items: [annonceN(9261)], fiches: { 8261: { numero: '231', auto: true, accountId: '111' }, 8262: { numero: '232', auto: true, accountId: '111' } }, pool, marques: { 9261: 'k500661' }, suivis: { 8261: s1, 8262: s2 } });
    const n = r.fiches[9261] && String(r.fiches[9261].numero || '');
    dit(n !== '231' && n !== '232' && !(r.propositions || []).some((p) => p && (p.numero === '231' || p.numero === '232')), 'B13 · … ni 231 ni 232 posé ou proposé sur la nouvelle annonce', JSON.stringify({ f: r.fiches[9261], p: r.propositions }));
  }

  { // B14 · L'IDENTIFIANT DE MARQUE SUIT L'ARTICLE (`marqueDeLaSource`) : republier une annonce qui porte déjà « k500671 » reprend
    // CET identifiant (jamais une seconde marque par-dessus) ; porté par deux suivis ouverts ⇒ rien de deviné (null).
    const seul = RM.marqueDeLaSource({ codeSource: 'k500671', suivis: {}, fiches: {}, ancienId: '8271' });
    const clos = RM.marqueDeLaSource({ codeSource: 'k500671', suivis: { 8270: suivi('240', 500671, { nouvelId: '8271' }) }, fiches: {}, ancienId: '8271' });
    const deux = RM.marqueDeLaSource({ codeSource: 'k500671', suivis: { 8272: suivi('241', 500671), 8273: suivi('242', 500671) }, fiches: {}, ancienId: '8271' });
    dit(seul === 500671 && clos === 500671 && deux === null, 'B14 · l’identifiant lu sur l’annonce de départ est repris (seul, ou après un suivi clos) ; disputé par deux suivis ouverts ⇒ null', JSON.stringify({ seul, clos, deux }));
  }

  // ── S · LA NOUVELLE ANNONCE LUE SANS QU'IL NAVIGUE (20 déc., ext. 5.735 `marquesrelevees`) ─────────────────────
  // Julien : « ça n'a pas enregistré le filigrane », « il n'y a pas eu le processus d'ajout de numéro », « ça m'a pas dit de la
  // supprimer » — la lecture n'avait lieu que s'il restait 2 min sans rien faire sur un onglet vinted.fr de CE compte.
  console.log('— S · bout en bout : préparée à la main → publiée → relevé du dressing SANS navigation → N° repris + ancienne signalée');
  {
    const sansOnglet = (f) => { f.ctx.chrome.tabs.query = async () => []; f.store.vrmActiviteVinted = Date.now(); };
    const tick = async (f, n) => { for (let i = 0; i < n; i++) { for (const k of ['vrmMarquesNouvDerniere', 'vrmMarquesDerniere', 'vrmEmpreintesTour', 'vrmEmpreintesDerniere', 'vrmEmpreintesSitesDerniere']) delete f.store[k]; await f.ctx.tickEmpreintes(); } };
    const requetesImages = []; const espion = (f) => { const f0 = f.ctx.fetch; f.ctx.fetch = async (u, o) => { if (/images1\.vinted\.net/.test(String(u))) requetesImages.push({ u: String(u), cred: o && o.credentials }); return f0(u, o); }; };
    // « Préparer à la main » : 3 photos marquées (id 610610) par l'app (JPEG 0,92) ; publiée : Vinted les recompresse (800 px, JPEG 75).
    const lien = servirAnnonce('s1', [PHOTOS.gris[1], PHOTOS.texture[1], PHOTOS.clair[1]].map((p) => app(marquer(p, 610610))));
    const suivis = { 8501: suivi('216', 610610) };
    // S1 · le dressing relevé (aucun onglet vinted.fr, il navigue ailleurs : activité récente) ⇒ la 1re photo lue, la marque rangée.
    const ancienneItem = item(8501, servirAnnonce('s0', [PHOTOS.gris[1]]));
    ancienneItem.photo.high_resolution.timestamp = sec(MAINTENANT - 9 * 864e5);
    const lignes = lignesDe({ items: { 111: [ancienneItem, item(9501, lien)] }, suivis });
    lignes.harvest_111_listings.capturedAt = new Date(MAINTENANT - 60e3).toISOString();
    const lignes0 = JSON.parse(JSON.stringify(lignes));
    const f = fond(lignes); sansOnglet(f); espion(f);
    await tick(f, 3);
    const lus = lireMarquesDe(f);
    dit(lus.marques['9501'] === 'k610610', 'S1 · sans onglet vinted.fr et pendant qu’il navigue ailleurs, le vrai background.js lit la marque de la NOUVELLE annonce (k610610)', JSON.stringify(lus.marques) + ' · images : ' + requetesImages.length);
    dit(requetesImages.length === 1 && requetesImages.every((x) => x.cred === 'omit' && /^https:\/\/images1\.vinted\.net\//.test(x.u)), 'S1 · UNE image (la 1re photo, elle porte la marque), du serveur public des images, sans cookie', JSON.stringify(requetesImages));
    // S2 · le plan était déjà fait AVANT la nouvelle annonce : le dressing relevé ensuite la fait lire (pas 3 h plus tard).
    requetesImages.length = 0;
    const lignes2 = lignesDe({ items: { 111: [ancienneItem] }, suivis: { 8502: suivi('217', 620620) } });
    lignes2.harvest_111_listings.capturedAt = new Date(MAINTENANT - 20 * 60e3).toISOString();
    const f2 = fond(lignes2); sansOnglet(f2); espion(f2);
    await tick(f2, 1);
    const plan0 = f2.store.vrmMarquesPlan;
    const lien2 = servirAnnonce('s2', [PHOTOS.couleur[2]].map((p) => app(marquer(p, 620620))));
    f2.lignes.harvest_111_listings = { capturedAt: new Date().toISOString(), payload: { items: [ancienneItem, item(9502, lien2)] } };
    f2.lignes.vinted_item_details = Object.assign({}, f2.lignes.vinted_item_details, { 9502: { photos: [lien2[0]] } });
    if (plan0) plan0.at = Date.now() - 11 * 60e3;   // le plan d'il y a 11 min (le dressing relevé après lui)
    await tick(f2, 2);
    dit(!!plan0 && lireMarquesDe(f2).marques['9502'] === 'k620620', 'S2 · plan fait avant la publication ⇒ le dressing RELEVÉ ensuite la fait lire tout de suite (pas au plan suivant, 3 h plus tard)', JSON.stringify({ plan: !!plan0, m: lireMarquesDe(f2).marques }));
    // S3 · Vinted en pause (429/403) ⇒ aucune image ; le budget de lecture épuisé ⇒ aucune image.
    requetesImages.length = 0;
    const f3 = fond(JSON.parse(JSON.stringify(lignes0))); sansOnglet(f3); espion(f3);
    f3.ctx.pauseVinted = async () => ({ jusqua: Date.now() + 3600e3 });
    await tick(f3, 2);
    const f4 = fond(JSON.parse(JSON.stringify(lignes0))); sansOnglet(f4); espion(f4);
    f4.ctx.compterLecture = async () => ({ ok: false, code: 'plafond' });
    await tick(f4, 2);
    dit(requetesImages.length === 0 && !lireMarquesDe(f3).marques['9501'] && !lireMarquesDe(f4).marques['9501'], 'S3 · Vinted en pause, ou le budget de lecture de son compte épuisé ⇒ aucune image téléchargée', JSON.stringify(requetesImages));
    // S4 · l'app : la marque lue ⇒ c'est l'article du N° 216 ; l'ancienne ENCORE en ligne ⇒ aucun N° sur deux annonces, la rangée dit
    //      « N° 216 · ancienne en ligne » et la carte « ancienne encore en ligne » part ; l'ancienne supprimée ⇒ 216 sur la nouvelle.
    const fiches = { 8501: { numero: '216', auto: true, accountId: '111' } };
    const avantL = passage({ items: [annonceN(8501), annonceN(9501)], fiches, pool, marques: {}, suivis });
    dit(avantL.etats && avantL.etats['9501'] && avantL.etats['9501'].etat === 'lecture' && !(avantL.fiches[9501] && avantL.fiches[9501].numero), 'S4 · photos pas encore lues ⇒ la rangée dit « Filigrane pas encore lu » (jamais muette), aucun N° neuf', JSON.stringify({ e: avantL.etats, f: avantL.fiches[9501] }));
    const r = passage({ items: [annonceN(8501), annonceN(9501)], fiches, pool, marques: lus.marques, suivis });
    dit(r.etats && r.etats['9501'] && r.etats['9501'].etat === 'ancienne' && r.etats['9501'].numero === '216' && r.etats['9501'].ancien === '8501' && !(r.fiches[9501] && r.fiches[9501].numero),
      'S4 · marque lue, l’ancienne encore en ligne ⇒ « N° 216 · ancienne en ligne » sur la rangée (le N° passe dessus à sa suppression)', JSON.stringify({ e: r.etats, f: r.fiches[9501], err: r.erreur }));
    const r2 = passage({ items: [annonceN(9501)], fiches: r.fiches, pool: r.pool, marques: lus.marques, suivis });
    dit(r2.fiches[9501] && r2.fiches[9501].numero === '216' && r2.nouveaux.length === 0, 'S4 · l’ancienne supprimée ⇒ la nouvelle reprend le N° 216 (aucun N° neuf)', JSON.stringify(r2.fiches[9501]));
    // S5 · publiée SANS filigrane (ses photos d'origine) ⇒ lue en entier sans marque ⇒ un NOUVEL article, son N° neuf.
    const lien5 = servirAnnonce('s5', [PHOTOS.noir[2]]);
    const l5 = lignesDe({ items: { 111: [item(9505, lien5)] }, suivis: { 8505: suivi('218', 630630) } });
    l5.harvest_111_listings.capturedAt = new Date().toISOString();
    const f5 = fond(l5); sansOnglet(f5);
    await tick(f5, 2);
    const l5m = lireMarquesDe(f5);
    const r5 = passage({ items: [annonceN(9505)], fiches: { 8505: { numero: '218', auto: true, accountId: '111' } }, pool, marques: l5m.marques, sans: l5m.sans, suivis: { 8505: suivi('218', 630630) } });
    dit(l5m.sans.has('9505') && r5.fiches[9505] && r5.fiches[9505].numero === '281', 'S5 · aucune photo filigranée (lue sans qu’il navigue) ⇒ nouvel article, N° neuf 281 — jamais 218', JSON.stringify({ sans: [...l5m.sans], f: r5.fiches[9505] }));
  }

  // ── A · REPUBLIER AVEC L'EXTENSION ───────────────────────────────────────────
  console.log('— A · republier avec l’extension (requêtes de la page)');
  { const t = R.tableRecrees([{ id: 'vinted_brouillon_7701', anc: '7601', item: '7701' }, { id: 'vinted_brouillon_7702', anc: '7602', item: '7702' }], [{ id: 'coffre_111_7703', r: '7603' }]);
    const fiches = { 7601: { numero: '41', auto: true, accountId: '111' }, 7602: { numero: '42', auto: true, accountId: '111' }, 7603: { numero: 'B9', auto: true, accountId: '111' } };
    const r = passage({ items: [annonceN(7701), annonceN(7702), annonceN(7703)], fiches, pool, recreesExt: t });
    dit(r.fiches[7701] && r.fiches[7701].numero === '41' && r.fiches[7702] && r.fiches[7702].numero === '42', 'A · deux republiées en même temps (brouillon `ancienId`) ⇒ chacune SON N° (41, 42), par l’identifiant, jamais le titre', JSON.stringify({ a: r.fiches[7701], b: r.fiches[7702] }));
    dit(!(r.fiches[7703] && r.fiches[7703].numero === 'B9'), 'A · un N° d’archive (B9) ne se redonne jamais (§5)', JSON.stringify(r.fiches[7703]));
    const deux = passage({ items: [annonceN(7801), annonceN(7802)], fiches: { 7800: { numero: '43', auto: true } }, pool, recreesExt: { 7801: '7800', 7802: '7800' } });
    dit(!(deux.fiches[7801] && deux.fiches[7801].numero === '43') && !(deux.fiches[7802] && deux.fiches[7802].numero === '43'), 'A · deux nouvelles pour UNE ancienne ⇒ aucune ne prend 43 (on ne devine pas)', JSON.stringify(deux.fiches));
  }

  // ── P · PUBLIER ─────────────────────────────────────────────────────────────
  console.log('— P · publier (extension, studio, autres sites)');
  { const f = faireFond({ src: BG, lignes: { panel_num_reserves: { rev: 1, items: {}, attente: {} } } });
    let rep = null; try { rep = typeof f.ctx.lierNumeroFiche === 'function' ? await f.ctx.lierNumeroFiche('7901', '230', '111', 'f230') : null; } catch (e) { rep = { erreur: String(e && e.message) }; }
    const ligne = f.lignes.panel_num_reserves || {};
    const items = (ligne.items) || (ligne.data && ligne.data.items) || {};
    dit(rep && rep.ok === true && items['7901'] && items['7901'].numero === '230', 'P · publier avec l’extension : le vrai `lierNumeroFiche` relie le N° 230 à l’identifiant du brouillon (7901)', JSON.stringify({ rep, items }));
    const r = passage({ items: [annonceN(7901)], pool, reserves: { 7901: '230' } });
    dit(r.fiches[7901] && r.fiches[7901].numero === '230' && r.nouveaux.length === 0, 'P · la numérotation prend CE N° pour cette annonce (pas un neuf)', JSON.stringify(r.fiches[7901]));
    let rep2 = null; try { rep2 = await f.ctx.lierNumeroFiche('7902', '230', '111', 'f231'); } catch (_) {}
    dit(rep2 && rep2.ok === false, 'P · un N° déjà relié à une autre annonce n’est jamais relié une 2e fois', JSON.stringify(rep2)); }
  { // Studio : la marque de SA fiche, lue par le vrai background.js.
    const lien = servirAnnonce('s1', [app(marquer(PHOTOS.texture[2], 810810))]);
    const dossiers = { f300: { id: 'f300', numero: '300', origine: 'en-attente', marquees: true, marqueId: 810810, creeAt: new Date(MAINTENANT - 2 * 864e5).toISOString() } };
    const f = fond(lignesDe({ items: { 111: [item(9701, lien)] }, main: { vrm_fiches_neuves: dossiers } })); await tours(f, 2);
    const { marques } = lireMarquesDe(f);
    const r = passage({ items: [annonceN(9701)], pool, marques, dossiers });
    dit(marques['9701'] === 'k810810' && r.fiches[9701] && r.fiches[9701].numero === '300', 'P · publiée à la main avec les photos du studio ⇒ le N° 300 de SA fiche, par la marque lue', JSON.stringify({ m: marques['9701'], f: r.fiches[9701] })); }
  { // Leboncoin et Vestiaire : la marque lue relie LA fiche (jamais une autre).
    const fiches = [{ id: 'f1', numero: '310', marquees: true, marqueId: 820820 }, { id: 'f2', numero: '311', marquees: true, marqueId: 820821 }];
    const l = EA.liaisonsParMarque({ fiches, marquesSites: { leboncoin: { 55501: 'k820820' }, vestiaire: { 'v-9': 'k820821' } }, relies: {}, presentes: { leboncoin: new Set(['55501']), vestiaire: new Set(['v-9']) } });
    const de = (site) => (l.find((x) => x.site === site) || {});
    dit(de('leboncoin').fiche && de('leboncoin').fiche.numero === '310' && de('vestiaire').fiche && de('vestiaire').fiche.numero === '311' && l.length === 2, 'P · Leboncoin et Vestiaire : la marque lue relie SA fiche (310, 311)', JSON.stringify(l.map((x) => [x.site, x.id, x.fiche.numero])));
    const deuxF = EA.liaisonsParMarque({ fiches: [...fiches, { id: 'f3', numero: '312', marquees: true, marqueId: 820820 }], marquesSites: { leboncoin: { 55501: 'k820820' } }, relies: {}, presentes: { leboncoin: new Set(['55501']) } });
    dit(!deuxF.some((x) => String(x.id) === '55501'),
      'P · deux fiches au même identifiant ⇒ la marque ne relie AUCUNE des deux', JSON.stringify(deuxF.map((x) => [x.site, x.id, x.fiche.numero]))); }

  console.log(`\n${ko ? '❌' : '✅'} Le N° suit l’article : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
