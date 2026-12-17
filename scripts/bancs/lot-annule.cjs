// ════════════════════════════════════════════════════════════════════════════
//  BANC « VENTE ANNULÉE SUR VINTED ? » (17 déc., lot-annule)
//  Récit : docs/passation/2026-12-17-lot-annule.md ; règles : src/venteAnnuleeLui.js, src/annulationNonReliee.js ;
//  audit : scripts/audit-lot-annule.cjs. Données INVENTÉES (le dépôt est public), à la FORME du cas de Julien : le jeu
//  du banc `nouveau-vendeur`, plus un LOT (« 3 Lot 3 articles », 150 €, transaction 62009 du compte 111, à envoyer, son
//  bordereau reçu par e-mail), sa liste relue il y a 30 min, puis un e-mail d'annulation que le
//  serveur n'a pas su relier (`email_inconnu_*`, raison « annulation : aucune-vente », il nomme UN article).
//  Il MESURE (data-*, jamais un libellé) :
//   L1 la rangée du lot porte la ligne d'indice, l'autre vente à envoyer (autre marque) non ;
//   L2 Aujourd'hui AVANT : « Peut-être faux » sous le vendu de la semaine, le chiffre compte le lot, Imprimer N ;
//   L3 la feuille « ⋯ » (téléphone) / le volet (ordinateur) porte « Vente annulée sur Vinted ? » ;
//   L4 confirmée : la ligne d'indice part, la décision est rangée dans `main` (par transaction) ;
//   L5 Aujourd'hui APRÈS : Imprimer N − 1, vendu − 150 €, plus d'avertissement ;
//   L7 téléphone, 5 langues : la pilule « 1 vente peut-être annulée › » jamais coupée, à la marge gauche du chiffre ;
//   L6 Mes comptes : « Ventes de vendeuse_b pas relues depuis 5 j » (l'autre compte, liste lue il y a 5 jours).
//  Réglages : `BANC_PORT` (9791), `BANC_DIST`, `LARGEURS=390,1512`, `THEMES=sombre`, `SHOTS=<dossier>` (captures à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_PORT = process.env.BANC_PORT || '9791';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
const NV = require('./nouveau-vendeur.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre');
const SHOTS = process.env.SHOTS || '';
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
let ko = 0;
const dit = (bon, cle, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${cle} ${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: false }).catch(() => {}); };

