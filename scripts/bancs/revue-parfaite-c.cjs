// ═════════════════════════════════════════════════════════════════════════════
//  BANC « REVUE PARFAITE C » (15 déc., Julien : « chaque onglet doit être revu, chaque bouton doit être revu, tout doit
//  être parfait et irréprochable » — périmètre C : Messages, Favoris, E-mails, Argent, Paramètres, Communauté, Menu).
//  Vendeur INVENTÉ (`_base-volume.cjs` par `_bt-commun.cjs`), écritures interceptées, vrai `dist/` (`BANC_DIST`), 390 tactile
//  et 1512, clair et sombre. Chaque contrôle juge un défaut VU sur les captures d'origin/main (37cb30cc26) :
//   C1 E-mails en panne : « Ta boîte VRM : pas encore chargée », « E-mails à rattacher : pas encore chargés » (accords) ;
//   C2 E-mails (1512) : la recherche commence au bord du titre « E-mails » (avant : 24 px plus à droite) ;
//   C3 Organisation (390) : la phrase d'accroche commence au bord du grand titre (avant : 10 px plus à gauche) ;
//   C4 Communauté en anglais : la panne dite dans SA langue (« not known for now », « Try again »), jamais le français ;
//   C5 Menu en anglais : le nom masqué est « My account », jamais « Mon compte » ;
//   C6 Favoris (390), feuille « ⋯ » : favoris pas lus ⇒ jamais « 0 à contacter » ; rien n'y colle au bord (x ≥ 12) ;
//   C7 Messages (390), feuille « ⋯ » : la ligne de l'extension n'est pas collée au bord (son point x ≥ 12) ;
//   C8 Argent (1512) : « Argent » ne saute pas en passant de « Mois » à « Factures » (même x, même y, ±1 px) ;
//   C9 À distance en anglais : « Revoir l'accueil des comptes reliés » est traduit ;
//   C10 Paramètres → Extension : jamais « 0 automatisme actif » quand l'écran « Automatismes » dit « pas encore lu » (une règle).
//  BANC_DIST=<dist d'avant> : rouge (prouvé sur 37cb30cc26). VUES=tel,ordi,tel-sombre,ordi-sombre (défaut : les quatre).
// ═════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const J = B.journal('revue-parfaite-c');
const VUESL = String(process.env.VUES || 'tel,ordi,tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);

async function page(nav, ICI, vue, tab, langue) {
  const o = await B.ouvrir(nav, vue, B.fabriquer());
  if (langue) await o.pg.addInitScript((l) => { try { localStorage.setItem('vrm_langue', l); } catch (_) {} }, langue);
  await B.demarrer(o.pg, ICI, tab);
  return o;
}
const texte = (pg) => pg.evaluate(() => (document.querySelector('#vrm-contenu') || document.body).innerText).catch(() => '');
const xDe = (pg, sel) => pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return b.width ? { x: b.x, y: b.y } : null; }, sel).catch(() => null);

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUESL) {
      const tel = vue.startsWith('tel');
      // C1 / C2 — E-mails
      { const { ctx, pg } = await page(nav, ICI, vue, 'emails');
        await pg.waitForSelector('[data-boite="pas-su"], [data-v2-mail-quarantaine="pas-su"]', { timeout: 15000 }).catch(() => {});
        const t = await texte(pg);
        J.dit(vue, 'C1 E-mails en panne : « Ta boîte VRM : pas encore chargée » (accord)', /Ta boîte VRM : pas encore chargée/.test(t) && !/Ta boîte VRM : pas encore chargé(?!e)/.test(t), (t.match(/Ta boîte VRM[^\n]*/) || [''])[0]);
        if (/E-mails à rattacher/.test(t)) J.dit(vue, 'C1 « E-mails à rattacher : pas encore chargés » (accord)', /E-mails à rattacher : pas encore chargés/.test(t), (t.match(/E-mails à rattacher[^\n]*/) || [''])[0]);
        if (!tel) { const h = await xDe(pg, '#vrm-contenu h1'); const c = await xDe(pg, '.n-mail-boite'); J.dit(vue, 'C2 E-mails : la boîte commence au bord du titre', h && c && Math.abs(h.x - c.x) <= 2, `titre ${h && Math.round(h.x)} · boîte ${c && Math.round(c.x)}`); }
        await ctx.close(); }
      // C3 — Organisation (téléphone)
      if (tel) { const { ctx, pg } = await page(nav, ICI, vue, 'organisation');
        const h = await xDe(pg, '#vrm-contenu h1'); const p = await xDe(pg, '[data-ops-accroche]');
        J.dit(vue, 'C3 Organisation : la phrase commence au bord du titre', h && p && Math.abs(h.x - p.x) <= 2, `titre ${h && Math.round(h.x)} · phrase ${p && Math.round(p.x)}`);
        await ctx.close(); }
      // C4 — Communauté en anglais (panne)
      { const { ctx, pg } = await page(nav, ICI, vue, 'communaute', 'en');
        await pg.waitForSelector('[data-etat-panne]', { timeout: 12000 }).catch(() => {});
        const t = await pg.evaluate(() => [...document.querySelectorAll('[data-etat-panne]')].map((e) => e.innerText).join('\n')).catch(() => '');
        J.dit(vue, 'C4 Communauté (en) : la panne en anglais', t && /not known for now/.test(t) && /Try again/.test(t) && !/pas su pour|Réessayer|La lecture n’a pas/.test(t), t.replace(/\n/g, ' · ').slice(0, 200));
        await ctx.close(); }
      // C5 — Menu en anglais
      if (tel) { const { ctx, pg } = await page(nav, ICI, vue, 'menu', 'en');
        const t = await pg.evaluate(() => (document.querySelector('[data-profil-tete]') || {}).innerText || '').catch(() => '');
        J.dit(vue, 'C5 Menu (en) : « My account », jamais « Mon compte »', /My account/.test(t) && !/Mon compte/.test(t), t.replace(/\n/g, ' · '));
        await ctx.close(); }
      // C6 — Favoris, feuille « ⋯ » (téléphone)
      if (tel) { const { ctx, pg } = await page(nav, ICI, vue, 'favoris');
        await pg.locator('#vrm-contenu button[aria-label="Menu"]').first().click().catch(() => {}); await pg.waitForTimeout(1500);
        const r = await pg.evaluate(() => { const f = document.querySelector('[data-fp-v4-feuille]'); if (!f) return null; const t = f.innerText; const bords = [...f.querySelectorAll('button, .vfp-pilule, .n-msg-statut-point')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && b.x < 12 && b.width < innerWidth - 24; /* la poignée pleine largeur n'est pas « collée » */ }).map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 30)); return { t, bords, lecture: (document.querySelector('[data-favoris-pilote]') || { dataset: {} }).dataset.fpPorte }; }).catch(() => null);
        J.dit(vue, 'C6 Favoris « ⋯ » : la feuille s’ouvre', !!r, '');
        if (r) { J.dit(vue, 'C6 favoris pas lus ⇒ jamais « 0 à contacter »', !/\b0 à contacter/.test(r.t), r.t.replace(/\n/g, ' · ').slice(0, 160));
          J.dit(vue, 'C6 rien ne colle au bord de la feuille (x ≥ 12)', !r.bords.length, r.bords.join(' | ')); }
        await ctx.close(); }
      // C7 — Messages, feuille « ⋯ » (téléphone)
      if (tel) { const { ctx, pg } = await page(nav, ICI, vue, 'messages');
        await pg.locator('#vrm-contenu button[aria-label="Menu"]').first().click().catch(() => {}); await pg.waitForTimeout(1500);
        const p = await xDe(pg, '[data-msg-v4-feuille] .n-msg-statut-point');
        J.dit(vue, 'C7 Messages « ⋯ » : la ligne de l’extension à la gouttière (x ≥ 12)', p && p.x >= 12, p ? 'x ' + Math.round(p.x) : 'absente');
        await ctx.close(); }
      // C8 — Argent : le titre ne saute pas de « Mois » à « Factures » (ordinateur)
      if (!tel) { const { ctx, pg } = await page(nav, ICI, vue, 'compta');
        const a = await xDe(pg, '#vrm-contenu h1');
        await pg.locator('#vrm-contenu button, #vrm-contenu [role=radio]', { hasText: /^Factures$/ }).first().click().catch(() => {}); await pg.waitForTimeout(2500);
        const b = await xDe(pg, '#vrm-contenu h1');
        J.dit(vue, 'C8 Argent : « Argent » à la même place sur « Mois » et « Factures »', a && b && Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1, `Mois ${a && Math.round(a.x)},${a && Math.round(a.y)} · Factures ${b && Math.round(b.x)},${b && Math.round(b.y)}`);
        await ctx.close(); }
      // C9 — À distance en anglais
      if (tel) { const { ctx, pg } = await page(nav, ICI, vue, 'adistance', 'en');
        const t = await texte(pg);
        J.dit(vue, 'C9 À distance (en) : « Revoir l’accueil… » traduit', !/Revoir l’accueil des comptes reliés/.test(t) && /linked accounts welcome/.test(t), (t.match(/[^\n]*(accueil|welcome)[^\n]*/i) || [''])[0]);
        await ctx.close(); }
      // C10 — Paramètres → Extension et l'écran « Automatismes » : la même règle
      if (tel) { const { ctx, pg } = await page(nav, ICI, vue, 'automatisations');
        const etat = await pg.evaluate(() => (document.querySelector('[data-ecran-automatismes]') || { dataset: {} }).dataset.autoActives || '').catch(() => '');
        await ctx.close();
        const o = await page(nav, ICI, vue, 'settings');
        const ligne = await o.pg.evaluate(() => ([...document.querySelectorAll('[data-categorie-ouvrir="extension"]')].find((e) => e.getClientRects().length && e.innerText.trim()) || {}).innerText || '').catch(() => '');
        J.dit(vue, 'C10 Paramètres → Extension = l’écran « Automatismes » (pas su ⇒ jamais « 0 automatisme actif »)', etat === 'passu' ? !/\b0 automatisme/.test(ligne) : new RegExp('\\b' + etat + ' automatisme').test(ligne), `Automatismes=${etat} · rangée « ${ligne.replace(/\n/g, ' · ')} »`);
        await o.ctx.close(); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(process.env.SORTIE) ? 1 : 0);
})();
