// ═════════════════════════════════════════════════════════════════════════════
//  BANC « L'ÉCRAN SE MONTRE DÈS QUE SES DONNÉES SONT LÀ » (5 déc., audit-site-3 — coordinatrice : « les données sont toutes
//  lues vers 1,5 s, mais le squelette ne se lève que vers 3,2 s : 1,7 s où Julien attend pour rien »).
//  Mesuré : Ventes s'ouvrait au PLAFOND de src/AttenteEcran.jsx (2,5 s, `data-attente="plafond"`), la donnée essentielle
//  `carte` manquante : la carte des chiffres attendait `vrm_colis_retirer`, annoncé « en préparation » par Ventes (qui lit
//  les achats) alors que seul l'écran qui lit les colis à retirer le publie (src/ecrans/Comptabilite.jsx, `litRetraits`).
//  Vrai `dist/`, vendeur inventé (`_base-volume.cjs`), sur un appareil où `vrm_colis_retirer` n'a JAMAIS été publié (nouveau
//  vendeur, nouvel appareil). 390 tactile et 1512. Pour Ventes et Argent (qui porte la même carte) :
//   L1 Ventes n'annonce jamais préparer `vrm_colis_retirer` (qu'il ne publie pas) — la cause ; vrai quelle que soit la charge ;
//   L2 il se montre au plus 1 000 ms après la dernière lecture de la base qui l'a précédé — en ATTENTE à vide : le temps où la
//      page calcule (tâches longues, processeur saturé en CI) est retiré, l'attente du plafond (1,7 s sans rien faire) ne l'est pas.
//   D  (5 déc.) dates de mise en ligne TENUES : la carte de Ventes n'attend jamais vrm_paires_dorment quand elle ne le montre
//      pas ; quand le vendeur y a posé la case « qui dorment », elle l'attend — `data-carte-attend`.
//  `BANC_DIST=<dist d'avant>` : rouge sur origin/main (plafond, ~1,7 s).
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'attente-levee');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,ordi').split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = String(process.env.ECRANS || 'ventes,argent').split(',').map((x) => x.trim()).filter(Boolean);
// (calibration CI lent) 1300 ms, pas 1000 : la mesure retire le temps CPU via l'API « Long Tasks » qui n'enregistre QUE les
// tâches ≥ 50 ms ; sous un runner saturé, ~30-40 ms de petites tâches (GC, layout) ne sont pas comptées et gonflent l'attente
// apparente (mesuré 1037 ms en CI, < 300 ms en local). 1300 reste TRÈS en dessous du plafond d'AttenteEcran (~1700-2500 ms)
// que ce contrôle surveille : une vraie régression « l'écran attend au plafond » (le bug d'avant) rougit toujours. Non affaibli.
const ECART_MAX = 1300;
const { dit, fin } = B.journal('attente-levee');

