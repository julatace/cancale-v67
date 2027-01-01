// ═══════════════════════════════════════════════════════════
//  AUDIT — L'ATELIER DE MISE EN VENTE : LE TRI EN PAQUETS, L'IA DU NAVIGATEUR, « ANNONCE RECONNUE » (9 déc., lot atelier-vente)
//  EXÉCUTE src/atelier/paquets.js, src/atelier/iaFiche.js, src/atelier/reconnue.js sur des images SYNTHÉTIQUES
//  (scripts/_images-synthetiques.cjs : jamais une vraie photo dans le dépôt). Juge des nombres et des listes, jamais un libellé.
//   P1 10 articles (fonds différents) ⇒ 10 paquets, chacun UN seul article, toutes les photos, aucun « à revoir » ;
//   P2 la même table pour toutes les paires ⇒ pareil (c'est la paire qui compte, pas le fond) ;
//   P3 une photo d'une autre paire prise au milieu d'une séance ⇒ CE paquet « à vérifier » (désaccord), l'intrus nommé, en tête ;
//   P4 la même paire photographiée deux fois (une pause entre) ⇒ deux paquets « semblables » qui se désignent ; Fusionner ⇒ un ;
//   P5 sans heure (photos sans EXIF ni date) ⇒ la ressemblance coupe : 10 paquets purs ;
//   P6 ses corrections (déplacer, séparer, retirer, fusionner, accepter) : aucune photo perdue ni doublée, un paquet vide disparaît ;
//   P7 l'heure EXIF (DateTimeOriginal) lue dans un JPEG fabriqué ici ; un fichier sans EXIF ⇒ null ;
//   P8 RIEN avant « Valider » : dans Atelier.jsx, `creerArticleEnAttente` n'est appelé que par `valider` (le tri) et
//      `enregistrerDossier` (SON « Enregistrer » du studio, 11 déc. — remplace « Continuer ») ; le tri ne réserve rien ;
//      (11 déc., studio-photo) le viseur de VRM (getUserMedia) vit dans src/atelier/Studio.jsx SEULEMENT, s'arrête dès que
//      l'app est cachée ; jamais l'appareil du téléphone (31 déc. : écran blanc) ;
//   P9 (refait le 22 déc. soir, décision du 22 déc.) l'IA de CHROME : jamais sur iPhone / iPad / Android même si l'API existe ;
//      l'IA EN LIGNE (serveur) : ni le navigateur ni l'appareil ne la ferment — c'est le SERVEUR qui décide, par le plan
//      (Tout VRM 20 € et Illimité 25 € payés : des crédits ; Gratuit et Extension 10 € : zéro), téléphone compris ; la source
//      n'est jamais affichée ; l'entrée image DEMANDÉE à l'API (pas su ⇒ non) ; une taille qui n'est pas une forme LUE
//      (pointure 15–55, S/M/L/XL, W32/L34) ou un état hors liste ⇒ vide et « pas sûr » ; une valeur vide n'est jamais « sûre » ;
//   P10 « Annonce reconnue » : une fois par annonce, seulement par la marque.
//  `--prouve` : mutations ⇒ l'audit DOIT rougir.
// ═══════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const S = require('./_images-synthetiques.cjs');
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = {
  'intrus-ignore': ['src/atelier/paquets.js', 'if (dSien <= SEUIL_INTRUS) return false;', 'return false;'],
  'heure-ignoree': ['src/atelier/paquets.js', 'export const ECART_MIN_MS = 45e3;', 'export const ECART_MIN_MS = 45e9;'],
  'fond-garde': ['src/atelier/paquets.js', 'if (!nb || bord[c] / nb <= PART_FOND)', 'if (true)'],
  'ia-iphone': ['src/atelier/iaFiche.js', "if (/iPhone|iPad|iPod|Android|Mobile/i.test(ua)) return true;", ''],
  'ia-taille': ['src/atelier/iaFiche.js', "  return Number.isFinite(n) && n >= 15 && n <= 55 ? String(t[1]).replace('.', ',') : '';", "  return v;"],
  'chrome-telephone': ['src/iaNavigateur.js', "  if (!chromePermisIci(n)) return 'absente';", ''],
  'ia-taille-lettres': ['src/atelier/iaFiche.js', "  if (TAILLES_LETTRES.includes(lettre)) return lettre;", ""],
  'dit-deux-fois': ['src/atelier/reconnue.js', 'const neuves = l.filter((x) => !deja.has(String(x.cible)));', 'const neuves = l;'],
  'cree-au-tri': ['src/atelier/Atelier.jsx', "      if (pq.length <= 1) { setPaquets([]); setEtape('photos'); }", "      M.creerArticleEnAttente({ photos: [] });\n      if (pq.length <= 1) { setPaquets([]); setEtape('photos'); }"],
};

