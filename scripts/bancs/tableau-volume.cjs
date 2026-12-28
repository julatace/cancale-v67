// ════════════════════════════════════════════════════════════════════════════
//  LE TABLEAU DE TRAVAIL À 1 500 LIGNES (28 déc., lot vitesse-listes)
//  node scripts/bancs/tableau-volume.cjs [<racineA>[,<racineB>]]   (PASSES=3 · N=1500 · CPU=4 · W=1512)
//
//  Monte SEUL `src/natif/TableauTravail.jsx` d'une racine (le dépôt, ou un arbre d'avant tiré par `git archive`) dans une page
//  vide, avec 1 500 lignes INVENTÉES (rien de réel), triées par titre (une colonne de texte), à l'ordinateur (1512 px, CPU ×4) :
//    montage   : le premier rendu (recherche, filtre, tri, 100 lignes posées) ;
//    re-rendu  : le parent re-rend pour autre chose (une ligne choisie) — la liste reçue ne change pas, ses `colonnes` sont refaites
//                (comme VentesBureau, AchatsTableau, AnnoncesTableau : un tableau neuf, les mêmes règles) ;
//    horloge   : le « Mis à jour il y a N min » de 30 s (déclenché à la main, `__tic`) : ce qu'il re-rend.
//  La page ne charge que ce composant : elle tient sur une machine chargée, là où l'app entière ne monte pas.
//  Il RAPPORTE les médianes ; il ne juge que l'absence d'erreur et les 100 lignes posées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const RACINE = path.join(__dirname, '..', '..');
const { chromium } = require(path.join(RACINE, 'node_modules', 'playwright'));
const esbuild = require(path.join(RACINE, 'node_modules', 'esbuild'));
const RACINES = String(process.argv[2] || RACINE).split(',').map((r) => path.resolve(r));
const PASSES = +(process.env.PASSES || 3), N = +(process.env.N || 1500), CPU = +(process.env.CPU || 4), W = +(process.env.W || 1512);
const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };

const entree = (racine) => `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { TableauTravail } from ${JSON.stringify(path.join(racine, 'src/natif/TableauTravail.jsx'))};
// L'horloge de 30 s : retenue, déclenchée par le banc (jamais d'attente de 30 s).
const tics = new Set(); const si = window.setInterval.bind(window);
window.setInterval = (f, ms, ...a) => { if (ms === 30000) { tics.add(f); return -1 - tics.size; } return si(f, ms, ...a); };
const MARQUES = ['Nike', 'Adidas', 'Salomon', 'New Balance', 'Asics', 'Vans'];
const lignes = Array.from({ length: ${N} }, (_, i) => ({ cle: 'v' + i, titre: MARQUES[i % 6] + ' modèle inventé ' + ((i * 7919) % ${N}), sous: 'Taille ' + (36 + i % 10),
  statut: i % 3 ? 'terminee' : 'route', statutLibelle: i % 3 ? 'Terminée' : 'En route', num: String(i + 1), prix: (20 + i % 50) + ',00 €', t: 1700000000000 - i * 3600000, photo: '' }));
const colonnesDe = () => [
  { cle: 'numero', libelle: 'N°', tri: (l) => l.num, rendu: (l) => l.num },
  { cle: 'prix', libelle: 'Prix', num: true, tri: (l) => parseFloat(l.prix), rendu: (l) => l.prix },
  { cle: 'nom', libelle: 'Titre', tri: (l) => l.titre, rendu: (l) => l.titre },
  { cle: 'date', libelle: 'Date', num: true, tri: (l) => l.t, rendu: (l) => String(new Date(l.t).getDate()) },
  { cle: 'statut', libelle: 'Statut', tri: (l) => l.statut },
];
const statuts = [{ cle: 'route', libelle: 'En route', ton: 'neutre' }, { cle: 'terminee', libelle: 'Terminée', ton: 'neutre' }];
const majLe = Date.now() - 120000;
let poser = null;
function Parent() { const [k, setK] = React.useState(0); poser = setK; const colonnes = colonnesDe();   // refaites à chaque rendu, comme dans les écrans
  return <div data-k={k}><TableauTravail id="banc-volume" lignes={lignes} colonnes={colonnes} statuts={statuts} triDefaut={{ cle: 'nom', sens: 'asc' }} majLe={majLe} onOuvrir={() => {}} ligneChoisie={'v' + (k % 50)}/></div>; }
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
window.__mesure = async () => {
  try { localStorage.removeItem('vrm_tableau_banc-volume'); } catch (_) {}
  const el = document.getElementById('r'); const root = createRoot(el);
  const t0 = performance.now(); flushSync(() => root.render(<Parent/>)); const montage = performance.now() - t0;
  await pause(300);
  const R = []; for (let i = 1; i <= 9; i++) { const a = performance.now(); flushSync(() => poser(i)); R.push(performance.now() - a); await pause(30); }
  const H = []; for (let i = 0; i < 5; i++) { const a = performance.now(); flushSync(() => { for (const f of tics) f(); }); H.push(performance.now() - a); await pause(30); }
  const m = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
  return { montage: Math.round(montage), rerendu: Math.round(m(R)), horloge: Math.round(m(H) * 10) / 10, lignes: el.querySelectorAll('[data-tt-ligne]').length, maj: (el.querySelector('[data-tt-maj]') || {}).textContent || '' };
};`;

