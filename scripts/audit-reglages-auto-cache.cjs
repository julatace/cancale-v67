// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA LIGNE DES RÉGLAGES (`vrm_reglages_auto`) RELUE PAR SONDE `rev`/`at` (5 déc., chantier « échelle client »)
//      node scripts/audit-reglages-auto-cache.cjs [--src background.js]
//
//  Le VRAI background.js (`_fond-vm.cjs`, fausse base À ÉTAT, projections appliquées). On juge `lireMain` (la porte
//  par laquelle chaque moteur lit ses réglages) :
//   1. deux lectures de suite : UNE lecture complète, puis une sonde (`rev`, `at`) — les octets tombent ;
//   2. la valeur rendue est la même que la lecture complète (rien d'inventé) ;
//   3. l'app change un réglage (comparer-et-échanger : `rev` monte) ⇒ la lecture suivante rend la NOUVELLE valeur ;
//   4. même `rev` mais `at` différent ⇒ relue (une ligne recréée ne se confond pas) ;
//   5. sonde ratée ⇒ `null` (« pas su » : le moteur ne fait rien), jamais la valeur rangée ;
//   6. un autre compte VRM dans ce navigateur ⇒ jamais le cache de l'autre ;
//   7. plus de 10 min ⇒ relue entière ; 8. ligne sans `rev` ⇒ jamais de cache ; 9. ligne supprimée ⇒ rien.
//  Aucune donnée réelle (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const vm = require('vm');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource(process.argv);
let ok = 0, ko = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); } };

const ligne = (rev, cadence, at = 1700000000000) => {
  const d = { v: 1, at, par: 'app', cles: { vinted_cadence: { actionsH: cadence }, vrm_prix_mini: {} } };
  for (let i = 0; i < 3000; i++) d.cles.vrm_prix_mini['N' + i] = { p: 10 + (i % 7), at: 1700000000000 };   // du volume inventé
  if (rev != null) d.rev = rev;
  return d;
};
function monter({ rev = 3, lectureKO = null } = {}) {
  let ko0 = lectureKO;
  const F = faireFond({ src: SRC, lignes: { main: { vinted_cadence: { actionsH: 1 } }, vrm_reglages_auto: ligne(rev, 50) }, lectureKO: (u) => (ko0 ? ko0(u) : false) });
  F.decaler = (ms) => { F.ctx.__decalage = (F.ctx.__decalage || 0) + ms; };
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', F.ctx);
  F.lectures = [];
  const avant = F.ctx.fetch;
  F.ctx.fetch = async (u, o) => {
    const url = decodeURIComponent(String(u));
    const lectureReglages = /rest\/v1\/app_data\?id=eq\.vrm_reglages_auto/.test(url);
    const sondeVersions = /rest\/v1\/app_data\?id=in\.\([^)]*vrm_reglages_auto[^)]*\)&select=id,r:data->>rev/.test(url);   // (5 déc.) le signal de travail : les versions groupées
    if ((lectureReglages || sondeVersions) && String((o && o.method) || 'GET') === 'GET') {
      const r = await avant(u, o); let n = 0; try { n = String(await r.text()).length; } catch (_) {}
      F.lectures.push({ complete: lectureReglages && /select=cles:data->cles/.test(url), sonde: sondeVersions, octets: n });
      return r;
    }
    return avant(u, o);
  };
  F.poserKO = (f) => { ko0 = f; };
  return F;
}
// Chaque lecture est un AUTRE réveil (au-delà des 3 s où les tâches d'un même réveil partagent la lecture des versions).
const cadence = async (F) => { F.decaler(4000); const m = await F.ctx.lireMain(['vinted_cadence']); return m === null ? null : (m.vinted_cadence || {}).actionsH; };

(async () => {
  console.log('Ligne des réglages relue par sonde — ' + SRC);
  {
    const F = monter();
    if (typeof F.ctx.lireMain !== 'function') { dit(false, '0 `lireMain` existe'); process.exit(1); }
    const v1 = await cadence(F), v2 = await cadence(F), v3 = await cadence(F);
    const c = F.lectures.filter((x) => x.complete).length, s = F.lectures.filter((x) => x.sonde).length;
    const oc = F.lectures.filter((x) => x.complete).map((x) => x.octets), os = F.lectures.filter((x) => x.sonde).map((x) => x.octets);
    dit(c === 1 && s === 3, '1 trois lectures de suite : UNE complète, trois sondes de versions (une par réveil)', F.lectures);
    dit(oc.length === 1 && os.length && os.every((n) => n * 20 < oc[0]), '1 une sonde coûte moins d’un vingtième de la lecture complète', { oc, os });
    dit(v1 === 50 && v2 === 50 && v3 === 50, '2 la valeur rendue est celle de la ligne', [v1, v2, v3]);
    // 3. L'app change la cadence (comparer-et-échanger : rev monte).
    F.lignes.vrm_reglages_auto = ligne(4, 80);
    dit(await cadence(F) === 80, '3 l’app change un réglage (`rev` monte) ⇒ la lecture suivante rend la nouvelle valeur');
    // 4. Même rev, autre `at` (ligne recréée) ⇒ relue.
    F.lignes.vrm_reglages_auto = ligne(4, 90, 1800000000000);
    dit(await cadence(F) === 90, '4 même `rev` mais `at` différent ⇒ relue entière');
    // 5. Sonde ratée ⇒ null.
    F.poserKO((u) => /vrm_reglages_auto/.test(decodeURIComponent(u)));
    dit(await cadence(F) === null, '5 sonde ratée ⇒ « pas su » (null), jamais la valeur rangée');
    F.poserKO(null);
    // 6. Un autre compte VRM.
    const n0 = F.lectures.filter((x) => x.complete).length;
    for (const kk of Object.keys(F.store)) if (kk === 'vrmCacheLignesTravail' || kk.startsWith('vrmCacheLignesTravail:')) F.store[kk] = Object.assign({}, F.store[kk], { owner: 'autre-compte-vrm' });   // (29 déc.) une clé par entrée   // rangé par un AUTRE compte VRM
    await cadence(F);
    dit(F.lectures.filter((x) => x.complete).length === n0 + 1, '6 un autre compte VRM ⇒ lecture complète (jamais le cache de l’autre)');
    // 7. Plus de 10 min.
    await cadence(F);
    const n1 = F.lectures.filter((x) => x.complete).length;
    F.decaler(11 * 60000);
    await cadence(F);
    dit(F.lectures.filter((x) => x.complete).length === n1 + 1, '7 plus de 10 min ⇒ relue entière');
    // 9. Ligne supprimée.
    delete F.lignes.vrm_reglages_auto;
    // (24 déc., <recul-relecture-regle>, accord de Julien) après 11 min de calme, les versions ne sont relues qu'au palier du
    //   recul (4 min AU PLUS) : le réveil suivant est pris APRÈS ce palier — la règle jugée (ligne supprimée ⇒ `main`) ne change pas.
    F.decaler(4 * 60000 + 4000);   // un autre réveil, au-delà du recul
    const m = await F.ctx.lireMain(['vinted_cadence']);
    dit(m && m.vinted_cadence && m.vinted_cadence.actionsH === 1, '9 ligne supprimée ⇒ plus de réglage rangé : la valeur de `main` (comme sans ligne)', m && m.vinted_cadence);
  }
  {
    const F = monter({ rev: null });
    await cadence(F); await cadence(F); await cadence(F);
    dit(F.lectures.filter((x) => x.complete).length === 3, '8 ligne sans `rev` ⇒ jamais de cache (relue entière à chaque fois)', F.lectures);
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log(e && e.stack); process.exit(1); });
