require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  « VRM A DÉCIDÉ » (11 déc. 2026, lot decisions-expliquees) — la feuille qui dit ce que VRM a fait seul.
//  Julien : « je veux un pop-up quand l'app pense que j'ai expédié les colis » ; « quand elle déduit avec les numéros
//  de suivi » ; « on doit pouvoir comprendre les décisions de l'application quand elle supprime quelque chose ou pas ».
//  Base INVENTÉE (dépôt public), aux FORMES réelles, servie par le vrai chemin (Colis publie, la porte lit le journal) :
//    9900001 Chronopost a PRIS EN CHARGE le colis il y a 2 h (`depart_chronopost_…`, priseAt) ⇒ « Suivi Chronopost · déposé … » ;
//    9900002 Vinted dit le colis déposé (détail de SA transaction, côté vendeur, 310) ⇒ « Vinted : … » ;
//    9900003 e-mail Mondial Relay « en route » pour le n° EXACT de son bordereau ⇒ « E-mail Mondial Relay » ;
//    9900004 un e-mail Vinted qui porte son n° de TRANSACTION seulement (preuve faible) ⇒ « à vérifier », jamais « parti » ;
//    9900005 Chronopost l'a pris en charge il y a 5 JOURS ⇒ silence (> 48 h) ;
//    9900006 aucune preuve ⇒ rien (une absence ne dit jamais « parti ») ;
//    + le journal du serveur : une annonce masquée sur Vinted (vendue ailleurs) et une annonce eBay retirée (SKU VRM-315) ;
//    + une pause Leboncoin (`vrm_retraits_partout`) ; + un N° réattribué (`vrm_numeros_journal`, doublon).
//  Jugé (data-* et nombres rendus) :
//    A  UNE feuille, groupes colis_parti · retraits · numeros · a_verifier, 3 partis (9900001-9900003), 1 à vérifier (9900004) ;
//    B  chaque colis dit SA source (data-dec-pourquoi : suivi · vinted · email · email-vinted) ;
//    C  le n° de suivi est caché, montré au toucher de la ligne ;
//    D  « Pas parti ? » sur chaque colis, « Voir » sur chaque retrait / N° ; AUCUN bouton d'action écrivant (pas de « Je dépose ») ;
//    E  OK ferme ; rechargé, la feuille ne revient pas (mémo `vrm_decisions_vues`) ;
//    F  réglage éteint (`vrm_decisions_pop`) ⇒ aucune feuille ;
//    Z  44 px au doigt, aucun débordement, aucune erreur de page.
//  390 tactile et 1512, clair et sombre. `SHOTS=dossier` garde les captures. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-decisions-expliquees');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } return c; };
const attendre = async (pg, f, ms = 30000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };

