#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « EN DIRECT » À DROITE DU TITRE, ET L'EXTENSION REVENUE EN LIGNE (1er janv. 2027, v25-direct)
//  Julien : « pour pouvoir voir en temps réel ce qui est fait dans l'application » ; « quand l'extension est connectée, VRM le
//  retranscrit par une notif VRM ». Exécute les VRAIES règles (src/activite/regle.js, src/etatExtension/passages.js, regle.js, le lecteur
//  de présences de src/aDistance.js). Données inventées, aucun réseau.
//    node scripts/audit-en-direct.cjs            node scripts/audit-en-direct.cjs --prouve   (chaque mutation doit rougir)
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const RACINE = path.join(__dirname, '..');
const MUTATIONS = {
  'passu-vaut-rien': ['src/activite/regle.js', "return { code: 'passu', actions };", "return { code: 'rien', actions };"],
  'vieille-action': ['src/activite/regle.js', 'a.actif === true && frais(a.maj)', 'a.actif === true'],
  'doublon': ['src/activite/regle.js', 'if (!v) { par.set(k, a); return; }', "par.set(k + par.size, a); return;"],
  'vieille-liste': ['src/activite/regle.js', 'F.presences === null || vieille', 'F.presences === null'],
  'au-dela': ['src/activite/regle.js', 'Math.min(a.total, a.fait + ', 'Math.max(0, a.fait + 1 + '],
  'robot-de-trop': ['src/activite/regle.js', '/^m_cours(_|$)/', '/^m_/'],
  'rafale-chargement': ['src/etatExtension/passages.js', '(!x && !premier)', '(!x)'],
  'micro-coupure': ['src/etatExtension/passages.js', 'age > HORS_MS', 'age > 0'],
  'liste-pas-relue': ['src/etatExtension/passages.js', ' || maintenant - luA > LU_MS', ''],
  'redit': ['src/etatExtension/passages.js', 'x && x.on === false', 'x'],
  'autre-vendeur': ['src/etatExtension/passages.js', 'v.owner === owner', 'true'],
  'hors-ligne-suppose': ['src/etatExtension/regle.js', ' || presencesVieilles(f, maintenant)', ''],
  'robot-hors-lecture': ['src/aDistance.js', 'robotM:data->robot->g->m,', ''],
  'local-deja-lu': ['src/journalNotifs.js', 'if (e.local) return e.lue === true;', ''],
};
if (process.argv.includes('--prouve')) {
  let ko = 0;
  for (const m of Object.keys(MUTATIONS)) { const r = spawnSync(process.execPath, [__filename, '--mutation', m], { encoding: 'utf8' }); const pris = r.status === 1 && /❌/.test(r.stdout); if (!pris) ko++; console.log(`  ${pris ? '✅' : '❌'} ${m}${pris ? '' : ' : pas prise\n' + r.stdout.slice(-400) + r.stderr.slice(-400)}`); }
  console.log(`\n${Object.keys(MUTATIONS).length - ko}/${Object.keys(MUTATIONS).length} mutations prises`); process.exit(ko ? 1 : 0);
}
let ok = 0, ko = 0;
const dit = (b, t, d) => { if (b) { ok++; console.log('  ✅ ' + t); } else { ko++; console.log(`  ❌ ${t}${d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); } };
const MUT = arg('--mutation');
(async () => {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-direct-'));
  try {
    for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(TMP, d), { recursive: true });
    fs.writeFileSync(path.join(TMP, 'package.json'), '{"type":"module"}');
    if (MUT) { const [f, a, b] = MUTATIONS[MUT], p = path.join(TMP, f), s = fs.readFileSync(p, 'utf8'); if (s.split(a).length !== 2) { console.log('mutation introuvable : ' + MUT); process.exit(2); } fs.writeFileSync(p, s.replace(a, () => b)); }
    const ent = path.join(TMP, 'src', '_e.js');
    fs.writeFileSync(ent, "export * as A from './activite/regle.js'; export * as P from './etatExtension/passages.js'; export * as V from './etatExtension/regle.js'; export { lirePresences, SELECT_PRESENCE, robotEnBref } from './aDistance.js'; export { estLue } from './journalNotifs.js'; export { TEXTES } from './_t.js';");
    fs.writeFileSync(path.join(TMP, 'src', '_t.js'), ['fr', 'en', 'es', 'it', 'de'].map((l) => `import ${l} from './i18n/langues/${l}/activite.js';`).join('\n') + '\nexport const TEXTES = { fr, en, es, it, de };');
    const esb = require(require.resolve('esbuild', { paths: [RACINE, fs.realpathSync(path.join(RACINE, 'node_modules'))] }));
    const out = path.join(TMP, 'e.mjs');
    await esb.build({ entryPoints: [ent], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', loader: { '.css': 'empty' } });
    const { A, P, V, lirePresences, SELECT_PRESENCE, estLue, TEXTES } = await import('file://' + out);
    const T = 1_800_000_000_000, MIN = 60000, H = 3600000, U1 = '51000003', U2 = '51000005';
    const pres = (id, age, plus = {}) => ({ id, atMs: T - age, nav: 'chrome', sys: 'mac', comptes: [], enCours: '', favoris: null, robot: null, ...plus });
    const act = (o) => ({ ext: { present: true, etat: { ici: { appareil: 'ici1' }, direct: { action: { actif: true, maj: T - 5000, enCours: true, ...o } } } } });
    const F = (o) => ({ presences: [], presencesA: T, noms: {}, ...o });

    console.log('── A. Ce qui tourne');
    let r = A.activite(F(act({ sorte: 'republier', fait: 2, total: 12, uid: U1 })), T);
    dit(r.code === 'cours' && r.actions.length === 1 && r.actions[0].sorte === 'republier' && r.actions[0].uid === U1 && r.actions[0].ici, 'A1 une republication d’ici : dite, son compte aussi', r);
    dit(JSON.stringify(A.avancement(r.actions[0])) === '{"n":3,"total":12}', 'A2 « 3/12 » : le 3e est en train de se faire', A.avancement(r.actions[0]));
    dit(A.avancement({ etat: 'cours', fait: 12, total: 12 }).n === 12 && A.avancement({ etat: 'cours', fait: 0, total: 0 }) === null, 'A3 jamais « 13/12 » ; sans total, aucun compte');
    r = A.activite(F({ ...act({ sorte: 'favoris', fait: 4, total: 10, uid: U1 }), presences: [pres('ici1', 10000, { favoris: { uid: U1, actif: true, fait: 3, total: 10, cours: 'x', maj: T - 20000 }, robot: { at: T - 1000, cle: 'm_cours', s: 'favori', n: '' } })] }), T);
    dit(r.actions.length === 1 && r.actions[0].fait === 4, 'A4 le même envoi vu par le pont, la présence et le robot : UNE ligne', r.actions);
    r = A.activite(F({ presences: [pres('loin', 20000, { favoris: { uid: U2, actif: true, fait: 1, total: 6, cours: 'x', maj: T - 9000 } }), pres('loin2', 20000, { robot: { at: T - 9000, cle: 'm_cours_n', s: 'republier', n: 'B12' } })] }), T);
    dit(r.actions.length === 2 && r.actions.every((x) => !x.ici && /Chrome/.test(x.nav)) && r.actions.some((x) => x.num === 'B12' && x.total === 0), 'A5 deux autres ordinateurs : deux lignes, chacune son navigateur ; sans compteur publié, aucun « n/total » inventé', r.actions);
    r = A.activite(F({ presences: [pres('loin', 20000, { enCours: 'cmd_dist_abcd1234' })] }), T);
    dit(r.actions.length === 1 && r.actions[0].sorte === 'autre', 'A6 une commande prise : « un geste », jamais une sorte supposée', r.actions);
    r = A.activite(F(act({ sorte: 'favoris', fait: 1, total: 5, uid: U1, verification: true })), T);
    dit(r.actions[0].etat === 'verification', 'A7 Vinted demande une vérification : dit');
    r = A.activite(F(act({ sorte: 'republier', fait: 1, total: 5, enCours: false, prochain: T + 5 * MIN })), T);
    dit(r.actions[0].etat === 'prochain' && r.actions[0].prochain === T + 5 * MIN && A.avancement(r.actions[0]).n === 1, 'A8 entre deux articles : l’heure du prochain, le compte ne saute pas');

    console.log('── B. « Pas su » n’est jamais « rien »');
    dit(A.activite(F(act({ sorte: 'republier', fait: 2, total: 12, maj: T - 4 * MIN })), T).code !== 'cours', 'B1 sans nouvelle depuis 4 min : plus « en cours »');
    dit(A.activite(F({ presences: null }), T).code === 'passu' && A.activite(F({ presences: undefined }), T).code === 'lecture', 'B2 présences illisibles : « pas su » ; pas encore lues : « lecture »');
    dit(A.activite(F({ presences: [pres('x', 9 * MIN)], presencesA: T - 6 * MIN }), T).code === 'passu', 'B3 liste pas relue depuis 6 min : « pas su »');
    dit(A.activite(F({ presences: [pres('x', 9 * MIN)] }), T).code === 'rien', 'B4 liste relue, personne n’agit : « rien »');
    dit(A.activite(F({ presences: [pres('x', 1000, { robot: { at: T, cle: 'm_repos', s: '', n: '' } })] }), T).code === 'rien', 'B5 le robot au repos n’est pas une action');
    dit(A.activite(F({ ...act({ sorte: 'republier', fait: 1, total: 2 }), toutArrete: { on: true } }), T).code === 'arret', 'B6 tout est arrêté : rien d’annoncé en cours');
    dit(A.activite(null, T).code === 'lecture', 'B7 aucun fait : lecture');

    console.log('── C. Sa place');
    dit(A.formePastille(44) === 'rond' && A.formePastille(80) === 'compte' && A.formePastille(130) === 'court' && A.formePastille(260) === 'texte', 'C1 l’anneau, « 3/12 », ou le texte : selon la place mesurée');
    const S = (f) => fs.readFileSync(path.join(TMP, 'src', f), 'utf8');
    const css = S('activite/activite.css').replace(/\/\*[\s\S]*?\*\//g, ''), vue = S('activite/Activite.jsx');
    dit(!/position:\s*(fixed|absolute|sticky)/.test(css) && !/createPortal/.test(vue), 'C2 elle est DANS la ligne de titre : ni flottante, ni posée par-dessus');
    dit(/min-width:\s*44px/.test(css) && /[^-]height:\s*44px/.test(css), 'C3 44 px au doigt');
    dit(!/#[0-9a-f]{3,8}\b|rgb\(/i.test(css), 'C4 aucune couleur en dur');
    dit(/prefers-reduced-motion/.test(css), 'C5 mouvement réduit respecté');
    dit(!/\bfetch\s*\(|setInterval\([^)]*(lire|fetch)/.test(vue + S('activite/regle.js')), 'C6 la pastille ne lit rien elle-même');
    const app = S('App.jsx');
    dit(/<Natif\.TetePage v3[^\n]{0,80}aide=\{activiteApp\(/.test(app) && /\{activiteApp\('barre'\)\}/.test(app), 'C7 posée dans la tête du téléphone et la barre de l’ordinateur');

    console.log('── D. Les présences lues une seule fois');
    dit(/robotM:data->robot->g->m/.test(SELECT_PRESENCE) && !/data->robot(,|$|&)/.test(SELECT_PRESENCE), 'D1 la phrase du robot dans la lecture commune, jamais son journal', SELECT_PRESENCE);
    const now = Date.now(), vrai = globalThis.fetch; let n = 0;
    globalThis.fetch = async () => { n++; return { ok: true, status: 200, json: async () => [{ id: 'presence_abcdabcdabcdabcd', atMs: String(now - 5000), ver: '5.0.0', appareil: { nav: 'chrome', systeme: 'mac' }, comptes: [], robotM: { cle: 'm_cours_n', v: { s: 'republier', n: 'B12' } }, robotA: now - 3000 }] }; };
    const lus = await lirePresences({ base: 'http://x', entetes: () => ({}) }); globalThis.fetch = vrai;
    dit(Array.isArray(lus) && lus[0] && lus[0].robot && lus[0].robot.s === 'republier' && lus[0].robot.n === 'B12' && n === 1, 'D2 lue jusqu’à l’écran, en une requête', lus && lus[0]);

    console.log('── E. L’extension revient en ligne');
    const O = 'vendeur-1', np = (v, p, t, o = O, lu = t) => P.noterPassages(v, { presences: p, luA: lu, owner: o }, t);
    const at = (id, ms) => ({ id, atMs: ms, nav: 'chrome', sys: 'mac' });
    let e = np(null, [at('a', T - 1000), at('b', T - 1000)], T);
    dit(e.etat && e.nouveaux.length === 0, 'E1 premier chargement, deux ordinateurs en ligne : aucune notification', e.nouveaux);
    dit(np(e.etat, [at('a', T + 20000)], T + 30000).nouveaux.length === 0, 'E2 recharger : aucune');
    dit(np(e.etat, [at('a', T + 20 * H)], T + 20 * H + 5000).nouveaux.length === 0, 'E3 jamais VU hors ligne entre-temps : rien n’est affirmé');
    let c = np(e.etat, [at('a', T)], T + 6 * MIN); c = np(c.etat, [at('a', T + 7 * MIN)], T + 7 * MIN + 1000);
    dit(c.nouveaux.length === 0, 'E4 une coupure de 6 min : aucune');
    const off = np(e.etat, [at('a', T), at('b', T + 14 * MIN)], T + 15 * MIN), on = np(off.etat, [at('a', T + 20 * MIN), at('b', T + 20 * MIN)], T + 20 * MIN + 1000);
    dit(off.nouveaux.length === 0 && on.nouveaux.length === 1 && on.nouveaux[0].nav === 'a' && on.nouveaux[0].depuis === T && /Chrome/.test(on.nouveaux[0].nom), 'E5 hors ligne 15 min puis en ligne : UNE, son navigateur, depuis quand', on.nouveaux);
    const re = np(on.etat, [at('a', T + 21 * MIN), at('b', T + 21 * MIN)], T + 21 * MIN + 1000);
    dit(re.nouveaux.length === 0 && P.nonLusPassages(re.etat) === 1, 'E6 relu ensuite : pas redit ; une seule non lue');
    dit(np(e.etat, [at('a', T)], T + 15 * MIN, O, T).etat === e.etat && np(e.etat, null, T + 15 * MIN).etat === e.etat, 'E7 liste pas relue ou illisible : rien n’est noté « hors ligne »');
    dit(np(on.etat, [at('a', T + 20 * MIN), at('neuf', T + 20 * MIN)], T + 20 * MIN + 2000).nouveaux.length === 1, 'E8 un navigateur jamais vu s’y connecte : une');
    const au = np(on.etat, [at('z', T + 21 * MIN)], T + 21 * MIN, 'vendeur-2');
    dit(au.nouveaux.length === 0 && au.etat.entrees.length === 0, 'E9 un autre compte VRM sur cet appareil : rien du précédent');
    const lu = P.marquerPassages(on.etat, [on.nouveaux[0].id]);
    dit(P.nonLusPassages(lu) === 0 && P.nonLusPassages(on.etat) === 1, 'E10 touchée : lue');
    dit(estLue({ seq: -5, local: true, lue: false }, { luJusqua: 9 }) === false && estLue({ seq: -5, local: true, lue: true }, {}) === true, 'E11 le centre la montre non lue, puis lue');
    const g = S('etatExtension/GardePassages.jsx');
    dit(/decisionNotif\(p, CAT\)/.test(g) && /dansHeuresCalmes\(p, CAT\)/.test(g) && !/fetch\(|sendPush/.test(g), 'E12 ses réglages de notification décident ; aucun envoi au téléphone');

    console.log('── F. « Hors ligne » seulement sur une liste relue');
    const ev = (o) => V.etatVoyant({ maintenant: T, attendue: '', telephone: true, ext: { present: false, appelsFinis: true }, presences: [pres('a', 9 * MIN)], appareils: [], noms: {}, ...o }, { comptes: [], maintenant: T }).niveau;
    dit(ev({ presencesA: T - 6 * MIN }) === 'passu' && ev({ presencesA: T - 20000 }) === 'eteint' && ev({}) === 'eteint', 'F1 liste vieille de 6 min : « pas su » ; relue à l’instant : hors ligne', [ev({ presencesA: T - 6 * MIN }), ev({ presencesA: T - 20000 }), ev({})]);

    console.log('── G. Les textes');
    const k = Object.keys(TEXTES.fr).sort().join();
    dit(Object.values(TEXTES).every((t) => Object.keys(t).sort().join() === k) && A.SORTES_ACT.every((s) => TEXTES.fr['act.s.' + s]), 'G1 cinq langues, chaque sorte nommée');
    dit(!Object.values(TEXTES.fr).some((t) => /\bpaires?\b/i.test(t)), 'G2 « article », jamais « paire »');
  } catch (err) { dit(false, 'l’audit a tourné', String((err && err.stack) || err).slice(0, 600)); }
  finally { fs.rmSync(TMP, { recursive: true, force: true }); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
