// ═══════════════════════════════════════════════════════════
//  BANC — LE DOSSIER « EN ATTENTE DE PUBLICATION » (29 nov., lot en-attente)
//  Construit outils/en-attente/ (esbuild, hors paquet de prod) : src/enAttente/EnAttente.jsx nourri par les VRAIES
//  règles (src/enAttente.js) sur une base INVENTÉE (6 articles en attente, une annonce et une vente « à confirmer »).
//  Mesures (data-* et nombres) — 390 × 844 tactile et 1512 × 900, clair et sombre :
//   R. la rangée du dossier dit le bon compte (5 en attente, 2 à confirmer) ;
//   C. « À confirmer » : chaque candidate montrée (3), AUCUNE pré-choisie (rien n'est écrit avant SON toucher) ;
//      son toucher « C'est le N°214 » écrit SA réponse (oui, fiche e0banc) ; « Aucune » écrit non ;
//   P. un seul bouton plein par feuille ; aucune plaque rouge (aucun doublon ici) ;
//   A. l'article : N° en grand, « J'ai posté » ⇒ posteAt posé, le lien collé ⇒ `lien.itemId` = l'identifiant ;
//   T. cibles ≥ 44 au doigt (390) ; D. aucun débordement horizontal.
//  `--prouve` : deux mutations (la proposition ignorée par le dossier ; un 2ᵉ plein) ⇒ le banc DOIT rougir.
//  Captures : SHOTS (défaut : dossier temporaire) — regardées ; copies dans docs/design/avant-apres/en-attente-*.png.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));   // les adresses de public/ (/brands/*) restent externes, la même règle pour tous les bancs
const PORT = Number(process.env.BANC_PORT) || 8947;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-en-attente');
const DOSSIER = path.join(os.tmpdir(), 'banc-en-attente-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

// (1er janv. 2027) 27 et 30 déc. (Julien) : Leboncoin et Vestiaire ne sont plus proposés ni montrés (src/plateformesVisibles.js). Leur code
// reste pour leur réouverture : les passes complètes la jouent (_sites-rouverts.cjs) ; `jour` : la règle LIVRÉE, jugée à part (passeJour).
function construire(mutation, jour = false) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    // (29 nov., en-attente-2) Le brouillon eBay passe par les dépendances du banc (`preparerBrouillonEbay`) : l'écran eBay n'est pas chargé.
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    if (!mutation) return;
    b.onLoad({ filter: /src[\\/]enAttente(\.js|[\\/]EnAttente\.jsx)$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation === 'proposition') s = s.replace("if (aConfirmer.has(String(f.id))) return 'a-confirmer';", '');
      if (mutation === 'saisie-ignoree') s = s.replace('<BlocAvantPublier fiche={fv}', '<BlocAvantPublier fiche={f}');   // (30 nov.) le prix tapé à la création oublié
      if (mutation === 'deux-pleins') s = s.replace("{conf.length ? <Groupe titre={tr('ea.g.aConfirmer')}", "<Bouton variante=\"plein\">x</Bouton>{conf.length ? <Groupe titre={tr('ea.g.aConfirmer')}");
      return { contents: s, loader: 'jsx' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [...(jour ? [] : [require('./_sites-rouverts.cjs').sitesRouverts()]), muter] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/rest/v1/app_data') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }   // vignettes : rien (la page les dit absentes)
  // Les logos des sites (public/brands, posés en masque par src/natif/logo-site.css) : la vraie forme, comme en prod.
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// Fermer la feuille du dessus (sa croix), comme son doigt.
const fermerHaut = (page) => page.evaluate(() => { const c = [...document.querySelectorAll('.n-feuille-croix')].filter((x) => x.getBoundingClientRect().height > 0).pop(); if (c) c.click(); }).then(() => page.waitForTimeout(450));
const MESURE = () => {
  const r = { debord: document.scrollingElement.scrollWidth - innerWidth, cibles: [] };
  const feuille = [...document.querySelectorAll('[data-ea-feuille],[data-ea-article],[data-ea-creer]')].filter((e) => e.getBoundingClientRect().height > 0).pop() || document.body;
  const dlg = feuille.closest('[role="dialog"]') || feuille;
  r.pleins = dlg.querySelectorAll('[data-n-variante="plein"]').length;
  r.rouges = document.querySelectorAll('.n-plaque[data-n-doublon], [data-doublon="1"]').length;
  for (const el of dlg.querySelectorAll('button, a[href], [role="button"], input:not([type="file"]):not([hidden]), .n-rangee[tabindex]')) {
    const b = el.getBoundingClientRect(); if (!b.width || !b.height || b.bottom < 0 || b.top > innerHeight || el.closest('[hidden],[aria-hidden="true"]')) continue;
    if (el.classList.contains('n-lu-seul')) continue;
    // L'interrupteur d'une rangée : c'est la rangée entière (≥ 44) qui se touche.
    if (el.matches('input[type="checkbox"]') && el.closest('.n-rangee') && el.closest('.n-rangee').getBoundingClientRect().height >= 44) continue;
    if (b.width < 44 || b.height < 44) r.cibles.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  return r;
};

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `${largeur}-${theme}`;
  await page.goto(`http://127.0.0.1:${PORT}/?v=plein&theme=${theme}`);
  await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 });
  const tete = await page.evaluate(() => { const g = document.querySelector('[data-ea-dossier]'); return { n: g.getAttribute('data-ea-dossier'), c: g.getAttribute('data-ea-confirmer') }; });
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `annonces-${nom}.png`) });
  dit(tete.n === '5' && tete.c === '2', `${nom} R. la rangée dit 5 en attente, 2 à confirmer`, tete);
  await page.click('[data-ea-ouvrir]');
  await page.waitForSelector('[data-ea-feuille] [data-ea-g="a-confirmer"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(400);
  const d = await page.evaluate(() => ({ oui: document.querySelectorAll('[data-ea-oui]').length, non: document.querySelectorAll('[data-ea-non]').length,
    groupes: [...document.querySelectorAll('[data-ea-g]')].map((g) => g.getAttribute('data-ea-g')), coches: document.querySelectorAll('[data-ea-feuille] [aria-checked="true"], [data-ea-feuille] [aria-pressed="true"]').length, ecrits: (window.__ecrits || []).length }));
  const m1 = await page.evaluate(MESURE);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `dossier-${nom}.png`) });
  dit(d.oui === 3 && d.non === 2 && d.coches === 0 && d.ecrits === 0, `${nom} C. 3 candidates, 2 « Aucune », aucune pré-choisie, rien écrit avant son toucher`, d);
  dit(d.groupes.includes('proposees') && d.groupes.includes('pas-vue') && d.groupes.includes('reconnue'), `${nom} C. groupes proposées / postés pas vus / reconnus`, d.groupes);
  dit(m1.pleins === 1 && m1.rouges === 0, `${nom} P. un seul plein dans le dossier, aucune plaque rouge`, m1);
  dit(m1.debord <= 0, `${nom} D. aucun débordement`, m1.debord);
  if (tactile) dit(!m1.cibles.length, `${nom} T. cibles ≥ 44`, m1.cibles);
  // Son toucher « C'est le N°214 » ⇒ SA réponse écrite.
  await page.click('[data-ea-oui="214"]');
  const rep = await page.evaluate(() => (window.__lireStore ? window.__lireStore('vrm_en_attente_reponses') : null));
  dit(rep && rep['annonce:5199999999'] && rep['annonce:5199999999'].choix === 'oui' && rep['annonce:5199999999'].fiche === 'e0banc', `${nom} C. son toucher écrit « oui · N°214 » pour CETTE annonce`, rep);
  await page.click('[data-ea-non="vente:888"]');
  const rep2 = await page.evaluate(() => window.__lireStore('vrm_en_attente_reponses'));
  dit(rep2 && rep2['vente:888'] && rep2['vente:888'].choix === 'non', `${nom} C. « Aucune » écrit non pour la vente`, rep2 && rep2['vente:888']);
  // (29 nov., en-attente-2) « Nouvel article » : « Où le publier » liste ses comptes Vinted et les trois autres sites ; le
  // choix part avec la fiche (site, compte) — la proposition ne regardera que ce compte / ce site.
  await page.click('[data-ea-nouveau]');
  // (21 déc.) « Où le publier » est l'étape 4 du pas à pas : Continuer ×3 pour y arriver.
  for (const e of ['photos', 'details', 'prix']) { await page.waitForSelector(`[data-na-continuer="${e}"]`, { timeout: 5000 }).catch(() => {}); await page.click(`[data-na-continuer="${e}"]`, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(250); }
  await page.waitForSelector('[data-ea-ou-ouvrir], [data-ea-ou-choix]', { timeout: 6000 });
  await page.waitForTimeout(300);
  if (await page.$('[data-ea-ou-ouvrir]')) await page.click('[data-ea-ou-ouvrir]');   // (1er janv. 2027) à la création les comptes sont déjà montrés
  const opts = await page.evaluate(() => [...document.querySelectorAll('[data-ea-ou-choix]')].map((x) => x.getAttribute('data-ea-ou-choix')));
  dit(opts.includes('v:9100001') && opts.includes('v:9100002') && opts.includes('leboncoin') && opts.includes('vestiaire') && opts.includes('ebay'), `${nom} O. « Où le publier » : 2 comptes Vinted + Leboncoin, Vestiaire, eBay`, opts);
  await page.click('[data-ea-ou-choix="v:9100002"]');
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `creer-${nom}.png`) });
  const mc = await page.evaluate(MESURE);
  dit(mc.pleins === 1 && mc.debord <= 0, `${nom} P. un seul plein, aucun débordement (nouvel article)`, mc);
  if (tactile) dit(!mc.cibles.length, `${nom} T. cibles ≥ 44 (nouvel article)`, mc.cibles);
  await page.click('[data-ea-reserver]');
  await page.waitForFunction(() => window.__cree, null, { timeout: 4000 }).catch(() => {});
  const cree = await page.evaluate(() => window.__cree);
  dit(cree && cree.site === 'vinted' && cree.compte === '9100002', `${nom} O. le compte choisi part avec la fiche`, cree);
  await page.waitForSelector('[data-ea-article="221"]', { timeout: 4000 }).catch(() => {});
  await fermerHaut(page);
  // (3 déc., lot photos-parcours) LE PARCOURS : chaque rangée du dossier porte ses cinq pastilles (fait / en cours / à faire).
  const pp = await page.evaluate(() => [...document.querySelectorAll('[data-ea-fiche]')].filter((r) => r.getBoundingClientRect().height > 0)
    .map((r) => { const p = r.querySelector('[data-eapc-points]'); return { n: r.getAttribute('data-ea-fiche'), v: p ? p.getAttribute('data-eapc-points') : null, k: p ? p.querySelectorAll('[data-eapc-point]').length : 0 }; }));
  dit(pp.length > 0 && pp.every((x) => x.v && x.k === 5), `${nom} PC. chaque article du dossier dit où il en est (5 pastilles)`, pp);
  if (!PROUVE) { await page.evaluate(() => { const g = document.querySelector('[data-ea-g="pas-vue"]'); if (g) g.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, `dossier-parcours-${nom}.png`) }); }
  // L'article N°215 (posté, pas vu) : sa feuille.
  await page.click('[data-ea-fiche="215"]');
  await page.waitForSelector('[data-ea-article="215"]', { timeout: 8000 });
  await page.waitForTimeout(400);
  const m2 = await page.evaluate(MESURE);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `article-${nom}.png`) });
  dit(m2.pleins === 1, `${nom} P. un seul plein sur l'article`, m2.pleins);
  if (tactile) dit(!m2.cibles.length, `${nom} T. cibles ≥ 44 (article)`, m2.cibles);
  // (3 déc., lot photos-parcours) La frise de N°215 : posté (pas vu) et son prix d'achat tapé ⇒ 4/5, « Publier » en cours, jamais fait ;
  // l'aperçu montre SON prix et la référence du N°.
  const fr2 = await page.evaluate(() => { const f = document.querySelector('[data-ea-parcours="215"]'); const a = document.querySelector('[data-ea-article] [data-eapc-apercu]');
    return { f: f ? f.getAttribute('data-eapc-frise') : null, pub: f ? (f.querySelector('[data-eapc-etape="publier"]') || { getAttribute: () => null }).getAttribute('data-etat') : null,
      boutons: f ? [...f.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); }) : [],
      prix: a ? (a.querySelector('[data-eapc-apercu-prix]') || {}).textContent : null, ref: a ? /VRM-215/.test(a.textContent) : false }; });
  dit(fr2.f === '4/5' && fr2.pub === 'en-cours', `${nom} PC. la frise de N°215 : 4/5, Publier en cours (posté ≠ en ligne)`, fr2);
  dit(fr2.boutons.length === 5 && fr2.boutons.every((x) => x >= 44), `${nom} PC. cinq étapes, chacune ≥ 44 px`, fr2.boutons);
  dit(fr2.prix === '45 €' && fr2.ref, `${nom} PC. l'aperçu : son prix, la référence du N°`, fr2);
  // (30 nov., publier-achat-prixmini) AVANT DE PUBLIER sur l'article N°215 : l'achat, le prix mini, la file « Autres sites ».
  await page.waitForSelector('[data-ea-avant="215"]', { timeout: 6000 }).catch(() => {});
  const ap0 = await page.evaluate(() => { const b = document.querySelector('[data-ea-avant="215"]'); const l = document.querySelector('[data-ea-article] [data-ea-site="leboncoin"]');
    return b ? { achat: b.getAttribute('data-ap-achat'), c: b.getAttribute('data-ap-achat-c'), mini: b.getAttribute('data-ap-mini'), lb: l ? l.getAttribute('data-ea-site-file') : null } : null; });
  dit(ap0 && ap0.achat === 'saisi' && ap0.c === '3000' && ap0.mini === '' && ap0.lb === 'attente', `${nom} V. avant de publier : son prix tapé (30 €) compte, prix mini vide, Leboncoin « en file »`, ap0);
  if (!PROUVE) { await page.evaluate(() => { const b = document.querySelector('[data-ea-avant="215"]'); if (b) b.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(250); await page.screenshot({ path: path.join(SHOTS, `avant-${nom}.png`) }); }
  // Le prix mini : 20 € (sous l'achat) ⇒ SA confirmation, puis la ligne par N° (celle que lit l'extension), puis la fiche.
  await page.locator('[data-ea-avant="215"] input').first().fill('20');
  await page.click('[data-ea-avant="215"] [data-ap-mini-ok]');
  await page.waitForFunction(() => window.__mini && window.__mini.length, null, { timeout: 4000 }).catch(() => {});
  await page.waitForTimeout(200);
  const mi = await page.evaluate(() => ({ mini: window.__mini, conf: window.__confirme, f: window.__lireStore('vrm_fiches_neuves').e1banc.min }));
  dit(mi.conf && mi.conf.length === 1 && mi.mini && mi.mini.length === 1 && mi.mini[0].num === '215' && mi.mini[0].min === '20' && mi.f === '20', `${nom} V. prix mini 20 € sous l'achat : SA confirmation, posé par N° puis sur la fiche`, mi);
  // (2 déc., lot relier-attente) « Relier à un achat » ouvre « Relier achats et ventes » (Achats) sur CET article, filtre « Pas
  // encore en ligne » posé ; rien n'est écrit ici (le lien se pose dans Relier, SON toucher puis « Oui » : banc relier-attente).
  await page.evaluate(() => { window.__allers = []; window.addEventListener('vrm:aller', (e) => window.__allers.push(e.detail)); });
  const r0 = await page.evaluate(() => window.__lireStore('vrm_fiches_neuves').e1banc.buyFromId || null);
  await page.click('[data-ea-avant="215"] [data-ap-relier]');
  await page.waitForTimeout(450);
  const r1 = await page.evaluate(() => ({ d: window.__vrmRelierCible || null, allers: window.__allers, f: window.__lireStore('vrm_fiches_neuves').e1banc.buyFromId || null, feuille: !!document.querySelector('[data-ap-feuille]') }));
  dit(r0 === null && r1.f === null && !r1.feuille && r1.d && r1.d.cible === 'ea:e1banc' && r1.d.filtre === 'pas-en-ligne' && r1.d.retour === 'annonces' && r1.allers.includes('?tab=achats'),
    `${nom} V. « Relier à un achat » ⇒ Relier (Achats) sur CET article, filtre « Pas encore en ligne », rien écrit ici`, r1);
  // Fermer Relier ramène ici : le dossier et la fiche de CET article se rouvrent (Achats pose la demande, 10 s).
  const ferme = await page.evaluate(() => !document.querySelector('[data-ea-article]'));
  await page.evaluate(() => { window.__vrmEaRouvrir = { id: 'e1banc', at: Date.now() }; window.dispatchEvent(new Event('vrm:ea-rouvrir')); });
  await page.waitForSelector('[data-ea-article="215"]', { timeout: 5000 }).catch(() => {});
  await page.waitForTimeout(450);
  const rv = await page.evaluate(() => ({ fiche: !!document.querySelector('[data-ea-article="215"]'), pris: window.__vrmEaRouvrir == null }));
  dit(ferme && rv.fiche && rv.pris, `${nom} V. parti vers Relier, la fiche se ferme ; au retour, CETTE fiche se rouvre (une fois)`, { ferme, rv });
  // « Autres sites » : la feuille ; Leboncoin déjà en file (jamais deux), Vestiaire proposé, rien écrit avant « Mettre en file ».
  await page.click('[data-ea-aussi="215"]');
  await page.waitForSelector('[data-fa-feuille]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(400);
  const fa = await page.evaluate(() => { const l = document.querySelector('[data-fa-site="leboncoin"]'), v = document.querySelector('[data-fa-site="vestiaire"]');
    return { lb: l && l.getAttribute('data-fa-etat'), vc: v && v.getAttribute('data-fa-choisi'), ecrit: !!window.__file }; });
  dit(fa.lb === 'attente' && fa.vc === '1' && !fa.ecrit, `${nom} F. « Autres sites » : Leboncoin déjà en file (jamais deux), Vestiaire proposé, rien mis en file avant son toucher`, fa);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `aussi-${nom}.png`) });
  await fermerHaut(page);
  // (29 nov., en-attente-2) L'état sur CHAQUE site, par identité : Vinted posté (pas vu), Leboncoin lien posé mais pas dans la
  // liste lue (posté), Vestiaire proposition par la photo (à confirmer), eBay à publier.
  await page.waitForSelector('[data-ea-site="vestiaire"][data-ea-site-etat="a-confirmer"]', { timeout: 6000 }).catch(() => {});
  const et = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-ea-article] [data-ea-site]')].map((x) => [x.getAttribute('data-ea-site'), x.getAttribute('data-ea-site-etat')])));
  dit(et.vinted === 'poste' && et.leboncoin === 'a-publier' && et.vestiaire === 'a-confirmer' && et.ebay === 'a-publier', `${nom} S. un état par site (posté · à publier · à confirmer · à publier)`, et);
  const ail = await page.evaluate(() => ({ n: document.querySelectorAll('[data-ea-ailleurs-oui]').length, ecrits: (window.__ecrits || []).filter((k) => k === 'vrm_vc_liens').length }));
  dit(ail.n === 1 && ail.ecrits === 0, `${nom} S. une proposition Vestiaire (même photo), rien relié avant son toucher`, ail);
  // eBay : son toucher ⇒ la confirmation montre LE prix ; « Envoyer » ⇒ photos chez eBay puis brouillon SKU VRM-215 à 45 €.
  await page.click('[data-ea-ebay]');
  await page.waitForSelector('[data-ea-ebay-confirmer]', { timeout: 4000 });
  const avant = await page.evaluate(() => ({ prix: document.querySelector('[data-ea-ebay-confirmer]').getAttribute('data-ea-ebay-confirmer'), parti: !!window.__brouillon }));
  dit(avant.prix === '45' && !avant.parti, `${nom} E. la confirmation montre le prix envoyé (45 €), rien parti avant`, avant);
  await page.click('[data-ea-ebay-confirmer]');
  await page.waitForFunction(() => window.__brouillon && window.__lireStore('vrm_fiches_neuves').e1banc.ebay, null, { timeout: 6000 }).catch(() => {});
  const eb = await page.evaluate(() => ({ b: window.__brouillon, photos: (window.__ebay || []).length, f: window.__lireStore('vrm_fiches_neuves').e1banc.ebay }));
  dit(eb.b && eb.b.o.prix === 45 && eb.b.p.num === '215' && eb.b.p.photos.length === 2 && eb.b.p.photos.every((u) => /^https:\/\/i\.ebayimg\.com\//.test(u)) && eb.photos === 2 && eb.f && eb.f.brouillonId === 'b-banc',
    `${nom} E. brouillon eBay : N°215, prix vu 45 €, photos hébergées par eBay, noté sur la fiche`, eb);
  await page.click('[data-ea-lien-ouvrir]');
  await page.fill('[data-ea-lien-champ] input, input[data-ea-lien-champ]', 'Regarde mon annonce https://www.vinted.fr/items/5222222222-adidas-samba?referrer=catalog').catch(async () => { await page.locator('[data-ea-lien] input').first().fill('https://www.vinted.fr/items/5222222222-adidas-samba'); });
  await page.click('[data-ea-lien-valider]');
  const f215 = await page.evaluate(() => window.__lireStore('vrm_fiches_neuves').e1banc);
  dit(f215 && f215.lien && f215.lien.itemId === '5222222222', `${nom} A. le lien collé ⇒ l'identifiant de l'annonce noté sur la fiche`, f215 && f215.lien);
  // Son toucher sur la proposition Vestiaire ⇒ `vrm_vc_liens[47777777]` = N°215, le N° donné avant (230) gardé à barrer.
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `article-sites-${nom}.png`), fullPage: false });
  await page.click('[data-ea-ailleurs-oui="vestiaire:47777777"]');
  const vl = await page.evaluate(() => window.__lireStore('vrm_vc_liens')['47777777']);
  dit(vl && vl.numero === '215' && vl.de === '230', `${nom} S. son toucher relie l'annonce Vestiaire au N°215 (230 à barrer)`, vl);
  // N°220 : ses liens Leboncoin et Vestiaire sont dans les listes lues ⇒ « en ligne, reconnu » sur ces deux sites.
  await fermerHaut(page);
  await page.click('[data-ea-fiche="220"]').catch(() => {});
  await page.waitForSelector('[data-ea-article="220"] [data-ea-site="vestiaire"][data-ea-site-etat="en-ligne"]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(500);
  const e220 = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-ea-article="220"] [data-ea-site]')].map((x) => [x.getAttribute('data-ea-site'), x.getAttribute('data-ea-site-etat')])));
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `article-220-${nom}.png`) });
  dit(e220.leboncoin === 'en-ligne' && e220.vestiaire === 'en-ligne' && e220.vinted === 'poste' && e220.ebay === 'a-publier', `${nom} S. N°220 en ligne reconnu sur Leboncoin et Vestiaire (par ses liens)`, e220);
  // (29 nov., en-attente-3) COMPTE BLOQUÉ (prouvé) ⇒ « Reprendre » ; compte DÉBLOQUÉ avec une reprise en ligne ailleurs ⇒ « en double ».
  await fermerHaut(page);
  await page.waitForSelector('[data-ea-doubles]', { timeout: 6000 }).catch(() => {});
  const cb = await page.evaluate(() => ({ bloques: (document.querySelector('[data-ea-bloques]') || {}).getAttribute?.('data-ea-bloques'), doubles: (document.querySelector('[data-ea-doubles]') || {}).getAttribute?.('data-ea-doubles') }));
  dit(cb.bloques === '1' && cb.doubles === '1', `${nom} B. un compte bloqué à reprendre, une annonce en double`, cb);
  if (!PROUVE) { await page.evaluate(() => { const g = document.querySelector('[data-ea-bloques]'); if (g) g.scrollIntoView({ block: 'start' }); }); await page.screenshot({ path: path.join(SHOTS, `bloque-${nom}.png`) }); }
  await page.click('[data-ea-double-supprimer="5300000001"]');
  const avantSup = await page.evaluate(() => !!window.__panneau);
  await page.click('[data-ea-double-supprimer="5300000001"]');
  await page.waitForTimeout(300);
  const pan = await page.evaluate(() => window.__panneau || null);
  dit(!avantSup && pan && pan.action === 'supprimer' && pan.ids.join() === '5300000001' && pan.compte === '9100001' && pan.site === 'vinted', `${nom} B. « Supprimer » : rien au 1er toucher, le panneau de l'extension sur CETTE annonce au 2e (confirmé)`, { avantSup, pan });
  await page.click('[data-ea-reprendre="9100003"]');
  await page.waitForSelector('[data-ea-reprise-lignes]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(300);
  const rp = await page.evaluate(() => ({ lignes: [...document.querySelectorAll('[data-ea-reprise-ligne]')].map((x) => x.getAttribute('data-ea-reprise-ligne') + ':' + x.getAttribute('data-ea-reprise-raison')).join(','), ok: (document.querySelector('[data-ea-reprise-ok]') || {}).getAttribute?.('data-ea-reprise-ok'), ecrit: !!window.__reprise }));
  dit(rp.lignes === '5400000001:ok,5400000002:ok,5400000003:sans-numero' && rp.ok === '2' && !rp.ecrit, `${nom} B. reprise : 2 annonces avec leur N°, 1 sans N° (dite, pas reprise), rien écrit avant son toucher`, rp);
  await page.click('[data-ea-reprise] [data-ea-ou-ouvrir]');
  const opts3 = await page.evaluate(() => [...document.querySelectorAll('[data-ea-reprise] [data-ea-ou-choix]')].map((x) => x.getAttribute('data-ea-ou-choix')));
  dit(!opts3.includes('v:9100003') && opts3.includes('v:9100002'), `${nom} B. « Où les republier » ne propose pas le compte bloqué`, opts3);
  await page.click('[data-ea-reprise] [data-ea-ou-choix="v:9100002"]');
  const m3 = await page.evaluate(MESURE);
  if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `reprise-${nom}.png`) });
  dit(m3.pleins === 1 && m3.rouges === 0 && m3.debord <= 0, `${nom} P. reprise : un seul plein, aucune plaque rouge, aucun débordement`, m3);
  if (tactile) dit(!m3.cibles.length, `${nom} T. cibles ≥ 44 (reprise)`, m3.cibles);
  await page.click('[data-ea-reprise-ok]');
  await page.waitForFunction(() => window.__reprise, null, { timeout: 4000 }).catch(() => {});
  const fr = await page.evaluate(() => (window.__reprise || []).map((f) => ({ n: f.numero, ph: f.photosOrigine, m: 'marquees' in f, u: f.reprise && f.reprise.uid, c: f.compte, it: f.reprise && f.reprise.itemId })));
  dit(fr.length === 2 && fr[0].n === '230' && fr[1].n === '231' && fr[0].ph.join() === 'https://images1.vinted.net/t/banc-a.jpeg,https://images1.vinted.net/t/banc-a2.jpeg' && fr[1].ph.join() === 'https://images1.vinted.net/t/banc-b.jpeg'
    && fr.every((x) => !x.m && x.u === '9100003' && x.c === '9100002'), `${nom} B. 2 articles en attente : N° inchangés (230, 231), photos d'origine exactes, aucune marque, republiés sur le compte choisi`, fr);
  await ctx.close();
  if (erreurs.length) dit(false, `${nom} aucune erreur de page`, erreurs);
}

