// ═════════════════════════════════════════════════════════════════════════════
//  BANC « COUTURES — VINTED : VENTES, ACHATS, RETOURS » (29 déc. 2026, chantier v18-coutures). Julien, après la tuile eBay
//  d'Aujourd'hui qui comptait une fausse vente et ouvrait Vinted : « tu regardes absolument toutes les coutures ». Une COUTURE :
//  un endroit où un écran passe la main à un autre, ou un chiffre qui résume une liste. Ce banc touche CHAQUE élément de l'espace
//  Vinted (Ventes : les cases À expédier · En route · Terminées · Litiges · Retours · Annulées · Toutes, les rangées, « Autres en
//  cours », Coût d'achat, Scanner, Imprimer, le filtre ; Achats : chaque case) et juge :
//   C1 · la PLACE : on reste dans l'espace Vinted (aucun écran, aucune fiche, aucun lien d'un autre site) ;
//   C2 · le CHIFFRE : le nombre d'une case = le nombre de rangées de SA liste, mêmes filtres (rien d'un autre site, rien deviné) ;
//   C3 · la LISTE : chaque rangée montrée dans l'espace Vinted est une vente Vinted (logo, colonne Site, identité de la rangée) ;
//   C4 · les GESTES : une rangée ouvre SA fiche, « Coût d'achat » ouvre la saisie (et son M = les ventes non annulées de l'espace),
//        Scanner ouvre le scanner, « Imprimer N » = les N colis cochés, tout lien externe ouvert va chez Vinted.
//  Données INVENTÉES (_base-volume.cjs) + une boutique eBay, Leboncoin et Vestiaire (dont une vente eBay et une Leboncoin À ENVOYER,
//  le piège de l'espace) ; écritures interceptées ; vrai build. 390 tactile sombre + 1512 clair. On juge des data-* et des nombres,
//  jamais un libellé.  BANC_DIST=<dist d'avant> pour prouver le rouge.   Un banc ne meurt pas : il rapporte.
//   node scripts/bancs/coutures-vinted-ventes.cjs     (SORTIE=<dossier des captures>)
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'coutures-vinted-ventes');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('coutures-vinted-ventes');
const D = 864e5, iso = (j) => new Date(Date.now() - j * D).toISOString();
const money = (v) => ({ value: v.toFixed(2), currency: 'EUR' });

// La base : celle de volume (3 comptes Vinted) + les autres sites, dont des ventes À ENVOYER (le piège : elles ne doivent ni compter ni
// paraître dans l'espace Vinted).
function base() {
  const b = B.fabriquer({ comptes: 3 });
  const ebay = [
    { orderId: '27-90001-10001', creationDate: iso(2), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', paymentSummary: { totalDueSeller: money(80) }, totalMarketplaceFee: money(10.4),
      pricingSummary: { priceSubtotal: money(80), total: money(87.9), deliveryCost: money(7.9) }, lineItems: [{ title: 'Paire de banc eBay à envoyer', sku: 'VRM-9001', legacyItemId: '779001' }] },
    { orderId: '27-90002-10002', creationDate: iso(9), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', paymentSummary: { totalDueSeller: money(120) }, totalMarketplaceFee: money(15.6),
      pricingSummary: { priceSubtotal: money(120), total: money(127.9), deliveryCost: money(7.9) }, lineItems: [{ title: 'Paire de banc eBay livrée', sku: 'VRM-9002', legacyItemId: '779002' }] },
  ];
  // Le 3e compte vend sur vinted.it et ses ventes n'ont pas été relues depuis 3 h (ses annonces, si) : « 1 compte pas à jour ».
  const a3 = b.accounts[2]; a3.domain = 'www.vinted.it';
  const vendues3 = b.rows.find((r) => r.id === `harvest_${a3.vinted_user_id}_orders_sold`); const ann3 = b.rows.find((r) => r.id === `harvest_${a3.vinted_user_id}_listings`);
  vendues3.data.capturedAt = new Date(Date.parse(ann3.data.capturedAt) - 3 * 3600e3).toISOString();   // l'horloge du banc (celle des annonces), jamais Date.now()
  b.rows.push({ id: 'ebay_comptes', data: { rev: 1, comptes: [{ cle: 'aaaaaaaaaaaaaaa1', pseudo: 'boutique_de_banc', principal: true, deconnecteLe: null }] } });
  b.rows.push({ id: 'ebay_orders', data: { rev: 1, orders: ebay, total: ebay.length, complet: true, capturedAt: iso(0.001) } });
  b.rows.push({ id: 'lbc_ventes', data: { capturedAt: iso(0.001), ventes: {
    L91: { txId: 'L91', itemId: '901', isSeller: true, title: 'Paire de banc Leboncoin finie', price: 4700, parcelColor: 'finished', dateVente: iso(6) },
    L92: { txId: 'L92', itemId: '902', isSeller: true, title: 'Paire de banc Leboncoin à envoyer', price: 5200, parcelColor: 'to_ship', dateVente: iso(1) } } } });
  b.rows.push({ id: 'vc_ventes', data: { capturedAt: iso(0.001), ventes: { 72990001: { productId: '72990001', etat: 'COMPLETED', date: iso(4), titre: 'Paire de banc Vestiaire',
    montant: { cle: 'sellerEarning', devise: 'EUR', valeur: 99.5 }, etapesVc: { sellerPayment: 'done' }, compte: '' } } } });
  return b;
}

