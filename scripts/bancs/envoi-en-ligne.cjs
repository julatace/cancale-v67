// ════════════════════════════════════════════════════════════════════════════
//  BANC « EN LIGNE, L'ENVOI NE DIT PAS RÉSEAU ; UN ONGLET N'ÉCRIT PAS 668 Ko » (17 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Deux constats du 17 déc. (iPhone de Julien, en ligne) :
//   C  la pastille disait « 8 changements en attente · part au retour du r… » (coupée à 390) alors que l'appareil était EN
//      LIGNE : la base avait mis trop longtemps à répondre à l'écriture de 668 Ko, « n'a pas répondu » contenait
//      « répondu » et se lisait « réseau ».
//   E  (égress) l'iPhone réécrivait la ligne `main` entière une vingtaine de fois par heure : chaque changement d'onglet
//      (`vrm_reprise_ecrans`) et chaque publication refaite (seule son heure `at` change) relançait l'envoi.
// Base À ÉTAT à la vraie forme (`_base-ecritures.cjs` : PATCH conditionnel sur `data->>rev`), un compte INVENTÉ.
//   C1 la base ne répond pas (503) EN LIGNE : la pastille dit l'envoi (`data-file-envoi` ≥ 1, `data-file-envoi-reseau="0"`),
//      jamais « réseau » ; son texte tient sur la ligne (scrollWidth ≤ clientWidth) ;
//   C2 un toucher montre le détail (combien, gardé sur cet appareil) ;
//   C3 la base revient : la file se vide, la valeur est en base ;
//   C4 une autre écriture est passée entre-temps (rev devancé) : la file se vide quand même, les deux valeurs restent ;
//   E1 changer d'onglet plusieurs fois, sans aucun geste (après un 1er tour qui ouvre chaque écran) : AUCUNE écriture de `main` ;
//   E2 un vrai geste ensuite part tout de suite (le prénom en base), et la reprise des écrans voyage avec lui.
// Lancer : npm run build ; node scripts/bancs/envoi-en-ligne.cjs   (BANC_DIST=<dist d'avant> pour le rouge)
// Captures : BANC_CAPTURES (défaut : <tmp>/vrm-bancs/envoi-en-ligne).
'use strict';
require('./_porte-banc.cjs');
require('./_meta.cjs');
const H = require('./_base-ecritures.cjs');
const fs = require('node:fs'), path = require('node:path');
const CAPT = process.env.BANC_CAPTURES || path.join(require('node:os').tmpdir(), 'vrm-bancs', 'envoi-en-ligne');
fs.mkdirSync(CAPT, { recursive: true });
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };

const UID = '3150004444';
const frais = (ms) => new Date(Date.now() - ms).toISOString();
function fabriquer() {
  const items = [1, 2, 3].map((i) => ({ id: 7300000000 + i, title: `Article banc ${i}`, brand_title: 'Marque', size_title: '42', status: 'Très bon état', price: { amount: String(40 + i) + '.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, favourite_count: 0, view_count: 1, created_at_ts: frais(i * 86400000), photo: { url: `https://images1.vinted.net/t/${i}/f800/p.jpeg` } }));
  return H.creerBase({
    accounts: [{ id: 1, vinted_user_id: UID, login: 'vendeur_banc', domain: 'www.vinted.fr', updated_at: frais(3600e3), created_at: frais(60 * 86400000) }],
    lignes: [
      { id: 'main', data: { vrm_prenom: 'Banc', vinted_dark: true, vrm_bienvenue_vue: { at: 'banc' }, vrm_visite_vue: { at: 'banc' }, rev: 3 } },
      { id: `harvest_${UID}_listings`, data: { capturedAt: frais(60e3), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } },
      { id: `harvest_${UID}_enligne`, data: { capturedAt: frais(60e3), complet: true, n: items.length, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) } },
      { id: `harvest_${UID}_profile`, data: { capturedAt: frais(60e3), payload: { user: { id: Number(UID), login: 'vendeur_banc' } } } },
      { id: `harvest_${UID}_orders_sold`, data: { capturedAt: frais(60e3), nItems: 0, payload: { my_orders: [] } } },
    ],
  });
}
const PATCH_MAIN = (u, m) => m === 'PATCH' && /app_data\?id=eq\.main/.test(u);
const prenomBase = (base) => String((H.dataMain(base) || {}).vrm_prenom || '');
const fileVide = (pg) => pg.evaluate(() => localStorage.getItem('vrm_file_envoi') == null).catch(() => false);
const ecrireAilleurs = (base, maj) => { const m = base.lignes.get('main'); const d = JSON.parse(JSON.stringify(m.data)); maj(d); d.rev = (Number.isSafeInteger(m.data.rev) ? m.data.rev : 0) + 1; m.data = d; m.updated_at = new Date().toISOString(); };
async function ouvrirPrenom(pg, url) {
  await pg.goto(url + '/?tab=settings', { waitUntil: 'domcontentloaded' });
  await H.attendre(async () => (await pg.locator('[data-vue="compte"]:visible').count()) > 0 || (await pg.locator('text="Mon compte" >> visible=true').count()) > 0, 15000);
  const seg = pg.locator('[data-vue="compte"]:visible');
  if (await seg.count()) await seg.first().click().catch(() => {}); else await pg.locator('text="Mon compte" >> visible=true').first().click().catch(() => {});
  // v4 (déc.) : le prénom vit sous « Photo et prénom » (`data-sous-ouvrir="mon-profil"`) dans « Mon compte ».
  if (!(await H.attendre(async () => (await pg.locator('[data-reglage-prenom] input').count()) > 0, 2500))) {
    const moi = pg.locator('[data-sous-ouvrir="mon-profil"]:visible');
    if (await H.attendre(async () => (await moi.count()) > 0, 5000)) await moi.first().click().catch(() => {});
  }
  const ok = await H.attendre(async () => (await pg.locator('[data-reglage-prenom] input').count()) > 0, 8000);
  if (!ok) await pg.screenshot({ path: path.join(CAPT, 'echec-ouvrir-prenom.png') }).catch(() => {});
  return ok;
}
const taper = (pg, v) => pg.locator('[data-reglage-prenom] input').fill(v);
const pastille = (pg) => pg.evaluate(() => {
  const el = document.querySelector('[data-file-envoi]'); if (!el) return null;
  const t = el.querySelector('[data-pastille-tap], .n-v4-pastille-texte') || el;
  const lignes = [...el.querySelectorAll('.n-v4-pastille-ligne')];
  const coupe = [t, ...lignes].some((x) => x.scrollWidth > x.clientWidth + 1);
  return { n: Number(el.getAttribute('data-file-envoi')), reseau: el.getAttribute('data-file-envoi-reseau'), texte: (t.innerText || '').replace(/\s+/g, ' ').trim(), coupe, tap: !!el.querySelector('[data-pastille-tap]') };
}).catch(() => null);

(async () => {
  const nav = await H.lancer();
  const srv = await H.serveur(process.env.BANC_PORT || 0);
  const base = fabriquer();
  const A = await H.appareil(nav, base, { nom: 'A', vp: { width: 390, height: 844 } });
  const { pg, errs } = await A.ouvrir('A');
  if (!(await ouvrirPrenom(pg, srv.url))) { dit(false, 'le champ Prénom (Paramètres → Mon compte) s’ouvre', 'capture : echec-ouvrir-prenom.png'); await nav.close().catch(() => {}); srv.close && srv.close(); process.exit(1); }
  dit(true, 'le champ Prénom (Paramètres → Mon compte) s’ouvre');
  await H.attendre(() => fileVide(pg), 15000);

  // ── C : la base ne répond pas, l'appareil est EN LIGNE ──
  A.etat.faute = (u, m) => (PATCH_MAIN(u, m) ? { status: 503 } : null);
  await taper(pg, 'Ana');
  let vu = null;
  await H.attendre(async () => { vu = await pastille(pg); return vu && vu.n >= 1; }, 20000, 200);
  dit(!!vu && vu.n >= 1, 'C1 la pastille dit l’envoi en attente', JSON.stringify(vu));
  dit(!!vu && vu.reseau === '0', 'C1 en ligne, jamais « réseau »', JSON.stringify(vu));
  dit(!!vu && !vu.coupe, 'C1 le texte de la pastille n’est pas coupé à 390 px', JSON.stringify(vu));
  await pg.screenshot({ path: path.join(CAPT, 'C1-envoi-en-cours-390-sombre.png') }).catch(() => {});
  if (vu && vu.tap) {
    await pg.locator('[data-pastille-tap]').first().click().catch(() => {});
    const det = await H.attendre(async () => (await pg.locator('[data-pastille-detail]').count()) > 0, 3000);
    const txt = det ? await pg.locator('[data-pastille-detail]').first().innerText().catch(() => '') : '';
    dit(det && /\d/.test(txt), 'C2 un toucher montre le détail (combien, gardé ici)', txt);
    await pg.screenshot({ path: path.join(CAPT, 'C2-detail-390-sombre.png') }).catch(() => {});
  } else dit(false, 'C2 la pastille se touche pour le détail', JSON.stringify(vu));
  // C4 : une autre écriture passe pendant la panne (un autre appareil) ⇒ rev devancé.
  ecrireAilleurs(base, (d) => { d.vrm_ville = 'Cancale'; });
  A.etat.faute = null;
  await pg.evaluate(() => window.dispatchEvent(new Event('online')));
  dit(await H.attendre(() => prenomBase(base) === 'Ana', 90000, 300), 'C3 la base revient ⇒ la valeur est en base', prenomBase(base));
  dit(await H.attendre(() => fileVide(pg), 20000), 'C3 la file se vide');
  dit(((H.dataMain(base) || {}).vrm_ville) === 'Cancale', 'C4 l’écriture d’ailleurs (rev devancé, une autre clé) est gardée', JSON.stringify((H.dataMain(base) || {}).vrm_ville));
  await H.attendre(async () => !(await pastille(pg)), 8000);
  await pg.screenshot({ path: path.join(CAPT, 'C3-apres-390-sombre.png') }).catch(() => {});

  // ── E : changer d'onglet n'écrit pas `main` ──
  //   Un 1er tour ouvre chaque écran une fois (un écran jamais ouvert publie ses chiffres la 1re fois : un vrai changement,
  //   montré, pas jugé) ; puis le tour qui juge : rien n'a changé ⇒ AUCUNE écriture (le cas mesuré chez lui : ~20/h).
  const onglets = ['journee', 'annonces', 'compta', 'ventes', 'journee', 'settings'];
  let touches = 0;
  const tour = async () => {
    for (const cle of onglets) {
      const o = pg.locator(`[data-n-onglet="${cle}"]:visible`);
      if (await o.count()) { await o.first().click().catch(() => {}); touches++; }
      else { const p = await pg.$$eval('[data-n-onglet]', (l) => l.map((x) => x.getAttribute('data-n-onglet'))).catch(() => []); const c = p[touches % Math.max(1, p.length)]; if (c) { await pg.locator(`[data-n-onglet="${c}"]`).first().click().catch(() => {}); touches++; } }
      await pg.waitForTimeout(1200);
    }
  };
  await pg.waitForTimeout(2500);
  const tA = Date.now(); const mainA = JSON.parse(JSON.stringify(H.dataMain(base) || {}));
  await tour(); await pg.waitForTimeout(4000);
  const premiers = H.ecrituresMain(base, tA).filter((e) => e.page === 'A');
  console.log('    (1er tour, non jugé) ' + (premiers.map((e) => { const d = (e.corps && e.corps.data) || {}; return e.meth + ' [' + Object.keys(d).filter((k) => k !== 'rev' && JSON.stringify(d[k]) !== JSON.stringify(mainA[k])).join(',') + ']'; }).join(', ') || 'aucune écriture'));
  const t0 = Date.now();
  const reprise0 = JSON.stringify((H.dataMain(base) || {}).vrm_reprise_ecrans || null);
  const main0 = JSON.parse(JSON.stringify(H.dataMain(base) || {}));
  await tour();
  await pg.waitForTimeout(3000);
  const ecritesE = H.ecrituresMain(base, t0).filter((e) => e.page === 'A');
  dit(touches >= 4, 'E1 le banc a bien changé d’onglet', String(touches));
  dit(ecritesE.length === 0, 'E1 changer d’onglet sans geste : aucune écriture de `main`', ecritesE.map((e) => { const d = (e.corps && e.corps.data) || {}; return e.meth + ' [' + Object.keys(d).filter((k) => k !== 'rev' && JSON.stringify(d[k]) !== JSON.stringify(main0[k])).join(',') + ']'; }).join(', '));
  await pg.screenshot({ path: path.join(CAPT, 'E1-onglets-390-sombre.png') }).catch(() => {});
  // ── E2 : un vrai geste part tout de suite ──
  dit(await ouvrirPrenom(pg, srv.url), 'E2 retour sur le Prénom');
  await H.attendre(() => fileVide(pg), 15000);
  const t1 = Date.now();
  await taper(pg, 'Bea');
  dit(await H.attendre(() => prenomBase(base) === 'Bea', 8000), 'E2 un vrai geste part tout de suite', prenomBase(base));
  dit(JSON.stringify((H.dataMain(base) || {}).vrm_reprise_ecrans || null) !== reprise0, 'E2 la reprise des écrans voyage avec lui (rien de perdu)', reprise0);
  dit(H.ecrituresMain(base, t1).filter((e) => e.page === 'A' && e.meth === 'PATCH').length <= 2, 'E2 une écriture, pas une rafale');
  dit(!errs.length, 'aucune erreur JS', errs.join(' | '));
  await A.fermer(); srv.fermer(); await nav.close();
  console.log(ko ? `\n${ko} KO` : '\nTout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
