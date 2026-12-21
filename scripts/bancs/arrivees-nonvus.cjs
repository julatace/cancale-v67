// ═════════════════════════════════════════════════════════════════════════════
//  BANC « PAS ENCORE VU » (21 déc.) — Julien : « dès qu'on a des nouvelles données qu'on n'avait toujours pas vues, ça doit être
//  en surbrillance. Que ce soit nouveau compte Vinted, nouvel achat, nouvelle vente, nouveau message, etc. »
//  La règle (src/arrivees/arrivees.js, src/arrivees/Arrivees.jsx) : une nouveauté reste « Nouveau » (voile + étiquette) jusqu'à ce
//  que SA rangée ait été VUE (moitié visible ~1 s, ou ouverte) ; ouvrir VRM ou l'onglet ne vaut jamais « vu ». La mémoire
//  `vrm_nonvus` voyage avec la ligne `main` (SYNC_KEYS) : vue sur un appareil, vue sur l'autre. Une relecture identique ne
//  rallume rien ; la première lecture d'une source sur un appareil est silencieuse.
//  Vrai `dist/`, vendeur INVENTÉ (`_base-volume.cjs`), aucune donnée réelle ; la ligne `main` est GARDÉE entre les deux appareils
//  (`_base-ecritures.cjs` `routeMain` : PATCH conditionnel sur `rev`, comme la vraie base).
//  LA MATRICE (sorte × source) :
//     achats   : Vinted (journal + commandes) · Kops (`_tiers_t3`) · V-Tools (`_tiers_t2`)
//     annonces : Vinted (journal + dressing)
//     ventes   : Vinted (bordereau du journal)
//     messages : Vinted (journal + boîte) · Kops (`messages_tiers_t3`)
//     comptes  : Kops (compte d'achat) · Vinted (un compte de plus dans Mes comptes)
//   chaque case : N nouveau ⇒ surligné (et compté sur son onglet) · O ouvrir l'onglet ne suffit pas · V vue à l'écran ⇒ effacée ·
//   R rechargé ⇒ toujours effacée · D l'autre appareil ⇒ effacée là-bas aussi (et ce qu'il n'a pas vu y est surligné) ·
//   I relecture identique ⇒ rien.
//  Vues : `VUES=tel-sombre,ordi-sombre` (A = la 1re, B = la 2e). `SORTIE=` (captures). `BANC_DIST=` : rouge sur main.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const { routeMain } = require('./_base-ecritures.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'arrivees-nonvus');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const { dit, fin } = B.journal('arrivees-nonvus');
const H = 3600000;
const iso = (ms) => new Date(ms).toISOString();
const EX = path.join(B.R, 'public', 'exemple');
const PHOTOS = fs.readdirSync(EX).filter((f) => /-400\.webp$/.test(f)).slice(0, 8);
const LIGNE_K = 'harvest_0000banc_achats_tiers_t3', LIGNE_KM = 'harvest_0000banc_messages_tiers_t3', LIGNE_V = 'harvest_0000banc_achats_tiers_t2';
const CPT = '77100000001', CPT2 = '77100000002';

const achatTiers = (tx, i, T, cpt = CPT) => ({ tx: String(tx), items: [String(880000 + i)], cle: 'tx:' + tx, compte: 'achat_banc', compteId: cpt, titre: ['Nike Dunk Low taille 42', 'Asics Gel-Lyte III taille 41', 'Adidas Gazelle taille 40', 'Puma Suede taille 43'][i % 4],
  prixC: 4000 + i * 500, totalC: 4300 + i * 500, devise: 'EUR', statut: 'En cours', commandee: iso(T - (i + 2) * H), photo: `https://images1.vinted.net/t/k${i}/f800/p.jpeg?s=abc`, vuLe: iso(T - 60000) });
