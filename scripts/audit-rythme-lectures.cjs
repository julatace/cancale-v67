// ════════════════════════════════════════════════════════════════════════════
//  « Le rythme des relectures de fond » (src/rythmeLectures.js, 6 nov.) — la
//  VRAIE règle EXÉCUTÉE contre un faux document, une fausse fenêtre et une
//  horloge à la main. Ce qui est jugé, c'est ce qui SE PASSE (combien de tics
//  disent « lis »), jamais l'orthographe du code :
//   1. onglet visible, quelqu'un s'en sert : un tic par période dit « lis » ;
//   2. onglet CACHÉ : aucun tic ne dit « lis », pendant des heures ;
//   3. visible mais personne n'y touche depuis 10 min : une lecture toutes les
//      5 périodes (au moins 5 min) ;
//   4. la main revient (souris, clavier, doigt, retour sur l'onglet) après
//      l'inactivité : les écouteurs `surReveil` sont appelés TOUT DE SUITE, une
//      fois ; et le rythme normal reprend ;
//   5. la main revient alors que l'onglet est caché : rien n'est appelé ;
//   6. `noter` (une relecture faite ailleurs) repousse le tic suivant ;
//   7. deux clés ne se gênent pas.
//  Le banc `scripts/bancs/charge-navigateur.cjs` juge l'app rendue.
//  `--prouve` réaffaiblit la règle (quatre mutations) et exige du ROUGE.
//  Lancer : node scripts/audit-rythme-lectures.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '..', 'src', 'rythmeLectures.js');

async function charger(texte) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rythme-'));
  const f = path.join(dir, 'r.mjs');
  // (5 déc.) Le module importe `./tempsReel.js` : l'import pointe vers la vraie source.
  fs.writeFileSync(f, texte.replace(/from '\.\/tempsReel\.js'/g, `from '${pathToFileURL(path.join(__dirname, '..', 'src', 'tempsReel.js')).href}'`));
  return import(pathToFileURL(f).href);
}
function faux() {
  const ecoute = { doc: {}, win: {} };
  const doc = { hidden: false, visibilityState: 'visible', addEventListener: (e, f) => { (ecoute.doc[e] = ecoute.doc[e] || []).push(f); } };
  const win = { addEventListener: (e, f) => { (ecoute.win[e] = ecoute.win[e] || []).push(f); } };
  const lancer = (cible, e) => { for (const f of (ecoute[cible][e] || [])) f({}); };
  return { doc, win, lancer };
}

