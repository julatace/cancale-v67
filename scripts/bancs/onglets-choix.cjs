require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LA BARRE D'ONGLETS AU CHOIX (9 déc., Julien : « laisser le choix un peu comme les apps iPhone de mettre les onglets
//  que on veut ») — comme l'onglet « Plus » de Musique ou d'Horloge. Récit : docs/passation/2026-12-09-onglets-au-choix.md.
//
//  Base INVENTÉE (`design-passe.cjs`), garde réseau. Téléphone 390 × 844 tactile, clair ET sombre :
//    K1  rien posé : la barre d'aujourd'hui EXACTEMENT (Aujourd'hui · Annonces · Ventes · Achats · Argent), aucun « Plus » ;
//    K2  Menu → « Onglets de la barre » ouvre la feuille « Modifier » (aperçu + Dans la barre + Autres écrans) ;
//    K3  retirer Argent et Achats (−), ajouter Stock (+), le GLISSER en 2e place (la poignée, au doigt) : l'aperçu et la barre
//        suivent — Aujourd'hui · Stock · Annonces · Ventes · Plus ;
//    K4  la barre : 5 places égales, ≥ 44 de haut, libellés ≥ 10 px et entiers ;
//    K5  Stock s'ouvre depuis la barre et s'allume, sans « ‹ Menu » (c'est une place de la barre) ;
//    K6  un écran retiré reste à DEUX touchers : Plus (le Menu, Plus allumé, « Modifier » en tête) puis sa tuile (Argent, Achats) ;
//    K7  le choix tient au rechargement (réglage rangé) ;
//    K8  un espace de site dans la barre (Leboncoin) : sa tâche filtrée s'ouvre, son onglet s'allume ; eBay : jamais un écran
//        blanc (l'espace eBay s'il existe, sinon Ventes · eBay) ;
//  Ordinateur 1512, clair ET sombre :
//    K9  rien posé : la tête de la colonne dans l'ordre d'aujourd'hui ; avec le choix : Aujourd'hui · Stock · Annonces · Ventes,
//        puis Achats · Argent (rien de perdu), Stock une seule fois dans la colonne.
//  Échoue sur le code d'avant (`BANC_DIST=<dist d'avant>`) : K2, K3, K5–K9.
//  `SHOTS=dossier` garde les captures ; `VIDEO=dossier` filme le geste « Modifier » (390 clair) ; `DSF=2` captures nettes.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-onglets-choix');
fs.mkdirSync(SHOTS, { recursive: true });
const VIDEO = process.env.VIDEO || '';
const DSF = Number(process.env.DSF || 1);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(2600); };
const DEFAUT = ['journee', 'paires', 'ventes', 'achats', 'compta'];
const VOULU = ['journee', 'garage', 'paires', 'ventes', '__plus'];
const ecranVu = (pg) => pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return m && m.getAttribute('data-ecran'); });
const attendreEcran = (pg, id) => pg.waitForFunction((x) => { const m = document.querySelector('.vrm-main'); return m && m.getAttribute('data-ecran') === x; }, id, { timeout: 20000 }).catch(() => {});
const barre = (pg) => pg.evaluate(() => {
  const bar = document.querySelector('[data-n-onglets]'); if (!bar) return null;
  const tabs = [...bar.querySelectorAll('.n-onglet')].filter((x) => x.getClientRects().length);
  return { ordre: tabs.map((x) => x.getAttribute('data-n-onglet')), actif: (bar.querySelector('[aria-current="page"]') || { getAttribute: () => null }).getAttribute('data-n-onglet'),
    larg: tabs.map((x) => Math.round(x.getBoundingClientRect().width * 10) / 10), haut: tabs.map((x) => Math.round(x.getBoundingClientRect().height)),
    libelles: tabs.map((x) => { const l = x.querySelector('.n-onglet-libelle'); if (!l) return null; const r = document.createRange(); r.selectNodeContents(l);
      return { t: l.textContent, px: parseFloat(getComputedStyle(l).fontSize), entier: r.getBoundingClientRect().width <= l.getBoundingClientRect().width + 1 }; }) };
});
const toucher = async (pg, sel) => { const l = pg.locator(sel).first(); await l.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {}); await l.tap({ timeout: 15000 }); };