function base() {
  const b = B.fabriquer({ comptes: 2 });
  const c = String(b.accounts[0].vinted_user_id); b.compte = c;
  const T = Date.now();
  b.rows.push({ id: 'capte_journal_aaaaaaaaaaaaaaaa', data: { e: [{ p: 'vinted', c, s: 'ventes', id: '91000000001', t: T - 26 * H }, { p: 'vinted', c, s: 'achats', id: '91000000002', t: T - 25 * H }] } });
  const ka = {}; for (let i = 0; i < 2; i++) { const tx = 88100000000 + i; ka['tx:' + tx] = achatTiers(tx, i, T); }
  b.rows.push({ id: LIGNE_K, updated_at: iso(T - 60000), data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: iso(T - 60000), achats: ka, comptes: { ['id:' + CPT]: { pseudo: 'achat_banc', id: CPT, etat: '' } }, ecartes: {} } });
  const va = {}; { const tx = 88200000000; va['tx:' + tx] = achatTiers(tx, 2, T); }
  b.rows.push({ id: LIGNE_V, updated_at: iso(T - 60000), data: { type: 'achats_tiers', outil: 't2', v: 1, capturedAt: iso(T - 60000), achats: va, comptes: {}, ecartes: {} } });
  b.rows.push({ id: LIGNE_KM, updated_at: iso(T - 60000), data: { capturedAt: iso(T - 60000), conversations: {
    '55100000001': { id: '55100000001', compte: 'achat_banc', autre: 'vendeuse_a', texte: 'Bonjour, c’est envoyé', maj: iso(T - 5 * H) },
    '55100000002': { id: '55100000002', compte: 'achat_banc', autre: 'vendeur_b', texte: 'Merci !', maj: iso(T - 7 * H) } } } });
  return b;
}
const ligne = (b, id) => b.rows.find((r) => r.id === id);
// Pendant l'absence : une nouveauté de CHAQUE case de la matrice.
function apres(b) {
  const c = b.compte, T = Date.now(), j = ligne(b, 'capte_journal_aaaaaaaaaaaaaaaa').data.e;
  const txA = '99100000000';
  ligne(b, `harvest_${c}_orders_purchased`).data.payload.my_orders.unshift({ transaction_id: Number(txA), conversation_id: 99200000000, title: 'Nike Dunk Low Panda taille 42', price: { amount: '64.0', currency_code: 'EUR' },
    status: 'Colis en cours d\'acheminement', date: iso(T - 20 * 60000), photo: { url: 'https://images1.vinted.net/t/a0/f800/p.jpeg?s=abc' } });
  j.push({ p: 'vinted', c, s: 'achats', id: txA, t: T - 8 * 60000 });
  const idI = '99300000000';
  const items = ligne(b, `harvest_${c}_listings`).data.payload.items;
  items.unshift({ id: Number(idI), title: 'New Balance 550 blanche taille 43', brand_title: 'X', size_title: '43', status: 'Très bon état', price: { amount: '75.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false,
    favourite_count: 0, view_count: 1, created_at_ts: iso(T - 10 * 60000), photo: { url: 'https://images1.vinted.net/t/i0/f800/p.jpeg?s=abc' } });
  ligne(b, `harvest_${c}_listings`).data.nItems = items.length;
  j.push({ p: 'vinted', c, s: 'annonces', id: idI, t: T - 5 * 60000 });
  const txV = '99400000000';
  ligne(b, `harvest_${c}_orders_sold`).data.payload.my_orders.unshift({ transaction_id: Number(txV), title: 'Nike Air Max 90 taille 42', price: { amount: '70.0', currency_code: 'EUR' }, status: 'Le paiement a été validé', date: iso(T - 30 * 60000),
    item_id: 99500000000, transaction_user_status: 'needs_action', photo: { url: 'https://images1.vinted.net/t/v0/f800/v.jpeg?s=abc' } });
  b.rows.push({ id: `harvest_${c}_label_${txV}`, data: { tx: txV, item: '99500000000', capturedAt: iso(T - 5 * 60000), pdfB64: 'JVBERi0' + 'x'.repeat(2000) } });
  j.push({ p: 'vinted', c, s: 'bordereaux', id: txV, t: T - 4 * 60000 });
  const inbox = ligne(b, `harvest_${c}_inbox`).data.payload.conversations;
  const conv = String(inbox[0].id);
  inbox[0].updated_at = iso(T - 3 * 60000); inbox[0].unread = true; inbox[0].description = 'Elle est encore dispo ?';
  j.push({ p: 'vinted', c, s: 'messages', id: conv, t: T - 3 * 60000 });
  const txK = '88100000010';
  ligne(b, LIGNE_K).data.achats['tx:' + txK] = achatTiers(txK, 3, T);
  ligne(b, LIGNE_K).data.comptes['id:' + CPT2] = { pseudo: 'achat_deux', id: CPT2, etat: '' };
  const txT = '88200000010';
  ligne(b, LIGNE_V).data.achats['tx:' + txT] = achatTiers(txT, 1, T);
  const convK = '55100000009';
  ligne(b, LIGNE_KM).data.conversations[convK] = { id: convK, compte: 'achat_banc', autre: 'vendeur_neuf', texte: 'Il est encore dispo', maj: iso(T - 60000) };
  const nv = { ...b.accounts[1], vinted_user_id: 66600000001, username: 'compte_neuf_banc', id: 'acct-banc-neuf' };
  b.accounts.push(nv);
  for (const id of [`harvest_${c}_orders_purchased`, `harvest_${c}_orders_sold`, `harvest_${c}_listings`, `harvest_${c}_inbox`, `harvest_${c}_label_${txV}`, 'capte_journal_aaaaaaaaaaaaaaaa', LIGNE_K, LIGNE_V, LIGNE_KM]) {
    const r = ligne(b, id); if (r.data.capturedAt) r.data.capturedAt = iso(T - 60000); r.updated_at = iso(T - 60000);
  }
  return { txA, idI, txV, conv, txK, txT, convK, cptV: String(nv.vinted_user_id) };
}

// L'identité de chaque rangée surlignée (pas encore effacée).
const surlignes = (pg) => pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-vrm-nouveau]')].filter((e) => !e.hasAttribute('data-vrm-nouveau-fin')).map((e) =>
  e.getAttribute('data-kops-conv') || e.getAttribute('data-conv') || e.getAttribute('data-av-tuile') || e.getAttribute('data-av-rangee-tx') || e.getAttribute('data-eg-article') || e.getAttribute('data-vn-rang') || e.getAttribute('data-adist-compte') || '?'))]).catch(() => []);
