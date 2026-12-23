// ════════════════════════════════════════════════════════════════════════════
//  LE FILIGRANE APRÈS CE QUE VINTED FAIT AUX PHOTOS (22 déc. 2026, lot filigrane-reconnu)
//  Julien : « l'extension ne reconnaît pas le filigrane, c'est peut-être parce que Vinted modifie les photos ? »
//  Une MESURE, pas une supposition : N photos INVENTÉES (procédurales, aucune vraie photo — le dépôt est public), chacune SA
//  clé et SON identifiant, marquées par la VRAIE règle (src/enAttente/filigraneCle.js, la version posée par défaut), puis
//  chaque transformation de la chaîne de Vinted, puis la VRAIE lecture (`lireMarqueCle`, celle que l'extension exécute sur
//  l'image téléchargée). Le WebP est encodé ET décodé par le Chromium du banc (le même codec que le navigateur).
//  Rend un tableau transformation → taux de lecture juste PAR PHOTO et PAR ANNONCE (3 photos du même article, combinées par la
//  VRAIE règle `accordMarques` : c'est ainsi que l'extension décide), et le nombre de lectures FAUSSES (doit être 0).
//  (22 déc., reprise) Les étapes communes d'une photo sont calculées UNE fois (JPEG 92, largeur 800…) : le banc tient en
//  quelques minutes au lieu d'une heure ; il ne prend PAS le verrou des bancs de rendu (aucun port, aucune page de l'app).
//    node scripts/bancs/filigrane-vinted-chaine.cjs            (N=50)
//    N=20 node scripts/bancs/filigrane-vinted-chaine.cjs        (plus court)
//    AUDIT_RACINE=<arbre> …                                     (mesure un autre code, §6.1)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (23 déc., train app 6) la garde réseau, chargée par le banc lui-même (audit-garde-bancs G1)
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE || path.join(__dirname, '..', '..');
const N = Math.max(3, Math.ceil((Number(process.env.N) || 60) / 3) * 3);   // des annonces de 3 photos

