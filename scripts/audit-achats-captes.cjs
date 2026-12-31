#!/usr/bin/env node
// audit-achats-captes — Julien, 27 déc. au soir : « tout achat nouvellement capté porte la surbrillance jusqu'à ce que je l'aie vu » ; « dans En livraison
// je n'en vois aucune ». La cause : le temps jugé était la DATE D'ACHAT ; un achat du 20 lu le 27 était « vieux ». On EXÉCUTE src/vu/captureAchats.js avec
// src/vu/nouveaute.js, et la règle du panneau de l'extension (captes8, nouveaux8). Données inventées. `--mutation`.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'), F = { CAPT: 'src/vu/captureAchats.js', VIT: 'src/natif/ecrans/AchatsVitrine.jsx', V3: 'src/natif/ecrans/AchatsV3.jsx', BADGE: 'vinted-sync-extension/vrm-badge.js', NOUV: 'src/vu/Nouveaute.jsx' };
const lit = (k) => fs.readFileSync(process.env[k] || path.join(R, F[k]), 'utf8');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 300))); };
const J = 864e5, T0 = Date.parse('2026-12-24T15:00:00Z'), T1 = T0 + 3 * J;
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'captes-')); fs.writeFileSync(path.join(tmp, 'c.mjs'), lit('CAPT')); fs.writeFileSync(path.join(tmp, 'n.mjs'), fs.readFileSync(path.join(R, 'src/vu/nouveaute.js'), 'utf8'));
  const C = await import(pathToFileURL(path.join(tmp, 'c.mjs')).href), N = await import(pathToFileURL(path.join(tmp, 'n.mjs')).href); fs.rmSync(tmp, { recursive: true, force: true });
  const x = (id, compte, j) => ({ id, compte, date: T0 - j * J }), anciens = [x('1', 'A', 3), x('2', 'A', 10), x('3', 'A', 200)];
  const reg = N.amorcer(null, 'achats', T0), neufs = (e, l, r = reg) => [...N.nouveaux(r, 'achats', l.map((y) => ({ id: y.id, t: C.tempsCapteAchat(e, y) })))].sort().join();
  let e = C.noterCaptes(null, anciens, { maintenant: T0 });
  dit(!!e && neufs(e, anciens) === '', 'C1 la première fois, rien de ce qui existe ne s’allume', neufs(e, anciens));
  const l2 = [...anciens, x('9', 'A', 4), x('8', 'A', 300)]; const e2 = C.noterCaptes(e, l2, { maintenant: T1 });
  dit(neufs(e2, l2) === '9', 'C2 acheté AVANT le registre, capté APRÈS ⇒ nouveau (avant : jamais) ; un achat d’il y a 300 jours, non', neufs(e2, l2));
  { const r = N.marquerVus(reg, 'achats', [{ id: '9', t: C.tempsCapteAchat(e2, l2[3]) }], T1 + 5000); dit(neufs(e2, l2, r) === '' && C.noterCaptes(e2, l2, { maintenant: T1 + J }) === null, 'C3 vu ⇒ éteint, et il ne se rallume pas à la lecture suivante'); }
  dit(C.noterCaptes(e, l2, { complet: false, maintenant: T1 }) === null, 'C4 une liste pas finie de lire n’apprend rien');
  { const l = [...l2, x('50', 'B', 2), x('51', 'B', 5)], e3 = C.noterCaptes(e2, l, { maintenant: T1 }); dit(neufs(e3, l) === '9', 'C5 un compte relié aujourd’hui n’allume pas tous ses achats', neufs(e3, l));
    const l4 = [...l, x('52', 'B', 1), x('k7', 'kops', 1)], e4 = C.noterCaptes(e3, l4, { maintenant: T1 + 60e3 }); dit(neufs(e4, l4) === '52,9', 'C5 …mais son achat suivant, oui', neufs(e4, l4)); }
  dit(C.tempsCapteAchat(e2, { id: 'z', compte: 'A', date: null }) === null, 'C6 pas de date ⇒ pas su, jamais allumé');
  { const e5 = C.noterCaptes(e2, [{ id: '99', compte: 'A', date: T1 + 80 * J }], { maintenant: T1 + 81 * J }); dit(e5 && Object.keys(e5.c.A.l).join() === '99', 'C7 la mémoire reste petite : plus de 60 jours ⇒ oublié', e5 && e5.c.A.l); }
  const V = lit('VIT'), V3 = lit('V3'), NO = lit('NOUV');
  dit(/useTempsAchats\(itemsCaptes, !!\(lecture && !lecture\.enCours && lecture\.nLus > 0\)/.test(V) && /t: tempsAchats\.get\(x\.id\) \|\| null/.test(V) && /Number\(t\.tCapte\) > 0/.test(V3) && /save\(CLE_ACHATS_CAPTES, n\)/.test(NO) && /'vrm_achats_captes',/.test(fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8')), 'V1 la vitrine et la carte jugent sur l’entrée dans VRM ; la mémoire suit sur tous ses appareils');
  dit((V3.match(/titreAvecNouveau\(t,/g) || []).length >= 3 && /carteAchat = [\s\S]{0,400}titreAvecNouveau/.test(V3), 'V2 En livraison (la carte et la rangée) et les autres cases portent la même marque');
  // L'extension : captes8 et nouveaux8, exécutés.
  const B = require('./bancs/_badge-source.cjs')(path.dirname(process.env.BADGE || path.join(R, F.BADGE)), lit('BADGE')), bloc = (d, f) => { const i = B.indexOf(d); return i < 0 ? '' : B.slice(i, B.indexOf(f, i)); };
  const mk = (achatsV) => { const X = { listes: null, etat: null, apercuFav: null, achatsV, vu8: {}, lectureLue9: (g) => g.lecture.etat === 'lu', Date }; vm.createContext(X); vm.runInContext(bloc('  const lu8 = ', '\n') + ';\n' + bloc('  function captes8() {', '  function pageVue8() {') + '; globalThis.C8 = captes8; globalThis.N8 = nouveaux8;', X); return X; };
  const ax = (tx, j) => ({ tx, date: Date.now() - j * J }), lu = { etat: 'lu' };
  { const X = mk({ ok: true, groupes: [{ id: 'A', lecture: lu, achats: [ax('1', 2)] }] }), c = X.C8().achats; dit(!!c && X.N8('achats', c).size === 0, 'E1 première lecture du panneau : rien n’est nouveau', c);
    X.vu8 = { achats: { achats: { ...Object.fromEntries((c || { items: [] }).items.map((v) => [v[0], ''])), 'c:D': '' } } };
    X.achatsV = { ok: true, groupes: [{ id: 'A', lecture: lu, achats: [ax('1', 2), ax('2', 9), ax('3', 90)], kopsSeuls: [{ cle: 'k1', date: Date.now() }] }, { id: 'B', lecture: lu, achats: [ax('7', 1)] }, { id: 'D', lecture: { etat: 'pas-su' }, achats: [ax('8', 1)] }] };
    const c2 = X.C8().achats, n = c2 ? [...X.N8('achats', c2)].join() : null; dit(n === '2', 'E2 un achat capté depuis s’allume ; un vieux, un compte ou un outil jamais vu, un compte pas lu : non', n);
    if (c2) { for (const v of c2.items) X.vu8.achats.achats[v[0]] = ''; X.achatsV.groupes[0].kopsSeuls.push({ cle: 'k2', date: Date.now() }); dit([...X.N8('achats', X.C8().achats)].join() === 'k2', 'E3 un achat venu de Kops s’allume aussi'); } }
  dit(/achats: \['achats'\]/.test(B) && /li\[data-achat\], li\[data-achat-kops-seul\], \.cc11\[data-achat-cas\], \[data-achat-retirer\]/.test(B) && /\.cc11\[data-nouveau\]/.test(B), 'E4 toutes les cases du panneau : rangées, cartes, Kops');
  if (process.argv.includes('--mutation') && !ko) {
    const M = [['CAPT', 'return v > 0 ? Math.max(v, Number(date)) : Number(date);', 'return Number(date);'], ['CAPT', 'deja ? maintenant : 0', 'maintenant'], ['CAPT', 'if (!complet || !Array.isArray(items)) return null;', ''], ['CAPT', '|| maintenant - Number(x.date) > JOURS_RECENT * J) continue', ') continue'], ['CAPT', 'if (maintenant - d > JOURS_GARDE * J) delete n[id];', ''],
      ['VIT', 't: tempsAchats.get(x.id) || null', 't: x.date'], ['BADGE', "|| (cpt && !Object.prototype.hasOwnProperty.call(deja, 'c:' + cpt))", ''], ['BADGE', 'if (lectureLue9(g)) { ajout', 'if (true) { ajout'], ['BADGE', '< 45 * 864e5) items.push', '< 9e15) items.push']];
    let mal = 0; const d = fs.mkdtempSync(path.join(os.tmpdir(), 'captes-mut-'));
    for (const [k, a, b] of M) { const s = fs.readFileSync(path.join(R, F[k]), 'utf8'); if (!s.includes(a)) { mal++; console.log('  ❌ introuvable : ' + a); continue; }
      const p = path.join(d, k + path.extname(F[k])); fs.writeFileSync(p, s.split(a).join(b)); const v = cp.spawnSync(process.execPath, [__filename], { env: { ...process.env, [k]: p }, encoding: 'utf8' }), rouge = v.status !== 0; if (!rouge) mal++; console.log(`  ${rouge ? '✅ rouge' : '❌ RESTE VERT'} : ${a.slice(0, 60)}`); }
    fs.rmSync(d, { recursive: true, force: true }); ko += mal; }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ tout achat capté s’allume jusqu’à être vu'); process.exit(ko ? 1 : 0);
})();
