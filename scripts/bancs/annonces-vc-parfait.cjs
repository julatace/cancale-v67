// ════════════════════════════════════════════════════════════════════════════
//  BANC « ANNONCES ET VESTIAIRE, IRRÉPROCHABLES » (15 déc., lot annonces-vc-parfait)
//
//  Julien (15 déc.) : « ce genre de choses ne doit pas être prise à la légère. C'est du design, mais c'est aussi de la
//  fonctionnalité qui ne doit pas gêner l'utilisateur… améliore le design des annonces, [de Vestiaire Collective]… De toute la
//  fiabilité des données, tout doit être absolument parfait. »
//
//    node scripts/bancs/annonces-vc-parfait.cjs     (BANC_DIST=<dist> · SHOTS=<dossier> · PARTIES=T,O,A,P,V · THEMES=sombre,clair)
//
//  Vrai `dist/`, base INVENTÉE (rien de réel : `design-passe` / `_base-volume` + Leboncoin, eBay, Vestiaire inventés à la forme
//  des bancs existants) : 3 comptes Vinted, 2 comptes Leboncoin (140 annonces), 2 comptes Vestiaire (92 annonces, tous les états),
//  45 annonces eBay ; titres longs, photos absentes. 390 × 844 tactile (iPhone 13 émulé) et 1512, sombre et clair.
//  Jugé sur les data-* et les nombres rendus, jamais sur un libellé :
//   T · TÉLÉPHONE, chaque vue (tous les sites, Leboncoin, eBay, Vestiaire) :
//       T1 rien ne sort de la gouttière de 16 px (un bloc peint touchant le bord), sauf les bandes pleine largeur nommées ;
//       T2 aucun texte écrit une lettre par ligne (une boîte de moins de 80 px qui coupe un texte long sur 3 lignes ou plus, moins de
//          5 signes par ligne en moyenne) ;
//       T3 aucune pilule tranchée par le bord : entière dans sa rangée, ou la rangée DIT qu'elle défile (`data-*-deborde`) ;
//       T4 une seule pilule choisie par rangée de choix exclusifs (segments, filtres d'un site, sous-rubriques) ;
//       T5 prix, N°, état jamais rognés ;
//   N · les pilules « En ligne · Brouillons · Toutes » : le nombre peint = `data-eg-segment-n` = la somme des groupes de la liste
//       ouverte par la pilule ;
//   O · ORDINATEUR : chaque site de la rangée (`data-fsc-n`) = les rangées du tableau quand on le choisit (`data-tt-nombre`),
//       une seule pastille choisie, « Tous les sites » = la somme des sites = « En ligne » du téléphone ; aucun outil du tableau
//       rogné en « … » (« Statut · 4 » garde son nombre) ;
//   A · « À CONFIRMER » (lecture de plus de 24 h : un compte Vinted, un compte Leboncoin) jamais compté en ligne : En ligne(vieille)
//       = En ligne(fraîche) − « à confirmer », Toutes inchangé ; à l'ordinateur, Tous(vieille) = Tous(fraîche) − « à confirmer » ;
//   P · PANNE : la lecture des annonces Leboncoin (500) ⇒ « pas lu » sur sa pastille, jamais 0 ; l'écran Leboncoin le dit, sans
//       liste vide ; la lecture Vestiaire (500) ⇒ `data-vc-annonces="pas-su"` ;
//   V · VESTIAIRE : une rangée par annonce (aucun doublon d'un compte à l'autre), autant de rangées que d'annonces lues, les
//       « en ligne » = la pastille Vestiaire de l'ordinateur ; refusée, en attente, à corriger jamais en ligne ; l'annonce au MÊME
//       titre qu'un article Vinted numéroté ne porte jamais son N° (identité seulement) ; un prix pas lu s'écrit « — » ; dans la
//       fiche, les gestes de la rangée tiennent dans leur carte.
//  Un banc ne meurt pas, il rapporte : une ligne par défaut, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
if (!process.env.VIGNETTES_V4) process.env.VIGNETTES_V4 = '1';
const P = require('./design-passe.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const IPHONE = (pw.devices && pw.devices['iPhone 13']) || {};
const SHOTS = process.env.SHOTS || '';
const PARTIES = String(process.env.PARTIES || 'T,N,O,A,P,V,S').split(',').filter(Boolean);
const THEMES = String(process.env.THEMES || 'sombre,clair').split(',').filter(Boolean);
const now = Date.now(), iso = (h) => new Date(now - h * 3600e3).toISOString();
const MODELES = ['Nike Air Max 90 Essential blanc gris loup édition spéciale', 'Adidas Samba OG', 'New Balance 550 vert', 'Asics Gel-Kayano 14 crème argent métallisé rétro 2008', 'Salomon XT-6'];
const LBC1 = 'bbbb2222-0000-4000-8000-00000000000b', LBC2 = 'bbbb2222-0000-4000-8000-00000000000c';
const VC_JUMELLE = '72000999';   // l'annonce Vestiaire au MÊME titre qu'un article Vinted numéroté (identité : aucune)

// La base. `vieille` : un compte Vinted et un compte Leboncoin lus il y a 30 h (« à confirmer »).
function base({ vieille = false } = {}) {
  const b = P.base({ comptes: 3, formeReelle: true });
  b.garderEcritures = true;
  const lbc = {};
  for (let i = 0; i < 140; i++) {
    const id = String(4200000000 + i), acc = i % 3 ? LBC1 : LBC2;
    lbc[id] = { id, subject: MODELES[i % 5] + ' T' + (36 + i % 10), price: 30 + i % 90, ref: '', account: acc, accountName: acc === LBC1 ? 'Boutique_lbc' : 'Second_lbc', platform: 'leboncoin',
      status: i % 17 === 0 ? 'paused' : 'active', seenAt: iso(vieille && acc === LBC2 ? 30 : 0.1), images: i % 7 ? ['https://img.leboncoin.fr/x/' + i + '.jpg'] : [], stats: { favoris: i % 9, at: iso(1) } };
  }
  const nL1 = Object.values(lbc).filter((x) => x.account === LBC1).length, nL2 = 140 - nL1;
  const vc = {}; const ST = ['ON_SALE', 'ON_SALE', 'ON_SALE', 'waiting_picture', 'PENDING', 'REFUSED', 'SOLD'];
  for (let i = 0; i < 90; i++) {
    const id = String(72000000 + i);
    vc[id] = { titre: MODELES[(i + 2) % 5] + ' cuir T' + (38 + i % 8), prix: { valeur: 60 + i % 150, devise: 'EUR', cle: 'price' }, statut: ST[i % ST.length], compte: i % 4 ? '37000001' : '37000002', vuAt: iso(0.3),
      misEnLigne: iso(24 * (i % 40)), photo: i % 6 ? 'https://images.vestiairecollective.com/produit/' + id + '-1_1.jpg' : '', favoris: i % 7, ref: '' };
  }
  // les ventes Vestiaire : celles des annonces « vendues » (identité : productId), une annulée
  const ventesVc = {};
  Object.entries(vc).filter(([, it]) => it.statut === 'SOLD').slice(0, 8).forEach(([id, it], k) => {
    ventesVc['VV' + k] = { productId: id, etat: k === 3 ? 'CANCELLED' : 'IN_PROGRESS', date: iso(24 * (k + 1)), prixVente: { valeur: it.prix.valeur, devise: 'EUR', cle: 'sellerPrice' }, compte: it.compte, titre: it.titre, vuAt: iso(0.3) };
  });
  const eb = [];
  for (let i = 0; i < 45; i++) eb.push({ itemId: String(256000000000 + i), sku: '', title: MODELES[(i + 1) % 5] + ' taille ' + (40 + i % 6), price: String(55 + i), currency: 'EUR', listingStatus: 'Active', depuis: iso(24 * i), photo: i % 5 ? 'https://i.ebayimg.com/x/' + i + '.jpg' : null });
  // l'article Vinted qui porte un N° (la 1re annonce du 1er compte) : une annonce Vestiaire au même titre (vcB) ne doit pas le recevoir
  const l0 = b.rows.find((r) => /^harvest_\d+_listings$/.test(r.id));
  const jumelle = l0 && l0.data.payload.items[0] ? l0.data.payload.items[0].title : 'Titre jumeau';
  vc[VC_JUMELLE] = { titre: jumelle, prix: { valeur: 99, devise: 'EUR', cle: 'price' }, statut: 'ON_SALE', compte: '37000002', vuAt: iso(0.3), misEnLigne: iso(5), photo: '', favoris: 0, ref: '' };
  vc['72000998'] = { titre: 'Bottines cuir sans prix lu', statut: 'ON_SALE', compte: '37000001', vuAt: iso(0.3), misEnLigne: iso(3), photo: '', favoris: 0, ref: '' };
  b.rows.push(
    { id: 'lbc_listings', data: { items: lbc, lectures: { [LBC1]: { at: iso(0.1), total: nL1, n: nL1 }, [LBC2]: { at: iso(vieille ? 30 : 0.1), total: nL2, n: nL2 } } } },
    { id: 'lbc_accounts', data: { accounts: { [LBC1]: { id: LBC1, name: 'Boutique_lbc', type: 'particulier', seenAt: iso(0.2), sessionAt: iso(0.2) }, [LBC2]: { id: LBC2, name: 'Second_lbc', type: 'particulier', seenAt: iso(0.2), sessionAt: iso(0.2) } } } },
    { id: 'lbc_ventes', data: { ventes: {} } },
    { id: 'vc_session', data: { id: '37000001', at: iso(0.3), comptes: { '37000001': iso(0.3), '37000002': iso(0.3) } } },
    { id: 'profils_sites', data: { vestiaire: { '37000001': { nom: 'maison_vc', nomLuLe: iso(1) }, '37000002': { nom: 'second_vc', nomLuLe: iso(1) } } } },
    { id: 'vc_listings', data: { capturedAt: iso(0.3), complet: true, total: Object.keys(vc).length, liens: {}, items: vc } },
    { id: 'vc_ventes', data: { lectures: { ventes: { at: iso(0.3), complet: true } }, ventes: ventesVc } },
    { id: 'ebay_listings', data: { capturedAt: now - 600000, complet: true, items: eb } },
    { id: 'ebay_orders', data: { capturedAt: now - 600000, complet: true, orders: [] } },
    { id: 'ebay_comptes', data: { comptes: [{ principal: true, pseudo: 'boutique-ebay', ajouteLe: now - 9e8 }] } },
  );
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: iso(100) };
  if (vieille) {   // le 3e compte Vinted : sa lecture du dressing a 30 h
    const uid = String(b.accounts[2].vinted_user_id);
    for (const r of b.rows) if (r.id === `harvest_${uid}_listings` || r.id === `harvest_${uid}_enligne`) r.data.capturedAt = iso(30);
  }
  return { b, nVc: Object.keys(vc).length };
}

