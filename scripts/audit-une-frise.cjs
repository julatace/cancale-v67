// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA UNE » D'AUJOURD'HUI ET « LA FRISE » DE LA FICHE (1er déc. 2026, Julien : « lance tout »)
//  Il EXÉCUTE les deux règles pures, sur des données INVENTÉES (le dépôt est public). Lecture seule.
//
//  U · src/aujourdhui/une.js `uneDuJour` — le seul grand chiffre du jour :
//      U1 ce qui presse (l'alerte du jour) passe devant le vendu, avec SON nombre ;
//      U2 une alerte sans nombre lu (absent, 0, NaN, 2,5) n'est pas reprise : on revient au vendu ;
//      U3 une limite ESTIMÉE ne presse jamais (la VRAIE `alerteDuJour` puis `uneDuJour`) ; une limite LUE du jour, si ;
//      U4 un vendu partiel dit « au moins » ; un partiel à 0 est « pas su » (« au moins 0 € » ne se dit jamais) ;
//      U5 un vendu pas su est « — » (valeur null), jamais 0 ; 0 € LU reste 0 ;
//      U6 en lecture : « encours », aucune valeur ;
//      U7 poster > retirer > retour : c'est `alerteDuJour` qui choisit (une règle), la Une ne réordonne rien.
//  F · src/paireHistoire/friseFiche.js `friseFiche` — la fiche en frise :
//      F1 le plus récent EN HAUT, dates strictement décroissantes ;
//      F2 à date égale, le plus avancé dans le cycle d'abord (vendue au-dessus de publiée) ;
//      F3 prouvé sans date ⇒ APRÈS les datés, `sue` false, `at` null (jamais une date déduite) ;
//      F4 une date illisible ⇒ « date pas sue », jamais placée ;
//      F5 deux paires sous ce N° ⇒ AUCUNE ligne ;
//      F6 les sources pas lues restent nommées ;
//      F7 la case du Stock complète « rangée » seulement (jamais une ligne créée) ;
//      F8 rien n'est perdu ni ajouté (même nombre d'événements) ;
//      F9 la VRAIE chaîne `ligneDeTemps` → `friseFiche` : 50 paires identiques, chaque frise ne porte que SES annonces.
//  B · les branchements (la Une rendue avant « Ce matin », l'alerte pas redite dans Colis ; la fiche lit la MÊME
//      ligne de temps que « Dans l'ordre », la frise rendue avant « Informations », repliée aux plus récentes).
//
//  `--src <dossier>` : les règles d'un autre arbre (le code d'avant : il doit rougir).
//  `--prouve` : chaque MUTATION (une règle réaffaiblie) doit rendre l'audit ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iS = process.argv.indexOf('--src');
const RACINE = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0;
const dit = (c, nom, det) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${nom}${c || det === undefined ? '' : ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 400)}`); };
const imp = (rel) => import(pathToFileURL(path.join(RACINE, 'src', rel)).href);
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };

const MUTATIONS = [
  ['src/aujourdhui/une.js', "Number.isInteger(n) && n > 0", "true", 'U2 : une alerte sans nombre lu reprise'],
  ['src/aujourdhui/une.js', "if (v.partiel && Number(v.valeur) === 0) return", "if (false) return", 'U4 : « au moins 0 € »'],
  ['src/aujourdhui/une.js', "if (!v || v.valeur == null || !Number.isFinite(Number(v.valeur))) {", "if (!v) {", 'U5 : un vendu pas su écrit 0'],
  ['src/aujourdhui/une.js', "if (!c || c.etat === 'encours'", "if (!c", 'U6 : une lecture prise pour un chiffre'],
  ['src/aujourdhui/une.js', "const v = P === '7j' ? (F ? { valeur: F.vendu", "const v = P === 'X' ? (F ? { valeur: F.vendu", 'U7 : la Une des 7 jours lit la semaine calendaire'],
  ['src/natif/ecrans/Aujourdhui.jsx', "const W7 = courbe && courbe.fenetres ? courbe.fenetres[7] || null : null;", "const W7 = chiffres && chiffres.stats && chiffres.stats.semaine ? { vendu: chiffres.stats.semaine.vendu.valeur, ventes: null } : null;", 'U7 : le téléphone relit la semaine calendaire (un autre nombre que l’ordinateur)'],
  ['src/paireHistoire/friseFiche.js', "(date(b) - date(a)) || (rang(b.quoi) - rang(a.quoi))", "(date(a) - date(b)) || (rang(a.quoi) - rang(b.quoi))", 'F1 : le plus ancien en haut'],
  ['src/paireHistoire/friseFiche.js', "(date(b) - date(a)) || (rang(b.quoi) - rang(a.quoi))", "(date(b) - date(a))", 'F2 : à date égale, l’ordre du cycle perdu'],
  ['src/paireHistoire/friseFiche.js', "...sans.map((e) => ({ ...e, at: null, sue: false }))", "...sans.map((e) => ({ ...e, at: new Date().toISOString(), sue: true }))", 'F3 : une date inventée'],
  ['src/paireHistoire/friseFiche.js', "if (lt.double) return { double: true, lignes: [], pasSu: [] };", "", 'F5 : deux histoires mêlées'],
  ['src/paireHistoire/friseFiche.js', "...(e.quoi === 'rangee' && p ? { place: p } : {})", "...(p ? { place: p } : {})", 'F7 : la case collée partout'],
  ['src/natif/ecrans/Aujourdhui.jsx', "const alerteBlocs = une.sorte === 'vendu' ? alerte : null;", "const alerteBlocs = alerte;", 'B : l’alerte redite dans Colis'],
  ['src/FichePaire.jsx', "const { lt: ltFiche } = useLigneDeTemps(p, extraTemps || {});", "const ltFiche = null;", 'B : la fiche sans la ligne de temps'],
];

function prouver() {
  let rouges = 0;
  for (const [f, a, b, quoi] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'une-frise-mut-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
    try { fs.symlinkSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json')); } catch (_) {}
    const p = path.join(tmp, f);
    const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log(`❌ mutation introuvable (${f}) : ${quoi}`); rouges = -999; continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${quoi} » ⇒ ${rouge ? 'ROUGE' : 'reste vert'}${rouge ? ' (' + r.stdout.split('\n').filter((l) => l.startsWith('❌')).slice(0, 1).join('').slice(0, 160) + ')' : ''}`);
    if (rouge) rouges++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const tous = rouges === MUTATIONS.length;
  console.log(`\n${tous ? '✅ --prouve : les ' + MUTATIONS.length + ' mutations rougissent' : '❌ --prouve : une mutation ne rougit pas'}`);
  process.exit(tous ? 0 : 1);
}
if (PROUVE) prouver();