async function charger(mutation) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-atv-'));
  const lire = (rel) => { let s = fs.readFileSync(path.join(R, rel), 'utf8'); const m = mutation && MUTATIONS[mutation]; if (m && m[0] === rel) { if (!s.includes(m[1])) throw new Error('mutation non appliquée : ' + mutation); s = s.replace(m[1], m[2]); } return s; };
  fs.mkdirSync(path.join(tmp, 'atelier'), { recursive: true }); fs.mkdirSync(path.join(tmp, 'depot'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'atelier', 'paquets.js'), lire('src/atelier/paquets.js'));
  fs.writeFileSync(path.join(tmp, 'atelier', 'reconnue.js'), lire('src/atelier/reconnue.js'));
  fs.writeFileSync(path.join(tmp, 'atelier', 'iaFiche.js'), lire('src/atelier/iaFiche.js'));
  fs.writeFileSync(path.join(tmp, 'iaNavigateur.js'), lire('src/iaNavigateur.js'));
  // (22 déc., pack-ia) iaNavigateur.js lit l'état de l'IA en ligne (src/iaEnLigne.js, aucun import) : le vrai module, à côté.
  fs.writeFileSync(path.join(tmp, 'iaEnLigne.js'), fs.readFileSync(path.join(R, 'src', 'iaEnLigne.js'), 'utf8'));
  fs.mkdirSync(path.join(tmp, 'ia'), { recursive: true });   // (23 déc.) iaEnLigne.js lit ses consignes de src/ia/consignesModele.js (module pur)
  fs.writeFileSync(path.join(tmp, 'ia', 'consignesModele.js'), fs.readFileSync(path.join(R, 'src', 'ia', 'consignesModele.js'), 'utf8'));
  fs.writeFileSync(path.join(tmp, 'depot', 'regles.js'), "export const ETATS_DEPOT = Object.freeze(['Neuf avec étiquette', 'Neuf sans étiquette', 'Très bon état', 'Bon état', 'Satisfaisant']);\n");
  // (22 déc., train ext 11 — publier-refonte) iaFiche.js lit la liste des matières de src/enAttente/remplirFiche.js : la VRAIE
  // liste, recopiée de sa ligne (le module complet tire tr() et l'arbre des catégories, hors de ce banc).
  fs.mkdirSync(path.join(tmp, 'enAttente'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'enAttente', 'remplirFiche.js'), (/^export const MATIERES_FICHE = .*$/m.exec(fs.readFileSync(path.join(R, 'src', 'enAttente', 'remplirFiche.js'), 'utf8')) || ['export const MATIERES_FICHE = [];'])[0] + '\n');
  // (22 déc., fusion ia-qualite) iaFiche.js lit DETAILS_VUS de src/publier/annonceVinted.js : la VRAIE liste, recopiée de sa ligne.
  // (23 déc.) Elle vit dans src/ia/consignesVocabulaire.js (vocabulaire, hors interface) ; liste absente ⇒ le banc s'arrête (jamais un repli vide).
  fs.mkdirSync(path.join(tmp, 'publier'), { recursive: true });
  const dv = /^export const DETAILS_VUS = [\s\S]*?\]\);$/m.exec(fs.readFileSync(path.join(R, 'src', 'ia', 'consignesVocabulaire.js'), 'utf8'));
  if (!dv) throw new Error('DETAILS_VUS introuvable dans src/ia/consignesVocabulaire.js');
  fs.writeFileSync(path.join(tmp, 'publier', 'annonceVinted.js'), dv[0] + '\n');
  fs.writeFileSync(path.join(tmp, 'publier', 'defauts.js'), fs.readFileSync(path.join(R, 'src', 'publier', 'defauts.js'), 'utf8'));   // module pur, sans import
  // (24 déc., ia-chrome-qualite) iaFiche.js neutralise SES exemples de style (src/publier/exemplesVendus.js, module pur : il lit le vocabulaire).
  fs.writeFileSync(path.join(tmp, 'publier', 'exemplesVendus.js'), fs.readFileSync(path.join(R, 'src', 'publier', 'exemplesVendus.js'), 'utf8'));
  fs.writeFileSync(path.join(tmp, 'ia', 'consignesVocabulaire.js'), fs.readFileSync(path.join(R, 'src', 'ia', 'consignesVocabulaire.js'), 'utf8'));
  // iaNavigateur.js lit etatEnLigne (pack-ia) : ici « pas su » (null), ce banc ne juge que l'IA de Chrome (faux modèle).
  fs.writeFileSync(path.join(tmp, 'iaEnLigne.js'), 'export const etatEnLigne = () => null;\n');
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const P = await import(pathToFileURL(path.join(tmp, 'atelier', 'paquets.js')).href);
  const I = await import(pathToFileURL(path.join(tmp, 'atelier', 'iaFiche.js')).href);
  const N = await import(pathToFileURL(path.join(tmp, 'atelier', 'reconnue.js')).href);
  const NAV = await import(pathToFileURL(path.join(tmp, 'iaNavigateur.js')).href);
  // (23 déc.) un plan AVEC IA (19,99 €) : la porte du plan (« pas su » fermé) est jugée par audit-ia-offre-app.
  NAV.poserPorteIA(() => true);
  return { P, I, N, NAV, atelier: lire('src/atelier/Atelier.jsx'), regles: fs.readFileSync(path.join(R, 'src', 'depot', 'regles.js'), 'utf8') };
}

