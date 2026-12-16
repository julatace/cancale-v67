// ═════════════════════════════════════════════════════════════════════════════
//  BANC « STATISTIQUES D'ACHATS » (13 déc., lot stats-achats). Julien : « je veux bien voir combien est-ce que je dépense par jour
//  […] par marque […] des statistiques sur mes achats ». Vrai `dist/`, vendeur INVENTÉ (`_base-volume`), 390 tactile et 1512,
//  clair et sombre (`VUES`, défaut : les quatre).
//    A1 (15 déc. soir, « mets les statistiques d'achat dans Ma journée ») Ma journée → la section « Achats » ouvre le détail ;
//       aucune entrée « Statistiques d'achats » dans Achats « ⋯ » ni dans Argent → Statistiques ;
//    A2 la publication écrite par l'écran Achats (ses achats inventés) est LUE : le détail dit « lu » ;
//    A3 sur une publication INVENTÉE aux cas difficiles (sans prix, annulé, dollars, sans marque, deux sites, deux comptes), la
//       période de Ma journée « Mois » (du 1er à aujourd'hui) : total « au moins » = la règle, les notes nommées, Par marque /
//       Par site / Par compte ;
//    A4 la période vient de Ma journée : « Semaine » change le chiffre ; le détail n'a ni onglets ni pilules de période ;
//    A5 rien ne déborde à droite (390 et 1512), aucune erreur JS.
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

