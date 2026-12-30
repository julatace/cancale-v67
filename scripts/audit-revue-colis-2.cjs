#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REVUE « COLIS » N° 2 (30 déc. 2026) — les défauts vérifiés de Ventes → À envoyer et d'Achats → À retirer.
//  Chaque section ÉCHOUE sur le code d'avant (preuve : git archive c4bf728680, puis ce fichier lancé dedans).
//   T  Les textes : alertes eBay, pannes, bordereau frais, feuille d'impression, « Colis fait » pas vu partir,
//      urgence, âge eBay, résumé lu, N° en double — par tr() (5 langues), plus aucun français en dur.
//   K  Les coutures : un repère de la carte mène à SON point (liste par défaut) ; « À retirer » demandé ouvre Achats
//      sur « Toutes » ; « Retours en route › » ouvre la case Retours ; les attendus Vinted jamais sous un autre site ;
//      le comptoir reste monté au dernier « Retiré ».
//   D  Les données : l'anneau ne devine jamais 7 j ; « dépassé » à l'instant (heure lue) dans le tableau des achats ;
//      la fin du jour limite est celle de Paris, quel que soit le fuseau.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
let rouges = 0, verts = 0;
const dit = (ok, quoi, detail) => { if (ok) { verts++; console.log('✅ ' + quoi); } else { rouges++; console.log('❌ ' + quoi + (detail ? '  → ' + detail : '')); } };

const C = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
const A = sansCommentaires(lire('src/App.jsx'));
const RP = sansCommentaires(lire('src/natif/RetraitsPoints.jsx'));
const G = sansCommentaires(lire('src/natif/Guichet.jsx'));

