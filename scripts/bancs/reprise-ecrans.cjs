// ════════════════════════════════════════════════════════════════════════════
//  CHAQUE ÉCRAN SE ROUVRE COMME ON L'A LAISSÉ, SUR N'IMPORTE QUEL APPAREIL (11 nov.)
//
//  Deux appareils (deux contextes Playwright : un ordinateur 1512 px, un iPhone
//  390 px tactile), LE MÊME compte VRM, une base à ÉTAT et à la vraie forme
//  (`_base-ecritures.cjs` : PATCH conditionnel sur `data.rev`, garde-fou 017).
//  Données INVENTÉES (un compte, cinq paires, trois ventes) — aucune `fx/`.
//  Les gestes sont faits À L'ÉCRAN (boutons, liste de tri, champ de recherche) ;
//  seule la partie « durées » vieillit la base à la main (une horloge qu'aucun
//  clic ne sait avancer).
//
//   P1  l'ordinateur pose : Ventes, site « Vinted », « Toutes », Statut « Finalisées »
//       (Terminées), puis Annonces, tri « Prix décroissant » (en-tête Prix), recherche
//       tapée lettre à lettre ⇒ tout est dans la clé
//       `vrm_reprise_ecrans` de la ligne `main` ; la frappe n'a pas écrit à chaque
//       lettre ; aucune position de défilement dans la clé.
//   P2  l'iPhone (neuf, même compte) s'ouvre sans lien ⇒ il arrive sur Annonces,
//       tri et recherche repris, et le bandeau les DIT avec « Effacer ».
//   P3  « Effacer » le tri sur l'iPhone ⇒ retiré de la base ; l'ordinateur rouvert
//       retrouve le tri par défaut.
//   P4  l'iPhone va sur Ventes ⇒ « Finalisées » repris et dit.
//   P5  un lien profond (`?tab=achats`) gagne toujours sur l'écran repris.
//   P6  plus de 12 h (13 h) ⇒ Ma journée ; une recherche quittée depuis plus de
//       10 min ne revient pas ; le filtre, lui, revient.
//   P7  (16 nov., « Reprendre là où j'étais », 12 h au lieu de 30 min) un dernier
//       écran laissé il y a 11 h ⇒ il rouvre (Ventes, son filtre) ;
//   P8  on fait défiler Ventes, on recharge ⇒ même écran, même position ; un lien
//       profond reçu ensuite gagne encore.
//
//  (5 déc., lot reprise-ecrans-natif) Ventes et Annonces ont été redessinés (tableau de travail à l'ordinateur,
//  segments et puces au téléphone) : les GESTES sont ceux des écrans d'aujourd'hui (filtre « Site » et menu « Statut »
//  du tableau, segment « Toutes », en-tête de colonne, puce de tri du téléphone, choix « Statut » de « Toutes ») ; les
//  vues jugées sont les MÊMES qu'avant (`ventes-filtre` = finalisees, `annonces-tri`, `annonces-recherche`, le site
//  choisi de Ventes, l'écran, la position). Le tri posé est « Prix décroissant » : « Plus récentes » est le défaut du
//  téléphone d'aujourd'hui, il ne prouverait rien. Une vente Leboncoin inventée de plus : le filtre « Site » n'existe
//  qu'à partir de deux sites présents.
//  §6.1 : rouge sur le build d'avant (`BANC_DIST=<dist d'avant>`), vert après.
//  Lancer : npm run build && node scripts/bancs/reprise-ecrans.cjs   (BANC_CAPTURES=<dossier>)
// ════════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
require('./_meta.cjs');
const H = require('./_base-ecritures.cjs');
const fs = require('node:fs'), path = require('node:path');
const CAPT = process.env.BANC_CAPTURES || path.join(require('node:os').tmpdir(), 'vrm-bancs', 'reprise-ecrans');
fs.mkdirSync(CAPT, { recursive: true });
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };

