// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « LES IMAGES DE LA PAGE D'ACCUEIL » (5 déc. 2026, chantier accueil-gris) — le dépôt est PUBLIC et vrm.center aussi.
//  Une photo de Julien sur une image publique : Google Lens retrouverait son compte Vinted. Une photo d'annonce d'un autre
//  vendeur : ce sont SES photos, Lens les retrouverait aussi. Donc :
//   I1 chaque image de public/accueil/ (et public/og-vrm.jpg) est au REGISTRE de scripts/accueil-captures.cjs
//      (public/accueil/captures.json : empreinte sha256 du fichier, `modeExemple: true`) — une image posée à la main ne passe pas ;
//   I2 chaque entrée du registre porte la LISTE des images que la page a chargées pendant la capture, et chacune passe la règle
//      `imageAdmise` (la MÊME fonction que le script de capture) : une photo de public/exemple/ (CC0 / domaine public,
//      public/exemple/CREDITS.md), un fichier de l'app, un logo de plateforme dessiné — jamais une adresse d'un autre site
//      (images1.vinted…), jamais un fichier hors de ces dossiers ;
//   I3 l'image de partage (og-vrm.jpg) : son empreinte au registre og-vrm.json, faite d'une capture du registre ;
//   I4 le code de la page (src/Accueil.jsx, src/accueil/) ne nomme aucune adresse d'image Vinted ;
//   I5 chaque photo de public/exemple/ est créditée dans public/exemple/CREDITS.md.
//   I6 le film de 45 s (film-45s.*, tourné par scripts/films/accueil-video.cjs dans le monde INVENTÉ des films, avec les photos
//      de public/exemple) a SON registre (public/accueil/film-45s.json) : chaque fichier publié y a son empreinte, et la liste
//      des images que la page a chargées pendant le tournage passe la même règle `imageAdmise` (5 déc. : la tolérance « tant
//      que la page ne le montre pas » est retirée — le film est refait).
//  Mutations (chacune doit rendre rouge) : une image hors registre, une image Vinted dans la liste, une empreinte fausse,
//  un fichier du film hors de son registre, une image Vinted dans le film, une adresse Vinted dans le code de la page.
//  `ACCUEIL_DIR=<dossier>` : juger un autre dossier d'images (celui de main : rouge voulu).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), crypto = require('crypto');
const RACINE = path.join(__dirname, '..');
const { imageAdmise } = require('./accueil-captures.cjs');
const ACC = process.env.ACCUEIL_DIR ? path.resolve(process.env.ACCUEIL_DIR) : path.join(RACINE, 'public', 'accueil');
const OG_DIR = process.env.ACCUEIL_DIR ? path.dirname(ACC) : path.join(RACINE, 'public');
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const lireJson = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (_) { return null; } };

// L'état à juger, lu sur le disque (les mutations en font une copie modifiée).
function etatReel() {
  const fichiers = fs.readdirSync(ACC).filter((f) => /\.(webp|jpe?g|png|gif|avif|mp4|webm)$/i.test(f)).map((f) => ({ nom: f, sha: sha(fs.readFileSync(path.join(ACC, f))) }));
  const og = fs.existsSync(path.join(OG_DIR, 'og-vrm.jpg')) ? sha(fs.readFileSync(path.join(OG_DIR, 'og-vrm.jpg'))) : null;
  const film = lireJson(path.join(ACC, 'film-45s.json'));
  const code = [path.join(RACINE, 'src', 'Accueil.jsx'), ...fs.readdirSync(path.join(RACINE, 'src', 'accueil')).map((f) => path.join(RACINE, 'src', 'accueil', f))]
    .filter((f) => fs.statSync(f).isFile()).map((f) => ({ f: path.relative(RACINE, f), t: fs.readFileSync(f, 'utf8') }));
  const exemple = path.join(RACINE, 'public', 'exemple');
  return { fichiers, registre: lireJson(path.join(ACC, 'captures.json')), og, ogReg: lireJson(path.join(OG_DIR, 'og-vrm.json')), film, code,
    photosExemple: fs.readdirSync(exemple).filter((f) => /\.webp$/.test(f)), credits: fs.readFileSync(path.join(exemple, 'CREDITS.md'), 'utf8') };
}

