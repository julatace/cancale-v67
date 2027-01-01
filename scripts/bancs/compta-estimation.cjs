// Le design que voit Julien (VRM natif).
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
// ════════════════════════════════════════════════════════════════════════════
//  BANC « COMPTA : CHAQUE ANNÉE, LA LECTURE DES DATES ET L'ESTIMATION » (13 déc., lot compta-estimation)
//    node scripts/bancs/compta-estimation.cjs            (BANC_DIST=<dist> pour juger un autre build)
//  Chez un ami de Julien, Compta montrait une année 2025 VIDE : ses ventes finalisées attendaient leur date de
//  versement (lue une à une par l'extension). Le banc pose une publication INVENTÉE (`vinted_urssaf_mois`) en trois
//  états — rien de daté · en partie · tout daté — et vérifie, à 390 et 1512 px, en clair et en sombre :
//    · la carte « Tes ventes par année » est rendue, une rangée par année ;
//    · 2025 dit « N ventes datées sur M » (nombres dans data-cest-datees / data-cest-total-n) ;
//    · la part estimée est À PART : data-cest-est-c en centimes, « dont … estimés » écrit ;
//    · tout daté ⇒ data-cest-est-c = 0 et plus aucun « estimés » ;
//    · le toucher sur l'année ouvre ses mois, l'estimation au mois de la VENTE (data-cest-mois-est-c).
//  Un build d'avant (sans la carte) est ROUGE. Captures : SORTIE (par défaut <tmp>/vrm-bancs/compta-estimation).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// (1er janv. 2027) Le jeu se joue le 14 décembre 2026 (novembre à déclarer) : l'horloge est posée là, sinon en janvier la période demandée n'est plus la sienne.
process.env.FAUSSE_HEURE = process.env.FAUSSE_HEURE || '2026-12-14T09:00:00Z';
require('./_horloge-fausse.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const { fabriquer, repondre } = require('./_base-volume.cjs');
const R = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(R, 'dist');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'compta-estimation');
fs.mkdirSync(SORTIE, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.mjs': 'text/javascript', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let f = decodeURIComponent((q.url || '/').split('?')[0]); if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!p.startsWith(DIST) || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); });
let ko = 0, ok = 0;
const dit = (b, q, d = '') => { if (b) ok++; else ko++; console.log((b ? '  ✅ ' : '  ❌ ') + q + (d ? ' — ' + d : '')); };

// Des ventes INVENTÉES de 2025 (67, comme chez l'ami : le dépôt est public, aucune donnée réelle).
const VENTES = Array.from({ length: 67 }, (_, i) => ({ mois: 1 + (i % 12), eur: 20 + (i % 9) * 5 }));
const ym = (m) => `2025-${String(m).padStart(2, '0')}`;
// La publication telle que Ventes l'écrit, pour `nDatees` ventes datées (les plus récentes d'abord, comme l'extension).
function publication(nDatees, URSSAF = false) {
  const tri = VENTES.map((v, i) => ({ ...v, i })).sort((a, b) => b.mois - a.mois || b.i - a.i);
  const datees = tri.slice(0, nDatees), reste = tri.slice(nDatees);
  const mois = {};
  for (const v of datees) { const k = v.mois === 12 ? '2026-01' : ym(v.mois + 1); const m = mois[k] || (mois[k] = { ym: k, n: 0, ca: 0, par: { Vinted: { n: 0, ca: 0 } } }); m.n += 1; m.ca += v.eur; m.par.Vinted.n += 1; m.par.Vinted.ca += v.eur; }
  const estMois = {};
  for (const v of reste) { const q = estMois[ym(v.mois)] || (estMois[ym(v.mois)] = { n: 0, ca: 0 }); q.n += 1; q.ca += v.eur; }
  const ca = reste.reduce((t, v) => t + v.eur, 0);
  const parMois = Object.fromEntries(Object.entries(estMois).map(([k, q]) => [k, q.n]));
  const aDater = { n: reste.length, ca, par: reste.length ? { Vinted: { n: reste.length, ca } } : {},
    annees: reste.length ? { 2025: { n: reste.length, ca, par: { Vinted: { n: reste.length, ca } } } } : {},
    parMois, estMois, dateesAnnees: nDatees ? { 2025: nDatees } : {},
    raisons: {} };
  // Novembre 2026 (le mois que « Déclarer » demande au 14 déc.) : 3 ventes DATÉES (150 €) et 2 pas encore datées (90 €) —
  // le montant à déclarer reste 150 € (strict), « + 90,00 € estimés » se dit à côté.
  if (URSSAF) {
    mois['2026-11'] = { ym: '2026-11', n: 3, ca: 150, par: { Vinted: { n: 3, ca: 150 } } };
    aDater.n += 2; aDater.ca += 90; aDater.estMois = { ...aDater.estMois, '2026-11': { n: 2, ca: 90 } }; aDater.parMois = { ...aDater.parMois, '2026-11': 2 };
    aDater.annees = { ...aDater.annees, 2026: { n: 2, ca: 90, par: { Vinted: { n: 2, ca: 90 } } } };
  }
  return { at: Date.now(), mois: Object.values(mois).sort((a, b) => (a.ym < b.ym ? 1 : -1)), aDater, sources: { Vinted: 'lu', Leboncoin: 'lu', eBay: 'lu', Vestiaire: 'lu' },
    attendu: { datees: nDatees, total: 67, estC: Math.round(ca * 100), estN: reste.length } };
}
const ETATS = [['rien', 0], ['partiel', 12], ['tout', 67]];

(async () => {
  await new Promise((r) => srv.listen(0, r)); const U = 'http://localhost:' + srv.address().port;
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of [390, 1512]) for (const sombre of [true, false]) {
      const th = sombre ? 'sombre' : 'clair';
      const base = fabriquer({ volumeReel: true, annonces: 200 });
      const ctx = await nav.newContext({ viewport: { width: W, height: W < 600 ? 844 : 950 }, isMobile: W < 600, hasTouch: W < 600, locale: 'fr-FR', serviceWorkers: 'block' });
      const pg = await ctx.newPage();
      await pg.addInitScript((sombre) => { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vinted_regime', JSON.stringify('micro')); localStorage.setItem('vinted_urssaf_freq', JSON.stringify('mensuel')); localStorage.setItem('vinted_dark', sombre ? 'true' : 'false'); localStorage.setItem('vrm_apparence', JSON.stringify(sombre ? 'sombre' : 'clair')); }, sombre);
      await pg.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fallback() : r.abort()));
      await pg.route('**/rest/v1/**', async (route) => { const rq = route.request(); if (rq.method() !== 'GET') return route.fulfill({ status: 201, body: '[]', contentType: 'application/json' }); const h = await rq.allHeaders(); const rep = repondre(rq.url(), h.range, base); route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...(rep.headers || {}) }, body: JSON.stringify(rep.body) }); });
      await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: require('./_offre-servie.cjs').corpsApi(r.request().url(), '{"pret":true,"devices":1}') }));
      await pg.goto(U + '/?tab=compta'); await pg.waitForTimeout(12000);
      for (const [nom, n] of ETATS) {
        const P = publication(n);
        await pg.evaluate((v) => { const { attendu, ...ligne } = v; localStorage.setItem('vinted_urssaf_mois', JSON.stringify(ligne)); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vinted_urssaf_mois' } })); }, P);
        // (27 déc.) les années sont derrière « Plus d'analyses » : il l'ouvre, comme lui.
        { const plus = pg.locator('[data-q4-plus="analyses"][aria-expanded="false"]:visible').first(); await plus.waitFor({ timeout: 15000 }).catch(() => {}); if (await plus.count()) await plus.click().catch(() => {}); }
        await pg.waitForSelector('[data-cest-annee="2025"]', { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(800);
        const lu = await pg.evaluate(() => {
          const r = document.querySelector('[data-cest-annee="2025"]');
          if (!r) return null;
          return { txt: r.innerText.replace(/\s+/g, ' '), datees: r.getAttribute('data-cest-datees'), totalN: r.getAttribute('data-cest-total-n'), estC: r.getAttribute('data-cest-est-c'), estN: r.getAttribute('data-cest-est-n'), totalC: r.getAttribute('data-cest-total-c'), dateC: r.getAttribute('data-cest-date-c') };
        });
        const tag = `${W} px ${th} · ${nom}`;
        dit(!!lu, `${tag} : la rangée 2025 est rendue`);
        if (lu) {
          const A = P.attendu;
          dit(lu.estC === String(A.estC) && lu.estN === String(A.estN), `${tag} : estimé à part, ${A.estC} c sur ${A.estN} ventes`, `${lu.estC} c / ${lu.estN}`);
          dit(Number(lu.totalC) === Number(lu.dateC) + Number(lu.estC), `${tag} : total = daté + estimé`, `${lu.totalC} = ${lu.dateC} + ${lu.estC}`);
          if (A.estN > 0) {
            dit(lu.datees === String(A.datees) && lu.totalN === '67' && new RegExp(`${A.datees} ventes? datées? sur 67`).test(lu.txt), `${tag} : « ${A.datees} ventes datées sur 67 »`, lu.txt);
            dit(/dont .* estimés/.test(lu.txt), `${tag} : « dont … estimés » écrit`, lu.txt);
            dit(/lecture en cours|garde un onglet vinted\.fr ouvert|vinted\.fr ouvert/.test(lu.txt), `${tag} : où en est la lecture`, lu.txt);
          } else {
            dit(!/estim/.test(lu.txt) && /67 ventes datées/.test(lu.txt), `${tag} : tout daté, plus aucune estimation`, lu.txt);
          }
          dit(!/encaiss/i.test(lu.txt), `${tag} : jamais « encaissé »`);
        }
        if (nom === 'partiel') {
          const r = await pg.$('[data-cest-annee="2025"]');
          if (r) { await r.scrollIntoViewIfNeeded().catch(() => {}); await r.click().catch(() => {}); await pg.waitForTimeout(500); }
          const m = await pg.evaluate(() => { const x = document.querySelector('[data-cest-mois="2025-03"]'); return x ? { est: x.getAttribute('data-cest-mois-est-c'), n: x.getAttribute('data-cest-mois-est-n'), txt: x.innerText.replace(/\s+/g, ' ') } : null; });
          const attenduMars = Math.round(VENTES.filter((v, i) => v.mois === 3).reduce((t, v) => t + v.eur, 0) * 100);
          dit(m && m.est === String(attenduMars), `${W} px ${th} : mars 2025 porte l’estimation de SES ventes (${attenduMars} c)`, m ? `${m.est} · ${m.txt}` : 'pas de rangée');
          const carte = await pg.$('[data-ca-par-annee]');
          if (carte) { await carte.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); }
          await pg.screenshot({ path: path.join(SORTIE, `partiel-${W}-${th}.png`) });
          if (carte) await carte.screenshot({ path: path.join(SORTIE, `carte-${W}-${th}.png`) }).catch(() => {});
          if (r) { await r.click().catch(() => {}); await pg.waitForTimeout(300); }
        } else {
          const carte = await pg.$('[data-ca-par-annee]');
          if (carte) await carte.screenshot({ path: path.join(SORTIE, `${nom}-${W}-${th}.png`) }).catch(() => {});
        }
      }
      // URSSAF : le montant à déclarer de novembre 2026 reste STRICT (les ventes datées), l'estimation se dit À CÔTÉ.
      {
        const P = publication(12, true);
        await pg.evaluate((v) => { const { attendu, ...ligne } = v; localStorage.setItem('vinted_urssaf_mois', JSON.stringify(ligne)); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k: 'vinted_urssaf_mois' } })); }, P);
        const sel = `[data-v2-argent-nav] [data-section="declarer"]:visible, [data-arg-pages-v3] [data-section="declarer"]:visible, [data-arg-pilules] [data-section="declarer"]:visible`;
        if (await pg.locator('[data-arg-v4-feuille]:visible, [data-arg-v4-detail]:visible').count()) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400); }
        await pg.locator(sel).first().click({ timeout: 20000 }).catch(() => {});
        await require('./_cotisations.cjs').ouvrirPas(pg);
        await pg.waitForSelector('[data-arg-v4-estime-c], [data-urssaf-estime-c]', { timeout: 15000 }).catch(() => {});
        await pg.waitForTimeout(600);
        const u = await pg.evaluate(() => {
          const vis = (e) => !!e && e.checkVisibility();
          const est = [...document.querySelectorAll('[data-arg-v4-estime-c], [data-urssaf-estime-c]')].find(vis);
          const ca = [...document.querySelectorAll('[data-prevision-ca-v4], [data-urssaf-ligne="ca"]')].find((e) => vis(e) && (e.getAttribute('data-prevision-ca-v4') || e.getAttribute('data-eur')));
          return { est: est ? (est.getAttribute('data-arg-v4-estime-c') || est.getAttribute('data-urssaf-estime-c')) : null, estTxt: est ? est.innerText.replace(/\s+/g, ' ') : '',
            ca: ca ? (ca.getAttribute('data-prevision-ca-v4') || String(Math.round(Number(ca.getAttribute('data-eur')) * 100))) : null };
        });
        dit(u.est === '9000' && /\+ 90,00 € estimés/.test(u.estTxt), `${W} px ${th} : Déclarer dit « + 90,00 € estimés » à côté`, `${u.est} · ${u.estTxt}`);
        dit(u.ca === '15000', `${W} px ${th} : le montant à déclarer reste 150,00 € (strict, sans l’estimation)`, String(u.ca));
        await pg.screenshot({ path: path.join(SORTIE, `declarer-${W}-${th}.png`) });
      }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  console.log(ko ? `\n❌ compta-estimation : ${ko} rouge(s), ${ok} vert(s) — captures ${SORTIE}` : `\n✅ compta-estimation : ${ok} verts — captures ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
