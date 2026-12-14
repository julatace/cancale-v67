// ════════════════════════════════════════════════════════════════════════════
//  « N° À ÉCRIRE » : JAMAIS UN ARTICLE VENDU (1er déc. 2026, refait le 11 déc.)
//  1er déc. — Julien (capture du Stock) : « il y a presque que des articles vendus ». La carte « N° à écrire » se filtrait
//  sur les paires présentes (`numsPresents`, clé `vinted_nums_physiques` de l'APPAREIL) ; liste jamais publiée ⇒ « pas su »
//  ⇒ rien caché. Mesuré le 11 déc. chez Julien (lecture seule) : 44 lignes, dont 11 articles qui n'étaient plus dans son
//  dressing — l'ordinateur n'avait jamais publié la liste, aucun filtre ne jouait.
//  11 déc. — décision de Julien : « les numéros existent toujours bien sûr mais pas la suggestion de les écrire » et « je veux
//  plus surtout que ça me suggère des articles déjà vendus ». La carte est RETIRÉE (doublons compris) ; seul reste, pour un
//  article PRÉSENT et PAS VENDU, « N° changé : 5 → 10 » dans sa fiche (`changementNumeroPresent`).
//  Ce contrôle garde les deux : la carte ne revient pas, et l'information passive ne parle jamais d'un vendu
//  (exécuté par scripts/audit-numeros-sans-suggestion.cjs, A et C). `--mutation` : rejouée par lui (M).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const { spawnSync } = require('child_process');
const path = require('path');
const r = spawnSync(process.execPath, [path.join(__dirname, 'audit-numeros-sans-suggestion.cjs'), ...process.argv.slice(2).filter((a) => a !== '--mutation')], { encoding: 'utf8' });
process.stdout.write(r.stdout || ''); process.stderr.write(r.stderr || '');
const vendu = /✅ VENDU ⇒ rien/.test(r.stdout || '') && /✅ plus de carte « N° à écrire » du Stock/.test(r.stdout || '');
console.log(vendu && r.status === 0 ? '\n✅ « N° à écrire » : aucune carte, et jamais un article vendu' : '\n❌ « N° à écrire » : la carte est revenue ou parle d’un article vendu');
process.exit(vendu && r.status === 0 ? 0 : 1);
