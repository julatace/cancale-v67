#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  29 déc. (robot-anim) — LE MOUVEMENT DES ACTIONS : un kit, des règles.
//  Julien : « Je veux plus d'animation pour qu'on comprenne à toutes les actions qui sont menées par l'application ».
//  Le kit : src/natif/mouvement.css + src/natif/Mouvement.jsx. Ce que l'audit EXÉCUTE (esbuild + react-dom/server) et lit :
//    K1  le CSS n'anime que transform / opacity (jamais width, height, top, left, margin, padding) ;
//    K2  chaque durée d'une action est entre 150 et 400 ms (le fil et le reflet, un mouvement constant, sont à part) ;
//    K3  `prefers-reduced-motion` coupe CHAQUE animation et transition du kit — l'information reste (aucun `display:none` du compte) ;
//    K4  aucune couleur hors palette (ni orange, ni violet ; aucun vert : il est réservé à une hausse) ;
//    R1  « pas su » s'écrit « — » et ne roule jamais ; un nombre lu se rend chiffre par chiffre (colonnes), lu d'un bloc (aria-label) ;
//    R2  la bande : « 3 sur 15 » et la part faite 0,2 du VRAI compte ; total pas su ⇒ un fil « en cours », jamais une part inventée ;
//    R3  l'île d'un geste en cours porte le compte qui roule et l'étape ; à la fin : « Ce que je viens de faire » et la coche.
//    node scripts/audit-mouvement-actions.cjs [--arbre <dossier>]   (--arbre : le code d'avant, il doit être ROUGE)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const R = arg('--arbre') ? path.resolve(arg('--arbre')) : path.join(__dirname, '..');
const NM = path.join(__dirname, '..', 'node_modules');
let ko = 0, n = 0;
const dit = (ok, quoi, detail) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail !== undefined ? `\n     ${typeof detail === 'string' ? detail : JSON.stringify(detail)}` : ''}`); };

(async () => {
  const CSS = path.join(R, 'src', 'natif', 'mouvement.css');
  const JSX = path.join(R, 'src', 'natif', 'Mouvement.jsx');
  if (!fs.existsSync(CSS) || !fs.existsSync(JSX)) { dit(false, 'le kit existe (src/natif/mouvement.css, src/natif/Mouvement.jsx)'); console.log(`\n❌ mouvement-actions : ${n - ko}/${n}`); process.exit(1); }
  const css = fs.readFileSync(CSS, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // K1
  const props = [...css.matchAll(/transition\s*:\s*([^;}]+)/g)].map((m) => m[1]).concat([...css.matchAll(/@keyframes[^{]+\{([\s\S]*?\})\s*\}/g)].map((m) => m[1]));
  const mauvais = props.filter((p) => /\b(width|height|top|left|right|bottom|margin|padding|all)\b/.test(p.replace(/var\([^)]*\)/g, '')));
  dit(!mauvais.length, 'K1 transform / opacity seulement (ni largeur, ni hauteur, ni position, ni « all »)', mauvais);
  // K2 — les durées posées (jetons --mv-*), et toute durée écrite en dur dans une transition
  const jetons = Object.fromEntries([...css.matchAll(/--mv-(court|moyen|long)\s*:\s*(\d+)ms/g)].map((m) => [m[1], Number(m[2])]));
  dit(['court', 'moyen', 'long'].every((k) => jetons[k] >= 150 && jetons[k] <= 400), 'K2 les durées du kit sont entre 150 et 400 ms', jetons);
  const durs = [...css.matchAll(/transition\s*:[^;}]*?(\d+(?:\.\d+)?)(ms|s)\b/g)].map((m) => (m[2] === 's' ? Number(m[1]) * 1000 : Number(m[1])));
  dit(durs.every((d) => d >= 150 && d <= 400), 'K2 aucune transition écrite hors 150–400 ms', durs);
  // K3
  const rm = (css.match(/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*)\}\s*\}\s*$/) || [])[1] || '';
  const animes = [...new Set([...css.matchAll(/([.\w\-\[\]="> ]+)\{[^}]*\banimation\s*:\s*(?!none)[^;}]+/g)].map((m) => m[1].trim().split(/\s+/).pop()))];
  const coupes = animes.filter((sel) => rm.includes(sel.replace(/\[.*$/, '')));
  dit(rm && animes.length && coupes.length === animes.length, 'K3 mouvement réduit : chaque élément animé du kit est coupé', { animes, coupes });
  dit(/transition\s*:\s*none/.test(rm) && !/mv-roule[^{]*\{[^}]*display\s*:\s*none/.test(rm) && !/mv-bande-compte[^{]*\{[^}]*display\s*:\s*none/.test(rm), 'K3 mouvement réduit : les transitions s’arrêtent, le compte et l’étape restent affichés');
  // K4
  const couleurs = [...css.matchAll(/#[0-9a-f]{3,8}\b/gi)].map((m) => m[0].toUpperCase());
  const interdit = couleurs.filter((c) => /^#(F[5-9A-F][89A-C]|FF[6-9A][0-3])|^#(8B5CF6|7C3AED|A855F7|9333EA|FF9500|F59E0B|EA580C|F97316)/i.test(c) || /^#(17744A|22C55E|16A34A|3FD49A|7BE8BE|34C759)/i.test(c));
  dit(!interdit.length && !/--n-vert|--n-ambre|orange|violet|purple/i.test(css), 'K4 ni orange, ni violet, ni vert (teal = en route, l’encre = fait)', interdit);

  // R1–R3 : le VRAI composant, rendu côté serveur
  const esbuild = require(path.join(NM, 'esbuild'));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mv-actions-'));
  const entree = path.join(dir, 'entree.jsx');
  fs.writeFileSync(entree, `import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server';
    import { Roule, BandeEtape, Coche } from ${JSON.stringify(JSX)}; import { entreeIle } from ${JSON.stringify(path.join(R, 'src', 'ui', 'Accompagne.jsx'))};
    import { ajouterSourceApp } from ${JSON.stringify(path.join(R, 'src', 'i18n', 'index.js'))}; import FR from ${JSON.stringify(path.join(R, 'src', 'i18n', 'langues', 'fr.js'))}; ajouterSourceApp(FR);
    export const rendre = (x) => renderToStaticMarkup(x); export { Roule, BandeEtape, Coche, entreeIle, React };`);
  const sortie = path.join(dir, 'sortie.cjs');
  await esbuild.build({ entryPoints: [entree], bundle: true, format: 'cjs', platform: 'node', external: ['react', 'react-dom', 'react-dom/server'], outfile: sortie, jsx: 'automatic', loader: { '.css': 'empty', '.webp': 'empty', '.png': 'empty', '.svg': 'empty' }, nodePaths: [NM], logLevel: 'silent', define: { 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env': '{}' } });
  const Module = require('module'); const req = Module.createRequire(path.join(NM, 'x.js')); const M = (() => { const m = { exports: {} }; new Function('require', 'module', 'exports', fs.readFileSync(sortie, 'utf8'))(req, m, m.exports); return m.exports; })();
  const h = M.React.createElement;
  const r0 = M.rendre(h(M.Roule, { valeur: null })), rN = M.rendre(h(M.Roule, { valeur: NaN })), r12 = M.rendre(h(M.Roule, { valeur: 12 }));
  dit(/aria-label="—"/.test(r0) && /aria-label="—"/.test(rN) && !/mv-roule-c/.test(r0), 'R1 « pas su » (null, NaN) ⇒ « — », aucune colonne qui roule', r0);
  dit(/aria-label="12"/.test(r12) && (r12.match(/mv-roule-c/g) || []).length === 2 && /--mv-d:1/.test(r12) && /--mv-d:2/.test(r12), 'R1 12 ⇒ deux colonnes (1, 2), lu « 12 » d’un bloc', r12);
  const b = M.rendre(h(M.BandeEtape, { etape: 'Lecture des ventes', fait: 3, total: 15 }));
  dit(/data-mv-compte="3\/15"/.test(b) && /--mv-part:0\.2\b/.test(b) && /Lecture des ventes/.test(b) && /aria-label="3"/.test(b), 'R2 « Lecture des ventes · 3 sur 15 », part 0,2', b.slice(0, 400));
  const bx = M.rendre(h(M.BandeEtape, { etape: 'Lecture', fait: 3, total: null }));
  dit(/data-mv-part="cours"/.test(bx) && !/data-mv-compte/.test(bx), 'R2 total pas su ⇒ un fil « en cours », aucun compte ni part inventés', bx.slice(0, 300));
  const bf = M.rendre(h(M.BandeEtape, { etape: 'Fini', fait: 15, total: 15, fini: true }));
  dit(/data-mv-etat="fait"/.test(bf) && /data-mv-coche/.test(bf), 'R2 fini ⇒ la coche se dessine', bf.slice(0, 300));
  const ep = M.entreeIle({ phase: 'pendant', geste: 'annonce.retirer', fait: 3, total: 15, etape: 'Leboncoin · N° 12' });
  dit(ep && ep.compteur && ep.compteur.n === 3 && ep.compteur.m === 15 && ep.t2 === 'Leboncoin · N° 12' && Math.abs(ep.progres - 0.2) < 1e-9, 'R3 l’île en cours : le compte qui roule (3 sur 15), l’étape, la part', ep);
  const ea = M.entreeIle({ phase: 'apres', geste: 'colis.imprimer', vars: { n: 8 } });
  dit(ea && ea.coche === true && ea.t0 && ea.t0 !== 'mv.vientDeFaire' && /8/.test(String(ea.t1)), 'R3 à la fin : « Ce que je viens de faire », le résumé chiffré du vrai résultat, la coche', ea);
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  console.log(`\n${ko ? '❌' : '✅'} mouvement-actions : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit-mouvement-actions :', e && e.stack || e); process.exit(1); });
