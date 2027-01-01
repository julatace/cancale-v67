// ════════════════════════════════════════════════════════════════════════════
// BANC : « RELIER » OUVERT SUR UN ARTICLE (31 déc., v19-relier — la capture de Julien : le premier achat au ras du bas de l'écran)
//        node scripts/bancs/relier-article.cjs     (SHOTS=dossier ; BANC_LARGEURS=390,1440 ; BANC_ACHATS=2000 ; CODE=<arbre d'avant>)
// ════════════════════════════════════════════════════════════════════════════
// LE tableau réel (src/RelierGlisser.jsx, ses CSS, les jetons natifs), construit par esbuild sur une base INVENTÉE de 2 000 achats :
//   A1 le premier achat est visible dans la moitié haute (390 × 844), le titre de l'article tient en 1 à 2 lignes, sa taille et son prix sont dits ;
//   A2 les suggestions sont EN TÊTE de la liste, chacune avec sa raison ; un article sans rien de proche ⇒ aucune phrase, la liste commence tout de suite ;
//   A3 chaque achat montre : photo, titre, taille, prix, date, vendeur (s'il est lu), compte — rien de coupé ;
//   A4 recherche et filtres gardent leur place quand la liste défile, et ont la même hauteur ;
//   A5 un toucher sur un achat puis « Oui » le relie à CET article (deux touchers) ; rien avant ;
//   A6 « Pourquoi ? » porte les nombres (sans taille lue, pas encore reçus, retournés/remboursés, comptes hors totaux), aucun n'est visible avant ;
//   A7 « Pas encore retirés » : « Je l'ai retiré » ; « Déjà reliés » : prendre un achat relié ailleurs passe par `deplacer` (l'app demande) ;
//   A8 ouverture à 2 000 achats, défilement : temps mesurés, rangées dessinées bornées ; aucun débordement, aucune erreur.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const R = process.env.CODE ? path.resolve(process.env.CODE) : path.join(__dirname, '..', '..');
const NM = path.join(__dirname, '..', '..', 'node_modules');
const { chromium } = require(path.join(NM, 'playwright')), esbuild = require(path.join(NM, 'esbuild'));
const { basketSvg } = require('./_basket-svg.cjs');
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-relier-article'); fs.mkdirSync(SHOTS, { recursive: true });
const LARGEURS = (process.env.BANC_LARGEURS || '390,1440').split(',').map(Number), N = Number(process.env.BANC_ACHATS) || 2000, SUF = process.env.SHOTS_SUFFIXE || '';
let ok = 0, ko = 0; const dit = (c, m, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)))); };
const PH = Array.from({ length: 16 }, (_, k) => 'data:image/svg+xml;utf8,' + encodeURIComponent(basketSvg('banc-photo-' + k)));
const ENTREE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src/i18n/index.js'))};
import FR from ${JSON.stringify(path.join(R, 'src/i18n/langues/fr.js'))};
ajouterSourceApp(FR);
import RelierGlisser from ${JSON.stringify(path.join(R, 'src/RelierGlisser.jsx'))};
import ${JSON.stringify(path.join(R, 'src/natif/jetons.css'))};
const q = new URLSearchParams(location.search), sombre = q.get('theme') !== 'clair';
if (sombre) document.documentElement.setAttribute('data-theme', 'dark');
document.body.style.margin = '0'; document.body.style.fontFamily = 'var(--n-police, system-ui)';
// La nuit de l'app (src/natif/v4) : page #0B0B0D, cartes #17171A.
if (sombre) for (const [k, v] of [['--n-fond', '#0B0B0D'], ['--n-carte', '#17171A'], ['--n-carte-2', '#17171A']]) document.documentElement.style.setProperty(k, v);
const TR = { close: 'M4 4l8 8M12 4l-8 8', search: 'M7 3a4 4 0 100 8 4 4 0 000-8zM10 10l3.5 3.5', filter: 'M2 4h12M4 8h8M6 12h4', image: 'M2 3h12v10H2zM5 7l3 3 2-2 4 4', bag: 'M3 6h10l-1 8H4zM6 6a2 2 0 014 0', link: 'M6 10l4-4M5 8l-2 2 3 3 2-2M8 5l2-2 3 3-2 2' };
const Icon = ({ name, size = 16 }) => <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true"><path d={TR[name] || TR.image} fill="none" stroke="currentColor" strokeWidth="1.5"/></svg>;
const Photo = ({ src }) => <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }}/>;
const PH = ${JSON.stringify(PH)}, J = 86400e3, NOW = Date.now(), N = ${N};
const M = [['Nike', 'Air Max 90 blanche'], ['Adidas', 'Samba OG noire'], ['Asics', 'Gel 1130 argent'], ['New Balance', '550 blanc vert'], ['Puma', 'Suede bleue'], ['Salomon', 'XT-6 grise'], ['Sézane', 'Pantalon à carreaux gris taille haute coupe large']];
const C = [['101', 'boutique_banc'], ['102', 'shop_exemple'], ['103', 'compte_banc']];
const achats = [], details = {}, liens = new Map();
for (let i = 0; i < N; i++) { const m = M[(i * 5 + 1) % 6], tx = String(7000000 + i), t = 38 + (Math.floor(i / 6) % 8), c = C[i % 3];
  const statut = i % 40 === 7 ? 'Commande expédiée et en cours d’acheminement' : i % 200 === 9 ? 'La livraison n’a pas encore eu lieu - colis déposé en bureau de Poste ou point relais' : i % 5 === 3 ? 'Remboursement validé' : 'Transaction finalisée';
  achats.push({ transaction_id: tx, title: m[0] + ' ' + m[1] + (i % 3 ? ' taille ' + t : ''), price: { amount: String(12 + (i % 60)) + '.50', currency_code: 'EUR' }, date: new Date(NOW - i * J / 4).toISOString(), status: statut, transaction_user_status: /finalis/.test(statut) ? 'completed' : /rembours/i.test(statut) ? 'failed' : 'waiting', _acc: { vinted_user_id: c[0] }, _ph: PH[i % 16] });
  if (i % 50 === 0) details[tx] = { tailles: [String(t)], etats: ['Très bon état'], vendeur: 'vendeur_banc_' + (i % 9), nb: 1, articles: [] };
  if (i % 60 === 11 && i % 5 !== 3) liens.set(tx, 1); }
