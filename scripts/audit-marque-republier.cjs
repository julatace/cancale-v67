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
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  return ko;
}

const MUTATIONS = {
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
