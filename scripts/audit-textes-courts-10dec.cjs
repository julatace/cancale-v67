// audit-textes-courts-10dec — deux textes vus à l'ordinateur le 10 déc. (bugs-ordi) : en dur, en français seulement, plus de
// 12 mots. Ils passent par tr() (5 langues) et tiennent en 12 mots au plus :
//   T1 · Communauté : le « pas su » de la carte (16 mots avant) ;
//   T2 · Achats › Meilleures sources : « 18 pas encore revendus · depuis 41 jours en moyenne (le plus ancien : 94) … » (19 mots).
// Lecture du source (commentaires retirés) et des fichiers de langue. RACINE=<arbre> pour le lancer sur un autre arbre.
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.RACINE || path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
const mots = (s) => s.replace(/\{[a-z]+\}/g, 'X').split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const cle = (fichier, k) => LANGUES.map((l) => { const m = lire(`src/i18n/langues/${l}/${fichier}`).match(new RegExp(`"${k.replace(/\./g, '\\.')}":\\s*"([^"]*)"`)); return m ? m[1] : null; });
let rouges = 0;
const dit = (ok, l) => { console.log(`${ok ? '✅' : '❌'} ${l}`); if (!ok) rouges++; };

const com = sansCom(lire('src/communaute/Communaute.jsx'));
dit(!/pas pu lire la carte/.test(com), 'T1 Communauté : plus de « pas su » en dur dans le code');
dit(/tr\('cmc\.pasSu'\)/.test(com), 'T1 Communauté : le « pas su » passe par tr(\'cmc.pasSu\')');
const t1 = (() => { try { return cle('groupes.js', 'cmc.pasSu'); } catch (_) { return [null]; } })();
dit(t1.every((v) => v && mots(v) <= 12), `T1 cmc.pasSu dans les 5 langues, 12 mots au plus (${t1.map((v) => (v ? mots(v) : '∅')).join(' · ')})`);

const ms = sansCom(lire('src/meilleuresSources.js'));
const corps = (ms.match(/export function texteAttente\([\s\S]*?\n\}/) || [''])[0];
dit(!!corps && !/revendu|moyenne|plus ancien/.test(corps.replace(/tr\([^)]*\)/g, '')), 'T2 Meilleures sources : texteAttente sans phrase française en dur');
const t2 = (() => { try { return LANGUES.map((l, i) => [cle('achats.js', 'achats.ms.attente.n')[i], cle('achats.js', 'achats.ms.attente.max')[i]]); } catch (_) { return [[null, null]]; } })();
dit(t2.every(([a, b]) => a && b && mots(a + b) <= 12), `T2 achats.ms.attente.* dans les 5 langues, phrase entière 12 mots au plus (${t2.map(([a, b]) => (a && b ? mots(a + b) : '∅')).join(' · ')})`);

console.log(`\n${rouges ? '❌' : '✅'} audit-textes-courts-10dec : ${rouges} rouge(s)`);
process.exit(rouges ? 1 : 0);
