// ═════════════════════════════════════════════════════════════════════════════
//  BANC « VENTES COHÉRENTES » (31 déc. 2026, lot v19-ventes). Julien : « Dans Ventes, En route, on a “38 argent reçu” : je vois pas du tout
//  le rapport » ; Terminées : « un chiffre d'affaires, des statistiques », « voir les transporteurs » ; Litiges : « afficher le compte,
//  pouvoir trier par compte ». Vendeur INVENTÉ (_ventes-v19-monde.cjs : 3 comptes, 180 ventes). 390 tactile et 1440. Il exige :
//    E1 En route : plus de « Mes envois » ni d'« Argent reçu » ; la somme des puces = le nombre de l'onglet ;
//    E4 la rangée écrit l'étape de sa puce ; P1–P3 la place (6 ventes entières au téléphone, une seule ligne de chiffres à l'ordinateur) ;
//    E2 une puce réduit la liste à SES colis, la même retouchée rend tout ;
//    E3 l'argent en attente = la somme des prix écrits (rangées + « autres »), jamais une vente terminée ;
//    T1 Terminées : Ventes = le nombre de l'onglet ; T2 sur 7 jours, Vendu = la somme des prix des rangées montrées, et la liste suit ;
//    T3 le bénéfice dit sa couverture ; T4 chaque rangée dit son transporteur (lu) ou « non lu », et son compte ;
//    L1 Litiges : chaque carte porte son compte ; L2 un compte choisi ne laisse que ses litiges, le nombre de l'onglet suit ;
//    Z  rien ne déborde, aucune clé brute, aucune erreur.
//  BANC_DIST (un build) ou BANC_URL (serveur de développement). MUTER=filtre-litiges|somme|periode|puces (BANC_URL) : doit rougir.
//  SHOTS=<dossier> : les captures.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const { monde, offreComplete, photos, B } = require('./_ventes-v19-monde.cjs');
const SHOTS = process.env.SHOTS || ''; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
B.VUES['ordi-sombre'].W = 1440; B.VUES.ordi.W = 1440;
const VUES = (process.env.VUES || 'tel-sombre,ordi-sombre').split(',');
const MUT = { // [module servi par le serveur de développement, texte, remplacement]
  'filtre-litiges': [/SelonFiltreVentes\.jsx/, 'comptes.includes(x.compteCle)', 'true'],
  somme: [/enRoute\.js/, "groupe !== 'argent' && etapeRoute(r) !== 'retour'", "groupe === 'argent'"],
  periode: [/bandeTerminees\.js/, 'l.t >= depuis', 'l.t >= 0'],
  puces: [/enRoute\.js/, 'const tout = [...rangs, ...(autres || [])]', 'const tout = [...rangs]'],
};
const cents = (t) => { const s = String(t || '').replace(/[^\d,.-]/g, '').replace(',', '.'); const n = parseFloat(s); return Number.isFinite(n) ? Math.round(n * 100) : null; };