// ── T. Les textes ──────────────────────────────────────────────────────────
console.log('\n── T. Ventes → À envoyer et la feuille d’impression parlent par tr()');
const FRANCAIS_EN_DUR = [
  ['T1 « Ne poste pas ce colis eBay »', /Ne poste pas \{|'ce colis eBay'/],
  ['T1 « demandé l’annulation »', /demandé l'annulation : réponds dans eBay/],
  ['T1 « Ouvrir eBay → À traiter »', />Ouvrir eBay → À traiter</],
  ['T2 « commandes eBay à vérifier avant de poster »', /commandes eBay à vérifier avant de poster/],
  ['T2 « Ni annulée, ni partie »', /Ni annulée, ni partie/],
  ['T2 « Ouvrir dans eBay ↗ »', />Ouvrir dans eBay ↗</],
  ['T3 panne « Tes bordereaux reçus par e-mail »', /quoi="Tes bordereaux reçus par e-mail"/],
  ['T3 panne « Tes colis Vestiaire »', /quoi="Tes colis Vestiaire"/],
  ['T3 panne « Tes ventes eBay »', /quoi="Tes ventes eBay"/],
  ['T3 « rouvre Colis » (l’onglet n’existe plus)', /rouvre Colis dans un moment/],
  ['T4 « Bordereau téléchargé il y a »', />Bordereau téléchargé il y a \{/],
  ['T4 « touche « J’ai le PDF » » (le bouton s’appelle autrement)', /touche « J’ai le PDF » sur la vente/],
  ['T4 « Tamponner »', />Tamponner</],
  ['T5 « Tout sélectionner » / « Tout décocher »', />Tout sélectionner<|>Tout décocher</],
  ['T5 « Rien de neuf à imprimer. »', /Rien de neuf à imprimer\./],
  ['T5 « Étiquette dans eBay »', /<h3>Étiquette dans eBay/],
  ['T5 « sans bordereau encore »', /\} sans bordereau encore/],
  ['T6 « colis coché « posté » » (geste retiré le 19 nov.)', /colis coché\{pl\} « posté »/],
  ['T7 « à envoyer en priorité » en dur', />à envoyer en priorité\{/],
  ['T7 « Commandes eBay lues il y a » en dur', />Commandes eBay lues il y a \{/],
  ['T8 le résumé lu « bordereau{x} à imprimer » au pluriel fait main', /bordereau\$\{nAImprRecap>1\?'x':''\}/],
  ['T8 « ventes … pas lues pour l’instant » en dur', /ventes \{nom\} pas lues pour l'instant|ventes eBay pas lues pour l'instant/],
  ['T9 « numéro{s} porté{s} par deux articles » fait main', /numéro\{conflitsNum\.length>1\?'s':''\}/],
  ['T9 « La panne du 18 octobre a redonné » (faux hors de cette panne)', /La panne du 18 octobre a redonné/],
  ['T9 « Lui donner un nouveau numéro » en dur', />Lui donner un nouveau numéro</],
];
for (const [nom, re] of FRANCAIS_EN_DUR) dit(!re.test(C), nom + ' : plus en dur dans Comptabilite.jsx');
const APPELS = ['crv2.eb.nePas.titreN', 'crv2.eb.nePas.geste', 'crv2.eb.aVerif.titreN', 'crv2.panne.bords.quoi', 'crv2.panne.vc.raison', 'crv2.frais.geste', 'crv2.lot.toutSel', 'crv2.lot.rienDeNeuf', 'crv2.nonPartis', 'crv2.urgence.titre', 'crv2.eb.age', 'crv2.recap.aImprimer', 'crv2.recap.sitePasLu', 'crv2.dbl.titre', 'crv2.dbl.fautive', 'crv2.dbl.nouveau'];
dit(APPELS.every((k) => C.includes(`'${k}'`)), 'T10 chaque texte passe par tr() (' + APPELS.length + ' clés appelées)', APPELS.filter((k) => !C.includes(`'${k}'`)).join(', '));
dit(/tr\('crv2\.frais\.geste', \{ bouton: tr\('vn\.g\.jaiLePdf'\) \}\)/.test(C), 'T11 le geste nomme LE bouton de l’écran (« J’ai le PDF du bordereau », sa clé)');
dit(/geste: tr\('vn\.lbc\.fait'\)/.test(C), 'T12 « pas vu partir » nomme le geste d’aujourd’hui (« Colis fait »)');

// ── K. Les coutures ────────────────────────────────────────────────────────
console.log('\n── K. Chaque toucher mène à ce qu’il compte');
const liste = (RP.match(/function ListeParPoint[\s\S]*?\nfunction /) || [''])[0];
dit(/<section key=\{g\.cle\} className="n-rp-tri-point" id=\{'n-rp-' \+ g\.cle\}/.test(liste), 'K1 la liste (présentation par défaut) pose l’ancre de chaque point : un repère de la carte y mène');
dit(/const aller = [\s\S]{0,200}data-rp-bientot-liste[\s\S]{0,80}\.open = true/.test(RP), 'K1 un repère « Bientôt » ouvre son repli avant de défiler');
dit(/if\(pl\.onglet==='retirer'\)\{ demanderRetirer\(\);[\s\S]{0,400}choisirPlateformeDe\('achats', TOUTES_PLATEFORMES\)/.test(A), 'K2 « À retirer » demandé (Ma journée, notification) ouvre Achats sur « Toutes »');
dit(/onClick=\{\(\) => \{ if \(onOngletColis\) onOngletColis\('retours'\); if \(onNav\) onNav\('ventes'\); \}\} attrs=\{\{ 'data-achats-retours-ouvrir'/.test(C), 'K3 « Retours en route › » ouvre la case Retours de Ventes');
dit(/attendus: voitSite\('vinted'\) \? \(\(groupesRelais && groupesRelais\.attendus\) \|\| \[\]\) : \[\]/.test(C), 'K4 les achats Vinted en route ne vont sous les points que si Vinted est montré');
dit(/dispatchEvent\(new Event\('vrm:comptoir-ouvert'\)\)/.test(G) && /addEventListener\('vrm:comptoir-ouvert'/.test(C) && /comptoirOuvert \|\| avecColis \|\| avecAttendus/.test(C) && /!avecAttendus && !comptoirOuvert \?/.test(C), 'K5 le comptoir ouvert garde la liste des points montée (dernier « Retiré »)');
dit(/return feuilleGuichet \? <div className="n-rp[^"]*"[^>]*>\{null\}\{invite\}\{feuilleGuichet\}<\/div>/.test(RP), 'K5 la feuille du comptoir garde sa place dans l’arbre (même racine, même rang)');

// ── D. Les données (EXÉCUTÉES) ─────────────────────────────────────────────
(async () => {
  console.log('\n── D. Les délais de retrait : aucun deviné, une règle, à Paris');
  let esbuild = null; try { esbuild = require(path.join(R, 'node_modules', 'esbuild')); } catch (_) { try { esbuild = require('esbuild'); } catch (__) {} }
  if (!esbuild) { dit(false, 'D0 esbuild se charge'); return fin(); }
  const tmp = fs.mkdtempSync(path.join(R, 'scripts', '.tmp-rv2colis-'));   // dans le dépôt : react se résout par SON node_modules
  try {
    const entree = path.join(tmp, 'e.jsx');
    fs.writeFileSync(entree, `import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server';
import { AnneauRetrait } from ${JSON.stringify(path.join(R, 'src/colis/AnneauRetrait.jsx'))};
import { delaiRetrait as delaiKops } from ${JSON.stringify(path.join(R, 'src/achatsKops.js'))};
import { delaiRetrait as delaiBarre } from ${JSON.stringify(path.join(R, 'src/delaiRetrait.js'))};
export const anneau = (p) => renderToStaticMarkup(React.createElement(AnneauRetrait, p));
export { delaiKops, delaiBarre };`);
    const out = path.join(tmp, 'e.mjs');
    await esbuild.build({ entryPoints: [entree], bundle: true, format: 'esm', platform: 'node', outfile: out, packages: 'external', loader: { '.css': 'empty', '.js': 'jsx' }, logLevel: 'silent', define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'process.env.NODE_ENV': '"production"' } });
    const M = await import(out);
    const J = 86400000, maintenant = Date.now();   // l'anneau lit l'horloge (AnneauDelai)
    const html = M.anneau({ limite: { source: 'inconnue' }, arriveeMs: maintenant - 4 * J });
    dit(html === '', 'D1 transporteur inconnu, aucune limite ni garde : AUCUN anneau (avant : « ≈ 3 j » sur 7 j devinés)', html.slice(0, 120));
    const html2 = M.anneau({ limite: { source: 'estimee', garde: 5 }, arriveeMs: maintenant - 2 * J });
    dit(/data-anneau-retrait/.test(html2), 'D1 (témoin) une garde DONNÉE par la règle dessine l’anneau estimé');
    const midiLu = '2026-12-20T12:00:00+01:00', apres = Date.parse('2026-12-20T15:00:00+01:00');
    const k = M.delaiKops({ limite: '2026-12-20', limiteAt: midiLu }, apres);
    const b = M.delaiBarre({ limite: '2026-12-20', limiteAt: midiLu, arriveeMs: Date.parse('2026-12-15T10:00:00+01:00') }, apres);
    dit(k && k.depasse === true && b && b.code === 'depasse', 'D2 Vinted Go, limite lue à 12 h, il est 15 h : le tableau des achats ET Ma journée disent « dépassé »', JSON.stringify({ k, b: b && b.code }));
    const k2 = M.delaiKops({ limite: '2026-12-20' }, apres);
    dit(k2 && k2.depasse === false && k2.jours === 0, 'D2 (témoin) sans heure lue, le jour limite reste retirable jusqu’à minuit');
  } catch (e) { dit(false, 'D0 le code s’exécute', e && e.message); }
  finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} }
  // D3 : la fin du jour limite est celle de PARIS — le même calcul lancé sous deux fuseaux d'appareil.
  const code = `import(${JSON.stringify('file://' + path.join(R, 'src/delaiRetrait.js'))}).then((m) => { const arr = Date.parse('2026-12-15T10:00:00Z'); const t = Date.parse('2026-12-20T23:30:00Z'); const r = m.delaiRetrait({ arriveeMs: arr, limite: '2026-12-20' }, t); process.stdout.write(JSON.stringify({ code: r && r.code, fin: r && r.finMs })); }).catch((e) => process.stdout.write(JSON.stringify({ err: e.message })))`;
  const sous = (tz) => { try { return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, TZ: tz }, encoding: 'utf8', timeout: 60000 })); } catch (e) { return { err: String(e.message).slice(0, 120) }; } };
  const londres = sous('Europe/London'), tokyo = sous('Asia/Tokyo');
  dit(londres.code === 'depasse' && tokyo.code === 'depasse' && londres.fin === tokyo.fin && londres.fin === Date.parse('2026-12-20T22:59:59.999Z'), 'D3 23 h 30 à Londres le jour limite (0 h 30 à Paris) : « dépassé », la même fin à Londres et à Tokyo', JSON.stringify({ londres, tokyo }));
  fin();
})();
function fin() {
  console.log(`\n${rouges ? '❌' : '✅'} audit-revue-colis-2 : ${verts} verts, ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
}
