// ════════════════════════════════════════════════════════════════════════════
//  AUDIT DU 29 NOV. — UNE PASTILLE PAR ENDROIT, SANS DOUBLE COMPTE (lot achats-plus).
//  Julien : « Messages 49 et la cloche 9+ comptent en partie la même chose. »
//  Récit et mesures : docs/passation/2026-11-29-achats-plus.md. Données INVENTÉES.
//
//  MESURÉ (lecture seule, nombres seulement, 29 nov.) : Messages = 51 conversations non lues des 7 derniers jours
//  (358 non lues en tout) ; la cloche = 146 non lues depuis le 20 nov., dont 114 des 7 derniers jours ; parmi elles
//  31 ouvrent Messages (les offres), 25 Ventes, 25 Achats — chacune déjà comptée par la pastille de SON écran.
//
//  C · la cloche (src/journalNotifs.js `nombreNonLuesCloche`) : non lues, 7 derniers jours, sans les entrées qui
//      ouvrent Messages / Ventes / Achats ; journal d'avant (sans index) ⇒ `null` (l'ancien compte, jamais 0 inventé).
//  S · le serveur (api/_lib/journal-notifs.js) range l'index [seq, minute, onglet] à chaque entrée, borné comme la liste.
//  M · Messages : UN nombre partout (bulle du haut, onglet, colonne) — celui de l'écran (`pastilleMessages`).
//  B · branchements : la cloche lit l'index (projection `ix:data->ix`, jamais la liste).
//
//  `--src <dossier>` : un autre arbre (le code d'avant : il doit rougir). `--prouve` : chaque mutation ⇒ ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iS = process.argv.indexOf('--src');
const RACINE = iS > 0 ? path.resolve(process.argv[iS + 1]) : path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
let ko = 0, ok = 0;
const dit = (c, nom, det) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${nom}${c || det === undefined ? '' : ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 300)}`); };
const imp = async (rel) => { try { return await import(pathToFileURL(path.join(RACINE, rel)).href); } catch (e) { return {}; } };
const lire = (rel) => { try { return fs.readFileSync(path.join(RACINE, rel), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

const MUTATIONS = [
  ['src/journalNotifs.js', "export const ONGLETS_A_PASTILLE = Object.freeze(['messages', 'ventes', 'achats']);", "export const ONGLETS_A_PASTILLE = Object.freeze(['ventes', 'achats']);", 'C : les offres (Messages) recomptées par la cloche'],
  ['src/journalNotifs.js', "    if (Number(minute) < borne) continue;\n", "", 'C : tout le non-lu historique compté'],
  ['src/journalNotifs.js', "    if (seq <= j || une.has(seq)) continue;\n", "    if (seq <= j) continue;\n", 'C : une entrée lue une par une recomptée'],
  ['src/journalNotifs.js', "  if (!Array.isArray(ix)) return null;", "  if (!Array.isArray(ix)) return 0;", 'C : journal d’avant ⇒ 0 inventé'],
  ['api/_lib/journal-notifs.js', "entrees: garde, ix: indexJournal(garde),", "entrees: garde,", 'S : le serveur ne range plus l’index'],
  ['src/App.jsx', "badges={badgesNav} nonLus={nMessagesPastille}", "badges={badgesNav} nonLus={msgNonLus}", 'M : la bulle du haut redit la part Vinted seule'],
  ['src/CentreNotifs.jsx', "const nonLues = rep.cloche != null ? rep.cloche : nonLuesToutes;", "const nonLues = nonLuesToutes;", 'F : la feuille redit le total, pas le nombre de la pastille'],
  ['src/journalNotifs.js', "    if (Number(minute) < borne) { anciennes++; continue; }\n", "    if (Number(minute) < borne) continue;\n", 'F : les plus anciennes disparaissent de la feuille (cachées)'],
];
function prouver() {
  let rouges = 0;
  for (const [f, a, b, quoi] of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pastilles-mut-'));
    for (const d of ['src/journalNotifs.js', 'src/App.jsx', 'src/CentreNotifs.jsx', 'api/_lib']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
    // Les imports de src/journalNotifs.js (api/_lib/notif-belle.js) suivent ; le reste de src n'est lu qu'en texte.
    try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
    try { fs.symlinkSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json')); } catch (_) {}
    const p = path.join(tmp, f);
    const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log(`❌ mutation introuvable (${f}) : ${quoi}`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    fs.rmSync(tmp, { recursive: true, force: true });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${quoi} » ⇒ ${rouge ? 'ROUGE (attendu)' : 'reste vert'}`);
  }
  console.log(`\n--prouve : ${rouges}/${MUTATIONS.length} mutations rougissent`);
  process.exit(rouges === MUTATIONS.length ? 0 : 1);
}

