// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE TOUT DES VENTES VESTIAIRE » (1er déc. 2026, « Vestiaire nickel »)
//  Julien : « les ventes annulées, en cours, finalisées, les vrais bénéfices, le total des ventes, l'argent à venir ».
//  Données INVENTÉES (dépôt public), à la forme MESURÉE de `vc_ventes` (1er déc. : `etat` IN_PROGRESS · CANCELLED ·
//  COMPLETED, `etapesVc` de la frise, `prixVente`/`montant` {cle, devise, valeur}, `paiementEstime` « 5 décembre 2026 »),
//  harnais du banc `nouveau-vendeur`. Cinq ventes :
//    T1 COMPLETED  · versé 170 € · achat 90 €        (N° 11)
//    T2 IN_PROGRESS, frise « paiement fait »  · versé 60 € · achat 20 € (N° 13) — finalisée par la frise
//    T3 IN_PROGRESS, paiement à venir (5 décembre) · versé 120 € (N° 14)
//    T4 CANCELLED  · versé 999 € (jamais compté)
//    T5 COMPLETED  · versé 40 €, prix d'achat pas saisi (N° 16)
//  Il MESURE (data-* et nombres rendus, §6.4) :
//   N  (1512) le net de chaque vente Vestiaire dans Ventes → Toutes : 80 € · 40 € · 70 € ; achat manquant « à saisir » ; annulée rien ;
//   R  Ventes → Toutes filtré sur Vestiaire, en tête : 1 en cours · 3 finalisées · 1 annulée ; vendu 390 € ; bénéfice 120 € (2 sur 3) ;
//      à venir 120 €, le 5 décembre ;
//   G  aucune erreur JS, rien ne déborde, les tuiles font 44 px au moins.
//  390 px tactile et 1512 px, clair et sombre. Réglages : `BANC_PORT`, `LARGEURS`, `THEMES`, `SHOTS`.
//  Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || String(9600 + Math.floor(Math.random() * 300));
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const SHOTS = process.env.SHOTS || '';

let ko = 0, ok = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; if (!bon || process.env.BAVARD) console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };

const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();
const eur = (valeur, cle) => ({ valeur, devise: 'EUR', cle });
const paye = { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'done', sellerPayment: 'done' };
const v = (id, jours, o) => ({ productId: id, date: iso(jours), dateDe: 'ventes', titre: 'Article ' + id.slice(-1), photo: '', compte: '', sources: ['ventes'], aExpedier: false, ...o });
const VENTES = {
  '72000001': v('72000001', 9, { etat: 'COMPLETED', statutVc: 'paymentComplete', etapesVc: paye, prixVente: eur(200, 'sellerPrice'), montant: eur(170, 'sellerEarning') }),
  '72000002': v('72000002', 7, { etat: 'IN_PROGRESS', statutVc: 'paymentComplete', etapesVc: paye, prixVente: eur(75, 'sellerPrice'), montant: eur(60, 'sellerEarning'), paiementEstime: '20 novembre 2026' }),
  '72000003': v('72000003', 3, { etat: 'IN_PROGRESS', statutVc: 'conformityInProgress', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'ongoing', sellerPayment: 'upcoming' }, prixVente: eur(150, 'sellerPrice'), montant: eur(120, 'sellerEarning'), paiementEstime: '5 décembre 2026' }),
  '72000004': v('72000004', 5, { etat: 'CANCELLED', statutVc: 'shipmentComplete', etapesVc: { sellerSale: 'done', sellerShipment: 'cancelled' }, prixVente: eur(1200, 'sellerPrice'), montant: eur(999, 'sellerEarning') }),
  '72000005': v('72000005', 12, { etat: 'COMPLETED', etapesVc: paye, prixVente: eur(50, 'sellerPrice'), montant: eur(40, 'sellerEarning') }),
};
const LIENS = { '72000001': '11', '72000002': '13', '72000003': '14', '72000005': '16' };
const jeu = () => [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' }, vinted_buyprice_by_num: { 11: '90', 13: '20', 14: '50' },
    vinted_annonce_numeros: { vc11: { numero: '11' }, vc13: { numero: '13' }, vc14: { numero: '14' }, vc16: { numero: '16' } } } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: [{ transaction_id: 9301, conversation_id: 10301, title: 'Vente Vinted', price: { amount: '30.00', currency_code: 'EUR' }, status: 'Commande finalisée', transaction_user_status: 'completed', date: iso(2) }] } } },   // une vente Vinted : le filtre de plateforme existe (≥ 2 sites)
  { id: 'harvest_222_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: [] } } },
  { id: 'vc_session', data: { capturedAt: iso(0.01), compte: '' } },
  { id: 'vc_ventes', data: { capturedAt: iso(0.01), ventes: VENTES, lectures: { ventes: { at: iso(0.01), complet: true } } } },
  { id: 'vc_listings', data: { capturedAt: iso(0.01), items: {}, liens: LIENS } },
];

