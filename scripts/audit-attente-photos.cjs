#!/usr/bin/env node
// AUDIT « LES PHOTOS D'UN ARTICLE EN ATTENTE, MODIFIABLES » (2 déc. 2026, lot attente-photos) — Julien : « Ici je veux pouvoir
// modifier et ajouter des photos » (la feuille « Article en attente »).
// EXÉCUTE src/studioPhoto.js (`reecrireDossier`, `lireStudioTout`) et src/enAttente/dossierPhotos.js sur une base SIMULÉE
// (comparer-et-échanger sur `data.rev`, comme PostgREST), données INVENTÉES, puis la marque à clé RÉELLE
// (src/enAttente/filigraneCle.js) sur des pixels inventés, puis lit le code :
//   R1  12 photos (une page) : couverture, déplacer, retirer, ajouter — chaque AUTRE photo gardée, une seule écriture ;
//   R2  25 photos (deux pages) : la couverture prise en page 2, un retrait en page 1 (tout glisse d'une page) — 25 / 24 photos,
//       aucune en double, aucune page de secours restée pleine ;
//   R3  une lecture ratée n'écrit RIEN ;
//   R4  l'écriture coupée à CHAQUE écriture possible (1re, 2e, …) : aucune photo perdue, aucune en double à la relecture ;
//       le geste suivant remet le dossier propre ;
//   R5  un autre appareil a changé la page entre la lecture et l'écriture : `conflit`, sa photo reste ;
//   R6  la garde refuse une liste qui perd / change / double une AUTRE photo ;
//   R7  la marque : une photo ajoutée à un dossier marqué reçoit SA marque (lue : l'identifiant du dossier) ; dossier marqué avant
//       la clé ⇒ l'ancienne marque N° (lue) ; pas de clé ⇒ refus ; dossier pas marqué ⇒ rien posé ;
//   R8  la fiche suit : ordre du dépôt = ordre du dossier, couverture = la 1re ; le N° jamais écrit ;
//   R9  l'écran : PhotosArticle chargé à la demande (jamais au démarrage), passe par `reecrireDossier` + `changerPar`, prépare et marque
//       les photos ajoutées (et leur original) par `marqueAPoser` / `marquerNouvelles`, relit la marque, aucun réglage à la main,
//       la préparation pas à pas partagée avec « Préparer mes photos » ;
//   R10 la préparation automatique PRUDENTE (src/enAttente/autoPhoto.js) mesurée sur des images inventées : SSIM des formes, PSNR,
//       pixels écrasés, saturation, teinte, aucun recadrage ; `CROPS=dossier` écrit les recadrages à 100 % avant / après ;
//   R11 20 photos au plus (le plafond du dépôt Vinted) : de 6 à 20 en ajoutant, au-delà l'ajout est refusé entier, rien écrit.
// `--mutation=<nom>` affaiblit UNE règle dans une copie des sources ⇒ ce banc doit être rouge :
//   secours (pas de pages de secours) · lecture (lecture ratée = dossier vide) · garde (garde qui laisse tout passer)
//   · marque (aucune marque posée) · doublons (relecture sans dédoublonnage) · conflit (page écrite sans vérifier ce qu'elle contient)
//   · garde-auto (la préparation gardée sans ses mesures) · gain-fort (la pente du studio, ×2,2) · plafond (l'ajout sans plafond).
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

