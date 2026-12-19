// ═════════════════════════════════════════════════════════════════════════════
//  BANC « NOTIFICATIONS AU CHOIX » — l'écran (17 déc., choix de Julien)
//  Paramètres → Notifications → « Par site » : un interrupteur par événement et par site (api/_lib/notif-sites.js).
//  Vendeur INVENTÉ (`_base-volume.cjs`), vrai `dist/` (`BANC_DIST`), 390 tactile et 1512, clair et sombre.
//   S1 la liste « Par site » existe, posée sur la page (aucune carte autour), et dit combien d'événements sonnent (5 sur 5) ;
//   S2 UNE rangée par événement, dans l'ordre : vente, offre, colis à retirer, bordereau, paiement — et aucun interrupteur de
//      site ni « pas encore possible » hors de la feuille ;
//   S3 la ligne grise : « Tous les sites » pour vente et offre, « Vinted » pour les autres ;
//   S4 chaque rangée ≤ 64 px, un vrai interrupteur nommé ;
//   S5 toucher la rangée « Vente faite » ouvre la feuille : 4 sites ; y couper eBay écrit `sites.vente.ebay = false` seul,
//      et la ligne grise devient « Vinted, Leboncoin, Vestiaire Collective » ;
//   S6 la feuille « Colis à retirer » : Vinted seul + « Autres sites : pas encore possible » ;
//   S7 `sites.offre.leboncoin = false` déjà posé ⇒ la ligne grise de l'offre ne nomme plus Leboncoin, l'interrupteur reste allumé ;
//      éteindre l'interrupteur de l'offre pose `false` sur ses 4 sites.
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

