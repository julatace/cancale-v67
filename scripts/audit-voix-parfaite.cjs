// Audit : LA RECHERCHE À LA VOIX, « parfaite, sans friction » (1er déc. 2026, Julien).
// EXÉCUTE src/rechercheVocale.js, src/dicteeNavigateur.js (FAUSSE reconnaissance, pilotée
// ici : la vraie est celle du navigateur) et src/recherchePhrase.js, puis lit le branchement :
//   · les CINQ langues : « number one hundred twenty-four », « número ciento veinticuatro »,
//     « numero centoventiquattro », « Nummer hundertvierundzwanzig » ⇒ 124 ; le lexique de la
//     langue de l'app seulement (« tres » n'est un nombre qu'en espagnol) ;
//   · un N° dit chiffre par chiffre (« un deux quatre ») ⇒ 124, jamais 7 ;
//   · « Hey, cherche le numéro 124 s'il te plaît » ⇒ 124 ; « N. 124 », « Nr. 124 » ⇒ 124 ;
//   · « vente Nike d'hier » ⇒ la phrase comprend « hier » (plus un mot « d'hier » cherché) ;
//   · l'écoute S'ARRÊTE SEULE au silence (ce qui est entendu est cherché), rien entendu ⇒ dit,
//     jamais plus de 20 s ; la tranche finale arrête la reconnaissance ;
//   · « service-not-allowed » (iPhone, app de l'écran d'accueil) a SA phrase ; une langue non
//     reconnue a la sienne ; la reconnaissance écoute dans la langue de l'app ;
//   · l'onde et « Je t'écoute… » pendant l'écoute, les phrases par tr() (5 langues), le
//     français des phrases = celui du moteur ; aucun son enregistré ni envoyé par VRM.
// `--prouve` : chaque règle réaffaiblie doit faire passer l'audit au rouge.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const { sourceApp } = require('./_source-app.cjs');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const F = { vocale: 'src/rechercheVocale.js', moteur: 'src/dicteeNavigateur.js', phrase: 'src/recherchePhrase.js', ligne: 'src/composants/voix.jsx', champ: 'src/composants/ChampRecherche.jsx', natif: 'src/natif/Page.jsx' };

// Un module chargé depuis une COPIE posée à côté de l'original (ses imports relatifs marchent).
async function charger(src, f) {
  const p = path.join(R, path.dirname(f), `.audit-voix-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(p, src);
  try { return await import(p); } finally { try { fs.unlinkSync(p); } catch (_) {} }
}

const CAS = [
  // [dite, langue, requête attendue, un N° ?]
  ['numéro 124', 'fr', '124', true], ['N 124', 'fr', '124', true], ['N. 124', 'fr', '124', true], ['No. 124', 'fr', '124', true],
  ['Hey, cherche le numéro 124 s’il te plaît.', 'fr', '124', true], ['numéro 12 s\'il te plaît', 'fr', '12', true], ['ouvre la fiche B125', 'fr', 'B125', true],
  ['un deux quatre', 'fr', '124', true], ['B un deux cinq', 'fr', 'B125', true], ['vingt quatre', 'fr', '24', true], ['quatre-vingt-dix-sept', 'fr', '97', true],
  ['Samba quarante-deux', 'fr', 'Samba 42', false], ['Samba 42', 'fr', 'Samba 42', false], ['vente Nike d\'hier', 'fr', 'vente Nike d\'hier', false],
  ['Trouve-moi les Samba quarante-deux', 'fr', 'les Samba 42', false], ['merci', 'fr', 'merci', false], ['tres', 'fr', 'tres', false], ['deux nike', 'fr', 'deux nike', false],
  ['number 124', 'en', '124', true], ['number one hundred twenty-four', 'en', '124', true], ['one hundred and twenty four', 'en', '124', true],
  ['B one two five', 'en', 'B125', true], ['bee 125', 'en', 'B125', true], ['Samba size forty two', 'en', 'Samba size 42', false], ['search for Nike Dunk please', 'en', 'Nike Dunk', false],
  ['número ciento veinticuatro', 'es', '124', true], ['doscientos treinta', 'es', '230', true], ['veintidós', 'es', '22', true], ['busca el número 124 por favor', 'es', '124', true],
  ['Samba cuarenta y dos', 'es', 'Samba 42', false],
  ['numero centoventiquattro', 'it', '124', true], ['duecentotrenta', 'it', '230', true], ['ventuno', 'it', '21', true], ['bi centoventicinque', 'it', 'B125', true], ['Samba quarantadue', 'it', 'Samba 42', false],
  ['Nummer hundertvierundzwanzig', 'de', '124', true], ['einhundertvierundzwanzig', 'de', '124', true], ['zweihundertdreißig', 'de', '230', true], ['Nr. 124', 'de', '124', true],
  ['zeig mir Nummer 7 bitte', 'de', '7', true], ['Samba Größe zweiundvierzig', 'de', 'Samba Größe 42', false], ['Jordan vier', 'de', 'Jordan vier', false],
];

function installerFausse() {
  const vues = [];
  class FausseSR {
    constructor() { this.demarree = false; this.arretee = 0; vues.push(this); }
    start() { this.demarree = true; }
    stop() { this.arretee++; setTimeout(() => this.onend && this.onend(), 0); }
    abort() { this.arretee++; this.onend && this.onend(); }
    dire(tranches) { this.onresult && this.onresult({ results: tranches.map(([t, fin]) => Object.assign([{ transcript: t }], { isFinal: fin })) }); }
    erreur(code) { this.onerror && this.onerror({ error: code }); this.onend && this.onend(); }
  }
  global.window = { webkitSpeechRecognition: FausseSR };
  return vues;
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/(^|[^:'"`\\])\/\/.*$/, '$1')).join('\n');

