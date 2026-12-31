#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  CHAQUE DONNÉE AFFICHÉE EST VRAIE (31 déc., Julien : « Tu dois regarder chaque donnée, si ce qu'elle affiche est vrai »)
//  Les écarts trouvés en comparant l'app aux lignes brutes (docs/passation/2026-12-31-verite.md), chacun sur un jeu INVENTÉ dont la réponse
//  est comptée à la main ici. Les VRAIES règles sont exécutées. `--mutation` : chaque correction affaiblie doit rougir.
//  RACINE=<arbre> : juge un autre arbre (rouge sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = process.env.RACINE ? path.resolve(process.env.RACINE) : path.join(__dirname, '..');
const esbuild = require(require.resolve('esbuild', { paths: [RACINE, path.join(__dirname, '..')] }));
let ko = 0, muet = false;
const dit = (ok, t, d) => { if (!ok) ko++; if (!muet) console.log(`  ${ok ? '✅' : '❌'} ${t}${ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
// Un module du dépôt, exécuté tel quel (ses imports compris) ; `mut` remplace un morceau du fichier nommé.
async function charger(fichier, mut) {
  let pris = !mut || mut.f !== fichier;
  const r = await esbuild.build({ entryPoints: [path.join(RACINE, fichier)], bundle: true, write: false, format: 'cjs', platform: 'node', logLevel: 'error', loader: { '.js': 'jsx', '.css': 'empty' },
    plugins: mut ? [{ name: 'm', setup(b) { b.onLoad({ filter: new RegExp(mut.f.split('/').pop().replace('.', '\\.') + '$') }, (a) => { const t = fs.readFileSync(a.path, 'utf8'); if (!mut.de.test(t)) throw new Error('mutation sans prise : ' + mut.f); pris = true; return { contents: t.replace(mut.de, mut.par), loader: 'jsx' }; }); } }] : [] });
  if (!pris) throw new Error('mutation sans prise');
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports;
}

// ── 1. « CETTE NUIT » (29 déc. 10 h 50 : « 4 codes de retrait arrivés la veille en journée, pas la nuit ») ──
const T = Date.parse('2026-12-29T07:10:00Z');   // 8 h 10 à Paris ; heures calmes 22 h → 8 h
const calme = { calme: { actif: true, debut: '22:00', fin: '08:00' } };
const ent = (seq, famille, su, fait) => ({ seq, famille, cat: famille, at: su, etat: 'calme', titre: 't' + seq, texte: '', url: '/', ...(fait ? { fait: Date.parse(fait) } : {}) });
const reveil = (R, entrees) => R.resumeReveil({ prefs: calme, journal: { n: 9, entrees }, lu: { luJusqua: 0, lus: [] }, dejaJour: null, dejaSeq: 0, maintenant: T });
async function nuit(mut) {
  const R = await charger('api/_lib/reveil-calme.js', mut);
  // Quatre colis arrivés le 28 en journée, appris du transporteur à 23 h : rien n'est arrivé cette nuit.
  const a = reveil(R, [1, 2, 3, 4].map((i) => ent(i, 'arrives', '2026-12-28T22:1' + i + ':00Z', '2026-12-28T1' + i + ':00:00Z')));
  dit(a.envoyer && a.n === 4 && !/nuit/i.test(a.title), 'quatre colis arrivés hier en journée : le titre ne dit pas « cette nuit »', a);
  dit(/4 codes? de retrait \(hier\)/.test(a.body), 'et le texte dit « hier »', a.body);
  const b = reveil(R, [ent(1, 'ventes', '2026-12-28T23:00:00Z', '2026-12-28T23:00:00Z'), ent(2, 'ventes', '2026-12-29T02:00:00Z')]);
  dit(b.title === 'Cette nuit : 2 notifications' && b.body === '2 ventes', 'deux ventes de la nuit : « Cette nuit », sans rien ajouter', b);
  const c = reveil(R, [ent(1, 'ventes', '2026-12-28T23:00:00Z'), ent(2, 'arrives', '2026-12-28T23:30:00Z', '2026-12-28T13:00:00Z'), ent(3, 'arrives', '2026-12-29T01:00:00Z', '2026-12-29T00:50:00Z')]);
  dit(!/nuit/i.test(c.title) && c.body === '1 vente · 2 codes de retrait (1 hier)', 'un mélange : seul le colis d’hier est daté', c);
  const d = reveil(R, [ent(1, 'arrives', '2026-12-28T22:30:00Z', '2026-12-26T10:00:00Z'), ent(2, 'arrives', '2026-12-28T22:31:00Z', '2026-12-28T10:00:00Z')]);
  dit(/avant cette nuit/.test(d.body) && !/hier/.test(d.body), 'l’un d’avant-hier : jamais « hier » pour les deux', d.body);
  // Le fait suit la notification jusqu'au journal, et jamais dans l'avenir.
  const J = await charger('api/_lib/journal-notifs.js', mut && mut.f === 'api/_lib/journal-notifs.js' ? mut : null);
  const r = J.ajouterEntree({}, { cat: 'colis', titre: 'x', texte: '', url: '/', etat: 'calme', fait: T - 9 * 3600e3 }, T).entree, f = J.ajouterEntree({}, { cat: 'colis', titre: 'x', etat: 'calme', fait: T + 3600e3 }, T).entree;
  dit(r.fait === T - 9 * 3600e3 && f.fait === undefined, 'le journal garde l’heure du fait (jamais une heure à venir)', [r.fait, f.fait]);
}

const PARTIES = [nuit];
const MUTATIONS = [
  { nom: '« cette nuit » écrit sans regarder l’heure du fait', partie: nuit, f: 'api/_lib/reveil-calme.js', de: /avantNuit\.size \? 'À ton réveil' : /, par: '' },
  { nom: 'l’heure du fait ignorée', partie: nuit, f: 'api/_lib/reveil-calme.js', de: /Number\.isSafeInteger\(e\.fait\) \? e\.fait : at/, par: 'at' },
  { nom: '« hier » pour tout ce qui précède la nuit', partie: nuit, f: 'api/_lib/reveil-calme.js', de: /v\.hier && jourParis\(fait\) === veille/, par: 'true' },
];
(async () => {
  if (!process.argv.includes('--mutation')) { for (const p of PARTIES) { console.log('\n' + p.name); try { await p(null); } catch (e) { dit(false, p.name + ' : ' + String(e.message).slice(0, 200)); } } console.log(ko ? `\n${ko} rouge(s)` : '\ntout est vert'); process.exit(ko ? 1 : 0); }
  muet = true; let survit = 0;
  for (const m of MUTATIONS) { ko = 0; let sans = ''; try { await m.partie(m); } catch (e) { if (/sans prise/.test(e.message)) sans = e.message; else ko++; } const tue = !sans && ko > 0; if (!tue) survit++; console.log(`  ${tue ? '✅ rougit' : '❌ SURVIT'} : ${m.nom}${sans ? ' (' + sans + ')' : ''}`); }
  process.exit(survit ? 1 : 0);
})();
