// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE STOCKAGE DE L'APPAREIL LU UNE FOIS » (30 nov., lot S5 de docs/passation/2026-11-30-structure-donnees.md ;
//  récit : docs/passation/2026-11-30-structure-s5-s2a.md).
//
//    npm run build && node scripts/bancs/lectures-locales.cjs
//    BANC_PORT (défaut 4877) · VITESSE_DIST=<dist> (un autre build) · ECRANS=journee,ventes · DETAIL=1 (les clés les plus lues)
//    GELER=1 : la valeur gardée en mémoire est gelée en profondeur (`__vrmMemoireGelee`) — un appelant qui modifie un
//              niveau profond de ce qu'il a lu lève une erreur, rapportée ici (L5) ;
//    MUTATION=sans-oubli : l'enveloppe des écritures est retirée et l'évènement `storage` arrêté avant L3/L4 (la mémoire
//              n'est plus oubliée) ⇒ le banc DOIT être rouge (sa preuve).
//
//  Base INVENTÉE au volume de Julien (`_base-volume`, par `vitesse.cjs` : 7 comptes, ~1 200 annonces, fiches au poids
//  réel ; aucune `fx/`), 390 px tactile, processeur ×4 ; « appareil neuf » puis « 2ᵉ ouverture » (même onglet).
//  Une sonde posée AVANT l'app compte chaque `localStorage.getItem` (par clé) et chaque `JSON.parse` d'un texte de
//  plus de 20 Ko, de la navigation au calme.
//    L1  lectures `getItem` à l'ouverture ≤ 1 500 (sur main f06ed6d9e : ~15 000, dont `vinted_account_labels` ×8 600–10 500 ; après : ~450) ;
//    L2  aucune clé lue plus de 400 fois ;
//    L3  une écriture dans CET onglet (`setItem`, `removeItem`) puis une lecture rend la NOUVELLE valeur ;
//    L4  une écriture dans un AUTRE onglet (évènement `storage`) puis une lecture rend la nouvelle valeur ;
//    L5  modifier ce qu'on a lu ne change pas la lecture suivante ; aucune erreur de page (GELER=1 : aucune
//        modification profonde) ;
//    L6  un texte du stockage de plus de 20 Ko, INCHANGÉ, re-parsé au plus 10 fois en tout (sur main : les fiches ~45 fois).
//  Il RAPPORTE (« un banc ne meurt pas ») : chaque contrôle est dit, le code de sortie est rouge s'il en manque un.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
if (!process.env.BANC_PORT && !process.env.PORT) process.env.BANC_PORT = '4877';
const V = require('./vitesse.cjs');

const MUTATION = process.env.MUTATION || '';
const GELER = process.env.GELER === '1';
const SEUIL_GETITEM = 1500, SEUIL_CLE = 400, SEUIL_GROS = 10;
const ECRANS = (process.env.ECRANS || 'journee').split(',');
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

// La sonde : avant tout script de l'app.
function sonde(geler) {
  const P = Storage.prototype, get = P.getItem;
  const S = window.__lsSonde = { get: 0, cles: {}, gros: 0, grosCles: {}, orig: { setItem: P.setItem, removeItem: P.removeItem, clear: P.clear } };
  // Un texte de plus de 20 Ko rendu par le stockage est noté (longueur + début) : un `JSON.parse` du même texte est compté
  // pour SA clé — les autres (réponses de la base, IndexedDB) ne sont pas l'objet de ce banc.
  const grosTextes = new Map();
  P.getItem = function (k) { const v = get.call(this, k); if (this === window.localStorage) { S.get++; S.cles[k] = (S.cles[k] || 0) + 1; if (typeof v === 'string' && v.length > 20000) grosTextes.set(v.length + ':' + v.slice(0, 200), k); } return v; };
  const parse = JSON.parse;
  // `S.redits` : le MÊME texte (longueur + 200 premiers caractères) d'une clé parsé une fois de plus — du travail refait.
  const parses = new Map(); S.redits = 0; S.reditsCles = {};
  JSON.parse = function (t) { if (typeof t === 'string' && t.length > 20000) { const sig = t.length + ':' + t.slice(0, 200), k = grosTextes.get(sig); if (k) { S.gros++; S.grosCles[k] = (S.grosCles[k] || 0) + 1; const n = (parses.get(sig) || 0) + 1; parses.set(sig, n); if (n > 1) { S.redits++; S.reditsCles[k] = (S.reditsCles[k] || 0) + 1; } } } return parse.apply(this, arguments); };
  if (geler) window.__vrmMemoireGelee = true;
  // La mutation : le banc retire l'enveloppe et arrête `storage` (posé AVANT l'app : il passe devant tout écouteur).
  window.__lsBloquerStorage = false;
  window.addEventListener('storage', (e) => { if (window.__lsBloquerStorage) e.stopImmediatePropagation(); }, true);
}