async function telephone(nav, b, sombre, erreursTout) {
  const t = `390 ${sombre ? 'sombre' : 'clair'}`;
  const video = VIDEO && !sombre ? VIDEO : '';
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b, url: '/?tab=journee', dsf: DSF, video });
  await pret(pg);
  await pg.evaluate(() => { document.documentElement.style.setProperty('--n-bas-sur', '34px'); for (const x of document.querySelectorAll('.vrm-toast')) try { x.click(); } catch (_) {} });
  // K1
  const k1 = await barre(pg);
  dit(k1 && k1.ordre.join(',') === DEFAUT.join(','), `K1 ${t} : rien posé ⇒ la barre d’aujourd’hui, exactement, sans « Plus »`, k1 && k1.ordre);
  await pg.screenshot({ path: path.join(SHOTS, `390-${sombre ? 'sombre' : 'clair'}-1-defaut.png`) });
  // K2 — par le Menu (le « ⋯ » d'un onglet)
  await toucher(pg, '[data-n-onglet="ventes"]').catch(() => {}); await attendreEcran(pg, 'ventes'); await pg.waitForTimeout(800);
  await toucher(pg, '[data-n-tete] [data-n-coque-plus]').catch(() => {});
  // Ventes a SA feuille « ⋯ » (v4) : sa rangée « Menu » mène au Menu.
  await pg.waitForTimeout(700);
  if ((await ecranVu(pg)) !== 'menu' && await pg.locator('[data-v4-vers-menu]').first().isVisible().catch(() => false)) { await toucher(pg, '[data-v4-vers-menu]').catch(() => {}); await pg.waitForTimeout(700); }
  if ((await ecranVu(pg)) !== 'menu') { await pg.evaluate(() => { try { window.dispatchEvent(new Event('vrm:v4-menu')); } catch (_) {} }); }
  await attendreEcran(pg, 'menu'); await pg.waitForTimeout(800);
  const rangee = await pg.locator('[data-onglets-modifier-ouvrir="menu"]').count();
  dit(rangee === 1, `K2 ${t} : le Menu porte « Onglets de la barre »`, rangee);
  if (rangee) await toucher(pg, '[data-onglets-modifier-ouvrir="menu"]').catch(() => {});
  await pg.waitForSelector('[data-onglets-modifier] [data-onglets-apercu]', { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(700);
  const k2 = await pg.evaluate(() => { const f = document.querySelector('[data-onglets-modifier]'); return f ? { apercu: (f.querySelector('[data-onglets-apercu]') || {}).getAttribute?.('data-onglets-apercu'), barre: (f.querySelector('[data-onglets-barre]') || {}).getAttribute?.('data-onglets-barre'), autres: (f.querySelector('[data-onglets-autres]') || {}).getAttribute?.('data-onglets-autres') } : null; });
  dit(k2 && k2.apercu === DEFAUT.join(',') && k2.barre === DEFAUT.join(',') && /garage/.test(k2.autres || '') && /leboncoin/.test(k2.autres || ''), `K2 ${t} : la feuille « Modifier » : aperçu, Dans la barre, Autres écrans (Stock, sites…)`, k2);
  await pg.screenshot({ path: path.join(SHOTS, `390-${sombre ? 'sombre' : 'clair'}-2-modifier.png`) });
  // K3 — retirer Argent, Achats ; ajouter Stock ; le glisser en 2e place
  const rond = (id) => `[data-onglets-modifier] [data-onglets-ecran="${id}"] .n-ordre-rond`;
  try {
    await toucher(pg, rond('compta')); await pg.waitForTimeout(400);
    await toucher(pg, rond('achats')); await pg.waitForTimeout(400);
    await toucher(pg, `[data-onglets-modifier] [data-onglets-autres] [data-onglets-ecran="garage"] .n-ordre-rond`); await pg.waitForTimeout(500);
    const poignee = pg.locator('[data-onglets-modifier] [data-onglets-barre] [data-onglets-ecran="garage"] .n-ordre-poignee').first();
    const cible = pg.locator('[data-onglets-modifier] [data-onglets-barre] [data-onglets-ecran="paires"]').first();
    const a = await poignee.boundingBox(), c = await cible.boundingBox();
    if (a && c) {
      await pg.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await pg.mouse.down();
      for (let k = 1; k <= 12; k++) { await pg.mouse.move(a.x + a.width / 2, a.y + a.height / 2 + (c.y + c.height * 0.3 - a.y - a.height / 2) * k / 12); await pg.waitForTimeout(40); }
      await pg.mouse.up(); await pg.waitForTimeout(600);
    }
  } catch (e) { dit(false, `K3 ${t} : les gestes de la feuille`, String(e.message || e)); }
  const k3 = await pg.evaluate(() => { const f = document.querySelector('[data-onglets-modifier]'); return f ? { apercu: f.querySelector('[data-onglets-apercu]').getAttribute('data-onglets-apercu'), barre: f.querySelector('[data-onglets-barre]').getAttribute('data-onglets-barre') } : null; });
  dit(k3 && k3.apercu === VOULU.join(','), `K3 ${t} : − Argent, − Achats, + Stock glissé en 2e : ${k3 && k3.apercu}`, k3);
  await pg.screenshot({ path: path.join(SHOTS, `390-${sombre ? 'sombre' : 'clair'}-3-modifie.png`) });
  // fermer (OK)
  await pg.locator('[data-onglets-modifier] .n-feuille-terminer, [data-onglets-modifier] [data-n-feuille-terminer]').first().tap({ timeout: 8000 }).catch(async () => { await pg.keyboard.press('Escape').catch(() => {}); });
  await pg.waitForTimeout(800);
  // K4
  const k4 = await barre(pg);
  dit(k4 && k4.ordre.join(',') === VOULU.join(','), `K4 ${t} : la barre = Aujourd’hui · Stock · Annonces · Ventes · Plus`, k4 && k4.ordre);
  dit(k4 && Math.max(...k4.larg) - Math.min(...k4.larg) <= 1 && Math.min(...k4.haut) >= 44 && k4.libelles.every((l) => l && l.px >= 10 && l.entier), `K4 ${t} : 5 places égales (${k4 && k4.larg.join('/')}), ≥ 44, libellés ≥ 10 px entiers`, k4);
  // K5
  await toucher(pg, '[data-n-onglet="garage"]').catch(() => {}); await attendreEcran(pg, 'garage'); await pg.waitForTimeout(900);
  const k5 = { ecran: await ecranVu(pg), actif: (await barre(pg) || {}).actif, retour: await pg.locator('[data-n-tete] [data-n-retour-menu]').count(),
    titres: await pg.evaluate(() => [...document.querySelectorAll('h1, h2, [class*="titre"]')].filter((x) => x.getClientRects().length && x.getBoundingClientRect().top < 400 && !x.querySelector('h1, h2, [class*="titre"]') && x.textContent.trim() === 'Stock').length) };
  dit(k5.ecran === 'garage' && k5.actif === 'garage' && k5.retour === 0 && k5.titres === 1, `K5 ${t} : Stock s’ouvre depuis la barre, s’allume, sans « ‹ Menu », UN titre « Stock »`, k5);
  await pg.screenshot({ path: path.join(SHOTS, `390-${sombre ? 'sombre' : 'clair'}-4-stock.png`) });
  // K6 — deux touchers
  for (const id of ['compta', 'achats']) {
    await toucher(pg, '[data-n-onglet="__plus"]').catch(() => {}); await attendreEcran(pg, 'menu'); await pg.waitForTimeout(700);
    const plus = await pg.evaluate(() => ({ actif: (document.querySelector('[data-n-onglets] [aria-current="page"]') || { getAttribute: () => null }).getAttribute('data-n-onglet'),
      tuiles: [...document.querySelectorAll('[data-n-menu-groupe="plus"] [data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree')), modifier: !!document.querySelector('[data-n-menu-groupe="plus"] [data-onglets-modifier-ouvrir="plus"]') }));
    if (id === 'compta') await pg.locator('[data-n-menu-groupe="plus"]').first().scrollIntoViewIfNeeded({ timeout: 4000 }).catch(() => {});
    if (id === 'compta') await pg.screenshot({ path: path.join(SHOTS, `390-${sombre ? 'sombre' : 'clair'}-5-plus.png`) });
    dit(plus.actif === '__plus' && plus.tuiles.includes(id) && plus.modifier, `K6 ${t} : « Plus » allumé, ${id} en tête du Menu, « Modifier » à côté`, plus);
    await toucher(pg, `[data-n-menu-groupe="plus"] [data-nav-entree="${id}"]`).catch(() => {});
    await attendreEcran(pg, id); await pg.waitForTimeout(800);
    const r = { ecran: await ecranVu(pg), actif: (await barre(pg) || {}).actif };
    dit(r.ecran === id && r.actif === '__plus', `K6 ${t} : ${id} ouvert en 2 touchers (Plus reste allumé)`, r);
  }
  // K7
  await pg.reload(); await pret(pg);
  const k7 = await barre(pg);
  dit(k7 && k7.ordre.join(',') === VOULU.join(','), `K7 ${t} : le choix tient au rechargement`, k7 && k7.ordre);
  erreursTout.push(...erreurs);
  await ctx.close();
  if (video) { try { for (const f of fs.readdirSync(video)) if (f.endsWith('.webm') && !f.startsWith('modifier')) fs.renameSync(path.join(video, f), path.join(video, 'modifier-390-clair.webm')); } catch (_) {} }
}

async function sites(nav, b, erreursTout) {
  // (13 déc., Julien : « on peut mettre Vinted dans l'onglet et il y a que les ventes, c'est débile ») un onglet de site ouvre SON
  // espace (src/ecrans/EspaceSite.jsx) : le grand titre du site, puis ses rubriques ; chacune ouvre l'écran filtré sur le site.
  const choix = JSON.stringify({ v: 1, barre: ['journee', 'leboncoin', 'vinted', 'ebay'], rev: 1, at: 1 });
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre: false, b, url: '/?tab=journee', dsf: DSF, ls: { vrm_onglets_barre: choix } });
  await pret(pg);
  const k = await barre(pg);
  dit(k && k.ordre.join(',') === 'journee,leboncoin,vinted,ebay,__plus', 'K8 390 : la barre porte les espaces Leboncoin, Vinted et eBay (+ Plus)', k && k.ordre);
  const espace = (pg) => pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), rubriques: [...document.querySelectorAll('[data-espace-site-rubrique]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-espace-site-rubrique')).join(','), titre: ((document.querySelector('.vrm-main h1') || {}).textContent || '').trim() }));
  await toucher(pg, '[data-n-onglet="vinted"]').catch(() => {}); await attendreEcran(pg, 'espace_vinted'); await pg.waitForTimeout(900);
  const v = { ...(await espace(pg)), actif: (await barre(pg) || {}).actif };
  dit(v.ecran === 'espace_vinted' && v.rubriques === 'annonces,ventes,achats,messages,favoris,republier' && v.titre === 'Vinted' && v.actif === 'vinted', 'K8 390 : Vinted ouvre SON espace (Annonces · Ventes · Achats · Messages · Favoris · Republier), son onglet s’allume', v);
  await pg.screenshot({ path: path.join(SHOTS, '390-clair-6-vinted.png') });
  await toucher(pg, '[data-espace-site-rubrique="annonces"]').catch(() => {}); await attendreEcran(pg, 'annonces'); await pg.waitForTimeout(900);
  const va = await pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), site: (document.querySelector('[data-tache-site][aria-pressed="true"], [data-tache-site].is-actif, [data-tache-site][aria-checked="true"]') || { getAttribute: () => null }).getAttribute('data-tache-site') }));
  dit(va.ecran === 'annonces', 'K8 390 : Vinted · Annonces ouvre Annonces', va);
  await toucher(pg, '[data-n-onglet="leboncoin"]').catch(() => {}); await attendreEcran(pg, 'espace_leboncoin'); await pg.waitForTimeout(900);
  const l = { ...(await espace(pg)), actif: (await barre(pg) || {}).actif };
  dit(l.ecran === 'espace_leboncoin' && l.rubriques === 'annonces,ventes,messages' && l.actif === 'leboncoin', 'K8 390 : Leboncoin ouvre SON espace, son onglet s’allume', l);
  await pg.screenshot({ path: path.join(SHOTS, '390-clair-6-leboncoin.png') });
  await toucher(pg, '[data-espace-site-rubrique="ventes"]').catch(() => {}); await attendreEcran(pg, 'ventes'); await pg.waitForTimeout(900);
  dit((await ecranVu(pg)) === 'ventes', 'K8 390 : Leboncoin · Ventes ouvre Ventes', await ecranVu(pg));
  await toucher(pg, '[data-n-onglet="ebay"]').catch(() => {});
  await pg.waitForTimeout(3500);
  const e = await pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), texte: (document.querySelector('.vrm-main').innerText || '').trim().length }));
  dit((e.ecran === 'ebay' || e.ecran === 'espace_ebay' || e.ecran === 'ventes') && e.texte > 40, 'K8 390 : eBay ouvre l’espace eBay, ou retombe sur Ventes · eBay — jamais blanc', e);
  await pg.screenshot({ path: path.join(SHOTS, '390-clair-7-ebay.png') });
  erreursTout.push(...erreurs);
  await ctx.close();
}