function jpegExif(dateTexte) {
  // SOI · APP1 « Exif » (TIFF petit-boutiste : IFD0 → pointeur ExifIFD → DateTimeOriginal) · EOI
  const txt = Buffer.from(dateTexte + '\0', 'latin1');
  const tiff = Buffer.alloc(8 + 2 + 12 + 4 + 2 + 12 + 4 + txt.length);
  tiff.write('II', 0, 'latin1'); tiff.writeUInt16LE(42, 2); tiff.writeUInt32LE(8, 4);
  let o = 8; tiff.writeUInt16LE(1, o); o += 2;
  const exifIfd = 8 + 2 + 12 + 4;
  tiff.writeUInt16LE(0x8769, o); tiff.writeUInt16LE(4, o + 2); tiff.writeUInt32LE(1, o + 4); tiff.writeUInt32LE(exifIfd, o + 8); o += 12;
  tiff.writeUInt32LE(0, o); o += 4;
  tiff.writeUInt16LE(1, o); o += 2;
  const pos = exifIfd + 2 + 12 + 4;
  tiff.writeUInt16LE(0x9003, o); tiff.writeUInt16LE(2, o + 2); tiff.writeUInt32LE(txt.length, o + 4); tiff.writeUInt32LE(pos, o + 8); o += 12;
  tiff.writeUInt32LE(0, o); o += 4; txt.copy(tiff, o);
  const corps = Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), tiff]);
  const app1 = Buffer.alloc(4); app1.writeUInt16BE(0xffe1, 0); app1.writeUInt16BE(corps.length + 2, 2);
  const b = Buffer.concat([Buffer.from([0xff, 0xd8]), app1, corps, Buffer.from([0xff, 0xd9])]);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}