const releve = (pg) => pg.evaluate(() => { const S = window.__lsSonde || {}; return { get: S.get, cles: S.cles, gros: S.gros, grosCles: S.grosCles, redits: S.redits, reditsCles: S.reditsCles, stats: window.__vrmMemoireLocale ? window.__vrmMemoireLocale.stats() : null }; });

// L3 à L5 dans la page déjà ouverte (et un 2ᵉ onglet du même navigateur pour L4).
async function invalidation(pg, mutation) {
  if (mutation) await pg.evaluate(() => { const P = Storage.prototype, o = window.__lsSonde.orig; P.setItem = o.setItem; P.removeItem = o.removeItem; P.clear = o.clear; window.__lsBloquerStorage = true; });
  const r = await pg.evaluate(() => {
    const L = window.__vrmMemoireLocale; if (!L) return { absent: true };
    const K = 'vrm_banc_lectures_locales', out = {};
    localStorage.setItem(K, JSON.stringify({ v: 1, l: [1] }));
    out.avant = JSON.stringify(L.lire(K));
    localStorage.setItem(K, JSON.stringify({ v: 2, l: [2] }));
    out.apresSet = JSON.stringify(L.lire(K));
    const a = L.lire(K); a.v = 99; a.ajout = true; if (Array.isArray(a.l)) a.l = [7];
    out.apresModif = JSON.stringify(L.lire(K));
    localStorage.removeItem(K);
    out.apresRemove = String(L.lire(K));
    // Une clé de l'app, lue à l'ouverture (les noms des comptes) : réécrite ici, relue.
    const N = 'vinted_account_labels', avantN = localStorage.getItem(N);
    L.lire(N);
    localStorage.setItem(N, JSON.stringify({ banc: 'Nom du banc' }));
    out.labels = JSON.stringify(L.lire(N));
    if (avantN == null) localStorage.removeItem(N); else localStorage.setItem(N, avantN);
    return out;
  });
  if (r.absent) return { absent: true };
  // L4 : un autre onglet écrit.
  // Un AUTRE document du même site (un cadre `srcdoc` : même origine, son propre `Storage.prototype`, celui que
  // l'enveloppe de l'app ne voit pas — comme un autre onglet) écrit : seul l'évènement `storage` prévient l'app.
  const K2 = 'vrm_banc_autre_onglet';
  r.ecritAutre = await pg.evaluate(async (K) => {
    localStorage.setItem(K, JSON.stringify('un')); window.__vrmMemoireLocale.lire(K);
    window.__lsEvts = []; window.addEventListener('storage', (e) => window.__lsEvts.push(e.key));
    const f = document.createElement('iframe'); f.srcdoc = '<p>autre</p>'; f.style.display = 'none';
    await new Promise((ok) => { f.onload = ok; document.body.appendChild(f); });
    f.contentWindow.localStorage.setItem(K, JSON.stringify('deux'));
    await new Promise((ok) => setTimeout(ok, 400));
    f.remove();
    return 'cadre';
  }, K2).catch((e) => 'échec : ' + String(e && e.message || e).slice(0, 120));
  r.autreOnglet = await pg.evaluate((K) => { const v = window.__vrmMemoireLocale.lire(K); localStorage.removeItem(K); return JSON.stringify(v); }, K2);
  r.evts = await pg.evaluate(() => (window.__lsEvts || []).join(','));
  return r;
}

