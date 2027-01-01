// ═══════════════════════════════════════════════════════════
//  BANC — « PUBLIER SUR N SITES » DEPUIS L'ATELIER (9 déc., lot atelier-publier ; maquettes A9, A10, A11, A12, O4)
//  Julien : « Ok pour publier sur les 3 sites d'un seul bouton depuis l'atelier, mais ça doit bien être fait. »
//  Construit outils/atelier-publier/banc.jsx (esbuild, hors paquet de prod) : le VRAI atelier et le VRAI écran
//  src/atelier/Publier.jsx sur une base INVENTÉE ; derrière la file `vrm_aussi_file`, le VRAI fond de l'extension
//  (background.js dans une VM, scripts/_fond-vm.cjs) : la page écrit la file par la vraie règle (`faDemande`), le banc fait
//  tourner `aussiFileTick` du fond, la page relit. eBay : son API simulée. Mesures (data-* et nombres, jamais un libellé) :
//   0. extension absente (aucun compte servi par la porte) : (14 déc., publier-article — Julien : « l'extension n'est pas allumée
//      mais je peux enregistrer ça ») Vinted, Leboncoin, Vestiaire restent choisissables « plus tard », eBay (son API, jeton absent)
//      éteint avec sa raison ; le bouton dit « Enregistrer pour plus tard » ; rien n'est écrit sans SON toucher ;
//   1. « Où vendre » : un compte par site (photo + pseudo), Vestiaire éteint (porte), N° · case du Stock · prix · prix mini ;
//      un prix sous SON prix mini ⇒ retenu à l'étape Prix, rien n'est écrit (23 déc. : plus de plancher tiré du prix d'achat) ;
//   2. « Publier sur 3 sites » : la file reçoit Vinted seulement (Leboncoin a sa catégorie à choisir ⇒ « Choisir », rien n'est
//      parti) ; eBay ne passe jamais par la file (son API, catégorie à choisir d'abord) ;
//   3. le fond publie Vinted par le dépôt existant (une fois) ⇒ « En cours · relecture », JAMAIS « En ligne » avant que
//      l'annonce soit LUE dans le dressing ; lue ⇒ « En ligne » ;
//   4. Leboncoin : « Choisir » ⇒ la catégorie ⇒ la file (une demande, SA réponse) ⇒ le fond publie ⇒ reliée par l'identifiant ⇒ vue ;
//   5. eBay : « Choisir » ⇒ catégorie ⇒ brouillon `VRM-{N°}` ⇒ ItemID rendu ⇒ « En ligne » ; 3 sur 3 ⇒ « Reconnue partout » ;
//   6. la reprise (l'app rouverte) : le suivi revient tel quel, rien ne repart ;
//   + jamais deux dépôts ni deux demandes pour un site et un N° ; cibles ≥ 44 ; aucun débordement ; ni orange ni violet ;
//     aucune erreur de page. 390 tactile et 1512, clair et sombre. `--prouve` : mutations ⇒ le banc DOIT rougir.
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
const PORT = Number(process.env.BANC_PORT) || 8968;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-atelier-publier');
const DOSSIER = path.join(os.tmpdir(), 'banc-atelier-publier-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

const MUTATIONS = {   // [fichier, [[avant, après], …]] — chaque remplacement doit s'appliquer
  'en-ligne-sans-lecture': ['src/atelier/publier.js', [["if (t.etat === 'fait') return { etat: 'cours', code: 'lecture' };", "if (t.etat === 'fait') return { etat: 'enligne', code: 'lecture' };"]]],
  // la porte est tenue deux fois (le choix par défaut ET avant l'envoi) : les deux verrous retirés ⇒ le banc rougit
  'porte-ignoree': ['src/atelier/Publier.jsx', [["if (!v.ok && !plusTardPossible(site, v)) return { code: 'porte', verdict: v };", ''], ["(s, u) => modeDe(s, u) !== '' && !verrou(s, u))", '() => true)'], ['disabled={(!md && !on) || !!vr}', '']]],
'garde-ignoree': ['src/atelier/Publier.jsx', [["if (Number.isInteger(miniC) && miniC > prixC) { setDit(", 'if (false) { setDit('], ["Number.isInteger(miniC) && miniC > prixC ? tr('atvp.miniAuDessus')", "false ? ''"], ["if (g && g.bloque) {", 'if (false) {'], ["if (g && g.aConfirmer) { setConfirmeC(prixC);", 'if (false) { setConfirmeC(prixC);']]],
  'ebay-sans-sa-categorie': ['src/atelier/Publier.jsx', [["if (!cat) { const e = { etat: 'choisir' }; setEbay(e); ecrirePub({ ebay: e }); return; }", ''], ["return { code: 'choisir', champs: ['categorie'] };", 'return null;']]],   // (1er janv.) la catégorie est tenue deux fois : à « Vérifier » et avant l'envoi
  'ebay-pret-champ-vide': ['src/atelier/Publier.jsx', [["if (mE.manque.length) return { code: 'choisir', champs: mE.manque.map((x) => x.champ) }; }", '}']]],
  'ebay-pret-pas-lu': ['src/atelier/Publier.jsx', [["if (mE === undefined) return { code: 'lecture' };", ''], ["if (mE === null) return { code: 'passu' };", 'if (!mE) return null;']]],
  'ebay-question-fermee': ['src/atelier/Publier.jsx', [["if (q) { setQuestionE(q); return; }", 'if (q) return;']]],
  'ebay-champ-sans-nom': ['src/atelier/Publier.jsx', [["String(k).startsWith('aspect:') ? String(k).slice(7)", "false ? ''"]]],
  'ebay-pret-sans-categorie': ['src/atelier/Publier.jsx', [["return { code: 'choisir', champs: ['categorie'] };", 'return null;']]],
};

function construire(mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const plug = { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    b.onResolve({ filter: /agir[\\/]porte\.js$/ }, (a) => (/src[\\/]atelier[\\/]Publier\.jsx$/.test(a.importer) ? { path: path.join(RACINE, 'outils', 'atelier-publier', 'porte-banc.js') } : undefined));
    if (mutation) {
      const [fichier, paires] = MUTATIONS[mutation];
      const re = new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$');
      b.onLoad({ filter: re }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 40)); s = s.split(de).join(vers); } return { contents: s, loader: 'jsx' }; });
    }
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'atelier-publier', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'], plugins: [...(global.__regleDuJour ? [] : [require('./_sites-rouverts.cjs').sitesRouverts()]), plug] })
    .then(() => fs.copyFileSync(path.join(RACINE, 'outils', 'atelier-publier', 'index.html'), path.join(DOSSIER, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u.startsWith('/rest/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

const CIBLES = () => { const out = []; const box = document.querySelector('[data-atv]'); if (!box) return ['pas d’atelier'];
  for (const el of box.querySelectorAll('button, [role="button"], [role="switch"], input')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
    if (b.width < 44 - 0.5 || b.height < 44 - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const TEINTES = () => { const mal = []; const box = document.querySelector('[data-atv]'); if (!box) return ['pas d’atelier'];
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 50) || (h >= 260 && h <= 320); };
  for (const el of box.querySelectorAll('*')) { if (el.tagName === 'IMG') continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + (el.className || el.tagName)); }
  return [...new Set(mal)].slice(0, 6); };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
// Rien ne dépasse de sa carte (une rangée trop large déborde DANS la page sans la faire défiler).
const DEDANS = () => { const out = []; for (const c of document.querySelectorAll('.atvp-liste, .atvp-tuile')) { const b = c.getBoundingClientRect();
  for (const el of c.querySelectorAll('*')) { const e = el.getBoundingClientRect(); if (e.width && (e.right > b.right + 1 || e.left < b.left - 1)) out.push((el.className || el.tagName) + ':' + Math.round(e.right - b.right)); } }
  return [...new Set(out)].slice(0, 6); };
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));
async function visuels(page, nom, quoi) {
  dit(!(await page.evaluate(CIBLES)).length, `${nom} ${quoi} : cibles ≥ 44`, await page.evaluate(CIBLES));
  dit((await page.evaluate(DEBORD)) <= 0, `${nom} ${quoi} : aucun débordement`, await page.evaluate(DEBORD));
  dit(!(await page.evaluate(TEINTES)).length, `${nom} ${quoi} : ni orange ni violet`, await page.evaluate(TEINTES));
  dit(!(await page.evaluate(DEDANS)).length, `${nom} ${quoi} : rien ne dépasse de sa carte`, await page.evaluate(DEDANS));
}

// ── Le fond (Node) : la file, le dépôt Vinted, « Publier aussi » Leboncoin, les lectures « en ligne » ──
async function monterFond() {
  const FA = await import('file://' + path.join(RACINE, 'src/enAttente/fileAussi.js'));
  const lignes = { main: { vrm_fiches_neuves: {}, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }, vrm_aussi_file: { v: 1, rev: 1, jobs: {} } };
  const F = faireFond({ src: path.join(RACINE, 'vinted-sync-extension/background.js'), connecte: '111', lignes, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 9, url: 'https://www.leboncoin.fr/mes-annonces', status: 'complete' }] });
  const C = F.ctx;
  const S = { depots: [], lbc: [], demandes: [], refus: [], vus: { vinted: [], leboncoin: [], vestiaire: [], ebay: [] } };
  const jobs = () => { const l = F.lignes.vrm_aussi_file; return (l.data || l).jobs || {}; };
  C.relaisSessionOwner = async () => 'owner-banc';
  C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  C.compteConnecte = async () => '111';
  C.compteUniqueOnglets = async (site) => ({ ok: true, compte: site === 'leboncoin' ? 'lbc-1' : 'vc-1' });
  C.photosStudioToutes = async () => [1, 2, 3, 4].map((i) => ({ id: 'p' + i, img: 'data:image/jpeg;base64,' + Buffer.from('photo-' + i).toString('base64') }));
  C.fichesDepotLues = async () => Object.values((F.lignes.main.data || F.lignes.main).vrm_fiches_neuves || {}).map((f) => ({ id: f.id, numero: f.numero, titre: f.titre, depose: '', draftId: '', fiche: f }));
  C.depotTick = async () => {
    const a = (await C.chrome.storage.local.get('vrmDepotLot')).vrmDepotLot;
    S.depots.push({ mode: a.mode, uid: a.uid, ids: a.ids.slice(), pendant: (jobs()[a.aussi] || {}).etat });
    a.fiches[a.ids[0]] = { etape: 'fait', enLigne: true, itemId: '7000000214' }; a.etat = 'fini';
    await C.chrome.storage.local.set({ vrmDepotLot: a });
  };
  C.publierUnAussi = async (jobId, uid, art, site) => { S.lbc.push({ site, num: art.numero, envoi: !!(art.sites[site] && art.sites[site].envoi) }); return { etat: 'publiee', id: '2900000214', lien: 'https://www.leboncoin.fr/ad/chaussures/2900000214' }; };
  const api = {
    // La page écrit la file comme l'app (fileAussiApp.js : la vraie règle `faDemande`, un refus ⇒ rien n'est écrit).
    mettre: async (demandes, fiches) => {
      const m = F.lignes.main.data || F.lignes.main; m.vrm_fiches_neuves = fiches;
      const L = FA.faLigne({ jobs: jobs() });
      for (const d of demandes || []) { const x = FA.faDemande(d, L, Date.now(), cleNum); if (!x.ok) { S.refus.push(x.code); return { ok: false, raison: x.code }; } L.jobs[x.cle] = x.job; }
      const l = F.lignes.vrm_aussi_file; (l.data || l).jobs = L.jobs;
      S.demandes.push(...(demandes || []).map((d) => ({ site: d.site, num: d.numero, compte: d.compte, reponses: d.reponses })));
      return { ok: true };
    },
    lire: async () => JSON.parse(JSON.stringify(jobs())),
    vus: async () => S.vus,
    tick: async () => { try { return await C.aussiFileTick('onglet'); } catch (e) { return { erreur: String(e && e.message || e) }; } },
  };
  return { F, C, S, api, jobs };
}

