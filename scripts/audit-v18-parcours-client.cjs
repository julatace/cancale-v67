#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-v18-parcours-client — ADMINISTRATION → « PARCOURS CLIENT » (28 déc. 2026)   ·   node scripts/audit-v18-parcours-client.cjs [--mutation]
//  Julien : « le parcours d'un nouveau client, je veux le voir en onglet, dans l'administration, sur mon compte administrateur ».
//  K1 la section est dans ONGLETS_ADMIN, son panneau n'est monté QUE dans le corps `proprio === true` (la porte lue de la base,
//     useProprietaireLu), et chargé à la demande (lazySur, jamais importé d'office) ;
//  K2 chaque étape a son nom dans les 5 langues ; une étape « defaut » a sa phrase (pcl.d.<id>) dans les 5 langues ; mêmes {variables} ;
//  K3 SÛRETÉ : les fichiers de l'onglet n'appellent ni fetch, ni la base, ni save/load ; le cadre passe par /apercu-nouveau (bac à sable) ;
//  K4 chaque étape « app » se joue dans Scenes.jsx (commeAnimation), chaque étape « scene » a SA scène, chaque « etape » est une page
//     que le bac à sable connaît (ETAPES_BAC).
//  Le rendu (un vendeur ordinaire n'a ni la section ni son contenu, la route rendue) : scripts/bancs/v18-parcours-client.cjs (partie A).
//  `--mutation` : chaque règle réaffaiblie doit rougir.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const L5 = ['fr', 'en', 'es', 'it', 'de'];

