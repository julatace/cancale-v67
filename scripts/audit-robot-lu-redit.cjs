#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  5.728 (20 déc.) — Julien, sur vinted.fr : « le robot fait que me dire en permanence 49 annonces lues […] il faut pas
//  qu'il me dise toutes les secondes ». La même lecture (site, compte, sorte, même nombre, rien de neuf) n'est dite
//  qu'une fois par visite (30 min sans lecture = nouvelle visite) DANS LE FOND (`robotLu`, mémoire `vrmRobotLusDits` dans chrome.storage.local : tous les onglets, chaque nouvelle page,
//  fond redémarré) ; un nombre qui change ou des nouveaux se disent aussitôt.
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`), données inventées. Son cas exact : 20 lectures identiques de
//  49 annonces ⇒ UNE entrée ; une lecture avec +2 ⇒ une de plus ; Leboncoin et Vestiaire pareil.
//  ⚠️ 26 déc. (<robot-parle-vrai>) : plus strict — sans rien de NEUF, rien n'est dit du tout.
//    node scripts/audit-robot-lu-redit.cjs [--src f] [--mutation nom | --prouve]
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  // une lecture sans rien de neuf se redit (le cas de Julien)
  garde: [[`      if (!(nvOk > 0) || !ROBOT_LUS_DIRE.includes(sorte)) return false;`, `      if (!ROBOT_LUS_DIRE.includes(sorte)) return false;`]],
  // toutes les sortes se disent (« +2 annonces » qu'il vient de publier)
  sortes: [[`!(nvOk > 0) || !ROBOT_LUS_DIRE.includes(sorte)`, `!(nvOk > 0)`]],
  // les nouveaux ne passent plus la garde
  nouveaux: [[`      if (!(nvOk > 0) || !ROBOT_LUS_DIRE`, `      if (nvOk > 0 || !ROBOT_LUS_DIRE`]],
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
    // 26 déc. (<robot-parle-vrai>, Julien : « il dit beaucoup de la merde ») : une lecture sans rien de NEUF ne se dit plus du tout ;
    //   seul le nombre de nouveaux d'une sorte qui compte (vente, offre, bordereau, code, personne intéressée) est dit, une fois.
    const n = (p, s) => entrees(f.store, p, s).length;
    // 1. Son cas : 20 lectures identiques de 49 annonces, nouveaux pas sus (« +— »), comme une page vinted.fr rechargée.
    for (let i = 0; i < 20; i++) await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 49, null);
    dit(n('vinted', 'annonces') === 0, '20 lectures identiques de 49 annonces ⇒ aucune phrase', `${n('vinted', 'annonces')} entrées`);
    // 2. Le fond redémarre (nouveau worker, même chrome.storage.local) : toujours tu.
    f = faireFond({ src: SRC, store: f.store });
    await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 50, 0); await f.ctx.robotLu('vinted', 'boutique_a', 'annonces', 51, 2);
    dit(n('vinted', 'annonces') === 0, 'annonces : ni un nombre qui bouge ni « +2 » (il vient de les publier)');
    // 3. Des ventes : le point de départ et une relecture se taisent, 2 nouvelles se disent, une fois.
    await f.ctx.robotLu('vinted', 'boutique_a', 'ventes', 30, null); await f.ctx.robotLu('vinted', 'boutique_a', 'ventes', 30, 0);
    dit(n('vinted', 'ventes') === 0, 'ventes relues sans rien de neuf ⇒ rien');
    await f.ctx.robotLu('vinted', 'boutique_a', 'ventes', 32, 2); await f.ctx.robotLu('vinted', 'boutique_a', 'ventes', 32, 0);
    dit(n('vinted', 'ventes') === 1 && entrees(f.store, 'vinted', 'ventes')[0].nv === 2, '2 nouvelles ventes ⇒ dites une fois, puis tu', JSON.stringify(entrees(f.store, 'vinted', 'ventes')));
    await f.ctx.robotLu('vinted', 'boutique_a', 'ventes', 32, 1);
    dit(n('vinted', 'ventes') === 2, 'même nombre avec 1 nouvelle (une partie, une arrivée) ⇒ dit');
    // 4. Leboncoin et Vestiaire : même règle.
    for (let i = 0; i < 10; i++) { await f.ctx.robotLu('leboncoin', 'lbc-account:123', 'messages', 7, null); await f.ctx.robotLu('vestiaire', 'vc_compte', 'aimes', 4, 0); }
    dit(n('leboncoin', 'messages') === 0 && n('vestiaire', 'aimes') === 0, 'Leboncoin (messages), Vestiaire (j’aime) : 10 lectures identiques ⇒ rien');
    await f.ctx.robotLu('vestiaire', 'vc_compte', 'aimes', 5, 1);
    dit(n('vestiaire', 'aimes') === 1, 'une NOUVELLE personne intéressée ⇒ dite');
    // 5. Il navigue 2 h (une lecture toutes les 5 min), puis revient : rien tant que rien n'est neuf.
    for (let i = 0; i < 24; i++) await f.ctx.robotLu('vinted', 'boutique_a', 'ventes', 32, 0);
    dit(n('vinted', 'ventes') === 2, '2 h de navigation, même état : jamais redit');
  } catch (e) { if (String(e && e.message) !== 'stop') { ko++; console.log(`  ❌ a levé : ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e}`); } }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
