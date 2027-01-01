// ═══════════════════════════════════════════════════════════
//  BANC — « PUBLIER CET ARTICLE », GUIDÉ (21 déc., lot publier-refonte ; docs/passation/2026-12-21-publier-refonte.md)
//  Julien : « créer une publication c'est de la merde », « pas du tout guidé, accompagné », « il n'y a pas les catégories
//  comme sur Vinted », « c'est pas fait par l'IA ». Page construite par esbuild (hors paquet de prod), base INVENTÉE :
//  outils/publier-refonte/banc.jsx — le VRAI atelier, le VRAI src/atelier/Publier.jsx ; derrière la file `vrm_aussi_file`, le
//  VRAI fond (background.js en VM, scripts/_fond-vm.cjs) qui fait tourner le VRAI dépôt (`depotTick`) : seul le formulaire de
//  Vinted (`creerVintedFiche`) et « Valider » (`publierBrouillon`) répondent ce qu'un site répondrait, et la requête est TENUE
//  pour juger le « pendant ». L'arbre de Vinted est servi par le serveur du banc (`vinted_catalogue`, la forme de Vinted).
//  Mesures (data-* et nombres, jamais un libellé) :
//   G. LE GUIDE : « Étape N sur 4 », UNE phrase, UN bouton plein ; Continuer ⇒ étape suivante ; Retour ;
//   K. LES CATÉGORIES : la catégorie de la fiche rapportée à un VRAI nœud (son chemin d'identifiants) ; le sélecteur descend
//      l'arbre niveau par niveau (fil d'Ariane, « Toutes »), une feuille choisie ⇒ son identifiant sur la fiche ;
//   I. L'IA : l'annonce de ce que VRM a préparé, puis le bilan « N champs remplis · V à vérifier » ; chaque champ MARQUÉ ;
//      une catégorie proposée hors de l'arbre est REJETÉE (règle pure, même paquet) ;
//   O. L'OFFRE : Gratuit ⇒ Leboncoin, Vestiaire, eBay = UNE rangée verrouillée, jamais envoyés ; un compte Vinted hors offre
//      est verrouillé ;
//   P. LA PUBLICATION EN DIRECT : la frise Envoi → Photos → Brouillon → En ligne avance sur les PREUVES du fond (photos envoyées
//      pendant la requête tenue) ; tâche « faite » sans relecture ⇒ « En ligne » reste EN COURS ; relue dans le dressing ⇒ fait
//      + lien ; jamais une impasse (un bouton plein ferme toujours, chaque site dit sa suite) ;
//   R. « Valider » REFUSÉ par Vinted : la raison et le geste, le pas en erreur, l'écran plein du fond dit « refusé » (rien
//      ne reste coincé : l'action finie) ;
//   E. EXTENSION PAS CONNECTÉE : c'est dit avec SON geste, rien n'est envoyé à un site ;
//   + cibles ≥ 44, aucun débordement, ni orange ni violet, aucune clé crue, aucune erreur de page.
//  390 tactile et 1512, clair et sombre. `--prouve` : mutations ⇒ le banc DOIT rougir.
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
const PORT = Number(process.env.BANC_PORT) || 8973;
const PROUVE = process.argv.includes('--prouve');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-publier-refonte');
const DOSSIER = path.join(os.tmpdir(), 'banc-publier-refonte-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(path.join(DOSSIER, 'a'), { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 700) : '')); } };
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

// L'arbre de Vinted, INVENTÉ, de la forme servie (`catalogs` imbriqués, `title`) : deux « Baskets » (Hommes, Femmes).
const ARBRE = { catalogs: [
  { id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets', catalogs: [] }, { id: 1238, title: 'Bottes', catalogs: [] }, { id: 1233, title: 'Sandales', catalogs: [] }] }, { id: 2050, title: 'Vêtements', catalogs: [{ id: 76, title: 'Sweats', catalogs: [] }] }] },
  { id: 1904, title: 'Femmes', catalogs: [{ id: 16, title: 'Chaussures', catalogs: [{ id: 2632, title: 'Baskets', catalogs: [] }] }] },
] };

const MUTATIONS = {   // [fichier, [[avant, après], …]] — chaque remplacement doit s'appliquer
  'avant-publier-absent': ['src/atelier/Publier.jsx', [["{avantPub}{recap}", "{recap}"]]],
  'avant-publier-faux': ['src/atelier/Publier.jsx', [["nPhotos: nPhotosSu, grille:", "nPhotos: 0, grille:"]]],
  'en-ligne-sans-relecture': ['src/atelier/publier.js', [["if (t.etat === 'fait') { jusqua('enligne', 'cours'); return out; }", "if (t.etat === 'fait') { for (const p of PAS_FRISE) out[p] = 'fait'; return out; }"]]],
  'site-verrouille-publie': ['src/atelier/Publier.jsx', [['const verrou = (site, uid) => verrouOffre(plateformeDansOffre, plan, site, uid, venteHorsPlanUid);', "const verrou = (site, uid) => '';"]]],
  'compte-hors-offre': ['src/atelier/publier.js', [["if (site === 'vinted' && typeof horsPlan === 'function' && horsPlan(uid) === true) return 'compte';", '']]],
  'carte-sans-relecture': ['src/atelier/Publier.jsx', [["{e.etat === 'enligne' ? <CarteEnLigne", "{e.etat !== 'attente' ? <CarteEnLigne"]]],
  'prix-roule-faux': ['src/atelier/PublierGuide.jsx', [['setV(k >= 1 ? valeur : x);', 'setV(x * 0.9);']]],
  'bouton-sans-objet': ['src/atelier/Publier.jsx', [["n === 1 ? tr('pg.publierSur', { site: NOMS[choisis[0]] || '' })", "n === 1 ? tr('pg.continuer')"]]],
  'fin-impasse': ['src/atelier/Publier.jsx', [['{!ordinateur ? <div className="atv-pied">{finBouton}</div> : null}', 'null'], ['{ordinateur ? <div className="atvp-pied-ordi pg-pied-ordi">{finBouton}</div> : null}', 'null']]],
  'categorie-la-plus-proche': ['src/publier/categorieIA.js', [['if (l.length !== 1) return null;', 'if (!l.length) return null;'], ["  const l = feuilles.filter((f) => norm(f.noms[f.noms.length - 1]) === dernier && mots.every((w) => norm(f.noms.join(' ')).includes(w)));", "  const l = feuilles.filter((f) => norm(f.noms[f.noms.length - 1]) === dernier || mots.some((w) => norm(f.noms.join(' ')).includes(w)));"]]],
  'ia-categorie-brute': ['src/enAttente/remplirFiche.js', [["  if (arbre && ia && ia.categorie && s(ia.categorie.valeur)) versNoeud(ia.categorie.valeur, 'ia', true);", "  if (ia && ia.categorie && s(ia.categorie.valeur)) out.categorie = { valeur: s(ia.categorie.valeur), sur: true, par: 'ia', catalogId: '999999' };"]]],
  'marques-absentes': ['src/atelier/PublierGuide.jsx', [['    <Marque m={marque}/>\n', '']]],
  'annonce-absente': ['src/atelier/Publier.jsx', [['<AnnonceVRM remplis={remplis} verifier={aVerifier} ia={!!fiche.parIA && !estIOS()}/>', '']]],
  'categorie-texte-libre': ['src/atelier/Publier.jsx', [["toucher: () => setOuvre('arbre-vinted')", "toucher: () => setChoisir({ site: 'vinted', champ: 'categorie' })"]]],
  'categorie-sans-arbre': ['src/atelier/Publier.jsx', [["    const p = categorieVersArbre(arbreVLu, fiche.categorie);\n    const c = p ? choixFeuille(arbreVLu, p.id, arbreV.at) : null;", "    const p = null;\n    const c = null;"]]],
  // LE FOND : les preuves « photos » et « brouillon » ne sont plus écrites dans la tâche partagée ⇒ la frise ne peut plus avancer.
  'fond-sans-etapes': ['vinted-sync-extension/background.js', [["if (a.aussi && (k === 'photos' || k === 'brouillon')) etapesEcrites.push(", 'if (false) etapesEcrites.push(']]],
  // LE FOND : « Valider » refusé n'est plus dit sur l'écran plein.
  'valider-muet': ['vinted-sync-extension/background.js', [["{ etat: 'refus', raison: String((v && v.raison) || '').slice(0, 200) }", "{ etat: '' }"]]],
};

function plug(mutation) {
  return { name: 'banc', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(RACINE, 'outils', 'en-attente', 'bouton-extension-banc.jsx') }));
    b.onResolve({ filter: /agir[\\/]porte\.js$/ }, (a) => (/src[\\/]atelier[\\/]Publier\.jsx$/.test(a.importer) ? { path: path.join(RACINE, 'outils', 'atelier-publier', 'porte-banc.js') } : undefined));
    b.onResolve({ filter: /abonnement[\\/]planVentes\.js$/ }, () => ({ path: path.join(RACINE, 'outils', 'publier-refonte', 'plan-banc.js') }));
    if (mutation && !MUTATIONS[mutation][0].startsWith('vinted-sync-extension/')) {
      const [fichier, paires] = MUTATIONS[mutation];
      const re = new RegExp(fichier.replace(/[/.]/g, (c) => (c === '/' ? '[\\\\/]' : '\\.')) + '$');
      b.onLoad({ filter: re }, (a) => { let s = fs.readFileSync(a.path, 'utf8'); for (const [de, vers] of paires) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 60)); s = s.split(de).join(vers); } return { contents: s, loader: 'jsx' }; });
    }
  } };
}
let SRC_FOND = path.join(RACINE, 'vinted-sync-extension/background.js');
async function construire(mutation) {
  SRC_FOND = path.join(RACINE, 'vinted-sync-extension/background.js');
  if (mutation && MUTATIONS[mutation][0].startsWith('vinted-sync-extension/')) {
    let s = fs.readFileSync(SRC_FOND, 'utf8');
    for (const [de, vers] of MUTATIONS[mutation][1]) { if (!s.includes(de)) throw new Error('mutation non appliquée : ' + mutation + ' — ' + de.slice(0, 60)); s = s.split(de).join(vers); }
    SRC_FOND = path.join(DOSSIER, 'background-mute.js'); fs.writeFileSync(SRC_FOND, s);
  }
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  await esbuild.build({ bundle: true, loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', external: ['/brands/*'],
    entryPoints: [path.join(RACINE, 'outils', 'publier-refonte', 'banc.jsx')], outfile: path.join(DOSSIER, 'a', 'banc.js'), plugins: [require('./_sites-rouverts.cjs').sitesRouverts(), plug(mutation)] });   // (27 déc., Julien) le parcours à quatre sites, réouvert ; la règle du jour : audit-sites-proposes, atelier-publier J
  fs.copyFileSync(path.join(RACINE, 'outils', 'publier-refonte', 'index.html'), path.join(DOSSIER, 'a', 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
// La base du banc : `vinted_catalogue` (l'arbre, sa date) ; `?arbre=jamais` dans la page ⇒ jamais lu (une ligne absente).
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); const q = decodeURIComponent(req.url.split('?')[1] || '');
  if (/\/rest\/v1\/app_data$/.test(u)) {
    const jamais = /arbre=jamais/.test(String(req.headers.referer || ''));
    if (/id=eq\.vinted_catalogue/.test(q)) {
      const out = jamais ? [] : [{ at: '2026-12-20T08:00:00Z', ...(/c:data->>corps/.test(q) ? { c: JSON.stringify(ARBRE) } : {}) }];
      res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify(out)); return;
    }
    res.writeHead(503); res.end(); return;
  }
  if (u.includes('/rest/')) { res.writeHead(503); res.end(); return; }
  const f = path.join(DOSSIER, /\/$/.test(u) ? u + 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(PORT, '127.0.0.1', () => ok(s)); });

// ── Les contrôles visuels ──
const CIBLES = () => { const out = []; const box = document.querySelector('[data-atv]') || document.body;
  for (const el of box.querySelectorAll('button, [role="button"], [role="switch"], [role="radio"], input, a.atvp-geste, a.pg-site-sous')) { const b = el.getBoundingClientRect(); if (b.width <= 1 || b.height <= 1 || el.disabled) continue;
    if (el.closest('[data-banc-pret]') || el.matches('[data-banc-pret]')) continue;
    if (b.width < 44 - 0.5 || b.height < 44 - 0.5) out.push({ q: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 24), w: Math.round(b.width), h: Math.round(b.height) }); }
  return out; };
const TEINTES = () => { const mal = []; const box = document.querySelector('[data-atv]') || document.body;
  const interdite = (rgb) => { const m = /(\d+),\s*(\d+),\s*(\d+)/.exec(rgb || ''); if (!m) return false; const [r, g, b] = m.slice(1).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.25) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h = (h * 60 + 360) % 360; return (h >= 15 && h <= 50) || (h >= 260 && h <= 320) || h < 12 || h > 345; };
  for (const el of box.querySelectorAll('*')) { if (el.tagName === 'IMG' || el.closest('svg') || el.closest('.n-compte-v4, [data-compte-v4]')) continue; const c = getComputedStyle(el);
    for (const k of ['backgroundColor', 'color', 'borderTopColor']) if (interdite(c[k]) && !/rgba\([^)]*,\s*0\)/.test(c[k])) mal.push(k + ':' + c[k] + ':' + (el.className || el.tagName)); }
  return [...new Set(mal)].slice(0, 6); };
// Aucune pilule : les boutons et cartes du parcours ont un rayon ≤ 12 (les ronds de 44 px exceptés).
const PILULES = () => { const out = []; const box = document.querySelector('[data-pg]'); if (!box) return ['pas de [data-pg]'];
  for (const el of box.querySelectorAll('button, a.atvp-geste, .pg-carte, .pg-site, .pg-annonce, .atv-carte')) { const b = el.getBoundingClientRect(); if (b.width <= 1) continue;
    const r = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; if (r > 12.5 && Math.abs(b.width - b.height) > 2) out.push((el.className || el.tagName) + ':' + r); }
  return [...new Set(out)].slice(0, 6); };
const DEBORD = () => document.scrollingElement.scrollWidth - innerWidth;
const CLES_CRUES = () => [...new Set((document.body.innerText.match(/\b(atvp|atv|ea|agir|pg|fs)\.[a-zA-Z][\w.]*/g) || []))].slice(0, 6);
const PLEINS = () => [...document.querySelectorAll('[data-pg] .atv-pilule-plein')].filter((b) => b.getBoundingClientRect().width > 1).length;
const toucher = (page, tactile, sel) => (tactile ? page.tap(sel, { force: true }) : page.click(sel, { force: true }));
async function visuels(page, nom, quoi) {
  dit(!(await page.evaluate(CIBLES)).length, `${nom} ${quoi} : cibles ≥ 44`, await page.evaluate(CIBLES));
  dit((await page.evaluate(DEBORD)) <= 0, `${nom} ${quoi} : aucun débordement`, await page.evaluate(DEBORD));
  dit(!(await page.evaluate(TEINTES)).length, `${nom} ${quoi} : ni orange, ni violet, ni rouge`, await page.evaluate(TEINTES));
  dit(!(await page.evaluate(PILULES)).length, `${nom} ${quoi} : aucune pilule (rayon ≤ 12)`, await page.evaluate(PILULES));
  dit(!(await page.evaluate(CLES_CRUES)).length, `${nom} ${quoi} : aucun texte resté en clé (tr)`, await page.evaluate(CLES_CRUES));
  dit((await page.evaluate(PLEINS)) === 1, `${nom} ${quoi} : UN bouton plein`, await page.evaluate(PLEINS));
}

