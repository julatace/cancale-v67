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
//   C11 Paramètres → « Partager le stock avec un aidant » : la route répond `{ok:true}` SANS `liens` ⇒ « pas su », jamais un
//       plantage (origin/main : « Cannot read properties of undefined (reading 'length') », Paramètres tombait au garde-fou).
//   C12 Argent (390), bénéfice pas su : pas de ligne vide sous « — 42 prix manquants » (la ligne gardée est dite, la carte suivante ≤ 40 px dessous) ;
//   C13 Paramètres (1512) : l'adresse du compte écrite UNE fois ; l'état « Sur cet appareil seulement » SOUS le titre, pas à côté ;
//   C14 E-mails en panne : UN « Réessayer » (pas deux cartes) ; « Tout » au téléphone comme à l'ordinateur ;
//   C15 Notifications : aucun glyphe « ▾ » (le chevron du jeu d'icônes) ; C15b « Ce que tu reçois » : ≤ 8 mots visibles par type ;
//   C16 Parrainage : UN geste « copier » (la tuile), le lien lu une fois ;
//   C17 Aujourd'hui (1512) : « Tout va bien ? » jamais vérifié ⇒ la ligne d'alertes ne dit pas « Tout va bien » (§5) ;
//   C18 Menu (390) : la tuile « Questions » tient sur une ligne ;
//   C19 E-mails (390) : « Ma boîte e-mail » ne colle pas à la carte d'au-dessus.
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
        await pg.waitForSelector('[data-boite="pas-su"]', { timeout: 15000 }).catch(() => {});
        const t = await texte(pg);
        J.dit(vue, 'C1 E-mails en panne : « Ta boîte VRM : pas encore chargée » (accord)', /Ta boîte VRM : pas encore chargée/.test(t) && !/Ta boîte VRM : pas encore chargé(?!e)/.test(t), (t.match(/Ta boîte VRM[^\n]*/) || [''])[0]);
        // (20 déc., décision de Julien) Plus d'« E-mails à rattacher » : la phrase ne doit plus exister du tout.
        J.dit(vue, 'C1 plus d’« E-mails à rattacher » (la réclamation n’existe plus)', !/E-mails à rattacher/.test(t), (t.match(/E-mails à rattacher[^\n]*/) || [''])[0]);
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
      // C11 — Paramètres → aidant : une réponse sans `liens` ne fait pas planter Paramètres
      { const o = await B.ouvrir(nav, vue, B.fabriquer());
        const erreurs = []; o.pg.on('pageerror', (e) => erreurs.push(String(e && e.message || e)));
        await o.pg.route(/mode=aidant/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
        await B.demarrer(o.pg, ICI, 'settings');
        await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-categorie-contient*=" aidant "]')].find((e) => e.getClientRects().length); if (l) l.click(); }).catch(() => {});
        await o.pg.waitForSelector('[data-partage-aidant]', { timeout: 12000 }).catch(() => {});
        await o.pg.waitForTimeout(800);
        const etat = await o.pg.evaluate(() => { const e = document.querySelector('[data-partage-aidant]'); return e ? e.dataset.partageAidant : null; }).catch(() => null);
        const crash = erreurs.filter((m) => /reading 'length'|liens/.test(m));
        J.dit(vue, 'C11 Paramètres → aidant : `{ok:true}` sans liens ⇒ « pas su », aucun plantage', etat === 'passu' && !crash.length, `état ${etat} · erreurs ${crash.join(' | ').slice(0, 120)}`);
        await o.ctx.close(); }
      // C12 — Argent au téléphone : pas de grand vide sous le bénéfice pas su
      if (tel) { const o = await B.ouvrir(nav, vue, B.fabriquer()); await B.demarrer(o.pg, ICI, 'messages'); await B.aller(o.pg, 'compta', 3500);
        const r = await o.pg.evaluate(() => { const h = document.querySelector('[data-arg-heros-inconnu]'); if (!h) return null; const pil = h.querySelector('.n-v4a-manque, .n-v4-gros'); const b = pil.getBoundingClientRect(); let n = h.nextElementSibling; while (n && !n.getClientRects().length) n = n.nextElementSibling;
          // (16 déc.) La ligne du dessous est GARDÉE (géométrie de l'attente, onglets-v3 V1) : elle ne doit pas être vide.
          const sous = h.querySelector('.n-v4-sous'); const sb = sous && sous.getClientRects().length ? sous.getBoundingClientRect() : null;
          const bas = sb && (sous.innerText || '').trim() ? Math.round(sb.bottom) : Math.round(b.bottom);
          return { bas, sous: sous ? (sous.innerText || '').trim().slice(0, 60) : null, suite: n ? Math.round(n.getBoundingClientRect().top) : null }; }).catch(() => null);
        if (process.env.SHOTS) { require('fs').mkdirSync(process.env.SHOTS, { recursive: true }); await o.pg.screenshot({ path: require('path').join(process.env.SHOTS, `c12-argent-${vue}.png`) }).catch(() => {}); }
        if (r) J.dit(vue, 'C12 Argent : pas de ligne vide sous « — N prix manquants » (ligne dite, suite ≤ 40 px)', r.suite != null && r.suite - r.bas <= 40 && (r.sous === null || r.sous.length > 0), JSON.stringify(r));
        await o.ctx.close(); }
      // C13 — Paramètres à l'ordinateur : le compte une fois, l'état sous le titre
      if (!tel) { const { ctx, pg } = await page(nav, ICI, vue, 'settings'); await pg.waitForTimeout(1500);
        const r = await pg.evaluate(() => { const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden'; const n = [...document.querySelectorAll('#vrm-contenu *')].filter((e) => vis(e) && [...e.childNodes].some((c) => c.nodeType === 3 && /banc@vrm\.test/.test(c.textContent))).length; const t = document.querySelector('.vrm-set-tete .vrm-set-h1, .vrm-set-tete h2'); const st = [...document.querySelectorAll('.vrm-settings-status')].find(vis); const tb = t && t.getBoundingClientRect(), sb = st && st.getBoundingClientRect(); return { n, titreBas: tb ? Math.round(tb.bottom) : null, statutHaut: sb ? Math.round(sb.top) : null }; }).catch(() => null);
        J.dit(vue, 'C13 Paramètres : l’adresse du compte écrite une fois', r && r.n === 1, JSON.stringify(r));
        if (r && r.statutHaut != null) J.dit(vue, 'C13 Paramètres : l’état des réglages SOUS le titre', r.statutHaut >= r.titreBas - 2 && r.statutHaut <= r.titreBas + 40, JSON.stringify(r));
        await ctx.close(); }
      // C14 — E-mails en panne : un « Réessayer », et « Tout »
      { const { ctx, pg } = await page(nav, ICI, vue, 'emails');
        await pg.waitForSelector('[data-boite="pas-su"]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(1500);
        const r = await pg.evaluate(() => { const vis = (e) => e.getClientRects().length; const re = [...document.querySelectorAll('#vrm-contenu button')].filter((b) => vis(b) && /^Réessayer$/.test(b.innerText.trim())).length; const puces = [...document.querySelectorAll('#vrm-contenu button, #vrm-contenu [role=tab], #vrm-contenu [role=radio]')].filter(vis).map((b) => b.innerText.trim()); return { re, tous: puces.includes('Tous'), tout: puces.includes('Tout') }; }).catch(() => null);
        J.dit(vue, 'C14 E-mails en panne : un seul « Réessayer »', r && r.re === 1, JSON.stringify(r));
        J.dit(vue, 'C14 E-mails : « Tout », jamais « Tous »', r && r.tout && !r.tous, JSON.stringify(r));
        // C19 — au téléphone, « Ma boîte e-mail » ne colle pas à la carte d'au-dessus (au moins 8 px d'air) et a les MÊMES bords qu'elle
        const ec = await pg.evaluate(() => { const b = document.querySelector('[data-mail-v4-boite]'); if (!b || !b.getClientRects().length) return null; const carte = b.querySelector('.n-groupe-carte') || b; const r = carte.getBoundingClientRect(); let p = b.previousElementSibling; while (p && !p.getClientRects().length) p = p.previousElementSibling; if (!p) return null; const q = p.getBoundingClientRect(); return { air: Math.round(r.top - q.bottom), g: Math.round(r.left - q.left), d: Math.round(r.right - q.right) }; }).catch(() => null);
        if (ec != null) J.dit(vue, 'C19 E-mails : « Ma boîte e-mail » séparée de la carte d’au-dessus (≥ 8 px), mêmes bords (±1 px)', ec.air >= 8 && Math.abs(ec.g) <= 1 && Math.abs(ec.d) <= 1, JSON.stringify(ec));
        await ctx.close(); }
      // C15 — Notifications : pas de « ▾ »
      { const { ctx, pg } = await page(nav, ICI, vue, 'settings');
        await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-categorie-contient*=" notifs "], [data-categorie-contient*=" notifications "], [data-categorie-contient*=" push "]')].find((e) => e.getClientRects().length); if (l) l.click(); }).catch(() => {});
        await pg.waitForTimeout(800);
        await pg.evaluate(() => { if (document.querySelector('[data-np-reglages]')) return; const l = [...document.querySelectorAll('[data-reglage-id="push"], [data-sous-ouvrir="push"]')].find((e) => e.getClientRects().length); if (l) l.click(); }).catch(() => {});
        await pg.waitForSelector('[data-np-reglages], [data-notif-groupes]', { timeout: 10000 }).catch(() => {});
        const r = await pg.evaluate(() => { const z = document.querySelector('[data-np-reglages]'); if (!z) return null; const racine = z.parentElement; return (racine.innerText.match(/▾/g) || []).length; }).catch(() => null);
        if (r != null) J.dit(vue, 'C15 Notifications : aucun « ▾ » (le chevron des icônes)', r === 0, '▾ × ' + r);
        const longues = await pg.evaluate(() => { const z = document.querySelector('[data-np-reglages]'); if (!z) return null; return [...z.parentElement.querySelectorAll('p, div, span, small')].filter((e) => e.getClientRects().length && !(e.closest('details') && !e.closest('summary')) && ![...e.children].some((c) => c.textContent.trim()) && e.textContent.trim()).map((e) => e.textContent.trim()).filter((t) => t.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length > 9); }).catch(() => null);
        if (longues) J.dit(vue, 'C15 Notifications : aucune phrase visible (sans rien déplier) de plus de 9 mots', !longues.length, longues.join(' | ').slice(0, 200));
        else J.dit(vue, 'C15 Notifications : le panneau s’ouvre', false, 'introuvable');
        // C15b — « Ce que tu reçois » DÉPLIÉ : chaque type dit au plus 8 mots ; le reste sous « Pourquoi ? » (replié)
        const parType = await pg.evaluate(async () => { const g = document.querySelector('[data-notif-groupes]'); if (!g) return null; const d = g.closest('details'); if (d && !d.open) { d.open = true; await new Promise((r) => setTimeout(r, 300)); }
          const vis = (e) => e.getClientRects().length && !e.closest('[data-n-pourquoi]:not([open]) > :not(summary)') && !e.closest('.vrm-notif-apercu');
          // (21 déc.) Les types de notifications se règlent dans « Tes notifications » (leur ≤ 8 mots : notif-choix N8) ; ici les lignes qui restent.
          const lignes = [...g.querySelectorAll('[data-np-capte], [data-np-essouffle], [data-np-baisse]')];
          const mots = (t) => t.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
          return { n: lignes.length, longues: lignes.flatMap((l) => [...l.querySelectorAll('.vrm-notif-famille-quoi, small, p')].filter((e) => vis(e) && !e.closest('summary')).map((e) => e.textContent.trim()).filter((t) => mots(t) > 8)), pourquoi: g.querySelectorAll('[data-n-pourquoi]').length }; }).catch(() => null);
        if (parType) J.dit(vue, 'C15b « Ce que tu reçois » déplié : au plus 8 mots visibles par type, le reste sous « Pourquoi ? »', parType.n >= 5 && !parType.longues.length && parType.pourquoi >= parType.n - 3, JSON.stringify({ n: parType.n, pourquoi: parType.pourquoi, longues: parType.longues.slice(0, 3) }).slice(0, 240));
        await ctx.close(); }
      // C16 — Parrainage : un geste « copier »
      { const o = await B.ouvrir(nav, vue, B.fabriquer());
        await o.pg.route(/mode=parrainage/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, installe: true, ouvert: true, code: 'K7MQ4RZP', suivi: { inscrits: 2, payes: 1, moisOfferts: 1, enAttente: 0 }, filleul: { parraine: false, moisOffert: false } }) }));
        await B.demarrer(o.pg, ICI, 'parrainage');
        await o.pg.waitForSelector('[data-parrainage="ouvert"]', { timeout: 12000 }).catch(() => {});
        const r = await o.pg.evaluate(() => { const vis = (e) => e.getClientRects().length; const copier = [...document.querySelectorAll('[data-copier-parrainage], button[data-lien-parrainage]')].filter(vis).length; const lien = [...document.querySelectorAll('[data-lien-parrainage]')].filter(vis).length; return document.querySelector('[data-parrainage="ouvert"]') ? { copier, lien } : null; }).catch(() => null);
        J.dit(vue, 'C16 Parrainage : un seul geste « copier », le lien lu une fois', r && r.copier === 1 && r.lien === 1, JSON.stringify(r));
        await o.ctx.close(); }
      // C17 — Aujourd'hui : jamais « Tout va bien » sans que « Tout va bien ? » ait vérifié
      if (!tel) { const { ctx, pg } = await page(nav, ICI, vue, 'journee'); await pg.waitForTimeout(2500);
        const r = await pg.evaluate(() => { const g = document.querySelector('[data-alertes-ligne]'); return g ? g.innerText.trim() : null; }).catch(() => null);
        if (r != null) J.dit(vue, 'C17 Aujourd’hui : pas vérifié ⇒ jamais « Tout va bien »', !/^Tout va bien$/m.test(r), r);
        await ctx.close(); }
      // C18 — Menu : « Questions » sur une ligne
      if (tel) { const { ctx, pg } = await page(nav, ICI, vue, 'menu');
        const r = await pg.evaluate(() => { const e = document.querySelector('[data-n-plus-entree="question"]'); if (!e) return null; const lib = [...e.querySelectorAll('*')].filter((x) => !x.children.length && x.textContent.trim()).pop(); if (!lib) return null; const lh = parseFloat(getComputedStyle(lib).lineHeight) || 20; return { t: lib.textContent.trim(), h: Math.round(lib.getBoundingClientRect().height), lh }; }).catch(() => null);
        J.dit(vue, 'C18 Menu : la tuile d’aide tient sur une ligne', r && r.h <= r.lh * 1.4, JSON.stringify(r));
        await ctx.close(); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(process.env.SORTIE) ? 1 : 0);
})();
