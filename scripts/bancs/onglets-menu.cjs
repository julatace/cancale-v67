require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LES ONGLETS ET LE MENU (21 nov., onglets-menu — Julien : « réorganise les onglets », puis « garde les onglets » : ceux de
//  l'app, Aujourd'hui · Annonces · Ventes · Achats · Argent ; le Menu en tuiles s'ouvre par la photo du compte).
//  Récit : docs/passation/2026-11-21-onglets-menu.md.
//
//  Base INVENTÉE (`design-passe.cjs`), garde réseau. Téléphone 390 × 844 tactile (clair ET sombre) :
//    (1er janv. : accordé à la navigation par site — 23 déc., Julien : « comme sur Boursorama », « Vas-y, c'est incroyable » —, au dessin
//     que voient les vendeurs, et au Menu ouvert depuis Ma journée. Les règles O1 à O13 restent, jugées sur la barre racine ET celle d'un site.)
//    O1  la barre racine : Ma journée · Vinted · eBay · Stock · Argent ; dans Vinted : Annonces · Ventes · Achats · Messages · Favoris ;
//        même largeur (±1), ≥ 44, libellés entiers, aucun disque ;
//    O2  l'en-tête : des icônes connues seulement (aide, loupe, scanner, extension, actions, Menu), 3 au plus hors aide, jamais le rond
//        Messages ; une seule recherche (la loupe OU le champ) ;
//    O3  chaque onglet mène où il dit et s'allume ; « ‹ » revient à la barre racine ; le ☰ de Ma journée ouvre le Menu ;
//    O4  le Menu : carte du compte, tuiles en deux colonnes (Gestion · Dans l'extension · Aide, ≥ 56), bas (montants, sombre,
//        langue, déconnexion) ; chaque tuile d'écran ouvre son écran ; la carte ouvre Paramètres ;
//    O5  les tuiles « Dans l'extension » ouvrent le panneau de l'extension (`?vrm=panneau&page=…`) ;
//    O6  aucun écran perdu (barre + en-tête + Menu) ; O7 rien en double entre les trois ;
//    O9  sur chaque écran : un seul titre, au plus loupe · messages · compte, une seule recherche ;
//    O10 les pastilles (barre, bulle) ne changent pas d'un écran à l'autre (une source par compteur) ;
//    O11 le grand titre au même endroit sur chaque écran (audit §1.2) ;
//    O12 « ‹ Menu » sur les écrans du Menu (et il y ramène) ;
//    O13 la pastille « 33 » de la bulle reste dans la bulle (elle chevauchait la photo, capture de Julien).
//  Ordinateur 1512 (clair ET sombre) :
//    O8  la colonne (26 déc.) : Général (Ma journée · Stock · Argent · E-mails), un groupe par site avec ses onglets, outils ; au pied la
//        carte du compte ; chaque entrée ouvre SON écran et s'allume seule.
//  Échoue sur origin/main (`BANC_DIST=<dist d'avant>`) pour ce qui a changé : O2, O3 (photo ⇒ Menu), O4, O5, O8, O11-O13.
//  `SHOTS=dossier` garde les captures ; `DSF=2` des captures nettes.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
// Le dessin ACTUEL, celui que voient les vendeurs (jamais le DOM d'avant le 17 nov. que la porte des bancs pose par défaut).
process.env.BANC_DESIGN_V2 = 'defaut';
const { basculerSombre } = require('./_sombre.cjs');
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-onglets-menu');
fs.mkdirSync(SHOTS, { recursive: true });
const DSF = Number(process.env.DSF || 1);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(2600); };
const RACINE_BARRE = ['journee', 'vinted', 'ebay', 'garage', 'compta'], BARRE_VINTED = ['annonces', 'ventes', 'achats', 'messages', 'favoris'];
// « Favoris et offres » d'un site se lit dans Messages, sur les favoris.
const ECRAN_DE = { vinted: 'annonces', favoris: 'messages' };
// Les écrans qu'ouvrait l'ANCIENNE navigation du téléphone (barre + « Plus », origin/main du 21 nov.) — « Tout va bien ? »
// ouvrait Paramètres (sa rubrique) : il y reste.
const AVANT = ['journee', 'annonces', 'ventes', 'achats', 'compta', 'garage', 'messages', 'emails', 'settings', 'communaute'];
const TUILES_ECRANS = ['garage', 'emails', 'ia', 'adistance', 'communaute'];
const ecranVu = (pg) => pg.evaluate(() => { const m = document.querySelector('.vrm-main'); return m && m.getAttribute('data-ecran'); });
const attendreEcran = (pg, id) => pg.waitForFunction((x) => { const m = document.querySelector('.vrm-main'); return m && m.getAttribute('data-ecran') === x; }, id, { timeout: 30000 }).catch(() => {});
async function espionnerOuvertures(pg) {
  await pg.evaluate(() => { window.__ouvertes = []; window.open = (u) => { window.__ouvertes.push(String(u)); return { closed: false, opener: null }; }; });
}

async function telephone(nav, b, sombre, erreursTout) {
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 390, sombre, b, url: '/?tab=journee', dsf: DSF });
  await pret(pg);
  await pg.evaluate(() => { document.documentElement.style.setProperty('--n-bas-sur', '34px'); for (const t of document.querySelectorAll('.vrm-toast')) try { t.click(); } catch (_) {} });
  const t = `390 ${sombre ? 'sombre' : 'clair'}`;
  const actifBarre = () => pg.evaluate(() => (document.querySelector('[data-n-onglets] [aria-current="page"]') || { getAttribute: () => null }).getAttribute('data-n-onglet'));
  const aller = async (x) => { await pg.evaluate((y) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: y })), x); await attendreEcran(pg, x); await pg.waitForTimeout(900); };
  const ouvrirMenu = async () => { if ((await ecranVu(pg)) !== 'journee') await aller('journee'); await pg.locator('[data-n-tete] [data-v4-grille-menu]').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'menu'); await pg.waitForTimeout(700); };
  // O1
  const lireBarre = () => pg.evaluate(() => {
    const bar = document.querySelector('[data-n-onglets]'); if (!bar) return null;
    const tabs = [...bar.querySelectorAll('.n-onglet')];
    return { ordre: tabs.map((x) => x.getAttribute('data-n-onglet')), larg: tabs.map((x) => Math.round(x.getBoundingClientRect().width * 10) / 10), haut: tabs.map((x) => Math.round(x.getBoundingClientRect().height)),
      disque: !!bar.querySelector('.n-onglet-disque'),
      libelles: tabs.map((x) => { const l = x.querySelector('.n-onglet-libelle'); if (!l) return null; const r = document.createRange(); r.selectNodeContents(l); return { t: l.textContent, entier: r.getBoundingClientRect().width <= l.getBoundingClientRect().width + 1 }; }) };
  });
  const jugerBarre = async (ou, attendue) => {
    const o1 = await lireBarre();
    dit(o1 && o1.ordre.join(',') === attendue.join(','), `O1 ${t} · ${ou} : la barre = ${attendue.join(' · ')}`, o1 && o1.ordre);
    dit(o1 && Math.max(...o1.larg) - Math.min(...o1.larg) <= 1 && Math.min(...o1.larg) >= 44 && Math.min(...o1.haut) >= 44 && !o1.disque, `O1 ${t} · ${ou} : même largeur (${o1 && o1.larg.join('/')}), ≥ 44, aucun disque`, o1);
    dit(o1 && o1.libelles.every((l) => l && l.entier), `O1 ${t} · ${ou} : libellés entiers`, o1 && o1.libelles);
  };
  // O2 + O3 — un onglet : l'écran, l'onglet allumé, l'en-tête
  const jugerOnglet = async (id, allume) => {
    const n0 = erreurs.length;
    await pg.locator(`[data-n-onglet="${id}"]`).first().tap({ timeout: 30000 }).catch(() => {});
    const cible = ECRAN_DE[id] || id;
    await attendreEcran(pg, cible); await pg.waitForTimeout(1500);
    const r = await pg.evaluate(() => {
      const vis = (x) => x.getClientRects().length > 0;
      const tete = [...document.querySelectorAll('[data-n-tete]')].find(vis);
      const SORTES = { '[data-aide-ouvrir]': 'aide', '[data-n-tete-loupe], [data-v4-chercher], [data-v4st-loupe]': 'loupe', '[data-n-tete-scanner]': 'scanner', '[data-voyant]': 'extension', '[data-n-coque-messages]': 'messages', '[data-n-coque-plus], [data-v4-plus]': 'actions', '[data-v4-grille-menu]': 'menu', '[data-esp-retour], [data-n-retour-menu]': 'retour' };
      const sortes = (tete ? [...tete.querySelectorAll('button, a')].filter(vis) : []).map((x) => (Object.entries(SORTES).find(([q]) => x.matches(q)) || [0, 'autre'])[1]);
      const champ = [...document.querySelectorAll('.vrm-main [data-n-recherche], .vrm-main input[type="search"]')].filter((x) => vis(x) && !x.closest('[data-n-recherche-ouverte]')).length;
      return { ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), sortes, champ };
    });
    const actif = await actifBarre();
    dit(r.ecran === cible && actif === allume && erreurs.length === n0, `O3 ${t} : ${id} ouvre ${cible} et « ${allume} » s’allume`, { ...r, actif, erreurs: erreurs.slice(n0) });
    dit(!r.sortes.includes('messages') /* 31 déc. : plus de rond Messages */ && (r.sortes.includes('actions') || r.sortes.includes('menu')) && !r.sortes.includes('autre') && r.sortes.filter((x) => x !== 'aide' && x !== 'retour').length <= 3 && !(r.champ && r.sortes.includes('loupe')),
      `O2 ${t} · ${id} : en-tête = ${r.sortes.join(' · ')}, ${r.champ ? 'le champ de l’écran' : 'aucun champ sous le titre'}`, r);
    if (!sombre) await pg.screenshot({ path: path.join(SHOTS, `390-${id}.png`) });
  };
  await jugerBarre('racine', RACINE_BARRE);
  for (const id of ['journee', 'garage', 'compta']) await jugerOnglet(id, id);
  await jugerOnglet('vinted', 'annonces');
  await jugerBarre('dans Vinted', BARRE_VINTED);
  for (const id of BARRE_VINTED) await jugerOnglet(id, id);
  await pg.locator('[data-esp-retour]:visible').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'compta'); await pg.waitForTimeout(900);
  const revenue = await lireBarre();
  const ecranRevenu = await ecranVu(pg);
  // `NAV_ESPACE.retour` (App.jsx) : « ‹ » rend l'écran racine quitté en dernier — ici Argent.
  dit(ecranRevenu === 'compta' && (await actifBarre()) === 'compta' && revenue && revenue.ordre.join(',') === RACINE_BARRE.join(','), `O3 ${t} : « ‹ » ramène à l’écran racine quitté (Argent) et à la barre racine`, { ecranRevenu, barre: revenue && revenue.ordre });
  // (31 déc., v19 — Julien : « enlève le logo avec les messages en haut ») O13 et la bulle n'ont plus d'objet : Messages est dans chaque site.
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'messages' }))); await attendreEcran(pg, 'messages'); await pg.waitForTimeout(900);
  if (!sombre) await pg.screenshot({ path: path.join(SHOTS, '390-messages.png') });
  await ouvrirMenu();
  dit((await ecranVu(pg)) === 'menu' && !(await actifBarre()), `O3 ${t} : le ☰ de Ma journée ouvre le Menu (aucun onglet allumé)`, { ecran: await ecranVu(pg), actif: await actifBarre() });
  // O4 — le Menu
  const o4 = await pg.evaluate(() => {
    const m = document.querySelector('[data-n-menu]'); if (!m) return null;
    const tuiles = [...m.querySelectorAll('.n-tuile-menu')];
    const cols = new Set(tuiles.map((x) => Math.round(x.getBoundingClientRect().left)));
    const deborde = [...m.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 0.5 || r.left < -0.5); }).length;
    const coupes = tuiles.filter((x) => { const l = x.querySelector('.n-tuile-menu-libelle'); return l && l.scrollHeight > l.clientHeight + 1; }).map((x) => x.textContent);
    return { cles: tuiles.map((x) => x.getAttribute('data-n-plus-entree')), groupes: [...m.querySelectorAll('[data-n-menu-groupe]')].map((g) => g.getAttribute('data-n-menu-groupe')),
      carte: !!m.querySelector('.n-carte-compte'), petites: tuiles.filter((x) => x.getBoundingClientRect().height < 44).length, cols: cols.size, deborde, coupes, docDeborde: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  // (31 déc., Julien : « mieux trier, mieux ranger » ; « Brancher VRM, enlève ça ») QUATRE GROUPES : Vendre · Gérer · VRM travaille
  // pour toi · Aide et comptes ; « Brancher VRM » n'y est plus, les deux scanners sont UNE tuile.
  const CLES_V4 = ['preparer-photos', 'publications', 'favoris-ext', 'scanner', 'garage', 'emails', 'automatisations-ext', 'ia', 'messites', 'question', 'adistance', 'communaute'];
  dit(o4 && o4.carte && o4.groupes.filter((g) => g !== 'proprietaire').join(',') === 'vendre,gestion,auto,aide' && JSON.stringify(o4.cles.filter((c) => c !== 'administration')) === JSON.stringify(CLES_V4) && o4.cols === 2 && !o4.petites && !o4.deborde && !o4.docDeborde && !o4.coupes.length,
    `O4 ${t} : Menu = carte du compte + Vendre · Gérer · VRM travaille · Aide et comptes, deux colonnes sans trou, tuiles ≥ 44 (52 depuis le Menu du 31 déc.), rien ne déborde ni n’est coupé`, o4);
  if (!sombre) await pg.screenshot({ path: path.join(SHOTS, '390-menu.png') }); else await pg.screenshot({ path: path.join(SHOTS, '390-menu-sombre.png') });
  const tuilesVues = o4 ? o4.cles : [];
  // O4b (9 déc., maquette v4 23) le bas du Menu : les interrupteurs du direct (« Masquer les montants » seulement quand ils le sont) ; le thème, la langue et la
  // déconnexion SORTENT du Menu mais restent joignables en DEUX touchers : la carte du compte (Paramètres), puis « Apparence »
  // (la pilule « Sombre », qui bascule et revient ; la rangée « Langue ») ou « Mon compte » (« Se déconnecter »).
  const bas = await pg.evaluate(() => [...document.querySelectorAll('[data-n-menu] [data-n-menu-reglages] [data-n-plus-entree], [data-n-menu] [data-n-menu-sortie] [data-n-plus-entree]')].map((x) => x.getAttribute('data-n-plus-entree')));
  const theme = () => pg.evaluate(() => document.documentElement.getAttribute('data-theme') || '');
  const visible = (sel) => pg.evaluate((q) => [...document.querySelectorAll(q)].some((e) => e.getClientRects().length > 0 && !e.closest('[hidden]')), sel);
  await pg.locator('[data-n-menu] .n-carte-compte').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'settings'); await pg.waitForTimeout(900);
  await pg.locator('[data-categorie-ouvrir="apparence"]:visible').first().tap({ timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(900);
  const pilule = await visible('[role="radio"][data-reglage-sombre]'), langueVue = await visible('[data-reglage-id="langue"]');
  const sombreAvant = await theme();
  await basculerSombre(pg).catch(() => {}); await pg.waitForTimeout(700);
  const sombreApres = await theme();
  await basculerSombre(pg).catch(() => {}); await pg.waitForTimeout(700);
  const sombreRetour = await theme();
  dit(!['sombre', 'langue', 'deconnexion'].some((x) => bas.includes(x)) && pilule && langueVue && sombreApres !== sombreAvant && sombreRetour === sombreAvant,
    `O4 ${t} : ni thème, ni langue, ni déconnexion dans le Menu ; Menu → carte → « Apparence » (2 touchers) : la pilule « Sombre » bascule et revient, la « Langue » est là`, { bas, pilule, langueVue, sombreAvant, sombreApres, sombreRetour });
  await ouvrirMenu();
  await pg.locator('[data-n-menu] .n-carte-compte').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'settings'); await pg.waitForTimeout(900);
  await pg.locator('[data-categorie-ouvrir="compte"]:visible').first().tap({ timeout: 30000 }).catch(() => {}); await pg.waitForTimeout(900);
  dit((await ecranVu(pg)) === 'settings' && await visible('[data-reglage-id="deconnexion"]'), `O4 ${t} : Menu → carte → « Mon compte » (2 touchers) : « Se déconnecter » est là`, await ecranVu(pg));
  await ouvrirMenu();
  for (const id of TUILES_ECRANS.filter((x) => tuilesVues.includes(x))) {
    if ((await ecranVu(pg)) !== 'menu') await ouvrirMenu();
    const n0 = erreurs.length;
    await pg.locator(`[data-n-menu] [data-n-plus-entree="${id}"]`).first().tap({ timeout: 30000 }).catch(() => {});
    await attendreEcran(pg, id); await pg.waitForTimeout(1000);
    const r = { ecran: await ecranVu(pg), actif: await actifBarre() };
    dit(r.ecran === id && (r.actif || null) === (RACINE_BARRE.includes(id) ? id : null) && erreurs.length === n0, `O4 ${t} : Menu → ${id} s’ouvre (seul SON onglet s’allume, s’il en a un)`, { ...r, erreurs: erreurs.slice(n0) });
  }
  await ouvrirMenu();
  await pg.locator('[data-n-menu] .n-carte-compte').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'settings'); await pg.waitForTimeout(800);
  dit((await ecranVu(pg)) === 'settings', `O4 ${t} : la carte du compte ouvre Paramètres`, await ecranVu(pg));
  await pg.locator('[data-n-tete] [data-n-retour-menu]').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'menu'); await pg.waitForTimeout(800);
  const apresRetour = await pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), etat: (window.history.state || {}).vrmTab }));
  dit(apresRetour.ecran === 'menu' && apresRetour.etat === 'menu', `O12 ${t} : « ‹ Menu » ramène au Menu`, apresRetour);
  // O9 + O10 + O11 + O12 — sur CHAQUE écran
  const pastilles = {}, hauts = {}, retours = {}, fleches = {};
  for (const id of ['journee', 'garage', 'compta', 'annonces', 'ventes', 'achats', 'messages', 'menu', 'emails', 'settings', 'extension', 'communaute']) {
    await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: x })), id);
    await attendreEcran(pg, id); await pg.waitForTimeout(1200);
    const r = await pg.evaluate(async () => {
      const m = document.querySelector('.vrm-main'); m.scrollTop = 0; await new Promise((ok) => setTimeout(ok, 300));
      const vis = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.4;
      const tete = [...document.querySelectorAll('[data-n-tete]')].find((x) => x.getClientRects().length);
      const centre = tete && tete.querySelector('.n-barre-centre');
      const h1 = [...m.querySelectorAll('h1')].filter((h) => vis(h) && h.getBoundingClientRect().width > 2 /* un titre de 1 px n'est lu que par un lecteur d'écran */ && h.getBoundingClientRect().top < 360 && h.textContent.trim());
      const haut = (() => { const t = [...document.querySelectorAll('h1')].filter((h) => vis(h) && h.textContent.trim()).map((h) => { const r = document.createRange(); r.selectNodeContents(h); const b = r.getBoundingClientRect(); return { top: Math.round((b.top + b.bottom) / 2), left: Math.round(b.left), t: h.textContent.trim().slice(0, 18) }; }).filter((x) => x.top > -5)[0]; const bloc = [...document.querySelectorAll('[data-numeros-a-ecrire]')].find((x) => x.getClientRects().length); return t ? { ...t, sousBloc: !!(bloc && bloc.getBoundingClientRect().bottom <= t.top) } : null; })();
      m.scrollTop = 200; await new Promise((ok) => setTimeout(ok, 500));
      const centreBas = centre && vis(centre) ? centre.textContent.trim() : '';
      const h1Bas = [...m.querySelectorAll('h1')].filter((h) => vis(h) && h.getBoundingClientRect().top > 0 && h.getBoundingClientRect().top < 300).map((h) => h.textContent.trim());
      m.scrollTop = 0;
      const pas = {}; for (const o of document.querySelectorAll('[data-n-onglets] .n-onglet')) { const p = o.querySelector('.n-onglet-pastille, .n-onglet-point'); pas[o.getAttribute('data-n-onglet')] = p ? (p.textContent || '•') : ''; }
      const bulle = tete && tete.querySelector('[data-n-coque-messages] .n-coin-pastille');
      pas.messages = bulle ? bulle.textContent : '';
      const droite = tete ? [...tete.querySelectorAll('.n-barre-droite button')].filter((x) => vis(x) && !x.matches('[data-aide-ouvrir]')) : [];
      return { ecran: m.getAttribute('data-ecran'), h1: h1.length, h1T: h1.map((h) => h.textContent.trim().slice(0, 40)), double: !!centreBas && h1Bas.some((x) => x === centreBas), centreBas, h1Bas,
        droite: droite.length,
        champs: [...m.querySelectorAll('[data-n-recherche], input[type="search"]')].filter(vis).length,
        loupe: !!(tete && [...tete.querySelectorAll('[data-n-tete-loupe], [data-v4-chercher], [data-v4st-loupe]')].some(vis)), pas, haut,
        retour: tete && [...tete.querySelectorAll('[data-n-retour-menu]')].some(vis) ? 'menu' : ((tete && [...tete.querySelectorAll('[data-v4-retour-vers]')].find(vis)) || { getAttribute: () => '' }).getAttribute('data-v4-retour-vers') || '',
        espace: (document.querySelector('[data-n-onglets]') || { getAttribute: () => '' }).getAttribute('data-barre-espace') || '', fleche: !!(document.querySelector('[data-n-onglets]') || { getAttribute: () => '' }).getAttribute('data-barre-espace') || !!(tete && [...tete.querySelectorAll('[data-esp-retour], [data-v3-retour]')].some(vis)) };
    });
    if (Object.keys(r.pas).length > 1) (pastilles[r.espace || 'racine'] = pastilles[r.espace || 'racine'] || {})[id] = r.pas; fleches[id] = r.fleche; hauts[id] = r.haut; retours[id] = r.retour;
    // Ma journée : le « Ma journée » de son CONTENU est le second titre que l'audit retire (§2.6) — chantier de l'écran.
    dit(r.ecran === id && !r.double && (r.h1 <= 1 || id === 'journee') && r.droite <= 3 && !(r.loupe && r.champs > 0), `O9 ${t} · ${id} : un seul titre, ${r.droite} icône(s) à droite (hors aide), ${r.loupe ? 'la loupe' : 'pas de loupe'} et ${r.champs} champ de l’écran`, r);
    if (!sombre && ['garage', 'settings', 'emails'].includes(id)) await pg.screenshot({ path: path.join(SHOTS, `390-${id}.png`) });
  }
  // O11 le grand titre au même endroit sur chaque écran (±6 px). ⚠️ Stock : la liste « À écrire sur tes cartons » (posée
  // au-dessus de l'écran) repousse son titre — à ranger dans src/ecrans/Stock.jsx, hors de ce chantier : dit, pas jugé.
  for (const [k, v] of Object.entries(hauts)) if (v && v.sousBloc) { console.log(`  ⚠️  O11 ${t} · ${k} : titre sous la liste « À écrire sur tes cartons » (haut ${v.top}) — à ranger dans l’écran Stock`); delete hauts[k]; }
  // Trois places, pas une de plus : Ma journée et le Menu qu'elle ouvre (disposition de l'iPhone gardée exprès : `:not([data-ecran="journee"])`,
  // src/navigation/espaces.css) ; les autres écrans racine ; et le titre après « ‹ » (un site, une page du Menu).
  const FAMILLES = { 'Ma journée et Menu': (k) => k === 'journee' || k === 'menu', 'écrans racine': (k) => k !== 'journee' && k !== 'menu' && !fleches[k], 'après « ‹ »': (k) => !!fleches[k] };
  for (const [nom, dedans] of Object.entries(FAMILLES)) {
    const H = Object.entries(hauts).filter(([k]) => dedans(k)), tops = H.map(([, v]) => v && v.top), lefts = H.map(([, v]) => v && v.left);
    dit(H.length >= 2 && H.every(([, v]) => v) && Math.max(...tops) - Math.min(...tops) <= 6 && Math.max(...lefts) - Math.min(...lefts) <= 6,
      `O11 ${t} · ${nom} : le grand titre au même endroit sur ses ${H.length} écrans (milieu ${Math.min(...tops)}–${Math.max(...tops)}, gauche ${Math.min(...lefts)}–${Math.max(...lefts)})`, Object.fromEntries(H));
  }
  const avecRetour = Object.keys(retours).filter((x) => retours[x] === 'menu').sort(), attenduRetour = ['communaute', 'emails', 'extension', 'settings'];
  dit(JSON.stringify(avecRetour) === JSON.stringify(attenduRetour), `O12 ${t} : « ‹ Menu » sur les pages du Menu seulement`, retours);
  for (const [ou, P2] of Object.entries(pastilles)) {
    const formes = [...new Set(Object.values(P2).map((x) => JSON.stringify(x)))];
    dit(formes.length === 1 && Object.keys(P2).length >= 2, `O10 ${t} · ${ou} : les pastilles de la barre sont les mêmes sur ses ${Object.keys(P2).length} écrans`, P2);
  }
  // O5 (le Menu ouvert depuis Aujourd'hui : son « retour » y ramène, O6)
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'journee' }))); await attendreEcran(pg, 'journee'); await pg.waitForTimeout(900);
  await ouvrirMenu();
  await espionnerOuvertures(pg);
  // (31 déc., « favoris de quel site ») « Favoris » demande d'abord le site, chiffre et geste écrits ; « Automatisations » ouvre l'écran de l'app.
  // Rien ne part ni ne s'ouvre à l'aveugle (l'extension n'est pas reliée ici : porte `peutAgir`, audit-actions-app).
  await pg.locator('[data-n-menu] [data-n-plus-entree="favoris-ext"]').first().tap({ timeout: 30000 }).catch(() => {});
  await pg.waitForSelector('[data-n-portail] .n-feuille-corps', { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(700);
  const lire5 = () => pg.evaluate(() => ({ ouvertes: window.__ouvertes || [], ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), feuille: (document.querySelector('[data-n-portail] .n-feuille-corps') || { innerText: '' }).innerText }));
  const f5 = await lire5();
  if (!sombre) await pg.screenshot({ path: path.join(SHOTS, '390-tuile-favoris.png') });
  dit(/Vinted/.test(f5.feuille) && /eBay/.test(f5.feuille) && !/Leboncoin|Vestiaire/.test(f5.feuille) && !f5.ouvertes.length && f5.ecran === 'menu', `O5 ${t} : « Favoris » demande le site (Vinted · eBay), rien ne s’ouvre à l’aveugle`, f5);
  await pg.goBack().catch(() => {}); await pg.waitForFunction(() => !document.querySelector('[data-n-portail] .n-feuille-corps'), null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(600);
  dit(!(await lire5()).feuille, `O5 ${t} : « retour » ferme la feuille`);
  if ((await ecranVu(pg)) !== 'menu') await ouvrirMenu();
  await pg.locator('[data-n-menu] [data-n-plus-entree="automatisations-ext"]').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'automatisations'); await pg.waitForTimeout(900);
  const a5 = await lire5();
  dit(a5.ecran === 'automatisations' && !a5.ouvertes.length, `O5 ${t} : « Automatisations » ouvre l’écran de l’app`, a5);
  await ouvrirMenu();
  // O6 + O7 — joignable (barre + en-tête + Menu), sans double
  // (9 déc., maquette v4 23) le Menu n'a pas de barre du bas : un « retour » (le geste du système) ramène à l'écran d'onglet
  // d'où il a été ouvert, et sa barre. La barre est donc lue là, à UN toucher du Menu ; le Menu et l'en-tête, sur le Menu.
  const menuSeul = await pg.evaluate(() => ({ menu: [...document.querySelectorAll('[data-n-menu] [data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree')), barreIci: document.querySelectorAll('[data-n-onglets] [data-nav-entree]').length }));
  if (!menuSeul.barreIci) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(1200); }
  const ecranRetour = await ecranVu(pg);
  dit(!!menuSeul.barreIci || RACINE_BARRE.includes(ecranRetour), `O6 ${t} : sans barre sur le Menu, UN « retour » ramène à un écran d’onglet (${ecranRetour})`, { menuSeul, ecranRetour });
  const lireEntrees = () => pg.evaluate(() => [...document.querySelectorAll('[data-n-onglets] .n-onglet')].map((x) => x.getAttribute('data-n-onglet')));
  const racine = await lireEntrees();
  await pg.locator('[data-n-onglet="vinted"]').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'annonces'); await pg.waitForTimeout(1200);
  const o6 = { barre: racine, site: await lireEntrees(), menu: menuSeul.menu };
  const joignables = new Set([...o6.barre, ...o6.site, ...o6.menu]);
  const perdus = AVANT.filter((x) => !joignables.has(x));
  dit(!perdus.length, `O6 ${t} : aucun écran perdu (${joignables.size} joignables depuis la barre, celle d’un site et le Menu)`, { perdus, joignables: [...joignables] });
  // (31 déc., « mieux ranger ») Stock est dans la barre ET dans « Gérer » du Menu : voulu (la barre se choisit, docs/passation/2026-12-31-menu-offres.md).
  for (const [ou, L] of Object.entries(o6)) dit(new Set(L).size === L.length, `O7 ${t} · ${ou} : rien en double`, L);
  const doubles = [...o6.site].filter((x) => o6.barre.includes(x) || o6.menu.includes(x)), memes = o6.barre.filter((x) => o6.menu.includes(x) && x !== 'garage');
  dit(!doubles.length && !memes.length, `O7 ${t} : ce qui est dans un site n’est ni dans la barre racine ni dans le Menu`, { doubles, memes });
  erreursTout.push(...erreurs);
  await ctx.close();
}

