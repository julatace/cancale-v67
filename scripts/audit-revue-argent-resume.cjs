// ⚠️⚠️ CONTRÔLE PERMANENT — REVUE « ARGENT · RÉSUMÉ » DU 29 DÉCEMBRE 2026 (app).
//
// Les défauts vérifiés de l'écran Argent → Résumé (revue v18), chacun jugé sur SA règle :
//   R1  le carré « Reçu » et la liste qu'il ouvre : UNE source — la règle de la ligne publiée (ses déclarations comprises,
//       `comparer`), attendue tant qu'un site, les dates de versement ou la ligne fraîche sont en lecture (`attente`), et le
//       contrôle « une seule source par page » (`recuDiffere` + `signalerArgentPerime`) ;
//   R2  dates de versement Vinted pas lues ⇒ le reçu Vinted est PAS SU, jamais « 0,00 € » ; le livre des versements attend ;
//   R4  la feuille Bénéfice dit SA date (le versement) et SA population (les ventes finalisées) ;
//   R5  une commande eBay aux frais pas lus (`estime`) n'entre pas dans l'argent à venir : nommée, « au moins » (EXÉCUTÉ) ;
//   R7  en v4 (feuille « ⋯ »), le détail de la page ne se cache jamais ; R8 une rangée du panneau ferme la feuille d'abord ;
//   R10–R12, R27 la forme des boutons (lien), `font: … inherit` invalide, la ligne du dessous jamais coupée ;
//   R13–R15 les notes d'Argent traduites (EXÉCUTÉ : `questionsArgent`, `declarerDe` sous un crochet de langue) ;
//   R16 la carte « Vendu et reçu » traduite ; R17 « Bénéfice brut » traduit ; R18 le récap n'écrit jamais un compte PERSONNEL ;
//   R19 une dépense = un envoi ; R23 la ligne `vrm_compta` tenue à jour ; R29 les résumés de replis traduits ; R30 pluriel.
//
//   node scripts/audit-revue-argent-resume.cjs            (l'arbre courant)
//   RACINE=/chemin node scripts/audit-revue-argent-resume.cjs   (un arbre extrait : git archive <avant> | tar -x -C …)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.RACINE ? path.resolve(process.env.RACINE) : path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 400) : ''}`); };
// Le corps d'une fonction (de son en-tête à la fonction suivante du même niveau).
const corps = (src, debut) => { const i = src.indexOf(debut); if (i < 0) return ''; const j = src.slice(i + debut.length).search(/\n(?:function |const [A-Za-z_]+ = \(|export )/); return src.slice(i, j < 0 ? undefined : i + debut.length + j); };

(async () => {
  const compta = sansCom(lire('src/ecrans/Compta.jsx'));
  const mois2 = corps(compta, 'function ArgentMoisV2(');
  // ── R1 / R2
  dit(/useDeclarablesCompta\(\{[^}]*comparer: true[^}]*\}\)/.test(mois2), 'R1 Argent lit la règle de la ligne publiée (déclarations comprises, `comparer`)');
  dit(/decl = calc\.etat === 'lu' && !calc\.attente && !refaitR \? calc\.declCompare : null/.test(mois2), 'R1 la liste du carré attend les sites et la ligne fraîche, et vient de `declCompare`');
  dit(/recuDiffere\(frais, L\.recu\) && signalerArgentPerime\(\)/.test(mois2), 'R1 « une seule source par page » : un calcul frais différent fait refaire la ligne');
  dit(/recu = ebayKO \|\| \(recuT && !versLus && cote !== 'ebay'\) \? null/.test(mois2) && /\(recuLecture && !sansAttendre\) \|\| V\.recu\.valeur === undefined \? undefined : null/.test(mois2), 'R2 dates de versement pas lues ⇒ reçu Vinted pas su (jamais 0), en lecture ⇒ en attente (2 s au plus, puis « — », jamais 0)');
  dit(/etat: calc\.etat === 'encours' \|\| \(calc\.etat === 'lu' && versements === undefined\) \? 'encours'/.test(mois2), 'R2 le livre des versements attend les dates de versement');
  // ── R4
  const cfFr = lire('src/i18n/langues/fr/comptaFinitions.js');
  dit(/"cf\.beneficeDate": "[^"]*(?:versement|jour où l’argent arrive)/.test(cfFr) && /data-benef-pourquoi-date="versement"/.test(compta) && !/compta\.vendus2/.test(corps(compta, 'function BeneficeCompta(')), 'R4 la feuille Bénéfice : datée au versement, sur les ventes finalisées');
  // ── R5 (exécuté)
  try {
    const AV = await import('file://' + path.join(R, 'src', 'argentAVenir.js'));
    const A = { enCours: false, manque: [], nonComptees: [], lignes: [{ id: 'ebay:1', plateforme: 'eBay', eur: 120, estime: 'fraisEbay' }, { id: 'ebay:2', plateforme: 'eBay', eur: 50 }] };
    const x = AV.aVenirPour(A, {});
    dit(x.valeur === 50 && x.partiel === true && x.manque.includes('eBay'), 'R5 frais eBay pas lus ⇒ écartée du total, eBay nommé, « au moins »', JSON.stringify(x));
  } catch (e) { dit(false, 'R5 argentAVenir.js se charge', e.message); }
  // ── R7 / R8
  const am = sansCom(lire('src/natif/ecrans/ArgentMois.jsx'));
  dit(/if \(!v4ici && !ordi && q === 'attends'/.test(am), 'R7 en v4, le détail de la page ne se cache jamais');
  dit(/const viaF = /.test(am) && /onClick=\{viaF\(D\.onClick\)/.test(am) && /onClick=\{viaF\(allerGains\)/.test(am) && /onClick=\{viaF\(B\.onClick\)/.test(am) && /onClick=\{viaF\(extra\.onClick \|\| f\.onClick\)/.test(am), 'R8 une rangée du panneau ferme la feuille avant d\'ouvrir une carte de la page');
  // ── R10 / R11 / R12 / R27
  const css = lire('src/argent/quatre.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const regle = (sel) => { const m = css.match(new RegExp('(?:^|\\n)' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ' \\{([^}]*)\\}')); return m ? m[1] : null; };
  dit(!/font:[^;]*\binherit\b/.test(css), 'R10 aucun raccourci `font` avec `inherit` (la déclaration entière est jetée)');
  const q4 = lire('src/argent/QuatreCarres.jsx') + lire('src/natif/ecrans/ArgentV4.jsx');
  dit(/className="q4-plus sb-lien"/.test(q4) && /className="q4-suite sb-lien"/.test(q4) && !/className="q4-plus"/.test(q4) && !/border: 1px/.test(regle('.q4-plus') || 'border: 1px'), 'R11 « Plus de graphiques », « Plus d\'analyses », « Voir les N autres » : la forme lien, jamais une barre grise');
  dit(regle('.q4-s') != null && !/nowrap|ellipsis/.test(regle('.q4-s')) && regle('.q4 .q4-ev') != null && !/nowrap|ellipsis/.test(regle('.q4 .q4-ev')), 'R12 la ligne du dessous (manque nommé, écart) passe à la ligne, jamais coupée');
  // ── R13 / R14 / R15 (exécuté sous un crochet de langue)
  try {
    const tmp = path.join(os.tmpdir(), `rvr-argent-${process.pid}.mjs`);
    fs.writeFileSync(tmp, lire('src/argent.js'));
    const A = await import('file://' + tmp); fs.unlinkSync(tmp);
    globalThis.__vrmTrOu = (cle, fr, v) => (cle === 'cc.auMoins' ? 'at least' : 'EN[' + cle + ']' + (v ? JSON.stringify(v) : ''));
    const rc = () => 'at least';
    const Q = A.questionsArgent({ vendu: { valeur: 10, partiel: true, manque: ['lecture en cours'] }, recu: { valeur: 20, partiel: true, aDater: 2 }, benefice: { valeur: 5, partiel: true, manque: ['Leboncoin'] }, prevision: { etat: 'lu', ca: null, dueDate: 1 }, profil: { etat: 'micro' }, raisonCourte: rc, mois: 'Dec' });
    dit(Q[1].partiel && Q[1].note === '', 'R13 « au moins » dit une fois hors du français (jugé dans SA langue)', JSON.stringify(Q[1]));
    dit(!/lecture en cours|^sans /.test(Q[0].note) && /^EN\[/.test(Q[0].note) && /^EN\[cc\.sans\]/.test(Q[2].note), 'R14 la note d\'un partiel traduite, jamais un jeton de la règle (« sans lecture en cours »)', JSON.stringify([Q[0].note, Q[2].note]));
    const S = A.declarerDe(null, { etat: 'societe' }), D = Q[3];
    dit(/^EN\[/.test(S.texte) && /^EN\[/.test(S.note) && /^EN\[/.test(Q[0].libelle) && /EN\[rvr\.d\.ouvreVentes\]/.test(D.note), 'R15 « À déclarer » et les libellés traduits (Export, pour ton comptable, ouvre Ventes, Vendu en …)', JSON.stringify([S, Q[0].libelle, D.note]));
    delete globalThis.__vrmTrOu;
  } catch (e) { dit(false, 'R13 argent.js s\'exécute', e.message); }
  // ── R16 / R17
  const carteCa = compta.slice(Math.max(0, compta.indexOf('const COLS = [')), compta.indexOf('const COLS = [') + 600);
  const app = sansCom(lire('src/App.jsx'));
  dit(carteCa && !/'Vendu'|'Finalisé'|'Reçu'|vente\$\{/.test(carteCa) && /tr\('q4\.nVentes'/.test(compta.slice(compta.indexOf('const nb = (x)'), compta.indexOf('const nb = (x)') + 120)) && /const libellePeriodeCa = [^\n]*tr\('rvr\.semDu'/.test(app) && !/MOIS_COMPTA\[d\.getMonth\(\)\]\} \$\{d\.getFullYear\(\)\}/.test(app), 'R16 la carte « Vendu et reçu » traduite (colonnes, nombre de ventes, périodes)');
  dit(!/(?:\bl: |lib=\{|\? )NOM_BENEFICE_BRUT\b|\{NOM_BENEFICE_BRUT\.toLowerCase\(\)\}/.test(compta), 'R17 « Bénéfice brut » passe par tr() (la constante reste un identifiant de notion)');
  // ── R18
  dit(/const hAcc = comptesHorsTotauxLus\(load\)/.test(corps(compta, 'function comptesRecapNommes(')), 'R18 le récap comptable n\'écrit jamais un compte personnel (`comptesHorsTotauxLus`)');
  // ── R19
  const dm = sansCom(lire('src/natif/ecrans/DepensesMois.jsx'));
  dit(/if \(envoiDepense\.current\) return \{ ok: false, raison: 'encours' \}/.test(compta) && /if \(enVol\.current\) return;/.test(dm), 'R19 une dépense = un envoi (photo en route : le 2e toucher ne part pas)');
  // ── R23
  dit(/useLigneSynchro\('vrm_compta', lireComptaSynchro\)/.test(corps(compta, 'function ComptaPro(')), 'R23 Résumé tient `vrm_compta` à jour (la même lecture qu\'ArgentMoisV2)');
  // ── R29 / R30
  dit(!/resume="[^"]*[a-zà-ÿ]{3}/.test(compta), 'R29 les résumés des replis traduits (aucun resume="…" en dur)');
  const gr = lire('src/i18n/langues/fr/graphes.js');
  dit(/"q4\.comptesSur": \{ one: "\{n\} compte sur \{m\}"/.test(gr), 'R30 « 1 compte sur 3 » : le pluriel');
  console.log(ko ? `❌ audit-revue-argent-resume : ${ko} rouge(s), ${ok} vert(s)` : `✅ audit-revue-argent-resume : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
