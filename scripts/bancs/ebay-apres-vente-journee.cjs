require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  eBAY APRÈS LA VENTE SUR MA JOURNÉE (11 déc. 2026, lot ebay-apres-vente) — récit : docs/passation/2026-12-11-ebay-apres-vente.md
//
//  L'app RENDUE (dist/), la base INVENTÉE de `aujourdhui-moins-texte` + un compte eBay inventé (aucune donnée réelle : dépôt public) :
//    · eBay attend le vendeur : un retour (« demande de retour », date due écrite par eBay le 14) et un litige de paiement
//      (« action requise », avant le 13) ; un retour où eBay n'attend rien (pas une ligne) ;
//    · le N° 17 vendu sur Vinted (liste prouvée `vrm_retirer_partout`) est ENCORE achetable sur eBay (quantité 1 dans la lecture
//      d'il y a une heure) alors que le journal de VRM dit « en pause » depuis la veille (pause défaite chez eBay).
//  Il juge (data-* et boîtes rendues, jamais un libellé) :
//    L  LIGNES  — « À répondre sur eBay » = 2, sa date = la plus proche LUE (13) ; « Vendues ailleurs, encore sur eBay » = 1 ;
//                 à 1512 dans « Ce matin », à 390 sous les dernières ventes (« Ce matin » n'est plus sur Aujourd'hui au téléphone) ;
//    F  FEUILLE — « Vendues ailleurs » liste le N° 17 (journal « pause ») ; son toucher DEMANDE (confirmation) ; « Annuler »
//                 n'envoie RIEN ; « Retirer » envoie `retirer` confirmé, `pause: true`, jamais `auto` ;
//    R  RÉPONDRE — la feuille « À répondre » liste 2 lignes, dates lues ;
//    C  CIBLES  — chaque ligne ≥ 44 px ; aucun débordement ; aucune erreur de page.
//  Réglages : `BANC_DIST` (l'AVANT : rouge attendu), `LARGEURS`, `THEMES`, `SHOTS=<dossier>` (captures à REGARDER).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.TZ = 'Europe/Paris';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { baseCapture } = require('./aujourdhui-moins-texte.cjs');
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] == null ? d : process.env[v]).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };

const H = 3600000;
const ITEM17 = '330000000117', ITEM18 = '330000000118';
const DANS = (j) => new Date(Date.now() + j * 24 * H).toISOString();
const LIM_RETOUR = DANS(3), LIM_LITIGE = DANS(2);

function base() {
  const b = baseCapture();
  const maintenant = Date.now();
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ cle: '', pseudo: 'boutique_test', principal: true }] } });
  b.rows.push({ id: 'ebay_listings', data: { capturedAt: new Date(maintenant - H).toISOString(), complet: true, items: [
    { itemId: ITEM17, title: 'Nike Dunk Low Panda 42', sku: 'VRM-17', qty: 1, price: '95.0' },
    { itemId: ITEM18, title: 'Nike Dunk Low Panda 42', sku: 'VRM-18', qty: 1, price: '95.0' },
  ] } });
  b.rows.push({ id: 'ebay_orders', data: { capturedAt: new Date(maintenant - H).toISOString(), complet: true, orders: [] } });
  b.rows.push({ id: 'ebay_retraits_auto', data: { items: [{ itemId: ITEM17, sku: 'VRM-17', at: maintenant - 20 * H, ou: 'Vinted', mode: 'pause', quantiteAvant: 1, rupture: true, par: 'auto' }] } });
  return b;
}
const LISTE = () => ({ banc: true, v: 1, at: Date.now() - 2 * H, complet: true, items: [{ site: 'ebay', id: ITEM17, compte: 'principal', num: '17', venduSur: 'Vinted', enLigne: true, titre: 'Nike Dunk Low Panda 42' }], pasSurs: [] });
// La liste est POSÉE par le banc (comme retrait-guide.cjs) : l'app la republie depuis SA base inventée (sans la vente), le banc l'en empêche.
const POSER_LISTE = (l) => { try { const S = Storage.prototype, poser = S.setItem; S.setItem = function (k, v) { if (k === 'vrm_retirer_partout' && !String(v).includes('"banc":true')) return; return poser.call(this, k, v); }; poser.call(localStorage, 'vrm_retirer_partout', JSON.stringify(l)); } catch (_) {} };

