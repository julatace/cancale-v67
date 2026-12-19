// ═════════════════════════════════════════════════════════════════════════════
//  BANC « ACCUEIL PERSONNALISÉ » (17 déc., choix de Julien) — Aujourd'hui met d'abord le site où CE vendeur vend le plus.
//  La règle (src/accueilSites.js) puis l'écran : vendeur INVENTÉ (`_base-volume.cjs`), vrai `dist/` (`BANC_DIST`), 390 tactile
//  et 1512, clair et sombre.
//   R1 la règle : 90 jours, du plus au moins ; égalité ⇒ l'ordre habituel ; aucune vente ⇒ les sites reliés ; pas su ⇒ rien ;
//      le choix à la main gagne ; « pas su » ne remplace jamais l'ordre gardé ;
//   A1 Aujourd'hui (390) : les cases « Par site » suivent l'ordre calculé (le vendeur inventé ne vend que sur Vinted) ;
//   A2 un ordre GARDÉ (eBay d'abord) est celui du premier rendu et n'en bouge pas ; le calcul frais est gardé pour la prochaine ouverture ;
//   A3 un ordre choisi à la main (Vestiaire, eBay, Vinted, Leboncoin) gagne, et ne fait paraître aucun site sans compte ni vente ;
//   A4 les cases ne changent jamais d'ordre pendant le chargement (observées de leur apparition à 8 s) ;
//   O1 Réglages → « Ordre des sites » : « Automatique » allumé par défaut ; une poignée « ≡ » par rangée ; pas de « Monter » en
//      tête ni de « Descendre » en bas ; éteint ⇒ « Monter » (clavier) écrit `vrm_ordre_sites` ; GLISSER la poignée range aussi.
//  BANC_DIST=<dist d'origin/main> : rouge. SHOTS=<dossier> : les captures.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const J = B.journal('accueil-sites');
const VUESL = String(process.env.VUES || 'tel,ordi,tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const SHOTS = process.env.SHOTS || '';

async function regle() {
  global.localStorage = { _: {}, getItem(k) { return this._[k] ?? null; }, setItem(k, v) { this._[k] = String(v); }, removeItem(k) { delete this._[k]; } };
  let m; try { m = await import('file://' + path.join(B.R, 'src', 'accueilSites.js')); } catch (e) { J.dit('regle', 'R1 src/accueilSites.js se charge', false, e.message); return; }
  const now = Date.UTC(2026, 11, 17, 12), JR = 86400000;
  const L = [{ plateforme: 'eBay', ts: now - JR }, { plateforme: 'eBay', ts: now - 2 * JR }, { plateforme: 'Vinted', ts: now - 3 * JR }, { plateforme: 'Vinted', ts: now - 95 * JR }, { plateforme: 'Vinted', ts: now - 120 * JR }, { plateforme: 'Leboncoin', ts: now - 89 * JR }];
  const c = m.ventesParSite(L, now);
  J.dit('regle', 'R1 90 jours : eBay 2, Vinted 1, Leboncoin 1', c && c.ebay === 2 && c.vinted === 1 && c.leboncoin === 1 && c.vestiaire === 0, JSON.stringify(c));
  const o = m.ordreCalcule({ compte: c, relies: ['vinted', 'ebay', 'vestiaire', 'leboncoin'] });
  J.dit('regle', 'R1 du plus au moins, égalité ⇒ ordre habituel, puis les reliés sans vente', o && o.ordre.join(',') === 'ebay,vinted,leboncoin,vestiaire' && o.source === 'ventes', JSON.stringify(o));
  const r = m.ordreCalcule({ compte: { vinted: 0, leboncoin: 0, ebay: 0, vestiaire: 0 }, relies: ['vestiaire', 'leboncoin'] });
  J.dit('regle', 'R1 aucune vente ⇒ les sites reliés, dans l’ordre habituel', r && r.ordre.join(',') === 'leboncoin,vestiaire' && r.source === 'relies', JSON.stringify(r));
  J.dit('regle', 'R1 rien de su ⇒ aucun ordre calculé', m.ordreCalcule({ compte: null, relies: undefined }) === null);
  J.dit('regle', 'R1 un choix à la main gagne', m.ordreMontre({ choix: { ordre: ['vestiaire', 'vinted'] }, calcule: o }).ordre.join(',') === 'vestiaire,vinted');
  m.__oublierAccueil(); global.localStorage._ = { vrm_ordre_sites_cache: JSON.stringify({ ordre: ['vestiaire', 'ebay'], source: 'ventes', at: 1 }) };
  m.publierSitesRelies(['vinted', 'ebay']);
  J.dit('regle', 'R1 avant toute vente lue, l’ordre gardé sur l’appareil est montré (rien de calculé)', m.ordreSitesCourant().ordre.join(',') === 'vestiaire,ebay' && m.ordreSitesCourant().source === 'cache', JSON.stringify(m.ordreSitesCourant()));
  m.publierVentesAccueil(L, now);
  J.dit('regle', 'R1 rien ne saute : les cases montrées (ordre gardé) restent à leur place ; le calcul frais est gardé pour la prochaine ouverture', m.ordreSitesCourant().cases.join(',') === 'vestiaire,ebay' && JSON.parse(global.localStorage._.vrm_ordre_sites_cache).ordre.join(',') === 'ebay,vinted,leboncoin', JSON.stringify({ cases: m.ordreSitesCourant().cases, cache: global.localStorage._.vrm_ordre_sites_cache }));
  m.__oublierAccueil(); m.publierVentesAccueil(L, now); m.publierSitesRelies(['vinted', 'ebay']);
  J.dit('regle', 'R1 à la prochaine ouverture, l’ordre frais', m.ordreSitesCourant().cases.join(',') === 'ebay,vinted,leboncoin', JSON.stringify(m.ordreSitesCourant().cases));
  m.poserOrdreSites(['leboncoin', 'vinted', 'ebay']);
  J.dit('regle', 'R1 un nouveau choix à la main range tout de suite (son geste)', m.ordreSitesCourant().cases.join(',') === 'leboncoin,vinted,ebay', JSON.stringify(m.ordreSitesCourant().cases));
  m.poserOrdreSites(null);
  m.__oublierAccueil(); global.localStorage._ = { vrm_ordre_sites: JSON.stringify({ v: 1, ordre: ['vestiaire', 'ebay', 'vinted'] }) };
  J.dit('regle', 'R1 un choix à la main avant de savoir où il vend : aucune case (rien qui disparaîtrait)', m.ordreSitesCourant().cases.length === 0, JSON.stringify(m.ordreSitesCourant().cases));
  m.__oublierAccueil(); global.localStorage._ = {};
  m.publierVentesAccueil(L, now); m.publierSitesRelies(['vinted', 'ebay']);
  const garde = JSON.parse(global.localStorage._.vrm_ordre_sites_cache || 'null');
  m.publierVentesAccueil(null, now);
  const apres = JSON.parse(global.localStorage._.vrm_ordre_sites_cache || 'null');
  J.dit('regle', 'R1 l’ordre calculé est gardé ; « pas su » ne le remplace pas', garde && garde.ordre.join(',') === 'ebay,vinted,leboncoin' && apres && apres.ordre.join(',') === garde.ordre.join(',') && m.ordreSitesCourant().ordre.join(',') === 'ebay,vinted,leboncoin', JSON.stringify({ garde, apres, montre: m.ordreSitesCourant().ordre }));
}

async function journee(nav, ICI, vue, init) {
  const o = await B.ouvrir(nav, vue, B.fabriquer());
  if (init) await o.pg.addInitScript((kv) => { try { for (const [k, v] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }, init);
  // Chaque ordre des cases vu, de leur apparition à la fin : un MutationObserver posé avant tout script de l'app.
  await o.pg.addInitScript(() => { window.__ordres = []; const vu = () => { const e = document.querySelector('[data-v4-sites]'); if (!e) return; const ord = [...e.querySelectorAll('[data-v4-site]')].map((x) => x.dataset.v4Site).join(','); if (window.__ordres[window.__ordres.length - 1] !== ord) window.__ordres.push(ord); };
    new MutationObserver(vu).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-v4-sites'] }); });
  await B.demarrer(o.pg, ICI, 'journee');
  await o.pg.evaluate(() => { const e = document.querySelector('[data-v4-sites]'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {});
  await o.pg.waitForTimeout(5500);
  await o.pg.evaluate(() => { const e = document.querySelector('[data-v4-sites]'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {});
  await o.pg.waitForTimeout(300);
  const r = await o.pg.evaluate(() => { const e = document.querySelector('[data-v4-sites]'); return { ordres: window.__ordres, source: e ? e.dataset.v4SitesOrdre : null, cases: e ? [...e.querySelectorAll('[data-v4-site]')].map((x) => x.dataset.v4Site) : null }; }).catch(() => null);
  return { o, r };
}

(async () => {
  await regle();
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUESL) {
      const tel = vue.startsWith('tel');
      if (tel) {
        { const { o, r } = await journee(nav, ICI, vue, null);
          J.dit(vue, 'A1 Aujourd’hui : les cases suivent l’ordre calculé (Vinted, seul site qui vend)', r && r.cases && r.cases[0] === 'vinted' && r.source === 'ventes', JSON.stringify(r));
          J.dit(vue, 'A4 les cases ne changent jamais d’ordre pendant le chargement', r && r.ordres.length === 1, JSON.stringify(r && r.ordres));
          if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await o.pg.screenshot({ path: path.join(SHOTS, `accueil-sites-calcule-${vue}.png`) }).catch(() => {}); }
          await o.ctx.close(); }
        { const { o, r } = await journee(nav, ICI, vue, { vrm_ordre_sites_cache: { ordre: ['ebay', 'vinted'], source: 'ventes', at: 1 } });
          const cache = await o.pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_ordre_sites_cache') || 'null'); } catch (_) { return null; } }).catch(() => null);
          J.dit(vue, 'A2 un ordre gardé (eBay d’abord) : montré au premier rendu, jamais réordonné ; le calcul frais gardé pour la prochaine ouverture', r && r.ordres.length === 1 && r.ordres[0] === 'ebay,vinted' && cache && cache.ordre && cache.ordre.join(',') === 'vinted', JSON.stringify({ ordres: r && r.ordres, cache }));
          await o.ctx.close(); }
        { const { o, r } = await journee(nav, ICI, vue, { vrm_ordre_sites: { v: 1, ordre: ['vestiaire', 'ebay', 'vinted', 'leboncoin'], at: 1 } });
          J.dit(vue, 'A3 le choix à la main gagne (aucun site sans compte ni vente ajouté)', r && r.source === 'choix' && r.cases && r.cases[0] !== 'leboncoin' && r.cases.indexOf('vinted') >= 0 && r.ordres.length === 1, JSON.stringify(r));
          if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, `accueil-sites-main-${vue}.png`) }).catch(() => {});
          await o.ctx.close(); }
      }
      // O1 — Réglages → « Ordre des sites »
      { const o = await B.ouvrir(nav, vue, B.fabriquer());
        await B.demarrer(o.pg, ICI, 'settings');
        await o.pg.waitForSelector('[data-categorie-contient*=" ordre-sites "]', { timeout: 20000 }).catch(() => {});
        await o.pg.locator('[data-categorie-contient*=" ordre-sites "]:visible').first().click({ timeout: 4000 }).catch(() => {});
        await o.pg.waitForTimeout(600);
        await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-reglage-ordre-sites]')].find((e) => e.getClientRects().length); if (l) { l.scrollIntoView({ block: 'center' }); l.click(); } }).catch(() => {});
        await o.pg.waitForSelector('[data-ordre-sites]', { timeout: 10000 }).catch(() => {});
        await o.pg.evaluate(() => { const e = document.querySelector('[data-ordre-sites]'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {});
        await o.pg.waitForTimeout(600);
        const a = await o.pg.evaluate(() => { const e = document.querySelector('[data-ordre-sites]'); return e ? { etat: e.dataset.ordreSites, liste: e.dataset.ordreSitesListe, lignes: [...e.querySelectorAll('.vrm-np-ligne')].map((l) => Math.round(l.getBoundingClientRect().height)) } : null; }).catch(() => null);
        J.dit(vue, 'O1 « Ordre des sites » : automatique par défaut, 4 sites, une ligne par rangée (≤ 64 px)', a && a.etat === 'auto' && a.liste.split(',').length === 4 && a.lignes.every((h) => h >= 44 && h <= 64), JSON.stringify(a));
        if (SHOTS) { const el = await o.pg.$('[data-ordre-sites]'); if (el) await el.screenshot({ path: path.join(SHOTS, `ordre-sites-auto-${vue}.png`) }).catch(() => {}); }
        await o.pg.locator('[data-ordre-sites-auto]').first().click({ timeout: 4000 }).catch(() => {});
        await o.pg.waitForSelector('[data-ordre-sites="main"] [data-ordre-monter]', { timeout: 5000 }).catch(() => {});
        const dernier = await o.pg.evaluate(() => { const b = [...document.querySelectorAll('[data-ordre-monter]')].pop(); if (!b) return null; const s = b.dataset.ordreMonter; b.click(); return s; }).catch(() => null);
        await o.pg.waitForTimeout(600);
        const b = await o.pg.evaluate(() => { let v = null; try { v = JSON.parse(localStorage.getItem('vrm_ordre_sites') || 'null'); } catch (_) {} const e = document.querySelector('[data-ordre-sites]'); return { etat: e && e.dataset.ordreSites, liste: e && e.dataset.ordreSitesListe, choix: v && v.ordre }; }).catch(() => null);
        J.dit(vue, 'O1 « Automatique » éteint, « Monter » range et écrit vrm_ordre_sites', b && b.etat === 'main' && dernier && b.choix && b.choix.indexOf(dernier) === 2 && b.liste === b.choix.join(','), JSON.stringify({ dernier, ...b }));
        const btn = await o.pg.evaluate(() => { const e = document.querySelector('[data-ordre-sites]'); const r = e ? [...e.querySelectorAll('[data-ordre-site]')] : []; return { tuiles: r.map((x) => { const t = x.querySelector('[data-ordre-tuile]'); if (!t) return null; const b = t.getBoundingClientRect(); return { forme: t.dataset.msForme, l: Math.round(b.width), h: Math.round(b.height), fond: getComputedStyle(t).backgroundColor }; }), poignees: e ? e.querySelectorAll('[data-ordre-poignee]').length : 0, monterTete: !!(r[0] && r[0].querySelector('[data-ordre-monter]')), descendreBas: !!(r[r.length - 1] && r[r.length - 1].querySelector('[data-ordre-descendre]')), monter: e ? e.querySelectorAll('[data-ordre-monter]').length : 0, descendre: e ? e.querySelectorAll('[data-ordre-descendre]').length : 0, nomme: e ? [...e.querySelectorAll('[data-ordre-monter],[data-ordre-descendre]')].every((b) => (b.getAttribute('aria-label') || '').length > 4) : false }; }).catch(() => null);
        J.dit(vue, 'O1 la tuile de la marque (36 px, fond) sur chaque rangée', btn && btn.tuiles.length === 4 && btn.tuiles.every((t) => t && t.forme === 'tuile' && t.l === 36 && t.h === 36 && t.fond !== 'rgba(0, 0, 0, 0)'), JSON.stringify(btn && btn.tuiles));
        J.dit(vue, 'O1 une poignée par rangée ; pas de « Monter » en tête, pas de « Descendre » en bas ; boutons nommés', btn && btn.poignees === 4 && !btn.monterTete && !btn.descendreBas && btn.monter === 3 && btn.descendre === 3 && btn.nomme, JSON.stringify(btn));
        // GLISSER : la poignée de la dernière rangée, tirée tout en haut.
        const avantG = await o.pg.evaluate(() => (document.querySelector('[data-ordre-sites]') || { dataset: {} }).dataset.ordreSitesListe).catch(() => null);
        const poignees = o.pg.locator('[data-ordre-sites] [data-ordre-poignee]');
        const bb = await poignees.last().boundingBox().catch(() => null), bt = await poignees.first().boundingBox().catch(() => null);
        if (bb && bt) { const x = bb.x + bb.width / 2; await o.pg.mouse.move(x, bb.y + bb.height / 2); await o.pg.mouse.down(); for (let k = 1; k <= 8; k++) await o.pg.mouse.move(x, bb.y + bb.height / 2 - (bb.y - bt.y) * k / 8 - (k === 8 ? 10 : 0)); await o.pg.mouse.up(); }
        await o.pg.waitForTimeout(600);
        const apresG = await o.pg.evaluate(() => { let v = null; try { v = JSON.parse(localStorage.getItem('vrm_ordre_sites') || 'null'); } catch (_) {} return { liste: (document.querySelector('[data-ordre-sites]') || { dataset: {} }).dataset.ordreSitesListe, choix: v && v.ordre }; }).catch(() => null);
        const attendu = avantG ? [avantG.split(',').pop(), ...avantG.split(',').slice(0, -1)].join(',') : '';
        J.dit(vue, 'O1 glisser la poignée de la dernière rangée en haut la met en tête et l’écrit', apresG && apresG.liste === attendu && apresG.choix && apresG.choix.join(',') === attendu, JSON.stringify({ avantG, attendu, ...apresG }));
        if (SHOTS) { await o.pg.evaluate(() => { const e = document.querySelector('[data-ordre-sites]'); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {}); await o.pg.screenshot({ path: path.join(SHOTS, `ordre-sites-main-${vue}.png`) }).catch(() => {}); }
        await o.ctx.close(); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(process.env.SORTIE) ? 1 : 0);
})();
