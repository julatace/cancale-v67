// ═══════════════════════════════════════════════════════════
//  BANC — PUBLIER UN ARTICLE PAS ENCORE POSTÉ (14 déc., lot publier-article ; docs/passation/2026-12-14-publier-un-article.md)
//  Julien : « on appuie sur publier, on choisit la plateforme et après on choisit catégorie et tout, exactement comme pour
//  Vinted … dès que l'extension est allumée, ça publie … Il suffit de dire : l'extension n'est pas allumée mais je peux
//  enregistrer ça si tu le veux. … que l'on ne fasse pas une action et que l'on se dise c'est bizarre, rien ne s'est passé. »
//  Deux pages construites par esbuild (hors paquet de prod), base INVENTÉE, aucune donnée réelle :
//   · outils/en-attente/banc.jsx    — le VRAI dossier « En attente » (src/enAttente/EnAttente.jsx) ;
//   · outils/atelier-publier/banc.jsx — le VRAI atelier, la VRAIE fiche et le VRAI src/atelier/Publier.jsx ; derrière la file
//     `vrm_aussi_file`, le VRAI fond de l'extension (background.js dans une VM, scripts/_fond-vm.cjs) : la page écrit la file par
//     la vraie règle (`faDemande`, `faAnnuler`), le banc fait tourner `aussiFileTick` du fond, la page relit.
//  Mesures (data-* et nombres, jamais un libellé) :
//   E. « En attente » : le bouton plein d'un article pas encore posté est « Publier » ; il ouvre l'atelier sur CET article (vue publier) ;
//   A. extension CONNECTÉE : la fiche complète (titre, catégorie, 2e couleur, matière, colis) ⇒ enregistrée ⇒ « Où vendre » ⇒
//      « Publier » ⇒ un mot en tête (rien de muet) ⇒ « Envoyé à l'extension » ⇒ le fond publie (une fois) ⇒ « En cours » ⇒ lue ⇒
//      « En ligne » + « Voir » (le lien de l'annonce, par SON identifiant) ;
//   B. extension ÉTEINTE : le compte reste choisissable « plus tard », eBay éteint (son API), « L'extension n'est pas allumée » dit,
//      « Enregistrer pour plus tard » ⇒ UNE tâche en base ⇒ « Enregistré » (+ Annuler) ⇒ l'extension s'allume ⇒ RIEN ne part seul
//      (15 déc., docs/passation/2026-12-15-publier-prepare-robot.md : une tâche « pour plus tard » attend SON « Publier » au robot) ⇒
//      SON « Publier » au robot (le vrai `prRobotOui` du fond, compte de l'onglet) ⇒ publiée UNE fois ⇒ « En ligne » ; jamais deux ;
//   C. REFUS du site : la phrase, la raison PRÉCISE rendue par l'extension, et UN geste (« Remettre ») ;
//   D. ANNULER une publication pas partie : la tâche passe « annulée » (par lui), le site sort du suivi, le fond ne publie RIEN ;
//   + cibles ≥ 44, aucun débordement, ni orange ni violet, aucune erreur de page. 390 tactile (sombre, clair) et 1512 (sombre).
//  `--prouve` : mutations ⇒ le banc DOIT rougir.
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
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const PORT = Number(process.env.BANC_PORT) || 8971;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-article');
const DOSSIER = path.join(os.tmpdir(), 'banc-publier-article-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(path.join(DOSSIER, 'a'), { recursive: true }); fs.mkdirSync(path.join(DOSSIER, 'e'), { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

const MUTATIONS = {   // [fichier, [[avant, après], …]] — chaque remplacement doit s'appliquer
  'plus-tard-refuse': ['src/atelier/publier.js', [["if (!v || v.ok || site === 'ebay' || !SITES_PUB.includes(site)) return false;", 'return false;']]],
  'toucher-muet': ['src/atelier/Publier.jsx', [["setDit(pt && pt === choisis.filter((x) => !av[x]).length ? tr(TEL('atvp.ditEnregistre')) : pt ? tr(TEL('atvp.ditEnvoyePlusTard'), { n: pt }) : tr('atvp.ditEnvoye'));", '']]],
  'plus-tard-dit-envoye': ['src/atelier/publier.js', [["if (t.etat === 'attente' && t.attendre === true) return { etat: 'file', code: Number(t.confirme) > 0 ? 'accord' : 'plustard' };", '']]],
  // (20 déc.) LE FOND : une tâche « pour plus tard » prise sans SON accord au robot ⇒ « rien ne part seul » doit rougir.
  'part-seule': ['vinted-sync-extension/background.js', [["j.etat === 'attente' && !(j.attendre === true && !(Number(j.confirme) > 0))).sort(", "j.etat === 'attente').sort("]]],
  'annuler-sans-ecrire': ['src/atelier/Publier.jsx', [["if (t) { const r = await annulerFileAussi(M, [faCle(site, fiche.numero, cle)]);", 'if (false) { const r = await annulerFileAussi(M, [faCle(site, fiche.numero, cle)]);']]],
  'sans-lien-voir': ['src/atelier/publier.js', [["  const t = tache || {};\n  if (site === 'ebay') {", "  const t = tache || {}; return '';\n  if (site === 'ebay') {"]]],
  'fiche-incomplete': ['src/atelier/Atelier.jsx', [["{lignePuces('matiere', tr('atv.champ.matiere'), MATIERES_BASE, { facultatif: true })}", '']]],
  'entree-absente': ['src/enAttente/EnAttente.jsx', [["onClick={() => ouvrirPublier(f, 'publier')} attrs={{ 'data-ea-publier': f.numero }}", "onClick={poste} attrs={{ 'data-ea-publier': f.numero }}"]]],
  'precis-tu': ['src/atelier/Publier.jsx', [["{precis ? <small className=\"atvp-raison atvp-precis\" data-atvp-precis=\"\">{precis}</small> : null}", '']]],
};

function plug(mutation, enAttente) {
  return { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    if (!enAttente) b.onResolve({ filter: /agir[\\/]porte\.js$/ }, (a) => (/src[\\/]atelier[\\/]Publier\.jsx$/.test(a.importer) ? { path: path.join(RACINE, 'outils', 'atelier-publier', 'porte-banc.js') } : undefined));
    if (mutation && !MUTATIONS[mutation][0].startsWith('vinted-sync-extension/')) {
      const [fichier, paires] = MUTATIONS[mutation];
      const re = new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$');
      b.onLoad({ filter: re }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 50)); s = s.split(de).join(vers); } return { contents: s, loader: 'jsx' }; });
    }
  } };
}
// Le fond (background.js) exécuté par la VM : le vrai fichier, ou sa copie MUTÉE (`--prouve`, mutation du fond).
let SRC_FOND = path.join(RACINE, 'vinted-sync-extension/background.js');
async function construire(mutation) {
  SRC_FOND = path.join(RACINE, 'vinted-sync-extension/background.js');
  if (mutation && MUTATIONS[mutation][0].startsWith('vinted-sync-extension/')) {
    let s = fs.readFileSync(SRC_FOND, 'utf8');
    for (const [de, vers] of MUTATIONS[mutation][1]) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 50)); s = s.split(de).join(vers); }
    SRC_FOND = path.join(DOSSIER, 'background-mute.js'); fs.writeFileSync(SRC_FOND, s);
  }
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const base = { bundle: true, loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'] };
  await esbuild.build({ ...base, entryPoints: [path.join(RACINE, 'outils', 'atelier-publier', 'banc.jsx')], outfile: path.join(DOSSIER, 'a', 'banc.js'), plugins: [plug(mutation, false)] });
  fs.copyFileSync(path.join(RACINE, 'outils', 'atelier-publier', 'index.html'), path.join(DOSSIER, 'a', 'index.html'));
  await esbuild.build({ ...base, entryPoints: [path.join(RACINE, 'outils', 'en-attente', 'banc.jsx')], outfile: path.join(DOSSIER, 'e', 'banc.js'), plugins: [plug(mutation, true)] });
  fs.copyFileSync(path.join(RACINE, 'outils', 'en-attente', 'index.html'), path.join(DOSSIER, 'e', 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/') || u.startsWith('/a/rest/') || u.startsWith('/e/rest/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, /\/$/.test(u) ? u + 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// ── Les contrôles visuels (les mêmes que le banc atelier-publier) ──
const CIBLES = () => { const out = []; const box = document.querySelector('[data-atv]') || document.body;
  for (const el of box.querySelectorAll('button, [role="button"], [role="switch"], [role="radio"], input, a.atvp-geste')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
    if (el.closest('[data-banc-pret]') || el.matches('[data-banc-pret]')) continue;
    if (b.width < 44 - 0.5 || b.height < 44 - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const TEINTES = () => { const mal = []; const box = document.querySelector('[data-atv]') || document.body;
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 50) || (h >= 260 && h <= 320); };
  for (const el of box.querySelectorAll('*')) { if (el.tagName === 'IMG' || el.closest('svg')) continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + (el.className || el.tagName)); }
  return [...new Set(mal)].slice(0, 6); };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
const DEDANS = () => { const out = []; for (const c of document.querySelectorAll('.atvp-liste, .atvp-tuile, .atv-champs')) { const b = c.getBoundingClientRect();
  for (const el of c.querySelectorAll('*')) { const e = el.getBoundingClientRect(); if (e.width && (e.right > b.right + 1 || e.left < b.left - 1)) out.push((el.className || el.tagName) + ':' + Math.round(e.right - b.right)); } }
  return [...new Set(out)].slice(0, 6); };
const CLES_CRUES = () => [...new Set((document.body.innerText.match(/\b(atvp|atv|ea|agir)\.[a-zA-Z][\w.]*/g) || []))].slice(0, 6);
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));
async function visuels(page, nom, quoi) {
  dit(!(await page.evaluate(CIBLES)).length, `${nom} ${quoi} : cibles ≥ 44`, await page.evaluate(CIBLES));
  dit((await page.evaluate(DEBORD)) <= 0, `${nom} ${quoi} : aucun débordement`, await page.evaluate(DEBORD));
  dit(!(await page.evaluate(TEINTES)).length, `${nom} ${quoi} : ni orange ni violet`, await page.evaluate(TEINTES));
  dit(!(await page.evaluate(DEDANS)).length, `${nom} ${quoi} : rien ne dépasse de sa carte`, await page.evaluate(DEDANS));
  dit(!(await page.evaluate(CLES_CRUES)).length, `${nom} ${quoi} : aucun texte resté en clé (tr)`, await page.evaluate(CLES_CRUES));
}

// ── Le fond (Node) : la file, le dépôt Vinted, les lectures « en ligne ». `refus` : le dépôt s'arrête (Vinted refuse). ──
async function monterFond({ refus = false } = {}) {
  const FA = await import('file://' + path.join(RACINE, 'src/enAttente/fileAussi.js'));
  const lignes = { main: { vrm_fiches_neuves: {}, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }, vrm_aussi_file: { v: 1, rev: 1, jobs: {} } };
  const F = faireFond({ src: SRC_FOND, connecte: '111', lignes, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }] });
  const C = F.ctx;
  const S = { depots: [], demandes: [], refus: [], annules: [], vus: { vinted: [], leboncoin: [], vestiaire: [], ebay: [] } };
  const jobs = () => { const l = F.lignes.vrm_aussi_file; return (l.data || l).jobs || {}; };
  C.relaisSessionOwner = async () => 'owner-banc';
  C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  C.compteConnecte = async () => '111';
  C.compteOngletCapte = async () => ({ id: '111' });   // le compte de l'onglet vinted.fr ouvert (celui que le robot lit)
  // `chrome.storage.session` (le robot y note « Plus tard » et les décochés), comme Chrome.
  if (!C.chrome.storage.session) { const ses = {}; const cl = (k) => (Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || {}));
    C.chrome.storage.session = { get: async (k) => { const o = {}; for (const c of cl(k)) if (ses[c] !== undefined) o[c] = JSON.parse(JSON.stringify(ses[c])); return o; },
      set: async (o) => { Object.assign(ses, JSON.parse(JSON.stringify(o))); }, remove: async (k) => { for (const c of [].concat(k)) delete ses[c]; } }; }
  C.compteUniqueOnglets = async () => ({ ok: true, compte: 'lbc-1' });
  C.photosStudioToutes = async () => [1, 2, 3, 4].map((i) => ({ id: 'p' + i, img: 'data:image/jpeg;base64,' + Buffer.from('photo-' + i).toString('base64') }));
  C.fichesDepotLues = async () => Object.values((F.lignes.main.data || F.lignes.main).vrm_fiches_neuves || {}).map((f) => ({ id: f.id, numero: f.numero, titre: f.titre, depose: '', draftId: '', fiche: f }));
  C.depotTick = async () => {
    const a = (await C.chrome.storage.local.get('vrmDepotLot')).vrmDepotLot;
    S.depots.push({ mode: a.mode, uid: a.uid, ids: a.ids.slice(), pendant: (jobs()[a.aussi] || {}).etat });
    a.fiches[a.ids[0]] = refus ? { etape: 'arret', code: 'photos-refusees', raison: 'Vinted a refusé la 2e photo (trop petite) : reprends-la dans le studio.' } : { etape: 'fait', enLigne: true, itemId: '7000000214' };
    a.etat = 'fini';
    await C.chrome.storage.local.set({ vrmDepotLot: a });
  };
  const api = {
    mettre: async (demandes, fiches) => {
      const m = F.lignes.main.data || F.lignes.main; m.vrm_fiches_neuves = fiches;
      const L = FA.faLigne({ jobs: jobs() });
      for (const d of demandes || []) { const x = FA.faDemande(d, L, Date.now(), cleNum); if (!x.ok) { S.refus.push(x.code); return { ok: false, raison: x.code }; } L.jobs[x.cle] = x.job; }
      const l = F.lignes.vrm_aussi_file; (l.data || l).jobs = L.jobs;
      S.demandes.push(...(demandes || []).map((d) => ({ site: d.site, num: d.numero, compte: d.compte })));
      return { ok: true };
    },
    // SON « Annuler » : la vraie règle `faAnnuler` (rien n'est écrit si une tâche est déjà partie).
    annuler: async (cles) => {
      if (typeof FA.faAnnuler !== 'function') return { ok: false, raison: 'absente' };
      const x = FA.faAnnuler({ jobs: jobs() }, cles, Date.now());
      if (!x.ok) return { ok: false, raison: x.code };
      const l = F.lignes.vrm_aussi_file; (l.data || l).jobs = x.jobs; S.annules.push(...cles);
      return { ok: true };
    },
    lire: async () => JSON.parse(JSON.stringify(jobs())),
    vus: async () => S.vus,
    tick: async () => { try { return await C.aussiFileTick('onglet'); } catch (e) { return { erreur: String(e && e.message || e) }; } },
    // SON « Publier » au robot (vrm-capte.js ⇒ le vrai `prRobotOui` du fond), sur l'onglet vinted.fr de CE compte ; puis la file
    // qu'il lance lui-même est attendue jusqu'au bout.
    robotOui: async (cles) => { try { const r = await C.prRobotOui('https://www.vinted.fr/', 7, cles, []); await C.aussiFileTick('robot'); return r; } catch (e) { return { erreur: String(e && e.message || e) }; } },
  };
  return { F, C, S, api, jobs };
}