(async () => {
  let UNE = null, MOD = null, FR = null, LT = null;
  try {
    [UNE, MOD, FR, LT] = await Promise.all(['aujourdhui/une.js', 'aujourdhui/modele.js', 'paireHistoire/friseFiche.js', 'paireHistoire/ligneDeTemps.js'].map(imp));
  } catch (e) { dit(false, 'C0 · les règles de la Une et de la frise existent', e.message); }
  // Sans les règles (l'arbre d'avant), les branchements B se jugent quand même : ils disent ce que l'écran rend.
  if (UNE && FR) regles(UNE, MOD, FR, LT);
  branchements();
  console.log(`\n${ko ? '❌' : '✅'} audit-une-frise : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

function regles(UNE, MOD, FR, LT) {
  const { uneDuJour } = UNE;
  const ch = (vendu, etat = 'lu') => ({ etat, raison: etat === 'passu' ? 'ventes pas lues' : '', stats: etat === 'lu' ? { jour: { vendu } } : null, ouvrirPeriode: () => {} });

  // ════════ U · LA UNE ════════
  const a1 = uneDuJour({ alerte: { id: 'poster', n: 3, quand: 'à poster avant 18:00 aujourd’hui', faire: () => 'ok' }, chiffres: ch({ valeur: 120, partiel: false }) });
  dit(a1.sorte === 'poster' && a1.n === 3 && /18:00/.test(a1.quand) && typeof a1.ouvrir === 'function', 'U1 · trois colis pressés passent devant 120 € vendus, avec LEUR nombre et leur heure', a1);
  for (const n of [undefined, 0, NaN, 2.5, -1, '3x']) {
    const u = uneDuJour({ alerte: { id: 'poster', n, txt: '…' }, chiffres: ch({ valeur: 58, partiel: false }) });
    dit(u.sorte === 'vendu' && u.valeur === 58, `U2 · une alerte au nombre ${String(n)} n'est pas reprise : la Une montre le vendu`, u);
  }
  const auj = Date.now();
  const est = MOD.alerteDuJour({ aPoster: [{ at: auj, limite: 'estimee', daysLeft: 0 }, { at: auj, limite: 'estimee', retard: true }] });
  const uEst = uneDuJour({ alerte: est, chiffres: ch({ valeur: 40, partiel: false }) });
  dit(est === null && uEst.sorte === 'vendu', 'U3 · une limite ESTIMÉE ne presse jamais (la vraie `alerteDuJour`) : la Une montre le vendu', { est, uEst });
  const lu = MOD.alerteDuJour({ aPoster: [{ at: auj, limite: 'email', daysLeft: 0 }, { at: auj + 1, limite: 'email', daysLeft: 0 }, { at: auj, limite: 'email', daysLeft: 4 }] });
  const uLu = uneDuJour({ alerte: lu ? { id: lu.id, n: lu.n, quand: 'aujourd’hui' } : null, chiffres: ch({ valeur: 40, partiel: false }) });
  dit(uLu.sorte === 'poster' && uLu.n === 2, 'U3 · deux limites LUES aujourd’hui (la troisième dans 4 j) : la Une dit 2', uLu);
  // (14 déc., audit visuel #8) `periode: '7j'` : la Une lit les 7 DERNIERS JOURS dans `fenetre` (= `courbe.fenetres[7]`, la source du
  // « 7 j » de l'ordinateur et de la courbe), jamais la semaine calendaire ni le jour (567 € au téléphone, 979 € à l'ordinateur : refusé).
  const ch7 = { etat: 'lu', stats: { jour: { vendu: { valeur: 40, partiel: false } }, semaine: { vendu: { valeur: 567, partiel: false }, ventes: { valeur: 13 } } }, ouvrirPeriode: (x) => x };
  const uS = uneDuJour({ periode: '7j', fenetre: { vendu: 979, partiel: false, ventes: 30, ecart: 93 }, chiffres: ch7 });
  dit(uS.sorte === 'vendu' && uS.valeur === 979 && uS.periode === '7j' && uS.ventes === 30 && uS.ouvrir && uS.ouvrir() === 'semaine', 'U7 · la Une des 7 derniers jours dit 979 € · 30 ventes (la fenêtre du « 7 j »), pas les 567 € de la semaine calendaire', uS);
  const uS0 = uneDuJour({ periode: '7j', fenetre: null, chiffres: ch7 });
  dit(uS0.etat === 'passu' && uS0.valeur === null, 'U7 · fenêtre des 7 jours absente ⇒ « — » (jamais la semaine calendaire à la place)', uS0);
  const p1 = uneDuJour({ chiffres: ch({ valeur: 85, partiel: true }) });
  dit(p1.etat === 'lu' && p1.valeur === 85 && p1.partiel === true, 'U4 · un vendu partiel est « au moins 85 € »', p1);
  const p0 = uneDuJour({ chiffres: ch({ valeur: 0, partiel: true, note: 'prix pas lus' }) });
  dit(p0.etat === 'passu' && p0.valeur === null, 'U4 · un partiel à 0 est « pas su » (jamais « au moins 0 € »)', p0);
  const ps = [uneDuJour({ chiffres: ch({ valeur: null, partiel: false, note: 'pas lu' }) }), uneDuJour({ chiffres: ch(null, 'passu') }), uneDuJour({ chiffres: { etat: 'lu', stats: null } })];
  dit(ps.every((u) => u.etat === 'passu' && u.valeur === null), 'U5 · un vendu pas su est « — » (null), jamais 0 — trois formes', ps);
  const z = uneDuJour({ chiffres: ch({ valeur: 0, partiel: false }) });
  dit(z.etat === 'lu' && z.valeur === 0, 'U5 · 0 € LU reste 0 (un vrai zéro)', z);
  const e1 = [uneDuJour({ chiffres: { etat: 'encours' } }), uneDuJour({ chiffres: null, lecture: true }), uneDuJour({})];
  dit(e1.every((u) => u.etat === 'encours' && u.valeur === null), 'U6 · en lecture : « encours », aucune valeur', e1);
  const ret = MOD.alerteDuJour({ aPoster: [], urgentsRetrait: 2, retours: [{ limiteJour: 'x' }], joursAvant: () => 0 });
  const uR = uneDuJour({ alerte: ret ? { id: ret.id, n: ret.n } : null, chiffres: ch({ valeur: 10 }) });
  const ret2 = MOD.alerteDuJour({ aPoster: [], urgentsRetrait: null, retours: [{ limiteJour: 'x' }], joursAvant: () => 1 });
  const uR2 = uneDuJour({ alerte: ret2 ? { id: ret2.id, n: ret2.n } : null, chiffres: ch({ valeur: 10 }) });
  dit(uR.sorte === 'retirer' && uR.n === 2 && uR2.sorte === 'retour' && uR2.n === 1, 'U7 · retirer avant retour, c’est `alerteDuJour` qui choisit ; la Une reprend SON nombre', { uR, uR2 });

  // ════════ F · LA FRISE ════════
  const { friseFiche } = FR;
  const iso = (j, h = 10) => new Date(Date.UTC(2026, 9, j, h)).toISOString();
  const LTX = { evenements: [
    { quoi: 'achetee', at: iso(1), montant: 40, preuve: 'achat n° 555' },
    { quoi: 'rangee', at: iso(3), preuve: 'rangement' },
    { quoi: 'publiee', at: iso(4), site: 'Vinted', id: '901' },
    { quoi: 'baisse', at: iso(9), site: 'Vinted', avant: 90, montant: 80, id: '901' },
    { quoi: 'publiee', at: iso(12), site: 'Vinted', id: '902' },
    { quoi: 'vendue', at: iso(12), site: 'Vinted', montant: 85, id: '777' },
    { quoi: 'versement', at: iso(20), preuve: 'transaction 777' },
    { quoi: 'livree', at: 'pas une date', preuve: 'transaction 777' },
  ], sansDate: [{ quoi: 'partie', at: null, preuve: 'transaction 777' }, { quoi: 'relais', at: null, preuve: 'transaction 777' }], pasSu: ['studio', 'recue'] };
  const f = friseFiche(LTX, { place: 'Étagère B · case 3' });
  const L = f ? f.lignes : [];
  const datees = L.filter((x) => x.sue);
  const t = datees.map((x) => Date.parse(x.at));
  dit(t.length === 7 && t.every((v, i) => i === 0 || v <= t[i - 1]) && L[0].quoi === 'versement', 'F1 · le plus récent en haut (versement), dates décroissantes', L.map((x) => x.quoi));
  const iV = L.findIndex((x) => x.quoi === 'vendue'), iP = L.findIndex((x) => x.quoi === 'publiee' && x.id === '902');
  dit(iV >= 0 && iP > iV, 'F2 · à date égale, « vendue » au-dessus de « publiée »', L.map((x) => x.quoi));
  const premiereSans = L.findIndex((x) => !x.sue);
  dit(premiereSans === datees.length && L.slice(premiereSans).every((x) => x.sue === false && x.at === null), 'F3 · prouvé sans date : après les datés, `at` null, jamais une date', L.slice(premiereSans));
  dit(L.some((x) => x.quoi === 'livree' && x.sue === false && x.at === null), 'F4 · « livrée » à la date illisible : « date pas sue »', L.find((x) => x.quoi === 'livree'));
  const fd = friseFiche({ double: true, evenements: [{ quoi: 'vendue', at: iso(2) }], sansDate: [], pasSu: [] });
  dit(fd && fd.double === true && fd.lignes.length === 0, 'F5 · deux paires sous ce N° : aucune ligne', fd);
  dit(f && f.pasSu.join() === 'studio,recue', 'F6 · les sources pas lues restent nommées', f && f.pasSu);
  dit(L.filter((x) => x.place).length === 1 && L.find((x) => x.place).quoi === 'rangee', 'F7 · la case complète « rangée » seulement', L.filter((x) => x.place));
  const sansRangee = friseFiche({ evenements: [{ quoi: 'vendue', at: iso(2) }], sansDate: [], pasSu: [] }, { place: 'A1' });
  dit(sansRangee.lignes.length === 1 && !sansRangee.lignes[0].place, 'F7 · sans événement « rangée », la case ne crée aucune ligne', sansRangee.lignes);
  dit(L.length === LTX.evenements.length + LTX.sansDate.length, 'F8 · rien de perdu ni d’ajouté', L.length);
  dit(friseFiche(null) === null && friseFiche(undefined) === null, 'F8 · rien lu ⇒ null (jamais une frise vide qui dirait « rien »)');

  // F9 · la VRAIE ligne de temps, 50 paires IDENTIQUES (même titre, même prix) : chaque frise ne porte que SES annonces.
  const N = 50; let melange = [];
  for (let k = 1; k <= N; k++) {
    const id = String(9100000 + k), tx = String(7100000 + k);
    const h = { num: String(k), titre: 'Nike Dunk Low Panda 42', double: false, resume: { achat: 4000 }, etapes: [
      { cle: 'achat', etat: 'fait', evenements: [{ at: iso(1), preuve: 'prix saisi' }] },
      { cle: 'annonces', etat: 'fait', evenements: [{ cle: 'en-ligne', at: iso(2 + (k % 5)), preuve: `annonce ${id}` }] },
      { cle: 'vente', etat: k % 2 ? 'fait' : 'absent', evenements: k % 2 ? [{ cle: 'vinted', at: iso(20), texte: 'Vinted · 85 € · boutique', preuve: `transaction ${tx}`, tx }] : [] },
    ] };
    // Le journal des gestes de TOUTES les paires (mêmes titres) : seules les lignes de SON annonce doivent entrer.
    const gestes = Array.from({ length: N }, (_, j) => ({ t: Date.parse(iso(10)) + j * 60000, s: 'baisse_prix', a: String(9100000 + j + 1), de: 90, vers: 80 }));
    const lt = LT.ligneDeTemps(h, { ids: [id], txs: [tx], gestes });
    const fr = friseFiche(lt);
    const ids = new Set(fr.lignes.map((x) => x.id).filter(Boolean));
    const autres = fr.lignes.filter((x) => x.id && x.id !== id && x.id !== tx);
    if (autres.length || fr.lignes.filter((x) => x.quoi === 'baisse').length !== 1 || (k % 2 && !fr.lignes.some((x) => x.quoi === 'vendue' && x.id === tx)) || !ids.has(id)) melange.push({ k, ids: [...ids], autres: autres.length });
  }
  dit(melange.length === 0, `F9 · ${N} paires identiques : chaque frise ne porte que SON annonce, SA baisse, SA vente`, melange.slice(0, 3));
}

function branchements() {

  // ════════ B · LES BRANCHEMENTS (le code, commentaires retirés) ════════
  const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  const AJ = sansCom(lire('src/natif/ecrans/Aujourdhui.jsx'));
  const iUne = AJ.indexOf('<Une une={une}'), iCM = AJ.indexOf('<CeMatin ceMatin=');
  dit(/uneDuJour\(\{ alerte, chiffres, lecture: !pret, periode: '7j', fenetre: courbe && courbe\.fenetres \? courbe\.fenetres\[7\] : null \}\)/.test(AJ) && iUne > 0 && iCM > iUne, 'B · Aujourd’hui calcule la Une par LA règle (les 7 derniers jours, `courbe.fenetres[7]`) et la rend avant « Ce matin »');
  // (14 déc., audit visuel #8, 2e passe) LE MÊME NOMBRE au téléphone et à l'ordinateur pour la même base : le grand chiffre du téléphone,
  // le « 7 j » de l'ordinateur (`Pilotage`, `courbe.fenetres[f]`) et la Une lisent TOUS `courbe.fenetres[7]`, sous le MÊME libellé.
  const iTel = AJ.indexOf('<GrandChiffre libelle=');
  const corpsTel = iTel > 0 ? AJ.slice(Math.max(0, iTel - 2500), iTel + 600) : '';
  dit(/const W7 = courbe && courbe\.fenetres \? courbe\.fenetres\[7\] \|\| null : null;/.test(corpsTel) && /const V = W7 && W7\.vendu != null/.test(corpsTel) && !/chiffres\.stats\.semaine/.test(corpsTel)
    && /const W = courbe\.fenetres \? courbe\.fenetres\[f\] : null;/.test(AJ) && /f === 7 \? tr\('v4\.vendu\.7j'\)/.test(AJ) && /<GrandChiffre libelle=\{V && V\.partiel \? tr\('v4\.vendu\.7jMoins'\) : tr\('v4\.vendu\.7j'\)\}/.test(AJ),
    'U7 · téléphone et ordinateur : le même montant (`courbe.fenetres[7]`) sous le même libellé « Vendu · 7 derniers jours »');
  dit(/const alerteBlocs = une\.sorte === 'vendu' \? alerte : null;/.test(AJ) && !/alerteEnv \? alerte\.txt/.test(AJ) && !/retour: !!alerte &&/.test(AJ), 'B · quand la Une porte l’alerte, Colis et « Retour » ne la redisent pas (le même nombre une fois)');
  const CO = sansCom(lire('src/ecrans/Comptabilite.jsx'));
  dit(/id: 'poster', n: A\.n, quand:/.test(CO) && /id: 'retirer', n: A\.n/.test(CO) && /id: 'retour', n: A\.n/.test(CO), 'B · l’alerte de l’écran porte LE nombre d’`alerteDuJour` (jamais recompté)');
  const FP = sansCom(lire('src/FichePaire.jsx'));
  dit(/useLigneDeTemps\(p, extraTemps \|\| \{\}\)/.test(FP) && /friseFiche\(ltFiche,/.test(FP) && !/A\.histoire\.map/.test(FP), 'B · la fiche lit la MÊME ligne de temps que « Dans l’ordre » (une règle), plus le résumé d’avant');
  const FI = sansCom(lire('src/natif/ecrans/Fiche.jsx'));
  const iFrise = FI.indexOf('data-fd-frise="recent-en-haut"'), iInfos = FI.indexOf('aria-label={T.infos}');
  dit(iFrise > 0 && iInfos > iFrise && /tous\.slice\(0, HISTOIRE_REPLIEE\)/.test(FI) && /T\.datePasSue/.test(FI), 'B · la frise est rendue avant « Informations », repliée aux PLUS RÉCENTES, « date pas sue » écrit');
  const LTJ = sansCom(lire('src/paireHistoire/LigneDeTemps.jsx'));
  dit(/export function useLigneDeTemps/.test(LTJ) && /const \{ lt, studio \} = useLigneDeTemps\(h, extra\)/.test(LTJ), 'B · « Dans l’ordre » et la frise partagent la même lecture (`useLigneDeTemps`)');
}
