// ════════════════════════════════════════════════════════════════════════════
//  BANC « À L'OUVERTURE, ON NE LIT QUE CE QUE L'ÉCRAN MONTRE » (10 déc. 2026, lot chargement-rapide)
//
//  Julien (10 déc.) : « Ne cherche pas forcément toutes les pages : tu cherches seulement les informations qu'on voit, et au
//  fur et à mesure ça doit charger. » Règle : src/lecturesEcran.js (`LECTURES_ECRAN` : chaque lot de lectures et les écrans
//  qui le montrent dès leur ouverture).
//
//  Pour chaque écran principal, ouvert à 390 px tactile sur la base inventée au volume réel (`_base-volume`, la mesure de
//  `vitesse.cjs` : ses lectures datées, son réseau simulé), « appareil neuf » puis « 2ᵉ ouverture » (page rechargée) :
//    · L1 · aucune lecture d'un lot qu'un AUTRE écran seul montre ne part AVANT que l'écran ouvert soit montré
//           (`[data-attente="pret"|"plafond"]`) — chaque lot est reconnu à ses adresses (`SIGNATURES`, ci-dessous) ;
//    · L2 · ces lectures partent quand même ensuite (rien n'est perdu : la cloche est calculée, les têtes lues) ;
//    · le PASSAGE de la cloche (src/App.jsx) est daté par sa marque `vrm:cloche-passe` : ailleurs qu'Aujourd'hui, il part
//      après « montré » (L1) et il est fait (L2). `LECTURES_DETAIL=1` imprime aussi le journal de la règle
//      (`window.__vrmJournalLecturesEcran` : onglet, montré, lots retenus / libérés / au plafond) ;
//  et il RAPPORTE : lectures parties avant « montré », total jusqu'au calme, temps jusqu'à « montré ».
//
//  ⚠️ Les adresses qui ne sont lues QUE par un lot (signatures, mesurées sur la base du banc) : `SIGNATURES`. Une adresse
//  partagée avec l'écran lui-même ne prouverait rien : elle n'est pas une signature.
//
//    npm run build && node scripts/bancs/lectures-ouverture.cjs   (ECRANS=journee,ventes · OUVERTURES=neuf,deuxieme
//      · BANC_DIST=<dist> · LECTURES_DETAIL=1 · JSON=<fichier>)
//  Mutation (sa preuve) : `MUTATION=tout` pose `window.__vrmMutationLecturesEcran='tout'` — tout part dès l'ouverture,
//  comme avant le lot : L1 DOIT être rouge sur les écrans autres qu'Aujourd'hui.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
if (process.env.BANC_DIST && !process.env.VITESSE_DIST) process.env.VITESSE_DIST = process.env.BANC_DIST;
if (!process.env.VITESSE_CPU) process.env.VITESSE_CPU = '1';
if (!process.env.BANC_PORT) process.env.BANC_PORT = String(24000 + Math.floor(Math.random() * 4000));
const V = require('./vitesse.cjs');