async function passe(nav, { largeur, hauteur, tactile, theme }) {
  const nom = `P${largeur}-${theme}`;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: hauteur }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: 2, colorScheme: theme });
  const fond = await monterFond();
  await ctx.exposeFunction('__nodeMettre', async (d) => { const st = await pageRef.evaluate(() => window.__store.vrm_fiches_neuves); return fond.api.mettre(d, st); });
  await ctx.exposeFunction('__nodeLire', () => fond.api.lire());
  await ctx.exposeFunction('__nodeVus', () => fond.api.vus());
  const comptes = { vinted: [{ uid: '111', login: 'julien.kicks' }, { uid: '222', login: 'julien.second' }], leboncoin: [{ uid: 'lbc-1', login: 'Julien S.' }], ebay: [{ uid: 'principal', login: 'julkicks75' }], vestiaire: [{ uid: 'vc-1', login: 'julien_vc' }] };
  await ctx.addInitScript((c) => { window.__comptes = c; }, comptes);
  let pageRef = await ctx.newPage();
  pageRef.setDefaultTimeout(8000);
  const erreurs = []; pageRef.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  const page = pageRef;
  const shot = async (n) => { if (!PROUVE) await page.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); };
  const ouvrir = async (vue, porte) => {
    await page.goto(`http://127.0.0.1:${PORT}/?theme=${theme}`);
    await page.waitForSelector('[data-banc-pret]', { timeout: 15000 });
    await page.evaluate((p) => { window.__porte = p; }, porte);
    await page.evaluate((v) => window.__ouvrir({ ficheId: 'emj3k2abc12', vue: v }), vue);
    await page.waitForSelector(`[data-atv-ecran="${vue}"]`, { timeout: 8000 }).catch(() => {});
    await page.waitForFunction(() => { const e = document.querySelector('[data-atvp-comptes], [data-atvp-suivi]'); return e && !e.getAttribute('aria-busy'); }, null, { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(300);
  };
  const lignes = () => page.evaluate(() => [...document.querySelectorAll('[data-atvp-compte]')].map((e) => ({ c: e.getAttribute('data-atvp-compte'), on: e.getAttribute('data-atvp-on'), porte: e.getAttribute('data-atvp-porte'), mode: e.getAttribute('data-atvp-mode'), off: e.disabled })));
  const suivi = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-atvp-site]')].map((e) => [e.getAttribute('data-atvp-site'), { etat: e.getAttribute('data-atvp-etat'), geste: e.getAttribute('data-atvp-geste'), code: e.getAttribute('data-atvp-code') }])));
  const tete = () => page.evaluate(() => { const e = document.querySelector('[data-atv-ecran="publication"]'); return e ? { k: e.getAttribute('data-atvp-k'), n: e.getAttribute('data-atvp-n'), partout: e.getAttribute('data-atvp-partout') } : null; });
  const signal = async () => { await page.evaluate(() => window.__signal()); await page.waitForTimeout(400); };

  // (1er janv. 2027 ; lot publier-refonte, 21 déc.) « Publier cet article » est un parcours guidé : Où vendre › Détails › Prix › Vérifier. Le banc
  //  avance comme lui (« Continuer ») et revient par « ‹ » ; les mêmes choses sont jugées, à l'étape où elles sont.
  const ETAPES = ['sites', 'details', 'prix', 'verifier'];
  const etapeVue = () => page.evaluate(() => { const c = document.querySelector('[data-pg-continuer]'); return c ? c.getAttribute('data-pg-continuer') : document.querySelector('[data-atvp-publier]') ? 'verifier' : ''; });
  const vers = async (but) => { for (let i = 0; i < 6; i++) { const e = await etapeVue(); if (e === but || !e) return e; const d = ETAPES.indexOf(but) - ETAPES.indexOf(e);
    await toucher(page, tactile, d > 0 ? '[data-pg-continuer]' : '[data-atv-fermer]'); await page.waitForTimeout(260); } return etapeVue(); };

  // ── J. La règle du jour (27 déc., Julien, compte propriétaire : Leboncoin et Vestiaire ne sont plus PROPOSÉS) ; les étapes 0 à 6 jouent
  //    la réouverture (_sites-rouverts.cjs). ──
  if (global.__regleDuJour) {
    await ouvrir('ou-vendre', { 'vinted:111': true, 'vinted:222': true, 'leboncoin:lbc-1': true, 'vestiaire:vc-1': true, 'ebay:principal': true });
    const lj = await lignes(); const tj = await page.evaluate(() => (document.querySelector('[data-atv-ecran="ou-vendre"]') || document.body).textContent);
    dit(lj.map((x) => x.c).join(',') === 'vinted:111,vinted:222,ebay:principal' && !/Leboncoin|Vestiaire/.test(tj), `${nom} J. « Où vendre » : ses comptes Vinted et eBay, aucun Leboncoin ni Vestiaire`, lj);
    dit(lj.filter((x) => x.on === '1').map((x) => x.c).join(',') === 'vinted:111,ebay:principal', `${nom} J. cochés d'office : Vinted et eBay seulement`, lj);
    await shot('J-ou-vendre'); await ctx.close(); return;
  }
  // ── 0. Extension absente ──
  await ouvrir('ou-vendre', {});
  const l0 = await lignes();
  const c0 = await page.evaluate(() => [...document.querySelectorAll('[data-atvp-compte]')].filter((e) => !e.disabled && e.getAttribute('data-atvp-on') !== '1').map((e) => Number(getComputedStyle(e.querySelector('.atvp-site')).opacity)));
  dit(c0.length > 0 && c0.every((x) => x === 1), `${nom} 0. un compte éteint mais choisissable se lit en entier (seul l'interdit est grisé)`, c0);
  dit((await vers('verifier')) === 'verifier', `${nom} 0. les quatre étapes se suivent jusqu'à « Vérifier »`);
  const b0 = await page.evaluate(() => { const b = document.querySelector('[data-atvp-publier]'); return b ? { n: b.getAttribute('data-atvp-publier'), off: b.disabled, k: b.getAttribute('data-atvp-bouton'), carte: !!document.querySelector('[data-atvp-eteinte]') } : null; });
  const eb0 = l0.find((x) => x.c === 'ebay:principal'), aut0 = l0.filter((x) => x.c !== 'ebay:principal');
  dit(l0.length === 5 && l0.every((x) => x.porte !== 'ok') && eb0 && eb0.off && eb0.on === '0' && aut0.every((x) => !x.off && x.mode === 'plustard'), `${nom} 0. extension absente : eBay éteint (sa raison), les autres choisissables « plus tard »`, l0);
  await page.waitForTimeout(300);
  dit(b0 && b0.k === 'plustard' && !b0.off && b0.carte && !fond.S.demandes.length && !(await page.evaluate(() => window.__ebay.length)), `${nom} 0. … « Enregistrer pour plus tard », « l'extension n'est pas allumée » dit ; rien n'est écrit sans SON toucher`, { b0, d: fond.S.demandes, ebay: await page.evaluate(() => window.__ebay) });
  await shot('P0-absente');

  // ── 1. Où vendre ── (eBay muet d'abord : aucune catégorie à proposer ⇒ « à choisir », jamais « Prêt »)
  await page.addInitScript(() => { window.__ebayCatsMuet = localStorage.getItem('banc_cats_muet') === '1'; }); await page.evaluate(() => localStorage.setItem('banc_cats_muet', '1'));
  await page.evaluate(() => localStorage.removeItem('banc_store'));
  await ouvrir('ou-vendre', { 'vinted:111': true, 'vinted:222': true, 'leboncoin:lbc-1': true, 'ebay:principal': true });
  const l1 = await lignes();
  const on = l1.filter((x) => x.on === '1').map((x) => x.c);
  const vc1 = l1.find((x) => x.c === 'vestiaire:vc-1');
  dit(on.join(',') === 'vinted:111,leboncoin:lbc-1,ebay:principal,vestiaire:vc-1' && vc1.porte !== 'ok' && vc1.mode === 'plustard', `${nom} 1. un compte par site (le premier) ; Vestiaire, refusé par la porte, part « plus tard »`, l1);
  await toucher(page, tactile, '[data-atvp-compte="vestiaire:vc-1"]');   // il l'éteint (le reste du parcours : 3 sites)
  await shot('A9-ou-vendre'); await visuels(page, nom, 'A9');
  const av1 = await page.evaluate(() => document.querySelectorAll('[data-atvp-comptes] .n-v4-av').length);
  await vers('prix');
  const t1 = await page.evaluate(() => ({ prix: document.querySelector('[data-atvp-prix]').value, mini: document.querySelector('[data-atvp-mini]').value, kase: document.querySelector('[data-atvp-case]').getAttribute('data-atvp-case') }));
  t1.av = av1; await shot('A9-prix'); await visuels(page, nom, 'A9 prix');
  await vers('verifier'); t1.n = await page.evaluate(() => (document.querySelector('[data-atvp-publier]') || { getAttribute: () => '' }).getAttribute('data-atvp-publier'));
  // (1er janv. 2027) eBay sans catégorie n'est JAMAIS dit « Prêt » à « Vérifier » : la catégorie à choisir se dit avant « Publier ».
  const r1 = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-pg-recap-site]')].map((e) => [e.getAttribute('data-pg-recap-site'), e.getAttribute('data-pg-recap-etat')])));
  dit(r1.vinted === 'pret' && r1.leboncoin === 'choisir' && r1.ebay === 'choisir', `${nom} 1. « Vérifier » : Vinted prêt, Leboncoin et eBay « à choisir » (jamais « Prêt » sans catégorie)`, r1);
  dit(t1.prix === '65' && t1.mini === '55' && t1.kase === 'A8' && t1.n === '3' && t1.av === 5, `${nom} 1. N° · case du Stock (A8) · prix · prix mini ; « Publier sur 3 sites » ; une photo de profil par compte`, t1);
  await shot('A9-verifier'); await visuels(page, nom, 'A9 vérifier');
  await vers('sites');
  // un autre compte Vinted remplace le premier (jamais deux)
  await toucher(page, tactile, '[data-atvp-compte="vinted:222"]');
  const l1b = (await lignes()).filter((x) => x.on === '1' && x.c.startsWith('vinted'));
  await toucher(page, tactile, '[data-atvp-compte="vinted:111"]');
  dit(l1b.length === 1 && l1b[0].c === 'vinted:222', `${nom} 1. toucher un autre compte Vinted le remplace (un seul par site)`, l1b);
  // (23 déc., Julien : « Prix d'achat plus 10 %, tu enlèves totalement cette règle ») Le seul plancher est SON prix mini (55) : un prix
  // de 40 € ne quitte pas l'étape Prix, c'est dit, rien n'est écrit ni envoyé. (Le prix d'achat, 40 €, ne sert plus jamais de plancher.)
  await vers('prix');
  await page.fill('[data-atvp-prix]', '40');
  await toucher(page, tactile, '[data-pg-continuer]');
  await page.waitForTimeout(250);
  const g1 = await page.evaluate(() => ({ dit: !!document.querySelector('[data-atvp-dit]'), texte: (document.querySelector('[data-atvp-dit]') || {}).textContent || '', etape: (document.querySelector('[data-pg-continuer]') || { getAttribute: () => '' }).getAttribute('data-pg-continuer'), prix: window.__store.vrm_fiches_neuves.emj3k2abc12.prix }));
  if (g1.etape !== 'prix') { await toucher(page, tactile, '[data-atvp-publier]'); await page.waitForTimeout(400); }
  dit(g1.dit && !!g1.texte && g1.etape === 'prix' && g1.prix === 65 && !fond.S.demandes.length, `${nom} 1. un prix sous SON prix mini : retenu à l'étape Prix et dit, rien n'est écrit ni envoyé`, { g1, d: fond.S.demandes.length });
  await vers('prix'); await page.fill('[data-atvp-prix]', '65'); await page.fill('[data-atvp-mini]', '55'); await vers('verifier');

  // ── 2. Publier sur 3 sites ──
  await toucher(page, tactile, '[data-atvp-publier]');
  await page.waitForSelector('[data-atv-ecran="publication"]', { timeout: 6000 }).catch(() => {});
  await page.waitForTimeout(500);
  const s2 = await suivi();
  dit(fond.S.demandes.length === 1 && fond.S.demandes[0].site === 'vinted' && fond.S.demandes[0].compte === '111', `${nom} 2. la file reçoit Vinted seulement (compte choisi) ; eBay jamais par la file`, fond.S.demandes);
  dit(s2.leboncoin && s2.leboncoin.geste === 'choisir' && s2.ebay && s2.ebay.geste === 'choisir' && s2.vinted && s2.vinted.etat === 'file', `${nom} 2. Leboncoin et eBay : « Choisir » (catégorie), rien n'est parti ; Vinted en file`, s2);
  await shot('A11-un-geste');
  await visuels(page, nom, 'A11');

  // ── 3. Le fond publie Vinted ──
  const r3 = await fond.api.tick();
  await signal();
  const s3 = await suivi();
  dit(fond.S.depots.length === 1 && fond.S.depots[0].mode === 'publier' && fond.S.depots[0].uid === '111' && fond.S.depots[0].pendant === 'en-cours', `${nom} 3. le fond publie par le dépôt EXISTANT, une fois, compte de l'onglet, « en cours » avant`, { r3, d: fond.S.depots });
  dit(s3.vinted && s3.vinted.etat === 'cours' && s3.vinted.code === 'lecture', `${nom} 3. publiée mais pas encore lue ⇒ « En cours · relecture », JAMAIS « En ligne »`, s3.vinted);
  await shot('A10-relecture');
  fond.S.vus.vinted = ['7000000214'];
  await signal();
  const s3b = await suivi();
  dit(s3b.vinted && s3b.vinted.etat === 'enligne', `${nom} 3. lue dans le dressing ⇒ « En ligne »`, s3b.vinted);
  await fond.api.tick(); await fond.api.tick();
  dit(fond.S.depots.length === 1, `${nom} 3. jamais deux dépôts`, fond.S.depots.length);

  // ── 4. Leboncoin : Choisir ⇒ catégorie ⇒ file ⇒ publiée ⇒ reliée ⇒ vue ──
  await toucher(page, tactile, '[data-atvp-faire="leboncoin"]');
  await page.waitForSelector('[data-atvp-feuille]', { timeout: 4000 }).catch(() => {});
  await shot('A11-choisir');
  await visuels(page, nom, 'Choisir');
  await toucher(page, tactile, '[data-atvp-option="chaussures/baskets/homme"]');
  await page.waitForTimeout(500);
  const d4 = fond.S.demandes.filter((d) => d.site === 'leboncoin');
  dit(d4.length === 1 && d4[0].compte === 'lbc-1' && d4[0].reponses && d4[0].reponses.categorie === 'chaussures/baskets/homme', `${nom} 4. SA catégorie ⇒ UNE demande Leboncoin, avec sa réponse`, d4);
  await fond.api.tick();
  await signal();
  const s4 = await suivi();
  const lie = await page.evaluate(() => (window.__store.vrm_fiches_neuves.emj3k2abc12.lienLbc || {}).adId || '');
  dit(fond.S.lbc.length === 1 && lie === '2900000214' && s4.leboncoin && s4.leboncoin.etat === 'cours', `${nom} 4. publiée par « Publier aussi », reliée par SON identifiant, pas encore « En ligne »`, { lbc: fond.S.lbc, lie, s: s4.leboncoin });
  fond.S.vus.leboncoin = ['2900000214'];
  await signal();
  dit((await suivi()).leboncoin.etat === 'enligne', `${nom} 4. lue dans SES annonces ⇒ « En ligne »`);

  // ── 5. eBay ──
  await toucher(page, tactile, '[data-atvp-faire="ebay"]');
  // (1er janv. 2027) eBay muet : dit, avec « Réessayer » ; il répond ⇒ la meilleure est choisie, « à vérifier », SON toucher la confirme.
  await page.waitForSelector('[data-cve-reessayer]', { timeout: 6000 }).catch(() => {});
  dit(!!(await page.$('[data-cve-reessayer]')) && !(await page.$('[data-cve-cat]')), `${nom} 5. eBay muet : dit, « Réessayer », aucune catégorie inventée`);
  await shot('A12-ebay-muet'); await page.evaluate(() => { window.__ebayCatsMuet = false; localStorage.removeItem('banc_cats_muet'); });
  await toucher(page, tactile, '[data-cve-reessayer]');
  await page.waitForSelector('[data-cve-cat="15709"]', { timeout: 6000 }).catch(() => {});
  dit((await page.evaluate(() => window.__ebay.length)) === 0 && !!(await page.$('[data-cve-choisie="15709"][data-cve-verifier="1"]')), `${nom} 5. la meilleure est cochée « à vérifier », rien ne part sans SON toucher`);
  await shot('A12-ebay-categorie'); await visuels(page, nom, 'A12 catégorie');
  await toucher(page, tactile, '[data-cve-cat="15709"]');
  await page.waitForTimeout(600);
  const eb = await page.evaluate(() => window.__ebay);
  const s5 = await suivi();
  dit(eb.length === 2 && eb[0].quoi === 'preparer' && eb[0].categorie === '15709' && eb[1].quoi === 'publier' && eb[1].compte === 'principal' && s5.ebay.etat === 'enligne', `${nom} 5. eBay : SA catégorie ⇒ brouillon ⇒ publié par l'API ⇒ ItemID ⇒ « En ligne »`, { eb, s: s5.ebay });
  const t5 = await tete();
  dit(t5 && t5.k === '3' && t5.n === '3' && t5.partout === '1', `${nom} 5. 3 sur 3 ⇒ « Reconnue partout »`, t5);
  await shot('A12-partout');
  await visuels(page, nom, 'A12');
  const parSite = {}; for (const d of fond.S.demandes) parSite[d.site] = (parSite[d.site] || 0) + 1;
  dit(Object.values(parSite).every((n) => n === 1) && !fond.S.refus.length, `${nom} jamais deux demandes pour un site et un N°`, { parSite, refus: fond.S.refus });

  // ── 5bis. (1er janv. 2027) eBay JAMAIS « Prêt » avec une caractéristique obligatoire vide : « Vérifier » la NOMME, SON toucher ouvre la question
  //    (les valeurs d'eBay), chaque réponse fait nommer la suivante, puis « Prêt » ; lecture pas finie ou ratée ⇒ jamais « Prêt ». ──
  const recapE = () => page.evaluate(() => { const e = document.querySelector('[data-pg-recap-site="ebay"]'); return e ? { etat: e.getAttribute('data-pg-recap-etat'), champ: e.getAttribute('data-pg-recap-champ') || '', titre: (document.querySelector('[data-pg-phrase]') || {}).textContent || '', texte: (e.querySelector('small') || {}).textContent || '', coche: !!e.querySelector('.atvp-rond.is-ok'), geste: !!e.querySelector('[data-pg-recap-geste]') } : null; });
  const neuve = async (mode) => { await page.evaluate(() => { const s = JSON.parse(JSON.stringify(window.__store)); const f = s.vrm_fiches_neuves.emj3k2abc12; delete f.atelierPub; delete f.lienLbc; f.sites = { ebay: { categorie: { id: '15709', noms: ['Chaussures', 'Baskets homme'] } } }; localStorage.setItem('banc_store', JSON.stringify(s)); });
    fond.S.vus = { vinted: [], leboncoin: [], vestiaire: [], ebay: [] }; await page.addInitScript((m) => { window.__ebayChamps = m; }, mode); await ouvrir('ou-vendre', { 'ebay:principal': true }); return vers('verifier'); };
  const avant5 = await page.evaluate(() => localStorage.getItem('banc_store')); const vusAvant = fond.S.vus;
  await neuve('attend'); let re = await recapE();
  dit(re && re.etat === 'lecture' && !re.coche, `${nom} 5b. les champs d'eBay pas encore lus : jamais « Prêt »`, re);
  await neuve('passu'); await page.waitForTimeout(200); re = await recapE();
  dit(re && re.etat === 'passu' && !re.coche && re.geste && !/Tout est prêt/.test(re.titre) && re.titre, `${nom} 5b. lecture ratée : dite, avec « Réessayer », jamais « Prêt »`, re);
  await shot('B1-ebay-pas-lu'); await visuels(page, nom, 'B1');
  await page.evaluate(() => { window.__ebayChamps = 'ok'; }); await toucher(page, tactile, '[data-pg-recap-geste="ebay"]').catch(() => {}); await page.waitForTimeout(300); re = await recapE();
  dit(re && re.etat === 'choisir' && re.champ === 'aspect:Département' && /Département/.test(re.texte) && !re.coche, `${nom} 5b. « Réessayer » relit ; le champ vide est NOMMÉ : « Département à choisir »`, re);
  await shot('B2-ebay-manque'); await visuels(page, nom, 'B2');
  await toucher(page, tactile, '[data-pg-recap-geste="ebay"]').catch(() => {}); await page.waitForTimeout(450);
  const qE = await page.evaluate(() => { const l = document.querySelector('[data-fs-valeurs="ebay:aspect:Département"]'); return l ? [...l.querySelectorAll('[data-fs-valeur]')].map((x) => x.getAttribute('data-fs-valeur')) : null; });
  dit(qE && qE.join(',') === 'Homme,Femme,Unisexe', `${nom} 5b. SON toucher ouvre la question, avec les valeurs d'eBay`, qE);
  await shot('B3-ebay-question'); await visuels(page, nom, 'B3');
  await toucher(page, tactile, '[data-fs-valeur="Homme"]').catch(() => {}); await page.waitForTimeout(350); re = await recapE();
  dit(re && re.etat === 'choisir' && re.champ === 'aspect:Style', `${nom} 5b. répondu : le champ suivant est nommé`, re);
  // « Publier » quand même : rien ne part, le suivi nomme le champ ; SA réponse y relance eBay, avec ses caractéristiques.
  await toucher(page, tactile, '[data-atvp-publier]').catch(() => {}); await page.waitForTimeout(600);
  const p5 = await page.evaluate(() => { const e = document.querySelector('[data-atvp-site="ebay"]'); return { n: window.__ebay.length, geste: e && e.getAttribute('data-atvp-geste'), texte: e ? (e.querySelector('[data-atvp-phrase]') || {}).textContent : '' }; });
  dit(p5.n === 0 && p5.geste === 'choisir' && /Style/.test(p5.texte || ''), `${nom} 5b. « Publier » avec un champ vide : rien ne part, le suivi le nomme`, p5);
  await shot('B4-ebay-suivi-manque'); await visuels(page, nom, 'B4');
  await toucher(page, tactile, '[data-atvp-faire="ebay"]').catch(() => {}); await page.waitForTimeout(450); await toucher(page, tactile, '[data-fs-valeur="Baskets"]').catch(() => {}); await page.waitForTimeout(700);
  const p6 = await page.evaluate(() => window.__ebay); const lu5 = await page.evaluate(() => (window.__ebayLus || []).slice(-1)[0]);
  dit(p6.length === 2 && p6[0].quoi === 'preparer' && p6[1].quoi === 'publier' && (await suivi()).ebay.etat === 'enligne', `${nom} 5b. la dernière réponse ⇒ publiée, « En ligne »`, p6);
  dit(lu5 && lu5.etat === 'Très bon état' && lu5.taille === '42' && lu5.categorie === '15709', `${nom} 5b. l'état et la taille de la fiche partent vers eBay`, lu5);
  await page.addInitScript(() => { window.__ebayChamps = 'rien'; });
  await neuve('rien'); await page.waitForTimeout(200); re = await recapE();
  dit(re && re.etat === 'pret' && re.coche, `${nom} 5b. tout rempli ⇒ « Prêt »`, re);
  await shot('B5-ebay-pret');
  await page.evaluate((s) => localStorage.setItem('banc_store', s), avant5); fond.S.vus = vusAvant;

  // ── 5c. (1er janv. 2027) eBay répond : la catégorie se pose seule, « Vérifier » la NOMME « à vérifier », « Changer » en montre d'autres. ──
  const avant5c = await page.evaluate(() => localStorage.getItem('banc_store'));
  await page.evaluate(() => { const s = JSON.parse(JSON.stringify(window.__store)); const f = s.vrm_fiches_neuves.emj3k2abc12; delete f.atelierPub; delete f.lienLbc; delete f.sites; localStorage.setItem('banc_store', JSON.stringify(s)); });
  fond.S.vus = { vinted: [], leboncoin: [], vestiaire: [], ebay: [] }; await ouvrir('ou-vendre', { 'ebay:principal': true }); await vers('verifier'); await page.waitForTimeout(500);
  const rc = await page.evaluate(() => { const e = document.querySelector('[data-pg-recap-site="ebay"]'); const b = e && e.querySelector('[data-pg-recap-verifier]'); return { etat: e && e.getAttribute('data-pg-recap-etat'), texte: e && e.textContent, b: b && b.getAttribute('data-pg-recap-verifier'), n: window.__ebay.length }; });
  dit(rc.etat === 'pret' && rc.b === '15709' && /Baskets homme/.test(rc.texte) && rc.n === 0, `${nom} 5c. catégorie proposée : nommée, « à vérifier », rien n'est parti`, rc);
  const large = await page.evaluate(() => { const e = document.querySelector('[data-pg-recap-site="ebay"] .atvp-site'); return e ? Math.round(e.getBoundingClientRect().width) : 0; }); dit(large >= 120, `${nom} 5c. le texte garde sa place à côté du bouton`, large);
  await shot('B6-ebay-a-verifier'); await visuels(page, nom, 'B6');
  await toucher(page, tactile, '[data-pg-recap-verifier]').catch(() => {}); await page.waitForSelector('[data-cve-choisie="15709"][data-cve-verifier="1"] [data-cve-cat="95672"]', { timeout: 6000 }).catch(() => {}); await shot('B7-ebay-changer');
  await toucher(page, tactile, '[data-cve-cat="95672"]').catch(() => {}); await page.waitForTimeout(400);
  const rc2 = await page.evaluate(() => ({ c: window.__store.vrm_fiches_neuves.emj3k2abc12.sites.ebay.categorie, b: !!document.querySelector('[data-pg-recap-verifier]'), n: window.__ebay.length }));
  dit(rc2.c.id === '95672' && !rc2.c.aVerifier && !rc2.b && rc2.n === 0, `${nom} 5c. une autre, d'un toucher : la sienne, plus « à vérifier »`, rc2);
  await page.evaluate((s) => localStorage.setItem('banc_store', s), avant5c); fond.S.vus = vusAvant;

  // ── 6. La reprise ──
  await ouvrir('publication', { 'vinted:111': true, 'leboncoin:lbc-1': true, 'ebay:principal': true });
  await page.waitForTimeout(500);
  const t6 = await tete();
  dit(t6 && t6.k === '3' && t6.partout === '1' && fond.S.demandes.length === 2 && (await page.evaluate(() => window.__ebay.length)) === 0, `${nom} 6. l'app rouverte : le suivi revient (3 sur 3), rien ne repart`, { t6, d: fond.S.demandes.length });
  dit(!erreurs.length, `${nom} aucune erreur de page`, erreurs);
  await ctx.close();
}

