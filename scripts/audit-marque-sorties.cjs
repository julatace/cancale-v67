#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — CHAQUE PHOTO QUI SORT DU STUDIO PORTE LA MARQUE DE SON ARTICLE, RELUE (12 déc. 2026, studio-qualite)
//  Julien : « quand on fait le studio photo […] je veux que l'application attribue un filigrane […] pour pouvoir
//  reconnaître […] l'article ». Exécute les VRAIES règles (aucune copie) sur des photos INVENTÉES :
//    S1  la marque survit à la définition et à la qualité de CE lot : prise 4032×3024 JPEG 0,95 (src/atelier/camera.js),
//        copie du dossier ≤ 1200 px au JPEG `QUALITE` de src/enAttente/photos.js ;
//    S2  le studio de l'app (`marquerSortieStudio`) : fichier marqué relu, SA fiche reliée par la marque, même N° ⇒ même
//        identifiant, marque ratée ⇒ ni fichier ni fiche, réglage allumé par défaut / éteint dit, sans clé ⇒ rien ;
//    S3  les photos d'un dossier qui sortent (`marquerSortiesDossier`) : déjà marquées ⇒ telles quelles ; pas marquées ⇒
//        marquées maintenant et relues, la fiche le dit ; une ratée ⇒ rien ne sort ; réglage éteint ⇒ telles quelles ;
//    S4  le branchement : `marquerPhotosCle` relit son JPEG ; aucune sortie (galerie, partage, téléchargement) ne contourne
//        la marque ; l'app fournit la porte ; « Marquer mes photos » allumé par défaut.
//  `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RAC = path.join(__dirname, '..');
const { createCanvas } = require(path.join(RAC, 'node_modules', '@napi-rs', 'canvas'));
const jpeg = require(path.join(RAC, 'node_modules', 'jpeg-js'));

const CLE = 'cd'.repeat(32);
function photoInventee(w, h, k) {
  const cv = createCanvas(w, h); const c = cv.getContext('2d');
  c.fillStyle = '#e6e6e6'; c.fillRect(0, 0, w, h);
  const d = c.getImageData(0, 0, w, h); let s = 1234 + k;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = (s % 21) - 10; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  c.putImageData(d, 0, 0);
  c.fillStyle = ['#2b3fbf', '#c0392b', '#2e8b57'][k % 3]; c.beginPath(); c.ellipse(w / 2, h * 0.55, w * 0.36, h * 0.12, -0.1, 0, Math.PI * 2); c.fill();
  return cv;
}
const pixels = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height); return { data: d.data, width: cv.width, height: cv.height }; };
const enJpeg = (im, q) => jpeg.encode({ data: Buffer.from(im.data.buffer, im.data.byteOffset, im.data.byteLength), width: im.width, height: im.height }, Math.round(q * 100)).data;
const deJpeg = (b) => jpeg.decode(b, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 2048, maxResolutionInMP: 200 });