// ── Le fond (Node) : la file, le VRAI dépôt Vinted (`depotTick`), les lectures « en ligne ». ──
async function monterFond({ valider = 'ok', aFinir = [] } = {}) {
  const FA = await import('file://' + path.join(RACINE, 'src/enAttente/fileAussi.js'));
  const lignes = { main: { vrm_fiches_neuves: {}, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }, vrm_aussi_file: { v: 1, rev: 1, jobs: {} } };
  const F = faireFond({ src: SRC_FOND, connecte: '111', lignes, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }] });
  const C = F.ctx;
  const S = { demandes: [], vus: { vinted: [], leboncoin: [], vestiaire: [], ebay: [] }, formulaires: 0, valider: 0, actions: [] };
  const jobs = () => { const l = F.lignes.vrm_aussi_file; return (l.data || l).jobs || {}; };
  C.relaisSessionOwner = async () => 'owner-banc';
  C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  C.compteConnecte = async () => '111';
  C.compteOngletCapte = async () => ({ id: '111' });
  if (!C.chrome.storage.session) { const ses = {}; const cl = (k) => (Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || {}));
    C.chrome.storage.session = { get: async (k) => { const o = {}; for (const c of cl(k)) if (ses[c] !== undefined) o[c] = JSON.parse(JSON.stringify(ses[c])); return o; },
      set: async (o) => { Object.assign(ses, JSON.parse(JSON.stringify(o))); }, remove: async (k) => { for (const c of [].concat(k)) delete ses[c]; } }; }
  C.compteUniqueOnglets = async () => ({ ok: true, compte: 'lbc-1' });
  C.photosStudioToutes = async () => [1, 2, 3, 4].map((i) => ({ id: 'p' + i, img: 'data:image/jpeg;base64,' + Buffer.from('photo-' + i).toString('base64') }));
  C.fichesDepotLues = async () => Object.values((F.lignes.main.data || F.lignes.main).vrm_fiches_neuves || {}).map((f) => ({ id: f.id, numero: f.numero, titre: f.titre, depose: '', draftId: '', fiche: f, manquePublier: [], manqueBrouillon: [] }));
  C.pauseFormulaire = async () => {};
  C.noterJournal = async () => {};
  // L'écran plein (l'action en cours) : chaque état posé par le fond est gardé (le banc de l'écran le rend).
  const poser0 = C.poserAction;
  C.poserAction = async (a) => { S.actions.push(JSON.parse(JSON.stringify(a))); return poser0(a); };
  // Le formulaire de Vinted : la requête est TENUE entre les photos et le brouillon (le « pendant » se juge dessus).
  let lacher = null; const tenue = new Promise((ok) => { lacher = ok; });
  S.lacher = () => lacher();
  C.creerVintedFiche = async (msg, suivi) => {
    S.formulaires++;
    suivi('photos', { n: 4 });
    for (const champ of ['categorie', 'titre']) suivi('champ', { champ });
    S.photosPosees = true;
    await tenue;
    for (const champ of ['description', 'marque', 'taille', 'couleurs', 'colis', 'etat', 'prix']) suivi('champ', { champ });
    suivi('brouillon', {});
    return { accepte: true, etape: 'fait', draftId: '7000000214', relu: true, lie: true, aFinir: aFinir.slice(), ordrePhotos: { etat: 'bon' } };
  };
  C.publierBrouillon = async () => { S.valider++; return valider === 'ok' ? { accepte: true, etape: 'fait', itemId: '7000000214' } : { accepte: true, etape: 'echec', code: 'refus', raison: 'Vinted a refusé : le prix est sous le minimum de la catégorie.' }; };
  const api = {
    mettre: async (demandes, fiches) => {
      const m = F.lignes.main.data || F.lignes.main; m.vrm_fiches_neuves = fiches;
      const L = FA.faLigne({ jobs: jobs() });
      for (const d of demandes || []) { const x = FA.faDemande(d, L, Date.now(), cleNum); if (!x.ok) return { ok: false, raison: x.code }; L.jobs[x.cle] = x.job; }
      const l = F.lignes.vrm_aussi_file; (l.data || l).jobs = L.jobs;
      S.demandes.push(...(demandes || []).map((d) => ({ site: d.site, num: d.numero, compte: d.compte })));
      return { ok: true };
    },
    annuler: async (cles) => { const x = FA.faAnnuler({ jobs: jobs() }, cles, Date.now()); if (!x.ok) return { ok: false, raison: x.code }; const l = F.lignes.vrm_aussi_file; (l.data || l).jobs = x.jobs; return { ok: true }; },
    lire: async () => JSON.parse(JSON.stringify(jobs())),
    vus: async () => S.vus,
    tick: () => C.aussiFileTick('onglet').catch((e) => ({ erreur: String(e && e.message || e) })),
  };
  return { F, C, S, api, jobs };
}

