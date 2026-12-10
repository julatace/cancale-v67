// ════════════════════════════════════════════════════════════════════════════
//  BANC — VENTES : LE SEGMENT « ANNULÉES » ET LA BARRE PLATEFORMES · COMPTES (5 déc.)
//  Julien : « sur les litiges / en retour […] je veux que les commandes annulées soient mises ici, qu'on puisse
//  sélectionner Commande annulée. On voit En route, Toutes, mais pas Annulées. On ne voit pas tout. Et pareil, on ne voit
//  pas en fonction du compte ou de la plateforme. » — puis : « On ne peut sélectionner par plate-forme nulle part. »
//
//  Sur l'app RENDUE (le vrai `dist/`, base INVENTÉE : Vinted sur plusieurs comptes + Leboncoin + eBay + Vestiaire,
//  2 commandes ANNULÉES — une Vinted, une Leboncoin ; garde réseau : rien ne sort), au téléphone (390 tactile) et à
//  l'ordinateur (1512), en sombre :
//    A1 le segmenté de Ventes a « Annulées » à côté de « Toutes », avec son nombre (2) ;
//    A2 « Annulées » montre SEULEMENT les commandes annulées (chaque rangée a son motif), et toutes ;
//    A3 « Toutes » montre tout : les annulées comprises, marquées ;
//    A4 « À régler » / « Retours et litiges » a l'entrée « Commandes annulées · 2 », qui ouvre le segment « Annulées » ;
//    B1 la barre Plateformes · Comptes est VISIBLE et se TOUCHE sur les quatre segments (cible ≥ 44 au doigt) ;
//    B2 choix multiples : deux plateformes cochées ⇒ la liste ne montre qu'elles, et les nombres du segmenté suivent ;
//    B3 un compte coché ⇒ la liste ne montre que lui (identité du compte, jamais le nom) ;
//    B4 le garde-fou : un filtre qui cache des colis à envoyer le DIT sous la liste (« N autres… · Tout voir »), et
//       « Tout voir » rend tout ;
//    B5 à l'ordinateur, « Tous les comptes » de la tête du tableau est un BOUTON qui ouvre le filtre Comptes ;
//    B6 rien ne déborde, aucune erreur de page.
//  Captures : SORTIE (défaut /tmp/banc-ventes-annulees-filtres) `<fen>-<étape>.png`. `FENETRES=390,1512` ; `BANC_DIST=…`
//  juge un autre build. Preuve « rouge avant » : lancé sur un build d'origin/main, A1 et B1 rougissent (pas de segment
//  « Annulées », aucune barre). Mutation : `filtrerSites` rendue sans effet (src/filtrePlateforme.js) ⇒ B2 rougit.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { baseSite } = require('./minimaliste.cjs');
const FSC = require('./_fsc.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-ventes-annulees-filtres');
fs.mkdirSync(SORTIE, { recursive: true });
const FENETRES = liste('FENETRES', '390,1512');
const ATTENTE = Number(process.env.ATTENTE || 2200);
const J = 86400000;

function ajouterSite(b, site) {
  const x = baseSite(site);
  const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
  b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  return b;
}
// La base : celle du filtre par plateforme (filtre-plateformes.cjs), plus DEUX commandes annulées inventées, chacune par la
// forme lue de SON site : une vente Vinted (« Commande annulée ») et une vente Leboncoin (`stepStatus: 'cancelled'`).
function base() {
  const b = ['leboncoin', 'ebay', 'vestiaire'].reduce((x, s) => ajouterSite(x, s), E.baseFiches());
  const iso = (j) => new Date(Date.now() - j * J).toISOString();
  const uid = b.accounts[0].vinted_user_id;
  const sold = b.rows.find((r) => r.id === `harvest_${uid}_orders_sold`);
  sold.data.payload.my_orders.push({ transaction_id: 64000000991, title: 'Basket banc annulée Vinted', price: { amount: '70.0', currency_code: 'EUR' }, status: 'Commande annulée', date: iso(2), item_id: 7699990991, transaction_user_status: 'completed' });
  sold.data.nItems = sold.data.payload.my_orders.length;
  const lbc = b.rows.find((r) => r.id === 'lbc_ventes');
  // (5 déc., D1) Une vente Leboncoin À ENVOYER sans N° (son annonce n'est reliée à aucune fiche) : elle ne dit jamais « Attente Vinted ».
  lbc.data.ventes.LZ = { txId: 'LZ', itemId: '3299999999', isSeller: true, price: 5000, stepStatus: 'to_ship', dateVente: iso(1), title: 'Basket banc Leboncoin sans numéro' };
  lbc.data.ventes.LX = { txId: 'LX', itemId: '3200000099', isSeller: true, price: 6500, stepStatus: 'cancelled', dateVente: iso(3), title: 'Basket banc annulée Leboncoin' };
  return b;
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 700))); return ok; };