const CASES = [['envoyer', 'envoyer'], ['route', 'envoyes'], ['terminees', 'terminees'], ['litiges', 'litiges'], ['retours', 'retours'], ['annulees', 'annulees'], ['toutes', 'toutes']];
const AUTRES_SITES = ['ebay', 'leboncoin', 'vestiaire'];

// Ce que la page montre : la place (écran, espace, onglet), les rangées et leurs sites.
const etat = (pg) => pg.evaluate((autres) => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden],[inert],[aria-hidden="true"]');
  const v = (s) => [...document.querySelectorAll(s)].filter(vis);
  const listeT = v('[data-ventes-toutes]')[0];
  const sitesRangees = [...new Set([
    ...v('[data-toutes-vente]').map((e) => e.getAttribute('data-toutes-vente')),
    ...v('[data-vt-site]').map((e) => e.getAttribute('data-vt-site')),
    ...v('#vrm-contenu [data-vt-logo-site]').map((e) => e.getAttribute('data-vt-logo-site')),
    ...v('[data-vq-autre]').map((e) => String(e.getAttribute('data-vq-autre') || '').split(':')[0]),
  ].filter(Boolean))];
  return {
    ecran: document.querySelector('#vrm-contenu')?.dataset.ecran || '',
    onglet: document.querySelector('[data-vn-onglet]')?.getAttribute('data-vn-onglet') || '',
    // L'espace montré : la barre (ou la colonne) porte les onglets du site — jamais ceux d'un autre site, jamais l'écran d'eBay.
    espaceVinted: v('[data-espace-onglet][data-espace-site="vinted"]').length > 0 || document.documentElement.getAttribute('data-vrm-espace') === 'vinted'   // (1er janv.) la fiche plein écran cache la barre (téléphone : l'espace est posé sur la racine ; ordinateur : la colonne reste dessinée, inerte sous la feuille)
      || (!!document.querySelector('[inert] [data-espace-onglet], [data-espace-onglet][inert], [aria-hidden="true"] [data-espace-onglet]') && [...document.querySelectorAll('[data-espace-onglet][data-espace-site="vinted"]')].some((e) => e.getClientRects().length)),
    espaceAutre: v('[data-espace-onglet][data-espace-site]').map((e) => e.getAttribute('data-espace-site')).filter((s) => s !== 'vinted'),
    ebayEcran: v('[data-espace-ebay], section.vrm-tache[data-tache-site="ebay"], section.vrm-tache[data-tache-site="leboncoin"]').length,
    rang: v('[data-vn-rang]').length, route: v('[data-vn-route]').length, autre: v('[data-vq-autre]').length,
    listeN: listeT ? Number(listeT.getAttribute('data-n')) : null, listeCase: listeT ? listeT.getAttribute('data-ventes-liste') : '',
    sitesRangees, autresSitesVus: sitesRangees.filter((s) => autres.includes(s)),
    feuille: [...document.querySelectorAll('.n-feuille, [role="dialog"], [aria-modal="true"]')].some((e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 40 && b.height > 40 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden],[inert]'); }),
    ficheVolet: v('#vrm-contenu [aria-current=page], #vrm-contenu [aria-current=true], [data-vn-v4-fiche], [data-fiche-vente]').length,
    ouverts: (window.__bancOuverts || []).slice(),
  };
}, AUTRES_SITES);
const cliquer = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.closest('[hidden],[inert]')); if (!e) return null; e.scrollIntoView({ block: 'center' }); (e.querySelector(':scope > .n-rangee-corps, :scope > .n-v3-ligne-corps') || e).click(); /* une Rangee porte ses data-* dehors, son bouton dedans */ return { n: e.getAttribute('data-colis-onglet-n'), texte: (e.textContent || '').replace(/\s+/g, ' ').trim() }; }, sel);
// Un geste « pendant » se juge sur son résultat, jamais sur un délai fixe (§6.5) : on attend (10 s au plus) qu'une feuille ou un volet soit là.
const attendreOuvert = (pg) => pg.waitForFunction(() => [...document.querySelectorAll('.n-feuille, [role="dialog"], [aria-modal="true"], #vrm-contenu [aria-current=page], #vrm-contenu [aria-current=true], [data-vn-v4-fiche], [data-fiche-vente]')].some((e) => { const b = e.getBoundingClientRect(); return b.width > 40 && b.height > 40 && !e.closest('[hidden],[inert]'); }), null, { timeout: 10000 }).catch(() => {});
const fermerFeuilles = async (pg) => { for (let i = 0; i < 3; i++) { if (!(await B.feuilleOuverte(pg))) return; await pg.keyboard.press('Escape'); await pg.waitForTimeout(500); } };
const photo = (pg, nom) => pg.screenshot({ path: path.join(SORTIE, nom + '.jpg'), type: 'jpeg', quality: 55 }).catch(() => {});
const hoteVinted = (u) => { try { return /(^|\.)vinted\.[a-z.]+$/.test(new URL(u, 'http://localhost').hostname) || /^blob:|^about:|^http:\/\/localhost/.test(u); } catch (_) { return false; } };

