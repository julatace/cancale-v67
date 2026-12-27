#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT : « LE PLUS UTILISÉ » SEULEMENT QUAND C'EST VRAI (26 déc. 2026)
//   node scripts/audit-plus-utilise.cjs            node scripts/audit-plus-utilise.cjs --prouve
// ════════════════════════════════════════════════════════════════════════════
//   U1 la règle exécutée (api/_lib/plus-utilise.js) : 20 abonnements payants actifs ET Pro strictement en tête ⇒ oui ; sinon non
//      (0, 19, égalité, Starter devant, essais, mode test, périodes finies, propriétaire, doublons, forme inattendue) ;
//   U2 base muette, erreur, page pleine (coupée) ⇒ non ;
//   U3 la route publique ne rend qu'un booléen : aucun nombre d'abonnés ;
//   U4 l'écran : seulement `=== true` ⇒ « Le plus utilisé », tout le reste ⇒ « Notre choix » ; plus aucun « Recommandé » sur une carte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 300) : '')); };

if (process.argv.includes('--prouve')) {
  const M = [
    ['seuil retiré', 'api/_lib/plus-utilise.js', 'SEUIL_ABONNES = 20', 'SEUIL_ABONNES = 0'],
    ['égalité = en tête', 'api/_lib/plus-utilise.js', 'n.pro > n.extension', 'n.pro >= n.extension'],
    ['mode test compté', 'api/_lib/plus-utilise.js', 'l.mode_test === true || ', ''],
    ['essais comptés', 'api/_lib/plus-utilise.js', "l.statut !== 'active' || ", ''],
    ['périodes finies comptées', 'api/_lib/plus-utilise.js', '|| fin <= maintenant', ''],
    ['erreur = oui', 'api/_lib/plus-utilise.js', 'catch (_) { oui = false; }', 'catch (_) { oui = true; }'],
    ['l’écran croit tout ce qui est vrai', 'src/abonnement/mentionPro.js', '.proLePlusUtilise === true', '.proLePlusUtilise != null'],
    ['un nombre rendu', 'api/compte.js', 'proLePlusUtilise: await proLePlusUtilise(', 'nAbonnes: 3, proLePlusUtilise: await proLePlusUtilise('],
  ];
  let n = 0;
  for (const [nom, f, a, b] of M) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'plus-utilise-'));
    for (const x of ['api/_lib', 'src/abonnement', 'src/i18n/langues']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
    fs.copyFileSync(path.join(R, 'api/compte.js'), path.join(t, 'api/compte.js')); fs.copyFileSync(path.join(R, 'package.json'), path.join(t, 'package.json'));
    const s = fs.readFileSync(path.join(t, f), 'utf8');
    if (!s.includes(a)) { console.log(`❌ « ${nom} » : texte visé absent`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), s.replace(a, b));
    let rouge = false; try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ ' : '❌ ') + `mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'vert'}`); if (rouge) n++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`${n}/${M.length} mutations attrapées`); process.exit(n === M.length ? 0 : 1);
}

(async () => {
  const P = await import(pathToFileURL(path.join(R, 'api/_lib/plus-utilise.js')).href);
  const T = Date.parse('2027-03-01T00:00:00Z'), fin = '2027-03-20T00:00:00Z';
  let k = 0;
  const abo = (plan, n, extra = {}) => Array.from({ length: n }, () => ({ owner: 'o' + (++k), statut: 'active', plan, mode_test: false, fin_periode: fin, ...extra }));
  const juge = (l, o = {}) => P.proEnTete(l, { maintenant: T, ...o });
  const non = {
    'aucun abonné': [], '19 abonnés, tous Pro': abo('pro', 19), 'égalité 10 / 10': [...abo('pro', 10), ...abo('extension', 10)], 'Starter devant': [...abo('pro', 9), ...abo('extension', 15)], 'Elite devant': [...abo('pro', 9), ...abo('illimite', 12)],
    '30 essais': abo('pro', 30, { statut: 'trialing' }), '30 en mode test': abo('pro', 30, { mode_test: true }), '30 périodes finies': abo('pro', 30, { fin_periode: '2027-02-01T00:00:00Z' }), '30 dates illisibles': abo('pro', 30, { fin_periode: null }),
    'le même vendeur 30 fois': abo('pro', 30).map((x) => ({ ...x, owner: 'seul' })), 'pas une liste': { pro: 40 }, 'pas su': null,
  };
  for (const [nom, l] of Object.entries(non)) dit(juge(l) === false, `U1 ${nom} ⇒ « Notre choix »`);
  dit(juge([...abo('pro', 12), ...abo('extension', 6), ...abo('illimite', 2)]) === true, 'U1 20 payants actifs, Pro en tête ⇒ « Le plus utilisé »');
  const vingt = abo('pro', 20); dit(juge(vingt, { proprietaire: vingt[0].owner }) === false, 'U1 le propriétaire de l’installation ne compte pas');
  dit(await P.proLePlusUtilise({ lire: async () => { throw new Error('muet'); }, maintenant: T }) === false && await P.proLePlusUtilise({ lire: async () => null, maintenant: T }) === false, 'U2 base muette ou réponse coupée ⇒ non');
  dit(/j\.length < PAGE \? j : null/.test(lire('api/_lib/plus-utilise.js')), 'U2 une page pleine (peut-être coupée) ⇒ pas su ⇒ non');
  const c = lire('api/compte.js'); const i = c.indexOf('async function routePlacesLancement'); const route = c.slice(i, c.indexOf('\n}\n', i));
  dit(/proLePlusUtilise: await proLePlusUtilise\(/.test(route) && !/nAbonnes|abonnes\b|total\b/i.test(route), 'U3 la route publique rend un oui / non, aucun nombre d’abonnés');
  const m = lire('src/abonnement/mentionPro.js').replace(/^import React.*$/m, '').replace(/export /g, '');
  const mentionDe = new Function(m.slice(m.indexOf('const mentionDe'), m.indexOf('let lecture')) + '; return mentionDe;')();
  dit(mentionDe({ proLePlusUtilise: true }) === 'utilise' && [null, undefined, {}, { proLePlusUtilise: false }, { proLePlusUtilise: 1 }, { proLePlusUtilise: 'oui' }].every((x) => mentionDe(x) === 'choix'), 'U4 seulement `true` ⇒ « Le plus utilisé » ; pas lu, faux, autre chose ⇒ « Notre choix »');
  const l = ['fr', 'en', 'es', 'it', 'de'].map((x) => lire(`src/i18n/langues/${x}/cartesOffres.js`));
  dit(l.every((s) => /"co\.mention\.choix": "[^"]+"/.test(s) && /"co\.mention\.utilise": "[^"]+"/.test(s)) && !/recommande'\)/.test(lire('src/abonnement/CartesOffres.jsx') + lire('src/abonnement/ComparatifOffres.jsx')), 'U4 les deux mentions en 5 langues ; plus aucun « Recommandé » sur une carte ni dans le comparatif');
  console.log(ko ? `\n❌ ${ko} en échec` : '\n✅ audit-plus-utilise : vert'); process.exit(ko ? 1 : 0);
})();
