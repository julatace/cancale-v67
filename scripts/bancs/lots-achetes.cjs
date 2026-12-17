require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  SUIVI DES LOTS ACHETÉS (17 déc. 2026, lot lots-achetes) — « 210 € récupérés sur 300 € »
//  Base INVENTÉE (design-passe, vraie forme des N° : `vinted_annonce_numeros` avec `numero`) + posés ici :
//    · l'achat « Lot 3 paires Nike » (TX_LOT) et TROIS fiches reliées à lui par `buyFromId` (SON lien) :
//        – la fiche d'une annonce VENDUE (vente finalisée du compte), – une annonce EN LIGNE, – une fiche pas en ligne ;
//    · 50 fiches au MÊME titre que ces articles, reliées à rien : aucune ne doit entrer dans le lot (jamais par ressemblance) ;
//    · l'achat « Nike Dunk Low panda 42 », simple (un article, rien de déclaré) : aucune pastille.
//  Récit : docs/passation/2026-12-17-lots-achetes.md. 390 × 844 tactile (clair ET sombre) et 1512 × 950 ; `BANC_DESIGN_V2=defaut`.
//    P  la rangée du lot porte la pastille « … sur … » (data-achat-lot-suivi), l'achat simple n'en a pas ;
//    F  la feuille (un toucher) : exactement 3 articles (les 50 identiques écartés), 1 vendu · 1 en stock · 1 pas en ligne,
//       le prix du lot = la commande (300 €), le récupéré = le montant reçu de la vente (data-*), jamais un prix par article ;
//    A  « Ajouter » : la liste des articles numérotés sans achat ; un toucher relie l'article (buyFromId) SANS prix, déclare le lot ;
//    G  44 px au doigt, aucun débordement, aucune erreur de page.
//  `SHOTS=dossier` garde les captures (deviceScaleFactor 2).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-lots-achetes');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = process.env.SHOTS ? 2 : 1;
const VUES = String(process.env.VUES || '390:clair,390:sombre,1512:clair').split(',').map((x) => x.trim()).filter(Boolean);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const svg = (h) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="hsl(${h},40%,80%)"/></svg>`);

const TX_LOT = '77000000011', TX_SIMPLE = '77000000013';
const TITRE = 'Nike Air Max 90 blanc taille 42';
let ATTENDU = null;
function baseLots() {
  const b = base({ comptes: 3, formeReelle: true, ventesNumerotees: true });
  const r = b.rows.find((x) => /_orders_purchased$/.test(x.id));
  const uid = r.id.replace(/^harvest_/, '').replace(/_orders_purchased$/, '');
  const now = Date.now(), d = (h) => new Date(now - h * 3600e3).toISOString();
  r.data.payload.my_orders.unshift(
    { transaction_id: Number(TX_LOT), conversation_id: Number(TX_LOT), title: 'Lot 3 paires Nike', price: { amount: '300.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: d(240), photo: { url: svg(200) } },
    { transaction_id: Number(TX_SIMPLE), conversation_id: Number(TX_SIMPLE), title: 'Nike Dunk Low panda 42', price: { amount: '45.5', currency_code: 'EUR' }, status: 'Commande finalisée', date: d(250), photo: { url: svg(40) } });
  r.data.nItems = r.data.payload.my_orders.length;
  const m = b.main[0].data, fiches = m.vinted_annonce_numeros;
  // 1. une annonce VENDUE (vente finalisée de CE compte) : sa fiche est reliée au lot.
  const sold = b.rows.find((x) => x.id === `harvest_${uid}_orders_sold`).data.payload.my_orders;
  const vendue = sold.find((o) => o.status === 'Commande finalisée' && fiches[o.item_id]);
  fiches[vendue.item_id] = { ...fiches[vendue.item_id], buyFromId: TX_LOT, buyFrom: { title: 'Lot 3 paires Nike', lot: true } };
  // 2. une annonce EN LIGNE de ce compte.
  const lst = b.rows.find((x) => x.id === `harvest_${uid}_listings`).data.payload.items;
  const enLigne = lst.find((it) => !it.is_closed && !it.is_hidden && !it.is_draft && !fiches[it.id]) || lst.find((it) => !it.is_closed);
  fiches[enLigne.id] = { numero: '9101', numberedAt: d(100), title: TITRE, size: '42', photo: svg(20), accountId: uid, buyFromId: TX_LOT, buyFrom: { title: 'Lot 3 paires Nike', lot: true } };
  // 3. une fiche numérotée, pas en ligne.
  fiches['6990000001'] = { numero: '9102', numberedAt: d(90), title: TITRE, size: '42', photo: svg(30), accountId: uid, buyFromId: TX_LOT, buyFrom: { title: 'Lot 3 paires Nike', lot: true } };
  // 50 fiches IDENTIQUES (titre, taille, photo), reliées à rien.
  for (let i = 0; i < 50; i++) fiches[String(6990001000 + i)] = { numero: String(9200 + i), numberedAt: d(80), title: TITRE, size: '42', photo: svg(30), accountId: uid };
  m.vinted_used_numeros = [...(m.vinted_used_numeros || []), 9101, 9102, ...Array.from({ length: 50 }, (_, i) => 9200 + i)];
  b.garderEcritures = true;
  ATTENDU = { vendue: String(vendue.item_id), venteTx: String(vendue.transaction_id), prixVente: Math.round(parseFloat(vendue.price.amount) * 100), enLigne: String(enLigne.id) };
  return b;
}

const mesure = () => {
  const f = document.querySelector('[data-lot-suivi]'); if (!f) return null;
  const a = (k) => f.getAttribute(k);
  const arts = [...f.querySelectorAll('[data-lot-article]')].map((e) => ({ cle: e.getAttribute('data-lot-article'), etat: e.getAttribute('data-lot-article-etat'), argent: e.getAttribute('data-lot-article-argent') }));
  const petits = [...f.querySelectorAll('button, input, [role="button"], a[href], summary')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30) }; }).filter((x) => x.h > 0 && (x.h < 43.5 || x.w < 43.5));
  return { etat: a('data-lot-suivi'), prix: a('data-lot-prix'), recupere: a('data-lot-recupere'), rembourse: a('data-lot-rembourse'), vendus: a('data-lot-vendus'), stock: a('data-lot-stock'), pel: a('data-lot-pas-en-ligne'),
    sansMontant: a('data-lot-sans-montant'), attente: a('data-lot-attente'), benefice: a('data-lot-benefice'), n: a('data-lot-n'), arts, petits, deborde: document.documentElement.scrollWidth - innerWidth,
    texte: (f.textContent || '').replace(/\s+/g, ' ').slice(0, 500) };
};
const lire = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);

// Le design par défaut : la liste d'Achats (vitrine) — la case « Finalisés », puis la rangée du lot (elle ouvre la feuille).
async function montrerFinalises(pg) {
  await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-av-pastille="finalises"]')].find((e) => e.getClientRects().length); if (b) b.click(); });
  return attendre(pg, (tx) => !!document.querySelector(`[data-av-tuile="${tx}"]`), 20000, TX_LOT);
}
async function ouvrirFeuille(pg) {
  await pg.evaluate((tx) => { const r = document.querySelector(`[data-av-tuile="${tx}"]`); const b = r && (r.querySelector('button') || r); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); } }, TX_LOT);
  return attendre(pg, () => { const f = document.querySelector('[data-lot-suivi]'); return !!f && f.getAttribute('data-lot-suivi') === 'lu'; }, 30000);
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const v of VUES) {
      const [Ws, theme] = v.split(':'); const W = Number(Ws), tel = W < 600, sombre = theme === 'sombre';
      console.log(`\n── Suivi des lots · ${W} · ${theme}`);
      const A = await ouvrir(nav, { W: tel ? 390 : 1512, sombre, b: baseLots(), url: '/?tab=achats', dsf: DSF });
      const pg = A.pg;
      await attendre(pg, () => !!document.querySelector('[data-av-pastille="finalises"]'), 45000);
      const vu = await montrerFinalises(pg);
      dit(vu, 'l’écran Achats (Finalisés) montre l’achat « Lot 3 paires Nike »');
      // P — la rangée du lot dit « … sur 300 € » ; l'achat simple ne dit rien.
      const pas = await attendre(pg, (tx) => { const r = document.querySelector(`[data-av-tuile="${tx}"]`); return !!r && (r.getAttribute('data-achat-lot-suivi') === 'lu' || !!r.querySelector('[data-achat-lot-suivi="lu"]')); }, 40000, TX_LOT);
      const p = await pg.evaluate(([a, b]) => { const r = document.querySelector(`[data-av-tuile="${a}"]`), s = document.querySelector(`[data-av-tuile="${b}"]`);
        return { lot: r ? (r.textContent || '').replace(/\s+/g, ' ') : '', simple: !!(s && (s.hasAttribute('data-achat-lot-suivi') || s.querySelector('[data-achat-lot-suivi]'))) }; }, [TX_LOT, TX_SIMPLE]);
      dit(pas && /sur\s?300,00/.test(p.lot), 'P la rangée du lot : « … sur 300,00 € »', p.lot.slice(0, 200));
      dit(!p.simple, 'P l’achat simple : aucun suivi de lot');
      await pg.locator(`[data-av-tuile="${TX_LOT}"]`).first().scrollIntoViewIfNeeded().catch(() => {});
      await pg.evaluate((tx) => { const r = document.querySelector(`[data-av-tuile="${tx}"]`); if (r) r.scrollIntoView({ block: 'center' }); }, TX_LOT);
      await pg.waitForTimeout(600);
      await pg.screenshot({ path: path.join(SHOTS, `lots-achetes-${W}-${theme}-liste.png`) });
      await pg.locator(`[data-av-tuile="${TX_LOT}"]`).first().screenshot({ path: path.join(SHOTS, `lots-achetes-${W}-${theme}-rangee.png`) }).catch(() => {});
      // F — la feuille.
      const ouverte = await ouvrirFeuille(pg);
      dit(ouverte, 'F la feuille « Suivi du lot » s’ouvre (un toucher sur la rangée de l’achat)');
      await pg.waitForTimeout(800);
      const m = await pg.evaluate(mesure);
      await pg.screenshot({ path: path.join(SHOTS, `lots-achetes-${W}-${theme}-feuille.png`) });
      dit(m && m.n === '3' && m.arts.length === 3, 'F exactement 3 articles : les 50 fiches au même titre sont écartées', m && { n: m.n, arts: m.arts.map((x) => x.cle) });
      dit(m && m.arts.some((x) => x.cle === 'f:' + ATTENDU.vendue && x.etat === 'vendu') && m.arts.some((x) => x.cle === 'f:' + ATTENDU.enLigne && x.etat === 'enLigne') && m.arts.some((x) => x.cle === 'f:6990000001' && x.etat === 'pasEnLigne'),
        'F 1 vendu (l’annonce vendue) · 1 en stock (en ligne) · 1 pas en ligne', m && m.arts);
      dit(m && m.vendus === '1' && m.stock === '1' && m.pel === '1', 'F les compteurs : vendus 1 · en stock 1 · pas en ligne 1', m && { v: m.vendus, s: m.stock, p: m.pel });
      dit(m && m.prix === '30000', 'F le prix du lot = le prix payé (la commande, 300 €), jamais divisé', m && m.prix);
      const venteArt = m && m.arts.find((x) => x.cle === 'f:' + ATTENDU.vendue);
      dit(m && ((venteArt.argent === 'recu' && Number(m.recupere) > 0 && Number(m.sansMontant) === 0) || (venteArt.argent !== 'recu' && m.recupere === '0' && Number(m.sansMontant) + Number(m.attente) === 1)),
        'F le récupéré suit l’argent REÇU de la vente (montant lu ⇒ compté ; pas lu ⇒ 0 € + « 1 vente sans montant / pas versée », jamais inventé)', m && { argent: venteArt && venteArt.argent, recupere: m.recupere, sm: m.sansMontant, att: m.attente });
      dit(m && m.benefice === '' && m.rembourse === '0', 'F pas tout vendu : bénéfice « — », pas encore remboursé', m && { b: m.benefice, r: m.rembourse });
      dit(m && !/\b100,00\s?€/.test(m.texte), 'F aucun « 100,00 € » (300 € / 3) écrit nulle part', m && m.texte.slice(0, 300));
      dit(m && !m.petits.length, 'G toutes les cibles de la feuille font 44 px', m && m.petits.slice(0, 6));
      dit(m && m.deborde <= 0, 'G aucun débordement horizontal', m && m.deborde);
      // A — « Ajouter » (une fois, à 390 clair).
      if (tel && !sombre) {
        await pg.evaluate(() => { const b = document.querySelector('[data-lot-ajouter-ouvrir]'); if (b) b.click(); });
        const l = await attendre(pg, () => !!document.querySelector('[data-lot-ajouter-fiche]'), 8000);
        await pg.waitForTimeout(500);
        await pg.screenshot({ path: path.join(SHOTS, `lots-achetes-${W}-${theme}-ajouter.png`) });
        dit(l, 'A « Ajouter » : la liste de ses articles numérotés sans achat');
        const cle = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-lot-ajouter-fiche]')].find((x) => /^699000100/.test(x.getAttribute('data-lot-ajouter-fiche'))); if (!e) return ''; (e.querySelector('button') || e).click(); return e.getAttribute('data-lot-ajouter-fiche'); });
        const pose = await attendre(pg, ([k, tx]) => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); return !!(f[k] && String(f[k].buyFromId) === tx); } catch (_) { return false; } }, 10000, [cle, TX_LOT]);
        const f = ((await lire(pg, 'vinted_annonce_numeros')) || {})[cle] || {};
        const decl = ((await lire(pg, 'vrm_lots_declares')) || {})[TX_LOT];
        dit(pose && f.buyFrom && f.buyFrom.lot === true && (f.buyPrice == null || f.buyPrice === ''), 'A un toucher relie l’article au lot, SANS prix d’achat', { cle, buyFromId: f.buyFromId, buyPrice: f.buyPrice, lot: f.buyFrom && f.buyFrom.lot });
        dit(decl === true, 'A l’achat est déclaré lot (le reçu entier ne se pose plus seul sur un article)', decl);
        const n2 = await attendre(pg, () => { const x = document.querySelector('[data-lot-suivi]'); return !!x && x.getAttribute('data-lot-n') === '4'; }, 15000);
        dit(n2, 'A la feuille compte maintenant 4 articles');
        await pg.waitForTimeout(600);
        await pg.screenshot({ path: path.join(SHOTS, `lots-achetes-${W}-${theme}-apres-ajout.png`) });
      }
      dit(!A.erreurs.length, 'G aucune erreur de page', A.erreurs.slice(0, 3));
      await A.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} ✅ · ${ko} ❌   (captures : ${SHOTS})`);
  process.exit(ko ? 1 : 0);
})();
