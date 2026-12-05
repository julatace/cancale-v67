// ═══════════════════════════════════════════════════════════
//  BANC — LA MISE EN LIGNE ET LE LIEN, DANS L'ÎLE (3 déc., lot animations-voyage)
//  Construit outils/animations-voyage/ (esbuild, hors paquet de prod) : le VRAI dossier « En attente »
//  (src/enAttente/EnAttente.jsx), la VRAIE feuille « C'est la même paire » (src/AtelierPaire.jsx) branchée comme
//  src/ecrans/FichePaire.jsx (geste annulable réel, src/gesteAnnulable.js), la séquence eBay de src/ecrans/Ebay.jsx et
//  la VRAIE île (src/natif/Ile.jsx), sur une base INVENTÉE. La file « Publier aussi » est tenue par la page et relue par
//  l'app sur l'événement de l'extension (`vrm:ext` aussifile), le chemin réel. Mesures : data-* de l'île posés par
//  src/natif/voyage.js et relier-anim.js, journaux `data-voyage-journal` / `data-lien-journal` sur <html>.
//   V1. SON « Mettre en file » ⇒ UNE île « en route » (deux sites, 0/2), aucune « en ligne » ;
//   V2. tâche FAITE avec l'identifiant de l'annonce ⇒ l'île dit « En ligne sur Leboncoin », 1/2, la pilule « Voir » ;
//   V3. tâche « pas su » (peut-être publiée) ⇒ JAMAIS « en ligne » : la raison, UN geste, l'île reste ;
//   V4. tâche « faite » SANS identifiant ⇒ jamais « en ligne » (la preuve est l'identifiant, pas le mot) ;
//   E1. eBay : ItemID rendu ⇒ « En ligne sur eBay » ; E2. pas de réponse ⇒ retour, rien d'« en ligne » ;
//   L1. « C'est la même paire », écriture acceptée ⇒ les deux photos fondues, « Reliés · N°412 » ;
//   L2. écriture refusée ⇒ « Pas reliés » et la raison, jamais « relie » ;
//   R1. « Relier achats et ventes » (src/RelierGlisser.jsx), geste enregistré ⇒ reliés (N°233) ;
//   R2. geste refusé par la base ⇒ pas reliés ; R3. rien écrit (`onRelier` faux) ⇒ pas reliés, jamais « relie ».
//  `--prouve` : quatre mutations (« en ligne » sur « pas su » ; « reliés » sur une écriture refusée ; l'écran qui dit « en
//  ligne » pour une tâche terminée sans preuve ; « Relier » qui affirme sur l'intention) ⇒ le banc DOIT rougir.
//  `VIDEO=<dossier>` : enregistre (sombre, 390) publier-ok, publier-ko, relier ; MP4 par ffmpeg s'il est là.
//  LARGEURS / THEMES : comme les autres bancs (390,1512 · clair,sombre).
// ═══════════════════════════════════════════════════════════
'use strict';
require('./_garde-reseau.cjs');   // (4 déc., erreurs-prod) la garde réseau posée par le banc LUI-MÊME (pas seulement par NODE_OPTIONS) : rien ne joint la vraie base
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), cp = require('child_process');
const RACINE = path.join(__dirname, '..', '..');
const NM = [path.join(RACINE, 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable'); process.exit(1); }
try { require(path.join(__dirname, '_porte-banc.cjs')); } catch (_) {}
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require('./_esbuild-app.cjs')(path.join(NM, 'esbuild'));
const PORT = Number(process.env.BANC_PORT) || (21000 + Math.floor(Math.random() * 8000));
const PROUVE = process.argv.includes('--prouve');
const VIDEO = process.env.VIDEO || '';
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-animations-voyage');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre');
fs.mkdirSync(SHOTS, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; if (!PROUVE) console.log('  ✅ ' + quoi); } else { rouges++; if (!PROUVE) console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } };

