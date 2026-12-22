process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  « UNE ANNONCE DÉJÀ EN LIGNE » (20 déc., lot autre-site) — le parcours de Julien, à l'ordinateur, sombre.
//  Julien : Nouveau → Publier → « Une annonce déjà en ligne » : « ça me propose rien » ; « Nike » : rien ; « on comprend pas
//  trop où ça veut en venir » ; et dans le studio de publication, à l'ordinateur, la barre latérale ne répond plus.
//  Réglage « comme Julien » (_comme-julien.cjs : sombre, trois comptes Vinted, baskets dessinées), données INVENTÉES à la vraie
//  forme (dressings `harvest_{uid}_listings`, `lbc_listings` + `lbc_accounts`, `vc_listings` + `vc_ventes`, `ebay_listings`),
//  vrai `dist/`. Passes : 1512 sombre SANS fiche N° (son cas : la liste était vide), 390 sombre avec des fiches N°, 1512 sombre
//  où Vestiaire ne se lit pas (503).
//    A  le studio « Publier » à l'ordinateur : la barre latérale répond (un toucher sur « Ventes » change l'écran) ;
//    B  la feuille s'ouvre et RESTE ouverte ; une phrase dit ce qu'elle fait (`data-pa-intro`) ;
//    C  ses annonces EN LIGNE de chaque site (Vinted, Leboncoin, Vestiaire, eBay), au moins le nombre servi ; chaque rangée a sa
//       photo (image chargée), son titre, son prix et la marque du site ;
//    D  la plus récente d'abord (dates non croissantes, les dates pas sues en dernier) ;
//    E  « Nike » : des rangées, TOUTES Nike (titre ou marque), sur Vinted, Leboncoin et Vestiaire ; « nïke » : les mêmes ;
//    F  toucher une annonce Leboncoin numérotée ⇒ la fiche des autres sites (`data-vp-feuille` = son N°), Leboncoin « Déjà en ligne » ;
//    G  Vestiaire pas lu ⇒ DIT (`data-pa-pas-lu="vestiaire"`, un lien vers le site), et la liste des autres sites reste là ;
//    +  aucune erreur de page. Captures : SHOTS.
//  `BANC_DIST=<dist d'avant>` : doit être ROUGE (liste vide, barre latérale morte). `--prouve` : chaque mutation de la règle
//  (src/publier/annoncesChoix.js) doit rougir (exécutée ici sur la même base).
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const URL = () => `http://localhost:${P.PORT}`;
const SHOTS = process.env.SHOTS || '';
let ko = 0;
const dire = (ok, l, d) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${d !== undefined ? '  ' + JSON.stringify(d).slice(0, 700) : ''}`); };
const cap = async (o, nom) => { if (SHOTS) await o.pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const iso = (h) => new Date(Date.now() - h * 3600e3).toISOString();
const LBC1 = 'bbbb2222-0000-4000-8000-0000000000a1';
const SANS = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ── La base : celle de Julien (3 comptes Vinted), + Leboncoin, Vestiaire, eBay, à la vraie forme ──
function base({ fiches }) {
  const b = J.base(); b.garderEcritures = true;
  const m = b.main[0].data;
  const u0 = J.COMPTES[0].uid;
  const l0 = b.rows.find((r) => r.id === `harvest_${u0}_listings`);
  l0.data.payload.items = l0.data.payload.items.slice(0, 30); l0.data.nItems = 30; l0.data.payload.pagination = { total_entries: 30 };
  const e0 = b.rows.find((r) => r.id === `harvest_${u0}_enligne`);
  if (e0) { e0.data.ids = l0.data.payload.items.map((x) => x.id); e0.data.items = l0.data.payload.items.map((x) => ({ id: x.id, title: x.title })); e0.data.n = 30; }
  const garder = new Set(l0.data.payload.items.map((x) => String(x.id)));
  m.vinted_annonce_numeros = fiches ? Object.fromEntries(Object.entries(m.vinted_annonce_numeros || {}).filter(([id]) => garder.has(id))) : {};
  m.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'vestiaire', 'ebay'], at: iso(72) };
  // Sans fiche N° (son cas) : il numérote lui-même (« Je numérote moi-même ») et n'a pas encore écrit de N° sur ses annonces.
  if (!fiches) m.vrm_numero_ecrit = { actif: true, depuis: iso(24 * 30) };
  // Leboncoin : 6 annonces de SON compte (session vue), numérotées par leur référence VRM.
  const lbc = {};
  const TL = ['Nike Air Force 1 blanche T42', 'Adidas Campus 00s gris T40', 'Nike Dunk Low Panda T39', 'Puma Suede bleu T41', 'Asics Gel-1130 argent T43', 'Salomon XT-6 noir T44'];
  TL.forEach((t, i) => { const id = String(2950000000 + i); lbc[id] = { id, subject: t, price: 50 + i * 5, ref: String(901 + i), customRef: 'VRM-' + (901 + i), account: LBC1, accountName: 'boutique_lbc', platform: 'leboncoin',
    status: 'active', seenAt: iso(0.2), first_publication_date: iso(2 + i * 9), images: [`https://img.leboncoin.fr/demo/${id}-1.jpg`, `https://img.leboncoin.fr/demo/${id}-2.jpg`], stats: { favoris: i, at: iso(1) } }; });
  // Vestiaire : 5 annonces en vente (+ une vendue, qui ne doit PAS sortir).
  const vc = {};
  const TV = ['Nike Air Max 1 OG cuir T42', 'New Balance 990v6 gris T41', 'Nïke Cortez nylon T40', 'Adidas Samba OG T38', 'Asics GT-2160 T42'];
  TV.forEach((t, i) => { const id = String(73100000 + i); vc[id] = { titre: t, prix: { valeur: 120 + i * 10, devise: 'EUR', cle: 'price' }, statut: 'ON_SALE', compte: '37000001', vuAt: iso(0.3), misEnLigne: iso(5 + i * 11),
    photo: `https://images.vestiairecollective.com/produit/${id}-1_1.jpg`, favoris: i, ref: '' }; });
  vc['73100099'] = { titre: 'Nike vendue T42', prix: { valeur: 99, devise: 'EUR', cle: 'price' }, statut: 'SOLD', compte: '37000001', vuAt: iso(0.3), misEnLigne: iso(30), photo: '', favoris: 0, ref: '' };
  // eBay : 2 annonces en ligne.
  const eb = [{ itemId: '256100000001', sku: '', title: 'Nike Blazer Mid 77 T43', price: '79', currency: 'EUR', listingStatus: 'Active', depuis: iso(30), photo: 'https://i.ebayimg.com/demo/1.jpg' },
    { itemId: '256100000002', sku: '', title: 'Vans Old Skool T41', price: '45', currency: 'EUR', listingStatus: 'Active', depuis: iso(60), photo: 'https://i.ebayimg.com/demo/2.jpg' }];
  b.rows = b.rows.filter((r) => !['lbc_listings', 'lbc_accounts', 'lbc_ventes', 'vc_listings', 'vc_ventes', 'vc_session', 'ebay_listings', 'ebay_comptes'].includes(r.id));
  b.rows.push(
    { id: 'lbc_listings', data: { items: lbc, lectures: { [LBC1]: { at: iso(0.2), total: TL.length, n: TL.length } } } },
    { id: 'lbc_accounts', data: { accounts: { [LBC1]: { id: LBC1, name: 'boutique_lbc', type: 'particulier', seenAt: iso(0.2), sessionAt: iso(0.2) } } } },
    { id: 'lbc_ventes', data: { ventes: {} } },
    { id: 'vc_session', data: { id: '37000001', at: iso(0.3), comptes: { '37000001': iso(0.3) } } },
    { id: 'vc_listings', data: { capturedAt: iso(0.3), complet: true, total: Object.keys(vc).length, liens: {}, items: vc } },
    { id: 'vc_ventes', data: { lectures: { ventes: { at: iso(0.3), complet: true } }, ventes: { VV1: { productId: '73100099', etat: 'IN_PROGRESS', date: iso(20), prixVente: { valeur: 99, devise: 'EUR', cle: 'sellerPrice' }, compte: '37000001', titre: 'Nike vendue T42', vuAt: iso(0.3) } } } },
    { id: 'ebay_listings', data: { capturedAt: Date.now() - 600000, complet: true, items: eb } },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, pseudo: 'boutique-ebay', ajouteLe: Date.now() - 9e8 }] } },
  );
  // Ce que l'app doit proposer (calculé ICI sur les mêmes données) : chaque annonce en ligne de chaque site.
  const vinted = b.rows.filter((r) => /^harvest_\d+_listings$/.test(r.id)).flatMap((r) => r.data.payload.items);
  const attendu = { vinted: vinted.length, leboncoin: TL.length, vestiaire: TV.length, ebay: eb.length,
    nike: { vinted: vinted.filter((x) => /nike/i.test(SANS(x.title + ' ' + (x.brand_title || '')))).length, leboncoin: TL.filter((t) => /nike/.test(SANS(t))).length, vestiaire: TV.filter((t) => /nike/.test(SANS(t))).length } };
  return { b, attendu };
}