const envois = [];
const api = (u, req) => {
  if (!/\/api\/ebay/.test(u)) return null;
  let body = {}; try { body = JSON.parse(req.postData() || '{}'); } catch (_) {}
  const a = body.action;
  if (process.env.BANC_DEBUG) console.log('    api', a);
  if (a === 'retours') return { ok: true, retours: [
    { returnId: '5000000001', orderId: '12-00001-00001', itemId: '330000000201', titre: 'Asics Gel 1130 argent', etat: 'RETURN_REQUESTED', limite: LIM_RETOUR },
    { returnId: '5000000002', orderId: '12-00002-00002', itemId: '330000000202', titre: 'Salomon XT-6 noir', etat: 'ITEM_SHIPPED', limite: null },
  ] };
  if (a === 'litiges') return { ok: true, paiement: [{ id: 'PD-000001', etat: 'ACTION_NEEDED', repondreAvant: LIM_LITIGE, orderId: '12-00003-00003' }], reclamations: [], cas: [] };
  if (a === 'retirer') { envois.push(body); return { ok: true, mode: 'pause', rupture: true, quantiteAvant: 1, journal: true }; }
  if (a === 'status') return { ok: true, connected: true };
  return { ok: true };
};

async function ouvrir(nav, { W, sombre, b }) {
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=journee', api, ls: { vrm_design_v2: '1' } });
  await pg.addInitScript(POSER_LISTE, LISTE());
  await pg.reload({ waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('[data-v2-ecran="aujourdhui"]', { timeout: 45000 }).catch(() => {});
  await pg.waitForFunction(() => { const e = document.querySelector('[data-v2-ecran="aujourdhui"]'); return !!e && !e.hasAttribute('data-v2-attente'); }, null, { timeout: 45000 }).catch(() => {});
  await pg.waitForFunction(() => document.querySelectorAll('[data-cm-ligne="ebayRepondre"], [data-cm-ligne="ebayEncore"]').length >= 2, null, { timeout: 40000 }).catch(() => {});
  await pg.waitForTimeout(800);
  return { ctx, pg, erreurs };
}

const MESURER = () => {
  const l = (k) => { const e = document.querySelector(`[data-cm-ligne="${k}"]`); if (!e) return null; const b = e.querySelector('button, a') || e; const r = b.getBoundingClientRect();
    return { n: Number(e.getAttribute('data-cm-ligne-n')), quand: e.getAttribute('data-cm-quand') || '', h: Math.round(r.height), vu: r.height > 0, dansCeMatin: !!e.closest('[data-v2-bloc="ce-matin"]'), dansTel: !!e.closest('[data-v2-bloc="ebay-apres-vente"]') }; };
  return { rep: l('ebayRepondre'), enc: l('ebayEncore'), debord: document.documentElement.scrollWidth > innerWidth + 1 };
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const nom = `${W}-${theme}`;
      console.log(`\n▶ ${nom}`);
      envois.length = 0;
      const b = base();
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: theme === 'sombre', b });
      try {
        if (process.env.BANC_DEBUG) console.log(await pg.evaluate(() => ({ cm: [...document.querySelectorAll('[data-cm-etat]')].map((e) => e.getAttribute('data-cm-etat') + '|' + e.getAttribute('data-cm-ordre') + '|' + e.getAttribute('data-cm-passu')), url: location.href, ecran: [...document.querySelectorAll('[data-v2-ecran]')].map((e) => e.getAttribute('data-v2-ecran')).join(','), tb: !!document.querySelector('[data-tb]'), ls: localStorage.getItem('vrm_retirer_partout') })), erreurs);
        const m = await pg.evaluate(MESURER);
        dit(m.rep && m.rep.n === 2 && m.rep.quand === LIM_LITIGE.slice(0, 10), 'L « À répondre sur eBay » = 2 (retour en demande + litige « à toi »), date = la plus proche LUE', m.rep);
        dit(m.enc && m.enc.n === 1, 'L « Vendues ailleurs, encore sur eBay » = 1 (pause défaite : eBay a le dernier mot)', m.enc);
        // (10 déc., décision de Julien : à l'ordinateur la composition v4 du téléphone) le même bloc aux deux largeurs, une seule fois.
        const fois = await pg.evaluate(() => ['ebayRepondre', 'ebayEncore'].map((k) => [...document.querySelectorAll(`[data-cm-ligne="${k}"]`)].filter((e) => e.getClientRects().length).length).join());
        dit(m.rep && m.enc && m.rep.dansTel && m.enc.dansTel && fois === '1,1', 'L dans le bloc eBay d’Aujourd’hui, chaque ligne UNE fois', { m, fois });
        dit(m.rep && m.enc && m.rep.h >= 44 && m.enc.h >= 44 && m.rep.vu, 'C chaque ligne ≥ 44 px', m);
        dit(!m.debord, 'C aucun débordement horizontal');
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); const cible = pg.locator('[data-v2-bloc="ebay-apres-vente"]').first(); await cible.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `journee-${nom}.png`) }); }
        // F : la feuille « Vendues ailleurs » et SON geste.
        await pg.locator('[data-cm-ligne="ebayEncore"] button').first().click({ timeout: 10000 });
        await pg.waitForSelector('[data-eav-feuille="encore"]', { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(500);
        const f = await pg.evaluate(() => { const e = document.querySelector('[data-eav-feuille="encore"]'); const r = e && e.querySelector('[data-eav-ecart]'); return e ? { ecarts: e.getAttribute('data-eav-ecarts'), num: r && r.getAttribute('data-eav-num'), journal: r && r.getAttribute('data-eav-journal') } : null; });
        dit(f && f.ecarts === '1' && f.num === '17' && f.journal === 'pause', 'F la feuille liste le N° 17, « mise en pause par VRM, mais achetable »', f);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `encore-${nom}.png`) });
        await pg.locator('[data-eav-ecart] button').first().click({ timeout: 10000 });
        const annuler = pg.getByRole('button', { name: /^Annuler$/ }).filter({ visible: true }).last();
        await annuler.waitFor({ timeout: 10000 }).catch(() => {});
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `confirmation-${nom}.png`) });
        await annuler.click({ timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(500);
        dit(envois.length === 0, 'F « Annuler » n’envoie RIEN à eBay', envois);
        await pg.locator('[data-eav-ecart] button').first().click({ timeout: 10000 });
        const oui = pg.getByRole('button', { name: /^Retirer$/ }).filter({ visible: true }).last();
        await oui.waitFor({ timeout: 10000 }).catch(() => {});
        await oui.click({ timeout: 10000 }).catch(() => {});
        await pg.waitForFunction(() => { const r = document.querySelector('[data-eav-ecart]'); return !!r && r.getAttribute('data-eav-resultat') === 'pause'; }, null, { timeout: 10000 }).catch(() => {});
        const e0 = envois[0] || null;
        dit(envois.length === 1 && e0 && e0.itemId === ITEM17 && e0.confirme === true && e0.pause === true && e0.auto !== true && e0.ou === 'Vinted', 'F « Retirer » envoie `retirer` confirmé, en pause, jamais « auto »', envois);
        const res = await pg.evaluate(() => { const r = document.querySelector('[data-eav-ecart]'); return r ? r.getAttribute('data-eav-resultat') : null; });
        dit(res === 'pause', 'F le résultat est dit sur SA ligne (« En pause sur eBay »)', res);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `encore-fait-${nom}.png`) });
        await pg.keyboard.press('Escape').catch(() => {});
        await pg.waitForTimeout(600);
        // R : la feuille « À répondre ».
        await pg.locator('[data-cm-ligne="ebayRepondre"] button').first().click({ timeout: 10000 }).catch(() => {});
        await pg.waitForSelector('[data-eav-feuille="repondre"]', { timeout: 10000 }).catch(() => {});
        await pg.waitForTimeout(500);
        const r = await pg.evaluate(() => [...document.querySelectorAll('[data-eav-feuille="repondre"] [data-eav-ligne]')].map((e) => ({ sorte: e.getAttribute('data-eav-ligne'), lim: e.getAttribute('data-eav-limite'), h: Math.round((e.querySelector('button') || e).getBoundingClientRect().height) })));
        dit(r.length === 2 && r[0].sorte === 'paiement' && r[0].lim === LIM_LITIGE.slice(0, 10) && r[1].sorte === 'retour' && r[1].lim === LIM_RETOUR.slice(0, 10) && r.every((x) => x.h >= 44), 'R deux lignes, triées par date LUE, 44 px', r);
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `repondre-${nom}.png`) });
        dit(!erreurs.length, 'aucune erreur de page', erreurs);
      } finally { await ctx.close(); }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} ebay-apres-vente-journee : ${ok} ok, ${ko} ko`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
