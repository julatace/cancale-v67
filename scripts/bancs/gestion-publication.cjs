// (26 déc., ro-gestion) L'APP PUBLIE LE DÉTAIL QUE LE PANNEAU LIT, ET REPREND CE QUE LE PANNEAU A POSÉ. Le vrai vrm.center sur une base
// inventée : ouvrir l'app écrit la ligne `vrm_gestion` (jamais `main`) ; les règles du panneau sur CETTE ligne donnent les chiffres publiés ;
// un « J'ai déclaré » laissé dans `vrm_gestion_ext` entre dans le registre de l'app, une seule fois.
//   BANC_DEV=1 BANC_URL=http://localhost:<port du serveur vite> node scripts/bancs/gestion-publication.cjs   (ou après npm run build, sans BANC_DEV)
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), P = require('./design-passe.cjs'), { fabriquer } = require('./_base-volume.cjs');
const G = new Function(fs.readFileSync(path.join(__dirname, '..', '..', 'vinted-sync-extension', 'vrm-gestion-regles.js'), 'utf8') + ';return __vrmGestionRegles;')();
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d == null ? '' : ' — ' + JSON.stringify(d).slice(0, 500))); };
(async () => {
  if (process.env.BANC_DEV !== '1') await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const b = fabriquer({ comptes: 2 }), at = '2026-11-01T10:00:00.000Z', d = new Date(), dm = new Date(d.getFullYear(), d.getMonth() - 1, 1), ymP = `${dm.getFullYear()}-${String(dm.getMonth() + 1).padStart(2, '0')}`;
  Object.assign(b.main[0].data, { vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_bilan_annee_vu: { at }, vinted_regime: 'micro' });
  const geste = { id: 'vrm_gestion_ext', data: { v: 1, d: { [ymP]: { at: Date.now() - 1000, r: { ids: ['vinted:1'], n: 1, ca: 12, montant: null, paye: null, regle: 'versement', at: Date.now() } } }, g: { vinted_urssaf_freq: { at: Date.now() - 1000, v: 'trimestriel' } }, at: Date.now() } }; b.rows.push(geste);
  b.garderEcritures = true;   // la ligne main garde ce que l'app y écrit, comme la vraie base
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W: 1440, sombre: true, b, url: '/?tab=ventes' }); let pub = null, n = 0;
  await pg.route(/rest\/v1\/app_data\?.*id=eq\.vrm_gestion_ext/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([{ d: geste.data.d, g: geste.data.g }]) }));
  pg.on('request', (q) => { if (q.method() === 'POST' && /app_data/.test(q.url())) { let x = null; try { x = JSON.parse(q.postData()); } catch (_) { return; } const l = Array.isArray(x) ? x.find((y) => y && y.id === 'vrm_gestion') : null; if (l) { pub = l.data; n++; } } });
  await pg.reload({ waitUntil: 'domcontentloaded' });
  for (let i = 0; i < 170 && !pub; i++) await pg.waitForTimeout(1000);
  if (process.env.SHOTS) { fs.mkdirSync(process.env.SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(process.env.SHOTS, 'publication.png') }); }
  const L = await pg.evaluate(() => Object.fromEntries(['vinted_urssaf_mois', 'vrm_benefice_jours', 'vrm_urssaf_declare', 'vinted_urssaf_freq', 'vrm_gestion_ext_lu', 'vrm_stats_ventes', 'vinted_regime'].map((k) => { try { return [k, JSON.parse(localStorage.getItem(k))]; } catch (_) { return [k, localStorage.getItem(k)]; } })));
  dit(!!pub, 'l’app a écrit la ligne vrm_gestion', { ligne: !!L.vinted_urssaf_mois, releve: !!L.vrm_stats_ventes });
  dit(L.vrm_urssaf_declare && !!L.vrm_urssaf_declare[ymP] && L.vinted_urssaf_freq === 'trimestriel' && Number(L.vrm_gestion_ext_lu) > 0, '« J’ai déclaré » et le rythme posés dans le panneau : repris par l’app', [L.vrm_urssaf_declare && Object.keys(L.vrm_urssaf_declare), L.vinted_urssaf_freq, L.vrm_gestion_ext_lu]);
  if (pub && L.vinted_urssaf_mois) {
    const J = JSON.parse(JSON.stringify(pub)), M = L.vinted_urssaf_mois.mois.filter((m) => m.n > 0), faux = [];
    for (const m of M) { const x = G.modeleMois({ main: L, pub: J, ym: m.ym }); if (!x.ventes || x.ventes.length !== m.n || !x.coherent) faux.push([m.ym, m.n, m.ca, x.ventes && x.ventes.length, x.somme]); }
    dit(M.length > 0 && !faux.length, `chaque mois publié (${M.length}) : les mêmes ventes, le même montant dans le détail`, faux);
    const S = J.s && G.modeleStats({ s: J.s, P: { type: 'tout' }, main: L, pub: J }); dit(S && S.n > 5 && S.c > 0, `statistiques : ${S && S.n} ventes, ${S && S.c / 100} €, ${S && S.marque && S.marque.L.length} marques`, S && { n: S.n }); dit(n <= 2 && JSON.stringify(pub).length < 3e6, `${n} écriture(s), ${Math.round(JSON.stringify(pub).length / 1024)} Ko`);
  }
  dit(!erreurs.length, 'aucune erreur', erreurs); await nav.close(); if (P.srv.listening) P.srv.close(); console.log(ko ? `❌ ${ko}` : '✅ publication et reprise'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
