// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE SIGNAL DE TRAVAIL DE L'EXTENSION (5 déc., chantier « échelle client », décision 4 du coordinateur)
//      node scripts/audit-signal-travail.cjs [--src background.js]
//
//  Le VRAI background.js (`_fond-vm.cjs`, fausse base à état). Une lecture scalaire des VERSIONS de `main`,
//  `vrm_repub_programme` et `vrm_reglages_auto` par réveil ; une ligne n'est relue que si SA version a bougé.
//   1. l'index des republications programmées : relu une fois, puis plus tant que sa version ne bouge pas ;
//   2. une programmation déposée par l'app (comparer-échanger : `rev` monte) ⇒ relue au tic suivant ;
//   3. l'HEURE due se juge à chaque tic sur l'index rangé : une attente qui arrive à échéance part sans relecture
//      de l'index (la ligne entière est alors lue, comme avant) ;
//   4. versions pas lues ⇒ l'index est relu comme avant (« pas su » ne vaut jamais « rien à faire ») ;
//   5. un réglage de `main` (`vinted_bleam`) : rangé, relu quand `main` change de `rev` ;
//   6. les tâches d'un même réveil partagent UNE lecture des versions ; un autre réveil la refait ;
//   7. un autre compte VRM dans ce navigateur ⇒ jamais le rangement de l'autre.
//  Aucune donnée réelle (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource(process.argv);
let ok = 0, ko = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); } };

