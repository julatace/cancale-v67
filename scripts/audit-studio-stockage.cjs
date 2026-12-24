#!/usr/bin/env node
// AUDIT « LES NOUVELLES PHOTOS DU STUDIO DANS STORAGE » (24 déc. 2026, prop. 45, lot studio-storage)
// EXÉCUTE les vrais src/studioPhoto.js + src/studioStockage.js (+ src/enAttente/vignettes.js) contre une base SIMULÉE
// (REST app_data avec comparer-et-échanger sur data.rev, Storage : list / upload / download) — données INVENTÉES :
//   S1  seau ABSENT (migration 078 pas appliquée) : la photo est rangée dans la base comme avant, `rangement: 'base'`,
//       rien n'est envoyé à Storage ;
//   S2  seau PRÊT : la nouvelle photo part dans Storage (dossier {owner}/{N°}/), la ligne ne garde qu'une référence ;
//       relue (mémoire vidée) elle revient OCTET POUR OCTET ;
//   S3  une ANCIENNE photo (data-URL dans la base) reste dans la base, identique, quand une nouvelle arrive ;
//   S4  réordonner un dossier de 25 photos (anciennes ET nouvelles, qui changent de page) : AUCUNE ancienne déplacée
//       vers Storage, aucune image recopiée dans la base, l'ordre voulu ;
//   S5  une image de Storage qui ne se relit pas ⇒ lireStudio / lireStudioTout rendent null (pas su) et reecrireDossier
//       n'écrit RIEN ;
//   S6  téléversement refusé ⇒ rangée dans la base (`rangement: 'base'`), jamais perdue ;
//   S7  détourage ajouté à une photo de Storage : le détouré part dans Storage, `img` garde sa référence ;
//   S8  basculer « détourée choisie » sans avoir relu l'image (mémoire vide) : la référence reste (vraie), le choix change ;
//   S9  une référence vers le dossier d'un AUTRE vendeur n'est jamais demandée ;
//   S10 la vignette d'un dossier dont la 1re photo est dans Storage (projection `p` + `v`).
//   S11 (24 déc., train app 7, 078 appliquée) extension PAS à jour (ou base sans `extLitStockage`) ⇒ la base, rien vers
//       Storage, `pourquoiBase: 'extension'` ; à jour ⇒ le seau (S2).
// `--mutation` : `versStockage` ne garde plus les anciennes photos dans la base ⇒ S3/S4 rouges (le contrôle peut échouer).
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUT = process.argv.includes('--mutation');

let SRC = path.join(R, 'src');
let tmp = null;
if (MUT) {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-studio-mut-'));
  fs.mkdirSync(path.join(tmp, 'enAttente'));
  for (const f of ['studioPhoto.js', 'studioStockage.js', 'ligneCas.js', 'fusionNuage.js', 'studioDetourage.js']) fs.copyFileSync(path.join(SRC, f), path.join(tmp, f));
  fs.copyFileSync(path.join(SRC, 'enAttente', 'vignettes.js'), path.join(tmp, 'enAttente', 'vignettes.js'));
  const p = path.join(tmp, 'studioStockage.js');
  const s = fs.readFileSync(p, 'utf8');
  const a = 'if (dejaEnBase.has(v) || _enLigne.has(v) || enBase) continue;';
  if (!s.includes(a)) { console.log('❌ mutation introuvable'); process.exit(1); }
  fs.writeFileSync(p, s.replace(a, 'if (enBase) continue;'));
  SRC = tmp;
}
const U = (f) => JSON.stringify(require('url').pathToFileURL(path.join(SRC, f)).href);

