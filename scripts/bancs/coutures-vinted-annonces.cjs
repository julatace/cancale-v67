require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « coutures-vinted-annonces » (29 déc. 2026) — Julien, après la tuile eBay d'Aujourd'hui qui comptait une fausse vente et
//  ouvrait Vinted : « tu regardes absolument toutes les coutures, tout doit être irréprochable ».
//  Une COUTURE : un endroit où un écran en passe la main à un autre, ou un chiffre qui résume une liste. Zone : l'espace Vinted —
//  Annonces (rangée, filtres, « ⋯ », recherche), Favoris et offres, Messages, les rangées « Réglages Vinted » du « Plus ».
//
//  Base INVENTÉE (scripts/bancs/design-passe.cjs `base`) : Vinted sur plusieurs comptes, PLUS eBay relié (un compte, des annonces
//  eBay lues, aucune vente) ; garde réseau : rien ne sort. 390 tactile sombre et 1512 clair.
//    E1 Vinted · Annonces est bien l'espace Vinted, et chaque article montré n'a d'annonce que sur Vinted ;
//    E2 la feuille Filtres (téléphone) / la rangée Plateformes ne propose AUCUN autre site que Vinted (un choix « eBay » y était un
//       bouton mort — la liste est déjà bornée à Vinted — et restait retenu pour l'écran mélangé) ;
//    E3 chaque entrée du « ⋯ » d'Annonces est TOUCHÉE : aucune ne pose l'écran d'un autre site ni ne quitte l'espace Vinted vers
//       un autre site (« Écran eBay », « Tout eBay » y menaient tout droit) ;
//    E4 chaque chiffre de la rangée (le total des articles, le nombre du segment montré) = le nombre d'articles de la liste ;
//    E5 Favoris et offres : l'écran est dans l'espace Vinted ; chaque onglet de la barre de l'espace mène à SON écran, toujours
//       dans l'espace Vinted ; les entrées du « Plus » (Comptes, Réglages Vinted) aussi ;
//    Z  aucune erreur de page.
//  Les jugements lisent des data-* et des nombres, jamais un libellé. `BANC_DIST=…` juge un autre build ; `SHOTS=dossier` ;
//  `LARGEUR=390` ou `1512`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = 'defaut';
const path = require('path'), fs = require('fs');
const { ouvrir, base, srv, PORT, chromium, UID } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 700) : '')); } return c; };
const T0 = Date.now(), iso = (t) => new Date(t).toISOString();