const COMPTES = { vinted: [{ uid: '111', login: 'julien.kicks' }], leboncoin: [{ uid: 'lbc-1', login: 'Julien S.' }], ebay: [{ uid: 'principal', login: 'julkicks75' }], vestiaire: [{ uid: 'vc-1', login: 'julien_vc' }] };

async function contexte(nav, L, fondOpts = {}) {
  const ctx = await nav.newContext({ viewport: { width: L.largeur, height: L.hauteur }, hasTouch: L.tactile, isMobile: L.tactile, deviceScaleFactor: 2, colorScheme: L.theme });
  const fond = await monterFond(fondOpts);
  let pageRef = null;
  await ctx.exposeFunction('__nodeMettre', async (d) => { const st = await pageRef.evaluate(() => window.__store.vrm_fiches_neuves); return fond.api.mettre(d, st); });
  await ctx.exposeFunction('__nodeAnnuler', (c) => fond.api.annuler(c));
  await ctx.exposeFunction('__nodeLire', () => fond.api.lire());
  await ctx.exposeFunction('__nodeVus', () => fond.api.vus());
  await ctx.addInitScript((c) => { window.__comptes = c; try { localStorage.removeItem('vrm_atv_sites'); } catch (_) {} }, COMPTES);
  pageRef = await ctx.newPage();
  pageRef.setDefaultTimeout(8000);
  const erreurs = []; pageRef.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  return { ctx, page: pageRef, fond, erreurs };
}