// La rangée : « Toutes », au moins deux sites (des BOUTONS avec leur logo), « Comptes » ; tout en haut (au-dessus du segmenté), sur une ligne.
const barreOk = (b) => !!b && b.boutons.some((x) => x.q === 'toutes') && b.boutons.filter((x) => x.q !== 'toutes' && x.q !== 'comptes').length >= 2
  && b.boutons.filter((x) => x.q !== 'toutes' && x.q !== 'comptes').every((x) => x.logo && x.tag === 'BUTTON') && b.boutons.some((x) => x.q === 'comptes') && b.enHaut && b.uneLigne;
const vis = (pg, sel) => pg.locator(sel).filter({ visible: true }).first();
async function toucher(pg, tel, sel) {
  const l = vis(pg, sel);
  if (!(await l.count())) return false;
  await (tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })).catch(() => {});
  await pg.waitForTimeout(700);
  return true;
}
async function segment(o, tel, cle) {
  for (let i = 0; i < 4; i++) {
    // (10 déc. après-midi, quatre cases) « Toutes » n'est plus une pilule : la feuille « ⋯ » de Ventes l'ouvre.
    if (cle === 'toutes') {
      const deja = await o.pg.evaluate(() => (document.querySelector('[data-colis-onglet]') || { getAttribute: () => '' }).getAttribute('data-colis-onglet') === 'toutes');
      if (!deja) {
        if (tel) { await o.pg.evaluate(() => { try { window.dispatchEvent(new CustomEvent('vrm:v4-plus', { detail: { tab: 'ventes' }, cancelable: true })); } catch (_) {} }); }
        else await toucher(o.pg, tel, '[data-vn-plus]');
        await o.pg.waitForTimeout(700);
        await toucher(o.pg, tel, '[data-vn-v4-toutes], [data-vn-toutes-ouvrir]');
      }
    } else await toucher(o.pg, tel, `[data-colis-onglet-choix="${cle}"]`);
    const ok = await o.pg.waitForFunction((c) => [...document.querySelectorAll('[data-colis-onglet]')].some((x) => x.getAttribute('data-colis-onglet') === c), cle, { timeout: 3000 }).then(() => true).catch(() => false);
    if (ok) break;
  }
  await o.pg.waitForTimeout(ATTENTE / 2);
}
// L'état de l'écran : le segmenté (ses nombres), la barre montrée, la liste montrée.
const etat = (o) => o.pg.evaluate(() => {
  const v = (e) => e && e.getClientRects().length && !e.closest('[hidden], [inert]');
  const seg = {}; for (const b of document.querySelectorAll('[data-colis-onglet-choix]')) if (v(b)) seg[b.getAttribute('data-colis-onglet-choix')] = b.getAttribute('data-colis-onglet-n');
  // (10 déc. après-midi) « Toutes » = la somme des quatre cases (plus une pilule) : le nombre que l'écran publie.
  if (seg.toutes == null && window.__vrmVq && window.__vrmVq.toutes != null) seg.toutes = String(window.__vrmVq.toutes);
  // « À envoyer » à l'ordinateur : le choix sous « En cours » (la case « En cours » compte à envoyer + en route + autres).
  { const sous = [...document.querySelectorAll('[data-vq-sous="envoyer"]')].find(v); if (sous) seg.envoyer = sous.getAttribute('data-vq-sous-n'); }
  const barre = [...document.querySelectorAll('[data-fsc="ventes"]')].find(v);
  const bs = barre ? [...barre.querySelectorAll('[data-fsc-ouvrir], [data-fsc-choix="toutes"], button[data-fsc-site]')].map((b) => ({ q: b.getAttribute('data-fsc-ouvrir') || b.getAttribute('data-fsc-site') || 'toutes', h: Math.round(b.getBoundingClientRect().height), tag: b.tagName, logo: !!b.querySelector('.n-logo-site') })) : [];
  const segEl = [...document.querySelectorAll('[data-colis-onglet-choix]')].find(v);
  const site = (e) => { const l = e.querySelector('.n-logo-site[data-site]'); return e.getAttribute('data-vt-site') || e.getAttribute('data-toutes-vente') || (l ? l.getAttribute('data-site') : ''); };
  const sel = '[data-tt-ligne], [data-vn-rang], [data-vn-route], [data-toutes-vente]';
  const L = [...document.querySelectorAll(sel)].filter(v).filter((e) => !e.parentElement.closest(sel));
  const ann = document.querySelector('[data-toutes-annulees]');
  return { onglet: (document.querySelector('[data-colis-onglet]') || {}).getAttribute ? document.querySelector('[data-colis-onglet]').getAttribute('data-colis-onglet') : '',
    liste: (([...document.querySelectorAll('[data-ventes-liste]')].find(v) || { getAttribute: () => '' }).getAttribute('data-ventes-liste')),
    seg, barre: barre ? { sites: barre.getAttribute('data-fsc-sites'), comptes: barre.getAttribute('data-fsc-comptes'), boutons: bs,
      // (5 déc., Julien : « en haut de la page à chaque fois ») la rangée est AU-DESSUS du segmenté, sur UNE ligne
      enHaut: !!segEl && barre.getBoundingClientRect().bottom <= segEl.getBoundingClientRect().top + 1,
      uneLigne: (() => { const t = [...barre.querySelectorAll('[data-fsc-ouvrir], [data-fsc-choix="toutes"], button[data-fsc-site]')].map((b) => Math.round(b.getBoundingClientRect().top)); return t.length > 0 && Math.max(...t) - Math.min(...t) <= 2; })() } : null,
    lignes: L.map((e) => ({ site: site(e), motif: e.getAttribute('data-annul-motif') || (e.querySelector('[data-annul-motif]') ? e.querySelector('[data-annul-motif]').getAttribute('data-annul-motif') : ''), statut: e.getAttribute('data-vt-statut') || '', compte: e.getAttribute('data-toutes-compte') || '', titre: (e.textContent || '').slice(0, 60) })),
    annulGroupe: ann ? Number(ann.getAttribute('data-toutes-annulees')) : null,
    caches: (() => { const c = [...document.querySelectorAll('[data-fsc-caches]')].find(v); return c ? Number(c.getAttribute('data-fsc-caches')) : null; })(),
    nTableau: (() => { const t = [...document.querySelectorAll('[data-tt-nombre]')].find(v); return t ? Number(t.getAttribute('data-tt-nombre')) : null; })(),
    debord: document.documentElement.scrollWidth > innerWidth + 1 };
});
// Ouvre la feuille « sites » ou « comptes » de la barre montrée, lit ses entrées ; `faire(entrees)` coche, puis on ferme.
async function feuille(o, tel, quoi, faire = null) {
  if (!(await toucher(o.pg, tel, `[data-fsc="ventes"] [data-fsc-ouvrir="${quoi}"]`))) return null;
  await o.pg.waitForTimeout(500);
  const lire = () => o.pg.evaluate((q) => {
    const f = [...document.querySelectorAll(`[data-fsc-feuille="${q}"]`)].find((e) => e.getClientRects().length);
    if (!f) return null;
    return [...f.querySelectorAll('[data-fsc-site], [data-fsc-compte], [data-fsc-choix]')].map((e) => ({ site: e.getAttribute('data-fsc-site'), compte: e.getAttribute('data-fsc-compte'), choix: e.getAttribute('data-fsc-choix'),
      n: e.getAttribute('data-fsc-n'), pasLu: e.getAttribute('data-fsc-paslu') === '1', presse: e.getAttribute('aria-pressed') === 'true', logo: !!e.querySelector('.n-logo-site'), h: Math.round(e.getBoundingClientRect().height) }));
  }, quoi);
  const avant = await lire();
  if (faire && avant) await faire(avant);
  const apres = await lire();
  await o.pg.keyboard.press('Escape').catch(() => {});
  await o.pg.waitForTimeout(600);
  // Une feuille encore ouverte (Échap pris ailleurs) : son bouton de fermeture.
  if (await o.pg.evaluate((q) => [...document.querySelectorAll(`[data-fsc-feuille="${q}"]`)].some((e) => e.getClientRects().length), quoi)) { await toucher(o.pg, tel, '.n-feuille [data-n-fermer], .n-feuille-fermer, [aria-label="Fermer"]'); }
  return { avant, apres };
}
const cocher = (o, tel, attr, cle) => toucher(o.pg, tel, `[data-fsc-feuille] [${attr}="${cle}"]`);
// Rendre tout : la puce « Toutes » de la rangée, puis « Tous les comptes » de la feuille Comptes (si un compte est coché).
async function toutVoir(o, tel) {
  await FSC.choisirSite(o.pg, tel, 'ventes', 'toutes');
  const l = await FSC.lire(o.pg, 'ventes');
  if (l && l.comptes) await FSC.choisirCompte(o.pg, tel, 'ventes', '');
  await o.pg.waitForTimeout(500);
}
const capture = (o, fen, quoi) => o.pg.screenshot({ path: path.join(SORTIE, `${fen}-${quoi}.png`) }).catch(() => {});

