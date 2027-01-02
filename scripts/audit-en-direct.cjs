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
  'serie-disparait': ['src/activite/regle.js', "if (l) poser(l); }\n", "if (l && l.etat !== 'arret') poser(l); }\n"],
  'serie-en-double': ['src/activite/regle.js', "if (a.sorte === 'republier' && !a.serie) {", "if (false) {"],
  'hors-ligne-tu': ['src/activite/serie.js', "  if (horsLigne) return { ...base, etat: 'hors', motif: 'hors' };", ''],
  'hors-sans-relire': ['src/activite/regle.js', 'if (l && (!loin || (!vieille && ', 'if (l && (!loin || ('],
  'sans-geste': ['src/activite/serie.js', "geste: r === 'captcha' && captcha !== false ? 'vinted' : 'reprendre'", "geste: ''"],
  'captcha-reprendre': ['src/activite/serie.js', "r === 'captcha' && captcha !== false", 'false'],
  'captcha-sans-fin': ['src/activite/serie.js', "r === 'captcha' && captcha !== false", "r === 'captcha'"],
  'sans-heure': ['src/activite/serie.js', "if (s.m) return { ...suite, etat: 'pause', motif: s.m, prochain: du,", "if (s.m) return { ...suite, etat: 'pause', motif: s.m, prochain: 0,"],
  'favoris-coupe-tu': ['src/activite/regle.js', "robot: 'r.captcha', verification: 'r.captcha',", ''],
  'fond-k': ['vinted-sync-extension/background.js', "idArret ? 'arret' : 'stop';\n  if (k === 'fin') return null;", "'stop';\n  if (k === 'fin') return null;"],
  'fond-garde': ['vinted-sync-extension/background.js', "tour: 'compte', prudence: 'prudence' };\nconst SD_DISCRETION", "prudence: 'prudence' };\nconst SD_DISCRETION"],
  'fond-autre-vendeur': ['vinted-sync-extension/background.js', "if ((await comptesDunAutre()).has(s.uid)) return null;", ''],
  'fond-sans-confirmer': ['vinted-sync-extension/background.js', "  if (!msg || msg.confirme !== true) return { ok: false, code: 'confirmation' };\n  const a = await atelierEtat(), s", "  const a = await atelierEtat(), s"],
  'porte-levee': ['src/activite/reprise.js', "if (!v.ok) return {", 'if (false) return {'],
  'taches-double': ['src/taches/Taches.jsx', "{ cmd: 'taches', sansSerie: true }", "{ cmd: 'taches' }"],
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
    for (const d of ['src', 'api', 'vinted-sync-extension']) fs.cpSync(path.join(RACINE, d), path.join(TMP, d), { recursive: true });
    fs.writeFileSync(path.join(TMP, 'package.json'), '{"type":"module"}');
    if (MUT) { const [f, a, b] = MUTATIONS[MUT], p = path.join(TMP, f), s = fs.readFileSync(p, 'utf8'); if (s.split(a).length !== 2) { console.log('mutation introuvable : ' + MUT); process.exit(2); } fs.writeFileSync(p, s.replace(a, () => b)); }
    const ent = path.join(TMP, 'src', '_e.js');
    fs.writeFileSync(ent, "export * as A from './activite/regle.js'; export * as S from './activite/serie.js'; export * as P from './etatExtension/passages.js'; export * as V from './etatExtension/regle.js'; export { lirePresences, SELECT_PRESENCE, robotEnBref } from './aDistance.js'; export { estLue } from './journalNotifs.js'; export { TEXTES } from './_t.js';");
    fs.writeFileSync(path.join(TMP, 'src', '_t.js'), ['fr', 'en', 'es', 'it', 'de'].map((l) => `import ${l} from './i18n/langues/${l}/activite.js';`).join('\n') + '\nexport const TEXTES = { fr, en, es, it, de };');
    const esb = require(require.resolve('esbuild', { paths: [RACINE, fs.realpathSync(path.join(RACINE, 'node_modules'))] }));
    const out = path.join(TMP, 'e.mjs');
    await esb.build({ entryPoints: [ent], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent', loader: { '.css': 'empty' } });
    const { A, S: SE, P, V, lirePresences, SELECT_PRESENCE, estLue, TEXTES } = await import('file://' + out);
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

    console.log('── H. La série de republications : en cours, en attente, arrêtée, hors ligne');
    const sr = (o) => ({ v: 1, serie: 7, uid: U1, k: 'cours', n: 11, f: 2, rang: 3, m: '', du: 0, pas: 1, num: 'B12', par: '', fin: 0, cause: '', code: '', raison: '', finLe: T + 41 * MIN, demain: 0, ...o });
    const ici = (o, plus = {}, reste = {}) => F({ ext: { present: true, etat: { ici: { appareil: 'ici1' }, direct: { action: null, serie: sr(o), ...plus } } }, ...reste });
    const un = (f, t = T) => { const x = A.activite(f, t); return x.actions.length === 1 ? x.actions[0] : { n: x.actions.length, code: x.code }; };
    let h = un(ici({}));
    dit(h.etat === 'cours' && JSON.stringify(A.avancement(h)) === '{"n":3,"total":11}' && h.fin === T + 41 * MIN && h.pas === 1, 'H1 en cours : « 3/11 », la fin estimée, l’étape', h);
    dit(JSON.stringify(SE.dureeArrondie(41 * MIN)) === '{"h":0,"m":40}' && JSON.stringify(SE.dureeArrondie(79 * MIN)) === '{"h":1,"m":20}', 'H1b le temps est arrondi : 40 min, 1 h 20');
    h = un(ici({}, { action: { sorte: 'republier', actif: true, enCours: true, fait: 2, total: 11, uid: U1, maj: T - 1000 } }, { presences: [pres('ici1', 9000, { robot: { at: T - 1000, cle: 'm_cours_n', s: 'republier', n: 'B12' } })] }));
    dit(h.serie === 7, 'H2 la série et son article en main : UNE ligne', h);
    h = un(ici({ k: 'entre', rang: 0, m: 'c.pause', du: T + 9 * MIN }));
    dit(h.etat === 'pause' && h.motif === 'c.pause' && h.prochain === T + 9 * MIN && !h.geste, 'H3 en pause : pourquoi, et l’heure de la reprise, sans geste', h);
    h = un(ici({ k: 'entre', rang: 0, m: 'g.heure', du: T + 20 * MIN })); dit(h.etat === 'pause' && h.motif === 'g.heure' && h.prochain > T, 'H3b une limite de VRM : dite, avec son heure', h);
    h = un(ici({ k: 'entre', rang: 0, du: T + 5 * MIN })); dit(h.etat === 'prochain' && h.prochain === T + 5 * MIN, 'H4 entre deux articles : l’heure du prochain', h);
    h = un(ici({ k: 'arret', f: 0, rang: 0, cause: 'onglet' })); dit(h.etat === 'arret' && h.motif === 'r.onglet' && h.geste === 'reprendre' && A.avancement(h).n === 0 && A.avancement(h).total === 11, 'H5 arrêtée « 0/11 » : reste visible, la raison, le geste exact', h);
    h = un(ici({ k: 'arret', rang: 0, code: 'inconnu-9', raison: 'Une phrase.' })); dit(h.motif === 'r.refus' && h.geste === 'reprendre' && h.raison === 'Une phrase.', 'H5b un code inconnu : la phrase de l’extension et « Reprendre », rien d’inventé', h);
    h = un(ici({ k: 'arret', rang: 0, cause: 'captcha' })); dit(h.geste === 'vinted', 'H5c une vérification de Vinted : « Ouvrir Vinted », jamais « Reprendre »', h);
    h = un(ici({ k: 'arret', rang: 0, cause: 'captcha' }, { arret: false })); dit(h.geste === 'reprendre', 'H5c2 la vérification faite : « Reprendre » revient', h);
    h = un(ici({ k: 'stop', rang: 0, par: 'lui' })); dit(h.motif === 'r.lui' && h.geste === 'reprendre', 'H5d arrêtée par lui : « Reprendre »', h);
    dit(A.activite(ici({ k: 'stop', rang: 0, fin: T - 50 * H }), T).actions.length === 0, 'H5e arrêtée depuis plus de deux jours : la pastille se tait');
    const tt = A.activite({ ...ici({}), toutArrete: { on: true } }, T); dit(tt.code === 'arret' && tt.actions.length === 1 && tt.actions[0].etat === 'arret' && tt.actions[0].motif === 'r.tout', 'H6 tout arrêté pendant une série : « Arrêté », jamais « en cours »', tt);
    const loin = (age, o = {}, plus = {}) => F({ presences: [pres('loin', age, { serie: sr(o), ...plus })] });
    h = un(loin(20000)); dit(h.etat === 'cours' && !h.ici && /Chrome/.test(h.nav), 'H7 la série d’un autre ordinateur se voit d’ici (téléphone compris)', h);
    h = un(loin(12 * MIN)); dit(h.etat === 'hors' && h.motif === 'hors' && h.total === 11, 'H8 l’ordinateur s’éteint en route : « hors ligne », ça repart seul', h);
    dit(A.activite(loin(30 * H), T).actions.length === 0, 'H8b après un jour, ce n’est plus une nouvelle');
    dit(A.activite({ ...loin(12 * MIN), presencesA: T - 6 * MIN }, T).actions.length === 0, 'H8c liste pas relue : « hors ligne » n’est pas affirmé');
    h = un(F({ presences: [pres('loin', 12 * MIN, { favoris: { uid: U2, actif: true, fait: 3, total: 9, maj: T - 12 * MIN } })] })); dit(h.etat === 'hors' && h.sorte === 'favoris', 'H8d pareil pour un envoi aux favoris', h);
    h = un(F({ presences: [pres('loin', 9000, { favoris: { uid: U2, actif: false, fait: 3, total: 9, fin: 'robot', finAt: T - 5 * MIN } })] })); dit(h.etat === 'arret' && h.motif === 'r.captcha', 'H9 un envoi aux favoris coupé par une vérification : reste dit', h);
    dit(A.activite(F({ presences: [pres('loin', 9000, { favoris: { uid: U2, actif: false, fait: 3, total: 9, fin: 'arret', finAt: T - MIN } })] }), T).actions.length === 0, 'H9b celui qu’il a arrêté lui-même ne revient pas');
    dit(A.activite(F({ ext: { present: true, etat: { ici: { appareil: 'ici1' }, direct: { action: null, tout: 0 } } } }), T).code === 'rien' && SE.serieLue({ v: 2, k: 'cours' }) === null && SE.serieLue({ ...sr({}), k: 'danse' }) === null, 'H10 une extension plus ancienne, une forme inconnue : aucun état supposé');
    const e1 = A.empreinteAct(un(ici({ k: 'stop', par: 'lui' }))), e2 = A.empreinteAct(un(ici({ k: 'stop', par: 'lui', f: 3 }))); dit(e1 && e1 !== e2 && A.empreinteAct(un(ici({}))) === '', 'H11 masquée, elle revient si son état change ; en cours, rien à masquer', [e1, e2]);
    dit(/seriedirect: '5\.828\.0'/.test(app) && /sansSerie: true/.test(S('taches/Taches.jsx').split("cmd: 'taches'")[1].slice(0, 40)) && /direct\.serie\) return <span hidden/.test(S('extension/EnDirect.jsx')), 'H12 une seule voix : ni dans « Tâches », ni dans la carte d’Aujourd’hui ; la capacité porte sa version');
    { const q = S('activite/reprise.js'), m0 = q.slice(q.indexOf('export function gesteReprise'), q.indexOf('export function useReprise')).replace('export ', '');
      const g = (v, o = {}, Fx = {}) => new Function('peutAgir', 'texteRaison', m0 + '; return gesteReprise;')(() => v, () => 'raison')({ geste: 'reprendre', ici: true, uid: U1, ...o }, Fx);
      dit(g({ ok: true }).geste === 'reprendre' && g({ ok: false, geste: 'ouvrir-site' }).geste === 'vinted' && g({ ok: false, geste: 'mettre-a-jour' }).geste === 'extension' && g({ ok: true }, { ici: false }).ici === false, 'H13 la porte tient : pas la bonne page ⇒ « Ouvrir Vinted » et la raison ; un autre ordinateur ⇒ aucun bouton'); }

    console.log('── I. Ce que dit l’extension (le vrai background.js, la vraie voix du panneau)');
    { const { faireFond } = require('./_fond-vm.cjs'), vm = require('vm'), now = Date.now();
      const cx = { console, setTimeout, clearTimeout, Intl, Date, Math }; cx.globalThis = cx; cx.navigator = { language: 'fr-FR' }; vm.runInNewContext(fs.readFileSync(path.join(TMP, 'vinted-sync-extension', 'vrm-ui.js'), 'utf8'), cx);
      const f = faireFond({ src: path.join(TMP, 'vinted-sync-extension', 'background.js'), lignes: {}, store: {}, vinted: () => ({ status: 404, body: {} }) });
      const at = (o) => ({ v: 1, uid: '111', ids: ['1', '2', '3'], i: 1, etat: 'cours', lanceLe: now - 9 * MIN, espacement: { mode: 'fixe', min: 8, max: 8 }, prochain: now + 5 * MIN, paires: { 1: { etape: 'fait' } }, noms: { 2: { num: 'B12', titre: 'Titre à lui' } }, ...o });
      const CAS = { entre: at({}), cours: at({ paires: { 1: { etape: 'fait' }, 2: { etape: 'cours', preuves: { coffre: 5 } } } }), ligne: at({ i: 2, paires: { 1: { etape: 'fait' }, 2: { etape: 'planifiee', du: now + 2 * MIN } } }), session: at({ paires: { 2: { etape: 'attente', session: true, sessionToi: true, du: now + MIN } } }),
        cause: at({ paires: { 1: { etape: 'fait' }, 2: { etape: 'attente', du: now + 3 * MIN, cause: 'reseau' } } }), tour: at({ attente: { code: 'tour', jusqua: now + 5 * MIN } }), discretion: at({ attente: { code: 'discretion', quoi: 'ouverture', jusqua: now + 5 * MIN } }), plafond: at({ attente: { code: 'plafond-jour', jusqua: now + 5 * MIN } }), verif: at({ verif: { nouvelId: '9', id: '1' } }), verif24: at({ verif: { nouvelId: '9', id: '1', aToi: true } }),
        arret: at({ etat: 'arretee', paires: { 1: { etape: 'fait' }, 2: { etape: 'arret', code: 'x-1', cause: 'fiche', raison: 'Il manque la taille — suite' } } }), lui: at({ etat: 'arretee', arretPar: 'lui' }), tout: at({ etat: 'arretee', arretPar: 'tout', paires: { 2: { etape: 'planifiee', du: now + MIN } } }), fin: at({ etat: 'finie', paires: { 1: { etape: 'fait' }, 2: { etape: 'fait' }, 3: { etape: 'fait' } } }) };
      const ecarts = [];
      for (const [q, x] of Object.entries(CAS)) { const v = cx.VRM_UI.serieVoix(x), b = f.ctx.serieEnBref(x, now);
        if (v.k === 'fin' ? b !== null : !b || b.k !== v.k || b.f !== v.f || b.n !== v.n || (b.m.startsWith('g.') ? 'g.' + v.garde !== b.m : !!v.garde) || (b.m.startsWith('s.') !== v.session) || (b.du || 0) !== (v.du || 0) || !SE.serieLue(JSON.parse(JSON.stringify(b)))) ecarts.push([q, b, { k: v.k, f: v.f, du: v.du, garde: v.garde, s: v.session }]); }
      dit(!ecarts.length, `I1 ${Object.keys(CAS).length} états : la même lecture que la carte du panneau (état, compte, heure, garde)`, ecarts);
      const b = f.ctx.serieEnBref(CAS.cours, now); dit(b.rang === 2 && b.pas === 1 && b.num === 'B12' && !/Titre/.test(JSON.stringify(b)), 'I2 le rang, l’étape, le N° ; jamais le titre', b);
      dit(f.ctx.serieEnBref(CAS.arret, now).raison === 'Il manque la taille', 'I3 la raison de l’arrêt, courte');
      f.store.vrmAtelierRepub = CAS.lui; const d1 = await f.ctx.etatDirectPourApp('111'); dit(d1 && d1.serie && d1.serie.k === 'stop', 'I4 l’état rendu à l’app porte la série', d1);
      const avU = f.ctx.comptesDunAutre; f.ctx.comptesDunAutre = async () => new Set(['111']); const d2 = await f.ctx.seriePourApp(); f.ctx.comptesDunAutre = avU; dit(d2 === null, 'I5 la série d’un autre vendeur VRM de ce Chrome : tue', d2);
      const r0 = await f.ctx.serieReprendreApp({ serie: CAS.lui.lanceLe }); dit(r0.ok === false && f.store.vrmAtelierRepub.etat === 'arretee', 'I6 sans confirmation : rien ne part', r0);
      const r9 = await f.ctx.serieReprendreApp({ confirme: true, serie: 42 }); dit(r9.ok === false && f.store.vrmAtelierRepub.etat === 'arretee', 'I6b une autre série que celle affichée : rien ne part', r9);
      const r1 = await f.ctx.serieReprendreApp({ confirme: true, serie: CAS.lui.lanceLe }), a1 = f.store.vrmAtelierRepub; dit(r1.ok === true && a1.etat === 'cours' && a1.prochain > now + 15000 && a1.prochain < now + 70000 && a1.paires[1].etape === 'fait' && f.j.vinted.length === 0, 'I7 « Reprendre » : la série repart dans 20 à 60 s, ce qui est fait reste fait, rien d’envoyé tout de suite', [r1, a1]); }

    console.log('── G. Les textes');
    dit([...SE.MOTIFS.filter((m) => m !== 'enligne'), ...SE.RAISONS_ACT.map((x) => 'r.' + x), 'hors', 'horsfav', 'verif', 'verif24'].every((m) => TEXTES.fr['act.m.' + m]), 'G0 chaque motif a ses mots', [...SE.MOTIFS, ...SE.RAISONS_ACT].filter((m) => !TEXTES.fr['act.m.' + m] && !TEXTES.fr['act.m.r.' + m]));
    const k = Object.keys(TEXTES.fr).sort().join();
    dit(Object.values(TEXTES).every((t) => Object.keys(t).sort().join() === k) && A.SORTES_ACT.every((s) => TEXTES.fr['act.s.' + s]), 'G1 cinq langues, chaque sorte nommée');
    dit(!Object.values(TEXTES.fr).some((t) => /\bpaires?\b/i.test(t)), 'G2 « article », jamais « paire »');
  } catch (err) { dit(false, 'l’audit a tourné', String((err && err.stack) || err).slice(0, 600)); }
  finally { fs.rmSync(TMP, { recursive: true, force: true }); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
