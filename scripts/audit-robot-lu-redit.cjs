#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  5.732 (20 déc.) — Julien, sur vinted.fr : « le robot fait que me dire en permanence 49 annonces lues […] il faut pas
//  qu'il me dise toutes les secondes ». La même lecture (site, compte, sorte, même nombre, rien de neuf) n'est dite
//  qu'une fois par visite (30 min sans lecture = nouvelle visite) DANS LE FOND (`robotLu`, mémoire `vrmRobotLusDits` dans chrome.storage.local : tous les onglets, chaque nouvelle page,
//  fond redémarré) ; un nombre qui change ou des nouveaux se disent aussitôt.
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), données inventées. Son cas exact : 20 lectures identiques de
//  49 annonces ⇒ UNE entrée ; une lecture avec +2 ⇒ une de plus ; Leboncoin et Vestiaire pareil.
//    node scripts/audit-robot-lu-redit.cjs [--src f] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // la garde dans le fond est retirée (le cas de Julien)
  garde: [[`      if (taire) return false;\n`, ``]],
  // la mémoire vit en variable de module (perdue au redémarrage du fond, §4.9)
  module: [[`      try { dits = (await chrome.storage.local.get(ROBOT_LUS_DITS))[ROBOT_LUS_DITS]; } catch (_) { dits = null; }`, `      dits = globalThis.__ditsModule || (globalThis.__ditsModule = {});`]],
  // les nouveaux ne passent plus la garde
  nouveaux: [[`      const taire = !(nvOk > 0) && avant`, `      const taire = avant`]],
};

function sourceAJuger() {
  const src = cheminSource();
  const i = process.argv.indexOf('--mutation');
  if (i < 0) return { src, mutation: '' };
  const nom = process.argv[i + 1];
  const regles = MUTATIONS[nom];
  if (!regles) { console.log(`mutation inconnue : ${nom}`); process.exit(2); }
  let s = fs.readFileSync(src, 'utf8');
  for (const [de, vers] of regles) {
    const n = s.split(de).length - 1;
    if (n !== 1) { console.log(`❌ mutation ${nom} : ancre trouvée ${n} fois`); process.exit(1); }
    s = s.replace(de, vers);
  }
  const f = path.join(os.tmpdir(), `vrm-mut-robotlu-${nom}-${process.pid}.js`);
  fs.writeFileSync(f, s);
  return { src: f, mutation: nom };
}

if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0;
    try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    if (code !== 0) rouges++;
    console.log(`${code !== 0 ? '✅' : '❌'} mutation « ${nom} » ${code !== 0 ? 'passe au rouge' : 'reste VERTE'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}

const { src: SRC, mutation } = sourceAJuger();
console.log(`source : ${path.relative(process.cwd(), SRC) || SRC}${mutation ? ` (mutation « ${mutation} »)` : ''}`);
let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${det ? ' — ' + det : ''}`); } };
const entrees = (st, p, s) => (Array.isArray(st.vrmRobotLus) ? st.vrmRobotLus : []).filter((x) => x && (!p || x.p === p) && (!s || x.s === s));

(async () => {
  try {
    const store = {};
    let f = faireFond({ src: SRC, store });
    if (typeof f.ctx.robotLu !== 'function') { dit(false, 'robotLu existe dans le fond'); throw new Error('stop'); }
    // 1. Son cas : 20 lectures identiques de 49 annonces, nouveaux pas sus (« +— »), comme une page vinted.fr rechargée.
    for (let i = 0; i < 20; i++) await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 49, null);
    dit(entrees(f.store, 'vinted', 'annonces').length === 1, '20 lectures identiques de 49 annonces ⇒ 1 seule phrase', `${entrees(f.store, 'vinted', 'annonces').length} entrées`);
    // 2. Le fond redémarre (nouveau worker, même chrome.storage.local) : toujours tu.
    f = faireFond({ src: SRC, store: f.store });
    await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 49, 0);
    dit(entrees(f.store, 'vinted', 'annonces').length === 1, 'après un redémarrage du fond : la même lecture reste tue');
    // 3. +2 nouvelles ⇒ dit aussitôt, une fois.
    await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 51, 2);
    await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 51, 0);
    dit(entrees(f.store, 'vinted', 'annonces').length === 2, 'une lecture avec +2 ⇒ 1 phrase de plus (puis tue)', `${entrees(f.store, 'vinted', 'annonces').length}`);
    // 4. −1 (une annonce partie) ⇒ dit.
    await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 50, 0);
    dit(entrees(f.store, 'vinted', 'annonces').length === 3, 'un nombre qui baisse (−1) ⇒ dit');
    // 4b. Même nombre, mais 1 nouvelle (une partie, une arrivée) ⇒ dit.
    await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 50, 1);
    dit(entrees(f.store, 'vinted', 'annonces').length === 4, 'même nombre avec 1 nouvelle (une partie, une arrivée) ⇒ dit');
    // 5. Une autre sorte, un autre compte : chacun sa mémoire.
    await f.ctx.robotLu('vinted', 'boutique_a', 'ventes', 3, 0);
    await f.ctx.robotLu('vinted', 'atelier_b', 'annonces', 50, 0);
    dit(entrees(f.store, 'vinted', 'ventes').length === 1 && entrees(f.store, 'vinted', 'annonces').filter((x) => x.c === 'atelier_b').length === 1, 'autre sorte, autre compte : dits chacun une fois');
    // 6. Leboncoin (messages) et Vestiaire (j'aime) : même règle.
    for (let i = 0; i < 10; i++) { await f.ctx.robotLu('leboncoin', 'lbc-account:123', 'messages', 7, null); await f.ctx.robotLu('vestiaire', 'vc_compte', 'aimes', 4, 0); }
    dit(entrees(f.store, 'leboncoin', 'messages').length === 1, 'Leboncoin : 10 lectures identiques de messages ⇒ 1');
    dit(entrees(f.store, 'vestiaire', 'aimes').length === 1, 'Vestiaire : 10 lectures identiques de j’aime ⇒ 1');
    // 7. Il continue de naviguer pendant 2 h (une lecture toutes les 5 min) : jamais redit tant que rien ne change.
    // (la fausse mémoire peut copier : on relit l'objet rangé à chaque tour)
    const ki = () => Object.keys(f.store.vrmRobotLusDits || {}).find((x) => x.startsWith('vinted|boutique_a|annonces'));
    const recule = (vu, at) => { const d = f.store.vrmRobotLusDits; const k = ki(); d[k] = { ...d[k], vu, ...(at ? { at } : {}) }; f.store.vrmRobotLusDits = { ...d }; };
    for (let i = 0; i < 24; i++) { recule(Date.now() - 5 * 60000, Date.now() - (i + 1) * 5 * 60000); await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 50, 0); }
    dit(entrees(f.store, 'vinted', 'annonces').filter((x) => x.c === 'boutique_a').length === 4, '2 h de navigation, même état : jamais redit');
    // 8. Il revient après 40 min sans lecture (nouvelle visite) : dit une fois, pas deux.
    recule(Date.now() - 40 * 60000);
    await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 50, 0);
    await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 50, 0);
    dit(entrees(f.store, 'vinted', 'annonces').filter((x) => x.c === 'boutique_a').length === 5, 'nouvelle visite (40 min sans lecture) : dit une fois, pas deux');
  } catch (e) { if (String(e && e.message) !== 'stop') { ko++; console.log(`  ❌ a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