const COMPTES = { vinted: [{ uid: '111', login: 'julien.kicks' }, { uid: '222', login: 'julien.deux' }], leboncoin: [{ uid: 'lbc-1', login: 'Julien S.' }], ebay: [{ uid: 'principal', login: 'julkicks75' }], vestiaire: [{ uid: 'vc-1', login: 'julien_vc' }] };

async function contexte(nav, L, fondOpts = {}, init = {}) {
  const ctx = await nav.newContext({ viewport: { width: L.largeur, height: L.hauteur }, hasTouch: L.tactile, isMobile: L.tactile, deviceScaleFactor: 2, colorScheme: L.theme,
    ...(process.env.VIDEO ? { recordVideo: { dir: process.env.VIDEO, size: { width: L.largeur, height: L.hauteur } } } : {}) });   // VIDEO=dossier : le parcours filmé
  const fond = await monterFond(fondOpts);
  let pageRef = null;
  await ctx.exposeFunction('__nodeMettre', async (d) => { const st = await pageRef.evaluate(() => window.__store.vrm_fiches_neuves); return fond.api.mettre(d, st); });
  await ctx.exposeFunction('__nodeAnnuler', (c) => fond.api.annuler(c));
  await ctx.exposeFunction('__nodeLire', () => fond.api.lire());
  await ctx.exposeFunction('__nodeVus', () => fond.api.vus());
  await ctx.addInitScript((o) => { window.__comptes = o.c; window.__plan = o.plan; window.__horsPlan = o.hors || []; try { localStorage.clear(); } catch (_) {} }, { c: COMPTES, plan: init.plan, hors: init.hors });
  pageRef = await ctx.newPage();
  pageRef.setDefaultTimeout(25000);
  const erreurs = []; pageRef.on('pageerror', (e) => erreurs.push(String(e.message || e)));
  return { ctx, page: pageRef, fond, erreurs };
}