const nombres = (pg) => pg.evaluate(() => { const o = {}; for (const sp of document.querySelectorAll('[data-nav-entree] .vrm-arr-n')) { const e = sp.closest('[data-nav-entree]'); const r = e.getBoundingClientRect(); if (r.width > 0) o[e.getAttribute('data-nav-cible') || e.getAttribute('data-nav-entree')] = Number(sp.getAttribute('data-arrivees-n')); } return o; }).catch(() => ({}));
const nonVus = (pg) => pg.evaluate(() => { try { const o = JSON.parse(localStorage.getItem('vrm_nonvus') || 'null'); return o ? { n: Object.values(o.n || {}).map((e) => `${e.p}:${e.s}:${e.id}`), v: Object.keys(o.v || {}) } : null; } catch (_) { return null; } }).catch(() => null);
const couche = (pg) => pg.evaluate(() => !!document.querySelector('[data-arrivees]')).catch(() => false);
async function rouvrir(pg, ICI, tab) {
  await pg.evaluate(() => { try { sessionStorage.setItem('banc_reouverture', '1'); } catch (_) {} }).catch(() => {});
  await pg.goto(`${ICI}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('.vrm-main, main', { timeout: 60000 }).catch(() => {});
}
const aller = async (pg, tab, ms = 2500) => { await pg.evaluate((t) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t })); } catch (_) {} }, tab); await pg.waitForTimeout(ms); };
async function attendreSurlignes(pg, voulu, ms = 9000) { const t0 = Date.now(); let s = []; while (Date.now() - t0 < ms) { s = await surlignes(pg); if (voulu.every((x) => s.some((y) => String(y) === x || String(y).endsWith(':' + x)))) return s; await pg.waitForTimeout(250); } return s; }
// Amène la rangée au milieu de l'écran et la laisse 1,8 s (la règle : moitié visible ~1 s).
async function regarder(pg, sel) {
  const ok = await pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.scrollIntoView({ block: 'center' }); return true; }, sel).catch(() => false);
  await pg.waitForTimeout(1800);
  return ok;
}
const contient = (l, x) => Array.isArray(l) && l.includes(x);
// La capture montre la première rangée « Nouveau » (au milieu de l'écran), pas le haut de la liste.
async function capture(pg, nom) {
  await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-vrm-nouveau]')].find((x) => !x.hasAttribute('data-vrm-nouveau-fin')); if (e) e.scrollIntoView({ block: 'center' }); }).catch(() => {});
  await pg.waitForTimeout(350);
  await pg.screenshot({ path: path.join(SORTIE, nom) }).catch(() => {});
}

async function appareil(nav, vue, b, etat) {
  const { ctx, pg, J } = await B.ouvrir(nav, vue, b);
  let k = 0;
  await pg.route(/images\d*\.vinted\.net/, (r) => r.fulfill({ path: path.join(EX, PHOTOS[(k++) % PHOTOS.length]), contentType: 'image/webp' }));
  // La ligne `main` se souvient de ce qu'on y écrit (les deux appareils lisent la même).
  await pg.route('**/rest/v1/app_data**', async (route) => {
    // La sonde du cloisonnement (`select=owner&limit=…`) : la colonne `owner` existe, comme en production.
    const u = decodeURIComponent(route.request().url());
    if (route.request().method() === 'GET' && /[?&]select=owner(&|$)/.test(u) && /[?&]limit=/.test(u)) return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '[{"owner":"banc"}]' }).catch(() => {});
    const rep = routeMain(route.request(), etat);
    if (!rep) return route.fallback();
    // La ligne lue porte SON vendeur (`select=owner,…`), comme la vraie base : sans lui, l'app ne la prend pas pour la sienne.
    const own = (/[?&]owner=eq\.([^&]+)/.exec(u) || [])[1];
    if (route.request().method() === 'GET' && Array.isArray(rep.body) && own && /[?&]select=[^&]*owner/.test(u)) rep.body = rep.body.map((r) => ({ owner: own, ...r }));
    return route.fulfill({ status: rep.status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof rep.body === 'string' ? rep.body : JSON.stringify(rep.body) }).catch(() => {});
  });
  // La base cloisonnée (comme en production) : sans elle, l'app n'envoie jamais la ligne `main` (src/App.jsx `cloudPush`).
  await pg.addInitScript(() => { try { localStorage.setItem('schema_cloisonne', '1'); if (sessionStorage.getItem('banc_reouverture') === '1') sessionStorage.clear(); } catch (_) {} });
  return { ctx, pg, J };
}

(async () => {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  const [vA, vB] = [VUES[0], VUES[1] || VUES[0]];
  const b = base();
  const mainRow = (b.main || []).find((r) => r.id === 'main') || null;
  const etat = { main: mainRow ? mainRow.data : null, maj: mainRow ? mainRow.updated_at : null, ecritures: [] };
  let A = null, Bd = null;
  try {
    A = await appareil(nav, vA, b, etat);
    const pg = A.pg;
    // ── Première lecture de chaque source sur A : silencieuse ─────────────────────────────────────────────
    await B.demarrer(pg, ICI, 'journee');
    await pg.waitForTimeout(3500);
    for (const t of ['messages', 'vintedaccounts', 'achats', 'ventes']) await aller(pg, t, 3500);
    const nv0 = await nonVus(pg);
    dit(vA, 'premières lectures : rien n’est « pas vu » (aucune avalanche)', !nv0 || nv0.n.length === 0, JSON.stringify(nv0));
    // ── Pendant l'absence : une nouveauté par case ──────────────────────────────────────────────────────────
    const X = apres(b);
    await rouvrir(pg, ICI, 'journee');
    await pg.waitForTimeout(9000);
    const nv1 = await nonVus(pg);
    const attendu = { 'achats·Vinted': `vinted:achats:${X.txA}`, 'achats·Kops': `kops:achats:${X.txK}`, 'achats·V-Tools': `vtools:achats:${X.txT}`, 'annonces·Vinted': `vinted:annonces:${X.idI}`,
      'ventes·Vinted': `vinted:bordereaux:${X.txV}`, 'messages·Vinted': `vinted:messages:${X.conv}`, 'comptes·Kops': `kops:comptes:${CPT2}` };
    // (Les conversations Kops ne sont lues qu'à l'ouverture de Messages : leur case se joue là.)
    for (const [cas, cle] of Object.entries(attendu)) dit(vA, `N ${cas} : arrivé ⇒ « pas encore vu »`, nv1 && nv1.n.includes(cle), nv1 && nv1.n.join(' '));
    const n1 = await nombres(pg);
    dit(vA, 'N : chaque onglet compte SES rangées pas vues (Achats 3 · Annonces 1 · Ventes 1)', n1.achats === 3 && n1.annonces === 1 && n1.ventes === 1, JSON.stringify(n1));
    await pg.screenshot({ path: path.join(SORTIE, `${vA}-1-nombres.png`) }).catch(() => {});
    // O : ouvrir un onglet et le quitter aussitôt ne vaut pas « vu ».
    await aller(pg, 'achats', 400); await aller(pg, 'journee', 1200);
    const nvO = await nonVus(pg);
    dit(vA, 'O : Achats ouvert puis quitté aussitôt — ses 3 achats restent « pas vus »', nvO && [X.txA, X.txK, X.txT].every((t) => nvO.n.some((x) => x.endsWith(':achats:' + t))), nvO && nvO.n.join(' '));
    // ── Achats : surlignés, puis vus ───────────────────────────────────────────────────────────────────────
    await aller(pg, 'achats', 600);
    const sA = await attendreSurlignes(pg, [X.txA, X.txK, X.txT]);
    for (const [cas, tx] of [['achats·Vinted', X.txA], ['achats·Kops', X.txK], ['achats·V-Tools', X.txT]]) dit(vA, `N ${cas} : « Nouveau » sur SA rangée`, contient(sA, tx), JSON.stringify(sA));
    await capture(pg, `${vA}-2-achats-nouveau.png`);
    for (const tx of [X.txA, X.txK, X.txT]) await regarder(pg, `[data-av-tuile="${tx}"]`);
    await pg.waitForTimeout(900);
    const sA2 = await surlignes(pg);
    for (const [cas, tx] of [['achats·Vinted', X.txA], ['achats·Kops', X.txK], ['achats·V-Tools', X.txT]]) dit(vA, `V ${cas} : vu à l’écran ⇒ effacé`, !contient(sA2, tx), JSON.stringify(sA2));
    // ── Annonces ───────────────────────────────────────────────────────────────────────────────────────────
    await aller(pg, 'annonces', 600);
    const sI = await attendreSurlignes(pg, ['vinted#' + X.idI], 12000);
    dit(vA, 'N annonces·Vinted : « Nouveau » sur SA rangée', contient(sI, 'vinted#' + X.idI), JSON.stringify(sI) + (contient(sI, 'vinted#' + X.idI) ? '' : ' ' + JSON.stringify(await pg.evaluate((id) => ({ dom: !!document.querySelector(`[data-eg-article="vinted#${id}"]`), n: document.querySelectorAll('[data-eg-article]').length, ecran: document.querySelector('#vrm-contenu')?.dataset.ecran || '' }), X.idI).catch(() => null))));
    await capture(pg, `${vA}-2b-annonces-nouveau.png`);
    await regarder(pg, `[data-eg-article="vinted#${X.idI}"]`);
    await pg.waitForTimeout(900);
    dit(vA, 'V annonces·Vinted : vue ⇒ effacée', !contient(await surlignes(pg), 'vinted#' + X.idI));
    // ── Messages : Kops (Vinted gardé pour l'autre appareil s'il n'est pas à l'écran) ──────────────────────────
    await aller(pg, 'messages', 600);
    const sM = await attendreSurlignes(pg, [X.convK], 12000);
    dit(vA, 'N messages·Kops : « Nouveau » sur SA conversation', contient(sM, X.convK), JSON.stringify(sM));
    await pg.waitForTimeout(1200);   // la sauvegarde attend 500 ms avant d'atteindre le navigateur
    const nvK = await nonVus(pg);
    dit(vA, 'N messages·Kops : arrivé ⇒ « pas encore vu » (ou déjà vu, sa rangée à l’écran)', nvK && (nvK.n.includes(`kops:messages:${X.convK}`) || nvK.v.includes(`kops|conv|${X.convK}`)), nvK && JSON.stringify(nvK).slice(0, 300));
    const nvM = await nonVus(pg);
    dit(vA, 'N messages·Vinted : arrivé ⇒ « pas encore vu » (ou déjà vu, sa rangée à l’écran)', nvM && (nvM.n.includes(`vinted:messages:${X.conv}`) || nvM.v.some((k) => k.includes('|conv|' + X.conv))), nvM && JSON.stringify(nvM).slice(0, 300));
    await capture(pg, `${vA}-3-messages-nouveau.png`);
    await regarder(pg, `[data-kops-conv="${X.convK}"]`);
    await pg.waitForTimeout(900);
    dit(vA, 'V messages·Kops : vue ⇒ effacée', !contient(await surlignes(pg), X.convK));
    // ── Rechargé : ce qui a été vu reste effacé ; la vente (jamais montrée) reste comptée ───────────────────
    await pg.waitForTimeout(2500);   // les regards groupés partent (1,5 s)
    await rouvrir(pg, ICI, 'journee');
    await pg.waitForTimeout(6000);
    const nR = await nombres(pg);
    dit(vA, 'R : rechargé — Achats et Annonces à zéro, Ventes garde 1', !nR.achats && !nR.annonces && nR.ventes === 1, JSON.stringify(nR));
    dit(vA, 'I : relecture identique — aucune couche', !(await couche(pg)));
    await aller(pg, 'achats', 2500);
    const sR = await surlignes(pg);
    dit(vA, 'R : rechargé — aucun achat vu ne revient en « Nouveau »', ![X.txA, X.txK, X.txT].some((t) => sR.includes(t)), JSON.stringify(sR));
    const nvR = await nonVus(pg);
    dit(vA, 'I : relecture identique — rien de nouveau « pas vu »', nvR && !nvR.n.some((x) => /:achats:|:annonces:/.test(x)), nvR && nvR.n.join(' '));
    // ── L'autre appareil ─────────────────────────────────────────────────────────────────────────────────────
    const mainA = etat.main && etat.main.vrm_nonvus;
    if (process.env.DIAG) console.log('DIAG main', JSON.stringify(etat.ecritures.map((e) => e.meth + ':' + e.resultat)).slice(0, 400), A.J.lectures.filter((l) => /app_data\?/.test(l.u) && /owner|id=eq.main/.test(l.u)).map((l) => l.m + ' ' + l.u.slice(0, 100)).slice(0, 8));
    dit(vA, 'la ligne `main` porte « pas encore vu » (SYNC_KEYS)', !!(mainA && mainA.n && Object.values(mainA.n).some((e) => e.s === 'bordereaux')) && mainA.v && Object.keys(mainA.v).some((k) => k === 'achats|' + X.txA), JSON.stringify(mainA || null).slice(0, 300));
    Bd = await appareil(nav, vB, b, etat);
    await B.demarrer(Bd.pg, ICI, 'journee');
    await Bd.pg.waitForTimeout(5000);
    if (process.env.DIAG) console.log('DIAG B', JSON.stringify(await Bd.pg.evaluate(() => { try { return { nv: (localStorage.getItem('vrm_nonvus') || 'absent').slice(0, 200), capte: (localStorage.getItem('vrm_capte_vu') || 'absent').slice(0, 80), cl: localStorage.getItem('schema_cloisonne'), ecran: document.querySelector('#vrm-contenu')?.dataset.ecran || '' }; } catch (e) { return String(e); } }).catch((e) => String(e))), 'main:', JSON.stringify(etat.main && etat.main.vrm_nonvus).slice(0, 200), Object.keys(etat.main || {}).length);
    const nB = await nombres(Bd.pg);
    dit(vB, 'D : l’autre appareil — Ventes 1 (pas vue sur A), Achats et Annonces à zéro (vus sur A)', nB.ventes === 1 && !nB.achats && !nB.annonces, JSON.stringify(nB));
    await aller(Bd.pg, 'achats', 3000);
    const sB = await surlignes(Bd.pg);
    dit(vB, 'D : sur l’autre appareil, aucun achat vu sur A n’est surligné', ![X.txA, X.txK, X.txT].some((t) => sB.includes(t)), JSON.stringify(sB));
    await aller(Bd.pg, 'ventes', 600);
    const sV = await attendreSurlignes(Bd.pg, [X.txV], 12000);
    const rangV = sV.find((x) => String(x).includes(X.txV));
    dit(vB, 'N ventes·Vinted : sur l’autre appareil, « Nouveau » sur SA rangée', !!rangV, JSON.stringify(sV));
    await capture(Bd.pg, `${vB}-4-ventes-nouveau.png`);
    if (rangV) await regarder(Bd.pg, `[data-vn-rang="${rangV}"]`);
    await Bd.pg.waitForTimeout(2600);
    dit(vB, 'V ventes·Vinted : vue sur l’autre appareil ⇒ effacée', !(await surlignes(Bd.pg)).some((x) => String(x).includes(X.txV)));
    // A rechargé : la vente vue sur B n'est plus comptée ni surlignée sur A.
    await rouvrir(pg, ICI, 'journee');
    await pg.waitForTimeout(6000);
    const nD = await nombres(pg);
    dit(vA, 'D : vue sur l’autre appareil ⇒ plus comptée ici (Ventes 0)', !nD.ventes, JSON.stringify(nD));
    await aller(pg, 'ventes', 3500);
    dit(vA, 'D : vue sur l’autre appareil ⇒ plus surlignée ici', !(await surlignes(pg)).some((x) => String(x).includes(X.txV)));
    // ── Comptes : Kops et Vinted (Mes comptes) ───────────────────────────────────────────────────────────────
    await aller(pg, 'vintedaccounts', 600);
    const sC = await attendreSurlignes(pg, ['vinted:' + CPT2, 'vinted:' + X.cptV], 12000);
    dit(vA, 'N comptes·Kops : « Nouveau » sur le compte d’achat neuf', contient(sC, 'vinted:' + CPT2), JSON.stringify(sC));
    dit(vA, 'N comptes·Vinted : « Nouveau » sur le compte Vinted neuf', contient(sC, 'vinted:' + X.cptV), JSON.stringify(sC));
    await capture(pg, `${vA}-5-comptes-nouveau.png`);
    for (const id of [CPT2, X.cptV]) await regarder(pg, `[data-adist-compte="vinted:${id}"]`);
    await pg.waitForTimeout(900);
    const sC2 = await surlignes(pg);
    dit(vA, 'V comptes : vus ⇒ effacés', !contient(sC2, 'vinted:' + CPT2) && !contient(sC2, 'vinted:' + X.cptV), JSON.stringify(sC2));
    await pg.waitForTimeout(2500);
    await rouvrir(pg, ICI, 'vintedaccounts');
    await pg.waitForTimeout(6000);
    const sC3 = await surlignes(pg);
    dit(vA, 'R comptes : rechargé — toujours effacés', !contient(sC3, 'vinted:' + CPT2) && !contient(sC3, 'vinted:' + X.cptV), JSON.stringify(sC3));
    // ── Messages Vinted : vu sur A, vu sur B ─────────────────────────────────────────────────────────────────
    const err = [...A.J.erreurs, ...Bd.J.erreurs].filter((e) => /arrivees|Arrivees|nonvus|kops/i.test(e));
    dit(vA, 'aucune erreur des arrivées', err.length === 0, err.join(' · '));
  } catch (e) { dit(vA, 'le banc a pu jouer', false, String(e && e.stack || e).slice(0, 400)); }
  finally {
    if (A) await A.ctx.close().catch(() => {});
    if (Bd) await Bd.ctx.close().catch(() => {});
    await nav.close().catch(() => {}); srv.close();
  }
  process.exit(fin(SORTIE) ? 1 : 0);
})();