const OUT = path.join(RACINE, 'outils', 'en-attente');
const MUTATIONS = ['voyage-sans-preuve', 'aimant-sur-refus', 'ecran-fait-entrer', 'relier-sur-intention'];
function construire(dossier, mutation) {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(dossier, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  const muter = { name: 'muter', setup(b) {
    b.onResolve({ filter: /^\.\.\/App\.jsx$/ }, () => ({ path: path.join(OUT, 'app-banc.js') }));
    b.onResolve({ filter: /ecrans[\\/]Ebay\.jsx$/ }, () => ({ path: path.join(OUT, 'app-banc.js') }));
    b.onResolve({ filter: /compteBloqueEtat\.js$/ }, () => ({ path: path.join(OUT, 'compte-bloque-banc.js') }));
    b.onResolve({ filter: /BoutonExtension\.jsx$/ }, () => ({ path: path.join(OUT, 'bouton-extension-banc.jsx') }));
    if (!mutation) return;
    b.onLoad({ filter: /src[\\/](natif[\\/](voyage|relier-anim)\.js|enAttente[\\/]EnAttente\.jsx|RelierGlisser\.jsx)$/ }, (a) => {
      let s = fs.readFileSync(a.path, 'utf8');
      if (mutation === 'voyage-sans-preuve' && /voyage\.js$/.test(a.path)) s = s.replace("if (p.etat === 'fait' && /^[\\w-]{1,40}$/.test(String(p.id || ''))) return 'arrive';", "if (['fait', 'pas-su'].includes(p.etat)) return 'arrive';");
      if (mutation === 'aimant-sur-refus' && /relier-anim\.js$/.test(a.path)) s = s.replace("r && r.ok === true ? relie()", "r && r.ok !== null ? relie()");
      if (mutation === 'ecran-fait-entrer' && /EnAttente\.jsx$/.test(a.path)) s = s.replace("else if (q === 'arrive' && voys.current[s])", "else if ((q === 'arrive' || q === 'retour') && voys.current[s])");
      if (mutation === 'relier-sur-intention' && /relier-anim\.js$/.test(a.path)) s = s.replace(": id > avant ? issueGeste(gestes, id) : Promise.resolve({ ok: null });", ": Promise.resolve({ ok: true });");
      return { contents: s, loader: /\.jsx$/.test(a.path) ? 'jsx' : 'js' };
    });
  } };
  return esbuild.build({ entryPoints: [path.join(RACINE, 'outils', 'animations-voyage', 'banc.jsx')], bundle: true, outfile: path.join(dossier, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'error', plugins: [muter] })
    .then(() => fs.copyFileSync(path.join(OUT, 'index.html'), path.join(dossier, 'index.html')));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const servir = (dossier, port) => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/rest/v1/app_data') { res.writeHead(200, { 'content-type': 'application/json' }); res.end('[]'); return; }
  if (/^\/brands\/[\w-]+\.svg$/.test(u) && fs.existsSync(path.join(RACINE, 'public', u))) { res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.readFileSync(path.join(RACINE, 'public', u))); return; }
  const f = path.join(dossier, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(dossier) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); });
  s.listen(port, '127.0.0.1', () => ok(s)); });

const journal = (page) => page.evaluate(() => ({ v: document.documentElement.getAttribute('data-voyage-journal') || '', l: document.documentElement.getAttribute('data-lien-journal') || '' }));
const attendreJournal = (page, quoi, mot, ms = 6000) => page.waitForFunction(([q, m]) => (document.documentElement.getAttribute(q === 'v' ? 'data-voyage-journal' : 'data-lien-journal') || '').includes(m), [quoi, mot], { timeout: ms }).then(() => true, () => false);
// L'île telle qu'elle est (une seule) : ses data-*, son texte, ses pilules d'action, sa taille.
const ile = (page) => page.evaluate(() => { const x = document.querySelector('.n-ile'); if (!x) return null; const q = x.getBoundingClientRect(); const d = {};
  for (const a of x.attributes) if (a.name.startsWith('data-')) d[a.name.slice(5)] = a.value;
  return { d, txt: x.textContent, actions: [...x.querySelectorAll('.n-ile-action')].map((b) => b.textContent), rond: (x.querySelector('[data-n-ile-rond]') || { getAttribute: () => '' }).getAttribute('data-n-ile-rond'),
    progres: (x.querySelector('[data-n-ile-progres]') || { getAttribute: () => '' }).getAttribute('data-n-ile-progres'), fusion: (x.querySelector('[data-n-ile-fusion]') || { getAttribute: () => '' }).getAttribute('data-n-ile-fusion'),
    w: Math.round(q.width), h: Math.round(q.height), top: Math.round(q.top), n: document.querySelectorAll('.n-ile').length }; });