async function verifier(mod) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (!process.env.SILENCE) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null ? ' — ' + d : '')); };
  const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.message || e).slice(0, 160)); } };
  const MIN = 60 * 1000;
  // Un minuteur de 60 s qui tourne `n` minutes : combien de « lis » ?
  const tourner = (r, horloge, n, cle = 'k', periode = MIN) => { let lus = 0; for (let i = 0; i < n; i++) { horloge.t += MIN; if (r.doitLire(cle, periode)) lus++; } return lus; };

  // (1er janv. 2027) 8. La veille qui sonde à SON rythme d'inactif (le plus lent) n'est jamais dite muette entre deux sondes, tic de 60 s compris.
  await essaie('8', async () => {
    const TR = await import(pathToFileURL(path.join(__dirname, '..', 'src', 'tempsReel.js')).href);
    TR.noterRealtimeVivant(false); TR.noterLue(1e9);
    dit(TR.veilleVivante(1e9 + mod.PERIODE_INACTIF_MIN_MS + 59000), '8. sans geste : vivante jusqu’à sa sonde suivante (5 min + un tic)');
    dit(!TR.veilleVivante(1e9 + 2 * mod.PERIODE_INACTIF_MIN_MS), '8. … muette si cette sonde n’a pas répondu');
  });
  await essaie('1', async () => {
    const F = faux(); const h = { t: 1e9 };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    let lus = 0;
    for (let i = 0; i < 9; i++) { h.t += MIN; F.lancer('win', 'pointerdown'); if (r.doitLire('k', MIN)) lus++; }
    dit(lus === 9, '1. visible, quelqu\'un s\'en sert : une lecture par minute (9 en 9 min)', lus);
  });
  await essaie('2', async () => {
    const F = faux(); const h = { t: 1e9 };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    F.doc.hidden = true; F.doc.visibilityState = 'hidden';
    const lus = tourner(r, h, 180);
    dit(lus === 0, '2. onglet caché : aucune lecture en 3 heures', lus);
  });
  await essaie('3', async () => {
    const F = faux(); const h = { t: 1e9 };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    tourner(r, h, 11);                               // passé 10 min sans geste
    const lus = tourner(r, h, 60);
    dit(lus >= 10 && lus <= 13, '3. visible sans geste depuis 10 min : une lecture toutes les 5 min (≈12 par heure)', lus);
  });
  await essaie('4', async () => {
    const F = faux(); const h = { t: 1e9 };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    let reveils = 0; r.surReveil(() => { reveils++; });
    tourner(r, h, 15);
    F.lancer('win', 'keydown');
    dit(reveils === 1, '4. la main revient après l\'inactivité : les relectures en retard partent TOUT DE SUITE (une fois)', reveils);
    F.lancer('win', 'mousemove'); F.lancer('win', 'pointerdown');
    dit(reveils === 1, '4. les gestes suivants ne relancent rien', reveils);
    h.t += 2 * MIN; F.lancer('win', 'pointerdown');
    dit(r.doitLire('k2', MIN) && (h.t += MIN, F.lancer('win', 'pointerdown'), r.doitLire('k2', MIN)), '4. puis le rythme normal reprend (une par minute)');
    // Retour sur l'onglet après une longue absence.
    const F2 = faux(); const h2 = { t: 1e9 };
    const r2 = mod.creerRythme({ doc: F2.doc, win: F2.win, maintenant: () => h2.t });
    let rv2 = 0; r2.surReveil(() => { rv2++; });
    F2.doc.hidden = true; F2.doc.visibilityState = 'hidden';
    h2.t += 30 * MIN;
    F2.doc.hidden = false; F2.doc.visibilityState = 'visible'; F2.lancer('doc', 'visibilitychange');
    dit(rv2 === 1, '4. revenir sur l\'onglet après 30 min relit tout de suite', rv2);
  });
  await essaie('5', async () => {
    const F = faux(); const h = { t: 1e9 };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    let reveils = 0; r.surReveil(() => { reveils++; });
    F.doc.hidden = true; F.doc.visibilityState = 'hidden';
    h.t += 20 * MIN; F.lancer('win', 'mousemove');
    dit(reveils === 0, '5. un geste sur un onglet caché (souris qui passe) ne relit rien', reveils);
  });
  await essaie('6-7', async () => {
    const F = faux(); const h = { t: 1e9 };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    h.t += MIN; F.lancer('win', 'pointerdown');
    dit(r.doitLire('a', MIN) === true, '6. première lecture');
    h.t += 30 * 1000; r.noter('a'); h.t += 40 * 1000; F.lancer('win', 'pointerdown');
    dit(r.doitLire('a', MIN) === false, '6. une relecture faite ailleurs (`noter`) il y a 40 s repousse le tic');
    dit(r.doitLire('b', MIN) === true, '7. une autre clé n\'est pas gênée');
  });
  // (5 déc., échelle) `relireSiVisible` : le minuteur des relectures toujours montées.
  await essaie('8', async () => {
    if (typeof mod.relireSiVisible !== 'function') { dit(false, '8. `relireSiVisible` existe'); return; }
    const F = faux(); const h = { t: 1e9 };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    let tic = null, lus = 0;
    const arret = mod.relireSiVisible(() => { lus++; }, MIN, { r, doc: F.doc, poser: (f) => { tic = f; return 1; }, lever: () => { tic = null; } });
    for (let i = 0; i < 5; i++) { h.t += MIN; F.lancer('win', 'pointerdown'); tic(); }
    dit(lus === 5, '8. visible : une relecture par période (5 en 5 min)', lus);
    F.doc.hidden = true; F.doc.visibilityState = 'hidden'; F.lancer('doc', 'visibilitychange');
    for (let i = 0; i < 120; i++) { h.t += MIN; tic(); }
    dit(lus === 5, '9. onglet caché 2 h : AUCUNE relecture', lus);
    F.doc.hidden = false; F.doc.visibilityState = 'visible'; F.lancer('doc', 'visibilitychange');
    dit(lus === 6, '10. retour sur l’onglet : relu TOUT DE SUITE, une fois', lus);
    arret();
    dit(tic === null, '11. l’arrêt lève le minuteur');
  });
  await essaie('12', async () => {
    const F = faux(); const h = { t: 1e9 };
    const ecoutesWin = {};
    const win = { addEventListener: (e, f) => { (ecoutesWin[e] = ecoutesWin[e] || []).push(f); }, removeEventListener: (e, f) => { ecoutesWin[e] = (ecoutesWin[e] || []).filter((x) => x !== f); } };
    const signaler = (quoi) => { for (const f of (ecoutesWin['vrm:neuf'] || [])) f({ detail: { quoi: [{ quoi }] } }); };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    let vivante = true, tic = null, lus = 0;
    const arret = mod.relireSiVisible(() => { lus++; }, MIN, { r, doc: F.doc, win, signal: 'presence', vivante: () => vivante, poser: (f) => { tic = f; return 1; }, lever: () => { tic = null; } });
    for (let i = 0; i < 10; i++) { h.t += MIN; F.lancer('win', 'pointerdown'); tic(); }
    dit(lus === 0, '12. veille vivante : le minuteur se tait (10 min, 0 lecture)', lus);
    signaler('autre'); signaler('presence');
    dit(lus === 1, '13. son signal (et lui seul) relit tout de suite', lus);
    F.doc.hidden = true; F.doc.visibilityState = 'hidden'; signaler('presence');
    dit(lus === 1, '14. signal reçu onglet caché : rien tout de suite…', lus);
    F.doc.hidden = false; F.doc.visibilityState = 'visible'; F.lancer('doc', 'visibilitychange');
    dit(lus === 2, '15. … relu une fois au retour', lus);
    vivante = false; h.t += MIN; tic();
    dit(lus === 3, '16. veille muette : le minuteur reprend seul', lus);
    arret();
    dit(!(ecoutesWin['vrm:neuf'] || []).length, '17. l’arrêt retire l’écoute du signal');
  });
  await essaie('18', async () => {
    // (5 déc., échelle) Une LISTE de familles (la ligne de fraîcheur) : chacune relit, une autre non.
    const F = faux(); const h = { t: 1e9 };
    const ecoutesWin = {};
    const win = { addEventListener: (e, f) => { (ecoutesWin[e] = ecoutesWin[e] || []).push(f); }, removeEventListener: (e, f) => { ecoutesWin[e] = (ecoutesWin[e] || []).filter((x) => x !== f); } };
    const signaler = (quoi) => { for (const f of (ecoutesWin['vrm:neuf'] || [])) f({ detail: { quoi: [{ quoi }] } }); };
    const r = mod.creerRythme({ doc: F.doc, win: F.win, maintenant: () => h.t });
    let tic = null, lus = 0;
    mod.relireSiVisible(() => { lus++; }, MIN, { r, doc: F.doc, win, signal: ['ventes', 'etatcompte'], vivante: () => true, poser: (f) => { tic = f; return 1; }, lever: () => { tic = null; } });
    h.t += 2 * MIN; tic();
    signaler('autre'); signaler('ventes'); signaler('etatcompte');
    dit(lus === 2, '18. une liste de familles : chacune relit, une autre non, le minuteur se tait', lus);
  });
  return ko;
}