async function principal() {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const fen of FENETRES) {
      const tel = Number(fen) < 600;
      const ou = String(fen);
      const o = await P.ouvrir(nav, { W: Number(fen), sombre: true, b: base(), url: '/?tab=journee', api: B.apiVolume });
      await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_filtre_plateformes'); } catch (_) {} });
      try {
        await o.pg.goto(`http://localhost:${P.PORT}/?tab=ventes`, { waitUntil: 'domcontentloaded' });
        await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE * 2);
        // Le nombre d'annulées de la base (les 2 inventées + les remboursées de la base de volume), lu sur « Toutes » : la
        // marque d'annulation y existait AVANT ce lot (`annulParCle`, 22 nov.) — le banc juge le segment contre elle.
        await segment(o, tel, 'toutes');
        let e = await etat(o);
        await capture(o, fen, '0-toutes');
        // Téléphone : le groupe replié « Annulées · N » ; ordinateur : le compteur « Annulées » du filtre Statut du tableau.
        let N = e.annulGroupe;
        if (!tel) {
          await toucher(o.pg, tel, '[data-ventes-tableau] [data-tt-ouvre="statut"], [data-tt-ouvre="statut"]');
          N = await o.pg.evaluate(() => { const c = [...document.querySelectorAll('[data-tt-statut="annulee"]')].find((x) => x.getClientRects().length); const n = c && c.querySelector('.n-tt-case-n'); return n ? Number(n.textContent.trim()) : null; });
          await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(400);
        }
        dit(N >= 2, `A3 ${ou} : « Toutes » montre les annulées, marquées (${N})`, { N, lignes: e.lignes.length });
        dit(e.lignes.some((l) => /annulée Vinted/.test(l.titre)) || tel, `A3 ${ou} : l'annulée Vinted inventée est dans « Toutes »`);
        if (!tel) dit(e.nTableau === Number(e.seg.toutes), `A3 ${ou} : « Toutes » du segmenté = N du tableau (${e.seg.toutes})`, { seg: e.seg.toutes, n: e.nTableau });
        dit(barreOk(e.barre), `B1 ${ou} · Toutes : la barre est là`, e.barre);
        // ── A1 ──
        dit('annulees' in e.seg, `A1 ${ou} : le segmenté a « Annulées »`, e.seg);
        dit(e.seg.annulees === String(N), `A1 ${ou} : « Annulées » compte ${N} commandes`, e.seg);
        // ── A2 : Annulées ──
        await segment(o, tel, 'annulees');
        e = await etat(o);
        await capture(o, fen, '1-annulees');
        dit(e.liste === 'annulees', `A2 ${ou} : la liste « Annulées » est montrée`, e.liste);
        dit(e.lignes.length === N && e.lignes.every((l) => l.motif), `A2 ${ou} : seulement les ${N} commandes annulées, chacune avec son motif`, e.lignes.slice(0, 4));
        dit(e.lignes.some((l) => /annulée Vinted/.test(l.titre)) && e.lignes.some((l) => /annulée Leboncoin/.test(l.titre)), `A2 ${ou} : l'annulée Vinted ET l'annulée Leboncoin y sont`, e.lignes.map((l) => l.titre).slice(0, 4));
        dit(barreOk(e.barre), `B1 ${ou} · Annulées : la barre est là`, e.barre);
        const pa = await FSC.puces(o.pg, 'ventes'); await FSC.cocherSite(o.pg, tel, 'ventes', 'leboncoin'); await o.pg.waitForTimeout(700);
        e = await etat(o);
        await capture(o, fen, '2-annulees-leboncoin');
        const nLbcA = pa ? Number((pa.find((x) => x.cle === 'leboncoin') || {}).n) : -1;
        dit(nLbcA === 1 && e.lignes.length === 1 && e.lignes[0].site === 'leboncoin' && e.seg.annulees === '1', `B2 ${ou} · Annulées : Leboncoin seul ⇒ 1 ligne, « Annulées 1 »`, { nLbcA, lignes: e.lignes.map((l) => l.site), seg: e.seg });
        await toutVoir(o, tel);
        // ── À envoyer ──
        await segment(o, tel, 'envoyer');
        e = await etat(o);
        await capture(o, fen, '3-a-envoyer');
        dit(barreOk(e.barre), `B1 ${ou} · À envoyer : la rangée Plateformes · Comptes est là — Toutes, les logos des sites, Comptes`, e.barre);
        if (tel && e.barre) dit(e.barre.boutons.every((b) => b.h >= 44), `B1 ${ou} : cibles ≥ 44 au doigt`, e.barre.boutons);
        // B7 : la rangée juste sous le titre, AVANT la recherche ; « Comptes » visible sans défiler ; eBay porte son nom et un logo lisible.
        const b7 = await o.pg.evaluate(() => {
          const v = (x) => x && x.getClientRects().length;
          const r = [...document.querySelectorAll('[data-fsc="ventes"]')].find(v);
          const rech = [...document.querySelectorAll('.n-page-recherche, [data-vn-champ], .n-tt-recherche, input[type="search"]')].find(v);
          const c = r && r.querySelector('[data-fsc-ouvrir="comptes"]'); const cr = c && c.getBoundingClientRect();
          const eb = r && r.querySelector('button[data-fsc-site="ebay"]'); const lg = eb && eb.querySelector('.n-logo-site');
          return { avantRecherche: !!r && (!rech || r.getBoundingClientRect().bottom <= rech.getBoundingClientRect().top + 1),
            comptesVu: !!cr && cr.left >= 0 && cr.right <= innerWidth + 1, ebayNom: eb ? /eBay/.test(eb.textContent) : null, ebayLogoL: lg ? (() => { const cs = getComputedStyle(lg); const m = String(cs.webkitMaskSize || cs.maskSize || ''); const w = parseFloat(m); const r = lg.getBoundingClientRect();
            // le DESSIN du logo-mot : la taille du masque (« contain » = la plus petite des deux côtés de la boîte), bornée par la boîte
            return Math.round(Number.isFinite(w) ? Math.min(w, r.width) : Math.min(r.width, r.height)); })() : null };
        });
        dit(b7.avantRecherche, `B7 ${ou} : la rangée est sous le titre, avant la recherche`, b7);
        dit(b7.comptesVu, `B7 ${ou} : « Comptes » se voit sans faire défiler la rangée`, b7);
        dit(b7.ebayNom === true && b7.ebayLogoL >= 30, `B7 ${ou} : la puce eBay dit « eBay », logo lisible (${b7.ebayLogoL} px)`, b7);
        // B9 (D1) Une vente d'un AUTRE site sans N° ne dit jamais « Attente Vinted » : « Sans N° » (au téléphone, la liste montrée
        // en entier ; à l'ordinateur, la colonne N°).
        if (tel) { for (let i = 0; i < 12; i++) { const fin = await o.pg.evaluate(() => { const a = scrollY; window.scrollBy(0, 3000); document.querySelectorAll('.n-page, .vrm-main, main').forEach((x) => { x.scrollTop += 3000; }); return scrollY === a; }); await o.pg.waitForTimeout(250); if (fin && i > 3) break; } }
        const b9 = await o.pg.evaluate(() => {
          const v = (x) => x && x.getClientRects().length;
          const rangs = [...document.querySelectorAll('[data-vn-rang], [data-tt-ligne]')].filter(v);
          const siteDe = (x) => x.getAttribute('data-vt-site') || ((x.querySelector('.n-logo-site[data-site]') || { getAttribute: () => '' }).getAttribute('data-site'));
          const autres = rangs.filter((x) => siteDe(x) && siteDe(x) !== 'vinted');
          return { autres: autres.length, fauxVinted: autres.filter((x) => x.querySelector('[data-vl-attente-vinted]')).length, sansNum: autres.filter((x) => x.querySelector('[data-vl-sans-num]')).length,
            lz: rangs.filter((x) => /sans numéro/.test(x.textContent || '')).map((x) => ({ site: siteDe(x), vinted: !!x.querySelector('[data-vl-attente-vinted]'), sans: !!x.querySelector('[data-vl-sans-num]') })) };
        });
        dit(b9.lz.length > 0 && b9.lz.every((x) => x.site === 'leboncoin' && !x.vinted && x.sans), `B9 ${ou} : la vente Leboncoin sans N° dit « Sans N° », jamais « Attente Vinted »`, b9);
        dit(b9.autres > 0 && b9.fauxVinted === 0, `B9 ${ou} : aucune vente d'un autre site ne dit « Attente Vinted » (${b9.autres} rangées)`, b9);
        await o.pg.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('.n-page, .vrm-main, main').forEach((x) => { x.scrollTop = 0; }); });
        const nEnv0 = Number(e.seg.envoyer);
        // ── B2 : deux plateformes cochées ──
        const p1 = await FSC.puces(o.pg, 'ventes');
        await FSC.cocherSite(o.pg, tel, 'ventes', 'vinted'); await FSC.cocherSite(o.pg, tel, 'ventes', 'leboncoin'); await o.pg.waitForTimeout(700);
        const fs1 = p1 ? { avant: p1.map((x) => ({ ...x, site: x.cle === 'toutes' ? null : x.cle, choix: x.cle === 'toutes' ? 'toutes' : null })) } : null;
        dit(!!fs1 && fs1.avant.some((x) => x.choix === 'toutes' && Number(x.n) === nEnv0) && fs1.avant.filter((x) => x.site).length >= 2 && fs1.avant.filter((x) => x.site).every((x) => x.logo && x.h >= 44 && (x.pasLu ? x.n == null : Number(x.n) > 0)),
          `B1 ${ou} : la rangée — « Toutes » (${nEnv0}), puis chaque site avec son logo et son nombre (« — pas lu » jamais 0)`, fs1 && fs1.avant);
        e = await etat(o);
        await capture(o, fen, '4-deux-plateformes');
        const nAttendu = fs1 ? fs1.avant.filter((x) => x.site === 'vinted' || x.site === 'leboncoin').reduce((a, x) => a + Number(x.n || 0), 0) : -1;
        dit(e.barre && e.barre.sites === 'vinted,leboncoin', `B2 ${ou} : Vinted ET Leboncoin cochés ensemble (la barre les dit)`, e.barre);
        dit(e.lignes.length > 0 && e.lignes.every((l) => l.site === 'vinted' || l.site === 'leboncoin'), `B2 ${ou} : la liste ne montre que Vinted et Leboncoin (${e.lignes.length})`, e.lignes.map((l) => l.site));
        dit(e.seg.envoyer === String(nAttendu) && nAttendu < nEnv0 && (tel || e.lignes.length === nAttendu), `B2 ${ou} : « À envoyer » du segmenté (et la liste) = ${nAttendu} (sur ${nEnv0})`, { n: e.lignes.length, seg: e.seg.envoyer });
        // ── B4 : le garde-fou ──
        dit(e.caches === nEnv0 - nAttendu, `B4 ${ou} : « ${nEnv0 - nAttendu} autres colis à envoyer cachés par le filtre » sous la liste`, { caches: e.caches, attendu: nEnv0 - nAttendu });
        if (e.caches) { await o.pg.evaluate(() => { const c = [...document.querySelectorAll('[data-fsc-caches]')].find((x) => x.getClientRects().length); if (c) c.scrollIntoView({ block: 'center' }); }); await capture(o, fen, '5-garde-fou'); }
        await toucher(o.pg, tel, '[data-fsc-caches-tout]');
        e = await etat(o);
        dit(e.seg.envoyer === String(nEnv0) && e.caches == null && e.barre && !e.barre.sites, `B4 ${ou} : « Tout voir » rend toute la liste (${e.seg.envoyer} = ${nEnv0})`, { seg: e.seg.envoyer, caches: e.caches, barre: e.barre });
        // ── B3 : un compte ──
        let choisi = null;
        await feuille(o, tel, 'comptes', async (av) => { choisi = av.find((x) => x.compte && x.compte.startsWith('vinted:')); if (choisi) await cocher(o, tel, 'data-fsc-compte', choisi.compte); });
        e = await etat(o);
        await capture(o, fen, '6-un-compte');
        dit(!!choisi && /^vinted:\d+$/.test(choisi.compte), `B3 ${ou} : un compte se coche par SON identité (${choisi && choisi.compte})`, choisi);
        dit(!!choisi && e.barre && e.barre.comptes === choisi.compte && e.seg.envoyer === String(choisi.n) && e.lignes.every((l) => l.site === 'vinted'), `B3 ${ou} : ses ${choisi && choisi.n} colis seulement, le segmenté suit`, { seg: e.seg.envoyer, barre: e.barre });
        // Le même compte suit sous « Toutes » (la liste de VentesToutes, la MÊME identité de compte).
        const nToutes1 = Number(e.seg.toutes);
        dit(Number.isFinite(nToutes1) && nToutes1 > 0 && e.seg.toutes !== null, `B3 ${ou} : « Toutes » du segmenté suit le compte (${e.seg.toutes})`, e.seg);
        if (!tel) {
          // B5 : UN seul contrôle des comptes — « Comptes » de la rangée du haut ; plus d'étiquette « Tous les comptes » au tableau.
          const b5 = await o.pg.evaluate(() => ({ tete: [...document.querySelectorAll('[data-tt-compte]')].filter((x) => x.getClientRects().length).length,
            rangee: [...document.querySelectorAll('[data-fsc="ventes"] [data-fsc-ouvrir="comptes"]')].filter((x) => x.getClientRects().length).length }));
          dit(b5.tete === 0 && b5.rangee === 1, `B5 ${ou} : un seul contrôle des comptes (celui de la rangée du haut)`, b5);
          await toucher(o.pg, tel, '[data-fsc="ventes"] [data-fsc-ouvrir="comptes"]');
          const ouverte = await o.pg.evaluate(() => [...document.querySelectorAll('[data-fsc-feuille="comptes"]')].some((x) => x.getClientRects().length));
          dit(ouverte, `B5 ${ou} : « Comptes » ouvre la feuille des comptes`);
          await capture(o, fen, '7-feuille-comptes');
          await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(500);
        }
        await segment(o, tel, 'toutes');
        e = await etat(o);
        dit(e.lignes.length > 0 && new Set(e.lignes.map((l) => l.compte)).size === 1 && !!e.lignes[0].compte && Number(e.seg.toutes) === nToutes1, `B3 ${ou} : sous « Toutes », le même compte (${e.seg.toutes})`, e.seg);
        await toutVoir(o, tel);
        e = await etat(o);
        dit(Number(e.seg.toutes) > nToutes1, `B3 ${ou} : « Tout voir » rend toutes les ventes (${e.seg.toutes} > ${nToutes1})`, e.seg);
        // ── B1 : En route ──
        await segment(o, tel, 'envoyes');
        e = await etat(o);
        dit(barreOk(e.barre), `B1 ${ou} · En route : la barre est là`, e.barre);
        // ── A4 : (10 déc. après-midi, quatre cases) « Annulées · N » est une CASE en haut de Ventes (plus une entrée dans « À régler ») ──
        await segment(o, tel, 'envoyer');
        const a4 = await o.pg.evaluate(() => { const x = [...document.querySelectorAll('[data-vq-case="annulees"]')].find((e) => e.getClientRects().length); return x ? x.getAttribute('data-colis-onglet-n') : null; });
        await capture(o, fen, '8-entree-annulees');
        dit(a4 === String(N), `A4 ${ou} : la case « Annulées · ${N} » en haut de Ventes`, a4);
        await toucher(o.pg, tel, '[data-vq-case="annulees"]');
        await o.pg.waitForTimeout(ATTENTE / 2);
        e = await etat(o);
        dit(e.onglet === 'annulees' && e.lignes.length === N, `A4 ${ou} : le toucher ouvre le segment « Annulées »`, { onglet: e.onglet, n: e.lignes.length });
        dit(!e.debord, `B6 ${ou} : rien ne déborde`);
        // B8 (téléphone, texte « très grand ») : défilé, la rangée et le segmenté restent collés en haut SANS se chevaucher.
        if (tel) {
          await o.pg.evaluate(() => { try { localStorage.setItem('vrm_taille_texte', 'tresGrand'); } catch (_) {} });
          await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg); await o.pg.waitForTimeout(ATTENTE * 2);
          await segment(o, tel, 'envoyer');
          await o.pg.evaluate(() => { window.scrollBy(0, 1500); document.querySelectorAll('.n-page, .vrm-main, main').forEach((x) => { x.scrollTop += 1500; }); });
          await o.pg.waitForTimeout(600);
          const b8 = await o.pg.evaluate(() => { const v = (x) => x && x.getClientRects().length; const r = [...document.querySelectorAll('[data-fsc-haut]')].find(v); const g = [...document.querySelectorAll('[data-vn-colle]')].find(v);
            if (!r || !g) return null; const a = r.getBoundingClientRect(), b = g.getBoundingClientRect(); return { barreBas: Math.round(a.bottom), segHaut: Math.round(b.top), barreHaut: Math.round(a.top) }; });
          await capture(o, fen, '9-tres-grand-defile');
          dit(!!b8 && b8.segHaut >= b8.barreBas - 1 && b8.barreHaut >= 0, `B8 ${ou} : texte très grand, défilé : le segmenté est sous la rangée, sans chevauchement`, b8);
          await o.pg.evaluate(() => { try { localStorage.removeItem('vrm_taille_texte'); } catch (_) {} });
        }
      } catch (err) { rouges++; console.log(`  ❌ ${ou} : ${String(err.message || err).slice(0, 300)}`); }
      dit(!o.erreurs.length, `B6 ${ou} : aucune erreur de page`, o.erreurs.slice(0, 3));
      await o.ctx.close();
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} ventes-annulees-filtres : ${verts} vert(s), ${rouges} rouge(s) — captures : ${SORTIE}`);
  if (rouges) process.exitCode = 1;
}
if (require.main === module) principal();
