#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — RELIER L'ACHAT AUX ANNONCES NUMÉROTÉES (6 nov., vague 2 · 4)
//        node scripts/audit-achats-a-relier.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE src/achatsARelier.js avec la marque, les couleurs et le modèle de l'APP
// (extractBrand / extractColors / extractModel, extraits de src/App.jsx) :
//   F  la file « Sans achat relié » : en ligne, numérotée, ni achat relié ni prix
//      connu (un prix saisi à la main n'y est pas : rien à relier) ; « Plus tard »
//      en fin de file et hors du nombre de Ma journée PENDANT 7 JOURS (date posée à
//      son clic), puis l'annonce revient (6 nov., finitions), « reportée le … » dit ;
//   G  LA meilleure suggestion : la règle de « Relier un achat » (`suggestionsAchat`)
//      — marque ET taille, achat antérieur à la mise en ligne, les CHAMPS de
//      l'annonce d'abord ; 50 annonces identiques : une proposition chacune, AUCUN
//      lien posé (le module n'écrit rien) ;
//   T  ce que la ligne montre : le prix proposé (reçu), jamais pour un lot ;
//   S  le branchement (src/App.jsx) : le filtre, la vue, Ma journée, « Relier » par
//      l'écriture de « Relier un achat » (`propositionPrixAchat`), « Saisir » le prix
//      tapé, « Plus tard » sans prix ; rien ne relie tout seul.
// --prouve : chaque mutation réaffaiblit une règle ⇒ l'audit DOIT rougir.
'use strict';
require('./_source-app.cjs').brancher(); // (8 nov.) App.jsx découpé : sa lecture texte rend aussi src/ecrans/*.jsx
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const MUTS = {
  'prix-saisi-en-file': ['src/achatsARelier.js', '  return !(p != null && Number.isFinite(Number(p)));', '  return true;'],
  'lien-ignore': ['src/achatsARelier.js', "  if (e.buyFromId != null && String(e.buyFromId).trim() !== '') return false;\n", ''],
  'sans-numero': ['src/achatsARelier.js', "  if (!e || !String(e.numero || '').trim()) return false;", '  if (!e) return false;'],
  'plus-tard-compte': ['src/achatsARelier.js', 'export const aRelierJournee = (file) => (Array.isArray(file) ? file.filter((x) => !x.plusTard).length : 0);', 'export const aRelierJournee = (file) => (Array.isArray(file) ? file.length : 0);'],
  'plus-tard-devant': ['src/achatsARelier.js', '(Number(a.plusTard) - Number(b.plusTard)) || ', ''],
  // (6 nov., finitions) « Plus tard » ne revient plus jamais (le défaut d'avant) / revient tout de suite / sans date ⇒ reportée.
  'plus-tard-eternel': ['src/achatsARelier.js', "  return { reporte: Number(maintenant) < revient,", "  return { reporte: true,"],
  'plus-tard-jamais': ['src/achatsARelier.js', "  return { reporte: Number(maintenant) < revient,", "  return { reporte: false,"],
  'plus-tard-illisible-reporte': ['src/achatsARelier.js', "  if (!Number.isFinite(t)) return { reporte: false, le: null, revient: null };", "  if (!Number.isFinite(t)) return { reporte: true, le: null, revient: null };"],
  'app-sans-horloge': ['src/App.jsx', 'plusTard: achatPlusTard, maintenant: Date.now() })', 'plusTard: achatPlusTard, maintenant: 0 })'],
  'app-pas-relu-au-nuage': ['src/App.jsx', "    setAchatPlusTard((v) => (v && Object.keys(v).length) ? v : lu('vrm_achat_plus_tard'));\n", ''],
  'app-date-tue': ['src/App.jsx', "l.reporteLe ? `reportée le ${jour(l.reporteLe)}", "l.plusTard ? `remise à plus tard"],
  'sans-date': ['src/achatsARelier.js', "dateRef: ms != null ? new Date(ms).toISOString() : null, curTx: ''", "dateRef: null, curTx: ''"],
  'champs-ignores': ['src/achatsARelier.js', "marque: x.brand || x.brand_title || '', taille: x.size || x.size_title || '',", "marque: '', taille: '',"],
  'lot-propose': ['src/achatsARelier.js', '    proposition: proposition && Number.isSafeInteger(proposition.centimes) ? proposition : null,', '    proposition: proposition || { centimes: 9000, source: "achat" },'],
  'app-auto': ['src/App.jsx', "  useEffect(() => { if (curSub === 'annonces' && annSort === 'sansachat') {", "  useEffect(() => { if (fileAchat && fillBuyAchats.items) for (const x of fileAchat) { const s = meilleureSuggestion({ item: x.item, achats: fillBuyAchats.items, liens: liensAchats, marqueDe: extractBrand, couleursDe: extractColors }); if (s) relierAchatAnnonce(x.item, s.achat); } }, [fileAchat]);\n  useEffect(() => { if (curSub === 'annonces' && annSort === 'sansachat') {"],
  'app-prix-brut': ['src/App.jsx', '  const relierAchatAnnonce = async (it, a) => {\n    const w = await ecritureRelierAchat(a); if (!w) return;', "  const relierAchatAnnonce = async (it, a) => {\n    const w = { buyPrice: String(a.price && a.price.amount), buyFromId: String(a.transaction_id) };"],
};
if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const k of Object.keys(MUTS)) {
    let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + k], { stdio: 'pipe' }); } catch (e) { code = e.status; }
    console.log(`${code === 1 ? '✅' : '❌'} mutation « ${k} » ⇒ ${code === 1 ? 'ROUGE' : 'pas attrapée (' + code + ')'}`); if (code === 1) n++;
  }
  console.log(`${n}/${Object.keys(MUTS).length} mutations attrapées`); process.exit(n === Object.keys(MUTS).length ? 0 : 1);
}
let SRC = path.join(R, 'src');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1];
if (MUT) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'achats-a-relier-'));
  fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true });
  const [f, de, vers] = MUTS[MUT];
  const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
  if (!s.includes(de)) { console.log('motif introuvable : ' + MUT); process.exit(2); }
  fs.writeFileSync(p, s.replace(de, vers)); SRC = path.join(d, 'src');
  console.log('⚠️  MUTATION « ' + MUT + ' » — doit rougir');
}
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 300))); };
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const APP_BRUT = fs.readFileSync(path.join(SRC, 'App.jsx'), 'utf8');
const bout = (debut, fin) => { const a = APP_BRUT.indexOf(debut); const b = APP_BRUT.indexOf(fin, a); if (a < 0 || b < 0) throw new Error('introuvable : ' + debut); return APP_BRUT.slice(a, b + fin.length); };
const ctx = {};
vm.runInNewContext([bout('const KNOWN_BRANDS=[', '];'), bout('function extractBrand(text){', '\n}'), bout('const COULEURS = {', '\n};'),
  bout('function extractColors(text){', '\n}'), bout('const KNOWN_MODELS = [', '];'), bout('function extractModel(text){', '\n}'), bout('function contientModele(t,k){', '\n}'),
  'this.extractBrand=extractBrand; this.extractColors=extractColors; this.extractModel=extractModel;'].join('\n'), ctx);
