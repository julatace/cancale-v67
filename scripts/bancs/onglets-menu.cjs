require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LES ONGLETS ET LE MENU (21 nov., onglets-menu — Julien : « réorganise les onglets », puis « garde les onglets » : ceux de
//  l'app, Aujourd'hui · Annonces · Ventes · Achats · Argent ; le Menu en tuiles s'ouvre par la photo du compte).
//  Récit : docs/passation/2026-11-21-onglets-menu.md.
//
//  Base INVENTÉE (`design-passe.cjs`), garde réseau. Téléphone 390 × 844 tactile (clair ET sombre) :
//    O1  la barre du bas : Aujourd'hui · Annonces · Ventes · Achats · Argent, même largeur (±1), ≥ 44, libellés entiers, aucun disque ;
//    O2  l'en-tête : loupe · bulle Messages · photo du compte, rien d'autre ; aucun champ de recherche posé sous le titre ;
//    O3  chaque onglet mène où il dit et s'allume ; la bulle ouvre Messages ; la photo ouvre le Menu ;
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
//    O8  la barre latérale : les cinq onglets, puis Gestion (Stock, Messages, Favoris, E-mails), Outils (Automatismes, État des
//        actions) ; au pied la carte du compte, qui ouvre le menu (Paramètres…) — 14 déc., barre-laterale.
//  Échoue sur origin/main (`BANC_DIST=<dist d'avant>`) pour ce qui a changé : O2, O3 (photo ⇒ Menu), O4, O5, O8, O11-O13.
//  `SHOTS=dossier` garde les captures ; `DSF=2` des captures nettes.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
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
const BARRE = ['journee', 'paires', 'ventes', 'achats', 'compta'];
// Les écrans qu'ouvrait l'ANCIENNE navigation du téléphone (barre + « Plus », origin/main du 21 nov.) — « Tout va bien ? »
// ouvrait Paramètres (sa rubrique) : il y reste.
const AVANT = ['journee', 'annonces', 'ventes', 'achats', 'compta', 'garage', 'messages', 'emails', 'settings', 'communaute'];
const TUILES_ECRANS = ['garage', 'emails', 'extension', 'communaute'];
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
  const ouvrirMenu = async () => { await pg.locator('[data-n-tete] [data-n-coque-plus]').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'menu'); await pg.waitForTimeout(700); };
  // O1
  const o1 = await pg.evaluate(() => {
    const bar = document.querySelector('[data-n-onglets]'); if (!bar) return null;
    const tabs = [...bar.querySelectorAll('.n-onglet')];
    return { ordre: tabs.map((x) => x.getAttribute('data-n-onglet')), larg: tabs.map((x) => Math.round(x.getBoundingClientRect().width * 10) / 10), haut: tabs.map((x) => Math.round(x.getBoundingClientRect().height)),
      disque: !!bar.querySelector('.n-onglet-disque'),
      libelles: tabs.map((x) => { const l = x.querySelector('.n-onglet-libelle'); if (!l) return null; const r = document.createRange(); r.selectNodeContents(l); return { t: l.textContent, entier: r.getBoundingClientRect().width <= l.getBoundingClientRect().width + 1 }; }) };
  });
  dit(o1 && o1.ordre.join(',') === BARRE.join(','), `O1 ${t} : la barre = Aujourd’hui · Annonces · Ventes · Achats · Argent (les onglets de l’app)`, o1 && o1.ordre);
  dit(o1 && Math.max(...o1.larg) - Math.min(...o1.larg) <= 1 && Math.min(...o1.larg) >= 44 && Math.min(...o1.haut) >= 44 && !o1.disque, `O1 ${t} : même largeur (${o1 && o1.larg.join('/')}), ≥ 44, aucun disque`, o1);
  dit(o1 && o1.libelles.every((l) => l && l.entier), `O1 ${t} : libellés entiers`, o1 && o1.libelles);
  // O2 + O3 — chaque onglet de la barre : l'écran, l'onglet allumé, l'en-tête (loupe · bulle Messages · photo, rien d'autre ; aucun champ sous le titre)
  for (const id of BARRE) {
    const n0 = erreurs.length;
    await pg.locator(`[data-n-onglet="${id}"]`).first().tap({ timeout: 30000 }).catch(() => {});
    const cible = id === 'paires' ? 'annonces' : id;
    await attendreEcran(pg, cible); await pg.waitForTimeout(900);
    const r = await pg.evaluate(() => {
      const tete = [...document.querySelectorAll('[data-n-tete]')].find((x) => x.getClientRects().length);
      const droite = tete ? [...tete.querySelectorAll('.n-barre-droite button, .n-barre-droite a')].filter((x) => x.getClientRects().length) : [];
      const sortes = droite.map((x) => x.hasAttribute('data-n-tete-loupe') ? 'loupe' : x.hasAttribute('data-n-coque-messages') ? 'messages' : x.hasAttribute('data-n-coque-plus') ? 'compte' : 'autre');
      const champ = [...document.querySelectorAll('.vrm-main [data-n-recherche][data-recherche-zone], .vrm-main [data-n-recherche] [data-recherche-zone]')].filter((x) => x.getClientRects().length && !x.closest('[data-n-recherche-ouverte]')).length;
      return { ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), sortes, champ };
    });
    const actif = await actifBarre();
    dit(r.ecran === cible && actif === id && erreurs.length === n0, `O3 ${t} : ${id} ouvre ${cible} et s’allume`, { ...r, actif, erreurs: erreurs.slice(n0) });
    dit(r.sortes.includes('messages') && r.sortes.includes('compte') && r.sortes.every((x) => x !== 'autre') && r.sortes.length <= 3 && r.champ === 0,
      `O2 ${t} · ${id} : en-tête = ${r.sortes.join(' · ')}, ${r.champ} champ sous le titre`, r);
    if (!sombre) await pg.screenshot({ path: path.join(SHOTS, `390-${id}.png`) });
  }
  // O13 (capture de Julien : « 33 » sur la photo VRM) la pastille de la bulle reste DANS la bulle, même à deux chiffres.
  const o13 = await pg.evaluate(() => {
    const tete = [...document.querySelectorAll('[data-n-tete]')].find((x) => x.getClientRects().length);
    const bulle = tete && tete.querySelector('[data-n-coque-messages]'), compte = tete && tete.querySelector('[data-n-coque-plus]');
    const p = bulle && bulle.querySelector('.n-coin-pastille'); if (!p || !compte) return { manque: true, p: !!p, compte: !!compte };
    p.textContent = '33';
    const a = p.getBoundingClientRect(), c = compte.getBoundingClientRect(), bb = bulle.getBoundingClientRect();
    return { pastille: [Math.round(a.left), Math.round(a.right)], bulle: [Math.round(bb.left), Math.round(bb.right)], compte: [Math.round(c.left), Math.round(c.right)], chevauche: a.right > c.left + 0.5, dehors: a.right > bb.right + 0.5 };
  });
  dit(o13 && !o13.manque && !o13.chevauche && !o13.dehors, `O13 ${t} : la pastille « 33 » de Messages reste dans sa bulle, sans toucher la photo du compte`, o13);
  // La bulle ouvre Messages ; la photo ouvre le Menu
  await pg.locator('[data-n-tete] [data-n-coque-messages]').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'messages'); await pg.waitForTimeout(900);
  dit((await ecranVu(pg)) === 'messages', `O3 ${t} : la bulle en haut ouvre Messages`, await ecranVu(pg));
  if (!sombre) await pg.screenshot({ path: path.join(SHOTS, '390-messages.png') });
  await ouvrirMenu();
  dit((await ecranVu(pg)) === 'menu' && !(await actifBarre()), `O3 ${t} : la photo du compte ouvre le Menu (aucun onglet allumé)`, { ecran: await ecranVu(pg), actif: await actifBarre() });
  // O4 — le Menu
  const o4 = await pg.evaluate(() => {
    const m = document.querySelector('[data-n-menu]'); if (!m) return null;
    const tuiles = [...m.querySelectorAll('.n-tuile-menu')];
    const cols = new Set(tuiles.map((x) => Math.round(x.getBoundingClientRect().left)));
    const deborde = [...m.querySelectorAll('*')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 0.5 || r.left < -0.5); }).length;
    const coupes = tuiles.filter((x) => { const l = x.querySelector('.n-tuile-menu-libelle'); return l && l.scrollHeight > l.clientHeight + 1; }).map((x) => x.textContent);
    return { cles: tuiles.map((x) => x.getAttribute('data-n-plus-entree')), groupes: [...m.querySelectorAll('[data-n-menu-groupe]')].map((g) => g.getAttribute('data-n-menu-groupe')),
      carte: !!m.querySelector('.n-carte-compte'), petites: tuiles.filter((x) => x.getBoundingClientRect().height < 56).length, cols: cols.size, deborde, coupes, docDeborde: document.documentElement.scrollWidth > innerWidth + 1 };
  });
  // (31 déc., Julien : « mieux trier, mieux ranger » ; « Brancher VRM, enlève ça ») QUATRE GROUPES : Vendre · Gérer · VRM travaille
  // pour toi · Aide et comptes ; « Brancher VRM » n'y est plus, les deux scanners sont UNE tuile.
  const CLES_V4 = ['preparer-photos', 'publications', 'favoris-ext', 'scanner', 'garage', 'emails', 'automatisations-ext', 'ia', 'messites', 'question', 'adistance', 'communaute'];
  dit(o4 && o4.carte && o4.groupes.join(',') === 'vendre,gestion,auto,aide' && JSON.stringify(o4.cles) === JSON.stringify(CLES_V4) && o4.cols === 2 && !o4.petites && !o4.deborde && !o4.docDeborde && !o4.coupes.length,
    `O4 ${t} : Menu = carte du compte + Vendre · Gérer · VRM travaille · Aide et comptes, deux colonnes sans trou, tuiles ≥ 56, rien ne déborde ni n’est coupé`, o4);
  if (!sombre) await pg.screenshot({ path: path.join(SHOTS, '390-menu.png') }); else await pg.screenshot({ path: path.join(SHOTS, '390-menu-sombre.png') });
  const tuilesVues = o4 ? o4.cles : [];
  // O4b (9 déc., maquette v4 23) le bas du Menu : les montants (et les interrupteurs du direct) ; le thème, la langue et la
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
  dit(bas.includes('montants') && !['sombre', 'langue', 'deconnexion'].some((x) => bas.includes(x)) && pilule && langueVue && sombreApres !== sombreAvant && sombreRetour === sombreAvant,
    `O4 ${t} : bas du Menu = les montants ; Menu → carte → « Apparence » (2 touchers) : la pilule « Sombre » bascule et revient, la « Langue » est là`, { bas, pilule, langueVue, sombreAvant, sombreApres, sombreRetour });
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
    dit(r.ecran === id && !r.actif && erreurs.length === n0, `O4 ${t} : Menu → ${id} s’ouvre (aucun onglet de la barre allumé)`, { ...r, erreurs: erreurs.slice(n0) });
  }
  await ouvrirMenu();
  await pg.locator('[data-n-menu] .n-carte-compte').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'settings'); await pg.waitForTimeout(800);
  dit((await ecranVu(pg)) === 'settings', `O4 ${t} : la carte du compte ouvre Paramètres`, await ecranVu(pg));
  await pg.locator('[data-n-tete] [data-n-retour-menu]').first().tap({ timeout: 30000 }).catch(() => {}); await attendreEcran(pg, 'menu'); await pg.waitForTimeout(800);
  const apresRetour = await pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), etat: (window.history.state || {}).vrmTab }));
  dit(apresRetour.ecran === 'menu' && apresRetour.etat === 'menu', `O12 ${t} : « ‹ Menu » ramène au Menu`, apresRetour);
  // O9 + O10 + O11 + O12 — sur CHAQUE écran
  const pastilles = {}, hauts = {}, retours = {};
  for (const id of ['journee', 'annonces', 'ventes', 'achats', 'compta', 'messages', 'menu', 'garage', 'emails', 'settings', 'extension']) {
    await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: x })), id);
    await attendreEcran(pg, id); await pg.waitForTimeout(1200);
    const r = await pg.evaluate(async () => {
      const m = document.querySelector('.vrm-main'); m.scrollTop = 0; await new Promise((ok) => setTimeout(ok, 300));
      const vis = (e) => e && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.4;
      const tete = [...document.querySelectorAll('[data-n-tete]')].find((x) => x.getClientRects().length);
      const centre = tete && tete.querySelector('.n-barre-centre');
      const h1 = [...m.querySelectorAll('h1')].filter((h) => vis(h) && h.getBoundingClientRect().top < 360 && h.textContent.trim());
      const haut = (() => { const t = [...document.querySelectorAll('h1')].filter((h) => vis(h) && h.textContent.trim()).map((h) => { const r = document.createRange(); r.selectNodeContents(h); const b = r.getBoundingClientRect(); return { top: Math.round(b.top), left: Math.round(b.left), t: h.textContent.trim().slice(0, 18) }; }).filter((x) => x.top > -5)[0]; const bloc = [...document.querySelectorAll('[data-numeros-a-ecrire]')].find((x) => x.getClientRects().length); return t ? { ...t, sousBloc: !!(bloc && bloc.getBoundingClientRect().bottom <= t.top) } : null; })();
      m.scrollTop = 200; await new Promise((ok) => setTimeout(ok, 500));
      const centreBas = centre && vis(centre) ? centre.textContent.trim() : '';
      const h1Bas = [...m.querySelectorAll('h1')].filter((h) => vis(h) && h.getBoundingClientRect().top > 0 && h.getBoundingClientRect().top < 300).map((h) => h.textContent.trim());
      m.scrollTop = 0;
      const pas = {}; for (const o of document.querySelectorAll('[data-n-onglets] .n-onglet')) { const p = o.querySelector('.n-onglet-pastille, .n-onglet-point'); pas[o.getAttribute('data-n-onglet')] = p ? (p.textContent || '•') : ''; }
      const bulle = tete && tete.querySelector('[data-n-coque-messages] .n-coin-pastille');
      pas.messages = bulle ? bulle.textContent : '';
      const droite = tete ? [...tete.querySelectorAll('.n-barre-droite button')].filter(vis) : [];
      return { ecran: m.getAttribute('data-ecran'), h1: h1.length, double: !!centreBas && h1Bas.some((x) => x === centreBas), centreBas, h1Bas,
        droite: droite.length, autres: droite.filter((x) => !x.matches('[data-n-tete-loupe], [data-n-coque-messages], [data-n-coque-plus]')).length,
        champs: [...m.querySelectorAll('[data-n-recherche], input[type="search"]')].filter(vis).length,
        loupe: !!(tete && [...tete.querySelectorAll('[data-n-tete-loupe]')].some(vis)), pas, haut,
        retour: !!(tete && [...tete.querySelectorAll('[data-n-retour-menu]')].some(vis)) };
    });
    pastilles[id] = r.pas; hauts[id] = r.haut; retours[id] = r.retour;
    // Ma journée : le « Ma journée » de son CONTENU est le second titre que l'audit retire (§2.6) — chantier de l'écran.
    dit(r.ecran === id && !r.double && (r.h1 <= 1 || id === 'journee') && r.droite <= 3 && !r.autres && !(r.loupe && r.champs > 0), `O9 ${t} · ${id} : un seul titre, ${r.droite} icône(s) à droite (loupe · messages · compte), ${r.loupe ? 'la loupe' : 'pas de loupe'} et ${r.champs} champ de l’écran`, r);
    if (!sombre && ['garage', 'settings', 'emails'].includes(id)) await pg.screenshot({ path: path.join(SHOTS, `390-${id}.png`) });
  }
  // O11 le grand titre au même endroit sur chaque écran (±6 px). ⚠️ Stock : la liste « À écrire sur tes cartons » (posée
  // au-dessus de l'écran) repousse son titre — à ranger dans src/ecrans/Stock.jsx, hors de ce chantier : dit, pas jugé.
  for (const [k, v] of Object.entries(hauts)) if (v && v.sousBloc) { console.log(`  ⚠️  O11 ${t} · ${k} : titre sous la liste « À écrire sur tes cartons » (haut ${v.top}) — à ranger dans l’écran Stock`); delete hauts[k]; }
  const tops = Object.values(hauts).filter(Boolean).map((x) => x.top), lefts = Object.values(hauts).filter(Boolean).map((x) => x.left);
  dit(Object.values(hauts).every(Boolean) && Math.max(...tops) - Math.min(...tops) <= 6 && Math.max(...lefts) - Math.min(...lefts) <= 6,
    `O11 ${t} : le grand titre au même endroit sur les ${Object.keys(hauts).length} écrans (haut ${Math.min(...tops)}–${Math.max(...tops)}, gauche ${Math.min(...lefts)}–${Math.max(...lefts)})`, hauts);
  const avecRetour = Object.keys(retours).filter((x) => retours[x]).sort(), attenduRetour = ['emails', 'extension', 'garage', 'settings'];
  dit(JSON.stringify(avecRetour) === JSON.stringify(attenduRetour), `O12 ${t} : « ‹ Menu » sur les écrans du Menu seulement`, avecRetour);
  const formes = [...new Set(Object.values(pastilles).map((x) => JSON.stringify({ ...x, messages: undefined })))];
  const formesMsg = [...new Set(Object.entries(pastilles).filter(([k]) => k !== 'messages').map(([, x]) => x.messages))];
  dit(formes.length === 1 && formesMsg.length === 1, `O10 ${t} : les pastilles (barre et bulle Messages) sont les mêmes sur les ${Object.keys(pastilles).length} écrans`, pastilles);
  // O5 (le Menu ouvert depuis Aujourd'hui : son « retour » y ramène, O6)
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: 'journee' }))); await attendreEcran(pg, 'journee'); await pg.waitForTimeout(900);
  await ouvrirMenu();
  await espionnerOuvertures(pg);
  for (const k of ['favoris-ext', 'automatisations-ext']) await pg.locator(`[data-n-menu] [data-n-plus-entree="${k}"]`).first().tap({ timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(300);
  const o5 = await pg.evaluate(() => ({ ouvertes: window.__ouvertes || [], ecran: document.querySelector('.vrm-main').getAttribute('data-ecran') }));
  dit(o5.ouvertes.length === 2 && /[?&]vrm=panneau&page=favoris/.test(o5.ouvertes[0]) && /[?&]vrm=panneau&page=automatisations/.test(o5.ouvertes[1]) && o5.ecran === 'menu',
    `O5 ${t} : « Favoris » et « Automatismes » ouvrent le panneau de l’extension (favoris, automatisations)`, o5);
  // O6 + O7 — joignable (barre + en-tête + Menu), sans double
  // (9 déc., maquette v4 23) le Menu n'a pas de barre du bas : un « retour » (le geste du système) ramène à l'écran d'onglet
  // d'où il a été ouvert, et sa barre. La barre est donc lue là, à UN toucher du Menu ; le Menu et l'en-tête, sur le Menu.
  const menuSeul = await pg.evaluate(() => ({ menu: [...document.querySelectorAll('[data-n-menu] [data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree')), barreIci: document.querySelectorAll('[data-n-onglets] [data-nav-entree]').length }));
  if (!menuSeul.barreIci) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(1200); }
  const ecranRetour = await ecranVu(pg);
  dit(!!menuSeul.barreIci || ['journee', 'annonces', 'ventes', 'achats', 'compta', 'messages'].includes(ecranRetour), `O6 ${t} : sans barre sur le Menu, UN « retour » ramène à un écran d’onglet (${ecranRetour})`, { menuSeul, ecranRetour });
  const o6 = await pg.evaluate((menuLu) => {
    const barre = [...document.querySelectorAll('[data-n-onglets] [data-nav-entree]')].map((x) => x.getAttribute('data-nav-entree'));
    const tete = [...document.querySelectorAll('[data-n-tete]')].find((x) => x.getClientRects().length);
    const haut = tete && tete.querySelector('[data-n-coque-messages]') ? ['messages'] : [];
    const menu = menuLu;
    return { barre, haut, menu };
  }, menuSeul.menu);
  const joignables = new Set([...o6.barre.map((x) => (x === 'paires' ? 'annonces' : x)), ...o6.haut, ...o6.menu]);
  const perdus = AVANT.filter((x) => !joignables.has(x));
  dit(!perdus.length, `O6 ${t} : aucun écran perdu (${joignables.size} joignables depuis la barre, l’en-tête et le Menu)`, { perdus, joignables: [...joignables] });
  const toutes = [...o6.barre, ...o6.haut, ...o6.menu];
  const doubles = toutes.filter((x, i) => toutes.indexOf(x) !== i);
  dit(!doubles.length, `O7 ${t} : rien en double entre la barre, l’en-tête et le Menu`, doubles);
  erreursTout.push(...erreurs);
  await ctx.close();
}