function donnees() {
  const b = base();
  b.rows = b.rows.filter((r) => !/^(ebay_|lbc_|vc_)/.test(r.id));
  const at = iso(T0);
  Object.assign(b.main[0].data, { vrm_plateformes_affichees: { sites: ['vinted', 'ebay'], at: '2026-11-01T10:00:00.000Z' }, vrm_bilan_annee_vu: { at: '2026-12-20T10:00:00.000Z' } });
  delete b.main[0].data.vrm_barres; delete b.main[0].data.vrm_onglets_barre;
  // Trois articles Vinted (N° 1, 2, 3) sont AUSSI en annonce sur eBay (SKU `VRM-{n°}`, une identité, §5).
  const item = (i) => ({ itemId: '23000000000' + i, legacyItemId: '23000000000' + i, sku: 'VRM-' + (1 + i), title: 'Article eBay ' + i, quantity: 1, quantityAvailable: 1,
    price: { value: String(80 + i), currency: 'EUR' }, listingStatus: 'ACTIVE', startTime: iso(T0 - (3 + i) * 864e5), image: { imageUrl: '' } });
  b.rows.push({ id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'boutique_essai', type: 'particulier', site: 'FR' }] } },
    { id: 'ebay_listings', data: { capturedAt: at, items: [0, 1, 2].map(item) } },
    { id: 'ebay_orders', data: { capturedAt: at, orders: [] } });
  return b;
}
const ECRAN_ONGLET = { annonces: 'annonces', ventes: 'ventes', achats: 'achats', messages: 'messages', favoris: 'messages' };
const pret = async (pg) => { await pg.waitForSelector('.vrm-main', { timeout: 120000 }).catch(() => {}); await pg.waitForSelector('.vrm-attente-coque', { state: 'detached', timeout: 20000 }).catch(() => {}); await pg.waitForTimeout(4000); };
const clic = (pg, sel) => pg.evaluate((s) => { const e = [...document.querySelectorAll(s)].find((x) => x.getClientRects().length && !x.closest('[inert]')); if (!e) return false; e.click(); return true; }, sel);
// Où l'on est : l'écran monté, l'espace (le bandeau du téléphone, l'entrée allumée de la colonne), l'adresse.
const ou = (pg) => pg.evaluate(() => {
  const v = (x) => !!x && x.getClientRects().length > 0 && !x.closest('[inert]');
  const m = document.querySelector('.vrm-main');
  const band = [...document.querySelectorAll('[data-esp-bandeau]')].find(v);
  const lat = [...document.querySelectorAll('nav.n-laterale [data-espace-site][aria-current="page"], nav.n-laterale [data-espace-site].on, nav.n-laterale [data-espace-site][data-actif="1"]')].find(v);
  const ecranSite = [...document.querySelectorAll('[data-tache-site]')].find(v);
  return { ecran: m ? m.getAttribute('data-ecran') : '', esp: band ? band.getAttribute('data-esp-bandeau') : (lat ? lat.getAttribute('data-espace-site') : ''),
    espOnglet: lat ? lat.getAttribute('data-espace-onglet') : '', tacheSite: ecranSite ? ecranSite.getAttribute('data-tache-site') : '', q: location.search,
    page: (() => { try { return window.__vrmEspacePage ? JSON.stringify(window.__vrmEspacePage) : ''; } catch (_) { return ''; } })() };
});
// La liste montrée : les sites de chaque article (sa carte, sinon les logos de sa rangée) et les chiffres qui la résument.
const liste = (pg) => pg.evaluate(() => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const lignes = [...document.querySelectorAll('[data-tt-ligne], [data-eg-article], [data-ad-carte]')].filter(v).filter((e, i, a) => !a.some((x) => x !== e && x.contains(e)));
  const sitesDe = (e) => { const d = e.getAttribute('data-ad-sites') || e.getAttribute('data-eg-sites'); return d != null ? d.split(',').filter(Boolean) : [...new Set([...e.querySelectorAll('.n-logo-site[data-site]')].map((x) => x.getAttribute('data-site')))]; };
  const seg = [...document.querySelectorAll('[data-eg-segment][aria-pressed="true"], [data-eg-segment][aria-checked="true"], [data-eg-segment].on, [data-eg-segment][aria-selected="true"]')].find(v);
  const grp = [...document.querySelectorAll('[data-eg-groupe-n]')].filter(v).map((x) => Number(x.getAttribute('data-eg-groupe-n')));
  const tab = [...document.querySelectorAll('[data-tt-nombre]')].find(v);
  const fsc = [...document.querySelectorAll('[data-fsc="annonces"]')].find(v);
  return { n: lignes.length, sites: lignes.map(sitesDe), seg: seg ? { cle: seg.getAttribute('data-eg-segment'), n: seg.getAttribute('data-eg-segment-n') } : null,
    groupes: grp, tableau: tab ? Number(tab.getAttribute('data-tt-nombre')) : null,
    fsc: fsc ? { sites: [...fsc.querySelectorAll('[data-fsc-site]')].filter(v).map((x) => x.getAttribute('data-fsc-site')), total: fsc.getAttribute('data-fsc-total'), choix: fsc.getAttribute('data-fsc-sites') } : null };
});
// Les entrées d'une feuille ouverte (la dernière montée) : leurs data-* (aucun libellé).
const entrees = (pg) => pg.evaluate(() => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const f = [...document.querySelectorAll('[role="dialog"], .n-feuille, .n-v4-feuille, [data-n-feuille]')].filter(v).pop();
  if (!f) return null;
  return [...f.querySelectorAll('button, [role="button"], a[href]')].filter(v).map((b) => {
    const at = {}; for (const a of b.attributes) if (/^data-/.test(a.name)) at[a.name] = a.value;
    return at;
  }).filter((x) => Object.keys(x).length);
});
const fermer = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); };
const capt = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };

async function largeur(_nav, W, erreurs) {
  const tel = W < 700, t = `[${W}]`;
  // La machine des bancs est partagée : un onglet qui tombe au chargement (mémoire) est rouvert, jusqu'à trois fois.
  let o = null, pg = null;
  const rouvrir = async () => {
    if (o) { erreurs.push(...o.erreurs.map((e) => `${t} ${e}`)); await o.ctx.close().catch(() => {}); o = null; }
    for (let essai = 0; essai < 3 && !o; essai++) {
      const x = await ouvrir(await navigateur(), { W, sombre: tel, b: donnees(), url: '/?tab=journee' }).catch((e) => { console.log(`  ℹ️ ${t} contexte refusé (${String(e.message).slice(0, 50)})`); return null; });
      if (!x) continue;
      x.pg.setDefaultTimeout(120000);
      try { await pret(x.pg); await x.pg.evaluate(() => 1); o = x; } catch (e) { console.log(`  ℹ️ ${t} onglet tombé au chargement (${String(e.message).slice(0, 60)}), rouvert`); await x.ctx.close().catch(() => {}); }
    }
    if (!o) throw new Error('onglet tombé trois fois au chargement');
    pg = o.pg;
  };
  // Chaque PHASE a son onglet neuf (la machine des bancs est partagée : un onglet tombé — mémoire — rejoue sa phase une fois).
  const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : null;   // `PHASES=annonces,plus` : seulement celles-là
  const phase = async (nom, fn) => {
    if (PHASES && !PHASES.includes(nom)) return;
    for (let essai = 0; essai < 2; essai++) {
      const avant = { ok, ko };
      try { await rouvrir(); await fn(); return; }
      catch (e) {
        const m = String(e && e.message || e);
        if (essai === 0 && /crash|closed/i.test(m)) { ok = avant.ok; ko = avant.ko; console.log(`  ℹ️ ${t} phase ${nom} : onglet tombé, rejouée`); o = null; continue; }
        dit(false, `${t} la phase ${nom} va au bout`, m.slice(0, 400)); return;
      }
    }
  };
  const aller = async (site, onglet) => {
    for (let essai = 0; essai < 4; essai++) {
      if (tel) {
        const ici = await ou(pg);
        if (ici.esp !== site) { if (await clic(pg, '[data-esp-retour]')) await pg.waitForTimeout(1500); await clic(pg, `[data-n-onglets] [data-n-onglet="${site}"]`); await pg.waitForTimeout(2500); }
        if (!(await clic(pg, `[data-n-onglets] [data-n-onglet="${onglet}"]`))) {
          // Un onglet hors de SA barre : le « Plus » de l'espace.
          await clic(pg, '.vrm-esp-plus'); await pg.waitForTimeout(1200); await pg.locator(`[data-esp-plus-entree="${onglet}"]`).first().click({ timeout: 8000 }).catch(() => {});
        }
      } else {
        const but = `nav.n-laterale [data-espace-site="${site}"][data-espace-onglet="${onglet}"]`;
        if (!(await clic(pg, but))) { await clic(pg, `nav.n-laterale [data-lat-pli="${site}"]`); await pg.waitForTimeout(1500); await clic(pg, but); }
      }
      await pg.waitForTimeout(4000);
      const r = await ou(pg);
      if (r.esp === site && (!ECRAN_ONGLET[onglet] || r.ecran === ECRAN_ONGLET[onglet])) return;
    }
  };
  // La liste est fenêtrée (GrilleInventaire) : on la déroule jusqu'au bout en relevant l'IDENTITÉ de chaque article vu.
  const deroule = async () => {
    const vus = new Set();
    for (let i = 0, calme = 0; i < 40 && calme < 3; i++) {
      const r = await pg.evaluate(() => {
        const l = [...document.querySelectorAll('[data-ad-carte], [data-eg-article], [data-tt-ligne]')].filter((x) => x.getClientRects().length && !x.closest('[inert], [hidden]'));
        const cles = l.map((x) => x.getAttribute('data-eg-article') || x.getAttribute('data-tt-ligne') || x.getAttribute('data-carte-annonce') || '').filter(Boolean);
        const sc = [document.scrollingElement, ...document.querySelectorAll('.vrm-main, .n-page, [data-defile]')].filter((x) => x && x.scrollHeight > x.clientHeight + 4);
        for (const x of sc) x.scrollTop += 500;
        return cles;
      });
      const avant = vus.size; r.forEach((c) => vus.add(c)); calme = vus.size === avant ? calme + 1 : 0;
      await pg.waitForTimeout(300);
    }
    await pg.evaluate(() => { [document.scrollingElement, ...document.querySelectorAll('.vrm-main, .n-page, [data-defile]')].forEach((x) => { if (x) x.scrollTop = 0; }); }); await pg.waitForTimeout(600);
    return vus.size;
  };
  const allerAnnonces = async () => {
    await aller('vinted', 'annonces');
    // La liste ET ses nombres arrivés (machine chargée : on attend que le segment montré ait un nombre et la liste des articles).
    for (let i = 0; i < 45; i++) {
      const pr = await pg.evaluate(() => { const v = (x) => x && x.getClientRects().length && !x.closest('[inert]'); const n = [...document.querySelectorAll('[data-eg-article], [data-tt-ligne], [data-ad-carte]')].filter(v).length;
        const sg = [...document.querySelectorAll('[data-eg-segment="enligne"]')].find(v); return n > 0 && sg && Number(sg.getAttribute('data-eg-segment-n')) > 0; });
      if (pr) break; await pg.waitForTimeout(2000);
    }
    await pg.waitForTimeout(3000);
  };
  await phase('annonces', async () => {
  // ── E1 ──
    await allerAnnonces();
  const vus = { size: await deroule() };
  const o1 = await ou(pg), l1 = await liste(pg); l1.vus = vus.size;
  await capt(pg, `${W}-annonces`);
  console.log(`  ℹ️ ${t} ${JSON.stringify(o1)}`);
  dit(o1.ecran === 'annonces' && o1.esp === 'vinted', `E1 ${t} Vinted · Annonces est l'espace Vinted`, o1);
  dit(l1.n > 0 && l1.sites.every((s) => s.length && s.every((x) => x === 'vinted')), `E1 ${t} chaque article montré n'a que des annonces Vinted (${l1.n})`, l1.sites.filter((s) => !s.every((x) => x === 'vinted')).slice(0, 5));
  // ── E4 les chiffres de la rangée = la liste ──
  console.log(`  ℹ️ ${t} chiffres ${JSON.stringify({ seg: l1.seg, groupes: l1.groupes, tableau: l1.tableau, fsc: l1.fsc, n: l1.n })}`);
  if (l1.tableau != null) dit(l1.tableau === (l1.vus || l1.n), `E4 ${t} le nombre du tableau = ses rangées`, { tableau: l1.tableau, n: l1.n });
  const nListe = l1.vus || l1.n;
  if (l1.groupes.length) dit(l1.groupes.reduce((a, b) => a + b, 0) === nListe, `E4 ${t} les nombres des groupes = les articles de la liste (${nListe})`, { groupes: l1.groupes, n: nListe });
  if (l1.seg && l1.seg.n != null) dit(Number(l1.seg.n) === nListe, `E4 ${t} le nombre du segment « ${l1.seg.cle} » = les articles de la liste`, { seg: l1.seg, n: nListe });
  if (l1.fsc && l1.fsc.total != null && l1.fsc.total !== '') dit(Number(l1.fsc.total) === nListe, `E4 ${t} le total de la rangée Plateformes = la liste`, { fsc: l1.fsc, n: nListe });
  // ── E2 la feuille Filtres / la rangée ──
  if (tel) {
    await clic(pg, '.n-af-filtrer') || await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ad-v4-filtres')));
    await pg.waitForTimeout(1500); await capt(pg, `${W}-filtres`);
    const s2 = await pg.evaluate(() => [...document.querySelectorAll('[data-ad-v4-filtres] [data-ad-v4-site]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-ad-v4-site')));
    const voir = await pg.evaluate(() => { const b = [...document.querySelectorAll('[data-ad-v4-voir]')].find((x) => x.getClientRects().length); return b ? b.getAttribute('data-ad-v4-voir') : null; });
    dit(s2.every((s) => s === 'tous' || s === 'vinted'), `E2 ${t} la feuille Filtres ne propose aucun autre site que Vinted`, s2);
    if (voir != null && voir !== '') dit(Number(voir) === nListe, `E4 ${t} « Voir N » de la feuille Filtres = la liste`, { voir, n: nListe });
    await fermer(pg);
  }
  dit(!l1.fsc || l1.fsc.sites.every((s) => s === 'vinted'), `E2 ${t} la rangée Plateformes ne propose aucun autre site que Vinted`, l1.fsc);
  // ── E7 « Seulement sur Vinted · Aussi sur eBay » : les deux nombres se partagent la liste, et chacun ouvre CE nombre d'articles ──
  {
    const ouvrirF = async () => { if (tel) { await clic(pg, '.n-af-filtrer') || await pg.evaluate(() => window.dispatchEvent(new Event('vrm:ad-v4-filtres'))); await pg.waitForTimeout(1500); } };
    await ouvrirF();
    const rel = await pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-af-relie-choix]')].filter((x) => x.getClientRects().length).map((x) => [x.getAttribute('data-af-relie-choix'), x.getAttribute('data-af-relie-n') ?? ((x.textContent || '').match(/(\d+)\s*$/) || [])[1] ?? null])));
    console.log(`  ℹ️ ${t} relié ${JSON.stringify(rel)}`);
    if (rel.seul != null && rel.deux != null) {
      dit(Number(rel.seul) + Number(rel.deux) === nListe, `E7 ${t} « Seulement sur Vinted » + « Aussi sur eBay » = la liste (${nListe})`, rel);
      dit(Number(rel.deux) === 3, `E7 ${t} « Aussi sur eBay » compte les 3 articles aussi en annonce sur eBay`, rel);
      for (const ch of ['deux', 'seul']) {
        await clic(pg, `[data-af-relie-choix="${ch}"]`); await pg.waitForTimeout(1200);
        if (tel) { await clic(pg, '[data-ad-v4-voir]'); await pg.waitForTimeout(1200); }
        const n = await deroule(); await capt(pg, `${W}-relie-${ch}`);
        dit(n === Number(rel[ch]), `E7 ${t} « ${ch} » = ${rel[ch]} ⇒ la liste a ${rel[ch]} articles`, { annonce: rel[ch], liste: n });
        await ouvrirF(); await clic(pg, `[data-af-relie-choix="${ch}"]`); await pg.waitForTimeout(800);   // le choix retiré
      }
    } else dit(false, `E7 ${t} le filtre « Seulement sur Vinted · Aussi sur eBay » est là (eBay prouvé)`, rel);
    await fermer(pg);
  }
  });
  await phase('plus', async () => {
  await allerAnnonces();
  // ── E3 le « ⋯ » d'Annonces : chaque entrée qui mène ailleurs est touchée ──
  const ouvrirPlus = async () => {
    if (tel) await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'annonces' }, cancelable: true })));
    else await clic(pg, '[data-eg-actions]');
    await pg.waitForTimeout(1500);
  };
  // eBay relié arrive APRÈS la liste (ses comptes se lisent à part) : le « ⋯ » est relu trois fois, 10 s d'écart, avant d'être jugé.
  let e3 = [];
  for (let i = 0; i < 3; i++) {
    await ouvrirPlus(); e3 = (await entrees(pg)) || [];
    if (e3.some((x) => x['data-eg-ecran-site'] || 'data-eg-espace-ebay' in x) || i === 2) break;
    await fermer(pg); await pg.waitForTimeout(10000);
  }
  await capt(pg, `${W}-plus`);
  console.log(`  ℹ️ ${t} « ⋯ » : ${JSON.stringify(e3).slice(0, 900)}`);
  const autresSites = e3.filter((x) => (x['data-eg-ecran-site'] && x['data-eg-ecran-site'] !== 'vinted') || 'data-eg-espace-ebay' in x);
  dit(autresSites.length === 0, `E3 ${t} le « ⋯ » d'Annonces ne propose aucun écran d'un autre site`, autresSites);
  // Chaque entrée « autre site » encore là est touchée : on doit rester dans l'espace Vinted.
  for (const x of autresSites) {
    const sel = x['data-eg-ecran-site'] ? `[data-eg-ecran-site="${x['data-eg-ecran-site']}"]` : '[data-eg-espace-ebay]';
    if (!(await clic(pg, sel))) { await ouvrirPlus(); await clic(pg, sel); }
    await pg.waitForTimeout(4000); const apres = await ou(pg); await capt(pg, `${W}-plus-${sel.replace(/\W+/g, '')}`);
    dit(apres.esp === 'vinted' && !(apres.tacheSite && apres.tacheSite !== 'vinted'), `E3 ${t} toucher ${sel} reste dans l'espace Vinted`, apres);
    await aller('vinted', 'annonces');
  }
  await fermer(pg);
  // ── E3 bis : CHAQUE entrée du « ⋯ » est touchée. On reste dans l'espace Vinted, sur Annonces ou dans une feuille ; une entrée
  // qui porte un nombre (« Retirées 60 », « Sans N° 4 », « À confirmer 2 ») ouvre une liste qui a CE nombre d'articles.
  const NOMBRE = { 'data-ad-v4-retirees': 'retirees', 'data-ad-puce-n': 'puce' };
  const cles = e3.map((x) => x['data-ad-v4-plus'] || '').filter(Boolean).filter((k) => !/^site-/.test(k));
  for (const k of cles) {
    await aller('vinted', 'annonces'); await clic(pg, '[data-eg-segment="enligne"]'); await pg.waitForTimeout(800);
    await ouvrirPlus();
    const ent = ((await entrees(pg)) || []).find((x) => x['data-ad-v4-plus'] === k);
    if (!ent) { console.log(`  ℹ️ ${t} « ⋯ » ${k} absent à la réouverture`); await fermer(pg); continue; }
    const desactive = await pg.evaluate((kk) => { const b = [...document.querySelectorAll(`[data-ad-v4-plus="${kk}"]`)].find((x) => x.getClientRects().length); return !b ? null : b.disabled || b.getAttribute('aria-disabled') === 'true'; }, k);
    if (desactive) { console.log(`  ℹ️ ${t} « ⋯ » ${k} désactivé (rien à faire)`); await fermer(pg); continue; }
    await clic(pg, `[data-ad-v4-plus="${k}"]`); await pg.waitForTimeout(2500);
    const r = await ou(pg); await capt(pg, `${W}-plus-touche-${k}`);
    dit(['vinted', ''].includes(r.esp) && !(r.tacheSite && r.tacheSite !== 'vinted'), `E3 ${t} « ⋯ » ${k} ne mène dans l'espace d'aucun autre site`, r);
    // « Prix d'achat 36 », « Prix mini 36 » : la série Compléter qui s'ouvre (sa file, `data-cp-file`) a CE nombre d'articles.
    const nCpl = ent['data-eg-manque-n'] != null && ent['data-eg-manque'] === 'achat' ? ent['data-eg-manque-n'] : ent['data-eg-prixmini'];
    if (nCpl != null && Number.isFinite(Number(nCpl))) {
      await pg.waitForSelector('[data-cp-file]', { timeout: 8000 }).catch(() => {});
      const f = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-cp-file]')].find((x) => x.getClientRects().length); const ar = [...document.querySelectorAll('[data-cp-article]')].filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-cp-genre')); return { file: e ? e.getAttribute('data-cp-file') : null, genres: [...new Set(ar)], ouvert: document.body.getAttribute('data-completer-ouvert') }; });
      await capt(pg, `${W}-plus-cpl-${k}`);
      dit(f.file != null && Number(f.file) === Number(nCpl), `E4 ${t} « ⋯ » ${k} = ${nCpl} ⇒ la série Compléter ouverte a ${nCpl} articles`, { annonce: nCpl, ...f });
    }
    const attr = Object.keys(NOMBRE).find((a) => a in ent);
    if (attr && Number.isFinite(Number(ent[attr]))) {
      await fermer(pg);
      const n = await deroule(); const l = await liste(pg);
      dit(n === Number(ent[attr]) && l.sites.every((ss) => ss.every((x) => x === 'vinted')), `E4 ${t} « ⋯ » ${k} = ${ent[attr]} ⇒ la liste ouverte a ${ent[attr]} articles Vinted`, { annonce: ent[attr], liste: n, seg: l.seg });
    }
    await fermer(pg);
  }
  });
  await phase('barre', async () => {
  // ── E5 la barre de l'espace : chaque onglet mène à SON écran, dans l'espace Vinted ──
  const ATTENDU = { annonces: 'annonces', ventes: 'ventes', achats: 'achats', messages: 'messages', favoris: 'messages' };
  for (const onglet of Object.keys(ATTENDU)) {
    await aller('vinted', onglet); const r = await ou(pg); await capt(pg, `${W}-onglet-${onglet}`);
    dit(r.esp === 'vinted' && r.ecran === ATTENDU[onglet], `E5 ${t} onglet ${onglet} ⇒ écran ${ATTENDU[onglet]}, espace Vinted`, r);
    if (onglet === 'favoris') {
      const z = await pg.evaluate(() => { const v = (x) => x && x.getClientRects().length && !x.closest('[inert]'); const e = [...document.querySelectorAll('[data-msg-zone], [data-zone-messages], [data-n-segment="favoris"]')].find(v); return e ? { zone: e.getAttribute('data-msg-zone') || e.getAttribute('data-zone-messages'), seg: e.getAttribute('aria-pressed') || e.getAttribute('aria-selected') } : null; });
      console.log(`  ℹ️ ${t} favoris ${JSON.stringify(z)}`);
      // Les sites des lignes de Favoris et offres / Messages : Vinted seulement.
      const sitesMsg = await pg.evaluate(() => [...document.querySelectorAll('.vrm-main [data-site]')].filter((x) => x.getClientRects().length && !x.closest('[inert], nav, [data-n-onglets]')).map((x) => x.getAttribute('data-site')));
      dit(sitesMsg.every((s) => !s || s === 'vinted'), `E5 ${t} Favoris et offres ne montre que Vinted`, [...new Set(sitesMsg)]);
    }
    if (onglet === 'messages') {
      const sitesMsg = await pg.evaluate(() => [...document.querySelectorAll('.vrm-main [data-site]')].filter((x) => x.getClientRects().length && !x.closest('[inert], nav, [data-n-onglets]')).map((x) => x.getAttribute('data-site')));
      dit(sitesMsg.every((s) => !s || s === 'vinted'), `E5 ${t} Messages ne montre que Vinted`, [...new Set(sitesMsg)]);
    }
  }
  });
  await phase('touches', async () => {
  // ── E6 Favoris et offres, Messages : CHAQUE élément touchable de l'écran (data-* seulement, ni la barre ni la tête) est touché ;
  // on doit rester dans l'espace Vinted (une feuille, une conversation, le panneau de l'extension), jamais l'espace d'un autre site.
  for (const onglet of ['favoris', 'messages']) {
    await aller('vinted', onglet);
    const cibles = await pg.evaluate(() => {
      const v = (x) => x && x.getClientRects().length && !x.closest('[inert], [hidden], nav, [data-n-onglets], .vrm-esp-bandeau, header');
      const m = document.querySelector('.vrm-main'); if (!m) return [];
      const out = [];
      for (const b of m.querySelectorAll('button, [role="button"], a[href]')) {
        if (!v(b) || b.disabled || b.getAttribute('aria-disabled') === 'true') continue;
        const a = [...b.attributes].find((x) => /^data-/.test(x.name) && !/^data-(bulle|n-|vrm-anim|ux-)/.test(x.name));
        if (!a) continue;
        const sel = `[${a.name}${a.value ? `="${a.value.replace(/"/g, '\\"')}"` : ''}]`;
        if (!out.includes(sel) && !/href/.test(sel) && !(b.getAttribute('href') || '').startsWith('http')) out.push(sel);
      }
      return out.slice(0, 18);
    });
    console.log(`  ℹ️ ${t} ${onglet} : ${cibles.length} éléments touchés — ${cibles.join(' ').slice(0, 600)}`);
    for (const sel of cibles) {
      await aller('vinted', onglet);
      const la = await clic(pg, sel); if (!la) continue;
      await pg.waitForTimeout(1800);
      const r = await ou(pg);
      // Jamais l'espace d'un AUTRE site (une page commune — Paramètres, le panneau de l'extension — est permise).
      const ok = ['vinted', ''].includes(r.esp) && !(r.tacheSite && !['vinted', 'toutes', ''].includes(r.tacheSite));
      dit(ok, `E6 ${t} ${onglet} · ${sel} ne mène dans l'espace d'aucun autre site`, r);
      if (!ok) await capt(pg, `${W}-e6-${onglet}-${sel.replace(/\W+/g, '')}`);
      await fermer(pg);
    }
  }
  });
  // ── E8 « À régler » en tête d'Annonces : dans l'espace Vinted, aucun groupe d'un AUTRE site (son geste ouvrait l'espace eBay). Le
  // résumé gardé sur l'appareil (src/designV2/aRegler.js, la forme réelle) porte un groupe eBay et un groupe Vinted — le témoin.
  await phase('a-regler', async () => {
    const at = Date.now();
    await pg.evaluate(({ uid, at }) => { localStorage.setItem('vrm_a_regler_v1:' + uid, JSON.stringify({ at, g: [
      { id: 'banc-ebay', titre: 'Banc eBay', detail: '', n: 2, onglet: 'annonces', ambre: true, tab: 'plat_ebay', gesteTxt: '', site: 'ebay' },
      { id: 'banc-vinted', titre: 'Banc Vinted', detail: '', n: 1, onglet: 'annonces', ambre: true, tab: 'annonces', gesteTxt: '', site: 'vinted' }] })); }, { uid: UID, at });
    await pg.goto(pg.url().replace(/\?.*$/, '') + '?tab=garage', { waitUntil: 'domcontentloaded' }); await pret(pg);
    await aller('vinted', 'annonces'); await pg.waitForTimeout(2500);
    const g = await pg.evaluate(() => [...document.querySelectorAll('[data-v2-regler-groupe]')].filter((x) => x.getClientRects().length && !x.closest('[inert]')).map((x) => x.getAttribute('data-v2-regler-groupe')));
    await capt(pg, `${W}-a-regler`);
    console.log(`  ℹ️ ${t} à régler : ${JSON.stringify(g)}`);
    if (g.includes('banc-vinted')) dit(!g.includes('banc-ebay'), `E8 ${t} « À régler » de Vinted · Annonces ne montre aucun groupe eBay`, g);
    else console.log(`  ℹ️ ${t} E8 : le témoin Vinted n'est pas montré (résumé remplacé par Aujourd'hui) — rien jugé`);
  });
  await phase('plus-espace', async () => {
  // Le « Plus » de l'espace : Comptes, Réglages Vinted — l'espace Vinted reste (page collante).
  for (const id of ['comptes', 'reglages']) {
    await aller('vinted', 'annonces');
    if (tel) { await clic(pg, '.vrm-esp-plus'); await pg.waitForTimeout(1500); await pg.locator(`[data-esp-plus-entree="${id}"]`).first().click({ timeout: 8000 }).catch(() => {}); }
    else if (!(await clic(pg, `nav.n-laterale [data-espace-site="vinted"][data-espace-onglet="${id}"]`))) { console.log(`  ℹ️ ${t} « Plus » ${id} : pas dans la colonne de l'ordinateur (Paramètres, menu du compte) — rien jugé ici`); continue; }
    await pg.waitForTimeout(4000); const r = await ou(pg); await capt(pg, `${W}-plus-${id}`);
    dit(r.esp === 'vinted' && r.ecran === (id === 'comptes' ? 'vintedaccounts' : 'settings'), `E5 ${t} « Plus » ${id} ⇒ son écran, espace Vinted`, r);
  }
  });
  if (o) { erreurs.push(...o.erreurs.map((e) => `${t} ${e}`)); await o.ctx.close().catch(() => {}); }
}
// Le navigateur : relancé s'il est tombé (machine partagée, mémoire).
let nav = null;
async function navigateur() {
  if (nav && nav.isConnected()) return nav;
  if (nav) await nav.close().catch(() => {});
  nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  return nav;
}
(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  await navigateur();
  const erreurs = [];
  try { for (const W of (process.env.LARGEUR ? process.env.LARGEUR.split(',').map(Number) : [390, 1512])) await largeur(nav, W, erreurs); }
  catch (e) { dit(false, 'le banc va au bout', String(e && e.stack || e).slice(0, 600)); }
  dit(!erreurs.length, 'Z aucune erreur de page', erreurs.slice(0, 5));
  if (nav) await nav.close().catch(() => {}); try { srv.close(); } catch (_) {}
  console.log(`\ncoutures-vinted-annonces : ${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