// L'île ne couvre aucun bouton du haut (la croix d'une feuille).
const couvreBouton = (page) => page.evaluate(() => { const x = document.querySelector('.n-ile'); if (!x) return []; const q = x.getBoundingClientRect();
  return [...document.querySelectorAll('.n-feuille-croix, [role="dialog"] button')].filter((b) => !b.closest('.n-ile-zone')).map((b) => b.getBoundingClientRect())
    .filter((r) => r.width > 0 && r.width < 120 && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top).map((r) => Math.round(r.left) + ',' + Math.round(r.top)); });
const attendreIle = (page, attr, val, ms = 6000) => page.waitForFunction(([a, v]) => { const x = document.querySelector('.n-ile'); return !!x && x.getAttribute(a) === v && x.getAttribute('data-n-ile-phase') === 'ouvert'; }, [attr, val], { timeout: ms }).then(() => true, () => false);
const fermerHaut = (page) => page.evaluate(() => { const c = [...document.querySelectorAll('.n-feuille-croix')].filter((x) => x.getBoundingClientRect().height > 0).pop(); if (c) c.click(); }).then(() => page.waitForTimeout(450));

// Ouvre la fiche N°215 et met Leboncoin + Vestiaire en file (SES réponses aux champs à choisir).
async function mettreEnFile(page) {
  await page.click('[data-ea-ouvrir]');
  await page.waitForSelector('[data-ea-fiche="215"]', { timeout: 8000 });
  await page.waitForTimeout(350);
  await page.click('[data-ea-fiche="215"]');
  await page.waitForSelector('[data-ea-article="215"]', { timeout: 8000 });
  await page.waitForTimeout(500);
  await page.click('[data-ea-aussi="215"]');
  await page.waitForSelector('[data-fa-feuille]', { timeout: 8000 });
  await page.waitForTimeout(400);
  for (let i = 0; i < 4; i++) {
    const n = await page.$$eval('[data-fa-question] select', (l) => l.filter((s) => !s.value).length);
    if (!n) break;
    for (const s of await page.$$('[data-fa-question] select')) { if (!(await s.evaluate((x) => x.value))) await s.selectOption({ index: 1 }).catch(() => {}); }
    await page.waitForTimeout(150);
  }
  const pret = await page.getAttribute('[data-fa-feuille]', 'data-fa-pret');
  await page.click('[data-fa-mettre]');
  return pret;
}

