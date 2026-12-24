// ═════════════════════════════════════════════════════════════════════════════
//  BANC « PROPOSITIONS 251 » (24 déc.) — ce que le vendeur VOIT des propositions 251, 252, 259, 268 et 271.
//  Vendeur INVENTÉ (`_base-volume.cjs`), vrai `dist/` (`BANC_DIST`), 390 tactile et 1512 (clair et sombre).
//   P1 (252) Réglages → Notifications : « Au plus par jour » (5 · 8 · 12 · Sans, 8 par défaut) ; « 12 » écrit
//      `push_prefs.plafondJour = 12` ;
//   P2 (259) « Notifications discrètes » : éteint par défaut ; le toucher écrit `push_prefs.discretes = true` ;
//   P3 (251) « Par e-mail » → « Tes e-mails » : neuf sortes, les trois au choix avec leur interrupteur, chaque aperçu le
//      vrai sujet (jamais une clé, jamais « … » une fois chargé), rien ne déborde ;
//   P4 (268) « Tout va bien ? » : le navigateur peut effacer la copie ⇒ une rangée À SAVOIR, jamais comptée à régler ;
//   P5 (271) l'inscription : « julie@gmial.com » ⇒ « Tu voulais dire julie@gmail.com ? », « Oui, corriger » la pose.
//  BANC_DIST=<dist d'avant> : rouge (rien de tout ça n'existe). SHOTS=<dossier> : les captures.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const J = B.journal('propositions-251');
const VUESL = String(process.env.VUES || 'tel-sombre,ordi-sombre,tel').split(',').map((x) => x.trim()).filter(Boolean);
const SHOTS = process.env.SHOTS || '';
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const vis = (pg, sel) => pg.evaluate((s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length), sel).catch(() => false);

const STOCKAGE_NON = () => { try { Object.defineProperty(navigator, 'storage', { configurable: true, get: () => ({ persisted: () => Promise.resolve(false), persist: () => Promise.resolve(false), estimate: () => Promise.resolve({ usage: 1, quota: 100 }) }) }); } catch (_) {} };

async function ouvrirReglages(nav, ICI, vue, { proprio = false, reglage = 'push' } = {}) {
  const base = B.fabriquer();
  const o = await B.ouvrir(nav, vue, base);
  o.ecrits = [];
  await o.pg.addInitScript(STOCKAGE_NON);
  await o.pg.route(/rest\/v1\/app_data/, async (route) => {
    const rq = route.request();
    if (rq.method() === 'GET' || rq.method() === 'HEAD') return route.fallback();
    let corps = null; try { corps = JSON.parse(rq.postData() || 'null'); } catch (_) {}
    const ligne = Array.isArray(corps) ? corps[0] : corps;
    if (!ligne || !(ligne.id === 'push_prefs' || /id=eq\.push_prefs/.test(rq.url()))) return route.fallback();
    o.ecrits.push(ligne);
    { const r = base.rows.find((x) => x.id === 'push_prefs'); if (r) r.data = ligne.data; else base.rows.push({ id: 'push_prefs', owner: ligne.owner || (base.rows[0] || {}).owner, data: ligne.data }); }
    return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify([{ id: 'push_prefs', data: ligne.data }]) });
  });
  await o.pg.route(/\/api\/compte\?mode=(bilan-mois|bilan-semaine-mail|relances)/, (route) => {
    const u = route.request().url();
    const corps = /relances/.test(u) ? { ok: true, abonne: true, configure: true } : { ok: true, actif: true, configure: true, envois: {} };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) });
  });
  if (proprio) {
    // (255) Le propriétaire de l'installation : la route légère le dit, et le tableau des inscrits rend le temps jusqu'au premier chiffre.
    await o.pg.route(/\/api\/compte\?mode=proprietaire/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"proprietaire":true}' }));
    await o.pg.route(/\/api\/compte\?mode=pilotage&quoi=parcours/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PARCOURS_BANC) }));
  }
  // Le lien d'un réglage nommé (`?tab=settings&reglage=X`, App.jsx) : l'écran s'ouvre droit dessus.
  await B.demarrer(o.pg, ICI, `settings&reglage=${reglage}`);
  return o;
}
// Un tableau d'inscrits INVENTÉ (la forme de api/_lib/parcours-comptes.js), avec le temps jusqu'au premier chiffre.
const PARCOURS_BANC = { ok: true, total: 14, entonnoir: { crees: 14, ouvert: 13, extension: 10, lecture: 8, parcoursFini: 1, abonnes: 3 }, arrets: { cree: 1, ouvert: 3, extension: 2, lecture: 8 },
  etapes: null, semaines: [], lignes: [], raisons: {}, demarrage: { ok: true, assez: false, seuil: 5 },
  premierResultat: { ok: true, assez: true, seuil: 5, n: 12, avant: 2,
    etapes: [{ etape: 'extension', atteinte: 10, mediane: 4, tranches: { 5: 6, 15: 3, 60: 1, 1440: 0, plus: 0 } }, { etape: 'dressing', atteinte: 8, mediane: 11, tranches: { 5: 1, 15: 4, 60: 2, 1440: 1, plus: 0 } }, { etape: 'numeros', atteinte: 5, mediane: 95, tranches: { 5: 0, 15: 0, 60: 2, 1440: 2, plus: 1 } }, { etape: 'benefice', atteinte: 2, mediane: null, tranches: null }],
    arrets: { extension: 2, dressing: 2, numeros: 3, benefice: 3, colis: 1, republier: 1, favoris: 0, fini: 0 } } };
