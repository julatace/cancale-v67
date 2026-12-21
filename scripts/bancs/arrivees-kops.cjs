// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LES ARRIVÉES DE KOPS » (21 déc.) — Kops, c'est de la captation : ses achats vont dans Achats, ses conversations dans
//  Messages, ses comptes dans Mes comptes ; aucun robot, aucune fête. Kops ne laisse AUCUNE entrée dans le journal de l'extension :
//  l'app compare les identités des lignes qu'elle lit DÉJÀ (`harvest_*_achats_tiers_t3`, `harvest_*_messages_tiers_t3`) à celles
//  déjà vues sur CET appareil (src/arrivees/arrivees.js `noterKops`).
//  Vrai `dist/`, vendeur INVENTÉ (`_base-volume.cjs`), aucune donnée réelle ; lignes Kops à leur forme réelle (clés `tx:N`,
//  `id:N`, conversations par identifiant, `maj`). Le MÊME navigateur d'une visite à l'autre (la mémoire de l'appareil) :
//   K0 première lecture : la mémoire est posée en silence — ni couche, ni nombre ;
//   K1 relecture IDENTIQUE (réouverture, mêmes lignes) : rien — ni couche, ni nombre, aucun « Nouveau » ;
//   K2 Kops a lu 2 achats de plus (et un compte d'achat) : la couche arrive SANS robot (« Kops : 3 nouveautés rangées. »),
//      les 2 achats volent vers Achats, le compte vers Mes comptes ; le nombre d'Achats est 2 ;
//   K3 Achats ouvert : « Nouveau » sur EXACTEMENT les 2 nouveaux achats (par leur n° de transaction), rien d'autre ;
//   K4 relecture identique après K3 : aucune couche, aucun nouveau nombre ;
//   K5 Messages : première lecture en silence ; puis une conversation neuve et une relancée (`maj` plus récent) ⇒ « Nouveau »
//      sur exactement ces deux-là ;
//   R  mouvement réduit : aucune couche, le nombre est là.
//  Vues : `VUES=tel-sombre,ordi-sombre`. `SORTIE=` (captures). `FILM=1` : les images de l'animation. `BANC_DIST=` : rouge sur main.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'arrivees-kops');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const FILM = !!process.env.FILM;
const { dit, fin } = B.journal('arrivees-kops');
const EX = path.join(B.R, 'public', 'exemple');
const PHOTOS = fs.readdirSync(EX).filter((f) => /-400\.webp$/.test(f)).slice(0, 8);
const LIGNE_A = 'harvest_0000banc_achats_tiers_t3', LIGNE_M = 'harvest_0000banc_messages_tiers_t3';
const CPT = '77100000001', CPT2 = '77100000002';
const iso = (ms) => new Date(ms).toISOString();

const achat = (tx, i, T) => ({ tx: String(tx), items: [String(880000 + i)], cle: 'tx:' + tx, compte: 'achat_banc', compteId: CPT, titre: ['Nike Dunk Low taille 42', 'Asics Gel-Lyte III taille 41', 'Adidas Gazelle taille 40', 'Puma Suede taille 43', 'Salomon XT-6 taille 44'][i % 5],
  prixC: 4000 + i * 500, totalC: 4300 + i * 500, devise: 'EUR', statut: 'En cours', commandee: iso(T - (i + 2) * 3600000), photo: `https://images1.vinted.net/t/k${i}/f800/p.jpeg?s=abc`, vuLe: iso(T - 60000) });