async function passe(nav, L) {
  const { largeur, tactile, theme } = L;
  const nom = `P${largeur}-${theme}`;
  const shotDe = (page) => async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); };

  // ── E. « En attente » : « Publier » est LE bouton d'un article pas encore posté ──
  {
    const ctx = await nav.newContext({ viewport: { width: L.largeur, height: L.hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const erreurs = []; page.on('pageerror', (e) => erreurs.push(String(e.message || e)));
    await page.addInitScript(() => { window.__atelier = []; window.addEventListener('vrm:atelier-vente', (e) => window.__atelier.push(e.detail)); });
    await page.goto(`http://127.0.0.1:${PORT}/e/?v=plein&theme=${theme}`);
    await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 });
    await page.click('[data-ea-ouvrir]');
    await page.waitForSelector('[data-ea-fiche="214"]', { timeout: 8000 }).catch(() => {});
    await page.click('[data-ea-fiche="214"]').catch(() => {});
    await page.waitForSelector('[data-ea-article="214"]', { timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(500);
    const e0 = await page.evaluate(() => ({ publier: !!document.querySelector('[data-ea-publier="214"]'), poste: !!document.querySelector('[data-ea-poste]'), pleins: document.querySelectorAll('[data-ea-article] .n-bouton-plein, [data-ea-article] [data-variante="plein"]').length }));
    await shotDe(page)('E-en-attente-publier');
    dit(e0.publier && e0.poste, `${nom} E. article pas encore posté : « Publier » est le bouton du bas ; « J'ai posté » reste un geste`, e0);
    dit(!(await page.evaluate(CLES_CRUES)).length, `${nom} E. aucun texte resté en clé (tr)`, await page.evaluate(CLES_CRUES));
    await page.click('[data-ea-publier="214"]').catch(() => {});
    await page.waitForTimeout(400);
    const ev = await page.evaluate(() => window.__atelier);
    dit(ev.length === 1 && ev[0].ficheId === 'e0banc' && ev[0].vue === 'publier', `${nom} E. « Publier » ouvre l'atelier sur CET article (sa fiche, puis « Où vendre »)`, ev);
    dit(!erreurs.length, `${nom} E. aucune erreur de page`, erreurs);
    await ctx.close();
  }

  const ouvrir = async (page, vue, porte) => {
    await page.goto(`http://127.0.0.1:${PORT}/a/?theme=${theme}`);
    await page.waitForSelector('[data-banc-pret]', { timeout: 15000 });
    await page.evaluate((p) => { window.__porte = p; }, porte);
    await page.evaluate((v) => window.__ouvrir({ ficheId: 'emj3k2abc12', vue: v }), vue);
    await page.waitForSelector(vue === 'publier' ? '[data-atv-ecran="fiche"]' : `[data-atv-ecran="${vue}"]`, { timeout: 8000 }).catch(() => {});
    await page.waitForFunction(() => { const e = document.querySelector('[data-atvp-comptes], [data-atvp-suivi], [data-atv-ecran="fiche"]'); return e && !e.getAttribute('aria-busy'); }, null, { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(300);
  };
  const lignes = (page) => page.evaluate(() => [...document.querySelectorAll('[data-atvp-compte]')].map((e) => ({ c: e.getAttribute('data-atvp-compte'), on: e.getAttribute('data-atvp-on'), mode: e.getAttribute('data-atvp-mode'), off: e.disabled })));
  // (22 déc., train ext 11) « Publier » est guidé en 4 étapes (sites → détails → prix → vérifier, `ETAPES_PUBLIER`, publier-refonte) :
  //    le bouton qui publie n'existe qu'à « vérifier ». Le banc passe les étapes par « Continuer » (le geste de l'utilisateur), sans rien
  //    remplir de plus : une étape qui refuse (prix illisible, aucun site) laisse le bouton absent et le contrôle qui suit ROUGIT.
  const versVerifier = async (page) => { for (let i = 0; i < 4; i++) { if (await page.$('[data-atvp-publier]')) return; const c = await page.$('[data-pg-continuer]'); if (!c) return; await toucher(page, tactile, '[data-pg-continuer]'); await page.waitForTimeout(260); } };
  const seulVinted = async (page) => { for (const l of await lignes(page)) if (l.on === '1' && !l.c.startsWith('vinted')) await toucher(page, tactile, `[data-atvp-compte="${l.c}"]`); await page.waitForTimeout(150); await versVerifier(page); };
  const suivi = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-atvp-site]')].map((e) => [e.getAttribute('data-atvp-site'), { etat: e.getAttribute('data-atvp-etat'), geste: e.getAttribute('data-atvp-geste'), code: e.getAttribute('data-atvp-code'),
    annuler: !!e.querySelector('[data-atvp-annuler]'), voir: (e.querySelector('[data-atvp-voir]') || {}).href || '', precis: !!e.querySelector('[data-atvp-precis]'), faire: !!e.querySelector('[data-atvp-faire]') }])));
  const bouton = (page) => page.evaluate(() => { const b = document.querySelector('[data-atvp-publier]'); return b ? { n: b.getAttribute('data-atvp-publier'), k: b.getAttribute('data-atvp-bouton'), off: b.disabled } : null; });
  const ditLa = (page) => page.evaluate(() => !!document.querySelector('[data-atvp-dit]') && !!(document.querySelector('[data-atvp-dit]').textContent || '').trim());
  const signal = async (page) => { await page.evaluate(() => window.__signal()); await page.waitForTimeout(450); };

  // ── A. Extension CONNECTÉE : la fiche complète ⇒ Où vendre ⇒ Publier ⇒ suivi en direct ⇒ En ligne + Voir ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L);
    const shot = shotDe(page);
    await ouvrir(page, 'publier', { 'vinted:111': true, 'leboncoin:lbc-1': true, 'ebay:principal': true, 'vestiaire:vc-1': true });
    const ch = await page.evaluate(() => [...document.querySelectorAll('[data-atv-champ]')].map((e) => e.getAttribute('data-atv-champ')));
    dit(['titre', 'categorie', 'marque', 'modele', 'taille', 'etat', 'couleur', 'couleur2', 'matiere', 'colis', 'description'].every((k) => ch.includes(k)), `${nom} A. la fiche complète, comme Vinted (titre, catégorie, 2 couleurs, matière, colis…)`, ch);
    // (16 déc., fiche-sites) la matière et la 2e couleur se TOUCHENT dans la liste (plus rien à écrire)
    await toucher(page, tactile, '[data-atv-puce="matiere"][data-atv-valeur="Cuir"]').catch(() => {});
    await toucher(page, tactile, '[data-atv-puce="couleur2"][data-atv-valeur="Gris"]').catch(() => {});
    await toucher(page, tactile, '[data-atv-colis="grand"]').catch(() => {});
    await page.waitForTimeout(150);
    await shot('A1-fiche');
    await visuels(page, nom, 'A1 fiche');
    // (21 déc., train app 3) La liste des comptes ne se montre jamais « prête » (sans aria-busy) avant SON choix : sur la CI lente le banc
    // lisait les interrupteurs dans le rendu intermédiaire (comptes lus, choix pas encore posé ⇒ tout éteint), ne touchait rien, puis le
    // choix par défaut rallumait les 4 sites (« Publier sur 4 sites »). Chaque état rendu de la liste est relevé par un observateur.
    await page.evaluate(() => { window.__etatsListe = []; const rel = () => { const l = document.querySelector('[data-atvp-comptes]'); if (!l) return;
      window.__etatsListe.push({ busy: !!l.getAttribute('aria-busy'), n: l.querySelectorAll('[data-atvp-compte]').length, on: l.querySelectorAll('[data-atvp-on="1"]').length }); };
      new MutationObserver(rel).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-busy', 'data-atvp-on', 'data-atvp-comptes'] }); });
    await toucher(page, tactile, '[data-atv-continuer="fiche"]');
    await page.waitForSelector('[data-atv-ecran="ou-vendre"]', { timeout: 6000 }).catch(() => {});
    await page.waitForFunction(() => { const e = document.querySelector('[data-atvp-comptes]'); return e && !e.getAttribute('aria-busy'); }, null, { timeout: 6000 }).catch(() => {});
    const f1 = await page.evaluate(() => { const f = window.__store.vrm_fiches_neuves.emj3k2abc12; return { m: f.matieres, c: f.couleurs, colis: f.colis, cat: f.categorie, titre: f.titre }; });
    dit(JSON.stringify(f1.m) === '["Cuir"]' && JSON.stringify(f1.c) === '["Blanc","Gris"]' && f1.colis === 'grand' && f1.cat && f1.titre, `${nom} A. la fiche est ENREGISTRÉE (matière, deux couleurs, colis) avant « Où vendre »`, f1);
    const etats = await page.evaluate(() => window.__etatsListe.filter((e) => !e.busy && e.n));
    dit(etats.length && etats.every((e) => e.on === etats[etats.length - 1].on), `${nom} A. la liste des comptes se montre d'emblée avec SON choix (jamais tout éteinte un instant)`, etats);
    await seulVinted(page);
    const b1 = await bouton(page);
    dit(b1 && b1.k === 'publier' && b1.n === '1' && !b1.off && !(await page.$('[data-atvp-eteinte]')), `${nom} A. extension connectée : « Publier sur 1 site », aucune alerte d'extension`, b1);
    await shot('A2-ou-vendre');
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForSelector('[data-atv-ecran="publication"]', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(500);
    const s1 = await suivi(page);
    dit(await ditLa(page), `${nom} A. le toucher dit ce qu'il a fait (rien de muet)`);
    dit(fond.S.demandes.length === 1 && fond.S.demandes[0].site === 'vinted' && fond.S.demandes[0].compte === '111' && s1.vinted && s1.vinted.etat === 'file' && s1.vinted.code === 'file', `${nom} A. une tâche Vinted (SON compte) ⇒ « Envoyé à l'extension »`, { d: fond.S.demandes, s: s1 });
    await shot('A3-envoye');
    await visuels(page, nom, 'A3 envoyé');
    await fond.api.tick();
    await signal(page);
    const s2 = await suivi(page);
    dit(fond.S.depots.length === 1 && fond.S.depots[0].uid === '111' && s2.vinted && s2.vinted.etat === 'cours', `${nom} A. le fond publie par le dépôt existant (une fois) ⇒ « en cours », pas encore « En ligne »`, { d: fond.S.depots, s: s2.vinted });
    fond.S.vus.vinted = ['7000000214'];
    await signal(page);
    const s3 = await suivi(page);
    dit(s3.vinted && s3.vinted.etat === 'enligne' && /\/items\/7000000214$/.test(s3.vinted.voir), `${nom} A. lue dans le dressing ⇒ « En ligne » + « Voir » (le lien de CETTE annonce)`, s3.vinted);
    await shot('A4-en-ligne');
    await visuels(page, nom, 'A4 en ligne');
    dit(!erreurs.length, `${nom} A. aucune erreur de page`, erreurs);
    await ctx.close();
  }

  // ── B. Extension ÉTEINTE : « Enregistrer pour plus tard » ⇒ en base ⇒ elle s'allume ⇒ publié seul ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L);
    const shot = shotDe(page);
    await ouvrir(page, 'ou-vendre', {});
    const l0 = await lignes(page);
    const v0 = l0.find((x) => x.c === 'vinted:111'), e0 = l0.find((x) => x.c === 'ebay:principal');
    dit(v0 && v0.mode === 'plustard' && v0.on === '1' && !v0.off && e0 && e0.mode === 'non' && e0.off, `${nom} B. extension éteinte : Vinted choisissable « plus tard », eBay éteint (son API, sa raison)`, l0);
    await seulVinted(page);
    const b0 = await bouton(page);
    dit(b0 && b0.k === 'plustard' && !b0.off && !!(await page.$('[data-atvp-eteinte]')), `${nom} B. « L'extension n'est pas allumée » dit ; le bouton : « Enregistrer pour plus tard » (jamais mort)`, b0);
    await shot('B1-eteinte');
    await visuels(page, nom, 'B1 éteinte');
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForSelector('[data-atv-ecran="publication"]', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(500);
    const s1 = await suivi(page);
    const j1 = await fond.api.lire();
    dit(await ditLa(page), `${nom} B. le toucher dit « Enregistré »`);
    dit(fond.S.demandes.length === 1 && j1['vinted:214'] && j1['vinted:214'].etat === 'attente' && j1['vinted:214'].compte === '111', `${nom} B. UNE tâche en base (la file synchronisée), en attente, SON compte`, j1);
    dit(s1.vinted && s1.vinted.etat === 'file' && s1.vinted.code === 'plustard' && s1.vinted.annuler, `${nom} B. « Enregistré » (il attend SON « Publier »), et « Annuler »`, s1.vinted);
    await shot('B2-enregistre');
    await visuels(page, nom, 'B2 enregistré');
    // L'extension s'allume (ce compte ouvert sur vinted.fr). (15 déc., publier-prepare-robot) Une tâche « pour plus tard » attend
    // SON accord au robot : elle ne part JAMAIS seule, et le suivi le dit toujours (« Enregistré »).
    await page.evaluate(() => window.__poserPorte({ 'vinted:111': true }));
    await fond.api.tick(); await fond.api.tick();
    await signal(page);
    const sAll = await suivi(page), jAll = await fond.api.lire();
    dit(fond.S.depots.length === 0 && jAll['vinted:214'] && jAll['vinted:214'].etat === 'attente' && jAll['vinted:214'].attendre === true && !jAll['vinted:214'].confirme && sAll.vinted && sAll.vinted.etat === 'file' && sAll.vinted.code === 'plustard',
      `${nom} B. extension allumée ⇒ RIEN ne part seul : la tâche attend SON « Publier » au robot`, { d: fond.S.depots, j: jAll['vinted:214'], s: sAll.vinted });
    // SON « Publier » au robot, sur l'onglet de CE compte : le fond publie, une fois.
    const oui = await fond.api.robotOui(['vinted:214']);
    await signal(page);
    const s2 = await suivi(page);
    dit(oui && oui.ok && oui.n === 1 && fond.S.depots.length === 1 && fond.S.depots[0].uid === '111' && s2.vinted && s2.vinted.etat === 'cours', `${nom} B. SON « Publier » au robot ⇒ publiée (une fois, SON compte), « en cours »`, { oui, d: fond.S.depots, s: s2.vinted });
    fond.S.vus.vinted = ['7000000214'];
    await signal(page);
    const s3 = await suivi(page);
    dit(s3.vinted && s3.vinted.etat === 'enligne' && /\/items\/7000000214$/.test(s3.vinted.voir), `${nom} B. ⇒ « En ligne » + « Voir »`, s3.vinted);
    await shot('B3-en-ligne-apres-robot');
    await fond.api.tick();
    const oui2 = await fond.api.robotOui(['vinted:214']);
    await fond.api.tick();
    dit(fond.S.depots.length === 1 && !(oui2 && oui2.ok), `${nom} B. jamais deux publications (ni un nouveau tour, ni un 2e « Publier » au robot)`, { d: fond.S.depots.length, oui2 });
    dit(!erreurs.length, `${nom} B. aucune erreur de page`, erreurs);
    await ctx.close();
  }

  // ── C. REFUS du site : la phrase, la raison précise, le geste ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L, { refus: true });
    const shot = shotDe(page);
    await ouvrir(page, 'ou-vendre', { 'vinted:111': true });
    await seulVinted(page);
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForSelector('[data-atv-ecran="publication"]', { timeout: 6000 }).catch(() => {});
    await fond.api.tick();
    await signal(page);
    const s1 = await suivi(page);
    const j1 = await fond.api.lire();
    dit(j1['vinted:214'] && j1['vinted:214'].etat === 'arrete' && s1.vinted && s1.vinted.etat === 'arret' && s1.vinted.precis && s1.vinted.faire, `${nom} C. refus ⇒ « Arrêtée », la raison PRÉCISE de l'extension, et UN geste`, { j: j1['vinted:214'], s: s1.vinted });
    await shot('C1-refus');
    await visuels(page, nom, 'C1 refus');
    dit(!erreurs.length, `${nom} C. aucune erreur de page`, erreurs);
    await ctx.close();
  }

  // ── D. ANNULER une publication enregistrée : rien ne part ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L);
    await ouvrir(page, 'ou-vendre', {});
    await seulVinted(page);
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForSelector('[data-atvp-annuler="vinted"]', { timeout: 6000 }).catch(() => {});
    await toucher(page, tactile, '[data-atvp-annuler="vinted"]').catch(() => {});
    await page.waitForTimeout(500);
    const j1 = await fond.api.lire();
    const s1 = await suivi(page);
    dit(j1['vinted:214'] && j1['vinted:214'].etat === 'annule' && j1['vinted:214'].code === 'lui' && !s1.vinted && await ditLa(page), `${nom} D. « Annuler » : la tâche annulée (par lui), le site sort du suivi, c'est dit`, { j: j1['vinted:214'], s: s1 });
    await page.evaluate(() => window.__poserPorte({ 'vinted:111': true }));
    await fond.api.tick(); await fond.api.tick();
    dit(fond.S.depots.length === 0, `${nom} D. extension allumée ensuite : RIEN n'est publié`, fond.S.depots);
    dit(!erreurs.length, `${nom} D. aucune erreur de page`, erreurs);
    await ctx.close();
  }
}

