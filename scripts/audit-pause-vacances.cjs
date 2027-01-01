// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : MODE VACANCES « TOUT EN PAUSE » (22 déc., lot bilan-vacances) — node scripts/audit-pause-vacances.cjs
//         [--mutation=serveur|passu|motif|monte|annonces]   [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// On EXÉCUTE src/pauseVacances.js et le VRAI passage horaire des automatismes eBay (api/_lib/ebay-automatismes.js,
// `passageAutomatismesEbay`) sur une fausse base. On exige :
//   • poser le mode vacances écrit `tout` ET `vacances` à la même heure (le « Tout arrêter » que l'extension lit déjà),
//     le reste du réglage intact ; le lever = un seul geste ;
//   • un « Tout arrêter » posé plus tard n'est pas « vacances » ; une reprise lève tout ;
//   • le serveur : en pause ⇒ le passage horaire ne touche PAS ce vendeur ; réglage illisible ⇒ il s'abstient aussi
//     (« pas su » ne vaut pas « en marche ») ; jamais posé ⇒ il passe ;
//   • la ligne est montée dans la coque de l'app, l'interrupteur dans Réglages → Mode vacances ;
//   • rien ne touche aux annonces (aucune commande de masquage, aucun mode vacances de site envoyé seul).
// `--prouve` : chaque mutation doit rendre l'audit rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTATIONS = ['serveur', 'passu', 'motif', 'monte', 'annonces'];
if (process.argv.includes('--prouve')) {
  let rates = 0;
  for (const m of MUTATIONS) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: process.env });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'rougit l’audit' : 'NE rougit PAS l’audit'}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) passent inaperçues` : '\n✅ toutes les mutations rougissent');
  process.exit(rates ? 1 : 0);
}
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + d : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
let REGLE = lire('src/pauseVacances.js'), AUTO = lire('api/_lib/ebay-automatismes.js'), APP = lire('src/App.jsx'), PV = lire('src/vacances/PauseVacances.jsx');
const muter = (t, a, b) => { if (!t.includes(a)) { console.log('❌ mutation impossible : ' + a.slice(0, 80)); process.exit(2); } return t.replace(a, b); };
if (MUT === 'serveur') AUTO = muter(AUTO, "if (pause !== false) { if (pause === true) b.enPause++; else b.echecs++; continue; }", '');
else if (MUT === 'passu') REGLE = muter(REGLE, 'if (texte === undefined) return null;', 'if (texte === undefined) return false;');
else if (MUT === 'motif') REGLE = muter(REGLE, 'vacances: !!(v && v.on && v.at === t.at)', 'vacances: !!(v && v.on)');
else if (MUT === 'monte') APP = muter(APP, '        <PorteBandeauVacances tab={tab}/>\n', '');
else if (MUT === 'annonces') PV = muter(PV, "try { vmrCmd({ cmd: 'toutArreter', on: on === true }); } catch (_) {}", "try { vmrCmd({ cmd: 'toutArreter', on: on === true }); vmrCmd({ cmd: 'masquer', tout: true }); } catch (_) {}");
else if (MUT) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }

(async () => {
  console.log('AUDIT mode vacances « tout en pause »');
  if (!REGLE) { dit(false, 'src/pauseVacances.js existe'); return fin(); }
  const tmp = fs.mkdtempSync(path.join(R, '.audit-pause-'));
  try {
    fs.writeFileSync(path.join(tmp, 'pauseVacances.mjs'), REGLE);
    const P = await import(pathToFileURL(path.join(tmp, 'pauseVacances.mjs')).href);
    const t0 = 1766400000000;
    const avant = { parJour: 300, reprises: { 12: 5 }, tout: { on: false, at: 1 } };
    const v = P.avecVacances(avant, true, t0);
    dit(v.tout.on === true && v.tout.at === t0 && v.vacances.on === true && v.vacances.at === t0, 'poser : `tout` et `vacances` à la même heure', JSON.stringify(v));
    dit(v.parJour === 300 && v.reprises[12] === 5, 'le reste du réglage est intact');
    const e = P.etatPause(v);
    dit(e.on && e.vacances, 'état lu : en pause, mode vacances');
    const arretApres = { ...v, tout: { on: true, at: t0 + 5000 } };
    dit(P.etatPause(arretApres).on && !P.etatPause(arretApres).vacances, 'un « Tout arrêter » posé plus tard : en pause, mais pas « vacances »');
    const repris = P.avecVacances(v, false, t0 + 9000);
    dit(!P.etatPause(repris).on, 'reprendre : un seul geste, plus rien en pause');
    const reprisAilleurs = { ...v, tout: { on: false, at: t0 + 9000 } };
    dit(!P.etatPause(reprisAilleurs).on, 'une reprise par « Tout arrêter » lève aussi le mode vacances');
    dit(!P.etatPause(null).on && !P.etatPause({}).on, 'jamais posé : en marche');
    dit(P.pauseServeur(JSON.stringify(v)) === true && P.pauseServeur(JSON.stringify(repris)) === false && P.pauseServeur(null) === false
      && P.pauseServeur(undefined) === null && P.pauseServeur('{oups') === null, 'serveur : en pause / en marche / jamais posé / pas su / illisible', JSON.stringify([P.pauseServeur(undefined), P.pauseServeur('{oups')]));

    // ── Le VRAI passage horaire eBay, sur une fausse base.
    const dossier = path.join(tmp, 'api', '_lib'); fs.mkdirSync(dossier, { recursive: true });
    for (const f of fs.readdirSync(path.join(R, 'api', '_lib'))) if (f.endsWith('.js')) fs.writeFileSync(path.join(dossier, f), f === 'ebay-automatismes.js' ? AUTO : lire('api/_lib/' + f));
    fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
    fs.symlinkSync(path.join(R, 'node_modules'), path.join(tmp, 'node_modules'));
    for (const f of ['reglesAuto.js', 'cleNum.js', 'verificationVinted.js'])   // (23 déc.) reglesAuto importe <verification-regle>
    { try { fs.writeFileSync(path.join(tmp, 'src', f), lire('src/' + f)); } catch (_) {} }
    // les autres imports de src/ suivis tels quels
    const copierSrc = (rel) => { const d = path.join(tmp, 'src', rel); if (fs.existsSync(d)) return; fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, rel === 'pauseVacances.js' ? REGLE : lire('src/' + rel)); };
    const suivre = (txt, base) => { for (const m of txt.matchAll(/from '((?:\.\.\/)+src\/[^']+|\.\/[^']+|\.\.\/[^']+)'/g)) {
      const abs = path.normalize(path.join(base, m[1])); const rel = path.relative(path.join(tmp, 'src'), abs);
      if (rel.startsWith('..') || fs.existsSync(abs)) continue; copierSrc(rel); suivre(fs.readFileSync(abs, 'utf8'), path.dirname(abs)); } };
    for (const f of fs.readdirSync(dossier)) suivre(fs.readFileSync(path.join(dossier, f), 'utf8'), dossier);
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    const AU = await import(pathToFileURL(path.join(dossier, 'ebay-automatismes.js')).href);
    const servis = [];
    const passer = (reglage) => AU.passageAutomatismesEbay({ lire: async () => [{ owner: 'v1' }], maintenant: t0, budgetMs: 60000,
      lireReglageVendeur: async (k) => (k === 'vinted_discretion' ? reglage : null), lireComptes: async (o) => { servis.push(o); return {}; }, comptesActifs: () => [],
      lireDonnee: async () => null, modifierDonnee: async () => null, accessToken: async () => null });
    servis.length = 0; const b1 = await passer(JSON.stringify(v));
    dit(servis.length === 0 && b1.enPause === 1, 'eBay : en mode vacances, le passage horaire ne touche pas le vendeur', JSON.stringify(b1));
    servis.length = 0; const b2 = await passer(undefined);
    dit(servis.length === 0, 'eBay : réglage pas lu ⇒ le passage s’abstient', JSON.stringify(b2));
    servis.length = 0; await passer(JSON.stringify(repris));
    dit(servis.length === 1, 'eBay : repris ⇒ le passage le sert de nouveau');
    servis.length = 0; await passer(null);
    dit(servis.length === 1, 'eBay : jamais posé ⇒ le passage le sert');
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} }

  // ── Montage et périmètre.
  const app = sansCom(APP);
  dit(/<PorteBandeauVacances tab=\{tab\}\/>/.test(app) && /import\('\.\/vacances\/PauseVacances\.jsx'\)/.test(app), 'la ligne « Mode vacances » est montée dans la coque (chaque écran)');
  dit(/<InterrupteurVacances(?: second=\{[^}]*\})?\/>/.test(sansCom(lire('src/vacances/VacancesPartout.jsx'))), 'l’interrupteur est en tête de Réglages → Mode vacances');
  const pv = sansCom(PV);
  // (1er janv.) La commande part de LA règle commune (src/useArretTout.jsx) : l'écran ne parle plus lui-même à l'extension.
  const cmds = [...(pv + sansCom(lire('src/useArretTout.jsx')) + sansCom(lire('src/PorteArret.jsx'))).matchAll(/vmrCmd\(\{\s*cmd:\s*'(\w+)'/g)].map((m) => m[1]);
  dit(cmds.length >= 1 && cmds.every((c) => c === 'toutArreter') && !/envoyerGeste|masquer|vacances_lbc|vacancespartir/.test(pv + lire('src/useArretTout.jsx')), 'aucune annonce touchée : seule la commande « toutArreter » part', JSON.stringify(cmds));
  dit(/toutArreteDepuis/.test(lire('vinted-sync-extension/background.js')) && /reg\.tout/.test(lire('vinted-sync-extension/background.js')), 'l’extension lit déjà `vinted_discretion.tout` (aucune version neuve nécessaire)');
  fin();
})().catch((e) => { dit(false, 'exécution', e && e.stack); fin(); });
function fin() { console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }
