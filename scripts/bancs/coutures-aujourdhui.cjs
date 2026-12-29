// ═════════════════════════════════════════════════════════════════════════════
//  BANC « COUTURES D'AUJOURD'HUI » (29 déc., Julien : « tu regardes absolument toutes les coutures […] comme la vente eBay qui
//  renvoyait sur Vinted »). Une COUTURE : un endroit où Aujourd'hui passe la main à un autre écran, ou un chiffre qui résume une
//  liste. Base INVENTÉE (`_base-quatre-sites-17dec.cjs` + des ventes de cette semaine, aucune donnée réelle), vrai `dist/`
//  (`BANC_DIST`), 390 tactile sombre et 1512 clair. Chaque élément touchable est TOUCHÉ ; on lit l'écran d'arrivée (`data-ecran`
//  de #vrm-contenu), l'espace (`data-vrm-espace`) — jamais un libellé.
//   S  « Ventes de la semaine par site » : la case eBay ouvre Ventes · eBay, la case Vinted Ventes · Vinted ;
//   V  « Dernières ventes » : la vignette de la vente eBay SANS N° ouvre Ventes · eBay (elle ouvrait Ventes · Vinted) ;
//   L  « En ligne » (tous les sites) : jamais une rangée unique qui ouvre Annonces · Vinted pour un total de deux sites ; chaque case
//      de site porte le nombre de SON site (la publication d'Annonces) et ouvre Annonces de SON site ;
//   E  « À envoyer » ouvre Ventes, colis à envoyer, TOUS les sites (le nombre de la rangée = le nombre de la section) ;
//   R  « À retirer » ouvre Achats ;   P  le porte-monnaie ouvre Argent ;   A  « Dépenses · N sans prix › » ouvre la LISTE d’Achats
//      (jamais le panneau « À retirer », que l’ancien chemin `cat_achats` ouvrait) ;
//   I  « Bénéfice » des indicateurs ouvre Ma semaine ou Argent ;   C  « Créer une annonce » ouvre une feuille ;
//   M  Menu (rond grille) : chaque entrée fait quelque chose (un écran qui change, une feuille, un panneau) — aucune entrée morte ;
//      une entrée qui nomme un écran (`data-nav-entree`) n'ouvre jamais Aujourd'hui.
//  BANC_DIST=<dist d'avant> : rouge sur V et L. BANC_CAPTURE=<dossier> : les captures. BANC_MODES=390,1512 pour choisir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); } catch (_) { ({ chromium } = require('playwright')); }
const B = require('./_base-quatre-sites-17dec.cjs');
const DIST = process.env.BANC_DIST ? path.resolve(process.env.BANC_DIST) : path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4794;
const CAP = process.env.BANC_CAPTURE || '';
const SEUL = process.env.BANC_SEUL ? process.env.BANC_SEUL.split(',') : null;
const srv = B.serveur(DIST, PORT);
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const money = (v) => ({ value: v.toFixed(2), currency: 'EUR' });
const ilYa = (h) => new Date(Date.now() - h * 3600e3);
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000e7';   // le vendeur inventé de la base
const TX_EBAY = '27-50009-60009';

function base() {
  const rows = B.lignes('complet');
  // une vente Vinted de cette semaine (compte 111), deux annonces Vinted en ligne
  const sold = rows.find((r) => r.id === 'harvest_111_orders_sold');
  sold.data.payload.my_orders.push({ transaction_id: 81090, id: 81090, item_id: 581090, title: 'Baskets inventées 81090', price: { amount: '53', currency_code: 'EUR' }, status: 'Commande finalisée', date: B.iso(ilYa(2)) });
  rows.push({ id: 'harvest_111_txn_81090', data: { capturedAt: B.iso(new Date()), payload: { transaction: { id: 81090, item_id: 581090, status: 400, status_title: 'Colis livré', status_updated_at: B.iso(ilYa(2)) } } } });
  const li = rows.find((r) => r.id === 'harvest_111_listings');
  li.data.payload.items = [1, 2].map((k) => ({ id: 690000 + k, title: 'Annonce inventée ' + k, price: { amount: String(40 + k), currency_code: 'EUR' }, status: 'active', is_closed: false, is_hidden: false, created_at_ts: B.iso(ilYa(48)) }));
  // une commande eBay de cette semaine, payée, PAS envoyée, sans SKU VRM (donc sans N°)
  const eo = rows.find((r) => r.id === 'ebay_orders');
  eo.data.orders.push({ orderId: TX_EBAY, creationDate: B.iso(ilYa(3)), orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'NOT_STARTED', paymentSummary: { totalDueSeller: money(120) }, totalMarketplaceFee: money(15.6),
    pricingSummary: { priceSubtotal: money(120), total: money(127.9), deliveryCost: money(7.9) }, lineItems: [{ title: 'Paire inventée eBay sans N°', sku: '', legacyItemId: '7799' }] });
  eo.data.total = eo.data.orders.length;
  // un achat Vinted de cette semaine dont le prix n'est pas lu (« 1 sans prix › » dans Achats d'Aujourd'hui)
  const ach = rows.find((r) => r.id === 'harvest_111_orders_purchased');
  if (!process.env.BANC_SANS_ACHAT) ach.data.payload.my_orders.push({ transaction_id: 91001, id: 91001, item_id: 591001, title: 'Achat inventé 91001', price: null, status: 'Commande finalisée', date: B.iso(ilYa(5)) });
  return rows;
}
// La publication d'Annonces (src/vuesFavoris.js) : 2 annonces Vinted + 3 eBay en ligne, lues à l'instant (inventées).
const PUB_ANNONCES = (at) => ({ owner: UID, at, nAnnonces: 5, manque: false, manqueSites: [], vues: { total: 0, n: 5, gagnes: null, nGagnes: 0 }, favoris: { total: 0, n: 5, gagnes: null, nGagnes: 0 },
  parSite: { vinted: { n: 2 }, ebay: { n: 3 } } });

const etat = async (pg) => (await pg.evaluate(() => ({ ecran: (document.querySelector('#vrm-contenu') || { dataset: {} }).dataset.ecran || null, espace: document.documentElement.getAttribute('data-vrm-espace') || null,
  dialog: [...document.querySelectorAll('[role="dialog"], [data-n-feuille], .n-feuille')].filter((e) => e.getClientRects().length).length,
  colis: (document.querySelector('#colis-a-expedier') ? '1' : ''), url: location.search }))) || { ecran: 'pas-su' };
const MODES = B.MODES.filter((m) => (m.nom === '390 sombre' || m.nom === '1512 clair') && (!process.env.BANC_MODES || process.env.BANC_MODES.split(',').some((x) => m.nom.startsWith(x))));

// Une page tenue (machine chargée, écran qui ne rend plus la main) ne bloque jamais le banc : chaque lecture a 25 s, puis « pas su ».
const borne = (pr, ms, repli) => Promise.race([pr, new Promise((r) => setTimeout(() => r(repli), ms))]);
async function ouvrir(b, T) {
  const p = await B.page(b, T, base(), { main: { ...B.MAIN0 } });
  { const ev = p.pg.evaluate.bind(p.pg); p.pg.evaluate = (f, a) => borne(ev(f, a).catch(() => null), 25000, null); }
  p.pg.on('crash', () => { p.crash = true; });
  { const wt = p.pg.waitForTimeout.bind(p.pg); p.pg.waitForTimeout = (ms) => wt(ms).catch(() => {}); }
  await p.pg.addInitScript(([pub]) => { try {
    localStorage.setItem('vrm_ordre_sites_cache', JSON.stringify({ ordre: ['vinted', 'ebay', 'leboncoin', 'vestiaire'], source: 'ventes', at: 1 }));
    localStorage.setItem('vrm_vues_favoris', JSON.stringify({ ...pub, at: Date.now() }));
  } catch (_) {} }, [PUB_ANNONCES(0)]);
  // comme `B.demarrer` (Ventes d'abord, puis l'onglet), avec des délais tenus pour une machine chargée.
  for (let k = 0; k < 3; k++) { try { await p.pg.goto(`http://localhost:${PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded', timeout: 90000 }); break; } catch (_) { /* nouvel essai */ } }
  await p.pg.waitForSelector('.vrm-main, main', { timeout: 90000 }).catch(() => {});
  await p.pg.waitForFunction(() => { const d = document.getElementById('vrm-demarrage'); return !d || d.hasAttribute('data-sortie') || getComputedStyle(d).opacity === '0'; }, null, { timeout: 90000 }).catch(() => {});
  await p.pg.waitForTimeout(5000);
  await p.pg.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=journee' })); } catch (_) {} });
  await p.pg.waitForTimeout(3000);
  await p.pg.waitForSelector('[data-v4-journee]', { timeout: 30000 }).catch(() => {});
  // les rangées du bas (À envoyer, En ligne…) se posent quand les lectures des colis sont faites (`pret`) : on les attend.
  await p.pg.waitForSelector('[data-v4-infos]', { timeout: 45000 }).catch(() => {});
  await p.pg.waitForTimeout(3000);
  return p;
}
async function toucher(pg, sel) {
  const loc = pg.locator(sel).first();
  if (!(await loc.count().catch(() => 0))) return false;
  await loc.scrollIntoViewIfNeeded({ timeout: 3000 }).catch(() => {});
  await loc.click({ timeout: 4000 }).catch(() => pg.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); }, sel));
  await pg.waitForTimeout(2500);
  return true;
}
const cap = async (pg, nom) => { if (CAP) await pg.screenshot({ path: path.join(CAP, nom + '.png'), timeout: 20000 }).catch(() => {}); };
const fait = (x) => !SEUL || SEUL.includes(x);

(async () => {
  let b;
  try {
    if (CAP) fs.mkdirSync(CAP, { recursive: true });
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const T of MODES) {
      const m = T.nom.replace(/ /g, '-');
      console.log('— ' + T.nom);
      let p = await ouvrir(b, T); let pg = p.pg;
      // Revenir sur Aujourd'hui ; un onglet tombé (mémoire de la machine) est rouvert, jamais compté comme un défaut de l'app.
      const retour = async () => {
        if (!p.crash) { try { await pg.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=journee' })); } catch (_) {} });
          await pg.waitForSelector('[data-v4-infos]', { timeout: 20000 }); await pg.waitForTimeout(1500); if (!p.crash) return; } catch (_) { /* rouvert plus bas */ } }
        console.log('     (onglet rouvert)'); await p.ctx.close().catch(() => {}); p = await ouvrir(b, T); pg = p.pg;
      };
      await cap(pg, 'aujourdhui-' + m);
      for (const [k, sel] of [['milieu', '[data-v2-bloc="ventes"]'], ['bas', '[data-v4-infos]']]) {
        await pg.evaluate((x) => { const e = document.querySelector(x); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await pg.waitForTimeout(600); await cap(pg, 'aujourdhui-' + k + '-' + m);
      }
      const e0 = await etat(pg);
      dit(e0.ecran === 'journee' || e0.ecran === 'aujourdhui', 'départ sur Aujourd’hui', JSON.stringify(e0));

      if (fait('S')) for (const site of ['ebay', 'vinted']) {
        const sel = `[data-v4-sites] [data-v4-site="${site}"]`;
        if (!(await toucher(pg, sel))) { dit(false, `S la case « ${site} » de Ventes par site existe`); continue; }
        const e = await etat(pg);
        dit(e.ecran === 'ventes' && e.espace === site, `S la case ${site} ouvre Ventes · ${site}`, JSON.stringify(e));
        await retour();
      }

      if (fait('V')) {
        const sel = `[data-v2-vente][data-n-vente-tx="${TX_EBAY}"]`;
        const n = await pg.locator(sel).count();
        dit(n > 0, 'V la vente eBay sans N° est dans « Dernières ventes »', 'n = ' + n);
        if (n) {
          await toucher(pg, sel);
          const e = await etat(pg);
          await cap(pg, 'V-apres-' + m);
          dit(e.ecran === 'ventes' && e.espace === 'ebay', 'V sa vignette ouvre Ventes · eBay (jamais Ventes · Vinted)', JSON.stringify(e));
          await retour();
        }
      }

      if (fait('L')) {
        await pg.evaluate(() => { const e = document.querySelector('[data-v4-infos]'); if (e) e.scrollIntoView({ block: 'center' }); });
        await pg.waitForTimeout(500);
        const L = await pg.evaluate(() => { const r = document.querySelector('[data-v4-info="enligne"]'); const s = document.querySelector('[data-v4-enligne-sites]');
          return { ligne: r ? { n: r.getAttribute('data-v4-info-n'), bouton: r.tagName === 'BUTTON' } : null, sites: s ? s.getAttribute('data-v4-enligne-sites') : null }; });
        await cap(pg, 'L-' + m);
        // deux sites en ligne (2 Vinted + 3 eBay) : une rangée unique « En ligne » touchable mènerait à UN site pour un total de deux.
        dit(!(L.ligne && L.ligne.bouton), 'L aucune rangée « En ligne » unique qui ouvre Annonces d’un seul site pour un total de deux sites', JSON.stringify(L));
        const nS = (s) => { const x = new RegExp('(?:^|,)' + s + ':(\\d*)').exec(L.sites || ''); return x ? x[1] : null; };
        dit(nS('vinted') === '2' && nS('ebay') === '3', 'L chaque case porte le nombre de SON site (Vinted 2, eBay 3 : la publication d’Annonces)', String(L.sites));
        for (const site of ['ebay', 'vinted']) {
          if (!L.sites) break;
          await toucher(pg, `[data-v4-enligne-sites] [data-v4-site="${site}"]`);
          const e = await etat(pg);
          dit(e.ecran === 'annonces' && e.espace === site, `L la case ${site} ouvre Annonces · ${site}`, JSON.stringify(e));
          await retour();
        }
      }

      if (fait('E')) {
        const n = await pg.evaluate(() => { const r = document.querySelector('[data-v4-info="expedier"]'); return r ? r.getAttribute('data-v4-info-n') : null; });
        const geste = await pg.evaluate(() => { const g = document.querySelector('[data-v2-geste-jour]'); return g ? g.getAttribute('data-v2-geste-jour') + ':' + (g.getAttribute('data-v2-ebay-expedier') || g.getAttribute('data-v2-principal') || '') : null; });
        console.log('     (à envoyer = ' + n + ', geste du jour = ' + geste + ')');
        const sel = n != null ? '[data-v4-info="expedier"]' : '[data-v2-geste-jour="ebay-expedier"]';
        if (await toucher(pg, sel)) {
          await pg.waitForTimeout(1500);
          const e = await etat(pg);
          const sec = await pg.evaluate(() => { const s = document.querySelector('[data-fp="ventes"]'); return s ? s.getAttribute('data-fp-choix') : null; });
          await cap(pg, 'E-apres-' + m);
          dit(e.ecran === 'ventes' && e.colis === '1', 'E « À envoyer » ouvre Ventes sur ses colis à envoyer', JSON.stringify({ ...e, filtre: sec }));
          dit(e.espace !== 'vinted' || sec === 'toutes' || sec == null, 'E …de TOUS les sites (la commande eBay comptée y est), jamais Ventes · Vinted seul', JSON.stringify({ espace: e.espace, filtre: sec }));
          await retour();
        } else dit(false, 'E une rangée « À envoyer » ou le geste eBay existe');
      }

      for (const [k, sel, attendus, nom] of [
        ['R', '[data-v4-info="retirer"]', ['achats'], 'R « À retirer » ouvre Achats'],
        ['P', '[data-pm-case="attente"]', ['compta', 'argent', 'dashboard'], 'P le porte-monnaie ouvre Argent'],
        ['A', 'button[data-aj-cle="depense"]', ['achats', '*feuille'], 'A la case Dépenses ouvre Achats ou son détail'],
        ['I', 'button[data-v4-ind-cle="benefice"]', ['semaine', 'compta', 'dashboard'], 'I « Bénéfice » ouvre Ma semaine ou Argent'],
        ['C', '[data-na-creer="aujourdhui"]', ['*feuille'], 'C « Créer une annonce » ouvre une feuille'],
      ]) {
        if (!fait(k)) continue;
        if (!(await pg.locator(sel).count())) { console.log('     (' + k + ' absent ici : ' + sel + ')'); continue; }
        const d0 = (await etat(pg)).dialog;
        await pg.evaluate(() => { window.__retirer = 0; window.addEventListener('vrm:retirer-ouvrir', () => { window.__retirer++; }); });
        const sous = k === 'A' ? await pg.evaluate((x) => { const e = document.querySelector(x); return e ? e.innerText.replace(/\s+/g, ' ') : ''; }, sel) : '';
        await toucher(pg, sel);
        const e = await etat(pg);
        dit(attendus.includes(e.ecran) || (attendus.includes('*feuille') && e.dialog > d0), nom, JSON.stringify(e));
        // « N sans prix › » (Dépenses) ouvre la LISTE d'Achats, jamais le panneau « À retirer » (l'ancien chemin `cat_achats`).
        if (k === 'A') { const r = await pg.evaluate(() => window.__retirer || 0); dit(e.ecran !== 'achats' || r === 0, 'A …la liste d’Achats, jamais le panneau « À retirer »', JSON.stringify({ case: sous, retirerOuvert: r })); }
        await pg.keyboard.press('Escape').catch(() => {});
        await retour();
      }
      await p.ctx.close();

      // M · le Menu : chaque entrée, depuis un Menu frais.
      if (fait('M')) {
        const q = await ouvrir(b, T); const pm = q.pg;
        const aller = async () => { await pm.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=menu' })); } catch (_) {} }); await pm.waitForSelector('[data-n-menu]', { timeout: 15000 }).catch(() => {}); await pm.waitForTimeout(1200); };
        await aller();
        await cap(pm, 'M-menu-' + m);
        const entrees = await pm.evaluate(() => [...document.querySelectorAll('[data-n-menu] [data-n-plus-entree]')].filter((e) => e.getClientRects().length && !e.querySelector('input,[role=switch]') && e.getAttribute('aria-disabled') !== 'true')
          .map((e) => ({ id: e.getAttribute('data-n-plus-entree'), nav: e.getAttribute('data-nav-entree') })).filter((x, i, t) => t.findIndex((y) => y.id === x.id) === i));
        console.log('     entrées du Menu : ' + entrees.map((x) => x.id).join(', '));
        dit(entrees.length >= 6, 'M le Menu montre ses entrées', String(entrees.length));
        for (const x of entrees) {
          if (x.id === 'montants' || x.id === 'stream' || x.id === 'presentation') continue;   // interrupteurs (aucun écran)
          await aller();
          const avant = await etat(pm);
          const evts = await pm.evaluate(() => { window.__evts = []; for (const n of ['vrm:panneau', 'vrm:panneau-ouvrir', 'vrm:recherche-ouvrir', 'vrm:centre-notifs', 'vrm:nouveau', 'vrm:ouvrir-studio', 'vrm:publications', 'vrm:scanner']) window.addEventListener(n, () => window.__evts.push(n), { once: true }); return 0; });
          void evts;
          await toucher(pm, `[data-n-menu] [data-n-plus-entree="${x.id}"]`);
          const apres = await etat(pm);
          const ev = await pm.evaluate(() => window.__evts || []);
          const change = apres.ecran !== avant.ecran || apres.dialog > avant.dialog || ev.length > 0 || apres.url !== avant.url;
          dit(change, `M « ${x.id} » fait quelque chose`, JSON.stringify({ avant: avant.ecran, apres: apres.ecran, feuille: apres.dialog, ev }));
          if (x.nav && x.nav !== 'journee') dit(apres.ecran !== 'journee', `M « ${x.id} » (écran ${x.nav}) n’ouvre pas Aujourd’hui`, apres.ecran);
          // « Automatismes » sans extension ICI : l'écran des automatisations de l'app (le panneau aurait été refusé, rien ouvert).
          if (x.id === 'automatisations-ext') dit(apres.ecran === 'automatisations', 'M « Automatismes » sans extension ici ouvre l’écran des automatisations', apres.ecran);
          if (CAP && !change) await cap(pm, 'M-mort-' + x.id + '-' + m);
          await pm.keyboard.press('Escape').catch(() => {});
        }
        await q.ctx.close();
      }
    }
  } finally { if (b) await b.close().catch(() => {}); srv.close(); }
  console.log(`\ncoutures-aujourdhui : ${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