async function scenarioPublier(page, nom, { preuve }) {
  const pret = await mettreEnFile(page);
  dit(pret === '1', `${nom} V0. la feuille « Autres sites » est prête (ses réponses posées)`, pret);
  await attendreIle(page, 'data-voyage-etat', 'route', 4000);
  await page.waitForTimeout(500);
  const route = await ile(page), mis = await page.evaluate(() => (window.__mis || []).length), j0 = await journal(page);
  dit(mis === 2 && route && route.n === 1 && route.d['voyage-etat'] === 'route' && route.d['voyage-site'] === 'leboncoin vestiaire' && route.d['voyage-total'] === '2' && route.d['voyage-n'] === '0'
    && route.progres === 'part' && route.rond === 'photo' && !/En ligne/.test(route.txt) && !j0.v.includes('arrive'), `${nom} V1. mis en file ⇒ UNE île « en route » (2 sites, 0/2), aucune « en ligne »`, route);
  const cb1 = await couvreBouton(page);
  dit(!cb1.length, `${nom} V1c. l'île « en route » ne couvre aucun bouton du haut`, cb1);
  dit(route && route.h <= 60, `${nom} V1b. « en route » est la petite pilule (${route && route.h} px de haut)`, route && route.h);
  if (!PROUVE && !VIDEO) await page.screenshot({ path: path.join(SHOTS, `en-route-${nom}.png`) });
  if (preuve) {
    await page.evaluate(() => window.__poserJob('leboncoin:215', { etat: 'en-cours' }));
    await page.waitForTimeout(900);
    await page.evaluate(() => window.__poserJob('leboncoin:215', { etat: 'fait', id: '2912345678', lien: 'https://www.leboncoin.fr/ad/chaussures/2912345678' }));
    const ok = await attendreJournal(page, 'v', 'arrive:leboncoin');
    await attendreIle(page, 'data-voyage-etat', 'arrive', 4000);
    await page.waitForTimeout(450);
    const p = await ile(page);
    dit(ok && p && p.n === 1 && p.d['voyage-site'] === 'leboncoin' && p.d['voyage-n'] === '1' && p.d['voyage-total'] === '2' && /En ligne sur Leboncoin/.test(p.txt) && /1\/2 en ligne/.test(p.txt)
      && p.actions.length === 1 && p.rond === 'photo' && p.d['n-ile-ouvrir'] === '1', `${nom} V2. faite avec l'identifiant ⇒ l'île : « En ligne sur Leboncoin », 1/2, « Voir »`, { ok, p });
    if (!PROUVE && !VIDEO) await page.screenshot({ path: path.join(SHOTS, `arrive-${nom}.png`) });
    // ≈ 2,5 s plus tard, elle se resserre vers le site encore en route (Vestiaire).
    const re = await attendreIle(page, 'data-voyage-etat', 'route', 5000);
    const p2 = await ile(page);
    dit(re && p2 && p2.d['voyage-site'] === 'vestiaire' && p2.d['voyage-n'] === '1', `${nom} V2b. puis la petite pilule « Vestiaire · envoi… » (1/2)`, p2);
    // V4 : Vestiaire « faite » SANS identifiant ⇒ pas de voyage.
    await page.evaluate(() => window.__poserJob('vestiaire:215', { etat: 'fait' }));
    await page.waitForTimeout(1600);
    const j = await journal(page), p4 = await ile(page);
    dit(j.v.includes('retour:vestiaire') && !j.v.includes('arrive:vestiaire') && p4 && p4.d['voyage-etat'] === 'retour' && !/En ligne sur Vestiaire/.test(p4.txt), `${nom} V4. « faite » sans identifiant ⇒ jamais « en ligne »`, { j: j.v, p4 });
  } else {
    await page.evaluate(() => window.__poserJob('leboncoin:215', { etat: 'pas-su', raison: 'clic sans réponse claire' }));
    const ret = await attendreJournal(page, 'v', 'retour:leboncoin');
    await attendreIle(page, 'data-voyage-etat', 'retour', 4000);
    await page.waitForTimeout(500);
    const b = await ile(page);
    if (!PROUVE && !VIDEO) await page.screenshot({ path: path.join(SHOTS, `retour-${nom}.png`) });
    await page.waitForTimeout(6000);   // plus que la durée d'une île d'erreur : elle reste (jusqu'au toucher, au balayage)
    const j = await journal(page), b2 = await ile(page);
    dit(ret && !j.v.includes('arrive:leboncoin') && b && b.d['voyage-site'] === 'leboncoin' && /Peut-être publiée/.test(b.txt) && /Leboncoin · pas en ligne/.test(b.txt) && !/En ligne/.test(b.txt) && b.actions.length === 1 && /Vérifier/.test(b.actions[0]),
      `${nom} V3. « pas su » ⇒ jamais « en ligne » : la raison et UN geste`, { j: j.v, b });
    const cb = await couvreBouton(page);
    dit(!cb.length, `${nom} V3d. l'île ne couvre aucun bouton du haut (la croix de la feuille)`, cb);
    dit(b2 && b2.d['voyage-etat'] === 'retour', `${nom} V3b. sans preuve, l'île reste jusqu'à ce qu'on la renvoie`, b2 && b2.d);
    // Le geste rouvre « Autres sites » (là où l'état de chaque site est dit).
    const g = await page.$('[data-voyage-geste="leboncoin"]');
    if (g) await g.click().catch(() => {});
    const rouvre = !!g && await page.waitForSelector('[data-fa-feuille]', { timeout: 4000 }).then(() => true, () => false);
    dit(rouvre, `${nom} V3c. le geste de l'île rouvre « Autres sites »`);
    await fermerHaut(page);
    await page.evaluate(() => window.__poserJob('vestiaire:215', { etat: 'arrete', raison: 'onglet fermé' }));
    await attendreJournal(page, 'v', 'retour:vestiaire');
  }
  await page.waitForTimeout(VIDEO ? 2600 : 300);
}

