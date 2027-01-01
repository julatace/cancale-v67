// ═════════════════════════════════════════════════════════════════════════════
//  BANC v18 — LES FEUILLES D'UNE VENTE S'OUVRENT DEVANT (28 déc. ; défauts V1 et V2 de docs/passation/audit-2026-12-27/app-ventes.json)
//  À 390, tactile, dans la fiche d'une vente : « Imprimer le bordereau » d'un compte Pro (bordereau + facture ⇒ « Bordereau prêt »),
//  puis, dans « ⋯ », « Relier un achat », la saisie des prix en série, « Choisir la vente de ce bordereau ». Jugé : ce qui est au
//  CENTRE de l'écran (`elementFromPoint`) n'est ni la fiche ni son « ⋯ » — l'écran demandé est devant, pas dessous.
//  Et : le rond Messages n'est pas montré quand la conversation de la vente n'est pas connue (V8) ; aucune erreur.
//  (28 déc.) « sans-bordereau » (Julien : « Donc là, il y a pas encore de bordereau ») : une vente SANS bordereau, à 390 et 1512, clair et
//  sombre — sa ligne écrit « Bordereau pas encore généré » une fois, sans « Imprimer » ; sa fiche le dit, sans bouton éteint.
//  Base inventée (aucune donnée réelle). BANC_DIST : le build jugé. SORTIE : les captures.
// ═════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'v18-ventes-feuilles');
fs.mkdirSync(SORTIE, { recursive: true });
const { dit, fin } = B.journal('v18-ventes-feuilles');
const T_SANS = 'Asics gel kayano gris taille 41', T_PRO = 'Autry reelwind low noir taille 36';
const TX_SANS = 24999100041, TX_PRO = 24999100036, ID_PRO = 10924600262, TX_NUL = 24999100077, T_NUL = 'Veja campo blanc taille 40';
const ph = (f) => `https://images1.vinted.net/${f}/05_000df_Banc001V18FeuillesAbCdEf/${f === 'tc' ? '' : '150x210/'}7a1d4701.jpeg?s=${(f === 'tc' ? '5ca53aa8' : 'e2eda205').repeat(5)}`;