// Les sources, copiées (mutation appliquée) dans un dossier temporaire : le banc importe la COPIE.
const FICHIERS = ['src/studioPhoto.js', 'src/serie/masqueFiable.js', 'src/studioStockage.js', 'src/ligneCas.js', 'src/fusionNuage.js', 'src/enAttente/dossierPhotos.js', 'src/enAttente/filigraneCle.js', 'src/enAttente/filigrane.js', 'src/studioDetourage.js', 'src/enAttente/autoPhoto.js', 'src/ameliorerPhoto.js', 'src/depot/regles.js', 'src/publier/catalogueVinted.js', 'src/filigraneRegle.js'];   // (train 7) regles.js importe le catalogue (#2325)
const MUTATIONS = {
  secours: ['src/studioPhoto.js', 'const secours = bouge.length ? decouperPages(bouge) : [];', 'const secours = [];'],
  lecture: ['src/studioPhoto.js', "  const lu = await lireStudioTout(base, cle);\n  if (!lu) return { ok: false, raison: 'lecture' };\n  let apres", "  const lu = (await lireStudioTout(base, cle)) || { photos: [], parPage: [], kMax: 0 };\n  let apres"],
  garde: ['src/enAttente/dossierPhotos.js', 'export function gardeOp(avant, apres, op) {', 'export function gardeOp(avant, apres, op) { return true;'],
  marque: ['src/enAttente/dossierPhotos.js', "  if (!fiche || !fiche.marquees) return { type: 'aucune' };", "  return { type: 'aucune' };"],
  doublons: ['src/studioPhoto.js', 'if (id && vus.has(id)) continue;', ''],
  'garde-auto': ['src/enAttente/autoPhoto.js', 'export const mesureSure = (m) => !!m &&', 'export const mesureSure = (m) => true || !!m &&'],
  'gain-fort': ['src/enAttente/autoPhoto.js', 'export const GAIN_AUTO = 1.25;', 'export const GAIN_AUTO = 2.2;'],
  plafond: ['src/enAttente/dossierPhotos.js', 'return n.length && l.length + n.length <= PHOTOS_ARTICLE_MAX ? [...l, ...n] : null;', 'return n.length ? [...l, ...n] : null;'],
  conflit: ['src/studioPhoto.js', 'if (!memes(l.map(idDe), attendu)) { conflit = true; return false; }', ''],
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-attente-photos-'));
try {
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  for (const f of FICHIERS) { const d = path.join(tmp, f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(R, f), d); }
  if (MUT) {
    const m = MUTATIONS[MUT]; if (!m) { console.error('mutation inconnue : ' + MUT); process.exit(2); }
    const d = path.join(tmp, m[0]); const s = fs.readFileSync(d, 'utf8');
    if (!s.includes(m[1])) { console.error('mutation introuvable dans la source : ' + MUT); process.exit(2); }
    fs.writeFileSync(d, s.replace(m[1], m[2]));
  }
} catch (e) { console.error('❌ sources introuvables (' + e.message + ')'); console.log('\n1 rouge(s)'); process.exit(1); }
const url = (f) => JSON.stringify(require('url').pathToFileURL(path.join(tmp, f)).href);

const code = `
  const S = await import(${url('src/studioPhoto.js')});
  const D = await import(${url('src/enAttente/dossierPhotos.js')});
  const K = await import(${url('src/enAttente/filigraneCle.js')});
  const F = await import(${url('src/enAttente/filigrane.js')});
  const base = { url: 'http://banc', auth: (x) => ({ ...(x || {}) }), withOwner: (o) => o };
  // LA BASE SIMULÉE : app_data { id → data }, PATCH gardé par data->>rev (PostgREST), POST 409 si la ligne existe.
  let lignes = {}, ecritures = 0, panneLecture = false, couperA = 0, avantEcriture = null;
  const rep = (s, b) => ({ ok: s < 300, status: s, json: async () => b, text: async () => JSON.stringify(b), headers: { get: () => null } });
  globalThis.fetch = async (u0, o = {}) => {
    const u = decodeURIComponent(String(u0)); const meth = o.method || 'GET';
    if (meth === 'GET') {
      const like = /id=like\\.([\\w]+)\\*/.exec(u), eq = /id=eq\\.([\\w]+)/.exec(u);
      const ou = /or=\\(id\\.eq\\.([\\w]+),id\\.like\\.([\\w\\\\]+)\\*\\)/.exec(u); if (ou) ou[2] = ou[2].replace(/\\\\/g, "");   // (7 déc.) la ligne exacte + ses pages _s* (src/studioPhoto.js)
      if (panneLecture && ou) return rep(500, {});
      if (ou) return rep(200, Object.entries(lignes).filter(([k]) => k === ou[1] || k.startsWith(ou[2])).map(([id, d]) => ({ id, photos: d.photos })));
      if (panneLecture && like) return rep(500, {});   // la relecture du dossier rate ; la page, elle, se lirait
      if (like) return rep(200, Object.entries(lignes).filter(([k]) => k.startsWith(like[1])).map(([id, d]) => ({ id, photos: d.photos })));
      if (eq) return rep(200, lignes[eq[1]] ? [{ id: eq[1], data: JSON.parse(JSON.stringify(lignes[eq[1]])) }] : []);
      return rep(200, []);
    }
    ecritures++;
    if (avantEcriture) { const f = avantEcriture; avantEcriture = null; f(); }
    if (couperA && ecritures >= couperA) return rep(503, {});
    const corps = JSON.parse(o.body || '{}');
    if (meth === 'POST') { const l = Array.isArray(corps) ? corps[0] : corps; if (lignes[l.id]) return rep(409, {}); lignes[l.id] = l.data; return rep(201, [l]); }
    const eq = /id=eq\\.([\\w]+)/.exec(u); const rv = /data->>rev=(eq\\.(\\d+)|is\\.null)/.exec(u);
    const cur = lignes[eq[1]]; const revCur = cur && Number.isSafeInteger(cur.rev) ? cur.rev : null;
    const attendu = rv && rv[2] != null ? Number(rv[2]) : null;
    if (!cur || revCur !== attendu) return rep(200, []);
    lignes[eq[1]] = corps.data; return rep(200, [{ id: eq[1] }]);
  };
  const ph = (i, p = 'p') => ({ id: p + i, img: 'data:image/jpeg;base64,' + p + i, at: '2026-12-02T09:00:00.000Z' });
  const poser = (cle, photos) => { for (const k of Object.keys(lignes)) if (k === 'studio_photos_' + cle || k.startsWith('studio_photos_' + cle + '_s')) delete lignes[k];
    S.decouperPages(photos).forEach((pg, i) => { lignes[i ? 'studio_photos_' + cle + '_s' + (i + 1) : 'studio_photos_' + cle] = { numero: cle, photos: pg, rev: 3 }; }); };
  const ids = async (cle) => { const t = await S.lireStudioTout(base, cle); return t ? t.photos.map((p) => p.id) : null; };
  const brut = (cle) => Object.entries(lignes).filter(([k]) => k === 'studio_photos_' + cle || k.startsWith('studio_photos_' + cle + '_s')).flatMap(([, d]) => (d.photos || []).map((p) => p.id));
  const op = (cle, o) => S.reecrireDossier(base, cle, cle, D.changerPar(o));
  const out = {};

  // R1 — une page (12 photos).
  const douze = Array.from({ length: 12 }, (_, i) => ph(i));
  poser('31', douze); let e0 = ecritures;
  const c1 = await op('31', { type: 'couverture', id: 'p6' }); out.r1couv = { ok: c1.ok, ids: (await ids('31')).join(','), ecr: ecritures - e0 };
  await op('31', { type: 'deplacer', id: 'p0', vers: 11 }); out.r1dep = (await ids('31')).join(',');
  await op('31', { type: 'retirer', id: 'p3' }); out.r1ret = (await ids('31')).join(',');
  await op('31', { type: 'ajouter', nouvelles: [ph(0, 'n'), ph(1, 'n')] }); out.r1aj = (await ids('31')).join(',');
  out.r1img = (await S.lireStudioTout(base, '31')).photos.every((p) => p.img === 'data:image/jpeg;base64,' + p.id);

  // R2 — deux pages (25 photos).
  const vingtCinq = Array.from({ length: 25 }, (_, i) => ph(i));
  poser('32', vingtCinq);
  const c2 = await op('32', { type: 'couverture', id: 'p23' });
  out.r2couv = { ok: c2.ok, ids: (await ids('32')).join(','), brut: brut('32').length, p1: (lignes.studio_photos_32.photos || []).length, s3: lignes.studio_photos_32_s3 ? (lignes.studio_photos_32_s3.photos || []).length : 0 };
  poser('33', vingtCinq);
  const r2r = await op('33', { type: 'retirer', id: 'p2' }); out.r2ret = { ok: r2r.ok, ids: (await ids('33')).join(','), brut: brut('33').length };

  // R3 — lecture ratée.
  poser('34', douze); panneLecture = true; e0 = ecritures;
  const r3 = await op('34', { type: 'retirer', id: 'p1' }); const r3b = await op('34', { type: 'ajouter', nouvelles: [ph(7, 'n')] }); panneLecture = false;
  out.r3 = { ok: r3.ok || r3b.ok, raison: r3.raison + '/' + r3b.raison, ecr: ecritures - e0, ids: (await ids('34')).length };

  // R4 — coupée à chaque écriture possible.
  out.r4 = [];
  for (const [nom, o] of [['couverture', { type: 'couverture', id: 'p23' }], ['retirer', { type: 'retirer', id: 'p2' }], ['deplacer', { type: 'deplacer', id: 'p21', vers: 1 }]]) {
    for (let n = 1; n <= 6; n++) {
      poser('35', vingtCinq); e0 = ecritures; couperA = e0 + n;
      const r = await op('35', o); couperA = 0;
      const l = await ids('35'); const voulu = o.type === 'retirer' ? 24 : 25;
      const perdues = vingtCinq.map((p) => p.id).filter((x) => x !== (o.type === 'retirer' ? o.id : '') && !l.includes(x));
      const suite = await op('35', { type: 'couverture', id: 'p24' });
      const l2 = await ids('35');
      out.r4.push({ nom, n, ok: r.ok, perdues: perdues.length, doublons: l.length - new Set(l).size, suite: suite.ok, propre: brut('35').length === l2.length && l2.length >= voulu - (r.ok ? 0 : 0) && new Set(l2).size === l2.length });
      if (r.ok) break;
    }
  }

  // R5 — un autre appareil écrit la page entre la lecture et l'écriture.
  poser('36', douze);
  avantEcriture = () => { const d = lignes.studio_photos_36; lignes.studio_photos_36 = { ...d, photos: [...d.photos, ph(99, 'autre')], rev: d.rev + 1 }; };
  const r5 = await op('36', { type: 'couverture', id: 'p5' }); avantEcriture = null;
  const l5 = await ids('36'); out.r5 = { ok: r5.ok, raison: r5.raison, autre: l5.includes('autre99'), n: l5.length };

  // R6 — la garde.
  const av = douze.slice();
  out.r6 = {
    perd: D.gardeOp(av, av.filter((p) => p.id !== 'p4').slice(1), { type: 'retirer', id: 'p0' }),
    change: D.gardeOp(av, av.map((p) => (p.id === 'p2' ? { ...p, img: 'data:image/jpeg;base64,autre' } : p)), { type: 'couverture', id: 'p2' }),
    double: D.gardeOp(av, [...av, av[3]], { type: 'deplacer', id: 'p3', vers: 1 }),
    ajouteEnDouble: D.gardeOp(av, [...av, ph(1, 'n'), ph(2, 'n')], { type: 'ajouter', nouvelles: [ph(1, 'n')] }),
    bon: D.gardeOp(av, D.appliquerOp(av, { type: 'couverture', id: 'p7' }), { type: 'couverture', id: 'p7' }),
    originalAutre: D.gardeOp(av, av.map((p) => (p.id === 'p1' ? { ...p, img: 'data:image/jpeg;base64,r' } : p)), { type: 'original', id: 'p2' }),
    original: (() => { const l = av.map((p) => (p.id === 'p2' ? { ...p, img: 'data:image/jpeg;base64,prep', original: p.img } : p)); const o = { type: 'original', id: 'p2' }; const a = D.appliquerOp(l, o); return !!a && D.gardeOp(l, a, o) && a[2].img === av[2].img && !a[2].original; })(),
  };

  // R7 — la marque, sur des pixels inventés (un dégradé bruité, 360 × 480).
  const image = () => { const w = 360, h = 480, d = new Uint8ClampedArray(w * h * 4); let s = 7;
    for (let i = 0; i < w * h; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = 90 + ((i % w) * 120 / w) + (s % 40); d[i * 4] = v; d[i * 4 + 1] = v * 0.9; d[i * 4 + 2] = v * 0.8; d[i * 4 + 3] = 255; }
    return { w, h, data: d }; };
  const cle = 'a1'.repeat(32);
  const marquerCle = async (imgs, { cle: c, id }) => imgs.map((im) => { const x = { ...im, data: new Uint8ClampedArray(im.data) }; return K.poserMarqueCle(x.data, x.w, x.h, { cle: c, id }) ? x : null; });
  const marquerNum = async (imgs, { numero }) => imgs.map((im) => { const x = { ...im, data: new Uint8ClampedArray(im.data) }; return F.poserFiligrane(x.data, x.w, x.h, numero) ? x : null; });
  const fn = { cle: marquerCle, numero: marquerNum };
  const m1 = await D.marquerNouvelles([image(), image()], D.marqueAPoser({ numero: '287', marquees: true, marqueId: 4242 }, cle), fn);
  const lus = m1.ok ? m1.imgs.map((x) => K.lireMarqueCle(x.data, x.w, x.h, cle)) : [];
  const m2 = await D.marquerNouvelles([image()], D.marqueAPoser({ numero: '287', marquees: true }, cle), fn);
  const lu2 = m2.ok ? F.lireFiligraneImage(m2.imgs[0].data, m2.imgs[0].w, m2.imgs[0].h) : null;
  const m3 = await D.marquerNouvelles([image()], D.marqueAPoser({ numero: '287', marquees: true, marqueId: 4242 }, null), fn);
  const brute = image(); const m4 = await D.marquerNouvelles([brute], D.marqueAPoser({ numero: '287' }, cle), fn);
  out.r7 = { cle: m1.ok && lus.length === 2 && lus.every((l) => l.etat === 'lu' && l.id === 4242), numero: !!(m2.ok && lu2 && lu2.etat === 'lu' && Number(lu2.numero) === 287),
    sansCle: m3.ok === false && m3.raison === 'cle', pasMarque: m4.ok && m4.imgs[0] === brute && !m4.marquees,
    temoin: K.lireMarqueCle(image().data, 360, 480, cle).etat };

  // R11 — 20 photos au plus (3 déc., Julien : « plus de 6, jusqu'à 20 ») : de 6 à 20 en ajoutant, puis plus rien ; un ajout qui ferait
  //   dépasser est refusé ENTIER (rien écrit), même si l'écran croyait avoir de la place (une photo ajoutée ailleurs compte).
  poser('35', Array.from({ length: 6 }, (_, i) => ph(i)));
  const a14 = await op('35', { type: 'ajouter', nouvelles: Array.from({ length: 14 }, (_, i) => ph(i, 'n')) });
  const n20 = (await ids('35')).length; e0 = ecritures;
  const a21 = await op('35', { type: 'ajouter', nouvelles: [ph(0, 'z')] });
  poser('36', Array.from({ length: 18 }, (_, i) => ph(i)));
  const e1 = ecritures; const a3 = await op('36', { type: 'ajouter', nouvelles: [ph(0, 'z'), ph(1, 'z'), ph(2, 'z')] });
  out.r11 = { max: D.PHOTOS_ARTICLE_MAX, a14: a14.ok, n20, a21: a21.ok ? 'ok' : a21.raison, ecr21: ecritures - e0, n21: (await ids('35')).length,
    a3: a3.ok ? 'ok' : a3.raison, ecr3: ecritures - e1, n3: (await ids('36')).length, place: [D.placeLibre(6), D.placeLibre(20), D.placeLibre(25)].join(',') };

  // R8 — la fiche.
  const fa = D.ficheApres({ id: 'e1', numero: '287', depot: { photos: ['p0', 'p1'], couverture: 'p0', modele: 'x' }, empreintes: [] }, [ph(5), ph(0), ph(1)], ['ab'.repeat(48)]);
  out.r8 = { ordre: fa.depot.photos.join(','), couv: fa.depot.couverture, garde: fa.depot.modele, numero: 'numero' in fa, emp: (fa.empreintes || []).length };
  // R10 — la préparation automatique PRUDENTE, sur des images INVENTÉES (300 × 400) ; recadrages à 100 % écrits pour être regardés.
  const AU = await import(${url('src/enAttente/autoPhoto.js')});
  const W = 300, H = 400;
  const fabriquer = (f) => { const d = new Uint8ClampedArray(W * H * 4); let s = 11; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const g = (s % 13) - 6; const c = f(x, y); const i = (y * W + x) * 4; d[i] = c[0] + g; d[i + 1] = c[1] + g; d[i + 2] = c[2] + g; d[i + 3] = 255; } return { data: d, width: W, height: H }; };
  const dans = (x, y) => ((x - W / 2) / (W * 0.38)) ** 2 + ((y - H * 0.6) / (H * 0.16)) ** 2 < 1;
  const SC = {
    terne: (x, y) => (dans(x, y) ? [70 + 20 * Math.sin(x / 9), 60, 55] : [150 - y / 20, 148 - y / 20, 145 - y / 20]),
    bonne: (x, y) => (dans(x, y) ? [20 + 30 * Math.sin(x / 9), 20, 25] : [235 - y / 40, 235 - y / 40, 232 - y / 40]),
    blanche: (x, y) => (dans(x, y) ? [238, 236, 232 + 5 * Math.sin(x / 7)] : [222 - y / 60, 222 - y / 60, 220 - y / 60]),
    nuit: (x, y) => (dans(x, y) ? (x % 37 < 2 ? [245, 240, 230] : [40, 35, 45]) : [25 + y / 40, 25 + y / 40, 30 + y / 40]),
    rouge: (x, y) => (dans(x, y) ? [150 + 20 * Math.sin(x / 9), 40, 35] : [140, 138, 135]),
  };
  out.r10 = {};
  const crops = [];
  for (const [k, f] of Object.entries(SC)) {
    const im = fabriquer(f); const avant = new Uint8ClampedArray(im.data);
    const r = AU.preparerAuto(im);
    const m = AU.mesurer(im, r.image);   // la mesure du BANC, refaite sur le résultat rendu
    out.r10[k] = { change: r.change, raison: r.raison, gain: r.gain || 1, taille: r.image.width + 'x' + r.image.height, intacte: im.data.every((v, i) => v === avant[i]),
      ssim: +m.ssim.toFixed(4), psnr: m.psnr === Infinity ? 'inf' : +m.psnr.toFixed(1), clip: +m.clipNeuf.toFixed(4), decalage: +m.decalage.toFixed(1), sat: +m.sat.toFixed(3), teinte: +m.teinte.toFixed(2) };
    crops.push([im, r.image]);
  }
  if (process.env.CROPS) {
    const fs = await import('node:fs'), zlib = await import('node:zlib'), path = await import('node:path');
    const crc = (b) => { let c = ~0; for (const x of b) { c ^= x; for (let q = 0; q < 8; q++) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1)); } return ~c >>> 0; };
    const bloc = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
    const ecrire = (fichier, w, h, px) => { const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) raw[y * (w * 3 + 1) + 1 + x * 3 + c] = px(x, y, c);
      const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
      fs.writeFileSync(fichier, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloc('IHDR', ih), bloc('IDAT', zlib.deflateSync(raw)), bloc('IEND', Buffer.alloc(0))])); };
    fs.mkdirSync(process.env.CROPS, { recursive: true });
    // Chaque ligne : AVANT | APRÈS, un recadrage 140 × 140 à 100 % autour du bord de la « chaussure » (là où un défaut se verrait).
    const C = 140, x0 = 20, y0 = 170;
    ecrire(path.join(process.env.CROPS, 'auto-100pc.png'), C * 2 + 8, crops.length * (C + 8), (x, y, c) => { const li = Math.floor(y / (C + 8)), yy = y % (C + 8); if (yy >= C) return 255; const cote = x < C ? 0 : x >= C + 8 ? 1 : -1; if (cote < 0) return 255;
      const im = crops[li][cote]; const xx = (cote ? x - C - 8 : x) + x0; return im.data[((yy + y0) * im.width + xx) * 4 + c]; });
    out.r10crops = path.join(process.env.CROPS, 'auto-100pc.png');
  }
  console.log(JSON.stringify(out));`;
let r; try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', cwd: tmp, maxBuffer: 1 << 26 }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message).slice(0, 600) }; }
fs.rmSync(tmp, { recursive: true, force: true });
let ko = 0; const dit = (c, m, x) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c ? '' : ' — ' + JSON.stringify(x === undefined ? r : x).slice(0, 700))); };
const seq = (a) => a.map((i) => 'p' + i).join(',');
const d12 = [...Array(12).keys()];
const c12 = [6, ...d12.filter((i) => i !== 6)];
const dep = [...c12.filter((i) => i !== 0), 0];
const ret = dep.filter((i) => i !== 3);
dit(r.r1couv && r.r1couv.ok && r.r1couv.ids === seq(c12) && r.r1couv.ecr === 1, 'R1 une page : la couverture en UNE écriture, chaque autre photo à sa place', r.r1couv);
dit(r.r1dep === seq(dep) && r.r1ret === seq(ret) && r.r1aj === seq(ret) + ',n0,n1' && r.r1img === true, 'R1 déplacer, retirer, ajouter à la fin : aucune autre photo touchée, chaque image intacte');
const d25 = [...Array(25).keys()];
dit(r.r2couv && r.r2couv.ok && r.r2couv.ids === seq([23, ...d25.filter((i) => i !== 23)]) && r.r2couv.brut === 25 && r.r2couv.p1 === 20 && r.r2couv.s3 === 0, 'R2 deux pages : couverture prise en page 2 — 25 photos, 20 en page 1, aucune en double, secours vidé', r.r2couv);
dit(r.r2ret && r.r2ret.ok && r.r2ret.ids === seq(d25.filter((i) => i !== 2)) && r.r2ret.brut === 24, 'R2 retrait en page 1 (tout glisse) : 24 photos, aucune en double', r.r2ret);
dit(r.r3 && r.r3.ok === false && r.r3.raison === 'lecture/lecture' && r.r3.ecr === 0 && r.r3.ids === 12, 'R3 lecture ratée ⇒ rien écrit', r.r3);
dit(Array.isArray(r.r4) && r.r4.length >= 6 && r.r4.every((x) => x.perdues === 0 && x.doublons === 0 && x.suite && x.propre), 'R4 coupée à chaque écriture : aucune photo perdue, aucune en double ; le geste suivant remet le dossier propre', r.r4);
dit(r.r5 && r.r5.ok === false && r.r5.raison === 'conflit' && r.r5.autre && r.r5.n === 13, 'R5 page changée ailleurs entre lecture et écriture ⇒ conflit, la photo de l\'autre appareil reste', r.r5);
dit(r.r6 && !r.r6.perd && !r.r6.change && !r.r6.double && !r.r6.ajouteEnDouble && r.r6.bon && !r.r6.originalAutre && r.r6.original, 'R6 la garde refuse toute liste qui perd, change ou double une autre photo', r.r6);
dit(r.r7 && r.r7.cle && r.r7.numero && r.r7.sansCle && r.r7.pasMarque && r.r7.temoin !== 'lu', 'R7 photo ajoutée à un dossier marqué : SA marque posée et LUE (clé du vendeur, id du dossier ; ancienne marque N°) ; sans clé ⇒ refus ; pas marqué ⇒ rien', r.r7);
dit(r.r8 && r.r8.ordre === 'p5,p0,p1' && r.r8.couv === 'p5' && r.r8.garde === 'x' && r.r8.numero === false && r.r8.emp === 1, 'R8 la fiche suit l\'ordre du dossier, la couverture = la 1re ; le N° n\'est jamais écrit', r.r8);