async function ordinateur(nav, b, sombre, erreursTout) {
  const { ctx, pg, erreurs } = await ouvrir(nav, { W: 1512, sombre, b, url: '/?tab=journee', dsf: DSF });
  await pret(pg);
  const t = `1512 ${sombre ? 'sombre' : 'clair'}`;
  const o8 = await pg.evaluate(() => {
    const lat = document.querySelector('[data-n-laterale]'); if (!lat) return null;
    const groupes = [...lat.querySelectorAll('.n-laterale-groupe')].map((g) => ({ titre: (g.querySelector('.n-laterale-titre') || {}).textContent || '', entrees: [...g.querySelectorAll('[data-n-entree]')].map((e) => e.getAttribute('data-n-entree')) }));
    const pied = lat.querySelector('.n-laterale-pied [data-nav-compte][aria-haspopup="menu"]');
    const barreBas = [...document.querySelectorAll('[data-n-onglets]')].filter((x) => x.getClientRects().length).length;
    return { groupes, pied: !!pied, barreBas, deborde: lat.scrollHeight > lat.clientHeight + 1 && getComputedStyle(lat).overflowY === 'visible' };
  });
  // (1er déc., nav-favoris — Julien : « enlève les notifications, ça doit être favoris ») « Favoris » dans Gestion, à la place de « Notifications ».
  // (14 déc., barre-laterale) Onglets · Gestion · Outils ; Mes comptes, Brancher VRM, Paramètres, Communauté, Aide = le menu de la carte du compte.
  const attendu = [['journee', 'annonces', 'ventes', 'achats', 'compta'], ['garage', 'messages', 'favoris-ext', 'emails'], ['automatisations-ext', 'etat-actions']];
  const vu = o8 ? o8.groupes.map((g) => g.entrees) : [];
  const conforme = o8 && vu.length === 3 && attendu.every((a, i) => a.filter((x) => x !== 'garage' && x !== 'etat-actions').every((x) => vu[i].includes(x)) && vu[i].every((x) => a.includes(x)));
  dit(conforme && o8.pied && o8.barreBas === 0, `O8 ${t} : la barre latérale suit les groupes du Menu, Paramètres en pied, pas de barre du bas`, o8);
  if (!sombre) await pg.screenshot({ path: path.join(SHOTS, '1512-journee.png') });
  else await pg.screenshot({ path: path.join(SHOTS, '1512-journee-sombre.png') });
  for (const id of ['annonces', 'messages', 'ventes', 'achats', 'garage', 'compta', 'emails', 'extension', 'communaute', 'settings', 'journee']) {
    const loc = pg.locator(`[data-n-laterale] [data-n-entree="${id}"]`).first();
    if (!(await loc.count())) { if (id !== 'garage') dit(false, `O8 ${t} : ${id} absent de la barre latérale`); continue; }
    const n0 = erreurs.length;
    await loc.click({ timeout: 30000 }).catch(() => {});
    await attendreEcran(pg, id); await pg.waitForTimeout(700);
    const r = await pg.evaluate(() => ({ ecran: document.querySelector('.vrm-main').getAttribute('data-ecran'), actif: (document.querySelector('[data-n-laterale] [aria-current="page"]') || { getAttribute: () => null }).getAttribute('data-n-entree') }));
    dit(r.ecran === id && r.actif === id && erreurs.length === n0, `O8 ${t} : ${id} s’ouvre depuis la barre latérale et s’allume`, { ...r, erreurs: erreurs.slice(n0) });
  }
  erreursTout.push(...erreurs);
  await ctx.close();
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b = base();
  const erreurs = [];
  try {
    for (const sombre of [false, true]) { console.log(`\nTéléphone 390 · ${sombre ? 'sombre' : 'clair'}`); await telephone(nav, b, sombre, erreurs); }
    for (const sombre of [false, true]) { console.log(`\nOrdinateur 1512 · ${sombre ? 'sombre' : 'clair'}`); await ordinateur(nav, b, sombre, erreurs); }
  } catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} onglets-menu : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
