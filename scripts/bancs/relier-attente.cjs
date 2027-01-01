// ════════════════════════════════════════════════════════════════════════════
// BANC : RELIER UN ARTICLE PAS ENCORE EN LIGNE · CÔTE À CÔTE AU TÉLÉPHONE · GRILLE / LISTE (2 déc., lot relier-attente)
//        node scripts/bancs/relier-attente.cjs        (SHOTS=dossier pour garder les captures ; BANC_LARGEURS=390,1512)
// ════════════════════════════════════════════════════════════════════════════
// LES ÉCRANS RÉELS (src/RelierGlisser.jsx et src/natif/ecrans/LierArticleGrille.jsx, construits par esbuild avec leurs CSS
// et les jetons natifs), servis avec une base INVENTÉE (aucun vrai pseudo, titre ni photo). 390 tactile et 1512, clair et
// sombre — exigé :
//   1. ouvert comme depuis « Article en attente » → « Relier à un achat » : CET article choisi (son N°), le filtre « Pas encore
//      en ligne » posé, visible (« ✕ »), seuls ces articles à droite — parmi 50 fiches au MÊME titre ;
//   2. au téléphone, les DEUX listes côte à côte (achats à gauche), chacune défile seule, lignes ≥ 44 px ;
//   3. rien n'est relié avant SON toucher sur un achat puis « Oui » ; la question nomme LE N° choisi ; « Oui » relie CELUI-LÀ ;
//   4. « ✕ » retire le filtre : tout revient ; le filtre d'ouverture n'est pas gardé sur l'appareil ;
//   5. « Relier cet achat » : Grille · Liste ; Liste ⇒ lignes de 44 px au moins, gardée après rechargement ;
//   6. aucune erreur, aucun débordement horizontal de la page.
// Un banc ne meurt pas, il rapporte.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..', '..');
const NM = path.join(R, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-relier-attente');
fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = (process.env.BANC_LARGEURS || '390,1512').split(',').map(Number);
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)))); };

const ENTREE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src/i18n/index.js'))};
import FR from ${JSON.stringify(path.join(R, 'src/i18n/langues/fr.js'))};
ajouterSourceApp(FR);
import RelierGlisser from ${JSON.stringify(path.join(R, 'src/RelierGlisser.jsx'))};
import LierArticleGrille from ${JSON.stringify(path.join(R, 'src/natif/ecrans/LierArticleGrille.jsx'))};
import ${JSON.stringify(path.join(R, 'src/natif/jetons.css'))};
const q = new URLSearchParams(location.search);
const sombre = q.get('theme') === 'sombre';
if (sombre) document.documentElement.setAttribute('data-theme', 'dark');
const C = sombre ? { bg: '#1C1C20', card: '#2A2A2F', text: '#FFFFFF', muted: '#A8ADB4', border: '#3E3E45', accent: '#FFFFFF', onAccent: '#16181D' }
  : { bg: '#DFE1E5', card: '#FBFBFC', text: '#16181D', muted: '#555A62', border: '#C9CCD2', accent: '#3D4B5B', onAccent: '#FFFFFF' };
document.body.style.background = C.bg; document.body.style.margin = '0';
const Icon = ({ name, size = 16 }) => React.createElement('svg', { width: size, height: size, viewBox: '0 0 16 16', 'data-icone': name, 'aria-hidden': 'true' }, React.createElement('circle', { cx: 8, cy: 8, r: 5, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }));
// Des « photos » inventées : un carré de teinte (aucune vraie photo).
const teinte = (i) => 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="hsl(' + ((i * 47) % 360) + ',22%,' + (sombre ? 38 : 70) + '%)"/><ellipse cx="40" cy="48" rx="26" ry="10" fill="rgba(0,0,0,.35)"/></svg>');
const Photo = ({ src }) => React.createElement('img', { src, alt: '' });
const J = 86400e3, NOW = Date.UTC(2026, 11, 2, 9);
const achats = [];
for (let i = 0; i < 60; i++) achats.push({ transaction_id: String(7000000 + i), title: 'Marque inventée modèle ' + (i % 9) + ' gris ' + (38 + (i % 8)), price: { amount: String(18 + (i % 40)), currency_code: 'EUR' },
  date: new Date(NOW - i * J).toISOString(), status: 'Transaction finalisée', _uid: '101', _ph: teinte(i) });
