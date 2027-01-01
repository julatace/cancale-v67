// ════════════════════════════════════════════════════════════════════════════
//  BANC — ANNONCES : FILTRER PAR MARQUE, TAILLE, COULEUR, COMPTE, PLATEFORME ; TRIER (17 déc.)
//  Julien : « dans Annonces, je veux pouvoir filtrer par marque. Tu prends les marques des annonces Vinted, PAS les marques des
//  titres […] les tailles, les couleurs. Et les prix : trier par prix croissant, décroissant, par compte, par plateforme aussi. »
//
//  Sur l'app RENDUE (le vrai `dist/`, base INVENTÉE : trois comptes Vinted aux marques écrites de trois façons, une marque très
//  longue, des champs absents, une marque seulement dans un titre, des prix absents ; Leboncoin, eBay, Vestiaire ; garde réseau),
//  à 390 tactile et 1512, sombre et clair :
//    F1 « Filtrer » est à côté de la recherche (téléphone) / dans la barre du tableau (ordinateur), 44 au doigt ;
//    F2 la feuille : Plateforme (puis SES comptes, 20 déc.) · Marque · Taille · Couleur, des puces avec leur nombre ; couleurs avec une pastille ;
//    F3 une marque écrite SEULEMENT dans un titre (« Salomon ») n'est jamais proposée ; « Non renseignée » est là, comptée ;
//       « Nike », « nike », « NIKE » = UNE puce ;
//    F4 le nombre d'une puce = la liste qu'on voit en la cochant ; OU dans une section (Nike + Adidas = la somme) ; ET entre
//       sections (+ une taille : le nombre de la taille, lu sous ce choix) ;
//    F5 les filtres posés en puces, « Tout effacer » ; au téléphone la rangée des commandes (Regrouper, tri, vue) ne bouge pas (31 déc.) ;
//    F6 prix croissant / décroissant par le montant, sans prix à la fin ; par compte ;
//    F7 le choix revient après un rechargement (localStorage) ; « Tout effacer » rend tout ;
//    F8 pires cas : 0 annonce (la feuille s'ouvre, rien ne casse) ; 2 000 annonces et 150 marques (recherche dans Marque,
//       ouverture de la feuille mesurée) ; rien ne déborde, aucune erreur de page.
//  `SCENARIOS=mixte,volume,vide` · `FENETRES=390,1512` · `THEMES=sombre,clair` · `SORTIE=…` (captures). Preuve « rouge avant » :
//  sur un build d'origin/main, F1 rougit (aucun `[data-af-filtrer]`). La règle elle-même (titre jamais lu, ET/OU, prix absent) est
//  aussi prouvée par mutation : scripts/audit-annonces-facettes.cjs --prouve.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { baseSite } = require('./minimaliste.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-annonces-facettes');
fs.mkdirSync(SORTIE, { recursive: true });
const FENETRES = liste('FENETRES', '390,1512,1280');
const THEMES = liste('THEMES', 'sombre,clair');
const SCENARIOS = liste('SCENARIOS', 'mixte,volume,vide');
const J = 86400000;

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
// Les annonces d'un compte, réécrites (la forme du dressing : `brand`/`brand_title`, `size`, `color1`, `price: { amount }`).
function poser(b, k, items) {
  const a = b.accounts[k], uid = a.vinted_user_id;
  const lst = b.rows.find((r) => r.id === `harvest_${uid}_listings`);
  lst.data.payload.items = items; lst.data.nItems = items.length; lst.data.payload.pagination = { total_entries: items.length };
  const enl = b.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  if (enl) { enl.data.ids = items.map((x) => x.id); enl.data.items = items.map((x) => ({ id: x.id, title: x.title })); enl.data.n = items.length; }
}
const item = (id, o) => ({ id, title: o.title, ...(o.brand !== undefined ? { brand: o.brand } : {}), ...(o.brand_title !== undefined ? { brand_title: o.brand_title } : {}), size: o.size, status: 'Très bon état',
  ...(o.color1 !== undefined ? { color1: o.color1 } : {}), price: o.prix == null ? null : { amount: String(o.prix) + '.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false,
  favourite_count: id % 5, view_count: 10 + (id % 30), created_at_ts: new Date(Date.now() - ((id % 60) + 1) * J).toISOString(), photo: { url: `https://images1.vinted.net/t/${id}/f800/p.jpeg?s=abc`, high_resolution: { timestamp: Math.floor((Date.now() - ((id % 60) + 1) * J) / 1000) } } });

const LONGUE = 'Maison Mihara Yasuhiro × Converse Édition Collaboration Limitée';
// Le scénario « mixte » : ce qu'on attend, posé à la main.
function baseMixte() {
  const b = ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), P.base());
  const M = [
    // [titre, brand (champ), taille, couleur (champ), prix]
    ['Nike Dunk Low Panda', 'Nike', '42', 'Noir', 85], ['Nike Air Max 1', 'nike', '43', { title: 'Blanc' }, 120], ['Air Force 1 blanche', 'NIKE ', '42', 'Blanc', 9],
    ['Adidas Samba OG', 'Adidas', '40', 'Blanc', 95], ['Adidas Gazelle bleue', 'Adidas', '42', 'Bleu marine', 70], ['Salomon XT-6 comme neuves', '', '44', 'Gris', 140],
    ['Collab rare', LONGUE, '41', 'Multicolore', 310], ['Asics Gel-1130', 'Asics', '41,5', undefined, null], ['Vans Old Skool', { id: 77 }, '', undefined, 35],
    ['New Balance 550', 'New Balance', '42', 'Beige', 110], ['Baskets sans marque', '', '39', 'Rose', 25], ['Nike Cortez', 'Nike', '38', 'Rouge', 60],
  ];
  const parCompte = [[], [], []];
  M.forEach(([title, brand, size, color1, prix], i) => parCompte[i % 3].push(item(7900000000 + i, { title, brand, size, color1, prix })));
  parCompte.forEach((l, k) => poser(b, k, l));
  return b;
}
function baseVolume() {
  const b = ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), P.base());
  const COUL = ['Noir', 'Blanc', 'Gris', 'Beige', 'Bleu', 'Rouge', 'Vert', undefined];
  const parCompte = [[], [], []];
  for (let i = 0; i < 2000; i++) {
    const brand = i % 17 === 0 ? '' : (i % 150 === 3 ? LONGUE : 'Marque ' + String(i % 150).padStart(3, '0'));
    parCompte[i % 3].push(item(7800000000 + i, { title: 'Article ' + i + ' taille ' + (36 + (i % 12)), brand, size: String(36 + (i % 12)), color1: COUL[i % COUL.length], prix: i % 11 === 0 ? null : 20 + (i * 7) % 180 }));
  }
  parCompte.forEach((l, k) => poser(b, k, l));
  return b;
}
function baseVide() { const b = P.base(); for (let k = 0; k < b.accounts.length; k++) poser(b, k, []); return b; }
const BASES = { mixte: baseMixte, volume: baseVolume, vide: baseVide };

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 600))); return ok; };