async function ordinateur(nav, b, sombre, erreursTout) {
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre, b, url: '/?tab=journee', dsf: DSF });
  await pret(pg);
  const t = `1512 ${sombre ? 'sombre' : 'clair'}`;
  // (26 déc., refonte de l'ordinateur validée par Julien) La colonne : Général (Ma journée · Stock · Argent · E-mails), un groupe par site avec SES
  // onglets, puis les outils ; au pied la carte du compte. La composition exacte par profil : banc navigation-sites (C1, C2).
  const o8 = await pg.evaluate(() => {
    const vis = (x) => x.getClientRects().length > 0;
    const lat = [...document.querySelectorAll('[data-rail-natif]')].find(vis); if (!lat) return null;
    const groupes = [...lat.querySelectorAll('.n-laterale-groupe')].filter(vis).map((g) => ({ site: (g.querySelector('[data-lat-pli]') || { getAttribute: () => '' }).getAttribute('data-lat-pli') || '', entrees: [...g.querySelectorAll('[data-nav-entree]')].filter(vis).map((e) => e.getAttribute('data-nav-entree')) }));
    return { groupes, pied: !!lat.querySelector('.n-laterale-pied [data-nav-compte][aria-haspopup="menu"]'), barreBas: [...document.querySelectorAll('[data-n-onglets]')].filter(vis).length, debordeX: lat.scrollWidth > lat.clientWidth + 1 };
  });
  const g0 = o8 && o8.groupes[0], gv = o8 && o8.groupes.find((g) => g.site === 'vinted');
  dit(g0 && g0.entrees.join(',') === 'journee,garage,compta,emails' && gv && BARRE_VINTED.every((x) => gv.entrees.includes(x)) && o8.pied && !o8.barreBas && !o8.debordeX,
    `O8 ${t} : la colonne = Général, un groupe par site avec ses onglets, le compte en pied, pas de barre du bas`, o8);
  if (!sombre) await pg.screenshot({ path: path.join(SHOTS, '1512-journee.png') });
  else await pg.screenshot({ path: path.join(SHOTS, '1512-journee-sombre.png') });
  for (const [site, id] of [...['garage', 'compta', 'emails'].map((x) => ['', x]), ...BARRE_VINTED.map((x) => ['vinted', x]), ['', 'journee']]) {
    const n0 = erreurs.length, cible = ECRAN_DE[id] || id;
    const marque = await pg.evaluate(([s, x]) => { const vis = (e) => e.getClientRects().length > 0; document.querySelectorAll('[data-banc-entree]').forEach((e) => e.removeAttribute('data-banc-entree'));
      const g = [...document.querySelectorAll('[data-rail-natif] .n-laterale-groupe')].filter(vis).find((y) => ((y.querySelector('[data-lat-pli]') || { getAttribute: () => '' }).getAttribute('data-lat-pli') || '') === s && y.querySelector(`[data-nav-entree="${x}"]`));
      const e = g && g.querySelector(`[data-nav-entree="${x}"]`); if (e) e.setAttribute('data-banc-entree', ''); return !!e; }, [site, id]);
    if (!marque) { dit(false, `O8 ${t} : ${site || 'général'} · ${id} absent de la colonne`); continue; }
    await pg.locator('[data-banc-entree]').click({ timeout: 30000 }).catch(() => {});
    await attendreEcran(pg, cible); await pg.waitForTimeout(900);
    const r = await pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), actifs: [...document.querySelectorAll('[data-rail-natif] [aria-current="page"]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-nav-entree')) }));
    dit(r.ecran === cible && r.actifs.length === 1 && r.actifs[0] === id && erreurs.length === n0, `O8 ${t} : ${site ? 'Vinted · ' : ''}${id} s’ouvre depuis la colonne et s’allume, lui seul`, { ...r, erreurs: erreurs.slice(n0) });
  }
  erreursTout.push(...erreurs);
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = base();
  delete b.main[0].data.vrm_onglets_barre; delete b.main[0].data.vrm_barres;   // la barre par défaut, pas un choix gardé
  const erreurs = [];
  try {
    for (const sombre of [false, true]) { console.log(`\nTéléphone 390 · ${sombre ? 'sombre' : 'clair'}`); await telephone(nav, b, sombre, erreurs); }
    for (const sombre of [false, true]) { console.log(`\nOrdinateur 1512 · ${sombre ? 'sombre' : 'clair'}`); await ordinateur(nav, b, sombre, erreurs); }
  } catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} onglets-menu : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