const VIS = () => window.__V = (sel) => [...document.querySelectorAll(sel)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
async function aller(o, tab) { await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {}); await P.pret(o.pg); await o.pg.waitForTimeout(2500); }
async function ouvrirNouveau(o, tel) {
  const sel = tel ? '.n-tete-nouveau:visible, [data-nv-ouvrir-menu]:visible' : '[data-nv-ouvrir]:visible';
  const b = o.pg.locator(sel).first();
  if (await b.count()) await b.click({ timeout: 8000 }).catch(() => {});
  else await o.pg.evaluate(() => window.dispatchEvent(new Event('vrm:nouveau')));
  await o.pg.locator('[data-nv-action="publier"]:visible').first().click({ timeout: 10000 });
  await o.pg.waitForSelector('[data-atv-ecran="dossiers"]', { timeout: 15000 });
  await o.pg.waitForTimeout(500);
}
// Les rangées proposées (la nouvelle liste ; l'ancienne `data-pa-choix` est comptée aussi : le banc juge ce qui est PROPOSÉ).
const lireRangees = (o) => o.pg.evaluate(() => [...document.querySelectorAll('[data-publier-ailleurs] [data-pa-annonce], [data-publier-ailleurs] [data-pa-choix]')].map((r) => {
  const img = r.querySelector('img');
  return { site: r.getAttribute('data-pa-annonce-site') || 'vinted', sites: r.getAttribute('data-pa-annonce-sites') || '', depuis: r.getAttribute('data-pa-annonce-depuis'),
    titre: ((r.querySelector('[data-pa-annonce-titre]') || r.querySelector('b + span') || {}).textContent || '').trim(), prix: r.getAttribute('data-pa-annonce-prix') || (r.querySelector('[data-pa-annonce-prix]') || {}).textContent || (r.querySelector('.vrm-pa-paire-prix') || {}).textContent || '',
    photo: !!(img && img.complete && img.naturalWidth > 0), vue: (() => { const q = r.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight; })(), marque: !!r.querySelector('[data-pa-marques] svg, [data-pa-marques] img, [data-pa-marques] span'), num: r.getAttribute('data-pa-annonce-num') || r.getAttribute('data-pa-choix-num') || '' };
}));
async function attendreListe(o) {
  await o.pg.waitForSelector('[data-publier-ailleurs] [data-pa-annonce], [data-publier-ailleurs] [data-pa-choix], [data-publier-ailleurs] [data-pa-aucune], [data-publier-ailleurs] [data-pac-panne], [data-publier-ailleurs] [data-pa-passu-paires]', { timeout: 30000 }).catch(() => {});
  await o.pg.waitForTimeout(2500);
}
async function chercher(o, q) {
  const c = o.pg.locator('[data-publier-ailleurs] [data-pa-cherche]').first();
  if (!(await c.count())) return null;
  await c.fill(q); await o.pg.waitForTimeout(600);
  return lireRangees(o);
}