(async () => {
  const liste = PROUVE ? Object.keys(MUTATIONS) : [process.env.BANC_MUTATION || null];
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const srv = await servir();
  const res = [];
  try {
    for (const mut of liste) {
      const avant = rouges;
      try { await construire(mut); } catch (e) { dit(false, `construction ${mut || ''} (un banc ne meurt pas, il rapporte)`, String(e && e.message || e).slice(0, 300)); res.push([mut, 1]); continue; }
      const largeurs = PROUVE ? [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }] : [
        { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'light' },
        { largeur: 1512, hauteur: 945, tactile: false, theme: 'dark' }];
      for (const L of largeurs) { try { await passe(nav, L); } catch (e) { dit(false, `P${L.largeur}-${L.theme} parcours interrompu (un banc ne meurt pas, il rapporte)`, String(e && e.message || e).slice(0, 300)); } }
      if (mut) res.push([mut, rouges - avant]);
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  if (PROUVE) {
    let vues = 0; for (const [m, n] of res) { if (n > 0) vues++; console.log((n > 0 ? '✅' : '❌') + ` mutation « ${m} » ⇒ ${n} rouge(s)`); }
    console.log(`\n${vues === res.length ? '✅' : '❌'} banc publier-article --prouve : ${vues}/${res.length} mutations vues`);
    process.exit(vues === res.length ? 0 : 1);
  }
  console.log(`\n${rouges ? '❌' : '✅'} banc publier-article : ${verts} verts, ${rouges} rouge(s) — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ banc publier-article : ' + (e && e.stack || e)); process.exit(1); });