(async () => {
  if (PROUVE) return prouver();
  const J = await imp('src/journalNotifs.js');
  const S = await imp('api/_lib/journal-notifs.js');
  const MAINTENANT = Date.parse('2026-11-29T14:00:00Z');
  const min = (iso) => Math.floor(Date.parse(iso) / 60000);
  // Un journal INVENTÉ : 3 offres (Messages), 2 colis à retirer (Achats), 2 bordereaux (Ventes), 3 rappels, 1 vieux rappel.
  const ix = [
    [1, min('2026-11-15T10:00:00Z'), 'vintedaccounts'],   // > 7 j
    [2, min('2026-11-27T09:00:00Z'), 'messages'], [3, min('2026-11-28T09:00:00Z'), 'messages'], [4, min('2026-11-29T09:00:00Z'), 'messages'],
    [5, min('2026-11-28T10:00:00Z'), 'achats'], [6, min('2026-11-29T10:00:00Z'), 'achats'],
    [7, min('2026-11-28T11:00:00Z'), 'ventes'], [8, min('2026-11-29T11:00:00Z'), 'ventes'],
    [9, min('2026-11-26T12:00:00Z'), 'vintedaccounts'], [10, min('2026-11-28T12:00:00Z'), 'compta'], [11, min('2026-11-29T12:00:00Z'), 'settings'],
  ];
  const f = J.nombreNonLuesCloche;
  dit(typeof f === 'function' && f(ix, { luJusqua: 0, lus: [] }, { maintenant: MAINTENANT }) === 3, 'C1 la cloche compte 3 (les rappels des 7 jours) — pas les offres, ni les colis, ni le vieux rappel', f && f(ix, {}, { maintenant: MAINTENANT }));
  dit(typeof f === 'function' && f(ix, { luJusqua: 0, lus: [10] }, { maintenant: MAINTENANT }) === 2, 'C2 une entrée lue une par une ne compte plus');
  dit(typeof f === 'function' && f(ix, { luJusqua: 9, lus: [] }, { maintenant: MAINTENANT }) === 2, 'C3 « tout lu jusqu’à » ne compte plus');
  dit(typeof f === 'function' && f(undefined, {}, { maintenant: MAINTENANT }) === null && f(null, {}, { maintenant: MAINTENANT }) === null, 'C4 journal d’avant (pas d’index) ⇒ null : l’ancien compte, jamais 0 inventé');
  dit(typeof f === 'function' && f([...ix, ['x', 1, ''], null, [12]], {}, { maintenant: MAINTENANT }) === 3, 'C5 une forme inattendue est écartée (rien de deviné)');
  // Le cas mesuré, reproduit en ordre de grandeur (inventé) : 114 non lues des 7 jours dont 81 ouvrent Messages/Ventes/Achats.
  const gros = [];
  for (let i = 1; i <= 146; i++) gros.push([i, min('2026-11-29T13:00:00Z') - (i <= 114 ? i * 60 : (8 * 1440 + i)), i <= 31 ? 'messages' : i <= 56 ? 'ventes' : i <= 81 ? 'achats' : 'vintedaccounts']);
  dit(typeof f === 'function' && f(gros, {}, { maintenant: MAINTENANT }) === 33, 'C6 146 non lues (114 des 7 jours, 81 déjà comptées ailleurs) ⇒ la cloche dit 33', f && f(gros, {}, { maintenant: MAINTENANT }));

  // ── S. le serveur ──
  if (S.ajouterEntree) {
    let j = null;
    for (const [i, url] of [[0, '/?tab=messages&site=vinted&compte=1'], [1, '/?tab=achats&cible=retrait&suivi=2'], [2, '/?tab=settings&section=toutvabien'], [3, '/']]) {
      j = S.ajouterEntree(j, { cat: 'offre', titre: 't' + i, texte: 'x', url, etat: 'envoyee' }, MAINTENANT + i * 60000).journal;
    }
    const okIx = Array.isArray(j.ix) && j.ix.length === j.entrees.length && j.ix.every((x) => Array.isArray(x) && x.length === 3)
      && JSON.stringify(j.ix.map((x) => x[2]).sort()) === JSON.stringify(['', 'achats', 'messages', 'settings']);
    dit(okIx, 'S1 chaque entrée rangée porte son index [seq, minute, onglet] (onglet lu dans SON adresse)', j && j.ix);
    const ixJ = j.ix;
    dit(typeof f === 'function' && f(ixJ, {}, { maintenant: MAINTENANT + 4 * 60000 }) === 2, 'S2 l’index du serveur se compte par la règle de l’app (settings + accueil ; offre et colis ailleurs)');
    let k = null; for (let i = 0; i < 160; i++) k = S.ajouterEntree(k, { cat: 'vente', titre: 'v', texte: 'v', url: '/?tab=journee', etat: 'envoyee' }, MAINTENANT + i * 1000).journal;
    dit(!!k && Array.isArray(k.ix) && k.ix.length === k.entrees.length && k.ix.length <= 150, 'S3 l’index est borné comme la liste (150)', k && k.ix && k.ix.length);
  } else dit(false, 'S ajouterEntree exporté');

  // ── M / B. branchements ──
  const app = sansCommentaires(lire('src/App.jsx'));
  // (30 nov., structure-s2a) `badges` retiré de <TeteNative> (elle ne le lisait pas) : la bulle lit `nonLus`, le même nombre.
  dit(/<TeteNative [^>]*?nonLus=\{nMessagesPastille\}/.test(app), 'M1 la bulle Messages du haut dit le nombre de l’écran (le même que l’onglet)');
  dit(/messages: nMessagesPastille \|\| false/.test(app) && /messages: (?:nMessagesPastille===true \|\| )?nMessagesPastille>0 \? nMessagesPastille : undefined/.test(app), 'M2 l’onglet et la colonne : le même nombre');
  // (29 déc., revue messages n° 11) le nombre que l'écran Messages PUBLIE d'abord ; jamais lu ⇒ la pastille d'avant, « partielle » (un point) si un site manque.
  dit(/const nMessagesPastille=typeof nonLuesEcran==='number' \? nonLuesEcran : pastilleMessagesPartielle\(typeof pastilleMsg==='number' \? pastilleMsg : msgNonLus, msgPartiel\);/.test(app), 'M3 UNE source : le nombre publié par l’écran Messages, sinon `pastilleMessages`, sinon les non lues Vinted (partielles dites)');
  const cpt = /const compterNonLuesNotifs = async \(\) => \{[\s\S]*?\n\};/.exec(app);
  dit(!!cpt && /ix:data->ix/.test(cpt[0]) && /nombreNonLuesCloche\(j\.ligne\.ix, lu\)/.test(cpt[0]) && !/entrees/.test(cpt[0]), 'B1 la cloche lit l’index projeté (jamais la liste) et le compte par la règle');

  // ── F. la FEUILLE de la cloche (29 nov., finitions-29 — §5 : un seul nombre par notion) ──
  // Son en-tête dit le nombre de la PASTILLE (même règle, même index) ; le reste des non lues est rangé dessous, rien de caché.
  const R = J.repartitionNonLues;
  const r0 = typeof R === 'function' ? R(ix, { luJusqua: 0, lus: [] }, { maintenant: MAINTENANT }) : null;
  dit(!!r0 && r0.cloche === f(ix, { luJusqua: 0, lus: [] }, { maintenant: MAINTENANT }), 'F1 la feuille compte le MÊME nombre que la pastille (3)', r0);
  dit(!!r0 && r0.ailleurs.messages === 3 && r0.ailleurs.ventes === 2 && r0.ailleurs.achats === 2 && r0.anciennes === 1
    && r0.cloche + r0.ailleurs.messages + r0.ailleurs.ventes + r0.ailleurs.achats + r0.anciennes === ix.length, 'F2 rien de caché : 3 + Messages 3 + Ventes 2 + Achats 2 + plus de 7 j 1 = les 11 non lues', r0);
  dit(typeof R === 'function' && R(undefined, {}, { maintenant: MAINTENANT }).cloche === null, 'F3 journal d’avant (pas d’index) ⇒ pas de répartition (la feuille dit l’ancien total, comme la pastille)');
  const cn = sansCommentaires(lire('src/CentreNotifs.jsx'));
  dit(/repartitionNonLues\(ix, lu\)/.test(cn) && /const nonLues = rep\.cloche != null \? rep\.cloche : nonLuesToutes;/.test(cn) && /data-centre-cloche=\{String\(nonLues\)\}/.test(cn) && !/data-centre-compte=\{nonLues\}/.test(cn),
    'F4 la feuille (téléphone et ordinateur) écrit en tête le nombre de la pastille, plus le total des non lues');
  dit(/r\.journal && Array\.isArray\(r\.journal\.ix\)/.test(cn), 'F5 la feuille lit l’index que le serveur range (le même que la pastille)');

  console.log(`\n${ko ? '❌' : '✅'} audit-pastilles-menu : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
