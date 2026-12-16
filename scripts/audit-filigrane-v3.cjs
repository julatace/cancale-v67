// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA MARQUE VERSION 3 : IRRÉGULIÈRE, PLUS SÛRE, INVISIBLE » (16 déc. 2026, lot filigrane-irregulier)
//  Récit : docs/passation/2026-12-16-filigrane-irregulier.md. Règle : src/enAttente/filigraneCle.js (version 3).
//  Julien : « fais tout parfaitement » ; la marque sert à VRM pour reconnaître SES articles — jamais à tromper la
//  détection des doublons de Vinted (CLAUDE.md §3).
//    R  IRRÉGULIÈRE : le spectre du résidu (marquée − origine) n'a aucune raie, l'autocorrélation aucun écho (aucune
//       tuile) — la version 2 (tuile répétée) en a, mesurée sur la même photo ;
//    V  INVISIBLE : PSNR ≥ 42 dB, luminance moyenne déplacée de moins de 0,5 niveau, netteté ≥ 0,98 (variance du laplacien) ;
//    L  LUE : vignette d'e-mail (photo → JPEG 84 → 800 px Lanczos → JPEG 80 → 150 × 210 → JPEG q) q90 ≥ 35/36, q80 ≥ 34/36,
//       q70 ≥ 33/36 ; pleine taille 100 % ; recadrages 3 % / 6 % + 800 px ;
//    A  L'ACCORD de plusieurs photos d'une annonce (aucune lue seule) donne SON identifiant, jamais un autre ;
//    F  0 LECTURE FAUSSE sur ≥ 1 000 témoins : photos sans marque, clé d'un AUTRE vendeur (même photo, même identifiant),
//       photos marquées en version 1 et 2 (la version 3 ne les lit jamais), vecteurs de bruit forcés au décodeur,
//       photos marquées puis CORROMPUES (bruit fort) : identifiant juste ou rien ;
//    C  COMPATIBLE : version 1 et 2 se relisent toujours (v3 lue d'abord) ;
//    E  l'e-mail : `numeroParMarque` (api/_lib/vente-marque-email.js, la MÊME règle, aucune nouvelle clé) relie une vignette v3.
//  `--prouve` : chaque mutation réaffaiblit une règle ⇒ l'audit doit tomber.
//  Aucune donnée réelle : photos, clés et identifiants inventés.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const { prouver } = require('./_mutations-audit.cjs');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const F = 'src/enAttente/filigraneCle.js';
  prouver(__filename, path.join(__dirname, '..'), {
    'la version 2 reste celle posée': [[F, 'export const VERSION_MARQUE = 3;', 'export const VERSION_MARQUE = 2;']],
    'seuil de décision lâché': [[F, 'SEUIL_LOG_V3 = -10', 'SEUIL_LOG_V3 = 6']],
    // (La porte de synchro et l'écart du second sont des ceintures : la borne de Chernoff décide seule ; mesuré, les lâcher
    //  ne donne aucune lecture fausse sur les témoins — une mutation qui les retire reste verte, elle n'est pas listée.)
    'marque plus forte (visible)': [[F, 'CIBLE_PSNR_V3 = 43', 'CIBLE_PSNR_V3 = 36'], [F, 'PSNR_PLANCHER_V3 = 42.2', 'PSNR_PLANCHER_V3 = 36']],
    'les ombres éclaircies': [[F, 'DERIVE_V3 = 0.03', 'DERIVE_V3 = -1.2']],
    'la version 3 pas lue': [[F, 'const r3 = lireMarqueV3(rgba, w, h, cle, { lum });', "const r3 = { etat: 'rien' };"]],
    'accord sans les signes par photo': [[F, 'const d = decoderTableV3(f, T), bits = BITS_ID + 12 * l.length;', 'const d = decoderTableV3(f, T), bits = BITS_ID;']],
    'accord retiré': [[F, 'const id3 = accordV3(l.map((x) => x.soft3), cle);', 'const id3 = null;']],
  });
  return;
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d != null ? ' — ' + String(d).slice(0, 400) : '')); };
const T0 = Date.now();

