#!/usr/bin/env node
// AUDIT (23 nov., bugs-totale §3.4) — un colis à retirer SANS PHOTO se dessine (src/natif/RetraitsPoints.jsx).
// `Contenu` dessinait la place de la photo par `<Icon name="box">` sans recevoir `Icon` : « Icon is not defined », l'écran
// Achats/Colis tombait sur le garde-fou dès qu'un colis à retirer n'avait pas de photo. Ce contrôle EXÉCUTE le vrai composant
// (esbuild → CommonJS, renderToStaticMarkup) avec un point inventé : un colis avec photo, un sans photo. Données inventées.
// `--mutation` : retirer `Icon` des paramètres de `Contenu` ⇒ ROUGE.
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const NM = [path.join(R, 'node_modules'), path.join(__dirname, '..', 'node_modules')].find((p) => fs.existsSync(path.join(p, 'esbuild')));
if (!NM) { console.log('❌ esbuild introuvable (node_modules absent)'); process.exit(1); }
const esbuild = require(path.join(NM, 'esbuild'));
const MUTATIONS = {
  'contenu-sans-icon': ['src/natif/RetraitsPoints.jsx', 'function Contenu({ x, c, rg, photo, aides, prix, neuf, Icon = null })', 'function Contenu({ x, c, rg, photo, aides, prix, neuf })'],
  'contenu-icon-pas-passe': ['src/natif/RetraitsPoints.jsx', 'prix={prix} neuf={neuf} Icon={Icon}/>', 'prix={prix} neuf={neuf}/>'],
  // (4 déc., A2) la vitrine reprend la photo BRUTE du colis (pas celle d'un achat relié par identité) ⇒ ROUGE.
  'vitrine-photo-devinee': ['src/natif/ecrans/AchatsVitrine.jsx', "photo: rg.photo || ''", "photo: x.photo || rg.photo || ''"],
};
if (process.argv.includes('--mutation')) {
  let ok = 0;
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-rsp-'));
    fs.cpSync(path.join(R, 'src'), path.join(t, 'src'), { recursive: true });
    fs.symlinkSync(NM, path.join(t, 'node_modules'));
    const s = fs.readFileSync(path.join(t, f), 'utf8');
    if (!s.includes(de)) { console.log(`❌ mutation ${nom} : ancre introuvable`); continue; }
    fs.writeFileSync(path.join(t, f), s.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8' });
    const tombe = r.status !== 0; if (tombe) ok++;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » ⇒ ${tombe ? 'rouge' : 'VERTE'}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(ok === n ? `\n✅ ${ok}/${n} mutations attrapées` : `\n❌ ${n - ok} non attrapée(s)`); process.exit(ok === n ? 0 : 1);
}
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-rsp-'));
  const src = (f) => JSON.stringify(path.join(R, 'src', f));
  fs.writeFileSync(path.join(dir, 'entree.jsx'), `
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import frApp from ${src('i18n/langues/fr.js')};
import { ajouterSourceApp } from ${src('i18n/index.js')};
ajouterSourceApp(frApp);
export { RetraitsPoints } from ${src('natif/RetraitsPoints.jsx')};
export { default as AchatsVitrine } from ${src('natif/ecrans/AchatsVitrine.jsx')};
export { poserRetraitsVitrine } from ${src('achats/vitrineRetraits.js')};
export const rendre = (el) => renderToStaticMarkup(el);
export { React };
`);
  await esbuild.build({ entryPoints: [path.join(dir, 'entree.jsx')], bundle: true, outfile: path.join(dir, 'sortie.cjs'), format: 'cjs', platform: 'node', jsx: 'automatic',
    loader: { '.js': 'jsx', '.css': 'empty' }, nodePaths: [NM], logLevel: 'silent', define: { 'process.env.NODE_ENV': '"production"' } });
  const M = require(path.join(dir, 'sortie.cjs'));
  const { React } = M;
  const Icon = ({ name }) => React.createElement('i', { 'data-icone': name });
  const Photo = (s) => React.createElement('img', { src: s, 'data-photo': '' });
  const aides = { titre: (x) => x.titre || '', qrSrc: () => null, enGrand: () => null, prixDe: () => '', nomTransporteur: () => '', horairesDe: () => null };
  const colis = (id, photo) => ({ id, cle: id, code: '123456', titre: 'Paire inventée ' + id, num: '', jours: 3, ...(photo ? { photo } : {}) });
  const point = { cle: 'p1', numero: 'p1', nom: 'Relais inventé', adresse: '1 rue Inventée, 00000 Nulle-Part', arrives: [colis('a', 'https://exemple.invalid/a.jpg'), colis('b', null)] };
  // (4 déc., A2 + #1736) Les colis à retirer se dessinent à TROIS endroits : la « liste » (rangées longues, défaut de
  // RetraitsPoints depuis #1734, sous « Tableau détaillé »), les cartes par point (variante « c », servie) et la VITRINE d'Achats
  // (l'écran par défaut, src/natif/ecrans/AchatsVitrine.jsx). Les mêmes contrôles pour chacune ; aucun retiré.
  for (const variante of ['liste', 'c']) {
    let html = '', err = '';
    try { html = M.rendre(React.createElement(M.RetraitsPoints, { points: [point], aides, Photo, Icon, variante })); } catch (e) { err = String(e && e.message || e); }
    const q = `« ${variante} » · `;
    dit(!err, q + 'un point avec un colis SANS photo se dessine sans erreur', err);
    dit(/data-rp-photo="0"[^>]*>(?:<[^>]+>)*?<i data-icone="box"/.test(html) || (html.includes('data-rp-photo="0"') && html.includes('data-icone="box"')), q + 'le colis sans photo a sa place réservée (icône « box »)');
    dit(html.includes('data-rp-photo="1"') && html.includes('data-photo=""'), q + 'le colis avec photo garde SA photo');
    dit((html.match(/data-rp-titre=""/g) || []).length >= 2, q + 'les deux colis sont montrés (aucun caché)', String((html.match(/data-rp-titre=""/g) || []).length));
  }
  // La vitrine : la section publie les points (vitrineRetraits.js), la vitrine les lit. Un colis sans achat relié par identité
  // n'a JAMAIS de photo devinée (`rangeeRetrait`) : sa place est réservée, et les deux colis sont montrés.
  // (14 déc., finition #25) La place réservée est `av3-sans-photo` ou `av3-logo` PARMI les classes : la vignette « sans photo »
  // commune (`SansPhoto`) pose aussi `n-v4-vig` à côté — c'est la même place, jugée sur la classe, pas sur l'attribut entier.
  {
    let html = '', err = '';
    try {
      M.poserRetraitsVitrine({ points: [point], aides: { ...aides, retirer: () => {} }, Photo, Logo: null, lu: true });
      // (8 déc. soir, maquette v3) Les rangées à photo sont celles de l'ordinateur ; au téléphone, les codes sont des cartes (QR ·
      // code, sans photo) sur la page « À retirer » (bancs achats-vitrine V4/V4l, retrait-tri-point T2). Le téléphone doit au moins
      // se dessiner sans erreur.
      M.rendre(React.createElement(M.AchatsVitrine, { mois: { libelle: 'Décembre', montant: null, n: null }, lignes: [], aRelier: new Set(), onOuvrir: () => {}, Photo, Icon }));
      // (10 déc. après-midi, quatre cases) « En cours » attend aussi les annulés et retours LUS (`txHors`, nul = pas lus) : la
      // vitrine les reçoit lus et vides ici (aucun achat annulé), comme l'écran une fois le bloc « Annulés et retours » lu.
      html = M.rendre(React.createElement(M.AchatsVitrine, { mois: { libelle: 'Décembre', montant: null, n: null }, lignes: [], aRelier: new Set(), onOuvrir: () => {}, Photo, Icon, ordi: true, txHors: new Set(), txRetours: new Set() }));
    } catch (e) { err = String(e && e.message || e); }
    dit(!err, '« vitrine » · un colis SANS photo se dessine sans erreur', err);
    dit((html.match(/data-av-rangee=/g) || []).length === 2, '« vitrine » · les deux colis sont montrés (aucun caché)', String((html.match(/data-av-rangee=/g) || []).length));
    dit((html.match(/data-av-photo=""/g) || []).length === 2 && (html.match(/class="(?:[^"]*\s)?av3-(?:sans-photo|logo)(?:\s[^"]*)?"/g) || []).length >= 2, '« vitrine » · aucune photo devinée (aucun achat relié) : la place est réservée', String((html.match(/data-av-photo=""/g) || []).length));
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout vert'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
