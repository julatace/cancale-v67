#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA MARQUE QUI RELIE UNE REPUBLICATION, DE LA PHOTO AU N° (12 déc. 2026, republier-main)
//  Julien : « je veux que l'application attribue un filigrane […] pour reconnaître directement l'article qui a été
//  republié » ; son scénario : publié sur le compte A, republié « à la main » deux mois plus tard avec SES filtres
//  sur le compte B, l'ancienne supprimée sur SON clic ⇒ VRM relie tout seul (même article, même N°).
//  Exécute les VRAIES règles (aucune copie) sur des photos INVENTÉES :
//    E1  la photo réglée (`rendrePhotoReglee`, la toile de l'aperçu ET de l'enregistrement), marquée (`poserMarqueCle`)
//        APRÈS le réglage, encodée en JPEG 0,92, décodée : la marque se relit (`lireMarqueCle`) — chemin du filtre de la
//        toile ET chemin des pixels (Safari, `ctx.filter` absent) ; les coins découverts par la rotation restent blancs ;
//    E2  la chaîne entière : `liensParMarque` → `suivisAvecMarques` → `liensRepubMain` → `fusionLiensRecrees` →
//        `repriseNumerosRecreation` : la nouvelle (compte B) prend le N°127, l'ancienne partie ; tant que l'ancienne est
//        encore là, rien ; deux annonces au même code ⇒ rien, et le doute est rendu (`doute: 'deux'`) ;
//    E3  le branchement : la feuille à la main marque APRÈS `rendrePhotoReglee` et partage les fichiers MARQUÉS ;
//        le choix « Republier » passe le doute à la feuille, qui le dit.
//  `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RAC = path.join(__dirname, '..');
const { createCanvas } = require(path.join(RAC, 'node_modules', '@napi-rs', 'canvas'));
const jpeg = require(path.join(RAC, 'node_modules', 'jpeg-js'));

const CLE = 'ab'.repeat(32);
const REG = { rot: 6, bright: 1.08, contrast: 0.8, sat: 1, zoom: 1.05 };   // SES filtres (ceux du banc republier-choix)

// Une photo inventée : fond gris clair, une forme de couleur, du grain (la marque a besoin de texture).
function photoInventee(w, h, k) {
  const cv = createCanvas(w, h); const c = cv.getContext('2d');
  c.fillStyle = '#e6e6e6'; c.fillRect(0, 0, w, h);
  const d = c.getImageData(0, 0, w, h); let s = 1234 + k;
  for (let i = 0; i < d.data.length; i += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = (s % 21) - 10; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n; }
  c.putImageData(d, 0, 0);
  c.fillStyle = ['#2b3fbf', '#c0392b', '#2e8b57'][k % 3]; c.beginPath(); c.ellipse(w / 2, h * 0.55, w * 0.36, h * 0.12, -0.1, 0, Math.PI * 2); c.fill();
  return cv;
}
// La toile de node, et la même SANS `ctx.filter` (comme Safari) : `rendrePhotoReglee` passe alors par les pixels.
const toileNode = (w, h) => createCanvas(w, h);
const toileSansFiltre = (w, h) => {
  const cv = createCanvas(w, h); const g = cv.getContext.bind(cv);
  cv.getContext = (...a) => { const ctx = g(...a); return new Proxy(ctx, { get(t, p) { if (p === 'filter') return undefined; const v = t[p]; return typeof v === 'function' ? v.bind(t) : v; }, set(t, p, v) { if (p === 'filter') return true; t[p] = v; return true; } }); };
  return cv;
};

