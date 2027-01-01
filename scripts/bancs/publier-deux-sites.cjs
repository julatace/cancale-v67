// ═══════════════════════════════════════════════════════════
//  BANC — « PUBLIER SUR 2 SITES » : VINTED ET eBAY, DEUX COLONNES, CHAQUE SITE INDÉPENDANT (23 déc., lot publier-deux-sites)
//  Julien : « publier à la fois en même temps sur eBay et sur Vinted… si c'est pas bon sur Vinted, je publie quand même sur
//  eBay… attendre pour Vinted si l'extension n'est pas encore connectée » ; « voir le déroulé pour les deux ».
//  Construit outils/publier-deux-sites/banc.jsx (esbuild, hors paquet de prod) : le VRAI formulaire src/publier/PublierDeuxSites.jsx
//  et les VRAIES règles (src/publier/deuxSites.js, src/atelier/publier.js, la règle de la file `faDemande`). eBay SIMULÉ : aucun appel
//  réel, aucune annonce de test. Mesures sur des data-* et des nombres (jamais un libellé). Un scénario par cas :
//   A. les deux OK : « Appliquer aussi » (titre coupé à 80, état, marque, prix), aperçu des deux, UNE demande Vinted, UN brouillon et
//      UNE mise en ligne eBay (titre ≤ 80, état eBay, SA catégorie, livraison jamais gratuite) ; Vinted « en ligne » SEULEMENT relue ;
//   B. Vinted refusé (la file refuse l'écriture) / eBay OK : eBay en ligne quand même, Vinted « refusé » + motif + « Réessayer » ;
//      B2. un champ Vinted manque (taille) : Vinted retenu, champ nommé, rien envoyé pour lui, eBay part ;
//   C. extension absente : Vinted ENREGISTRÉ (attendre), « en attente », jamais « en ligne » ; eBay part ;
//   D. double clic (annonce neuve) : UN article créé, UNE demande, UN brouillon ; réseau coupé côté eBay ⇒ « Vérifier » ⇒ une seule
//      annonce eBay ; la feuille rouverte revient sur le suivi, rien ne repart ;
//   E. champ eBay requis manquant (Pointure EU) : eBay bloqué AVANT envoi, le champ NOMMÉ ; Vinted part seul ;
//   F. offre Gratuit : eBay verrouillé (hors offre), aucun appel eBay ;
//   G. eBay fermé au client (« Bientôt ») : case éteinte, aucun appel eBay ; le propriétaire, lui, l'a.
//  + cibles ≥ 44, aucun débordement, ni orange ni violet, un seul plein. 390 tactile et 1512, clair et sombre (captures : SHOTS).
//  `--prouve` : chaque mutation de MUTATIONS doit faire rougir le banc.
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules'), path.join(RACINE, '..', '..', '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || 8971;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-deux-sites');
const DOSSIER = path.join(os.tmpdir(), 'banc-publier-deux-sites-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const MUTATIONS = {   // [fichier, [[avant, après], …]]
  'ebay-attend-vinted': ['src/publier/PublierDeuxSites.jsx', [["partent.includes('vinted') ? envoyerVinted(plans.vinted.quoi === 'file') : Promise.resolve(null),", "partent.includes('vinted') ? await envoyerVinted(plans.vinted.quoi === 'file').then((r) => { if (!r.ok) throw new Error('vinted'); return r; }) : Promise.resolve(null),"]]],
  'en-ligne-sans-relecture': ['src/publier/deuxSites.js', [["if (e.etat === 'cours') return 'cours';", "if (e.etat === 'cours') return 'enligne';"]]],
  'file-ignoree': ['src/publier/deuxSites.js', [["if (site === 'vinted' && v.plusTard) return { quoi: 'file', raison: str(v.verdict && v.verdict.raison) };", '']]],
  'double-envoi': ['src/publier/deuxSites.js', [['if (en.has(k)) return false;', '']]],
  'champ-ebay-ignore': ['src/publier/deuxSites.js', [["else for (const c of champsEbay) if (c && c.requis && !str((e.aspects || {})[c.nom])) out.push({ champ: 'aspect', nom: c.nom, etape: 'specificites' });", '']]],
  'offre-ignoree': ['src/publier/PublierDeuxSites.jsx', [['const verrou = (site) => verrouOffre(plateformeDansOffre, plan, site, uid[site], venteHorsPlanUid);', "const verrou = () => '';"]]],
  'ferme-ignore': ['src/publier/PublierDeuxSites.jsx', [['const ouvert = (site) => !po.estBientot(site);', 'const ouvert = () => true;']]],
  'titre-ebay-long': ['src/publier/deuxSites.js', [['if (s.length <= TITRE_MAX_EBAY) return { titre: s, tronque: false };', 'return { titre: s, tronque: false };']]],
};