async function audit(src, bavard) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (bavard) console.log((c ? '✅ ' : '❌ ') + m + (!c && d != null && d !== '' ? ' — ' + d : '')); };
  let V, M, P;
  try { delete global.window; V = await charger(src.vocale, F.vocale); M = await charger(src.moteur, F.moteur); P = await charger(src.phrase, F.phrase); }
  catch (e) { dit(false, 'les modules se chargent', e.message); return ko || 1; }

  // ── 1. Ce qui est dit ⇒ la requête (5 langues) ──────────────────────────────
  for (const [dite, langue, att, num] of CAS) {
    let r; try { r = V.requeteDeLaVoix(dite, { langue }); } catch (e) { r = { requete: 'ERREUR ' + e.message, numero: null }; }
    dit(r.requete === att && r.numero === num, `[${langue}] « ${dite} » ⇒ « ${att} »${num ? ' (un N°)' : ''}`, `${r.requete} · ${r.numero}`);
  }
  // La langue par défaut est celle de l'app (posée dans VOIX_LANGUE).
  if (V.VOIX_LANGUE) { V.VOIX_LANGUE.l = 'de'; const r = V.requeteDeLaVoix('Nummer hundertvierundzwanzig'); V.VOIX_LANGUE.l = 'fr'; dit(r.requete === '124', 'sans langue dite : celle de l’app (VOIX_LANGUE), ici l’allemand', r.requete); }
  else dit(false, 'la langue de l’app est le défaut (`VOIX_LANGUE`)');

  // ── 2. La phrase : « d'hier » est un jour ───────────────────────────────────
  const a = P.analyserPhrase('vente Nike d\'hier', { maintenant: Date.parse('2026-12-01T12:00:00Z') });
  const jour = a.filtres.find((f) => f.k === 'jour'), mots = a.filtres.find((f) => f.k === 'mots');
  dit(jour && jour.rel === 'hier' && !mots && a.filtres.some((f) => f.k === 'quoi' && f.v === 'vente') && a.filtres.some((f) => f.k === 'marque' && f.v === 'Nike'),
    '« vente Nike d’hier » ⇒ ventes · Nike · hier (aucun mot « d’hier » cherché dans les titres)', JSON.stringify(a.filtres.map((f) => [f.k, f.v || f.rel])));
  const b = P.analyserPhrase('ventes d’aujourd’hui', {});
  dit(b.filtres.some((f) => f.k === 'jour' && f.rel === 'aujourdhui') && !b.filtres.some((f) => f.k === 'mots'), '« ventes d’aujourd’hui » ⇒ le jour, aucun mot cherché', JSON.stringify(b.filtres.map((f) => [f.k, f.v || f.rel])));

  // ── 3. Le moteur : arrêt au silence, erreurs, langue ────────────────────────
  const vues = installerFausse();
  const D = { silence: 120, attente: 250, max: 4000 };   // (marges larges : la machine des bancs est souvent chargée)
  M.VOIX.refus = false; M.VOIX.raison = null;
  { const fin = [], err = []; M.ecouter({ canal: 's1', delais: { silence: 300, attente: 5000, max: 8000 }, onFinal: (t) => fin.push(t), onErreur: (c) => err.push(c) }); const r = vues[vues.length - 1];
    r.dire([['samba quarante', false]]); await pause(120); r.dire([['samba quarante-deux', false]]); await pause(100);
    dit(r.arretee === 0, 'tant qu’il parle (un mot nouveau avant le délai), l’écoute continue', String(r.arretee));
    await pause(700);
    dit(r.arretee >= 1 && fin.length === 1 && fin[0] === 'samba quarante-deux' && !err.length, 'SILENCE après avoir parlé ⇒ l’écoute s’arrête seule et ce qui est entendu est cherché', JSON.stringify({ a: r.arretee, fin, err })); }
  { const fin = [], err = []; M.ecouter({ canal: 's2', delais: D, onFinal: (t) => fin.push(t), onErreur: (c) => err.push(c) }); const r = vues[vues.length - 1];
    await pause(700);
    dit(r.arretee >= 1 && !fin.length && err[0] === 'aucun-son' && M.etatVoix('s2').erreur === 'aucun-son' && M.etatVoix('s2').ecoute === false, 'rien entendu ⇒ l’écoute s’arrête seule et le dit (« Je n’ai rien entendu »)', JSON.stringify({ a: r.arretee, fin, err, e: M.etatVoix('s2') })); }
  { M.ecouter({ canal: 's3', delais: { silence: 5000, attente: 5000, max: 150 } }); const r = vues[vues.length - 1];
    r.dire([['nike', false]]); await pause(600);
    dit(r.arretee >= 1, 'jamais plus que la durée maximale d’écoute', String(r.arretee)); }
  { const fin = []; M.ecouter({ canal: 's4', delais: D, onFinal: (t) => fin.push(t) }); const r = vues[vues.length - 1];
    r.dire([['numéro cent', false]]); r.dire([['numéro cent vingt-quatre', true]]);
    dit(r.arretee >= 1 && fin.length === 1, 'la tranche finale arrête la reconnaissance (Safari n’arrête pas toujours seul)', JSON.stringify({ a: r.arretee, fin })); await pause(10); }
  { M.ecouter({ canal: 's5', delais: D }); const r = vues[vues.length - 1];
    r.onspeechstart && r.onspeechstart();
    const p1 = M.etatVoix('s5').parle; r.onspeechend && r.onspeechend(); const p2 = M.etatVoix('s5').parle;
    dit(p1 === true && p2 === false, 'l’état dit quand le navigateur entend une voix (`parle`, l’onde s’anime)', JSON.stringify([p1, p2])); r.erreur('aborted'); }
  { const err = []; M.ecouter({ canal: 's6', delais: D, onErreur: (c) => err.push(c) }); vues[vues.length - 1].erreur('language-not-supported');
    dit(err[0] === 'langue' && /langue/.test(M.PHRASES_VOIX.langue || ''), 'une langue que le navigateur ne reconnaît pas ⇒ SA phrase', err.join()); }
  { M.VOIX.lang = 'en-GB'; M.ecouter({ canal: 's7', delais: D }); const r = vues[vues.length - 1]; M.VOIX.lang = 'fr-FR';
    dit(r.lang === 'en-GB', 'la reconnaissance écoute dans la langue de l’app (VOIX.lang)', String(r.lang)); r.erreur('aborted'); }
  { const err = []; M.ecouter({ canal: 's8', delais: D, onErreur: (c) => err.push(c) }); vues[vues.length - 1].erreur('service-not-allowed');
    dit(err[0] === 'service' && M.VOIX.refus === true && M.VOIX.raison === 'service' && /écran d’accueil/.test(M.PHRASES_VOIX.service || '') && M.ecouter({ canal: 's9' }) === false,
      'iPhone, reconnaissance interdite (« service-not-allowed ») ⇒ SA phrase (écran d’accueil, réglages), plus de micro', JSON.stringify({ err, v: M.VOIX })); }
  await pause(20);
  delete global.window;

  // ── 4. Le branchement ───────────────────────────────────────────────────────
  const ligne = sans(src.ligne), champ = sans(src.champ), app = sans(src.app);
  dit(/if \(e\.ecoute\) \{[\s\S]{0,400}?<OndeVoix parle=/.test(ligne) && /data-voix-jecoute=""\>\{tr\('voix\.ecoute'\)\}/.test(ligne), 'la loupe qui écoute : l’ONDE et « Je t’écoute… » (tr)');
  dit(/className="vrm-voix-onde" data-voix-onde=\{parle \? 'parle' : 'attend'\}/.test(ligne) && /\.vrm-voix-onde > i \{[^}]*animation: vrm-voix-onde/.test(src.css) && /@media \(prefers-reduced-motion: reduce\) \{ \.vrm-voix-onde > i \{ animation: none;/.test(src.css), 'l’onde : plus ample quand une voix est entendue, fixe si le mouvement est réduit');
  dit(/\{ecoute \? <OndeVoix/.test(champ) && /\{phraseVoix\(phrase\)\}/.test(champ) && /alignerLangueVoix\(\);\s*ecouter\(\{ canal,/.test(champ), 'chaque champ de liste : l’onde à la place de la loupe, l’erreur traduite, la langue de l’app');
  dit(/toast\(phraseVoix\(code\)\)/.test(app) && /alignerLangueVoix\(\);\s*ecouter\(\{ canal, onDirect/.test(app) && /const dicterLoupe = \(\) => alignerLangueVoix\(\) \|\| ecouter\(/.test(app), 'le micro de la loupe (et l’appui long) : langue de l’app, erreur traduite');
  dit(/VOIX\.lang = localeCourante\(\)[^;]*; VOIX_LANGUE\.l = langueCourante\(\)/.test(ligne) && /abonnerLangue\(alignerLangueVoix\)/.test(ligne), 'la langue de l’app suit Paramètres → Langue (reconnaissance ET lecture des nombres)');
  const natif = sans(src.natif);
  dit(/const avecMicro = micro && !onOuvrir && !!onChange && voixDisponible\(\) && !VOIX\.refus;/.test(natif) && /\{avecMicro \? \(\s*<button[^>]*data-n-recherche-micro=""[^>]*onClick=\{dicter\}/.test(natif)
    && /onFinal: \(t\) => \{ envoyer\(requeteDeLaVoix\(t\)\.requete\); \}/.test(natif) && /\{ev\.ecoute \? <span className="n-recherche-loupe"><OndeVoix/.test(natif) && /\{phraseVoix\(phrase\)\}/.test(natif),
    'les champs NATIFS (Annonces, Ventes, tableau — ceux qu’il voit) ont le micro : seulement si la voix existe, N° lu, onde, erreur dite');
  dit(/micro = true \}\) \{/.test(natif) && (src.app + src.natifEcrans).split('<ChampRecherche').length > 1, 'le micro natif est là par défaut (aucun écran à oublier)');
  dit(/\{ordi && gsOpen \? <div className="vrm-recherche vrm-recherche-volets"[^\n]*?\{champRecherche\(false\)\}\{micLoupe\}/.test(app), 'à l’ordinateur, la recherche RENDUE (⌘K, « / ») a le micro');
  const cles = ['voix.ecoute', 'voix.ecouteAide', 'voix.entends', 'voix.aide', 'voix.aideMobile', 'voix.pourquoiTitre', 'voix.pourquoi', 'voix.erreur.refus', 'voix.erreur.service', 'voix.erreur.langue', 'voix.erreur.aucunSon', 'voix.erreur.reseau', 'voix.erreur.materiel', 'voix.erreur.autre'];
  const manque = [];
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const d = src.dicos[l] || {}; for (const k of cles) if (!d[k]) manque.push(l + ':' + k); }
  dit(!manque.length, 'chaque texte de la voix existe dans les 5 langues', manque.join(', '));
  const fr = src.dicos.fr || {};
  const paires = [['refus', 'refus'], ['service', 'service'], ['langue', 'langue'], ['aucun-son', 'aucunSon'], ['reseau', 'reseau'], ['materiel', 'materiel'], ['autre', 'autre']];
  dit(paires.every(([c, k]) => M.PHRASES_VOIX[c] === fr['voix.erreur.' + k]) && M.POURQUOI_VOIX === fr['voix.pourquoi'], 'le français affiché = les phrases du moteur (une seule source)');
  const tout = [src.vocale, src.moteur, src.ligne, src.champ].join('\n');
  dit(!/MediaRecorder|getUserMedia|AudioContext|fetch\(|XMLHttpRequest|sendBeacon/.test(sans(tout)), 'aucun son enregistré ni envoyé par VRM (ni micro ouvert à part, ni appel réseau)');
  return ko;
}

async function sources() {
  const s = {}; for (const [k, f] of Object.entries(F)) s[k] = lire(f);
  s.css = lire('src/styles-recherche.css');   // (l'onde vit dans la feuille de la recherche, chargée avec l'app : un .css importé par voix.jsx cassait les audits qui empaquettent les composants)
  s.app = sourceApp(R);
  s.natifEcrans = ['src/natif/ecrans/Annonces.jsx', 'src/natif/ecrans/Ventes.jsx', 'src/natif/TableauTravail.jsx'].map((f) => fs.existsSync(path.join(R, f)) ? lire(f) : '').join('\n');
  s.dicos = {};
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const p = path.join(R, 'src/i18n/langues', l, 'rechercheVoix.js'); if (fs.existsSync(p)) { try { s.dicos[l] = (await import(p)).default; } catch (_) {} } }
  return s;
}

const MUTATIONS = {
  sans_anglais: ['vocale', '  en: { u: {', '  en_: { u: {'],
  allemand_non_colle: ['vocale', "cent: ['hundert'], mille: ['tausend'], et: ['und'], colle: true", "cent: ['hundert'], mille: ['tausend'], et: ['und'], colle: false"],
  chiffres_additionnes: ['vocale', "  if (chiffreParChiffre(mots, (m) => UNITES[m])) return Number(mots.map((m) => UNITES[m]).join(''));\n", ''],
  politesse_debut: ['vocale', 'const d = DEBUT_POLI.exec(n);', 'const d = null;'],
  politesse_fin: ['vocale', 'const f = FIN_POLI.exec(n.slice(de));', 'const f = null;'],
  appel_francais_seul: ['vocale', '|fiche|number|the|item|pair|box|', '|fiche|'],
  point_garde: ['vocale', ".replace(/[.,]/g, ' ')", ''],
  langue_ignoree: ['vocale', "LANGUE = LEXIQUES[langue] ? langue : 'fr';", "LANGUE = 'fr';"],
  pas_de_silence: ['moteur', ' else reArmer(D.silence);', ';'],
  muet_tait: ['moteur', 'const muet = !fini && !dernier && parSilence;', 'const muet = false;'],
  sans_max: ['moteur', 'tMax = minuter(D.max, arretSilence);', ''],
  service_refus: ['moteur', "if (c === 'service-not-allowed') return 'service';", "if (c === 'service-not-allowed') return 'refus';"],
  langue_fixe: ['moteur', "lang = VOIX.lang || 'fr-FR', delais", "lang = 'fr-FR', delais"],
  sans_parle: ['moteur', "rec.onspeechstart = () => { if (ACTIVES.get(canal) === rec) poser(canal, { parle: true }); };", ''],
  final_sans_stop: ['moteur', 'if (r.fini) { finir(r.texte); lacher(); try { rec.stop(); } catch (_) {} }', 'if (r.fini) { finir(r.texte); lacher(); }'],
  elision_mot: ['phrase', "mot(`(?:d')?${reAvant}", 'mot(`${reAvant}'],
  sans_onde: ['ligne', '<OndeVoix parle={e.parle || !!e.direct}/>', ''],
  natif_sans_micro: ['natif', "const avecMicro = micro && !onOuvrir && !!onChange && voixDisponible() && !VOIX.refus;", 'const avecMicro = false;'],
  natif_brut: ['natif', 'envoyer(requeteDeLaVoix(t).requete);', 'envoyer(t);'],
  ordi_sans_micro: ['app', '{champRecherche(false)}{micLoupe}<BoutonScanRecherche/>', '{champRecherche(false)}<BoutonScanRecherche/>'],
  champ_brut_fr: ['champ', '{phraseVoix(phrase)}', "{'Erreur'}"],
};

(async () => {
  const src = await sources();
  if (process.argv.includes('--prouve')) {
    let rate = 0;
    for (const [nom, [cle, de, vers]] of Object.entries(MUTATIONS)) {
      if (!src[cle].includes(de)) { console.log(`❌ mutation ${nom} : ancre introuvable`); rate++; continue; }
      const ko = await audit({ ...src, [cle]: src[cle].replace(de, vers) }, false);
      console.log(`${ko ? '✅' : '❌'} mutation ${nom} : ${ko ? ko + ' rouge(s)' : 'AUCUN rouge'}`);
      if (!ko) rate++;
    }
    console.log(rate ? `\n❌ ${rate} mutation(s) non détectée(s)` : `\n✅ toutes les mutations (${Object.keys(MUTATIONS).length}) sont rouges`);
    process.exit(rate ? 1 : 0);
  }
  const ko = await audit(src, true);
  console.log(ko ? `\n❌ audit-voix-parfaite : ${ko} rouge(s)` : '\n✅ audit-voix-parfaite : tout vert');
  process.exit(ko ? 1 : 0);
})();
