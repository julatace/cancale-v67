// ═════════════════════════════════════════════════════════════════════════════
//  BANC « STATISTIQUES D'ACHATS » (13 déc., lot stats-achats). Julien : « je veux bien voir combien est-ce que je dépense par jour
//  […] par marque […] des statistiques sur mes achats ». Vrai `dist/`, vendeur INVENTÉ (`_base-volume`), 390 tactile et 1512,
//  clair et sombre (`VUES`, défaut : les quatre).
//    A1 Achats → « ⋯ » → « Statistiques d'achats » ouvre la feuille ;
//    A2 la publication écrite par l'écran Achats (ses achats inventés) est LUE : la feuille dit « lu », total et nombre écrits ;
//    A3 sur une publication INVENTÉE aux cas difficiles (sans prix, annulé, dollars, sans marque, deux sites, deux comptes) :
//       total « au moins » = la règle, les trois notes nommées, Par marque / Par site / Par compte, la marque n°1 ;
//    A4 la période : « 7 jours » · « 30 jours » · « 12 mois » changent le chiffre ; chaque pilule ≥ 44 px au doigt ;
//    A5 rien ne déborde à droite (390 et 1512), aucune erreur JS ;
//    A6 Argent → Statistiques (téléphone, `?tab=stats`) : « Statistiques d'achats » ouvre la MÊME feuille.
//  SHOTS=<dossier> : les captures (une par vue et par période). BANC_DIST=<dist d'avant> : doit être ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
const VUES = String(process.env.VUES || 'tel-sombre,tel,ordi-sombre,ordi').split(',').filter(Boolean);