async function ventes(pg, ICI, vue) {
  await B.demarrer(pg, ICI, 'ventes&site=vinted');
  await pg.waitForFunction(() => [...document.querySelectorAll('[data-vq-case]')].some((e) => e.getClientRects().length && e.getAttribute('data-colis-onglet-n')), null, { timeout: 90000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  const e0 = await etat(pg);
  J.dit(vue, 'C1 · Ventes s’ouvre dans l’espace Vinted', e0.ecran === 'ventes' && e0.espaceVinted && !e0.espaceAutre.length && !e0.ebayEcran, JSON.stringify({ ecran: e0.ecran, vinted: e0.espaceVinted, autre: e0.espaceAutre, ebay: e0.ebayEcran }));
  // Le filtre « Plateformes » : dans l'espace Vinted, aucun autre site à choisir (ni compté).
  const optFiltre = await pg.evaluate(() => [...document.querySelectorAll('[data-fsc-options]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-fsc-options')).join('|'));
  J.dit(vue, 'C1 · le filtre de Ventes ne propose aucun autre site', !/(^|\|)(ebay|leboncoin|vestiaire):/.test(optFiltre), optFiltre || '(pas de filtre des sites)');
  // §7 · Un seul site (l'espace Vinted) : pas de pilule « Vinted · N » qui ne filtre rien et redit le nombre de la case allumée.
  const pilules = await pg.evaluate(() => [...document.querySelectorAll('[data-n-puce][data-fsc-site]')].filter((e) => e.getClientRects().length && !e.closest('[role=dialog],.n-feuille')).map((e) => e.getAttribute('data-fsc-site') + ':' + e.getAttribute('data-fsc-n')));
  J.dit(vue, 'C2 · aucune pilule de site seule qui redit un nombre', !pilules.length, pilules.join(', ') || 'aucune');
  await photo(pg, vue + '-ventes');
  const N = {};
  for (const [c, o] of CASES) {
    const sel = c === 'toutes' ? '[data-vq-toutes]' : `[data-vq-case="${c}"]`;
    const t = await cliquer(pg, sel);
    if (!t) { J.dit(vue, `C2 · case « ${c} » présente`, false, 'absente'); continue; }
    await pg.waitForFunction((o) => document.querySelector('[data-vn-onglet]')?.getAttribute('data-vn-onglet') === o, o, { timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(1800);
    const e = await etat(pg);
    const n = t.n === '' || t.n == null ? null : Number(t.n);
    N[c] = n;
    const liste = o === 'envoyer' ? e.rang + e.autre : o === 'envoyes' ? e.route + e.autre : e.listeCase === o ? e.listeN : null;
    J.dit(vue, `C1 · « ${c} » reste dans l’espace Vinted (onglet ${o})`, e.onglet === o && e.ecran === 'ventes' && e.espaceVinted && !e.ebayEcran, JSON.stringify({ onglet: e.onglet, ecran: e.ecran, vinted: e.espaceVinted, ebay: e.ebayEcran }));
    J.dit(vue, `C2 · « ${c} » : le nombre de la case = les rangées de sa liste`, n != null && liste === n, `case ${n} · liste ${liste} (rangs ${e.rang}, route ${e.route}, autres ${e.autre}, liste ${e.listeCase}:${e.listeN})`);
    J.dit(vue, `C3 · « ${c} » : aucune vente d’un autre site`, !e.autresSitesVus.length, 'sites des rangées : ' + (e.sitesRangees.join(',') || '—'));
    if (c === 'route' || c === 'envoyer' || c === 'terminees') await photo(pg, `${vue}-${c}`);
  }
  // La somme des cases = Toutes (les six cases partagent Toutes, jamais une vente dans deux cases ni dans aucune).
  const somme = ['envoyer', 'route', 'terminees', 'litiges', 'retours', 'annulees'].reduce((s, k) => (s == null || N[k] == null ? null : s + N[k]), 0);
  J.dit(vue, 'C2 · la somme des six cases = Toutes', somme != null && somme === N.toutes, `somme ${somme} · Toutes ${N.toutes}`);

  // C1 · Sous la case « Litiges », l'entrée « Litiges et retours en cours » : l'écran des litiges de VINTED, sans quitter l'espace (avant :
  // l'écran de tous les sites, eBay compris, et la barre du niveau 1).
  await cliquer(pg, '[data-vq-case="litiges"]'); await pg.waitForTimeout(1500);
  const lit = await cliquer(pg, '[data-entree-litiges]');
  if (!lit) J.dit(vue, 'C1 · « Litiges et retours en cours » présent sous la case Litiges', false, 'absent');
  else {
    await pg.waitForFunction(() => document.querySelector('#vrm-contenu')?.dataset.ecran === 'litiges', null, { timeout: 15000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const el = await etat(pg);
    const sitesLit = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-litiges-site]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-litiges-site')))]);
    J.dit(vue, 'C1 · « Litiges et retours en cours » ouvre les litiges de Vinted, dans l’espace Vinted', el.ecran === 'litiges' && el.espaceVinted && !el.espaceAutre.length && !sitesLit.some((s) => AUTRES_SITES.includes(s)),
      JSON.stringify({ ecran: el.ecran, vinted: el.espaceVinted, autre: el.espaceAutre, sitesLitiges: sitesLit }));
    await photo(pg, vue + '-litiges');
    await B.demarrer(pg, ICI, 'ventes&site=vinted');
    await pg.waitForFunction(() => [...document.querySelectorAll('[data-vq-case]')].some((e) => e.getClientRects().length && e.getAttribute('data-colis-onglet-n')), null, { timeout: 90000 }).catch(() => {});
    await pg.waitForTimeout(1500);
  }

  // C4 · Une rangée de Terminées ouvre SA fiche, dans l'espace.
  await cliquer(pg, '[data-vq-case="terminees"]'); await pg.waitForTimeout(1800);
  const r1 = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-vt-rang], tr[data-toutes-id]')].find((x) => x.getClientRects().length); if (!e) return null; const id = e.getAttribute('data-toutes-id'); const cible = e.querySelector('td:nth-child(2)') || e; cible.click(); return id; });
  await attendreOuvert(pg); await pg.waitForTimeout(400);
  const ef = await etat(pg);
  J.dit(vue, 'C4 · une rangée de Terminées ouvre SA fiche, sans quitter Vinted', !!r1 && (ef.feuille || ef.ficheVolet > 0) && ef.ecran === 'ventes' && !ef.ebayEcran && ef.espaceVinted, JSON.stringify({ id: r1, feuille: ef.feuille, volet: ef.ficheVolet, ecran: ef.ecran, ebay: ef.ebayEcran }));
  await photo(pg, vue + '-fiche');
  await fermerFeuilles(pg); await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);

  // C4 · « Autres en cours » (sous En route) : SA fiche dans Toutes, toujours dans l'espace.
  await cliquer(pg, '[data-vq-case="route"]'); await pg.waitForTimeout(1800);
  const a1 = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-vq-autre]')].find((x) => x.getClientRects().length); if (!e) return null; (e.querySelector(':scope > .n-rangee-corps, :scope > .n-v3-ligne-corps') || e).click(); return e.getAttribute('data-vq-autre'); });
  if (a1) {
    await attendreOuvert(pg); await pg.waitForTimeout(600);
    const ea = await etat(pg);
    const vue_ = await pg.evaluate((cle) => { const id = String(cle).split(':').pop(); const ligne = document.querySelector(`[data-toutes-id="${id}"]`); return { ligne: !!ligne, choisie: !!(ligne && (ligne.getAttribute('aria-current') || ligne.closest('[aria-current]'))) }; }, a1);
    J.dit(vue, 'C4 · une vente « Autres en cours » ouvre SA fiche dans Toutes, sans quitter Vinted', ea.onglet === 'toutes' && (ea.feuille || ea.ficheVolet > 0 || vue_.choisie) && ea.espaceVinted && !ea.ebayEcran, JSON.stringify({ cle: a1, onglet: ea.onglet, feuille: ea.feuille, volet: ea.ficheVolet, ...vue_ }));
    await fermerFeuilles(pg);
  } else J.dit(vue, 'C4 · « Autres en cours » : une vente à toucher', true, 'aucune (rien à juger)');

  // C4 · « Coût d'achat · N/M » : M = les ventes non annulées de l'espace (Toutes − Annulées) ; le toucher ouvre la saisie.
  await cliquer(pg, '[data-vq-case="envoyer"]'); await pg.waitForTimeout(1500);
  const pa = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-saisie-serie-ouvrir="ventes"]')].find((x) => x.getClientRects().length); if (!e) return null; const m = /(\d[\d\s ]*)\s*\/\s*(\d[\d\s ]*)/.exec(e.textContent || ''); return m ? { n: Number(m[1].replace(/\D/g, '')), m: Number(m[2].replace(/\D/g, '')) } : { n: null, m: null }; });
  if (pa) {
    const attendu = N.toutes != null && N.annulees != null ? N.toutes - N.annulees : null;
    J.dit(vue, 'C2 · « Coût d’achat · N/M » : M = les ventes non annulées de l’espace', pa.m != null && pa.m === attendu, `M ${pa.m} · Toutes ${N.toutes} − Annulées ${N.annulees} = ${attendu}`);
    await cliquer(pg, '[data-saisie-serie-ouvrir="ventes"]'); await attendreOuvert(pg); await pg.waitForTimeout(400);
    const es = await etat(pg);
    J.dit(vue, 'C4 · « Coût d’achat » ouvre la saisie des prix d’achat', es.feuille && es.ecran === 'ventes', JSON.stringify({ feuille: es.feuille, ecran: es.ecran }));
    await photo(pg, vue + '-saisie');
    await fermerFeuilles(pg);
  } else J.dit(vue, 'C4 · « Coût d’achat » présent sous À expédier', false, 'absent');

  // C4 · Scanner : la feuille du scanner.
  // À l'ordinateur, « Scanner » est dans « … » (les outils) : on ouvre « … » d'abord quand rien n'est à toucher.
  let sc = await cliquer(pg, '[data-scc-groupe="envoyer"], [data-vn-outil="scanner"]');
  if (!sc && await cliquer(pg, '[data-vn-plus]')) { await attendreOuvert(pg); await pg.waitForTimeout(500); sc = await cliquer(pg, '[data-vn-outil="scanner"]'); if (sc) await pg.waitForTimeout(800); }
  if (sc) await attendreOuvert(pg); await pg.waitForTimeout(400);
  const esc = await etat(pg);
  J.dit(vue, 'C4 · « Scanner » ouvre le scanner, dans Ventes', !!sc && esc.feuille && esc.ecran === 'ventes', JSON.stringify({ trouve: !!sc, feuille: esc.feuille, ecran: esc.ecran }));
  await fermerFeuilles(pg);

  // C4 · « Imprimer N » = les N colis cochés de la liste À expédier.
  await cliquer(pg, '[data-vq-case="envoyer"]'); await pg.waitForTimeout(1500);
  const im = await pg.evaluate(() => { const vis = (e) => e.getClientRects().length > 0; const b = [...document.querySelectorAll('[data-vn-plein]')].find(vis); const coches = [...document.querySelectorAll('[data-vn-rang]')].filter(vis).filter((e) => e.getAttribute('data-vn-coche-on') === '1' || (e.querySelector('input[type=checkbox]') || {}).checked).length; return { plein: b ? Number(b.getAttribute('data-vn-plein')) : null, coches }; });
  J.dit(vue, 'C2 · « Imprimer N » = les colis cochés', im.plein == null || im.plein === im.coches, JSON.stringify(im));

  // C4 · « N compte(s) pas à jour » : la feuille, puis « Ouvrir mes ventes » ouvre les ventes sur le site Vinted DU compte (vinted.it ici).
  const pr = await cliquer(pg, '[data-ventes-pas-relues]');
  if (!pr) J.dit(vue, 'C4 · « compte pas à jour » présent', false, 'absent (le 3e compte a ses ventes lues 3 h avant ses annonces)');
  else {
    await pg.waitForTimeout(1200);
    const avant = (await etat(pg)).ouverts.length;
    const bouton = await pg.evaluate(() => { const f = [...document.querySelectorAll('[role=dialog], .n-feuille')].find((e) => e.getClientRects().length && e.querySelector('[data-ventes-pas-relues-compte]'));
      const b = f ? [...f.querySelectorAll('button')].filter((x) => x.getClientRects().length).find((x) => x.getAttribute('data-n-variante') === 'plein' || /n-bouton-plein|sb-btn-plein/.test(x.className)) : null; if (!b) return false; b.click(); return true; });
    await pg.waitForTimeout(600);
    const ouv = (await etat(pg)).ouverts.slice(avant);
    J.dit(vue, 'C4 · « Ouvrir mes ventes » ouvre les ventes du compte sur SON site Vinted (vinted.it)', bouton && ouv.length === 1 && /^https:\/\/www\.vinted\.it\/my_orders\/sold/.test(ouv[0]), JSON.stringify({ bouton, ouverts: ouv }));
    await fermerFeuilles(pg);
  }

  // C1 · Tout ce qui s'est ouvert hors de l'app va chez Vinted (jamais eBay, Leboncoin, Vestiaire).
  const ef2 = await etat(pg);
  const horsVinted = ef2.ouverts.filter((u) => !hoteVinted(u));
  J.dit(vue, 'C1 · aucun lien ouvert vers un autre site', !horsVinted.length, horsVinted.join(' · ') || `${ef2.ouverts.length} ouverture(s), toutes chez Vinted`);
}

async function achats(pg, ICI, vue) {
  await B.demarrer(pg, ICI, 'achats&site=vinted');
  await pg.waitForFunction(() => [...document.querySelectorAll('[data-av-pastille]')].some((e) => e.getClientRects().length && e.getAttribute('data-av-n') !== ''), null, { timeout: 90000 }).catch(() => {});
  await pg.waitForTimeout(2500);
  const e0 = await etat(pg);
  J.dit(vue, 'C1 · Achats s’ouvre dans l’espace Vinted', e0.ecran === 'achats' && e0.espaceVinted && !e0.ebayEcran, JSON.stringify({ ecran: e0.ecran, vinted: e0.espaceVinted, ebay: e0.ebayEcran }));
  await photo(pg, vue + '-achats');
  const cases = await pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-av-pastille]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-av-pastille')))]);
  const NA = {};
  for (const k of cases) {
    const n = await pg.evaluate((k) => { const e = [...document.querySelectorAll(`[data-av-pastille="${k}"]`)].find((x) => x.getClientRects().length); if (!e) return null; e.scrollIntoView({ block: 'center' }); e.click(); return e.getAttribute('data-av-n'); }, k);
    await pg.waitForFunction((k) => (document.querySelector('[data-av3]') || { getAttribute() {} }).getAttribute('data-av3') === k, k, { timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const d = await pg.evaluate(() => { const vis = (e) => e.getClientRects().length > 0 && !e.closest('[hidden],[inert]');
      const listes = [...document.querySelectorAll('[data-av3-liste][data-av-grille]')].filter(vis).filter((e) => !e.parentElement.closest('[data-av3-liste]'));
      const grille = listes.reduce((s, e) => s + (Number(e.getAttribute('data-av-grille')) || 0), 0);
      return { vue: (document.querySelector('[data-av3]') || { getAttribute() {} }).getAttribute('data-av3'), grille, retours: [...document.querySelectorAll('[data-ru]')].filter(vis).length,
        listes: listes.map((e) => e.getAttribute('data-av3-liste') + ':' + e.getAttribute('data-av-grille')), ecran: document.querySelector('#vrm-contenu')?.dataset.ecran || '', vinted: [...document.querySelectorAll('[data-espace-onglet][data-espace-site="vinted"]')].some(vis) }; });
    const nn = n === '' || n == null ? null : Number(n); NA[k] = nn;
    J.dit(vue, `C1 · Achats « ${k} » reste dans l’espace Vinted`, d.vue === k && d.ecran === 'achats' && d.vinted, JSON.stringify({ vue: d.vue, ecran: d.ecran, vinted: d.vinted }));
    // La liste de la case : ses grilles (data-av-grille) ; « Retours » : ses cartes ; « À retirer » (des points, des colis empilés) et « Tous »
    // (la somme des cases, jugée plus bas) ne se comptent pas ici.
    if (k === 'retirer' || k === 'tous') continue;
    const liste = k === 'retours' ? d.retours : d.grille;
    J.dit(vue, `C2 · Achats « ${k} » : le nombre de la case = sa liste`, nn != null && nn === liste, `case ${n} · liste ${liste} (${d.listes.join(', ') || 'aucune grille'}, retours ${d.retours})`);
  }
  const ks = ['retirer', 'route', 'confirmer', 'retires', 'termines', 'annules', 'retours'];
  if (ks.every((k) => k in NA) && 'tous' in NA) {
    const somme = ks.reduce((s, k) => (s == null || NA[k] == null ? null : s + NA[k]), 0);
    J.dit(vue, 'C2 · Achats : la somme des cases = Tous', somme != null && somme === NA.tous, `somme ${somme} · Tous ${NA.tous}`);
  }
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of (process.env.VUES || 'tel-sombre,ordi').split(',')) {
      const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base());
      await pg.addInitScript(() => { window.__bancOuverts = []; const o = window.open; window.open = function (u) { try { window.__bancOuverts.push(String(u || '')); } catch (_) {} return null; }; void o; });
      try { await ventes(pg, ICI, vue); } catch (e) { J.dit(vue, 'Ventes : déroulé', false, e && e.stack); }
      try { await achats(pg, ICI, vue); } catch (e) { J.dit(vue, 'Achats : déroulé', false, e && e.stack); }
      const err = JJ.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
      J.dit(vue, 'aucune erreur de page', !err.length, err.slice(0, 3).join(' | '));
      await ctx.close();
    }
  } catch (e) { J.dit('banc', 'déroulé', false, e && e.stack); }
  await nav.close(); srv.close();
  process.exitCode = J.fin(SORTIE) ? 1 : 0;
})();