(async () => {
  const O = require(path.join(__dirname, '..', '_filigrane-outils.cjs'));
  const jpeg = require(path.join(__dirname, '..', '..', 'node_modules', 'jpeg-js'));
  const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
  const K = await import(pathToFileURL(path.join(RACINE, 'src', 'enAttente', 'filigraneCle.js')).href);
  const enc = (im, q) => jpeg.encode({ data: Buffer.from(im.data.buffer, im.data.byteOffset, im.data.length), width: im.w, height: im.h }, q).data;
  const dec = (b) => { const d = jpeg.decode(b, { useTArray: true, formatAsRGBA: true }); return { w: d.width, h: d.height, data: new Uint8ClampedArray(d.data.buffer, d.data.byteOffset, d.data.length) }; };
  const J = (im, q) => dec(enc(im, q));
  const largeur = (im, W) => (im.w <= W ? im : O.redim(im, W, Math.round(im.h * W / im.w)));
  const boite = (im, bw, bh) => { const k = Math.min(bw / im.w, bh / im.h, 1); return O.redim(im, Math.max(1, Math.round(im.w * k)), Math.max(1, Math.round(im.h * k))); };
  const recadrer = (im, f) => { const W = im.w - Math.round(im.w * f), H = im.h - Math.round(im.h * f), dx = Math.round(im.w * f * 0.3), dy = Math.round(im.h * f * 0.7), out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) out.set(im.data.subarray(((y + dy) * im.w + dx) * 4, ((y + dy) * im.w + dx + W) * 4), y * W * 4); return { w: W, h: H, data: out }; };
  // Recadrage au format 3:4 (centré), comme une app qui impose son cadre.
  const cadre34 = (im) => { const H = Math.min(im.h, Math.round(im.w * 4 / 3)), W = Math.min(im.w, Math.round(H * 3 / 4)), dx = (im.w - W) >> 1, dy = (im.h - H) >> 1, out = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) out.set(im.data.subarray(((y + dy) * im.w + dx) * 4, ((y + dy) * im.w + dx + W) * 4), y * W * 4); return { w: W, h: H, data: out }; };
  const copie = (im) => ({ w: im.w, h: im.h, data: new Uint8ClampedArray(im.data) });
  const cleDe = (s) => { const r = O.rnd(s * 104729 + 7); let c = ''; for (let i = 0; i < 64; i++) c += Math.floor(r() * 16).toString(16); return c; };

  const lancer = () => chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--no-sandbox'] }).catch(() => chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] }));
  let nav = await lancer();
  let pg = await nav.newPage();
  // Un onglet tué sous la pression mémoire laisse `evaluate` sans réponse : 90 s au plus, puis un navigateur neuf et un nouvel essai.
  const avecDelai = (p, ms) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('délai')), ms))]);
  // WebP : encodé puis décodé par le navigateur (canvas.toBlob / createImageBitmap), aucune bibliothèque d'à côté.
  const webp = async (im, q) => {
    for (let essai = 0; ; essai++) {
      try { return await avecDelai(webpUn(im, q), 90000); }
      catch (e) { if (essai >= 2) throw e; console.log('   (navigateur relancé : ' + String(e && e.message || e).slice(0, 60) + ')'); try { await nav.close(); } catch (_) {} nav = await lancer(); pg = await nav.newPage(); }
    }
  };
  const webpUn = async (im, q) => {
    const b64 = Buffer.from(im.data.buffer, im.data.byteOffset, im.data.length).toString('base64');
    const r = await pg.evaluate(async ([b64, w, h, q]) => {
      const bin = atob(b64), px = new Uint8ClampedArray(bin.length); for (let i = 0; i < bin.length; i++) px[i] = bin.charCodeAt(i);
      const c = new OffscreenCanvas(w, h); c.getContext('2d').putImageData(new ImageData(px, w, h), 0, 0);
      const blob = await c.convertToBlob({ type: 'image/webp', quality: q });
      const bmp = await createImageBitmap(blob); const c2 = new OffscreenCanvas(bmp.width, bmp.height); const x = c2.getContext('2d'); x.drawImage(bmp, 0, 0);
      const d = x.getImageData(0, 0, bmp.width, bmp.height).data; let s = ''; for (let i = 0; i < d.length; i += 8192) s += String.fromCharCode.apply(null, d.subarray(i, i + 8192));
      return { w: bmp.width, h: bmp.height, b64: btoa(s), type: blob.type };
    }, [b64, im.w, im.h, q / 100]);
    if (r.type !== 'image/webp') throw new Error('le navigateur n’encode pas le WebP');
    const buf = Buffer.from(r.b64, 'base64'); return { w: r.w, h: r.h, data: new Uint8ClampedArray(buf.buffer, buf.byteOffset, buf.length) };
  };

  // La photo telle que VRM la rend (marquée, JPEG 92), puis chaque chaîne. L'EXIF : la marque est DANS les pixels ; jpeg-js
  // n'écrit aucune métadonnée — retirer l'EXIF ne change aucun pixel (rien à mesurer de plus que la ligne « référence »).
  // Chaque chaîne reçoit `c` : la photo marquée et ses étapes communes, calculées une fois (memo).
  const ctxPhoto = (m) => { const memo = new Map(); const M = (k, f) => (memo.has(k) ? memo.get(k) : (memo.set(k, f()), memo.get(k)));
    const c = { m, get b92() { return M('b92', () => J(m, 92)); }, l: (W) => M('l' + W, () => largeur(c.b92, W)) }; return c; };
  // L'EXIF : un vrai segment APP1 (« Exif ») inséré dans le fichier JPEG puis retiré octet par octet — la marque est DANS les
  // pixels, le fichier décodé doit être identique.
  const avecExif = (b) => { const seg = Buffer.concat([Buffer.from([0xFF, 0xE1, 0x00, 0x16]), Buffer.from('Exif\0\0', 'binary'), Buffer.alloc(14, 7)]); return Buffer.concat([b.subarray(0, 2), seg, b.subarray(2)]); };
  const sansApp1 = (b) => { const out = [b.subarray(0, 2)]; let i = 2; while (i + 4 <= b.length && b[i] === 0xFF && b[i + 1] >= 0xE0 && b[i + 1] <= 0xEF) { const L = b.readUInt16BE(i + 2); if (b[i + 1] !== 0xE1) out.push(b.subarray(i, i + 2 + L)); i += 2 + L; } out.push(b.subarray(i)); return Buffer.concat(out); };
  const CHAINES = [
    ['référence : la photo de VRM (JPEG 92)', (c) => c.b92],
    ['EXIF ajouté puis retiré (fichier)', (c) => dec(sansApp1(avecExif(Buffer.from(enc(c.m, 92)))))],
    ['JPEG 85, pleine taille', (c) => J(c.b92, 85)],
    ['JPEG 70, pleine taille', (c) => J(c.b92, 70)],
    ['JPEG 85, largeur 1600', (c) => J(c.l(1600), 85)],
    ['JPEG 80, largeur 1024', (c) => J(c.l(1024), 80)],
    ['JPEG 75, largeur 800 (f800)', (c) => J(c.l(800), 75)],
    ['JPEG 70, largeur 800', (c) => J(c.l(800), 70)],
    ['WebP 75, largeur 800 (f800 servie en WebP)', async (c) => webp(c.l(800), 75)],
    ['WebP 75, largeur 1024', async (c) => webp(c.l(1024), 75)],
    ['WebP 75, largeur 1600', async (c) => webp(c.l(1600), 75)],
    ['app téléphone (1600 JPEG 80) puis f800 WebP 75', async (c) => webp(largeur(J(c.l(1600), 80), 800), 75)],
    ['recadrage 3 % puis f800 JPEG 75', (c) => J(largeur(recadrer(c.b92, 0.03), 800), 75)],
    ['recadrage 8 % puis f800 JPEG 75', (c) => J(largeur(recadrer(c.b92, 0.08), 800), 75)],
    ['cadre 3:4 imposé puis f800 WebP 75', async (c) => webp(largeur(cadre34(c.b92), 800), 75)],
    ['miniature 310 px JPEG 80 (liste, f310)', (c) => J(boite(J(c.l(800), 80), 310, 430), 80)],
    ['miniature 150 × 210 JPEG 80 (e-mail)', (c) => J(boite(J(c.l(800), 80), 150, 210), 80)],
  ];
  // N photos = N/3 annonces : chaque annonce SA clé et SON identifiant, 3 photos différentes du même article.
  const P = [];
  for (let s = 0; s < N; s++) { const a = Math.floor(s / 3); P.push({ s, a, cle: cleDe(1000 + a), id: 1 + ((a * 2654435761 + 99) >>> 12) % ((1 << 20) - 2) }); }
  const res = CHAINES.map(() => ({ ok: 0, faux: 0, ms: 0, ann: new Map() }));
  let posees = 0;
  for (const p of P) {
    const o = O.photo(100 + p.s), m = copie(o);
    if (!K.poserMarqueCle(m.data, m.w, m.h, { cle: p.cle, id: p.id })) continue;
    posees++;
    const c = ctxPhoto(m);
    for (let k = 0; k < CHAINES.length; k++) {
      const t0 = Date.now(); const v = await CHAINES[k][1](c), t = Date.now();
      if (process.env.DETAIL) console.log(`     ${k} ${CHAINES[k][0]} : ${t - t0} ms`);
      const r = K.lireMarqueCle(v.data, v.w, v.h, p.cle);
      res[k].ms += Date.now() - t;
      if (r && r.etat === 'lu' && r.id === p.id) res[k].ok++; else if (r && r.etat === 'lu') res[k].faux++;
      if (k === 6 && p.s === 0) console.log(`   (f800 : ${v.w} × ${v.h} px)`);
      const g = res[k].ann.get(p.a) || { cle: p.cle, id: p.id, l: [] }; g.l.push(r || { etat: 'rien' }); res[k].ann.set(p.a, g);
    }
    if ((p.s + 1) % 10 === 0) console.log(`   … ${p.s + 1}/${N} photos`);
  }
  // PAR ANNONCE : la décision de l'extension (`accordMarques` sur les lectures de ses photos).
  for (const r of res) { r.annOk = 0; r.annFaux = 0; r.annN = 0;
    for (const g of r.ann.values()) { r.annN++; const d = K.accordMarques(g.l, g.cle); if (d && d.id === g.id) r.annOk++; else if (d && d.id != null) r.annFaux++; } }
  // Témoins : les mêmes photos SANS marque, passées par f800 WebP — aucune ne doit se lire.
  let fauxTemoins = 0;
  for (const p of P.slice(0, Math.min(N, 20))) { const v = await webp(largeur(J(O.photo(100 + p.s), 92), 800), 75); const r = K.lireMarqueCle(v.data, v.w, v.h, p.cle); if (r && r.etat === 'lu') fauxTemoins++; }
  await nav.close();
  console.log(`\nversion posée : ${K.VERSION_MARQUE} · ${posees}/${N} photos marquées (1080 à 2000 px)\n`);
  console.log('| transformation | photo lue juste | annonce reconnue (3 photos) | lue fausse | lecture |');
  console.log('|---|---|---|---|---|');
  const pc = (a, b) => `${a}/${b} (${Math.round(100 * a / Math.max(1, b))} %)`;
  CHAINES.forEach(([nom], c) => console.log(`| ${nom} | ${pc(res[c].ok, posees)} | ${pc(res[c].annOk, res[c].annN)} | ${res[c].faux + res[c].annFaux} | ${Math.round(res[c].ms / Math.max(1, posees))} ms |`));
  console.log(`\ntémoins sans marque (f800 WebP 75) lus : ${fauxTemoins}/${Math.min(N, 20)}`);
  const faux = res.reduce((a, r) => a + r.faux + r.annFaux, 0) + fauxTemoins;
  process.exit(faux ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
