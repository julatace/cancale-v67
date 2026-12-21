// ════════════════════════════════════════════════════════════════════════════
//  BANC — L'APP DIT « N° 117 RECONNU » ET « L'ANCIENNE ANNONCE EST ENCORE EN LIGNE » (16 déc., repub-reconnu)
//  Julien : « ce n'est pas l'extension qui republie, c'est également dans l'application ». La VRAIE île (src/natif/Ile.jsx) et
//  la VRAIE annonce (src/reconnu/annoncer.js), base INVENTÉE (outils/reconnu/banc.jsx) ; les événements ont la forme que la
//  numérotation produit (`repubReconnus`). 390 sombre et clair, 1512.
//   J1 « N° 117 reconnu » (+1), le robot inquiet ; l'avertissement RESTE jusqu'à son toucher ;
//   J2 dépliée : « L'ancienne annonce est encore en ligne · N° 117 · Supprime-la », « Voir l'ancienne », « Compris » ;
//      l'autre (son ancienne partie) : « Republiée sur Lucie · N° 103 », sans avertissement ;
//   J3 « Voir l'ancienne » ouvre SON annonce (rien n'est supprimé) ; une fois.
//   (20 déc., repub-reconnu-20dec — Julien : « le bouton supprimer ne marchera que si l'extension est allumée, sinon ça lui dira bien
//   il faudra que tu ailles supprimer manuellement » ; « ça doit marcher sur tous les sites »)
//   J2 extension PAS connectée à ce compte : « Extension pas connectée : supprime-la toi-même sur Vinted » + « Voir l'ancienne »,
//      aucun « Supprimer », rien n'est envoyé ;
//   K1 extension connectée à CE compte : « Supprimer » (44 px) ⇒ SA confirmation « sans retour », puis UNE commande « supprimer »
//      de l'ANCIENNE (20018) — jamais de la nouvelle ;
//   K2 les autres sites : Leboncoin (connectée ⇒ « Supprimer » ; sinon « … sur Leboncoin »), Vestiaire et eBay (aucune suppression
//      par l'extension ⇒ « Supprime-la toi-même sur Vestiaire » / « Termine-la toi-même sur eBay » + le lien) ;
//   K3 (21 déc., décision n° 3) eBay : « Supprimer » termine l'annonce par la route de toujours (`terminerSurEbay`) ; son « Non » à
//      la confirmation ⇒ AUCUN appel à eBay ; son « Oui » ⇒ UN appel `terminerannonce` de l'ANCIENNE (305512345678) ;
//   L1 les rangées (?rangees=1) : « Filigrane pas encore lu », « N° 216 · ancienne en ligne », le N° en attente garde le logo visible.
// ════════════════════════════════════════════════════════════════════════════
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = fs.existsSync(path.join(RACINE, 'node_modules')) ? path.join(RACINE, 'node_modules') : '/home/user/cancale-v67/node_modules';
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8979;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-repub-reconnu-ile');
const DOSSIER = path.join(os.tmpdir(), 'banc-repub-reconnu-ile-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'reconnu', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [{ name: 'banc', setup(b) {
      b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
      // (20 déc.) la porte `peutAgir` et l'envoi : posés par le banc (outils/reconnu/porte-banc.js), rien ne part.
      b.onResolve({ filter: /^\.\.\/agir\/porte\.js$/ }, (a) => (/[\\/]src[\\/]reconnu[\\/]/.test(a.importer) ? { path: path.join(RACINE, 'outils', 'reconnu', 'porte-banc.js') } : undefined));
    } }] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'reconnu', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });


// Les événements tels que la numérotation les produit (`repubReconnus`, src/ecrans/Comptabilite.jsx — audit-repub-reconnu.cjs l'exécute).
const LOT = { repub: [
  { id: 'ancienne:30017:117', idReconnu: 'repub:30017:117', item: '30017', uid: '111', numero: '117', par: 'repub', ancien: '20017', titre: 'Nike Air Max 90 blanche 42', photo: 'PHOTO' },
  { id: 'repub:30003:103', idReconnu: 'repub:30003:103', item: '30003', uid: '111', numero: '103', par: 'repub', ancien: '', titre: 'Nike Air Max 90 blanche 42', photo: 'PHOTO' }] };
