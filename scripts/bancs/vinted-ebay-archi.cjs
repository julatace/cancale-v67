require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « VINTED + eBAY — L'AUDIT » (23 déc., Julien : « est-ce que les vendeurs eBay sont parfaitement au point ? »,
//  docs/passation/2026-12-23-vinted-ebay-archi.md). Données INVENTÉES (celles de ebay-seul.cjs), FAUX eBay, aucune requête
//  hors de la page.
//  Deux vendeurs, eBay OUVERT (la réponse de `/api/compte?mode=abonnement` dit les quatre plateformes, comme pour le
//  propriétaire — la vue qu'aura un client le jour où eBay sortira de « Bientôt ») :
//   · `ebay`   : eBay seul (aucun compte Vinted, aucune extension) ;
//   · `mixte`  : le même, plus un compte Vinted (`harvest_111_*`) — le vendeur Vinted + eBay.
//  Chaque écran à 390 tactile et 1512, sombre et clair ; une capture par écran dans SHOTS (à REGARDER).
//  On exige (la RÈGLE, jamais un libellé seul) :
//   A1 (eBay seul) aucun écran principal ne dit « Vinted » ;
//   A2 (eBay seul) l'écran eBay n'est pas « Bientôt » quand eBay est ouvert ;
//   A3 aucune erreur JS ; aucun NaN / undefined visible.
//  `SCENARIOS=ebay,mixte` · `ECRANS=…` · `LARGEURS=390` · `THEMES=clair` restreignent.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
const S = require('./ebay-seul.cjs');
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const SCENARIOS = liste('SCENARIOS', 'ebay,mixte');
const ECRANS = liste('ECRANS', 'journee,annonces,ventes,achats,compta,ebay,menu,settings,settings&reglage=ebay');
const PRINCIPAUX = new Set(['journee', 'annonces', 'ventes', 'achats', 'compta', 'ebay']);
const now = Date.now(), J = 86400e3, iso = (t) => new Date(t).toISOString();
let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 300) : ''}`); };

// Le compte Vinted INVENTÉ du vendeur mixte (forme de l'extension : `harvest_{uid}_*`, `data.payload`).
const ACCS = [{ id: 1, vinted_user_id: '111', login: 'lea_vintage', domain: 'www.vinted.fr', updated_at: iso(now) }];
const ITEMS = ['Nike Air Force 1 blanche taille 42', 'Adidas Gazelle bleue taille 40', 'New Balance 530 argent taille 41'].map((t, i) => ({
  id: 9300 + i, title: t, price: { amount: String(55 + i * 10), currency_code: 'EUR' }, status: 'Actif', is_draft: false, is_hidden: false, is_closed: false,
  photos: [], created_at_ts: iso(now - (5 + i) * J), favourite_count: i + 1, view_count: 20 + i,
}));
const VENTES = [{ transaction_id: 88001, title: 'Puma Speedcat noire taille 39', status: 'Commande finalisée', status_title: 'Commande finalisée', transaction_user_status: 'completed', date: iso(now - 3 * J), price: { amount: '62.00', currency_code: 'EUR' }, item_id: 9399 }];
const LIGNES_MIXTE = () => [...S.LIGNES(),
  { id: 'harvest_111_listings', data: { capturedAt: iso(now - 3600e3), payload: { items: ITEMS } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(now - 3600e3), payload: { my_orders: VENTES } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(now - 3600e3), payload: { my_orders: [] } } },
];

async function preparer(pg, scenario) {
  // Playwright prend la DERNIÈRE route : celles-ci passent avant celles d'ebay-seul.cjs.
  await pg.route('**/api/compte**', (r) => {
    const u = r.request().url();
    if (/mode=abonnement/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, ouvertes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'], plan: 'illimite', statut: 'active', proprietaire: true, plateformes: { vinted: true, leboncoin: true, vestiaire: true, ebay: true } }) });
    if (/mode=confidentialite/.test(u)) return r.fallback();
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
  });
  if (scenario === 'mixte') await pg.route('**/rest/v1/vinted_accounts**', (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/1' }, body: JSON.stringify(ACCS) }));
}

(async () => {
  await new Promise((ok) => S.srv.listen(S.PORT, ok));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  try {
    for (const sc of SCENARIOS) for (const W of LARGEURS) for (const th of THEMES) {
      const base = sc === 'mixte' ? LIGNES_MIXTE() : S.LIGNES();
      const { ctx, pg, journal } = await S.ouvrir(nav, { W, sombre: th === 'sombre', base });
      await preparer(pg, sc);
      for (const e of ECRANS) {
        await pg.goto(`http://localhost:${S.PORT}/?tab=${e}`, { waitUntil: 'domcontentloaded' });
        await pg.waitForSelector('.vrm-main', { timeout: 25000 }).catch(() => {});
        await pg.waitForTimeout(2600);
        // Les félicitations « compte relié » ne sont pas le sujet : elles se ferment comme le ferait le vendeur.
        for (let i = 0; i < 3; i++) { const f = pg.locator('button:has-text("Fermer")').first(); if (await f.isVisible().catch(() => false)) { await f.click().catch(() => {}); await pg.waitForTimeout(400); } }
        const t = await S.textes(pg);
        const nom = `${sc}-${W}-${th}-${e.replace(/[&=]/g, '_')}`;
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false });
        if (sc === 'ebay' && PRINCIPAUX.has(e)) dit(!/\bVinted\b/.test(t.tout), `[${nom}] A1 aucun « Vinted » chez un vendeur eBay seul`, (t.tout.match(/.{0,60}\bVinted\b.{0,60}/) || [''])[0]);
        if (e === 'ebay') dit(!/arrive bientôt/i.test(t.tout), `[${nom}] A2 eBay ouvert : l'écran eBay n'est pas « Bientôt »`);
        dit(!/\bNaN\b|\bundefined\b/.test(t.tout), `[${nom}] A3 aucun NaN / undefined`);
      }
      dit(journal.erreurs.length === 0, `[${sc}-${W}-${th}] A3 aucune erreur JS`, journal.erreurs.join(' | '));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu aller au bout', e && e.stack); }
  await nav.close(); S.srv.close();
  console.log(ko ? `\n❌ Vinted + eBay, l'audit : ${ko} défaut(s)` : '\n✅ Vinted + eBay, l\'audit : tout est vert');
  process.exit(ko ? 1 : 0);
})();