// J. LA RÈGLE DU JOUR : « Où le publier » = ses comptes Vinted et eBay ; l'article N°215 (son lien Leboncoin posé, une proposition Vestiaire, une
// publication Leboncoin en file) ne NOMME ni Leboncoin ni Vestiaire et n'offre pas « Autres sites » ; rien n'est effacé de ses données.
async function passeJour(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme });
  const page = await ctx.newPage(); const nom = `${largeur}-${theme}`;
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  await page.goto(`http://127.0.0.1:${PORT}/?v=plein&theme=${theme}`);
  await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 });
  await page.click('[data-ea-ouvrir]');
  await page.waitForSelector('[data-ea-nouveau]', { timeout: 8000 });
  const liens0 = await page.evaluate(() => JSON.stringify([window.__lireStore('vrm_lbc_liens'), window.__lireStore('vrm_vc_liens')]));
  await page.click('[data-ea-nouveau]');
  for (const e of ['photos', 'details', 'prix']) { await page.waitForSelector(`[data-na-continuer="${e}"]`, { timeout: 5000 }).catch(() => {}); await page.click(`[data-na-continuer="${e}"]`, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(250); }
  await page.waitForSelector('[data-ea-ou-choix^="v:"]', { timeout: 6000 }).catch(() => {});
  const opts = await page.evaluate(() => [...document.querySelectorAll('[data-ea-ou-choix]')].map((x) => x.getAttribute('data-ea-ou-choix')).filter((x) => x !== 'aucun'));
  dit(opts.join() === 'v:9100001,v:9100002,v:9100003,ebay', `${nom} J. « Où le publier » : ses 3 comptes Vinted et eBay, rien d'autre`, opts);
  await page.screenshot({ path: path.join(SHOTS, `jour-ou-${nom}.png`) });
  await fermerHaut(page);
  for (let i = 0; i < 4 && !(await page.evaluate(() => [...document.querySelectorAll('[data-ea-fiche="215"]')].some((x) => x.getBoundingClientRect().height > 0) && ![...document.querySelectorAll('[data-ea-creer]')].some((x) => x.getBoundingClientRect().height > 0))); i++) await fermerHaut(page);
  await page.click('[data-ea-fiche="215"]', { timeout: 8000 });
  await page.waitForSelector('[data-ea-article="215"] [data-ea-site="ebay"]', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(600);
  const a = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-ea-article="215"]')].filter((x) => x.getBoundingClientRect().height > 0).pop(); const d = b && (b.closest('[role="dialog"]') || b);
    return { sites: d ? [...d.querySelectorAll('[data-ea-site]')].map((x) => x.getAttribute('data-ea-site')).sort().join() : null, aussi: !!(d && d.querySelector('[data-ea-aussi]')), ailleurs: d ? d.querySelectorAll('[data-ea-ailleurs-oui]').length : -1,
      nomme: d ? (d.innerText.match(/leboncoin|vestiaire/gi) || []) : null, liens: JSON.stringify([window.__lireStore('vrm_lbc_liens'), window.__lireStore('vrm_vc_liens')]) }; });
  dit(a.sites === 'ebay,vinted' && !a.aussi && a.ailleurs === 0 && a.nomme && !a.nomme.length, `${nom} J. N°215 : Vinted et eBay seuls, ni « Autres sites » ni un mot de Leboncoin ou Vestiaire`, a);
  dit(a.liens === liens0, `${nom} J. ses liens Leboncoin et Vestiaire déjà posés restent tels quels`, { liens0, a: a.liens });
  await page.screenshot({ path: path.join(SHOTS, `jour-article-${nom}.png`) });
  dit(!erreurs.length, `${nom} J. aucune erreur de page`, erreurs);
  await ctx.close();
}