const J = 864e5, H = 36e5, NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const ilYa = (h) => iso(NOW - h * H);
const UIDV = '401';
const V = [
  { tx: 9900001, item: 89001, titre: 'Nike Dunk Low Panda taille 42', num: '301', suivi: 'XW500000001TS', transp: 'chronopost', vente: 30 },
  { tx: 9900002, item: 89002, titre: 'Adidas Samba OG blanc taille 41', num: '302', suivi: 'VGS0000000009902', transp: 'vinted', vente: 26 },
  { tx: 9900003, item: 89003, titre: 'New Balance 550 vert taille 43', num: '303', suivi: '73456789', transp: 'mondialrelay', vente: 28 },
  { tx: 9900004, item: 89004, titre: 'Asics Gel-Lyte III taille 40', num: '304', suivi: '', transp: 'vinted', vente: 20 },
  { tx: 9900005, item: 89005, titre: 'Puma Suede noir taille 44', num: '305', suivi: 'XW500000005TS', transp: 'chronopost', vente: 150 },
  { tx: 9900006, item: 89006, titre: 'Converse Chuck 70 taille 39', num: '306', suivi: 'XW500000006TS', transp: 'chronopost', vente: 10 },
];
const RETRAITS = [
  { item: 89010, num: '312', titre: 'Jordan 1 Mid gris taille 42' },
  { item: 89011, num: '315', titre: 'Nike Air Force 1 blanc taille 45' },
  { item: 89012, num: '318', titre: 'Vans Old Skool taille 41' },
  { item: 89013, num: '321', titre: 'Salomon XT-6 taille 43' },
];
function laBase({ reglageOff = false } = {}) {
  const b = P.base();
  const ext = b.rows.find((r) => /^ext_appareil_/.test(r.id));
  const m = b.main[0].data;
  m.vinted_annonce_numeros = Object.fromEntries([...V, ...RETRAITS].map((v) => [String(v.item), { numero: v.num, title: v.titre, auto: false, numberedAt: iso(NOW - 30 * J), photo: `https://images1.vinted.net/t/${v.item}/f800/v.jpeg?s=abc` }]));
  m.vinted_used_nums = [...V, ...RETRAITS].map((v) => Number(v.num));
  m.vinted_sale_overrides = {};
  // Le doublon réglé seul (src/App.jsx `doublonsAReattribuer`) : la fiche 89013 a reçu le N° 321 (elle portait 300).
  m.vrm_numeros_journal = [{ quoi: 'doublon', at: NOW - 3 * H, id: '89013', num: '321', de: '300' }];
  if (reglageOff) m.vrm_decisions_pop = { actif: false };
  const rows = [];
  if (ext) { ext.data.vus = { vinted: { [UIDV]: NOW - 120000 } }; rows.push(ext); }
  const ventes = V.map((v) => ({ transaction_id: v.tx, item_id: v.item, title: v.titre, price: { amount: '60.0', currency_code: 'EUR' },
    status: 'Bordereau d’envoi envoyé au vendeur', transaction_user_status: 'needs_action', date: ilYa(v.vente), photo: { url: `https://images1.vinted.net/t/${v.item}/f800/v.jpeg?s=abc` } }));
  rows.push({ id: `harvest_${UIDV}_orders_sold`, data: { capturedAt: ilYa(0.3), nItems: ventes.length, payload: { my_orders: ventes } } });
  rows.push({ id: `harvest_${UIDV}_orders_purchased`, data: { capturedAt: ilYa(0.3), nItems: 0, payload: { my_orders: [] } } });
  rows.push({ id: `harvest_${UIDV}_profile`, data: { capturedAt: ilYa(0.02), payload: { user: { id: Number(UIDV), login: 'atelier_exemple', feedback_reputation: 1 } } } });
  // Le détail de chaque transaction, côté vendeur : 9900002 « déposé » (310), les autres « bordereau envoyé » (200).
  for (const v of V) rows.push({ id: `harvest_${UIDV}_txn_${v.tx}`, data: { capturedAt: ilYa(0.5), payload: { transaction: { id: v.tx, item_id: v.item, user_side: 'seller', status: 300, status_title: 'Bordereau d’envoi envoyé au vendeur',
    shipment: v.tx === 9900002 ? { status: 310, status_updated_at: ilYa(5), status_title: 'Colis déposé' } : { status: 200, status_updated_at: ilYa(v.vente - 1) } } } } });
  for (const v of V) rows.push({ id: `email_bord_${v.tx}`, data: { type: 'bordereau', filename: `bordereau-${v.tx}.pdf`, transaction: String(v.tx), uid: UIDV, receivedAt: ilYa(v.vente - 0.5), modele: v.titre, article: v.titre, suivi: v.suivi, transporteur: v.transp } });
  // Ce que le SERVEUR a lu chez Chronopost (api/_lib/transporteurs-lecture.js), à la forme qu'il écrit.
  const dep = (suivi, prise) => ({ id: `depart_chronopost_${suivi}`, data: { v: 1, sens: 'sortant', suivi, carrier: 'chronopost', essai: ilYa(0.1), essaiRes: 'ok', essais: 0, etat: 'en_route', etatAt: ilYa(prise - 1), priseAt: ilYa(prise), lu: ilYa(0.1), libelle: 'Acheminement', derLib: 'Envoi en cours d’acheminement', derAt: ilYa(prise - 1), fini: true, clos: false } });
  rows.push(dep('XW500000001TS', 2), dep('XW500000005TS', 120));
  // E-mail Mondial Relay « en route » pour le n° EXACT du bordereau de 9900003.
  rows.push({ id: 'email_track_mr_73456789', data: { carrier: 'mondialrelay', status: 'transit', suivi: '73456789', sens: 'sortant', subject: 'Votre colis 73456789 est en route', receivedAt: ilYa(4), emailAt: ilYa(4) } });
  // E-mail Vinted qui ne porte QUE le n° de transaction de 9900004 (preuve faible).
  rows.push({ id: 'email_track_vinted_tx9904', data: { carrier: 'vinted', status: 'transit', transaction: '9900004', subject: 'Ton colis a été expédié', receivedAt: ilYa(3), emailAt: ilYa(3) } });
  // Les pauses Leboncoin tenues par l'extension (`vrm_retraits_partout`).
  rows.push({ id: 'vrm_retraits_partout', data: { items: { 'leboncoin:2400000089012': { site: 'leboncoin', id: '2400000089012', num: '318', compte: 'lbc', etat: 'retiree', voulu: true, retireeLe: ilYa(6) } } } });
  b.rows = rows;
  b.accounts = [{ id: 2401, vinted_user_id: UIDV, login: 'atelier_exemple', domain: 'www.vinted.fr', updated_at: iso(NOW - H), created_at: iso(NOW - 60 * J), anon_id: 'x', owner: null }];
  return b;
}
// Le journal du serveur (`/api/compte?mode=journal`, api/_lib/securite-compte.js `lireJournal`), à sa forme.
const JOURNAL = [
  { at: NOW - 5 * H, type: 'annonce_masquee', site: 'vinted', compte: UIDV, cle: { item: '89010' }, resultat: 'ok', auto: true, source: 'extension', preuve: 'vente-ailleurs' },
  { at: NOW - 7 * H, type: 'ebay_retrait', site: 'ebay', compte: null, cle: { sku: 'VRM-315' }, resultat: 'ok', auto: true, source: 'serveur', preuve: 'vente-ailleurs' },
  { at: NOW - 8 * H, type: 'ebay_retrait', site: 'ebay', compte: null, cle: { sku: 'VRM-399' }, resultat: 'refuse', auto: true, source: 'serveur' },
  { at: NOW - 90 * H, type: 'annonce_masquee', site: 'vinted', compte: UIDV, cle: { item: '89011' }, resultat: 'ok', auto: true, source: 'extension' },
];
let journalLu = 0;
const api = (u) => { if (/mode=journal/.test(u)) { journalLu++; return { ok: true, evenements: JOURNAL }; } return null; };
const sansToasts = async (pg) => { await pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {}); };
const mesurer = (pg) => pg.evaluate(() => {
  const d = document.querySelector('[data-decisions]'); if (!d) return null;
  const vw = window.innerWidth;
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const petites = [...d.querySelectorAll('button')].filter(vis).map((e) => [e, e.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5).map(([e, r]) => `${Math.round(r.height)}px « ${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 24)} »`);
  const hors = [...d.querySelectorAll('*')].filter((e) => vis(e) && !e.closest('svg') && e.getBoundingClientRect().right > vw + 1).map((e) => String(e.className || e.tagName).slice(0, 30));
  return { petites, hors: hors.slice(0, 5), deb: Math.max(document.documentElement.scrollWidth - vw, 0) };
});

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  await new Promise((r) => srv.listen(PORT, r));
  try {
    for (const W of LARG) for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      console.log(`── ${W} px · ${theme}`);
      { const b = laBase(); journalLu = 0;
        const { ctx, pg, erreurs, tel } = await ouvrir(nav, { W, sombre, b, url: '/', api, dsf: process.env.SHOTS ? 2 : 1 });
        // Les écritures de `main` RANGÉES (le nuage garde le mémo) : sans elles, le rechargement mesurerait une fiction.
        const ecritMain = (r) => {
          const q = r.request();
          if (q.method() !== 'GET' && q.method() !== 'HEAD' && /\/rest\/v1\/app_data/.test(q.url())) {
            try { const j = JSON.parse(q.postData() || 'null'); for (const x of (Array.isArray(j) ? j : [j])) { const id = (x && x.id) || ((/id=eq\.([^&]+)/.exec(q.url()) || [])[1]); if (id === 'main' && x && x.data && typeof x.data === 'object') Object.assign(b.main[0].data, x.data); } } catch (_) {}
          }
          return r.fallback();
        };
        await pg.route('**/rest/v1/**', ecritMain); await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, ecritMain);
        try {
          const vue = await attendre(pg, () => !!document.querySelector('[data-decisions]'), 60000);
          dit(vue, 'A la feuille « VRM a décidé » s’ouvre seule');
          await pg.waitForTimeout(900); await sansToasts(pg);
          const r = await pg.evaluate(() => {
            const d = document.querySelector('[data-decisions]'); if (!d) return null;
            const lignes = [...d.querySelectorAll('[data-dec-ligne]')].map((l) => ({ type: l.getAttribute('data-dec-ligne'), cle: l.getAttribute('data-dec-cle'), pq: (l.querySelector('[data-dec-pourquoi]') || {}).getAttribute ? l.querySelector('[data-dec-pourquoi]').getAttribute('data-dec-pourquoi') : '', pqT: (l.querySelector('[data-dec-pourquoi]') || {}).textContent || '', geste: (l.querySelector('[data-dec-geste]') || {}).getAttribute ? l.querySelector('[data-dec-geste]').getAttribute('data-dec-geste') : '', suiviVisible: !!l.querySelector('[data-dec-suivi]') }));
            return { n: document.querySelectorAll('[data-decisions]').length, groupes: d.getAttribute('data-dec-groupes'), lignes, boutons: [...d.querySelectorAll('button:not([data-dec-montrer-suivi])')].map((x) => (x.innerText || x.getAttribute('aria-label') || '').trim()).filter(Boolean), t: d.innerText };
          });
          if (!r) throw new Error('feuille absente');
          const cles = r.lignes.map((l) => l.cle);
          dit(r.n === 1 && r.groupes === 'colis_parti retraits numeros a_verifier', 'A UNE feuille, quatre groupes dans l’ordre', r.groupes);
          const partis = r.lignes.filter((l) => l.type === 'colis_parti').map((l) => l.cle).sort();
          dit(partis.join() === 'colis:9900001:p,colis:9900002:p,colis:9900003:p', 'A trois colis partis (9900001 suivi, 9900002 Vinted, 9900003 e-mail)', partis);
          dit(r.lignes.filter((l) => l.type === 'colis_a_verifier').map((l) => l.cle).join() === 'colis:9900004:v' && !cles.includes('colis:9900004:p'), 'A la preuve FAIBLE (n° de transaction seul) va dans « à vérifier », jamais « parti »', cles);
          dit(!cles.some((c) => /9900005|9900006/.test(c)), 'A ni le dépôt d’il y a 5 jours, ni la vente sans preuve', cles);
          dit(r.lignes.filter((l) => l.type === 'annonce_masquee' || l.type === 'ebay_retrait' || l.type === 'lbc_pause_auto').length === 3 && !/VRM-399|89011/.test(cles.join()), 'A trois retraits (masquée Vinted, eBay, pause Leboncoin) — ni le refus, ni celui de 90 h', cles);
          dit(r.lignes.filter((l) => l.type === 'numero_reattribue').length === 1 && /N°\s*321|321/.test(r.t), 'A le N° réattribué (321)', cles);
          const src = Object.fromEntries(r.lignes.filter((l) => /^colis/.test(l.type)).map((l) => [l.cle.split(':')[1], l.pq]));
          dit(src['9900001'] === 'suivi' && src['9900002'] === 'vinted' && src['9900003'] === 'email' && src['9900004'] === 'email-vinted', 'B chaque colis dit SA source', src);
          const l1 = r.lignes.find((l) => l.cle === 'colis:9900001:p');
          dit(l1 && /Chronopost/.test(l1.pqT) && /\d{1,2}\s*h\s*\d{2}/.test(l1.pqT), 'B « Suivi Chronopost · déposé à HH h MM » (heure lue chez le transporteur)', l1 && l1.pqT);
          dit(r.lignes.every((l) => !l.suiviVisible) && !/XW500000001TS|73456789/.test(r.t), 'C le n° de suivi est caché');
          dit(r.lignes.filter((l) => /^colis/.test(l.type)).every((l) => l.geste === 'pas-parti') && r.lignes.filter((l) => !/^colis/.test(l.type)).every((l) => l.geste === 'voir'), 'D « Pas parti ? » sur chaque colis, « Voir » ailleurs');
          dit(!r.boutons.some((x) => /d[ée]pos|exp[ée]di|annuler|confirmer/i.test(x)), 'D aucun geste de dépôt, aucune confirmation', r.boutons);
          const m = await mesurer(pg);
          dit(m && m.deb <= 1 && !m.hors.length, 'Z aucun débordement', m);
          if (tel) dit(m && !m.petites.length, 'Z cibles de 44 px', m && m.petites);
          await pg.screenshot({ path: path.join(SHOTS, `decisions-${W}-${theme}.png`) });
          // Le bas de la liste (retraits, N°, à vérifier) : regardé aussi.
          await pg.locator('[data-dec-groupe="a_verifier"]').scrollIntoViewIfNeeded().catch(() => {});
          await pg.waitForTimeout(250);
          await pg.screenshot({ path: path.join(SHOTS, `decisions-${W}-${theme}-bas.png`) });
          await pg.locator('[data-dec-cle="colis:9900001:p"]').scrollIntoViewIfNeeded().catch(() => {});
          // C : toucher la ligne montre SON n° de suivi.
          await pg.locator('[data-dec-cle="colis:9900001:p"] [data-dec-montrer-suivi]').click();
          await pg.waitForTimeout(250);
          const s = await pg.evaluate(() => { const l = document.querySelector('[data-dec-cle="colis:9900001:p"]'); const x = l && l.querySelector('[data-dec-suivi]'); return x ? x.textContent : ''; });
          dit(/XW500000001TS/.test(s), 'C touché, la ligne montre son n° de suivi', s);
          await pg.locator('[data-dec-cle="colis:9900001:p"]').scrollIntoViewIfNeeded().catch(() => {});
          await pg.screenshot({ path: path.join(SHOTS, `decisions-${W}-${theme}-suivi.png`) });
          // E : OK ferme ; le mémo est posé ; rechargé, rien ne revient.
          await pg.locator('[data-dec-ok]').click();
          const ferme = await attendre(pg, () => !document.querySelector('[data-decisions]'), 5000);
          const memo = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_decisions_vues') || 'null'); } catch (_) { return null; } });
          dit(ferme && memo && memo['colis:9900001:p'] && memo['colis:9900004:v'], 'E OK ferme, le mémo garde chaque décision dite', memo && Object.keys(memo));
          await pg.reload({ waitUntil: 'domcontentloaded' });
          await pg.waitForTimeout(16000);
          dit(await pg.locator('[data-decisions]').count() === 0, 'E rechargé : jamais redit');
        } catch (e) { dit(false, 'la feuille a pu être jugée', String(e && e.message).slice(0, 200)); }
        dit(erreurs.length === 0, 'Z aucune erreur de page', erreurs.join(' | '));
        await ctx.close(); }
      if (theme === 'clair') { const b = laBase({ reglageOff: true });
        const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b, url: '/', api });
        try {
          await pg.waitForTimeout(20000);
          dit(await pg.locator('[data-decisions]').count() === 0, 'F réglage éteint : aucune feuille');
        } catch (e) { dit(false, 'F jugé', String(e && e.message).slice(0, 200)); }
        dit(erreurs.length === 0, 'Z aucune erreur de page (réglage éteint)', erreurs.join(' | '));
        await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} decisions-expliquees : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
