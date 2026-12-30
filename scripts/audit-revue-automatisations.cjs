#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-revue-automatisations — la revue de l'écran Automatisations (29 déc. 2026), ce que les autres audits ne
//  tiennent pas. Chaque contrôle est ROUGE sur le code d'avant (prouvé par `--mutation` : la règle réaffaiblie ⇒ rouge).
//   R1 « État des actions » (EtatActions, src/App.jsx) : ses textes passent par tr() (5 langues), « Mettre à jour »
//      se montre aussi au téléphone, la rangée eBay mène aux comptes eBay (n° 2, 13, 14, 22).
//   R2 Statistiques : « N sur M automatisations » = `automatismesAllumes` (la règle du Menu et de l'écran) et ouvre
//      l'écran Automatismes de VRM (n° 11, 12).
//   R3 L'onglet d'un site hors Vinted : « Réglages » ouvre les réglages DE CE SITE (n° 15).
//   R4 « Protéger mes prix » : « Articles sans prix mini » ouvre la saisie en série, partout où il est monté (n° 16).
//   R5 Réglages d'un automatisme : au-delà de 3 comptes, des rangées (pas un segmenté coupé) (n° 17) ; pas lu ⇒ une
//      phrase dédiée (n° 43) ; les variables sont des `Bouton` (n° 35).
//   R6 Réponses : le ton appris n'est refait que si TOUS les comptes ont été lus et n'est jamais effacé (n° 27) ;
//      exemples et questions par tr() (n° 24) ; chaque refus dit SA raison (n° 25) ; nombres par `nombre` (n° 40) ;
//      pluriels par la langue (n° 38, 39).
//   R7 `apiAvecRepli` EXÉCUTÉ : un abandon de l'appelant ne part jamais à l'IA en ligne (n° 29).
//   R10 suivi : état inconnu = « pas su » (n° 31) ; R11 eBay sans compte (n° 32) ; R12 journal pas lu sans version (n° 42).
//   R8 un arrêt dit le geste qui le relance (n° 26) ; R9 la phrase permanente d’un automatisme tient en 8 mots (n° 19).
// Usage : node scripts/audit-revue-automatisations.cjs [--mutation]
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs');
const os = require('os');
const path = require('path');
const RACINE = path.join(__dirname, '..');
const NM = path.join(RACINE, 'node_modules');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');

function corpsFonction(src, debut) {
  const i = src.indexOf(debut); if (i < 0) return '';
  let j = src.indexOf(') {', i + debut.length - 1) + 2; let p = 0;
  for (let k = j; k < src.length; k++) { const c = src[k]; if (c === '{') p++; else if (c === '}') { p--; if (p === 0) return src.slice(i, k + 1); } }
  return '';
}
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');