async function passe(mutation) {
  const { P, I, N, NAV, atelier } = await charger(mutation);
  let rouges = 0;
  const dit = (ok, quoi, d) => { if (!ok) rouges++; if (!PROUVE) console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (!ok && d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 500) : '')); };
  const trier = (opts, sansHeure = false) => {
    const j = S.jeu(opts);
    const sig = j.map((x) => P.signatureCouleurs(S.rgbaDe(x.params), 96, 72));
    const pq = P.regrouper(j.map((x, i) => ({ cle: 'c' + i, heure: sansHeure ? null : x.heure, signature: sig[i] })));
    const art = (k) => j[Number(k.slice(1))].article;
    return { j, pq, art, resume: pq.map((p) => ({ arts: [...new Set(p.photos.map(art))], n: p.photos.length, raison: p.raison, intrus: (p.intrus || []).map(art) })) };
  };
  const purs = (t) => t.resume.every((r) => r.arts.length === 1) && new Set(t.resume.map((r) => r.arts[0])).size === t.resume.length && t.resume.reduce((s, r) => s + r.n, 0) === t.j.length;

  for (const g of [7, 11, 23]) {
    const t = trier({ graine: g });
    dit(t.pq.length === 10 && purs(t) && t.resume.every((r) => !r.raison), `P1 graine ${g} : 10 articles ⇒ 10 paquets purs, ${t.j.length} photos toutes rangées, aucun « à revoir »`, t.resume);
    const u = trier({ graine: g, fondCommun: true });
    dit(u.pq.length === 10 && purs(u) && u.resume.every((r) => !r.raison), `P2 graine ${g} : la même table pour toutes ⇒ 10 paquets purs`, u.resume);
  }
  {
    const t = trier({ graine: 11, fondCommun: true, intrus: [3, 6] });
    const r0 = t.resume[0];
    dit(t.pq.length === 10 && r0.raison === 'desaccord' && r0.arts.includes(6) && r0.intrus.length === 1 && r0.intrus[0] === 3 && t.resume.slice(1).every((r) => !r.raison),
      'P3 une photo de la paire 3 au milieu de la séance 6 ⇒ CE paquet « à vérifier », l’intrus (paire 3) nommé, en tête ; les autres prêts', t.resume);
    const p = t.pq[0]; const k = p.intrus[0]; const vers = t.pq.find((x) => x !== p && x.photos.some((c) => t.art(c) === 3));
    const apres = P.deplacerPhoto(t.pq, k, vers.id);
    const a0 = apres.find((x) => x.id === p.id);
    dit(a0 && !a0.raison && apres.find((x) => x.id === vers.id).photos.includes(k), 'P3 l’intrus déplacé vers sa paire ⇒ le désaccord est tranché', a0);
  }
  {
    const t = trier({ graine: 5, fondCommun: true, jumeaux: [8, 9] });
    const s = t.pq.filter((p) => p.raison === 'semblable');
    dit(t.pq.length === 10 && s.length === 2 && s[0].semblableA === s[1].id && s[1].semblableA === s[0].id && t.pq.indexOf(s[0]) < 2 && t.pq.indexOf(s[1]) < 2,
      'P4 la même paire en deux séances ⇒ deux paquets « semblables » qui se désignent, en tête', t.resume);
    const f = P.fusionner(t.pq, s[0].id, s[1].id);
    dit(f.length === 9 && f.every((p) => !p.raison) && f.reduce((x, p) => x + p.photos.length, 0) === t.j.length, 'P4 « Fusionner » ⇒ 9 paquets, plus rien à revoir, aucune photo perdue', f.map((p) => p.photos.length));
  }
  {
    const t = trier({ graine: 7 }, true);
    dit(t.pq.length === 10 && purs(t), 'P5 sans heure ⇒ la ressemblance coupe : 10 paquets purs', t.resume);
  }
  {
    const t = trier({ graine: 23 });
    const toutes = (l) => l.flatMap((p) => p.photos).sort().join();
    const ref = toutes(t.pq);
    const a = t.pq[2], b = t.pq[5];
    let l = P.deplacerPhoto(t.pq, a.photos[0], b.id);
    const ok1 = toutes(l) === ref && l.find((p) => p.id === b.id).photos.includes(a.photos[0]) && !l.find((p) => p.id === a.id).photos.includes(a.photos[0]);
    l = P.separerPhoto(l, b.photos[1]);
    const ok2 = toutes(l) === ref && l.length === 11 && l.some((p) => p.photos.length === 1 && p.photos[0] === b.photos[1]);
    const seul = l.find((p) => p.photos.length === 1);
    const l2 = P.deplacerPhoto(l, seul.photos[0], a.id);
    const ok3 = toutes(l2) === ref && l2.length === 10;
    const l3 = P.retirerPhoto(l2, a.photos[1]);
    const ok4 = toutes(l3).split(',').length === t.j.length - 1 && !toutes(l3).includes(a.photos[1] + ',') && !toutes(l3).split(',').includes(a.photos[1]);
    dit(ok1 && ok2 && ok3 && ok4, 'P6 déplacer · séparer · re-déplacer (paquet vidé ⇒ disparu) · retirer : aucune photo perdue ni doublée', { ok1, ok2, ok3, ok4 });
  }
  {
    const t = P.heureExif(jpegExif('2026:12:09 14:27:05'));
    const attendu = new Date(2026, 11, 9, 14, 27, 5).getTime();
    const sans = P.heureExif(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]).buffer);
    const png = P.heureExif(new Uint8Array([0x89, 0x50, 0x4e, 0x47]).buffer);
    dit(t === attendu && sans === null && png === null, 'P7 DateTimeOriginal lu dans un JPEG fabriqué ; sans EXIF ⇒ null ; autre format ⇒ null', { t, attendu, sans, png });
  }
  {
    const src = atelier.replace(/\/\/[^\n]*/g, '');
    const appels = [...src.matchAll(/creerArticleEnAttente\s*\(/g)].map((m) => m.index);
    const fonctionDe = (i) => { const avant = src.slice(0, i); const m = [...avant.matchAll(/const (\w+) = async \([^)]*\) => \{/g)].pop(); return m ? m[1] : '?'; };
    const qui = appels.map(fonctionDe);
    dit(qui.length === 2 && qui.includes('valider') && qui.includes('enregistrerDossier'), 'P8 creerArticleEnAttente appelé SEULEMENT par `valider` et `enregistrerDossier` (rien pendant le tri)', qui);
    const tri = atelier.slice(atelier.indexOf('const ajouter = async'), atelier.indexOf('// « Depuis mes photos »')).replace(/\/\/[^\n]*/g, '');
    dit(!/creerArticleEnAttente|\bsave\(|modifierArticleEnAttente/.test(tri), 'P8 le tri (ajouter → regrouper) n’écrit rien et ne réserve rien', tri.length);
    const studioSrc = fs.readFileSync(path.join(R, 'src', 'atelier', 'Studio.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
    // (12 déc., studio-qualite) le flux est ouvert / arrêté par src/atelier/camera.js (`ouvrirFlux`, `arreterFlux`), pour le seul viseur ;
    // (31 déc.) caméra refusée ⇒ la photothèque, plus jamais l'appareil du téléphone ; aucun micro, aucun enregistreur.
    const cameraSrc = fs.readFileSync(path.join(R, 'src', 'atelier', 'camera.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
    dit(!/getUserMedia|ouvrirFlux/.test(src) && !/capture=/.test(src) && /ouvrirFlux\(face\)/.test(studioSrc) && /arreterFlux\(/.test(studioSrc) && !/capture=/.test(studioSrc) && /visibilitychange/.test(studioSrc)
      && /getUserMedia\(demande\)/.test(cameraSrc) && /const demande = face === 'environment' \? base : \{ audio: false,/.test(cameraSrc) && (cameraSrc.match(/audio: false,\n\s*video: Object\.freeze/g) || []).length === 2 && /audio: false,\n\s*video: Object\.freeze/.test(cameraSrc) && !/audio: true/.test(cameraSrc) && !/MediaRecorder/.test(cameraSrc + studioSrc) && /\.stop\(\)/.test(cameraSrc), 'P8 le flux caméra seulement dans le viseur du studio (src/atelier/camera.js, sans micro, arrêté quand l’app est cachée) ; jamais l’appareil du téléphone (31 déc., écran blanc)');
  }
  {
    const api = { create: async () => ({}), availability: async (o) => (o && o.expectedInputs && o.expectedInputs.some((x) => x.type === 'image') ? 'unavailable' : 'available') };
    const w = { LanguageModel: api };
    const iphone = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1', maxTouchPoints: 5 };
    const ipad = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15', maxTouchPoints: 5 };
    const android = { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 Chrome/141.0 Mobile Safari/537.36', userAgentData: { mobile: true } };
    const ordi = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/141.0 Safari/537.36', maxTouchPoints: 0, userAgentData: { mobile: false } };
    const res = { iphone: I.iaProposable({ w, n: iphone }), ipad: I.iaProposable({ w, n: ipad }), android: I.iaProposable({ w, n: android }), ordi: I.iaProposable({ w, n: ordi }), ordiSansApi: I.iaProposable({ w: {}, n: ordi }) };
    dit(!res.iphone && !res.ipad && !res.android && res.ordi && !res.ordiSansApi, 'P9 IA proposée sur Chrome d’ordinateur avec l’API seulement (iPhone, iPad, Android : jamais)', res);
    const img1 = await I.lectureImage({ w });
    const img2 = await I.lectureImage({ w: { LanguageModel: { create: async () => ({}), availability: async () => 'available' } } });
    const img3 = await I.lectureImage({ w: { LanguageModel: { create: async () => ({}), availability: async () => { throw new Error('x'); } } } });
    dit(img1 === false && img2 === true && img3 === false, 'P9 l’entrée image est DEMANDÉE à l’API : indisponible ⇒ non, disponible ⇒ oui, pas su ⇒ non', { img1, img2, img3 });
    const v = I.validerFiche({ marque: { valeur: 'Nike', sur: true }, modele: { valeur: '', sur: true }, taille: { valeur: '42 ou 43', sur: true }, etat: { valeur: 'Comme neuf', sur: true }, couleur: { valeur: 'Blanc', sur: false }, description: { valeur: 'Belle paire.', sur: true } });
    const v2 = I.validerFiche({ taille: { valeur: '42,5', sur: true }, etat: { valeur: 'très bon état', sur: true } });
    dit(v.marque.sur && v.modele.valeur === '' && !v.modele.sur && v.taille.valeur === '' && !v.taille.sur && v.etat.valeur === '' && !v.etat.sur && !v.couleur.sur && v2.taille.valeur === '42,5' && v2.taille.sur && v2.etat.valeur === 'Très bon état',
      'P9 sortie validée : taille devinée (« 42 ou 43 ») / état hors liste ⇒ vide « pas sûr » ; vide jamais « sûr » ; 42,5 et l’état reconnu gardés', { v, v2 });
    // (22 déc. soir, banc qualité IA) les tailles de vêtement LUES sont gardées ; une approximation ou un mot, jamais.
    const tl = (x, sur = true) => I.validerFiche({ taille: { valeur: x, sur } }).taille;
    const gardees = { S: tl('S'), M: tl('m'), XL: tl('XL'), jean: tl('W32/L34'), jean2: tl('W32 L34'), p: tl('EU 43') };
    const refusees = [tl('grande'), tl('environ 42'), tl('42-43'), tl('L ?'), tl('W60/L34'), tl('70')];
    dit(gardees.S.valeur === 'S' && gardees.S.sur && gardees.M.valeur === 'M' && gardees.XL.valeur === 'XL' && gardees.jean.valeur === 'W32/L34' && gardees.jean2.valeur === 'W32/L34' && gardees.p.valeur === '43'
      && refusees.every((r) => r.valeur === '' && !r.sur) && tl('XL', false).sur === false,
      'P9 tailles lues gardées (S, M, XL, W32/L34, EU 43) ; devinées refusées (« grande », « environ 42 », « 42-43 », « L ? ») ; « pas sûr » du modèle reste « pas sûr »', { gardees, refusees });
    // La porte unique des moteurs : sur iPhone, l'IA de Chrome est « absente » même si l'API est prête ; l'IA en ligne (crédit) passe.
    const wPret = { LanguageModel: { create: async () => ({}), availability: async () => 'available' } };
    const credit = async () => ({ ok: true, actif: true, branche: true, plan: 'pro', annonces: { utilise: 3, total: 25 }, reponses: { utilise: 3, total: 100 } });
    const mIph = await NAV.etatMoteurs({ w: wPret, n: iphone, lireEnLigne: credit });
    const mOrdi = await NAV.etatMoteurs({ w: wPret, n: ordi, lireEnLigne: credit });
    const mIphSans = await NAV.etatMoteurs({ w: wPret, n: iphone, lireEnLigne: async () => null });
    dit(mIph.chrome !== 'pret' && mIph.moteur === 'en-ligne' && mOrdi.moteur === 'chrome' && mIphSans.moteur === 'regles',
      'P9 porte des moteurs : iPhone ⇒ jamais l’IA de Chrome (même prête), l’IA en ligne si le plan l’ouvre, sinon les règles ; ordinateur ⇒ Chrome d’abord', { mIph, mOrdi, mIphSans });
    // L'IA EN LIGNE : aucune porte d'appareil côté navigateur ; la porte est le PLAN, sur le serveur.
    const enLigneSrc = fs.readFileSync(path.join(R, 'src', 'iaEnLigne.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
    const annonceEL = fs.existsSync(path.join(R, 'src', 'publier', 'annonceEnLigne.js')) ? fs.readFileSync(path.join(R, 'src', 'publier', 'annonceEnLigne.js'), 'utf8').replace(/\/\/[^\n]*/g, '') : '';
    const sansPorteAppareil = !/userAgent|maxTouchPoints|iPhone|Android|matchMedia|estTelephone|mobile/i.test(enLigneSrc + annonceEL);
    const PR = await import(pathToFileURL(path.join(R, 'api', '_lib', 'plan-regle.js')).href);
    const fin = new Date(Date.now() + 864e5).toISOString();
    const dr = (plan) => PR.droitsIa({ abonnement: { plan, statut: 'active', fin_periode: fin } });
    const plans = { gratuit: dr('gratuit'), extension: dr('extension'), pro: dr('pro'), illimite: dr('illimite') };
    dit(sansPorteAppareil && plans.pro.annonces === 25 && plans.illimite.annonces === 300 && plans.extension.annonces === 10 && plans.extension.offertes === true && plans.extension.reponses === 0 && plans.gratuit.annonces === 0,
      'P9 IA en ligne : aucune porte d’appareil dans le navigateur (téléphone compris) ; le serveur l’ouvre à 20 € et 25 €, 10 / 25 / 300 annonces par mois (26 déc.), jamais au gratuit', { sansPorteAppareil, plans });
  }
  {
    const st = { m: {}, getItem(k) { return this.m[k] || null; }, setItem(k, v) { this.m[k] = v; } };
    const dits = []; const tr = (k, o) => k + (o ? JSON.stringify(o) : '');
    const toast = (x) => dits.push(x);
    const l = [{ cible: 'annonce:9001', sorte: 'annonce', numero: '12', par: 'marque', titre: 'Dunk Low' }, { cible: 'annonce:9002', sorte: 'annonce', numero: '13', par: 'lien', titre: 'X' }];
    const a = N.notifierReconnues(l, { toast, tr, stockage: st });
    const b = N.notifierReconnues(l, { toast, tr, stockage: st });
    await new Promise((ok) => setTimeout(ok, 20));
    dit(a.length === 1 && a[0].numero === '12' && b.length === 0 && dits.length === 1 && /atv\.notif\.titre/.test(dits[0]) && /"n":"12"/.test(dits[0]),
      'P10 « Annonce reconnue · N° 12 » dit UNE fois, seulement pour la marque', { a: a.length, b: b.length, dits });
  }
  return rouges;
}

(async () => {
  if (!PROUVE) {
    const r = await passe(null);
    console.log(r ? `\n❌ audit-atelier-paquets : ${r} rouge(s)` : '\n✅ audit-atelier-paquets : tout est vert');
    process.exit(r ? 1 : 0);
  }
  let manque = 0;
  for (const m of Object.keys(MUTATIONS)) { let r; try { r = await passe(m); } catch (e) { r = 1; } console.log((r ? '  ✅ rougit : ' : '  ❌ reste vert : ') + m + (r ? ` (${r})` : '')); if (!r) manque++; }
  console.log(manque ? `\n❌ --prouve : ${manque} mutation(s) non attrapée(s)` : '\n✅ --prouve : chaque mutation rougit');
  process.exit(manque ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