async function scenarioEbay(page, nom) {
  await page.evaluate(() => { window.__ebayReponse = { code: 200, j: { ok: true, itemId: '326112233445', url: 'https://www.ebay.fr/itm/326112233445' } }; window.__publierEbay(); });
  const a = await attendreJournal(page, 'v', 'arrive:ebay', 6000);
  await attendreIle(page, 'data-voyage-etat', 'arrive', 3000);
  const e1 = await ile(page);
  dit(a && e1 && /En ligne sur eBay/.test(e1.txt) && e1.actions.length === 1, `${nom} E1. eBay : ItemID rendu ⇒ « En ligne sur eBay », « Voir »`, e1);
  await page.waitForTimeout(3600);
  await page.evaluate(() => { window.__ebayReponse = { code: 0, j: null }; window.__publierEbay(); });
  const r = await attendreJournal(page, 'v', 'retour:ebay', 6000);
  await attendreIle(page, 'data-voyage-etat', 'retour', 3000);
  const j = await journal(page), e2 = await ile(page);
  dit(r && (j.v.match(/arrive:ebay/g) || []).length === 1 && e2 && /n’a pas répondu/.test(e2.txt) && !/En ligne/.test(e2.txt), `${nom} E2. eBay sans réponse ⇒ la raison, jamais « en ligne »`, { j: j.v, e2 });
  await page.evaluate(() => window.__viderIle());
}

async function scenarioRelier(page, nom, { ok }) {
  await page.evaluate((x) => { window.__ecriture = x ? 'ok' : 'ko'; }, ok);
  await page.evaluate(() => window.__ouvrirFusion());
  await page.waitForSelector('[data-fusion-valider]', { timeout: 8000 });
  await page.waitForTimeout(VIDEO ? 700 : 300);
  // Chaque état de l'île, dans l'ordre (un observateur posé AVANT le clic) : rien d'affirmé avant la réponse de l'écriture.
  await page.evaluate(() => { window.__etats = []; const vu = () => { const x = document.querySelector('.n-ile[data-lien-etat]'); if (!x) return;
    const v = x.getAttribute('data-lien-etat') + ':' + ((x.querySelector('[data-n-ile-fusion]') || { getAttribute: () => '' }).getAttribute('data-n-ile-fusion')) + ':' + (/Reliés/.test(x.textContent.replace('Pas reliés', '')) ? 'R' : '-');
    if (window.__etats[window.__etats.length - 1] !== v) window.__etats.push(v); };
    window.__obsEtats && window.__obsEtats.disconnect(); window.__obsEtats = new MutationObserver(vu); window.__obsEtats.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); });
  await page.click('[data-fusion-valider]');
  const fin = ok ? 'relie' : 'separe';
  const vu = await attendreJournal(page, 'l', fin, 8000);
  await attendreIle(page, 'data-lien-etat', fin, 4000);
  await page.waitForTimeout(250);
  const s = await ile(page), etats = await page.evaluate(() => window.__etats.slice());
  const s0 = { etats, premier: etats[0] || '' };
  if (!PROUVE && !VIDEO) await page.screenshot({ path: path.join(SHOTS, `relier-${ok ? 'ok' : 'ko'}-${nom}.png`) });
  const j = await journal(page);
  dit(s0.premier === 'attente:0:-', `${nom} L0. pendant l'écriture : deux photos côte à côte, rien d'affirmé`, s0);
  if (ok) dit(vu && s && s.d['lien-etat'] === 'relie' && s.d['lien-numero'] === '412' && /Reliés · N°412/.test(s.txt) && s.fusion === '1' && s.d['n-ile-ouvrir'] === '1', `${nom} L1. écriture acceptée ⇒ une photo, « Reliés · N°412 », le toucher ouvre la paire`, { vu, s });
  else dit(vu && /separe;$/.test(j.l) && s && s.d['lien-etat'] === 'separe' && /Pas reliés/.test(s.txt) && s.fusion === '0' && !/Reliés/.test(s.txt.replace('Pas reliés', '')), `${nom} L2. écriture refusée ⇒ « Pas reliés », la raison`, { vu, s, j: j.l });
  await page.waitForTimeout(VIDEO ? 2200 : 300);
  await page.evaluate(() => window.__viderIle());
}

