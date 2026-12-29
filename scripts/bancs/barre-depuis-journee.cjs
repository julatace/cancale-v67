// ════════════════════════════════════════════════════════════════════════════
//  BANC — DEPUIS MA JOURNÉE, CHAQUE ONGLET DE LA BARRE DU BAS MÈNE À SON ÉCRAN (16 nov.)
//
//  Signalé par le banc `reprise-ecrans` (branche claude/reprendre-ou-jetais) : sur l'iPhone,
//  « toucher Annonces dans la barre du bas depuis Ma journée ne mène pas à Annonces ».
//  Mesuré le 16 nov. (lot onglet-annonces-iphone) : l'onglet « Annonces » de la barre porte
//  l'identifiant `paires` (choix n° 61 du 14 nov. ; Julien le 15 nov. : « ne mets pas paires,
//  tu mets annonces » — le TEXTE seul a changé). Le banc cherchait `[data-nav-entree="annonces"]`
//  visible : il n'y en a aucun sur Ma journée au téléphone ⇒ aucun toucher, « pas arrivé ».
//  L'app, elle, y mène. Ce banc tient la promesse au doigt, pour TOUS les onglets :
//
//  ⚠️⚠️ (23 déc., Julien : « comme sur Boursorama […] quand on clique dessus, on a annonces, achats, ventes […] remplacé par les
//  onglets » ; « pour revenir […] une petite flèche en haut à gauche » — CLAUDE.md §3 « Onglets de site ») La barre a DEUX niveaux :
//   J1  niveau 1 = Aujourd'hui · Vinted · Stock · Argent (Vinted seul site prouvé ici), chacun visible ;
//       toucher « Vinted » REMPLACE la barre par la sienne : Annonces · Ventes · Achats · Messages · Favoris ;
//   J5  « ‹ » puis « Vinted » dans la foulée (moins de 350 ms) ⇒ on reste dans Vinted ;
//   J2  ouverture sans rien de repris ⇒ Ma journée ; puis, au DOIGT (touchscreen.tap au centre
//       de l'onglet, jamais un clic de souris), depuis Ma journée : Stock et Argent ⇒ LEUR écran ; Vinted puis chacun de ses
//       onglets ⇒ SON écran, lui seul allumé ; retour à Ma journée par l'onglet (niveau 1) ou par « ‹ » (depuis Vinted), la
//       barre du niveau 1 revenue ;
//   J3  le cas du signalement : un dernier écran laissé il y a 13 h (`vrm_reprise_ecrans`, plus
//       de 12 h ⇒ Ma journée) et une recherche d'Annonces de 11 min ⇒ Ma journée, puis les
//       mêmes allers-retours ⇒ chaque écran ;
//   J4  le centre de chaque onglet est bien SOUS le doigt (aucune couche par-dessus) ;
//   J5  aucune erreur de page.
//
//  390 × 844 tactile (isMobile, hasTouch), `NAVIGATEUR=webkit` : le moteur de Safari (CI).
//  Données INVENTÉES (le dépôt est public). Juge `main[data-ecran]`, `aria-current`, des boîtes.
//  Lancer : npm run build && node scripts/bancs/barre-depuis-journee.cjs   (BANC_CAPTURES=<dossier>)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
require('./_meta.cjs');
const H = require('./_base-ecritures.cjs');
const { lancer } = require('./_navigateur.cjs');
const fs = require('node:fs'), path = require('node:path');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const CAPT = process.env.BANC_CAPTURES || path.join(require('node:os').tmpdir(), 'vrm-bancs', 'barre-depuis-journee');
fs.mkdirSync(CAPT, { recursive: true });
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };

const UID = '3150004444';
const frais = (ms) => new Date(Date.now() - ms).toISOString();
const IDS = ['7300000001', '7300000002', '7300000003'];
function fabriquer(reprise) {
  const items = IDS.map((id, i) => ({ id: Number(id), title: `Air Max ${i + 1} taille 4${i}`, brand_title: 'Nike', price: { amount: String(50 + i) + '.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: frais((i + 3) * 86400e3), photos: [] }));
  const main = { vrm_prenom: '', vrm_bienvenue_vue: { at: 'banc' }, vrm_visite_vue: { at: 'banc' }, vrm_configuration_depart: { etat: 'fait', at: frais(86400e3) } };
  if (reprise) main.vrm_reprise_ecrans = reprise;
  const vente = (k) => ({ transaction_id: 9300 + k, title: `Air Max vendue ${k}`, price: { amount: String(60 + k), currency_code: 'EUR' }, status: 'Commande finalisée', date: frais((k + 1) * 86400e3) });
  return H.creerBase({
    accounts: [{ id: 1, vinted_user_id: UID, login: 'vendeur_barre', domain: 'www.vinted.fr', updated_at: frais(3600e3), created_at: frais(60 * 86400e3) }],
    lignes: [
      { id: 'main', data: main },
      { id: `harvest_${UID}_listings`, data: { capturedAt: frais(60e3), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } },
      { id: `harvest_${UID}_profile`, data: { capturedAt: frais(60e3), payload: { user: { id: Number(UID), login: 'vendeur_barre' } } } },
      { id: `harvest_${UID}_orders_sold`, data: { capturedAt: frais(60e3), nItems: 3, payload: { my_orders: [vente(1), vente(2), vente(3)] } } },
      { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: frais(60e3), nItems: 1, payload: { my_orders: [{ transaction_id: 9400, title: 'Asics achetée', price: { amount: '40', currency_code: 'EUR' }, status: 'Commande finalisée', date: frais(5 * 86400e3) }] } } },
    ],
  });
}
// L'onglet de la barre ⇒ l'écran attendu. Ses onglets sont `[data-n-onglets] > .n-onglet` (l'identifiant : `data-nav-entree`).
const BARRE = ['journee', 'vinted', 'garage', 'compta'];
const N1 = [['garage', 'garage'], ['compta', 'compta']];
const VINTED = ['annonces', 'ventes', 'achats', 'messages', 'favoris'];
// « Favoris » ouvre Messages sur sa zone Favoris et offres (src/navigation/espaces.js `ongletDeLEcran`).
const ECRANS_VINTED = [['annonces', 'annonces'], ['ventes', 'ventes'], ['achats', 'achats'], ['messages', 'messages'], ['favoris', 'messages']];
const barreIds = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-n-onglets] > .n-onglet')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.getAttribute('data-nav-entree')));
const barreEst = (pg, l, ms = 10000) => H.attendre(async () => JSON.stringify(await barreIds(pg)) === JSON.stringify(l), ms, 150);
const ecran = (pg) => pg.evaluate(() => (document.querySelector('main.vrm-main') || {}).dataset?.ecran || '');
const allumes = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-n-onglets] > .n-onglet[aria-current="page"]')].map((b) => b.getAttribute('data-nav-entree')));
const capture = async (pg, nom) => { try { await pg.screenshot({ path: path.join(CAPT, nom + '.png') }); } catch (_) {} };
// Le centre de l'onglet, et ce qui est SOUS ce point (J4).
const boite = (pg, id) => pg.evaluate((id) => {
  const b = document.querySelector(`[data-n-onglets] > .n-onglet[data-nav-entree="${id}"]`);
  if (!b) return null;
  const r = b.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const x = r.left + r.width / 2, y = r.top + r.height / 2;
  const dessus = document.elementFromPoint(x, y);
  return { x, y, w: r.width, h: r.height, sous: !!(dessus && b.contains(dessus)), dessus: dessus ? dessus.tagName + '.' + String(dessus.className && dessus.className.baseVal != null ? dessus.className.baseVal : dessus.className || '').slice(0, 40) : '' };
}, id);
async function toucherOnglet(pg, id) {
  let bx = null;
  for (let k = 0; k < 20 && !(bx = await boite(pg, id)); k++) await pg.waitForTimeout(250);
  if (!bx) return { bx: null };
  await pg.touchscreen.tap(bx.x, bx.y);
  return { bx };
}
async function arrive(pg, voulu, ms = 10000) { return H.attendre(async () => (await ecran(pg)) === voulu, ms, 150); }

const libelle = (pg, id) => pg.evaluate((id) => { const b = document.querySelector(`[data-n-onglets] > .n-onglet[data-nav-entree="${id}"] .n-onglet-libelle`); return b ? b.textContent.trim() : ''; }, id);
// « ‹ » en haut à gauche de l'espace d'un site : au doigt, comme un onglet.
async function toucherRetour(pg) {
  const r = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-esp-retour]')].find((e) => e.getClientRects().length); if (!b) return null; const q = b.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2; const d = document.elementFromPoint(x, y); return { x, y, w: q.width, h: q.height, sous: !!(d && b.contains(d)) }; });
  if (r) await pg.touchscreen.tap(r.x, r.y);
  return r;
}
async function parcours(pg, qui) {
  // J1 · la barre du niveau 1
  dit(await barreEst(pg, BARRE), `J1 ${qui} : la barre = Aujourd'hui · Vinted · Stock · Argent, visibles`, JSON.stringify(await barreIds(pg)));
  dit((await libelle(pg, 'vinted')) === 'Vinted', `J1 ${qui} : l'onglet du site s'appelle « Vinted »`, await libelle(pg, 'vinted'));
  const depuisJournee = async () => { if ((await ecran(pg)) !== 'journee') { if ((await barreIds(pg)).includes('journee')) await toucherOnglet(pg, 'journee'); else await toucherRetour(pg); await arrive(pg, 'journee'); } return ecran(pg); };
  const juger = async (depart, id, voulu, bx) => {
    // « Favoris » et « Messages » partagent l'écran : c'est l'onglet allumé qui les distingue.
    const juste = await H.attendre(async () => (await ecran(pg)) === voulu && JSON.stringify(await allumes(pg)) === JSON.stringify([id]), 10000, 150);
    await pg.waitForTimeout(300);
    const e = await ecran(pg), on = await allumes(pg);
    await capture(pg, `${qui}-${id}`);
    dit(depart === 'journee' && juste && e === voulu, `J2 ${qui} : Ma journée ⇒ toucher « ${id} » ⇒ ${voulu}`, `départ ${depart} · arrivé ${e}`);
    dit(on.length === 1 && on[0] === id, `J2 ${qui} : « ${id} » seul allumé`, JSON.stringify(on));
    dit(!!(bx && bx.sous && bx.w >= 44 && bx.h >= 44), `J4 ${qui} : le centre de « ${id} » est sous le doigt (≥ 44 px)`, JSON.stringify(bx));
  };
  for (const [id, voulu] of N1) {
    const depart = await depuisJournee();
    const { bx } = await toucherOnglet(pg, id);
    await juger(depart, id, voulu, bx);
    await toucherOnglet(pg, 'journee');
    dit(await arrive(pg, 'journee'), `J2 ${qui} : « Aujourd'hui » ⇒ Ma journée (depuis ${voulu})`, await ecran(pg));
  }
  for (const [id, voulu] of ECRANS_VINTED) {
    const depart = await depuisJournee();
    const { bx: bv } = await toucherOnglet(pg, 'vinted');
    const remplacee = await barreEst(pg, VINTED);
    dit(remplacee && !!(bv && bv.sous && bv.h >= 44 && bv.w >= 44), `J1 ${qui} : toucher « Vinted » remplace la barre (${VINTED.join(' · ')})`, JSON.stringify({ barre: await barreIds(pg), bv }));
    if (id === 'annonces') dit((await ecran(pg)) === 'annonces' && (await libelle(pg, 'annonces')) === 'Annonces', `J1 ${qui} : la première fois, Vinted s'ouvre sur « Annonces »`, `${await ecran(pg)} · ${await libelle(pg, 'annonces')}`);
    const { bx } = await toucherOnglet(pg, id);
    await juger(depart, id, voulu, bx);
    const r = await toucherRetour(pg);
    const retour = await arrive(pg, 'journee') && await barreEst(pg, BARRE);
    dit(retour && !!(r && r.sous && r.w >= 44 && r.h >= 44), `J2 ${qui} : « ‹ » (≥ 44 px, sous le doigt) ⇒ Ma journée et la barre du niveau 1 (depuis ${id})`, JSON.stringify({ e: await ecran(pg), barre: await barreIds(pg), r }));
  }
  // J5 · (27 déc.) « ‹ » puis « Vinted » aussitôt : le dernier toucher gagne (le secours du retour, 350 ms après, ramenait à Aujourd'hui).
  await depuisJournee(); await toucherOnglet(pg, 'vinted'); await barreEst(pg, VINTED); await pg.waitForTimeout(600);
  await toucherRetour(pg);
  await pg.waitForFunction(() => { const v = document.querySelector('[data-n-onglets] > .n-onglet[data-nav-entree="vinted"]'); if (!v || !v.getClientRects().length) return false; return true; }, null, { polling: 'raf', timeout: 5000 }).catch(() => {});
  await toucherOnglet(pg, 'vinted');
  await pg.waitForTimeout(1200);
  dit(JSON.stringify(await barreIds(pg)) === JSON.stringify(VINTED), `J5 ${qui} : « ‹ » puis « Vinted » aussitôt ⇒ la barre de Vinted reste`, JSON.stringify(await barreIds(pg)));
  await toucherRetour(pg); await arrive(pg, 'journee');
}