function base() {
  const b = B.fabriquer({ comptes: 2 });
  const T = Date.now();
  const achats = {}; for (let i = 0; i < 3; i++) { const tx = 88100000000 + i; achats['tx:' + tx] = achat(tx, i, T); }
  b.rows.push({ id: LIGNE_A, updated_at: iso(T - 60000), data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: iso(T - 60000), achats, comptes: { ['id:' + CPT]: { pseudo: 'achat_banc', id: CPT, etat: '' } }, ecartes: {} } });
  b.rows.push({ id: LIGNE_M, updated_at: iso(T - 60000), data: { capturedAt: iso(T - 60000), conversations: {
    '55100000001': { id: '55100000001', compte: 'achat_banc', autre: 'vendeuse_a', texte: 'Bonjour, c’est envoyé', maj: iso(T - 5 * 3600000) },
    '55100000002': { id: '55100000002', compte: 'achat_banc', autre: 'vendeur_b', texte: 'Merci !', maj: iso(T - 7 * 3600000) },
    '55100000003': { id: '55100000003', compte: 'achat_banc', autre: 'vendeuse_c', texte: 'D’accord', maj: iso(T - 9 * 3600000) },
  } } });
  return b;
}
const ligne = (b, id) => b.rows.find((r) => r.id === id);
function plusDeux(b) {
  const T = Date.now(), d = ligne(b, LIGNE_A);
  const nA = [88100000010, 88100000011].map(String);
  nA.forEach((tx, i) => { d.data.achats['tx:' + tx] = achat(tx, i + 3, T); });
  d.data.comptes['id:' + CPT2] = { pseudo: 'achat_deux', id: CPT2, etat: '' };
  d.data.capturedAt = iso(T - 30000); d.updated_at = iso(T - 30000);
  return nA;
}
function messagesNeufs(b) {
  const T = Date.now(), d = ligne(b, LIGNE_M);
  d.data.conversations['55100000009'] = { id: '55100000009', compte: 'achat_banc', autre: 'vendeur_neuf', texte: 'Il est encore dispo', maj: iso(T - 60000) };
  d.data.conversations['55100000002'].maj = iso(T - 120000); d.data.conversations['55100000002'].texte = 'C’est posté';
  d.data.capturedAt = iso(T - 30000); d.updated_at = iso(T - 30000);
  return ['55100000009', '55100000002'];
}

const couche = (pg) => pg.evaluate(() => { const c = document.querySelector('[data-arrivees]'); if (!c) return null;
  return { mode: c.getAttribute('data-arrivees'), n: c.getAttribute('data-arrivees-n'), kops: c.getAttribute('data-arrivees-kops'), robot: !!c.querySelector('[data-arr-robot]'), mot: (c.querySelector('.vrm-arr-mot') || {}).textContent || '',
    cartes: [...c.querySelectorAll('[data-arr-carte]')].map((x) => ({ s: x.getAttribute('data-arr-carte'), tab: x.getAttribute('data-arr-onglet'), photo: x.getAttribute('data-arr-photo') })) }; }).catch(() => null);
