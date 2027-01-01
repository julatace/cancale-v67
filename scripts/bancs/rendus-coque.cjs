// ════════════════════════════════════════════════════════════════════════════
//  BANC « LA COQUE NE SE REND PAS POUR RIEN » (30 nov., lot S2a de docs/passation/2026-11-30-structure-donnees.md ;
//  récit : docs/passation/2026-11-30-structure-s5-s2a.md).
//
//    npm run build && node scripts/bancs/rendus-coque.cjs
//    BANC_PORT (défaut 4879) · VITESSE_DIST=<dist> · ECRANS=journee,ventes · DETAIL=1 · BANC_CPU (défaut 4) : le ralenti du processeur
//    MUTATION=sans-memo : `__vrmSansMemoCoque` posé avant l'app (la comparaison de `memoCoque` dit toujours « changé »,
//              comme avant le lot) ⇒ le banc DOIT être rouge (sa preuve).
//
//  Base INVENTÉE (`_base-volume` par `vitesse.cjs`), 390 px tactile, processeur ×4, « appareil neuf » puis « 2ᵉ ouverture ».
//  Le crochet des outils de React compte, par composant, les rendus RÉELS jusqu'au calme : une fibre est rendue quand ses
//  props ou son état ne sont plus ceux que le banc avait VUS pour elle (une fibre sautée par `React.memo` reste partagée
//  d'une validation à l'autre : comparée à son `alternate`, plus ancien, elle serait comptée à tort). Les noms sont ceux
//  que `memoCoque(X, 'X')` garde au build minifié (`displayName`).
//    C1  `AppCoeur` se rend au moins 4 fois (le banc mesure bien quelque chose) ;
//    C2  chaque hôte sans données (feuilles, pilules, confirmations…) : au plus 3 rendus par ouverture (`ArgentAVenirHote`
//        lit le contexte des chiffres du jour : il les suit, il n'est pas jugé ici)
//        (sur main 00a5b4a7 : autant que `AppCoeur`, 8 à 14) ;
//    C3  la barre du bas, la tête (`TeteNative`) et `EtatActions` : moins de rendus que `AppCoeur` (ils ne suivent que leurs données) ;
//    C4  aucune erreur de page, l'écran s'affiche.
//  Il RAPPORTE (« un banc ne meurt pas ») : chaque contrôle est dit, sortie rouge s'il en manque un.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
if (!process.env.BANC_PORT && !process.env.PORT) process.env.BANC_PORT = '4879';
const V = require('./vitesse.cjs');

const MUTATION = process.env.MUTATION || '';
const ECRANS = (process.env.ECRANS || 'journee').split(',');
const HOTES = ['ConfirmHost', 'Toaster', 'NouveauxNumerosHost', 'RepublieeHost', 'HoteRappels', 'DefilementPartout', 'LiaisonCoque', 'GaleriePopsCoque', 'AtelierArriveeCoque', 'RattrapageNumerosRanges', 'SuiviTravailCoque', 'PastillePresentation', 'TitreDocument'];
const SUIVIS = ['BottomBar', 'EtatActions', 'TeteNative'];
const RAPPORTES = ['MenuProfilCoque'];   // dits, pas jugés
const PLAFOND_HOTE = 3;
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

