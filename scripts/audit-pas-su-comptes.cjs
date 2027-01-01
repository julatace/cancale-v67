// ════════════════════════════════════════════════════════════════════════════
//  « PAS SU » N'EST PAS « ZÉRO » : Rythme des comptes et Santé des comptes (1er janv. 2027, v19-extfeuille, CLAUDE.md §5)
//  Un compte dont l'extension n'a rien dit affichait « Calme · 0 gestes de VRM aujourd'hui » ; un compte sans rien de lu, « 0 points lus sur 6 ·
//  aucun ne passe son seuil ». EXÉCUTE les vraies règles ; `--mutation` : chaque affaiblissement rougit.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { spawnSync } = require('child_process');
const SRC = path.join(__dirname, '..', 'src');
const MUTATIONS = [
  ['securiteComptes.js', 'return parle ? 0 : null;', 'return 0;', 'rien dit redevient 0'],
  ['securiteComptes.js', 'return parle ? 0 : null;', 'return null;', 'un vrai zéro perdu'],
  ['securiteComptes.js', "n === null && !!ph && ph.niveau === 'ok'", "false && n === null && !!ph && ph.niveau === 'ok'", '« Calme » sans rien savoir'],
  ['santeComptes.js', "c && c.lus > 0 ? 'sante.lus' : 'sante.rienLu'", "'sante.lus'", '« 0 points lus · aucun ne passe son seuil »'],
];
if (process.argv.includes('--mutation')) {
  let n = 0;
  MUTATIONS.forEach((m, i) => { const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, MUT: String(i) }, encoding: 'utf8' }); const rouge = r.status === 1 && !/introuvable/.test(r.stdout); if (rouge) n++; console.log(`${rouge ? '✅' : '❌'} ${m[3]} ${rouge ? 'rougit' : 'RESTE VERTE'}`); });
  console.log(n === MUTATIONS.length ? '✅ chaque affaiblissement rougit' : '❌ une mutation passe'); process.exit(n === MUTATIONS.length ? 0 : 1);
}
let ok = 0, ko = 0; const dit = (v, q, d) => { if (v) { ok++; console.log('✅ ' + q); } else { ko++; console.log('❌ ' + q + ' — ' + JSON.stringify(d === undefined ? null : d)); } };
const charger = async (f) => { const m = process.env.MUT === undefined ? null : MUTATIONS[Number(process.env.MUT)]; if (!m || m[0] !== f) return import(pathToFileURL(path.join(SRC, f)).href);
  const s = fs.readFileSync(path.join(SRC, f), 'utf8'); if (!s.includes(m[1])) { console.log('❌ mutation introuvable'); process.exit(1); }
  const t = path.join(SRC, `.mut-${process.pid}.mjs`); fs.writeFileSync(t, s.replace(m[1], () => m[2])); process.on('exit', () => { try { fs.unlinkSync(t); } catch (_) {} }); return import(pathToFileURL(t).href); };
(async () => {
  const S = await charger('securiteComptes.js'), H = await charger('santeComptes.js');
  if (!S.gestesDuJour || !S.rienDit || !H.cleSousSante) { dit(false, 'les règles « pas su » existent'); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }
  const T = Date.parse('2026-12-31T12:00:00Z'), jours = S.septJours(T), jour = jours[jours.length - 1], A = 'vinted:51000001', B = 'vinted:51000002', C = 'vinted:51000003';
  const nav = 'a'.repeat(16), tableau = S.tableauGestes([{ id: `journal_vrm_51000001_${nav}`, e: [{ t: T - 60000, s: 'prix' }, { t: T - 120000, s: 'prix' }] }], jours);
  const rowsEtat = [{ id: `securite_etat_${nav}`, c: { [B]: { dernier: T - 86400000 } } }];
  const g = (cle, plus) => S.gestesDuJour({ tableau, rowsEtat, cle, jour, ...plus });
  dit(g(A) === 2, 'un compte au journal : SON nombre', g(A));
  dit(g(B) === 0, 'un compte dont l’extension a parlé, sans geste aujourd’hui : un vrai 0', g(B));
  dit(g(C) === null, 'un compte dont elle n’a rien dit : pas su, jamais 0', g(C));
  dit(g(A, { tableau: null }) === null && g(A, { tableau: undefined }) === undefined, 'journal illisible : pas su ; en lecture : en lecture');
  const ph = S.secuPhrase({ plateforme: 'vinted', compte: '51000003', etat: {}, reg: S.secuReglages({}, 'vinted', '51000003'), maintenant: T, aujourdhui: undefined });
  dit(S.rienDit(ph, null) && !S.rienDit(ph, 0), '« — » remplace la phrase calme quand le nombre n’est pas su, pas quand il vaut 0', ph);
  dit(!S.rienDit({ niveau: 'robot' }, null) && !S.rienDit({ niveau: 'prudence' }, null), 'une vérification, une prudence restent dites');
  dit(H.cleSousSante({ lus: 0 }) === 'sante.rienLu' && H.cleSousSante({ lus: 1 }) === 'sante.lus', 'Santé : rien de lu n’est pas « aucun ne passe son seuil »');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const d = (await import(pathToFileURL(path.join(SRC, 'i18n', 'langues', l + '.js')).href)).default; const t = [d['securite.rienDit'], d['sante.rienLu']]; dit(t.every((x) => /^— · \S/.test(x || '') && !/\d/.test(x)), `${l} : « — » et sa raison, aucun nombre`, t); }
  const nu = (f) => fs.readFileSync(path.join(SRC, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
  dit(/gestesDuJour\(/.test(nu('SecuriteComptes.jsx')) && /muet \? tr\('securite\.rienDit'\)/.test(nu('SecuriteComptes.jsx')) && /tr\(cleSousSante\(c\)/.test(nu('SanteComptes.jsx')), 'les deux écrans suivent ces règles');
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