(async () => {
  const O = require('./_filigrane-outils.cjs');
  const jpeg = require(path.join(RACINE, 'node_modules', 'jpeg-js'));
  let K = null, LIB = null;
  try { K = await import(pathToFileURL(path.join(RACINE, 'src', 'enAttente', 'filigraneCle.js')).href); } catch (e) { dit(false, 'la règle se charge', e.message); }
  try { LIB = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'vente-marque-email.js')).href); } catch (e) { dit(false, 'le module e-mail se charge', e.message); }
  const v3 = K && typeof K.poserMarqueV3 === 'function' && typeof K.lireMarqueV3 === 'function' && typeof K.accordV3 === 'function';
  dit(v3, 'la version 3 existe (poserMarqueV3, lireMarqueV3, accordV3)');
  if (!v3) return fin();
  dit(K.VERSION_MARQUE === 3, 'la version posée par défaut est la 3', K.VERSION_MARQUE);

  const enc = (im, q) => jpeg.encode({ data: Buffer.from(im.data.buffer, im.data.byteOffset, im.data.length), width: im.w, height: im.h }, q).data;
  const dec = (b) => { const d = jpeg.decode(b, { useTArray: true, formatAsRGBA: true }); return { w: d.width, h: d.height, data: new Uint8ClampedArray(d.data.buffer, d.data.byteOffset, d.data.length) }; };
  const J = (im, q) => dec(enc(im, q));
  const largeur = (im, W) => O.redim(im, W, Math.round(im.h * W / im.w));
  const boite = (im, bw, bh) => { const k = Math.min(bw / im.w, bh / im.h); return O.redim(im, Math.max(1, Math.round(im.w * k)), Math.max(1, Math.round(im.h * k))); };
  const recadrer = (im, f) => { const W = im.w - Math.round(im.w * f), H = im.h - Math.round(im.h * f), dx = Math.round(im.w * f * 0.3), dy = Math.round(im.h * f * 0.7), out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) out.set(im.data.subarray(((y + dy) * im.w + dx) * 4, ((y + dy) * im.w + dx + W) * 4), y * W * 4); return { w: W, h: H, data: out }; };
  const copie = (im) => ({ w: im.w, h: im.h, data: new Uint8ClampedArray(im.data) });
  const cleDe = (s) => { const r = O.rnd(s * 104729 + 7); let c = ''; for (let i = 0; i < 64; i++) c += Math.floor(r() * 16).toString(16); return c; };
  const marquer = (im, cle, id, version) => { const q = copie(im); if (!K.poserMarqueCle(q.data, q.w, q.h, { cle, id, ...(version ? { version } : {}) })) throw new Error('pose'); return q; };
  const lu = (r, id) => r && r.etat === 'lu' && r.id === id;
  const etude = (im) => J(boite(J(largeur(J(im, 84), 800), 80), 150, 210), 85);   // la vignette d'e-mail (témoins)

  // ── 36 photos inventées, chacune SA clé et SON identifiant ──────────────────────────────────────────────────────────
  const N = 36, P = [];
  for (let s = 0; s < N; s++) P.push({ o: O.photo(s), cle: cleDe(s), id: 1 + ((s * 2654435761) >>> 12) % ((1 << 20) - 2) });
  const poses = []; let psnrMin = 99, dYmax = 0, netMin = 9, tPose = 0;
  for (const p of P) {
    const info = {}, m = copie(p.o), t = Date.now();
    const okp = K.poserMarqueV3(m.data, m.w, m.h, { cle: p.cle, id: p.id, info }); tPose += Date.now() - t;
    if (!okp) { dit(false, 'pose', p.id); continue; }
    p.m = m; let se = 0, d = 0;
    for (let i = 0; i < m.w * m.h; i++) { const o = i * 4; const a = 0.2126 * p.o.data[o] + 0.7152 * p.o.data[o + 1] + 0.0722 * p.o.data[o + 2], b = 0.2126 * m.data[o] + 0.7152 * m.data[o + 1] + 0.0722 * m.data[o + 2]; d += b - a;
      for (let c = 0; c < 3; c++) se += (m.data[o + c] - p.o.data[o + c]) ** 2; }
    const psnr = 10 * Math.log10(255 * 255 / (se / (m.w * m.h * 3) || 1e-9)); psnrMin = Math.min(psnrMin, psnr); dYmax = Math.max(dYmax, Math.abs(d / (m.w * m.h)));
    const cw = Math.min(512, m.w), ch = Math.min(512, m.h), x0 = (m.w - cw) >> 1, y0 = (m.h - ch) >> 1;
    netMin = Math.min(netMin, O.nettete(m.data, m.w, x0, y0, cw, ch) / O.nettete(p.o.data, p.o.w, x0, y0, cw, ch));
    poses.push(psnr);
  }
  dit(psnrMin >= 42, `V1 · PSNR ≥ 42 dB sur ${N} photos (min ${psnrMin.toFixed(2)})`);
  dit(dYmax < 0.5, `V2 · luminance moyenne déplacée < 0,5 niveau (max ${dYmax.toFixed(3)})`);
  dit(netMin >= 0.98, `V3 · netteté (variance du laplacien, marquée / origine) ≥ 0,98 (min ${netMin.toFixed(3)})`);
  { // une photo sombre : la marque n'éclaircit pas les ombres
    const s = O.photo(3, [800, 1000]); for (let i = 0; i < s.data.length; i += 4) for (let c = 0; c < 3; c++) s.data[i + c] = Math.round(s.data[i + c] * 0.22);
    const m = copie(s); K.poserMarqueV3(m.data, m.w, m.h, { cle: cleDe(900), id: 777 });
    let d = 0, n = 0, clair = 0; for (let i = 0; i < m.data.length; i += 4) { const a = (s.data[i] + s.data[i + 1] + s.data[i + 2]) / 3; if (a < 48) { d += (m.data[i] + m.data[i + 1] + m.data[i + 2]) / 3 - a; n++; if (a === 0 && m.data[i] + m.data[i + 1] + m.data[i + 2] > 0) clair++; } }
    dit(n > 0 && d / n <= 0.02 && clair === 0, `V4 · photo sombre : les ombres ne s'éclaircissent pas (moyenne ${(d / Math.max(1, n)).toFixed(3)} niveau, ${clair} noir pur éclairci)`);
  }
  console.log(`   pose : ${Math.round(tPose / N)} ms par photo (moyenne, 1080 à 2000 px)`);

  // ── R : irrégularité (la même photo, version 2 contre version 3) ────────────────────────────────────────────────────
  {
    const S2 = [], S3 = [];
    for (const sd of [0, 2, 3, 5]) { const o = O.photo(sd, [1024, 1024]), cle = cleDe(sd);
      S2.push(O.spectre(o.data, marquer(o, cle, 4242, 2).data, 1024, 1024)); S3.push(O.spectre(o.data, marquer(o, cle, 4242, 3).data, 1024, 1024)); }
    const f = (l, k, d) => l.map((x) => x[k].toFixed(d)).join(' / ');
    console.log(`   spectre du résidu (4 photos) : v2 raie ${f(S2, 'pic', 0)} × la médiane de l'anneau, écho ${f(S2, 'auto', 2)} · v3 raie ${f(S3, 'pic', 0)}, écho ${f(S3, 'auto', 2)}`);
    dit(S2.every((x) => x.auto > 0.5) && Math.max(...S2.map((x) => x.pic)) > 100, 'R0 · le banc VOIT une tuile répétée (version 2 : raies et écho)', f(S2, 'pic', 0) + ' · ' + f(S2, 'auto', 2));
    dit(S3.every((x) => x.pic < 60), 'R1 · version 3 : aucune raie dans le spectre du résidu (< 60 × la médiane de son anneau)', f(S3, 'pic', 1));
    dit(S3.every((x) => x.auto < 0.2), 'R2 · version 3 : aucun écho (autocorrélation hors du centre < 0,2)', f(S3, 'auto', 3));
    const o = O.photo(5, [1024, 1024]), cle = cleDe(5), m3 = marquer(o, cle, 4242, 3);
    const ma = marquer(o, cle, 4243, 3);   // deux articles du même vendeur : deux marques sans rapport
    let c = 0, na = 0, nb = 0;
    for (let i = 0; i < o.data.length; i += 4) { const a = m3.data[i + 1] - o.data[i + 1], b = ma.data[i + 1] - o.data[i + 1]; c += a * b; na += a * a; nb += b * b; }
    const r = c / Math.sqrt(na * nb || 1);
    dit(Math.abs(r) < 0.5, `R3 · deux identifiants, deux motifs différents (corrélation des résidus ${r.toFixed(2)})`);
  }

  // ── L : lectures ────────────────────────────────────────────────────────────────────────────────────────────────────
  const tot = { full: 0, 90: 0, 80: 0, 70: 0 }; let fauxL = 0, tLv = 0, nLv = 0;
  for (const p of P) {
    if (!p.m) continue;
    const f = J(p.m, 92); const rf = K.lireMarqueCle(f.data, f.w, f.h, p.cle); if (lu(rf, p.id)) tot.full++; else if (rf.etat === 'lu') fauxL++;
    const base = boite(J(largeur(J(p.m, 84), 800), 80), 150, 210);
    for (const q of [90, 80, 70]) { const v = J(base, q), t = Date.now(); const r = K.lireMarqueCle(v.data, v.w, v.h, p.cle); tLv += Date.now() - t; nLv++;
      if (lu(r, p.id)) tot[q]++; else if (r.etat === 'lu') fauxL++; }
  }
  console.log(`   vignettes : q90 ${tot[90]}/${N} · q80 ${tot[80]}/${N} · q70 ${tot[70]}/${N} · pleine taille ${tot.full}/${N} (lecture d'une vignette : ${Math.round(tLv / nLv)} ms)`);
  dit(tot.full === N, `L1 · pleine taille (JPEG 92) : ${tot.full}/${N}`);
  dit(tot[90] >= 35, `L2 · vignette d'e-mail JPEG 90 ≥ 35/36 : ${tot[90]}/${N} (version 2 : 31/36)`);
  dit(tot[80] >= 34, `L3 · vignette d'e-mail JPEG 80 ≥ 34/36 : ${tot[80]}/${N} (version 2 : 26/36)`);
  dit(tot[70] >= 33, `L4 · vignette d'e-mail JPEG 70 ≥ 33/36 : ${tot[70]}/${N} (version 2 : 20/36)`);
  dit(fauxL === 0, 'L5 · aucune lecture fausse sur les photos marquées', fauxL);
  {
    let c3 = 0, c6 = 0, n = 0;
    for (const p of P.slice(0, 8)) { if (!p.m) continue; n++;
      const a = J(largeur(recadrer(J(p.m, 92), 0.03), 800), 75), b = J(largeur(recadrer(J(p.m, 92), 0.06), 800), 75);
      if (lu(K.lireMarqueCle(a.data, a.w, a.h, p.cle), p.id)) c3++; if (lu(K.lireMarqueCle(b.data, b.w, b.h, p.cle), p.id)) c6++; }
    dit(c3 === n && c6 >= n - 1, `L6 · recadrage 3 % puis 800 px JPEG 75 : ${c3}/${n} ; 6 % : ${c6}/${n}`);
  }

  { // une photo de téléphone (12 Mpx) : calculée sur une copie réduite, rendue à sa taille
    const o = O.photo(77, [3024, 4032]), cle = cleDe(77), id = 4321, m = copie(o), info = {}, t = Date.now();
    K.poserMarqueV3(m.data, m.w, m.h, { cle, id, info }); const ms = Date.now() - t;
    const f = J(m, 92), v = J(boite(J(largeur(J(m, 84), 800), 80), 150, 210), 80);
    const a = K.lireMarqueCle(f.data, f.w, f.h, cle), b = K.lireMarqueCle(v.data, v.w, v.h, cle);
    dit(lu(a, id) && lu(b, id) && info.psnr >= 42, `L7 · photo de 12 Mpx : pleine taille ${a.etat}, vignette JPEG 80 ${b.etat}, PSNR ${info.psnr} (posée en ${ms} ms, calculée en ${info.travail})`);
  }

  // ── A : l'accord de plusieurs photos d'une annonce ──────────────────────────────────────────────────────────────────
  {
    let annonces = 0, seules = 0, accord = 0, faux = 0;
    for (let a = 0; a < 8; a++) {
      const cle = cleDe(500 + a), id = 3000 + a, ls = [];
      for (let j = 0; j < 3; j++) { const p = O.photo(500 + a * 3 + j, [600, 800]); K.poserMarqueV3(p.data, p.w, p.h, { cle, id });
        const v = J(boite(J(p, 80), 150, 210), 30); ls.push(K.lireMarqueV3(v.data, v.w, v.h, cle, { recadrage: false, rotations: false })); }
      annonces++; if (ls.some((x) => x.etat === 'lu')) { seules++; continue; }
      const r = K.accordMarques(ls, cle); if (r && r.id === id) accord++; else if (r && r.id != null) faux++;
      const autre = K.accordMarques(ls, cleDe(9000 + a)); if (autre && autre.id != null) faux++;
    }
    dit(accord >= Math.max(1, Math.round((annonces - seules) * 0.6)) && faux === 0, `A1 · vignettes très dégradées (JPEG 30) : ${seules}/${annonces} annonces lues par une photo seule, ${accord}/${annonces - seules} des autres par l'ACCORD de leurs 3 photos, ${faux} faux`);
  }

  // ── F : 0 lecture fausse sur ≥ 1 000 témoins ────────────────────────────────────────────────────────────────────────
  let temoins = 0, faux = 0; const fauxDe = {};
  const compte = (nom, r, attendu = null) => { temoins++; if (r && r.etat === 'lu' && r.id !== attendu) { faux++; fauxDe[nom] = (fauxDe[nom] || 0) + 1; } };
  const bases = []; for (let s = 0; s < 30; s++) bases.push(O.photo(2000 + s, [600, 800]));
  const variantes = (im, s) => { const r = O.rnd(s), out = [];
    for (let k = 0; k < 4; k++) { const f = 0.02 + 0.1 * r(), q = 60 + Math.floor(30 * r()); out.push(J(boite(recadrer(im, f), 150, 210), q)); } return out; };
  // F1 photos sans marque, 4 vignettes chacune, lues avec 4 clés (480)
  for (let s = 0; s < bases.length; s++) for (const v of variantes(bases[s], s)) for (let k = 0; k < 4; k++) compte('sans marque', K.lireMarqueV3(v.data, v.w, v.h, cleDe(3000 + s * 4 + k)));
  // F2 marque d'un AUTRE vendeur : la même photo, le même identifiant, marquée par A, lue avec la clé de B (vignette ET pleine taille)
  let croise = 0;
  for (let s = 0; s < bases.length; s++) {
    const A = cleDe(4000 + s), id = 5000 + s, mA = marquer(bases[s], A, id, 3), vA = etude(mA), fA = J(mA, 90);
    for (let k = 0; k < 12; k++) { const B = cleDe(4100 + s * 12 + k); compte('autre vendeur', K.lireMarqueV3(vA.data, vA.w, vA.h, B)); croise++; }
    if (s < 6) { compte('autre vendeur (pleine taille)', K.lireMarqueV3(fA.data, fA.w, fA.h, cleDe(4500 + s))); croise++; }
    const r = K.lireMarqueV3(vA.data, vA.w, vA.h, A); compte('vendeur lui-même', r, id);
  }
  // F3 photos marquées en version 1 et 2 : la version 3 n'y lit JAMAIS rien (ni de la même clé, ni d'une autre)
  let v12 = 0;
  for (let s = 0; s < 12; s++) { const cle = cleDe(6000 + s);
    for (const ver of [1, 2]) { const m = marquer(bases[s], cle, 7000 + s, ver);
      for (const im of [J(m, 90), etude(m)]) { compte('v' + ver + ' lue en v3', K.lireMarqueV3(im.data, im.w, im.h, cle, { recadrage: im.w < 300 })); v12++; } } }
  // F4 le décodeur seul : des coefficients de bruit, porte de synchro FORCÉE ouverte (2 et 3 « photos »)
  const g = O.rnd(99); const gauss = () => Math.sqrt(-2 * Math.log(g() + 1e-12)) * Math.cos(2 * Math.PI * g());
  for (let t = 0; t < 150; t++) { const n = 2 + (t % 2), l = [];
    for (let i = 0; i < n; i++) { const v = [3]; for (let k = 0; k < 96; k++) v.push(gauss()); l.push(v); }
    const id = K.accordV3(l, cleDe(8000 + t)); compte('bruit au décodeur', id == null ? null : { etat: 'lu', id }); }
  // F5 photos marquées puis CORROMPUES (bruit fort) : l'identifiant juste, ou rien — jamais un autre
  let corrJustes = 0, corr = 0;
  for (let s = 0; s < 16; s++) { const cle = cleDe(8500 + s), id = 9000 + s, v = etude(marquer(bases[s], cle, id, 3));
    for (const sig of [3, 6, 10, 16]) { const c = copie(v), r = O.rnd(s * 31 + sig); for (let i = 0; i < c.data.length; i += 4) { const e = (r() + r() + r() - 1.5) * 2 * sig; for (let k = 0; k < 3; k++) c.data[i + k] = c.data[i + k] + e; }
      const x = K.lireMarqueV3(c.data, c.w, c.h, cle); compte('corrompue', x, id); corr++; if (lu(x, id)) corrJustes++; } }
  console.log(`   témoins : ${temoins} (sans marque 480, autre vendeur ${croise}, v1/v2 ${v12}, décodeur 150, corrompues ${corr} dont ${corrJustes} encore lues justes)`);
  dit(temoins >= 1000 && faux === 0, `F1 · 0 lecture fausse sur ${temoins} témoins`, faux ? JSON.stringify(fauxDe) : null);
  dit(croise >= 360 && !fauxDe['autre vendeur'] && !fauxDe['autre vendeur (pleine taille)'], `F2 · la photo d'un vendeur ne se lit JAMAIS avec la clé d'un autre (${croise} essais, même photo, même identifiant)`);
  dit(!fauxDe['v1 lue en v3'] && !fauxDe['v2 lue en v3'], `F3 · la version 3 ne lit jamais une photo marquée en version 1 ou 2 (${v12} essais)`);

  // ── C : compatibilité ───────────────────────────────────────────────────────────────────────────────────────────────
  {
    const cle = cleDe(10), o = O.photo(10, [1080, 1350]);
    const m1 = J(marquer(o, cle, 1111, 1), 92), m2 = J(marquer(o, cle, 2222, 2), 92);
    const r1 = K.lireMarqueCle(m1.data, m1.w, m1.h, cle), r2 = K.lireMarqueCle(m2.data, m2.w, m2.h, cle);
    dit(lu(r1, 1111) && r1.version === 1, 'C1 · une photo marquée en version 1 se lit toujours', JSON.stringify({ etat: r1.etat, id: r1.id }));
    dit(lu(r2, 2222) && r2.version === 2, 'C2 · une photo marquée en version 2 se lit toujours', JSON.stringify({ etat: r2.etat, id: r2.id }));
    const m3 = J(marquer(o, cle, 3333), 92), r3 = K.lireMarqueCle(m3.data, m3.w, m3.h, cle);
    dit(lu(r3, 3333) && r3.version === 3, 'C3 · la version 3 (par défaut) se lit, et d\'abord', JSON.stringify({ etat: r3.etat, id: r3.id, v: r3.version }));
  }

  // ── E : l'e-mail de vente (la même règle côté serveur, la même clé) ────────────────────────────────────────────────
  if (LIB) {
    const p = P[1], v = J(boite(J(largeur(J(p.m, 84), 800), 80), 150, 210), 85), octets = enc(v, 85);
    const fiches = { f1: { id: 'f1', numero: '42', marquees: true, marqueId: p.id }, f2: { id: 'f2', numero: '43', marquees: true, marqueId: p.id + 1 } };
    const url = 'https://images1.vinted.net/t/01_aaaa_bbbbbbbbbbbbbbbb/150x210/ccccdddd.jpeg?s=0123456789';
    const r = await LIB.numeroParMarque(url, { lireCle: async () => p.cle, lireFiches: async () => fiches, telecharger: async () => Buffer.from(octets) });
    dit(r.etat === 'relie' && r.numero === '42' && r.marqueId === p.id, 'E1 · vente par e-mail : la vignette v3 relie SON N° (la règle de src/, la clé du vendeur)', JSON.stringify(r));
    const r2 = await LIB.numeroParMarque(url, { lireCle: async () => P[2].cle, lireFiches: async () => fiches, telecharger: async () => Buffer.from(octets) });
    dit(r2.etat !== 'relie', 'E2 · la même vignette, reçue par un AUTRE vendeur (sa clé) ⇒ rien', JSON.stringify(r2));
  }
  fin();
})().catch((e) => { dit(false, 'a levé', (e && e.stack) || e); fin(); });

function fin() {
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — ${Math.round((Date.now() - T0) / 1000)} s`);
  process.exit(ko ? 1 : 0);
}
