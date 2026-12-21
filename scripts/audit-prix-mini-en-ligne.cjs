#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « PRIX MINI : EN LIGNE ET INVENDUES SEULEMENT » (8 déc.)
//        node scripts/audit-prix-mini-en-ligne.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Julien (8 déc.) : « On ne met pas de prix mini sur des articles vendus. »
// Un jeu RÉALISTE (inventé) mêle, sur trois comptes Vinted : des annonces en ligne, une
// vendue (identifiant d'annonce), une vendue par e-mail, une « vendu » à la main, une
// vendue en main propre (décision `vendu-main`), la même paire publiée sur un 2e compte
// dont le N° est vendu sur le 1er, une paire vendue sur eBay (N° par identité), une
// masquée (`is_hidden` / état `masquee`), une supprimée (`_vrmAbsente`), une paire du
// garage, un brouillon, et un compte relu il y a 3 jours (« à confirmer »).
// On EXÉCUTE la règle telle que chaque écran l'appelle :
//   V  la liste (`lignesManquantes`, Offres auto) : en ligne ET invendues seulement ;
//   C  l'atelier « Compléter » (`fileCompleter` + `compteurs`), l'entrée d'Aujourd'hui
//      et d'Annonces : le MÊME nombre que la liste, les mêmes identifiants ;
//   A  les « à confirmer » : ni listées ni comptées, mais comptées À PART (avec la raison) ;
//   P  ventes pas lues ⇒ « pas su » (null), jamais une liste qui pourrait contenir une vendue ;
//   B  le branchement : Offres auto et l'atelier reçoivent la MÊME preuve (`ctxPrixMini`),
//      qui porte ventes Vinted, e-mail, à la main, main propre, N° vendus (Vinted + sites) ;
//      l'écran dit les « à confirmer » et ouvre « Un par un » (l'atelier sur le prix mini).
// Rouge sur origin/main (la liste y prend les vendues) — §6.1 : `git archive` puis lancer
// ce fichier DEPUIS l'arbre d'avant. --prouve : chaque mutation réaffaiblit la règle.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MUTS = {
  'vendus-ignores': ['src/prixMiniManquants.js', "(c.vendus && c.vendus.has(id)) || ", ''],
  'num-vendu-ignore': ['src/prixMiniManquants.js', "  if (k && c.vendusNums.has(k)) return 'vendue';\n", ''],
  'ailleurs-ignore': ['src/prixMiniManquants.js', "  if (k && c.ailleursNums.has(k)) return 'ailleurs';\n", ''],
  'masquee-gardee': ['src/prixMiniManquants.js', "  if (a.etat === 'masquee' || a.is_hidden === true || a.masquee === true) return 'masquee';\n", ''],
  'absente-gardee': ['src/prixMiniManquants.js', "  if (a.etat === 'supprimee' || a.supprimee === true || a._vrmAbsente === true) return 'supprimee';\n", ''],
  'ventes-pas-lues-vide': ['src/prixMiniManquants.js', "  if (!ctx.vendus) return null;", "  if (!ctx.vendus) ctx.vendus = new Set();"],
  'a-confirmer-non-dit': ['src/prixMiniManquants.js', "      if (sansMiniLu(id)) nAc += 1;", "      if (sansMiniLu(id)) nAc += 0;"],
  'atelier-sa-regle': ['src/completer/regles.js', "      if (raisonHors(a, ctxHors)) continue;", "      if (a.etat != null && a.etat !== 'en-ligne') continue;"],
  'ctx-sans-email': ['src/ecrans/Comptabilite.jsx', '[...annoncesVendues, ...soldManual, ...emailSoldIds]', '[...annoncesVendues, ...soldManual]'],
  'atelier-sans-preuve': ['src/ecrans/Comptabilite.jsx', '      vendus: ctxPrixMini.vendus, vendusNums: ctxPrixMini.vendusNums, ailleursNums: ctxPrixMini.ailleursNums, cleNum, aConfirmer: ctxPrixMini.aConfirmer,\n', ''],
  'offres-sans-preuve': ['src/ecrans/Comptabilite.jsx', ' prixMiniCtx={ctxPrixMini}', ''],
  'vendus-avant-txn': ['src/ecrans/Comptabilite.jsx', 'Array.isArray(sales.items) && txnPret && TXN_ETATS_LU === true ?', 'Array.isArray(sales.items) ?'],
  'atelier-sans-a-confirmer': ['src/ecrans/Comptabilite.jsx', ' aConfirmer: ctxPrixMini.aConfirmer,', ''],
  'ordi-sans-bloc': ['src/natif/ecrans/Annonces.jsx', ' actionsPlus={miniTableau}', ''],
  'serie-ouvre-le-lot': ['src/completer/Completer.jsx', 'demande && !demande.serie && (demande.lot', 'demande && (demande.lot'],
  'annonces-sans-entree': ['src/natif/ecrans/Annonces.jsx', "ouvrirCompleter({ sujet: 'mini', serie: true }); }} attrs={{ 'data-eg-prixmini-mode': 'serie' }}", "ouvrirCompleter({ sujet: 'mini' }); }} attrs={{ 'data-eg-prixmini-mode': 'serie' }}"],
};
if (process.argv.includes('--prouve')) {
  let n = 0;
  for (const k of Object.keys(MUTS)) {
    let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + k], { stdio: 'pipe' }); } catch (e) { code = e.status; }
    console.log(`${code === 1 ? '✅' : '❌'} mutation « ${k} » ⇒ ${code === 1 ? 'ROUGE' : 'pas attrapée (' + code + ')'}`); if (code === 1) n++;
  }
  console.log(`${n}/${Object.keys(MUTS).length} mutations attrapées`); process.exit(n === Object.keys(MUTS).length ? 0 : 1);
}
let BASE = R;
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1];
if (MUT) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-en-ligne-'));
  fs.cpSync(path.join(R, 'src'), path.join(d, 'src'), { recursive: true });
  if (fs.existsSync(path.join(R, 'api'))) fs.cpSync(path.join(R, 'api'), path.join(d, 'api'), { recursive: true });
  fs.writeFileSync(path.join(d, 'package.json'), fs.readFileSync(path.join(R, 'package.json')));
  const [f, de, vers] = MUTS[MUT];
  const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
  if (!s.includes(de)) { console.log('motif introuvable : ' + MUT); process.exit(2); }
  fs.writeFileSync(p, s.replace(de, vers)); BASE = d;
  process.on('exit', () => { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} });
  console.log('⚠️  MUTATION « ' + MUT + ' » — doit rougir');
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : ''}`); };
const lire = (rel) => { try { return fs.readFileSync(path.join(BASE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const imp = (rel) => import(pathToFileURL(path.join(BASE, rel)).href);
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── LE JEU (inventé, forme de `annSelectionnables` + `vinted_annonce_numeros`) ──
// N° : la fiche de chaque annonce. Aucune n'a de prix mini, sauf « 5007 » (réglée).
const A = (id, uid, numero, prix, extra = {}) => ({ id, uid, etat: 'en-ligne', numero, titre: `Paire ${numero}`, prix, photo: `https://images.exemple.test/${id}.jpg`, verif: { achat: 30 }, ...extra });
const ANNONCES = [
  A('5001', '111', '1', 80),                                  // en ligne, invendue ⇒ LISTÉE
  A('5002', '111', '2', 75),                                  // en ligne, invendue ⇒ LISTÉE
  A('5003', '111', '3', 70),                                  // vendue sur Vinted (identifiant d'annonce, Vinted la laisse ouverte)
  A('5004', '111', '', 65),                                   // vendue d'après l'e-mail de Vinted (pas encore numérotée)
  A('5005', '111', '5', 60),                                  // « vendu » à la main (`vinted_annonces_vendues`)
  A('5006', '111', '6', 55),                                  // vendue en main propre (`vrm_cycle_decisions` vendu-main)
  A('5007', '111', '7', 50),                                  // en ligne, prix mini déjà posé ⇒ pas listée (rien ne manque)
  A('5008', '222', '3', 70),                                  // MÊME paire (N°3) publiée sur le 2e compte : N° vendu ⇒ vendue
  A('5009', '222', 'B12', 90),                                // N° vendu sur eBay (SKU VRM-B12, identité) ⇒ vendue ailleurs
  A('5010', '222', '10', 85, { etat: 'masquee' }),            // masquée par Vinted
  A('5011', '222', '11', 85, { is_hidden: true }),            // masquée (champ brut)
  A('5012', '222', '12', 45, { _vrmAbsente: true }),          // supprimée / absente de la lecture plus récente
  A('5013', '222', '13', 45, { etat: 'garage' }),             // une paire du garage, pas une annonce
  A('5014', '222', '14', 40, { etat: 'brouillon' }),          // brouillon
  A('5015', '222', '15', 40),                                 // en ligne, invendue ⇒ LISTÉE
];
const A_CONFIRMER = [                                         // compte 333 relu il y a 3 jours (lecture > 24 h)
  { id: '6001', numero: '21' }, { id: '6002', numero: '22' }, // à confirmer, sans mini ⇒ comptées à part : 2
  { id: '6003', numero: '23' },                               // à confirmer mais réglée ⇒ pas comptée
  { id: '6004', numero: '1', is_hidden: true },               // masquée ⇒ pas comptée
];
const NUMEROS = Object.fromEntries([...ANNONCES, ...A_CONFIRMER].map((a) => [a.id, { numero: a.numero }]));
NUMEROS['5007'].min = '42'; NUMEROS['6003'].min = '30';
// La preuve de vente, telle que `ctxPrixMini` la construit (annoncesVendues ∪ e-mail ∪ à la main ∪ main propre ; N° prouvés vendus).
const VENDUS = ['5003', '5004', '5005', '5006'];
const VENDUS_NUMS = ['3', '5', '6'];                     // `stockVendusVinted` : les N° des annonces vendues
const AILLEURS_NUMS = ['B12'];                                // `numerosVendusSites` : eBay
const ATTENDUS = ['5001', '5002', '5015'];
const PRIS = ['5003', '5004', '5005', '5006', '5008', '5009', '5010', '5011', '5012', '5013', '5014'];

