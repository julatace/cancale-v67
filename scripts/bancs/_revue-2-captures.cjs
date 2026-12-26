// (24 déc., revue-design-2) Captures d'Achats, Argent (Statistiques, Factures, Déclarer, Année) et Stock — base INVENTÉE
// (« comme Julien » : _comme-julien.cjs / _base-demo-v4.cjs), aucune donnée réelle.
//   SHOTS=dossier LARGEURS=390,1512 THEMES=clair,sombre ETATS=plein,vide,gratuit,extension,chargement,erreur ECRANS=achats,…
//   BANC_DIST=… pour un autre build (avant/après).
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const { fabriquerDemo } = require('./_base-demo-v4.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'revue-2');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const ECRANS = { achats: '/?tab=achats', argent: '/?tab=argent', annee: '/?tab=compta&sub=annee', declarer: '/?tab=argent_declarer', stats: '/?tab=stats', factures: '/?tab=invoices', stock: '/?tab=garage' };
const VOULUS = liste('ECRANS', Object.keys(ECRANS).join(','));
const J8 = 864e5;
const aboBase = { ok: true, mentionsCompletes: true, proprietaire: false, configure: true, modeTest: true, obligatoire: true, prixConforme: true, prixStripe: null, statut: 'active', finPeriode: new Date(Date.now() + 20 * J8).toISOString(), annuleFinPeriode: false };
const ABOS = {
  extension: { ...aboBase, acces: true, plan: 'extension', plateformeSolo: { id: 'vinted', le: null, prochainChangement: null }, prixAbonnement: { montant: 9.99, devise: 'eur', intervalle: 'month', texte: '9,99 € / mois' } },
  gratuit: { ...aboBase, acces: false, lecture: true, statut: null, plan: 'gratuit', plateformeSolo: null, finPeriode: null, prixAbonnement: null, essai: null, essaiDispo: true, finAncien: null,
    quotas: { republication: { utilise: 0, plafond: 5, periode: 'mois' }, offre: { utilise: 0, plafond: 2, periode: 'jour' }, favori: { utilise: 0, plafond: 10, periode: 'mois' } } },
};
const vide = () => { const d = fabriquerDemo(); return { accounts: d.accounts, rows: [], main: [{ id: 'main', data: { ...d.main[0].data, vinted_annonce_numeros: {}, vinted_used_numeros: [] } }] }; };
(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const erreurs = [];
  // Machine lente (serveur de développement) : des délais longs pour chaque contexte.
  if (process.env.BANC_URL) { const nc = nav.newContext.bind(nav); nav.newContext = async (o) => { const c = await nc(o); c.setDefaultTimeout(600000); c.setDefaultNavigationTimeout(600000); return c; }; }
  for (const etat of liste('ETATS', 'plein,vide,gratuit,extension')) for (const W of liste('LARGEURS', '390,1512').map(Number)) for (const th of liste('THEMES', 'clair,sombre')) {
    const b = etat === 'vide' ? vide() : J.base();
    if (ABOS[etat]) b.abonnement = ABOS[etat];
    if (etat === 'erreur') b.refuser = /app_data|vinted_accounts/;
    const o = await P.ouvrir(nav, { W, sombre: th === 'sombre', dsf: 1, b, url: '/?tab=journee', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: W < 600 ? { userAgent: (J.contexte(390) || {}).userAgent } : null });
    o.pg.on('pageerror', (e) => erreurs.push(`${etat}-${W}-${th}: ${String(e.message).slice(0, 160)}`));
    await o.pg.waitForTimeout(etat === 'chargement' ? 1500 : Number(process.env.ATTENTE1 || 7000));
    for (const nom of VOULUS) {
      await o.pg.goto(`${process.env.BANC_URL || `http://localhost:${P.PORT}`}${ECRANS[nom]}`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForTimeout(etat === 'chargement' ? 700 : Number(process.env.ATTENTE2 || 5500));
      await o.pg.screenshot({ path: path.join(SHOTS, `${nom}-${etat}-${W}-${th}.png`), fullPage: true });
      if (process.env.TEXTE) fs.writeFileSync(path.join(SHOTS, `${nom}-${etat}-${W}-${th}.txt`), await o.pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText));
    }
    await o.ctx.close();
  }
  await nav.close(); P.srv.close();
  if (erreurs.length) console.log('erreurs de page :\n' + [...new Set(erreurs)].join('\n'));
  console.log('captures : ' + SHOTS); process.exit(0);
})();
