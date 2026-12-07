// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — VESTIAIRE « ONT AIMÉ TES ARTICLES » : UNE OFFRE À TOUTES CES PERSONNES SE CONFIRME (7 déc., revue textes/boutons)
//
//  Le défaut (revue contradictoire des boutons, confirmé) : UN toucher sur une pastille « −10 % · 90 € » envoyait l'offre à
//  TOUTES les personnes qui aiment l'article — sans question, et les autres pastilles restaient vives pendant l'envoi.
//  Ce que l'audit tient, en EXÉCUTANT le vrai `src/AimesVestiaire.jsx` (esbuild + React, dans Chromium) avec la vraie porte
//  (`src/agir/porte.js`, `agirOuPanneau`, `envoyerGeste`) — seule la règle `peutAgir` est forcée à « oui » et le dépôt
//  (`poserEnvoiAgir`) est un compteur tenu :
//    C1 toucher une pastille POSE la question (prix ET nombre de personnes : « Envoyer l'offre de 90 € à 3 personnes »)
//       et RIEN n'est déposé tant qu'il n'a pas répondu ;
//    C2 pendant la question, les trois pastilles sont éteintes : un 2e toucher ne pose pas une 2e question ;
//    C3 « Annuler » ⇒ rien n'est déposé, les pastilles se rallument ;
//    C4 « Envoyer » ⇒ UN dépôt, au prix de la pastille (90 €, prix d'avant 100 €), pour CET article ;
//    C5 pendant le dépôt (requête TENUE, §6.5), les pastilles restent éteintes ; à sa fin, elles se rallument ;
//    C6 le nombre dit est celui qui part (10 au plus par toucher, `PAR_TOUCHER`) : 14 personnes ⇒ « à 10 personnes ».
//  `node scripts/audit-aimes-vc-confirmer.cjs` · `--prouve` (chaque mutation doit rougir) · `--avant <dossier>` (un arbre
//  d'avant : `git archive origin/main | tar -x -C <dossier>` — doit être ROUGE).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const iAvant = process.argv.indexOf('--avant');
const ARBRE = iAvant > 0 ? path.resolve(process.argv[iAvant + 1]) : RACINE;
const NM = path.join(RACINE, 'node_modules');
const esbuild = require(path.join(NM, 'esbuild'));
const { chromium } = require(path.join(NM, 'playwright'));

const lire = (f) => fs.readFileSync(path.join(ARBRE, f), 'utf8');

const MUTATIONS = [
  ['sans confirmation', (s) => s.replace(/confirmer: \(\) => \(typeof confirmer === 'function'[\s\S]*?: Promise\.resolve\(false\)\) \}\);/, '});')],
  ['pastilles pas éteintes pendant l’envoi', (s) => s.replace('bloque={envoi}', '')],
  ['nombre de personnes faux (toutes au lieu de 10 au plus)', (s) => s.replace('const nPersonnes = Math.min(x.aPrevenir, PAR_TOUCHER);', 'const nPersonnes = x.aPrevenir;')],
  ['la question ignorée (envoi même sur « Annuler »)', (s) => s.replace("confirmer({ title: tr('aimesVc.envoyer'", "Promise.resolve(confirmer({ title: tr('aimesVc.envoyer'").replace("cancel: tr('aimesVc.confirmeNon') })", "cancel: tr('aimesVc.confirmeNon') })).then(() => true)")],
];