async function controler(F) {
  const res = [];
  const dit = (ok, m) => res.push([!!ok, m]);
  // R1
  const etat = sansCommentaires(corpsFonction(F['src/App.jsx'], 'function EtatActions('));
  const restes = ['pas détectée dans ce navigateur', 'Lecture seule pour l’instant', 'Tu peux agir sur Vinted depuis VRM', 'Je vérifie l', 'Recharger la page', 'Un instant…', 'Compte Vinted '];
  dit(etat && restes.every((t) => !etat.includes(t)) && (etat.match(/tr\('etatA\./g) || []).length >= 60, 'R1 EtatActions : aucun texte français en dur, tout par tr(\'etatA.*\')');
  dit(/if \(extEstEnRetard\(\{ on: vmrExtPresent\(\), v: vmrExtVersion\(\) \}\)\)/.test(etat) && !/ordi && extEstEnRetard/.test(etat), 'R1 « Mettre à jour » : aussi au téléphone (plus de `ordi &&`)');
  dit(/onEbay=\{\(\) => \{ setOuvert\(false\); allerComptesEbay\(\); \}\}/.test(etat), 'R1 la rangée eBay ouvre les comptes eBay');
  const fr = F['src/i18n/langues/fr/automatismesClairs.js'];
  const cles = [...new Set((etat.match(/tr\('(etatA\.[A-Za-z.]+)'/g) || []).map((x) => x.slice(4, -1)))];
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const manque = cles.filter((k) => langues.some((l) => !F['src/i18n/langues/' + l + '/automatismesClairs.js'].includes('"' + k + '":')));
  dit(cles.length >= 60 && !manque.length && fr, 'R1 chaque clé etatA.* existe dans les 5 langues' + (manque.length ? ' — manque : ' + manque.slice(0, 5).join(', ') : ''));
  // R2
  const stats = sansCommentaires(corpsFonction(F['src/ecrans/EcransRares.jsx'], 'function StatsPilotageApp('));
  dit(/automatismesAllumes\(load, bleamDeAuto\)/.test(stats) && /sur: GROUPES_AUTOMATISMES\.length/.test(stats) && !/automatisationsActives/.test(stats), 'R2 Statistiques : la règle unique `automatismesAllumes` sur ses groupes');
  dit(/onAutomatisations=\{\(\) => \{ if \(onNav\) onNav\('automatisations'\); \}\}/.test(stats) && !/ouvrirPanneau\(\{ site: 'vinted', page: 'automatisations' \}\)/.test(stats), 'R2 la rangée ouvre l’écran Automatismes de VRM');
  // R3
  const esp = sansCommentaires(F['src/ecrans/EspaceSite.jsx']);
  const horsVinted = (esp.match(/: \[\{ cle: 'reglages'[^\n]*\n/) || [''])[0];
  dit(/demanderReglagesSite\(site\)/.test(horsVinted) && !/vers\('automatisations'\)/.test(horsVinted), 'R3 hors Vinted, « Réglages » ouvre les réglages du site');
  // R4
  dit(/<ProtegerPrix load=\{load\} save=\{save\} onPoserMini=\{\(\) => ouvrirCompleter\(\{ sujet: 'mini' \}\)\}\/>/.test(F['src/automatisations/EcranAutomatismes.jsx'])
    && /<ProtegerPrixR [^\n]*onPoserMini=\{\(\) => ouvrirCompleterMini\(\{ sujet: 'mini' \}\)\}/.test(F['src/ecrans/Reglages.jsx']), 'R4 « Articles sans prix mini » ouvre la saisie en série (écran + Paramètres)');
  // R5
  const rr = sansCommentaires(F['src/automatisations/ReglagesRegle.jsx']);
  dit(/uids\.length > 1 && uids\.length <= 3 \? \(/.test(rr) && /uids\.length > 3 \? \(/.test(rr) && /'data-acr-comptes': 'rangees'/.test(rr), 'R5 au-delà de 3 comptes : des rangées');
  dit(/tr\('ac\.reglages\.pasLus'\)/.test(rr) && !/<Rangee titre=\{tr\('ac\.refus\.lecture'\)\}\/>/.test(rr), 'R5 réglages pas lus : une phrase dédiée');
  dit(!/<button[^>]*className="n-acr-var"/.test(rr) && /<Bouton key=\{v\}[\s\S]{0,240}'data-acr-var': v/.test(rr), 'R5 les variables sont des Bouton');
  // R6
  const rp = sansCommentaires(F['src/automatisations/ReglagesReponses.jsx']);
  dit(/if \(!ls\.length \|\| !ls\.every\(Array\.isArray\)\) return;/.test(rp) && /if \(n && n\.ton\) \{ save\(IAM_CLE, n\)/.test(rp), 'R6 ton : tous les comptes lus, jamais effacé');
  dit(!/'Toujours dispo \?'|'Elle taille comment \?'|'Vous faites un prix \?'|pseudo: 'lea'|'Très bon état'/.test(rp) && /tr\('rac\.ex\.q\.nego'\)/.test(rp), 'R6 exemples et questions par tr()');
  dit(/tr\('ac\.refus\.lecture'\)/.test(rp) && /\['confirmation', 'forme', 'bornes', 'lecture'\]\.includes\(r\.code\)/.test(rp) && /'rac\.essai\.pasAppris'/.test(rp), 'R6 chaque refus dit sa raison');
  dit(!/replace\('\.', ','\)/.test(rp), 'R6 notes et seuils par nombre()');
  const plur = (l, f, k) => { const m = F['src/i18n/langues/' + l + '/' + f].match(new RegExp('"' + k.replace(/\./g, '\\.') + '": (\\{[^\\n]*\\}),')); return !!(m && /"one"/.test(m[1]) && /"other"/.test(m[1])); };
  dit(langues.every((l) => plur(l, 'reponsesIA.js', 'rac.mem.autres')) && /new Intl\.PluralRules\(localeCourante\(\)\)\.select\(Number\(n\) \|\| 0\) === 'one'/.test(F['src/ia/JournalIA.jsx']) && /tr\(unReste\(x\.reste\) \? 'iaC\.v\.q\.resteSur1'/.test(F['src/ia/JournalIA.jsx']) && !/x\.reste <= 1/.test(F['src/ia/JournalIA.jsx']), 'R6 pluriels par la langue (rac.mem.autres, reste du quota par Intl.PluralRules)');
  // R8 un arrêt dit le geste qui le relance (n° 26)
  const ea = sansCommentaires(F['src/automatisations/EcranAutomatismes.jsx']);
  const rag = ((ea.match(/RAISONS_AVEC_GESTE = Object\.freeze\(\[([^\]]*)\]\)/) || [])[1] || '').match(/'[a-z_0-9]+'/g) || [];
  const manqueG = rag.map((x) => x.slice(1, -1)).filter((c) => langues.some((l) => !F['src/i18n/langues/' + l + '/automatismesClairs.js'].includes('"autoRaison.' + c + '.geste":')));
  dit(rag.length >= 8 && ['captcha', 'abonnement', 'compte_restreint', 'pause_403'].every((c) => rag.includes("'" + c + "'")) && !manqueG.length
    && /if \(r\.arret\) \{ const g = gesteArret\(r\); return tr\('autoT\.arret'[^\n]*\+ \(g \? ' · ' \+ g : ''\); \}/.test(ea), 'R8 un arrêt dit son geste (autoRaison.<code>.geste, 5 langues)' + (manqueG.length ? ' — manque ' + manqueG.join(', ') : ''));
  // R9 la phrase permanente d'un automatisme : 8 mots au plus, dans les 5 langues (n° 19)
  const longues = [];
  for (const l of langues) for (const m of F['src/i18n/langues/' + l + '/automatismesClairs.js'].matchAll(/  "(ac\.a\.[A-Za-z]+\.fait)": "([^"]*)"/g)) if (m[2].trim().split(/\s+/).length > 8) longues.push(l + ':' + m[1]);
  dit(!longues.length, 'R9 chaque `ac.a.*.fait` tient en 8 mots' + (longues.length ? ' — ' + longues.slice(0, 4).join(', ') : ''));
  // R10 suivi d'une commande : un état inconnu est « pas su », jamais « refusé » (n° 31) — EXÉCUTÉ
  try {
    const m = { exports: {} };
    new Function('module', 'exports', F['src/agir/suivi.js'].replace(/^export (function|const) /gm, '$1 ') + ';module.exports={phraseSuivi};')(m, m.exports);
    const ps = m.exports.phraseSuivi;
    dit(ps({ etat: 'envol' }).etat === 'passu' && ps({}).etat === 'passu' && ps({ etat: 'refuse', raison: 'x' }).etat === 'refuse' && ps({ etat: 'fait' }).etat === 'fait', 'R10 état inconnu ⇒ « pas su » ; « refuse » reste refusé');
  } catch (e) { dit(false, 'R10 phraseSuivi s’exécute : ' + (e && e.message)); }
  // R11 eBay sans compte : ses rangées se taisent (liste LUE et vide), « pas su » les garde (n° 32)
  dit(/export const automatismesMontres = \(comptesEbay\) => [^\n]*!\(estEbay\(a\) && Array\.isArray\(comptesEbay\) && comptesEbay\.length === 0\)/.test(F['src/automatisations/regle.js'])
    && /automatismesMontres\(comptesEbay\)\.filter/.test(ea) && /<EcranAutomatismes load=\{load\} save=\{save\} comptesEbay=\{comptesEbay\}/.test(F['src/App.jsx']), 'R11 rangées eBay tues sans compte eBay lu');
  // R12 journal pas lu : aucun numéro de version figé, un geste (n° 42)
  dit(langues.every((l) => { const m = F['src/i18n/langues/' + l + '/automatismesClairs.js'].match(/"ac\.journal\.passuSous": "([^"]*)"/); return m && !/\d\.\d{3}/.test(m[1]); }), 'R12 « journal pas lu » sans numéro de version');
  // R13 l'effet de chaque carte : une fois par relecture, pas à chaque rendu (n° 45)
  dit(/const effets = React\.useMemo\(\(\) => new Map\(\), \[rev, load\]\);/.test(ea) && /const ef = effetDe\(a\);/.test(ea) && (ea.match(/effetAutomatisme\(/g) || []).length === 1, 'R13 effets calculés une fois par relecture');
  // R14 la règle par compte (n° 4) : sans compte encore lu, la feuille garde la règle par défaut (sinon ni réglage ni aperçu)
  dit(/const base = on0\.length \? on0 : rs\.length \? rs\.slice\(0, 1\) : \[regleDuCompte\(v, ''\)\];/.test(F['src/automatisations/FeuilleGuide.jsx']), 'R14 aucun compte lu ⇒ la règle par défaut, jamais une feuille sans réglage');
  // R7 exécuté
  try {
    const esbuild = require(path.join(NM, 'esbuild'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'revauto-'));
    // la copie (mutée ou non) importe les VRAIS voisins de src/ (chemins absolus).
    fs.writeFileSync(path.join(dir, 'nav.js'), F['src/iaNavigateur.js'].replace(/from '\.\/([^']+)'/g, (_, f) => 'from ' + JSON.stringify(path.join(RACINE, 'src', f))));
    fs.writeFileSync(path.join(dir, 'e.js'), 'export * as nav from "./nav.js";');
    esbuild.buildSync({ entryPoints: [path.join(dir, 'e.js')], bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', nodePaths: [NM] });
    const { nav } = require(path.join(dir, 'b.cjs'));
    fs.rmSync(dir, { recursive: true, force: true });
    let enLigne = 0;
    const abort = () => { const e = new Error('coupé'); e.name = 'AbortError'; return e; };
    const chrome = { availability: async () => 'available', create: async () => ({ prompt: async (_e, o) => { if (o && o.signal && o.signal.aborted) throw abort(); if (o && o.panne) throw new Error('panne'); return 'chrome'; } }) };
    const fab = () => ({ create: async () => ({ prompt: async () => { enLigne++; return 'en-ligne'; } }) });
    const api = nav.apiAvecRepli({ apiChrome: chrome, fabriqueEnLigne: fab, enLignePermise: true });
    const s = await api.create({});
    const ctl = new AbortController(); ctl.abort();
    let rej = null; try { await s.prompt('x', { signal: ctl.signal }); } catch (e) { rej = e; }
    const apres = await s.prompt('y', {});
    dit(rej && rej.name === 'AbortError' && enLigne === 0 && apres === 'chrome', 'R7 un abandon remonte, rien ne part en ligne, l’IA de Chrome reste (en ligne : ' + enLigne + ', après : ' + apres + ')');
    const s2 = await api.create({}); const r2 = await s2.prompt('z', { panne: true });
    dit(r2 === 'en-ligne' && enLigne === 1, 'R7 une vraie panne de Chrome passe toujours en ligne (le repli tient)');
    let rej3 = null; try { await s2.prompt('w', { signal: ctl.signal }); } catch (e) { rej3 = e; }
    dit(rej3 && rej3.name === 'AbortError' && enLigne === 1, 'R7 déjà passée en ligne : une demande abandonnée n’y part pas (en ligne : ' + enLigne + ')');
  } catch (e) { dit(false, 'R7 apiAvecRepli s’exécute : ' + (e && e.message)); }
  return res;
}

const FICHIERS = ['src/App.jsx', 'src/automatisations/FeuilleGuide.jsx', 'src/agir/suivi.js', 'src/automatisations/regle.js', 'src/ecrans/EcransRares.jsx', 'src/ecrans/EspaceSite.jsx', 'src/automatisations/EcranAutomatismes.jsx', 'src/ecrans/Reglages.jsx',
  'src/automatisations/ReglagesRegle.jsx', 'src/automatisations/ReglagesReponses.jsx', 'src/ia/JournalIA.jsx', 'src/iaNavigateur.js',
  ...['fr', 'en', 'es', 'it', 'de'].flatMap((l) => ['automatismesClairs.js', 'reponsesIA.js', 'iaClair.js'].map((f) => 'src/i18n/langues/' + l + '/' + f))];
const MUTATIONS = {
  etat_francais: ['src/App.jsx', "tr('etatA.ext.absente')", "'pas détectée dans ce navigateur'"],
  etat_ordi: ['src/App.jsx', 'if (extEstEnRetard({ on: vmrExtPresent(), v: vmrExtVersion() })) {', 'if (ordi && extEstEnRetard({ on: vmrExtPresent(), v: vmrExtVersion() })) {'],
  etat_ebay: ['src/App.jsx', 'onEbay={() => { setOuvert(false); allerComptesEbay(); }}', "onEbay={() => { setOuvert(false); onNav('vintedaccounts'); }}"],
  stats_regle: ['src/ecrans/EcransRares.jsx', 'automatismesAllumes(load, bleamDeAuto)', 'automatisationsActives(load)'],
  stats_panneau: ['src/ecrans/EcransRares.jsx', "onAutomatisations={() => { if (onNav) onNav('automatisations'); }}", "onAutomatisations={() => { try { ouvrirPanneau({ site: 'vinted', page: 'automatisations' }); } catch (_) {} }}"],
  espace_reglages: ['src/ecrans/EspaceSite.jsx', "onClick: () => { try { demanderReglagesSite(site);", "onClick: vers('automatisations'), x: () => { try { (site);"],
  mini_sans_geste: ['src/automatisations/EcranAutomatismes.jsx', " onPoserMini={() => ouvrirCompleter({ sujet: 'mini' })}", ''],
  comptes_segmente: ['src/automatisations/ReglagesRegle.jsx', 'uids.length > 1 && uids.length <= 3 ? (', 'uids.length > 1 ? ('],
  ton_partiel: ['src/automatisations/ReglagesReponses.jsx', 'if (!ls.length || !ls.every(Array.isArray)) return;', 'if (!ls.some(Array.isArray)) return;'],
  ton_efface: ['src/automatisations/ReglagesReponses.jsx', 'if (n && n.ton) { save(IAM_CLE, n)', 'if (n && (n.ton || M.ton)) { save(IAM_CLE, n)'],
  refus_forme: ['src/automatisations/ReglagesReponses.jsx', "setRefus(tr('ac.refus.lecture')); return false;", "setRefus(tr('ac.refus.forme')); return false;"],
  question_fr: ['src/automatisations/ReglagesReponses.jsx', "question: tr('rac.ex.q.dispo')", "question: 'Toujours dispo ?'"],
  arret_sans_geste: ['src/automatisations/EcranAutomatismes.jsx', " + (g ? ' · ' + g : ''); }", '; }'],
  fait_long: ['src/i18n/langues/de/automatismesClairs.js', '"ac.a.retirerEbay.fait": "', '"ac.a.retirerEbay.fait": "Ein woanders verkaufter Artikel wird von eBay entfernt: '],
  suivi_refuse: ['src/agir/suivi.js', "default: return { etat: 'passu', cle: 'agir.suivi.passu', vars: {} };", "default: return { etat: 'refuse', cle: 'agir.suivi.refuseSans', vars: {} };"],
  ebay_toujours: ['src/automatisations/regle.js', ' && !(estEbay(a) && Array.isArray(comptesEbay) && comptesEbay.length === 0)', ''],
  journal_version: ['src/i18n/langues/fr/automatismesClairs.js', '"ac.journal.passuSous": "', '"ac.journal.passuSous": "L’extension 5.670 ou plus le publie. '],
  effet_chaque_rendu: ['src/automatisations/EcranAutomatismes.jsx', 'const ef = effetDe(a);', 'const ef = effetAutomatisme(a, { load });'],
  reste_a_la_main: ['src/ia/JournalIA.jsx', 'tr(unReste(x.reste) ?', 'tr(x.reste <= 1 ?'],
  regle_sans_compte: ['src/automatisations/FeuilleGuide.jsx', "rs.length ? rs.slice(0, 1) : [regleDuCompte(v, '')]", 'rs.slice(0, 1)'],
  repli_abandon: ['src/iaNavigateur.js', 'if (!repliOk || estAbandon(e, o)) throw e;', 'if (!repliOk) throw e;'],
  repli_abandon2: ['src/iaNavigateur.js', "if (estAbandon(null, o)) { const e = new Error('abandon'); e.name = 'AbortError'; throw e; }", ''],
};

(async () => {
  const F = Object.fromEntries(FICHIERS.map((f) => [f, lire(f)]));
  const res = await controler(F);
  let ko = 0;
  for (const [ok, m] of res) { console.log((ok ? '  ✅ ' : '  ❌ ') + m); if (!ok) ko++; }
  if (process.argv.includes('--mutation')) {
    console.log('\nMutations (chacune doit rendre au moins un contrôle rouge) :');
    for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
      if (!F[f].includes(de)) { console.log('  ❌ ' + nom + ' : motif introuvable'); ko++; continue; }
      const G = { ...F, [f]: F[f].replace(de, vers) };
      const r = await controler(G);
      const base = res.filter(([ok]) => !ok).length, rouges = r.filter(([ok]) => !ok).length - base;
      console.log((rouges > 0 ? '  ✅ ' : '  ❌ ') + nom + ' → ' + rouges + ' rouge(s) de plus'); if (!(rouges > 0)) ko++;
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-revue-automatisations : ${res.filter(([o]) => o).length} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