const ouvrirSous = async (pg, id) => {
  await pg.evaluate((id) => { const l = [...document.querySelectorAll(`[data-reglage-id="${id}"], [data-sous-ouvrir="${id}"]`)].find((e) => e.getClientRects().length); if (l) l.click(); }, id).catch(() => {});
  await pg.waitForTimeout(1200);
};

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUESL) {
      const o = await ouvrirReglages(nav, ICI, vue); const pg = o.pg;
      // Réglages → Notifications (le panneau « push »), puis « Ce que tu reçois » déplié.
      await pg.waitForFunction(() => [...document.querySelectorAll('[data-np-plafond]')].length > 0, null, { timeout: 15000 }).catch(() => {});
      if (!(await pg.evaluate(() => !!document.querySelector('[data-np-plafond]')).catch(() => false))) {
        await pg.locator('[data-categorie-ouvrir="notifications"]').first().click({ timeout: 8000, force: true }).catch(() => {});
        await pg.waitForFunction(() => !!document.querySelector('[data-np-plafond], [data-reglage-id="push"]'), null, { timeout: 15000 }).catch(() => {});
      }
      await pg.waitForTimeout(900);
      if (process.env.BANC_DEBUG) console.log(await pg.evaluate(() => JSON.stringify({ np: !!document.querySelector('[data-np-plafond]'), push: !!document.querySelector('[data-reglage-id="push"]'), ecran: document.title })));
      if (!(await pg.evaluate(() => !!document.querySelector('[data-np-plafond]')).catch(() => false))) await ouvrirSous(pg, 'push');
      // Les rangées vivent dans un repli (« Heures calmes et rythme ») : on l'ouvre, puis on les montre.
      await pg.evaluate(() => { for (const p of document.querySelectorAll('[data-np-plafond]')) { let d = p.closest('details'); while (d) { d.open = true; d = d.parentElement && d.parentElement.closest('details'); } } const v = [...document.querySelectorAll('[data-np-plafond]')].find((e) => e.getClientRects().length); if (v) v.scrollIntoView({ block: 'center' }); }).catch(() => {});
      await pg.waitForTimeout(900);
      await pg.waitForTimeout(300);
      const p1 = await pg.evaluate(() => { const p = [...document.querySelectorAll('[data-np-plafond]')].find((e) => e.getClientRects().length); const d = [...document.querySelectorAll('[data-np-discretes]')].find((e) => e.getClientRects().length);
        return { plafond: p ? p.getAttribute('data-np-plafond') : null, choix: p ? [...p.querySelectorAll('[data-np-plafond-choix]')].map((x) => x.getAttribute('data-np-plafond-choix')) : [], discretes: d ? d.getAttribute('data-np-discretes') : null,
          deborde: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 }; }).catch(() => null);
      J.dit(vue, 'P1 « Au plus par jour » : 5 · 8 · 12 · Sans, 8 par défaut', !!p1 && p1.plafond === '8' && p1.choix.join(',') === '5,8,12,0', JSON.stringify(p1));
      J.dit(vue, 'P2 « Notifications discrètes » : éteint par défaut ; rien ne déborde', !!p1 && p1.discretes === 'off' && !p1.deborde, JSON.stringify(p1));
      await capture(pg, `notifs-plafond-discretes-${vue}`);
      await pg.locator('[data-np-plafond-choix="12"]:visible').first().click({ timeout: 4000 }).catch(() => {});
      await pg.waitForTimeout(1200);
      const e1 = o.ecrits[o.ecrits.length - 1];
      J.dit(vue, 'P1 « 12 » écrit push_prefs.plafondJour = 12', !!(e1 && e1.data && e1.data.plafondJour === 12), JSON.stringify(e1 && e1.data));
      await pg.locator('[data-np-discretes] [role="switch"]:visible, [data-np-discretes] button:visible').first().click({ timeout: 4000 }).catch(() => {});
      await pg.waitForTimeout(1200);
      const e2 = o.ecrits[o.ecrits.length - 1];
      J.dit(vue, 'P2 le toucher écrit push_prefs.discretes = true (et garde le plafond)', !!(e2 && e2.data && e2.data.discretes === true && e2.data.plafondJour === 12), JSON.stringify(e2 && e2.data));
      await capture(pg, `notifs-plafond-discretes-poses-${vue}`);
      // P3 — « Tes e-mails »
      await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-np-tes-mails]')].find((e) => e.getClientRects().length); if (b) b.scrollIntoView({ block: 'center' }); }).catch(() => {});
      await pg.waitForTimeout(400);
      await capture(pg, `carte-mails-${vue}`);
      await pg.locator('[data-np-tes-mails]:visible').first().click({ timeout: 5000 }).catch(() => {});
      await pg.waitForFunction(() => { const f = [...document.querySelectorAll('[data-ce-feuille="1"]')].find((e) => e.getClientRects().length); return f && [...f.querySelectorAll('[data-ce-apercu]')].every((a) => a.textContent && !/…/.test(a.textContent)); }, null, { timeout: 15000 }).catch(() => {});
      await pg.waitForTimeout(600);
      const p3 = await pg.evaluate(() => {
        const f = [...document.querySelectorAll('[data-ce-feuille="1"]')].find((e) => e.getClientRects().length); if (!f) return null;
        const fr = f.getBoundingClientRect();
        const s = [...f.querySelectorAll('[data-ce-sorte]')].map((r) => ({ id: r.getAttribute('data-ce-sorte'), toujours: r.hasAttribute('data-ce-toujours'), sw: !!r.querySelector('[role="switch"]'), sujet: ((r.querySelector('.vrm-ce-sujet') || {}).textContent || '').trim(), deb: r.getBoundingClientRect().right > fr.right + 1 }));
        return { n: s.length, s, page: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 };
      }).catch(() => null);
      J.dit(vue, 'P3 « Tes e-mails » : neuf sortes, les trois au choix avec leur interrupteur, les autres sans', !!p3 && p3.n === 9 && p3.s.filter((x) => !x.toujours).every((x) => x.sw) && p3.s.filter((x) => x.toujours).every((x) => !x.sw) && p3.s.filter((x) => !x.toujours).length === 3, JSON.stringify(p3 && p3.s.map((x) => [x.id, x.toujours, x.sw])));
      J.dit(vue, 'P3 chaque aperçu est un vrai sujet (ni clé, ni « … », ni trou {x})', !!p3 && p3.s.every((x) => x.sujet.length > 6 && !/…|\{\w+\}|p251\.|\.sujet/.test(x.sujet)), JSON.stringify(p3 && p3.s.map((x) => x.sujet)));
      J.dit(vue, 'P3 rien ne déborde', !!p3 && !p3.page && p3.s.every((x) => !x.deb), JSON.stringify(p3 && p3.s.filter((x) => x.deb).map((x) => x.id)));
      await capture(pg, `tes-emails-haut-${vue}`);
      await pg.evaluate(() => { const f = [...document.querySelectorAll('[data-ce-feuille="1"]')].find((e) => e.getClientRects().length); const t = f && f.querySelector('[data-ce-groupe="toujours"]'); if (t) t.scrollIntoView({ block: 'start' }); }).catch(() => {});
      await pg.waitForTimeout(500);
      await capture(pg, `tes-emails-toujours-${vue}`);
      await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
      // P4 — « Tout va bien ? »
      await B.aller(pg, 'settings&reglage=toutvabien', 2500);
      if (!(await vis(pg, '[data-tout-va-bien]'))) { await B.aller(pg, 'settings', 1500); await ouvrirSous(pg, 'toutvabien'); }
      await pg.waitForFunction(() => document.querySelector('[data-tout-va-bien]:not([data-tout-va-bien="lecture"])'), null, { timeout: 20000 }).catch(() => {});
      await pg.evaluate(() => { const r = document.querySelector('[data-tvb-point="stockage"]'); if (r) r.scrollIntoView({ block: 'center' }); }).catch(() => {});
      await pg.waitForTimeout(700);
      const p4 = await pg.evaluate(() => { const r = [...document.querySelectorAll('[data-tvb-point="stockage"]')].find((e) => e.getClientRects().length); const t = document.querySelector('[data-tout-va-bien]');
        return { rangee: !!r, texte: r ? r.textContent.trim().slice(0, 160) : '', type: r ? r.getAttribute('data-tvb-type') : null, geste: r ? r.getAttribute('data-tvb-geste-code') : null, aFaire: t ? t.getAttribute('data-tvb-a-faire') : null, etat: t ? t.getAttribute('data-tout-va-bien') : null }; }).catch(() => null);
      J.dit(vue, 'P4 « Tout va bien ? » dit que ce navigateur peut effacer la copie, avec son geste', !!p4 && p4.rangee && p4.type === 'stockage' && p4.geste === 'stockage' && /effacer/i.test(p4.texte), JSON.stringify(p4));
      await capture(pg, `tout-va-bien-stockage-${vue}`);
      { const errs = o.J.erreurs.filter((x) => !/Service Worker registration blocked/.test(x)); J.dit(vue, 'aucune erreur dans la page', !errs.length, errs.slice(0, 3).join(' | ')); }
      await o.ctx.close();
      // P6 (255) — l'admin : de l'inscription au premier chiffre.
      { const a = await ouvrirReglages(nav, ICI, vue, { proprio: true, reglage: 'nouveaux-comptes' }); const pa = a.pg;
        await pa.waitForTimeout(1500);
        if (!(await vis(pa, '[data-nouveaux-comptes]'))) await ouvrirSous(pa, 'nouveaux-comptes');
        await pa.waitForFunction(() => !!document.querySelector('[data-nc-premier-resultat]'), null, { timeout: 15000 }).catch(() => {});
        await pa.evaluate(() => { const s = [...document.querySelectorAll('[data-nc-premier-resultat]')].find((e) => e.getClientRects().length); if (s) s.scrollIntoView({ block: 'start' }); }).catch(() => {});
        await pa.waitForTimeout(600);
        const p6 = await pa.evaluate(() => { const s = [...document.querySelectorAll('[data-nc-premier-resultat]')].find((e) => e.getClientRects().length); if (!s) return null;
          return { n: s.getAttribute('data-nc-premier-resultat'), etapes: [...s.querySelectorAll('[data-nc-pr-etape]')].map((x) => [x.getAttribute('data-nc-pr-etape'), x.getAttribute('data-mediane'), x.textContent.trim()]), arrets: s.querySelectorAll('[data-nc-pr-arret]').length, avant: !!s.querySelector('[data-nc-pr-avant]') }; }).catch(() => null);
        J.dit(vue, 'P6 l’admin dit le temps jusqu’au premier chiffre par étape (« — » sous 5), et où ils s’arrêtent', !!p6 && p6.n === '12' && p6.etapes.length === 4 && /11 min/.test((p6.etapes.find((x) => x[0] === 'dressing') || [])[2] || '') && /—/.test((p6.etapes.find((x) => x[0] === 'benefice') || [])[2] || '') && p6.arrets === 6 && p6.avant, JSON.stringify(p6));
        await capture(pa, `admin-premier-chiffre-${vue}`);
        await a.ctx.close(); }
      // P5 — l'inscription (sans session)
      const V = B.VUES[vue];
      const ctx = await nav.newContext({ viewport: { width: V.W, height: V.H }, isMobile: V.t, hasTouch: V.t, deviceScaleFactor: V.t ? 2 : 1, locale: 'fr-FR', colorScheme: V.s ? 'dark' : 'light', serviceWorkers: 'block' });
      const p = await ctx.newPage();
      await p.addInitScript((s) => { try { localStorage.setItem('vinted_dark', s ? 'true' : 'false'); } catch (_) {} }, V.s);
      await p.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => { const u = r.request().url(); if (/\/auth\/v1\/settings/.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"external":{"google":true,"discord":true},"mailer_autoconfirm":false}' }); if (/\/rest\/v1\//.test(u)) return r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }); return r.abort(); });
      await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
      await p.goto(`${ICI}/?inscription`, { waitUntil: 'domcontentloaded' });
      await p.waitForSelector('input[type="email"]', { timeout: 30000 }).catch(() => {});
      await p.locator('input[type="email"]').first().fill('julie@gmial.com').catch(() => {});
      await p.locator('#vrm-cx-password').first().focus().catch(() => {});
      await p.waitForTimeout(600);
      const s5 = await p.evaluate(() => { const e = document.querySelector('[data-cx-suggestion-email]'); return e ? { sug: e.getAttribute('data-cx-suggestion-email'), texte: e.textContent, h: Math.round((e.querySelector('[data-cx-suggestion-oui]') || e).getBoundingClientRect().height) } : null; }).catch(() => null);
      J.dit(vue, 'P5 « julie@gmial.com » ⇒ « Tu voulais dire julie@gmail.com ? » (bouton ≥ 44 px)', !!s5 && s5.sug === 'julie@gmail.com' && /Tu voulais dire/.test(s5.texte) && s5.h >= 44, JSON.stringify(s5));
      await capture(p, `inscription-suggestion-${vue}`);
      await p.locator('[data-cx-suggestion-oui]').first().click({ timeout: 4000 }).catch(() => {});
      await p.waitForTimeout(300);
      const v5 = await p.locator('input[type="email"]').first().inputValue().catch(() => '');
      J.dit(vue, 'P5 « Oui, corriger » pose julie@gmail.com et la proposition disparaît', v5 === 'julie@gmail.com' && !(await vis(p, '[data-cx-suggestion-email]')), v5);
      await p.locator('input[type="email"]').first().fill('julie@gmail.com').catch(() => {});
      await p.locator('#vrm-cx-password').first().focus().catch(() => {});
      await p.waitForTimeout(300);
      J.dit(vue, 'P5 une adresse juste : aucune proposition', !(await vis(p, '[data-cx-suggestion-email]')), '');
      await ctx.close();
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(process.env.SORTIE) ? 1 : 0);
})();
