require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  SUIVI DES LOTS ACHETÉS (17 déc. 2026, lot lots-achetes ; maquette des cases)
//  Base INVENTÉE (design-passe, vraie forme des N°) + posés ici :
//    · « Lot de 4 Nike » (300 €, TX_A) : 4 fiches reliées par `buyFromId` (SON lien), chacune sa case :
//        cases 1 et 2 vendues ENSEMBLE (une vente Vinted « Lot 2 articles », sa transaction lue : 2 articles) ;
//        case 3 en ligne ; case 4 pas en ligne. + un article libre dont la photo est EXACTEMENT celle de l'achat (« Sûr ») ;
//    · « Lot de 2 Adidas » (50 €, TX_B) : 2 articles vendus séparément, argent reçu ⇒ « Remboursé ✓ » et le bénéfice ;
//    · 50 fiches au MÊME titre, reliées à rien (la recherche, jamais une ressemblance) ; un achat simple (aucun suivi).
//  Récit : docs/passation/2026-12-17-lots-achetes.md. 390 tactile (clair ET sombre) et 1512 ; `BANC_DESIGN_V2=defaut`.
//    R  la rangée d'Achats : « Lot de 4 · Nike », la barre, « 2/4 vendus · 160 € » (20 déc.) ; l'achat simple n'a rien ;
//    F  la feuille : le récupéré, « sur 300 € », la grille (tuile large « Cases 1 et 2 · vendues ensemble », comptée UNE fois) ;
//    M  « Modifier » ⇒ 5 cases ⇒ la case 5 vide « à relier » ;
//    L  « Relier la case 5 » : recherche, « Du même achat » (Sûr), « Relier N° … » ⇒ le lien SANS prix, la case 5 écrite ;
//    A  la fiche d'un article : « Lot de 5 · Nike — Case 3 », « Prix d'achat — compté dans le lot » ;
//    B  le lot B : « Remboursé ✓ » et « Bénéfice +… » ;  G  44 px, aucun débordement, aucune erreur de page.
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
const svg = (h) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="hsl(${h},40%,78%)"/><path d="M14 52 C18 42 28 40 34 36 L42 32 C46 37 52 39 60 40 C66 41 69 45 68 51 L68 54 L14 54 Z" fill="hsl(${h},30%,40%)"/></svg>`);

const TX_A = '77000000011', TX_B = '77000000012', TX_SIMPLE = '77000000013';
const PHOTO_A = 'https://images1.vinted.net/t/lotA/f800/achat-lot-a.jpeg?s=1';
const TITRE = 'Nike Air Max 90 blanc taille 42';
let ATT = null;
function baseLots() {
  const b = base({ comptes: 3, formeReelle: true, ventesNumerotees: true });
  const r = b.rows.find((x) => /_orders_purchased$/.test(x.id));
  const uid = r.id.replace(/^harvest_/, '').replace(/_orders_purchased$/, '');
  const now = Date.now(), d = (h) => new Date(now - h * 3600e3).toISOString();
  r.data.payload.my_orders.unshift(
    { transaction_id: Number(TX_A), conversation_id: Number(TX_A), title: 'Lot de 4 Nike', price: { amount: '300.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: d(240), photo: { url: PHOTO_A } },
    { transaction_id: Number(TX_B), conversation_id: Number(TX_B), title: 'Lot de 2 Adidas', price: { amount: '50.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: d(245), photo: { url: svg(30) } },
    { transaction_id: Number(TX_SIMPLE), conversation_id: Number(TX_SIMPLE), title: 'Nike Dunk Low panda 42', price: { amount: '45.5', currency_code: 'EUR' }, status: 'Commande finalisée', date: d(250), photo: { url: svg(40) } });
  r.data.nItems = r.data.payload.my_orders.length;
  const m = b.main[0].data, fiches = m.vinted_annonce_numeros;
  const lien = (tx, titre, k) => ({ buyFromId: tx, buyFrom: { title: titre, lot: true, lotCase: k } });
  const sold = b.rows.find((x) => x.id === `harvest_${uid}_orders_sold`);
  const ventes = sold.data.payload.my_orders;
  // A — cases 1 et 2 : vendues ENSEMBLE (une transaction, deux articles).
  const I1 = 6990000011, I2 = 6990000012, TV = 22999000001;
  fiches[I1] = { numero: '9111', numberedAt: d(200), title: 'Nike Air Force 1 blanc taille 43', size: '43', photo: svg(210), accountId: uid, ...lien(TX_A, 'Lot de 4 Nike', 1) };
  fiches[I2] = { numero: '9112', numberedAt: d(200), title: 'Nike Dunk Low gris taille 41', size: '41', photo: svg(260), accountId: uid, ...lien(TX_A, 'Lot de 4 Nike', 2) };
  ventes.unshift({ transaction_id: TV, title: 'Lot 2 articles', price: { amount: '160.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: d(30), item_id: I1, transaction_user_status: 'completed', photo: { url: svg(210) } });
  b.rows.push({ id: `harvest_${uid}_txn_${TV}`, data: { capturedAt: d(20), payload: { transaction: { id: TV, item_id: I1, status: 450, status_title: 'Commande finalisée', items_count: 2,
    order: { items: [{ id: I1, title: 'Nike Air Force 1', price: { amount: '90.0', currency_code: 'EUR' }, photos: [{ url: svg(210) }] }, { id: I2, title: 'Nike Dunk Low', price: { amount: '70.0', currency_code: 'EUR' }, photos: [{ url: svg(260) }] }] } } } } });
  // A — case 3 : une annonce EN LIGNE.
  const lst = b.rows.find((x) => x.id === `harvest_${uid}_listings`).data.payload.items;
  const enLigne = lst.find((it) => !it.is_closed && !it.is_hidden && !it.is_draft && !fiches[it.id]) || lst.find((it) => !it.is_closed);
  fiches[enLigne.id] = { numero: '9101', numberedAt: d(100), title: TITRE, size: '42', photo: svg(20), accountId: uid, ...lien(TX_A, 'Lot de 4 Nike', 3) };
  // A — case 4 : pas en ligne.
  fiches['6990000001'] = { numero: '9102', numberedAt: d(90), title: 'Nike Cortez noir taille 40', size: '40', photo: svg(300), accountId: uid, ...lien(TX_A, 'Lot de 4 Nike', 4) };
  // A — un article libre à la photo EXACTE de l'achat (« Du même achat », Sûr).
  fiches['6990000099'] = { numero: '9148', numberedAt: d(5), title: 'Nike Air Max 1 rouge taille 44', size: '44', photo: PHOTO_A, accountId: uid };
  // B — deux articles vendus séparément (35 € + 40 € reçus sur 50 €).
  const IB1 = 6990000021, IB2 = 6990000022;
  fiches[IB1] = { numero: '9121', numberedAt: d(220), title: 'Adidas Samba noir taille 42', size: '42', photo: svg(90), accountId: uid, ...lien(TX_B, 'Lot de 2 Adidas', 1) };
  fiches[IB2] = { numero: '9122', numberedAt: d(220), title: 'Adidas Gazelle bleu taille 41', size: '41', photo: svg(120), accountId: uid, ...lien(TX_B, 'Lot de 2 Adidas', 2) };
  ventes.unshift(
    { transaction_id: 22999000002, title: 'Adidas Samba noir taille 42', price: { amount: '35.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: d(40), item_id: IB1, transaction_user_status: 'completed', photo: { url: svg(90) } },
    { transaction_id: 22999000003, title: 'Adidas Gazelle bleu taille 41', price: { amount: '40.0', currency_code: 'EUR' }, status: 'Commande finalisée', date: d(45), item_id: IB2, transaction_user_status: 'completed', photo: { url: svg(120) } });
  sold.data.nItems = ventes.length;
  // 50 fiches IDENTIQUES (titre, taille, photo), reliées à rien.
  for (let i = 0; i < 50; i++) fiches[String(6990001000 + i)] = { numero: String(9200 + i), numberedAt: d(80 + i), title: TITRE, size: '42', photo: svg(30), accountId: uid };
  m.vinted_used_numeros = [...(m.vinted_used_numeros || []), 9101, 9102, 9111, 9112, 9121, 9122, 9148, ...Array.from({ length: 50 }, (_, i) => 9200 + i)];
  b.garderEcritures = true;
  ATT = { enLigne: String(enLigne.id) };
  return b;
}

const mesure = () => {
  const f = document.querySelector('[data-lot-suivi]'); if (!f) return null;
  const a = (k) => f.getAttribute(k);
  const tuiles = [...f.querySelectorAll('[data-lot-tuile]')].map((e) => ({ type: e.getAttribute('data-lot-tuile'), cases: e.getAttribute('data-lot-case'), cle: e.getAttribute('data-lot-article') || '', etat: e.getAttribute('data-lot-article-etat') || '', recu: e.getAttribute('data-lot-tuile-recu') || '', w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) }));
  const petits = [...f.querySelectorAll('button, input, [role="button"], a[href], summary')].filter((e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => { const r = e.getBoundingClientRect(); return { h: Math.round(r.height), w: Math.round(r.width), t: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30) }; }).filter((x) => x.h > 0 && (x.h < (innerWidth < 600 ? 43.5 : 35.5) || x.w < (innerWidth < 600 ? 43.5 : 35.5)));   // §7 : 44 px AU DOIGT ; 36 px à la souris
  return { etat: a('data-lot-suivi'), prix: a('data-lot-prix'), recupere: a('data-lot-recupere'), rembourse: a('data-lot-rembourse'), benefice: a('data-lot-benefice'), cases: a('data-lot-cases'), remplies: a('data-lot-remplies'),
    vendus: a('data-lot-vendus'), tuiles, petits, deborde: document.documentElement.scrollWidth - innerWidth, grand: ((f.querySelector('[data-lot-grand]') || {}).textContent || '').replace(/\s+/g, ' '), texte: (f.textContent || '').replace(/\s+/g, ' ').slice(0, 700) };
};
const lire = (pg, k) => pg.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (_) { return null; } }, k);
const toucher = (pg, sel) => pg.evaluate((sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); const b = e && (e.matches('button') ? e : e.querySelector('button') || e); if (b) { b.scrollIntoView({ block: 'center' }); b.click(); return true; } return false; }, sel);
async function montrerFinalises(pg) {
  await toucher(pg, '[data-av-pastille="termines"]');
  return attendre(pg, (tx) => !!document.querySelector(`[data-av-tuile="${tx}"]`), 20000, TX_A);
}
async function ouvrirLot(pg, tx) {
  await toucher(pg, `[data-av-tuile="${tx}"]`);
  return attendre(pg, (tx) => { const f = document.querySelector('[data-lot-suivi]'); return !!f && f.getAttribute('data-lot-suivi') === 'lu' && f.getAttribute('data-lot-tx') === tx; }, 30000, tx);
}
const fermerFeuille = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); };

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const v of VUES) {
      const [Ws, theme] = v.split(':'); const W = Number(Ws), tel = W < 600, sombre = theme === 'sombre';
      const nom = (x) => path.join(SHOTS, `lots-achetes-${W}-${theme}-${x}.png`);
      console.log(`\n── Suivi des lots · ${W} · ${theme}`);
      const A = await ouvrir(nav, { W: tel ? 390 : 1512, sombre, b: baseLots(), url: '/?tab=achats', dsf: DSF });
      const pg = A.pg;
      await attendre(pg, () => !!document.querySelector('[data-av-pastille="termines"]'), 45000);
      dit(await montrerFinalises(pg), 'Achats (Finalisés) montre le lot');
      // R — la rangée.
      // (30 déc., maquette approuvée par Julien, docs/passation/2026-12-30-achats-une-rangee.md : « un design pour tout ») Un lot n'a plus sa
      // rangée à part (« Lot de 4 · Nike », la barre) : UNE ligne par article, comme les autres achats ; l'argent revenu se lit dans sa feuille (F).
      await attendre(pg, (tx) => { const r = document.querySelector(`[data-av-tuile="${tx}"]`); return !!r && r.querySelectorAll('[data-ra-article]').length === 3 && /\+1/.test(r.textContent || ''); }, 40000, TX_A);
      const rg = await pg.evaluate(([a, s]) => { const r = document.querySelector(`[data-av-tuile="${a}"]`), q = document.querySelector(`[data-av-tuile="${s}"]`);
        return { t: r ? (r.textContent || '').replace(/\s+/g, ' ') : '', arts: r ? [...r.querySelectorAll('[data-ra-article]')].map((e) => e.textContent.replace(/\s+/g, ' ')) : [], vignettes: r ? r.querySelectorAll('[data-ra-photo] .ra-vi').length : 0,
          prix: r ? r.querySelectorAll('[data-ra-prix="lu"]').length : 0, num: r ? [...r.querySelectorAll('[data-ra-num]')].map((e) => e.getAttribute('data-ra-num')) : null, simple: !!(q && (q.querySelector('[data-ra-article]') || q.querySelector('.ra-vi'))) }; }, [TX_A, TX_SIMPLE]);
      dit(rg.arts.length === 3 && /Air Max 90 blanc · 42/.test(rg.arts[0]) && /Air Force 1 blanc · 43/.test(rg.arts[1]) && /Dunk Low gris · 41/.test(rg.arts[2]) && /\+1/.test(rg.t), 'R une ligne par article (titre · taille), le 4e dit « +1 »', rg);
      dit(rg.prix === 1 && /300,00 €/.test(rg.t) && !/75,00|100,00/.test(rg.t) && rg.vignettes === 2 && !/Reçu attendu/.test(rg.t) && !/paire/i.test(rg.t), 'R le prix du lot, entier, écrit une fois ; deux vignettes ; ni « Reçu attendu » ni « paire »', rg);
      dit(rg.num && rg.num.length === 0, 'R un lot porte plusieurs N° : jamais celui d’un seul article présenté comme le sien', rg.num);
      // R — rien ne déborde : le prix entier, la taille jamais coupée.
      const geo = await pg.evaluate((tx) => { const r = document.querySelector(`[data-av-tuile="${tx}"]`); if (!r) return null; const b = r.getBoundingClientRect(), dans = (e) => { const x = e.getBoundingClientRect(); return x.left >= b.left - 1 && x.right <= b.right + 1 && x.top >= b.top - 1 && x.bottom <= b.bottom + 1; };
        const v = r.querySelector('[data-ra-prix]'), tailles = [...r.querySelectorAll('.ra-taille')];
        return { prix: !!v && dans(v) && v.scrollWidth <= v.clientWidth + 1, tailles: tailles.length, taillesOk: tailles.every((e) => dans(e) && e.scrollWidth <= e.clientWidth + 1), photos: [...r.querySelectorAll('.ra-vi')].every(dans), page: document.documentElement.scrollWidth - innerWidth }; }, TX_A);
      dit(geo && geo.prix && geo.tailles === 3 && geo.taillesOk && geo.photos && geo.page <= 0, 'R aucun débordement : prix entier, tailles entières, vignettes dans la rangée', geo);
      dit(!rg.simple, 'R l’achat simple : ni lignes d’articles ni pile de photos');
      await pg.locator(`[data-av-tuile="${TX_A}"]`).first().screenshot({ path: nom('rangee') }).catch(() => {});
      // F — la feuille.
      dit(await ouvrirLot(pg, TX_A), 'F toucher la rangée ouvre le suivi du lot');
      await pg.waitForTimeout(900);
      let m = await pg.evaluate(mesure);
      const heros = await pg.evaluate(() => { const g = document.querySelector('[data-lot-grand]'); if (!g) return null; const r = g.getBoundingClientRect(); return { haut: Math.round(r.top), bas: Math.round(r.bottom), h: innerHeight }; });
      dit(heros && heros.haut >= 0 && heros.bas <= heros.h, 'F le grand chiffre est dans la fenêtre à l’ouverture', heros);
      const types = m ? m.tuiles.map((t) => t.type + ':' + t.cases).join(',') : '';
      dit(types === 'ensemble:1+2,article:3,article:4', 'F la grille : « Cases 1 et 2 » en UNE tuile, case 3, case 4', types);
      dit(m && m.recupere === '16000' && m.prix === '30000' && /160 €/.test(m.grand) && /sur 300 €/.test(m.texte) && /Encore 140 € pour rembourser le lot/.test(m.texte), 'F « 160 € », « sur 300 € », « Encore 140 € pour rembourser le lot » (la vente groupée comptée UNE fois)', m && { r: m.recupere, g: m.grand });
      const large = m && m.tuiles.find((t) => t.type === 'ensemble'), carre = m && m.tuiles.find((t) => t.type === 'article');
      dit(large && carre && large.w > carre.w * 1.8 && Math.abs(carre.w - carre.h) <= 2 && /160,00 € reçus/.test(m.texte), 'F tuiles carrées ; la vente groupée en tuile LARGE « 160,00 € reçus »', { large, carre });
      dit(m && m.tuiles.some((t) => t.cle === 'f:' + ATT.enLigne && t.etat === 'enLigne') && m.tuiles.some((t) => t.cle === 'f:6990000001' && t.etat === 'pasEnLigne'), 'F case 3 en ligne, case 4 pas en ligne');
      const titres = await pg.evaluate(() => [...document.querySelectorAll('[data-lot-suivi] [data-lot-article-titre]')].map((e) => { const p = e.parentElement.querySelector('.n-lot-tuile-photo'), t = e.getBoundingClientRect(), f = p && p.getBoundingClientRect(); return { t: e.textContent, haut: Math.round(t.top), photoBas: f ? Math.round(f.bottom) : null, photoH: f ? Math.round(f.height) : 0 }; }));
      dit(titres.length === 2 && titres.every((x) => x.photoBas != null && x.photoBas <= x.haut + 1 && x.photoH >= 60), 'F le titre de chaque article se lit en entier, SOUS sa photo (jamais couvert)', titres);
      dit(m && m.benefice === '' && !/Bénéfice/.test(m.texte) && !/Diviser|paire/i.test(m.texte), 'F pas de bénéfice tant qu’il n’est pas connu ; ni « Diviser » ni « paire »', m && m.texte.slice(0, 300));
      dit(m && !m.petits.length && m.deborde <= 0, 'G cibles de 44 px au doigt, aucun débordement', m && { p: m.petits.slice(0, 4), d: m.deborde });
      // M — « Modifier » : 5 cases.
      await toucher(pg, '[data-lot-modifier]');
      await attendre(pg, () => !!document.querySelector('[data-lot-cases-plus]'), 8000);
      await toucher(pg, '[data-lot-cases-plus]');
      await pg.waitForTimeout(200);
      await toucher(pg, '[data-lot-cases-ok]');
      const cinq = await attendre(pg, () => { const f = document.querySelector('[data-lot-suivi]'); return !!f && f.getAttribute('data-lot-cases') === '5' && !!f.querySelector('[data-lot-tuile="vide"][data-lot-case="5"]'); }, 10000);
      await attendre(pg, (tx) => { try { return Number((JSON.parse(localStorage.getItem('vrm_lots_declares') || '{}') || {})[tx]) === 5; } catch (_) { return false; } }, 8000, TX_A);
      const decl5 = ((await lire(pg, 'vrm_lots_declares')) || {})[TX_A];
      dit(cinq && Number(decl5) === 5, 'M « Modifier » ⇒ 5 cases (rangé), la case 5 vide « à relier »', { cinq, decl5 });
      await pg.waitForTimeout(600);
      await pg.screenshot({ path: nom('feuille') });
      await pg.evaluate(() => { const g = document.querySelector('[data-lot-grille]'); if (g) g.scrollIntoView({ block: 'start' }); });
      await pg.waitForTimeout(300);
      await pg.screenshot({ path: nom('feuille-cases') });
      // L — « Relier la case 5 ».
      await toucher(pg, '[data-lot-tuile="vide"][data-lot-case="5"]');
      const rel = await attendre(pg, () => !!document.querySelector('[data-lot-relier="5"]') && !!document.querySelector('[data-lot-libre]'), 8000);
      await pg.waitForTimeout(500);
      const l1 = await pg.evaluate(() => ({ sur: [...document.querySelectorAll('[data-lot-libre-sur="1"]')].map((e) => e.getAttribute('data-lot-libre')), n: document.querySelector('[data-lot-sans-lot]') && document.querySelector('[data-lot-sans-lot]').getAttribute('data-lot-sans-lot'),
        ok: (document.querySelector('[data-lot-relier-ok]') || { getAttribute: () => 'x' }).getAttribute('data-lot-relier-ok') }));
      dit(rel && l1.sur.join(',') === '6990000099', 'L « Du même achat » : l’article à la photo exacte de l’achat, badge « Sûr »', l1);
      dit(Number(l1.n) >= 50 && l1.ok === '', 'L « Tes articles sans lot » listés, « Relier » attend un choix', l1);
      const avantChoix = await pg.evaluate(() => { const f = document.querySelector('[data-lot-relier]'); return f ? (f.textContent.match(/Choisis un article/g) || []).length : -1; });
      dit(avantChoix === 1, 'L « Choisis un article » écrit UNE fois (le bouton seul)', avantChoix);
      const doublons = await pg.evaluate(() => [...document.querySelectorAll('[data-lot-sans-lot] [data-lot-libre]')].slice(0, 12).filter((e) => { const t = (e.textContent || ''); const m = /taille (\S+)/.exec(t); return m && t.split(m[1]).length > 2; }).length);
      dit(doublons === 0, 'L la taille n’est pas répétée à côté du N° quand le titre la dit', doublons);
      await pg.screenshot({ path: nom('relier') });
      await pg.locator('[data-lot-chercher]').fill('9207').catch(() => {});
      await pg.waitForTimeout(300);
      const nf = await pg.evaluate(() => [...document.querySelectorAll('[data-lot-sans-lot] [data-lot-libre]')].map((e) => e.getAttribute('data-lot-libre')));
      dit(nf.length === 1 && nf[0] === '6990001007', 'L la recherche « 9207 » ne garde que le N° 9207 parmi 50 articles identiques', nf);
      await pg.locator('[data-lot-chercher]').fill('').catch(() => {});
      await toucher(pg, '[data-lot-libre="6990000099"]');
      await pg.waitForTimeout(300);
      const bouton = await pg.evaluate(() => (document.querySelector('[data-lot-relier-ok]') || {}).textContent || '');
      dit(/Relier N° 9148/.test(bouton), 'L le bouton plein dit « Relier N° 9148 »', bouton);
      await pg.screenshot({ path: nom('relier-choisi') });
      await toucher(pg, '[data-lot-relier-ok]');
      const pose = await attendre(pg, () => { try { const f = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}')['6990000099']; return !!(f && String(f.buyFromId) === '77000000011'); } catch (_) { return false; } }, 10000);
      const f9 = ((await lire(pg, 'vinted_annonce_numeros')) || {})['6990000099'] || {};
      dit(pose && f9.buyFrom && f9.buyFrom.lotCase === 5 && f9.buyFrom.lot === true && (f9.buyPrice == null || f9.buyPrice === ''), 'L relié en case 5, SANS prix d’achat', { b: f9.buyFrom, p: f9.buyPrice });
      await attendre(pg, () => { const f = document.querySelector('[data-lot-suivi]'); return !!f && f.getAttribute('data-lot-remplies') === '5'; }, 15000);
      m = await pg.evaluate(mesure);
      dit(m && m.remplies === '5' && m.cases === '5', 'L la feuille : 5 cases sur 5', m && { r: m.remplies, c: m.cases });
      // A — la fiche de l'article de la case 3.
      await toucher(pg, `[data-lot-article="f:${ATT.enLigne}"]`);
      const fiche = await attendre(pg, () => !!document.querySelector('[data-fd-lot]'), 20000);
      await pg.waitForTimeout(800);
      const fd = await pg.evaluate(() => ((document.querySelector('[data-fd-lot]') || {}).textContent || '').replace(/\s+/g, ' '));
      dit(fiche && /Lot de 5 · Nike/.test(fd) && /Case 3/.test(fd) && /compté dans le lot/.test(fd), 'A la fiche : « Lot de 5 · Nike — Case 3 », « Prix d’achat — compté dans le lot »', fd);
      await pg.evaluate(() => { const e = document.querySelector('[data-fd-lot]'); if (e) e.scrollIntoView({ block: 'center' }); });
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: nom('fiche') });
      await fermerFeuille(pg); await fermerFeuille(pg); await fermerFeuille(pg);
      // B — le lot remboursé.
      await montrerFinalises(pg);
      const ob = await ouvrirLot(pg, TX_B);
      await pg.waitForTimeout(800);
      const mb = await pg.evaluate(mesure);
      dit(ob && mb && mb.rembourse === '1' && mb.benefice === '2500' && /Remboursé ✓/.test(mb.texte) && /Bénéfice \+25 €/.test(mb.texte), 'B lot B : « Remboursé ✓ », « Bénéfice +25 € » (75 € reçus − 50 €)', mb && { r: mb.rembourse, b: mb.benefice, t: mb.texte.slice(0, 160) });
      await pg.screenshot({ path: nom('rembourse') });
      dit(!A.erreurs.length, 'G aucune erreur de page', A.erreurs.slice(0, 3));
      await A.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.stack || e).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} ✅ · ${ko} ❌   (captures : ${SHOTS})`);
  process.exit(ko ? 1 : 0);
})();
