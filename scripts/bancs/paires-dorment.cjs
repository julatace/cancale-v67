// ═══════════════════════════════════════════════════════════
//  BANC — « PAIRES QUI DORMENT », LE PLAN (27 nov., choix de Julien ; retenu le 11 oct.)
//
//  Construit outils/paires-dorment/ (esbuild, hors paquet de prod) : l'écran Annonces natif sur le segment « Dorment »,
//  l'entrée du plan et SA feuille, nourris par les VRAIES règles (src/articles/, src/pairesDorment.js) sur une base
//  INVENTÉE — deux comptes Vinted (111 connecté, 444 pas connecté en ?porte=mix ; aucun en ?porte=non), six paires au
//  MÊME titre, deux achats inconnus, une courbe lue (et celle d'un autre compte au même identifiant, à ignorer).
//  Mesures (data-* et nombres, jamais un libellé) — 390 × 844 tactile (DPR 3) et 1512 × 900, clair et sombre :
//   E  l'entrée est posée sur « Dorment » : l'argent qui dort et le nombre de la règle ;
//   L  la feuille : les lignes de la règle, dans SON ordre (l'achat connu d'abord, du plus grand au plus petit), chacune
//      avec SES jours, SON achat (« — » + « Saisir l'achat » s'il manque), SES vues et favoris LUS (la courbe de SON compte) ;
//   I  identité : sept paires au même titre ⇒ sept lignes, sept clés, chacune SES chiffres ;
//   G  RIEN NE PART SANS SON TOUCHER : à l'arrivée et 2 s après, aucun geste ; « Republier », « Baisser à X € » et « Favoris »
//      d'une paire du compte connecté appellent le geste de CETTE ligne (X = SON plancher) ; un bouton du compte pas connecté
//      est éteint, ne fait rien, et la raison est dite sur sa ligne ;
//   R  aucune extension connectée ⇒ UNE raison en tête (lecture seule), tous les boutons éteints, les données visibles ;
//   D  design : cibles ≥ 44, contrastes ≥ 4,5:1, au plus 8 mots par bloc visible, aucun débordement, aucun rouge ni orange.
//   (17 déc., articles-dorment) S les QUATRE sites (logo de chaque rangée ; Leboncoin, eBay, Vestiaire dans le plan ; une
//      Vestiaire « à confirmer » JAMAIS) ; T le tri « Plus anciens » par défaut, « Argent » au toucher ; P « Publier aussi »
//      appelle le geste de CETTE ligne ; C « Choisir » : une case par rangée, la barre compte pour chaque geste les cochées
//      où il est allumé (porte + plancher), la série part au toucher seulement ; V l'état vide.
//  Sur l'arbre d'avant (git archive) il ROUGIT : la vue n'existe pas (la construction échoue).
//  SHOTS : le dossier des captures. BANC_PORT (4797 par défaut).
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));   // les adresses de public/ (/brands/*) restent externes, la même règle pour tous les bancs
const PORT = Number(process.env.BANC_PORT) || 4797;
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-paires-dorment');
const DOSSIER = path.join(os.tmpdir(), 'banc-paires-dorment-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } return ok; };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  esbuild.buildSync({ entryPoints: [path.join(RACINE, 'outils', 'paires-dorment', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    external: ['/brands/*'], alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'silent' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'paires-dorment', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const ph = /^\/photo\/(\d+)\.svg$/.exec(u);
  if (ph) { const i = Number(ph[1]); res.writeHead(200, { 'content-type': 'image/svg+xml' });
    res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(${(i * 47) % 360},18%,62%)"/><ellipse cx="150" cy="190" rx="110" ry="46" fill="hsl(${(i * 47 + 180) % 360},20%,40%)"/></svg>`); return; }
  if (/^\/brands\//.test(u)) { const f = path.join(RACINE, 'public', u); res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.existsSync(f) ? fs.readFileSync(f) : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5"/></svg>'); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }); s.listen(PORT, () => ok(s)); });

const MESURE = () => {
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const lire = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] }; };
  const sur = (c, f) => ({ r: c.r * c.a + f.r * (1 - c.a), g: c.g * c.a + f.g * (1 - c.a), b: c.b * c.a + f.b * (1 - c.a), a: 1 });
  const fondDe = (el) => { const pile = []; for (let e = el; e; e = e.parentElement) { const c = lire(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { pile.push(c); if (c.a >= 1) break; } } let f = { r: 255, g: 255, b: 255, a: 1 }; if (document.documentElement.getAttribute('data-theme') === 'dark') f = { r: 0, g: 0, b: 0, a: 1 }; for (const c of pile.reverse()) f = sur(c, f); return f; };
  const vis = (b) => b.width > 0 && b.height > 0 && b.bottom > 0 && b.top < innerHeight;
  const zone = document.querySelector('[data-pdo]') || document.querySelector('[data-pdo-entree]') || document.body;
  const r = { contrastes: [], cibles: [], couleurs: [], longs: [], debord: document.scrollingElement.scrollWidth - innerWidth };
  const w = document.createTreeWalker(zone, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const el = t.parentElement; if (!t.nodeValue.trim() || !el) continue; const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
    if (cs.visibility === 'hidden' || !vis(b) || el.closest('[aria-hidden="true"],[hidden]')) continue;
    const c = lire(cs.color); if (!c) continue; const fd = fondDe(el); const x = sur({ ...c, a: c.a * Number(cs.opacity || 1) }, fd); const L1 = lum(x), L2 = lum(fd); const k = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (k < 4.5) r.contrastes.push({ t: t.nodeValue.trim().slice(0, 30), k: Math.round(k * 100) / 100 });
  }
  // Un bloc = un élément feuille de texte (rangée, bouton, phrase) : au plus 8 mots visibles (« trop de texte », 23 nov.).
  for (const el of zone.querySelectorAll('*')) {
    if (el.children.length && [...el.children].some((c) => c.textContent.trim())) continue;
    const t = (el.textContent || '').trim(); if (!t || el.closest('[aria-hidden="true"],[hidden]')) continue;
    if (el.closest('.n-rangee-titre')) continue;   // (17 déc.) le titre d'une annonce est une DONNÉE (pire cas : 17 mots chez eBay), pas un texte de l'app
    const b = el.getBoundingClientRect(); if (!(b.width > 0 && b.height > 0)) continue;
    const mots = t.split(/\s+/).filter((m) => /[\p{L}\d]/u.test(m)).length; if (mots > 8) r.longs.push({ t: t.slice(0, 60), mots });
  }
  for (const el of zone.querySelectorAll('button, a[href], input, [role="button"]')) {
    const b = el.getBoundingClientRect(); if (!vis(b) || el.closest('[hidden],[aria-hidden="true"]')) continue;
    if (b.width < 44 || b.height < 44) r.cibles.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) });
  }
  const chaude = (s) => { const c = lire(s); return c && c.a > 0.5 && c.r > 180 && c.b < 110 && c.r - c.b > 90 && c.g < 190; };
  for (const el of zone.querySelectorAll('*')) { const cs = getComputedStyle(el); if ((chaude(cs.color) && el.textContent.trim()) || chaude(cs.backgroundColor)) r.couleurs.push(el.className || el.tagName); }
  const E = document.querySelector('[data-pdo-ouvrir]');
  r.entree = E ? { argent: E.getAttribute('data-pdo-argent'), connus: E.getAttribute('data-pdo-connus'), n: (E.closest('[data-pdo-entree]') || { getAttribute: () => '' }).getAttribute('data-pdo-entree') } : null;
  const F = document.querySelector('[data-pdo]');
  r.feuille = F ? { etat: F.getAttribute('data-pdo'), n: F.getAttribute('data-pdo-n'), argent: F.getAttribute('data-pdo-argent'), lectureSeule: F.getAttribute('data-pdo-lecture-seule') || '' } : null;
  r.lignes = [...document.querySelectorAll('[data-pdo-ligne]')].map((e) => ({ cle: e.getAttribute('data-pdo-ligne'), id: e.getAttribute('data-pdo-id'), compte: e.getAttribute('data-pdo-compte'),
    site: e.getAttribute('data-pdo-site'), logo: !!e.querySelector('[data-pdo-logo] .n-logo-site'), case: !!e.querySelector('[data-pdo-case]'),
    jours: e.getAttribute('data-pdo-jours'), achat: e.getAttribute('data-pdo-achat'), vues: e.getAttribute('data-pdo-vues'), favoris: e.getAttribute('data-pdo-favoris'), source: e.getAttribute('data-pdo-source'),
    boutons: e.querySelectorAll('button, [role="button"]').length, gestesDansListe: e.querySelectorAll('[data-pdo-geste], [data-pdo-saisir], [data-pdo-lecture]').length }));
  // (17 déc.) La raison de la porte : UNE fois par raison, en tête, jamais sous chaque rangée.
  r.raisonsTete = [...document.querySelectorAll('[data-pdo] > .n-pdo-gauche > [data-pdo-lecture], [data-pdo] > [data-pdo-lecture]')].map((e) => e.getAttribute('data-pdo-lecture'));
  const T = document.querySelector('[data-pdo-total]'); r.total = T ? T.textContent.trim() : '';
  r.volets = F ? F.getAttribute('data-pdo-volets') : '';
  // Un libellé de la barre de série coupé (« Publier aus… ») : le texte déborde de son bouton.
  r.serieCoupee = [...document.querySelectorAll('[data-pdo-serie-geste]')].filter((b) => [b, ...b.querySelectorAll('*')].some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible' || x.getBoundingClientRect().right > b.getBoundingClientRect().right + 1 || x.getBoundingClientRect().bottom > b.getBoundingClientRect().bottom + 1)).map((b) => b.textContent.trim());
  r.gestes = (window.__gestes || []).slice();
  r.tri = F ? F.getAttribute('data-pdo-tri') : '';
  r.serie = [...document.querySelectorAll('[data-pdo-serie-geste]')].map((b) => ({ k: b.getAttribute('data-pdo-serie-geste'), ok: Number(b.getAttribute('data-pdo-serie-ok')), dis: b.getAttribute('aria-disabled') === 'true' }));
  return r;
};
const TEL = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true };   // (17 déc.) DPR 2 : à 3, la capture de la feuille plus longue (11 articles) échouait faute de mémoire
const ORDI = { viewport: { width: 1512, height: 900 } };
async function ouvrir(nav, opts, q) {
  const ctx = await nav.newContext(opts); const pg = await ctx.newPage();
  // (24 déc.) Depuis que src/natif/ecrans/AnnoncesCartes.jsx importe src/etiquetage/numeroManuelApp.js → src/App.jsx, le code de
  // tête d'App enregistre un lecteur d'avatars (`Natif.poserLecteurAvatars`, App.jsx ~32505) ; quand CompteV4 dessine un avatar,
  // il LIT `harvest_*_profile` (vignettes) et `profils_sites` sur la base. Ici, aucun compte réel : on SERT ces lectures vides
  // (`[]`) depuis le banc — la photo retombe sur l'initiale, et une réponse servie (route.fulfill) n'a pas d'adresse de serveur,
  // donc la garde réseau ne la note pas. Posée APRÈS newContext : elle passe AVANT le refus de la garde (dernière route en tête).
  await ctx.route((u) => /(^|\.)supabase\.(co|in)$/i.test(u.hostname) && /\/rest\/v1\//.test(u.pathname),
    (r) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: r.request().method() === 'GET' ? '[]' : '{}' })).catch(() => {});
  const erreurs = []; pg.on('pageerror', (e) => erreurs.push(e.message));
  await pg.goto(`http://127.0.0.1:${PORT}/${q}`);
  try { await pg.waitForSelector('[data-pdo-entree], [data-pdo]', { timeout: 20000 }); } catch (_) {}
  if (opts.isMobile) await pg.addStyleTag({ content: ':root{--n-zone-haut:47px;--n-zone-bas:34px}' });
  await pg.waitForTimeout(700); return { ctx, pg, erreurs };
}
// (17 déc.) La FICHE d'un article : les gestes vivent là (le toucher de la rangée l'ouvre ; feuille au téléphone, volet à l'ordinateur).
const FICHE = () => { const d = document.querySelector('[data-pdo-detail]'); if (!d) return null;
  const a = d.querySelector('[data-pdo-achat]'); let achat = null;
  if (a) { const b = a.getBoundingClientRect(), lh = parseFloat(getComputedStyle(a).lineHeight) || 20; achat = { etat: a.getAttribute('data-pdo-achat'), t: (a.textContent || '').trim(), lignes: Math.round(b.height / lh) }; }
  return { achat, cle: d.getAttribute('data-pdo-detail'), saisir: !!d.querySelector('[data-pdo-saisir]'), lecture: (d.querySelector('[data-pdo-lecture]') || { getAttribute: () => '' }).getAttribute('data-pdo-lecture'),
    gestes: [...d.querySelectorAll('[data-pdo-geste]')].map((g) => ({ k: g.getAttribute('data-pdo-geste'), ok: g.getAttribute('data-pdo-ok'), raison: g.getAttribute('data-pdo-raison') || '', vers: g.getAttribute('data-pdo-vers') || '',
      dis: g.getAttribute('aria-disabled') === 'true' || g.getAttribute('data-n-indisponible') === '1' || !g.matches('button, [role="button"], a') && !g.querySelector('button, [role="button"]'), dit: (g.textContent || '').trim() })) }; };
async function ouvrirFiche(pg, cle) {
  await pg.evaluate((c) => { const e = document.querySelector(`[data-pdo-ligne="${c}"] [data-pdo-rangee]`); if (!e) return; e.scrollIntoView({ block: 'center' }); (e.matches('button,[role="button"]') ? e : e.querySelector('button,[role="button"]') || e).click(); }, cle);
  try { await pg.waitForFunction((c) => { const d = document.querySelector('[data-pdo-detail]'); return d && d.getAttribute('data-pdo-detail') === c; }, cle, { timeout: 3000 }); } catch (_) {}
  await pg.waitForTimeout(350);
  return pg.evaluate(FICHE);
}
async function fermerFiche(pg) {
  if (await pg.evaluate(() => (document.querySelector('[data-pdo]') || { getAttribute: () => '' }).getAttribute('data-pdo-volets') === '2')) return;
  // La fiche a pu se fermer seule (un geste parti) : Échap fermerait alors la feuille du PLAN — on ne l'envoie qu'à une fiche ouverte.
  await pg.waitForTimeout(400);
  if (!(await pg.evaluate(() => !!document.querySelector('[data-pdo-detail]')))) return;
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(450);
}
async function fiches(pg, cles) { const o = {}; for (const c of cles) { o[c] = await ouvrirFiche(pg, c); await fermerFiche(pg); } return o; }
const toucherFiche = async (pg, cle, k) => { await ouvrirFiche(pg, cle); await toucher(pg, `[data-pdo-detail] [data-pdo-geste="${k}"] button`); await fermerFiche(pg); };
const toucher = async (pg, sel) => { const ok = await pg.evaluate((s) => { const e = document.querySelector(s); if (!e) return false; e.scrollIntoView({ block: 'center' }); e.click(); return true; }, sel); await pg.waitForTimeout(250); return ok; };

(async () => {
  try { construire(); } catch (e) { dit(false, 'la page du banc se construit (le plan « Paires qui dorment » existe)', String(e.message).slice(0, 300)); console.log(`\n${verts} verts, ${rouges} rouges`); process.exit(1); }
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [nomV, V] of [['390', TEL], ['1512', ORDI]]) for (const sombre of [false, true]) {
      const ou = nomV + (sombre ? ' · sombre' : '');
      console.log('── ' + ou);
      // ── E : l'entrée, sur le segment « Dorment » ──
      { const { ctx, pg, erreurs } = await ouvrir(nav, V, `?porte=mix${sombre ? '&theme=dark' : ''}`);
        const r = await pg.evaluate(MESURE); const regle = await pg.evaluate(() => window.__banc.plan);
        dit(r.entree && Number(r.entree.n) === regle.n && Number(r.entree.argent) === regle.argentC && Number(r.entree.connus) === regle.connus, `E ${ou} : l'entrée sur « Dorment » — ${regle.n} paires, ${regle.argentC / 100} € d'achats connus (${regle.connus} sur ${regle.n})`, { r: r.entree, regle: { n: regle.n, a: regle.argentC, k: regle.connus } });
        dit(r.cibles.length === 0 && r.contrastes.length === 0, `D ${ou} : l'entrée — cibles ≥ 44, contrastes ≥ 4,5:1`, { c: r.cibles, k: r.contrastes });
        await pg.screenshot({ path: path.join(SHOTS, `entree-${nomV}${sombre ? '-sombre' : ''}.png`) });
        await pg.evaluate(() => { const e = document.querySelector('[data-pdo-ouvrir]'); if (e) e.scrollIntoView({ block: 'center' }); }); const bt = await pg.$('[data-pdo-ouvrir] button, button[data-pdo-ouvrir], [data-pdo-ouvrir]'); if (bt) await bt.click(); await pg.waitForTimeout(700);
        const r2 = await pg.evaluate(MESURE);
        dit(r2.feuille && r2.feuille.etat === 'lu', `E ${ou} : toucher l'entrée ouvre la feuille du plan`, r2.feuille);
        dit(erreurs.length === 0, `${ou} : aucune erreur de page`, erreurs);
        await ctx.close(); }
      // ── L, I, G, D : la feuille, porte mixte ──
      { const { ctx, pg } = await ouvrir(nav, V, `?ouvert=1&porte=mix${sombre ? '&theme=dark' : ''}`);
        const r = await pg.evaluate(MESURE); const regle = await pg.evaluate(() => window.__banc.plan);
        dit(r.tri === 'jours' && r.lignes.map((l) => l.cle).join('|') === regle.clesJours.join('|') && regle.n === 11, `L/T ${ou} : ${r.lignes.length} lignes, celles de la règle, « Plus anciens » d'abord (22 j entre ; 21 j pile et 5 j absentes)`, { vu: r.lignes.map((l) => l.id + ':' + l.jours), regle: regle.clesJours });
        const js = r.lignes.map((l) => Number(l.jours));
        dit(js.every((x, i) => i === 0 || x <= js[i - 1]), `T ${ou} : trié par jours en ligne, du plus long au plus court`, js);
        // ── S : les quatre sites ──
        const sitesVus = [...new Set(r.lignes.map((l) => l.site))].sort().join(',');
        dit(sitesVus === 'ebay,leboncoin,vestiaire,vinted' && r.lignes.every((l) => l.logo), `S ${ou} : les quatre sites dans le plan, le logo de SON site sur chaque rangée`, { sitesVus, sansLogo: r.lignes.filter((l) => !l.logo).map((l) => l.id) });
        dit(!r.lignes.some((l) => l.id === '7702'), `S ${ou} : une annonce « à confirmer » (lecture de plus de 24 h) n'est JAMAIS dans le plan`);
        // ── P : la rangée PROPRE (retour du coordinateur, 17 déc.) : aucun geste dans la liste, la raison de la porte UNE fois ──
        dit(r.lignes.every((l) => l.gestesDansListe === 0 && l.boutons <= 1), `P ${ou} : chaque rangée est propre — photo, titre, N°, site, jours, UNE fin ; aucun bouton de geste ni raison dans la liste`, r.lignes.filter((l) => l.gestesDansListe || l.boutons > 1).map((l) => ({ id: l.id, b: l.boutons, g: l.gestesDansListe })));
        dit(r.raisonsTete.length === 1 && r.raisonsTete[0] === 'pas-ouvert', `P ${ou} : le compte pas connecté (3 articles) ⇒ sa raison dite UNE fois en tête, pas sur chaque rangée`, r.raisonsTete);
        dit(r.total && !/au moins|≥|at least/i.test(r.total), `P ${ou} : l'en-tête dit le montant CONNU, la couverture dessous (jamais « au moins »)`, r.total);
        dit(V === ORDI ? r.volets === '2' : r.volets === '1', `P ${ou} : ${V === ORDI ? 'deux volets à l\'ordinateur (liste · fiche)' : 'la fiche en feuille au téléphone'}`, r.volets);
        const FX = await fiches(pg, r.lignes.map((l) => l.cle));
        for (const l of r.lignes) { const f = FX[l.cle]; l.gestes = f ? f.gestes : []; l.saisir = !!(f && f.saisir); l.lecture = f ? f.lecture : ''; l.ficheOk = !!(f && f.cle === l.cle); l.achatFiche = f ? f.achat : null; }
        dit(r.lignes.every((l) => l.ficheOk), `P ${ou} : toucher une rangée ouvre la fiche de CET article`, r.lignes.filter((l) => !l.ficheOk).map((l) => l.id));
        { const fautes = r.lignes.filter((l) => { const a = l.achatFiche, R = regle.lignes.find((x) => String(x.id) === String(l.id)); return !a || !R || a.etat !== (R.achatC != null ? 'connu' : 'inconnu') || a.lignes !== 1 || !/\p{L}/u.test(a.t) || a.t === '—'; });
          dit(fautes.length === 0, `P ${ou} : la fiche dit l’achat sur UNE ligne (« achat 45,00 € » ou « Achat inconnu »), jamais un « — » seul`, fautes.slice(0, 4).map((l) => ({ id: l.id, a: l.achatFiche }))); }
        const eb = r.lignes.find((l) => l.site === 'ebay');
        dit(eb && eb.gestes.find((g) => g.k === 'baisser').raison === 'site' && eb.gestes.find((g) => g.k === 'aussi').ok === '1', `S ${ou} : eBay — « Baisser » éteint et dit, « Publier aussi » allumé`, eb && eb.gestes);
        const x2 = regle.lignes.find((l) => l.id === '10002');
        dit(x2 && !x2.ailleurs.includes('leboncoin') && x2.ailleurs.includes('ebay'), `S ${ou} : en pause sur Leboncoin = présente — « Publier aussi » ne vise pas Leboncoin`, x2 && x2.ailleurs);
        const achats = regle.lignes.map((l) => l.achatC);
        const k = achats.findIndex((x) => x == null);
        dit(k > 0 && achats.slice(0, k).every((x, i) => i === 0 || x <= achats[i - 1]) && achats.slice(k).every((x) => x == null), `L ${ou} : l'argent qui dort d'abord (achat connu, du plus grand au plus petit), achats inconnus à la fin`, achats);
        const parId = Object.fromEntries(regle.lignes.map((l) => [l.cle, l]));
        dit(r.lignes.every((l) => { const x = parId[l.cle]; return x && String(x.jours) === l.jours && (x.achatC == null ? l.achat === '' : String(x.achatC) === l.achat) && (x.vues == null ? l.vues === '' : String(x.vues) === l.vues); }),
          `L ${ou} : chaque ligne porte SES jours, SON achat, SES vues (la règle, data-*)`);
        dit(r.lignes.filter((l) => l.achat === '').every((l) => l.saisir) && r.lignes.filter((l) => l.achat !== '').every((l) => !l.saisir), `L ${ou} : achat inconnu ⇒ « Saisir l'achat », une rangée de la fiche (et seulement là)`);
        const l1 = r.lignes.find((l) => l.id === '10001');
        dit(l1 && l1.vues === '140' && l1.favoris === '1' && l1.source === 'courbe', `L ${ou} : vues et favoris = le dernier jour LU de la courbe de SON compte (140 · 1 — pas 999 d'un autre compte)`, l1);
        const meme = r.lignes.filter((l) => l.site === 'vinted' && l.id !== '10021');
        dit(meme.length === 7 && new Set(meme.map((l) => l.cle)).size === 7 && new Set(meme.map((l) => l.achat + '/' + l.jours)).size === 7, `I ${ou} : sept paires au MÊME titre (deux comptes) ⇒ sept lignes, sept clés, chacune SES chiffres`, meme.map((l) => l.cle));
        await pg.waitForTimeout(2000);
        dit((await pg.evaluate(() => window.__gestes.length)) === 0, `G ${ou} : RIEN ne part sans son toucher (à l'arrivée et 2 s après)`);
        const A = r.lignes.filter((l) => l.compte === '111'), B = r.lignes.filter((l) => l.compte === '444');
        dit(A.every((l) => l.gestes.map((g) => g.k).join(',') === 'republier,baisser,favoris,aussi') && A.every((l) => l.gestes.find((g) => g.k === 'republier').ok === '1'), `G ${ou} : compte connecté — Republier allumé sur chaque paire`, A.map((l) => l.gestes));
        dit(B.length === 3 && B.every((l) => l.gestes.filter((g) => g.k !== 'aussi').every((g) => g.ok === '0' && g.dis)) && B.every((l) => l.lecture === 'pas-ouvert'), `G ${ou} : compte pas connecté — tout éteint dans la fiche, la raison dite dans la fiche`, B.map((l) => ({ g: l.gestes, r: l.lecture })));
        // Les gestes de CETTE ligne.
        const cible = regle.lignes.find((l) => l.compte === '111' && l.baisseC != null);
        await toucherFiche(pg, cible.cle, 'republier');
        await toucherFiche(pg, cible.cle, 'baisser');
        const f1 = regle.lignes.find((l) => l.compte === '111' && l.favoris > 0);
        await toucherFiche(pg, f1.cle, 'favoris');
        await toucherFiche(pg, B[0].cle, 'republier');
        await toucherFiche(pg, B[0].cle, 'baisser');
        const lb = regle.lignes.find((l) => l.site === 'leboncoin');
        await toucherFiche(pg, lb.cle, 'aussi');
        const g = await pg.evaluate(() => window.__gestes.slice());
        dit(JSON.stringify(g) === JSON.stringify([['republier', cible.cle, null], ['baisser', cible.cle, cible.baisseC], ['favoris', f1.cle, null], ['aussi', lb.cle, null]]),
          `G ${ou} : Republier, « Baisser à ${cible.baisseC / 100} € » (SON plancher) et Favoris appellent le geste de CETTE ligne ; un bouton éteint ne fait rien`, g);
        const noFav = r.lignes.find((l) => l.favoris === '0');
        dit(noFav && noFav.gestes.find((x) => x.k === 'favoris').raison === 'sans-favori', `G ${ou} : 0 favori lu ⇒ « Favoris » éteint (« Aucun favori »)`, noFav && noFav.gestes);
        const rD = await pg.evaluate(MESURE);
        dit(rD.cibles.length === 0, `D ${ou} : cibles ≥ 44 × 44`, rD.cibles.slice(0, 6));
        dit(rD.contrastes.length === 0, `D ${ou} : contrastes ≥ 4,5:1`, rD.contrastes.slice(0, 6));
        dit(rD.longs.length === 0, `D ${ou} : au plus 8 mots par bloc visible`, rD.longs.slice(0, 6));
        dit(rD.couleurs.length === 0 && rD.debord <= 0, `D ${ou} : ni rouge ni orange, aucun débordement`, { c: rD.couleurs.slice(0, 4), d: rD.debord });
        await pg.evaluate(() => { const f = document.querySelector('[data-pdo]'); if (f) f.scrollIntoView({ block: 'start' }); });
        await pg.waitForTimeout(200);
        if (V !== ORDI) await pg.screenshot({ path: path.join(SHOTS, `plan-${nomV}${sombre ? '-sombre' : ''}.png`) });
        // La fiche : un article sans achat, compte connecté (Republier · Baisser · Favoris · Publier aussi, « Saisir l'achat »).
        const sansAchat = regle.lignes.find((l) => l.compte === '111' && l.achatC == null) || regle.lignes[0];
        await ouvrirFiche(pg, sansAchat.cle);
        const rF = await pg.evaluate(MESURE);
        dit(rF.cibles.length === 0 && rF.contrastes.length === 0 && rF.debord <= 0, `D ${ou} : la fiche — cibles ≥ 44, contrastes, aucun débordement`, { c: rF.cibles.slice(0, 6), k: rF.contrastes.slice(0, 4), d: rF.debord });
        await pg.screenshot({ path: path.join(SHOTS, `${V === ORDI ? 'plan' : 'fiche'}-${nomV}${sombre ? '-sombre' : ''}.png`) });
        const fB = await ouvrirFiche(pg, B[0].cle) || { gestes: [] };
        await pg.screenshot({ path: path.join(SHOTS, `fiche-fermee-${nomV}${sombre ? '-sombre' : ''}.png`) });
        dit(fB.lecture === 'pas-ouvert' && fB.gestes.filter((x) => x.k !== 'aussi').every((x) => x.dis), `G ${ou} : la fiche d'un compte fermé dit SA raison et éteint ses gestes`, fB);
        await fermerFiche(pg);
        // ── T : « Argent » au toucher ──
        await toucher(pg, '[data-pdo-tri-choix="argent"]');
        const rT = await pg.evaluate(MESURE);
        dit(rT.tri === 'argent' && rT.lignes.map((l) => l.cle).join('|') === regle.cles.join('|'), `T ${ou} : « Argent » ⇒ l'ordre du plan (achat connu, du plus grand au plus petit)`, rT.lignes.map((l) => l.id));
        // ── C : « Choisir », une sélection, la série ──
        await pg.evaluate(() => { window.__gestes.length = 0; });
        await toucher(pg, '[data-pdo-choisir-bouton]');
        const rC0 = await pg.evaluate(MESURE);
        dit(rC0.lignes.length === 11 && rC0.lignes.every((l) => l.case) && rC0.serie.length === 0, `C ${ou} : « Choisir » ⇒ une case par rangée, aucune barre tant que rien n'est coché`, { cases: rC0.lignes.filter((l) => l.case).length, s: rC0.serie });
        const c1 = regle.lignes.find((l) => l.compte === '111' && l.baisseC != null), c2 = regle.lignes.find((l) => l.compte === '444'), c3 = regle.lignes.find((l) => l.site === 'ebay');
        for (const c of [c1, c2, c3]) await toucher(pg, `[data-pdo-case="${c.cle}"]`);
        const rC = await pg.evaluate(MESURE);
        const so = Object.fromEntries(rC.serie.map((x) => [x.k, x.ok]));
        dit(rC.serieCoupee.length === 0, `C ${ou} : la barre de série — aucun libellé coupé (icône + verbe court, 3 colonnes)`, rC.serieCoupee);
        dit(so.republier === 1 && so.baisser === 1 && so.aussi === 3, `C ${ou} : 3 cochées (connecté avec plancher · compte fermé · eBay) ⇒ Republier 1 · Baisser 1 · Publier aussi 3`, rC.serie);
        dit((await pg.evaluate(() => window.__gestes.length)) === 0, `C ${ou} : cocher n'envoie rien`);
        await pg.screenshot({ path: path.join(SHOTS, `choisir-${nomV}${sombre ? '-sombre' : ''}.png`) });
        await toucher(pg, '[data-pdo-serie-geste="baisser"]');
        const gC = await pg.evaluate(() => window.__gestes.slice());
        dit(JSON.stringify(gC) === JSON.stringify([['serie-baisser', c1.cle, null]]), `C ${ou} : « Baisser 1 » ⇒ la série de CETTE seule ligne (jamais le compte fermé, jamais eBay)`, gC);
        const rCD = await pg.evaluate(MESURE);
        dit(rCD.cibles.length === 0 && rCD.contrastes.length === 0 && rCD.debord <= 0, `D ${ou} : « Choisir » — cibles ≥ 44, contrastes, aucun débordement`, { c: rCD.cibles.slice(0, 6), k: rCD.contrastes.slice(0, 4), d: rCD.debord });
        await ctx.close(); }
      // ── V : l'état vide ──
      { const { ctx, pg } = await ouvrir(nav, V, `?ouvert=1&vide=1${sombre ? '&theme=dark' : ''}`);
        await pg.waitForTimeout(300);
        const etat = await pg.evaluate(() => (document.querySelector('[data-pdo]') || { getAttribute: () => '' }).getAttribute('data-pdo'));
        dit(etat === 'vide' || etat === 'passu', `V ${ou} : aucune annonce ⇒ l'état vide dit, jamais une liste vide muette`, etat);
        await pg.screenshot({ path: path.join(SHOTS, `vide-${nomV}${sombre ? '-sombre' : ''}.png`) });
        await ctx.close(); }
      // ── R : aucune extension connectée ──
      { const { ctx, pg } = await ouvrir(nav, V, `?ouvert=1&porte=non${sombre ? '&theme=dark' : ''}`);
        const r = await pg.evaluate(MESURE);
        const FR = await fiches(pg, r.lignes.map((l) => l.cle));
        for (const l of r.lignes) { const f = FR[l.cle]; l.gestes = f ? f.gestes : []; }
        dit(r.feuille && r.feuille.lectureSeule === 'pas-ouvert' && r.lignes.length === 11 && r.lignes.every((l) => l.gestes.length && l.gestes.filter((x) => x.k !== 'aussi').every((x) => x.ok === '0')) && r.lignes.every((l) => l.gestesDansListe === 0) && r.raisonsTete.length === 1,
          `R ${ou} : aucune extension connectée ⇒ UNE raison en tête, les 11 articles visibles, tous les gestes de l'extension éteints (la raison pas répétée)`, { f: r.feuille, l: r.lignes.map((l) => l.lecture) });
        await toucherFiche(pg, r.lignes[0].cle, 'republier');
        dit((await pg.evaluate(() => window.__gestes.length)) === 0, `R ${ou} : toucher un geste éteint n'envoie rien`);
        dit(r.contrastes.length === 0 && r.longs.length === 0, `D ${ou} : lecture seule — contrastes, 8 mots`, { k: r.contrastes.slice(0, 4), l: r.longs.slice(0, 4) });
        await pg.screenshot({ path: path.join(SHOTS, `lecture-seule-${nomV}${sombre ? '-sombre' : ''}.png`) });
        await ctx.close(); }
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${verts} verts, ${rouges} rouges — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