function poser(base) {
  const lst = base.rows.find((r) => /_listings$/.test(r.id)); const uid = lst.id.split('_')[1];
  const sold = base.rows.find((r) => r.id === `harvest_${uid}_orders_sold`); if (sold) sold.data.capturedAt = new Date(Date.now() - 9 * 864e5).toISOString();
  // Les deux ventes du banc seules : ni les ventes ni les bordereaux de la base de volume.
  base.rows = base.rows.filter((r) => !/^email_(sale|bord|bordereau)|_label_|^vente_/.test(r.id));
  for (const r of base.rows) if (/_orders_sold$/.test(r.id) && r.data && r.data.payload) { r.data.payload.my_orders = []; r.data.nItems = 0; }
  lst.data.capturedAt = new Date(Date.now() - 3 * 36e5).toISOString();
  lst.data.payload.items.unshift({ id: ID_PRO, title: T_PRO, brand_title: 'Autry', size_title: '36', status: 'Très bon état', price: { amount: '84.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, favourite_count: 4, view_count: 120,
    created_at_ts: new Date(Date.now() - 864e5).toISOString(), photo: { url: ph('tc'), high_resolution: { timestamp: Math.floor((Date.now() - 864e5) / 1000) } } });
  lst.data.nItems = lst.data.payload.items.length;
  const m = base.main[0].data;
  m.vinted_annonce_numeros[ID_PRO] = { num: '262', numero: '262', title: T_PRO, photo: ph('tc'), photoK: '05_000df_banc001v18feuillesabcdef/7a1d4701', size: '36', price: '84.0', accountId: uid, numberedAt: new Date(Date.now() - 72e6).toISOString() };
  m.vinted_invoices = [{ id: 'fac-262', number: 'F-2026-001', productId: '262', product: T_PRO, name: T_PRO, sellPrice: 77, date: new Date().toISOString().slice(0, 10), createdAt: new Date().toISOString(), buyer: 'Acheteur de banc' }];
  m.vrm_imprimante = { format: 'a4', v: 'a4' };
  // (28 déc.) Une 3e vente, SANS bordereau (aucun e-mail de bordereau, aucune étiquette captée).
  base.rows.push({ id: `email_sale_tx${TX_NUL}`, data: { type: 'vente', transaction: String(TX_NUL), uid: String(uid), receivedAt: new Date(Date.now() - 30 * 6e4).toISOString(), designation: T_NUL, prix: '61.00', photo: '' } });
  for (const [tx, titre, taille, photo, min] of [[TX_SANS, T_SANS, '41', '', 50], [TX_PRO, T_PRO, '36', ph('t'), 45]]) {
    base.rows.push({ id: `email_sale_tx${tx}`, data: { type: 'vente', transaction: String(tx), uid: String(uid), receivedAt: new Date(Date.now() - min * 6e4).toISOString(), designation: titre, prix: '77.00', photo, pro: true } });
    base.rows.push({ id: `email_bord_${tx}`, data: { type: 'bordereau', filename: `bordereau-${tx}.pdf`, transaction: String(tx), uid: String(uid), receivedAt: new Date(Date.now() - (min - 20) * 6e4).toISOString(), article: titre, modele: titre, taille,
      suivi: '9' + String(tx).slice(-7), transporteur: 'mondialrelay', dateLimite: new Date(Date.now() + 20 * 36e5).toISOString(), pdfB64: 'JVBERi0' + 'x'.repeat(400) } });
  }
}
// (28 déc., bancs v18) La vente SANS bordereau est une vente LUE chez Vinted, payée, à envoyer (`needs_action`) : une vente vue par e-mail
// seulement ne prend aucun état (« Vue par e-mail », §5 : rien de deviné) et se range sous « Autres en cours », jamais « à envoyer ».
// Elle était posée en e-mail seul : le banc jugeait une ligne qui ne peut pas exister. La règle jugée reste la même (ligne et fiche).
function venteLueSansBordereau(base) {
  const lst = base.rows.find((r) => /_listings$/.test(r.id)); const uid = lst.id.split('_')[1];
  base.rows = base.rows.filter((r) => r.id !== `email_sale_tx${TX_NUL}`);
  const sold = base.rows.find((r) => r.id === `harvest_${uid}_orders_sold`); const d = new Date(Date.now() - 30 * 6e4).toISOString();
  sold.data.capturedAt = new Date(Date.now() - 6e4).toISOString();
  sold.data.payload.my_orders = [{ transaction_id: TX_NUL, title: T_NUL, price: { amount: '61.0', currency_code: 'EUR' }, status: 'Le paiement a été validé', date: d, item_id: TX_NUL + 1000, transaction_user_status: 'needs_action' }];   // sans photo : la photo d'une autre vente serait SON identité (§5)
  sold.data.nItems = 1;
  base.rows.push({ id: `harvest_${uid}_txn_${TX_NUL}`, data: { capturedAt: d, payload: { transaction: { id: TX_NUL, item_id: TX_NUL + 1000, status: 300, status_title: 'Le paiement a été validé', status_updated_at: d, item: { id: TX_NUL + 1000, title: T_NUL } } } } });
}
const ouvrirFiche = async (pg, T) => {
  await pg.locator(`[data-vn-rang="v:${T}"]`).first().click({ timeout: 8000, position: { x: 200, y: 20 } }).catch(() => {});
  await pg.waitForSelector('[data-vn-v4-fiche]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(900);
  return pg.evaluate(() => !!document.querySelector('[data-vn-v4-fiche]'));
};
// Ce qui est au centre (et au tiers haut) de l'écran : la fiche, son « ⋯ », ou autre chose (l'écran demandé).
const devant = (pg) => pg.evaluate(() => { const v = [[195, 420], [195, 300], [195, 620]].map(([x, y]) => { const e = document.elementFromPoint(x, y); return e && e.closest('[data-vn-v4-plus-feuille]') ? 'plus' : e && e.closest('[data-vn-v4-fiche], .n-poussee') && !e.closest('[data-fiche-article], [data-bord-pret]') ? 'fiche' : 'autre'; });
  const d = [...document.querySelectorAll('[role="dialog"], [aria-modal="true"], [data-bord-pret], [data-glisser-cible]')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 100 && b.height > 100; }).map((e) => (e.getAttribute('aria-label') || (e.innerText || '').trim().slice(0, 40)).replace(/\s+/g, ' ')); return { v, d }; });

async function main() {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    const voulus = String(process.env.SCENARIOS || 'bordereau,sans-bordereau,relier-achat,saisie-serie,choisir-vente').split(',');
    const scenario = async (nom, T, geste, jugeEnPlus = null) => {
      if (!voulus.includes(nom)) return;
      const base = B.fabriquer({}); poser(base); await B.bordereauxLisibles(base);
      const { ctx, pg, J } = await B.ouvrir(nav, 'tel', base);
      // Un iPhone : aucune visionneuse de PDF dans la page, « Bordereau prêt » est le seul résultat visible.
      await pg.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' }); });
      try {
        await B.demarrer(pg, ICI, 'annonces'); await pg.waitForTimeout(5000); await B.aller(pg, 'ventes', 7000);
        const ok = await ouvrirFiche(pg, T);
        if (!ok) { dit('tel', nom + ' : la fiche s’ouvre', false, await pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText.slice(0, 200))); await pg.screenshot({ path: path.join(SORTIE, nom + '.png') }); return; }
        const sansConv = await pg.evaluate(() => !document.querySelector('[data-vn-v4-message]'));
        const fait = await geste(pg); await pg.waitForTimeout(900);
        // « En cours » sur le bouton plein : la roue seule, jamais posée sur son mot (1er janv.).
        if (nom === 'bordereau') { const o = await pg.evaluate(() => { const e = document.querySelector('[data-vn-v4-imprimer="1"][data-occupe]'); return e ? [...e.children].map((x) => getComputedStyle(x).opacity) : null; });
          if (o) dit('tel', 'bordereau : pendant la préparation, la roue tourne seule (le mot s’efface)', o.every((x) => Number(x) < 0.05), JSON.stringify(o)); }
        // L'écran demandé est attendu (20 s au plus : son morceau et le PDF se chargent), puis jugé une fois posé.
        for (let i = 0; i < 40; i++) { const v = (await devant(pg)).v; if (v[0] === 'autre' && !v.includes('plus')) break; await pg.waitForTimeout(500); }
        await pg.waitForTimeout(1500);
        const r = await devant(pg); await pg.screenshot({ path: path.join(SORTIE, nom + '.png') });
        dit('tel', `${nom} : le geste existe`, fait, String(fait));
        dit('tel', `${nom} : l’écran demandé est DEVANT la fiche et son « ⋯ »`, r.v[0] === 'autre' && !r.v.includes('plus'), JSON.stringify(r));
        if (jugeEnPlus) await jugeEnPlus(pg);
        if (nom === 'bordereau') dit('tel', 'conversation pas connue ⇒ pas de rond Messages', sansConv, String(sansConv));
        dit('tel', `${nom} : aucune erreur`, !J.erreurs.filter((x) => !/Service Worker|language detection/.test(x)).length, J.erreurs.slice(0, 2).join(' ¦ '));
      } catch (e) { dit('tel', nom, false, String(e.message || e)); } finally { await ctx.close(); }
    };
    const plusPuis = (sel) => async (pg) => {
      await pg.evaluate(() => document.querySelector('[data-vn-v4-plus-fiche]')?.click()); await pg.waitForSelector('[data-vn-v4-plus-corps]', { timeout: 5000 }).catch(() => {}); await pg.waitForTimeout(900);
      return pg.evaluate((s) => { const e = document.querySelector(`[data-vn-v4-plus-corps] ${s}`); if (!e) return [...document.querySelectorAll('[data-vn-v4-plus-corps] [data-vn-geste]')].map((x) => x.getAttribute('data-vn-geste')).join() && false; (e.matches('button') ? e : e.querySelector('button') || e).click(); return true; }, sel);
    };
    await scenario('bordereau', TX_PRO, (pg) => pg.evaluate(() => { const e = document.querySelector('[data-vn-v4-imprimer="1"]'); if (!e) return false; e.click(); return true; }),
      async (pg) => {
        // La première fois, « Place du tampon » demande où poser le N° : son « Imprimer » mène à « Bordereau prêt ».
        await pg.evaluate(() => { const h = document.querySelector('[data-placeur-tampon]'); const b = h && [...h.querySelectorAll('button')].find((x) => /^\s*Imprimer\s*$/.test(x.innerText || '')); if (b) b.click(); });
        await pg.waitForSelector('[data-bord-pret]', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(1500);
        const r = await devant(pg); const pret = await pg.evaluate(() => { const e = document.elementFromPoint(195, 420); return { la: !!document.querySelector('[data-bord-pret]'), devant: !!(e && e.closest('[data-bord-pret]')) }; });
        await pg.screenshot({ path: path.join(SORTIE, 'bordereau-pret.png') });
        dit('tel', 'bordereau : « Bordereau prêt » est là, DEVANT la fiche', pret.la && pret.devant, JSON.stringify({ ...pret, ...r }));
      });
    if (voulus.includes('sans-bordereau')) for (const prof of ['tel', 'tel-sombre', 'ordi', 'ordi-sombre']) {
      const base = B.fabriquer({}); poser(base); venteLueSansBordereau(base); await B.bordereauxLisibles(base);
      const { ctx, pg, J } = await B.ouvrir(nav, prof, base);
      try {
        await B.demarrer(pg, ICI, 'annonces'); await pg.waitForTimeout(5000); await B.aller(pg, 'ventes', 7000);
        const sel = `[data-vn-rang="v:${TX_NUL}"]`;
        await pg.waitForSelector(sel, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(800);
        const L = await pg.evaluate((q) => { const e = document.querySelector(q); if (!e) return null; e.scrollIntoView({ block: 'center' }); const t = (e.innerText || '').replace(/\s+/g, ' ');
          return { t, dit: (t.match(/Bordereau pas encore généré|Sans bordereau/g) || []).length, attente: /En attente/.test(t), impr: !!e.querySelector('[data-vn-imprimer-ligne], [data-imprime]'), // (30 déc., lot genbord — Julien : « un bouton où on peut générer le bordereau ») « Générer » est sur la rangée ; sans extension (ce
          // banc n'en a pas) il reste visible, éteint, et DIT pourquoi (règle du 24 nov.). Tout autre bouton éteint est refusé.
          eteint: [...e.querySelectorAll('button[disabled], [aria-disabled="true"]')].some((x) => !(x.matches('[data-vn-generer-ligne]') && x.closest('[data-genbord="grise"]') && (x.getAttribute('title') || '').length > 8)) }; }, sel);
        await pg.waitForTimeout(500); await pg.screenshot({ path: path.join(SORTIE, `sans-bordereau-${prof}-liste.png`) });
        dit(prof, 'sans bordereau : la ligne le dit UNE fois, sans « En attente », sans « Imprimer » ni bouton éteint', !!L && L.dit === 1 && !L.attente && !L.impr && !L.eteint, JSON.stringify(L));
        if (prof.startsWith('tel')) {
          const ok = await ouvrirFiche(pg, TX_NUL);
          const F = await pg.evaluate(() => { const f = document.querySelector('[data-vn-v4-fiche]'); return f ? { dit: !!f.querySelector('[data-vn-v4-sans-bordereau]'), impr: !!f.querySelector('[data-vn-v4-imprimer="1"]'), eteint: !!f.querySelector('button[disabled]') } : null; });
          await pg.screenshot({ path: path.join(SORTIE, `sans-bordereau-${prof}-fiche.png`) });
          dit(prof, 'sans bordereau : la fiche dit « Pas encore de bordereau », aucun « Imprimer », aucun bouton éteint', ok && F && F.dit && !F.impr && !F.eteint, JSON.stringify(F));
        }
        dit(prof, 'sans bordereau : aucune erreur', !J.erreurs.filter((x) => !/Service Worker|language detection/.test(x)).length, J.erreurs.slice(0, 2).join(' ¦ '));
      } catch (e) { dit(prof, 'sans-bordereau', false, String(e.message || e)); } finally { await ctx.close(); }
    }
    await scenario('relier-achat', TX_SANS, plusPuis('[data-vl-ligne="achat"]'));
    await scenario('saisie-serie', TX_SANS, plusPuis('[data-vn-geste="saisie-serie"]'));
    await scenario('choisir-vente', TX_SANS, plusPuis('[data-vn-geste="relier"]'));
  } finally { await nav.close(); srv.close(); }
  process.exit(fin(SORTIE) ? 1 : 0);
}
main();