const nombres = (pg) => pg.evaluate(() => { const o = {}; for (const sp of document.querySelectorAll('[data-nav-entree] .vrm-arr-n')) { const e = sp.closest('[data-nav-entree]'); const r = e.getBoundingClientRect(); if (r.width > 0) o[e.getAttribute('data-nav-cible') || e.getAttribute('data-nav-entree')] = Number(sp.getAttribute('data-arrivees-n')); } return o; }).catch(() => ({}));
const surlignes = (pg) => pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-vrm-nouveau]')].filter((e) => !e.hasAttribute('data-vrm-nouveau-fin')).map((e) => e.getAttribute('data-kops-conv') || e.getAttribute('data-av-tuile') || e.getAttribute('data-av-rangee-tx') || e.getAttribute('data-adist-compte') || '?'))]).catch(() => []);
const memoire = (pg) => pg.evaluate(() => { try { return localStorage.getItem('vrm_arrivees_kops'); } catch (_) { return null; } }).catch(() => null);
async function attendreCouche(pg, ms) { const t0 = Date.now(); while (Date.now() - t0 < ms) { const c = await couche(pg); if (c) return c; await pg.waitForTimeout(100); } return null; }
// Une RÉOUVERTURE : un onglet neuf (sans le cache de session des listes) ; la mémoire de l'appareil (localStorage) reste.
async function rouvrir(pg, ICI, tab) {
  await pg.evaluate(() => { try { sessionStorage.setItem('banc_reouverture', '1'); } catch (_) {} });
  await pg.goto(`${ICI}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
}

async function parcours(nav, vue, ICI, { reduit = false } = {}) {
  const b = base();
  const { ctx, pg, J } = await B.ouvrir(nav, vue, b);
  const nomV = vue + (reduit ? '-reduit' : '');
  try {
    if (reduit) await pg.emulateMedia({ reducedMotion: 'reduce' });
    let k = 0;
    await pg.route(/images\d*\.vinted\.net/, (r) => r.fulfill({ path: path.join(EX, PHOTOS[(k++) % PHOTOS.length]), contentType: 'image/webp' }));
    await pg.addInitScript(() => { try { if (sessionStorage.getItem('banc_reouverture') === '1') sessionStorage.clear(); } catch (_) {} });
    // K0
    await B.demarrer(pg, ICI, 'journee');
    await pg.waitForTimeout(4000);
    const m0 = await memoire(pg);
    let o0 = null; try { o0 = JSON.parse(m0 || 'null'); } catch (_) {}
    dit(nomV, 'K0 : première lecture de Kops — la mémoire est posée en silence', !!o0 && o0.init && o0.init.a === 1 && Object.keys(o0.a || {}).length === 3, m0 && m0.slice(0, 160));
    dit(nomV, 'K0 : ni couche, ni nombre', !(await couche(pg)) && !Object.keys(await nombres(pg)).length);
    // K1 : relecture identique
    await rouvrir(pg, ICI, 'journee');
    const c1 = await attendreCouche(pg, 9000);
    dit(nomV, 'K1 : relecture identique — aucune couche', !c1, c1 && JSON.stringify(c1));
    dit(nomV, 'K1 : relecture identique — aucun nombre', !Object.keys(await nombres(pg)).length, JSON.stringify(await nombres(pg)));
    // K2 : 2 achats de plus + un compte
    const nA = plusDeux(b);
    await rouvrir(pg, ICI, 'journee');
    const film = [];
    const c2 = await attendreCouche(pg, 15000);
    if (FILM && c2 && !reduit) { for (let i = 0; i < 26; i++) { const f = path.join(SORTIE, `film-${nomV}-${String(i).padStart(2, '0')}.png`); await pg.screenshot({ path: f }).catch(() => {}); film.push(f); await pg.waitForTimeout(80); } }
    if (reduit) dit(nomV, 'R : mouvement réduit — aucune couche', !c2, c2 && JSON.stringify(c2));
    else {
      dit(nomV, 'K2 : la couche de Kops arrive (3 nouveautés)', !!c2 && c2.kops === '1' && c2.n === '3' && c2.mode === 'retour', c2 && JSON.stringify(c2));
      dit(nomV, 'K2 : aucun robot — une ligne sobre « Kops : 3 nouveautés rangées. »', !!c2 && !c2.robot && /Kops/.test(c2.mot) && /3/.test(c2.mot), c2 && c2.mot);
      const ong = c2 ? c2.cartes.map((x) => x.s + '→' + x.tab).sort().join(',') : '';
      dit(nomV, 'K2 : 2 achats vers Achats, 1 compte vers Mes comptes', ong === 'achats→achats,achats→achats,comptes→vintedaccounts', ong);
      const ph = c2 ? c2.cartes.filter((x) => x.s === 'achats' && x.photo === '1').length : 0;
      dit(nomV, `K2 : les achats portent la photo lue par Kops (${ph}/2)`, ph === 2, ph);
      if (!film.length) await pg.waitForTimeout(1200);
      await pg.screenshot({ path: path.join(SORTIE, `${nomV}-1-couche.png`) }).catch(() => {});
      await pg.waitForTimeout(4500);
      dit(nomV, 'K2 : la couche s’en va seule', !(await couche(pg)));
    }
    if (reduit) await pg.waitForTimeout(3000);
    const n2 = await nombres(pg);
    dit(nomV, 'K2 : le nombre d’Achats est 2', n2.achats === 2, JSON.stringify(n2));
    await pg.screenshot({ path: path.join(SORTIE, `${nomV}-2-nombres.png`) }).catch(() => {});
    // K3 : Achats
    await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-nav-entree="achats"]')].find((x) => x.getBoundingClientRect().width > 0); if (e) e.click(); });
    let s = [];
    for (let i = 0; i < 30 && s.length < 2; i++) { await pg.waitForTimeout(200); s = await surlignes(pg); }
    await pg.waitForTimeout(400); s = await surlignes(pg);
    const diag = process.env.DIAG ? await pg.evaluate(() => [...document.querySelectorAll('[data-av-tuile]')].slice(0, 12).map((e) => e.getAttribute('data-av-tuile') + '|' + (e.getAttribute('data-av-rangee-tx') || ''))).catch(() => null) : null;
    dit(nomV, 'K3 : « Nouveau » sur exactement les 2 nouveaux achats Kops', s.length === 2 && nA.every((x) => s.includes(x)), JSON.stringify(s) + (diag ? ' ' + JSON.stringify(diag) : ''));
    const tag = await pg.evaluate(() => [...document.querySelectorAll('[data-vrm-nouveau-tag]')].map((e) => e.textContent)).catch(() => []);
    dit(nomV, 'K3 : chacun porte « Nouveau »', tag.length === 2 && tag.every((t) => t === 'Nouveau'), JSON.stringify(tag));
    await pg.evaluate(() => { const e = document.querySelector('[data-vrm-nouveau]'); if (e) e.scrollIntoView({ block: 'center' }); });
    if (FILM && !reduit) { for (let i = 0; i < 10; i++) { await pg.screenshot({ path: path.join(SORTIE, `film-${nomV}-nouveau-${String(i).padStart(2, '0')}.png`) }).catch(() => {}); await pg.waitForTimeout(60); } }
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: path.join(SORTIE, `${nomV}-3-achats-nouveau.png`) }).catch(() => {});
    await pg.waitForTimeout(3800);
    dit(nomV, 'K3 : vus — plus rien de surligné', (await surlignes(pg)).length === 0);
    // K4 : relecture identique
    await rouvrir(pg, ICI, 'journee');
    const c4 = await attendreCouche(pg, 9000);
    const n4 = await nombres(pg);
    dit(nomV, 'K4 : relecture identique après coup — aucune couche, aucun nombre d’Achats', !c4 && !n4.achats, JSON.stringify({ c4, n4 }));
    // K5 : Messages
    if (!reduit) {
      await pg.goto(`${ICI}/?tab=messages`, { waitUntil: 'domcontentloaded' });
      await pg.waitForTimeout(6000);
      const okConv = await pg.evaluate(() => document.querySelectorAll('[data-kops-conv]').length).catch(() => 0);
      const mm = await memoire(pg); let om = null; try { om = JSON.parse(mm || 'null'); } catch (_) {}
      dit(nomV, 'K5 : Messages — conversations Kops lues, mémoire posée en silence', okConv >= 3 && !!om && om.init && om.init.m === 1 && (await surlignes(pg)).length === 0, `${okConv} conv · ${mm && mm.slice(0, 120)}`);
      const nM = messagesNeufs(b);
      await rouvrir(pg, ICI, 'messages');
      let sm = [];
      for (let i = 0; i < 40 && sm.length < 2; i++) { await pg.waitForTimeout(250); sm = await surlignes(pg); }
      await pg.waitForTimeout(300); sm = await surlignes(pg);
      dit(nomV, 'K5 : « Nouveau » sur exactement la conversation neuve et la relancée', sm.length === 2 && nM.every((x) => sm.includes(x)), JSON.stringify(sm));
      await pg.evaluate(() => { const e = document.querySelector('[data-vrm-nouveau]'); if (e) e.scrollIntoView({ block: 'center' }); });
      await pg.waitForTimeout(500);
      await pg.screenshot({ path: path.join(SORTIE, `${nomV}-5-messages-nouveau.png`) }).catch(() => {});
    }
    const ecr = J.ecritures.filter((u) => /vrm_arrivees|tiers/.test(u));
    dit(nomV, 'rien écrit en base', ecr.length === 0, ecr.join(' · '));
    const err = J.erreurs.filter((e) => /arrivees|Arrivees|kops/i.test(e));
    dit(nomV, 'aucune erreur des arrivées', err.length === 0, err.join(' · '));
  } catch (e) { dit(nomV, 'le banc a pu jouer', false, String(e && e.message || e)); }
  finally { await ctx.close().catch(() => {}); }
}

(async () => {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) await parcours(nav, vue, ICI);
    if (!process.env.SANS_REDUIT) await parcours(nav, VUES[0], ICI, { reduit: true });
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(fin(SORTIE) ? 1 : 0);
})();