async function scenarioRelierGlisser(page, nom, mode) {
  await page.evaluate((x) => { window.__relier = x; window.__ouvrirRelier(); }, mode);
  await page.waitForSelector('[data-glisser-achat="8800001"]', { timeout: 8000 });
  await page.waitForTimeout(VIDEO ? 600 : 250);
  await page.click('[data-glisser-achat="8800001"]');
  await page.waitForTimeout(250);
  if (!(await page.$('[data-glisser-cible="v:7700001"]:visible'))) { const o = await page.$('[data-glisser-onglet="cibles"]'); if (o) await o.click(); await page.waitForTimeout(200); }
  await page.click('[data-glisser-cible="v:7700001"]');
  await page.waitForSelector('[data-glisser-oui]', { timeout: 5000 });
  await page.waitForTimeout(VIDEO ? 500 : 150);
  const n0 = ((await journal(page)).l.match(/;/g) || []).length;
  await page.click('[data-glisser-oui]');
  await page.waitForFunction((n) => (document.documentElement.getAttribute('data-lien-journal') || '').split(';').filter(Boolean).length > n, n0, { timeout: 8000 }).catch(() => {});
  const j = await journal(page);
  const dernier = j.l.split(';').filter(Boolean)[n0] || '';
  await attendreIle(page, 'data-lien-etat', mode === 'ok' ? 'relie' : 'separe', 3000);
  await page.waitForTimeout(300);
  const s = await ile(page);
  if (mode === 'ok') dit(dernier === 'relie' && s && s.d['lien-numero'] === '233' && /Reliés · N°233/.test(s.txt), `${nom} R1. « Relier achats et ventes », geste enregistré ⇒ « Reliés · N°233 »`, { dernier, s });
  else dit(dernier === 'separe' && s && s.d['lien-etat'] === 'separe', `${nom} R${mode === 'ko' ? 2 : 3}. « Relier achats et ventes », ${mode === 'ko' ? 'refusé par la base' : 'rien écrit'} ⇒ pas reliés, jamais « relie »`, { dernier, j: j.l });
  await page.waitForTimeout(VIDEO ? 2000 : 200);
  await page.evaluate(() => window.__viderIle());
  await page.evaluate(() => { const f = document.querySelector('[data-glisser-fermer]'); if (f) f.click(); });
  await page.waitForTimeout(300);
}