function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plug = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /agir[\\/]porte\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'atelier-publier', 'porte-banc.js') }));
    if (mutation) {
      const [fichier, paires] = MUTATIONS[mutation];
      const re = new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$');
      b.onLoad({ filter: re }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 50)); s = s.split(de).join(vers); } return { contents: s, loader: 'jsx' }; });
    }
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'publier-deux-sites', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'publier-deux-sites', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/') || u.startsWith('/api/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// ── Les mesures visuelles ──
// Cible : 44 au doigt, 32 à la souris (le `compact` de NATIF.md ; la refonte de l'ordinateur du 26 déc. pose 36 aux champs et à la
// croix des feuilles quand le pointeur est fin, 44 dès qu'il est au doigt : src/natif/refonte-reglages.css).
const CIBLES = () => { const out = []; const box = document.querySelector('[data-p2]'); if (!box) return ['pas de feuille'];
  const MIN = matchMedia('(hover: none), (pointer: coarse)').matches ? 44 : 32;
  for (const el of box.querySelectorAll('button, [role="tab"], select, input:not([type="checkbox"]), textarea, a')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
    if (b.height < MIN - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const TEINTES = () => { const mal = []; const box = document.querySelector('[data-p2]'); if (!box) return ['pas de feuille'];
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 38) || (h >= 260 && h <= 320); };
  for (const el of box.querySelectorAll('*')) { if (el.tagName === 'IMG' || el.closest('svg, .n-logo-site, [data-site]')) continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + String(el.className || el.tagName).slice(0, 30)); }
  return [...new Set(mal)].slice(0, 6); };