const UID = '3150002222';
const IDS = ['7200000001', '7200000002', '7200000003', '7200000004', '7200000005'];
const frais = (ms) => new Date(Date.now() - ms).toISOString();
function fabriquer() {
  const items = IDS.map((id, i) => ({ id: Number(id), title: `Air Max ${i + 1} taille 4${i}`, brand_title: 'Nike', size_title: '4' + i, status: 'Très bon état', price: { amount: String(50 + i) + '.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: frais((i + 3) * 86400000), photos: [] }));
  const fiches = {}; IDS.forEach((id, i) => { fiches[id] = { numero: String(i + 1), numberedAt: frais((i + 2) * 86400000), auto: false, manuelAt: frais((i + 2) * 86400000), title: items[i].title }; });
  const vente = (k, statut) => ({ transaction_id: 9100 + k, title: `Air Max vendue ${k}`, price: { amount: String(60 + k), currency_code: 'EUR' }, status: statut, date: frais((k + 1) * 86400000) });
  // 25 ventes de plus : Ventes défile sur l'iPhone (P8).
  const plus = Array.from({ length: 25 }, (_, i) => vente(10 + i, 'Commande finalisée'));
  return H.creerBase({
    accounts: [{ id: 1, vinted_user_id: UID, login: 'vendeur_reprise', domain: 'www.vinted.fr', updated_at: frais(3600e3), created_at: frais(60 * 86400000) }],
    lignes: [
      { id: 'main', data: { vrm_prenom: '', vinted_annonce_numeros: fiches, vinted_used_numeros: ['1', '2', '3', '4', '5'], vrm_bienvenue_vue: { at: 'banc' }, vrm_visite_vue: { at: 'banc' }, vrm_configuration_depart: { etat: 'fait', at: frais(86400e3) } } },
      { id: `harvest_${UID}_listings`, data: { capturedAt: frais(60e3), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } },
      { id: `harvest_${UID}_enligne`, data: { capturedAt: frais(60e3), complet: true, n: items.length, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) } },
      { id: `harvest_${UID}_profile`, data: { capturedAt: frais(60e3), payload: { user: { id: Number(UID), login: 'vendeur_reprise' } } } },
      { id: `harvest_${UID}_orders_sold`, data: { capturedAt: frais(60e3), nItems: 28, payload: { my_orders: [vente(1, 'Commande finalisée'), vente(2, 'Commande finalisée'), vente(3, 'Le paiement a été validé'), ...plus] } } },
      // Deux ventes Leboncoin (la forme de `lbc_ventes`, inventée) : le filtre « Site » de Ventes a deux sites à proposer.
      { id: 'lbc_accounts', data: { accounts: { lbcA: { id: 'lbcA', name: 'Moi', sessionAt: frais(3600e3) } } } },
      { id: 'lbc_ventes', data: { ventes: { L1: { txId: 'L1', itemId: '3200000001', isSeller: true, price: 4500, stepStatus: 'done', dateVente: frais(2 * 86400000), title: 'Samba vendue Leboncoin 1' },
        L2: { txId: 'L2', itemId: '3200000002', isSeller: true, price: 4700, stepStatus: 'done', dateVente: frais(3 * 86400000), title: 'Samba vendue Leboncoin 2' } } } },
    ],
  });
}
const carte = (base) => ((H.dataMain(base) || {}).vrm_reprise_ecrans) || null;
const ecran = (pg) => pg.evaluate(() => (document.querySelector('main.vrm-main') || {}).dataset?.ecran || '');
const attendreEcran = (pg, t, ms = 12000) => H.attendre(async () => (await ecran(pg)) === t, ms);
const capture = async (pg, nom) => { try { await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); } catch (_) {} };
const aller = async (pg, id) => {
  // (16 nov.) L'entrée VISIBLE (sur l'iPhone, la barre du bas ; une entrée cachée — barre latérale,
  // carte hors écran — ne mène nulle part).
  const b = pg.locator(`[data-nav-entree="${id}"]:visible`).first();
  if (await b.count()) { await b.click().catch(() => {}); return attendreEcran(pg, id, 8000); }
  return false;
};
// Le tri d'Annonces À L'ÉCRAN, dans les mots de la vue `annonces-tri` : l'en-tête trié du tableau (ordinateur, `aria-sort`)
// ou la puce de tri (téléphone, `data-ad-tri`) ; rien de trié / la puce par défaut (« Plus récentes ») ⇒ 'oldest', le défaut.
const triAnnonces = (pg) => pg.evaluate(() => {
  const vu = (e) => !!(e && e.getClientRects().length);
  const COL = { 'date:descending': 'recent', 'prix:descending': 'price_desc', 'prix:ascending': 'price_asc', 'favoris:descending': 'favs', 'vues:descending': 'views' };
  const TEL = { recent: 'oldest', prixHaut: 'price_desc', prixBas: 'price_asc', vues: 'views', favoris: 'favs', anciennes: 'date:asc' };
  const tab = [...document.querySelectorAll('[data-eg-vue="tableau"] [data-tt-th]')].filter(vu);
  if (tab.length) { const th = tab.find((x) => x.getAttribute('aria-sort')); if (!th) return 'oldest'; const k = th.getAttribute('data-tt-th') + ':' + th.getAttribute('aria-sort'); return COL[k] || k; }
  const puce = [...document.querySelectorAll('[data-ad-tri]')].find(vu);
  return puce ? (TEL[puce.getAttribute('data-ad-tri')] || puce.getAttribute('data-ad-tri')) : '';
});
const SEL_RECHERCHE = '[data-eg-vue="tableau"] [data-tt-recherche] input, .n-eg-recherche input';
const rechercheAnnonces = (pg) => pg.evaluate((sel) => { const c = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length); return c ? c.value : null; }, SEL_RECHERCHE);
// Le filtre de Ventes (`ventes-filtre`) À L'ÉCRAN : le choix « Statut » de « Toutes » au téléphone (`data-tt-filtre-valeur`).
const filtreVentesTel = (pg) => pg.evaluate(() => { const b = [...document.querySelectorAll('[data-ventes-statut-tel] [data-tt-filtre="statut"]')].find((e) => e.getClientRects().length); return b ? b.getAttribute('data-tt-filtre-valeur') : null; });
const segmentToutes = async (pg) => {
  const b = pg.locator('[data-colis-onglet-choix="toutes"]:visible').first();
  await H.attendre(async () => (await b.count()) > 0, 10000);
  if (await b.count()) await b.click().catch(() => {});
  return H.attendre(async () => (await pg.locator('.vrm-ventes-toutes:visible').count()) > 0, 10000);
};
const attendreFinalisees = (pg, ms = 8000) => H.attendre(async () => (await filtreVentesTel(pg)) === 'finalisees', ms);
const bandeau = (pg) => pg.evaluate(() => (document.querySelector('[data-reprise-retenue]') || {}).dataset?.repriseRetenue || '');

(async () => {
  const srv = await H.serveur(process.env.BANC_PORT || process.env.PORT || 0);
  const nav = await H.lancer();
  const base = fabriquer();
  const errs = [];

  // ── P1 · L'ORDINATEUR POSE ─────────────────────────────────────────────────
  const A = await H.appareil(nav, base, { nom: 'A', vp: { width: 1512, height: 900 } });
  let pA = await A.ouvrir('A'); errs.push(pA.errs);
  await pA.pg.goto(srv.url + '/?tab=ventes', { waitUntil: 'domcontentloaded' });
  dit(await attendreEcran(pA.pg, 'ventes'), 'P1 : l’ordinateur est sur Ventes', await ecran(pA.pg));
  await pA.pg.waitForTimeout(2500);
  // Le site choisi au doigt (le filtre « Site » du tableau) — il est lui aussi retenu pour le compte ; puis « Toutes »
  // et, dans son menu « Statut », « Terminées » (le filtre « Finalisées » d'avant).
  await segmentToutes(pA.pg);
  // (5 déc.) Le site : la barre Plateformes · Comptes au-dessus du tableau (scripts/bancs/_fsc.cjs), plus le menu « Site ».
  const FSC = require('./_fsc.cjs');
  await H.attendre(async () => (await pA.pg.locator('[data-fsc="ventes"] [data-fsc-ouvrir="sites"]:visible').count()) > 0, 10000);
  const vinted = await FSC.choisirSite(pA.pg, false, 'ventes', 'vinted');
  dit(vinted && ((await FSC.lire(pA.pg, 'ventes')) || {}).choix === 'vinted', 'P1 : le choix du site « Vinted » est à l’écran');
  await H.attendre(async () => (await pA.pg.locator('[data-ventes-tableau] [data-tt-ouvre="statut"]:visible').count()) > 0, 10000);
  await pA.pg.locator('[data-ventes-tableau] [data-tt-ouvre="statut"]:visible').first().click().catch(() => {});
  const fin = pA.pg.locator('[data-tt-statut="terminee"]:visible').first();
  await H.attendre(async () => (await fin.count()) > 0, 5000);
  await capture(pA.pg, 'P1-ordinateur-ventes');
  dit((await fin.count()) > 0, 'P1 : le filtre « Finalisées » est à l’écran');
  await fin.click().catch(() => {});
  await pA.pg.keyboard.press('Escape').catch(() => {});
  dit(await aller(pA.pg, 'annonces'), 'P1 : l’ordinateur va sur Annonces (barre)', await ecran(pA.pg));
  await H.attendre(async () => (await pA.pg.locator('[data-eg-vue="tableau"] [data-tt-trier="prix"]:visible').count()) > 0, 10000);
  await pA.pg.locator('[data-eg-vue="tableau"] [data-tt-trier="prix"]:visible').first().click().catch(() => {});
  await pA.pg.waitForTimeout(2500);
  const ecrituresAvant = H.ecrituresMain(base).length;
  const champ = pA.pg.locator(SEL_RECHERCHE).locator('visible=true').first();
  dit((await champ.count()) > 0, 'P1 : le champ de recherche d’Annonces est là');
  await champ.click().catch(() => {});
  await champ.pressSequentially('Air Max 3', { delay: 110 });
  const pendantFrappe = H.ecrituresMain(base).length - ecrituresAvant;
  await H.attendre(() => { const c = carte(base); return !!(c && c.vues && c.vues['annonces-recherche'] && c.vues['annonces-recherche'].valeur === 'Air Max 3'); }, 8000);
  const c1 = carte(base) || {};
  dit(pendantFrappe <= 1, 'P1 : la frappe (9 lettres) n’écrit pas à chaque lettre', `${pendantFrappe} écriture(s) de main pendant la frappe`);
  dit(c1.vues && c1.vues['ventes-filtre'] && c1.vues['ventes-filtre'].valeur === 'finalisees', 'P1 : le filtre de Ventes est en base, pour le compte', JSON.stringify(c1.vues && c1.vues['ventes-filtre']));
  dit(c1.vues && c1.vues['annonces-tri'] && c1.vues['annonces-tri'].valeur === 'price_desc', 'P1 : le tri d’Annonces est en base', JSON.stringify(c1.vues && c1.vues['annonces-tri']));
  dit(c1.vues && c1.vues['annonces-recherche'] && c1.vues['annonces-recherche'].valeur === 'Air Max 3', 'P1 : la recherche est en base');
  dit(c1.sites && c1.sites.filtre_ventes && c1.sites.filtre_ventes.valeur === 'vinted', 'P1 : le site choisi sur Ventes (Vinted) est en base', JSON.stringify(c1.sites));
  dit(c1.ecran && c1.ecran.tab === 'annonces', 'P1 : le dernier écran (Annonces) est en base', JSON.stringify(c1.ecran));
  dit(!JSON.stringify(c1).includes('position'), 'P1 : aucune position de défilement dans la clé du compte');
  await capture(pA.pg, 'P1-ordinateur-annonces');

  // ── P2 · L'IPHONE S'OUVRE ──────────────────────────────────────────────────
  const B = await H.appareil(nav, base, { nom: 'B', vp: { width: 390, height: 844 } });
  const pB = await B.ouvrir('B'); errs.push(pB.errs);
  await pB.pg.goto(srv.url + '/', { waitUntil: 'domcontentloaded' });
  dit(await attendreEcran(pB.pg, 'annonces', 15000), 'P2 : l’iPhone neuf s’ouvre sur Annonces (posé il y a quelques minutes sur l’ordinateur)', await ecran(pB.pg));
  await H.attendre(async () => (await triAnnonces(pB.pg)) === 'price_desc', 8000);
  dit((await triAnnonces(pB.pg)) === 'price_desc', 'P2 : le tri « Prix décroissant » est repris', await triAnnonces(pB.pg));
  dit((await rechercheAnnonces(pB.pg)) === 'Air Max 3', 'P2 : la recherche (quittée il y a < 10 min) est reprise', String(await rechercheAnnonces(pB.pg)));
  await H.attendre(async () => /annonces-tri/.test(await bandeau(pB.pg)), 5000);
  const bd = await bandeau(pB.pg);
  dit(/annonces-tri/.test(bd) && /annonces-recherche/.test(bd), 'P2 : le bandeau DIT le tri et la recherche retenus', bd);
  const eff = pB.pg.locator('[data-effacer-vue="annonces-tri"]');
  const boite = (await eff.count()) ? await eff.first().boundingBox() : null;
  dit(boite && boite.height >= 44 && boite.width >= 44, 'P2 : « Effacer » fait au moins 44 px au doigt', boite ? `${Math.round(boite.width)}×${Math.round(boite.height)}` : 'absent');
  await capture(pB.pg, 'P2-iphone-annonces-repris');

  // ── P3 · « EFFACER » LE TRI ─────────────────────────────────────────────────
  await eff.first().click().catch(() => {});
  await H.attendre(async () => (await triAnnonces(pB.pg)) === 'oldest', 4000);
  dit((await triAnnonces(pB.pg)) === 'oldest', 'P3 : « Effacer » remet le tri par défaut sur l’iPhone', await triAnnonces(pB.pg));
  await H.attendre(() => { const c = carte(base); return !!(c && c.vues && !c.vues['annonces-tri']); }, 8000);
  dit(!((carte(base) || {}).vues || {})['annonces-tri'], 'P3 : le tri effacé est retiré de la base');
  await pA.pg.close(); pA = await A.ouvrir('A2'); errs.push(pA.errs);
  await pA.pg.goto(srv.url + '/?tab=annonces', { waitUntil: 'domcontentloaded' });
  await attendreEcran(pA.pg, 'annonces');
  await H.attendre(async () => (await pA.pg.locator('[data-eg-vue="tableau"] [data-tt-th]').count()) > 0, 10000);
  await pA.pg.waitForTimeout(3500);
  dit((await triAnnonces(pA.pg)) === 'oldest', 'P3 : l’ordinateur rouvert retrouve le tri par défaut (effacé sur l’iPhone)', await triAnnonces(pA.pg));
  await capture(pB.pg, 'P3-iphone-tri-efface');

  // ── P4 · VENTES SUR L'IPHONE ────────────────────────────────────────────────
  dit(await aller(pB.pg, 'ventes'), 'P4 : l’iPhone va sur Ventes (barre du bas)', await ecran(pB.pg));
  await segmentToutes(pB.pg);
  await attendreFinalisees(pB.pg);
  dit((await filtreVentesTel(pB.pg)) === 'finalisees', 'P4 : « Finalisées » (posé sur l’ordinateur) est repris', String(await filtreVentesTel(pB.pg)));
  const fpB = await pB.pg.evaluate(() => { const f = [...document.querySelectorAll('[data-fp="ventes"]')].find((e) => e.getClientRects().length); return f ? f.getAttribute('data-fp-choix') : null; });
  dit(fpB === 'vinted', 'P4 : le site « Vinted » (choisi sur l’ordinateur) est repris', String(fpB));
  dit(/ventes-filtre/.test(await bandeau(pB.pg)), 'P4 : et il est DIT, avec « Effacer »', await bandeau(pB.pg));
  await capture(pB.pg, 'P4-iphone-ventes-repris');

  // ── P5 · UN LIEN PROFOND GAGNE ──────────────────────────────────────────────
  const Cx = await H.appareil(nav, base, { nom: 'C', vp: { width: 390, height: 844 } });
  const pC = await Cx.ouvrir('C'); errs.push(pC.errs);
  await pC.pg.goto(srv.url + '/?tab=achats', { waitUntil: 'domcontentloaded' });
  await pC.pg.waitForTimeout(6000);
  dit((await ecran(pC.pg)) === 'achats', 'P5 : un lien ?tab=achats (notification) ouvre Achats, pas l’écran repris', await ecran(pC.pg));
  await capture(pC.pg, 'P5-lien-profond');

  // ── P6 · LES DURÉES ─────────────────────────────────────────────────────────
  // Plus aucun geste en attente, puis l'horloge : le dernier écran a 13 h, la
  // recherche a été quittée il y a 11 min, le filtre de Ventes a 2 jours.
  await pB.pg.waitForTimeout(3000);
  const m = H.dataMain(base);
  const c6 = JSON.parse(JSON.stringify(m.vrm_reprise_ecrans || {}));
  if (c6.ecran) c6.ecran.at = Date.now() - 13 * 3600e3;
  if (c6.vues && c6.vues['annonces-recherche']) c6.vues['annonces-recherche'].at = Date.now() - 11 * 60000;
  if (c6.vues && c6.vues['ventes-filtre']) c6.vues['ventes-filtre'].at = Date.now() - 2 * 86400000;
  m.vrm_reprise_ecrans = c6;
  const D = await H.appareil(nav, base, { nom: 'D', vp: { width: 390, height: 844 } });
  const pD = await D.ouvrir('D'); errs.push(pD.errs);
  await pD.pg.goto(srv.url + '/', { waitUntil: 'domcontentloaded' });
  await pD.pg.waitForTimeout(7000);
  dit((await ecran(pD.pg)) === 'journee', 'P6 : un dernier écran de 13 h ⇒ Ma journée', await ecran(pD.pg));
  await capture(pD.pg, 'P6-journee');
  // (16 nov.) Par le lien (la barre du bas de Ma journée ne mène pas toujours à Annonces dans ce banc, cf. récit) :
  // un lien `?tab=` fait taire la reprise d'ÉCRAN, pas celle des vues — c'est la recherche qui est jugée ici.
  await pD.pg.goto(srv.url + '/?tab=annonces', { waitUntil: 'domcontentloaded' });
  const surAnnonces = await attendreEcran(pD.pg, 'annonces', 15000);
  await H.attendre(async () => (await rechercheAnnonces(pD.pg)) !== null, 15000);
  dit((await rechercheAnnonces(pD.pg)) === '', 'P6 : une recherche quittée il y a 11 min ne revient pas', JSON.stringify(await rechercheAnnonces(pD.pg)) + ' · écran ' + (await ecran(pD.pg)) + (surAnnonces ? '' : ' (barre : pas arrivé)'));
  await capture(pD.pg, 'P6-annonces');
  await aller(pD.pg, 'ventes');
  await segmentToutes(pD.pg);
  await attendreFinalisees(pD.pg);
  dit((await filtreVentesTel(pD.pg)) === 'finalisees' && /ventes-filtre/.test(await bandeau(pD.pg)), 'P6 : le filtre de Ventes (2 jours) revient, dit à l’écran', String(await filtreVentesTel(pD.pg)) + ' · ' + (await bandeau(pD.pg)));
  await capture(pD.pg, 'P6-ventes-filtre');

  // ── P7 · 11 H PLUS TARD, L'ÉCRAN ROUVRE ─────────────────────────────────────
  await pD.pg.waitForTimeout(3000);
  const m7 = H.dataMain(base);
  const c7 = JSON.parse(JSON.stringify(m7.vrm_reprise_ecrans || {}));
  c7.ecran = { tab: 'ventes', sub: 'vinted', colis: 'toutes', at: Date.now() - 11 * 3600e3 };   // l'écran laissé : Ventes, segment « Toutes »
  m7.vrm_reprise_ecrans = c7;
  const E = await H.appareil(nav, base, { nom: 'E', vp: { width: 390, height: 844 } });
  const pE = await E.ouvrir('E'); errs.push(pE.errs);
  await pE.pg.goto(srv.url + '/', { waitUntil: 'domcontentloaded' });
  dit(await attendreEcran(pE.pg, 'ventes', 15000), 'P7 : un dernier écran laissé il y a 11 h ⇒ il rouvre (Ventes)', await ecran(pE.pg));
  await attendreFinalisees(pE.pg);
  dit((await filtreVentesTel(pE.pg)) === 'finalisees', 'P7 : avec son filtre « Finalisées »', String(await filtreVentesTel(pE.pg)));
  await capture(pE.pg, 'P7-iphone-11h-ventes');

  // ── P8 · LE DÉFILEMENT, PUIS UN LIEN ────────────────────────────────────────
  await pE.pg.waitForTimeout(2500);
  const haut = await pE.pg.evaluate(() => { const m = document.querySelector('main.vrm-main'); return m ? m.scrollHeight - m.clientHeight : 0; });
  const vise = Math.min(700, Math.floor(haut * 0.6));
  dit(vise >= 200, 'P8 : Ventes défile sur l’iPhone', `${haut} px de défilement`);
  await pE.pg.mouse.move(195, 500);
  await pE.pg.evaluate((y) => { const m = document.querySelector('main.vrm-main'); m.scrollTop = y; m.dispatchEvent(new Event('scroll')); }, vise);
  await pE.pg.waitForTimeout(800);
  await pE.pg.reload({ waitUntil: 'domcontentloaded' });
  dit(await attendreEcran(pE.pg, 'ventes', 15000), 'P8 : rechargé ⇒ même écran (Ventes)', await ecran(pE.pg));
  await H.attendre(async () => Math.abs((await pE.pg.evaluate(() => document.querySelector('main.vrm-main')?.scrollTop || 0)) - vise) < 30, 8000);
  const y8 = await pE.pg.evaluate(() => document.querySelector('main.vrm-main')?.scrollTop || 0);
  dit(Math.abs(y8 - vise) < 30, 'P8 : rechargé ⇒ même position de défilement', `${Math.round(y8)} px pour ${vise}`);
  await capture(pE.pg, 'P8-iphone-recharge-position');
  await pE.pg.goto(srv.url + '/?tab=achats', { waitUntil: 'domcontentloaded' });
  await pE.pg.waitForTimeout(5000);
  dit((await ecran(pE.pg)) === 'achats', 'P8 : un lien ?tab=achats reçu ensuite gagne sur la reprise', await ecran(pE.pg));

  // ── P9 · L'ORDINATEUR 1512, 11 H APRÈS ───────────────────────────────────────
  await pE.pg.waitForTimeout(3000);
  const m9 = H.dataMain(base);
  const c9 = JSON.parse(JSON.stringify(m9.vrm_reprise_ecrans || {}));
  c9.ecran = { tab: 'annonces', at: Date.now() - 11 * 3600e3 };
  m9.vrm_reprise_ecrans = c9;
  const F9 = await H.appareil(nav, base, { nom: 'F', vp: { width: 1512, height: 900 } });
  const pF = await F9.ouvrir('F'); errs.push(pF.errs);
  await pF.pg.goto(srv.url + '/', { waitUntil: 'domcontentloaded' });
  dit(await attendreEcran(pF.pg, 'annonces', 15000), 'P9 : l’ordinateur rouvre Annonces laissé il y a 11 h', await ecran(pF.pg));
  await capture(pF.pg, 'P9-ordinateur-11h-annonces');

  const toutes = errs.flat().filter((e) => !/ResizeObserver|Failed to fetch|NetworkError|Load failed/.test(e));
  dit(!toutes.length, 'aucune erreur de page', toutes.slice(0, 3).join(' | '));
  console.log(`\n${ok} OK · ${ko} KO · captures : ${CAPT}`);
  await nav.close(); srv.fermer();
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('KO  le banc a levé : ' + (e && e.stack || e)); process.exit(1); });