function crochet(sansMemo) {
  if (sansMemo) window.__vrmSansMemoCoque = true;
  const R = window.__vrmRendusCoque = { n: 0, par: {}, vus: new WeakMap() };
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, renderers: new Map(), inject() { return 1; }, onScheduleFiberRoot() {}, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {},
    onCommitFiberRoot(_id, root) {
      R.n++; const pile = [root.current]; let vus = 0;
      while (pile.length && vus < 400000) { const f = pile.pop(); vus++;
        if (f.child) pile.push(f.child); if (f.sibling) pile.push(f.sibling);
        if (typeof f.type !== 'function') continue;
        const k = f.type.displayName; if (!k) continue;
        const a = f.alternate; const vu = R.vus.get(f) || (a && R.vus.get(a));
        if (vu ? (vu.p === f.memoizedProps && vu.s === f.memoizedState) : (a && a.memoizedProps === f.memoizedProps && a.memoizedState === f.memoizedState)) continue;
        const rec = { p: f.memoizedProps, s: f.memoizedState }; R.vus.set(f, rec); if (a) R.vus.set(a, rec);
        R.par[k] = (R.par[k] || 0) + 1; }
    } };
}
const releve = (pg) => pg.evaluate(() => { const R = window.__vrmRendusCoque || { n: 0, par: {} }; const out = { n: R.n, par: { ...R.par } }; R.n = 0; R.par = {}; return out; });

(async () => {
  console.log(`Banc rendus-coque${MUTATION ? ` (MUTATION=${MUTATION})` : ''} — ${ECRANS.join(', ')}`);
  await V.demarrer();
  const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + V.PORT] });
  try {
    for (const tab of ECRANS) {
      const attendre = tab === 'journee' ? V.ECRANS[0][1] : new Function('return document.querySelector("[data-n-onglets], [data-n-laterale]") && document.body.innerText.length > 200;');
      let prem = null;
      const r = await V.ouvrir(b, { width: 390, height: 844 }, tab, attendre, null, {
        cpu: Number(process.env.BANC_CPU || 4), deuxieme: true, initScript: `(${crochet.toString()})(${MUTATION === 'sans-memo'})`,
        avantDeuxieme: async (pg) => { prem = await releve(pg); return prem; },
        apres: async (pg) => releve(pg),
      });
      for (const [nom, m, rr] of [['appareil neuf', prem, r], ['2ᵉ ouverture', r.apres, r.deuxieme]]) {
        const o = `${tab} (${nom})`;
        if (!m || !rr) { dit(false, `${o} : mesuré`, 'pas de relevé'); continue; }
        const n = (k) => m.par[k] || 0;
        console.log(`  ${o} : ${m.n} validations · AppCoeur ${n('AppCoeur')} · ${[...SUIVIS, ...RAPPORTES, ...HOTES].map((k) => `${k} ${n(k)}`).join(' · ')}`);
        console.log(`    écran (copie comprise) à ${rr.utile} ms${rr.coque && rr === r.deuxieme ? ` · coque de l'app à ${rr.coque} ms` : ''}`);
        if (process.env.DETAIL) console.log('    ' + Object.entries(m.par).sort((a, x) => x[1] - a[1]).slice(0, 40).map(([k, v]) => `${k} ${v}`).join(' · '));
        dit(rr.utile != null && !rr.errs.length && !(rr.lu && rr.lu.tombe), `${o} C4 : l'écran s'affiche, sans erreur de page`, (rr.errs || []).join(' | ').slice(0, 300));
        dit(n('AppCoeur') >= 4, `${o} C1 : AppCoeur se rend au moins 4 fois (le banc mesure)`, String(n('AppCoeur')));
        const trop = HOTES.filter((k) => n(k) > PLAFOND_HOTE);
        dit(!trop.length, `${o} C2 : chaque hôte de la coque ≤ ${PLAFOND_HOTE} rendus`, trop.map((k) => `${k} ${n(k)}`).join(', ') || 'aucun au-dessus');
        for (const k of SUIVIS) dit(n(k) < n('AppCoeur'), `${o} C3 : ${k} se rend moins que AppCoeur`, `${n(k)} / ${n('AppCoeur')}`);
      }
    }
  } finally { await b.close(); await V.fermer(); }
  console.log(`\n${ko ? '❌' : '✅'} rendus-coque : ${ok} contrôle(s) verts, ${ko} rouge(s)${MUTATION ? ` (mutation « ${MUTATION} » : rouge attendu)` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc arrêté : ' + (e && e.stack || e)); process.exit(1); });