// Le bundle : l'écran (source donnée), la vraie porte, `peutAgir` forcé à « oui » (window.__porte), le français de l'app.
async function construire(srcEcran, dossier) {
  const SRC = path.join(ARBRE, 'src');
  const plug = {
    name: 'banc',
    setup(b) {
      b.onResolve({ filter: /^@ecran$/ }, () => ({ path: 'ecran', namespace: 'ecran' }));
      b.onLoad({ filter: /.*/, namespace: 'ecran' }, () => ({ contents: srcEcran, loader: 'jsx', resolveDir: SRC }));
      b.onLoad({ filter: /agir[\\/]peutAgir\.js$/ }, (a) => {
        const t = fs.readFileSync(a.path, 'utf8').replace('export function peutAgir(', 'function peutAgirVrai(');
        return { contents: t + '\nexport function peutAgir(f, o) { return (globalThis.__porte || peutAgirVrai)(f, o); }\n', loader: 'js' };
      });
      b.onLoad({ filter: /\.css$/ }, () => ({ contents: '', loader: 'css' }));
    },
  };
  fs.writeFileSync(path.join(dossier, 'entree.jsx'), `
import React from 'react'; import { createRoot } from 'react-dom/client';
import AimesVestiaire from '@ecran';
import { poserFaitsAgir, poserEnvoiAgir } from ${JSON.stringify(path.join(SRC, 'agir', 'porte.js'))};
import { ajouterSourceApp } from ${JSON.stringify(path.join(SRC, 'i18n', 'index.js'))};
import fr from ${JSON.stringify(path.join(SRC, 'i18n', 'langues', 'fr.js'))};
ajouterSourceApp(fr);
window.__porte = () => ({ ok: true, voie: 'ici', raison: '', cle: '', vars: {}, geste: null });
poserFaitsAgir({});
window.journal = { questions: [], depots: [] };
window.reponse = null; window.finDepot = null;
const confirmer = (q) => { window.journal.questions.push(q); return new Promise((ok) => { window.reponse = ok; }); };
poserEnvoiAgir({ deposer: (d) => { window.journal.depots.push(d); return new Promise((ok) => { window.finDepot = () => ok({ id: 'c' + window.journal.depots.length }); }); } });
const ligne = (n, aPrevenir) => ({ produit: '445566', n, prevenues: n - aPrevenir, aPrevenir, dernier: '', titre: 'Dunk Low', photo: '', prixCents: 10000, compte: 'vcA', numero: '12' });
const n = Number(new URLSearchParams(location.search).get('n') || 3);
const etat = { pret: true, lu: true, total: n, envoi: null, lignes: [ligne(n, n)] };
createRoot(document.getElementById('r')).render(<AimesVestiaire etat={etat} cap="ok" confirmer={confirmer} Feuille={() => null}/>);`);
  await esbuild.build({ entryPoints: [path.join(dossier, 'entree.jsx')], bundle: true, outfile: path.join(dossier, 'e.js'), loader: { '.jsx': 'jsx', '.js': 'jsx' },
    jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [NM], logLevel: 'silent', plugins: [plug] });
  fs.writeFileSync(path.join(dossier, 'index.html'), '<!doctype html><meta charset="utf-8"><div id="r"></div><script src="e.js"></script>');
}