async function juger(src) {
  const ko = []; const dit = (c, m, d) => { if (!c) ko.push({ m, d }); if (!process.env.AUDIT_MUET) console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'marque-rep-'));
  const ecrire = (rel, txt) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt); return f; };
  // Les modules jugés, copiés (mutations comprises) avec ce qu'ils importent.
  const copier = (rel) => ecrire(rel, src[rel] != null ? src[rel] : fs.readFileSync(path.join(RAC, rel), 'utf8'));
  // Le dossier src entier (les règles importent leurs voisines), puis les fichiers mutés par-dessus.
  fs.cpSync(path.join(RAC, 'src'), path.join(dir, 'src'), { recursive: true, filter: (f) => !/\.(png|jpe?g|webp|svg|woff2?|css)$/i.test(f) });
  for (const rel of Object.keys(src)) if (/\.js$/.test(rel)) copier(rel);
  const importer = async (rel) => import(pathToFileURL(path.join(dir, rel)).href + '?v=' + Math.random());
  let RR, FC, RM, AA, RN;
  try { [RR, FC, RM, AA, RN] = await Promise.all(['src/republierReglages.js', 'src/enAttente/filigraneCle.js', 'src/republierMain.js', 'src/annoncesActions.js', 'src/repriseNumero.js'].map(importer)); }
  catch (e) { dit(false, 'E0 les règles se chargent hors de l’app (leurs imports)', e.message); return ko; }

  // ── E1 la photo : réglée, marquée APRÈS, JPEG 0,92, relue ──
  const W = 600, H = 750, ID = 424242;
  for (const [nom, toile] of [['filtre de la toile', toileNode], ['pixels (Safari)', toileSansFiltre]]) {
    const lus = [], coins = [];
    for (let k = 0; k < 3; k++) {
      const cv = RR.rendrePhotoReglee(toile, photoInventee(W, H, k), W, H, REG);
      const ctx = cv.getContext('2d'); const d = ctx.getImageData(0, 0, W, H);
      FC.poserMarqueCle(d.data, W, H, { cle: CLE, id: ID }); ctx.putImageData(d, 0, 0);
      const octets = jpeg.encode({ data: Buffer.from(d.data.buffer, d.data.byteOffset, d.data.byteLength), width: W, height: H }, Math.round(RR.QUALITE_JPEG_REGLEE * 100)).data;
      const im = jpeg.decode(octets, { useTArray: true, formatAsRGBA: true });
      const x = FC.lireMarqueCle(im.data, im.width, im.height, CLE);
      lus.push(x && x.etat === 'lu' ? Number(x.id) : null);
      const px = (a, b) => { const i = (b * W + a) * 4; return Math.min(im.data[i], im.data[i + 1], im.data[i + 2]); };
      coins.push(Math.min(px(2, 2), px(W - 3, 2), px(2, H - 3), px(W - 3, H - 3)));
    }
    dit(lus.every((x) => x === ID), `E1 ${nom} : 3 photos réglées (rotation, lumière, contraste, zoom) puis marquées, JPEG ${RR.QUALITE_JPEG_REGLEE} : la marque se relit`, lus);
    dit(coins.every((c) => c >= 250), `E1b ${nom} : les coins découverts par la rotation sont blancs, jamais gris`, coins);
  }
  dit(RR.QUALITE_JPEG_REGLEE >= 0.92, 'E1c la photo enregistrée part en JPEG 0,92 au moins (une seule compression)', RR.QUALITE_JPEG_REGLEE);

  // ── E2 le scénario de Julien : A → B, par la marque, le N° suit ──
  const suivis = { 9210: { uid: '111', num: '127', marqueId: ID, marquees: true, dest: '222', photosAt: '2026-12-12T10:00:00Z', at: '2026-12-12T10:00:00Z' } };
  const compte = { 9290: '222', 9291: '222', 9210: '111' };
  const numeros = { 9210: { numero: '127' } };
  const chaine = ({ marques, enLigne, presentes = [] }) => {
    const liens = RM.liensParMarque(suivis, { marques, compteDe: (id) => compte[id] || '', fiches: {} });
    const eff = RM.suivisAvecMarques(suivis, liens);
    const recrees = AA.fusionLiensRecrees({}, AA.liensRepubMain(eff, { presentes: new Set(presentes), dejaRecrees: {} }));
    const rep = RN.repriseNumerosRecreation({ enLigneIds: enLigne, numeros, recrees });
    return { liens, rep };
  };
  const n = (rep, id) => { const x = rep && rep[id]; return x == null ? '' : String(typeof x === 'object' ? (x.numero != null ? x.numero : '') : x); };
  {
    const { liens, rep } = chaine({ marques: { 9290: 'k' + ID, 9291: 'k' + (ID + 7) }, enLigne: ['9290', '9291'] });
    dit(liens['9210'] && liens['9210'].nouvelId === '9290' && n(rep, '9290') === '127' && n(rep, '9291') === '', 'E2 l’ancienne (compte A) supprimée, la nouvelle (compte B) reconnue par SA marque : elle reprend le N°127, la jumelle rien', { liens, rep });
  }
  {
    const { liens, rep } = chaine({ marques: { 9290: 'k' + ID }, enLigne: ['9210', '9290'] });
    dit(liens['9210'] && liens['9210'].nouvelId === '9290' && n(rep, '9290') === '', 'E2b l’ancienne encore en ligne : le lien est connu, le N°127 attend (jamais deux articles présents sous un N°)', { liens, rep });
  }
  {
    const { rep } = chaine({ marques: { 9290: 'k' + ID }, enLigne: ['9290'], presentes: ['9210'] });
    dit(n(rep, '9290') === '', 'E2c l’ancienne masquée (encore chez lui) : rien ne passe', rep);
  }
  {
    const { liens, rep } = chaine({ marques: { 9290: 'k' + ID, 9291: 'k' + ID }, enLigne: ['9290', '9291'] });
    dit(liens['9210'] && liens['9210'].doute === 'deux' && n(rep, '9290') === '' && n(rep, '9291') === '', 'E2d deux annonces au même code : RIEN n’est relié, le doute est rendu', { liens, rep });
  }
  {
    const { liens } = chaine({ marques: { 9290: 'k' + ID }, enLigne: ['9290'] });
    const autreCompte = RM.liensParMarque(suivis, { marques: { 9290: 'k' + ID }, compteDe: () => '111', fiches: {} });
    dit(liens['9210'] && !autreCompte['9210'], 'E2e la marque ne vaut que sur le compte de destination choisi (B), jamais ailleurs', autreCompte);
  }

  // ── E3 le branchement ──
  const ecran = String(src['src/ecrans/Republier.jsx'] != null ? src['src/ecrans/Republier.jsx'] : fs.readFileSync(path.join(RAC, 'src/ecrans/Republier.jsx'), 'utf8'));
  const compta = String(src['src/ecrans/Comptabilite.jsx'] != null ? src['src/ecrans/Comptabilite.jsx'] : fs.readFileSync(path.join(RAC, 'src/ecrans/Comptabilite.jsx'), 'utf8'));
  const i0 = ecran.indexOf('function usePhotosReglees('); const hook = i0 >= 0 ? ecran.slice(i0, ecran.indexOf('\nfunction ', i0 + 10)) : '';
  const iR = hook.indexOf('rendrePhotoReglee(toileDoc'), iM = hook.indexOf('marquerOctets('), iB = hook.indexOf("toBlob(ok, 'image/jpeg', QUALITE_JPEG_REGLEE)"), iL = hook.indexOf('relireMarque(blob');
  dit(iR >= 0 && iM > iR && iB > iM && iL > iB, 'E3 la feuille à la main : réglage, PUIS marque, PUIS un seul JPEG, PUIS relecture sur ce JPEG', { iR, iM, iB, iL });
  dit(/navigator\.share\(\{ files/.test(ecran) && !/files: [^\n]*\.map\(\(?\w+\)? => \w+\.(?:src|url)\)/.test(ecran), 'E3b le partage reçoit les fichiers produits (les marqués), pas les adresses d’origine');
  dit(/douteMarque=\{\(\(liensMarqueMain\|\|\{\}\)\[String\(paire\.id\)\]\|\|\{\}\)\.doute\|\|''\}/.test(compta) && /data-rgm-doute-marque=\{douteMarque\}/.test(ecran), 'E3c le doute de la règle arrive à la feuille, qui le dit');

  // ── E4 le studio (src/StudioPhoto.jsx) : la photo qui SORT porte la marque de SON article, relue ; la fiche la relie ──
  let SM, EA;
  try { [SM, EA] = await Promise.all(['src/studioMarque.js', 'src/enAttente.js'].map(importer)); } catch (e) { dit(false, 'E4 le module du studio se charge', e.message); }
  if (SM && EA) {
    const memoire = (init = {}) => { const t = JSON.parse(JSON.stringify(init)); return { t, load: (k, d) => (k in t ? JSON.parse(JSON.stringify(t[k])) : d), save: (k, v) => { t[k] = JSON.parse(JSON.stringify(v)); }, emettre: () => {} }; };
    // `marquer` comme src/enAttente/photos.js `marquerPhotosCle` : fond blanc, marque, JPEG, RELUE (null si la relecture échoue).
    const W2 = 480, H2 = 640;
    const versJpeg = (cv) => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height); return jpeg.encode({ data: Buffer.from(d.data.buffer, d.data.byteOffset, d.data.byteLength), width: cv.width, height: cv.height }, 84).data.toString('base64'); };
    const marquerNode = async (imgs, { cle, id }) => imgs.map((b64) => {
      const im = jpeg.decode(Buffer.from(b64, 'base64'), { useTArray: true, formatAsRGBA: true });
      if (!FC.poserMarqueCle(im.data, im.width, im.height, { cle, id })) return null;
      const out = jpeg.encode({ data: Buffer.from(im.data.buffer, im.data.byteOffset, im.data.byteLength), width: im.width, height: im.height }, 84).data;
      const re = jpeg.decode(out, { useTArray: true, formatAsRGBA: true }); const lu = FC.lireMarqueCle(re.data, re.width, re.height, CLE);
      return lu && lu.etat === 'lu' && Number(lu.id) === Number(id) ? out.toString('base64') : null;
    });
    const photo = versJpeg(photoInventee(W2, H2, 1));
    const lire = (b64) => { const im = jpeg.decode(Buffer.from(b64, 'base64'), { useTArray: true, formatAsRGBA: true }); const x = FC.lireMarqueCle(im.data, im.width, im.height, CLE); return x && x.etat === 'lu' ? Number(x.id) : null; };
    let n = 1; const nouvelId = (pris) => { let v = 700000 + n++; while (pris.has(v)) v++; return v; };
    // E4a un article du stock (N°131), sans fiche : la photo sort marquée, SA fiche « studio » est posée, la marque la désigne.
    const M1 = memoire({ vrm_cle_marque: { cle: CLE }, vrm_repub_main: { 9210: { marqueId: 700001 } } });
    const r1 = await SM.marquerSortieStudio({ img: photo, numero: '131', titre: 'Asics Gel', M: M1, cle: () => CLE, marquer: marquerNode, nouvelId });
    const f1 = Object.values(M1.t.vrm_fiches_neuves || {});
    const id1 = r1 && r1.ok ? lire(r1.img) : null;
    const ide = id1 ? EA.identiteEnAttente({ codePhoto: 'k' + id1, ouvertes: f1 }) : null;
    dit(r1 && r1.ok && r1.marquee && id1 === r1.marqueId && f1.length === 1 && f1[0].numero === '131' && f1[0].marquees === true && Number(f1[0].marqueId) === id1 && id1 !== 700001 && ide && ide.numero === '131' && ide.par === 'marque',
      'E4a studio : la photo téléchargée porte la marque (relue sur le fichier) ; SA fiche (N°131) la relie, identifiant jamais pris par une republication', { r: r1 && { ok: r1.ok, marqueId: r1.marqueId }, id1, fiches: f1.map((f) => [f.numero, f.marqueId, f.origine]), ide: ide && { numero: ide.numero, par: ide.par } });
    // E4b le même article une 2e fois : MÊME identifiant, aucune 2e fiche.
    const r2 = await SM.marquerSortieStudio({ img: photo, numero: '0131', titre: '', M: M1, cle: () => CLE, marquer: marquerNode, nouvelId });
    dit(r2 && r2.ok && r2.marqueId === id1 && Object.keys(M1.t.vrm_fiches_neuves || {}).length === 1, 'E4b le même article (« 0131 » = « 131 ») : la même marque, une seule fiche', { r2: r2 && r2.marqueId, n: Object.keys(M1.t.vrm_fiches_neuves || {}).length });
    // E4c une marque ratée (relecture qui échoue) : RIEN ne sort, aucune fiche, et c'est rendu (jamais une photo sans marque en silence).
    const M3 = memoire({ vrm_cle_marque: { cle: CLE } });
    const r3 = await SM.marquerSortieStudio({ img: photo, numero: '140', M: M3, cle: () => CLE, marquer: async () => [null], nouvelId });
    dit(r3 && r3.ok === false && r3.raison === 'marque' && !r3.img && !M3.t.vrm_fiches_neuves, 'E4c marque ratée : aucun fichier, aucune fiche, la raison rendue', r3);
    // E4d « Marquer mes photos » : allumé par défaut ; SON « éteint » est gardé et dit.
    const M4 = memoire({ vrm_cle_marque: { cle: CLE }, vrm_marquer_photos: { actif: false } });
    const r4 = await SM.marquerSortieStudio({ img: photo, numero: '141', M: M4, cle: () => CLE, marquer: marquerNode, nouvelId });
    dit(SM.marquerActifLu(null) === true && SM.marquerActifLu({}) === true && r4 && r4.ok && r4.marquee === false && r4.raison === 'reglage' && !M4.t.vrm_fiches_neuves, 'E4d « Marquer mes photos » allumé par défaut ; éteint par lui : le fichier sort tel quel, dit', r4 && { marquee: r4.marquee, raison: r4.raison });
    // E4e sans clé lisible : rien ne sort.
    const r5 = await SM.marquerSortieStudio({ img: photo, numero: '142', M: memoire({}), cle: () => null, marquer: marquerNode, nouvelId });
    dit(r5 && r5.ok === false && r5.raison === 'cle', 'E4e sans clé de marque : rien ne sort, la raison rendue', r5);
  }
  // ── E5 le branchement des sorties ──
  const lireSrc = (rel) => String(src[rel] != null ? src[rel] : fs.readFileSync(path.join(RAC, rel), 'utf8'));
  const photosJs = lireSrc('src/enAttente/photos.js'), studio = lireSrc('src/StudioPhoto.jsx'), appJs = lireSrc('src/App.jsx'), atelier = lireSrc('src/atelier/Atelier.jsx'), enAtt = lireSrc('src/enAttente/EnAttente.jsx');
  const fMc = (() => { const i = photosJs.indexOf('export async function marquerPhotosCle('); return i < 0 ? '' : photosJs.slice(i, photosJs.indexOf('\n}', i)); })();
  dit(/const url = cv\.toDataURL\('image\/jpeg', QUALITE\);[\s\S]{0,400}lireMarqueCleImage\(url, cle\)[\s\S]{0,120}Number\(lu\.id\) !== Number\(id\)\) return null;[\s\S]{0,40}out\.push\(url\)/.test(fMc) && /fillStyle = '#fff'/.test(fMc),
    'E5a `marquerPhotosCle` (atelier, en attente, studio) : fond blanc, marque, JPEG, RELUE sur ce JPEG ; une relecture ratée ⇒ rien');
  dit(!/<a href=\{ph\.(?:detoure|ameliore|img)/.test(studio) && /marquerSortie\(\{ num: p\.num/.test(studio) && /a\.href = r\.img/.test(studio) && /if \(!r \|\| !r\.ok/.test(studio),
    'E5b le studio de l’app : « Télécharger » ne donne que la photo marquée rendue par `marquerSortie` (plus aucun lien vers la photo brute)');
  const appels = (appJs.match(/<StudioPhoto [^>]*>/g) || []).concat(lireSrc('src/ecrans/Comptabilite.jsx').match(/<StudioPhoto [^>]*>/g) || []);
  dit(appels.length >= 2 && appels.every((x) => /marquerSortie=\{marquerPhotoStudio\}/.test(x)), 'E5c chaque écran qui ouvre le studio lui passe la marque', appels.length);
  dit(/'actif' in r \? !!r\.actif : true/.test(atelier) && /'actif' in r \? !!r\.actif : true/.test(enAtt), 'E5d « Marquer mes photos » allumé par défaut dans l’atelier et En attente (un choix posé gardé)');
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  return ko;
}

const MUTATIONS = {
  relecture_retiree: { f: 'src/enAttente/photos.js', m: (s) => s.replace("if (!lu || lu.etat !== 'lu' || Number(lu.id) !== Number(id)) return null;", '') },
  studio_brut: { f: 'src/StudioPhoto.jsx', m: (s) => s.replace("<button type=\"button\" data-studio-telecharger={ph.id}", "<a href={ph.detoure || ph.ameliore || ph.img} download>x</a><button type=\"button\" data-studio-telecharger={ph.id}") },
  studio_repli_sans_marque: { f: 'src/studioMarque.js', m: (s) => s.replace("if (!Array.isArray(m) || typeof m[0] !== 'string') return { ok: false, raison: 'marque' };", "if (!Array.isArray(m) || typeof m[0] !== 'string') return { ok: true, img, marquee: false };") },
  studio_eteint_defaut: { f: 'src/studioMarque.js', m: (s) => s.replace("'actif' in r ? !!r.actif : true);", "'actif' in r ? !!r.actif : false);") },
  studio_sans_prop: { f: 'src/ecrans/Comptabilite.jsx', m: (s) => s.replace('<StudioPhoto C={C} base={STUDIO_BASE} marquerSortie={marquerPhotoStudio} ', '<StudioPhoto C={C} base={STUDIO_BASE} ') },
  marque_avant_reglage: { f: 'src/ecrans/Republier.jsx', m: (s) => s.replace('const cv = rendrePhotoReglee(toileDoc, img, w, h, r);', 'marquerOctets(null); const cv = rendrePhotoReglee(toileDoc, img, w, h, r);') },
  pixels_coins_gris: { f: 'src/republierReglages.js', m: (s) => s.replace("if (dessinerPhotoReglee(ctx, img, w, h, x) === 'pixels' && couleurs) {", "if (dessinerPhotoReglee(ctx, img, w, h, x) === 'pixels' && couleurs) { const d0 = ctx.getImageData(0, 0, w, h); appliquerCouleursPixels(d0.data, x); ctx.putImageData(d0, 0, 0); } if (false) {") },
  qualite_basse: { f: 'src/republierReglages.js', m: (s) => s.replace('export const QUALITE_JPEG_REGLEE = 0.92;', 'export const QUALITE_JPEG_REGLEE = 0.7;') },
  doute_relie: { f: 'src/republierMain.js', m: (s) => s.replace("else if (ids.length > 1) out[anc] = { doute: 'deux' };", "else if (ids.length > 1) out[anc] = { nouvelId: ids[0] };") },
  doute_tu: { f: 'src/ecrans/Comptabilite.jsx', m: (s) => s.replace("douteMarque={((liensMarqueMain||{})[String(paire.id)]||{}).doute||''}", '') },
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
  console.log(ko.length ? `\n❌ ${ko.length} contrôle(s) rouge(s)` : '\n✅ la marque relie une republication, de la photo réglée au N° repris (et rien quand deux annonces la portent)');
  process.exit(ko.length ? 1 : 0);
})();