(async () => {
  const srv = await H.serveur(process.env.BANC_PORT || process.env.PORT || 0);
  const nav = await lancer(PW, { executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const errs = [];
  try {
    // ── J2 · appareil neuf, rien de repris ─────────────────────────────────────
    {
      const A = await H.appareil(nav, fabriquer(null), { nom: 'neuf', vp: { width: 390, height: 844 } });
      const { pg, errs: e } = await A.ouvrir('neuf'); errs.push(e);
      await pg.goto(srv.url + '/', { waitUntil: 'domcontentloaded' });
      dit(await arrive(pg, 'journee', 20000), 'J2 neuf : rien de repris ⇒ Ma journée', await ecran(pg));
      await pg.waitForTimeout(2500);
      await capture(pg, 'neuf-journee');
      await parcours(pg, 'neuf');
      await A.fermer();
    }
    // ── J3 · le cas signalé : un dernier écran de 13 h, une recherche de 11 min ──
    {
      const reprise = { ecran: { tab: 'annonces', at: Date.now() - 13 * 3600e3 }, vues: { 'annonces-recherche': { valeur: 'Air Max 2', at: Date.now() - 11 * 60e3 } } };
      const B = await H.appareil(nav, fabriquer(reprise), { nom: 'reprise', vp: { width: 390, height: 844 } });
      const { pg, errs: e } = await B.ouvrir('reprise'); errs.push(e);
      await pg.goto(srv.url + '/', { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(6000);
      dit((await ecran(pg)) === 'journee', 'J3 reprise : un dernier écran de 13 h ⇒ Ma journée', await ecran(pg));
      await capture(pg, 'reprise-journee');
      await parcours(pg, 'reprise');
      await B.fermer();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e).slice(0, 400)); }
  const toutes = errs.flat().filter((x) => !/ResizeObserver|Failed to fetch|NetworkError|Load failed/.test(x));
  dit(!toutes.length, 'J5 : aucune erreur de page', toutes.slice(0, 3).join(' | '));
  console.log(`\n${ok} OK · ${ko} KO · captures : ${CAPT}`);
  await nav.close(); srv.fermer();
  process.exit(ko ? 1 : 0);
})();
