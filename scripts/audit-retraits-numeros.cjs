// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES COLIS À RETIRER PAR LEURS NUMÉROS (21 déc. 2026, décision de Julien)
//  « Tu me dégages tous les trucs sans titre, sans numéro de suivi, sans transporteur. Tu me mets que les trucs où il y a
//  des numéros. » · « Si tu les as plus, tu les dégages. » · délai passé ⇒ sorti. Détail : docs/passation/2026-12-21-retraits.md
//  Cas INVENTÉS réalistes (dépôt public : aucun nom, aucun n° réel). EXÉCUTE la vraie règle :
//   A. src/colis/retraitsNumeros.js `colisAvecNumeros` (sur src/retraitPreuves.js `grouperParIdentite`) ;
//   B. `anneauRetrait` (le temps qui reste) ;
//   C. src/ecrans/Comptabilite.jsx (commentaires retirés) : `pickupUnion` passe les comptés, les « à vérifier » et les
//      « en double » par la règle, puis vide « à vérifier », « en double » et les cochés gris ; les cartes portent le n°,
//      l'arrivée et « Relier » ; src/natif/RetraitsPoints.jsx montre « Article non relié », l'anneau et l'invitation e-mail.
//  `--prouve` : chaque règle affaiblie (copie mutée) doit rendre l'audit ROUGE. Sur origin/main (git archive) : ROUGE.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
let RACINE = path.join(__dirname, '..');
{ const i = process.argv.indexOf('--racine'); if (i > 0 && process.argv[i + 1]) RACINE = path.resolve(process.argv[i + 1]); }
const lire = (r) => { try { return fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return null; } };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}/g, '');

async function charger(src) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-retraits-numeros-'));
  fs.mkdirSync(path.join(dir, 'src', 'colis'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'src', 'retraitPreuves.js'), src.preuves);
  fs.writeFileSync(path.join(dir, 'src', 'colis', 'retraitsNumeros.js'), src.regle);
  fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  return import(pathToFileURL(path.join(dir, 'src', 'colis', 'retraitsNumeros.js')).href + '?v=' + Math.random());
}

const J = 86400000, NOW = Date.UTC(2026, 11, 21, 10, 0, 0);
const email = (o) => ({ kind: 'email', suivis: [], codes: [], tx: '', fin: null, etat: 'a_retirer', limiteLue: false, fiable: true, score: 3, candidats: [], manuel: '', ...o });
const vinted = (o) => ({ kind: 'vinted', suivis: [], codes: [], tx: '', fin: null, etat: 'a_retirer', limiteLue: false, fiable: false, score: 0, candidats: [], manuel: '', ...o });