const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString();
const TX = '62009', ADRESSE = 'vendeuse.a@exemple.test';
const jeu = () => {
  const l = JSON.parse(JSON.stringify(NV.JEU_LIGNES));
  // Le compte 111 : sa liste relue il y a 30 min, le lot vendu juste avant, l'e-mail d'annulation APRÈS la lecture (pas relié).
  // Les minutes plutôt que des jours : « Vendu cette semaine » part du lundi 0 h, le lot doit tomber dans la semaine.
  const v = l.find((x) => x.id === 'harvest_111_orders_sold');
  v.data.capturedAt = iso(0.02);
  v.data.payload.my_orders = v.data.payload.my_orders.map((o) => (o.transaction_user_status === 'needs_action' ? { ...o, date: iso(0.04) } : o));
  v.data.payload.my_orders.push({ transaction_id: Number(TX), title: '3 Lot 3 articles', price: { amount: '150', currency_code: 'EUR' }, status: 'Bordereau envoyé au vendeur', transaction_user_status: 'needs_action', date: iso(0.03), photo: null });
  // Le compte 222 : sa liste n'est plus relue depuis 5 jours (« Ventes de vendeuse_b pas relues depuis 5 j »).
  l.find((x) => x.id === 'harvest_222_orders_sold').data.capturedAt = iso(5);
  const m = l.find((x) => x.id === 'main');
  m.data.vinted_account_emails = { 111: ADRESSE };
  l.push({ id: 'email_bord_' + TX, data: { transaction: TX, filename: 'bordereau-' + TX + '.pdf', pdfB64: 'JVBERi0x', modele: '3 Lot 3 articles', account: 'vendeuse_a', receivedAt: iso(0.025), dateLimite: new Date(now + 2 * 86400000).toLocaleDateString('fr-FR') + ' 10 h 00', type: 'vinted' } });
  l.push({ id: 'email_inconnu_banc_annul', data: { type: 'inconnu', raison: 'connu, sans action · annulation : aucune-vente', famille: 'annulation', subject: 'Commande mise à jour pour Nike Air Max 90 blanche taille 42', to: ADRESSE, from: '"Vinted" <no-reply@vinted.fr>', receivedAt: iso(0.01) } });
  return l;
};
const MESURE = () => {
  const p = document.querySelector('[data-v2-principal]');
  const v = document.querySelector('[data-v4-vendu]');
  const a = document.querySelector('[data-lan-avert]');
  return { imprimer: p ? p.getAttribute('data-v2-principal') : null, vendu: v ? v.getAttribute('data-v4-vendu') : null, avert: a ? a.getAttribute('data-lan-avert') : null,
    debord: document.documentElement.scrollWidth > window.innerWidth + 1 };
};
async function journee(o) {
  await o.pg.goto(`http://localhost:${NV.PORT}/?tab=journee`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('[data-v4-vendu]', { timeout: 20000 }).catch(() => {});
  await o.pg.waitForFunction(() => { const v = document.querySelector('[data-v4-vendu]'); return v && v.getAttribute('data-v4-vendu'); }, null, { timeout: 15000 }).catch(() => {});
  await attendre(2500);
  return o.pg.evaluate(MESURE);
}
async function ventes(o) {
  await o.pg.goto(`http://localhost:${NV.PORT}/?tab=cat_ventes`, { waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector(`[data-vn-rang="v:${TX}"], [data-vn-rang]`, { timeout: 20000 }).catch(() => {});
  await attendre(2500);
  return o.pg.evaluate((tx) => {
    const r = document.querySelector(`[data-vn-rang="v:${tx}"]`), r0 = document.querySelector('[data-vn-rang="v:62000"]');
    const ind = (x) => !!(x && (x.matches('[data-lan-indice]') ? x.getAttribute('data-lan-indice') : x.querySelector('[data-lan-indice]')));
    return { lot: !!r, indiceLot: ind(r), autre: !!r0, indiceAutre: ind(r0) };
  }, TX);
}
(async () => {
  await new Promise((ok) => NV.srv.listen(NV.PORT, ok));
  const nav = await chromium.launch({ executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    const T = `[${W}px ${theme}]`, tel = W < 600;
    const base = { lignes: jeu(), comptes: NV.JEU_COMPTES, ecritures: 0 };
    const o = await NV.ouvrir(nav, { W, sombre: theme === 'sombre', base, tab: 'journee' });
    const av = await journee(o);
    dit(av.avert === '1' && Number(av.imprimer) >= 2 && Number(av.vendu) > 0 && !av.debord, 'L2', `${T} Aujourd’hui avant : « Peut-être faux » sous le vendu, le lot compté`, JSON.stringify(av));
    await o.pg.evaluate(() => { const a = document.querySelector('[data-lan-avert]'); if (a) a.scrollIntoView({ block: 'center' }); });
    await capture(o.pg, `lot-annule-1-journee-avant-${W}-${theme}`);
    // L7 (revue du coordinateur) la pilule n'est JAMAIS coupée et part de la marge du chiffre, dans les cinq langues (téléphone).
    if (tel) for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
      await o.pg.evaluate((x) => { try { localStorage.setItem('vrm_langue', JSON.stringify(x)); } catch (_) {} }, lg);
      await journee(o);
      const m = await o.pg.evaluate(() => {
        const a = document.querySelector('[data-lan-avert]'), t = a && a.querySelector('.n-v3-alerte-texte'), h = document.querySelector('[data-v4-vendu] .n-v4-lab');
        return a && t && h ? { texte: t.textContent, sw: t.scrollWidth, cw: t.clientWidth, xa: Math.round(a.getBoundingClientRect().left), xh: Math.round(h.getBoundingClientRect().left) } : null;
      });
      dit(!!m && m.sw <= m.cw && Math.abs(m.xa - m.xh) <= 1, 'L7', `${T} [${lg}] la pilule entière (« ${m ? m.texte : '?'} ») et à la marge du chiffre`, JSON.stringify(m));
      await capture(o.pg, `lot-annule-7-pilule-${lg}-${W}-${theme}`);
    }
    if (tel) { await o.pg.evaluate(() => { try { localStorage.setItem('vrm_langue', JSON.stringify('fr')); } catch (_) {} }); }
    const r = await ventes(o);
    dit(r.lot && r.indiceLot && r.autre && !r.indiceAutre, 'L1', `${T} la rangée du lot porte l’indice, l’autre vente (autre marque) non`, JSON.stringify(r));
    await o.pg.evaluate((tx) => { const x = document.querySelector(`[data-vn-rang="v:${tx}"]`); if (x) x.scrollIntoView({ block: 'center' }); }, TX);
    await capture(o.pg, `lot-annule-2-rangee-${W}-${theme}`);
    // Ouvrir la vente, puis « ⋯ » au téléphone ; le volet à l'ordinateur.
    await o.pg.locator(`[data-vn-rang="v:${TX}"]`).first().click({ timeout: 8000 }).catch(() => {});
    await attendre(1200);
    if (tel) { await o.pg.locator('[data-vn-v4-plus-fiche]').first().click({ timeout: 8000 }).catch(() => {}); await attendre(1200); }
    const geste = o.pg.locator('[data-vn-geste="annulee"]').first();
    const vu = await geste.isVisible().catch(() => false);
    if (vu) await geste.scrollIntoViewIfNeeded().catch(() => {});
    const haut = vu ? await geste.evaluate((e) => e.getBoundingClientRect().height).catch(() => 0) : 0;
    dit(vu && haut >= 44, 'L3', `${T} « Vente annulée sur Vinted ? » dans ${tel ? 'la feuille « ⋯ »' : 'le volet'} (≥ 44 px)`, `visible=${vu} haut=${haut}`);
    await capture(o.pg, `lot-annule-3-feuille-${W}-${theme}`);
    await geste.click({ timeout: 8000 }).catch(() => {});
    await o.pg.waitForSelector('[data-v4d-principal]', { timeout: 8000 }).catch(() => {});
    await attendre(500);
    await capture(o.pg, `lot-annule-4-confirmation-${W}-${theme}`);
    await o.pg.locator('[data-v4d-principal]').first().click({ timeout: 8000 }).catch(() => {});
    await attendre(2500);
    const main = base.lignes.find((x) => x.id === 'main');
    const dec = main && main.data && main.data.vrm_ventes_annulees_lui;
    dit(!!(dec && dec[TX] && dec[TX].uid === '111'), 'L4', `${T} confirmée : SA décision rangée par transaction (compte 111)`, JSON.stringify(dec));
    const ap = await journee(o);
    dit(Number(ap.imprimer) === Number(av.imprimer) - 1 || (av.imprimer === '2' && ap.imprimer == null), 'L5a', `${T} Aujourd’hui après : un bordereau de moins`, JSON.stringify({ av, ap }));
    dit(Number(av.vendu) - Number(ap.vendu) === 15000, 'L5b', `${T} le vendu de la semaine perd les 150 € du lot`, JSON.stringify({ av: av.vendu, ap: ap.vendu }));
    dit(ap.avert == null, 'L5c', `${T} plus de « Peut-être faux » (sa décision a réglé l’e-mail)`, JSON.stringify(ap));
    await capture(o.pg, `lot-annule-5-journee-apres-${W}-${theme}`);
    await o.pg.goto(`http://localhost:${NV.PORT}/?tab=vintedaccounts`, { waitUntil: 'domcontentloaded' });
    await o.pg.waitForSelector('[data-lan-vieilles]', { timeout: 15000 }).catch(() => {});
    const vi = await o.pg.evaluate(() => { const e = document.querySelector('[data-lan-vieilles]'); return e ? { n: e.getAttribute('data-lan-vieilles'), j: e.getAttribute('data-lan-vieilles-jours') } : null; });
    dit(!!vi && vi.j === '5', 'L6', `${T} Mes comptes : ventes du compte pas relues depuis 5 j`, JSON.stringify(vi));
    await capture(o.pg, `lot-annule-6-comptes-${W}-${theme}`);
    dit(!o.journal.erreurs.length, 'L0', `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
    await o.ctx.close().catch(() => {});
  }
  await nav.close();
  NV.srv.close();
  console.log(`\n${ko ? 'KO' : 'OK'} banc lot-annule : ${ko} défaut(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('KO banc lot-annule a levé : ' + String((e && e.stack) || e).slice(0, 400)); process.exit(1); });