const lire = (pg) => pg.evaluate(() => {
  const d = [...document.querySelectorAll('[data-notif-sites]')].find((e) => e.getClientRects().length);
  if (!d) return null;
  const evts = [...d.querySelectorAll('[data-notif-site-evt]')].map((l) => { const b = l.getBoundingClientRect(); const sw = l.querySelector('[role="switch"]');
    return { id: l.dataset.notifSiteEvt, etat: l.dataset.npEvtEtat, resume: (l.querySelector('[data-np-evt-resume]') || {}).textContent || '', h: Math.round(b.height), sw: !!sw, nom: sw ? sw.getAttribute('aria-label') || '' : '' }; });
  // Un seul niveau de fond : aucun ancêtre du titre « Par site » jusqu'au panneau ne porte de fond ni de bordure de carte.
  let carteAutour = false;
  for (let e = d; e && !e.classList.contains('vrm-set-panneau') && e !== document.body; e = e.parentElement) {
    const cs = getComputedStyle(e); if (e !== d && (cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') && cs.borderTopWidth !== '0px') carteAutour = true;
    if (e === d && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent') carteAutour = true;
  }
  return { n: d.dataset.notifSitesResume, evts, carteAutour, sitesHors: d.querySelectorAll('[data-np-site]').length, absentHors: d.querySelectorAll('[data-np-site-absent]').length };
}).catch(() => null);
const feuille = (pg) => pg.evaluate(() => {
  const f = [...document.querySelectorAll('[data-np-feuille]')].find((e) => e.getClientRects().length && e.getAttribute('data-np-feuille'));
  if (!f) return null;
  return { id: f.getAttribute('data-np-feuille'), sites: [...f.querySelectorAll('[data-np-site]')].map((l) => ({ k: l.dataset.npSite, etat: l.dataset.npSiteEtat, sw: !!l.querySelector('[role="switch"]') })), absent: !!f.querySelector('[data-np-site-absent]') };
}).catch(() => null);
const fermer = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); };

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUESL) {
      { const o = await ouvrirNotifs(nav, ICI, vue, null); const pg = o.pg;
        await pg.evaluate(() => { const d = [...document.querySelectorAll('[data-notif-sites]')].find((e) => e.getClientRects().length); if (d) d.scrollIntoView({ block: 'center' }); }).catch(() => {});
        await pg.waitForTimeout(500);
        const r = await lire(pg);
        J.dit(vue, 'S1 « Par site » posé sur la page (aucune carte autour) ; rien posé ⇒ 5 événements sur 5', r && r.n === '5' && !r.carteAutour, JSON.stringify(r && { n: r.n, carteAutour: r.carteAutour }));
        J.dit(vue, 'S2 une rangée par événement, dans l’ordre ; aucun site ni « pas encore possible » hors de la feuille', r && r.evts.map((e) => e.id).join(',') === 'vente,offre,retirer,bordereau,argent' && r.sitesHors === 0 && r.absentHors === 0, JSON.stringify(r && { ids: r.evts.map((e) => e.id), sitesHors: r.sitesHors, absentHors: r.absentHors }));
        if (r) {
          const R = Object.fromEntries(r.evts.map((e) => [e.id, e.resume]));
          J.dit(vue, 'S3 ligne grise : « Tous les sites » (vente, offre), « Vinted » (les autres)', R.vente === 'Tous les sites' && R.offre === 'Tous les sites' && R.retirer === 'Vinted' && R.bordereau === 'Vinted' && R.argent === 'Vinted', JSON.stringify(R));
          J.dit(vue, 'S4 rangées ≤ 64 px, un vrai interrupteur nommé, tous allumés', r.evts.length === 5 && r.evts.every((l) => l.h <= 64 && l.h >= 44 && l.sw && l.nom.length > 5 && l.etat === 'on'), JSON.stringify(r.evts.filter((l) => !(l.h <= 64 && l.h >= 44 && l.sw && l.nom.length > 5 && l.etat === 'on'))));
        }
        if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, `notif-sites-page-${vue}.png`) }).catch(() => {}); }
        // S5 — la feuille « Vente faite »
        await pg.locator('[data-notif-sites] [data-np-evt-ouvrir="vente"]:visible').first().click({ timeout: 4000 }).catch(() => {});
        await pg.waitForTimeout(700);
        const f = await feuille(pg);
        J.dit(vue, 'S5 toucher la rangée « Vente faite » ouvre sa feuille : 4 sites, chacun son interrupteur', f && f.id === 'vente' && f.sites.length === 4 && f.sites.every((x) => x.sw && x.etat === 'on') && !f.absent, JSON.stringify(f));
        const coul = await pg.evaluate(() => { const c = (e) => e ? getComputedStyle(e, '::before').backgroundColor : null; const page = [...document.querySelectorAll('[data-notif-sites] [data-notif-site-evt] [role="switch"][aria-checked="true"]')].find((e) => e.getClientRects().length); const f = document.querySelector('[data-np-feuille="vente"] [role="switch"][aria-checked="true"]'); return { page: c(page), feuille: c(f) }; }).catch(() => null);
        J.dit(vue, 'S5 dans la feuille, l’interrupteur allumé a la couleur de la page', coul && coul.page && coul.page === coul.feuille, JSON.stringify(coul));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `notif-sites-feuille-vente-${vue}.png`) }).catch(() => {});
        await pg.locator('[data-np-feuille="vente"] [data-np-site="vente:ebay"] [role="switch"]').first().click({ timeout: 4000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const der = o.ecrits[o.ecrits.length - 1];
        const d = der && der.data;
        J.dit(vue, 'S5 couper eBay écrit sites.vente.ebay = false, rien d’autre', !!(d && d.sites && d.sites.vente && d.sites.vente.ebay === false && Object.keys(d.sites).length === 1 && Object.keys(d.sites.vente).length === 1), String(JSON.stringify(d)).slice(0, 200));
        await fermer(pg);
        const r2 = await lire(pg);
        const v2 = r2 && r2.evts.find((e) => e.id === 'vente');
        J.dit(vue, 'S5 la ligne grise devient « Vinted, Leboncoin, Vestiaire Collective », l’interrupteur reste allumé', v2 && v2.resume === 'Vinted, Leboncoin, Vestiaire Collective' && v2.etat === 'on', JSON.stringify(v2));
        // S6 — la feuille « Colis à retirer »
        await pg.locator('[data-notif-sites] [data-np-evt-ouvrir="retirer"]:visible').first().click({ timeout: 4000 }).catch(() => {});
        await pg.waitForTimeout(700);
        const f6 = await feuille(pg);
        J.dit(vue, 'S6 « Colis à retirer » : Vinted seul + « Autres sites : pas encore possible » (dans la feuille)', f6 && f6.id === 'retirer' && f6.sites.length === 1 && f6.sites[0].k === 'retirer:vinted' && f6.absent, JSON.stringify(f6));
        if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `notif-sites-feuille-retirer-${vue}.png`) }).catch(() => {});
        await fermer(pg);
        await o.ctx.close(); }
      { const o = await ouvrirNotifs(nav, ICI, vue, { sites: { offre: { leboncoin: false } } }); const pg = o.pg;
        const r = await lire(pg);
        const of = r && r.evts.find((e) => e.id === 'offre');
        J.dit(vue, 'S7 sites.offre.leboncoin = false lu ⇒ « Vinted, eBay, Vestiaire Collective », interrupteur allumé', of && of.resume === 'Vinted, eBay, Vestiaire Collective' && of.etat === 'on', JSON.stringify(of));
        await pg.locator('[data-notif-sites] [data-notif-site-evt="offre"] [role="switch"]:visible').first().click({ timeout: 4000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const der = o.ecrits[o.ecrits.length - 1]; const d = der && der.data;
        const of2 = ((await lire(pg)) || { evts: [] }).evts.find((e) => e.id === 'offre');
        J.dit(vue, 'S7 éteindre « Offre reçue » pose false sur ses 4 sites ; la ligne dit « Aucun site »', !!(d && d.sites && d.sites.offre && ['vinted', 'ebay', 'leboncoin', 'vestiaire'].every((x) => d.sites.offre[x] === false)) && of2 && of2.etat === 'off' && of2.resume === 'Aucun site', JSON.stringify({ d: d && d.sites, of2 }));
        await o.ctx.close(); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(process.env.SORTIE) ? 1 : 0);
})();