(async () => {
  const texte = fs.readFileSync(SRC, 'utf8');
  console.log('── la règle telle qu\'elle est');
  const ko = await verifier(await charger(texte));
  let koMut = 0;
  if (process.argv.includes('--prouve')) {
    const mutations = [
      ['onglet caché ignoré', 'if (cache()) return false;\n    const t = maintenant();', 'const t = maintenant();'],
      ['pas de ralenti sans geste', '(inactif(t) ? Math.max(periodeMs * facteur, minInactif) : periodeMs)', 'periodeMs'],
      ['pas de réveil', 'if (dormait && !cache()) for', 'if (false) for'],
      ['minuteur visible qui lit caché', 'const tic = () => { if (signaux.length && vivante()) return; if (ry.doitLire(k, periodeMs))', 'const tic = () => { if (signaux.length && vivante()) return; if (true)'],
      ['signal ignoré : le minuteur lit malgré la veille', 'const tic = () => { if (signaux.length && vivante()) return;', 'const tic = () => {'],
      ['liste de signaux : seul le premier écouté', 'd.quoi.some((q) => q && signaux.includes(q.quoi))', 'd.quoi.some((q) => q && q.quoi === signaux[0])'],
      ['signal reçu caché lu tout de suite', 'if (ry.cache()) { attente = true; return; }', ''],
      ['réveil même caché', 'if (dormait && !cache()) for', 'if (dormait) for'],
    ];
    for (const [nom, a, b] of mutations) {
      if (!texte.includes(a)) { console.log(`  ❌ mutation « ${nom} » introuvable`); koMut++; continue; }
      process.env.SILENCE = '1';
      const k = await verifier(await charger(texte.replace(a, b)));
      delete process.env.SILENCE;
      console.log(`  ${k ? '✅' : '❌'} mutation « ${nom} » ⇒ ${k ? k + ' rouge(s)' : 'AUCUN rouge'}`);
      if (!k) koMut++;
    }
  }
  const total = ko + koMut;
  console.log(total ? `\n❌ audit-rythme-lectures : ${total} non conforme(s)` : '\n✅ audit-rythme-lectures : rien pour un onglet caché, ralenti sans geste, réveil immédiat');
  process.exit(total ? 1 : 0);
})();