async function passe(nav, { W, fiches, panneVc = false, nom }) {
  const tel = W < 600;
  const { b, attendu } = base({ fiches });
  const o = await J.ouvrir(P, nav, { W, b });
  await o.pg.addInitScript(VIS);
  // Les photos des autres sites (adresses inventées) : dessinées comme celles de Vinted — sur le contexte aussi, le service worker de
  // l'app va les chercher lui-même (sinon la route générale de design-passe les coupe).
  const photoSite = (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: J.vignette(r.request().url()) });
  for (const cible of [o.ctx, o.pg]) await cible.route(/img\.leboncoin\.fr|images\.vestiairecollective\.com|i\.ebayimg\.com/, photoSite);
  const vcVus = [];
  if (panneVc) {
    for (const cible of [o.ctx, o.pg]) await cible.route(/vc_listings/, (r) => { vcVus.push('503 ' + r.request().url().slice(-90)); return r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"indisponible"}' }); });
    o.ctx.on('request', (q) => { if (/vc_listings/.test(q.url())) vcVus.push('req ' + q.url().slice(-90)); });
  }
  const v = `${nom}`;
  try {
    await aller(o, 'journee');
    await ouvrirNouveau(o, tel);
    // A — à l'ordinateur, la barre latérale répond pendant le studio « Publier ».
    if (!tel && !panneVc) {
      await cap(o, `${nom}-studio`);
      const cible = await o.pg.evaluate(() => { const e = __V('[data-nav-entree="ventes"], [data-n-entree="ventes"]')[0]; if (!e) return null; const q = e.getBoundingClientRect(); const x = q.left + q.width / 2, y = q.top + q.height / 2; const h = document.elementFromPoint(x, y); return { x, y, dessus: !!(h && (h === e || e.contains(h))), par: h ? (h.className || h.tagName).toString().slice(0, 60) : null }; });
      dire(!!cible && cible.dessus, `${v} · A la barre latérale est AU-DESSUS pendant le studio (rien ne la couvre)`, cible);
      if (cible) await o.pg.mouse.click(cible.x, cible.y);
      await o.pg.waitForTimeout(1500);
      const apres = await o.pg.evaluate(() => ({ tab: new URLSearchParams(location.search).get('tab'), studio: !!document.querySelector('[data-atv-ecran]'), actif: (document.querySelector('[data-nav-entree="ventes"][aria-current], [data-n-entree="ventes"][aria-current]') || null) !== null }));
      dire(apres.tab === 'ventes' || apres.actif, `${v} · A un toucher sur « Ventes » change l'écran`, apres);
      await aller(o, 'journee'); await ouvrirNouveau(o, tel);
    }
    await o.pg.locator('[data-stu-autre-site]:visible').first().click({ timeout: 10000 });
    const ouvert = await o.pg.waitForSelector('[data-publier-ailleurs] [role="dialog"]', { timeout: 15000 }).then(() => true).catch(() => false);
    await attendreListe(o);
    const reste = await o.pg.evaluate(() => !!document.querySelector('[data-publier-ailleurs] [role="dialog"]'));
    dire(ouvert && reste, `${v} · B la feuille s'ouvre et reste ouverte`, { ouvert, reste });
    const intro = await o.pg.evaluate(() => { const e = __V('[data-publier-ailleurs] [data-pa-intro]')[0]; return e ? e.textContent.trim() : ''; });
    dire(intro.length > 0 && intro.split(/\s+/).length <= 10, `${v} · B une phrase dit ce que fait l'écran`, intro);
    await cap(o, `${nom}-liste`);
    const R = await lireRangees(o);
    const par = {}; for (const r of R) for (const s of (r.sites || r.site).split(',')) par[s] = (par[s] || 0) + 1;
    const voulus = panneVc ? ['vinted', 'leboncoin', 'ebay'] : ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
    dire(voulus.every((s) => (par[s] || 0) >= attendu[s]) && (!panneVc || !par.vestiaire), `${v} · C ses annonces en ligne de chaque site (au moins celles servies)`, { vu: par, servi: attendu, rangees: R.length });
    // La photo se juge sur les rangées À L'ÉCRAN (les autres chargent en paresseux, `loading="lazy"`) ; titre, prix et marque partout.
    const sansQuoi = R.filter((r) => (r.vue && !r.photo) || !r.titre || !r.prix || !r.marque).slice(0, 4);
    dire(R.length > 0 && R.some((r) => r.vue) && !sansQuoi.length, `${v} · C chaque rangée : photo chargée (à l'écran), titre, prix, marque du site`, sansQuoi);
    if (panneVc) console.log('   (lectures vc_listings vues : ' + vcVus.length + ') ' + JSON.stringify(vcVus.slice(0, 4)));
    const d = R.map((r) => (r.depuis === '' || r.depuis == null ? null : Number(r.depuis)));
    const premierNul = d.indexOf(null);
    const tri = d.length > 1 && d.every((x, i) => i === 0 || (x == null ? true : d[i - 1] != null && d[i - 1] >= x)) && (premierNul < 0 || d.slice(premierNul).every((x) => x == null)) && d.some((x) => x != null);
    dire(tri, `${v} · D la plus récente d'abord (dates pas sues en dernier)`, d.slice(0, 12));
    if (panneVc) {
      const pl = await o.pg.evaluate(() => { const e = __V('[data-publier-ailleurs] [data-pa-pas-lu="vestiaire"]')[0]; return e ? { txt: e.textContent.trim(), lien: (e.querySelector('a[href]') || {}).href || '' } : null; });
      dire(!!pl && /vestiaire/i.test(pl.txt) && /vestiairecollective\.com/.test(pl.lien), `${v} · G Vestiaire pas lu : dit, avec le lien vers le site`, pl);
      const aucune = await o.pg.evaluate(() => !!__V('[data-publier-ailleurs] [data-pa-aucune]').length);
      dire(!aucune && R.length > 0, `${v} · G la liste des autres sites reste là (jamais « rien »)`, { aucune, n: R.length });
    } else {
      const N = await chercher(o, 'Nike');
      const parN = {}; for (const r of N || []) for (const s of (r.sites || r.site).split(',')) parN[s] = (parN[s] || 0) + 1;
      const pasNike = (N || []).filter((r) => !/nike/.test(SANS(r.titre))).map((r) => r.titre).slice(0, 4);
      dire(!!N && N.length > 0 && !pasNike.length && (parN.vinted || 0) >= attendu.nike.vinted && (parN.leboncoin || 0) >= attendu.nike.leboncoin && (parN.vestiaire || 0) >= attendu.nike.vestiaire,
        `${v} · E « Nike » : des rangées, toutes Nike, sur Vinted, Leboncoin et Vestiaire`, { vu: parN, servi: attendu.nike, pasNike, n: N && N.length });
      await cap(o, `${nom}-nike`);
      const N2 = await chercher(o, 'nïke');
      dire(!!N2 && !!N && N2.length === N.length, `${v} · E « nïke » (accent) : les mêmes rangées`, { nike: N && N.length, nïke: N2 && N2.length });
      await chercher(o, '');
      // F — une annonce Leboncoin numérotée ⇒ la fiche des autres sites, Leboncoin « déjà en ligne ».
      const lbcRow = o.pg.locator('[data-publier-ailleurs] [data-pa-annonce-site="leboncoin"]').first();
      if (await lbcRow.count()) {
        const num = await lbcRow.getAttribute('data-pa-annonce-num');
        await lbcRow.click();
        const f = await o.pg.waitForSelector('[data-vp-feuille]', { timeout: 15000 }).then(() => true).catch(() => false);
        await o.pg.waitForTimeout(1200);
        const vp = f ? await o.pg.evaluate(() => ({ num: document.querySelector('[data-vp-feuille]').getAttribute('data-vp-feuille'), refus: document.querySelector('[data-vp-feuille]').getAttribute('data-vp-refus'),
          lbc: (document.querySelector('[data-vp-site="leboncoin"]') || { getAttribute: () => '' }).getAttribute('data-vp-etat'), titre: ((document.querySelector('[data-vp-article]') || {}).textContent || '').slice(0, 60) })) : null;
        dire(!!vp && vp.num === num && !vp.refus && vp.lbc === 'deja', `${v} · F toucher une annonce Leboncoin ⇒ SA fiche pour les autres sites (Leboncoin déjà en ligne)`, { num, vp });
        await cap(o, `${nom}-fiche`);
      } else dire(false, `${v} · F une annonce Leboncoin à toucher`);
    }
    if (o.erreurs.length) dire(false, `${v} · erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')}`);
  } catch (e) { dire(false, `${v} · le banc a levé`, String(e && e.message || e).slice(0, 300)); await cap(o, `${nom}-erreur`); }
  await o.ctx.close().catch(() => {});
}

