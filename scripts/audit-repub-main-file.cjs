#!/usr/bin/env node
// ── audit-repub-main-file — PLUSIEURS ARTICLES À REPUBLIER À LA MAIN : LA FILE NE SE PERD PAS (15 déc., repub-main-photos) ───
// Julien : « j'ai sélectionné plusieurs annonces à republier, ça me propose que les photos pour celle-là ». Mesuré : la file
// (`repubMainFile`) n'était tenue qu'en mémoire ; iOS recharge l'onglet pendant l'enregistrement des photos ou le passage sur
// Vinted, et la reprise (src/reprise/) ne rouvrait que l'article en cours — `setRepubMainFile(null)`. Les autres disparaissaient.
// Exécute la VRAIE règle (src/reprise/feuilles.js) sur des données INVENTÉES, puis lit le câblage (commentaires retirés) :
//   F1 la file se note par IDENTITÉS seules (`compte:id`, 2 à 50) ; un titre ou une forme inconnue ⇒ refusée ;
//   F2 rebâtie dans SON ordre, par identité (`fileDepuisIdentites`) ; un article introuvable est sauté ; l'article rouvert doit
//      y être ; un seul ⇒ pas de file ;
//   F3 la file ACCOMPAGNE l'identité : l'étape notée d'un article revient avec ou sans file ;
//   C1 Annonces note la file, la rebâtit à la reprise et la remet (`setRepubMainFile(fileR)`), passe `file` et `onAllerFile` ;
//   C2 la feuille montre « Article i/n · N° x » et la file (chaque article par SON N°, son état venu de SON suivi), et le bilan ;
//   C3 la retouche se CHOISIT en voyant le rendu (`ChoixRetouche`, `RETOUCHES_PHOTO`, le vrai dessin).
//   node scripts/audit-repub-main-file.cjs [--src <arbre>] [--mutation=perdue|coeur|ordre|titre]
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d !== undefined && !c ? ' — ' + JSON.stringify(d) : '')); };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');
const lireSrc = (rel) => { try { return fs.readFileSync(path.join(SRC, rel), 'utf8'); } catch (_) { return ''; } };
const MUTATIONS = {
  coeur: ['feuilles.js', 'JSON.stringify(coeur(a)) === JSON.stringify(coeur(b))', 'JSON.stringify(a) === JSON.stringify(b)'],
  ordre: ['feuilles.js', '    liste.push(a);\n  }', '    liste.unshift(a);\n  }'],
  titre: ['feuilles.js', 'const RE_FILE = /^', 'const RE_FILE = /^.*|^'],
};

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'repub-file-'));
  fs.mkdirSync(path.join(tmp, 'reprise'));
  fs.copyFileSync(path.join(SRC, 'parcoursQuotidien.js'), path.join(tmp, 'parcoursQuotidien.js'));
  let f = lireSrc('reprise/feuilles.js');
  const m = MUTATIONS[MUT];
  if (m) { if (!f.includes(m[1])) { console.log('mutation introuvable : ' + MUT); process.exit(2); } f = f.replace(m[1], m[2]); }
  fs.writeFileSync(path.join(tmp, 'reprise', 'feuilles.mjs'), f.replace("'../parcoursQuotidien.js'", "'../parcoursQuotidien.mjs'"));
  fs.writeFileSync(path.join(tmp, 'parcoursQuotidien.mjs'), fs.readFileSync(path.join(tmp, 'parcoursQuotidien.js'), 'utf8'));
  const F = await import(pathToFileURL(path.join(tmp, 'reprise', 'feuilles.mjs')).href);
  const T = 1_800_000_000_000;
  const FILE = '111:9210,111:9211,222:9212';
  // F1
  const id = F.identiteFeuille('repub-main', { uid: '111', id: '9211', file: FILE });
  dit(!!id && id.file === FILE, 'F1 la file se note par identités `compte:id`', id);
  dit(F.identiteFeuille('repub-main', { uid: '111', id: '9211', file: '111:9210,Nike Air Max' }) === null, 'F1 une file qui porte un titre ⇒ refusée (aucune feuille notée)');
  const seul = F.identiteFeuille('repub-main', { uid: '111', id: '9211', file: '' });
  dit(seul && !('file' in seul) && F.identiteFeuille('repub-main', { uid: '111', id: '9211', file: '111:9211' }) === null, 'F1 un seul article ⇒ pas de file (la file commence à 2 ; une « file » d’un seul est refusée)', seul);
  // F2
  const vus = { '111:9210': { id: '9210', uid: '111' }, '111:9211': { id: '9211', uid: '111' }, '222:9212': { id: '9212', uid: '222' } };
  const trouver = (u, i) => vus[`${u}:${i}`] || null;
  const r = typeof F.fileDepuisIdentites === 'function' ? F.fileDepuisIdentites(FILE, { uid: '111', id: '9211' }, trouver) : undefined;
  dit(r && r.i === 1 && r.liste.map((a) => a.id).join(',') === '9210,9211,9212', 'F2 la file rebâtie dans SON ordre, l’article rouvert à SA place (2/3)', r && { i: r.i, ids: r.liste.map((a) => a.id) });
  const r2 = typeof F.fileDepuisIdentites === 'function' ? F.fileDepuisIdentites(FILE, { uid: '222', id: '9212' }, (u, i) => (i === '9210' ? null : trouver(u, i))) : undefined;
  dit(r2 && r2.i === 1 && r2.liste.length === 2, 'F2 un article introuvable (vendu, parti) est sauté — jamais remplacé', r2 && { i: r2.i, n: r2.liste.length });
  const r3 = typeof F.fileDepuisIdentites === 'function' ? F.fileDepuisIdentites(FILE, { uid: '111', id: '9999' }, trouver) : undefined;
  dit(r3 === null, 'F2 l’article rouvert absent de la file ⇒ aucune file devinée', r3);
  // F3 l'étape revient avec ou sans la file.
  let c = F.noterFeuilleDans({}, 'repub-main', { uid: '111', id: '9211', file: FILE }, T);
  c = F.etapeDans(c, 'repub-main', { uid: '111', id: '9211' }, 'supprimer', T + 1000);
  c = F.noterFeuilleDans(c, 'repub-main', { uid: '111', id: '9211', file: FILE }, T + 2000);
  dit(c['repub-main'] && c['repub-main'].e === 'supprimer' && c['repub-main'].p.file === FILE, 'F3 la file accompagne l’identité : l’étape de l’article est gardée', c['repub-main']);
  // C1 câblage d'Annonces.
  let compta = sansCom(lireSrc('ecrans/Comptabilite.jsx'));
  if (MUT === 'perdue') compta = compta.replace(/setRepubMainFile\(fileR\)/g, 'setRepubMainFile(null)');
  const note = /useFeuilleReprise\('repub-main',[^\n]*file:/.test(compta);
  const reprend = /useReprendreFeuille\('repub-main'[\s\S]{0,900}fileDepuisIdentites\(p\.file[\s\S]{0,600}setRepubMainFile\(fileR\);\s*setRepubMainOuvert\(a\)/.test(compta);
  dit(note, 'C1 Annonces note la file de « Republier à la main » avec l’article ouvert');
  dit(reprend, 'C1 à la reprise, la file est rebâtie et REMISE (plus `setRepubMainFile(null)`)');
  dit(/<RepublierALaMain[^>]*file=\{fileVueM\}[^>]*onAllerFile=\{allerFileM\}/.test(compta) && /etatSuiviMain\(sA/.test(compta), 'C1 la feuille reçoit la file (N°, état de SON suivi) et le retour à un article');
  // C2 la feuille.
  const rep = sansCom(lireSrc('ecrans/Republier.jsx'));
  dit(/tr\('rg2\.file\.rangNum'/.test(rep) && /data-main-file=/.test(rep) && /data-main-file-bilan=/.test(rep) && /onAllerFile\(k/.test(rep), 'C2 « Article i/n · N° x », la file visible, le retour à un article, le bilan');
  // C3 les retouches montrées.
  const reg = lireSrc('republierReglages.js');
  dit(/export const RETOUCHES_PHOTO/.test(reg) && /function ChoixRetouche/.test(rep) && /<ChoixRetouche /.test(rep) && /dessinerPhotoReglee\(ctx, img, W, H, t\.r\)/.test(rep), 'C3 la retouche se choisit en voyant SA photo rendue par le vrai dessin');
  console.log(ko ? `\n❌ audit-repub-main-file : ${ko} rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\n✅ audit-repub-main-file : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
