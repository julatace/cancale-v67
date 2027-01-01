// ════════════════════════════════════════════════════════════════════════════
//  audit-manque-nomme (17 déc., finitions — Julien : « fais pas le inférieur ou égal »)
//
//  Un total PARTIEL d'Aujourd'hui et d'Argent montre la somme CONNUE, sans signe ni « au moins » devant, et NOMME ce qui
//  manque dessous (CLAUDE.md §5 : « le manque NOMMÉ ») :
//    M1 · le vendu (`valeurChiffre('vendu')`) rend CE QUI MANQUE : comptes pas lus (`pasLus`), ventes au montant pas lu de la
//         période (`sansMontant`), lecture en cours (`attente`) — sans changer la valeur ni `partiel` ;
//    M2 · `statsPeriodes` les garde sur un vendu partiel (`vendu.manque`), rien sur un vendu complet ;
//    M3 · le héros d'Aujourd'hui (v4) : libellé « Vendu cette semaine » toujours (plus « · pas tout lu »), le manque nommé
//         dans sa ligne du dessous (`texteManque`) ;
//    M4 · `texteManque` (exécuté) : « +3 sans montant · 1 compte pas lu », « 1 compte pas lu · 1 site pas lu », « lecture en cours » ;
//    M5 · Argent v4, rangée Bénéfice avec prix manquants : la somme sans « au moins » (le manque est sur la ligne d'en dessous) ;
//    M6 · Achats d'Aujourd'hui : « 2 sans prix › » sans « au moins · », le donut sans « au moins » au centre.
//  `--mutation` : chaque règle réaffaiblie ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = process.env.BANC_RACINE || path.join(__dirname, '..');
let ko = 0;
const dit = (c, l) => { console.log(`${c ? '✅' : '❌'} ${l}`); if (!c) ko++; };
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

async function juger(src) {
  // Un arbre temporaire : les fichiers jugés (éventuellement mutés), le reste lu depuis la racine.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'manque-'));
  const copier = (f, txt) => { const d = path.join(tmp, f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, txt); };
  for (const f of ['src/design/carteChiffres.js', 'src/aujourdhui/modele.js']) copier(f, src[f]);
  // Les modules que ces deux fichiers importent : recopiés tels quels.
  const deps = new Set();
  const suivre = (f, txt) => { for (const m of txt.matchAll(/from\s+'(\.[^']+)'/g)) { const p = path.normalize(path.join(path.dirname(f), m[1])); if (!deps.has(p) && !src[p]) { deps.add(p); const t = fs.readFileSync(path.join(R, p), 'utf8'); copier(p, t); suivre(p, t); } } };
  for (const f of ['src/design/carteChiffres.js', 'src/aujourdhui/modele.js']) suivre(f, src[f]);
  const C = await import(pathToFileURL(path.join(tmp, 'src/design/carteChiffres.js')).href);
  const M = await import(pathToFileURL(path.join(tmp, 'src/aujourdhui/modele.js')).href);

  // ── M1 ── une semaine : 2 ventes lues (100 €), un compte pas lu, 3 ventes au montant pas lu dans la période, 1 hors période.
  const T = new Date(2026, 11, 17, 15).getTime(), J = 86400000;
  const debut = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 6); return d; };
  const regles = { bilanLignes: (l, de, a) => { const x = l.filter((v) => v.ts >= de && (a == null || v.ts <= a)); return { n: x.length, eur: x.reduce((t, v) => t + v.eur, 0) }; },
    debutPeriode: (t) => debut(t), decalerPeriode: (d, p, k) => new Date(d.getTime() + k * 7 * J) };
  const lignes = [{ ts: T - J, eur: 60, plateforme: 'Vinted', compte: 'atelier' }, { ts: T - 2 * J, eur: 40, plateforme: 'Vinted', compte: 'atelier' }];
  const nc = [1, 2, 3].map((k) => ({ ts: T - k * J, plateforme: 'Vinted', compte: 'atelier' })).concat([{ ts: T - 40 * J, plateforme: 'Vinted' }]);
  const sources = { vendu: { lignes, manque: ['second_compte'], nonComptees: nc, enAttente: false } };
  const V = C.valeurChiffre('vendu', { p: 'semaine' }, sources, { site: 'toutes' }, regles, T);
  dit(V.valeur === 100 && V.partiel === true, 'M1 la valeur et « partiel » ne changent pas (100 €, partiel)');
  dit(Array.isArray(V.pasLus) && V.pasLus.join() === 'second_compte' && V.sansMontant === 3 && V.attente === false, `M1 le manque est rendu : pasLus ${JSON.stringify(V.pasLus)}, sansMontant ${V.sansMontant}`);

  // ── M2 ──
  const valeur = (id, p) => (id === 'vendu' ? V : id === 'ventes' ? { valeur: 2, partiel: true, manque: [] } : { valeur: null, raison: 'pasSu' });
  const S = M.statsPeriodes({ valeur, periodes: ['semaine'] });
  const m = S.semaine.vendu.manque;
  dit(!!m && m.sansMontant === 3 && m.pasLus.join() === 'second_compte', `M2 statsPeriodes garde le manque d'un vendu partiel : ${JSON.stringify(m)}`);
  const S2 = M.statsPeriodes({ valeur: (id) => (id === 'vendu' ? { valeur: 80, partiel: false, manque: [] } : { valeur: 2, partiel: false }), periodes: ['semaine'] });
  dit(S2.semaine.vendu.manque === undefined, 'M2 rien sur un vendu complet');
}