const cibles = [];
// 50 fiches « pas encore en ligne » au MÊME titre et à la même photo (N° 300 à 349) : seul l'identifiant les distingue.
for (let i = 0; i < 50; i++) cibles.push({ key: 'ea:m' + i, genre: 'attente', ficheId: 'm' + i, statut: 'attente', titre: 'Modèle inventé 42 noir', num: String(300 + i), photo: teinte(500),
  taille: '42', site: 'vinted', marque: 'Marque inventée', ts: NOW - i * 3600e3, prix: 60, etat: '', compte: { cle: '_aucun', libelle: 'Aucun compte encore' }, sous: '60 € · Pas encore en ligne' });
for (let i = 0; i < 40; i++) cibles.push({ key: 'a:' + (900 + i), genre: 'annonce', id: String(900 + i), statut: 'enligne', titre: 'Annonce inventée ' + i + ' blanc', num: String(100 + i), photo: teinte(i + 3),
  taille: String(38 + (i % 8)), site: 'vinted', marque: 'Autre marque', ts: NOW - i * J, prix: 40 + i, etat: 'Très bon état', compte: { cle: 'vinted:101', libelle: 'compte_un' }, sous: (40 + i) + ' € · en ligne' });
for (let i = 0; i < 10; i++) cibles.push({ key: 'v:' + (800 + i), genre: 'vente', tx: String(800 + i), statut: 'aenvoyer', titre: 'Vente inventée ' + i, num: String(200 + i), photo: teinte(i + 60),
  taille: '41', site: 'vinted', marque: 'Autre marque', ts: NOW - i * J, prix: 55, etat: '', compte: { cle: 'vinted:101', libelle: 'compte_un' }, sous: '55 € · vendue' });
