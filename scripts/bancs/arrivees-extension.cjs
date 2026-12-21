// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LES ARRIVÉES » (20 déc.) — Julien : « quand on se reconnecte à l'application, et que l'extension pendant ce temps-là a
//  capté des informations, je veux une animation des achats qui sont arrivés […] avec le petit commentaire du robot et après […]
//  on voit tout ça se répartir dans les différents onglets […] dès qu'on est dans l'onglet qui correspond, on voit les dernières
//  choses qui ont été ajoutées, en surbrillance ».
//  Vrai `dist/`, vendeur INVENTÉ (`_base-volume.cjs`, 2 comptes), aucune donnée réelle. Le journal de l'extension a sa forme réelle
//  (`capte_journal_*` : `{ e: [{ p, c, s, id, t }] }`). Deux visites dans le MÊME navigateur (la mémoire de l'appareil) :
//   AVANT : les captures d'hier ⇒ la mémoire « vu » est posée en silence, aucune couche, aucun nombre ;
//   APRÈS : l'extension a rangé 2 achats, 3 annonces, 1 bordereau (lignes inventées, photos servies en local) ⇒
//     A1 la couche d'arrivée montre les 6 nouveautés et la phrase du robot (« 6 nouveautés ») ; ce n'est ni une feuille ni un
//        dialogue, elle ne se touche pas ; A2 les cartes portent leur photo (par identité) ; A3 elle s'en va seule ;
//     N  chaque onglet porte SON nombre : Achats 2, Annonces 3, Ventes 1 ;
//     S  Achats ouvert : exactement les 2 achats nouveaux surlignés (par leur n° de transaction), en tête de liste ;
//        6 s plus tard, plus rien de surligné, le nombre d'Achats parti, Annonces et Ventes gardent le leur ;
//     R  mouvement réduit : aucun vol (aucune couche), les nombres sont là.
//  Vues : `VUES=tel-sombre,ordi-sombre` (390 tactile sombre « comme Julien », 1512 sombre). `SORTIE=` (captures),
//  `FILM=1` : une suite d'images de l'animation (390). `BANC_DIST=<dist d'avant>` : rouge sur origin/main.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'arrivees-extension');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const FILM = !!process.env.FILM;
const { dit, fin } = B.journal('arrivees-extension');
const H = 3600000;
const EX = path.join(B.R, 'public', 'exemple');
const PHOTOS = fs.readdirSync(EX).filter((f) => /-400\.webp$/.test(f)).slice(0, 8);