function juger(lire) {
  const ko = [];
  const dit = (c, m) => { if (!c) ko.push(m); };
  const adm = lire('src/admin/EcranAdministration.jsx');
  const ecran = lire('src/admin/parcoursClient/EcranParcoursClient.jsx');
  const et = lire('src/admin/parcoursClient/etapes.js');
  const scenes = lire('src/admin/animations/Scenes.jsx');
  const bac = lire('src/modeExemple.js');
  // K1
  const onglets = (/ONGLETS_ADMIN = Object\.freeze\(\[([^\]]*)\]/.exec(adm) || [])[1] || '';
  dit(/'parcours-client'/.test(onglets), 'K1 « parcours-client » est une section de l’Administration');
  dit(/const EcranParcoursClient = lazySur\(\(\) => import\('\.\/parcoursClient\/EcranParcoursClient\.jsx'\)\)/.test(adm) && !/^import[^\n]*EcranParcoursClient/m.test(adm), 'K1 chargé à la demande (lazySur), jamais importé d’office');
  const corps = (/\{proprio === true \? \(([\s\S]*?)\) : null\}/.exec(adm) || [])[1] || '';
  const panneau = (/const panneau = \(([\s\S]*?)\n  \);/.exec(adm) || [])[1] || '';
  dit(/onglet === 'parcours-client' \? <EcranParcoursClient\/>/.test(panneau), 'K1 le panneau monte l’écran de la section');
  dit((adm.match(/<EcranParcoursClient/g) || []).length === 1, 'K1 monté à un seul endroit');
  dit(/montrerPanneau \? panneau : null/.test(corps), 'K1 le panneau n’est rendu que dans le corps du propriétaire (proprio === true)');
  const usages = (adm.replace(/\/\/[^\n]*/g, '').match(/(?<![-\w])panneau(?![-\w=])(?! = \()/g) || []).length;
  dit(usages === 1, 'K1 le panneau n’est rendu nulle part ailleurs (' + usages + ' usage(s))');
  dit(/const proprio = useProprietaireLu\(\)/.test(adm), 'K1 la porte est la réponse lue de la base (useProprietaireLu)');
  // K2
  const ids = [...et.matchAll(/^\s+\{ id: '([a-z0-9-]+)',[^\n]*etat: '([a-z]+)'/gm)].map((m) => ({ id: m[1], etat: m[2], ligne: m[0] }));
  dit(ids.length >= 12, 'K2 les étapes sont listées (' + ids.length + ')');
  const cles = ['adm.s.parcours-client', 'adm.s.parcours-client.sous', 'pcl.intro', 'pcl.bilan.ok', 'pcl.bilan.defauts', 'pcl.ok', 'pcl.d.aReprendre', ...ids.map((e) => 'pcl.n.' + e.id), ...ids.filter((e) => e.etat !== 'ok').map((e) => 'pcl.d.' + e.id)];
  const vars = (s) => (String(s || '').match(/\{[a-z]+\}/g) || []).sort().join();
  const textes = {};
  for (const l of L5) {
    const t = lire(`src/i18n/langues/${l}/parcoursClient.js`);
    const lang = lire(`src/i18n/langues/${l}.js`);
    dit(/import ecran_parcours_client from '\.\/[a-z]{2}\/parcoursClient\.js'/.test(lang) && /\.\.\.ecran_parcours_client,/.test(lang), `K2 ${l} : le fichier est branché`);
    textes[l] = {};
    for (const m of t.matchAll(/^\s+"([^"]+)": "((?:[^"\\]|\\.)*)",$/gm)) textes[l][m[1]] = m[2];
    // Un pluriel { one, other } (règle D12 d'audit-traduction) : les DEUX formes écrites, chacune avec les variables du français.
    for (const m of t.matchAll(/^\s+"([^"]+)": \{ "one": "((?:[^"\\]|\\.)*)", "other": "((?:[^"\\]|\\.)*)" \},$/gm)) textes[l][m[1]] = m[2].trim() && m[3].trim() && vars(m[2]) === vars(m[3]) ? m[2] + ' | ' + m[3] : '';
    for (const k of cles) dit(typeof textes[l][k] === 'string' && textes[l][k].trim().length > 1, `K2 ${l} : « ${k} » écrit`);
  }
  for (const k of cles) for (const l of L5.slice(1)) dit(vars(textes.fr[k]) === vars(textes[l][k]), `K2 ${l} : « ${k} » garde les variables du français`);
  dit(ids.every((e) => e.etat === 'ok' || e.etat === 'defaut'), 'K2 un état est « ok » ou « defaut »');
  // K3
  for (const [f, s] of [['EcranParcoursClient.jsx', ecran], ['etapes.js', et]]) {
    const sans = s.replace(/\/\/[^\n]*/g, '');
    dit(!/\bfetch\(|\/rest\/v1|\bsave\(|\bload\(|sendMessage|localStorage\.setItem|supabase/.test(sans), `K3 ${f} : ni réseau, ni base, ni écriture`);
  }
  dit(/'\/apercu-nouveau\?' \+ q\.toString\(\)/.test(et) && /import \{ Lecteur \} from '\.\.\/animations\/EcranAnimations\.jsx'/.test(ecran), 'K3 l’étape s’ouvre dans le lecteur du bac à sable (/apercu-nouveau)');
  // K4
  dit(/const a = animationDe\(id\) \|\| commeAnimation\(id\);/.test(scenes), 'K4 les étapes « app » se jouent dans Scenes.jsx');
  const bacs = ((/ETAPES_BAC = \[([^\]]*)\]/.exec(bac) || [])[1] || '').match(/'([a-z]+)'/g) || [];
  for (const e of ids) {
    if (/sorte: 'etape'/.test(e.ligne)) { const p = (/etape: '([a-z]+)'/.exec(e.ligne) || [])[1]; dit(bacs.includes(`'${p}'`), `K4 ${e.id} : la page « ${p} » est connue du bac à sable`); }
    if (/sorte: 'scene'/.test(e.ligne)) { const a = (/anim: '([a-z0-9-]+)'/.exec(e.ligne) || [])[1]; dit(new RegExp(`^\\s+'?${a}'?: \\(`, 'm').test(scenes), `K4 ${e.id} : la scène « ${a} » existe`); }
    if (/sorte: 'app'/.test(e.ligne)) dit(/voir: '[^']+'/.test(e.ligne) && /(evt|onglet): '[^']+'/.test(e.ligne), `K4 ${e.id} : l’écran attendu et le geste qui l’ouvre`);
  }
  return ko;
}

const lireVrai = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const ko = juger(lireVrai);
for (const m of ko) console.log('❌ ' + m);
if (process.argv.includes('--mutation')) {
  const MUT = [
    ['la section montée hors de la porte', 'src/admin/EcranAdministration.jsx', (s) => s.replace("{proprio === false ? <Vide", "{panneau}{proprio === false ? <Vide")],
    ['importé d’office', 'src/admin/EcranAdministration.jsx', (s) => s.replace('const EcranParcoursClient = lazySur(() => import(\'./parcoursClient/EcranParcoursClient.jsx\'));', "import EcranParcoursClient from './parcoursClient/EcranParcoursClient.jsx';")],
    ['la section retirée de la liste', 'src/admin/EcranAdministration.jsx', (s) => s.replace("'animations', 'parcours-client',", "'animations',")],
    ['un nom manquant en allemand', 'src/i18n/langues/de/parcoursClient.js', (s) => s.replace(/^\s+"pcl\.n\.vitrine": [^\n]*\n/m, '')],
    ['une variable perdue en italien', 'src/i18n/langues/it/parcoursClient.js', (s) => s.replace('{date}', 'oggi')],
    ['une étape en défaut sans sa phrase', 'src/admin/parcoursClient/etapes.js', (s) => s.replace("{ id: 'vitrine', sorte: 'etape', etape: 'vitrine', etat: 'ok' }", "{ id: 'vitrine', sorte: 'etape', etape: 'vitrine', etat: 'defaut' }")],
    ['l’onglet lit le réseau', 'src/admin/parcoursClient/EcranParcoursClient.jsx', (s) => s.replace('useLangue();', "useLangue(); React.useEffect(() => { fetch('/api/compte'); }, []);")],
    ['une page inconnue du bac à sable', 'src/admin/parcoursClient/etapes.js', (s) => s.replace("etape: 'comptes'", "etape: 'compteZ'")],
    ['les étapes « app » ne se jouent plus', 'src/admin/animations/Scenes.jsx', (s) => s.replace('animationDe(id) || commeAnimation(id)', 'animationDe(id)')],
  ];
  let rate = 0;
  for (const [nom, f, mut] of MUT) {
    const k = juger((x) => (x === f ? mut(lireVrai(x)) : lireVrai(x)));
    if (!k.length) { rate++; console.log('❌ mutation « ' + nom + ' » : l’audit reste vert'); } else console.log('✅ mutation « ' + nom + ' » : rouge (' + k[0] + ')');
  }
  if (rate) { console.log('❌ audit-v18-parcours-client : ' + rate + ' mutation(s) non vue(s)'); process.exit(1); }
}
console.log(ko.length ? `❌ audit-v18-parcours-client : ${ko.length} rouge(s)` : '✅ audit-v18-parcours-client : vert');
process.exit(ko.length ? 1 : 0);