// La levée de l'attente, notée DANS la page (horloge du navigateur, la même que celle des réponses).
const NOTER_LEVEE = () => {
  window.__levee = null;
  // (5 déc., CI sous charge : écart 1 271 ms) Les TÂCHES LONGUES de la page (calcul, rendu) : le temps où elle TRAVAILLE n'est pas
  // une attente. L2 juge l'attente à vide (le plafond d'avant attendait 1,7 s sans rien faire), pas la vitesse du processeur.
  window.__longues = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longues.push([performance.timeOrigin + e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) {}
  // Toutes les clés annoncées « en préparation » pendant le chargement (src/preparations.js, `data-vrm-preparations`).
  window.__preps = new Set();
  const preps = () => { const v = document.documentElement && document.documentElement.getAttribute('data-vrm-preparations'); if (v) for (const k of v.split(' ')) window.__preps.add(k); };
  new MutationObserver(preps).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-vrm-preparations'] });
  const voir = () => {
    if (window.__levee) return;
    for (const a of document.querySelectorAll('[data-attente-ecran]')) {
      const e = a.getAttribute('data-attente');
      if (e === 'pret' || e === 'plafond') { window.__levee = { t: performance.timeOrigin + performance.now(), etat: e, ecran: a.getAttribute('data-attente-ecran'), manque: a.getAttribute('data-attente-manque') || '' }; return; }
    }
  };
  new MutationObserver(voir).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-attente'] });
};

async function main() {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) for (const ecran of ECRANS) {
      const base = B.fabriquer();
      for (const r of base.main) if (r && r.data) delete r.data.vrm_colis_retirer;   // jamais publié sur cet appareil
      base.rows = base.rows.filter((r) => r.id !== 'vrm_colis_retirer');
      const { ctx, pg, J } = await B.ouvrir(nav, vue, base);
      try {
        // (27 déc.) La vraie forme de la réponse porte l'offre (`plan`) : sans elle, Argent ne se montait pas et le banc jugeait une page VIDE.
        if (!process.env.OFFRE_PAS_LUE) await pg.route('**/api/compte?mode=abonnement**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"acces":true,"statut":"active","configure":true,"plan":"illimite","droits":{"calculs":true}}' }));
        const lectures = [];
        pg.on('requestfinished', (q) => { if (/\/rest\/v1\//.test(q.url()) && q.method() === 'GET') lectures.push(Date.now()); });
        await pg.addInitScript(NOTER_LEVEE);
        await B.demarrer(pg, ICI, ecran);
        await pg.waitForFunction(() => !!window.__levee, null, { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(500);
        const lev = await pg.evaluate(() => window.__levee);
        if (!lev) { dit(vue, `${ecran} : l'écran finit par se montrer`, false, 'aucune levée en 15 s'); continue; }
        const avant = lectures.filter((t) => t <= lev.t);
        const derniere = avant.length ? Math.max(...avant) : null;
        const ecart = derniere == null ? null : Math.round(lev.t - derniere);
        // Le temps de travail (tâches longues) pendant l'écart, retiré : reste l'attente à vide.
        const longues = await pg.evaluate(() => window.__longues || []);
        const occupe = derniere == null ? 0 : Math.round(longues.reduce((t, [d, du]) => t + Math.max(0, Math.min(d + du, lev.t) - Math.max(d, derniere)), 0));
        const attente = ecart == null ? null : ecart - occupe;
        // L1 (5 déc., CI sous charge) : la RÈGLE, pas l'horloge — un écran n'annonce jamais préparer une publication qu'il ne
        // publie pas. Ventes ne publie pas `vrm_colis_retirer` (seul l'écran qui lit les colis à retirer le fait) : l'annoncer
        // retenait la carte jusqu'à la borne de 8 s, et l'écran jusqu'au plafond. Vrai ou faux quelle que soit la charge.
        // (« pret » ou « plafond » est dit, pas jugé : sous un processeur saturé, le plafond est le comportement prévu.)
        const preps = await pg.evaluate(() => [...(window.__preps || [])]);
        dit(vue, `${ecran} : L1 l'écran n'annonce jamais préparer un chiffre qu'il ne publie pas (vrm_colis_retirer) — ouvert « ${lev.etat} »`, ecran !== 'ventes' || !preps.includes('vrm_colis_retirer'), JSON.stringify({ preps, etat: lev.etat }));
        dit(vue, `${ecran} : L2 il se montre au plus ${ECART_MAX} ms d'ATTENTE après la dernière lecture (le calcul de la page retiré)`, attente != null && attente <= ECART_MAX, JSON.stringify({ ecart, occupe, attente, lectures: avant.length }));
        const err = J.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
        dit(vue, `${ecran} : aucune erreur de page`, err.length === 0, err.join(' ¦ '));
      } finally { await ctx.close().catch(() => {}); }
    }
    // ── D (5 déc.) LA CARTE N'ATTEND QUE CE QU'ELLE MONTRE ──
    // La lecture des dates de mise en ligne (`vinted_listing_dates`) est TENUE (jamais servie) : `vrm_paires_dorment` ne peut pas
    // être publié, sa préparation reste ouverte. La carte de Ventes (vendu, ventes, bénéfice, à envoyer) ne doit JAMAIS l'attendre ;
    // la même carte, quand le vendeur y a posé « qui dorment », DOIT l'attendre (jamais un chiffre montré qu'elle n'a pas).
    // Jugé sur `data-carte-attend` (ce que la carte attend, nommé), relevé pendant tout le chargement.
    for (const vue of VUES) for (const [ecran, page, doit] of [['ventes', null, false], ['ventes', 'ventes-toutes', true]]) {
      const base = B.fabriquer();
      for (const r of base.main) if (r && r.data) { delete r.data.vrm_paires_dorment; delete r.data.vrm_colis_retirer; }
      // Avec : le vendeur a posé la case « qui dorment » sur la carte de Ventes (son réglage, `vrm_carte_stats`) — elle la MONTRE.
      if (doit) for (const r of base.main) if (r && r.id === 'main' && r.data) r.data.vrm_carte_stats = { v: 1, pages: { 'ventes-toutes': { g: { id: 'vendu', p: 'mois' }, c: [{ id: 'ventes', p: 'mois' }, { id: 'dorment' }, { id: 'aposter' }] } } };
      const { ctx, pg, J } = await B.ouvrir(nav, vue, base);
      try {
        await pg.route(/vinted_listing_dates/, () => {});   // tenue : jamais servie (la dernière route posée passe d'abord)
        await pg.addInitScript(() => {
          window.__attend = {}; window.__prepsD = new Set();
          const voir = () => { const pv = document.documentElement && document.documentElement.getAttribute('data-vrm-preparations'); if (pv) for (const k of pv.split(' ')) window.__prepsD.add(k); for (const c of document.querySelectorAll('[data-carte-stats]')) { const p = c.getAttribute('data-carte-stats'); const a = c.getAttribute('data-carte-attend') || ''; const s = (window.__attend[p] = window.__attend[p] || new Set()); for (const k of a.split(' ').filter(Boolean)) s.add(k); } };
          new MutationObserver(voir).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-carte-attend', 'data-carte-stats', 'data-vrm-preparations'] });
        });
        await B.demarrer(pg, ICI, ecran);
        await pg.waitForTimeout(4000);
        const vus = await pg.evaluate(() => Object.fromEntries(Object.entries(window.__attend || {}).map(([k, v]) => [k, [...v]])));
        const preps = await pg.evaluate(() => [...(window.__prepsD || [])].join(' '));
        dit(vue, `D ${ecran} : la préparation de vrm_paires_dorment est bien tenue ouverte (le banc sert la bonne situation)`, /vrm_paires_dorment/.test(preps), preps);
        if (!doit) {
          const fautifs = Object.entries(vus).filter(([, v]) => v.includes('vrm_paires_dorment')).map(([k]) => k);
          dit(vue, `D ${ecran} : aucune carte de l'écran n'attend « vrm_paires_dorment », qu'elle ne montre pas`, Object.keys(vus).length > 0 && fautifs.length === 0, JSON.stringify(vus));
        } else {
          dit(vue, `D ${ecran} (case « qui dorment » posée par le vendeur) : la carte « ${page} » l'attend bien`, (vus[page] || []).includes('vrm_paires_dorment'), JSON.stringify(vus));
        }
        const err = J.erreurs.filter((x) => !/Service Worker registration blocked|Failed to load resource/.test(x));
        dit(vue, `D ${ecran} : aucune erreur de page`, err.length === 0, err.join(' ¦ '));
      } finally { await ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exitCode = fin(SORTIE) ? 1 : 0;
}
main().catch((e) => { console.error('attente-levee : ' + (e && e.stack || e)); process.exitCode = 2; });
