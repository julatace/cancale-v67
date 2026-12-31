#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════
//  BANC « VENIR DE VINTEX OU BLEAM » ET « AIDE DE L'EXTENSION » (23 déc., ext-conseils, idées 7 et 8 de « Les 8 »)
//  La page outils/ext-conseils/ (les VRAIS composants, une base FAUSSE) à 390 et 1512, clair et sombre. On juge :
//   V1 rien n'est écrit avant « Importer » (aperçu d'abord) ; V2 deux comptes ⇒ il choisit le compte ; V3 un prix mini ne
//      vise que l'identifiant (titre seul ⇒ « pas reliée », listée) ; V4 « Importer » écrit les prix PAR IDENTIFIANT seulement
//      (parItem 4002, 4003 ; aucun titre), les messages traduits ; V5 un rythme hors bornes est dit, pas écrit ;
//   A1 l'aide : 13 questions, la recherche (« captcha » d'abord), « Réponse sous 24 h », aucun Discord inventé ;
//   D  contrastes ≥ 4,5:1, cibles ≥ 44 px, aucun débordement, aucune erreur de page. Captures : SHOTS.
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
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-ext-conseils');
const DOSSIER = path.join(os.tmpdir(), 'banc-ext-conseils-build-' + process.pid);
fs.mkdirSync(SHOTS, { recursive: true }); fs.mkdirSync(DOSSIER, { recursive: true });
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } return ok; };

function construire() {
  const app = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
  const m = app.match(/const ICON_PATHS = \{[\s\S]*?\n\};/);
  const gen = path.join(DOSSIER, 'icones-app.gen.jsx');
  fs.writeFileSync(gen, "import React from 'react';\nexport " + m[0] + '\n');
  esbuild.buildSync({ entryPoints: [path.join(RACINE, 'outils', 'ext-conseils', 'banc.jsx')], bundle: true, outfile: path.join(DOSSIER, 'banc.js'),
    loader: { '.jsx': 'jsx', '.js': 'jsx', '.woff2': 'file', '.woff': 'file', '.svg': 'file' }, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
    external: ['/brands/*'], alias: { 'vrm-icones-app': gen }, nodePaths: [NM], logLevel: 'silent' });
  fs.copyFileSync(path.join(RACINE, 'outils', 'ext-conseils', 'index.html'), path.join(DOSSIER, 'index.html'));
}
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml' };
const servir = () => new Promise((ok) => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const ph = /^\/photo\/(\d+)\.svg$/.exec(u);
  if (ph) { const i = Number(ph[1]); res.writeHead(200, { 'content-type': 'image/svg+xml' });
    res.end(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300"><rect width="300" height="300" fill="hsl(${(i * 47) % 360},22%,62%)"/><ellipse cx="150" cy="190" rx="110" ry="46" fill="hsl(${(i * 47 + 180) % 360},30%,40%)"/></svg>`); return; }
  if (/^\/brands\//.test(u)) { const f = path.join(RACINE, 'public', u); res.writeHead(200, { 'content-type': 'image/svg+xml' }); res.end(fs.existsSync(f) ? fs.readFileSync(f) : '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5"/></svg>'); return; }
  const f = path.join(DOSSIER, u === '/' ? 'index.html' : u.replace(/^\/+/, ''));
  if (!f.startsWith(DOSSIER) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f)); }); s.listen(PORT, () => ok(s)); });