async function juger(src) {
  const ko = []; const dit = (c, m, d) => { if (!c) ko.push({ m, d }); if (!process.env.AUDIT_MUET) console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'marque-sorties-'));
  fs.cpSync(path.join(RAC, 'src'), path.join(dir, 'src'), { recursive: true, filter: (f) => !/\.(png|jpe?g|webp|svg|woff2?|css)$/i.test(f) });
  for (const [rel, txt] of Object.entries(src)) { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); }
  // (21 déc. soir) Le filigrane est de l'offre Tout VRM (src/abonnement/filigraneOffre.js) : la règle du plan voyage avec src/,
  // et l'abonnement publié est Tout VRM (ce banc juge la MARQUE ; la porte de l'offre a son audit, audit-offres-finales F1–F2).
  for (const f of ['api/_lib/plan-regle.js', 'api/_lib/plan-offres.js', 'api/_lib/plateformes-ouvertes.js']) { fs.mkdirSync(path.join(dir, path.dirname(f)), { recursive: true }); fs.copyFileSync(path.join(RAC, f), path.join(dir, f)); }
  try { const EAB = await import(pathToFileURL(path.join(dir, 'src/abonnement/etatAbonnement.js')).href); EAB.publierAbonnement({ ok: true, plan: 'pro', obligatoire: true }); } catch (_) {}
  const importer = async (rel) => import(pathToFileURL(path.join(dir, rel)).href + '?v=' + Math.random());
  const lireSrc = (rel) => String(src[rel] != null ? src[rel] : fs.readFileSync(path.join(RAC, rel), 'utf8'));
  let FC, SM, SD, EA;
  try { [FC, SM, SD, EA] = await Promise.all(['src/enAttente/filigraneCle.js', 'src/studioMarque.js', 'src/sortieMarquee.js', 'src/enAttente.js'].map(importer)); }
  catch (e) { dit(false, 'S0 les règles se chargent hors de l’app', e.message); return ko; }
  const photosJs = lireSrc('src/enAttente/photos.js'), camera = lireSrc('src/atelier/camera.js');
  const QUALITE = Number((photosJs.match(/export const QUALITE = ([0-9.]+);/) || [])[1]);
  const COTE_MAX = Number((photosJs.match(/export const COTE_MAX = (\d+);/) || [])[1]);
  const Q_PRISE = Number((camera.match(/export const QUALITE_PRISE = ([0-9.]+);/) || [])[1]);
  const COTE_PRISE = Number((camera.match(/export const COTE_PRISE_MAX = (\d+);/) || [])[1]);

  // `marquer` comme `marquerPhotosCle` : marque, JPEG à `QUALITE`, RELUE (null si la relecture échoue). `lire` comme `lireMarqueCleImage`.
  const lireB64 = (b64, cle = CLE) => { const im = deJpeg(Buffer.from(b64, 'base64')); return FC.lireMarqueCle(im.data, im.width, im.height, cle); };
  const marquerNode = async (imgs, { cle, id }) => imgs.map((b64) => {
    const im = deJpeg(Buffer.from(b64, 'base64'));
    if (!FC.poserMarqueCle(im.data, im.width, im.height, { cle, id })) return null;
    const out = enJpeg(im, QUALITE).toString('base64'); const lu = lireB64(out, cle);
    return lu && lu.etat === 'lu' && Number(lu.id) === Number(id) ? out : null;
  });
  const lireNode = async (b64, cle) => lireB64(b64, cle);

  // ── S1 la marque à la définition et à la qualité de ce lot ──
  {
    const tailles = [[COTE_PRISE, Math.round(COTE_PRISE * 3 / 4), Q_PRISE, 'prise'], [Math.round(COTE_MAX * 3 / 4), COTE_MAX, QUALITE, 'dossier']];
    for (const [w, h, q, nom] of tailles) {
      const im = pixels(photoInventee(w, h, 2)); const ID = 654321;
      FC.poserMarqueCle(im.data, w, h, { cle: CLE, id: ID });
      const lu = (() => { const r = deJpeg(enJpeg(im, q)); return FC.lireMarqueCle(r.data, r.width, r.height, CLE); })();
      dit(lu && lu.etat === 'lu' && Number(lu.id) === ID && q >= 0.9, `S1 ${nom} ${w}×${h}, JPEG ${q} : la marque se relit`, lu && lu.etat);
    }
  }

  const memoire = (init = {}) => { const t = JSON.parse(JSON.stringify(init)); return { t, load: (k, d) => (k in t ? JSON.parse(JSON.stringify(t[k])) : d), save: (k, v) => { t[k] = JSON.parse(JSON.stringify(v)); }, emettre: () => {} }; };
  let n = 1; const nouvelId = (pris) => { let v = 700000 + n++; while (pris.has(v)) v++; return v; };
  const photo = (k) => enJpeg(pixels(photoInventee(480, 640, k)), 0.9).toString('base64');
  const idDe = (b64) => { const x = lireB64(b64); return x && x.etat === 'lu' ? Number(x.id) : null; };

  // ── S2 le studio de l'app ──
  {
    const M1 = memoire({ vrm_repub_main: { 9210: { marqueId: 700001 } } });
    const r1 = await SM.marquerSortieStudio({ img: photo(1), numero: '131', titre: 'Asics', M: M1, cle: () => CLE, marquer: marquerNode, nouvelId });
    const f1 = Object.values(M1.t.vrm_fiches_neuves || {}); const id1 = r1 && r1.ok ? idDe(r1.img) : null;
    const ide = id1 ? EA.identiteEnAttente({ codePhoto: 'k' + id1, ouvertes: f1 }) : null;
    dit(r1 && r1.ok && r1.marquee && id1 === r1.marqueId && f1.length === 1 && id1 !== 700001 && ide && ide.numero === '131' && ide.par === 'marque', 'S2a studio : le fichier porte la marque relue ; SA fiche (N°131) le relie', { id1, ide: ide && ide.par });
    const r2 = await SM.marquerSortieStudio({ img: photo(1), numero: '0131', M: M1, cle: () => CLE, marquer: marquerNode, nouvelId });
    dit(r2 && r2.ok && r2.marqueId === id1 && Object.keys(M1.t.vrm_fiches_neuves || {}).length === 1, 'S2b même article : même identifiant, une seule fiche');
    const M3 = memoire({});
    const r3 = await SM.marquerSortieStudio({ img: photo(1), numero: '140', M: M3, cle: () => CLE, marquer: async () => [null], nouvelId });
    dit(r3 && r3.ok === false && r3.raison === 'marque' && !r3.img && !M3.t.vrm_fiches_neuves, 'S2c marque ratée : ni fichier ni fiche, la raison rendue', r3);
    const M4 = memoire({ vrm_marquer_photos: { actif: false } });
    const r4 = await SM.marquerSortieStudio({ img: photo(1), numero: '141', M: M4, cle: () => CLE, marquer: marquerNode, nouvelId });
    dit(SM.marquerActifLu(null) === true && r4 && r4.ok && r4.marquee === false && r4.raison === 'reglage', 'S2d allumé par défaut ; éteint par lui : tel quel, dit');
    const r5 = await SM.marquerSortieStudio({ img: photo(1), numero: '142', M: memoire({}), cle: () => null, marquer: marquerNode, nouvelId });
    dit(r5 && r5.ok === false && r5.raison === 'cle', 'S2e sans clé : rien ne sort');
  }

  // ── S3 les photos d'un dossier qui sortent ──
  {
    // Un dossier dont la marque avait raté à la création (marqueId, pas `marquees`) : une photo déjà marquée, une pas.
    const deja = (await marquerNode([photo(0)], { cle: CLE, id: 700500 }))[0];
    const brute = photo(2);
    const M1 = memoire({ vrm_fiches_neuves: { e1: { id: 'e1', numero: '77', creeAt: '2026-12-12T08:00:00Z', marqueId: 700500 } } });
    const r1 = await SD.marquerSortiesDossier({ imgs: [deja, brute], numero: '77', M: M1, cle: () => CLE, marquer: marquerNode, lire: lireNode, nouvelId });
    const ids = r1 && r1.ok ? r1.imgs.map(idDe) : [];
    dit(r1 && r1.ok && r1.marquee && r1.imgs.length === 2 && ids.every((x) => x === 700500) && r1.imgs[0] === deja && M1.t.vrm_fiches_neuves.e1.marquees === true && Object.keys(M1.t.vrm_fiches_neuves).length === 1,
      'S3a dossier : la déjà marquée sort telle quelle, l’autre est marquée et relue ; SA fiche le dit', { ids, marquees: M1.t.vrm_fiches_neuves.e1.marquees });
    const M2 = memoire({});
    const r2 = await SD.marquerSortiesDossier({ imgs: [brute], numero: '88', M: M2, cle: () => CLE, marquer: marquerNode, lire: lireNode, nouvelId });
    const f2 = Object.values(M2.t.vrm_fiches_neuves || {});
    dit(r2 && r2.ok && f2.length === 1 && f2[0].numero === '88' && f2[0].marquees && idDe(r2.imgs[0]) === Number(f2[0].marqueId), 'S3b sans fiche : une fiche « studio » est posée, la photo porte SON identifiant');
    const M6 = memoire({ vrm_fiches_neuves: { e9: { id: 'e9', numero: '228', origine: 'en-attente', creeAt: '2026-11-30T10:00:00Z' } } });
    const r6 = await SD.marquerSortiesDossier({ imgs: [brute], numero: '228', M: M6, cle: () => CLE, marquer: marquerNode, lire: lireNode, nouvelId });
    const f6 = M6.t.vrm_fiches_neuves;
    dit(r6 && r6.ok && Object.keys(f6).length === 1 && f6.e9.marquees === true && Number(f6.e9.marqueId) === idDe(r6.imgs[0]) && f6.e9.origine === 'en-attente',
      'S3f sa fiche sans identifiant : l’identifiant est posé sur ELLE (jamais une 2e fiche pour le même N°)', Object.values(f6).map((f) => [f.id, f.marqueId]));
    const M3 = memoire({});
    const r3 = await SD.marquerSortiesDossier({ imgs: [brute, photo(1)], numero: '89', M: M3, cle: () => CLE, marquer: async (l, o) => (l[0] === brute ? marquerNode(l, o) : [null]), lire: lireNode, nouvelId });
    dit(r3 && r3.ok === false && r3.raison === 'marque' && !r3.imgs && !M3.t.vrm_fiches_neuves, 'S3c une seule ratée : RIEN ne sort, aucune fiche, la raison rendue', r3);
    const M4 = memoire({ vrm_marquer_photos: { actif: false } });
    const r4 = await SD.marquerSortiesDossier({ imgs: [brute], numero: '90', M: M4, cle: () => CLE, marquer: marquerNode, lire: lireNode, nouvelId });
    dit(r4 && r4.ok && r4.marquee === false && r4.raison === 'reglage' && r4.imgs[0] === brute, 'S3d réglage éteint par lui : telles quelles, dit');
    const r5 = await SD.marquerSortiesDossier({ imgs: [brute], numero: '91', M: memoire({}), cle: () => null, marquer: marquerNode, lire: lireNode, nouvelId });
    dit(r5 && r5.ok === false && r5.raison === 'cle', 'S3e sans clé : rien ne sort');
  }

  // ── S4 le branchement ──
  {
    const fMc = (() => { const i = photosJs.indexOf('export async function marquerPhotosCle('); return i < 0 ? '' : photosJs.slice(i, photosJs.indexOf('\n}', i)); })();
    // (20 déc., suite-trains) Filigrane v3 (Workers en parallèle) : la photo marquée s'appelle `u` et se RENDS ; une relecture
    // ratée lève `rate` et rend null (toute la série ⇒ null). Même règle, jugée sur sa forme d'avant OU d'après.
    dit((/const url = cv\.toDataURL\('image\/jpeg', QUALITE\);[\s\S]{0,400}lireMarqueCleImage\(url, cle\)[\s\S]{0,120}Number\(lu\.id\) !== Number\(id\)\) return null;[\s\S]{0,40}out\.push\(url\)/.test(fMc)
      || (/const (\w+) = cv\.toDataURL\('image\/jpeg', QUALITE\);[\s\S]{0,400}const lu = await lireMarqueCleImage\(\1, cle\);\s*if \(!lu \|\| lu\.etat !== 'lu' \|\| Number\(lu\.id\) !== Number\(id\)\) \{ rate = true; return null; \}[\s\S]{0,160}return \1;/.test(fMc)
        && /return rate \|\| out\.some\(\(u\) => typeof u !== 'string'\) \? null : out;/.test(photosJs)))
      && /fillStyle = '#fff'/.test(fMc),
      'S4a `marquerPhotosCle` relit le JPEG qu’il produit ; ratée ⇒ rien');
    const fSm = (() => { const i = photosJs.indexOf('export async function sortirPhotosMarquees('); return i < 0 ? '' : photosJs.slice(i, photosJs.indexOf('\n}', i)); })();
    dit(/if \(!f\) return \{ sortie: 'sansMarque'/.test(fSm) && /if \(!g \|\| !g\.ok[^\n]*return \{ sortie: 'sansMarque'/.test(fSm) && /const fichiers = await fichiersDe\(g\.imgs, nom\);\s*const sortie = await sortirFichiers\(fichiers\);/.test(fSm) && !/fichiersDe\(imgs/.test(fSm) && /PRET = [^\n]*\bfichiers\b/.test(fSm),
      'S4b `sortirPhotosMarquees` : ne sort que les photos marquées rendues par l’app ; sans porte ou marque ratée ⇒ rien');
    const fichiers = [];
    const parcourir = (d) => { for (const e of fs.readdirSync(path.join(RAC, d), { withFileTypes: true })) { const r = path.join(d, e.name); if (e.isDirectory()) parcourir(r); else if (/\.(jsx?|mjs)$/.test(e.name)) fichiers.push(r); } };
    parcourir('src');
    const directs = fichiers.filter((r) => r !== path.join('src', 'enAttente', 'photos.js')).filter((r) => /\bsortirPhotos\(/.test(lireSrc(r).replace(/\/\/[^\n]*/g, '')));
    dit(directs.length === 0, 'S4c aucune sortie de photos (galerie, partage) n’appelle `sortirPhotos` sans la marque', directs);
    const studio = lireSrc('src/StudioPhoto.jsx');
    dit(!/<a [^>]*href=\{ph\.(?:detoure|ameliore|img)/.test(studio) && /marquerSortie\(\{ num: p\.num/.test(studio) && /if \(!r \|\| !r\.ok/.test(studio), 'S4d le studio de l’app : « Télécharger » ne donne que la photo marquée');
    const appJs = lireSrc('src/App.jsx');
    const appels = (appJs.match(/<StudioPhoto [^>]*>/g) || []).concat(lireSrc('src/ecrans/Comptabilite.jsx').match(/<StudioPhoto [^>]*>/g) || []);
    dit(appels.length >= 2 && appels.every((x) => /marquerSortie=\{marquerPhotoStudio\}/.test(x)), 'S4e chaque écran qui ouvre le studio lui passe la marque', appels.length);
    dit(/const M = React\.useMemo\(\(\) => \(\{[^}]*\bmarquerSortiesDossier\b/.test(appJs) && /export \{[^}]*\bmarquerSortiesDossier\b/.test(appJs) && /lire: lireMarqueCleImage/.test(appJs),
      'S4f l’app fournit la porte (atelier et En attente) avec la relecture');
    dit(/'actif' in r \? !!r\.actif : true/.test(lireSrc('src/atelier/Atelier.jsx')) && /'actif' in r \? !!r\.actif : true/.test(lireSrc('src/enAttente/EnAttente.jsx')) && /c\.marquer !== false/.test(appJs + lireSrc('src/ecrans/GestesDifferes.js')),   // (18 déc.) la création d'article chargée à son premier appel (src/ecrans/GestesDifferes.js)
      'S4g « Marquer mes photos » allumé par défaut (atelier, En attente, création)');
  }
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  return ko;
}

const MUTATIONS = {
  relecture_retiree: { f: 'src/enAttente/photos.js', m: (s) => s.replace("if (!lu || lu.etat !== 'lu' || Number(lu.id) !== Number(id)) return null;", '') },
  qualite_basse: { f: 'src/enAttente/photos.js', m: (s) => s.replace(/export const QUALITE = [0-9.]+;/, 'export const QUALITE = 0.5;') },
  sortie_sans_porte: { f: 'src/enAttente/photos.js', m: (s) => s.replace("if (!f) return { sortie: 'sansMarque', raison: 'marque' };", "if (!f) return { sortie: await sortirPhotos(imgs, nom), marquee: false };") },
  galerie_brute: { f: 'src/atelier/Atelier.jsx', m: (s) => s.replace("const r = await sortirPhotosMarquees(M, cree.finales, cree.numero, 'N' + cree.numero);", "const { sortirPhotos } = await import('../enAttente/photos.js'); const r = { sortie: await sortirPhotos(cree.finales, 'N' + cree.numero) };") },
  dossier_repli: { f: 'src/sortieMarquee.js', m: (s) => s.replace("if (!Array.isArray(m) || typeof m[0] !== 'string') return { ok: false, raison: 'marque' };", "if (!Array.isArray(m) || typeof m[0] !== 'string') { out.push(img); continue; }") },
  dossier_sans_relire: { f: 'src/sortieMarquee.js', m: (s) => s.replace("if (lu && lu.etat === 'lu' && Number(lu.id) === id) { out.push(img); continue; }", "{ out.push(img); continue; }") },
  studio_brut: { f: 'src/StudioPhoto.jsx', m: (s) => s.replace('<button type="button" data-studio-telecharger={ph.id}', '<a href={ph.detoure || ph.ameliore || ph.img} download>x</a><button type="button" data-studio-telecharger={ph.id}') },
  studio_repli: { f: 'src/studioMarque.js', m: (s) => s.replace("if (!Array.isArray(m) || typeof m[0] !== 'string') return { ok: false, raison: 'marque' };", "if (!Array.isArray(m) || typeof m[0] !== 'string') return { ok: true, img, marquee: false };") },
  eteint_defaut: { f: 'src/studioMarque.js', m: (s) => s.replace("'actif' in r ? !!r.actif : true);", "'actif' in r ? !!r.actif : false);") },
  deuxieme_fiche: { f: 'src/sortieMarquee.js', m: (s) => s.replace("if (sansId) {", "if (sansId && false) {") },
  app_sans_porte: { f: 'src/App.jsx', m: (s) => s.replace('modifierArticleEnAttente, marquerSortiesDossier, cleNum,', 'modifierArticleEnAttente, cleNum,') },
};

(async () => {
  if (process.argv.includes('--prouve')) {
    process.env.AUDIT_MUET = '1';
    let rouges = 0;
    for (const [nom, { f, m }] of Object.entries(MUTATIONS)) {
      const base = fs.readFileSync(path.join(RAC, f), 'utf8'); const mute = m(base);
      if (mute === base) { console.log(`⚠️  mutation ${nom} : l’ancre ne correspond plus`); continue; }
      const ko = await juger({ [f]: mute });
      if (ko.length) rouges++;
      console.log(`${ko.length ? '✅' : '❌'} mutation ${nom} : ${ko.length} contrôle(s) rouge(s)${ko.length ? ' — ' + ko[0].m : ''}`);
    }
    console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations attrapées`);
    process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
  }
  const ko = await juger({});
  console.log(ko.length ? `\n❌ ${ko.length} contrôle(s) rouge(s)` : '\n✅ chaque photo qui sort du studio porte la marque de son article, relue');
  process.exit(ko.length ? 1 : 0);
})();