function juger(E) {
  const r = [];
  const dit = (ok, m, d) => r.push({ ok: !!ok, m, d });
  const reg = E.registre || {};
  dit(!!E.registre, 'le registre des captures (public/accueil/captures.json) se lit');
  const film = (n) => /^film-45s[.-]/.test(n);
  const horsRegistre = E.fichiers.filter((x) => !film(x.nom) && !(reg[x.nom] && reg[x.nom].modeExemple === true && reg[x.nom].sha256 === x.sha)).map((x) => x.nom);
  dit(!horsRegistre.length, `I1 chaque image de public/accueil/ est celle que la capture EN MODE EXEMPLE a produite (${E.fichiers.filter((x) => !film(x.nom)).length} images)`, horsRegistre.join(', '));
  const sansListe = Object.entries(reg).filter(([, v]) => !Array.isArray(v.images) || !v.images.length).map(([k]) => k);
  dit(!sansListe.length, 'I2 chaque capture porte la liste des images chargées pendant la prise', sansListe.join(', '));
  const refusees = Object.entries(reg).flatMap(([k, v]) => (Array.isArray(v.images) ? v.images : []).filter((u) => !imageAdmise(u)).map((u) => `${k} : ${u}`));
  dit(!refusees.length, 'I2 aucune image chargée hors de public/exemple, des fichiers de l’app et des logos (aucune adresse Vinted)', refusees.slice(0, 6).join(' ¦ '));
  const photos = new Set(Object.values(reg).flatMap((v) => (Array.isArray(v.images) ? v.images : [])).filter((u) => /^\/exemple\//.test(u)));
  dit(photos.size > 0, `I2 les photos montrées viennent de public/exemple (${photos.size} différentes)`);
  const ogSource = E.ogReg && reg[String(E.ogReg.source || '').replace(/^accueil\//, '')];
  dit(!!E.og && !!E.ogReg && E.ogReg.sha256 === E.og && E.ogReg.modeExemple === true && !!ogSource && ogSource.sha256 === E.ogReg.sourceSha256,
    'I3 l’image de partage est celle de scripts/accueil-og.cjs, faite d’une capture du registre', JSON.stringify({ og: !!E.og, reg: E.ogReg && E.ogReg.source }));
  const filmFichiers = E.fichiers.filter((x) => film(x.nom));
  const regF = (E.film && E.film.fichiers) || {};
  const filmHors = filmFichiers.filter((x) => regF[x.nom] !== x.sha).map((x) => x.nom);
  dit(!!E.film && filmFichiers.length > 0 && !filmHors.length, `I6 chaque image du film est celle que le tournage a produite (registre film-45s.json, ${filmFichiers.length} images)`, E.film ? filmHors.join(', ') : 'registre film-45s.json absent');
  const imgFilm = (E.film && Array.isArray(E.film.images)) ? E.film.images : [];
  const filmRefusees = imgFilm.filter((u) => !imageAdmise(u));
  dit(imgFilm.some((u) => /^\/exemple\//.test(u)) && !filmRefusees.length, `I6 le film ne montre que des photos de public/exemple et les fichiers de l’app (${imgFilm.filter((u) => /^\/exemple\//.test(u)).length} photos)`, filmRefusees.slice(0, 6).join(' ¦ '));
  const vinted = E.code.filter((x) => /images\d*\.vinted\.net|vinted\.(fr|com|net)\/[^\s'"`]*\.(jpe?g|png|webp)/i.test(x.t)).map((x) => x.f);
  dit(!vinted.length, 'I4 le code de la page ne nomme aucune adresse d’image Vinted', vinted.join(', '));
  const nonCreditees = [...new Set(E.photosExemple.map((f) => f.replace(/-(120|400)\.webp$/, '')))].filter((b) => !E.credits.includes(b));
  dit(!nonCreditees.length, `I5 chaque photo de public/exemple est créditée (CREDITS.md)`, nonCreditees.join(', '));
  return r;
}

const montrer = (r) => { for (const x of r) console.log(`${x.ok ? '  ✅' : '  ❌'} ${x.m}${!x.ok && x.d ? ' — ' + x.d : ''}`); };
const E = etatReel();
const res = juger(E);
montrer(res);
let ko = res.filter((x) => !x.ok).length;

if (!process.env.ACCUEIL_DIR) {
  // Mutations : chacune doit rendre au moins un rouge.
  const copie = () => JSON.parse(JSON.stringify(E));
  const MUT = {
    'une image posée à la main (hors registre)': (x) => { x.fichiers.push({ nom: 'capture-faite-a-la-main.webp', sha: 'ab'.repeat(32) }); },
    'une photo Vinted chargée pendant une capture': (x) => { const k = Object.keys(x.registre)[0]; x.registre[k].images.push('https://images1.vinted.net/t/01_abc/f800/123.jpeg'); },
    'un fichier hors de public/exemple': (x) => { const k = Object.keys(x.registre)[0]; x.registre[k].images.push('/photos-julien/paire.webp'); },
    'une empreinte qui ne correspond plus': (x) => { x.fichiers[0].sha = '00'.repeat(32); },
    'une affiche du film faite à la main': (x) => { const f = x.fichiers.find((y) => /^film-45s/.test(y.nom)); f.sha = 'cd'.repeat(32); },
    'une photo Vinted dans le film': (x) => { x.film.images.push('https://images1.vinted.net/t/x/f800/1.jpeg'); },
    'le registre du film absent': (x) => { x.film = null; },
    'une adresse d’image Vinted dans la page': (x) => { x.code.push({ f: 'src/Accueil.jsx', t: '<img src="https://images1.vinted.net/t/x.jpg">' }); },
    'une image de partage faite à la main': (x) => { x.og = 'ef'.repeat(32); },
  };
  for (const [nom, f] of Object.entries(MUT)) {
    const m = copie(); f(m);
    const rouge = juger(m).some((x) => !x.ok);
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ rouge`);
    if (!rouge) ko++;
  }
}
console.log(ko ? `\n❌ audit-accueil-images : ${ko} rouge(s)` : '\n✅ audit-accueil-images : vert');
process.exit(ko ? 1 : 0);
