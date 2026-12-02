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
//   R9  l'écran : PhotosArticle chargé à la demande (jamais au démarrage), passe par `reecrireDossier` + `changerPar`, marque les
//       photos ajoutées ET retouchées par `marqueAPoser` / `marquerNouvelles`, relit la marque d'une retouche.
// `--mutation=<nom>` affaiblit UNE règle dans une copie des sources ⇒ ce banc doit être rouge :
//   secours (pas de pages de secours) · lecture (lecture ratée = dossier vide) · garde (garde qui laisse tout passer)
//   · marque (aucune marque posée) · doublons (relecture sans dédoublonnage) · conflit (page écrite sans vérifier ce qu'elle contient).
const path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);

// Les sources, copiées (mutation appliquée) dans un dossier temporaire : le banc importe la COPIE.
const FICHIERS = ['src/studioPhoto.js', 'src/ligneCas.js', 'src/fusionNuage.js', 'src/enAttente/dossierPhotos.js', 'src/enAttente/filigraneCle.js', 'src/enAttente/filigrane.js'];
const MUTATIONS = {
  secours: ['src/studioPhoto.js', 'const secours = bouge.length ? decouperPages(bouge) : [];', 'const secours = [];'],
  lecture: ['src/studioPhoto.js', "  const lu = await lireStudioTout(base, cle);\n  if (!lu) return { ok: false, raison: 'lecture' };\n  let apres", "  const lu = (await lireStudioTout(base, cle)) || { photos: [], parPage: [], kMax: 0 };\n  let apres"],
  garde: ['src/enAttente/dossierPhotos.js', 'export function gardeOp(avant, apres, op) {', 'export function gardeOp(avant, apres, op) { return true;'],
  marque: ['src/enAttente/dossierPhotos.js', "  if (!fiche || !fiche.marquees) return { type: 'aucune' };", "  return { type: 'aucune' };"],
  doublons: ['src/studioPhoto.js', 'if (id && vus.has(id)) continue;', ''],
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
    retoucheAutre: D.gardeOp(av, av.map((p) => (p.id === 'p1' ? { ...p, img: 'data:image/jpeg;base64,r' } : p)), { type: 'retoucher', id: 'p2', img: 'data:image/jpeg;base64,r' }),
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

  // R8 — la fiche.
  const fa = D.ficheApres({ id: 'e1', numero: '287', depot: { photos: ['p0', 'p1'], couverture: 'p0', modele: 'x' }, empreintes: [] }, [ph(5), ph(0), ph(1)], ['ab'.repeat(48)]);
  out.r8 = { ordre: fa.depot.photos.join(','), couv: fa.depot.couverture, garde: fa.depot.modele, numero: 'numero' in fa, emp: (fa.empreintes || []).length };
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
dit(r.r6 && !r.r6.perd && !r.r6.change && !r.r6.double && !r.r6.ajouteEnDouble && r.r6.bon && !r.r6.retoucheAutre, 'R6 la garde refuse toute liste qui perd, change ou double une autre photo', r.r6);
dit(r.r7 && r.r7.cle && r.r7.numero && r.r7.sansCle && r.r7.pasMarque && r.r7.temoin !== 'lu', 'R7 photo ajoutée à un dossier marqué : SA marque posée et LUE (clé du vendeur, id du dossier ; ancienne marque N°) ; sans clé ⇒ refus ; pas marqué ⇒ rien', r.r7);
dit(r.r8 && r.r8.ordre === 'p5,p0,p1' && r.r8.couv === 'p5' && r.r8.garde === 'x' && r.r8.numero === false && r.r8.emp === 1, 'R8 la fiche suit l\'ordre du dossier, la couverture = la 1re ; le N° n\'est jamais écrit', r.r8);

// R9 — l'écran (lu, commentaires retirés).
const sans = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1'); } catch (_) { return ''; } };
const pa = sans('src/enAttente/PhotosArticle.jsx'), ea = sans('src/enAttente/EnAttente.jsx'), app = sans('src/App.jsx'), main = sans('src/main.jsx');
dit(/lazySur\(\(\) => import\('\.\/PhotosArticle\.jsx'\)\)/.test(ea) && !/import[^;(]*from\s*['"]\.\/PhotosArticle/.test(ea) && !/PhotosArticle/.test(app + main), 'R9 PhotosArticle chargé avec la fiche (lazySur), jamais au démarrage');
dit(/reecrireDossier\([^)]*changerPar\(/.test(pa) && !/modifierStudio|ajouterPhotosDossier/.test(pa), 'R9 chaque geste passe par reecrireDossier + changerPar (jamais une écriture directe de page)');
const ajout = (pa.match(/const traiter = async[\s\S]*?\n  };/) || [''])[0];
dit(/marqueAPoser\(/.test(ajout) && /marquerNouvelles\(/.test(ajout) && /marquerPhotosCle/.test(ajout) && ajout.indexOf('marquerNouvelles(') < ajout.indexOf("type: 'ajouter'") && /if \(!m\.ok\)[^\n]*return;/.test(ajout),
  'R9 une photo ajoutée est marquée AVANT d\'être écrite ; marque ratée ⇒ rien ajouté');
const retouche = (pa.match(/const retoucher = async[\s\S]*?\n  };/) || [''])[0];
dit(/marquerNouvelles\(/.test(retouche) && /lireMarqueCleImage|lireMarque\(/.test(retouche) && /ameliorerDataUrl\(/.test(retouche), 'R9 la retouche reprend le studio (ameliorerDataUrl), remarque la photo et RELIT la marque avant d\'écrire');
console.log(ko ? `\n${ko} rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\naudit-attente-photos : tout est vert'); process.exit(ko ? 1 : 0);