const LIRE = () => { const i = document.querySelector('.n-ile'); if (!i) return null; const r = i.getBoundingClientRect();
  return { n: i.getAttribute('data-reconnu-ile'), corps: (i.querySelector('[data-n-ile-corps]') || {}).textContent || '', titre: (i.querySelector('[data-n-ile-titre]') || {}).textContent || '', robot: (i.querySelector('[data-n-ile-robot]') || { getAttribute: () => '' }).getAttribute('data-n-ile-robot'),
    lignes: [...i.querySelectorAll('[data-reconnu-ligne]')].map((x) => ({ sorte: x.getAttribute('data-reconnu-ligne'), n: x.getAttribute('data-reconnu-numero'), txt: x.textContent.replace(/\s+/g, ' ').trim() })),
    gestes: [...i.querySelectorAll('[data-reconnu-ligne] button[data-n-ile-geste]')].map((b) => { const q = b.getBoundingClientRect(); return { t: b.textContent.trim(), h: Math.round(q.height), f: b.getAttribute('data-n-ile-geste') }; }),
    l: Math.round(r.width) }; };
async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const nom = `R${largeur}-${theme}`;
  await page.addInitScript(() => { window.open = (u) => { window.__ouvert = String(u); return null; }; });
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
  await page.waitForSelector('[data-banc-pret]', { state: 'attached' });
  await page.evaluate(() => { window.__store.vrm_filigrane_explique = { at: '2026-12-01T00:00:00Z' }; });
  const n = await page.evaluate((l) => window.__annoncer({ ...l, repub: l.repub.map((r) => ({ ...r, photo: window.__photo })), presents: new Set(), nomCompte: (u) => ({ 111: 'Lucie' })[u] || '' }), LOT);
  await page.waitForSelector('.n-ile[data-reconnu-ile]', { timeout: 8000 });
  await page.waitForTimeout(1500);
  const pil = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-1-pilule.png`) });
  dit(n === 2 && pil && pil.n === '2' && /N° 117 reconnu/.test(pil.titre) && pil.robot === 'souci' && pil.corps === 'et 1 autre', `${nom} l’île : « N° 117 reconnu », « et 1 autre » (jamais un « +1 » muet), le robot inquiet`, pil);
  // Elle RESTE (l'avertissement ne part pas seul) : 9 s plus tard, toujours là.
  await page.waitForTimeout(8000);
  dit(await page.evaluate(() => !!document.querySelector('.n-ile')), `${nom} l’avertissement reste jusqu’à SON toucher`);
  await page.click('.n-ile-toucher');
  await page.waitForSelector('.n-ile [data-reconnu-ligne="ancienne"]', { timeout: 4000 });
  await page.waitForTimeout(500);
  const dep = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-2-depliee.png`) });
  const a = dep.lignes.find((x) => x.sorte === 'ancienne') || {}, r = dep.lignes.find((x) => x.sorte === 'repub') || {};
  dit(/L’ancienne annonce est encore en ligne|L'ancienne annonce est encore en ligne/.test(a.txt) && /N° 117/.test(a.txt) && /Extension pas connectée : supprime-la toi-même sur Vinted/.test(a.txt), `${nom} dépliée, extension PAS connectée : « L’ancienne annonce est encore en ligne · N° 117 · Extension pas connectée : supprime-la toi-même sur Vinted »`, a);
  dit(!dep.gestes.some((x) => /^Supprimer$/.test(x.t)), `${nom} J2 extension pas connectée ⇒ aucun bouton « Supprimer »`, dep.gestes);
  dit(/Republiée sur Lucie/.test(r.txt) && /N° 103/.test(r.txt) && !/ancienne/i.test(r.txt), `${nom} l’autre : « Republiée sur Lucie · N° 103 », sans avertissement`, r);
  const g = dep.gestes; dit(g.some((x) => /Voir l’ancienne|Voir l'ancienne/.test(x.t)) && g.filter((x) => x.f === 'plein').length === 1 && g.every((x) => x.h >= 44), `${nom} « Voir l’ancienne » et UN « Compris », 44 px`, g);
  const d = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth); dit(d <= 0, `${nom} aucun débordement`, d);
  await page.click('[data-reconnu-ancienne]');
  const ouv = await page.evaluate(() => window.__ouvert || '');
  dit(ouv === 'https://www.vinted.fr/items/20017', `${nom} « Voir l’ancienne » ouvre SON annonce sur Vinted (rien n’est supprimé)`, ouv);
  const n2 = await page.evaluate((l) => window.__annoncer({ ...l, presents: new Set(), nomCompte: () => '' }), LOT);
  dit(n2 === 0, `${nom} une fois : redonné ⇒ rien`, n2);
  dit(await page.evaluate(() => !(window.__envois || []).length), `${nom} J2 rien n’a été envoyé à l’extension`);
  // K1 · l'extension connectée à CE compte : « Supprimer ».
  await page.evaluate(() => { const b = document.querySelector('[data-reconnu-compris]'); if (b) b.click(); });
  await page.waitForTimeout(900);
  await page.evaluate(() => { window.__porte = { 'vinted:111': true, 'leboncoin:lbc-1': true }; });
  const LOT2 = { repub: [{ id: 'ancienne:30018:118', idReconnu: 'repub:30018:118', item: '30018', uid: '111', uidAncien: '111', numero: '118', par: 'repub', ancien: '20018', titre: 'Nike Shox TL 42', photo: 'PHOTO' }] };
  await page.evaluate((l) => window.__annoncer({ ...l, repub: l.repub.map((r) => ({ ...r, photo: window.__photo })), presents: new Set(), nomCompte: () => 'Lucie' }), LOT2);
  await page.waitForSelector('.n-ile[data-reconnu-ile]', { timeout: 8000 }); await page.waitForTimeout(900);
  await page.click('.n-ile-toucher'); await page.waitForSelector('.n-ile [data-reconnu-supprimer]', { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(500);
  const k1 = await page.evaluate(LIRE);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-3-supprimer.png`) });
  const bs = k1 && k1.gestes.find((x) => x.t === 'Supprimer');
  dit(!!bs && bs.h >= 44 && !k1.gestes.some((x) => /Voir l/.test(x.t)), `${nom} K1 extension connectée à CE compte : « Supprimer » (44 px)`, k1 && k1.gestes);
  await page.click('[data-reconnu-supprimer]').catch(() => {});
  await page.waitForTimeout(600);
  const k1b = await page.evaluate(() => ({ conf: (window.__confirmations || []).map((c) => c.title), envois: window.__envois || [], toasts: window.__toasts || [], ouvert: window.__ouvert || '' }));
  const e1 = k1b.envois[0] || {};
  dit(k1b.conf.length === 1 && k1b.envois.length === 1 && e1.site === 'vinted' && e1.compte === '111' && e1.distGeste === 'supprimer' && e1.args && e1.args.id === '20018' && e1.confirme === true,
    `${nom} K1 son toucher ⇒ SA confirmation, puis UNE commande « supprimer » de l’ANCIENNE (20018)`, k1b);
  // K2 · les autres sites.
  await page.evaluate(() => { const b = document.querySelector('[data-reconnu-compris]'); if (b) b.click(); });
  await page.waitForTimeout(900);
  const LOT3 = { repub: [
    { id: 'ancienne:lbc:31001:120', idReconnu: 'repub:31001:120', item: '31001', uid: 'lbc-1', uidAncien: 'lbc-1', siteAncien: 'leboncoin', numero: '120', par: 'repub', ancien: '2650001234', titre: 'Nike Shox TL 42', photo: 'PHOTO' },
    { id: 'ancienne:lbc:31002:121', idReconnu: 'repub:31002:121', item: '31002', uid: 'lbc-2', uidAncien: 'lbc-2', siteAncien: 'leboncoin', numero: '121', par: 'repub', ancien: '2650005678', titre: 'Nike Shox TL 42', photo: 'PHOTO' },
    { id: 'ancienne:vc:31003:122', idReconnu: 'repub:31003:122', item: '31003', uid: 'vc-1', uidAncien: 'vc-1', siteAncien: 'vestiaire', numero: '122', par: 'repub', ancien: '41230987', titre: 'Nike Shox TL 42', photo: 'PHOTO' },
    { id: 'ancienne:eb:31004:123', idReconnu: 'repub:31004:123', item: '31004', uid: 'principal', uidAncien: 'principal', siteAncien: 'ebay', numero: '123', par: 'repub', ancien: '305512345678', titre: 'Nike Shox TL 42', photo: 'PHOTO' }] };
  await page.evaluate((l) => window.__annoncer({ ...l, repub: l.repub.map((r) => ({ ...r, photo: window.__photo })), presents: new Set(), nomCompte: () => '' }), LOT3);
  await page.waitForSelector('.n-ile[data-reconnu-ile]', { timeout: 8000 }); await page.waitForTimeout(900);
  await page.click('.n-ile-toucher'); await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-4-sites.png`), fullPage: true });
  const k2 = await page.evaluate(() => [...document.querySelectorAll('.n-ile [data-reconnu-ligne="ancienne"]')].map((x) => ({ site: x.getAttribute('data-reconnu-site'), voie: x.getAttribute('data-reconnu-voie'), txt: x.textContent.replace(/\s+/g, ' ').trim(),
    sup: !!x.querySelector('[data-reconnu-supprimer]') || !!(x.parentElement && x.parentElement.querySelector(`[data-reconnu-supprimer="${x.getAttribute('data-reconnu-item')}"]`)) })));
  const par = (s, v) => k2.find((x) => x.site === s && x.voie === v);
  dit(!!par('leboncoin', 'agir'), `${nom} K2 Leboncoin, extension connectée ⇒ « Supprimer »`, k2);
  dit(!!par('leboncoin', 'toi') && /supprime-la toi-même sur Leboncoin/.test(par('leboncoin', 'toi').txt), `${nom} K2 Leboncoin, pas connectée ⇒ « Extension pas connectée : supprime-la toi-même sur Leboncoin »`, k2);
  dit(!!par('vestiaire', 'toi') && /Supprime-la toi-même sur Vestiaire/.test(par('vestiaire', 'toi').txt), `${nom} K2 Vestiaire ⇒ « Supprime-la toi-même sur Vestiaire » (aucune suppression par l’extension)`, k2);
  dit(!!par('ebay', 'agir') && !/toi-même/.test(par('ebay', 'agir').txt), `${nom} K2 eBay ⇒ « Supprimer » (la route serveur, sans l’extension)`, k2);
  const nbSup = await page.evaluate(() => document.querySelectorAll('.n-ile [data-reconnu-supprimer]').length);
  dit(nbSup === 2, `${nom} K2 deux « Supprimer » (Leboncoin connectée, eBay), les autres disent le geste`, nbSup);
  // K3 · eBay : son « Non » ⇒ aucun appel ; son « Oui » ⇒ un appel de l'ANCIENNE.
  const supEbay = '.n-ile [data-reconnu-supprimer="305512345678"]';
  dit(await page.evaluate(() => !(window.__appelsEbay || []).length), `${nom} K3 eBay : la carte affichée n’a rien appelé (jamais tout seul)`);
  await page.evaluate(() => { window.__confirmeNon = true; window.__confirmations = []; window.__envois = []; });
  await page.click(supEbay).catch(() => {}); await page.waitForTimeout(600);
  const k3n = await page.evaluate(() => ({ conf: (window.__confirmations || []).map((c) => ({ t: c.title, irr: c.irreversible })), appels: window.__appelsEbay || [], envois: window.__envois || [] }));
  dit(k3n.conf.length === 1 && /Terminer cette annonce sur eBay/.test(k3n.conf[0].t) && k3n.conf[0].irr === true && !k3n.appels.length && !k3n.envois.length, `${nom} K3 eBay : son « Non » à « Terminer cette annonce sur eBay ? » ⇒ AUCUN appel`, k3n);
  // L'île se referme après un geste : une NOUVELLE ancienne eBay (un autre article) pour son « Oui ».
  await page.evaluate(() => { window.__confirmeNon = false; window.__confirmations = []; });
  await page.waitForTimeout(900);
  const LOT4 = { repub: [{ id: 'ancienne:eb:31005:124', idReconnu: 'repub:31005:124', item: '31005', uid: 'principal', uidAncien: 'principal', siteAncien: 'ebay', numero: '124', par: 'repub', ancien: '305512349999', titre: 'Nike Shox TL 43', photo: 'PHOTO' }] };
  await page.evaluate((l) => window.__annoncer({ ...l, repub: l.repub.map((r) => ({ ...r, photo: window.__photo })), presents: new Set(), nomCompte: () => '' }), LOT4);
  await page.waitForSelector('.n-ile[data-reconnu-ile]', { timeout: 8000 }); await page.waitForTimeout(900);
  await page.click('.n-ile-toucher'); await page.waitForSelector('.n-ile [data-reconnu-supprimer="305512349999"]', { timeout: 4000 }).catch(() => {}); await page.waitForTimeout(500);
  await page.screenshot({ path: path.join(SHOTS, `${nom}-5-ebay.png`) });
  dit(await page.evaluate(() => !(window.__appelsEbay || []).length), `${nom} K3 eBay : la nouvelle carte affichée n’a rien appelé non plus`);
  await page.click('.n-ile [data-reconnu-supprimer="305512349999"]').catch(() => {}); await page.waitForTimeout(600);
  const k3o = await page.evaluate(() => ({ conf: (window.__confirmations || []).length, appels: window.__appelsEbay || [], envois: window.__envois || [], toasts: window.__toasts || [] }));
  const ae = k3o.appels[0] || {};
  dit(k3o.conf === 1 && k3o.appels.length === 1 && ae.action === 'terminerannonce' && ae.itemId === '305512349999' && ae.confirme === true && !('compte' in ae) && !k3o.envois.length && k3o.toasts.includes('Annonce terminée sur eBay.'),
    `${nom} K3 eBay : son « Oui » ⇒ UN appel « terminerannonce » de l’ANCIENNE (305512349999), rien vers l’extension, « Annonce terminée sur eBay. »`, k3o);
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}
// L1 · les rangées (390 sombre) : jamais muettes.
async function rangees(nav, theme) {
  const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage(); const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}&rangees=1`);
  await page.waitForSelector('[data-banc-rangees] [data-banc-rangee]', { timeout: 8000 });
  await page.waitForTimeout(600);
  const l = await page.evaluate(() => [...document.querySelectorAll('[data-banc-rangee]')].map((r) => { const m = r.querySelector('.n-ar-meta'); return { cle: r.getAttribute('data-banc-rangee'), meta: m ? m.textContent.replace(/\s+/g, ' ').trim() : '', cache: m ? getComputedStyle(m).visibility : '', haut: m ? Math.round(m.getBoundingClientRect().height) : 0, fil: (r.querySelector('[data-ar-filigrane]') || { getAttribute: () => '' }).getAttribute('data-ar-filigrane'), logo: !!r.querySelector('.n-ar-meta [data-logo-site], .n-ar-meta svg, .n-ar-meta img') }; }));
  await page.screenshot({ path: path.join(SHOTS, `L390-${theme}-rangees.png`) });
  const x = (c) => l.find((y) => y.cle === c) || {};
  dit(x('vinted#9501').fil === 'lecture' && /Filigrane pas encore lu/.test(x('vinted#9501').meta) && x('vinted#9501').cache === 'visible', `L1 390 ${theme} la nouvelle annonce dit « Filigrane pas encore lu » (jamais vide)`, l);
  dit(x('vinted#9502').fil === 'ancienne' && /N° 216 · ancienne en ligne/.test(x('vinted#9502').meta), `L1 390 ${theme} « N° 216 · ancienne en ligne »`, l);
  // (20 déc., fin de la ligne 8) Le N° en attente (`numPasSu`, 20 s, AUCUN filigrane en jeu) : sa ligne garde SA PLACE, invisible —
  // une place « 00 » visible faisait sauter le logo et l'âge quand « 127 » arrivait (cases-fixes, annonces@390 froid, CLS 0.00003 ;
  // les N° du banc commencent à 1 : aucune place ne peut deviner la largeur). Une annonce que la numérotation TIENT dit son état
  // (9501, 9502 ci-dessus) : jamais muette. Décision à confirmer par Julien (passation 2026-12-20-repub-reconnu.md).
  dit(x('vinted#9503').cache === 'hidden' && x('vinted#9503').haut > 0 && !x('vinted#9503').fil, `L1 390 ${theme} le N° en attente (20 s) : la ligne garde sa place (rien ne saute à l'arrivée du N°), pas un filigrane en attente`, l);
  const d = await page.evaluate(() => document.scrollingElement.scrollWidth - innerWidth); dit(d <= 0, `L1 390 ${theme} aucun débordement`, d);
  dit(!erreurs.length, `L1 390 ${theme} aucune erreur de page`, erreurs);
  await ctx.close();
}
(async () => {
  await construire();
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const p of [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'light' }, { largeur: 1512, hauteur: 945, tactile: false, theme: 'light' }]) {
      console.log(`— ${p.largeur} ${p.theme}`); try { await passe(nav, p); } catch (e) { dit(false, `passe ${p.largeur} ${p.theme} : ${String(e.message || e).slice(0, 300)}`); }
    }
    for (const t of ['dark', 'light']) { console.log(`— rangées 390 ${t}`); try { await rangees(nav, t); } catch (e) { dit(false, `rangées ${t} : ${String(e.message || e).slice(0, 300)}`); } }
  } finally { serveur.close(); await nav.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`${verts} vert(s), ${rouges} rouge(s) · captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