async function ordinateur(nav, b, sombre, erreursTout) {
  const t = `1512 ${sombre ? 'sombre' : 'clair'}`;
  const tete = (pg) => pg.evaluate(() => { const g = document.querySelector('[data-n-laterale] .n-laterale-groupe'); const toutes = [...document.querySelectorAll('[data-n-laterale] [data-n-entree]')].map((x) => x.getAttribute('data-n-entree'));
    return { tete: g ? [...g.querySelectorAll('[data-n-entree]')].map((x) => x.getAttribute('data-n-entree')) : null, garage: toutes.filter((x) => x === 'garage').length }; });
  { const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre, b, url: '/?tab=journee', dsf: DSF });
    await pret(pg);
    const r = await tete(pg);
    dit(r.tete && r.tete.join(',') === 'journee,annonces,ventes,achats,compta', `K9 ${t} : rien posé ⇒ la colonne dans l’ordre d’aujourd’hui`, r);
    erreursTout.push(...erreurs); await ctx.close(); }
  const choix = JSON.stringify({ v: 1, barre: ['journee', 'garage', 'paires', 'ventes'], rev: 1, at: 1 });
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre, b, url: '/?tab=journee', dsf: DSF, ls: { vrm_onglets_barre: choix } });
  await pret(pg);
  const r = await tete(pg);
  dit(r.tete && r.tete.join(',') === 'journee,garage,annonces,ventes,achats,compta' && r.garage === 1, `K9 ${t} : SON ordre en tête de la colonne, Achats et Argent à la suite, Stock une fois`, r);
  await pg.screenshot({ path: path.join(SHOTS, `1512-${sombre ? 'sombre' : 'clair'}-colonne.png`) });
  erreursTout.push(...erreurs); await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = base();
  const erreurs = [];
  try {
    for (const sombre of [false, true]) { console.log(`\nTéléphone 390 · ${sombre ? 'sombre' : 'clair'}`); await telephone(nav, b, sombre, erreurs); }
    console.log('\nTéléphone 390 · espaces de site'); await sites(nav, b, erreurs);
    for (const sombre of [false, true]) { console.log(`\nOrdinateur 1512 · ${sombre ? 'sombre' : 'clair'}`); await ordinateur(nav, b, sombre, erreurs); }
  } catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  dit(!erreurs.length, 'aucune erreur de page', erreurs.slice(0, 5));
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} onglets-choix : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