(async () => {
  let M = {}, G = {};
  try { M = await imp('src/prixMiniManquants.js'); } catch (e) { dit(false, 'src/prixMiniManquants.js se charge', e.message); }
  try { G = await imp('src/completer/regles.js'); } catch (e) { dit(false, 'src/completer/regles.js se charge', e.message); }
  const cleNum = (await imp('api/_lib/numerotation.js').catch(() => ({}))).cleNum;
  const preuve = { vendus: VENDUS, vendusNums: VENDUS_NUMS, ailleursNums: AILLEURS_NUMS, cleNum };

  console.log('── V. La liste (Offres auto)');
  const L = typeof M.lignesManquantes === 'function' ? M.lignesManquantes({ annonces: ANNONCES, numeros: NUMEROS, ...preuve }) : null;
  const ids = (L || []).map((l) => l.id).sort();
  dit(Array.isArray(L) && egal(ids, ATTENDUS), 'V1 la liste = les 3 annonces en ligne ET invendues sans prix mini (5001, 5002, 5015)', ids);
  const pris = PRIS.filter((id) => ids.includes(id));
  dit(Array.isArray(L) && !pris.length, 'V2 aucune vendue, vendue ailleurs, masquée, supprimée, du garage ni brouillon', pris);
  dit(Array.isArray(L) && !ids.includes('5003') && !ids.includes('5004') && !ids.includes('5005') && !ids.includes('5006'), 'V3 vendue (Vinted, e-mail, à la main, main propre) ⇒ jamais un prix mini', ids);
  dit(Array.isArray(L) && !ids.includes('5008') && !ids.includes('5009'), 'V4 même paire sur un autre compte (N°3 vendu), vendue sur eBay (B12) ⇒ dehors', ids);
  const P = typeof M.prixMiniManquants === 'function' ? M.prixMiniManquants({ annonces: ANNONCES, numeros: NUMEROS, aConfirmer: A_CONFIRMER, ...preuve }) : null;
  dit(!!P && P.n === (L || []).length && egal(P.lignes.map((l) => l.id).sort(), ids), 'V5 le nombre EST la liste (`prixMiniManquants` : n = lignes)', P && { n: P.n });
  dit(!!P && P.ecartees && P.ecartees.vendue === 5 && P.ecartees.ailleurs === 1 && P.ecartees.masquee === 2 && P.ecartees.supprimee === 1 && P.ecartees.garage === 1 && P.ecartees['pas-en-ligne'] === 1,
    'V6 ce qui est écarté se compte par raison (5 vendues, 1 ailleurs, 2 masquées, 1 supprimée, 1 garage, 1 brouillon)', P && P.ecartees);

  console.log('\n── A. « À confirmer » (lecture de plus de 24 h)');
  dit(!!P && P.aConfirmer === 2 && !ids.some((id) => id.startsWith('600')), 'A1 deux « à confirmer » sans mini : comptées À PART (2), ni listées ni dans le nombre', P && P.aConfirmer);
  dit(!!P && M.prixMiniManquants({ annonces: ANNONCES, numeros: NUMEROS, ...preuve }).aConfirmer === null, 'A2 « à confirmer » pas données ⇒ null (pas su), jamais 0');

  console.log('\n── P. Ventes pas lues');
  const pasSu = typeof M.lignesManquantes === 'function' ? M.lignesManquantes({ annonces: ANNONCES, numeros: NUMEROS }) : [];
  dit(pasSu === null, 'P1 sans la preuve de vente (ventes pas lues) ⇒ null (« — »), jamais une liste qui pourrait porter une vendue', pasSu && pasSu.map((l) => l.id));
  dit(typeof M.lignesManquantes === 'function' && M.lignesManquantes({ annonces: null, numeros: NUMEROS, ...preuve }) === null, 'P2 annonces pas lues ⇒ null');

  console.log('\n── C. Le même nombre partout (Offres auto = « Compléter » = Aujourd’hui / Annonces)');
  let C = null, file = [];
  if (typeof G.fileCompleter === 'function') {
    const res = G.fileCompleter({ annonces: ANNONCES, numeros: NUMEROS, prixAchat: () => null, ventes: [], fichesNeuves: [], sansNumero: [], sans: {}, virgule: false, miniActif: true, ...preuve });
    C = G.compteurs(res); file = res.file;
  }
  const idsMini = file.filter((a) => a.manques.includes('mini')).map((a) => a.id).sort();
  dit(!!C && C.mini === ids.length && egal(idsMini, ids), 'C1 l’atelier compte et demande EXACTEMENT les mêmes annonces que la liste', { mini: C && C.mini, idsMini, ids });
  dit(!!C && !file.some((a) => PRIS.includes(a.id)), 'C2 aucune vendue / masquée / supprimée dans la file de l’atelier (ni prix mini, ni achat)', file.filter((a) => PRIS.includes(a.id)).map((a) => a.id));
  const idsFile = file.map((a) => a.id).sort();
  dit(!!C && egal(idsFile, ['5001', '5002', '5007', '5015']) && C.questions === ids.length + 4, 'C3 l’entrée « N infos à compléter » (Aujourd’hui, Annonces) ne porte que sur les annonces en ligne et invendues (3 prix mini + 4 achats inconnus = 7)', { idsFile, q: C && C.questions });
  if (typeof G.fileCompleter === 'function') {
    const C2 = G.compteurs(G.fileCompleter({ annonces: ANNONCES, numeros: NUMEROS, prixAchat: () => 30, ventes: [], fichesNeuves: [], virgule: false }));
    dit(C2 && C2.mini === null, 'C4 l’atelier sans la preuve de vente ⇒ « pas su » (null), jamais un nombre qui compterait des vendues', C2 && C2.mini);
  }

  console.log('\n── B. Le branchement');
  const app = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  const oa = sansCommentaires(lire('src/OffresAuto.jsx'));
  const ecr = sansCommentaires(lire('src/PrixMiniManquants.jsx'));
  const reg = sansCommentaires(lire('src/completer/regles.js'));
  const ctx = (/const ctxPrixMini = useMemo\(\(\) => \{([\s\S]*?)\n  \}, \[/.exec(app) || [])[1] || '';
  dit(/\[\.\.\.annoncesVendues, \.\.\.soldManual, \.\.\.emailSoldIds\]/.test(ctx) && /'vendu-main'/.test(ctx) && /Array\.isArray\(sales\.items\) && txnPret && TXN_ETATS_LU === true \?/.test(ctx),
    'B1 la preuve : ventes Vinted, e-mail, à la main, main propre ; ventes pas lues ⇒ null', ctx.slice(0, 200));
  dit(/vendusNums: stockVendusVinted/.test(ctx) && /ailleursNums: vendusSites && vendusSites\.cles/.test(ctx) && /aConfirmer: Array\.isArray\(listings\.aConfirmer\) \? annAConfirmer/.test(ctx),
    'B2 … et les N° vendus (Vinted + eBay, Leboncoin, Vestiaire) et les « à confirmer »');
  dit(/prixMiniCtx=\{ctxPrixMini\}/.test(app) && /contexte=\{prixMiniCtx\}/.test(oa), 'B3 Offres auto reçoit cette preuve');
  dit(/vendus: ctxPrixMini\.vendus, vendusNums: ctxPrixMini\.vendusNums, ailleursNums: ctxPrixMini\.ailleursNums/.test(app), 'B4 l’atelier « Compléter » (et ses compteurs d’Aujourd’hui / Annonces) reçoit la MÊME preuve');
  dit(/prixMiniManquants\(\{ annonces, numeros, virgule, \.\.\.\(contexte \|\| \{\}\) \}\)/.test(ecr) && /prixMiniManquants\(/.test(reg) && !/lignesManquantes\(/.test(reg) && !/lignesManquantes\(/.test(ecr),
    'B5 un seul propriétaire : l’écran et l’atelier appellent `prixMiniManquants`');
  dit(/data-pmm-a-confirmer/.test(ecr) && /tr\('prixMini\.aConfirmer'/.test(ecr), 'B6 l’écran DIT les « à confirmer » (nombre et raison)');
  const cpl = sansCommentaires(lire('src/completer/Completer.jsx')), porte = sansCommentaires(lire('src/completer/porte.js'));
  dit(/ouvrirCompleter\(\{ sujet: 'mini', serie: true \}\)/.test(ecr) && /data-pmm-mode/.test(ecr) && /serie: o\.serie === true/.test(porte) && /demande && !demande\.serie && \(demande\.lot/.test(cpl),
    'B7 « Un par un » ouvre l’atelier sur le prix mini EN SÉRIE (les cartes, jamais la règle en lot)');
  // (8 déc., suite du train) L'entrée NATIVE : Annonces → Actions « Prix mini · N à poser » (Offres auto n'est plus joignable).
  const ann = sansCommentaires(lire('src/natif/ecrans/Annonces.jsx'));
  dit(/useCompteursCompleter\(\)/.test(ann) && /cplCompteurs\.mini/.test(ann) && /'data-eg-prixmini'/.test(ann)
    && (ann.match(/ouvrirCompleter\(\{ sujet: 'mini', lot: true \}\)/g) || []).length >= 2 && (ann.match(/ouvrirCompleter\(\{ sujet: 'mini', serie: true \}\)/g) || []).length >= 3,   // (11 déc.) la feuille du téléphone, la tuile v4 ET le menu du tableau
    'B9 Annonces → Actions « Prix mini · N à poser » : le compteur de l’atelier (même règle), « Liste » et « Un par un »');
  dit(/aConfirmer, numeros, virgule, vendus/.test(reg) && /miniAConfirmer: pm \? pm\.aConfirmer : null/.test(reg) && /miniAConfirmer: lu && Number\.isFinite\(res\.miniAConfirmer\)/.test(reg)
    && /aConfirmer: ctxPrixMini\.aConfirmer/.test(app) && /cplCompteurs\.miniAConfirmer/.test(ann) && /data-eg-prixmini-ac/.test(ann) && /<Pourquoi /.test(ann),
    'B10 « N à confirmer · Pourquoi › » dans l’entrée native : le nombre de `prixMiniManquants` (via les compteurs de l’atelier)');
  const tt = sansCommentaires(lire('src/natif/TableauTravail.jsx')), att = sansCommentaires(lire('src/natif/ecrans/AnnoncesTableau.jsx'));
  dit(/actionsPlus=\{miniTableau\}/.test(ann) && /actionsPlus=\{actionsPlus\}/.test(att) && /aria-label=\{tr\('tableau\.choisirAction'\)\}( data-tt-groupes=\{[^}]*\})?>\s*\{actionsPlus && !surCoches \? actionsPlus\(\{ fermer: \(\) => setMenu\(''\), Choix: ChoixMenu \}\) : null\}\s*\{(grouper \? [\s\S]{0,900}?: )?actions\.map\(/.test(tt)
    && /const miniTableau = [\s\S]*?cplCompteurs|const miniTableau = [\s\S]*?nMiniCpl[\s\S]*?data-eg-prixmini-ac/.test(ann),
    // (20 déc., menus en groupes) le menu peut se ranger en groupes (`grouper`) : le bloc reste AVANT eux, en tête.
    'B11 à l’ordinateur (le tableau, sans « ⋯ ») : le même bloc EN TÊTE de « Choisir une action »');
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const manquent = [];
  for (const l of langues) { const t = lire(`src/i18n/langues/${l}.js`); for (const k of ['prixMini.liste', 'prixMini.serie', 'prixMini.aConfirmer', 'prixMini.ventesPasLues', 'prixMini.modes']) if (!t.includes(`"${k}"`)) manquent.push(l + ':' + k);
    const te = lire(`src/i18n/langues/${l}/egalite.js`); for (const k of ['egm.mini.titre', 'egm.mini.pasSu', 'egm.mini.liste', 'egm.mini.unParUn', 'egm.mini.aConfirmer', 'egm.mini.pourquoi', 'egm.mini.aConfirmerPourquoi']) if (!te.includes(`"${k}"`)) manquent.push(l + ':' + k); }
  dit(!manquent.length, 'B8 les textes neufs en 5 langues', manquent);

  console.log(`\n${ok} contrôle(s) OK, ${ko} en échec`);
  process.exit(ko ? 1 : 0);
})();