const vu = (pg, sel) => pg.locator(sel).filter({ visible: true }).first();
async function toucher(pg, tel, sel) {
  const l = vu(pg, sel); if (!(await l.count())) return false;
  await (tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })).catch(() => {});
  await pg.waitForTimeout(350);
  return true;
}
// L'état de l'écran : le bouton, la feuille (sections, puces), la liste (nombre, prix, comptes), la rangée des filtres posés.
const etat = (pg) => pg.evaluate(() => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const r = (e) => { const b = e.getBoundingClientRect(); return { x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) }; };
  const btn = [...document.querySelectorAll('[data-af-filtrer]')].find(v);
  const champ = [...document.querySelectorAll('[data-ad-v4-champ], .n-tt-outils input, [data-tt-outils] input')].find(v);
  const f = [...document.querySelectorAll('[data-af-feuille]')].find(v);
  const sections = f ? [...f.querySelectorAll('[data-af-section]')].map((s) => s.getAttribute('data-af-section')) : [];
  const puces = (s) => (f ? [...f.querySelectorAll(`[data-af-section="${s}"] [data-af-valeur]`)].map((p) => ({ cle: p.getAttribute('data-af-valeur'), n: Number(p.getAttribute('data-af-n')), t: (p.querySelector('.n-af-puce-t') || p).textContent.trim(), on: p.getAttribute('aria-pressed') === 'true', h: Math.round(p.getBoundingClientRect().height), pastille: p.querySelector('[data-af-teinte]') ? p.querySelector('[data-af-teinte]').getAttribute('data-af-teinte') : null })) : []);
  const voir = [...document.querySelectorAll('[data-ad-v4-voir], [data-af-voir]')].find(v);
  const lignes = [...document.querySelectorAll('[data-ad-v4] [data-eg-article], [data-tt-ligne]')].filter(v).filter((e, i, a) => !a.some((x) => x !== e && x.contains(e)));
  const prix = lignes.map((e) => { const p = e.querySelector('[data-ad-prix-v]'); return p ? (p.getAttribute('data-ad-prix-v') === '' ? null : Number(p.getAttribute('data-ad-prix-v'))) : undefined; });
  const nTab = (() => { const t = [...document.querySelectorAll('[data-tt-nombre]')].find(v); return t ? Number(t.getAttribute('data-tt-nombre')) : null; })();
  const actifs = [...document.querySelectorAll('[data-af-actif], [data-af-effacer]')].filter(v).filter((e) => e.hasAttribute('data-af-actif')).map((e) => { const b = e.getBoundingClientRect(); const box = e.closest('[data-af-barre]'); const bb = box ? box.getBoundingClientRect() : { left: 0, right: innerWidth }; return { cle: e.getAttribute('data-af-actif'), y: Math.round(b.top), h: Math.round(b.height), entier: b.left >= Math.max(0, bb.left) - 1 && b.right <= Math.min(innerWidth, bb.right) + 1 }; });
  const effacer = [...document.querySelectorAll('[data-af-effacer]')].find(v);
  const effDernier = !!(effacer && effacer.parentElement && effacer.parentElement.lastElementChild === effacer);
  const outilsCoupes = [...document.querySelectorAll('[data-tt-outils] > *')].filter(v).filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.right > innerWidth + 1; }).map((e) => (e.textContent || e.className).trim().slice(0, 30));
  const barre = [...document.querySelectorAll('[data-af-barre]')].find(v);
  // (revue) les lignes de la barre d'outils du tableau : aucun outil seul sur sa ligne (et UNE ligne dès 1280).
  const outils = [...document.querySelectorAll('[data-tt-outils] > *')].filter(v).filter((e) => e.getBoundingClientRect().width > 0);
  const lignesOutils = {}; for (const o of outils) { const b = o.getBoundingClientRect(); const k = Math.round((b.top + b.bottom) / 2 / 8); (lignesOutils[k] = lignesOutils[k] || []).push((o.textContent || o.className || '').trim().slice(0, 24)); }
  const pub = [...document.querySelectorAll('[data-eg-publier]')].find(v);
  const pubTete = !!(pub && pub.closest('.vrm-barre-haut-droite')), pubOutils = !!(pub && pub.closest('[data-tt-outils]'));
  const cloche = [...document.querySelectorAll('[data-tete-cloche]')].find(v);
  const pubCloche = pub && cloche ? Math.round(cloche.getBoundingClientRect().left - pub.getBoundingClientRect().right) : null;
  // le bas DESSINÉ des pilules d'état (leurs boutons), pas leur boîte qui porte une marge intérieure
  const pilB = [...document.querySelectorAll('[data-ad-v4-pilules] button')].filter(v).map((x) => x.getBoundingClientRect()).filter((b) => b.height > 0);
  const pil = pilB.length ? { y: Math.round(Math.min(...pilB.map((b) => b.top))), h: Math.round(Math.max(...pilB.map((b) => b.bottom)) - Math.min(...pilB.map((b) => b.top))), x: 0, w: 0 } : null;
  const triB = [...document.querySelectorAll('[data-af-barre] [data-ad-v4-tri]')].find(v);
  const premiere = lignes[0] ? r(lignes[0]) : null;
  const corpsF = f && f.closest('.n-feuille-corps');
  return { btn: btn ? { ...r(btn), n: btn.getAttribute('data-af-filtrer') } : null, champ: champ ? r(champ) : null, feuille: !!f, sections,
    marque: puces('marque'), taille: puces('taille'), couleur: puces('couleur'), plateforme: f ? [...f.querySelectorAll('[data-af-site]')].length : 0, compte: f ? [...f.querySelectorAll('[data-af-compte]')].length : 0,
    cherche: !!(f && f.querySelector('[data-af-cherche-marque]')), voir: voir ? Number(voir.getAttribute('data-ad-v4-voir') || voir.getAttribute('data-af-voir')) : null,
    n: lignes.length, nTab, nArt: new Set(lignes.map((e) => e.getAttribute('data-eg-article'))).size, prix, comptes: lignes.map((e) => e.getAttribute('data-eg-compte') || ''), tri: triB ? r(triB) : null, eff: effacer ? r(effacer) : null, lignesOutils: Object.values(lignesOutils), pubTete, pubOutils, pubCloche, pilules: pil, actifs, effDernier, outilsCoupes, barre: barre ? r(barre) : null, premiere,
    debordeF: !!(corpsF && corpsF.scrollWidth > corpsF.clientWidth + 1), debord: document.documentElement.scrollWidth > innerWidth + 1, vide: !!document.querySelector('[data-af-vide]') };
});
const capture = (pg, nom) => pg.screenshot({ path: path.join(SORTIE, nom + '.png') }).catch(() => {});
async function ouvrirFeuille(pg, tel) { await toucher(pg, tel, '[data-af-filtrer]');
  // (21 déc., niveau Revolut) à l'ordinateur, « Filtrer » est le menu « Filtres » unique : son entrée du bas ouvre la feuille.
  await pg.waitForTimeout(250); if (await pg.locator('[data-tt-unis-plus]').filter({ visible: true }).count()) await toucher(pg, tel, '[data-tt-unis-plus]'); await pg.locator('[data-af-feuille]').filter({ visible: true }).first().waitFor({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(500); }
// Fermer au clavier rend le focus au bouton « Filtrer » (anneau visible, légitime) : on l'ôte avant la capture, l'état = la pastille seule.
async function fermerFeuille(pg) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); await pg.evaluate(() => { try { document.activeElement && document.activeElement.blur(); } catch (_) {} }); }
const puce = (s, cle) => `[data-af-feuille] [data-af-section="${s}"] [data-af-valeur="${cle}"]`;

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const sc of SCENARIOS) for (const fen of FENETRES) for (const theme of THEMES) {
      if (sc !== 'mixte' && theme !== 'sombre') continue;
      if (fen === '1280' && sc !== 'mixte') continue;   // les pires cas : en sombre seulement (le clair est jugé sur « mixte »)
      const tel = Number(fen) < 600, ou = `${sc} ${fen} ${theme}`, nom = `${sc}-${fen}-${theme}`;
      console.log(`\n── ${ou}`);
      const o = await P.ouvrir(nav, { W: Number(fen), sombre: theme === 'sombre', b: BASES[sc](), url: '/?tab=journee', api: B.apiVolume, dsf: 2 });
      if (!tel && Number(fen) !== 1512) await o.pg.setViewportSize({ width: Number(fen), height: 900 });   // 1280 : un ordinateur plus petit
      await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_filtre_plateformes'); localStorage.removeItem('vrm_annonces_facettes'); } catch (_) {} });
      try {
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=annonces`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg); await o.pg.waitForTimeout(4500);
        if (!tel) { await o.pg.waitForSelector('[data-tt-ligne], [data-tt-vide], [data-eg-ecran]', { timeout: 20000 }).catch(() => {}); }
        let e = await etat(o.pg);
        // ── F1 ──
        dit(!!e.btn, `F1 ${ou} : « Filtrer » est là`, e.btn);
        if (!e.btn) { await capture(o.pg, nom + '-0-sans-bouton'); continue; }
        if (tel) dit(e.champ && Math.abs((e.champ.y + e.champ.h / 2) - (e.btn.y + e.btn.h / 2)) <= 4 && e.btn.x > e.champ.x, `F1 ${ou} : à côté de la recherche, sur la même ligne`, { champ: e.champ, btn: e.btn });
        dit(e.btn.h >= 44 || !tel, `F1 ${ou} : 44 px au doigt (${e.btn.w}×${e.btn.h})`, e.btn);
        const ligneOutils = (e, quand) => {
          if (tel) return;
          // (26 déc., refonte de l'ordinateur, maquette validée) assez large (≥ 1180) : au bout de la barre d'outils, sur SA ligne (jamais seul sur une 2e) ; plus étroit : dans l'île du titre, à côté de la cloche.
          const large = Number(fen) >= 1180;
          dit(large ? (e.pubOutils && !e.pubTete) : (e.pubTete && !e.pubOutils && e.pubCloche != null && e.pubCloche >= 0 && e.pubCloche <= 16), `F9 ${ou} ${quand} : « Créer une nouvelle annonce » est ${large ? 'au bout de la barre d’outils' : `dans l'île du titre, à côté de la cloche (${e.pubCloche} px)`}`, { pubTete: e.pubTete, pubOutils: e.pubOutils, pubCloche: e.pubCloche });
          const seuls = e.lignesOutils.filter((l) => l.length === 1);
          dit(e.lignesOutils.length === 1 && !seuls.length, `F9 ${ou} ${quand} : la barre d'outils tient sur UNE ligne, aucun outil seul sur la sienne (${e.lignesOutils.map((l) => l.length).join(' + ')})`, e.lignesOutils);
        };
        ligneOutils(e, 'sans filtre');
        const n0 = tel ? e.n : e.nTab, triAvant = e.tri;
        await capture(o.pg, nom + '-1-liste');
        // ── F2 ──
        const t0 = Date.now(); await ouvrirFeuille(o.pg, tel); const msF = Date.now() - t0;
        e = await etat(o.pg);
        await capture(o.pg, nom + '-2-feuille');
        dit(e.feuille && ['marque', 'taille', 'couleur'].every((s) => e.sections.includes(s)), `F2 ${ou} : sections Marque · Taille · Couleur (${e.sections.join(', ')}) — ouverte en ${msF} ms`, e.sections);
        if (sc === 'vide') {
          dit(!e.debordeF && !e.debord, `F8 ${ou} : 0 annonce — la feuille s'ouvre, rien ne déborde`);
          await fermerFeuille(o.pg);
          dit(!o.erreurs.length, `F8 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
          continue;
        }
        // (20 déc., logo-extension-sites — Julien : le compte choisi « 2 fois au même endroit ») UN filtre : la plateforme d'abord (sans
        // section Compte à part), puis, une plateforme touchée, SES comptes seulement, juste dessous.
        // (décisions des 23 et 29 déc.) Dans l'ESPACE d'un site, la plateforme n'est pas un choix : « Présent sur » la remplace, et les comptes de CE
        // site seulement sont là directement. Hors espace, la règle du 20 déc. reste entière.
        const espaceB = await o.pg.evaluate(() => { const x = document.querySelector('[data-eg-ecran]'); return x ? x.getAttribute('data-eg-site') : ''; });
        if (espaceB && espaceB !== 'tous') {
          const cs = await o.pg.evaluate(() => [...document.querySelectorAll('[data-af-feuille] [data-af-compte]')].filter((y) => y.getClientRects().length).map((y) => y.getAttribute('data-af-compte-site')));
          dit(e.plateforme === 0 && e.sections.includes('relie'), `F2 ${ou} : espace ${espaceB} — aucune puce de plateforme, « Présent sur » à sa place`, e.sections);
          dit(cs.length >= 1 && cs.every((x) => x === espaceB), `F2 ${ou} : espace ${espaceB} — ses ${cs.length} compte(s) seulement`, cs);
        } else {
        dit(e.sections.includes('plateforme') && e.plateforme >= 2 && !e.sections.includes('compte') && e.compte === 0, `F2 ${ou} : Plateforme (${e.plateforme}) en puces, aucun compte avant la plateforme (${e.compte})`, e.sections);
        {
          const site = await o.pg.evaluate(() => { const x = [...document.querySelectorAll('[data-af-feuille] [data-af-site]')].find((y) => y.getClientRects().length); if (!x) return ''; x.click(); return x.getAttribute('data-af-site'); });
          await o.pg.waitForTimeout(500);
          const cp = await o.pg.evaluate(() => [...document.querySelectorAll('[data-af-feuille] [data-af-compte]')].filter((y) => y.getClientRects().length).map((y) => y.getAttribute('data-af-compte-site')));
          dit(!!site && cp.length >= 1 && cp.every((x) => x === site), `F2 ${ou} : ${site} touchée ⇒ ses ${cp.length} compte(s) seulement`, cp);
          await o.pg.evaluate((s) => { const x = document.querySelector(`[data-af-feuille] [data-af-site="${s}"]`); if (x) x.click(); }, site); await o.pg.waitForTimeout(300);
        }
        }
        dit(e.marque.length > 0 && e.marque.every((p) => Number.isFinite(p.n) && p.n > 0), `F2 ${ou} : chaque marque a son nombre`, e.marque.slice(0, 5));
        if (tel) { const basses = [...e.marque, ...e.taille, ...e.couleur].filter((p) => p.h < 44); dit(!basses.length, `F2 ${ou} : puces 44 au doigt`, basses.slice(0, 3)); }
        dit(e.couleur.filter((p) => p.cle !== '__nr').every((p) => p.pastille), `F2 ${ou} : chaque couleur a sa pastille`, e.couleur);
        dit(!e.debordeF && !e.debord, `F8 ${ou} : rien ne déborde (marques longues comprises)`);
        const non = e.marque.find((p) => p.cle === '__nr');
        if (sc === 'mixte') {
          // ── F3 ──
          dit(!e.marque.some((p) => /^(salomon|vans|baskets|collab rare|air force 1?)$/i.test(p.t.trim())), `F3 ${ou} : aucune marque lue dans un titre (Salomon, Vans, « Baskets »)`, e.marque.map((p) => p.t));
          const nikes = e.marque.filter((p) => p.cle === 'nike');
          dit(nikes.length === 1 && nikes[0].t === 'Nike' && nikes[0].n === 4, `F3 ${ou} : « Nike », « nike », « NIKE » = UNE puce « Nike » (4)`, nikes);
          // « Non renseignée » = tout ce qui n'a pas de marque lue : les 3 Vinted (Salomon, Vans, sans marque) + Leboncoin, eBay, Vestiaire.
          const somme = e.marque.filter((p) => p.cle !== '__nr').reduce((t, p) => t + p.n, 0);
          if (tel) dit(!!non && non.n >= 3 && non.n + somme === e.voir, `F3 ${ou} : « Non renseignée » compte ${non && non.n} articles = total ${e.voir} − ${somme} marqués`, { non, somme, voir: e.voir });
          dit(e.marque.some((p) => p.t.startsWith('Maison Mihara')), `F3 ${ou} : la marque très longue est une puce`, e.marque.map((p) => p.t));
        } else {
          dit(e.cherche, `F8 ${ou} : 150 marques ⇒ une recherche dans Marque`);
          await vu(o.pg, '[data-af-cherche-marque]').fill('042');
          await o.pg.waitForTimeout(300);
          const e2 = await etat(o.pg);
          dit(e2.marque.filter((p) => p.cle !== '__nr').length === 1 && /042/.test(e2.marque[0].t), `F8 ${ou} : la recherche « 042 » garde une marque`, e2.marque.map((p) => p.t));
          await capture(o.pg, nom + '-2b-recherche');
          await vu(o.pg, '[data-af-cherche-marque]').fill('');
          await o.pg.waitForTimeout(300);
        }
        // ── F4 : OU dans une section, ET entre sections ──
        const [m1, m2] = e.marque.filter((p) => p.cle !== '__nr');
        await toucher(o.pg, tel, puce('marque', m1.cle));
        e = await etat(o.pg);
        if (tel) dit(e.voir === m1.n, `F4 ${ou} : « ${m1.t} » cochée ⇒ ${m1.n} annonces (bouton « Voir ${e.voir} »)`, { voir: e.voir, attendu: m1.n });
        await toucher(o.pg, tel, puce('marque', m2.cle));
        e = await etat(o.pg);
        if (tel) dit(e.voir === m1.n + m2.n, `F4 ${ou} : OU — « ${m1.t} » + « ${m2.t} » ⇒ ${m1.n + m2.n}`, { voir: e.voir });
        const t = e.taille.find((p) => p.cle !== '__nr' && p.n > 0 && p.n < e.voir) || e.taille.find((p) => p.cle !== '__nr');
        await toucher(o.pg, tel, puce('taille', t.cle));
        e = await etat(o.pg);
        if (tel) dit(t && e.voir === t.n && e.voir <= m1.n + m2.n, `F4 ${ou} : ET — + taille ${t.t} ⇒ ${t.n} (le nombre que la puce disait)`, { voir: e.voir, taille: t });
        await capture(o.pg, nom + '-3-feuille-cochee');
        const nAttendu = tel ? e.voir : t.n;
        await fermerFeuille(o.pg);
        e = await etat(o.pg);
        await capture(o.pg, nom + '-4-puces-actives');
        // ── F5 ──
        dit(e.actifs.length === 3, `F5 ${ou} : trois filtres posés en puces`, e.actifs);
        dit(e.actifs.every((a) => a.entier), `F5 ${ou} : chaque puce posée est ENTIÈRE à l'écran, sans défiler`, e.actifs);
        dit(e.effDernier, `F5 ${ou} : « × Tout effacer » est la dernière puce`);
        dit(!e.outilsCoupes.length, `F5 ${ou} : rien n'est coupé au bord droit de la barre d'outils`, e.outilsCoupes);
        if (tel) {
          dit(e.actifs.every((a) => a.h >= 44), `F5 ${ou} : puces posées 44 au doigt`, e.actifs);
          dit(e.n === nAttendu || (nAttendu > 12 && e.n > 0), `F5 ${ou} : la liste montre ${e.n} rangées (attendu ${nAttendu})`, { n: e.n, nAttendu });
          // (31 déc., Julien : « trier par marque, par taille » — v19-annonces) UNE rangée de commandes (« Regrouper » · le tri · liste ⇄
          // photos) qui ne bouge PLUS quand on pose un filtre ; les puces posées viennent dessous. Avant, le tri suivait les puces, à droite ou en dessous.
          const yP = e.actifs.length ? Math.min(...e.actifs.map((a) => a.y)) : null;
          dit(e.tri && triAvant && Math.abs(e.tri.y - triAvant.y) <= 1 && Math.abs(e.tri.x - triAvant.x) <= 1, `F5 ${ou} : le tri ne bouge pas quand on pose un filtre (y ${triAvant && triAvant.y} → ${e.tri && e.tri.y})`, { avant: triAvant, apres: e.tri });
          dit(e.tri && yP != null && yP >= e.tri.y + 36 && yP <= e.tri.y + 48, `F5 ${ou} : les puces posées sont juste sous la rangée des commandes (${e.tri && yP - e.tri.y} px)`, { tri: e.tri, yP });
          dit(e.btn && e.btn.n === '3', `F5 ${ou} : la pastille de « Filtrer » dit 3`, e.btn);
        } else { ligneOutils(e, 'filtres posés'); dit(e.nArt === nAttendu, `F4 ${ou} : le tableau montre ${e.nArt} article(s), ${e.nTab} rangée(s) (attendu ${nAttendu} article(s), le nombre de la puce)`, { nArt: e.nArt, nTab: e.nTab, nAttendu }); }
        // ── F7 : le choix revient ; UN toucher sur « × » suffit, tout de suite ──
        // (revue 3) AUCUN délai de confort ni second toucher : dès que le « × » est visible, comme un pouce, on touche UNE fois.
        // Le temps qu'une COPIE de l'écran filtré soit prise (4 s + 2,5 s de calme, src/App.jsx CaptureCopie) : sur le code
        // d'avant, la copie inerte, avec ses puces, tenait la place au rechargement et le toucher tombait dans le vide.
        await o.pg.waitForTimeout(9000);
        await o.pg.reload({ waitUntil: 'domcontentloaded' });
        await o.pg.locator('[data-af-effacer]').filter({ visible: true }).first().waitFor({ timeout: 25000 }).catch(() => {});
        e = await etat(o.pg);
        dit(e.actifs.length === 3, `F7 ${ou} : après un rechargement, les trois filtres sont là`, e.actifs);
        if (process.env.SONDE) {   // la sonde : chaque 250 ms, le « × » est-il le MÊME nœud (remontage ?), qui reçoit un toucher en son centre (voile ?)
          const t0 = Date.now(); const vus = [];
          while (Date.now() - t0 < 9000) {
            vus.push(await o.pg.evaluate((t) => { const x = document.querySelector('[data-af-effacer]'); if (!x) return t + ':absent'; const neuf = !x.__sonde; x.__sonde = 1; const b = x.getBoundingClientRect(); const h = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); const dessus = !h ? 'rien' : (x.contains(h) ? 'lui' : (h.className && String(h.className).slice(0, 40)) || h.tagName); return t + ':' + (neuf ? 'NEUF' : 'meme') + ':' + dessus + ':' + Math.round(b.top); }, Date.now() - t0));
            await o.pg.waitForTimeout(250);
          }
          console.log('     SONDE', vus.join(' '));
        }
        await capture(o.pg, nom + '-6-recharge');
        await vu(o.pg, '[data-af-effacer]').evaluate((x) => { window.__vrmAfX = x; }).catch(() => {});
        const tE = Date.now();
        await (tel ? vu(o.pg, '[data-af-effacer]').tap({ timeout: 5000 }) : vu(o.pg, '[data-af-effacer]').click({ timeout: 5000 })).catch(() => {});
        const parti = await o.pg.waitForFunction(() => !document.querySelector('[data-af-actif]'), null, { timeout: 10000 }).then(() => true).catch(() => false);
        const remonte = await o.pg.evaluate(() => { const x = document.querySelector('[data-af-effacer]'); return x ? x !== window.__vrmAfX : 'parti'; }).catch(() => null);
        dit(parti, `F7 ${ou} : UN toucher sur « × » dès son apparition efface tout (${Date.now() - tE} ms)`, { remonte });
        console.log(`     (« Tout effacer » appliqué en ${Date.now() - tE} ms)`);
        // la liste peut être encore en lecture (le « × » répond dès qu'il paraît) : on attend ses rangées
        await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-ad-v4] [data-eg-article], [data-tt-ligne]')].some((x) => x.getClientRects().length && !x.closest('[inert]')), null, { timeout: 30000 }).catch(() => {});
        await o.pg.waitForTimeout(1200);
        e = await etat(o.pg);
        await capture(o.pg, nom + '-7-efface');
        dit(e.actifs.length === 0 && (tel ? e.n > 0 : (n0 == null ? e.nTab > nAttendu : e.nTab === n0)), `F7 ${ou} : « Tout effacer » rend tout`, { actifs: e.actifs, n: e.n, nTab: e.nTab, n0 });
        // ── F6 : le tri par prix (téléphone : la feuille du tri ; l'ordinateur trie par la colonne Prix) ──
        if (tel) {
          for (const [tri, sens] of [['prixBas', 1], ['prixHaut', -1]]) {
            await toucher(o.pg, tel, '[data-af-barre] [data-ad-v4-tri]');
            await toucher(o.pg, tel, `[data-ad-menu-tri] [data-ad-tri-choix="${tri}"]`);
            await o.pg.waitForTimeout(700);
            e = await etat(o.pg);
            const p = e.prix.filter((x) => x !== undefined);
            const nums = p.filter((x) => x != null);
            const ordre = nums.every((x, i) => i === 0 || (x - nums[i - 1]) * sens >= 0);
            const nullsFin = p.indexOf(null) === -1 || p.slice(p.indexOf(null)).every((x) => x == null);
            dit(p.length > 3 && ordre && nullsFin, `F6 ${ou} : ${tri} par le montant (${nums.slice(0, 6).join(', ')}…), sans prix à la fin`, p.slice(0, 14));
            if (tri === 'prixBas') await capture(o.pg, nom + '-5-tri-prix');
          }
          await toucher(o.pg, tel, '[data-af-barre] [data-ad-v4-tri]');
          await toucher(o.pg, tel, '[data-ad-menu-tri] [data-ad-tri-choix="compte"]');
          await o.pg.waitForTimeout(700);
          e = await etat(o.pg);
          const c = e.comptes.filter(Boolean); const grp = c.filter((x, i) => i === 0 || x !== c[i - 1]);
          dit(c.length > 3 && new Set(grp).size === grp.length, `F6 ${ou} : par compte, chaque compte d'un seul tenant`, grp.slice(0, 8));
          await toucher(o.pg, tel, '[data-af-barre] [data-ad-v4-tri]');
          await toucher(o.pg, tel, '[data-ad-menu-tri] [data-ad-tri-choix="recent"]');
        } else {
          await ouvrirFeuille(o.pg, tel);
          const e3 = await etat(o.pg);
          const m = e3.marque.find((p) => p.cle !== '__nr');
          await toucher(o.pg, tel, puce('marque', m.cle));
          await fermerFeuille(o.pg);
          await capture(o.pg, nom + '-5-tableau-filtre');
          await toucher(o.pg, tel, '[data-af-effacer]');
        }
        dit(!(await etat(o.pg)).debord, `F8 ${ou} : rien ne déborde`);
      } catch (err) { rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); }
      dit(!o.erreurs.length, `F8 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} annonces-facettes : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  if (rouges) process.exitCode = 1;
}
if (require.main === module) principal();