const cibles = [{ key: 'v:9001', genre: 'vente', tx: '9001', statut: 'aenvoyer', titre: 'Nike Air Max 90 blanche très bon état avec sa boîte d’origine, portée deux fois, envoi rapide', num: '553', photo: PH[1], taille: '42', site: 'vinted', marque: 'Nike', ts: NOW - J, prix: 64, compte: { cle: 'vinted:101', libelle: 'boutique_banc' }, sous: '64,00 € · vendu hier' },
  { key: 'a:9002', genre: 'annonce', id: '9002', statut: 'enligne', titre: 'Robe Maison Inventée longue fleurie', num: '554', photo: PH[2], taille: 'M', site: 'vinted', marque: 'Maison Inventée', ts: NOW - 2 * J, prix: 44, compte: { cle: 'vinted:101', libelle: 'boutique_banc' }, sous: '44,00 €' }];
cibles.push({ key: 'a:9003', genre: 'annonce', id: '9003', statut: 'enligne', titre: 'Adidas Samba OG noire presque neuve avec lacets blancs', num: '555', photo: PH[3], taille: '41', site: 'vinted', marque: 'Adidas', ts: NOW - 3 * J, prix: 59, compte: { cle: 'vinted:101', libelle: 'boutique_banc' }, sous: '59,00 €', lienActuel: { tx: '7000011', titre: 'Adidas Samba OG noire taille 41', prix: 23.5, delier: { k: 'x', id: '9003' } } });
for (let i = 0; i < 60; i++) { const m = M[i % 6]; cibles.push({ key: (i % 2 ? 'a:' : 'v:') + (9100 + i), genre: i % 2 ? 'annonce' : 'vente', id: String(9100 + i), tx: String(9100 + i), statut: i % 2 ? 'enligne' : 'aenvoyer', titre: m[0] + ' ' + m[1], num: String(400 + i), photo: PH[(i + 5) % 16], taille: String(38 + (i % 8)), site: 'vinted', marque: m[0], ts: NOW - i * J, prix: 40 + i, compte: { cle: 'vinted:102', libelle: 'shop_exemple' }, sous: (40 + i) + ' €' }); }
window.__relies = []; window.__ecartes = []; window.__retires = [];
const marqueDe = (t) => { const m = M.find((x) => String(t || '').toLowerCase().includes(x[0].toLowerCase())); return m ? m[0] : ''; };
const couleursDe = (t) => ['noir', 'blanc', 'gris', 'bleu', 'vert'].filter((c) => String(t || '').toLowerCase().includes(c));
const chez = (a) => /finalis/.test(a.status);
const regles = { marqueDe, couleursDe, modeleDe: null, receptionDe: null };
function Banc() { const [refus, setRefus] = React.useState({});
  return <RelierGlisser C={{}} achats={achats} liens={liens} cibles={cibles} prixDe={(a) => Number(a.price.amount)} compteDe={(a) => (C.find((c) => c[0] === a._acc.vinted_user_id) || [])[1]} tailleDe={() => ''} photoDe={(a) => a._ph} Photo={Photo} Icon={Icon}
    onRelier={async (a, c) => { window.__relies.push([a.transaction_id, c.key, !!c.deplacer]); return true; }} onFermer={() => { window.__ferme = 1; }} onDelier={(c) => { window.__delie = c.key; }} recuDe={chez} compteCleDe={(a) => ({ cle: 'vinted:' + a._acc.vinted_user_id, libelle: a._acc.vinted_user_id })} statutAchatDe={() => 'recu'}
    cibleInitiale={q.get('cible') || ''} achatInitial={q.get('achat') || ''} details={details} marqueDe={marqueDe} couleursDe={couleursDe}
    refus={refus} regles={regles} onEcarter={(c, tx) => { window.__ecartes.push(c.key + '>' + tx); setRefus((r) => ({ ...r, [c.key + '>' + tx]: 'x' })); }} dejaRelie={() => 'Relié à N°12'} onRetire={(a) => window.__retires.push(a.transaction_id)} horsTotaux={(a) => a._acc.vinted_user_id === '103'}/>; }