async function construire(racine, dossier) {
  fs.mkdirSync(dossier, { recursive: true });
  const e = path.join(dossier, 'entree.jsx'); fs.writeFileSync(e, entree(racine));
  await esbuild.build({ entryPoints: [e], bundle: true, outfile: path.join(dossier, 'h.js'), minify: true, logLevel: 'silent', jsx: 'automatic',
    loader: { '.js': 'jsx', '.css': 'empty', '.svg': 'empty', '.png': 'empty', '.woff2': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' },
    nodePaths: [path.join(RACINE, 'node_modules')] });
  fs.writeFileSync(path.join(dossier, 'index.html'), '<!doctype html><meta charset="utf-8"><body><div id="r"></div><script src="h.js"></script>');
}
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tableau-volume-'));
  const dossiers = [];
  for (const [i, r] of RACINES.entries()) { const d = path.join(tmp, String(i)); await construire(r, d); dossiers.push(d); }
  const port = 23000 + Math.floor(Math.random() * 3000);
  const srv = http.createServer((q, r) => { const [, i, f] = q.url.split('?')[0].split('/'); const p = path.join(dossiers[+i] || '', f || 'index.html');
    if (!dossiers[+i] || !fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': p.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(fs.readFileSync(p)); }).listen(port);
  const R = RACINES.map(() => []); let ko = 0;
  for (let p = 0; p < PASSES; p++) for (const i of (p % 2 ? [...RACINES.keys()].reverse() : [...RACINES.keys()])) {
    let fait = false;
    for (let essai = 0; essai < 8 && !fait; essai++) {   // une page tuée par la machine (mémoire) se rejoue
      const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
      try {
        const pg = await nav.newPage({ viewport: { width: W, height: 950 } }); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message || e)));
        const cdp = await pg.context().newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
        await pg.goto(`http://localhost:${port}/${i}/`, { timeout: 90000 }); await pg.waitForFunction(() => !!window.__mesure, null, { timeout: 90000 });
        const m = await Promise.race([pg.evaluate(() => window.__mesure()), new Promise((_, ko2) => setTimeout(() => ko2(new Error('borne')), 240000))]);
        if (erreurs.length) { ko++; console.log('KO erreur de page : ' + erreurs[0]); }
        R[i].push(m); fait = true; console.log(`  ${path.basename(RACINES[i])} : montage ${m.montage} ms · re-rendu ${m.rerendu} ms · horloge ${m.horloge} ms · ${m.lignes} lignes`);
      } catch (e) { console.log('  (rejoué : ' + String(e.message || e).split('\n')[0].slice(0, 90) + ')'); }
      await nav.close().catch(() => {});
    }
  }
  srv.close(); fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\nMÉDIANES (${N} lignes, ${W} px, CPU ×${CPU}) — montage / re-rendu du parent / horloge de 30 s`);
  RACINES.forEach((r, i) => { const L = R[i]; console.log(`${r} : ${med(L.map((x) => x.montage))} / ${med(L.map((x) => x.rerendu))} / ${med(L.map((x) => x.horloge))} ms`);
    if (!L.length || L.some((x) => x.lignes !== 100)) { ko++; console.log('KO ' + r + ' : 100 lignes attendues, ' + (L[0] ? L[0].lignes : 'aucune mesure')); } });
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