async function tout(mutation = null) {
  rouges = 0; verts = 0;
  await construire(mutation);
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const theme of ['light', 'dark']) {
      await passe(nav, { largeur: 390, hauteur: 844, tactile: true, theme });
      if (!PROUVE || mutation) await passe(nav, { largeur: 1512, hauteur: 900, tactile: false, theme });
      if (PROUVE) break;
    }
    if (!PROUVE) { await construire(null, true); for (const L of [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 900, tactile: false, theme: 'light' }]) await passeJour(nav, L); }
  } catch (e) { dit(false, 'le banc a pu jouer', String(e.message || e).slice(0, 300)); }
  await nav.close(); srv.close();
  return rouges;
}

(async () => {
  if (PROUVE) {
    let ok = true;
    for (const mu of ['proposition', 'deux-pleins', 'saisie-ignoree']) { const r = await tout(mu); console.log(r ? `  ✅ mutation « ${mu} » : ${r} rouge(s) — le banc sait échouer` : `  ❌ mutation « ${mu} » : aucun rouge`); if (!r) ok = false; }
    process.exit(ok ? 0 : 1);
  }
  const r = await tout();
  console.log(`\n${verts} vert(s), ${r} rouge(s) · captures : ${SHOTS}`);
  process.exit(r ? 1 : 0);
})();
