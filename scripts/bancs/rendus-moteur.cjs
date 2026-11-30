// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE MOTEUR NE RECALCULE PAS POUR RIEN » (30 nov., lot S2b de docs/passation/2026-11-30-structure-donnees.md ;
//  récit : docs/passation/2026-11-30-structure-s2b.md).
//
//    npm run build && node scripts/bancs/rendus-moteur.cjs
//    BANC_PORT (défaut 4881) · VITESSE_DIST=<dist> · DETAIL=1
//    MUTATION=sans-egal : `__vrmSansPoseEgale` posé avant l'app (une pose ou un calcul au même contenu prend une identité
//              NEUVE, comme avant le lot) ⇒ le banc DOIT être rouge (sa preuve).
//
//  Base INVENTÉE (`_base-volume` par `vitesse.cjs`), 390 px tactile, processeur ×4, Ma journée, « appareil neuf » puis
//  « 2ᵉ ouverture ». Ce qui est compté jusqu'au calme :
//    · les rendus de `Comptabilite` et d'`AppCoeur` (crochet des outils de React, noms gardés par `displayName`) ;
//    · les recalculs des `useMemo` de `Comptabilite` (src/poseEgale.js `useMemoStable`, compteur posé par le banc SEUL :
//      `__vrmCalculsMoteur` — rien n'est compté chez le vendeur), ceux qui sont retombés sur le même contenu (identité
//      gardée) et les poses d'état au même contenu (gardées).
//    M1  le banc mesure : `Comptabilite` se rend au moins 3 fois, au moins 100 recalculs comptés ;
//    M2  des identités sont gardées (≥ 20 calculs ou poses retombés sur le même contenu) — sur main le compteur n'existe pas ;
//    M3  les recalculs de `Comptabilite` restent sous le plafond (`PLAFOND_CALCULS`, mesuré : ~600–800 avec le lot,
//        ~1 300 et plus sans — une identité neuve relance les calculs qui la lisent, en cascade) ;
//    M4  aucune erreur de page, l'écran s'affiche.
//  Il RAPPORTE (« un banc ne meurt pas ») : chaque contrôle est dit, sortie rouge s'il en manque un.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
if (!process.env.BANC_PORT && !process.env.PORT) process.env.BANC_PORT = '4881';
const V = require('./vitesse.cjs');

const MUTATION = process.env.MUTATION || '';
const PLAFOND_CALCULS = +(process.env.PLAFOND_CALCULS || 1000);
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

function crochet(sansEgal) {
  if (sansEgal) window.__vrmSansPoseEgale = true;
  window.__vrmCalculsMoteur = { faits: 0, gardes: 0, poses: 0 };
  const R = window.__vrmRendusMoteur = { n: 0, par: {}, vus: new WeakMap() };
  window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = { supportsFiber: true, renderers: new Map(), inject() { return 1; }, onScheduleFiberRoot() {}, onCommitFiberUnmount() {}, onPostCommitFiberRoot() {}, checkDCE() {},
    onCommitFiberRoot(_id, root) {
      R.n++; const pile = [root.current]; let vus = 0;
      while (pile.length && vus < 400000) { const f = pile.pop(); vus++;
        if (f.child) pile.push(f.child); if (f.sibling) pile.push(f.sibling);
        if (typeof f.type !== 'function') continue;
        const k = f.type.displayName; if (k !== 'Comptabilite' && k !== 'AppCoeur') continue;
        const a = f.alternate; const vu = R.vus.get(f) || (a && R.vus.get(a));
        if (vu ? (vu.p === f.memoizedProps && vu.s === f.memoizedState) : (a && a.memoizedProps === f.memoizedProps && a.memoizedState === f.memoizedState)) continue;
        const rec = { p: f.memoizedProps, s: f.memoizedState }; R.vus.set(f, rec); if (a) R.vus.set(a, rec);
        R.par[k] = (R.par[k] || 0) + 1; }
    } };
}
const releve = (pg) => pg.evaluate(() => {
  const R = window.__vrmRendusMoteur || { n: 0, par: {} }; const C = window.__vrmCalculsMoteur || null;
  const out = { n: R.n, par: { ...R.par }, calculs: C ? { ...C } : null };
  R.n = 0; R.par = {}; if (C) { C.faits = 0; C.gardes = 0; C.poses = 0; }
  return out;
});

(async () => {
  console.log(`Banc rendus-moteur${MUTATION ? ` (MUTATION=${MUTATION})` : ''} — Ma journée`);
  await V.demarrer();
  const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + V.PORT] });
  try {
    let prem = null;
    const r = await V.ouvrir(b, { width: 390, height: 844 }, 'journee', V.ECRANS[0][1], null, {
      cpu: 4, deuxieme: true, initScript: `(${crochet.toString()})(${MUTATION === 'sans-egal'})`,
      avantDeuxieme: async (pg) => { prem = await releve(pg); return prem; },
      apres: async (pg) => releve(pg),
    });
    for (const [nom, m, rr] of [['appareil neuf', prem, r], ['2ᵉ ouverture', r.apres, r.deuxieme]]) {
      const o = `Ma journée (${nom})`;
      if (!m || !rr) { dit(false, `${o} : mesuré`, 'pas de relevé'); continue; }
      const c = m.calculs || { faits: 0, gardes: 0, poses: 0 };
      console.log(`  ${o} : ${m.n} validations · AppCoeur ${m.par.AppCoeur || 0} rendus · Comptabilite ${m.par.Comptabilite || 0} rendus · ${c.faits} recalculs, dont ${c.gardes} au même contenu · ${c.poses} poses d'état au même contenu${m.calculs ? '' : ' (compteur absent)'}`);
      dit(rr.utile != null && !rr.errs.length && !(rr.lu && rr.lu.tombe), `${o} M4 : l'écran s'affiche, sans erreur de page`, (rr.errs || []).join(' | ').slice(0, 300));
      dit((m.par.Comptabilite || 0) >= 3 && c.faits >= 100, `${o} M1 : le banc mesure (Comptabilite ≥ 3 rendus, ≥ 100 recalculs)`, `${m.par.Comptabilite || 0} rendus, ${c.faits} recalculs`);
      dit(c.gardes + c.poses >= 20, `${o} M2 : des identités gardées (calculs ou poses au même contenu ≥ 20)`, String(c.gardes + c.poses));
      dit(c.faits > 0 && c.faits <= PLAFOND_CALCULS, `${o} M3 : recalculs de Comptabilite ≤ ${PLAFOND_CALCULS}`, String(c.faits));
    }
  } finally { await b.close(); await V.fermer(); }
  console.log(`\n${ko ? '❌' : '✅'} rendus-moteur : ${ok} contrôle(s) verts, ${ko} rouge(s)${MUTATION ? ` (mutation « ${MUTATION} » : rouge attendu)` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc arrêté : ' + (e && e.stack || e)); process.exit(1); });