const code = `
  const S = await import(${U('studioPhoto.js')});
  const K = await import(${U('studioStockage.js')});
  const V = await import(${U('enAttente/vignettes.js')});
  const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
  let extOk = true;
  const base = { url: 'http://banc', auth: (x) => ({ ...(x || {}) }), withOwner: (o) => ({ ...o, owner: A }), owner: () => A, extLitStockage: () => extOk };
  const lignes = {}; const objets = {}; let seau = 'absent', panneDl = false, panneUp = false; const demandes = [];
  const rep = (s, b) => ({ ok: s < 300, status: s, json: async () => b, text: async () => JSON.stringify(b), arrayBuffer: async () => b, headers: { get: () => null } });
  globalThis.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url)); const m = o.method || 'GET';
    if (u.includes('/storage/v1/')) {
      demandes.push(m + ' ' + u.replace('http://banc', ''));
      if (seau !== 'pret') return rep(400, { error: 'Bucket not found' });
      let x;
      if ((x = /\\/storage\\/v1\\/object\\/list\\/studio$/.exec(u))) return rep(200, []);
      if ((x = /\\/storage\\/v1\\/object\\/authenticated\\/studio\\/(.+)$/.exec(u))) { if (panneDl) return rep(500, {}); const b = objets[x[1]]; return b ? rep(200, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)) : rep(404, {}); }
      if ((x = /\\/storage\\/v1\\/object\\/studio\\/(.+)$/.exec(u)) && m === 'POST') { if (panneUp) return rep(500, {}); if (!x[1].startsWith(A + '/')) return rep(403, {}); objets[x[1]] = new Uint8Array(o.body); return rep(200, { Key: 'studio/' + x[1] }); }
      return rep(404, {});
    }
    const ou = /or=\\(id\\.eq\\.([\\w]+),id\\.like\\.([\\w\\\\]+)\\*\\)/.exec(u);
    if (ou) { const pre = ou[2].replace(/\\\\/g, ''); return rep(200, Object.entries(lignes).filter(([k]) => k === ou[1] || k.startsWith(pre)).map(([id, d]) => ({ id, photos: JSON.parse(JSON.stringify(d.photos || [])) }))); }
    const inn = /id=in\\.\\(([^)]*)\\)/.exec(u);
    if (inn && m === 'GET') return rep(200, inn[1].split(',').filter((k) => lignes[k]).map((id) => { const p0 = (lignes[id].photos || [])[0] || {}; return { id, p: p0.img, v: p0.vignette }; }));
    const eq = /id=eq\\.([\\w]+)/.exec(u);
    if (m === 'GET') return rep(200, eq && lignes[eq[1]] ? [{ id: eq[1], data: JSON.parse(JSON.stringify(lignes[eq[1]])) }] : []);
    const corps = JSON.parse(o.body || '{}');
    if (m === 'POST') { const l = Array.isArray(corps) ? corps[0] : corps; if (lignes[l.id]) return rep(409, {}); lignes[l.id] = l.data; return rep(201, [l]); }
    if (m === 'PATCH') { const id = eq[1]; const cur = lignes[id]; const g = /data->>rev=(is\\.null|eq\\.(\\d+))/.exec(u); const rev = cur && Number.isSafeInteger(cur.rev) ? cur.rev : null; const okRev = g && (g[1] === 'is.null' ? rev == null : Number(g[2]) === rev); if (!cur || !okRev) return rep(200, []); lignes[id] = corps.data; return rep(200, [{ id }]); }
    return rep(404, {});
  };
  const img = (s) => 'data:image/jpeg;base64,' + Buffer.from('JPEG-' + s + '-' + 'x'.repeat(40)).toString('base64');
  const tailleLigne = (id) => JSON.stringify(lignes[id] || {}).length;
  const nObj = () => Object.keys(objets).length;
  const r = {};
  // S11 — extension pas à jour, seau PRÊT : la base quand même
  K._viderMemoire(); seau = 'pret'; extOk = false;
  const up0 = demandes.filter((d) => d.startsWith('POST /storage/v1/object/studio/')).length;
  const s11 = await S.modifierStudio(base, '31', '31', (l) => [...l, { id: 'n31', img: img('n31') }]);
  const up1 = demandes.filter((d) => d.startsWith('POST /storage/v1/object/studio/')).length;
  K._viderMemoire();
  const { extLitStockage: _sans, ...baseSans } = base;
  const s11b = await S.modifierStudio(baseSans, '32', '32', (l) => [...l, { id: 'n32', img: img('n32') }]);
  const up2 = demandes.filter((d) => d.startsWith('POST /storage/v1/object/studio/')).length;
  r.s11 = { ok: s11.ok, rangement: s11.rangement, pourquoi: s11.pourquoiBase, enBase: lignes.studio_photos_31.photos[0].img === img('n31'), uploads: up1 - up0,
    sansFonction: { rangement: s11b.rangement, enBase: lignes.studio_photos_32.photos[0].img === img('n32'), uploads: up2 - up1 } };
  extOk = true;
  // S1
  K._viderMemoire(); seau = 'absent';
  const s1 = await S.modifierStudio(base, '12', '12', (l) => [...l, { id: 'n1', img: img('n1') }]);
  r.s1 = { ok: s1.ok, rangement: s1.rangement, enBase: lignes.studio_photos_12.photos[0].img === img('n1'), objets: nObj(), uploads: demandes.filter((d) => d.startsWith('POST /storage/v1/object/studio/')).length };
  // S2
  K._viderMemoire(); seau = 'pret';
  const s2 = await S.modifierStudio(base, '13', '13', (l) => [...l, { id: 'n2', img: img('n2') }]);
  const brut2 = lignes.studio_photos_13.photos[0].img;
  K._viderMemoire();
  const relu2 = await S.lireStudio(base, '13');
  r.s2 = { ok: s2.ok, rangement: s2.rangement, ref: K.estRef(brut2), dansDossier: Object.keys(objets).some((k) => k.startsWith(A + '/13/')), relu: relu2 && relu2.photos[0].img === img('n2'), sansDataDansLigne: !JSON.stringify(lignes.studio_photos_13).includes('data:image') };
  // S3
  lignes.studio_photos_14 = { numero: '14', photos: [{ id: 'v1', img: img('v1') }], rev: 3 };
  K._viderMemoire(); const av3 = nObj();
  const s3 = await S.modifierStudio(base, '14', '14', (l) => [...l, { id: 'n3', img: img('n3') }]);
  const p14 = lignes.studio_photos_14.photos;
  r.s3 = { ok: s3.ok, ancienneIdentique: p14[0].img === img('v1'), nouvelleRef: K.estRef(p14[1].img), objetsAjoutes: nObj() - av3 };
  // S4 : 18 anciennes dans la base + 7 nouvelles dans Storage, puis on inverse l'ordre (tout change de page)
  const anciennes = Array.from({ length: 18 }, (_, i) => ({ id: 'a' + i, img: img('a' + i) }));
  lignes.studio_photos_15 = { numero: '15', photos: anciennes, rev: 1 };
  K._viderMemoire(); seau = 'pret';
  const neuves = Array.from({ length: 7 }, (_, i) => ({ id: 'b' + i, img: img('b' + i) }));
  const aj = await S.ajouterPhotosDossier(base, '15', '15', neuves);
  const av4 = nObj();
  K._viderMemoire();
  const s4 = await S.reecrireDossier(base, '15', '15', (l) => l.slice().reverse());
  K._viderMemoire();
  const relu4 = await S.lireStudioTout(base, '15');
  const toutes = Object.entries(lignes).filter(([k]) => /^studio_photos_15(_s\\d+)?$/.test(k)).flatMap(([, d]) => d.photos || []);
  r.s4 = { aj: aj.ok, ok: s4.ok, objetsApres: nObj() - av4, ordre: relu4 && relu4.photos.map((p) => p.id).join(',') === [...anciennes, ...neuves].reverse().map((p) => p.id).join(','),
    octets: relu4 && relu4.photos.every((p) => p.img === img(p.id)), anciennesEnBase: toutes.filter((p) => /^a/.test(p.id)).every((p) => p.img === img(p.id)), neuvesRef: toutes.filter((p) => /^b/.test(p.id)).every((p) => K.estRef(p.img)) };
  // S5
  K._viderMemoire(); panneDl = true;
  const l5 = await S.lireStudio(base, '13'); const t5 = await S.lireStudioTout(base, '15');
  const avant5 = JSON.stringify(lignes);
  const e5 = await S.reecrireDossier(base, '15', '15', (l) => l.slice(1));
  r.s5 = { lireStudio: l5, lireStudioTout: t5, ecrit: JSON.stringify(lignes) !== avant5, raison: e5.raison };
  panneDl = false;
  // S6
  K._viderMemoire(); panneUp = true;
  const s6 = await S.modifierStudio(base, '16', '16', (l) => [...l, { id: 'n6', img: img('n6') }]);
  r.s6 = { ok: s6.ok, rangement: s6.rangement, enBase: lignes.studio_photos_16 && lignes.studio_photos_16.photos[0].img === img('n6') };
  panneUp = false;
  // S7
  K._viderMemoire();
  await S.lireStudio(base, '13');
  const s7 = await S.modifierStudio(base, '13', '13', (l) => l.map((p) => ({ ...p, detoure: img('d2'), detoureChoisi: true })));
  const p13 = lignes.studio_photos_13.photos[0];
  r.s7 = { ok: s7.ok, imgRefInchangee: p13.img === brut2, detoureRef: K.estRef(p13.detoure), ecranVoitImage: s7.photos[0].img === img('n2') };
  // S8
  K._viderMemoire();
  const s8 = await S.modifierStudio(base, '13', '13', (l) => l.map((p) => (p.detoure ? { ...p, detoureChoisi: false } : p)));
  const p13b = lignes.studio_photos_13.photos[0];
  r.s8 = { ok: s8.ok, choix: p13b.detoureChoisi, detoureGardee: p13b.detoure === p13.detoure, imgGardee: p13b.img === brut2 };
  // S9
  K._viderMemoire(); demandes.length = 0;
  const etranger = K.PREFIXE_REF + B + '/13/x-img-abc.jpg';
  const s9 = await K.telecharger(base, etranger);
  r.s9 = { rendu: s9, demandes: demandes.filter((d) => d.includes(B)).length };
  // S10
  lignes.studio_photos_17 = { photos: [{ id: 'z', img: K.PREFIXE_REF + A + '/17/z-img-abc.jpg', vignette: 'data:image/jpeg;base64,VIGN' }] };
  const v10 = await V.lireVignettesStudio(base, (x) => String(x), ['17', '14']);
  r.s10 = v10;
  console.log(JSON.stringify(r));`;