(async () => {
  let srv = null, ICI = process.env.BANC_URL || ''; if (!ICI) { const s = await B.serveur(); srv = s.srv; ICI = s.ICI; }
  const nav = await B.navigateur(); const J = B.journal('ventes-coherentes');
  const mut = process.env.MUTER ? MUT[process.env.MUTER] : null; let nMut = 0;
  for (const vue of VUES) {
    const tel = /tel/.test(vue); const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, monde().b); pg.setDefaultTimeout(180000);
    pg.on('crash', () => { console.log('❌ page morte (mémoire de la machine) : rien n’est jugé'); process.exit(3); });
    try {
      await offreComplete(pg); await photos(pg);
      if (mut) await pg.route((u) => mut[0].test(u.pathname), async (r) => { const x = await r.fetch(); const t = await x.text(); if (t.includes(mut[1])) nMut++; r.fulfill({ response: x, body: t.replace(mut[1], mut[2]) }); });
      await pg.goto(`${ICI}/?tab=ventes`, { waitUntil: 'domcontentloaded', timeout: Number(process.env.BANC_ATTENTE) || 300000 });
      const vu = await pg.waitForSelector('[data-vq-case]', { timeout: Number(process.env.BANC_ATTENTE) || 300000 }).then(() => true, () => false);
      J.dit(vue, 'l’écran Ventes est là', vu); if (!vu) continue;
      await pg.waitForFunction(() => window.__vrmVq && window.__vrmVq.toutes != null && window.__vrmVq.coursMontre != null, null, { timeout: 180000 }).catch(() => {});
      await pg.waitForTimeout(3000);
      const nCase = (c) => pg.evaluate((c) => Number(document.querySelector(`[data-vq-case="${c}"]`).getAttribute('data-colis-onglet-n')), c);
      const choisir = async (c) => { await pg.locator(`[data-vq-case="${c}"]`).first().click(); await pg.waitForTimeout(2500); };
      const periode = (p) => (tel ? pg.locator('[data-vco-select]').first().selectOption(p) : pg.locator(`[data-vco-periode="${p}"]`).first().click());
      const photo = async (n) => { if (SHOTS) { await pg.evaluate(() => window.scrollTo(0, 0)); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `${vue}-${n}.png`) }); } };
      // ── EN ROUTE ──
      await choisir('route'); await photo('route');
      const route = () => pg.evaluate(() => { const v = (e) => e.getClientRects().length > 0; const t = document.querySelector('[data-vco-route]');
        const rangs = [...document.querySelectorAll('[data-vn-route]')].filter(v);
        return { mes: [...document.querySelectorAll('[data-mes-envois], [data-mes-envois-groupe]')].filter(v).length, recu: /argent reçu/i.test(document.querySelector('.vrm-main').innerText), n: t ? Number(t.getAttribute('data-vco-route')) : null, attente: t ? t.getAttribute('data-vco-attente') : '',
          puces: Object.fromEntries([...document.querySelectorAll('[data-vco-etape]')].map((b) => [b.getAttribute('data-vco-etape'), Number(b.getAttribute('data-vco-n'))])), rangs: rangs.length, mots: rangs.map((r) => r.getAttribute('data-vco-etape-rang') + '|' + r.innerText.replace(/\s+/g, ' ')),
          prix: rangs.map((r) => ((r.querySelector('.n-v3-ligne-valeur, [data-tt-col="prix"]') || {}).textContent || (r.innerText.match(/\d[\d   ]*,\d\d\s€/) || [''])[0])),
          prixAutres: [...document.querySelectorAll('[data-vq-autre]')].filter(v).map((r) => (r.innerText.match(/\d[\d   ]*,\d\d\s€/) || [''])[0]) }; });
      const r0 = await route(), nR = await nCase('route'); const somme = Object.values(r0.puces).reduce((a, x) => a + x, 0);
      J.dit(vue, 'E1 plus de « Mes envois », plus d’« Argent reçu » sous En route', !r0.mes && !r0.recu, JSON.stringify({ mes: r0.mes, recu: r0.recu }));
      J.dit(vue, 'E1 la somme des puces = le nombre de l’onglet', r0.n === nR && somme === nR, JSON.stringify({ onglet: nR, puces: r0.puces }));
      const tot = [...r0.prix, ...r0.prixAutres].reduce((a, p) => a + (cents(p) || 0), 0);
      J.dit(vue, 'E3 l’argent en attente = la somme des prix écrits', Number(r0.attente) > 0 && Number(r0.attente) === tot, JSON.stringify({ attente: r0.attente, somme: tot, n: r0.prix.length + r0.prixAutres.length }));
      const coupes = (sel) => pg.evaluate((sel) => [...document.querySelectorAll(sel)].slice(0, 12).filter((r) => { const e = r.querySelector('.vco-une-texte'), f = r.querySelector('.n-titre-fin'), l = r.getBoundingClientRect(); return (e && e.scrollWidth > e.clientWidth + 1) || (f && f.getBoundingClientRect().right > l.right) || [...r.querySelectorAll('.vco-une > *')].some((x) => x.getBoundingClientRect().right > l.right + 1); }).length, sel);
      if (tel) J.dit(vue, 'P4 ni l’étape, ni la date, ni la taille ne sont coupées', (await coupes('[data-vn-route]')) === 0);
      const LIB = { enroute: 'En chemin', aupoint: 'Au point', livre: 'Livré', retour: 'Revient' };
      J.dit(vue, 'E4 chaque rangée écrit l’étape de SA puce (jamais « Livré » sous « En chemin »)', r0.mots.length > 5 && r0.mots.every((m) => { const [k, x] = m.split('|'); return x.includes(LIB[k]) && Object.entries(LIB).every(([k2, l]) => k2 === k || !x.includes(l)); }), JSON.stringify(r0.mots.slice(0, 3)));
      for (const k of ['aupoint', 'livre']) {
        if (!r0.puces[k]) { J.dit(vue, `E2 la puce « ${LIB[k]} » existe`, false, JSON.stringify(r0.puces)); continue; }
        await pg.locator(`[data-vco-etape="${k}"]`).first().click(); await pg.waitForTimeout(1200); await photo('route-' + k);
        const r1 = await route(); J.dit(vue, `E2 « ${LIB[k]} » : la liste n’a que SES colis`, r1.rangs + r1.prixAutres.length === r0.puces[k] && r1.mots.every((m) => m.startsWith(k + '|')), JSON.stringify({ rangs: r1.rangs, autres: r1.prixAutres.length, puce: r0.puces[k] }));
        await pg.locator(`[data-vco-etape="${k}"]`).first().click(); await pg.waitForTimeout(1200);
      }
      J.dit(vue, 'E2 retouchée : tout revient', (await route()).rangs === r0.rangs);
      // La place : au téléphone, la première vente avant la moitié de l'écran, six ventes entières au moins, une rangée de 92 px au plus.
      const place = (sel) => pg.evaluate((sel) => { window.scrollTo(0, 0); const bas = Math.min(...[...document.querySelectorAll('.n-barre-bas, .n-onglets, nav')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > innerWidth * 0.8 && r.top > innerHeight * 0.7; }).map((e) => e.getBoundingClientRect().top), innerHeight); const l = [...document.querySelectorAll(sel)].map((e) => e.getBoundingClientRect()).filter((r) => r.height > 20); return { haut: Math.round(l[0].top), h: Math.round(Math.max(...l.slice(0, 12).map((r) => r.height))), entieres: l.filter((r) => r.bottom <= bas + 1).length, bas: Math.round(bas), ecran: innerHeight }; }, sel);
      if (tel) { const p = await place('[data-vn-route]'); J.dit(vue, 'P1 En route : 1re vente à 50 % au plus, 6 entières, rangée ≤ 92 px', p.haut <= p.ecran / 2 && p.entieres >= 6 && p.h <= 92, JSON.stringify(p)); }
      // ── TERMINÉES ──
      await choisir('terminees'); await photo('terminees');
      const term = () => pg.evaluate(() => { const v = (e) => e.getClientRects().length > 0; const b = document.querySelector('[data-vco-bande]'); const l = [...document.querySelectorAll('[data-ventes-liste="terminees"] [data-toutes-vente]')].filter(v);
        return { n: b ? Number(b.getAttribute('data-vco-n')) : null, vendu: b ? Number(b.getAttribute('data-vco-vendu')) : null, couv: b ? b.getAttribute('data-vco-couverture') : '', pied: b ? (b.querySelector('[data-vco-sous="benef"]') || {}).textContent || '' : '',
          rangs: l.map((r) => ({ prix: (((r.querySelector('[data-tt-col="prix"]') || r).innerText).match(/\d[\d   ]*,\d\d\s€/) || [''])[0], tr: ((e) => (e ? e.getAttribute('aria-label') || e.getAttribute('data-transporteur') || '' : ''))(r.querySelector('[data-vr-transport], .n-tt-transporteur')), compte: r.getAttribute('data-toutes-compte'), ecrit: r.textContent.includes(r.getAttribute('data-toutes-compte')) })) }; });
      const t0 = await term();
      if (tel) { const p = await place('[data-ventes-liste="terminees"] [data-toutes-vente]'); J.dit(vue, 'P2 Terminées : 1re vente à 50 % au plus, 6 entières, rangée ≤ 92 px', p.haut <= p.ecran / 2 && p.entieres >= 6 && p.h <= 92, JSON.stringify(p)); }
      else { const y = await pg.evaluate(() => { const a = document.querySelector('.vco-periode').getBoundingClientRect(), c = document.querySelector('.vco-cellules').getBoundingClientRect(); return { chev: Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top), a: a.right, c: c.left }; }); J.dit(vue, 'P3 à l’ordinateur, la période et ses chiffres sur une seule ligne', y.chev > 20 && y.a <= y.c, JSON.stringify(y)); }
      J.dit(vue, 'T1 la bande compte les ventes de l’onglet', t0.n === await nCase('terminees'), JSON.stringify({ bande: t0.n }));
      if (tel) { J.dit(vue, 'P4 Terminées : date et taille entières', (await coupes('[data-ventes-liste="terminees"] [data-toutes-vente]')) === 0); }
      { const c = await pg.evaluate(() => [...document.querySelectorAll('.vco-cell > *')].filter((e) => e.getBoundingClientRect().right > e.parentElement.getBoundingClientRect().right + 0.5).map((e) => e.textContent)); J.dit(vue, 'P5 aucun chiffre ne sort de sa case', !c.length, JSON.stringify(c)); }
      const [nk, nt] = String(t0.couv).split('/').map(Number);
      J.dit(vue, 'T3 le bénéfice dit sur combien de ventes il est connu', nt === t0.n && nk > 0 && nk < nt && t0.pied.includes(String(nk)) && t0.pied.includes(String(nt)), JSON.stringify({ couv: t0.couv, pied: t0.pied }));
      J.dit(vue, 'T4 chaque rangée dit son compte', t0.rangs.length > 5 && t0.rangs.every((r) => r.ecrit), JSON.stringify(t0.rangs.slice(0, 2)));
      if (tel) J.dit(vue, 'T4 le transporteur lu : son logo, nommé pour le lecteur d’écran', t0.rangs.filter((r) => /Mondial Relay|Chronopost|UPS|DPD/.test(r.tr)).length >= 5, JSON.stringify(t0.rangs.slice(0, 2).map((r) => r.tr)));
      else J.dit(vue, 'T4 la colonne Transporteur est remplie quand il est lu', t0.rangs.filter((r) => /mondialrelay|chronopost|ups|dpd/.test(r.tr)).length >= 5);
      await pg.locator('[data-vco-porte]').first().click(); await pg.waitForTimeout(1500);
      const saisie = () => pg.evaluate(() => [...document.querySelectorAll('[data-saisie-serie], [data-serie-prix], [role="dialog"], [aria-modal="true"]')].some((e) => e.getClientRects().length && e.getBoundingClientRect().height > 100 && /prix d.achat/i.test(e.innerText)));
      J.dit(vue, 'T5 toucher la couverture du bénéfice ouvre la saisie des prix d’achat', await saisie()); await photo('saisie-prix');
      await pg.keyboard.press('Escape'); await pg.waitForTimeout(800); if (await saisie()) await pg.evaluate(() => { const f = [...document.querySelectorAll('[role="dialog"] button')].find((x) => x.getClientRects().length && /fermer|terminé/i.test((x.getAttribute('aria-label') || '') + x.innerText)); if (f) f.click(); }); await pg.waitForTimeout(800);
      await periode('j7'); await pg.waitForTimeout(1500); await photo('terminees-7j');
      const t7 = await term(); const s7 = t7.rangs.reduce((a, r) => a + (cents(r.prix) || 0), 0);
      J.dit(vue, 'T2 sur 7 jours : la liste suit, et Vendu = la somme de ses prix', t7.n > 0 && t7.n < t0.n && t7.rangs.length === t7.n && t7.vendu === s7, JSON.stringify({ n: t7.n, rangs: t7.rangs.length, vendu: t7.vendu, somme: s7 }));
      // (1er janv. 2027) « Ce mois » vide (le 1er du mois) : la période voisine est proposée avec son nombre, et un toucher la montre.
      await periode('mois'); await pg.waitForTimeout(1200); const vide = pg.locator('[data-vco-voisine]').filter({ visible: true }).first();
      if (await vide.count()) { await photo('terminees-mois-vide'); const nV = Number(await vide.getAttribute('data-vco-voisine-n')); await vide.locator('button').first().click(); await pg.waitForTimeout(1200); const tv = await term(); J.dit(vue, 'T7 période vide : la voisine proposée montre SON nombre de ventes', nV > 0 && tv.n === nV, JSON.stringify({ nV, n: tv.n })); }
      else J.dit(vue, 'T7 le mois a des ventes : la bande et la liste les montrent', (await term()).n > 0);
      await periode('tout'); await pg.waitForTimeout(800);
      // La vente payée n'est plus sous En route : sa piste (transporteur, dates, argent reçu) s'ouvre dans SA fiche.
      await pg.locator('[data-ventes-liste="terminees"] [data-toutes-vente]').filter({ visible: true }).nth(5).click({ position: { x: 200, y: 20 } }); await pg.waitForTimeout(2500);
      const piste = await pg.evaluate(() => [...document.querySelectorAll('[data-vn-parcours]')].filter((e) => e.getClientRects().length).map((e) => ({ tr: (e.querySelector('[data-envoi-transporteur]') || { getAttribute: () => '' }).getAttribute('data-envoi-transporteur'), argent: (e.querySelector('[data-envoi-etape="argent"]') || { getAttribute: () => '' }).getAttribute('data-envoi-etat') })));
      await photo('fiche-terminee'); J.dit(vue, 'T6 la fiche d’une vente payée montre sa piste, une fois, jusqu’à l’argent reçu', piste.length === 1 && piste[0].argent === 'fait' && !!piste[0].tr, JSON.stringify(piste));
      // Le bouton de la fiche, celui qu'un doigt atteint : jamais le « ‹ » de la page cachée derrière (il quittait Ventes, et la suite attendait).
      await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => { const r = x.getBoundingClientRect(); return r.width && /^(fermer|retour)/i.test(x.getAttribute('aria-label') || '') && !x.matches('[data-vq-case]') && x.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }); if (b) b.click(); }); await pg.waitForTimeout(1500);
      // ── LITIGES ──
      await choisir('retours'); await photo('litiges');
      const lit = () => pg.evaluate(() => [...document.querySelectorAll('[data-lsi-ligne]')].filter((e) => e.getClientRects().length).map((e) => (e.querySelector('[data-lsi-compte]') || { getAttribute: () => '' }).getAttribute('data-lsi-compte')));
      const l0 = await lit();
      J.dit(vue, 'L1 chaque litige porte son compte (deux comptes)', l0.length === 2 && l0.every(Boolean) && new Set(l0).size === 2, JSON.stringify(l0));
      if (tel) await pg.locator('[data-vco-comptes]').first().click(); else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fsc-ouvrir', { detail: { ecran: 'ventes', quoi: 'comptes' } })));
      await pg.waitForTimeout(1200); await photo('comptes');
      const fait = await pg.evaluate((nom) => { const b = [...document.querySelectorAll('[data-fsc-compte]')].find((x) => x.getClientRects().length && x.textContent.includes(nom)); if (!b) return false; const c = b.matches('button') ? b : b.querySelector('button') || b; c.click(); return true; }, l0[0]);
      await pg.waitForTimeout(1200); await pg.keyboard.press('Escape'); await pg.waitForTimeout(1200); await photo('litiges-un-compte');
      const l1 = await lit(); J.dit(vue, 'L2 un compte choisi : seulement ses litiges, et l’onglet le dit', fait && l1.length === 1 && l1[0] === l0[0] && await nCase('retours') === 1, JSON.stringify({ fait, l1, n: await nCase('retours') }));
      const z = await pg.evaluate(() => ({ deb: document.documentElement.scrollWidth - innerWidth, cle: (document.body.innerText.match(/\bvco\.\w+/) || [''])[0] }));
      J.dit(vue, 'Z rien ne déborde, aucune clé brute, aucune erreur', z.deb <= 1 && !z.cle && !Jp.erreurs.some((e) => /pageerror|unhandled/.test(e)), JSON.stringify({ ...z, e: Jp.erreurs.slice(0, 2) }));
    } catch (e) { J.dit(vue, 'le banc a levé', false, String((e && e.message) || e)); }
    await ctx.close().catch(() => {});
  }
  await nav.close(); if (srv) srv.close();
  if (mut) J.dit('mutation', 'le texte à muter existe', nMut > 0);
  process.exit(J.fin() ? 1 : 0);
})();