const DEBORD = () => { const f = document.querySelector('.p2-feuille .n-feuille-corps'); return f ? f.scrollWidth - f.clientWidth : 0; };
const PLEINS = () => [...document.querySelectorAll('[data-p2] [data-n-variante="plein"], [data-p2] .n-bouton-plein')].filter((e) => e.getBoundingClientRect().width > 0).length;
async function visuels(page, nom) {
  dit(!(await page.evaluate(CIBLES)).length, `${nom} : cibles ≥ 44 au doigt, ≥ 32 à la souris`, await page.evaluate(CIBLES));
  dit((await page.evaluate(DEBORD)) <= 0, `${nom} : aucun débordement`, await page.evaluate(DEBORD));
  dit(!(await page.evaluate(TEINTES)).length, `${nom} : ni orange ni violet`, await page.evaluate(TEINTES));
  dit((await page.evaluate(PLEINS)) <= 1, `${nom} : un seul plein`, await page.evaluate(PLEINS));
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const etat = (page) => page.evaluate(() => ({ fileMises: window.__fileMises, ebay: window.__ebay, crees: window.__crees, lancees: window.__lancees, skus: [...window.__ebaySkus],
  mots: Object.fromEntries([...document.querySelectorAll('[data-p2-suivi]')].map((e) => [e.getAttribute('data-p2-suivi'), e.getAttribute('data-p2-mot')])),
  vue: (document.querySelector('[data-p2]') || {}).getAttribute ? document.querySelector('[data-p2]').getAttribute('data-p2') : '' }));

async function page0(nav, { largeur = 390, tactile = true, sombre = false, query = '' } = {}) {
  const ctx = await nav.newContext({ viewport: { width: largeur, height: largeur > 900 ? 900 : 844 }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1 });
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  await page.goto(`http://127.0.0.1:${PORT}/?${sombre ? 'theme=dark&' : ''}${query}`);
  await page.waitForSelector('[data-banc-pret]');
  return { ctx, page, erreurs };
}
async function ouvrir(page, { porte = { 'vinted:111': true, 'ebay:principal': true }, proprio = true, plan = null, article = true, sites = ['vinted', 'ebay'], ouvertes = null } = {}) {
  await page.evaluate(({ porte, proprio, plan, article, sites, ouvertes }) => { window.__poserPorte(porte); window.__proprio(proprio); if (ouvertes) window.__ouvertesServeur(ouvertes); window.__plan = plan;
    window.__ouvrir({ article: article ? { id: 'p2art214' } : null, sites, depuis: 'creer', sourceRect: { x: 10, y: 20, width: 48, height: 48 } }); }, { porte, proprio, plan, article, sites, ouvertes });
  await page.waitForSelector('[data-p2]');
  await attendre(150);
}
const clic = async (page, sel) => { try { await page.click(sel, { force: true, timeout: 6000 }); } catch (e) { dit(false, 'clic sur ' + sel, String(e.message || e).split('\n')[0]); } await attendre(80); };
const allerA = async (page, etape) => { await clic(page, `[data-p2-pas="${etape}"] button`); };
// Remplit le côté eBay depuis Vinted par « Appliquer aussi » et choisit SA catégorie.
async function remplirEbay(page) {
  await allerA(page, 'titre');
  await clic(page, '[data-p2-champ="vinted-titre"] [data-p2-aussi="ebay"]');
  await allerA(page, 'specificites');
  await page.evaluate(() => { const t = document.querySelector('[data-p2-onglet="ebay"]'); if (t) t.click(); });
  // (1er janv. 2027) la meilleure catégorie est DÉJÀ choisie, « à vérifier » ; son toucher la confirme.
  await page.waitForSelector('[data-cve-choisie="15709"]', { timeout: 6000 }).catch(() => {});
  dit(!!(await page.$('[data-cve-choisie="15709"][data-cve-verifier="1"]')), 'catégorie eBay choisie d’avance, dite « à vérifier »');
  await clic(page, '[data-cve-cat="15709"]');
  await page.waitForSelector('[data-p2-aspect="Marque"]', { timeout: 4000 }).catch(() => {});
  await page.evaluate(() => { const t = document.querySelector('[data-p2-onglet="vinted"]'); if (t) t.click(); });
  await attendre(60);
  await clic(page, '[data-p2-champ="vinted-etat"] [data-p2-aussi="ebay"]');
  await clic(page, '[data-p2-champ="vinted-marque"] [data-p2-aussi="ebay"]');
  await allerA(page, 'prix');
  await clic(page, '[data-p2-champ="vinted-prix"] [data-p2-aussi="ebay"]');
  await allerA(page, 'apercu');
}
const publier = (page) => clic(page, '[data-p2-publier]');

async function scenarios(nav, { captures = false } = {}) {
  const bloc = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' : le scénario a planté', String(e.message || e).split('\n')[0]); } };
  // ── A. les deux OK ──
  await bloc('scénario 0', async () => { const { ctx, page, erreurs } = await page0(nav);
    await ouvrir(page);
    await allerA(page, 'titre');
    if (captures) await page.screenshot({ path: path.join(SHOTS, 'tel-vinted.png') });
    // (1er janv. 2027) le titre se lit EN ENTIER au téléphone (il était coupé sur une ligne)
    const tt = await page.evaluate(() => { const e = document.querySelector('#p2-vinted-titre'); return e ? { sw: e.scrollWidth - e.clientWidth, sh: e.scrollHeight - e.clientHeight, n: e.value.length } : null; });
    dit(tt && tt.n > 60 && tt.sw <= 1 && tt.sh <= 2, 'A 390 : le titre entier est visible dans son champ', tt);
    await remplirEbay(page);
    const ap = await page.evaluate(() => ({ plans: Object.fromEntries([...document.querySelectorAll('[data-p2-apercu]')].map((e) => [e.getAttribute('data-p2-apercu'), e.getAttribute('data-p2-plan')])),
      bouton: (document.querySelector('[data-p2-publier]') || {}).getAttribute ? document.querySelector('[data-p2-publier]').getAttribute('data-p2-publier') : '' }));
    dit(ap.plans.vinted === 'maintenant' && ap.plans.ebay === 'maintenant' && ap.bouton === 'deux', 'A : aperçu, bouton « Publier sur 2 sites »', ap);
    await page.evaluate(() => { const t = document.querySelector('[data-p2-onglet="ebay"]'); if (t) t.click(); });
    await attendre(80);
    if (captures) await page.screenshot({ path: path.join(SHOTS, 'tel-ebay-apercu.png') });
    await allerA(page, 'specificites'); await page.evaluate(() => { const t = document.querySelector('[data-p2-onglet="ebay"]'); if (t) t.click(); }); await attendre(80);
    if (captures) await page.screenshot({ path: path.join(SHOTS, 'tel-ebay.png') });
    await visuels(page, 'A 390 formulaire');
    await allerA(page, 'apercu');
    await publier(page);
    await page.waitForSelector('[data-p2="suivi"]', { timeout: 4000 }).catch(() => {});
    let e = await etat(page);
    const prep = e.ebay.find((x) => x.quoi === 'preparer') || {};
    dit(e.fileMises.length === 1 && e.fileMises[0].site === 'vinted' && !e.fileMises[0].attendre, 'A : UNE demande Vinted, partie maintenant', e.fileMises);
    dit(e.ebay.filter((x) => x.quoi === 'preparer').length === 1 && e.ebay.filter((x) => x.quoi === 'publier').length === 1, 'A : UN brouillon et UNE mise en ligne eBay', e.ebay);
    dit(typeof prep.titre === 'string' && prep.titre.length > 0 && prep.titre.length <= 80, 'A : titre eBay ≤ 80 (coupé par « Appliquer aussi »)', prep.titre && prep.titre.length);
    dit(prep.etatEbay === '3000' && prep.categorie === '15709' && prep.aspects && prep.aspects.Marque === 'Nike' && prep.prix === 65, 'A : état eBay, SA catégorie, marque, prix recopiés', prep);
    dit(!prep.cles.some((k) => /livraison|gratuit|shipping|etiquette/i.test(k)), 'A : aucune livraison gratuite ni étiquette envoyée', prep.cles);
    dit(e.mots.ebay === 'enligne', 'A : eBay « en ligne » (ItemID rendu)', e.mots);
    dit(e.mots.vinted !== 'enligne', 'A : Vinted PAS « en ligne » avant relecture', e.mots);
    dit(e.lancees.length === 1 && e.lancees[0].sites.vinted === 'maintenant' && e.lancees[0].sites.ebay === 'maintenant' && e.lancees[0].sourceRect && e.lancees[0].numero === '214', 'A : « vrm:publication-lancee » émis une fois (sourceRect, N°)', e.lancees);
    // L'extension publie : la tâche « fait » ⇒ encore pas « en ligne » ; relue dans le dressing ⇒ « en ligne ».
    await page.evaluate(() => { const k = Object.keys(window.__file.jobs)[0]; window.__file.jobs[k] = { ...window.__file.jobs[k], etat: 'fait', id: '7000000214' }; window.__signal(); });
    await attendre(300); e = await etat(page);
    dit(e.mots.vinted === 'cours', 'A : Vinted publiée, pas relue ⇒ « en cours »', e.mots);
    await page.evaluate(() => { window.__vus.vinted = ['7000000214']; window.__signal(); });
    await attendre(400); e = await etat(page);
    dit(e.mots.vinted === 'enligne', 'A : Vinted relue ⇒ « en ligne »', e.mots);
    await visuels(page, 'A 390 suivi');
    dit(!erreurs.length, 'A : aucune erreur de page', erreurs);
    await ctx.close(); });

  // ── B. Vinted refusé, eBay OK ──
  await bloc('scénario 1', async () => { const { ctx, page, erreurs } = await page0(nav);
    await ouvrir(page); await remplirEbay(page);
    await page.evaluate(() => { window.__fileReponse = { ok: false, raison: 'ecriture' }; });
    await publier(page);
    await page.waitForSelector('[data-p2="suivi"]', { timeout: 4000 }).catch(() => {});
    await attendre(200);
    const e = await etat(page);
    const g = await page.evaluate(() => ({ motif: !!document.querySelector('[data-p2-motif="vinted"]'), reessayer: !!document.querySelector('[data-p2-reessayer="vinted"]') }));
    dit(e.mots.ebay === 'enligne' && e.ebay.filter((x) => x.quoi === 'publier').length === 1, 'B : Vinted refusé, eBay publié quand même', e);
    dit(e.mots.vinted === 'refus' && g.motif && g.reessayer, 'B : Vinted « refusé », motif et « Réessayer »', { mots: e.mots, g });
    dit(!erreurs.length, 'B : aucune erreur de page', erreurs);
    await ctx.close(); });
  // ── B2. un champ Vinted manque ──
  await bloc('scénario 2', async () => { const { ctx, page } = await page0(nav, { query: 'taille=vide' });
    await ouvrir(page); await remplirEbay(page);
    const ap = await page.evaluate(() => ({ plan: document.querySelector('[data-p2-apercu="vinted"]') && document.querySelector('[data-p2-apercu="vinted"]').getAttribute('data-p2-plan'),
      nomme: [...document.querySelectorAll('[data-p2-manque-liste="vinted"] [data-p2-completer]')].map((x) => x.getAttribute('data-p2-completer')), bouton: document.querySelector('[data-p2-publier]').getAttribute('data-p2-publier') }));
    dit(ap.plan === 'bloque' && ap.nomme.includes('taille') && ap.bouton === 'ebay', 'B2 : Vinted retenu, « taille » nommée, le bouton publie eBay seul', ap);
    await publier(page); await attendre(300);
    const e = await etat(page);
    dit(!e.fileMises.length && e.ebay.filter((x) => x.quoi === 'publier').length === 1, 'B2 : rien envoyé pour Vinted, eBay parti', e);
    await ctx.close(); });

  // ── C. extension absente : Vinted en attente ──
  await bloc('scénario 3', async () => { const { ctx, page, erreurs } = await page0(nav);
    await ouvrir(page, { porte: { 'ebay:principal': true } }); await remplirEbay(page);
    const ap = await page.evaluate(() => ({ plan: document.querySelector('[data-p2-apercu="vinted"]').getAttribute('data-p2-plan'), bouton: document.querySelector('[data-p2-publier]').getAttribute('data-p2-publier') }));
    dit(ap.plan === 'file' && ap.bouton === 'deux', 'C : Vinted « attend l’extension », eBay prêt', ap);
    await publier(page);
    await page.waitForSelector('[data-p2="suivi"]', { timeout: 4000 }).catch(() => {}); await attendre(200);
    const e = await etat(page);
    dit(e.fileMises.length === 1 && e.fileMises[0].attendre === true, 'C : Vinted ENREGISTRÉ dans la file (attend l’extension)', e.fileMises);
    dit(e.mots.vinted === 'file' && e.mots.ebay === 'enligne', 'C : Vinted « en attente » (jamais « en ligne »), eBay en ligne', e.mots);
    dit(!erreurs.length, 'C : aucune erreur de page', erreurs);
    await ctx.close(); });

  // ── D. double clic (annonce neuve), réseau coupé côté eBay, retour ──
  await bloc('scénario 4', async () => { const { ctx, page, erreurs } = await page0(nav, { query: 'article=non', largeur: 1512, tactile: false });
    await ouvrir(page, { article: false });
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    await page.setInputFiles('[data-na-source-galerie]', [{ name: 'a.png', mimeType: 'image/png', buffer: png }, { name: 'b.png', mimeType: 'image/png', buffer: png }]);
    await attendre(200);
    await allerA(page, 'titre');
    await page.fill('#p2-vinted-titre', 'Adidas Samba OG noire 43'); await page.fill('#p2-vinted-description', 'Paire neuve jamais portée, boîte.');
    await clic(page, '[data-p2-champ="vinted-titre"] [data-p2-aussi="ebay"]');
    await allerA(page, 'specificites');
    await page.fill('#p2-vinted-categorie', 'Hommes > Chaussures > Baskets'); await page.fill('#p2-vinted-marque', 'Adidas'); await page.fill('#p2-vinted-taille', '43');
    await page.selectOption('#p2-vinted-etat', 'Neuf sans étiquette'); await page.selectOption('#p2-vinted-couleur', 'Noir'); await page.selectOption('#p2-vinted-colis', 'moyen');
    await page.waitForSelector('[data-cve-choisie="15709"]', { timeout: 6000 }).catch(() => {}); await clic(page, '[data-cve-cat="15709"]');
    await page.waitForSelector('[data-p2-aspect="Marque"]', { timeout: 4000 }).catch(() => {});
    await clic(page, '[data-p2-champ="vinted-etat"] [data-p2-aussi="ebay"]'); await clic(page, '[data-p2-champ="vinted-marque"] [data-p2-aussi="ebay"]');
    if (captures) await page.screenshot({ path: path.join(SHOTS, 'ordi-deux-colonnes.png') });
    await visuels(page, 'D 1512 deux colonnes');
    // (1er janv. 2027) tous les champs montrés sont remplis, le prix (étape suivante) manque : il est NOMMÉ, jamais « des champs »
    const pn = await page.evaluate(() => [...document.querySelectorAll('[data-p2-plan-ligne]')].map((e) => ({ s: e.getAttribute('data-p2-plan-ligne'), n: e.getAttribute('data-p2-plan-noms'), t: e.textContent })));
    dit(pn.length === 2 && pn.every((x) => x.n === '1' && /Prix/.test(x.t)), 'D 1512 : ce qui manque est nommé (le prix)', pn);
    await allerA(page, 'prix'); await page.fill('#p2-vinted-prix', '80'); await clic(page, '[data-p2-champ="vinted-prix"] [data-p2-aussi="ebay"]');
    await allerA(page, 'apercu');
    if (captures) await page.screenshot({ path: path.join(SHOTS, 'apercu-final.png') });
    await page.evaluate(() => { window.__ebayReponses = [{ etat: 'incertain' }]; });
    await page.evaluate(() => { const b = document.querySelector('[data-p2-publier]'); b.click(); b.click(); b.click(); });
    await page.waitForSelector('[data-p2="suivi"]', { timeout: 5000 }).catch(() => {}); await attendre(300);
    let e = await etat(page);
    dit(e.crees.length === 1, 'D : double clic ⇒ UN article créé', e.crees);
    dit(e.fileMises.length === 1 && e.ebay.filter((x) => x.quoi === 'preparer').length === 1, 'D : double clic ⇒ UNE demande Vinted, UN brouillon eBay', { file: e.fileMises.length, ebay: e.ebay });
    dit(e.mots.ebay === 'geste' && (await page.$('[data-p2-reessayer="ebay"]')), 'D : réseau coupé ⇒ eBay « Vérifier »', e.mots);
    await page.evaluate(() => { const b = document.querySelector('[data-p2-reessayer="ebay"]'); b.click(); b.click(); });
    await attendre(400); e = await etat(page);
    dit(e.mots.ebay === 'enligne' && e.skus.length === 1 && e.ebay.filter((x) => x.quoi === 'preparer').length === 2, 'D : « Vérifier » ⇒ une seule annonce eBay (même brouillon)', { skus: e.skus, ebay: e.ebay });
    // Retour : la feuille rouverte sur le même article revient sur le suivi, rien ne repart.
    const id = Object.keys(await page.evaluate(() => window.__store.vrm_fiches_neuves))[0];
    await page.evaluate((id) => { window.__ouvrir({ article: { id }, sites: ['vinted', 'ebay'], depuis: 'fiche' }); }, id);
    await attendre(300); const e2 = await etat(page);
    dit(e2.vue === 'suivi' && e2.fileMises.length === 1 && e2.ebay.filter((x) => x.quoi === 'publier').length === 2, 'D : rouverte ⇒ le suivi, rien ne repart', { vue: e2.vue, file: e2.fileMises.length });
    dit(!erreurs.length, 'D : aucune erreur de page', erreurs);
    await ctx.close(); });

  // ── E. champ eBay requis manquant ──
  await bloc('scénario 5', async () => { const { ctx, page } = await page0(nav, { query: 'pointure=requise' });
    await ouvrir(page); await remplirEbay(page);
    const ap = await page.evaluate(() => ({ plan: document.querySelector('[data-p2-apercu="ebay"]').getAttribute('data-p2-plan'),
      nomme: [...document.querySelectorAll('[data-p2-manque-liste="ebay"] [data-p2-completer]')].map((x) => x.getAttribute('data-p2-completer') + ':' + x.textContent), bouton: document.querySelector('[data-p2-publier]').getAttribute('data-p2-publier') }));
    dit(ap.plan === 'bloque' && ap.nomme.some((x) => /^aspect:Technologie de semelle$/.test(x)) && ap.bouton === 'vinted', 'E : eBay bloqué avant envoi, le champ sans équivalent nommé', ap);
    dit(!ap.nomme.some((x) => /Pointure EU/.test(x)), 'E : la pointure de Vinted remplit « Pointure EU » toute seule', ap.nomme);
    await publier(page); await attendre(300);
    const e = await etat(page);
    dit(!e.ebay.length && e.fileMises.length === 1, 'E : aucun appel eBay, Vinted parti seul', e);
    await ctx.close(); });

  // ── F. offre Gratuit ──
  await bloc('scénario 6', async () => { const { ctx, page } = await page0(nav);
    await ouvrir(page, { plan: 'gratuit' });
    const c = await page.evaluate(() => ({ verrou: document.querySelector('[data-p2-case="ebay"]').getAttribute('data-p2-verrou'), coche: document.querySelector('[data-p2-case="ebay"] input').checked }));
    dit(c.verrou === 'offre' && !c.coche, 'F : Gratuit ⇒ eBay hors offre, pas coché', c);
    await allerA(page, 'apercu'); await publier(page); await attendre(300);
    const e = await etat(page);
    dit(!e.ebay.length, 'F : aucun appel eBay', e.ebay);
    // (1er janv. 2027) rien demandé à eBay ⇒ jamais « eBay a refusé »
    const pp = await page.evaluate(() => { const e = document.querySelector('[data-p2-suivi="ebay"]'); return e ? { q: (e.querySelector('[data-p2-pas-parti]') || { getAttribute: () => '' }).getAttribute('data-p2-pas-parti'), t: e.textContent } : null; });
    dit(!pp || (pp.q === 'verrou' && !/refus/i.test(pp.t)), 'F : le suivi dit que rien n’est parti sur eBay, jamais « eBay a refusé »', pp);
    await ctx.close(); });

  // ── G. eBay fermé au client ──
  // (28 déc.) Depuis le 24 déc. (ebay-lancement), eBay est ouvert à TOUS (api/_lib/plateformes-ouvertes.js, PLATEFORMES_POUR_TOUS) :
  // G0 un client a la case eBay ouverte ; G la porte « Bientôt » se joue par ce que le serveur dit fermé pour sa session.
  await bloc('scénario 7a', async () => { const { ctx, page } = await page0(nav);
    await ouvrir(page, { proprio: false });
    const c = await page.evaluate(() => ({ ferme: document.querySelector('[data-p2-case="ebay"]').getAttribute('data-p2-ferme'), coche: document.querySelector('[data-p2-case="ebay"] input').checked }));
    dit(c.ferme !== '1' && c.coche, 'G0 : client, eBay ouvert à tous ⇒ case eBay ouverte et cochée', c);
    await ctx.close(); });
  await bloc('scénario 7', async () => { const { ctx, page } = await page0(nav);
    await ouvrir(page, { proprio: false, ouvertes: ['vinted'] });
    const c = await page.evaluate(() => ({ ferme: document.querySelector('[data-p2-case="ebay"]').getAttribute('data-p2-ferme'), coche: document.querySelector('[data-p2-case="ebay"] input').checked, vinted: document.querySelector('[data-p2-case="vinted"] input').checked }));
    dit(c.ferme === '1' && !c.coche && c.vinted, 'G : client ⇒ eBay « Bientôt », pas coché ; Vinted l’est', c);
    await allerA(page, 'apercu'); await publier(page); await attendre(300);
    const e = await etat(page);
    dit(!e.ebay.length && e.fileMises.length === 1, 'G : aucun appel eBay, Vinted parti', e);
    // (1er janv. 2027) rien demandé à eBay ⇒ jamais « eBay a refusé »
    const pp = await page.evaluate(() => { const e = document.querySelector('[data-p2-suivi="ebay"]'); return e ? { q: (e.querySelector('[data-p2-pas-parti]') || { getAttribute: () => '' }).getAttribute('data-p2-pas-parti'), t: e.textContent } : null; });
    dit(!pp || (pp.q === 'ferme' && !/refus/i.test(pp.t)), 'G : le suivi dit que rien n’est parti sur eBay, jamais « eBay a refusé »', pp);
    await ctx.close(); });
  // ── Sombre, 390 ──
  await bloc('scénario 8', async () => { const { ctx, page } = await page0(nav, { sombre: true });
    await ouvrir(page); await remplirEbay(page);
    await visuels(page, 'sombre 390 aperçu');
    await ctx.close(); });
}

(async () => {
  const serveur = await servir();
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    if (!PROUVE) {
      await construire(null);
      await scenarios(nav, { captures: true });
      console.log(`\n${rouges ? '❌' : '✅'} publier-deux-sites : ${verts} verts, ${rouges} rouges · captures : ${SHOTS}`);
    } else {
      let ok = true;
      for (const m of Object.keys(MUTATIONS)) {
        rouges = 0; verts = 0;
        try { await construire(m); await scenarios(nav); } catch (e) { rouges++; }
        console.log(`  ${rouges ? '✅ rougit' : '❌ RESTE VERT'} — mutation ${m} (${rouges} rouges)`);
        if (!rouges) ok = false;
      }
      rouges = ok ? 0 : 1;
      console.log(ok ? '\n✅ toutes les mutations rougissent' : '\n❌ une mutation reste verte');
    }
  } finally { await nav.close(); serveur.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