// Une publication INVENTÉE (forme de src/achats/statsAchats.js : [t, site, compte, centimes | null, devise, marque, annulé]).
function inventee(owner) {
  const J = 864e5, now = Date.now();
  const L = [
    [now - 1 * 36e5, 'vinted', 'sneakers_lyon', 12000, 'EUR', 'Nike', 0],
    [now - 2 * J, 'vinted', 'sneakers_lyon', 6500, 'EUR', 'Nike', 0],
    [now - 3 * J, 'leboncoin', 'lbc_paris', 4500, 'EUR', 'Adidas', 0],
    [now - 4 * J, 'vinted', 'sneakers_lyon', null, 'EUR', 'New Balance', 0],      // sans prix
    [now - 5 * J, 'vinted', 'sneakers_lyon', 25000, 'EUR', 'Nike', 1],          // annulé
    [now - 6 * J, 'ebay', 'ebay_carl', 9000, 'USD', 'Jordan', 0],                // dollars
    [now - 9 * J, 'ebay', 'ebay_carl', 3800, 'EUR', '', 0],                      // sans marque
    [now - 12 * J, 'vinted', 'vintage_marseille', 5200, 'EUR', 'New Balance', 0],
    [now - 15 * J, 'vinted', 'vintage_marseille', 3000, 'EUR', 'Asics', 0],
    [now - 22 * J, 'vinted', 'sneakers_lyon', 8000, 'EUR', 'Nike', 0],
    [now - 40 * J, 'vinted', 'sneakers_lyon', 7000, 'EUR', 'Salomon', 0],
    [now - 70 * J, 'leboncoin', 'lbc_paris', 15000, 'EUR', 'Nike', 0],
    [now - 200 * J, 'vinted', 'sneakers_lyon', 9900, 'EUR', 'Adidas', 0],
  ];
  const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(1); d.setMonth(d.getMonth() - 23);
  return { v: 1, owner, depuis: d.getTime(), L, at: now };
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('stats-achats');
  const ouvrirDepuisAchats = async (pg) => {
    await B.demarrer(pg, ICI, 'achats');
    // Au téléphone, le « ⋯ » de la barre du haut touche le rond caché d'Achats (src/natif/ecrans/AchatsV3.jsx `plusDActions`) : le même geste.
    await pg.waitForSelector('[data-ach-plus]', { state: 'attached', timeout: 20000 });
    await pg.evaluate(() => document.querySelector('[data-ach-plus]').click());
    const e = pg.locator('[data-sa-ouvrir="achats"]').first();
    await e.waitFor({ state: 'visible', timeout: 10000 });
    await e.click();
    return pg.waitForSelector('[data-sa]', { timeout: 20000 }).then(() => true).catch(() => false);
  };
  const lu = (pg) => pg.evaluate(() => { const e = document.querySelector('[data-sa]'); return e ? Object.fromEntries([...e.attributes].filter((a) => a.name.startsWith('data-sa')).map((a) => [a.name, a.value])) : null; });
  const deborde = (pg) => pg.evaluate(() => { const f = document.querySelector('[data-sa]'); if (!f) return ['pas de feuille']; const r0 = f.getBoundingClientRect(); return [...f.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > r0.right + 1 || r.left < r0.left - 1) && !e.closest('svg'); }).slice(0, 5).map((e) => (e.className && e.className.baseVal == null ? String(e.className) : e.tagName) + ' ' + Math.round(e.getBoundingClientRect().right)); });
  // La capture : l'écran tel quel, puis la feuille ENTIÈRE (fenêtre agrandie le temps de la prendre : la feuille défile en elle-même).
  const capture = async (pg, nom) => {
    if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true });
    await pg.screenshot({ path: path.join(SHOTS, nom + '.png') });
    const v = pg.viewportSize(); if (!v) return;
    const h = await pg.evaluate(() => { const e = document.querySelector('.n-sa'); return e ? Math.ceil(e.scrollHeight) : 0; });
    if (!h) return;
    await pg.setViewportSize({ width: v.width, height: Math.min(4000, h + 260) }); await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(SHOTS, nom + '-entier.png') });
    await pg.setViewportSize(v); await pg.waitForTimeout(300);
  };

  for (const vue of VUES) {
    const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, B.fabriquer());
    try {
      const ok = await ouvrirDepuisAchats(pg);
      J.dit(vue, 'A1 Achats → « ⋯ » → « Statistiques d’achats » ouvre la feuille', ok);
      if (!ok) { await capture(pg, `stats-achats-${vue}-echec`); continue; }
      await pg.waitForFunction(() => { const e = document.querySelector('[data-sa]'); return e && e.getAttribute('data-sa') === 'lu'; }, null, { timeout: 30000 }).catch(() => {});
      const a2 = await lu(pg);
      J.dit(vue, 'A2 la publication de l’écran Achats est lue (total et nombre écrits)', a2 && a2['data-sa'] === 'lu' && Number(a2['data-sa-n']) > 0, JSON.stringify(a2));
      // A3 : la publication inventée, au compte VRM de la session (celui que l'écran a posé).
      const owner = await pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner || ''; } catch (_) { return ''; } });
      J.dit(vue, 'A3 la publication porte le compte VRM de la session', !!owner, owner);
      await pg.evaluate((p) => { localStorage.setItem('vrm_achats_stats', JSON.stringify(p)); window.dispatchEvent(new Event('vrm:stats-achats')); }, inventee(owner));
      await pg.locator('[data-sa-periode="j30"]').click();
      await pg.waitForFunction(() => { const e = document.querySelector('[data-sa]'); return e && e.getAttribute('data-sa-total') === '43000'; }, null, { timeout: 8000 }).catch(() => {});
      const s = await lu(pg);
      // 30 jours : 120 + 65 + 45 + 38 + 52 + 30 + 80 = 430 € (22 jours dedans, 40 jours dehors).
      J.dit(vue, 'A3 30 jours : 430 € au moins, 8 achats (sans prix compté, annulé et dollars écartés)', s && s['data-sa-total'] === '43000' && s['data-sa-n'] === '8' && s['data-sa-sans-prix'] === '1' && s['data-sa-annules'] === '1' && s['data-sa-autre-devise'] === '1', JSON.stringify(s));
      const notes = await pg.$$eval('[data-sa-note]', (l) => l.map((e) => e.getAttribute('data-sa-note')));
      J.dit(vue, 'A3 les trois notes sont nommées (sans prix, autre devise, annulé)', ['sans-prix', 'devise', 'annules'].every((k) => notes.includes(k)), notes.join(','));
      const marques = await pg.$$eval('[data-sa-liste="marque"] [data-sa-groupe]', (l) => l.map((e) => [e.getAttribute('data-sa-groupe'), e.getAttribute('data-sa-eur')]));
      J.dit(vue, 'A3 Par marque : Nike 265 € en tête, « pas lue » en dernier', marques[0] && marques[0][0] === 'nike' && marques[0][1] === '26500' && marques[marques.length - 1][0] === '', JSON.stringify(marques));
      const sites = await pg.$$eval('[data-sa-liste="site"] [data-sa-groupe]', (l) => l.map((e) => e.getAttribute('data-sa-groupe')));
      const comptes = await pg.$$eval('[data-sa-liste="compte"] [data-sa-groupe]', (l) => l.length);
      J.dit(vue, 'A3 Par site (Vinted, Leboncoin, eBay) et Par compte (4)', sites.join(',') === 'vinted,leboncoin,ebay' && comptes === 4, sites.join(',') + ' · ' + comptes);
      J.dit(vue, 'A3 la marque où il dépense le plus : Nike', s && s['data-sa-top'] === 'nike', s && s['data-sa-top']);
      await capture(pg, `stats-achats-${vue}-j30`);
      // A4 : les périodes.
      await pg.locator('[data-sa-periode="j7"]').click(); await pg.waitForTimeout(300);
      const s7 = await lu(pg);
      await pg.locator('[data-sa-periode="m12"]').click(); await pg.waitForTimeout(300);
      const s12 = await lu(pg);
      J.dit(vue, 'A4 7 jours = 230 €, 12 mois = 749 € (la période change le chiffre)', s7 && s7['data-sa-total'] === '23000' && s12 && s12['data-sa-total'] === '74900', JSON.stringify([s7 && s7['data-sa-total'], s12 && s12['data-sa-total']]));
      await capture(pg, `stats-achats-${vue}-m12`);
      if (vue.startsWith('tel')) {
        const h = await pg.$$eval('[data-sa-periode]', (l) => l.map((e) => Math.round(e.getBoundingClientRect().height)));
        J.dit(vue, 'A4 chaque pilule de période ≥ 44 px au doigt', h.length === 3 && h.every((x) => x >= 44), h.join(','));
      }
      await pg.locator('[data-sa-periode="j30"]').click(); await pg.waitForTimeout(200);
      const d = await deborde(pg);
      J.dit(vue, 'A5 rien ne déborde de la feuille', !d.length, d.join(' | '));
      // A6 : Argent → Statistiques (téléphone, v4).
      if (vue === 'tel-sombre') {
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
        await B.aller(pg, 'stats', 3000);   // Argent → Statistiques (`?tab=stats`)
        const e = pg.locator('[data-sa-ouvrir="argent"], [data-sa-ouvrir="stats"]').first();
        let a6 = false;
        if (await e.count()) { await e.scrollIntoViewIfNeeded().catch(() => {}); await e.click().catch(() => {}); a6 = await pg.waitForSelector('[data-sa="lu"]', { timeout: 10000 }).then(() => true).catch(() => false); }
        J.dit(vue, 'A6 Argent → Statistiques → « Statistiques d’achats » ouvre la même feuille', a6);
      }
      const err = JJ.erreurs.filter((x) => !/ResizeObserver|Service Worker registration blocked/.test(x));
      J.dit(vue, 'A5 aucune erreur JS', !err.length, err.slice(0, 3).join(' | '));
    } catch (e) { J.dit(vue, 'le banc a levé', false, String(e && e.message || e)); await capture(pg, `stats-achats-${vue}-leve`).catch(() => {}); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