let r;
try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', maxBuffer: 1 << 26 }).trim().split('\n').pop()); }
catch (e) { r = { erreur: String(e.stdout || e.message).slice(0, 1200) }; }
if (tmp) fs.rmSync(tmp, { recursive: true, force: true });

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } };
if (r.erreur) dit(false, 'le banc a tourné', r.erreur);
else {
  dit(r.s1.ok && r.s1.rangement === 'base' && r.s1.enBase && r.s1.objets === 0 && r.s1.uploads === 0, 'S1 seau absent : rangée dans la base comme avant, et dit (`rangement: base`)', r.s1);
  dit(r.s2.ok && r.s2.rangement === 'stockage' && r.s2.ref && r.s2.dansDossier && r.s2.relu && r.s2.sansDataDansLigne, 'S2 seau prêt : la nouvelle part dans Storage ({owner}/{N°}/), la ligne garde une référence, relue octet pour octet', r.s2);
  dit(r.s3.ok && r.s3.ancienneIdentique && r.s3.nouvelleRef && r.s3.objetsAjoutes === 1, 'S3 une ancienne photo reste dans la base, identique ; seule la nouvelle est téléversée', r.s3);
  dit(r.s4.aj && r.s4.ok && r.s4.objetsApres === 0 && r.s4.ordre && r.s4.octets && r.s4.anciennesEnBase && r.s4.neuvesRef, 'S4 réordonner 25 photos sur 2 pages : aucune ancienne déplacée, aucune image recopiée dans la base, ordre voulu', r.s4);
  dit(r.s5.lireStudio === null && r.s5.lireStudioTout === null && !r.s5.ecrit && r.s5.raison === 'lecture', 'S5 une image de Storage illisible ⇒ pas su (null) et RIEN écrit', r.s5);
  dit(r.s6.ok && r.s6.rangement === 'base' && r.s6.enBase, 'S6 téléversement refusé ⇒ rangée dans la base, jamais perdue', r.s6);
  dit(r.s7.ok && r.s7.imgRefInchangee && r.s7.detoureRef && r.s7.ecranVoitImage, 'S7 détouré ajouté : part dans Storage, `img` garde sa référence, l’écran voit l’image', r.s7);
  dit(r.s8.ok && r.s8.choix === false && r.s8.detoureGardee && r.s8.imgGardee, 'S8 basculer le choix sans relire l’image : références gardées', r.s8);
  dit(r.s9.rendu === null && r.s9.demandes === 0, 'S9 jamais une demande vers le dossier d’un autre vendeur', r.s9);
  dit(r.s11 && r.s11.ok && r.s11.rangement === 'base' && r.s11.pourquoi === 'extension' && r.s11.enBase && r.s11.uploads === 0 && r.s11.sansFonction.rangement === 'base' && r.s11.sansFonction.enBase && r.s11.sansFonction.uploads === 0,
    'S11 extension pas à jour (ou porte absente) ⇒ la photo reste dans la base, rien vers Storage, raison dite ; à jour ⇒ le seau (S2)', r.s11);
  dit(r.s10 && r.s10['17'] === 'data:image/jpeg;base64,VIGN' && /^data:image\/jpeg/.test(r.s10['14'] || ''), 'S10 vignette : la 1re photo dans Storage se montre par sa vignette, une ancienne par son image', r.s10);
}
// Lecture du code : la migration du seau existe, privée, par propriétaire ; le studio dit « dans la base ».
const mig = fs.readFileSync(path.join(R, 'supabase', 'migrations', '078-studio-stockage.sql'), 'utf8').replace(/--[^\n]*/g, '');
dit(/values \('studio', 'studio', false/.test(mig) && (mig.match(/\(storage\.foldername\(name\)\)\[1\] = \(select auth\.uid\(\)\)::text/g) || []).length >= 5, 'M 078 : seau `studio` privé, chaque politique bornée au dossier du vendeur');
const sp = fs.readFileSync(path.join(R, 'src', 'StudioPhoto.jsx'), 'utf8');
dit(/r\.rangement === 'base'[^\n]*sp\.m\.rangeeBase/.test(sp), 'E le studio DIT quand la photo reste dans la base');
console.log(`\n${ok} contrôle(s) OK, ${ko} en échec${MUT ? ' (mutation : rouge attendu)' : ''}`);
process.exit(ko ? 1 : 0);