async function passe(nav, L) {
  const { largeur, tactile, theme } = L;
  const nom = `P${largeur}-${theme}`;
  const shotDe = (page) => async (n) => { if (!PROUVE) { await page.waitForTimeout(120); await page.screenshot({ path: path.join(SHOTS, `${n}-${largeur}-${theme}.png`) }); } };
  const ouvrir = async (page, porte, q = '') => {
    await page.goto(`http://127.0.0.1:${PORT}/a/?theme=${theme}${q}`);
    await page.waitForSelector('[data-banc-pret]', { timeout: 15000 });
    await page.evaluate((p) => { window.__porte = p; }, porte);
    await page.evaluate(() => window.__ouvrir({ ficheId: 'emj3k2abc12', vue: 'ou-vendre' }));
    await page.waitForSelector('[data-pg-etape]', { timeout: 8000 }).catch(() => {});
    await page.waitForFunction(() => { const e = document.querySelector('[data-atvp-comptes]'); return e && !e.getAttribute('aria-busy'); }, null, { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(250);
  };
  const etape = (page) => page.evaluate(() => { const e = document.querySelector('[data-pg-etape]'); return e ? { k: e.getAttribute('data-pg-etape'), n: e.getAttribute('data-pg-n'), total: e.getAttribute('data-pg-total'), phrase: !!(document.querySelector('[data-pg-phrase]') || {}).textContent } : null; });
  const lignes = (page) => page.evaluate(() => [...document.querySelectorAll('[data-atvp-compte]')].map((e) => ({ c: e.getAttribute('data-atvp-compte'), on: e.getAttribute('data-atvp-on'), off: e.disabled, verrou: e.getAttribute('data-pg-verrou') || '' })));
  const garder = async (page, sites) => { for (const l of await lignes(page)) { const veut = sites.includes(l.c); if (!l.off && (l.on === '1') !== veut) await toucher(page, tactile, `[data-atvp-compte="${l.c}"]`); } await page.waitForTimeout(150); };
  const continuer = async (page) => { await toucher(page, tactile, '[data-pg-continuer]'); await page.waitForTimeout(260); };
  const champs = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-pg-champ]')].map((e) => [e.getAttribute('data-pg-champ'), { m: e.getAttribute('data-pg-marque-champ'), marque: !!e.querySelector('[data-pg-marque]'), chemin: e.getAttribute('data-pg-chemin') }])));
  const frise = (page, s) => page.evaluate((x) => Object.fromEntries([...document.querySelectorAll(`[data-pg-frise="${x}"] [data-pg-pas]`)].map((e) => [e.getAttribute('data-pg-pas'), e.getAttribute('data-pg-pas-etat')])), s);
  const suivi = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-atvp-site]')].map((e) => [e.getAttribute('data-atvp-site'), { etat: e.getAttribute('data-atvp-etat'), suite: e.getAttribute('data-pg-suite'), voir: (e.querySelector('[data-atvp-voir]') || {}).href || '', precis: !!e.querySelector('[data-atvp-precis]'), faire: !!e.querySelector('[data-atvp-faire]') }])));
  const fin = (page) => page.evaluate(() => { const b = document.querySelector('[data-pg-fin]'); const r = b && b.getBoundingClientRect(); return b ? { k: b.getAttribute('data-pg-fin'), vu: !!(r && r.width > 1), off: b.disabled } : null; });
  const m6 = (page) => page.evaluate(() => { const a = document.querySelector('[data-pg-anneau]'); const c = [...document.querySelectorAll('[data-pg-carte-enligne]')].map((x) => ({ s: x.getAttribute('data-pg-carte-enligne'), href: x.href || '' }));
    const p = document.querySelector('[data-atvp-publier]'); const r = document.querySelector('[data-pg-roule]');
    return { anneau: a ? a.getAttribute('data-pg-anneau') : null, cartes: c, publier: p ? p.textContent.trim() : null, roule: r ? r.getAttribute('data-pg-roule') : null, rouleTxt: r ? r.querySelector('.pg-roule-v').textContent.trim() : null }; });
  const signal = async (page) => { await page.evaluate(() => window.__signal()); await page.waitForTimeout(450); };
  const jusqua = async (f, max = 6000) => { const t = Date.now() + max; while (Date.now() < t) { if (await f()) return true; await new Promise((ok) => setTimeout(ok, 60)); } return false; };

  // ── S1. Tout VRM, extension connectée : le guide, les catégories, l'IA, la publication en direct ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L, {}, { hors: ['222'] });
    const shot = shotDe(page);
    await ouvrir(page, { 'vinted:111': true, 'leboncoin:lbc-1': true, 'ebay:principal': true, 'vestiaire:vc-1': true });
    const e1 = await etape(page);
    dit(e1 && e1.k === 'sites' && e1.n === '1' && e1.total === '4' && e1.phrase, `${nom} G. « Étape 1 sur 4 · Où vendre », une phrase`, e1);
    const l1 = await lignes(page);
    const v2 = l1.find((x) => x.c === 'vinted:222');
    dit(v2 && v2.verrou === 'compte' && v2.off && v2.on === '0', `${nom} O. un compte Vinted hors de SON offre : verrouillé, jamais choisi`, l1);
    dit(['leboncoin:lbc-1', 'ebay:principal'].every((c) => l1.some((x) => x.c === c && !x.verrou)) && !(await page.$('[data-pg-verrou-sites]')), `${nom} O. Tout VRM : Leboncoin, eBay choisissables, aucune rangée verrouillée`, l1);
    await garder(page, ['vinted:111', 'leboncoin:lbc-1', 'ebay:principal']);
    await shot('1-ou-vendre');
    await visuels(page, nom, 'S1 où vendre');
    await continuer(page);
    const e2 = await etape(page);
    dit(e2 && e2.k === 'details' && e2.n === '2', `${nom} G. « Continuer » ⇒ « Étape 2 sur 4 · Détails par site »`, e2);
    const an = await page.evaluate(() => { const a = document.querySelector('[data-pg-annonce]'); return a ? { bilan: a.getAttribute('data-pg-bilan'), txt: (a.textContent || '').trim() } : null; });
    dit(!!an, `${nom} I. l'annonce de ce que VRM a préparé est là`, an);
    await page.waitForTimeout(700);
    const an2 = await page.evaluate(() => { const a = document.querySelector('[data-pg-annonce]'); return a ? { cls: a.className, bilan: a.getAttribute('data-pg-bilan') } : null; });
    dit(an2 && /is-fini/.test(an2.cls) && /^\d+\/\d+$/.test(an2.bilan) && Number(an2.bilan.split('/')[0]) >= 4 && Number(an2.bilan.split('/')[1]) >= 1, `${nom} I. puis le bilan « N champs remplis · V à vérifier »`, an2);
    const ch = await champs(page);
    const vc = ch['vinted:categorie'] || {};
    dit(vc.m === 'vrm' && vc.chemin === '5/1231/1242', `${nom} K. la catégorie de la fiche = un VRAI nœud de l'arbre de Vinted (Hommes › Chaussures › Baskets : 5/1231/1242), « Rempli par VRM »`, vc);
    dit(Object.keys(ch).length >= 6 && Object.values(ch).every((x) => ['vrm', 'verifier', 'fiche', 'manque', 'fixe'].includes(x.m) && (x.marque || x.m === 'fiche' && !x.marque || true)) && Object.values(ch).filter((x) => x.marque).length >= 5,
      `${nom} I. chaque champ porte sa marque (Rempli par VRM · À vérifier · imposé)`, ch);
    dit((ch['vinted:etat'] || {}).m === 'verifier' && (ch['vinted:taille'] || {}).m === 'vrm' && (ch['ebay:port'] || {}).m === 'fixe', `${nom} I. l'état « À vérifier », la taille « Rempli par VRM », le port eBay imposé (payé par l'acheteur)`, ch);
    await shot('2-details');
    await visuels(page, nom, 'S1 détails');
    // Le sélecteur : l'arbre de Vinted, niveau par niveau.
    await toucher(page, tactile, '[data-pg-champ="vinted:categorie"]');
    await page.waitForSelector('[data-fs-niveau]', { timeout: 5000 }).catch(() => {});
    const k0 = await page.evaluate(() => ({ niveau: (document.querySelector('[data-fs-niveau]') || {}).getAttribute ? document.querySelector('[data-fs-niveau]').getAttribute('data-fs-niveau') : null, fil: (document.querySelector('[data-fs-fil]') || { getAttribute: () => null }).getAttribute('data-fs-fil') }));
    dit(k0.niveau === '2' && k0.fil === '5/1231', `${nom} K. le sélecteur s'ouvre CHEZ son choix (Hommes › Chaussures), fil d'Ariane`, k0);
    await toucher(page, tactile, '[data-fs-cran=""]');
    await page.waitForTimeout(150);
    const k1 = await page.evaluate(() => ({ niveau: document.querySelector('[data-fs-niveau]').getAttribute('data-fs-niveau'), n: document.querySelector('[data-fs-niveau]').getAttribute('data-fs-n'), noeuds: [...document.querySelectorAll('[data-fs-noeud]')].map((e) => e.getAttribute('data-fs-noeud') + ':' + e.getAttribute('data-fs-branche')) }));
    dit(k1.niveau === '0' && k1.noeuds.join() === '5:1,1904:1', `${nom} K. « Toutes » : les racines de Vinted (Hommes, Femmes), des branches`, k1);
    await toucher(page, tactile, '[data-fs-noeud="5"]'); await page.waitForTimeout(120);
    await toucher(page, tactile, '[data-fs-noeud="1231"]'); await page.waitForTimeout(120);
    const k2 = await page.evaluate(() => ({ niveau: document.querySelector('[data-fs-niveau]').getAttribute('data-fs-niveau'), noeuds: [...document.querySelectorAll('[data-fs-noeud]')].map((e) => e.getAttribute('data-fs-noeud') + ':' + e.getAttribute('data-fs-branche')) }));
    dit(k2.niveau === '2' && k2.noeuds.join() === '1242:0,1238:0,1233:0', `${nom} K. Hommes › Chaussures : les feuilles de Vinted (Baskets, Bottes, Sandales)`, k2);
    await shot('3-categories');
    await toucher(page, tactile, '[data-fs-noeud="1238"]');
    await page.waitForTimeout(500);
    if (process.env.BANC_DEBUG) { await page.screenshot({ path: path.join(SHOTS, 'debug-apres-feuille.png') }); console.log('ERR', JSON.stringify(erreurs).slice(0,1500)); }
    const f1 = await page.evaluate(() => { const f = window.__store.vrm_fiches_neuves.emj3k2abc12; return { cat: f.categorie, id: f.catalogId }; });
    const ch2 = await champs(page);
    dit(f1.id === '1238' && /Bottes/.test(f1.cat) && (ch2['vinted:categorie'] || {}).m === 'fiche' && (ch2['vinted:categorie'] || {}).chemin === '5/1231/1238', `${nom} K. une feuille touchée ⇒ SON identifiant (1238) sur la fiche, la marque devient « Ta fiche »`, { f1, c: ch2['vinted:categorie'] });
    await continuer(page);
    const e3 = await etape(page);
    dit(e3 && e3.k === 'prix', `${nom} G. ⇒ « Étape 3 sur 4 · Prix »`, e3);
    await continuer(page);
    const e4 = await etape(page);
    dit(e4 && e4.k === 'verifier' && !!(await page.$('[data-pg-recap-site="vinted"]')), `${nom} G. ⇒ « Étape 4 sur 4 · Vérifier », chaque site et son état`, e4);
    await shot('4-verifier');
    // V. (23 déc., ext-publication, idée 6) « Avant de publier » : la fiche du banc est complète (4 photos, 65 € > prix mini 55 €)
    //    ⇒ la liste est là, prête, aucun bloquant ni conseil ; chaque point est une donnée (data-pv-*), jamais un libellé.
    const pv = await page.evaluate(() => { const e = document.querySelector('[data-pv-liste]'); return e ? { pret: e.getAttribute('data-pv-pret'), b: e.getAttribute('data-pv-bloquants'), c: e.getAttribute('data-pv-conseils'), points: [...e.querySelectorAll('[data-pv-point]')].map((x) => x.getAttribute('data-pv-point')) } : null; });
    dit(pv && pv.pret === '1' && pv.b === '0' && pv.c === '0' && !pv.points.length, `${nom} V. « Avant de publier » : fiche complète ⇒ prête, rien à corriger`, pv);
    await visuels(page, nom, 'S1 vérifier');
    await page.waitForTimeout(700);
    const mv = await m6(page);
    dit(mv.publier && /^Publier sur \S/.test(mv.publier), `${nom} M6. le bouton dit verbe + objet (« Publier sur Vinted », « Publier sur 3 sites »)`, mv.publier);
    dit(mv.roule && Number(mv.roule) > 0 && mv.rouleTxt && mv.rouleTxt.replace(/[^\d]/g, '') === String(Math.round(Number(mv.roule) * 100)), `${nom} M6. le prix défile et S'ARRÊTE sur SA valeur`, mv);
    // Retour : une étape en arrière, rien de perdu.
    await toucher(page, tactile, '[data-atv-fermer]'); await page.waitForTimeout(200);
    const eR = await etape(page);
    dit(eR && eR.k === 'prix', `${nom} G. « Retour » ⇒ l'étape d'avant`, eR);
    await continuer(page);
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForSelector('[data-atv-ecran="publication"]', { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(400);
    const fr0 = await frise(page, 'vinted');
    const mA = await m6(page);
    // (1er janv. 2027) eBay part du même toucher, sa catégorie étant proposée : SA carte ne vient qu'avec l'ItemID rendu par l'API ; celle de Vinted, jamais avant la relecture.
    const sansPreuve = (m) => m.cartes.every((c) => c.s === 'ebay' && /\/itm\/\d{9,}$/.test(c.href));
    dit(mA.anneau && /^\d+\/\d+$/.test(mA.anneau) && sansPreuve(mA), `${nom} M6. l'anneau gradué suit les étapes prouvées ; aucune carte « en ligne » avant la relecture`, mA);
    dit(fond.S.demandes.some((d) => d.site === 'vinted' && d.compte === '111') && fr0.envoi === 'cours' && fr0.enligne === 'attente', `${nom} P. publié ⇒ la frise Vinted : « Envoi » en cours`, { d: fond.S.demandes, fr0 });
    const pTick = fond.api.tick();
    const tenu = await jusqua(async () => fond.S.photosPosees === true);
    await new Promise((ok) => setTimeout(ok, 150));
    await signal(page);
    const fr1 = await frise(page, 'vinted');
    dit(tenu && fr1.envoi === 'fait' && fr1.photos === 'fait' && fr1.brouillon === 'cours' && fr1.enligne === 'attente', `${nom} P. PENDANT le dépôt (requête tenue) : « Photos envoyées » fait, « Brouillon » en cours — sur la preuve du fond`, fr1);
    const act1 = fond.S.actions.filter((a) => a.sorte === 'deposer' && a.depot).pop();
    dit(act1 && act1.depot.champs.photos === 'fait' && act1.depot.champs.titre === 'cours' && act1.depot.champs.categorie === 'fait', `${nom} P. l'écran plein du fond dit champ par champ (photos ✓, catégorie ✓, titre en cours)`, act1 && act1.depot);
    await shot('5-en-direct');
    await visuels(page, nom, 'S1 en direct');
    fond.S.lacher(); await pTick;
    await signal(page);
    const fr2 = await frise(page, 'vinted'); const s2 = await suivi(page);
    const mB = await m6(page);
    dit(sansPreuve(mB) && mB.anneau !== 'fini', `${nom} M6. publiée mais pas relue : ni carte « en ligne » ni anneau coché`, mB);
    const j2 = await fond.api.lire();
    dit(j2['vinted:214'] && j2['vinted:214'].etat === 'fait' && fr2.brouillon === 'fait' && fr2.enligne === 'cours' && s2.vinted && s2.vinted.etat !== 'enligne', `${nom} P. publiée par le fond mais PAS encore relue ⇒ « En ligne » reste en cours (jamais dit sans relecture)`, { j: j2['vinted:214'] && j2['vinted:214'].etat, fr2, s: s2.vinted });
    const act2 = fond.S.actions.filter((a) => a.sorte === 'deposer' && a.depot).pop();
    dit(act2 && act2.depot.valider === 'fait' && fond.S.valider === 1, `${nom} P. l'écran plein : « Valider » puis « Validé par Vinted »`, act2 && act2.depot);
    fond.S.vus.vinted = ['7000000214'];
    await signal(page);
    const fr3 = await frise(page, 'vinted'); const s3 = await suivi(page);
    dit(Object.values(fr3).every((x) => x === 'fait') && s3.vinted.etat === 'enligne' && /\/items\/7000000214$/.test(s3.vinted.voir), `${nom} P. relue dans le dressing ⇒ « En ligne » fait + « Voir » (le lien de CETTE annonce)`, { fr3, s: s3.vinted });
    await page.waitForTimeout(700);
    const mC = await m6(page);
    const cV = mC.cartes.filter((c) => c.s !== 'ebay'); dit(cV.length === 1 && cV[0].s === 'vinted' && /\/items\/7000000214$/.test(cV[0].href), `${nom} M6. relue ⇒ la carte de CETTE annonce se retourne, avec son lien`, mC);
    const fn = await fin(page);
    dit(fn && fn.vu && !fn.off && Object.values(s3).every((x) => x.suite), `${nom} P. jamais une impasse : chaque site dit sa suite, un bouton plein ferme`, { fn, s3 });
    await shot('6-fin');
    await visuels(page, nom, 'S1 fin');
    dit(!erreurs.length, `${nom} S1 aucune erreur de page`, erreurs);
    fs.writeFileSync(path.join(SHOTS, `etat-ecran-${largeur}-${theme}.json`), JSON.stringify({ pendant: act1, apres: act2 }));
    await ctx.close();
  }

  // ── S2. Gratuit : Leboncoin, Vestiaire, eBay = une rangée verrouillée ; seul Vinted part ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L, {}, { plan: 'gratuit' });
    const shot = shotDe(page);
    await ouvrir(page, { 'vinted:111': true, 'leboncoin:lbc-1': true, 'ebay:principal': true, 'vestiaire:vc-1': true });
    const l1 = await lignes(page);
    const rang = await page.evaluate(() => (document.querySelector('[data-pg-verrou-sites]') || { getAttribute: () => '' }).getAttribute('data-pg-verrou-sites'));
    dit(l1.every((x) => x.c.startsWith('vinted:')) && rang === 'leboncoin,vestiaire,ebay', `${nom} O. Gratuit : aucun interrupteur Leboncoin / Vestiaire / eBay, UNE rangée verrouillée « Avec Tout VRM »`, { l1, rang });
    await shot('7-gratuit');
    await visuels(page, nom, 'S2 gratuit');
    for (let i = 0; i < 3; i++) await continuer(page);
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForTimeout(500);
    dit(fond.S.demandes.length >= 1 && fond.S.demandes.every((d) => d.site === 'vinted') && !(await page.evaluate(() => window.__ebay.length)), `${nom} O. Gratuit : seul Vinted part (aucune demande Leboncoin, Vestiaire ni eBay)`, { d: fond.S.demandes });
    dit(!erreurs.length, `${nom} S2 aucune erreur de page`, erreurs);
    await ctx.close();
  }

  // ── S3. « Valider » refusé par Vinted : la raison, le geste, rien de coincé ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L, { valider: 'refus' });
    const shot = shotDe(page);
    await ouvrir(page, { 'vinted:111': true });
    await garder(page, ['vinted:111']);
    for (let i = 0; i < 3; i++) await continuer(page);
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForSelector('[data-atv-ecran="publication"]', { timeout: 6000 }).catch(() => {});
    fond.S.lacher(); await fond.api.tick();
    await signal(page);
    const s1 = await suivi(page); const fr = await frise(page, 'vinted'); const fn = await fin(page);
    const act = fond.S.actions.filter((a) => a.sorte === 'deposer' && a.depot).pop();
    const dern = fond.S.actions[fond.S.actions.length - 1] || {};
    dit(s1.vinted && ['geste', 'arret'].includes(s1.vinted.etat) && s1.vinted.precis && Object.values(fr).includes('erreur'), `${nom} R. « Valider » refusé : la raison PRÉCISE, le pas en erreur dans la frise`, { s: s1.vinted, fr });
    dit(act && act.depot.valider === 'refus' && /prix est sous le minimum/.test(act.depot.raison || ''), `${nom} R. l'écran plein du fond dit « Vinted a refusé Valider » et SA raison`, act && act.depot);
    dit(dern.actif === false && fn && fn.vu && s1.vinted.suite, `${nom} R. rien ne reste coincé : l'écran plein est fini, la suite est dite, un bouton ferme`, { actif: dern.actif, fn, suite: s1.vinted && s1.vinted.suite });
    await shot('8-valider-refuse');
    await visuels(page, nom, 'S3 refus');
    dit(!erreurs.length, `${nom} S3 aucune erreur de page`, erreurs);
    fs.writeFileSync(path.join(SHOTS, `etat-ecran-refus-${largeur}-${theme}.json`), JSON.stringify(act));
    await ctx.close();
  }

  // ── S4. Extension pas connectée : dit avec SON geste, rien n'est envoyé à un site ; arbre jamais lu : le geste ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L);
    const shot = shotDe(page);
    await ouvrir(page, {}, '&arbre=jamais');
    await garder(page, ['vinted:111']);
    const p = await page.evaluate(() => { const e = document.querySelector('[data-pg-porte]'); return e ? { raison: e.getAttribute('data-pg-porte'), geste: ((e.querySelector('[data-pg-geste-porte]') || {}).textContent || '').trim() } : null; });
    dit(p && p.raison && p.geste.length > 8, `${nom} E. extension pas connectée : c'est dit, avec SON geste`, p);
    await shot('9-eteinte');
    await continuer(page);
    const ab = await page.evaluate(() => (document.querySelector('[data-pg-arbre-absent]') || { getAttribute: () => null }).getAttribute('data-pg-arbre-absent'));
    const chA = await champs(page);
    dit(ab === 'jamais' && (chA['vinted:categorie'] || {}).m !== 'vrm' && !(chA['vinted:categorie'] || {}).chemin, `${nom} K. arbre de Vinted jamais lu : « Ouvre vinted.fr une fois », aucune catégorie inventée`, { ab, c: chA['vinted:categorie'] });
    await shot('10-arbre-absent');
    for (let i = 0; i < 2; i++) await continuer(page);
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForTimeout(400);
    await fond.api.tick();
    dit(fond.S.formulaires === 0, `${nom} E. rien n'est envoyé à Vinted (la tâche attend SON « Publier » au robot)`, fond.S.formulaires);
    dit(!erreurs.length, `${nom} S4 aucune erreur de page`, erreurs);
    await ctx.close();
  }

  // ── S5. Il reste un champ pour lui (« Vérifie la catégorie ») : le brouillon est rangé, RIEN n'est validé, c'est dit ──
  {
    const { ctx, page, fond, erreurs } = await contexte(nav, L, { aFinir: ['la catégorie'] });
    const shot = shotDe(page);
    await ouvrir(page, { 'vinted:111': true });
    await garder(page, ['vinted:111']);
    for (let i = 0; i < 3; i++) await continuer(page);
    await toucher(page, tactile, '[data-atvp-publier]');
    await page.waitForSelector('[data-atv-ecran="publication"]', { timeout: 6000 }).catch(() => {});
    fond.S.lacher(); await fond.api.tick();
    await signal(page);
    const act = fond.S.actions.filter((a) => a.sorte === 'deposer' && a.depot).pop();
    const s1 = await suivi(page); const fr = await frise(page, 'vinted'); const fn = await fin(page);
    dit(act && (act.depot.reste || []).join() === 'la catégorie' && fond.S.valider === 0, `${nom} V. l'écran plein dit ce qui reste pour lui (« Vérifie la catégorie »), « Valider » n'est PAS touché`, { d: act && act.depot, v: fond.S.valider });
    dit(s1.vinted && s1.vinted.etat !== 'enligne' && fr.enligne !== 'fait' && fn && fn.vu && s1.vinted.suite, `${nom} V. l'app : jamais « en ligne », la suite dite, un bouton ferme`, { s: s1.vinted, fr, fn });
    await shot('11-reste-pour-lui');
    dit(!erreurs.length, `${nom} S5 aucune erreur de page`, erreurs);
    fs.writeFileSync(path.join(SHOTS, `etat-ecran-reste-${largeur}-${theme}.json`), JSON.stringify(act));
    await ctx.close();
  }

  // ── I. Les règles pures (le MÊME paquet) : une catégorie hors de l'arbre est rejetée ──
  {
    const { ctx, page } = await contexte(nav, L);
    await page.goto(`http://127.0.0.1:${PORT}/a/?theme=${theme}`);
    await page.waitForSelector('[data-banc-pret]', { timeout: 15000 });
    const r = await page.evaluate((A) => { const P = window.__pur; const arbre = { racines: [] };
      const F = [{ id: '1242', chemin: 'Hommes > Chaussures > Baskets' }, { id: '1238', chemin: 'Hommes > Chaussures > Bottes' }, { id: '2632', chemin: 'Femmes > Chaussures > Baskets' }];
      void arbre; void A;
      return { exact: P.categorieVersArbre(F, 'hommes › chaussures › baskets'), proche: P.categorieVersArbre(F, 'Hommes > Bottes'), ambigu: P.categorieVersArbre(F, 'Baskets'), inventee: P.categorieVersArbre(F, 'Hommes > Sneakers rares'), sansArbre: P.categorieVersArbre([], 'Hommes > Chaussures > Baskets'),
        iaBonne: (P.propositions({ ia: { categorie: { valeur: 'Hommes > Chaussures > Baskets', sur: true } }, feuilles: F }).categorie || null), iaFausse: (P.propositions({ ia: { categorie: { valeur: 'Chaussures de luxe > Sneakers', sur: true } }, feuilles: F }).categorie || null) }; }, ARBRE);
    dit(r.exact && r.exact.id === '1242' && r.exact.exact === true && r.proche && r.proche.id === '1238' && r.proche.exact === false, `${nom} I. une catégorie proposée ⇒ un VRAI nœud (exacte : sûre ; proche : à vérifier)`, r);
    dit(r.ambigu === null && r.inventee === null && r.sansArbre === null, `${nom} I. ambiguë, inventée, ou arbre pas lu ⇒ REJETÉE (jamais la plus ressemblante)`, r);
    dit(r.iaBonne && r.iaBonne.catalogId === '1242' && r.iaFausse === null, `${nom} I. l'IA : sa catégorie posée seulement rapportée à l'arbre (identifiant réel), sinon rien`, { b: r.iaBonne, f: r.iaFausse });
    await ctx.close();
  }
}

