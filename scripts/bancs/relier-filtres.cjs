// ════════════════════════════════════════════════════════════════════════════
// BANC : RELIER ACHATS ET VENTES — FILTRES COMPTE · STATUT · AFFICHER · « FILTRES » · « RELIÉ » (1er déc., lot relier-filtres)
//        node scripts/bancs/relier-filtres.cjs        (SHOTS=dossier pour garder les captures ; BANC_LARGEURS=390,1512)
// ════════════════════════════════════════════════════════════════════════════
// L'ÉCRAN RÉEL (src/RelierGlisser.jsx, construit par esbuild avec ses CSS et les jetons natifs), servi avec une base
// INVENTÉE de 2 100 achats et 2 100 ventes / annonces / fiches En attente (aucun vrai pseudo, nom, titre ni photo).
// 390 tactile et 1512, clair et sombre — exigé :
//   1. « Compte » et « Statut » des deux côtés (une ligne à l'ordinateur ; au téléphone, la rangée défile de côté, jamais la page) ;
//   2. un compte choisi à gauche ⇒ toutes les lignes de CE compte, et autant que le compteur de l'option ;
//   3. « Déjà reliés » + statut « Au point relais » ⇒ seulement ce statut, compteur = liste ; « Relié » en VERT sur ces lignes ;
//   4. à droite, « Afficher » : Ventes retirées ⇒ plus aucune vente ; « En attente » présentes, avec « Aucun compte encore » ;
//      statut « À vérifier » ⇒ seulement lui (pas su à part) ;
//   5. la feuille « Filtres » : une couleur ⇒ badge 1, « Voir N » = la liste ; capture de la feuille ;
//   6. « Effacer les filtres » ⇒ la liste entière ; le choix GARDÉ après rechargement (localStorage) ;
//   7. « Relié » (cellule de vente) : vert du jeton « fait » quand SON lien existe, neutre quand « pas su » ;
//   8. aucune erreur, aucun débordement horizontal de la page.
// Un banc ne meurt pas, il rapporte.
'use strict';
require('./_porte-banc.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const R = path.join(__dirname, '..', '..');
const NM = path.join(R, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const esbuild = require(path.join(NM, 'esbuild'));
const SHOTS = process.env.SHOTS || path.join(os.tmpdir(), 'banc-relier-filtres');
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
import { GestesAchat } from ${JSON.stringify(path.join(R, 'src/natif/ecrans/celluleAchat.jsx'))};
import ${JSON.stringify(path.join(R, 'src/natif/jetons.css'))};
const sombre = new URLSearchParams(location.search).get('theme') === 'sombre';
if (sombre) document.documentElement.setAttribute('data-theme', 'dark');
const C = sombre ? { bg: '#22262B', card: '#2E3339', text: '#FFFFFF', muted: '#A8B1AC', border: '#474E56', accent: '#C9D6E3', onAccent: '#16181D' }   // (5 déc.) MINERAL_DARK : l'ardoise
  : { bg: '#FFFFFF', card: '#F3F3F3', text: '#000000', muted: '#555555', border: '#D6D6D6', accent: '#000000', onAccent: '#FFFFFF' };
document.body.style.background = C.bg; document.body.style.margin = '0';
const Icon = ({ name, size = 16 }) => React.createElement('svg', { width: size, height: size, viewBox: '0 0 16 16', 'data-icone': name, 'aria-hidden': 'true' }, React.createElement('circle', { cx: 8, cy: 8, r: 5, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5 }));
const Photo = () => null;
// LA BASE INVENTÉE (dépôt public) : comptes « compte_un… », titres « Modèle A 12 noir », vendeurs « vendeur_invente_N ».
const COMPTES = [['101', 'compte_un'], ['202', 'compte_deux'], ['303', 'compte_trois_au_nom_long']];
const STATUTS = ['recu', 'recu', 'recu', 'apoint', 'enroute', 'encours', 'annule', 'averifier'];
const MARQUES = ['Marque Alpha', 'Marque Beta', 'Marque Gamma', 'Marque Delta'];
const COUL = ['noir', 'blanc', 'gris', 'rouge', 'bleu', ''];
const J = 86400e3, NOW = Date.UTC(2026, 11, 1, 10);
const achats = [], liens = new Map(), details = {};
for (let i = 0; i < 2100; i++) {
  const tx = String(8000000 + i); const [uid] = COMPTES[i % 3];
  achats.push({ transaction_id: tx, title: MARQUES[i % 4] + ' modèle ' + (i % 50) + ' ' + COUL[i % 6] + ' ' + (38 + (i % 8)), price: { amount: String(20 + (i % 70)), currency_code: 'EUR' },
    date: new Date(NOW - (i % 300) * J).toISOString(), status: 'Transaction finalisée', _acc: { vinted_user_id: uid }, _statut: STATUTS[i % 8], _uid: uid });
  if (i % 9 === 0) liens.set(tx, 1);
  if (i % 4 === 0) details[tx] = { tailles: [], etats: [['Très bon état', 'Bon état', 'Neuf avec étiquette'][i % 3]], vendeur: 'vendeur_invente_' + (i % 12) };
}
const SC = ['enligne', 'enligne', 'pause', 'masquee', 'averifier', 'aenvoyer', 'envoyee', 'vendue'];
const cibles = [];
for (let i = 0; i < 2100; i++) {
  const att = i % 10 === 0; const st = att ? 'attente' : SC[i % 8]; const genre = att ? 'attente' : ['aenvoyer', 'envoyee', 'vendue'].includes(st) ? 'vente' : 'annonce';
  const [uid, nom] = COMPTES[i % 3];
  cibles.push({ key: (att ? 'ea:' : genre === 'vente' ? 'v:' : 'a:') + i, genre, statut: st, titre: MARQUES[Math.floor(i / 3) % 4] + ' modèle ' + (i % 40) + ' ' + COUL[Math.floor(i / 11) % 6], num: String(1 + i),
    taille: String(38 + (Math.floor(i / 7) % 8)), site: i % 5 === 0 ? 'leboncoin' : 'vinted', marque: MARQUES[Math.floor(i / 3) % 4], ts: NOW - (i % 200) * J, prix: i % 13 === 0 ? null : 40 + (i % 80),
    etat: genre === 'annonce' ? ['Très bon état', 'Bon état'][Math.floor(i / 5) % 2] : '', photo: '',
    compte: att ? (i % 20 === 0 ? { cle: '_aucun', libelle: 'Aucun compte encore' } : { cle: 'vinted:' + uid, libelle: nom }) : { cle: (i % 5 === 0 ? 'leboncoin:' : 'vinted:') + uid, libelle: nom + (i % 5 === 0 ? ' · Leboncoin' : '') },
    sous: '' });
}
const couleursDe = (t) => ['noir', 'blanc', 'gris', 'rouge', 'bleu'].filter((c) => new RegExp('(^| )' + c + '( |$)').test(String(t).toLowerCase()));
const marqueDe = (t) => (MARQUES.find((m) => String(t).startsWith(m)) || '');
function Banc() {
  return React.createElement(React.Fragment, null,
    React.createElement('div', { 'data-banc-relie': '', style: { position: 'fixed', left: 8, top: 8, zIndex: 3000, display: 'none', gap: 8, padding: 8, background: C.card, borderRadius: 12 } },
      React.createElement(GestesAchat, { a: { relie: true, prix: '34 €', titre: 'Modèle inventé', ouvrir: () => {}, voir: () => { window.__voir = (window.__voir || 0) + 1; } }, Icon }),
      React.createElement('span', { 'data-banc-passu': '' }, React.createElement(GestesAchat, { a: { relie: undefined, prix: '', titre: 'Modèle inventé', ouvrir: () => {}, saisir: null }, Icon }))),
    React.createElement(RelierGlisser, { C, achats, liens, cibles, prixDe: (a) => Number(a.price.amount), compteDe: (a) => (COMPTES.find((c) => c[0] === a._uid) || [])[1] || '',
      tailleDe: (a) => String(38 + (Number(a.transaction_id) % 8)), photoDe: () => '', Photo, Icon, onRelier: async () => true, onFermer: () => {}, zIndex: 1400,
      details, marqueDe, couleursDe, recuDe: (a) => a._statut === 'recu', compteCleDe: (a) => ({ cle: 'vinted:' + a._uid, libelle: (COMPTES.find((c) => c[0] === a._uid) || [])[1] }),
      statutAchatDe: (a) => a._statut, ciblesPretes: true }));
}
createRoot(document.getElementById('racine')).render(React.createElement(Banc));
`;

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'banc-relier-filtres-'));
  try {
    fs.writeFileSync(path.join(dir, 'entree.jsx'), ENTREE);
    await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outdir: dir, format: 'iife', platform: 'browser', jsx: 'automatic', loader: { '.js': 'jsx' }, nodePaths: [NM], logLevel: 'silent',
      define: { 'process.env.NODE_ENV': '"production"' } });
    fs.writeFileSync(path.join(dir, 'index.html'), '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="entree.css"></head><body><div id="racine"></div><script src="entree.js"></script></body></html>');
  } catch (e) { dit(false, 'l’écran se construit', String(e.message || e).split('\n').slice(0, 4).join(' ')); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const url = (th) => 'file://' + path.join(dir, 'index.html') + '?theme=' + th;
  try {
    for (const W of LARGEURS) for (const th of ['clair', 'sombre']) {
      const tel = W < 900;
      const ctx = await nav.newContext({ viewport: { width: W, height: tel ? 844 : 950 }, deviceScaleFactor: tel ? 2 : 1, hasTouch: tel, isMobile: tel, locale: 'fr-FR' });
      const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e.message)));
      const nom = (x) => path.join(SHOTS, `relier-filtres-${W}-${th}-${x}.png`);
      await pg.goto(url(th)); await pg.evaluate(() => { try { localStorage.clear(); } catch (_) {} }); await pg.reload();
      await pg.waitForSelector('[data-relier-glisser]', { timeout: 15000 });
      await pg.waitForTimeout(400);
      const tag = `${W} ${th} ·`;
      // (8 déc., lot relier-colonnes) Au téléphone, UNE pilule par colonne ouvre la feuille de CE côté : « Libres · Déjà reliés » /
      // les types, Compte, Statut et le reste y vivent. `cote(c)` ouvre la feuille de ce côté (et ferme l'autre) ; à l'ordinateur, rien.
      const cote = async (c) => { if (!tel) return;
        const ouvert = await pg.evaluate(() => { const f = document.querySelector('[data-rf-feuille]'); return f ? f.getAttribute('data-rf-feuille') : ''; });
        if (ouvert === c) return;
        if (ouvert) await fermer();
        await pg.locator(`[data-rg-pilule="${c}"]`).click(); await pg.waitForSelector(`[data-rf-feuille="${c}"]`, { timeout: 10000 }); await pg.waitForTimeout(100); };
      async function fermer() { if (!tel) return; await pg.evaluate(() => { const b = document.querySelector('[data-rf-fermer]'); if (b) b.click(); });
        await pg.waitForSelector('[data-rf-feuille]', { state: 'detached', timeout: 10000 }).catch(() => {}); await pg.waitForTimeout(100); }
      // 1. la rangée
      if (tel) {
        const pil = await pg.evaluate(() => [...document.querySelectorAll('[data-rg-pilule]')].map((e) => ({ cote: e.getAttribute('data-rg-pilule'), h: Math.round(e.getBoundingClientRect().height) })));
        dit(pil.length === 2 && pil.map((x) => x.cote).join() === 'achats,cibles' && pil.every((x) => x.h >= 44), `${tag} 1 une pilule par colonne (achats, ventes), 44 px au doigt`, pil);
        for (const c of ['achats', 'cibles']) { await cote(c);
          const m = await pg.evaluate((c) => [...document.querySelectorAll(`[data-rf-feuille="${c}"] [data-rf-rangee="${c}"] [data-rf-menu]`)].map((x) => x.getAttribute('data-rf-menu')), c);
          dit(m.includes('compte') && m.includes('statut'), `${tag} 1 la feuille ${c} : « Compte », « Statut »`, m); }
        await fermer();
      }
      const rangee = tel ? [] : await pg.evaluate(() => [...document.querySelectorAll('[data-rf-rangee]')].filter((e) => e.getClientRects().length).map((e) => ({ cote: e.getAttribute('data-rf-rangee'), menus: [...e.querySelectorAll('[data-rf-menu]')].map((m) => m.getAttribute('data-rf-menu')), filtres: !!e.querySelector('[data-rf-filtres]'), h: Math.round(e.getBoundingClientRect().height), sw: e.scrollWidth, cw: e.clientWidth })));
      const attendu = ['achats', 'cibles'];   // (2 déc., lot relier-attente) au téléphone aussi, les deux listes côte à côte
      if (!tel) dit(attendu.every((c) => rangee.some((r) => r.cote === c && r.menus.includes('compte') && r.menus.includes('statut') && r.filtres)), `${tag} 1 « Compte », « Statut », « Filtres » sur ${attendu.join(' et ')}`, rangee);
      if (!tel) dit(rangee.every((r) => r.h <= (tel ? 48 : 36)), `${tag} 1 la rangée tient sur UNE ligne (${rangee.map((r) => r.h).join('/')} px)`, rangee);
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      dit(deb <= 0, `${tag} 8 aucun débordement horizontal de la page (${deb} px)`);
      await pg.screenshot({ path: nom('1-ouvert') });
      // 2. compte à gauche
      await cote('achats');
      const optA = await pg.evaluate(() => { const s = document.querySelector('[data-rf-select="achats:compte"]'); const o = s && [...s.options].find((x) => x.value === 'vinted:202'); return o ? Number(o.getAttribute('data-rf-n')) : null; });
      await pg.selectOption('[data-rf-select="achats:compte"]', 'vinted:202');
      await pg.waitForTimeout(200);
      const g2 = await pg.evaluate(() => { const l = document.querySelector('[data-glisser-achats-vus]'); const rows = [...document.querySelectorAll('[data-glisser-achat]')]; return { vus: Number(l.getAttribute('data-glisser-achats-vus')), comptes: [...new Set(rows.map((r) => r.getAttribute('data-rf-compte')))] }; });
      dit(optA != null && g2.vus === optA && g2.comptes.join() === 'vinted:202', `${tag} 2 compte « compte_deux » : ${g2.vus} achats, tous de CE compte (compteur ${optA})`, g2);
      // 3. Déjà reliés + statut
      await pg.click('[data-rf-effacer="achats"]'); await pg.waitForTimeout(150);
      await pg.click('[data-glisser-filtre-achats] [data-glisser-filtre="relies"]');
      await pg.waitForTimeout(200);
      const optS = await pg.evaluate(() => { const s = document.querySelector('[data-rf-select="achats:statut"]'); const o = s && [...s.options].find((x) => x.value === 'apoint'); return o ? Number(o.getAttribute('data-rf-n')) : null; });
      await pg.selectOption('[data-rf-select="achats:statut"]', 'apoint').catch(() => {});
      await pg.waitForTimeout(200);
      const g3 = await pg.evaluate(() => { const rows = [...document.querySelectorAll('[data-glisser-relie]')]; return { n: Number(document.querySelector('[data-glisser-achats-vus]').getAttribute('data-glisser-achats-vus')), st: [...new Set(rows.map((r) => r.getAttribute('data-rf-statut')))], verts: rows.filter((r) => r.querySelector('[data-relie="1"]')).length, rows: rows.length,
        couleur: rows[0] && rows[0].querySelector('[data-relie="1"]') ? getComputedStyle(rows[0].querySelector('[data-relie="1"]')).color : '' }; });
      dit(optS != null && g3.n === optS && g3.st.join() === 'apoint' && g3.rows > 0, `${tag} 3 « Déjà reliés » + « Au point relais » : ${g3.n} (compteur ${optS}), ce statut seul`, g3);
      dit(g3.rows > 0 && g3.verts === g3.rows, `${tag} 3 « Relié » vert sur chaque achat déjà relié (${g3.verts}/${g3.rows})`, g3);
      await pg.screenshot({ path: nom('2-achats-filtres') });
      // 4. à droite
      if (tel) { await pg.click('[data-rf-effacer="achats"]').catch(() => {}); await pg.click('[data-glisser-filtre-achats] [data-glisser-filtre="libres"]').catch(() => {}); await pg.waitForTimeout(300); await cote('cibles'); }
      const types0 = await pg.evaluate(() => [...document.querySelectorAll('[data-rf-type]')].map((b) => [b.getAttribute('data-rf-type'), Number(b.getAttribute('data-rf-n'))]));
      dit(types0.map((x) => x[0]).join() === 'annonce,vente,attente' && types0.every((x) => x[1] > 0), `${tag} 4 « Afficher » : Annonces · Ventes · En attente, avec leurs compteurs`, types0);
      await pg.click('[data-rf-type="vente"]'); await pg.waitForTimeout(250);
      const g4 = await pg.evaluate(() => { const rows = [...document.querySelectorAll('[data-glisser-cible]')]; return { types: document.querySelector('[data-rf-types]').getAttribute('data-rf-types'), genres: [...new Set(rows.map((r) => r.getAttribute('data-glisser-genre')))], n: Number(document.querySelector('[data-glisser-cibles-vues]').getAttribute('data-glisser-cibles-vues')) }; });
      const nVente = (types0.find((x) => x[0] === 'vente') || [])[1];
      dit(g4.types === 'annonce,attente' && !g4.genres.includes('vente') && g4.n === (types0[0][1] + types0[2][1]), `${tag} 4 Ventes retirées ⇒ plus aucune vente (${g4.n} = annonces + en attente)`, g4);
      await pg.click('[data-rf-type="annonce"]'); await pg.waitForTimeout(250);   // ⇒ En attente seule
      const seule = await pg.evaluate(() => document.querySelector('[data-rf-types]').getAttribute('data-rf-types'));
      dit(seule === 'attente', `${tag} 4 « En attente » seule choisie (${seule})`);
      const aucun = await pg.evaluate(() => { const s = document.querySelector('[data-rf-select="cibles:compte"]'); const o = s && [...s.options].find((x) => x.value === '_aucun'); return o ? { n: Number(o.getAttribute('data-rf-n')), t: o.textContent } : null; });
      dit(aucun && aucun.n > 0, `${tag} 4 fiches En attente : « Aucun compte encore » (${aucun && aucun.n}) dans le menu Compte`, aucun);
      await pg.screenshot({ path: nom('4b-en-attente') });
      await pg.click('[data-rf-type="vente"]'); await pg.waitForTimeout(150); await pg.click('[data-rf-type="annonce"]'); await pg.waitForTimeout(250);
      const optV = await pg.evaluate(() => { const s = document.querySelector('[data-rf-select="cibles:statut"]'); const o = s && [...s.options].find((x) => x.value === 'averifier'); return o ? Number(o.getAttribute('data-rf-n')) : null; });
      await pg.selectOption('[data-rf-select="cibles:statut"]', 'averifier').catch(() => {});
      await pg.waitForTimeout(250);
      const g5 = await pg.evaluate(() => { const rows = [...document.querySelectorAll('[data-glisser-cible]')]; return { n: Number(document.querySelector('[data-glisser-cibles-vues]').getAttribute('data-glisser-cibles-vues')), st: [...new Set(rows.map((r) => r.getAttribute('data-rf-statut')))] }; });
      dit(optV != null && g5.n === optV && g5.st.join() === 'averifier', `${tag} 4 « À vérifier » (pas su) : ${g5.n} (compteur ${optV}), seulement lui`, g5);
      // 5. la feuille Filtres
      if (tel) await cote('cibles'); else { await pg.click('[data-rf-filtres="cibles"]'); await pg.waitForSelector('[data-rf-feuille="cibles"]', { timeout: 5000 }); }
      const secs = await pg.evaluate(() => [...document.querySelectorAll('[data-rf-section]')].map((s) => s.getAttribute('data-rf-section')));
      dit(['marque', 'taille', 'couleur', 'etat', 'prix', 'periode'].every((k) => secs.includes(k)), `${tag} 5 la feuille : ${secs.join(', ')}`, secs);
      const coul = await pg.evaluate(() => { const b = document.querySelector('[data-rf-valeur^="couleur:"]'); return b ? { v: b.getAttribute('data-rf-valeur'), n: Number(b.getAttribute('data-rf-n')) } : null; });
      if (coul) await pg.click(`[data-rf-valeur="${coul.v}"]`);
      await pg.waitForTimeout(250);
      const voir = await pg.evaluate(() => Number(document.querySelector('[data-rf-voir]').getAttribute('data-rf-voir')));
      await pg.screenshot({ path: nom('3-feuille-filtres') });
      await pg.click('[data-rf-voir]'); await pg.waitForTimeout(250);
      const g6 = await pg.evaluate(() => ({ badge: Number((document.querySelector('[data-rf-filtres="cibles"]') || {}).getAttribute && document.querySelector('[data-rf-filtres="cibles"]').getAttribute('data-rf-badge')), n: Number(document.querySelector('[data-glisser-cibles-vues]').getAttribute('data-glisser-cibles-vues')), ferme: !document.querySelector('[data-rf-feuille]') }));
      dit(coul && voir === coul.n && g6.n === voir && g6.badge === 1 && g6.ferme, `${tag} 5 une couleur (${coul && coul.v}) ⇒ badge 1, « Voir ${voir} » = la liste (${g6.n})`, { coul, voir, g6 });
      await pg.screenshot({ path: nom('4-cibles-filtres') });
      // 6. mémoire puis effacer
      await pg.reload(); await pg.waitForSelector('[data-relier-glisser]'); await pg.waitForTimeout(400);
      await cote('cibles');
      const garde = await pg.evaluate(() => ({ statut: (document.querySelector('[data-rf-rangee="cibles"] [data-rf-menu="statut"]') || { getAttribute: () => null }).getAttribute('data-glisser-facette-valeur'), badge: (document.querySelector('[data-rf-filtres="cibles"]') || { getAttribute: () => null }).getAttribute('data-rf-badge') }));
      dit(garde.statut === 'averifier' && garde.badge === '1', `${tag} 6 le choix est GARDÉ sur l’appareil après rechargement`, garde);
      await pg.click('[data-rf-effacer="cibles"]'); await pg.waitForTimeout(250);
      const g7 = await pg.evaluate(() => ({ n: Number(document.querySelector('[data-glisser-cibles-vues]').getAttribute('data-glisser-cibles-vues')), tot: Number(document.querySelector('[data-glisser-cibles]').getAttribute('data-glisser-cibles')), eff: !!document.querySelector('[data-rf-effacer="cibles"]') }));
      dit(g7.n === g7.tot && !g7.eff, `${tag} 6 « Effacer les filtres » ⇒ la liste entière (${g7.n}/${g7.tot}), le bouton disparaît`, g7);
      await fermer();
      // 7. « Relié » de la cellule de vente
      await pg.evaluate(() => { const b = document.querySelector('[data-banc-relie]'); if (b) b.style.display = 'flex'; });
      const rel = await pg.evaluate(() => { const v = document.querySelector('[data-banc-relie] [data-relie="1"]'); const p = document.querySelector('[data-banc-passu]'); const cs = v ? getComputedStyle(v) : null;
        return { vert: cs ? cs.color : '', fond: cs ? cs.backgroundColor : '', texte: v ? v.textContent : '', passuVert: !!(p && p.querySelector('[data-relie]')) }; });
      const attenduVert = th === 'sombre' ? 'rgb(123, 232, 190)' : 'rgb(23, 116, 74)';
      dit(rel.vert === attenduVert && /Relié/.test(rel.texte) && !rel.passuVert, `${tag} 7 « ✓ Relié » au vert du jeton « fait » (${rel.vert}) ; « pas su » reste neutre`, rel);
      await pg.locator('[data-banc-relie]').screenshot({ path: nom('5-relie') });
      dit(!erreurs.length, `${tag} aucune erreur de page`, erreurs.slice(0, 3));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); }
  await nav.close();
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ok} ✅ · ${ko} ❌ — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