window.__relies = [];
function BancRelier() {
  return React.createElement(RelierGlisser, { C, achats, liens: new Map(), cibles, prixDe: (a) => Number(a.price.amount), compteDe: () => 'compte_un', tailleDe: (a) => String(38 + (Number(a.transaction_id) % 8)),
    photoDe: (a) => a._ph, Photo, Icon, onRelier: async (a, c) => { window.__relies.push([String(a.transaction_id), String(c.key)]); return true; }, onFermer: () => {}, zIndex: 1400,
    recuDe: () => true, compteCleDe: () => ({ cle: 'vinted:101', libelle: 'compte_un' }), statutAchatDe: () => 'recu', ciblesPretes: true,
    cibleInitiale: q.get('cible') || '', filtreInitial: q.get('filtre') || '' });
}
const articles = [];
for (let i = 0; i < 30; i++) articles.push({ key: (i % 4 ? 'a:' : 'v:') + i, genre: i % 4 ? 'annonce' : 'vente', titre: 'Article inventé ' + i + ' modèle très long pour voir la coupe du titre', photo: teinte(i + 9), prix: 30 + i, t: NOW - i * J, num: String(400 + i), site: 'compte_un' });
function BancLier() {
  return React.createElement('div', { style: { maxWidth: 560, margin: '0 auto', padding: 14, background: 'var(--n-fond, ' + C.bg + ')', minHeight: '100vh', boxSizing: 'border-box' } },
    React.createElement(LierArticleGrille, { articles, Photo, onRelier: async () => true }));
}
createRoot(document.getElementById('racine')).render(React.createElement(q.get('ecran') === 'lier' ? BancLier : BancRelier));
`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-relier-attente-'));
  try {
    fs.writeFileSync(path.join(dir, 'entree.jsx'), ENTREE);
    await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: dir, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.js': 'jsx' }, nodePaths: [NM], logLevel: 'silent',
      define: { 'process.env.NODE_ENV': '"production"' } });
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="entree.css"></head><body><div id="racine"></div><script src="entree.js"></script></body></html>');
  } catch (e) { dit(false, 'les écrans se construisent', String(e.message || e).split('\n').slice(0, 4).join(' ')); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const url = (p) => 'file://' + path.join(dir, 'index.html') + '?' + p;
  try {
    for (const W of LARGEURS) for (const th of ['clair', 'sombre']) {
      const tel = W < 900;
      const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 950 }, deviceScaleFactor: 2, hasTouch: tel, isMobile: tel, locale: 'fr-FR' });
      const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message)));
      const nom = (x) => path.join(SHOTS, `relier-attente-${W}-${th}-${x}.png`);
      const tag = `${W} ${th} ·`;
      const toucher = (sel) => (tel ? pg.tap(sel) : pg.click(sel));
      await pg.goto(url(`theme=${th}&cible=ea:m7&filtre=pas-en-ligne`)); await pg.evaluate(() => { try { localStorage.clear(); } catch (_) {} }); await pg.reload();
      await pg.waitForSelector('[data-relier-glisser]', { timeout: 15000 }); await pg.waitForTimeout(400);
      // (31 déc., v19-relier) AU TÉLÉPHONE, ouvert sur un article : ses achats sur toute la largeur, CET article dans le bandeau ; un achat puis « Oui » le relie.
      // « Changer » rend les deux colonnes, le filtre posé : la suite du banc les juge là (l'article n'y est plus choisi d'avance, on le retouche).
      if (tel) {
        const s0 = await pg.evaluate(() => ({ seule: document.querySelector('[data-relier-glisser]').getAttribute('data-glisser-seule'), k: document.querySelector('[data-glisser-choisi]').getAttribute('data-glisser-choisi'), n: document.querySelector('[data-glisser-choisi]').textContent, droite: !!document.querySelector('.vrm-rg-cibles'), rel: window.__relies.length }));
        dit(s0.seule === '1' && s0.k === 'ea:m7' && /N°307/.test(s0.n) && !s0.droite && s0.rel === 0, `${tag} 1 au téléphone : CET article (N°307, par sa fiche) dans le bandeau, ses achats sur toute la largeur`, s0);
        await toucher('[data-glisser-achat="7000001"]'); await pg.waitForTimeout(200); const q0 = await pg.evaluate(() => [document.querySelector('[data-glisser-question]').getAttribute('data-glisser-question'), window.__relies.length]);
        await toucher('[data-glisser-non]'); await pg.waitForTimeout(150); dit(q0[0] === '7000001>ea:m7' && q0[1] === 0, `${tag} 3 au téléphone : un achat touché pose la question pour CET article, rien n’est relié avant « Oui »`, q0);
        await toucher('[data-glisser-changer]'); await pg.waitForTimeout(250);
      }
      // 1. l'article choisi, le filtre posé
      const o = await pg.evaluate(() => { const b = document.querySelector('[data-glisser-choisi]'); const rows = [...document.querySelectorAll('[data-glisser-cible]')];
        return { choisi: b && b.getAttribute('data-glisser-choisi'), num: b && (b.querySelector('.vrm-rg-num') || {}).textContent, types: document.querySelector('[data-rf-types]').getAttribute('data-rf-types'),
          retirer: !!document.querySelector('[data-rf-retirer="attente"] .vrm-rf-x'), aria: (document.querySelector('[data-rf-retirer="attente"]') || { getAttribute: () => '' }).getAttribute('aria-label'),
          vues: Number(document.querySelector('[data-glisser-cibles-vues]').getAttribute('data-glisser-cibles-vues')), genres: [...new Set(rows.map((r) => r.getAttribute('data-glisser-genre')))],
          presse: (document.querySelector('[data-glisser-cible="ea:m7"]') || { getAttribute: () => '' }).getAttribute('aria-pressed'), garde: localStorage.getItem('vrm_relier_filtres_2') }; });
      dit(tel ? !o.choisi && o.presse === 'false' : o.choisi === 'ea:m7' && o.num === 'N°307' && o.presse === 'true', tel ? `${tag} 1 « Changer » : plus aucun article choisi d’avance, les deux colonnes` : `${tag} 1 CET article choisi parmi 50 au même titre (N°307, par l’identifiant de sa fiche)`, o);
      dit(o.types === 'attente' && o.vues === 50 && o.genres.join() === 'attente', `${tag} 1 le filtre « Pas encore en ligne » posé : ${o.vues} lignes, seulement ces articles`, o);
      dit(o.retirer && /Retirer le filtre/.test(o.aria || ''), `${tag} 1 le filtre se voit : pastille « ✕ » « ${o.aria} »`, o);
      dit(o.garde == null, `${tag} 4 le filtre d’ouverture n’est pas gardé sur l’appareil tant qu’il ne touche à rien`, o.garde);
      // 2. côte à côte, chacune défile seule
      const l = await pg.evaluate(() => { const a = document.querySelector('.vrm-rg-achats').getBoundingClientRect(), c = document.querySelector('.vrm-rg-cibles').getBoundingClientRect();
        const la = document.querySelector('[data-glisser-achats]'), lc = document.querySelector('[data-glisser-cibles]');
        const h = (s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e) => Math.round(e.getBoundingClientRect().height));
        return { a: [Math.round(a.left), Math.round(a.right)], c: [Math.round(c.left), Math.round(c.right)], vw: innerWidth, defA: la.scrollHeight > la.clientHeight + 10, defC: lc.scrollHeight > lc.clientHeight + 10,
          lignesA: h('[data-glisser-achat]').slice(0, 8), lignesC: h('[data-glisser-cible]').slice(0, 8), cote: document.querySelector('[data-relier-glisser]').getAttribute('data-glisser-cote'),
          puces: h('.vrm-rg-cibles [data-rf-type], .vrm-rg-achats [data-glisser-filtre], [data-glisser-changer]'), deb: document.documentElement.scrollWidth - innerWidth }; });
      dit(l.a[1] <= l.c[0] && l.a[0] >= 0 && l.c[1] <= l.vw && (l.a[1] - l.a[0]) >= (tel ? 160 : 400), `${tag} 2 les deux listes côte à côte, achats à gauche (${l.a} | ${l.c})`, l);
      if (tel) dit(l.cote === '1', `${tag} 2 au téléphone : la mise en page côte à côte (plus d’onglets)`, l.cote);
      dit(l.defA && l.defC, `${tag} 2 chaque liste défile seule`, l);
      // (à la souris, les pastilles ont 32 px comme partout à l'ordinateur ; au doigt, 44)
      const mesures = tel ? [...l.lignesA, ...l.lignesC, ...l.puces] : [...l.lignesA, ...l.lignesC];
      dit(mesures.every((x) => x >= 44), `${tag} 2 lignes${tel ? ' et pastilles' : ''} ≥ 44 px (${Math.min(...mesures)} px au plus petit)`, l);
      dit(l.deb <= 0, `${tag} 6 aucun débordement horizontal de la page (${l.deb} px)`);
      // Défiler la liste de droite ne bouge pas celle de gauche.
      const sc = await pg.evaluate(() => { const la = document.querySelector('[data-glisser-achats]'), lc = document.querySelector('[data-glisser-cibles]'); lc.scrollTop = 300; return { a: la.scrollTop, c: lc.scrollTop }; });
      dit(sc.a === 0 && sc.c > 0, `${tag} 2 défiler à droite ne bouge pas la gauche`, sc);
      await pg.evaluate(() => { document.querySelector('[data-glisser-cibles]').scrollTop = 0; });
      await pg.screenshot({ path: nom('1-ouvert') });
      // 3. rien relié avant SON toucher ; la question nomme LE N° ; « Oui » relie CELUI-LÀ
      const r0 = await pg.evaluate(() => window.__relies.length);
      await toucher('[data-glisser-achat="7000002"]'); await pg.waitForTimeout(250);
      if (tel) { await toucher('[data-glisser-cible="ea:m7"]'); await pg.waitForTimeout(250); }
      const qn = await pg.evaluate(() => { const x = document.querySelector('[data-glisser-question]'); return x ? { k: x.getAttribute('data-glisser-question'), t: x.textContent } : null; });
      dit(r0 === 0 && qn && qn.k === '7000002>ea:m7' && /307/.test(qn.t), `${tag} 3 rien relié avant SON toucher ; la question nomme N°307`, { r0, qn });
      await pg.screenshot({ path: nom('2-question') });
      await toucher('[data-glisser-oui]'); await pg.waitForTimeout(250);
      const r1 = await pg.evaluate(() => window.__relies);
      dit(r1.length === 1 && r1[0][0] === '7000002' && r1[0][1] === 'ea:m7', `${tag} 3 « Oui » relie CET achat à CET article, une fois`, r1);
      // 4. « ✕ » retire le filtre
      await toucher('[data-rf-retirer="attente"]'); await pg.waitForTimeout(250);
      const g = await pg.evaluate(() => ({ vues: Number(document.querySelector('[data-glisser-cibles-vues]').getAttribute('data-glisser-cibles-vues')), tot: Number(document.querySelector('[data-glisser-cibles]').getAttribute('data-glisser-cibles')), x: !!document.querySelector('[data-rf-retirer]') }));
      dit(g.vues === g.tot && g.tot === 100 && !g.x, `${tag} 4 « ✕ » ⇒ tout revient (${g.vues}/${g.tot})`, g);
      await pg.screenshot({ path: nom('3-sans-filtre') });
      dit(!erreurs.length, `${tag} 6 aucune erreur de page (Relier)`, erreurs.slice(0, 3));
      // 5. « Relier cet achat » : Grille · Liste
      await pg.goto(url(`theme=${th}&ecran=lier`)); await pg.waitForSelector('[data-la-grille]', { timeout: 15000 }); await pg.waitForTimeout(300);
      const v0 = await pg.evaluate(() => document.querySelector('[data-la-grille]').getAttribute('data-la-vue'));
      await pg.screenshot({ path: nom('4-grille') });
      await toucher('[data-la-vue-bouton="liste"]'); await pg.waitForTimeout(200);
      const v1 = await pg.evaluate(() => { const cs = [...document.querySelectorAll('[data-la-article]')].slice(0, 10).map((e) => Math.round(e.getBoundingClientRect().height));
        const b = [...document.querySelectorAll('[data-la-vue-bouton]')].map((e) => Math.round(e.getBoundingClientRect().height));
        return { vue: document.querySelector('[data-la-grille]').getAttribute('data-la-vue'), cs, b, deb: document.documentElement.scrollWidth - innerWidth }; });
      dit(v0 === 'grille' && v1.vue === 'liste' && v1.cs.every((h) => h >= 44) && v1.b.every((h) => h >= 44), `${tag} 5 Grille puis Liste : lignes ${Math.min(...v1.cs)} px au plus petit, boutons ${v1.b.join('/')} px`, { v0, v1 });
      dit(v1.deb <= 0, `${tag} 6 Liste : aucun débordement horizontal (${v1.deb} px)`);
      await pg.screenshot({ path: nom('5-liste') });
      await pg.reload(); await pg.waitForSelector('[data-la-grille]'); await pg.waitForTimeout(200);
      const v2 = await pg.evaluate(() => document.querySelector('[data-la-grille]').getAttribute('data-la-vue'));
      dit(v2 === 'liste', `${tag} 5 la Liste est gardée sur l’appareil après rechargement`, v2);
      await toucher('[data-la-article="a:1"]'); await pg.waitForTimeout(200);
      const ch = await pg.evaluate(() => ({ c: !!document.querySelector('[data-la-confirme="a:1"]') }));
      dit(ch.c, `${tag} 5 en Liste, toucher une ligne la choisit (« Relier ? Non · Oui »)`, ch);
      dit(!erreurs.length, `${tag} 6 aucune erreur de page`, erreurs.slice(0, 3));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); }
  await nav.close();
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