window.__t0 = performance.now();
createRoot(document.getElementById('racine')).render(<Banc/>);
(function pret() { if (document.querySelector('[data-glisser-achat]')) requestAnimationFrame(() => setTimeout(() => { window.__ouvert = performance.now() - window.__t0; }, 0)); else requestAnimationFrame(pret); })();
`;
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-relier-article-'));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), ENTREE);
  try { await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: dir, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.js': 'jsx', '.svg': 'dataurl', '.png': 'dataurl', '.woff2': 'dataurl' }, nodePaths: [NM], logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' } }); }
  catch (e) { dit(false, 'le tableau se construit', String(e.message || e).slice(0, 400)); process.exit(1); }
  fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="entree.css"></head><body><div id="racine"></div><script src="entree.js"></script></body></html>');
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try { for (const W of LARGEURS) for (const th of (process.env.THEMES || 'sombre,clair').split(',')) {
    const tel = W < 900, ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 900 }, deviceScaleFactor: tel ? 2 : 1, hasTouch: tel, isMobile: tel, locale: 'fr-FR' });
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(e.message)); const T = `${W} ${th} ·`;
    const va = (p) => pg.goto('file://' + path.join(dir, 'index.html') + '?theme=' + th + '&' + p), tape = (s) => (tel ? pg.locator(s).first().tap() : pg.locator(s).first().click()), photo = (n) => pg.screenshot({ path: path.join(SHOTS, `relier-article-${n}-${W}-${th}${SUF}.png`) });
    await va('cible=v:9001'); await pg.waitForFunction(() => window.__ouvert, null, { timeout: 60000 }); await pg.waitForTimeout(250);
    const m = await pg.evaluate(() => { const vis = (e) => e && e.getClientRects().length > 0, r = (e) => e.getBoundingClientRect(); const L = [...document.querySelectorAll('[data-glisser-achat]')], a0 = L[0], ti = document.querySelector('[data-glisser-choisi] .vrm-rg-titre'), ch = document.querySelector('[data-glisser-choisi]');
      const lh = parseFloat(getComputedStyle(ti).lineHeight) || 18, colA = document.querySelector('.vrm-rg-achats'), colC = document.querySelector('.vrm-rg-cibles');
      const coupe = (e) => e.scrollWidth > e.clientWidth + 1;
      return { ouvert: Math.round(window.__ouvert), y0: Math.round(r(a0).top), dessous: L.filter((e) => r(e).bottom <= innerHeight).length, lignes: Math.round(r(ti).height / lh), choisi: ch.innerText.replace(/\s+/g, ' '), hChoisi: Math.round(r(ch).height), dessines: L.length,
        sugg: Number((document.querySelector('[data-glisser-suggestions]') || { getAttribute: () => 0 }).getAttribute('data-glisser-suggestions')), prem: a0.getAttribute('data-glisser-achat'), raisons: [...document.querySelectorAll('[data-glisser-sugg] [data-glisser-raison]')].map((e) => e.textContent),
        cols: [Math.round(r(colA).width), colC ? Math.round(r(colC).width) : 0], cote: !colC || r(colA).right <= r(colC).left + 1, mots: L.filter((e) => /^Relier$/.test(((e.querySelector('[data-glisser-relier-mot]') || {}).textContent || '').trim())).length, long: Math.max(0, ...[...document.querySelectorAll('[data-glisser-raison]')].map((e) => e.textContent.length)), h: [...document.querySelectorAll('.vrm-rg-achats .vrm-rg-cherche, .vrm-rg-achats .vrm-rg-pilule-in')].filter(vis).map((e) => Math.round(r(e).height)),
        faits: L.slice(0, 12).map((e) => { const f = e.querySelector('.vrm-rg-sous'); return { t: f.innerText.replace(/\s+/g, ' '), prix: e.querySelector('.vrm-rg-prix').textContent, img: !!e.querySelector('img'), coupe: coupe(f) || [...f.querySelectorAll('.vrm-faits > span')].some((x) => x.clientWidth > 0 && coupe(x)) }; }),
        nombres: /2\s?\d{3}|\bachats sans taille\b|remboursés/.test(document.querySelector('.vrm-rg-tete').innerText), deb: document.documentElement.scrollWidth - innerWidth, petits: [...document.querySelectorAll('[data-relier-glisser] button')].filter((b) => vis(b) && r(b).height < 43.5).map((b) => b.className) }; });
    await photo('1-suggestions'); console.log('   ', T, 'ouverture', m.ouvert, 'ms · 1er achat à', m.y0, 'px ·', m.dessous, 'achats à l’écran · colonnes', m.cols.join('/'), '·', m.dessines, 'rangées');
    dit(m.y0 < (tel ? 422 : 450), `${T} A1 le premier achat est dans la moitié haute (${m.y0} px)`);
    dit(m.lignes <= 2 && /N°553/.test(m.choisi) && /Taille 42/.test(m.choisi) && /64,00/.test(m.choisi), `${T} A1 l’article : N°, titre sur ${m.lignes} ligne(s), taille, prix`, m.choisi);
    dit(m.sugg > 0 && m.sugg <= 5 && m.raisons.length === m.sugg && m.raisons.every((x) => x.trim()) && m.long <= 24, `${T} A2 ${m.sugg} suggestions en tête, chacune avec sa raison`, m.raisons);
    dit(m.faits.every((f) => f.img && /€/.test(f.prix) && /(boutique_banc|shop_exemple|compte_banc)/.test(f.t) && /\d+ /.test(f.t) && !f.coupe), `${T} A3 photo, prix, date, compte sur chaque achat, rien de coupé`, m.faits.slice(0, 3));
    dit(tel ? m.cols[1] === 0 && m.cols[0] >= 350 && m.mots === m.dessines : m.cote && m.cols[0] === m.cols[1], `${T} A3 ${tel ? 'les achats sur toute la largeur, « Relier » sur chacun' : 'à l’ordinateur, les deux colonnes'} (${m.cols})`, m.mots);
    dit(m.dessous >= (tel ? 5 : 5), `${T} A1 ${m.dessous} achats entiers au premier écran`);
    if (tel) dit(new Set(m.h).size === 1 && m.h[0] >= 44 && !m.petits.length, `${T} A4 recherche et filtre à la même hauteur (${m.h}) ; tout bouton ≥ 44 px`, m.petits);
    dit(!m.nombres, `${T} A6 aucun paragraphe de nombres avant la liste`);
    const def = await pg.evaluate(async () => { const l = document.querySelector('[data-glisser-achats]'), s = document.querySelector('.vrm-rg-achats .vrm-rg-cherche'); const y = s.getBoundingClientRect().top; let pire = 0, t = performance.now(); for (let i = 0; i < 60; i++) { l.scrollTop += 300; await new Promise((k) => requestAnimationFrame(k)); const n = performance.now(); pire = Math.max(pire, n - t); t = n; } const r = { fixe: Math.abs(s.getBoundingClientRect().top - y) < 1, pire: Math.round(pire), n: document.querySelectorAll('[data-glisser-achat]').length, bas: l.scrollTop }; l.scrollTop = 0; return r; });
    dit(def.fixe && def.bas > 3000, `${T} A4 recherche et filtres restent en place pendant le défilement (${def.bas} px, pire image ${def.pire} ms, ${def.n} rangées)`, def);
    await tape('[data-glisser-pourquoi] > summary'); await pg.waitForTimeout(150);
    const pq = await pg.evaluate(() => { const t = document.querySelector('.vrm-rg-tete .n-pourquoi-texte'); const n = (s) => Number((t.querySelector('[' + s + ']') || { getAttribute: () => 0 }).getAttribute(s)); return { sans: n('data-faits-sans-taille'), pas: n('data-glisser-pas-chez'), hors: n('data-glisser-masques'), tot: n('data-glisser-hors-totaux') }; });
    await photo('2-pourquoi'); dit(pq.sans > 0 && pq.pas > 0 && pq.hors > 0 && pq.tot > 0, `${T} A6 « Pourquoi ? » porte les nombres`, pq); await tape('[data-glisser-pourquoi] > summary');
    // « Pas celui-ci » : l'achat quitte les suggestions, il reste dans la liste ; rien n'est relié.
    await tape('[data-glisser-ecarter]'); await pg.waitForTimeout(150);
    const ec = await pg.evaluate((p) => ({ e: window.__ecartes, r: window.__relies.length, encore: !!document.querySelector('[data-glisser-sugg] [data-glisser-achat="' + p + '"]') }), m.prem);
    dit(ec.e.length === 1 && ec.e[0] === 'v:9001>' + m.prem && !ec.encore && ec.r === 0, `${T} A2 « Pas celui-ci » l’ôte des suggestions, rien n’est relié`, ec);
    const cible = await pg.evaluate(() => document.querySelector('[data-glisser-achat]').getAttribute('data-glisser-achat'));
    await tape('[data-glisser-achat="' + cible + '"]'); await pg.waitForTimeout(120); const avant = await pg.evaluate(() => window.__relies.length); await photo('3-question');
    await tape('[data-glisser-oui]'); await pg.waitForTimeout(200); const rel = await pg.evaluate(() => window.__relies);
    dit(avant === 0 && rel.length === 1 && rel[0].join() === [cible, 'v:9001', false].join(), `${T} A5 deux touchers : CET achat relié à CET article`, rel);
    // Un article dont rien n'est proche.
    await va('cible=a:9002'); await pg.waitForFunction(() => window.__ouvert); await pg.waitForTimeout(200);
    const v = await pg.evaluate(() => ({ s: !!document.querySelector('[data-glisser-suggestions]'), y: Math.round(document.querySelector('[data-glisser-achat]').getBoundingClientRect().top), t: /suggestion/i.test(document.querySelector('[data-relier-glisser]').innerText) }));
    await photo('4-sans-suggestion'); dit(!v.s && !v.t && v.y < 422, `${T} A2 rien de proche ⇒ aucune phrase, la liste commence à ${v.y} px`, v);
    // Au point relais, puis « Déjà reliés » (déplacer).
    await pg.evaluate(async () => { const l = document.querySelector('[data-glisser-achats]'); for (let i = 0; i < 400 && document.querySelector('[data-glisser-plus="achats"]'); i++) { l.scrollTop = l.scrollHeight; await new Promise((k) => requestAnimationFrame(k)); } l.scrollTop = l.scrollHeight; });
    await tape('[data-glisser-point-bascule]'); await pg.waitForTimeout(150); await photo('5-au-point'); await tape('[data-glisser-retire]');
    dit(await pg.evaluate(() => window.__retires.length === 1 && window.__relies.length === 0), `${T} A7 « Je l’ai retiré » sur un colis au point relais`);
    if (tel) { await tape('[data-rg-pilule="achats"]'); await pg.waitForTimeout(150); await tape('.vrm-rf-feuille [data-glisser-filtre="relies"]'); await tape('[data-rf-voir]'); } else { await tape('[data-glisser-changer]'); await tape('[data-glisser-filtre="relies"]'); await tape('[data-glisser-cible="a:9002"]'); }
    await pg.waitForTimeout(150);
    if (tel) { await photo('6-deja-relies'); await tape('[data-glisser-deplacer]'); await pg.waitForTimeout(150); const q0 = await pg.evaluate(() => window.__relies.length); await tape('[data-glisser-oui]'); await pg.waitForTimeout(200); const d = await pg.evaluate(() => window.__relies); dit(q0 === 0 && d.length === 1 && d[0][1] === 'a:9002' && d[0][2] === true, `${T} A7 prendre un achat relié ailleurs demande de le déplacer`, d); }
    // L'article déjà relié : son achat dit, « Délier » et « Changer » sans rien recouvrir.
    if (tel) { await va('cible=a:9003'); await pg.waitForFunction(() => window.__ouvert); await pg.waitForTimeout(150); await photo('9-relie');
      const l = await pg.evaluate(() => { const b = document.querySelector('[data-glisser-choisi]'), T = [...b.querySelectorAll('.vrm-rg-titre, .vrm-rg-achat-etat, .vrm-rg-choisi-meta')], B = [...b.querySelectorAll('button')].map((x) => { const g = document.createRange(); g.selectNodeContents(x); return g.getBoundingClientRect(); }); return { n: B.length, t: b.innerText.replace(/\s+/g, ' '), sur: T.filter((e) => { const r = e.getBoundingClientRect(); return B.some((x) => x.left < r.right - 1 && x.right > r.left && x.top < r.bottom && x.bottom > r.top); }).length, h: [...b.querySelectorAll('button')].map((x) => x.getBoundingClientRect().height) }; });
      await tape('[data-glisser-delier]'); const d = await pg.evaluate(() => window.__delie); dit(l.n === 2 && !l.sur && l.h.every((x) => x >= 44) && /Relié à Adidas Samba/.test(l.t) && d === 'a:9003', `${T} A10 déjà relié : l’achat dit, « Délier » (44 px), rien ne se recouvre`, l); }
    // Ouvert SANS article : le tableau à deux colonnes, tel quel ; « Changer » y ramène aussi.
    if (tel) { const deux = () => pg.evaluate(() => { const b = (q) => { const e = document.querySelector(q); return e ? Math.round(e.getBoundingClientRect().width) : 0; }; return [b('.vrm-rg-achats'), b('.vrm-rg-cibles'), !!document.querySelector('[data-glisser-relier-mot]')]; });
      await va('cible=v:9001'); await pg.waitForFunction(() => window.__ouvert); await tape('[data-glisser-changer]'); await pg.waitForTimeout(200); const c1 = await deux(); await photo('7-changer');
      await va('x=1'); await pg.waitForFunction(() => window.__ouvert); await pg.waitForTimeout(150); const c2 = await deux(); await photo('8-sans-article');
      dit([c1, c2].every((c) => c[0] === c[1] && c[0] > 150 && !c[2]), `${T} A9 « Changer », ou sans article : les deux colonnes égales du 30 déc.`, [c1, c2]); }
    dit(m.deb <= 0 && !errs.length, `${T} A8 aucun débordement, aucune erreur`, errs.slice(0, 2)); dit(m.ouvert < 1500 && m.dessines <= 70 , `${T} A8 ouverture à ${N} achats : ${m.ouvert} ms, ${m.dessines} rangées`);
    await ctx.close(); } } catch (e) { dit(false, 'le banc va au bout', String(e.message).slice(0, 300)); }
  await nav.close(); fs.rmSync(dir, { recursive: true, force: true }); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})();