// R9 — l'écran (lu, commentaires retirés).
dit(r.r11 && r.r11.max === 20 && r.r11.a14 && r.r11.n20 === 20 && r.r11.a21 === 'refus' && r.r11.ecr21 === 0 && r.r11.n21 === 20 && r.r11.a3 === 'refus' && r.r11.ecr3 === 0 && r.r11.n3 === 18 && r.r11.place === '14,0,0',
  'R11 de 6 à 20 photos en ajoutant ; au-delà de 20, l\'ajout est refusé entier (rien écrit, aucune photo perdue)', r.r11);
const R10 = r.r10 || {}; const CHG = Object.values(R10).filter((x) => x.change);
dit(R10.terne && R10.terne.change && R10.terne.gain <= 1.25 && R10.rouge && R10.rouge.change && R10.blanche && R10.blanche.change, 'R10 une photo terne (et une rouge, une blanche) est éclaircie automatiquement, pente ≤ ×1,25', R10);
dit(Object.values(R10).length === 5 && Object.values(R10).every((x) => x.taille === '300x400' && x.intacte), 'R10 jamais de recadrage ; la photo d\'origine jamais modifiée (gardée pour « Original »)', R10);
dit(CHG.length >= 3 && CHG.every((x) => x.clip <= 0.004 && x.ssim >= 0.985 && x.decalage <= 18 && x.sat <= 1.1 && x.sat >= 0.9 && x.teinte <= 4), 'R10 chaque photo préparée : ≤ 0,4 % de pixels nouvellement écrasés, formes gardées (SSIM ≥ 0,985), couleurs naturelles (saturation ×0,9–1,1, teinte < 4°)', CHG);
dit(R10.bonne && !R10.bonne.change && R10.nuit && !R10.nuit.change, 'R10 une photo déjà juste, ou qui serait abîmée (noirs bouchés, reflets brûlés), n\'est PAS touchée', { bonne: R10.bonne, nuit: R10.nuit });
if (r.r10crops) console.log('   recadrages à 100 % : ' + r.r10crops);
const sans = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1'); } catch (_) { return ''; } };
const pa = sans('src/enAttente/PhotosArticle.jsx'), ea = sans('src/enAttente/EnAttente.jsx'), app = sans('src/App.jsx'), main = sans('src/main.jsx');
dit(/lazySur\(\(\) => import\('\.\/PhotosArticle\.jsx'\)\)/.test(ea) && !/import[^;(]*from\s*['"]\.\/PhotosArticle/.test(ea) && !/PhotosArticle/.test(app + main), 'R9 PhotosArticle chargé avec la fiche (lazySur), jamais au démarrage');
dit(/reecrireDossier\([^)]*changerPar\(/.test(pa) && !/modifierStudio|ajouterPhotosDossier/.test(pa), 'R9 chaque geste passe par reecrireDossier + changerPar (jamais une écriture directe de page)');
const ajout = (pa.match(/const traiter = async[\s\S]*?\n  };/) || [''])[0];
dit(/marqueAPoser\(/.test(ajout) && /marquerNouvelles\(/.test(ajout) && /marquerPhotosCle/.test(ajout) && ajout.indexOf('marquerNouvelles(') < ajout.indexOf("type: 'ajouter'") && /a\.img, a\.original/.test(ajout),
  'R9 une photo ajoutée ET son original sont marqués AVANT d\'être écrits');
dit(/preparerPhoto\(a\.source, \{ auto: true \}\)/.test(ajout) && /lireMarqueCleImage\(/.test(ajout) && /if \(!bon\)/.test(ajout) && ajout.indexOf('lireMarqueCleImage(') < ajout.indexOf("type: 'ajouter'"),
  'R9 la préparation automatique est faite par l\'app, la marque RELUE avant d\'écrire ; illisible ⇒ la photo n\'entre pas');
dit(!/ameliorerDataUrl|ug\.r\.|data-eap-reglage|vrm_studio_un_geste/.test(pa) && /<Preparation\b/.test(pa) && /export function Preparation\(/.test(sans('src/enAttente/Rafale.jsx')) && /<Preparation\b/.test(ea),
  'R9 aucun réglage à la main ; l\'ajout montre LA préparation pas à pas de « Préparer mes photos » (un seul composant)');
console.log(ko ? `\n${ko} rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\naudit-attente-photos : tout est vert'); process.exit(ko ? 1 : 0);