(async () => {
  const MUT = process.argv.includes('--mutation');
  const base = { 'src/design/carteChiffres.js': lire('src/design/carteChiffres.js'), 'src/aujourdhui/modele.js': lire('src/aujourdhui/modele.js') };
  const A = lire('src/natif/ecrans/Aujourdhui.jsx'), AM = lire('src/natif/ecrans/ArgentMois.jsx'), AJ = lire('src/natif/ecrans/AchatsJournee.jsx');

  const statiques = (A, AM, AJ) => {
    const a = sansCommentaires(A), am = sansCommentaires(AM), aj = sansCommentaires(AJ);
    const heros = (a.match(/<GrandChiffre libelle=\{[^}]*\}[\s\S]{0,2500}?\/>(?=[ \t]*\n)/) || [''])[0];   // (17 déc., train #2226) la fin du héros, pas celle de la pastille posée dans son coin (`coin={<PastilleMontants …/>}`)
    dit(/<GrandChiffre libelle=\{tr\('v4\.vendu\.semaine'\)\}/.test(a) && !/semaineMoins/.test(a), 'M3 le héros dit toujours « Vendu cette semaine » (plus « · pas tout lu »)');
    dit(/manqueV\s*=\s*V && V\.partiel \? texteManque\(V\.manque\)/.test(a) && /sous=\{(?:ferme \? inclus : )?\[[^\]]*manqueV\]/.test(heros) && (!/sous=\{ferme/.test(heros) || (/const ferme = calculs === false;/.test(a) && /valeur=\{ferme \? <ChiffreFerme/.test(heros))), 'M3 le manque est nommé dans la ligne du dessous du héros');
    dit(!/journee\.moins|auMoinsCourt|≥/.test(heros), 'M3 aucun « au moins » ni « ≥ » dans le héros');
    const benef = (am.match(/if \(nPrixV4 && B\) \{[\s\S]{0,600}?const principal = [^;]+;/) || [''])[0];
    dit(!!benef && !/journee\.moins|auMoins/.test(benef.split('const principal')[1] || 'x'), 'M5 Argent : Bénéfice avec prix manquants = la somme connue, sans « au moins »');
    const dep = (aj.match(/const sousDep = [^;]+;/) || [''])[0];
    dit(!!dep && !/aj\.auMoins/.test(dep) && /aj\.sansPrix/.test(dep), 'M6 Achats : « N sans prix › » sans « au moins · »');
    dit(!/aj\.auMoins/.test(aj), 'M6 Achats : plus aucun « au moins » (case, donut)');
    return a;
  };

  if (!MUT) {
    await juger(base);
    const a = statiques(A, AM, AJ);
    // ── M4 ── texteManque exécuté (le corps de la fonction, `tr` d'essai)
    const corps = (a.match(/export function texteManque\(m\) \{[\s\S]*?\n\}/) || [''])[0];
    let f = null; try { if (corps) f = new Function('tr', corps.replace('export ', '') + '; return texteManque;'); } catch (_) { /* rouge dessous */ }
    const FR = { 'v4.manque.sansMontant': (p) => `+${p.n} sans montant`, 'v4.manque.sitesPasLus': (p) => `${p.n} ${p.n > 1 ? 'sites pas lus' : 'site pas lu'}`, 'v4.manque.pasLus': (p) => `${p.n} ${p.n > 1 ? 'comptes pas lus' : 'compte pas lu'}`, 'v4.manque.lecture': () => 'lecture en cours', 'v4ns.partiel': () => 'une partie pas encore lue' };
    const tm = f ? f((k, p) => (FR[k] ? FR[k](p || {}) : k)) : null;
    const essai = (m, att) => { const r = tm ? tm(m) : null; dit(r === att, `M4 texteManque(${JSON.stringify(m)}) = « ${r} »`); };
    essai({ pasLus: ['second_compte'], sansMontant: 3, attente: false }, '+3 sans montant · 1 compte pas lu');
    essai({ pasLus: ['un_pseudo_tres_long_qui_ne_tient_pas', 'Leboncoin'], sansMontant: 0, attente: false }, '1 compte pas lu · 1 site pas lu');
    essai({ pasLus: ['a', 'b'], sansMontant: 0, attente: false }, '2 comptes pas lus');
    essai({ pasLus: ['lecture en cours'], sansMontant: 0, attente: false }, 'lecture en cours');
    essai({ pasLus: [], sansMontant: 0, attente: true }, 'lecture en cours');
    essai(null, 'une partie pas encore lue');
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = lire(`src/i18n/langues/${l}/ongletsV3.js`); dit(['v4.manque.sansMontant', 'v4.manque.sitesPasLus', 'v4.manque.pasLus', 'v4.manque.lecture'].every((k) => t.includes(`"${k}"`)), `M4 les 4 textes du manque existent en ${l}`); }
  } else {
    // Mutations : chacune doit faire rougir au moins un contrôle.
    const mutants = [
      ['carteChiffres sans le manque', () => juger({ ...base, 'src/design/carteChiffres.js': base['src/design/carteChiffres.js'].replace(/, \.\.\.dit \}\);/, ' });').replace(/raison: '', \.\.\.dit \};/, "raison: '' };") })],
      ['statsPeriodes oublie le manque', () => juger({ ...base, 'src/aujourdhui/modele.js': base['src/aujourdhui/modele.js'].replace(/if \(vendu\.partiel\) vendu\.manque = /, 'if (false) vendu.manque = ') })],
      ['héros « pas tout lu »', () => statiques(A.replace("<GrandChiffre libelle={tr('v4.vendu.semaine')}", "<GrandChiffre libelle={V && V.partiel ? tr('v4.vendu.semaineMoins') : tr('v4.vendu.semaine')}"), AM, AJ)],
      ['Argent « au moins »', () => statiques(A, AM.replace(/const principal = B\.pasSu \|\| bV == null \? null : B\.v;/, "const principal = B.pasSu || bV == null ? null : (B.auMoins ? tr('journee.moins') + ' ' : '') + B.v;"), AJ)],
      ['Achats « au moins · »', () => statiques(A, AM, AJ.replace("const sousDep = sp > 0 ? tr('aj.sansPrix'", "const sousDep = sp > 0 ? (D ? tr('aj.auMoins') + ' · ' : '') + tr('aj.sansPrix'"))],
    ];
    let tues = 0;
    for (const [nom, f] of mutants) { const avant = ko; await f(); const tue = ko > avant; ko = avant; console.log(`${tue ? '✅' : '❌'} mutation « ${nom} » ${tue ? 'tuée' : 'SURVIT'}`); if (tue) tues++; }
    if (tues !== mutants.length) ko = 1; else ko = 0;
    console.log(`\n${ko ? '❌' : '✅'} audit-manque-nomme --mutation : ${tues}/${mutants.length} mutations tuées`);
    process.exit(ko ? 1 : 0);
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-manque-nomme : ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