const SIGNATURES = {
  // La pastille de la cloche (`push_journal`) ; le PASSAGE de la cloche, lui, est daté par sa marque `vrm:cloche-passe`.
  cloche: [/^app_data\?id=eq\.push_journal(_lu)?&/],
  veille: [/^app_data\?id=eq\.vrm_(veille_chiffres|controle_nuit|controle_installation)&/],
  relances: [/^app_data\?id=like\.vrm_relances_/],
  arrivee: [/^app_data\?id=like\.capte_journal_/],
  tetesJournee: [/^app_data\?id=like\.mr_colis_/],
};
// Recopie de src/lecturesEcran.js (vérifiée au lancement : le banc lit le module).
let LECTURES_ECRAN = null, PLAFOND_MS = 0;
const texte = (re) => new Function(`return ${re}.test(document.body.innerText) || /pas pu s'afficher/.test(document.body.innerText);`);
const ECRANS = [
  ['journee', V.ECRANS[0][1]],
  ['ventes', texte('/vente/i')],
  ['annonces', texte('/annonce|en ligne/i')],
  ['achats', texte('/achat/i')],
  ['garage', texte('/stock|étagère|meuble|rang/i')],
  ['messages', texte('/message|offre/i')],
  ['compta', texte('/argent|bénéfice|déclar|vendu/i')],
];
const VOULUS = process.env.ECRANS ? process.env.ECRANS.split(',') : null;
const OUV = String(process.env.OUVERTURES || 'neuf,deuxieme').split(',');
const MUTATION = process.env.MUTATION || '';
let ko = 0;
const dit = (c, m) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m); };
const chemin = (u) => decodeURIComponent(String(u).replace(/^https?:\/\/[^/]+\/rest\/v1\//, ''));
const lotDe = (u) => { const c = chemin(u); for (const [lot, l] of Object.entries(SIGNATURES)) if (l.some((re) => re.test(c))) return lot; return null; };

// « Montré » : l'heure (Date.now, même horloge que `debutAbs` des lectures) où l'écran ouvert est montré.
const sondeMontre = () => {
  window.__vrmMontre = null; window.__vrmMontrePerf = null; window.__vrmJournalLecturesEcran = [];
  const voir = () => { if (window.__vrmMontre == null && document.querySelector('.vrm-main [data-attente="pret"], .vrm-main [data-attente="plafond"]')) { window.__vrmMontre = Date.now(); window.__vrmMontrePerf = Math.round(performance.now()); } };
  document.addEventListener('DOMContentLoaded', () => { voir(); new MutationObserver(voir).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-attente'] }); });
};

const relever = (pg) => pg.evaluate(() => ({ montre: window.__vrmMontre, montrePerf: window.__vrmMontrePerf, journal: window.__vrmJournalLecturesEcran || [],
  cloche: (performance.getEntriesByName('vrm:cloche-passe')[0] || {}).startTime }));
function juger(nom, cle, r, rel, t0Abs) {
  const montreAbs = rel && rel.montre;
  const gets = r.req.filter((x) => x.m === 'GET');
  const montre = montreAbs != null ? montreAbs - t0Abs : null;
  const avant = gets.filter((x) => montre == null || x.debut < montre);
  // L'instant où l'app dit CET onglet (journal de la règle, `performance.now`), ramené à l'horloge des lectures. Un lien
  // `?tab=` que la coque ouvre d'abord sur un autre onglet (mesuré : `?tab=garage` passe par Aujourd'hui ~1,4 s) : ce qui part
  // AVANT appartient à l'onglet d'alors — rapporté (`horsOnglet`), pas jugé.
  const j0 = ((rel && rel.journal) || []).find((e) => e.quoi === 'ecran' && e.x === nom);
  const ecranA = j0 && rel.montrePerf != null && montre != null ? montre - (rel.montrePerf - j0.t) : 0;
  const parLot = {};
  for (const x of gets) { const l = lotDe(x.url); if (!l) continue; const p = (parLot[l] = parLot[l] || { avant: 0, apres: 0, horsOnglet: 0 }); if (x.debut < ecranA) p.horsOnglet++; else if (montre == null || x.debut < montre) p.avant++; else p.apres++; }
  console.log(`  ${nom.padEnd(9)} ${cle.padEnd(8)}${ecranA ? ` onglet ${ecranA} ms ·` : ''} montré ${String(montre ?? '—').padStart(6)} ms · ${String(avant.length).padStart(3)} lectures avant · ${String(gets.length).padStart(3)} jusqu'au calme · lots ${JSON.stringify(parLot)}`);
  if (process.env.LECTURES_DETAIL) for (const x of [...gets].sort((a, b) => a.debut - b.debut)) console.log(`      ${montre != null && x.debut >= montre ? '·' : '!'} ${String(x.debut).padStart(6)} ${chemin(x.url).slice(0, 150)}`);
  dit(montre != null, `${nom} ${cle} : l'écran est montré`);
  for (const lot of Object.keys(SIGNATURES)) {
    const montrePar = LECTURES_ECRAN[lot] || [];
    const p = parLot[lot] || { avant: 0, apres: 0, horsOnglet: 0 };
    if (!montrePar.includes(nom)) {
      // Au plafond de la règle (`PLAFOND_MS` après l'onglet, l'écran pas encore montré) le lot part : c'est voulu (rien n'attend
      // sans fin) — accepté seulement si le journal dit « plafond » pour CE lot et que l'écran a vraiment tardé au-delà.
      const auPlafond = p.avant > 0 && ((rel && rel.journal) || []).some((e) => e.quoi === 'plafond' && e.x === lot) && montre != null && montre - ecranA > PLAFOND_MS;
      dit(p.avant === 0 || auPlafond, `L1 ${nom} ${cle} : le lot « ${lot} » (montré par ${montrePar.join(', ')}) ne part pas avant l'écran (${p.avant} lecture(s) avant${auPlafond ? `, parties au plafond de ${PLAFOND_MS} ms : écran montré ${montre - ecranA} ms après l'onglet` : ''})`);
      // L2 : la pastille se lit une fois l'écran montré. Les têtes ne partent qu'à une ouverture SUIVANTE (comptes connus).
      if (lot === 'cloche') dit(p.apres + p.horsOnglet + p.avant > 0, `L2 ${nom} ${cle} : le lot « ${lot} » part ensuite (${p.apres} lecture(s))`);
    }
  }
  // Le passage de la cloche (sa marque) : après l'écran montré, ailleurs qu'Aujourd'hui ; toujours fait (L2).
  const cl = rel && rel.cloche != null ? Math.round(rel.cloche) : null;
  if (!(LECTURES_ECRAN.cloche || []).includes(nom)) {
    dit(cl != null, `L2 ${nom} ${cle} : le passage de la cloche est fait (${cl ?? '—'} ms)`);
    dit(cl == null || (rel.montrePerf != null && cl >= rel.montrePerf - 50), `L1 ${nom} ${cle} : le passage de la cloche part après l'écran montré (cloche ${cl ?? '—'} ms, montré ${rel && rel.montrePerf} ms)`);
  }
  // Le journal de la règle : l'onglet dit, « montré » dit, puis seulement les lots libérés.
  const j = (rel && rel.journal) || [];
  if (process.env.LECTURES_DETAIL) console.log('      journal : ' + j.map((e) => `${e.t} ${e.quoi} ${e.x}`).join(' · '));
  return { montre, avant: avant.length, total: gets.length, parLot, cloche: cl, montrePerf: rel && rel.montrePerf };
}

(async () => {
  ({ LECTURES_ECRAN, PLAFOND_MS } = await import(path.join(__dirname, '..', '..', 'src', 'lecturesEcran.js')));
  await V.demarrer();
  const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + V.PORT] });
  const res = {};
  for (const [nom, att] of ECRANS) {
    if (VOULUS && !VOULUS.includes(nom)) continue;
    let t0n = 0, t0d = 0;   // les t0 de `ouvrir` (Date.now), reçus par `pendant`
    const initScript = MUTATION === 'tout' ? `(${sondeMontre})(); window.__vrmMutationLecturesEcran='tout';` : `(${sondeMontre})();`;
    const r = await V.ouvrir(b, { width: 390, height: 844 }, nom, att, null, {
      memoire: false, deuxieme: OUV.includes('deuxieme'), fenetre: { auMoins: 15000, auPlus: 40000 }, initScript,
      pendant: async (pg, t0, quand) => { if (quand === 'deuxieme') t0d = t0; else t0n = t0; return null; },
      avantDeuxieme: relever,
      apres: relever,
    });
    res[nom] = {};
    // `ouvrir` date chaque lecture depuis SON t0 (Date.now), celui qu'il passe à `pendant` : « montré » est daté pareil.
    if (OUV.includes('neuf')) res[nom].neuf = juger(nom, 'neuf', r, OUV.includes('deuxieme') ? r.avantDeuxieme : r.apres, t0n);
    if (OUV.includes('deuxieme') && r.deuxieme) res[nom].deuxieme = juger(nom, '2e', r.deuxieme, r.apres, t0d);
  }
  if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(res, null, 1));
  await b.close(); await V.fermer();
  console.log(ko ? `\n❌ ${ko} défaut(s)` : '\n✅ aucune lecture d\'un autre écran avant l\'écran montré');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