(async () => {
  console.log(`Banc lectures-locales${MUTATION ? ` (MUTATION=${MUTATION})` : ''}${GELER ? ' (GELER=1)' : ''} — ${ECRANS.join(', ')}`);
  await V.demarrer();
  const b = await V.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--explicitly-allowed-ports=' + V.PORT] });
  try {
    for (const tab of ECRANS) {
      const attendre = tab === 'journee' ? V.ECRANS[0][1] : new Function('return document.querySelector("[data-n-onglets], [data-n-laterale]") && document.body.innerText.length > 200;');
      let prem = null;
      const r = await V.ouvrir(b, { width: 390, height: 844 }, tab, attendre, null, {
        cpu: 4, deuxieme: true, initScript: `(${sonde.toString()})(${GELER})`,
        avantDeuxieme: async (pg) => { prem = await releve(pg); return prem; },
        apres: async (pg) => ({ releve: await releve(pg), inval: await invalidation(pg, MUTATION === 'sans-oubli') }),
      });
      const ouvertures = [['appareil neuf', prem, r], ['2ᵉ ouverture', r.apres && r.apres.releve, r.deuxieme]];
      for (const [nom, m, rr] of ouvertures) {
        const o = `${tab} (${nom})`;
        if (!m || !rr) { dit(false, `${o} : mesuré`, 'pas de relevé'); continue; }
        const top = Object.entries(m.cles || {}).sort((a, x) => x[1] - a[1]);
        console.log(`  ${o} : ${m.get} getItem · ${top.length} clés · ${m.gros} JSON.parse > 20 Ko · plus lues : ${top.slice(0, process.env.DETAIL ? 15 : 4).map(([k, n]) => `${k}×${n}`).join(', ')}${m.stats ? ` · mémoire : ${m.stats.brut} lectures servies, ${m.stats.parse} parses, ${m.stats.oublis} oublis` : ''}`);
        dit(rr.utile != null && !rr.errs.length && !(rr.lu && rr.lu.tombe), `${o} : l'écran s'affiche, sans erreur de page`, (rr.errs || []).join(' | ').slice(0, 300));
        dit(m.get <= SEUIL_GETITEM, `${o} L1 : getItem ≤ ${SEUIL_GETITEM}`, String(m.get));
        dit(!top.length || top[0][1] <= SEUIL_CLE, `${o} L2 : aucune clé lue plus de ${SEUIL_CLE} fois`, top.length ? `${top[0][0]} ×${top[0][1]}` : '');
        const reTop = Object.entries(m.reditsCles || {}).sort((a, x) => x[1] - a[1]);
        dit(m.redits <= SEUIL_GROS, `${o} L6 : un texte du stockage de plus de 20 Ko INCHANGÉ re-parsé ≤ ${SEUIL_GROS} fois`, `${m.redits} (sur ${m.gros} parses) : ${reTop.map(([k, n]) => `${k} ×${n}`).join(', ')}`);
      }
      const inv = r.apres && r.apres.inval;
      if (!inv || inv.absent) { dit(false, `${tab} L3-L5 : la mémoire de l'appareil existe (window.__vrmMemoireLocale)`, 'absente'); continue; }
      dit(inv.avant === '{"v":1,"l":[1]}' && inv.apresSet === '{"v":2,"l":[2]}', `${tab} L3 : setItem dans cet onglet puis lecture ⇒ la nouvelle valeur`, `${inv.avant} → ${inv.apresSet}`);
      dit(inv.apresRemove === 'undefined', `${tab} L3 : removeItem puis lecture ⇒ absente`, inv.apresRemove);
      dit(inv.labels === '{"banc":"Nom du banc"}', `${tab} L3 : une clé de l'app (noms des comptes) réécrite puis relue ⇒ la nouvelle`, inv.labels);
      dit(inv.autreOnglet === '"deux"', `${tab} L4 : écrite par un autre onglet (storage) puis relue ⇒ la nouvelle`, `${inv.autreOnglet} (autre onglet : ${inv.ecritAutre} ; évènements vus : ${inv.evts || 'aucun'})`);
      dit(inv.apresModif === '{"v":2,"l":[2]}', `${tab} L5 : modifier ce qu'on a lu ne change pas la lecture suivante`, inv.apresModif);
    }
  } finally { await b.close(); await V.fermer(); }
  console.log(`\n${ko ? '❌' : '✅'} lectures-locales : ${ok} contrôle(s) verts, ${ko} rouge(s)${MUTATION ? ` (mutation « ${MUTATION} » : rouge attendu)` : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc arrêté : ' + (e && e.stack || e)); process.exit(1); });