async function passe(nav, { W, theme }) {
  const sombre = theme === 'sombre', T = `[${W}px ${theme}]`;
  const o = await NV.ouvrir(nav, { W, sombre, base: { lignes: jeu(), comptes: NV.JEU_COMPTES, ecritures: 0 }, tab: 'ventes&site=vestiaire' });
  const pg = o.pg; await pg.waitForTimeout(1500);
  await pg.locator('[data-selecteur-logos] button[data-site="vestiaire"]').first().click().catch(() => {});
  // (natif) Ventes s'ouvre sur « À envoyer » : la liste des ventes est la vue « Toutes ».
  await pg.getByRole('button', { name: /^Toutes$/ }).first().click().catch(() => {});
  await pg.getByRole('radio', { name: /^Toutes$/ }).first().click().catch(() => {});
  // (6 déc., reprise #1576) Sur main, le segment « Toutes » porte son nombre (« Toutes 5 ») : il se touche par SON attribut.
  await pg.locator('[data-colis-onglet-choix="toutes"]').first().click().catch(() => {});
  await pg.waitForTimeout(800);
  // N · le NET de chaque vente Vestiaire dans la liste « Toutes » (tableau à l'ordinateur) : versé − achat, en cours compris.
  if (W >= 1000) {
    await pg.waitForSelector('[data-toutes-id="72000001"]', { timeout: 25000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const nets = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-toutes-vente="vestiaire"]')].map((r) => { const n = r.querySelector('[data-vt-net]'); return [r.getAttribute('data-toutes-id'), n ? n.getAttribute('data-vt-net') + '|' + n.getAttribute('data-vt-net-etat') : '']; })));
    dit(nets['72000001'] === '8000|ok' && nets['72000002'] === '4000|ok' && nets['72000003'] === '7000|ok', `${T} N · net des ventes Vestiaire : 80 € (finalisée), 40 € (frise payée), 70 € (en cours)`, JSON.stringify(nets));
    dit(/\|achat$/.test(nets['72000005'] || '') && !nets['72000004'], `${T} N · achat manquant ⇒ « à saisir », annulée ⇒ aucun net (jamais 0)`, JSON.stringify(nets));
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `vc-tout-${W}-${theme}-toutes.png`) }).catch(() => {}); }
  }
  // Le filtre de plateforme sur « Vestiaire » (le geste de la puce / du menu de filtres : le même événement).
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:filtre-plateforme', { detail: { ecran: 'ventes', choix: 'vestiaire' } })));
  await pg.waitForTimeout(800);
  const lu = await pg.waitForSelector('[data-vc-ventes-res]', { timeout: 25000 }).then(() => true).catch(() => false);
  dit(lu, `${T} R · la tête « le tout » est rendue`, lu ? '' : await pg.evaluate(() => location.search + ' | ' + [...document.querySelectorAll('[data-vc-ventes],[data-vc-vente]')].map((e) => e.getAttribute('data-vc-ventes') || 'v').join(',') + ' | ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 300)).catch(() => ''));
  if (!lu && SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `vc-tout-${W}-${theme}-KO.png`) }).catch(() => {}); }
  if (lu) {
    const r = await pg.evaluate(() => {
      const e = document.querySelector('[data-vc-ventes-res]'); const a = (k) => { const x = e.querySelector(`[${k}]`); return x ? x.getAttribute(k) : null; };
      const tuiles = [...e.children].flatMap((g) => [...g.children]).map((t) => { const b = t.getBoundingClientRect(); return { h: b.height, d: b.right > innerWidth + 1 }; });
      return { enCours: a('data-vc-res-encours'), fin: a('data-vc-res-finalisees'), ann: a('data-vc-res-annulees'), vendu: a('data-vc-res-vendu'), benef: a('data-vc-res-benefice'), sur: a('data-vc-res-benefice-sur'), n: a('data-vc-res-benefice-n'), avenir: a('data-vc-res-avenir'), prevu: a('data-vc-res-avenir-prevu'), texte: e.innerText.replace(/\s+/g, ' '), tuiles };
    });
    dit(r.enCours === '1' && r.fin === '3' && r.ann === '1', `${T} R · 1 en cours · 3 finalisées (dont la frise « payée ») · 1 annulée`, JSON.stringify(r));
    dit(r.vendu === '39000', `${T} R · vendu 390 € (l'annulée jamais comptée)`, r.vendu);
    dit(r.benef === '12000' && r.sur === '3' && r.n === '2' && /2 sur 3/.test(r.texte), `${T} R · bénéfice 120 €, « 2 sur 3 » (un prix d'achat manque, jamais 0)`, JSON.stringify({ b: r.benef, s: r.sur, n: r.n, t: r.texte }));
    dit(r.avenir === '12000' && r.prevu === '2026-12-05', `${T} R · à venir 120 €, vers le 5 décembre`, JSON.stringify({ a: r.avenir, p: r.prevu }));
    dit(r.tuiles.length === 6 && r.tuiles.every((t) => t.h >= 44 && !t.d), `${T} G · 6 tuiles d'au moins 44 px, aucune ne déborde`, JSON.stringify(r.tuiles));
    await pg.locator('[data-vc-ventes-res]').first().scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(400);
    if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `vc-tout-${W}-${theme}.png`) }).catch(() => {}); }
  }
  const deb = await pg.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
  dit(!deb, `${T} G · Ventes : rien ne déborde`);
  dit(!o.journal.erreurs.length, `${T} G · aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
  await o.ctx.close();
}

(async () => {
  await new Promise((okk) => NV.srv.listen(NV.PORT, okk));
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    try { await passe(nav, { W, theme }); } catch (e) { dit(false, `[${W}px ${theme}] le banc a planté`, e && e.message); }
  }
  await nav.close(); try { NV.srv.close(); } catch (_) {}
  console.log(`vestiaire-ventes-tout : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})();