function base() {
  const b = B.fabriquer({ comptes: 2 });
  const c = String(b.accounts[0].vinted_user_id);
  b.compte = c;
  const T0 = Date.now();
  b.rows.push({ id: 'capte_journal_aaaaaaaaaaaaaaaa', data: { e: [
    { p: 'vinted', c, s: 'ventes', id: '91000000001', t: T0 - 26 * H },
    { p: 'vinted', c, s: 'achats', id: '91000000002', t: T0 - 25 * H },
  ] } });
  return b;
}
// L'extension a rangé pendant l'absence : 2 achats, 3 annonces, 1 bordereau — dans les lignes ET dans le journal.
function apres(b) {
  const c = b.compte, T = Date.now();
  const ligne = (id) => b.rows.find((r) => r.id === id);
  const achats = ligne(`harvest_${c}_orders_purchased`).data.payload.my_orders;
  const items = ligne(`harvest_${c}_listings`).data.payload.items;
  const ventes = ligne(`harvest_${c}_orders_sold`).data.payload.my_orders;
  const nA = [], nI = [];
  for (let i = 0; i < 2; i++) {
    const tx = 99100000000 + i; nA.push(String(tx));
    achats.unshift({ transaction_id: tx, conversation_id: 99200000000 + i, title: ['Nike Dunk Low Panda taille 42', 'Asics Gel-Kayano 14 taille 41'][i], price: { amount: ['64.0', '88.0'][i], currency_code: 'EUR' },
      status: 'Colis en cours d\'acheminement', date: new Date(T - (20 + i) * 60000).toISOString(), photo: { url: `https://images1.vinted.net/t/a${i}/f800/p.jpeg?s=abc` } });
  }
  for (let i = 0; i < 3; i++) {
    const id = 99300000000 + i; nI.push(String(id));
    items.unshift({ id, title: ['New Balance 550 blanche taille 43', 'Adidas Samba OG taille 40', 'Jordan 1 Mid taille 44'][i], brand_title: 'X', size_title: '42', status: 'Très bon état',
      price: { amount: ['75.0', '90.0', '120.0'][i], currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, favourite_count: 0, view_count: 1,
      created_at_ts: new Date(T - (10 + i) * 60000).toISOString(), photo: { url: `https://images1.vinted.net/t/i${i}/f800/p.jpeg?s=abc` } });
  }
  ligne(`harvest_${c}_listings`).data.nItems = items.length;
  const txV = 99400000000;
  ventes.unshift({ transaction_id: txV, title: 'Nike Air Max 90 taille 42', price: { amount: '70.0', currency_code: 'EUR' }, status: 'Le paiement a été validé', date: new Date(T - 30 * 60000).toISOString(),
    item_id: 99500000000, transaction_user_status: 'needs_action', photo: { url: 'https://images1.vinted.net/t/v0/f800/v.jpeg?s=abc' } });
  b.rows.push({ id: `harvest_${c}_label_${txV}`, data: { tx: String(txV), item: '99500000000', capturedAt: new Date(T - 5 * 60000).toISOString(), pdfB64: 'JVBERi0' + 'x'.repeat(2000) } });
  // Écrites par l'extension (withOwner estampille `updated_at`, CLAUDE.md §4.3) : la date de capture ET la colonne.
  for (const id of [`harvest_${c}_orders_purchased`, `harvest_${c}_orders_sold`, `harvest_${c}_listings`, `harvest_${c}_label_${txV}`, 'capte_journal_aaaaaaaaaaaaaaaa']) { const r = ligne(id); if (r.data.capturedAt) r.data.capturedAt = new Date(T - 60000).toISOString(); r.updated_at = new Date(T - 60000).toISOString(); }
  const j = ligne('capte_journal_aaaaaaaaaaaaaaaa').data.e;
  nA.forEach((id, i) => j.push({ p: 'vinted', c, s: 'achats', id, t: T - (8 + i) * 60000 }));
  nI.forEach((id, i) => j.push({ p: 'vinted', c, s: 'annonces', id, t: T - (5 + i) * 60000 }));
  j.push({ p: 'vinted', c, s: 'bordereaux', id: String(txV), t: T - 4 * 60000 });
  return { nA, nI, txV };
}

const couche = (pg) => pg.evaluate(() => { const c = document.querySelector('[data-arrivees]'); if (!c) return null;
  return { mode: c.getAttribute('data-arrivees'), n: c.getAttribute('data-arrivees-n'), role: c.getAttribute('role'), cartes: [...c.querySelectorAll('[data-arr-carte]')].map((x) => ({ s: x.getAttribute('data-arr-carte'), tab: x.getAttribute('data-arr-onglet'), photo: x.getAttribute('data-arr-photo') })),
    robot: (c.querySelector('[data-arr-robot]') || {}).textContent || '', touche: getComputedStyle(c).pointerEvents, dialogue: !!c.closest('[role="dialog"],[aria-modal="true"],.n-feuille') }; }).catch(() => null);
const nombres = (pg) => pg.evaluate(() => { const o = {}; for (const sp of document.querySelectorAll('[data-nav-entree] .vrm-arr-n')) { const e = sp.closest('[data-nav-entree]'); const r = e.getBoundingClientRect(); if (r.width > 0) o[e.getAttribute('data-nav-cible') || e.getAttribute('data-nav-entree')] = Number(sp.getAttribute('data-arrivees-n')); } return o; }).catch(() => ({}));
const surlignes = (pg) => pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-vrm-nouveau]')].filter((e) => !e.hasAttribute('data-vrm-nouveau-fin')).map((e) => e.getAttribute('data-av-tuile') || e.getAttribute('data-av-rangee-tx') || e.getAttribute('data-eg-article') || e.getAttribute('data-vn-rang') || '?'))]).catch(() => []);

async function attendreCouche(pg, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const c = await couche(pg); if (c) return c; await pg.waitForTimeout(100); } return null; }