async function passe(nav, port, { largeur, theme, video = '' }) {
  const tactile = largeur < 600;
  const ctx = await nav.newContext({ viewport: { width: largeur, height: tactile ? 844 : 900 }, hasTouch: tactile, isMobile: tactile, deviceScaleFactor: tactile ? 2 : 1, colorScheme: theme === 'sombre' ? 'dark' : 'light', locale: 'fr-FR',
    ...(VIDEO && video ? { recordVideo: { dir: path.join(VIDEO, 'brut'), size: { width: largeur, height: tactile ? 844 : 900 } } } : {}) });
  const page = await ctx.newPage();
  const erreurs = []; page.on('pageerror', (e) => { erreurs.push(String(e.message || e)); if (process.env.DEBUG) console.log('PAGEERR', e.stack || e); });
  const nom = `${largeur}-${theme}${video ? '-' + video : ''}`;
  await page.goto(`http://127.0.0.1:${port}/?theme=${theme === 'sombre' ? 'dark' : 'light'}`);
  await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 });
  await page.waitForTimeout(VIDEO ? 600 : 100);
  if (!video || video === 'publier-ok') await scenarioPublier(page, nom, { preuve: true });
  if (!video) { await fermerHaut(page); await fermerHaut(page); await page.evaluate(() => { window.__jobs = {}; }); }
  if (!video) { await page.reload(); await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 }); }
  if (!video || video === 'publier-ko') await scenarioPublier(page, nom, { preuve: false });
  if (!video) { await page.reload(); await page.waitForSelector('[data-ea-dossier]', { timeout: 15000 }); await scenarioEbay(page, nom); }
  if (!video || video === 'relier') { if (!video) { await page.reload(); await page.waitForSelector('[data-ea-dossier]'); } await scenarioRelier(page, nom, { ok: true }); }
  if (!video || video === 'relier') await scenarioRelier(page, nom, { ok: false });
  if (!video || video === 'relier') { for (const m of (video ? ['ok', 'ko'] : ['ok', 'ko', 'refus'])) await scenarioRelierGlisser(page, nom, m); }
  dit(!erreurs.length, `${nom} aucune erreur dans la page`, erreurs);
  const v = page.video();
  await ctx.close();
  if (v && VIDEO) {
    const brut = await v.path();
    const mp4 = path.join(VIDEO, `${video}-${largeur}-sombre.mp4`);
    try { cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', brut, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'slow', '-crf', '24', '-r', '30', '-movflags', '+faststart', mp4]); console.log('  🎬 ' + mp4); }
    catch (e) { console.log('  (ffmpeg absent : la vidéo brute reste) ' + brut); }
  }
}

async function un(mutation) {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-voyage-'));
  await construire(dossier, mutation);
  const port = PORT + (mutation ? 1 + MUTATIONS.indexOf(mutation) : 0);
  const srv = await servir(dossier, port);
  const nav = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    if (VIDEO) { for (const largeur of LARGEURS.filter((x) => x === 390).concat(process.env.LARGEURS ? LARGEURS.filter((x) => x !== 390) : [])) for (const v of ['publier-ok', 'publier-ko', 'relier']) await passe(nav, port, { largeur, theme: 'sombre', video: v }); }
    else for (const largeur of (mutation ? [390] : LARGEURS)) for (const theme of (mutation ? ['sombre'] : THEMES)) { if (!PROUVE) console.log(`\n── ${largeur} · ${theme}`); await passe(nav, port, { largeur, theme }); }
  } finally { await nav.close(); srv.close(); try { fs.rmSync(dossier, { recursive: true, force: true }); } catch (_) {} }
}

(async () => {
  if (PROUVE) {
    let tous = true;
    for (const m of MUTATIONS) {
      rouges = 0; verts = 0;
      await un(m);
      console.log(`  ${rouges ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouges} rouge(s)`);
      if (!rouges) tous = false;
    }
    process.exitCode = tous ? 0 : 1;
    console.log(tous ? '\n✅ chaque mutation rougit le banc' : '\n❌ une mutation passe inaperçue');
    return;
  }
  await un(null);
  console.log(`\n${rouges ? '❌' : '✅'} animations-voyage : ${verts} verts, ${rouges} rouges${VIDEO ? '' : ' · captures : ' + SHOTS}`);
  process.exitCode = rouges ? 1 : 0;
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exitCode = 1; });