const NQ = (/export const QUESTIONS = Object\.freeze\(\[([^\]]*)\]/.exec(fs.readFileSync(path.join(RACINE, 'src', 'aideExtension', 'aide.js'), 'utf8')) || ['', ''])[1].split(',').filter((x) => x.trim()).length;   // les questions de l'aide, lues à la source
const MESURE = () => {
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const lire = (s) => { const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] == null ? 1 : p[3] }; };
  const fondDe = (el) => { for (let e = el; e; e = e.parentElement) { const c = lire(getComputedStyle(e).backgroundColor); if (c && c.a >= 1) return c; } return lire(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 }; };
  const vis = (b) => b.width > 0 && b.height > 0;
  const r = { contrastes: [], cibles: [], debord: document.scrollingElement.scrollWidth - innerWidth };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let t = w.nextNode(); t; t = w.nextNode()) {
    const el = t.parentElement; if (!t.nodeValue.trim() || !el) continue; const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
    if (cs.visibility === 'hidden' || !vis(b) || el.closest('[aria-hidden="true"],[hidden]') || el.closest('textarea,input')) continue;
    const c = lire(cs.color); if (!c) continue; const fd = fondDe(el); const L1 = lum(c), L2 = lum(fd); const k = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    if (k < 4.5) r.contrastes.push({ t: t.nodeValue.trim().slice(0, 24), k: Math.round(k * 100) / 100 });
  }
  for (const el of document.querySelectorAll('[data-venir-de] button, [data-venir-de] textarea, [data-venir-de] label.n-vdi-fichier, [data-aide-extension] summary, [data-aide-extension] input, [role="radio"]')) {
    const b = el.getBoundingClientRect(); if (!vis(b) || el.closest('[hidden]')) continue;
    if (b.height < 43.5) r.cibles.push({ t: (el.innerText || el.tagName).slice(0, 20), h: Math.round(b.height) });
  }
  return r;
};
const TEL = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const ORDI = { viewport: { width: 1512, height: 900 } };
async function ouvrir(nav, V, q) {
  const ctx = await nav.newContext(V); const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.goto(`http://127.0.0.1:${PORT}/${q}`); await pg.waitForTimeout(500);
  return { ctx, pg, erreurs };
}
const CSV = 'titre;item_id;prix_minimum\nNike Air Max 90 42;;55\nNike Air Max 90 42;4002;60\nAdidas Samba 41;https://www.vinted.fr/items/4003-adidas-samba;35\nAdidas Samba 41;9999;30\n\nmessage\n';
const CSV2 = 'titre;item_id;prix_minimum;message;favoris_par_heure;actions_par_heure\nNike Air Max 90 42;;55;Salut {username}, ton {item} t’attend à {price} € !;40;60\nNike Air Max 90 42;4002;60;;;\nAdidas Samba 41;https://www.vinted.fr/items/4003-adidas-samba;35;;;\nAdidas Samba 41;9999;30;;;\n';
(async () => {
  try { construire(); } catch (e) { dit(false, 'la page du banc se construit', String(e.message).slice(0, 300)); process.exit(1); }
  const srv = await servir();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const [nomV, V] of [['390', TEL], ['1512', ORDI]]) for (const sombre of [false, true]) {
      const ou = nomV + (sombre ? ' · sombre' : '');
      console.log('── ' + ou);
      // ── Venir de ──
      const a = await ouvrir(nav, V, `?vue=venir${sombre ? '&theme=dark' : ''}`);
      const voirOff = await a.pg.evaluate(() => { const b = document.querySelector('[data-vdi-voir]'); return b && (b.disabled || b.getAttribute('aria-disabled') === 'true'); });
      dit(voirOff, `V2 ${ou} : deux comptes ⇒ « Voir l’aperçu » attend SON choix de compte`);
      await a.pg.click('[data-vdi-compte="111"]');
      await a.pg.fill('[data-vdi-texte]', CSV2);
      await a.pg.click('[data-vdi-voir]'); await a.pg.waitForTimeout(400);
      const ap = await a.pg.evaluate(() => { const q = (s) => document.querySelector(s); const p = q('[data-vdi-bloc="prix"]'); const m = q('[data-vdi-bloc="messages"]'); const r = q('[data-vdi-bloc="rythme"]');
        return { apercu: !!q('[data-vdi-apercu]'), ecrire: p && p.getAttribute('data-vdi-ecrire'), pas: [...document.querySelectorAll('[data-vdi-pas-relie]')].map((e) => e.getAttribute('data-vdi-pas-relie')), refus: [...document.querySelectorAll('[data-vdi-prix-refus]')].map((e) => e.getAttribute('data-vdi-prix-refus')),
          ecrits: [...document.querySelectorAll('[data-vdi-prix-ecrit]')].map((e) => e.getAttribute('data-vdi-prix-ecrit')), msg: m && m.getAttribute('data-vdi-ajoutes'), msgTxt: [...document.querySelectorAll('[data-vdi-msg-ajoute]')].map((e) => e.textContent),
          rythmeRefus: [...document.querySelectorAll('[data-vdi-rythme-refus]')].map((e) => e.getAttribute('data-vdi-rythme-refus')), rythmeTxt: [...document.querySelectorAll('[data-vdi-rythme-refus]')].map((e) => e.textContent).join(' '), rythmeGarde: r && r.getAttribute('data-vdi-garder') }; });
      dit(ap.apercu && (await a.pg.evaluate(() => window.__ecrits.length)) === 0, `V1 ${ou} : l’aperçu s’affiche, RIEN n’est écrit avant « Importer »`, ap);
      dit(ap.ecrits.sort().join(',') === '4002,4003' && ap.pas.includes('sans-identifiant') && ap.refus.includes('inconnue'), `V3 ${ou} : prix mini pour 4002 et 4003 seulement ; le titre seul « pas reliée », l’identifiant inconnu refusé`, ap);
      dit(ap.msg === '1' && ap.msgTxt[0] === 'Salut {pseudo}, ton {article} t’attend à {prix} € !', `V4 ${ou} : le message traduit ({username} ⇒ {pseudo}…)`, ap.msgTxt);
      dit(ap.rythmeRefus.includes('bornes') && ap.rythmeGarde === '1' && /Messages aux favoris par heure = 40/.test(ap.rythmeTxt) && !/favorisHeure/.test(ap.rythmeTxt), `V5 ${ou} : 40 favoris/h refusé (bornes dites, en mots : jamais « favorisHeure »), 60 actions/h gardé en attente de SON choix`, ap);
      const m0 = await a.pg.evaluate(MESURE);
      dit(m0.contrastes.length === 0, `D ${ou} : contrastes ≥ 4,5:1`, m0.contrastes.slice(0, 5));
      dit(m0.cibles.length === 0 && m0.debord <= 0, `D ${ou} : cibles ≥ 44 px, aucun débordement`, { c: m0.cibles.slice(0, 5), d: m0.debord });
      await a.pg.screenshot({ path: path.join(SHOTS, `venir-apercu-${nomV}${sombre ? '-sombre' : ''}.png`), fullPage: true });
      await a.pg.click('[data-vdi-importer]'); await a.pg.waitForTimeout(500);
      const ec = await a.pg.evaluate(() => ({ ecrits: window.__ecrits, ligne: window.__ligne, bilan: (document.querySelector('[data-vdi-bilan]') || {}).textContent || '', confirme: window.__confirme || 0 }));
      const pm = ec.ligne && ec.ligne.cles && ec.ligne.cles.vrm_prix_mini;
      const ids = pm ? Object.keys(pm.parItem).sort().join(',') : '';
      const texte = JSON.stringify(ec.ecrits);
      dit(ids === '4002,4003' && pm.parItem['4002'].min === 60 && pm.parItem['4003'].min === 35 && !Object.keys(pm.parNum).length && !/Air Max|Samba/.test(JSON.stringify(pm)), `V4 ${ou} : « Importer » ⇒ prix mini PAR IDENTIFIANT (4002 : 60 €, 4003 : 35 €), aucun titre écrit`, { ids, pm });
      const fav = ec.ligne && ec.ligne.cles && ec.ligne.cles.vinted_bleam;
      dit(/Salut \{pseudo\}, ton \{article\}/.test(JSON.stringify(fav || {})) && /Importé/.test(ec.bilan) && ec.confirme === 0 && !/"favorisHeure":40/.test(texte), `V4 ${ou} : le message rangé dans SES modèles du compte 111, « Importé », aucun rythme écrit sans son choix`, { bilan: ec.bilan, conf: ec.confirme });
      dit(a.erreurs.length === 0, `${ou} : aucune erreur de page (Venir de)`, a.erreurs.slice(0, 2));
      await a.ctx.close();
      // ── Aide ──
      const b = await ouvrir(nav, V, `?vue=aide${sombre ? '&theme=dark' : ''}`);
      const a0 = await b.pg.evaluate(() => ({ n: document.querySelectorAll('[data-aidext-q]').length, delai: (document.querySelector('[data-aidext-delai]') || {}).textContent || '', discord: !!document.querySelector('[data-aidext-discord]') }));
      // (30 déc.) 12 questions depuis le 24 déc. (« meilleure heure » retirée, décision de Julien du 23 déc.) : le nombre vient de la source.
      dit(NQ >= 10 && a0.n === NQ && a0.delai === 'Réponse sous 24 h' && !a0.discord, `A1 ${ou} : ${NQ} questions, « Réponse sous 24 h », aucun Discord inventé`, a0);
      await b.pg.fill('[data-aidext-chercher]', 'captcha'); await b.pg.waitForTimeout(200);
      const a1 = await b.pg.evaluate(() => [...document.querySelectorAll('[data-aidext-q]')].map((e) => e.getAttribute('data-aidext-q')));
      dit(a1[0] === 'captcha' && a1.length < NQ, `A1 ${ou} : « captcha » ⇒ la question du captcha d’abord (${a1.length} réponses)`, a1);
      await b.pg.click('[data-aidext-q="captcha"] summary'); await b.pg.waitForTimeout(150);
      const m1 = await b.pg.evaluate(MESURE);
      dit(m1.contrastes.length === 0 && m1.cibles.length === 0 && m1.debord <= 0, `D ${ou} : aide — contrastes, cibles, aucun débordement`, { c: m1.contrastes.slice(0, 4), k: m1.cibles.slice(0, 4), d: m1.debord });
      await b.pg.screenshot({ path: path.join(SHOTS, `aide-${nomV}${sombre ? '-sombre' : ''}.png`), fullPage: true });
      await b.pg.fill('[data-aidext-chercher]', ''); await b.pg.waitForTimeout(150);
      if (!sombre) await b.pg.screenshot({ path: path.join(SHOTS, `aide-tout-${nomV}.png`), fullPage: true });
      dit(b.erreurs.length === 0, `${ou} : aucune erreur de page (Aide)`, b.erreurs.slice(0, 2));
      await b.ctx.close();
    }
  } finally { await nav.close(); srv.close(); fs.rmSync(DOSSIER, { recursive: true, force: true }); }
  console.log(`\n${verts} verts, ${rouges} rouges — captures : ${SHOTS}`);
  process.exit(rouges ? 1 : 0);
})();