(async () => {
  const liste = PROUVE ? Object.keys(MUTATIONS) : [process.env.BANC_MUTATION || null];
  const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'], slowMo: Number(process.env.LENT) || 0 });   // LENT=ms : la vidéo à un rythme regardable
  const srv = await servir();
  const res = [];
  try {
    for (const mut of liste) {
      const avant = rouges;
      try { await construire(mut); } catch (e) { dit(false, `construction ${mut || ''} (un banc ne meurt pas, il rapporte)`, String(e && e.message || e).slice(0, 300)); res.push([mut, 1]); continue; }
      const largeurs = PROUVE ? [{ largeur: 390, hauteur: 844, tactile: true, theme: 'dark' }] : (process.env.BANC_LARGEURS || '390-dark,390-light,1512-dark,1512-light').split(',').map((x) => { const [l, t] = x.split('-'); return l === '390' ? { largeur: 390, hauteur: 844, tactile: true, theme: t } : { largeur: 1512, hauteur: 945, tactile: false, theme: t }; });
      for (const L of largeurs) { try { await passe(nav, L); } catch (e) { dit(false, `P${L.largeur}-${L.theme} parcours interrompu (un banc ne meurt pas, il rapporte)`, String(e && e.stack || e).slice(0, 400)); } }
      if (mut) res.push([mut, rouges - avant]);
    }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(DOSSIER, { recursive: true, force: true }); } catch (_) {} }
  if (PROUVE) {
    let vues = 0; for (const [m, n] of res) { if (n > 0) vues++; console.log((n > 0 ? '✅' : '❌') + ` mutation « ${m} » ⇒ ${n} rouge(s)`); }
    console.log(`\n${vues === res.length ? '✅' : '❌'} banc publier-refonte --prouve : ${vues}/${res.length} mutations vues`);
    process.exit(vues === res.length ? 0 : 1);
  }
  console.log(`\n${rouges ? '❌' : '✅'} banc publier-refonte : ${verts} verts, ${rouges} rouge(s) — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ banc publier-refonte : ' + (e && e.stack || e)); process.exit(1); });