// --prouve : la règle pure, mutée, sur des annonces à la forme de src/articles/sources.js ⇒ chaque mutation doit rougir.
async function prouver() {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'publier', 'annoncesChoix.js'), 'utf8');
  const MUT = {
    'vinted-seul': ["a && str(a.id) && SITES_CHOIX.includes(a.site)", "a && str(a.id) && a.site === 'vinted'"],
    'sans-tri': ["return out.sort(", "return out.reverse() && out; void ("],
    'recherche-titre-seul': ["[x.titre, x.marque, x.taille, x.numero, x.numero ? 'n°' + x.numero : '']", "[x.titre]"],
    'accents': [".normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')", ""],
    'regroupe-titre': ["let k = v && groupes.has('v:' + v)", "let k = [...groupes.values()].find((g) => g.annonces[0].titre === a.titre) ? [...groupes.values()].find((g) => g.annonces[0].titre === a.titre).cle : v && groupes.has('v:' + v)"],
    'pas-lus-tus': ["return SITES_CHOIX.filter((s) => m.has(s) && v.includes(s));", "return [];"],
  };
  const charger = async (code) => { const f = path.join(require('os').tmpdir(), `annoncesChoix-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`); fs.writeFileSync(f, code); try { return await import('file://' + f); } finally { fs.unlinkSync(f); } };
  const A = [
    { site: 'vinted', id: '1', titre: 'Dunk Low panda', marque: 'Nike', taille: '42', prix: { amount: '60.0' }, photo: 'p1', depuis: Date.now() - 86400e3, etat: 'enligne', numero: '12' },
    { site: 'vinted', id: '2', titre: 'Adidas Samba T40', marque: 'Adidas', taille: '40', prix: 50, photo: 'p2', depuis: Date.now() - 5 * 86400e3, etat: 'enligne', numero: '' },
    { site: 'leboncoin', id: 'L1', titre: 'Baskets T42', marque: '', taille: '42', prix: 55, photo: 'l1', depuis: new Date(Date.now() - 2 * 86400e3).toISOString(), etat: 'enligne', numero: '12' },
    { site: 'leboncoin', id: 'L2', titre: 'Adidas Samba T40', marque: 'Adidas', taille: '40', prix: 50, photo: 'l2', depuis: new Date(Date.now() - 3 * 86400e3).toISOString(), etat: 'enligne', numero: '' },
    { site: 'vestiaire', id: 'V1', titre: 'Nïke Cortez T40', marque: '', taille: '40', prix: { valeur: 90 }, photo: 'v1', depuis: new Date(Date.now() - 0.5 * 86400e3).toISOString(), etat: 'enligne', numero: '' },
    { site: 'vestiaire', id: 'V2', titre: 'Vendue', etat: 'vendue', numero: '' },
  ];
  const juger = (m) => {
    const g = m.annoncesAProposer(A);
    const ok = [];
    ok.push(g.length === 4);                                                                   // V2 vendue écartée ; L1 rejoint Vinted 1 par le N° 12
    ok.push(g.some((x) => x.sites.join() === 'vinted,leboncoin'));                             // identité par N°
    ok.push(!g.some((x) => x.sites.includes('leboncoin') && x.sites.includes('vinted') && x.titre.startsWith('Adidas')));   // jamais par le titre
    ok.push(g[0].site === 'vestiaire' && g.every((x, i) => i === 0 || g[i - 1].depuis >= x.depuis));   // la plus récente d'abord
    ok.push(m.chercherAnnonces(g, 'nike').length === 2 && m.chercherAnnonces(g, 'NÏKE').length === 2);
    ok.push(m.chercherAnnonces(g, '42').length === 1 && m.chercherAnnonces(g, 'N°12').length === 1 && m.chercherAnnonces(g, 'adidas').length === 2);
    ok.push(m.sitesPasLus(['vestiaire', 'ebay'], ['vinted', 'vestiaire']).join() === 'vestiaire');
    return ok.every(Boolean);
  };
  dire(juger(await charger(src)), 'prouve · la règle telle quelle est verte');
  for (const [nomM, [a, b2]] of Object.entries(MUT)) {
    if (!src.includes(a)) { dire(false, `prouve · mutation ${nomM} introuvable`); continue; }
    let rouge; try { rouge = !juger(await charger(src.split(a).join(b2))); } catch (_) { rouge = true; }
    dire(rouge, `prouve · mutation « ${nomM} » ⇒ rouge`);
  }
}

(async () => {
  if (process.argv.includes('--prouve')) { await prouver(); console.log(ko ? `\n❌ publier-autre-site --prouve : ${ko} rouge(s)` : '\n✅ publier-autre-site --prouve : tout est vert'); process.exit(ko ? 1 : 0); }
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  const PASSES = String(process.env.PASSES || 'julien,tel,panne').split(',');
  try {
    if (PASSES.includes('julien')) { console.log('— 1512 sombre, comme Julien (aucune fiche N°)'); await passe(nav, { W: 1512, fiches: false, nom: '1512-sombre' }); }
    if (PASSES.includes('tel')) { console.log('— 390 sombre (fiches N°)'); await passe(nav, { W: 390, fiches: true, nom: '390-sombre' }); }
    if (PASSES.includes('panne')) { console.log('— 1512 sombre, Vestiaire pas lu'); await passe(nav, { W: 1512, fiches: true, panneVc: true, nom: '1512-sombre-vc-pas-lu' }); }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `\n❌ publier-autre-site : ${ko} rouge(s)` : '\n✅ publier-autre-site : tout est vert');
  process.exit(ko ? 1 : 0);
})();