(async () => {
  const liste = PROUVE ? Object.keys(MUTATIONS) : [process.env.BANC_MUTATION || null];
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const srv = await servir();
  const res = [];
  try {
    for (const mut of liste) {
      await construire(mut);
      const avant = rouges;
      const largeurs = PROUVE ? [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }] : [
        { largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 390, hauteur: 844, tactile: true, theme: 'light' },
        { largeur: 1512, hauteur: 945, tactile: false, theme: 'dark' }, { largeur: 1512, hauteur: 945, tactile: false, theme: 'light' }];
      for (const L of largeurs) { try { await passe(nav, L); } catch (e) { dit(false, `P${L.largeur}-${L.theme} parcours interrompu (un banc ne meurt pas, il rapporte)`, String(e && e.message || e).slice(0, 300)); } }
      if (mut) res.push([mut, rouges - avant]);
    }
    if (!PROUVE) { global.__regleDuJour = true; await construire(null); for (const L of [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }, { largeur: 1512, hauteur: 945, tactile: false, theme: 'light' }]) { try { await passe(nav, L); } catch (e) { dit(false, 'J interrompu', String(e && e.message || e).slice(0, 200)); } } }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  if (PROUVE) {
    let vues = 0; for (const [m, n] of res) { if (n > 0) vues++; console.log((n > 0 ? '✅' : '❌') + ` mutation « ${m} » ⇒ ${n} rouge(s)`); }
    console.log(`\n${vues === res.length ? '✅' : '❌'} banc atelier-publier --prouve : ${vues}/${res.length} mutations vues`);
    process.exit(vues === res.length ? 0 : 1);
  }
  console.log(`\n${rouges ? '❌' : '✅'} banc atelier-publier : ${verts} verts, ${rouges} rouge(s) — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ banc atelier-publier : ' + (e && e.stack || e)); process.exit(1); });