function monter({ lectureKO = null } = {}) {
  let ko0 = lectureKO;
  const T0 = Date.parse('2026-12-05T10:00:00.000Z');
  const F = faireFond({ src: SRC, lectureKO: (u) => (ko0 ? ko0(decodeURIComponent(u)) : false), lignes: {
    main: { rev: 5, vinted_bleam: { comptes: { 1: { favMessages: 'a' } } } },
    vrm_repub_programme: { rev: 2, attentes: [{ uid: '1', at: new Date(T0 + 3600000).toISOString() }], programmes: {} },
    vrm_reglages_auto: { rev: 3, at: 1, cles: {} },
  } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', F.ctx);
  F.reveil = () => { F.ctx.__decalage = (F.ctx.__decalage || 0) + 5000; };
  F.lu = [];
  const avant = F.ctx.fetch;
  F.ctx.fetch = async (u, o) => { const url = decodeURIComponent(String(u)); if (/\/rest\/v1\/app_data/.test(url) && String((o && o.method) || 'GET') === 'GET') F.lu.push(url); return avant(u, o); };
  F.compte = (re) => F.lu.filter((u) => re.test(u)).length;
  F.poserKO = (f) => { ko0 = f; };
  F.T0 = T0;
  return F;
}
const IDX = /id=eq\.vrm_repub_programme&select=a:data->attentes/, FULL = /id=eq\.vrm_repub_programme&select=data/, VERS = /id=in\.\(main,vrm_repub_programme,vrm_reglages_auto\)/, BLEAM = /id=eq\.main&select=vinted_bleam/;

(async () => {
  console.log('Signal de travail de l’extension — ' + SRC);
  {
    const F = monter();
    if (typeof F.ctx.veilleRepubTick !== 'function' || typeof F.ctx.versionsLignesTravail !== 'function') { dit(false, '0 `veilleRepubTick` et `versionsLignesTravail` existent'); process.exit(1); }
    for (let i = 0; i < 5; i++) { F.reveil(); await F.ctx.veilleRepubTick(F.T0); }
    dit(F.compte(IDX) === 1 && F.compte(VERS) === 5, '1 cinq tics : l’index des programmations lu UNE fois, une lecture de versions par tic', { idx: F.compte(IDX), vers: F.compte(VERS) });
    // 2. L'app dépose une programmation (rev monte).
    F.lignes.vrm_repub_programme = { rev: 3, attentes: [{ uid: '1', at: new Date(F.T0 + 7200000).toISOString() }], programmes: {} };
    F.reveil(); await F.ctx.veilleRepubTick(F.T0);
    dit(F.compte(IDX) === 2, '2 l’app dépose une programmation (`rev` monte) ⇒ l’index relu au tic suivant', F.compte(IDX));
    // 3. L'heure arrive : sans relecture de l'index, la ligne entière est lue (le départ est jugé comme avant).
    const full0 = F.compte(FULL), idx0 = F.compte(IDX);
    F.reveil(); await F.ctx.veilleRepubTick(F.T0 + 7200000 + 1000);
    dit(F.compte(IDX) === idx0 && F.compte(FULL) === full0 + 1, '3 l’heure due se juge sur l’index rangé : l’attente échue lit la ligne entière, sans relire l’index', { idx: F.compte(IDX) - idx0, full: F.compte(FULL) - full0 });
    // 4. Versions pas lues ⇒ l'index est relu comme avant.
    F.poserKO((u) => VERS.test(u));
    const idx1 = F.compte(IDX);
    F.reveil(); await F.ctx.veilleRepubTick(F.T0);
    dit(F.compte(IDX) === idx1 + 1, '4 versions pas lues ⇒ l’index relu comme avant (jamais « rien à faire »)', F.compte(IDX) - idx1);
    F.poserKO(null);
    // 6. Un même réveil : une seule lecture des versions pour plusieurs tâches.
    const v0 = F.compte(VERS);
    F.reveil(); await Promise.all([F.ctx.veilleRepubTick(F.T0), F.ctx.lireMain(['vinted_bleam']), F.ctx.lireMain(['vinted_bleam'])]);
    dit(F.compte(VERS) === v0 + 1, '6 les tâches d’un même réveil partagent UNE lecture des versions', F.compte(VERS) - v0);
    // 8. L'extension écrit elle-même (comparer-échanger) puis relit dans le MÊME réveil : elle voit sa propre écriture.
    F.reveil(); await F.ctx.veilleRepubTick(F.T0);
    const i3 = F.compte(IDX);
    const w = await F.ctx.modifierLigneCas('vrm_repub_programme', (d) => Object.assign({}, d, { attentes: [{ uid: '1', at: new Date(F.T0 + 60000).toISOString() }] }));
    const full1 = F.compte(FULL);
    await F.ctx.veilleRepubTick(F.T0 + 120000);   // même réveil (moins de 3 s d'horloge), l'attente qu'elle vient de poser est échue
    dit(w === true && F.compte(IDX) === i3 + 1 && F.compte(FULL) === full1 + 1, '8 l’extension écrit puis relit dans le même réveil ⇒ elle voit SA nouvelle version (index relu, départ jugé)', { w, idx: F.compte(IDX) - i3, full: F.compte(FULL) - full1 });
    // 7. Un autre compte VRM.
    const i2 = F.compte(IDX);
    for (const kk of Object.keys(F.store)) if (kk === 'vrmCacheLignesTravail' || kk.startsWith('vrmCacheLignesTravail:')) F.store[kk] = Object.assign({}, F.store[kk], { owner: 'autre-compte-vrm' });   // (29 déc.) une clé par entrée
    F.reveil(); await F.ctx.veilleRepubTick(F.T0);
    dit(F.compte(IDX) === i2 + 1, '7 rangé par un autre compte VRM ⇒ relu (jamais le rangement de l’autre)', F.compte(IDX) - i2);
  }
  {
    const F = monter();
    const b = async () => { F.reveil(); const m = await F.ctx.lireMain(['vinted_bleam']); return m && m.vinted_bleam && m.vinted_bleam.comptes && m.vinted_bleam.comptes[1] ? m.vinted_bleam.comptes[1].favMessages : null; };
    const r1 = await b(), r2 = await b(), r3 = await b();
    dit(r1 === 'a' && r2 === 'a' && r3 === 'a' && F.compte(BLEAM) === 1, '5 un réglage de `main` rangé : lu une fois en trois réveils, la même valeur', { r: [r1, r2, r3], lus: F.compte(BLEAM) });
    F.lignes.main = { rev: 6, vinted_bleam: { comptes: { 1: { favMessages: 'b' } } } };
    dit(await b() === 'b' && F.compte(BLEAM) === 2, '5 `main` change de `rev` (l’app a écrit) ⇒ relu, la nouvelle valeur');
  }
  {
    // 10. `main` ABSENTE, puis créée par l'app (sans `rev`) dans le même réveil : jamais la valeur « absente » rangée.
    const F = monter();
    delete F.lignes.main;
    F.reveil();
    const m1 = await F.ctx.lireMain(['vinted_bleam']);
    F.lignes.main = { vinted_bleam: { comptes: { 1: { favMessages: 'neuf' } } } };
    const m2 = await F.ctx.lireMain(['vinted_bleam']);   // même réveil : le mémo des versions dit encore « absente »
    const v = m2 && m2.vinted_bleam && m2.vinted_bleam.comptes ? m2.vinted_bleam.comptes[1].favMessages : null;
    dit(v === 'neuf', '10 ligne absente puis créée dans le même réveil ⇒ relue (« absente » n’est jamais rangée)', { m1, v });
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log(e && e.stack); process.exit(1); });
