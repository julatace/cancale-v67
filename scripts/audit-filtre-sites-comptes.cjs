#!/usr/bin/env node
// ── audit-filtre-sites-comptes — LA RÈGLE DE LA BARRE PLATEFORMES · COMPTES (5 déc.) ──────────────────────────────────────
// Julien : « On ne peut sélectionner par plate-forme nulle part » ; « on ne voit pas en fonction du compte ou de la plateforme ».
// Exécute la VRAIE règle (src/filtrePlateforme.js, src/repriseSynchro.js) sur des lignes INVENTÉES. Ce qu'il exige :
//   R1 un choix de sites s'écrit « toutes » ou la liste cochée, dans l'ordre du filtre, et se relit à l'identique ;
//   R2 une valeur inconnue, un site en double, un site inventé ne sont PAS un choix ;
//   R3 chaque site présent a son entrée, même seul (la barre se voit toujours) ; un site PAS LU dit `n: null` — jamais 0 ;
//   R4 les sites cochés effectifs : un site sans ligne ou pas lu en sort (jamais un filtre qui cache tout) ;
//   R5 plusieurs sites cochés ⇒ les lignes de CHACUN, et seulement elles ;
//   R6 un compte = SON identité : deux comptes au même nom restent deux entrées et deux choix ;
//   R7 un compte absent des lignes (exclu du bilan : l'écran l'écarte avant) n'est jamais un choix ;
//   R8 un écran qui ne connaît que le choix simple retombe sur « toutes » devant une liste (jamais un filtre caché) ;
//   R9 la reprise (le choix retenu pour le compte VRM) garde une liste valide et refuse une liste fausse.
//   node scripts/audit-filtre-sites-comptes.cjs [--prouve]   (--prouve : chaque mutation doit rougir l'audit)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const arg = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
const SRC = arg('--src') || RACINE;
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = [
  ['src/filtrePlateforme.js', "  const S = new Set(sites);\n  return lignes.filter((x) => sitesDeLigne(x).some((s) => S.has(s)));", "  return lignes;", 'filtrerSites sans effet'],
  ['src/filtrePlateforme.js', "(n[s] > 0 ? { cle: s, n: n[s] } : { cle: s, n: null, pasLu: true })", "(n[s] > 0 ? { cle: s, n: n[s] } : { cle: s, n: 0, pasLu: true })", 'pas lu compté 0'],
  ['src/filtrePlateforme.js', "  if (typeof x.compteCle === 'string' && x.compteCle) return x.compteCle;\n", "", 'compte par son nom (identité ignorée)'],
  ['src/filtrePlateforme.js', "  return lignes.filter((x) => x && K.has(cleCompteLigne(x)));", "  return lignes;", 'filtrerComptes sans effet'],
  ['src/filtrePlateforme.js', "  return sitesDuChoix(choix).filter((s) => ok.has(s));", "  return sitesDuChoix(choix);", 'site disparu gardé'],
  ['src/repriseSynchro.js', "(estCleFiltre(k) && /^[a-z]+(,[a-z]+){1,3}$/.test(e.valeur))", "false", 'reprise perd la liste'],
];

