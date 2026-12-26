// AUDIT — LES GESTES DU RETRAIT (26 déc. 2026) : EXÉCUTE src/colis/gestesRetrait.js sur des points INVENTÉS (0, 1, 6, 10 points ; sans position ;
// QR seul ; code seul) et lit leur branchement. `--mutation` ⇒ rouge ; `--racine <dossier>` : code d'avant ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'); const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine'), RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..'), M = 'src/colis/gestesRetrait.js';
const lire = (r) => { try { return fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return ''; } };
async function controles(mut) {
  const ko = [], ok = (c, m) => { if (!c) ko.push(m); }; let s = lire(M); if (!s) return ['G0 src/colis/gestesRetrait.js absent'];
  if (mut) { if (s.split(mut[0]).length !== 2) throw new Error('ancre introuvable : ' + mut[0]); s = s.replace(mut[0], () => mut[1]); }
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-gestes-')); fs.writeFileSync(d + '/package.json', '{"type":"module"}'); fs.writeFileSync(d + '/m.js', s);
  const G = await import(pathToFileURL(d + '/m.js').href); fs.rmSync(d, { recursive: true, force: true });
  const p = (n, lat, lon) => ({ nom: n, adresse: `${n} rue du Banc, 35000 Rennes`, lat, lon });
  const L = [p('C', 48, -1.7), p('A', 48, -1.9), p('D', 48, -1.6), p('B', 48, -1.8)];
  ok(G.ordreTrajet(L, { lat: 48, lon: -2 }).map((x) => x.nom).join('') === 'ABCD', 'T1 depuis sa position : A, B, C, D');
  ok(['ABCD', 'DCBA'].includes(G.ordreTrajet(L).map((x) => x.nom).join('')), 'T2 sans autorisation de position : le plus court entre les points');
  const sans = { nom: 'X', adresse: '1 rue Sans, 35000 Rennes', lat: null, lon: null };
  ok(G.ordreTrajet([sans, ...L], { lat: 48, lon: -2 }).map((x) => x.nom).join('') === 'ABCDX', 'T3 un point sans position sûre passe à la fin, jamais perdu');
  const dix = Array.from({ length: 10 }, (_, i) => p('P' + i, 48, -2 + i / 10)); ok(new Set(G.ordreTrajet(dix)).size === 10, 'T4 dix points : chacun une fois');
  const u = new URL(G.urlTrajet(G.ordreTrajet(L, { lat: 48.1234, lon: -2.5678 })));
  ok(/^D rue/.test(u.searchParams.get('destination').replace('D, ', '')) && u.searchParams.get('waypoints').split('|').length === 3 && !u.searchParams.has('origin') && !/2\.5678/.test(u.href), 'T5 l’adresse : trois étapes et l’arrivée ; SA position n’y est pas');
  ok(G.urlTrajet([]) === '' && G.distanceKm({ lat: '', lon: '' }, L[0]) === null, 'T6 rien ⇒ rien ; position pas sue ⇒ null, jamais 0');
  const e1 = G.texteEnvoi({ nom: 'Tabac', adresse: '1 rue A', colis: [{ titre: 'Pull', code: '123 456', limite: 'mar. 29' }] }, { code: 'Code', jusqua: 'Dernier jour' });
  ok(e1 === 'Tabac\n1 rue A\n\nPull · Code 123 456 · Dernier jour mar. 29', 'E1 le texte envoyé : ' + JSON.stringify(e1));
  ok(G.texteEnvoi({ nom: 'Tabac', colis: [{ titre: 'Pull', code: '' }] }) === 'Tabac\n\nPull', 'E2 QR seul : aucun code inventé');
  const g = [{ k: 1, jours: null, km: 3, arriveeMs: 5 }, { k: 2, jours: 4, km: null, arriveeMs: 9 }, { k: 3, jours: 1, km: 1, arriveeMs: null }], o = (t) => G.trierRetraits(g, t).map((x) => x.k).join('');
  ok(o('limite') === '321' && o('proche') === '312' && o('recent') === '213', `R1 tris : ${o('limite')} ${o('proche')} ${o('recent')}, attendu 321 312 213`);
  ok(G.suivantAuComptoir([1, 0, 0], 0) === 1 && G.suivantAuComptoir([0, 1, 1], 2) === 0 && G.suivantAuComptoir([1], 0) === -1 && G.suivantAuComptoir([1, 1, 1, 1, 1, 1], 5) === -1, 'C1 « Retiré » passe au suivant pas encore retiré ; plus aucun ⇒ reste');
  const V = lire('src/natif/Guichet.jsx'), A = lire('src/natif/ecrans/AchatsV3.jsx'), C = lire('src/ecrans/Comptabilite.jsx');
  ok(/suivantAuComptoir\(/.test(V) && /useEcranAllume\(\)/.test(V), 'B1 le comptoir passe au suivant et garde l’écran allumé');
  ok(/retirerTous/.test(A) && /retirerTous: /.test(C), 'B2 « Tout retiré ici » : un seul geste annulable');
  ok(!/getCurrentPosition/.test(A.split('const maPosition')[0] || ''), 'B3 la position n’est demandée qu’à son toucher');
  return ko;
}
(async () => { const ko = await controles(); for (const k of ko) console.log('  ❌ ' + k); console.log(ko.length ? `❌ audit-gestes-retrait : ${ko.length} écart(s)` : '✅ audit-gestes-retrait'); let r = 0;
  if (process.argv.includes('--mutation')) for (const [n, m] of Object.entries({ 'ordre reçu': ['if (km >= long) return;', 'if (mieux) return;'], 'sans position perdu': ['return [...mieux, ...sans];', 'return mieux;'], 'pas su = proche': ['(x == null ? 1 : 0) - (y == null ? 1 : 0)', '(x == null ? 0 : 1) - (y == null ? 0 : 1)'], 'retiré remontré': ['if (!faits[j]) return j;', 'return j;'], 'position fausse': ["(v == null || v === '' ? NaN : Number(v))", 'Number(v)'] })) { const k = await controles(m); if (!k.length) r++; console.log((k.length ? '  ✅ rouge : ' : '  ❌ PASSE : ') + n); }
  process.exit(ko.length || r ? 1 : 0); })();