// Ce que la règle doit rendre depuis `de` (le même filtre : annulé et autre devise écartés, sans prix compté sans montant).
function attendu(P, de) {
  const L = P.L.filter((l) => l[0] >= de && l[0] <= Date.now() && !l[6] && !(l[4] !== 'EUR' && l[3] != null));
  return { n: L.length, cent: L.reduce((t, l) => t + (l[3] || 0), 0), sansPrix: L.filter((l) => l[3] == null).length };
}
const debutMois = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(1); return d.getTime(); };
const debutSemaine = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const J = B.journal('stats-achats');
  // Ma journée → la section « Achats » (une ligne ou une tuile) : le détail s'ouvre.
  const ouvrirDepuisJournee = async (pg) => {
    await B.aller(pg, 'journee', 2500);
    const e = pg.locator('[data-sa-journee-ouvrir], [data-sa-journee-tuile]').first();
    await e.waitFor({ state: 'attached', timeout: 20000 });
    await e.scrollIntoViewIfNeeded().catch(() => {}); await e.click();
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
      await B.demarrer(pg, ICI, 'achats');
      await pg.waitForFunction(() => { try { return !!(JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner; } catch (_) { return false; } }, null, { timeout: 30000 }).catch(() => {});
      await pg.waitForSelector('[data-ach-plus]', { state: 'attached', timeout: 20000 }).catch(() => {});
      await pg.evaluate(() => { const b = document.querySelector('[data-ach-plus]'); if (b) b.click(); }); await pg.waitForTimeout(600);
      J.dit(vue, 'A1 Achats « ⋯ » : plus d’entrée « Statistiques d’achats »', await pg.locator('[data-sa-ouvrir]').count() === 0);
      await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(300);
      await pg.evaluate(() => { localStorage.setItem('vrm_v4_ind_periode', 'mois'); });
      const ok = await ouvrirDepuisJournee(pg);
      J.dit(vue, 'A1 Ma journée → la section « Achats » ouvre le détail', ok);
      if (!ok) { await capture(pg, `stats-achats-${vue}-echec`); continue; }
      await pg.waitForFunction(() => { const e = document.querySelector('[data-sa]'); return e && e.getAttribute('data-sa') === 'lu'; }, null, { timeout: 30000 }).catch(() => {});
      const a2 = await lu(pg);
      J.dit(vue, 'A2 la publication de l’écran Achats est lue', a2 && a2['data-sa'] === 'lu' && a2['data-sa-periode-choisie'] === 'mois', JSON.stringify(a2));
      J.dit(vue, 'A4 le détail : ni onglets ni pilules de période', await pg.locator('[data-sa-vues], [data-sa-pilules], [data-sa-periode]').count() === 0);
      const owner = await pg.evaluate(() => { try { return (JSON.parse(localStorage.getItem('vrm_achats_stats') || 'null') || {}).owner || ''; } catch (_) { return ''; } });
      J.dit(vue, 'A3 la publication porte le compte VRM de la session', !!owner, owner);
      const P = inventee(owner);
      await pg.evaluate((p) => { localStorage.setItem('vrm_achats_stats', JSON.stringify(p)); window.dispatchEvent(new Event('vrm:stats-achats')); }, P);
      const am = attendu(P, debutMois());
      await pg.waitForFunction((c) => { const e = document.querySelector('[data-sa]'); return e && e.getAttribute('data-sa-total') === String(c); }, am.cent, { timeout: 8000 }).catch(() => {});
      const s = await lu(pg);
      J.dit(vue, 'A3 Mois (du 1er à aujourd’hui) : total et nombre = la règle (annulé et dollars écartés, sans prix compté)', s && s['data-sa-total'] === String(am.cent) && s['data-sa-n'] === String(am.n) && s['data-sa-sans-prix'] === String(am.sansPrix), JSON.stringify([s && s['data-sa-total'], s && s['data-sa-n'], am]));
      const notes = await pg.$$eval('[data-sa-note]', (l) => l.map((e) => e.getAttribute('data-sa-note')));
      J.dit(vue, 'A3 un prix manquant est nommé, jamais compté 0', !am.sansPrix || notes.includes('sans-prix'), notes.join(','));
      const marques = await pg.$$eval('[data-sa-liste="marque"] [data-sa-groupe]', (l) => l.map((e) => e.getAttribute('data-sa-groupe')));
      J.dit(vue, 'A3 Par marque : « pas lue » en dernier s’il y en a', !marques.includes('') || marques[marques.length - 1] === '', marques.join(','));
      await capture(pg, `stats-achats-${vue}-mois`);
      // A4 : la période de Ma journée (« Semaine »), demandée comme le fait une tuile.
      await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(400);
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:stats-achats-ouvrir', { detail: { periode: 'semaine' } })));
      const as = attendu(P, debutSemaine());
      await pg.waitForFunction((c) => { const e = document.querySelector('[data-sa]'); return e && e.getAttribute('data-sa-periode-choisie') === 'semaine' && e.getAttribute('data-sa-total') === String(c); }, as.cent, { timeout: 8000 }).catch(() => {});
      const s7 = await lu(pg);
      J.dit(vue, 'A4 Semaine (du lundi) : le chiffre suit la période de Ma journée', s7 && s7['data-sa-periode-choisie'] === 'semaine' && s7['data-sa-total'] === String(as.cent), JSON.stringify([s7 && s7['data-sa-total'], as.cent]));
      await capture(pg, `stats-achats-${vue}-semaine`);
      const d = await deborde(pg);
      J.dit(vue, 'A5 rien ne déborde de la feuille', !d.length, d.join(' | '));
      if (vue === 'tel-sombre') {
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
        await B.aller(pg, 'stats', 3000);
        J.dit(vue, 'A1 Argent → Statistiques : plus d’entrée « Statistiques d’achats »', await pg.locator('[data-sa-ouvrir], [data-sa-ouvrir-coef]').count() === 0);
      }
      const err = JJ.erreurs.filter((x) => !/ResizeObserver|Service Worker registration blocked/.test(x));
      J.dit(vue, 'A5 aucune erreur JS', !err.length, err.slice(0, 3).join(' | '));
    } catch (e) { J.dit(vue, 'le banc a levé', false, String(e && e.message || e)); await capture(pg, `stats-achats-${vue}-leve`).catch(() => {}); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); srv.close();
  const ko = J.l.filter((x) => !x.ok).length; J.fin(); process.exit(ko ? 1 : 0);
})();
