// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « SCANNER UNE PHOTO » — UN FILIGRANE LU ET JUSTE TROUVE SON ARTICLE (21 déc. 2026, lot scanner-introuvable)
//  Julien (21 déc., iPhone, Plus › Outils › « Scanner une photo ») : « Filigrane lu, article introuvable · Code k604622 ».
//  La marque à clé était lue et JUSTE ; la règle (src/scanner/regle.js `verdictScan`) ne cherchait que dans les fiches de
//  `vrm_fiches_neuves` marquées, pas retirées ET numérotées. Or « Republier à la main » pose sa marque en ne créant AUCUNE
//  fiche (l'identifiant vit dans `vrm_repub_main[ancienId].marqueId`, src/ecrans/Comptabilite.jsx `ecrireM`/`onMarque`).
//  Cet audit EXÉCUTE la vraie règle sur des données INVENTÉES (dépôt public) :
//   S1 fiche marquée SANS N° ⇒ « trouvé », sansNumero ;
//   S2 fiche RETIRÉE ⇒ « trouvé », retiree (la date) ;
//   S3 fiche dont `marquees` n'a pas été écrit ⇒ « trouvé » ;
//   S4 identifiant porté SEULEMENT par un suivi « Republier à la main » ⇒ « trouvé », son N°, source repub (le cas réel) ;
//   S5 suivi sans N° ⇒ « trouvé », sansNumero ;
//   S6 chaîne de republications (suivi clos + suivi ouvert, même identifiant) ⇒ le suivi OUVERT ;
//   S7 fiche + suivi au même identifiant et au même N° ⇒ un article (la fiche) ;
//   D1 deux fiches au même identifiant ⇒ « pas su » (double), jamais l'une des deux ;
//   D2 deux suivis OUVERTS au même identifiant ⇒ double ;  D3 fiche et suivi aux N° différents ⇒ double ;
//   A1 annonce où l'extension a lu la marque (une seule) ⇒ « trouvé », source annonce, son N° ;
//   A2 deux annonces aux N° différents ⇒ double ;  N1 personne ⇒ « introuvable » ;
//   O1 ancienne marque (N°) sur une fiche retirée seule ⇒ trouvée ; O2 la présente gagne sur la retirée du même N° ;
//   C1 deux identifiants différents ⇒ contradiction (inchangé) ; T1 la feuille et l'hôte : relecture du nuage, `vrm_repub_main`,
//      textes par tr() dans les 5 langues, « article » jamais « paire ».
//  Mutations (MUTATION=…) ⇒ rouge : fiches-strictes (l'ancien filtre), sans-suivis, double-premier (deux fiches ⇒ la 1re).
//  Lancer : node scripts/audit-scanner-introuvable.cjs
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const MUT = process.env.MUTATION || '';
let ok = 0, ko = 0;
const dire = (c, l, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${l}${!c && d !== undefined ? '  ' + JSON.stringify(d).slice(0, 400) : ''}`); };

async function regle() {
  const src = path.join(RACINE, 'src/scanner/regle.js');
  if (!MUT) return import(pathToFileURL(src).href);
  let s = fs.readFileSync(src, 'utf8');
  const avant = s;
  if (MUT === 'fiches-strictes') s = s.replace(".filter((f) => f && f.id && f.marqueId != null && Number(f.marqueId) === x);", ".filter((f) => f && f.id && f.marquees && !f.retireeAt && String(f.numero || '').trim() && f.marqueId != null && Number(f.marqueId) === x);");
  if (MUT === 'sans-suivis') s = s.replace("const ss = Object.entries(suivis && typeof suivis === 'object' ? suivis : {})", "const ss = Object.entries({})");
  if (MUT === 'double-premier') s = s.replace('if (fs.length > 1) return { double: true };', '');
  if (s === avant) { console.log('❌ mutation inconnue ou introuvable : ' + MUT); process.exit(1); }
  const tmp = path.join(RACINE, 'src/scanner/.regle-mutee.mjs');
  fs.writeFileSync(tmp, s);
  try { return await import(pathToFileURL(tmp).href + '?m=' + Date.now()); } finally { fs.unlinkSync(tmp); }
}

(async () => {
  const R = await regle();
  const CLE = '5c'.repeat(16) + 'a3'.repeat(16);
  const lu = (id) => ({ cle: { etat: 'lu', id, version: 2 }, ancien: null });
  const ancien = (n) => ({ cle: { etat: 'rien' }, ancien: { etat: 'lu', numero: n } });
  const V = (lectures, d = {}) => R.verdictScan({ lectures, cle: CLE, ...d });

  // S1 — fiche sans N°.
  let v = V([lu(604622)], { fiches: { a: { id: 'a', marquees: true, marqueId: 604622, titre: 'Article préparé' } } });
  dire(v.etat === 'trouve' && v.sansNumero === true && v.fiche && v.fiche.id === 'a', 'S1 fiche marquée sans N° ⇒ trouvé, « pas encore de N° »', v);
  // S2 — fiche retirée.
  v = V([lu(604622)], { fiches: { a: { id: 'a', numero: '212', marquees: true, marqueId: 604622, retireeAt: '2026-12-19T10:00:00.000Z' } } });
  dire(v.etat === 'trouve' && v.numero === '212' && v.retiree === true && v.article.retireeAt === '2026-12-19T10:00:00.000Z', 'S2 fiche retirée ⇒ trouvé, N° 212, retirée (sa date)', v);
  // S3 — `marquees` absent.
  v = V([lu(604622)], { fiches: { a: { id: 'a', numero: '212', marqueId: 604622 } } });
  dire(v.etat === 'trouve' && v.numero === '212', 'S3 fiche sans `marquees` ⇒ trouvé', v);
  // S4 — suivi « Republier à la main » seul (le cas réel du 21 déc.).
  const SUIVI = { uid: '111', dest: '222', num: '87', titre: 'Ancienne annonce', marqueId: 604622, marquees: true, marqueesAt: '2026-12-20T18:00:00.000Z', at: '2026-12-20T17:58:00.000Z' };
  v = V([lu(604622)], { fiches: { b: { id: 'b', numero: '90', marquees: true, marqueId: 111111 } }, suivis: { '7000001': SUIVI } });
  dire(v.etat === 'trouve' && v.numero === '87' && v.article.source === 'repub' && v.article.ancienId === '7000001', 'S4 identifiant porté par « Republier à la main » seul ⇒ trouvé, N° 87', v);
  // S5 — suivi sans N°.
  v = V([lu(604622)], { suivis: { '7000001': { ...SUIVI, num: '' } } });
  dire(v.etat === 'trouve' && v.sansNumero === true && v.article.source === 'repub', 'S5 republication à la main sans N° ⇒ trouvé, « pas encore de N° »', v);
  // S6 — chaîne : suivi clos (sa nouvelle = l'annonce de départ du suivant) + suivi ouvert.
  v = V([lu(604622)], { suivis: { '7000001': { ...SUIVI, nouvelId: '7000002', lieAt: '2026-12-20T19:00:00.000Z' }, '7000002': { ...SUIVI, at: '2026-12-21T09:00:00.000Z' } } });
  dire(v.etat === 'trouve' && v.article.ancienId === '7000002' && v.numero === '87', 'S6 chaîne de republications ⇒ le suivi ouvert', v);
  // S7 — fiche + suivi, même N°.
  v = V([lu(604622)], { fiches: { a: { id: 'a', numero: '87', marquees: true, marqueId: 604622 } }, suivis: { '7000001': SUIVI } });
  dire(v.etat === 'trouve' && v.fiche && v.fiche.id === 'a' && v.numero === '87', 'S7 fiche + republication au même N° ⇒ un article (sa fiche)', v);
  // D1 — deux fiches.
  v = V([lu(604622)], { fiches: { a: { id: 'a', numero: '1', marquees: true, marqueId: 604622 }, c: { id: 'c', numero: '2', marqueId: 604622, retireeAt: '2026-12-01T00:00:00Z' } } });
  dire(v.etat === 'passu' && v.raison === 'double' && !v.fiche, 'D1 deux fiches au même identifiant ⇒ pas su (double)', v);
  // D2 — deux suivis ouverts.
  v = V([lu(604622)], { suivis: { '7000001': SUIVI, '7000003': { ...SUIVI, num: '88' } } });
  dire(v.etat === 'passu' && v.raison === 'double', 'D2 deux republications ouvertes au même identifiant ⇒ double', v);
  // D3 — fiche et suivi aux N° différents.
  v = V([lu(604622)], { fiches: { a: { id: 'a', numero: '12', marquees: true, marqueId: 604622 } }, suivis: { '7000001': SUIVI } });
  dire(v.etat === 'passu' && v.raison === 'double', 'D3 fiche et republication aux N° différents ⇒ double', v);
  // A1 — annonce lue par l'extension.
  v = V([lu(604622)], { annonces: { '8000001': 'k604622', '8000002': 'k5' }, numerosAnnonces: { '8000001': { numero: '301', title: 'Annonce lue' } } });
  dire(v.etat === 'trouve' && v.article.source === 'annonce' && v.numero === '301' && v.article.annonceId === '8000001', 'A1 une annonce porte la marque (lue par l’extension) ⇒ trouvé, N° 301', v);
  // A2 — deux annonces, N° différents.
  v = V([lu(604622)], { annonces: { '8000001': 'k604622', '8000002': 'k604622' }, numerosAnnonces: { '8000001': { numero: '301' }, '8000002': { numero: '302' } } });
  dire(v.etat === 'passu' && v.raison === 'double', 'A2 deux annonces aux N° différents ⇒ double', v);
  // N1 — personne.
  v = V([lu(604622)], { fiches: { a: { id: 'a', numero: '1', marquees: true, marqueId: 5 } }, suivis: { '7000001': { ...SUIVI, marqueId: 6 } }, annonces: {} });
  dire(v.etat === 'introuvable' && v.code === 'k604622', 'N1 personne ne porte l’identifiant ⇒ introuvable (le code gardé pour « Pourquoi ? »)', v);
  // O1 / O2 — ancienne marque.
  v = V([ancien('152')], { fiches: { a: { id: 'a', numero: '152', retireeAt: '2026-12-10T00:00:00Z' } } });
  dire(v.etat === 'trouve' && v.retiree === true && v.par === 'ancien', 'O1 ancienne marque, fiche retirée seule ⇒ trouvée (retirée)', v);
  v = V([ancien('152')], { fiches: { a: { id: 'a', numero: '152', retireeAt: '2026-12-10T00:00:00Z' }, b: { id: 'b', numero: '152' } } });
  dire(v.etat === 'trouve' && v.fiche.id === 'b' && !v.retiree, 'O2 ancienne marque : la fiche présente gagne sur la retirée', v);
  // C1 — contradiction.
  v = V([lu(604622), lu(5)], { fiches: { a: { id: 'a', numero: '1', marquees: true, marqueId: 604622 } } });
  dire(v.etat === 'passu' && v.raison === 'contradiction', 'C1 deux identifiants ⇒ contradiction (inchangé)', v);
  // Normal — la fiche numérotée marquée (inchangé).
  v = V([lu(604622)], { fiches: { a: { id: 'a', numero: '152', marquees: true, marqueId: 604622 } } });
  dire(v.etat === 'trouve' && v.numero === '152' && !v.sansNumero && !v.retiree, 'S0 fiche numérotée marquée ⇒ trouvé (inchangé)', v);

  // T1 — la feuille, l'hôte et les textes (sources, commentaires retirés).
  const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
  const feuille = sansCom(fs.readFileSync(path.join(RACINE, 'src/scanner/ScannerFiligrane.jsx'), 'utf8'));
  const app = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
  const hote = sansCom((app.match(/function HoteScannerFiligrane\(\)[\s\S]*?\n}\n/) || [''])[0]);
  dire(/load\('vrm_repub_main'|lu\('vrm_repub_main'\)/.test(feuille) && /suivis:/.test(feuille), 'T1 la feuille passe `vrm_repub_main` au verdict');
  dire(/M\.relire\(\)/.test(feuille) && /await relu/.test(feuille) && /relireNuage\(\{ force: true \}\)/.test(hote), 'T1 le nuage est relu AVANT le verdict (hôte : relireNuage forcé)');
  dire(/vuAt: nuageVuAt/.test(hote) && /fgs\.lu/.test(feuille), 'T1 « Lu il y a … » : l’heure de la dernière lecture réussie');
  dire(/data-fgs-etape/.test(feuille) && /fgs\.recherche/.test(feuille) && /fgs\.photoSur/.test(feuille) && /fgs-balai/.test(feuille), 'T1 la lecture se voit : photo balayée, étapes, « Photo i sur n »');
  const cles = [...new Set([...feuille.matchAll(/tr\('(fgs\.[\w.]+)'/g)].map((m) => m[1]))];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const d = (await import(pathToFileURL(path.join(RACINE, `src/i18n/langues/${l}/scannerFiligrane.js`)).href)).default;
    const manque = cles.filter((k) => !(k in d) && !k.endsWith('.'));
    dire(!manque.length, `T1 textes de la feuille présents en ${l}`, manque);
    if (l === 'fr') dire(!Object.values(d).some((x) => /\bpaires?\b/i.test(typeof x === 'string' ? x : JSON.stringify(x))), 'T1 « article », jamais « paire » (fr)');
  }
  const css = fs.readFileSync(path.join(RACINE, 'src/enAttente/en-attente.css'), 'utf8');
  dire(/prefers-reduced-motion: reduce\)\s*\{[^}]*\.fgs-balai/.test(css) && /\.fgs-arrive\s*\{\s*animation: none/.test(css), 'T1 mouvement réduit : ni balayage ni glissement');

  console.log(`\n${ok} vert(s), ${ko} rouge(s)${MUT ? ' · mutation ' + MUT : ''}`);
  console.log(ko ? '❌ audit-scanner-introuvable : rouge' : '✅ audit-scanner-introuvable : tout est vert');
  process.exit(ko ? 1 : 0);
})();