let ok = 0, ko = 0;
const dit = (v, quoi, d) => { if (v) ok++; else ko++; console.log((v ? '✅ ' : '❌ ') + quoi + (v || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); };
const imp = (f) => import(pathToFileURL(path.join(SRC, f)).href + '?t=' + Date.now());

async function principal() {
  const F = await imp('src/filtrePlateforme.js');
  const RS = await imp('src/repriseSynchro.js');
  // R1
  dit(F.choixDesSites(['ebay', 'vinted']) === 'vinted,ebay' && F.choixDesSites([]) === 'toutes', 'R1 · la liste cochée s’écrit dans l’ordre du filtre ; rien ⇒ « toutes »', [F.choixDesSites(['ebay', 'vinted']), F.choixDesSites([])]);
  dit(JSON.stringify(F.sitesDuChoix('vinted,ebay')) === '["vinted","ebay"]' && F.sitesDuChoix('toutes').length === 0 && F.sitesDuChoix('leboncoin').join() === 'leboncoin', 'R1 · « vinted,ebay » se relit en deux sites ; « leboncoin » (le choix d’avant) reste un site', F.sitesDuChoix('vinted,ebay'));
  // R2
  const V = F.choixPlateformeValide;
  dit(V('vinted,ebay') && V('toutes') && V('vestiaire') && !V('vinted,vinted') && !V('vinted,foo') && !V('') && !V(null), 'R2 · seules les listes de vrais sites, sans double, sont un choix');
  // R3
  const L = [
    { site: 'vinted', compte: 'julie', compteCle: 'vinted:111' }, { site: 'vinted', compte: 'julie', compteCle: 'vinted:222' }, { site: 'vinted', compte: 'marc', compteCle: 'vinted:333' },
    { site: 'leboncoin', compte: 'julie', compteCle: 'leboncoin:9' }, { site: 'ebay', compte: 'Compte principal', compteCle: 'ebay:principal' },
  ];
  const seul = F.optionsSites([L[0]]);
  dit(seul.length === 1 && seul[0].cle === 'vinted' && seul[0].n === 1, 'R3 · un seul site présent : son entrée existe (la barre se voit toujours)', seul);
  // (1er janv. 2027) Leboncoin et Vestiaire sont cachés partout (30 déc., Julien) : aucune pilule, même avec des lignes ou « pas lu ».
  const O = F.optionsSites([...L, { site: 'vestiaire', compte: 'x', compteCle: 'vestiaire:1' }], { pasLus: ['vestiaire'] });
  dit(O.map((o) => o.cle).join() === 'vinted,ebay' && O.find((o) => o.cle === 'vinted').n === 3, 'R3 · l’ordre du filtre, chaque site avec son nombre ; un site caché n’a pas de pilule', O);
  const OP = F.optionsSites(L.filter((x) => x.site !== 'ebay'), { pasLus: ['ebay'] }); const eb = OP.find((o) => o.cle === 'ebay');
  dit(!!eb && eb.pasLu === true && eb.n === null, 'R3 · eBay pas lu : « — pas lu » (n null), jamais 0', eb);
  // R4
  dit(F.sitesEffectifs('ebay', OP).join() === '',
    'R4 · un site pas lu ne se coche pas', F.sitesEffectifs('ebay', OP));
  dit(F.sitesEffectifs('ebay,vestiaire', O).join() === 'ebay', 'R4 · un site caché, coché avant, sort des sites cochés', F.sitesEffectifs('ebay,vestiaire', O));
  dit(F.sitesEffectifs('vestiaire', O).length === 0, 'R4 · seul un site pas lu coché ⇒ « toutes » (jamais une liste vide)');
  // R5
  const r5 = F.filtrerSites(L, ['leboncoin', 'ebay']);
  dit(r5.length === 2 && r5.every((x) => x.site === 'leboncoin' || x.site === 'ebay'), 'R5 · Leboncoin + eBay ⇒ leurs lignes, et seulement elles', r5.map((x) => x.site));
  dit(F.filtrerSites(L, []).length === L.length, 'R5 · rien coché ⇒ tout');
  // R6
  const C = F.optionsComptes(L);
  const julies = C.filter((c) => c.nom === 'julie');
  dit(julies.length === 3 && new Set(julies.map((c) => c.cle)).size === 3 && new Set(julies.map((c) => c.libelle)).size === 3, 'R6 · trois comptes « julie » (deux Vinted, un Leboncoin) : trois entrées, trois libellés', julies);
  const r6 = F.filtrerComptes(L, ['vinted:111']);
  dit(r6.length === 1 && r6[0].compteCle === 'vinted:111', 'R6 · cocher UNE « julie » ne montre pas les deux autres', r6);
  const r6b = F.filtrerComptes(L, ['vinted:111', 'vinted:333']);
  dit(r6b.length === 2, 'R6 · deux comptes cochés ⇒ les lignes des deux');
  dit(julies.every((c) => c.n === 1) && C.find((c) => c.cle === 'vinted:333').n === 1, 'R6 · chaque compte a son nombre', C);
  // R7
  dit(F.comptesEffectifs(['vinted:999', 'vinted:111'], C).join() === 'vinted:111', 'R7 · un compte sans ligne (exclu du bilan) n’est jamais un choix', F.comptesEffectifs(['vinted:999', 'vinted:111'], C));
  // R8
  const Osimple = F.optionsPlateformes(F.nombresPlateformes(L));
  dit(F.choixEffectif('vinted,ebay', Osimple) === 'toutes', 'R8 · un écran au choix simple retombe sur « toutes » devant une liste');
  // R9
  const carte = RS.poserCarte(null, { sites: { [RS.cleFiltreSite('ventes')]: { valeur: 'vinted,ebay', at: Date.now() } } }, 'u1');
  dit(RS.filtreSiteReprise(RS.lireCarte(JSON.stringify(carte), 'u1'), 'ventes') === 'vinted,ebay', 'R9 · la reprise garde « vinted,ebay » (posée, rangée, relue)', carte.sites);
  const faux = RS.poserCarte(null, { sites: { [RS.cleFiltreSite('ventes')]: { valeur: 'vinted,pirate', at: Date.now() } } }, 'u1');
  dit(RS.filtreSiteReprise(faux, 'ventes') === null, 'R9 · une liste fausse n’est pas reprise', faux.sites);
  dit(RS.filtreSiteReprise(RS.lireCarte({ owner: 'u1', sites: { filtre_ventes: { valeur: 'ebay,ebay', at: Date.now() } } }, 'u1'), 'ventes') === null, 'R9 · un site en double n’est pas repris');
}

function prouver() {
  let rougies = 0;
  for (const [rel, de, vers, nom] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'fsc-'));
    fs.mkdirSync(path.join(tmp, 'src'), { recursive: true });
    for (const f of fs.readdirSync(path.join(RACINE, 'src'))) if (/\.js$/.test(f)) fs.copyFileSync(path.join(RACINE, 'src', f), path.join(tmp, 'src', f));
    const p = path.join(tmp, rel); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(de)) { console.log(`❌ mutation introuvable : ${nom}`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    if (rouge) rougies++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return rougies === MUTATIONS.length;
}

principal().then(() => {
  console.log(`\n${ko ? '❌' : '✅'} audit-filtre-sites-comptes : ${ok} vert(s), ${ko} rouge(s)`);
  if (ko) process.exit(1);
  if (PROUVE && !prouver()) process.exit(1);
}).catch((e) => { console.error(e); process.exit(1); });