const { extractBrand: marqueDe, extractColors: couleursDe, extractModel: modeleDe } = ctx;

(async () => {
  let A;
  try { A = await import(require('url').pathToFileURL(path.join(SRC, 'achatsARelier.js')).href); }
  catch (e) { dit(false, 'src/achatsARelier.js se charge', e.message); A = null; }
  if (A) {
  const J = 86400e3, T0 = Date.parse('2026-10-20T12:00:00Z');
  const prixAchat = (e) => { const v = Number(String(e && e.buyPrice != null ? e.buyPrice : '').replace(',', '.')); return String(e && e.buyPrice != null ? e.buyPrice : '').trim() && Number.isFinite(v) ? v : null; };
  const an = (id, title, jours, o = {}) => ({ id, title, createdTs: Math.floor((T0 - jours * J) / 1000), price: { amount: '60.0' }, ...o });
  const ach = (tx, title, jours, o = {}) => ({ transaction_id: tx, title, date: new Date(T0 - jours * J).toISOString(), price: { amount: '30.0', currency_code: 'EUR' }, status: 'Commande finalisée', ...o });

  console.log('\n── F. La file « Sans achat relié »');
  const annonces = [an('1', 'Adidas Spezial noir 42,5', 5), an('2', 'Nike Dunk 41', 20), an('3', 'Puma Suede 40', 2), an('4', 'Asics Gel 43', 9), an('5', 'Vans Era 44', 1), an('2', 'Nike Dunk 41', 20)];
  const numeros = { 1: { numero: '12', auto: true }, 2: { numero: '13', auto: true }, 3: { numero: '14', buyPrice: '25' }, 4: { numero: '15', buyFromId: '777' }, 5: {} };
  const f = A.fileSansAchat({ annonces, numeros, prixAchat });
  dit(f.map((x) => x.id).join(',') === '2,1', 'F1 numérotées, sans achat ni prix : 2 puis 1 (la plus ancienne d’abord), une fois chacune', f.map((x) => x.id).join(','));
  dit(!f.some((x) => x.id === '3'), 'F2 un prix saisi à la main (sans achat Vinted) ⇒ pas dans la file');
  dit(!f.some((x) => x.id === '4'), 'F3 un achat déjà relié ⇒ pas dans la file');
  dit(!f.some((x) => x.id === '5'), 'F4 sans N° ⇒ pas dans cette file (c’est « Sans numéro »)');
  const MAINT = T0 + 30 * J;
  const ilYa = (j) => new Date(MAINT - j * J).toISOString();
  const ft = A.fileSansAchat({ annonces, numeros, prixAchat, plusTard: { 2: ilYa(2) }, maintenant: MAINT });
  dit(ft.map((x) => x.id).join(',') === '1,2' && ft[1].plusTard, 'F5 « Plus tard » (il y a 2 j) ⇒ en fin de file (toujours visible)');
  dit(A.aRelierJournee(ft) === 1 && A.aRelierJournee(f) === 2 && A.aRelierJournee(null) === 0, 'F6 Ma journée : le nombre sans les « plus tard »');
  // (6 nov., finitions) Au bout de 7 jours, elle REVIENT : dans le nombre, à sa place, « reportée le … » dit.
  const f8 = A.fileSansAchat({ annonces, numeros, prixAchat, plusTard: { 2: ilYa(8) }, maintenant: MAINT });
  dit(f8.map((x) => x.id).join(',') === '2,1' && !f8[0].plusTard && A.aRelierJournee(f8) === 2 && f8[0].reporteLe === ilYa(8), 'F7 « Plus tard » il y a 8 j ⇒ revenue : comptée dans Ma journée, à sa place, la date de report gardée', JSON.stringify(f8.map((x) => [x.id, x.plusTard, x.reporteLe])));
  const f6 = A.fileSansAchat({ annonces, numeros, prixAchat, plusTard: { 2: ilYa(6.9) }, maintenant: MAINT });
  dit(A.aRelierJournee(f6) === 1 && f6[1].revientLe === new Date(Date.parse(ilYa(6.9)) + 7 * J).toISOString(), 'F8 il y a 6,9 j ⇒ encore de côté, « revient le » = la date + 7 j', JSON.stringify(f6[1]));
  const fx = A.fileSansAchat({ annonces, numeros, prixAchat, plusTard: { 2: 'x' }, maintenant: MAINT });
  dit(A.aRelierJournee(fx) === 2 && !fx.find((x) => x.id === '2').plusTard, 'F9 une date illisible ne met rien de côté (« pas su » ne vaut pas « reportée ») : comptée', JSON.stringify(fx.map((x) => [x.id, x.plusTard])));
  dit(A.PLUS_TARD_JOURS === 7 && A.etatPlusTard(null) === null && A.etatPlusTard(ilYa(1), MAINT).reporte === true && A.etatPlusTard(ilYa(7.01), MAINT).reporte === false, 'F10 la règle : 7 jours, rien posé ⇒ rien');

  console.log('\n── G. La meilleure suggestion (la règle de « Relier un achat »)');
  const achats = [ach(1, 'Adidas Spezial noire 42.5', 30), ach(2, 'Adidas Spezial noire 42.5', 2), ach(3, 'Adidas Spezial bleue 42.5', 40), ach(4, 'Adidas Samba noire 42.5', 50), ach(5, 'Adidas Spezial noire 43', 60)];
  const s1 = A.meilleureSuggestion({ item: annonces[0], achats, liens: new Map(), marqueDe, couleursDe, modeleDe });
  dit(s1 && s1.achat.transaction_id === 1 && s1.rang === 1, 'G1 marque + taille + couleur, achat ANTÉRIEUR à la mise en ligne (l’achat d’il y a 2 j est postérieur)', JSON.stringify(s1 && s1.achat.transaction_id));
  dit(A.meilleureSuggestion({ item: an('9', 'Adidas Spezial noir', 5), achats, liens: new Map(), marqueDe, couleursDe, modeleDe }) === null, 'G2 taille inconnue ⇒ aucune suggestion (jamais la marque seule)');
  // (15 nov.) La marque du champ se PROUVE par le titre (« Autry … » marquée « adidas » sur Vinted) : le titre porte « adidas ».
  dit(A.meilleureSuggestion({ item: an('9', 'adidas Spezial', 5, { brand: 'Adidas', size: '42,5', color1: 'Noir' }), achats, liens: new Map(), marqueDe, couleursDe, modeleDe }) !== null, 'G3 les CHAMPS de l’annonce (marque, taille, couleur) d’abord');
  dit(A.meilleureSuggestion({ item: an('9', 'Autry reelwind low rose', 5, { brand: 'adidas', size: '42,5' }), achats: [ach(6, '#Adidas Spezial, dunkelblau, Gr. 42,5', 30)], liens: new Map(), marqueDe, couleursDe, modeleDe }) === null, 'G3b une marque du champ contredite par le titre (« Autry … » marquée « adidas ») : aucune suggestion');
  dit(A.meilleureSuggestion({ item: annonces[0], achats, liens: new Map([['1', 1]]), marqueDe, couleursDe, modeleDe }) === null, 'G4 l’achat déjà relié ailleurs n’est plus proposé');
  const cinquante = Array.from({ length: 50 }, (_, i) => an(String(100 + i), 'Adidas Spezial noir 42,5', 5));
  const pool = Array.from({ length: 50 }, (_, i) => ach(1000 + i, 'Adidas Spezial noire 42.5', 10 + i));
  const liens = new Map();
  const props = cinquante.map((x) => A.meilleureSuggestion({ item: x, achats: pool, liens, marqueDe, couleursDe, modeleDe }));
  // (16 nov., relier-fiable) Julien : une proposition n'a de sens que si elle est fiable — 50 achats identiques,
  // c'est l'égalité : AUCUNE proposition en ligne (on ne devine pas), et toujours aucun lien posé.
  dit(props.every((x) => x === null) && liens.size === 0, 'G5 50 annonces identiques, 50 achats identiques : AUCUNE proposition (égalité ⇒ on ne devine pas), AUCUN lien posé');
  dit(A.cibleAnnonce({ createdTs: 0 }).dateRef === null && A.cibleAnnonce(annonces[0]).dateRef === new Date(annonces[0].createdTs * 1000).toISOString(), 'G6 la date de mise en ligne est la borne (inconnue ⇒ pas de borne inventée)');

  console.log('\n── T. Ce que la ligne montre');
  const prop = { centimes: 3290, source: 'recu', texte: '32,90 €' };
  const t1 = A.texteSuggestion(s1, prop);
  dit(t1 && t1.proposition && t1.proposition.centimes === 3290 && !t1.lot, 'T1 le prix du reçu est montré sur « Relier »');
  const t2 = A.texteSuggestion({ achat: ach(9, 'Lot 3 articles', 30), rang: 2 }, null);
  dit(t2 && t2.lot && t2.proposition === null, 'T2 un LOT : aucun prix proposé (le prix de CET article sera demandé)');
  dit(A.texteSuggestion(null, prop) === null, 'T3 pas de suggestion ⇒ rien à montrer');
  const src = fs.readFileSync(path.join(SRC, 'achatsARelier.js'), 'utf8').replace(/\/\/.*$/gm, '');
  dit(!/fetch\(|localStorage|save\(|setNumeros|updatePair/.test(src), 'T4 le module n’écrit nulle part');

  }
  console.log('\n── S. Le branchement dans l’app');
  const APP = sansCommentaires(APP_BRUT);
  // (31 déc.) Depuis df2253c62f (v18-relier-unique), la vue « Sans achat » n'est plus une file à part : LE tableau, en un toucher.
  dit(/annSort==='sansachat' \? \(\s*(?:\/\/[^\n]*\n\s*)?<div className="vrm-ann-sansachat" data-ann-sansachat-tableau=""[^\n]*>\s*<Bouton [^\n]*data-glisser-ouvrir="sansachat" onClick=\{\(\)=>ouvrirGlisser\(\)\}>/.test(APP) && /data-vue-sans-achat=/.test(APP), 'S1 le filtre « Sans achat relié » et sa vue (le tableau)');
  dit(/fileSansAchat\(\{ annonces: listings\.items\.filter\(\(it\) => it && !acctOffOf\(it\)\), numeros, prixAchat: \(e\) => \{ const a = prixAchatDe\(e, buyByNum\);/.test(APP), 'S2 la file lit le prix d’achat par la règle de l’app (`prixAchatDe`), compte exclu écarté');
  const iR = APP.indexOf('const relierAchatAnnonce = async (it, a) => {');
  const rel = iR >= 0 ? APP.slice(iR, APP.indexOf('};', iR)) : '';
  // (21 déc., vente-achat-kops) l'écriture est enveloppée par `ecritureLienKops` (achat Kops : sa clé, le montant LU, jamais par-dessus
  // une saisie) : l'enveloppe appelle l'écriture d'avant, désormais `ecritureRelierAchatBrute`, jugée ici telle quelle.
  const enveloppe = /const ecritureRelierAchat = async \(a, entree = null\) => ecritureLienKops\(await ecritureRelierAchatBrute\(a\), a, entree\);/.test(APP);
  const iE = enveloppe ? APP.indexOf('const ecritureRelierAchatBrute = async (a) => {') : APP.indexOf('const ecritureRelierAchat = async (a) => {');
  const ecr = iE >= 0 ? APP.slice(iE, APP.indexOf('\n  };', iE)) : '';
  // (31 déc.) Le tableau unique écrit : relierGlisse → ecritureRelierAchat (la même) → confirmerLiaison (un geste « achat.relier », annulable).
  const iG = APP.indexOf('const relierGlisse = async (a, cible) => {'), glisse = iG >= 0 ? APP.slice(iG, APP.indexOf('\n  };', iG)) : '';
  const iC = APP.indexOf('const confirmerLiaison = (a, cible, w, autres = []) => {'), conf = iC >= 0 ? APP.slice(iC, APP.indexOf('\n  };', iC)) : '';
  dit(((/await ecritureRelierAchat\(a\)/.test(rel) && /updatePair\(it, w\)/.test(rel)) || (/const w = await ecritureRelierAchat\(a, ent\); if \(!w\) return false;/.test(glisse) && /confirmerLiaison\(a, /.test(glisse) && /gesteVrm\(res\.texte, ops, setters, null, 'achat\.relier'/.test(conf))) && /propositionPrixAchat\(\{ identite: \{ achat: a, par: 'choix' \}, ventilationDe: ventilationDeTx \}\)/.test(ecr) && /ecritureLot\(a, saisi/.test(ecr), 'S3 « Relier » : l’écriture de « Relier un achat » (prix du reçu ; un lot demande le prix de l’article)');
  // 30 déc. (Julien : « Relier : une seule manière », le tableau à deux colonnes) : la liste à trancher n'est plus rendue ; tant qu'elle ne l'est pas, « Plus tard » n'a pas de bouton.
  dit((/onPlusTard=\{poserAchatPlusTard\}/.test(APP) || !/<AchatsARelier\b/.test(APP)) && /const poserAchatPlusTard = \(id\) => (?:setAchatPlusTard|gesteVrm\()/.test(APP) && !/poserAchatPlusTard[^\n]*buyPrice/.test(APP), 'S4 « Plus tard » ne pose aucun prix');
  // (6 nov., v36) Le geste est annulable (src/gesteAnnulable.js) : la même date de SON clic, posée sur la même clé.
  dit((/const poserAchatPlusTard = \(id\) => setAchatPlusTard\(\(prev\) => \{ const u = \{ \.\.\.\(prev \|\| \{\}\), \[String\(id\)\]: new Date\(\)\.toISOString\(\) \}; save\('vrm_achat_plus_tard', u\)/.test(APP) || /const poserAchatPlusTard = \(id\) => gesteVrm\([^\n]*\{ k: 'vrm_achat_plus_tard', type: 'cle', id: String\(id\), apres: new Date\(\)\.toISOString\(\)/.test(APP)) && /'vrm_achat_plus_tard',/.test(APP), 'S7 « Plus tard » : la DATE de son clic, synchronisée (`vrm_achat_plus_tard`)');
  dit(/useEffect\(\(\) => onCloudReady\(\(\) => \{\s*const lu = [\s\S]{0,300}?setAchatPlusTard\(\(v\) => \(v && Object\.keys\(v\)\.length\) \? v : lu\('vrm_achat_plus_tard'\)\)/.test(APP), 'S9 un appareil neuf relit « Plus tard » quand le nuage arrive (seulement si resté vide)');
  dit(/plusTard: achatPlusTard, maintenant: Date\.now\(\) \}\)/.test(APP) && /l\.reporteLe \? `reportée le \$\{jour\(l\.reporteLe\)\}/.test(APP) && /data-ar-reportee=/.test(APP), 'S8 la file lit l’heure (elle revient au bout de 7 jours) et la ligne dit « reportée le … »');
  // (19 nov., décision de Julien : « pratique, pas chiant » — l'app ne harcèle plus) La carte « N annonces numérotées sans prix d'achat » est retirée : UNE entrée « à compléter » ouvre l'atelier (src/completer/).
  dit(!/id: 'achat-a-relier'/.test(APP) && /jobs\.push\(\{ id: 'completer', n: nC,/.test(APP) && /avant: \(\) => \{ ouvrirCompleter\(\); \}/.test(APP) && /publierATrancher\('achats-sans-prix', aRelierJournee\(fileAchat\)/.test(APP), 'S5 Ma journée : plus de carte à part — l’entrée unique « à compléter » (19 nov.) ; le nombre reste publié une fois');
  dit(!/useEffect\([^;]*relierAchatAnnonce/.test(APP) && !/useEffect\([^\n]*meilleureSuggestion/.test(APP), 'S6 rien ne relie tout seul (aucun effet ne relie)');

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
