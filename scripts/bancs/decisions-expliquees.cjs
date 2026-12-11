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
//  (11 déc., soir) Julien refuse la feuille plein écran : les décisions passent par L'ÎLE du haut (src/natif/Ile.jsx), celle qu'il
//  adore, avec son animation d'apparition. Jugé (data-* et nombres rendus) :
//    A  aucune feuille, aucun dialogue ; les îles arrivent à la suite, une par famille : colis_parti (3, groupée) · retraits (3,
//       groupée) · numeros (1) · a_verifier (1) — ni 9900005 (5 jours), ni 9900006 (sans preuve), ni le refus eBay, ni 90 h ;
//    B  dépliée au toucher : une ligne par colis, SA source (suivi · vinted · email), « Suivi Chronopost · déposé à HH h MM » ;
//    C  le n° de suivi est caché, montré par un APPUI LONG sur sa ligne ;
//    D  « Pas parti ? » discret sur chaque colis ; aucun geste de dépôt, aucune confirmation ;
//    E  rechargé, rien ne revient (mémo `vrm_decisions_vues`) ;  F  réglage éteint ⇒ aucune île de décision ;
//    Z  44 px au doigt, rien hors de l'écran, aucune erreur de page.
//  Captures : l'île qui entre (3 images), le groupe, le détail, le n° montré, une île seule.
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
let journalLu = 0, cmdDeposees = 0;
const api = (u) => { if (/mode=journal/.test(u)) { journalLu++; return { ok: true, evenements: JOURNAL }; } return null; };
const sansToasts = async (pg) => { await pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {}); };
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
          if (q.method() !== 'GET' && /cmd_dist_/.test(q.url() + (q.postData() || '').slice(0, 400))) cmdDeposees++;
          return r.fallback();
        };
        await pg.route('**/rest/v1/**', ecritMain); await ctx.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, ecritMain);
        const nf = `${W}-${theme}`;
        const haut = { x: 0, y: 0, width: W, height: tel ? 330 : 380 };
        const ileDe = (g) => `.n-ile[data-dec-ile="${g}"]`;
        const etat = (g) => pg.evaluate((sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect();
          return { phase: e.getAttribute('data-n-ile-phase'), n: e.getAttribute('data-dec-n'), cles: e.getAttribute('data-dec-cles'), t1: ((e.querySelector('.n-ile-t1') || {}).innerText || '').trim(), t2: ((e.querySelector('.n-ile-t2') || {}).innerText || '').trim(),
            deplie: e.getAttribute('data-n-ile-deplie'), lignes: [...e.querySelectorAll('[data-n-ile-detail] .n-ile-ligne')].map((l) => ({ cle: l.getAttribute('data-dec-cle'), pq: l.getAttribute('data-dec-pourquoi'), t2: ((l.querySelector('.n-ile-t2') || {}).innerText || '').trim(), t3: !!l.querySelector('[data-n-ile-t3]'), geste: (l.querySelector('[data-dec-geste]') || {}).getAttribute ? l.querySelector('[data-dec-geste]').getAttribute('data-dec-geste') : '' })),
            texte: e.innerText, gauche: r.left, droite: r.right, vw: window.innerWidth,
            petites: [...e.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().height > 0 && b.getBoundingClientRect().height < 43.5).map((b) => Math.round(b.getBoundingClientRect().height) + 'px ' + (b.innerText || '').trim().slice(0, 20)) }; }, ileDe(g));
        const feuilles = () => pg.evaluate(() => document.querySelectorAll('[data-decisions], [role="dialog"][aria-modal="true"]').length);
        try {
          // A + l'animation : l'île des colis entre (capsule ⇒ ressort) — trois images.
          const vue = await attendre(pg, (sel) => !!document.querySelector(sel), 70000, ileDe('colis_parti'));
          dit(vue, 'A l’île « colis partis » arrive seule');
          for (const [k, ms] of [[1, 0], [2, 140], [3, 330]]) { if (ms) await pg.waitForTimeout(ms - (k === 2 ? 0 : 140)); await pg.screenshot({ path: path.join(SHOTS, `ile-${nf}-entree-${k}.png`), clip: haut }); }
          await attendre(pg, (sel) => { const e = document.querySelector(sel); return e && e.getAttribute('data-n-ile-phase') === 'ouvert'; }, 4000, ileDe('colis_parti'));
          if (!tel) await pg.hover(ileDe('colis_parti'));   // le temps s'arrête sous la souris
          await pg.waitForTimeout(700); await sansToasts(pg);
          const g = await etat('colis_parti');
          dit(g && g.n === '3' && g.cles.split(' ').sort().join() === 'colis:9900001:p,colis:9900002:p,colis:9900003:p' && /3/.test(g.t1), 'A UNE île groupée « 3 colis partis » (9900001 suivi, 9900002 Vinted, 9900003 e-mail)', g && [g.n, g.cles, g.t1]);
          dit(g && /301/.test(g.t2) && !g.lignes.length, 'A fermée : les N° dessous, le détail caché', g && g.t2);
          dit(await feuilles() === 0, 'A aucune feuille, aucun dialogue');
          await pg.screenshot({ path: path.join(SHOTS, `ile-${nf}-groupe.png`), clip: haut });
          // B : un toucher la déplie.
          await pg.locator(ileDe('colis_parti') + ' .n-ile-toucher').click();
          await pg.waitForTimeout(650);
          const d = await etat('colis_parti');
          const src = d ? Object.fromEntries(d.lignes.map((l) => [l.cle.split(':')[1], l.pq])) : {};
          dit(d && d.deplie === '1' && d.lignes.length === 3 && src['9900001'] === 'suivi' && src['9900002'] === 'vinted' && src['9900003'] === 'email', 'B dépliée au toucher : une ligne par colis, chacune SA source', src);
          const l1 = d && d.lignes.find((l) => l.cle === 'colis:9900001:p');
          dit(l1 && /Chronopost/.test(l1.t2) && /\d{1,2}\s*h\s*\d{2}/.test(l1.t2), 'B « Suivi Chronopost · déposé à HH h MM »', l1 && l1.t2);
          dit(d && d.lignes.every((l) => !l.t3) && !/XW500000001TS|73456789/.test(d.texte), 'C le n° de suivi est caché');
          dit(d && d.lignes.every((l) => l.geste === 'pas-parti') && !/d[ée]pos(e|er)\b|Exp[ée]dier|Confirmer|Annuler/.test(d.texte.replace(/déposé/g, '')), 'D « Pas parti ? » discret sur chaque colis ; aucun geste de dépôt, aucune confirmation');
          dit(d && d.droite <= d.vw + 1 && d.gauche >= -1, 'Z rien hors de l’écran', d && [d.gauche, d.droite, d.vw]);
          if (tel) dit(d && !d.petites.length, 'Z cibles de 44 px', d && d.petites);
          await pg.screenshot({ path: path.join(SHOTS, `ile-${nf}-detail.png`), clip: { ...haut, height: tel ? 560 : 600 } });
          // C : appui long sur la ligne ⇒ son n° de suivi.
          const ligne = pg.locator(`${ileDe('colis_parti')} [data-dec-cle="colis:9900001:p"] .n-ile-ligne-toucher`);
          const bb = await ligne.boundingBox();
          await pg.mouse.move(bb.x + 20, bb.y + bb.height / 2); await pg.mouse.down(); await pg.waitForTimeout(650); await pg.mouse.up();
          await pg.waitForTimeout(250);
          const d2 = await etat('colis_parti');
          const l1b = d2 && d2.lignes.find((l) => l.cle === 'colis:9900001:p');
          dit(l1b && l1b.t3 && /XW500000001TS/.test(d2.texte) && !!(await pg.$(ileDe('colis_parti'))), 'C appui long : la ligne montre SON n° de suivi (et l’île reste)');
          await pg.screenshot({ path: path.join(SHOTS, `ile-${nf}-suivi.png`), clip: { ...haut, height: tel ? 560 : 600 } });
          await pg.keyboard.press('Escape');
          // Les familles suivantes, à la suite : retraits (groupée), N° (seule), à vérifier (seule).
          const vuR = await attendre(pg, (sel) => { const e = document.querySelector(sel); return e && e.getAttribute('data-n-ile-phase') === 'ouvert'; }, 12000, ileDe('retraits'));
          const r = vuR ? await etat('retraits') : null;
          dit(r && r.n === '3' && !/VRM-399|89011/.test(r.cles), 'A puis UNE île « 3 annonces retirées ailleurs » (masquée Vinted, eBay, pause Leboncoin) — ni le refus, ni 90 h', r && r.cles);
          // G (11 déc., décision de Julien) : l'annonce MASQUÉE sur Vinted propose « Voir » et « Annuler » ; ici aucune extension
          // n'est connectée ⇒ « Annuler » est ÉTEINT, sa raison dite, et rien ne part (aucune commande déposée).
          if (vuR) {
            if (!tel) await pg.hover(ileDe('retraits'));
            await pg.locator(ileDe('retraits') + ' .n-ile-toucher').click(); await pg.waitForTimeout(650);
            const g2 = await pg.evaluate((sel) => { const l = document.querySelector(sel + ' [data-dec-type="annonce_masquee"]'); if (!l) return null;
              const an = l.querySelector('[data-dec-geste="annuler"]'), vo = l.querySelector('[data-dec-geste="voir"]'), ra = l.querySelector('[data-n-ile-raison]');
              const autres = [...document.querySelectorAll(sel + ' .n-ile-ligne:not([data-dec-type="annonce_masquee"]) [data-dec-geste="annuler"]')].length;
              const rb = an && an.getBoundingClientRect(), ile = document.querySelector(sel).getBoundingClientRect();
              return { voir: !!vo, annuler: !!an, eteint: an && an.getAttribute('aria-disabled'), raison: ra ? ra.innerText.trim() : '', autres, h: rb ? rb.height : 0, dedans: rb ? rb.right <= ile.right + 1 && rb.left >= ile.left - 1 : false }; }, ileDe('retraits'));
            dit(g2 && g2.voir && g2.annuler && g2.autres === 0, 'G annonce masquée sur Vinted : « Voir » et « Annuler » (et seulement elle)', g2);
            dit(g2 && g2.eteint === 'true' && g2.raison.length > 3, 'G extension pas connectée ⇒ « Annuler » éteint, sa raison dite', g2 && [g2.eteint, g2.raison]);
            if (tel) dit(g2 && g2.h >= 43.5 && g2.dedans, 'G « Annuler » : 44 px, dans l’île', g2);
            const avant = cmdDeposees;
            await pg.evaluate(() => { window.__envoye = 0; window.addEventListener('vrm:agir-envoye', () => { window.__envoye++; }); });
            await pg.locator(ileDe('retraits') + ' [data-dec-type="annonce_masquee"] [data-dec-geste="annuler"]').click({ force: true }).catch(() => {});
            await pg.waitForTimeout(500);
            dit(cmdDeposees === avant && await pg.evaluate(() => window.__envoye) === 0 && !!(await pg.$(ileDe('retraits'))), 'G toucher « Annuler » éteint : rien ne part, l’île reste');
            await pg.screenshot({ path: path.join(SHOTS, `ile-${nf}-annuler.png`), clip: { ...haut, height: tel ? 600 : 640 } });
          }
          await pg.keyboard.press('Escape');
          const vuN = await attendre(pg, (sel) => { const e = document.querySelector(sel); return e && e.getAttribute('data-n-ile-phase') === 'ouvert'; }, 12000, ileDe('numeros'));
          const n = vuN ? await etat('numeros') : null;
          dit(n && n.n === '1' && /300/.test(n.t1) && /321/.test(n.t1) && n.t2, 'A puis le N° réattribué, seul : « N° 300 → 321 » et sa raison', n && [n.t1, n.t2]);
          await pg.keyboard.press('Escape');
          const vuV = await attendre(pg, (sel) => { const e = document.querySelector(sel); return e && e.getAttribute('data-n-ile-phase') === 'ouvert'; }, 12000, ileDe('a_verifier'));
          if (!tel && vuV) await pg.hover(ileDe('a_verifier'));
          await pg.waitForTimeout(500);
          const v = vuV ? await etat('a_verifier') : null;
          dit(v && v.cles === 'colis:9900004:v' && /304/.test(v.t1) && v.t2, 'A la preuve FAIBLE : une île « à vérifier », jamais dans « partis »', v && [v.cles, v.t1, v.t2]);
          dit(v && /Pas parti/.test(v.texte), 'D « Pas parti ? » sur l’île seule');
          await pg.screenshot({ path: path.join(SHOTS, `ile-${nf}-seule.png`), clip: haut });
          const toutes = await pg.evaluate(() => [...document.querySelectorAll('.n-ile[data-dec-cles]')].map((e) => e.getAttribute('data-dec-cles')).join(' '));
          dit(!/9900005|9900006/.test(toutes), 'A ni le dépôt d’il y a 5 jours, ni la vente sans preuve');
          await pg.keyboard.press('Escape');
          // E : le mémo ; rechargé, rien ne revient.
          await pg.waitForTimeout(600);
          const memo = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_decisions_vues') || 'null'); } catch (_) { return null; } });
          dit(memo && memo['colis:9900001:p'] && memo['colis:9900004:v'] && memo['num:89013:321'], 'E le mémo garde chaque décision dite', memo && Object.keys(memo));
          await pg.reload({ waitUntil: 'domcontentloaded' });
          await pg.waitForTimeout(16000);
          dit(await pg.locator('.n-ile[data-dec-cles]').count() === 0 && await feuilles() === 0, 'E rechargé : jamais redit');
        } catch (e) { dit(false, 'les îles ont pu être jugées', String(e && e.message).slice(0, 200)); }
        dit(erreurs.length === 0, 'Z aucune erreur de page', erreurs.join(' | '));
        await ctx.close(); }
      if (theme === 'clair') { const b = laBase({ reglageOff: true });
        const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b, url: '/', api });
        try {
          await pg.waitForTimeout(20000);
          dit(await pg.locator('.n-ile[data-dec-cles], [data-decisions]').count() === 0, 'F réglage éteint : aucune île de décision');
        } catch (e) { dit(false, 'F jugé', String(e && e.message).slice(0, 200)); }
        dit(erreurs.length === 0, 'Z aucune erreur de page (réglage éteint)', erreurs.join(' | '));
        await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} decisions-expliquees : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