async function parcours(nav, vue, ICI, { reduit = false } = {}) {
  const b = base();
  const { ctx, pg, J } = await B.ouvrir(nav, vue, b);
  const nomV = vue + (reduit ? '-reduit' : '');
  try {
    if (reduit) await pg.emulateMedia({ reducedMotion: 'reduce' });
    let k = 0;
    await pg.route(/images\d*\.vinted\.net/, (r) => r.fulfill({ path: path.join(EX, PHOTOS[(k++) % PHOTOS.length]), contentType: 'image/webp' }));
    // AVANT
    await B.demarrer(pg, ICI, 'journee');
    await pg.waitForTimeout(5000);
    const vu = await pg.evaluate(() => { try { return localStorage.getItem('vrm_arrivees_vu'); } catch (_) { return null; } });
    dit(nomV, 'AVANT : la mémoire « vu » de l’appareil est posée en silence', Number(vu) > 0, vu);
    dit(nomV, 'AVANT : aucune couche d’arrivée, aucun nombre', !(await couche(pg)) && !Object.keys(await nombres(pg)).length);
    // APRÈS
    const { nA } = apres(b);
    // Une RÉOUVERTURE (après l'absence) : un onglet neuf n'a pas le cache de session de 3 min des listes
    // (`vrm_acct_cache`, sessionStorage) — le rechargement immédiat du banc l'aurait servi, comme une
    // réouverture dans les 3 min. Le localStorage (la mémoire « vu ») reste, comme dans la vraie vie.
    await pg.evaluate(() => { try { sessionStorage.setItem('banc_reouverture', '1'); } catch (_) {} });
    await pg.addInitScript(() => { try { if (sessionStorage.getItem('banc_reouverture') === '1') { sessionStorage.clear(); } } catch (_) {} });
    const tRecharge = Date.now();
    await pg.goto(`${ICI}/?tab=journee`, { waitUntil: 'domcontentloaded' });
    const film = [];
    const c = await attendreCouche(pg, 15000);
    if (FILM && c && !reduit) { for (let i = 0; i < 22; i++) { const f = path.join(SORTIE, `film-${nomV}-${String(i).padStart(2, '0')}.png`); await pg.screenshot({ path: f }).catch(() => {}); film.push(f); await pg.waitForTimeout(90); } }
    if (reduit) {
      dit(nomV, 'R : mouvement réduit — aucune couche d’arrivée (aucun vol)', !c, c && JSON.stringify(c));
    } else {
      dit(nomV, 'A1 : la couche d’arrivée montre les 6 nouveautés', !!c && c.mode === 'retour' && c.n === '6' && c.cartes.length === 6, c && JSON.stringify(c.cartes));
      const sortes = c ? c.cartes.map((x) => x.s).sort().join(',') : '';
      dit(nomV, 'A1 : 2 achats, 3 annonces, 1 bordereau', sortes === 'achats,achats,annonces,annonces,annonces,bordereaux', sortes);
      dit(nomV, 'A1 : la phrase du robot dit « 6 nouveautés »', !!c && /6 nouveautés/.test(c.robot), c && c.robot);
      dit(nomV, 'A1 : ni feuille ni dialogue, jamais touchable', !!c && c.role === 'status' && c.touche === 'none' && !c.dialogue, c && JSON.stringify({ role: c.role, pe: c.touche }));
      const onglets = c ? c.cartes.map((x) => x.s + '→' + x.tab).sort().join(',') : '';
      dit(nomV, 'A1 : chaque carte vole vers SON onglet', /achats→achats/.test(onglets) && /annonces→annonces/.test(onglets) && /bordereaux→ventes/.test(onglets), onglets);
      const ph = c ? c.cartes.filter((x) => x.photo === '1').length : 0;
      dit(nomV, `A2 : les cartes portent leur photo (${ph}/6)`, ph >= 5, ph);
      if (!film.length) await pg.waitForTimeout(1300);
      await pg.screenshot({ path: path.join(SORTIE, `${nomV}-1-couche.png`) }).catch(() => {});
      await pg.waitForTimeout(4500);
      dit(nomV, 'A3 : la couche s’en va seule', !(await couche(pg)));
    }
    if (reduit) await pg.waitForTimeout(3000);
    const n = await nombres(pg);
    dit(nomV, 'N : Achats 2 · Annonces 3 · Ventes 1 sur les onglets', n.achats === 2 && n.annonces === 3 && n.ventes === 1, JSON.stringify(n));
    await pg.screenshot({ path: path.join(SORTIE, `${nomV}-2-nombres.png`) }).catch(() => {});
    // Achats ouvert
    await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-nav-entree="achats"]')].find((x) => x.getBoundingClientRect().width > 0); if (e) e.click(); });
    let s = [];
    for (let i = 0; i < 25 && s.length < 2; i++) { await pg.waitForTimeout(200); s = await surlignes(pg); }
    await pg.waitForTimeout(300); s = await surlignes(pg);
    const diag = await pg.evaluate((nA) => ({ dom: nA.map((x) => document.querySelectorAll(`[data-av-tuile="${x}"],[data-av-rangee-tx="${x}"]`).length), tuiles: document.querySelectorAll('[data-av-tuile]').length, attente: (() => { try { return localStorage.getItem('vrm_nonvus'); } catch (_) { return '?'; } })(), texte: document.body.innerText.includes('Nike Dunk Low Panda') }), nA).catch(() => null);
    if (diag) { diag.lect = J.lectures.filter((l) => l.t >= tRecharge && /orders/.test(l.u)).map((l) => l.u.slice(0, 90)); if (process.env.DIAG) console.log('DIAG', JSON.stringify({ texte: diag.texte, lect: diag.lect })); }
    dit(nomV, 'S : Achats surligne exactement les 2 achats nouveaux (par n° de transaction)', s.length === 2 && nA.every((x) => s.includes(x)), JSON.stringify(s) + ' ' + JSON.stringify(diag));
    const tete = await pg.evaluate(() => [...document.querySelectorAll('[data-av3-liste] [data-av-tuile]')].filter((e) => e.getBoundingClientRect().height > 0).slice(0, 2).map((e) => e.getAttribute('data-av-tuile'))).catch(() => []);
    dit(nomV, 'S : les 2 nouveaux sont en tête de leur liste', nA.every((x) => tete.includes(x)), JSON.stringify(tete));
    const tag = await pg.evaluate(() => [...document.querySelectorAll('[data-vrm-nouveau-tag]')].map((e) => e.textContent)).catch(() => []);
    dit(nomV, 'S : chacun porte « Nouveau »', tag.length === 2 && tag.every((t) => t === 'Nouveau'), JSON.stringify(tag));
    // (21 déc.) Vu = la rangée À L'ÉCRAN (moitié visible ~1 s) ou ouverte — jamais l'onglet seulement ouvert : plus bas dans la
    // liste, « Nouveau » reste.
    const aLEcran = () => pg.evaluate(() => [...document.querySelectorAll('[data-vrm-nouveau]')].some((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > 60 && r.top < innerHeight - 90; })).catch(() => null);
    if (await aLEcran() === false) {
      await pg.waitForTimeout(4500);
      const s1 = await surlignes(pg);
      dit(nomV, 'S : plus bas, jamais montrés — toujours « Nouveau » après 4,5 s', s1.length === 2, JSON.stringify(s1));
    } else dit(nomV, 'S : (les nouveaux sont à l’écran dès l’ouverture — la garde « plus bas » ne se joue pas ici)', true);
    await pg.evaluate(() => { const e = document.querySelector('[data-vrm-nouveau]'); if (e) e.scrollIntoView({ block: 'center' }); });
    await pg.waitForTimeout(400);
    await pg.screenshot({ path: path.join(SORTIE, `${nomV}-3-achats-nouveau.png`) }).catch(() => {});
    await pg.waitForTimeout(3800);
    const s2 = await pg.evaluate(() => document.querySelectorAll('[data-vrm-nouveau]').length).catch(() => -1);
    const n2 = await nombres(pg);
    dit(nomV, 'S : vus — montrés à l’écran, plus rien de surligné', s2 === 0, s2);
    dit(nomV, 'S : le nombre d’Achats est parti, Annonces et Ventes gardent le leur', !n2.achats && n2.annonces === 3 && n2.ventes === 1, JSON.stringify(n2));
    // « Pas encore vu » (`vrm_nonvus`, par identité) : les annonces et le bordereau restent, les achats vus sont passés dans `v`.
    const reste = await pg.evaluate(() => { try { const o = JSON.parse(localStorage.getItem('vrm_nonvus') || '{}'); return [...new Set(Object.values(o.n || {}).map((e) => e.s))].sort().join(',') + '|' + Object.keys(o.v || {}).filter((k) => /\|achats\|/.test(k)).length; } catch (_) { return '?'; } });
    dit(nomV, 'S : « pas encore vu » garde les annonces et le bordereau, les 2 achats sont vus', reste === 'annonces,bordereaux|2', reste);
    await pg.screenshot({ path: path.join(SORTIE, `${nomV}-4-achats-vus.png`) }).catch(() => {});
    const ecr = J.ecritures.filter((u) => /vrm_arrivees/.test(u));
    dit(nomV, 'aucune ligne des arrivées écrite en base (seule `main` porte « pas encore vu »)', ecr.length === 0, ecr.join(' · '));
    const err = J.erreurs.filter((e) => /arrivees|Arrivees/.test(e));
    dit(nomV, 'aucune erreur des arrivées', err.length === 0, err.join(' · '));
  } catch (e) { dit(nomV, 'le banc a pu jouer', false, String(e && e.message || e)); }
  finally { await ctx.close().catch(() => {}); }
}

(async () => {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) await parcours(nav, vue, ICI);
    await parcours(nav, VUES[0], ICI, { reduit: true });
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(fin(SORTIE) ? 1 : 0);
})();