async function ouvrir(nav, { W, sombre, tab, vieille = false, panne = null }) {
  const { b, nVc } = base({ vieille });
  const tel = W < 600;
  // (revue B) une largeur d'ordinateur intermédiaire (1280, 1024) : la fenêtre du contexte à CETTE largeur
  const o = await P.ouvrir(nav, { W, sombre, b, url: '/manifest.webmanifest', dsf: SHOTS ? 2 : 1, contexte: tel ? { userAgent: IPHONE.userAgent } : W !== 1512 ? { viewport: { width: W, height: 900 } } : null,
    ls: { vrm_design_v2: '1', vrm_aide_installation: JSON.stringify({ vue: true, visites: 99 }) } });
  if (panne) await o.pg.route('**/rest/v1/app_data**', (r) => (new RegExp(panne).test(decodeURIComponent(r.request().url())) && r.request().method() === 'GET'
    ? r.fulfill({ status: 500, contentType: 'application/json', body: '{"message":"panne"}' }) : r.fallback()));
  await o.pg.goto(`http://localhost:${P.PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  o.nVc = nVc;
  return o;
}
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };

// ── La mesure du dessin, dans la page (390) ──
function mesurerDessin() {
  const W = innerWidth, H = innerHeight;
  const out = { gouttiere: [], vertical: [], tranchees: [], doubles: [], rognes: [] };
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < H - 84 && getComputedStyle(e).visibility !== 'hidden'; };
  const nom = (e) => (e.tagName.toLowerCase() + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).trim().split(/\s+/).slice(0, 2).join('.')).slice(0, 60);
  // les bandes pleine largeur voulues : la barre de titre, la bande collante d'un site, la barre d'onglets, les rangées qui défilent
  const PLEINE = '.n-barre-titre, .vrm-pf-collant, .n-fsc-colle, .n-onglets, .vrm-tache-filtres, .vrm-tache, .n-v3-defile, .n-fsc, .vrm-app-shell, .vrm-main, section, .n-page, .n-page-corps';
  for (const e of document.querySelectorAll('.vrm-main *')) {
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e);
    const peint = (cs.backgroundColor && !/rgba\(0, 0, 0, 0\)|transparent/.test(cs.backgroundColor)) || (parseFloat(cs.borderLeftWidth) > 0 && cs.borderLeftStyle !== 'none');
    if (peint && r.width > 40 && r.height > 20 && (r.left < 15.5 || r.right > W - 15.5) && !e.matches(PLEINE) && !e.closest('.n-barre-titre, .n-onglets, .n-v3-defile, .n-fsc, [role="dialog"]')) out.gouttiere.push(nom(e) + ` ${Math.round(r.left)}–${Math.round(r.right)}`);
    // une lettre par ligne : un texte de 12 lettres au moins dans une boîte de moins de 80 px, sur 3 lignes ou plus
    const t = [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join('').trim();
    if (t.length >= 12 && r.width < 80) { const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.25, lignes = Math.round(r.height / lh); if (lignes >= 3 && t.length / lignes < 5) out.vertical.push(`${nom(e)} « ${t.slice(0, 24)} » ${Math.round(r.width)}×${Math.round(r.height)}`); }
  }
  // les pilules : entières dans leur rangée qui défile, ou la rangée dit qu'elle défile ; la rangée elle-même dans l'écran
  for (const c of document.querySelectorAll('.vrm-main :is([data-eg-segment], [data-fsc-choix], [data-fsc-site], .vrm-seg-btn, .vrm-ui-filtre)')) {
    if (!vis(c)) continue;
    const r = c.getBoundingClientRect();
    let p = c.parentElement; while (p && p !== document.body && !/(auto|scroll|hidden)/.test(getComputedStyle(p).overflowX)) p = p.parentElement;
    const pr = p && p !== document.body ? p.getBoundingClientRect() : { left: 0, right: W };
    const g = Math.max(0, pr.left), d = Math.min(W, pr.right);
    const dit = p && p.closest && p.closest('[data-ad-pilules-deborde="milieu"], [data-fsc-deborde="milieu"]');
    if ((r.left < g - 1 || r.right > d + 1) && !dit) out.tranchees.push(`${(c.textContent || '').trim().slice(0, 20)} ${Math.round(r.left)}–${Math.round(r.right)} (rangée ${Math.round(g)}–${Math.round(d)})`);
  }
  // une seule pilule choisie par rangée de choix exclusifs
  for (const g of document.querySelectorAll('.vrm-main :is(.n-segmente, .vrm-ui-filtres, .vrm-seg)')) {
    if (!vis(g)) continue;
    const n = g.querySelectorAll(':scope > :is([aria-checked="true"], [aria-pressed="true"], [aria-current="page"], [aria-selected="true"])').length;
    if (n !== 1) out.doubles.push(`${nom(g)} : ${n} choisie(s)`);
  }
  // les faits utiles jamais rognés
  for (const e of document.querySelectorAll('.vrm-main :is(.n-plaque, [data-vcx-prix], [data-vcx-etat], .n-ar-prix, .vrm-ui-ligne-valeur, .vrm-eb-prix)')) {
    if (!vis(e)) continue;
    const r = e.getBoundingClientRect();
    if (e.scrollWidth > e.clientWidth + 1 || r.right > W + 0.5) out.rognes.push(`${nom(e)} « ${(e.textContent || '').trim().slice(0, 16)} » ${e.scrollWidth}/${e.clientWidth}`);
  }
  return out;
}

// Les nombres des pilules du téléphone et la somme des groupes de la liste qu'elles ouvrent.
async function pilules(pg) {
  await pg.waitForFunction(() => ['enligne', 'apublier', 'toutes'].every((k) => /^\d+$/.test((document.querySelector(`[data-ad-v4-pilules] [data-eg-segment="${k}"]`) || { getAttribute: () => '' }).getAttribute('data-eg-segment-n') || '')), null, { timeout: 30000 }).catch(() => {});
  const out = {};
  for (const k of ['enligne', 'apublier', 'toutes']) {
    await pg.click(`[data-ad-v4-pilules] [data-eg-segment="${k}"]`).catch(() => {});
    await pg.waitForTimeout(900);
    out[k] = await pg.evaluate((k) => {
      const b = document.querySelector(`[data-ad-v4-pilules] [data-eg-segment="${k}"]`);
      const n = b && b.querySelector('.n-segmente-n');
      const groupes = [...document.querySelectorAll('[data-eg-liste] [data-eg-groupe-n]')].map((g) => Number(g.getAttribute('data-eg-groupe-n')));
      const pc = document.querySelector('[data-ad-puce="aconfirmer"]');
      return { attr: b ? b.getAttribute('data-eg-segment-n') : null, peint: n ? n.textContent.replace(/\s/g, '') : '', somme: groupes.reduce((s, x) => s + x, 0), nGroupes: groupes.length,
        vide: !!document.querySelector('.vrm-main .n-vide') };
    }, k);
  }
  // « à confirmer » : la rangée de la feuille « ⋯ » du téléphone (`data-ad-puce="aconfirmer"`), absente quand il n'y en a aucune
  await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { cancelable: true, detail: { tab: 'annonces' } })));
  await pg.waitForTimeout(900);
  out.aconf = await pg.evaluate(() => { const pc = document.querySelector('[data-ad-puce="aconfirmer"]'); return pc ? Number(pc.getAttribute('data-ad-puce-n')) : 0; });
  await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500);
  await pg.click('[data-ad-v4-pilules] [data-eg-segment="enligne"]').catch(() => {});
  return out;
}

// L'ordinateur : chaque site de la rangée et les rangées du tableau quand on le choisit.
// Un outil de la barre du tableau dont le texte est coupé en « … » (la recherche, un champ, n'en est pas un).
function rognesOutils() {
  return [...document.querySelectorAll('[data-tt-outils] *')].filter((e) => {
    const cs = getComputedStyle(e); const t = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    return t && e.getBoundingClientRect().width > 0 && (cs.textOverflow === 'ellipsis' || cs.overflow === 'hidden' || cs.overflowX === 'hidden') && e.scrollWidth > e.clientWidth + 1 && !e.closest('.n-tt-recherche');
  }).map((e) => (e.textContent || '').trim().slice(0, 24) + ` ${e.scrollWidth}/${e.clientWidth}`);
}
async function sitesOrdi(pg) {
  await pg.waitForFunction(() => document.querySelector('[data-fsc="annonces"] [data-fsc-site]') && document.querySelector('[data-tt-nombre]'), null, { timeout: 30000 }).catch(() => {});
  await pg.waitForTimeout(800);
  const lire = () => pg.evaluate(() => ({
    tous: (document.querySelector('[data-fsc="annonces"] [data-fsc-choix="toutes"]') || { getAttribute: () => null }).getAttribute('data-fsc-n'),
    sites: [...document.querySelectorAll('[data-fsc="annonces"] [data-fsc-site]')].filter((e) => e.getAttribute('data-fsc-site') !== 'toutes').map((e) => ({ s: e.getAttribute('data-fsc-site'), n: e.getAttribute('data-fsc-n'), pasLu: e.getAttribute('data-fsc-paslu') === '1' })),
    rangees: (document.querySelector('[data-tt-nombre]') || { getAttribute: () => null }).getAttribute('data-tt-nombre'),
    presses: [...document.querySelectorAll('[data-fsc="annonces"] .n-fsc-defile > [aria-pressed="true"]')].map((e) => e.getAttribute('data-fsc-site') || e.getAttribute('data-fsc-choix')),
  }));
  const r = await lire();
  r.parSite = [];
  for (const s of r.sites) {
    if (s.pasLu) continue;
    await pg.click(`[data-fsc="annonces"] [data-fsc-site="${s.s}"]`).catch(() => {});
    await pg.waitForTimeout(900);
    const x = await lire();
    r.parSite.push({ s: s.s, n: Number(s.n), rangees: Number(x.rangees), presses: x.presses });
    await pg.click(`[data-fsc="annonces"] [data-fsc-site="${s.s}"]`).catch(() => {});
    await pg.waitForTimeout(600);
  }
  return r;
}

module.exports = { base };
if (require.main === module) (async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--no-proxy-server', '--use-angle=swiftshader', '--disable-dev-shm-usage'] });
  const defauts = []; let juges = 0;
  const dire = (ok, l) => { juges++; console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) defauts.push(l); };
  const fermer = async (o) => { if (o.erreurs.length) dire(false, `erreurs JS : ${o.erreurs.slice(0, 2).join(' | ')}`); await o.ctx.close().catch(() => {}); };
  let enLigneTel = null;
  try {
    // ── T + N : le téléphone ──
    if (PARTIES.includes('T') || PARTIES.includes('N')) for (const theme of THEMES) {
      const sombre = theme === 'sombre';
      for (const [vue, tab] of [['tous', 'annonces'], ['leboncoin', 'annonces&site=leboncoin'], ['ebay', 'annonces&site=ebay'], ['vestiaire', 'annonces&site=vestiaire']]) {
        const o = await ouvrir(nav, { W: 390, sombre, tab });
        const nom = `390 ${theme} · ${vue}`;
        await o.pg.waitForSelector(vue === 'tous' ? '[data-eg-liste]' : vue === 'leboncoin' ? '[data-lbc-catalog-id]' : vue === 'ebay' ? '.vrm-eb-carte' : '[data-vc-annonce]', { timeout: 30000 }).catch(() => {});
        await o.pg.waitForTimeout(1200);
        await capture(o.pg, `${vue}-390-${theme}`);
        if (PARTIES.includes('T')) {
          for (const passe of ['haut', 'bas']) {
            if (passe === 'bas') { await o.pg.evaluate(() => { const s = document.scrollingElement; s.scrollTo(0, Math.min(900, s.scrollHeight)); for (const m of document.querySelectorAll('.vrm-main, .n-page-corps')) if (m.scrollHeight > m.clientHeight + 10) m.scrollTop = Math.min(900, m.scrollHeight); }); await o.pg.waitForTimeout(700); }
            const m = await o.pg.evaluate(mesurerDessin);
            dire(!m.gouttiere.length, `T1 ${nom} (${passe}) : rien hors de la gouttière${m.gouttiere.length ? ' — ' + m.gouttiere.slice(0, 4).join(' | ') : ''}`);
            dire(!m.vertical.length, `T2 ${nom} (${passe}) : aucun texte en colonne d'une lettre${m.vertical.length ? ' — ' + m.vertical.slice(0, 3).join(' | ') : ''}`);
            dire(!m.tranchees.length, `T3 ${nom} (${passe}) : aucune pilule tranchée${m.tranchees.length ? ' — ' + m.tranchees.slice(0, 4).join(' | ') : ''}`);
            dire(!m.doubles.length, `T4 ${nom} (${passe}) : une pilule choisie par rangée${m.doubles.length ? ' — ' + m.doubles.slice(0, 3).join(' | ') : ''}`);
            dire(!m.rognes.length, `T5 ${nom} (${passe}) : prix, N°, état jamais rognés${m.rognes.length ? ' — ' + m.rognes.slice(0, 3).join(' | ') : ''}`);
            if (passe === 'bas') await capture(o.pg, `${vue}-390-${theme}-bas`);
          }
        }
        if (PARTIES.includes('N') && vue === 'tous') {
          const p = await pilules(o.pg);
          for (const k of ['enligne', 'apublier', 'toutes']) {
            const x = p[k];
            dire(x.attr != null && x.peint === x.attr, `N1 ${nom} : pilule « ${k} » peinte ${x.peint || '∅'} = data ${x.attr}`);
            dire(Number(x.attr) === x.somme && (x.somme > 0 || x.vide), `N2 ${nom} : pilule « ${k} » ${x.attr} = somme des ${x.nGroupes} groupe(s) de sa liste ${x.somme}`);
          }
          if (enLigneTel == null) enLigneTel = Number(p.enligne.attr);
        }
        await fermer(o);
      }
    }
    // ── O : l'ordinateur ──
    if (PARTIES.includes('O')) for (const theme of THEMES) {
      const o = await ouvrir(nav, { W: 1512, sombre: theme === 'sombre', tab: 'annonces' });
      const r = await sitesOrdi(o.pg);
      await capture(o.pg, `tous-1512-${theme}`);
      const somme = r.sites.reduce((s, x) => s + (x.pasLu ? 0 : Number(x.n)), 0);
      dire(Number(r.tous) === somme, `O1 1512 ${theme} : « Tous les sites » ${r.tous} = somme des sites ${somme} (${r.sites.map((x) => x.s + ' ' + x.n).join(', ')})`);
      dire(Number(r.tous) === Number(r.rangees), `O2 1512 ${theme} : « Tous les sites » ${r.tous} = rangées du tableau ${r.rangees}`);
      for (const s of r.parSite) {
        dire(s.n === s.rangees, `O3 1512 ${theme} : « ${s.s} » ${s.n} = rangées du tableau quand on le choisit ${s.rangees}`);
        dire(s.presses.length === 1 && s.presses[0] === s.s, `O4 1512 ${theme} : « ${s.s} » choisi seul (${s.presses.join(', ') || 'aucune'})`);
      }
      const rog = await o.pg.evaluate(rognesOutils);
      dire(!rog.length, `O6 1512 ${theme} : aucun outil du tableau rogné en « … »${rog.length ? ' — ' + rog.join(' | ') : ''}`);
      if (enLigneTel != null) dire(Number(r.tous) === enLigneTel, `O5 1512 ${theme} : « Tous les sites » ${r.tous} = « En ligne » du téléphone ${enLigneTel}`);
      if (theme === THEMES[0]) {   // Vestiaire à l'ordinateur, regardé
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=annonces&site=vestiaire`, { waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
        await o.pg.waitForSelector('[data-vc-annonce]', { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(800);
        await capture(o.pg, `vestiaire-1512-${theme}`);
      }
      await fermer(o);
    }
    // ── O6 aux largeurs intermédiaires (revue B : « à 1512 ET à 1280, 1024 ») : la barre du tableau, par site aussi ──
    if (PARTIES.includes('O')) for (const W of [1280, 1024]) {
      const o = await ouvrir(nav, { W, sombre: THEMES[0] === 'sombre', tab: 'annonces' });
      await o.pg.waitForSelector('[data-tt-outils]', { timeout: 30000 }).catch(() => {}); await o.pg.waitForTimeout(800);
      const rog = await o.pg.evaluate(rognesOutils);
      const n = await o.pg.evaluate(() => document.querySelectorAll('[data-tt-outils] > *').length);
      await capture(o.pg, `tous-${W}-${THEMES[0]}`);
      dire(n > 0 && !rog.length, `O6 ${W} ${THEMES[0]} : ${n} outil(s), aucun rogné en « … »${rog.length ? ' — ' + rog.join(' | ') : ''}`);
      for (const s of ['vinted', 'leboncoin', 'ebay']) {
        await o.pg.click(`[data-fsc="annonces"] [data-fsc-site="${s}"]`).catch(() => {}); await o.pg.waitForTimeout(900);
        const r2 = await o.pg.evaluate(rognesOutils);
        dire(!r2.length, `O6 ${W} « ${s} » : aucun outil rogné en « … »${r2.length ? ' — ' + r2.join(' | ') : ''}`);
        await o.pg.click(`[data-fsc="annonces"] [data-fsc-site="${s}"]`).catch(() => {}); await o.pg.waitForTimeout(500);
      }
      await fermer(o);
    }
    // ── A : « à confirmer » jamais en ligne ──
    if (PARTIES.includes('A')) {
      const f = await ouvrir(nav, { W: 390, sombre: true, tab: 'annonces' });
      await f.pg.waitForSelector('[data-eg-liste]', { timeout: 30000 }).catch(() => {});
      const pf = await pilules(f.pg); await fermer(f);
      const v = await ouvrir(nav, { W: 390, sombre: true, tab: 'annonces', vieille: true });
      await v.pg.waitForSelector('[data-eg-liste]', { timeout: 30000 }).catch(() => {});
      const pv = await pilules(v.pg); await capture(v.pg, 'vieille-390-sombre'); await fermer(v);
      const ac = pv.aconf;
      dire(pf.aconf === 0, `A0 la base fraîche n'a aucune « à confirmer » (${pf.aconf})`);
      dire(ac > 0, `A0 la base vieille a des annonces « à confirmer » (${ac})`);
      dire(Number(pv.enligne.attr) === Number(pf.enligne.attr) - ac, `A1 « En ligne » ${pv.enligne.attr} = ${pf.enligne.attr} (fraîche) − ${ac} à confirmer`);
      dire(Number(pv.toutes.attr) === Number(pf.toutes.attr), `A2 « Toutes » inchangé (${pv.toutes.attr} / ${pf.toutes.attr}) : rien n'est retiré`);
      dire(Number(pv.apublier.attr) === Number(pf.apublier.attr), `A3 « Brouillons » inchangé (${pv.apublier.attr} / ${pf.apublier.attr}) : une « à confirmer » n'y passe pas`);
      const of = await ouvrir(nav, { W: 1512, sombre: false, tab: 'annonces' }); const rf = await sitesOrdi(of.pg); await fermer(of);
      const ov = await ouvrir(nav, { W: 1512, sombre: false, tab: 'annonces', vieille: true }); const rv = await sitesOrdi(ov.pg); await capture(ov.pg, 'vieille-1512-clair'); await fermer(ov);
      dire(Number(rv.tous) === Number(rf.tous) - ac, `A4 1512 « Tous les sites » ${rv.tous} = ${rf.tous} (fraîche) − ${ac} à confirmer`);
      dire(Number(rv.rangees) === Number(rv.tous), `A5 1512 rangées du tableau ${rv.rangees} = « Tous les sites » ${rv.tous}`);
    }
    // ── P : une lecture ratée ──
    if (PARTIES.includes('P')) {
      const o = await ouvrir(nav, { W: 1512, sombre: true, tab: 'annonces', panne: 'id=eq\\.lbc_listings|lbc_listings' });
      const r = await sitesOrdi(o.pg);
      const lbc = r.sites.find((x) => x.s === 'leboncoin');
      dire(!!lbc && lbc.pasLu && lbc.n !== '0', `P1 1512 Leboncoin illisible : sa pastille dit « pas lu » (${lbc ? (lbc.pasLu ? 'pas lu' : 'n=' + lbc.n) : 'absente'}), jamais 0`);
      await capture(o.pg, 'panne-lbc-1512'); await fermer(o);
      const t = await ouvrir(nav, { W: 390, sombre: true, tab: 'annonces&site=leboncoin', panne: 'lbc_listings' });
      await t.pg.waitForTimeout(2500);
      const e = await t.pg.evaluate(() => ({ rangees: document.querySelectorAll('[data-lbc-catalog-id]').length, ko: !!document.querySelector('[data-lbc-catalog="pas-su"]'),
        zero: /(^|\s)0 annonce/.test(document.querySelector('.vrm-main') ? document.querySelector('.vrm-main').innerText : '') }));
      dire(e.rangees === 0 && e.ko && !e.zero, `P2 390 Leboncoin illisible : la panne est dite (${e.ko ? 'dite' : 'MUETTE'}), aucune rangée, jamais « 0 annonce »`);
      await capture(t.pg, 'panne-lbc-390'); await fermer(t);
      const vc = await ouvrir(nav, { W: 390, sombre: false, tab: 'annonces&site=vestiaire', panne: 'vc_listings' });
      await vc.pg.waitForTimeout(2500);
      const ev = await vc.pg.evaluate(() => ({ etat: (document.querySelector('[data-vc-annonces]') || { getAttribute: () => null }).getAttribute('data-vc-annonces'), rangees: document.querySelectorAll('[data-vc-annonce]').length }));
      dire(ev.etat === 'pas-su' && ev.rangees === 0, `P3 390 Vestiaire illisible : « pas su » (${ev.etat}), aucune rangée (${ev.rangees})`);
      await capture(vc.pg, 'panne-vc-390'); await fermer(vc);
    }
    // ── V : Vestiaire ──
    // ── S (16 déc., annonces-suite) : un nombre une fois par écran, la ligne d'état des rangées entière, « À faire » rangée de carte,
    //    le texte d'aide de la recherche fini en « … » ──
    if (PARTIES.includes('S')) for (const theme of THEMES) for (const W of [390, 1512]) {
      for (const [vue, tab, attendre] of [['leboncoin', 'annonces&site=leboncoin', '[data-lbc-catalog-id]'], ['ebay', 'annonces&site=ebay', '.vrm-eb-carte'], ['vestiaire', 'annonces&site=vestiaire', '[data-vc-annonce]']]) {
        const o = await ouvrir(nav, { W, sombre: theme === 'sombre', tab });
        await o.pg.waitForSelector(attendre, { timeout: 30000 }).catch(() => {}); await o.pg.waitForTimeout(1500);
        const nom = `${W} ${theme} · ${vue}`;
        const x = await o.pg.evaluate(() => {
          const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
          const lia = document.querySelector('[data-liaison-ouvrir] .n-liae-texte');
          const af = [...document.querySelectorAll('.vrm-pf-afaire')].find(vis);
          let afaire = null;
          if (af) { const cs = getComputedStyle(af), r = af.getBoundingClientRect(), p = af.parentElement.getBoundingClientRect();
            afaire = { fond: cs.backgroundColor, h: Math.round(r.height), part: Math.round(100 * r.width / Math.max(1, p.width)) }; }
          const metas = [...document.querySelectorAll('[data-lbc-catalog-id] .vrm-ui-ligne-sous:not(.vrm-pf-sous-geste)')].filter(vis).slice(0, 12);
          const rognees = metas.filter((m) => m.scrollWidth > m.clientWidth + 1 || [...m.children].some((c) => c.hasAttribute('data-etat') && c.scrollWidth > c.clientWidth + 1)).map((m) => m.textContent.slice(0, 40));
          const champ = [...document.querySelectorAll('.vrm-ui-outils-champ > input')].find(vis);
          let aide = null;
          if (champ) { const c = document.createElement('canvas').getContext('2d'); const cs = getComputedStyle(champ); c.font = cs.font;
            const place = champ.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
            aide = { long: c.measureText(champ.placeholder).width > place, fin: cs.textOverflow }; }
          return { lia: lia ? lia.textContent : null, liaN: lia ? lia.closest('[data-n]').getAttribute('data-n') : null, afaire, nMetas: metas.length, rognees, aide };
        });
        await capture(o.pg, `suite-${vue}-${W}-${theme}`);
        if (x.lia != null) dire(!/\d/.test(x.lia) && Number(x.liaN) > 0, `S1 ${nom} : « ${x.lia} » sans nombre (le nombre ${x.liaN} reste dans data-n, la pilule le dit déjà)`);
        if (x.afaire) dire(!/rgba\(0, 0, 0, 0\)|transparent/.test(x.afaire.fond) && x.afaire.h >= 44 && x.afaire.part >= 90, `S3 ${nom} : « À faire » est une rangée de carte (${JSON.stringify(x.afaire)})`);
        if (vue === 'leboncoin' && W === 390) dire(x.nMetas > 0 && !x.rognees.length, `S2 ${nom} : la ligne d'état de ${x.nMetas} rangées n'est jamais rognée au milieu${x.rognees.length ? ' — ' + x.rognees.join(' | ') : ''}`);
        if (x.aide && x.aide.long) dire(x.aide.fin === 'ellipsis', `S4 ${nom} : le texte d'aide trop long de la recherche finit en « … » (${x.aide.fin})`);
        await fermer(o);
      }
    }
    if (PARTIES.includes('V')) {
      const o = await ouvrir(nav, { W: 390, sombre: true, tab: 'annonces&site=vestiaire' });
      await o.pg.waitForSelector('[data-vc-annonce]', { timeout: 30000 }).catch(() => {});
      await o.pg.waitForTimeout(3000);   // le N° des annonces neuves arrive (numérotation Vestiaire)
      const x = await o.pg.evaluate((J) => {
        const rangs = [...document.querySelectorAll('[data-vc-annonce]')];
        const ids = rangs.map((e) => e.getAttribute('data-vc-annonce'));
        const parEtat = {}; for (const e of rangs) { const k = e.getAttribute('data-vc-annonce-etat'); parEtat[k] = (parEtat[k] || 0) + 1; }
        const j = document.querySelector(`[data-vc-annonce="${J}"]`);
        const prixSans = document.querySelector('[data-vc-annonce="72000998"] [data-vcx-prix]');
        return { n: ids.length, uniques: new Set(ids).size, annonce: Number((document.querySelector('[data-vc-annonces-n]') || { getAttribute: () => -1 }).getAttribute('data-vc-annonces-n')), parEtat,
          jumelleNum: j ? j.getAttribute('data-vc-annonce-num') : null, prixSans: prixSans ? prixSans.textContent.trim() : null,
          maux: rangs.filter((e) => ['attente', 'corriger', 'refusee'].includes(e.getAttribute('data-vc-annonce-etat')) && e.getAttribute('data-vcx-ton') === 'vert').length };
      }, VC_JUMELLE);
      dire(x.n === o.nVc && x.uniques === x.n && x.annonce === x.n, `V1 Vestiaire : ${x.n} rangées = ${o.nVc} annonces lues = data ${x.annonce}, ${x.n - x.uniques} doublon(s)`);
      dire(x.maux === 0, `V2 Vestiaire : en attente, à corriger, refusée jamais au ton « en ligne » (${x.maux})`);
      dire(x.jumelleNum !== '1' && x.jumelleNum != null, `V3 Vestiaire : l'annonce au titre d'un article Vinted N°1 ne porte pas son N° (N° « ${x.jumelleNum} »)`);
      dire(x.prixSans === '—', `V4 Vestiaire : un prix pas lu s'écrit « — » (${x.prixSans})`);
      // la fiche d'une annonce Vestiaire : les gestes de la rangée rangés dans la fiche tiennent dans leur carte (jamais collés au bord)
      await o.pg.click('[data-vc-annonce="72000002"] .vrm-vcx-titre').catch(() => {});
      await o.pg.waitForSelector('[data-fiche-actions-ligne] button', { timeout: 15000 }).catch(() => {});
      await o.pg.waitForTimeout(800);
      const f = await o.pg.evaluate(() => [...document.querySelectorAll('[data-fiche-actions-ligne] button')].map((b) => {
        const c = b.closest('[data-fiche-actions]') || b.parentElement, r = b.getBoundingClientRect(), k = c.getBoundingClientRect(), p = parseFloat(getComputedStyle(c).paddingTop) || 0;
        return { h: Math.round(r.height), dedans: r.top >= k.top + p - 1 && r.bottom <= k.bottom - p + 1 && r.left >= k.left - 1 && r.right <= k.right + 1, haut: Math.round(r.top - k.top) };
      }));
      await capture(o.pg, 'vestiaire-fiche-390-sombre');
      await o.pg.keyboard.press('Escape').catch(() => {});
      dire(f.length > 0 && f.every((x) => x.dedans && x.h >= 44), `V6 fiche Vestiaire : ${f.length} geste(s) de la rangée dans leur carte, 44 px (${JSON.stringify(f)})`);
      await fermer(o);
      // V7 (revue B) l'écran Vestiaire : UNE entrée « publier » (le « + » de la liste), jamais deux ; V8 la phrase de la porte ≤ 8 mots
      for (const W of [390, 1512]) {
        const v = await ouvrir(nav, { W, sombre: true, tab: 'annonces&site=vestiaire' });
        await v.pg.waitForSelector('[data-vc-annonce]', { timeout: 30000 }).catch(() => {}); await v.pg.waitForTimeout(1500);
        const e = await v.pg.evaluate(() => {
          const vis = (x) => { const r = x.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(x).visibility !== 'hidden'; };
          const entrees = [...document.querySelectorAll('[data-v2-principal="publier"], [data-pa-entree] button')].filter(vis).map((x) => { const p = x.closest('[data-pa-entree]'); return p ? p.getAttribute('data-pa-entree') : 'titre'; });
          const rs = [...document.querySelectorAll('[data-vc-raison]')].map((x) => { const c = x.cloneNode(true); c.querySelectorAll('button, [role="dialog"], [data-pourquoi]').forEach((y) => y.remove()); return c.textContent.trim(); });
          return { entrees, raisons: rs };
        });
        await capture(v.pg, `vestiaire-entree-${W}-sombre`);
        dire(e.entrees.length === 1, `V7 Vestiaire ${W} : une seule entrée « publier » (${e.entrees.join(', ') || 'aucune'})`);
        const longues = e.raisons.filter((t) => t.split(/\s+/).filter(Boolean).length > 8);
        dire(!longues.length, `V8 Vestiaire ${W} : la phrase de la porte de l'extension tient en 8 mots (${e.raisons.length ? e.raisons.join(' | ') : 'pas affichée'})`);
        await fermer(v);
      }
      const d = await ouvrir(nav, { W: 1512, sombre: true, tab: 'annonces' });
      const r = await sitesOrdi(d.pg);
      const vcN = (r.sites.find((s) => s.s === 'vestiaire') || {}).n;
      dire(Number(vcN) === (x.parEtat['en-ligne'] || 0), `V5 Vestiaire : la pastille de l'ordinateur ${vcN} = les rangées « en ligne » de l'écran Vestiaire ${x.parEtat['en-ligne'] || 0} (${JSON.stringify(x.parEtat)})`);
      await fermer(d);
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${defauts.length ? '❌' : '✅'} annonces-vc-parfait : ${juges} contrôles, ${defauts.length} défaut(s)`);
  process.exit(defauts.length || !juges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