async function controles(src) {
  const ko = [];
  const ok = (c, m) => { if (!c) ko.push(m); };
  let M = null;
  if (!src.regle || !src.preuves) ko.push('src/colis/retraitsNumeros.js absent : aucune règle « que les numéros »');
  else { try { M = await charger(src); } catch (e) { ko.push('la règle ne se charge pas : ' + e.message); } }
  if (M) {
  const R = (l) => M.colisAvecNumeros(l, { maintenant: NOW });

  // 1. Deux lignes pour UN colis (la moitié Vinted « Thomas Paysage · sans titre · code pas lu », sans numéro) ⇒ 1.
  { const r = R([email({ ref: 'mail', suivis: ['VGS0000111122'], codes: ['978216'] }), vinted({ ref: 'moitie', tx: '', suivis: [], codes: [] })]);
    ok(r.colis.length === 1, `1. deux lignes (une sans numéro) ⇒ ${r.colis.length} colis, attendu 1`);
    ok(r.ecartes.length === 1 && r.ecartes[0].raison === 'sans_numero', '1. la ligne sans numéro est écartée (« sans_numero »), gardée pour relier'); }
  // 1 bis. Le même n° vu par l'e-mail ET par l'achat Vinted ⇒ 1.
  { const r = R([email({ ref: 'mail', suivis: ['24680013579'] }), vinted({ ref: 'achat', tx: '9001', suivis: ['24680013579'], candidats: ['9001'] })]);
    ok(r.colis.length === 1, `1 bis. même n° sur l'e-mail et l'achat ⇒ ${r.colis.length}, attendu 1`);
    ok(r.colis[0] && r.colis[0].rep.ref === 'mail', '1 bis. la ligne de l\'e-mail fait foi');
    ok(r.colis[0] && r.colis[0].tx === '9001', '1 bis. l\'article est relié par le n° (transaction 9001)'); }
  // 2. Une ligne sans numéro ⇒ 0 (sans titre, sans code, sans transporteur).
  { const r = R([vinted({ ref: 'x', tx: '9002' })]); ok(r.colis.length === 0, `2. ligne sans numéro ⇒ ${r.colis.length}, attendu 0`); }
  // 2 bis. Un code SEUL sans transaction ⇒ 0 ; un code relié à SA transaction (conversation Vinted Go) ⇒ 1.
  { const r = R([email({ ref: 'c', codes: ['B12345'] })]); ok(r.colis.length === 0, '2 bis. un code sans n° ni transaction ne fait pas un colis');
    const r2 = R([vinted({ ref: 'c2', codes: ['B12345'], tx: '9003', candidats: [] })]); ok(r2.colis.length === 1, '2 bis. un code Vinted Go relié à SA transaction fait un colis'); }
  // 3. Un colis retiré (preuve par une identité) ⇒ 0.
  for (const fin of ['retire', 'coche', 'reparti', 'incident']) {
    const r = R([email({ ref: 'a', suivis: ['11112222'] , fin }), vinted({ ref: 'b', tx: '9004', suivis: ['11112222'] })]);
    ok(r.colis.length === 0 && r.finis.length === 1, `3. fin « ${fin} » sur une ligne du colis ⇒ ${r.colis.length}, attendu 0`); }
  // 4. Date limite LUE passée ⇒ 0 ; garde du transporteur dépassée sans limite lue ⇒ 0 ; limite lue à venir ⇒ 1.
  { const r = R([email({ ref: 'a', suivis: ['33334444'], etat: 'delai_depasse', limiteLue: true }), vinted({ ref: 'b', tx: '9005', suivis: ['33334444'], etat: 'a_retirer' })]);
    ok(r.colis.length === 0, '4. limite lue passée ⇒ 0');
    const r2 = R([vinted({ ref: 'b', tx: '9006', suivis: ['55556666'], etat: 'trop_long' })]); ok(r2.colis.length === 0, '4. garde dépassée, aucune limite lue ⇒ 0');
    const r3 = R([email({ ref: 'a', suivis: ['77778888'], etat: 'a_retirer', limiteLue: true }), vinted({ ref: 'b', tx: '9007', suivis: ['77778888'], etat: 'trop_long' })]);
    ok(r3.colis.length === 1, '4. une limite LUE à venir garde le colis même si une capture Vinted ancienne dit la garde dépassée'); }
  // 5. Un n° qu'aucun article ne porte ⇒ 1 « non relié », jamais doublé.
  { const r = R([email({ ref: 'a', suivis: ['VGS9999000011'] }), email({ ref: 'b', suivis: ['VGS9999000011'], score: 1 })]);
    ok(r.colis.length === 1 && r.colis[0].tx === '' && !r.colis[0].relier, `5. n° inconnu ⇒ ${r.colis.length} colis non relié, attendu 1`); }
  // 6. Code Vinted Go de la conversation relié par le n° de suivi.
  { const r = R([email({ ref: 'mail', suivis: ['VGS1212343456'], codes: [] }), vinted({ ref: 'achat', tx: '9008', suivis: ['VGS1212343456'], codes: ['VG4321'], candidats: ['9008'] })]);
    ok(r.colis.length === 1 && r.colis[0].codes.includes('VG4321') && r.colis[0].tx === '9008', '6. le code Vinted Go de la conversation est celui du colis (relié par son n°)'); }
  // 7. Deux achats possibles pour un n° ⇒ montré une fois, « Relier » ; SON lien tranche.
  { const r = R([email({ ref: 'a', suivis: ['42424242'], candidats: ['9010', '9011'] })]);
    ok(r.colis.length === 1 && Array.isArray(r.colis[0].relier) && r.colis[0].relier.length === 2 && r.colis[0].tx === '', '7. deux achats possibles ⇒ un colis, « Relier »');
    const r2 = R([email({ ref: 'a', suivis: ['42424242'], candidats: ['9010', '9011'], manuel: '9011' })]);
    ok(r2.colis[0] && r2.colis[0].tx === '9011' && !r2.colis[0].relier, '7. le lien posé par SON toucher tranche'); }
  // 8. Deux n° différents sans transaction commune : deux colis (on ne choisit pas).
  { const r = R([email({ ref: 'a', suivis: ['10000001'] }), email({ ref: 'b', suivis: ['20000002'] })]); ok(r.colis.length === 2, '8. deux n° différents ⇒ deux colis'); }
  // B. L'anneau : plein à l'arrivée, presque vide le dernier jour, rien sans date.
  { const a = M.anneauRetrait({ limiteMs: NOW + 6 * J, arriveeMs: NOW }, NOW); ok(a && a.fraction > 0.95 && !a.dernierJour, 'B. anneau plein à l\'arrivée');
    const b = M.anneauRetrait({ limiteMs: NOW + 3 * 3600000, arriveeMs: NOW - 5 * J }, NOW); ok(b && b.dernierJour && b.fraction < 0.1, 'B. anneau presque vide le dernier jour');
    ok(M.anneauRetrait({}, NOW) === null, 'B. aucune date ⇒ l\'anneau se tait');
    const c = M.anneauRetrait({ arriveeMs: NOW - 2 * J, gardeJ: 5 }, NOW); ok(c && c.estimee, 'B. sans limite lue : estimée (arrivée + garde), dite'); }
  }

  // C. Le câblage.
  const compta = sansCommentaires(src.compta || '');
  ok(/colisAvecNumeros\(entrees/.test(compta), 'C. pickupUnion passe ses lignes par colisAvecNumeros');
  ok(/\[\.\.\.aVerifier,\s*\.\.\.enDouble\]\.map\(/.test(compta), 'C. les « à vérifier » et « en double » passent aussi par la règle');
  ok(/aVerifier\.splice\(0,\s*aVerifier\.length\);\s*enDouble\.splice\(0,\s*enDouble\.length\)/.test(compta), 'C. plus de bloc « à vérifier » ni « en double »');
  ok(/attente\.splice\(0,\s*attente\.length\);\s*attenteMail\.splice\(0,\s*attenteMail\.length\)/.test(compta), 'C. un colis coché retiré ne reste pas en gris');
  ok(/suiviColis:/.test(compta) && /relier:\s*\(pickupUnion\.relierColis/.test(compta), 'C. les cartes portent le n° et « Relier »');
  const rp = sansCommentaires(src.points || '');
  ok(/tr\('r21\.nonRelie'\)/.test(rp) && /<AnneauRetrait/.test(rp) && /<InviteEmail/.test(rp), 'C. l\'écran montre « Article non relié », l\'anneau et l\'invitation e-mail');
  return ko;
}

const sources = () => ({ regle: lire('src/colis/retraitsNumeros.js'), preuves: lire('src/retraitPreuves.js'), compta: lire('src/ecrans/Comptabilite.jsx'), points: lire('src/natif/RetraitsPoints.jsx') });
const MUTATIONS = [
  ['tout ligne est un colis (aucun numéro exigé)', 'regle', /export function aUnNumero\(e\) \{\n  if \(!e\) return false;/, 'export function aUnNumero(e) {\n  if (!e) return false; return true;'],
  ['une limite lue passée ne finit plus', 'regle', "membres.some((m) => m && m.limiteLue && m.etat === 'delai_depasse')", 'false'],
  ['la garde dépassée ne finit plus', 'regle', "jugees.every((m) => m.etat === 'trop_long' || m.etat === 'delai_depasse')", 'false'],
  ['une preuve de fin est ignorée', 'regle', 'if (m && m.fin && FINS.includes(m.fin)) return m.fin;', ''],
  ['pas de regroupement par identité', 'regle', "const groupes = grouperParIdentite(gardes,", "const groupes = gardes.map((_, i) => [i]); void (gardes,"],
  ['l\'ambiguïté choisit au hasard', 'regle', "(candidats.length === 1 ? candidats[0] : '')", "(candidats[0] || '')"],
  ['« à vérifier » gardé', 'compta', 'aVerifier.splice(0, aVerifier.length); enDouble.splice(0, enDouble.length);', 'enDouble.splice(0, enDouble.length);'],
];

(async () => {
  const s = sources();
  const ko = await controles(s);
  if (process.argv.includes('--prouve')) {
    let bad = 0;
    for (const [nom, cle, de, vers] of MUTATIONS) {
      const m = { ...s }; const avant = m[cle]; m[cle] = typeof de === 'string' ? avant.replace(de, vers) : avant.replace(de, vers);
      if (m[cle] === avant) { console.log(`✗ mutation « ${nom} » : motif introuvable`); bad++; continue; }
      const k = await controles(m);
      if (k.length) console.log(`✓ mutation « ${nom} » ⇒ rouge (${k[0]})`); else { console.log(`✗ mutation « ${nom} » reste VERTE`); bad++; }
    }
    if (bad) { console.log(`\n${bad} mutation(s) non détectée(s)`); process.exit(1); }
  }
  if (ko.length) { console.log('✗ audit-retraits-numeros : ' + ko.length + ' écart(s)'); for (const k of ko) console.log('  · ' + k); process.exit(1); }
  console.log('✓ audit-retraits-numeros : que les numéros, fini ou délai passé ⇒ sorti, une identité = un colis, anneau');
})();
