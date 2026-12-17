// ═════════════════════════════════════════════════════════════════════════════
//  BANC « NOTIFICATIONS AU CHOIX » — l'écran (17 déc., choix de Julien)
//  Paramètres → Notifications → « Par site » : un interrupteur par événement et par site (api/_lib/notif-sites.js).
//  Vendeur INVENTÉ (`_base-volume.cjs`), vrai `dist/` (`BANC_DIST`), 390 tactile et 1512, clair et sombre.
//   S1 la rangée « Par site » existe et dit « N sur N allumées » (rien posé ⇒ tout allumé, le défaut d'aujourd'hui) ;
//   S2 cinq événements, dans l'ordre : vente, offre, colis à retirer, bordereau, paiement ;
//   S3 vente et offre : quatre sites ; retirer, bordereau, paiement : Vinted seul + « pas encore possible » ;
//   S4 chaque rangée tient sur UNE ligne (≤ 64 px, comme les autres rangées de Notifications), cible ≥ 44 px, l'interrupteur est un vrai `role=switch` nommé ;
//   S5 toucher « Vente · eBay » écrit `push_prefs` avec `sites.vente.ebay = false` (et rien d'autre de changé) ;
//   S6 la ligne `push_prefs` porte déjà `sites.offre.leboncoin = false` ⇒ l'interrupteur est éteint à l'ouverture.
//  BANC_DIST=<dist d'origin/main> : rouge (la rangée n'existe pas). SHOTS=<dossier> : les captures.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const J = B.journal('notif-sites-ecran');
const VUESL = String(process.env.VUES || 'tel,ordi,tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const SHOTS = process.env.SHOTS || '';

async function ouvrirNotifs(nav, ICI, vue, prefs) {
  const base = B.fabriquer();
  if (prefs) {
    const r = base.rows.find((x) => x.id === 'push_prefs');
    if (r) r.data = prefs; else base.rows.push({ id: 'push_prefs', owner: (base.rows[0] || {}).owner, data: prefs });
  }
  const o = await B.ouvrir(nav, vue, base);
  o.ecrits = [];
  // L'écriture de `push_prefs` : on garde le CORPS et on répond comme la base (la ligne écrite).
  await o.pg.route(/rest\/v1\/app_data/, async (route) => {
    const rq = route.request();
    if (rq.method() === 'GET' || rq.method() === 'HEAD') return route.fallback();
    let corps = null; try { corps = JSON.parse(rq.postData() || 'null'); } catch (_) {}
    const ligne = Array.isArray(corps) ? corps[0] : corps;
    if (!ligne || !(ligne.id === 'push_prefs' || /id=eq\.push_prefs/.test(rq.url()))) return route.fallback();
    o.ecrits.push(ligne);
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ id: 'push_prefs', data: ligne.data }]) });
  });
  await B.demarrer(o.pg, ICI, 'settings');
  await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-categorie-contient*=" notifs "], [data-categorie-contient*=" notifications "], [data-categorie-contient*=" push "]')].find((e) => e.getClientRects().length); if (l) l.click(); }).catch(() => {});
  await o.pg.waitForTimeout(800);
  await o.pg.evaluate(() => { const vis = (e) => e && e.getClientRects().length; if ([...document.querySelectorAll('[data-notif-sites]')].some(vis)) return; const l = [...document.querySelectorAll('[data-reglage-id="push"], [data-sous-ouvrir="push"]')].find(vis); if (l) l.click(); }).catch(() => {});
  await o.pg.waitForSelector('[data-notif-sites]:visible', { timeout: 12000 }).catch(() => {});
  // Un seul panneau jugé : le VISIBLE (à l'ordinateur, un autre exemplaire peut rester monté, caché) ; les autres perdent l'attribut.
  await o.pg.evaluate(() => { for (const e of document.querySelectorAll('[data-notif-sites]')) if (!e.getClientRects().length) e.removeAttribute('data-notif-sites'); }).catch(() => {});
  await o.pg.waitForFunction(() => { const r = document.querySelector('[data-notif-sites] [data-notif-sites-resume]'); return r && r.dataset.notifSitesResume !== 'pas-su' ; }, null, { timeout: 8000 }).catch(() => {});
  return o;
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUESL) {
      { const o = await ouvrirNotifs(nav, ICI, vue, null); const pg = o.pg;
        const r1 = await pg.evaluate(() => { const d = document.querySelector('[data-notif-sites]'); if (!d) return null; const s = d.querySelector('[data-notif-sites-resume]'); return { resume: s && s.dataset.notifSitesResume, texte: s && s.innerText.trim() }; }).catch(() => null);
        J.dit(vue, 'S1 « Par site » : rien posé ⇒ 11 sur 11 allumées', r1 && r1.resume === '11', JSON.stringify(r1));
        await pg.evaluate(() => { const d = document.querySelector('[data-notif-sites]'); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } }).catch(() => {});
        await pg.waitForTimeout(500);
        const r = await pg.evaluate(() => {
          const evts = [...document.querySelectorAll('[data-notif-sites] [data-notif-site-evt]')].map((s) => ({ id: s.dataset.notifSiteEvt,
            sites: [...s.querySelectorAll('[data-np-site]')].map((l) => { const b = l.getBoundingClientRect(); const sw = l.querySelector('[role="switch"]'); const sb = sw && sw.getBoundingClientRect();
              return { k: l.dataset.npSite, etat: l.dataset.npSiteEtat, h: Math.round(b.height), sw: !!sw, nom: sw ? sw.getAttribute('aria-label') || '' : '', cible: sb ? Math.round(Math.max(sb.height, parseFloat(getComputedStyle(sw).minHeight) || 0)) : 0 }; }),
            absent: !!s.querySelector('[data-np-site-absent]') }));
          return evts;
        }).catch(() => null);
        J.dit(vue, 'S2 cinq événements, dans l’ordre', r && r.map((e) => e.id).join(',') === 'vente,offre,retirer,bordereau,argent', r && r.map((e) => e.id).join(','));
        if (r) {
          const n = Object.fromEntries(r.map((e) => [e.id, e.sites.length]));
          J.dit(vue, 'S3 vente et offre : 4 sites ; retirer, bordereau, paiement : Vinted + « pas encore possible »', n.vente === 4 && n.offre === 4 && n.retirer === 1 && n.bordereau === 1 && n.argent === 1 && r.filter((e) => e.absent).map((e) => e.id).join(',') === 'retirer,bordereau,argent', JSON.stringify(n));
          const lignes = r.flatMap((e) => e.sites);
          J.dit(vue, 'S4 une ligne par rangée (≤ 64 px), un vrai interrupteur nommé', lignes.length === 11 && lignes.every((l) => l.h <= 64 && l.h >= 44 && l.sw && l.nom.length > 5), JSON.stringify(lignes.filter((l) => !(l.h <= 64 && l.h >= 44 && l.sw && l.nom.length > 5)).slice(0, 3)));
          J.dit(vue, 'S4 rien posé ⇒ chaque interrupteur allumé', lignes.every((l) => l.etat === 'on'), lignes.filter((l) => l.etat !== 'on').map((l) => l.k).join(','));
        }
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true });
          const el = await pg.$('[data-notif-sites]');
          if (el) await el.screenshot({ path: path.join(SHOTS, `notif-sites-${vue}.png`) }).catch(() => {});
          await pg.screenshot({ path: path.join(SHOTS, `notif-sites-page-${vue}.png`) }).catch(() => {}); }
        // S5 — toucher « Vente · eBay »
        await pg.locator('[data-notif-sites] [data-np-site="vente:ebay"] [role="switch"]').first().click({ timeout: 4000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const der = o.ecrits[o.ecrits.length - 1];
        const d = der && der.data;
        J.dit(vue, 'S5 toucher « Vente · eBay » écrit sites.vente.ebay = false', !!(d && d.sites && d.sites.vente && d.sites.vente.ebay === false && Object.keys(d.sites).length === 1 && Object.keys(d.sites.vente).length === 1), String(JSON.stringify(d)).slice(0, 200));
        const etat = await pg.evaluate(() => (document.querySelector('[data-notif-sites] [data-np-site="vente:ebay"]') || { dataset: {} }).dataset.npSiteEtat).catch(() => null);
        J.dit(vue, 'S5 l’interrupteur montre « éteint »', etat === 'off', etat);
        await o.ctx.close(); }
      { const o = await ouvrirNotifs(nav, ICI, vue, { sites: { offre: { leboncoin: false } } });
        const r = await o.pg.evaluate(() => ({ e: (document.querySelector('[data-notif-sites] [data-np-site="offre:leboncoin"]') || { dataset: {} }).dataset.npSiteEtat, v: (document.querySelector('[data-notif-sites] [data-np-site="offre:vinted"]') || { dataset: {} }).dataset.npSiteEtat, n: (document.querySelector('[data-notif-sites] [data-notif-sites-resume]') || { dataset: {} }).dataset.notifSitesResume })).catch(() => null);
        J.dit(vue, 'S6 sites.offre.leboncoin = false lu ⇒ éteint, Vinted allumé, 10 sur 11', r && r.e === 'off' && r.v === 'on' && r.n === '10', JSON.stringify(r));
        await o.ctx.close(); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(process.env.SORTIE) ? 1 : 0);
})();