async function jouer(srcEcran) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-aimes-vc-'));
  const def = [];
  let nav = null;
  try {
    try { await construire(srcEcran, d); } catch (e) { return ['BANC: le banc ne se construit pas : ' + String((e && e.message) || e).slice(0, 300)]; }
    nav = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader'] });
    const pg = await (await nav.newContext()).newPage();
    const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e && e.message)));
    const pause = (ms) => pg.waitForTimeout(ms);
    const J = () => pg.evaluate(() => ({ q: window.journal.questions.length, d: window.journal.depots.length, titre: (window.journal.questions[0] || {}).title || '', depot: window.journal.depots[0] || null }));
    const eteintes = () => pg.evaluate(() => [...document.querySelectorAll('[data-aimes-vc-remise]')].map((b) => b.getAttribute('aria-disabled') === 'true'));
    await pg.goto('file://' + path.join(d, 'index.html') + '?n=3');
    try { await pg.waitForSelector('[data-aimes-vc-remise="10"]', { timeout: 8000 }); } catch (_) { return ['les pastilles ne s’affichent pas' + (erreurs.length ? ' (' + erreurs[0] + ')' : '')]; }
    // C1
    await pg.click('[data-aimes-vc-remise="10"]', { force: true, timeout: 3000 }); await pause(120);
    let j = await J();
    if (j.q !== 1) def.push(`C1 toucher « −10 % » ne pose pas la question (${j.q} question(s))`);
    if (j.d !== 0) def.push(`C1 l’offre est partie sans réponse (${j.d} dépôt(s))`);
    if (j.q && !(/90/.test(j.titre) && /\b3\b/.test(j.titre))) def.push(`C1 la question ne dit pas le prix ET le nombre (« ${j.titre} »)`);
    // C2
    const e1 = await eteintes();
    if (!e1.length || !e1.every(Boolean)) def.push('C2 pendant la question, les pastilles restent vives ' + JSON.stringify(e1));
    await pg.click('[data-aimes-vc-remise="5"]', { force: true, timeout: 3000 }); await pause(80);
    j = await J();
    if (j.q > 1) def.push(`C2 un 2e toucher pose une 2e question (${j.q})`);
    // C3
    await pg.evaluate(() => window.reponse && window.reponse(false)); await pause(120);
    j = await J();
    if (j.d !== 0) def.push(`C3 « Annuler » a quand même déposé l’offre (${j.d})`);
    const e2 = await eteintes();
    if (e2.some(Boolean)) def.push('C3 après « Annuler », les pastilles restent éteintes ' + JSON.stringify(e2));
    // C4 + C5
    await pg.click('[data-aimes-vc-remise="10"]', { force: true, timeout: 3000 }); await pause(120);
    await pg.evaluate(() => window.reponse && window.reponse(true)); await pause(150);
    j = await J();
    if (j.d !== 1) def.push(`C4 « Envoyer » ⇒ ${j.d} dépôt(s), attendu 1`);
    else if (!(j.depot.geste === 'aimes' && j.depot.args && j.depot.args.produit === '445566' && j.depot.args.prix === 90 && j.depot.args.prixAvant === 100 && j.depot.compte === 'vcA')) def.push('C4 le dépôt n’est pas CETTE offre ' + JSON.stringify(j.depot));
    const e3 = await eteintes();
    if (!e3.length || !e3.every(Boolean)) def.push('C5 pendant le dépôt (tenu), les pastilles restent vives ' + JSON.stringify(e3));
    await pg.click('[data-aimes-vc-remise="15"]', { force: true, timeout: 3000 }); await pause(80);
    if ((await J()).q > 2) def.push('C5 un toucher pendant le dépôt repose la question');
    await pg.evaluate(() => window.finDepot && window.finDepot()); await pause(150);
    const e4 = await eteintes();
    if (e4.some(Boolean)) def.push('C5 le dépôt fini, les pastilles restent éteintes ' + JSON.stringify(e4));
    // C6
    await pg.goto('file://' + path.join(d, 'index.html') + '?n=14');
    await pg.waitForSelector('[data-aimes-vc-remise="10"]', { timeout: 8000 });
    await pg.click('[data-aimes-vc-remise="10"]', { force: true, timeout: 3000 }); await pause(120);
    j = await J();
    if (!/\b10\b/.test(j.titre) || /\b14\b/.test(j.titre)) def.push(`C6 14 personnes, 10 par toucher : la question dit « ${j.titre} »`);
    if (erreurs.length) def.push('erreur de la page : ' + erreurs[0]);
  } catch (e) { def.push('le jeu s’est arrêté : ' + String((e && e.message) || e).split('\n')[0].slice(0, 160)); } finally { if (nav) await nav.close(); fs.rmSync(d, { recursive: true, force: true }); }
  return def;
}

(async () => {
  const src = lire('src/AimesVestiaire.jsx');
  const def = await jouer(src);
  for (const x of def) console.log('❌ ' + x);
  if (!def.length) console.log('✅ C1–C6 : la pastille demande (prix, nombre), rien ne part sans « Envoyer », pastilles éteintes pendant la question et l’envoi');
  let rouge = def.length > 0;
  if (process.argv.includes('--prouve')) {
    for (const [nom, muter] of MUTATIONS) {
      const m = muter(src);
      if (m === src) { console.log(`❌ mutation « ${nom} » : ne s’applique pas`); rouge = true; continue; }
      const d2 = await jouer(m);
      const vrai = d2.length && !/^BANC:/.test(d2[0]);
      console.log(`${vrai ? '✅' : '❌'} mutation « ${nom} » : ${vrai ? 'rougit (' + d2[0].slice(0, 100) + ')' : d2.length ? 'le banc casse (' + d2[0].slice(0, 100) + ')' : 'NE ROUGIT PAS'}`);
      if (!vrai) rouge = true;
    }
  }
  console.log(rouge ? '\n❌ audit-aimes-vc-confirmer : rouge' : '\n✅ audit-aimes-vc-confirmer : vert');
  process.exit(rouge ? 1 : 0);
})();
