// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE FRANÇAIS DES ÉCRANS À LA DEMANDE ARRIVE AVEC EUX, JAMAIS APRÈS
//         node scripts/audit-francais-differe.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// (17 nov., lot vitesse-poids — docs/passation/2026-11-17-vitesse-poids.md)
// Au build, vite.config.js (`francaisDiffere`) coupe le dictionnaire français en deux :
// la part du démarrage (dans le morceau App) et fr-reste (importé en premier par chaque
// module à la demande qui peut en lire une clé). Une clé mal rangée s'afficherait BRUTE
// (« stats.titre ») : cet audit EXÉCUTE la vraie analyse (scripts/_francais-differe.cjs)
// sur le vrai dépôt, plus des clés témoins posées en mémoire :
//   1. le graphe se lit (démarrage ≥ 800 modules, ≥ 40 entrées à la demande) ;
//   2. chaque clé est rangée une fois (démarrage + reste = fr.js, rien perdu) ;
//   3. une clé lue au démarrage par un PRÉFIXE (`'zzpre.' + x`), un SUFFIXE
//      (`x + '.zzsuffixe'`), un littéral, un fichier de api/, ou par un module que
//      main.jsx ouvre avant l'app, reste au démarrage ;
//   4. une clé lue seulement par un écran à la demande (Stats) part dans le reste, et
//      cet écran importe le reste ; Stats, Compta, eBay, Réglages et Republier aussi ;
//   5. le poids : la part du démarrage ≤ 86 Ko compressés et le reste ≥ 60 Ko
//      — un écran entier réimporté en statique dans App la ferait déborder ;
//      ⚠️ (21 déc., dico-demarrage) LA MESURE EST CELLE DU BUILD. Jusqu'ici l'audit analysait Comptabilite.jsx D'UN SEUL
//      TENANT (85,9 Ko mesurés sur main a2e08b77eb) alors que, depuis le 27 nov., le build l'analyse LIVRÉ, ses 31 sections
//      découpées (scripts/_sections-differees.cjs) et leur français parti avec elles : la part réellement posée dans le
//      morceau App pesait 58,4 Ko. L'audit mesurait une fiction (§6.3 de CLAUDE.md). Il appelle désormais LA fonction du
//      build (`analyserCommeLeBuild`, la même que vite.config.js `buildStart`) ; la limite ne bouge pas (86 Ko) ;
//      (7) vite.config.js appelle cette fonction et pose sa `a.base` dans le morceau App (aucune autre analyse possible) ;
//      les mutations : la découpe des sections retirée, ou un écran réimporté en statique, rougissent le poids.
//      Récit : docs/passation/2026-12-21-dico-demarrage.md ;
//   6. le branchement : vite.config.js pose le greffon, App.jsx importe bien
//      `./i18n/langues/fr.js` (sinon le greffon ne remplacerait rien, en silence),
//      fr-reste.js est vide dans le dépôt et appelle `ajouterSourceDifferee`.
//   7. (30 déc., v18-allege) la part de Comptabilite : le français que SEUL le Comptabilite livré (et ce qu'il est seul à ouvrir)
//      peut lire quitte le morceau App (E-mails, Stock, Argent ne le téléchargent plus) et part EN TÊTE du morceau de
//      Comptabilite ; une clé qu'un module chargeable sans lui lit reste au démarrage ; le filet (fr-reste) la porte aussi.
// `--prouve` : chaque mutation (en mémoire) réaffaiblit la règle ; l'audit doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib'), Module = require('module');
const R = path.join(__dirname, '..');
const SRC_ANALYSE = fs.readFileSync(path.join(__dirname, '_francais-differe.cjs'), 'utf8');
const P = (r) => path.join(R, r);
const lireR = (r) => fs.readFileSync(P(r), 'utf8');
const gz = (o) => zlib.gzipSync(JSON.stringify(o), { level: 9 }).length;

function charger(src) {
  const m = new Module(path.join(__dirname, '_francais-differe.cjs'), module);
  m.filename = path.join(__dirname, '_francais-differe.cjs');
  m.paths = Module._nodeModulePaths(__dirname);
  m._compile(src, m.filename);
  return m.exports;
}

// Les témoins : des clés et des lectures posées en mémoire, jamais dans le dépôt.
const TEMOINS = {
  'zzpre.a': 'x', 'zz.b.zzsuffixe': 'x', 'zzpaire.k.zzfin': 'x', 'zzgab.k.zzfin2': 'x', 'zzautre.k.zzfin': 'x', 'zzlit.c': 'x', 'zzapi.d': 'x', 'zzmain.e': 'x', 'zzlazy.f': 'x', 'zzmort.g': 'x', 'zzdico.h': 'x', 'zzext.i': 'x',
  'zzcompta.jzz': 'x', 'zzcompta.lzz': 'x',
};
function textesTemoins() {
  const ajout = (r, l) => [P(r), lireR(r) + '\n' + l + '\n'];
  return Object.fromEntries([
    ajout('src/App.jsx', "const __zz1 = (x) => [tr('zzpre.' + x), tr(x + '.zzsuffixe'), tr('zzlit.c'), tr('zzpaire.' + x + '.zzfin'), tr(`zzgab.${x}.zzfin2`)];"),
    ajout('src/tarifs/Tarifs.jsx', "export const __zz2 = (tr) => tr('zzmain.e');"),
    ajout('src/ecrans/Stats.jsx', "export const __zz3 = (tr) => tr('zzlazy.f') + tr('zzcompta.lzz');"),
    // (30 déc.) la part de Comptabilite : une clé que SEUL Comptabilite lit part avec lui ; lue aussi par un écran qu'on ouvre sans lui, elle reste
    ajout('src/ecrans/Comptabilite.jsx', "export const __zz4 = (tr) => tr('zzcompta.jzz') + tr('zzcompta.lzz');"),
  ]);
}

async function juger(src, dire, opts = {}) {
  const F = charger(src);
  const fr = { ...(await F.dictionnaire(R)), ...TEMOINS };
  const textes = { ...textesTemoins(), ...(opts.textes || {}) };
  // le témoin « serveur » : une clé qu'un fichier de api/ nomme (fichier en mémoire seulement)
  textes[P('api/_lib/__zz-temoin-audit.js')] = "export const T = 'zzapi.d';\n";
  // (28 déc.) le témoin « extension » : un dictionnaire de l'app recopié dans le paquet (il définit), puis un module qui LIT une clé
  textes[P('vinted-sync-extension/__zz-temoin-audit.js')] = "  // src/i18n/langues/fr/zz.js\n  var zz_default = { \"zzdico.h\": \"x\" };\n\n  // src/zzlecteur.js\n  dit(\"zzext.i\", \"x\");\n";
  // (21 déc.) l'analyse DU BUILD (Comptabilite livré, sections découpées) — `opts.sections` : la découpe (mutation : aucune)
  const { a, rs } = F.analyserCommeLeBuild(R, fr, { textes, sections: opts.sections });
  if (dire) console.log(`  ·  Comptabilite livré : ${rs ? rs.faites.length + ' sections découpées' : 'AUCUNE section découpée'}`);
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
  const B = a.base, Re = a.reste;
  dit(a.demarrage.size >= 800 && a.entrees.size >= 40, `le graphe se lit (${a.demarrage.size} modules au démarrage, ${a.entrees.size} entrées à la demande)`);
  const C = a.baseCompta || {};
  const nB = Object.keys(B).length, nC = Object.keys(C).length, nR = Object.keys(Re).length, nF = Object.keys(fr).length;
  const deux = Object.keys(B).filter((k) => k in Re || k in C).concat(Object.keys(C).filter((k) => k in Re));
  dit(nB + nC + nR === nF && !deux.length, `chaque clé est rangée une fois (${nB} au démarrage + ${nC} avec Comptabilite + ${nR} dans le reste = ${nF})`, deux.slice(0, 3).join(', '));
  // (30 déc., v18-allege) la part de Comptabilite : seul Comptabilite (et ce qu'il est seul à ouvrir) la lit
  dit('zzcompta.jzz' in C && 'zzcompta.lzz' in B, 'une clé que SEUL Comptabilite lit part avec lui ; lue aussi par un écran ouvert sans lui (Stats), elle reste au démarrage',
    `zzcompta.jzz ${'zzcompta.jzz' in C ? 'avec Comptabilite' : 'zzcompta.jzz' in B ? 'au démarrage' : 'ailleurs'}, zzcompta.lzz ${'zzcompta.lzz' in B ? 'au démarrage' : 'pas au démarrage'}`);
  dit(nC >= 200, `la part de Comptabilite n'est pas vide (${nC} clés, ${(gz(C) / 1024).toFixed(1)} Ko compressés)`);
  for (const [k, comment] of [['zzpre.a', 'par un préfixe'], ['zz.b.zzsuffixe', 'par un suffixe'], ['zzlit.c', 'par un littéral'], ['zzapi.d', 'par un fichier de api/'], ['zzmain.e', 'par un module que main.jsx ouvre avant l’app']]) {
    dit(k in B, `une clé lue au démarrage ${comment} reste au démarrage`, k in B ? '' : `${k} est parti dans le reste`);
  }
  // (1er déc.) Un début ET une fin connus : la paire seule (pas toute clé qui finit pareil).
  dit('zzpaire.k.zzfin' in B && 'zzgab.k.zzfin2' in B, 'une clé lue par un début ET une fin (`a.` + x + `.fin`, gabarit) reste au démarrage');
  dit('zzautre.k.zzfin' in Re, 'une clé qui n’a que la même FIN qu’une paire part dans le reste');
  dit('zzlazy.f' in Re, 'une clé lue seulement par un écran à la demande part dans le reste');
  dit('zzmort.g' in Re, 'une clé que personne ne lit part dans le reste');
  dit('zzext.i' in B && 'zzdico.h' in Re, 'l’extension : une clé qu’elle LIT reste au démarrage ; un dictionnaire de l’app recopié dans son paquet ne retient rien (28 déc.)');
  const inj = (r) => a.injecter.has(P(r));
  const ecrans = ['src/ecrans/Stats.jsx', 'src/ecrans/Compta.jsx', 'src/ecrans/Ebay.jsx', 'src/ecrans/Reglages.jsx', 'src/ecrans/Republier.jsx'];
  const sans = ecrans.filter((r) => !inj(r));
  dit(!sans.length, `chaque écran à la demande qui lit le reste l’importe (${ecrans.map((r) => path.basename(r, '.jsx')).join(', ')})`, sans.join(', '));
  const gB = gz(B), gR = gz(Re);
  // (20 nov., intégration 5.410) 75 → 78 Ko : les clés des deux trains du 20 nov. (panneau, minimaliste, argent-natif) réunies ; rien n'est chargé deux fois.
  // (22 nov., dernière passe) 78 → 79 Ko : les phrases « pas su » de la chasse aux bugs (colis, journal, relevé, à dater), 5 langues.
  // (1er déc., intégration) Mesuré 80,6 Ko : les gabarits `x.${k}.titre` du démarrage gardaient TOUTE clé finissant par
  // .titre / .geste / .pourquoi. Lus en paire (début + fin), la part tombe à ~65 Ko. La limite ne bouge pas.
  // (22 nov. soir, style-clarte) 79 → 80 Ko : la feuille « Ton extension » en groupes (À relire · À jour · Bannis) et « Une mise à
  // jour est prête » vivent dans la coque (le panneau d'état, monté au démarrage) : leurs phrases y sont lues. Mesuré : 79,4 Ko.
  // (12 déc., langues-12dec) 80 → 86 Ko : ~300 textes du démarrage (aria-label, title, toasts d'App.jsx et de Comptabilite.jsx)
  // écrits jusque-là EN DUR dans le code passent par tr() : leur français quitte le morceau App et entre ici (6,9 Ko gz mesurés,
  // 84,4 Ko au total) — rien n'est chargé en plus, le texte a changé de fichier.
  // (15 déc., revue-parfaite-c) La limite ne bouge pas : la fraîcheur traduite (`fraiche.*`, +1 Ko mesuré) est compensée en
  // sortant les phrases de la ligne (src/fraicheur.js) du démarrage — la coque ne lit que la publication (src/fraicheurPublie.js).
  // (21 déc., dico-demarrage) Mesurée sur le Comptabilite LIVRÉ (la part que le build pose dans le morceau App) : 58,4 Ko
  // sur main a2e08b77eb, contre 85,9 Ko quand l'audit l'analysait d'un seul tenant (une part que le build ne livrait plus).
  dit(rs && rs.faites.length >= 20, 'la part du démarrage est jugée sur le Comptabilite LIVRÉ, comme au build (sections découpées)', rs ? rs.faites.length + ' sections' : 'aucune');
  dit(gB <= 86 * 1024, `la part du démarrage pèse au plus 86 Ko compressés`, (gB / 1024).toFixed(1) + ' Ko');
  dit(gR >= 60 * 1024, `le reste (chargé avec les écrans) pèse au moins 60 Ko compressés`, Math.round(gR / 1024) + ' Ko');
  const vite = opts.vite != null ? opts.vite : lireR('vite.config.js');
  const app = opts.app != null ? opts.app : lireR('src/App.jsx');
  const reste = opts.reste != null ? opts.reste : lireR('src/i18n/langues/fr-reste.js');
  dit(/plugins:\s*\[\s*francaisDiffere\(\)/.test(vite) && /resolveId[\s\S]*?r\.id === FR \? BASE/.test(vite), 'vite.config.js pose le greffon (en premier) et remplace fr.js importé par App.jsx');
  // (21 déc., dico-demarrage) la part mesurée ici EST celle du morceau App : le greffon n'a qu'une analyse, celle-ci.
  const bs = (/async buildStart\(\)\s*\{([\s\S]*?)\n {4}\},/.exec(vite) || [])[1] || '';
  dit(/\ba = (\w+)\.a;/.test(bs) && /F\.analyserCommeLeBuild\(RACINE, dico,/.test(bs) && !/F\.analyser\(/.test(bs) && /if \(id === BASE\) return 'export default ' \+ JSON\.stringify\(a\.base\)/.test(vite),
    'vite.config.js (buildStart) appelle analyserCommeLeBuild, la fonction que mesure cet audit, et pose sa a.base dans le morceau App');
  // (30 déc.) la part de Comptabilite est posée EN PREMIER dans son morceau, et le reste (le filet) la porte aussi
  dit(/if \(id === FR_COMPTA\) return 'import \{ ajouterSourceSection \}[^\n]*JSON\.stringify\(a\.baseCompta/.test(vite) && /code: \(r\.faites\.length && francaisCompta\.n \? 'import ' \+ JSON\.stringify\(FR_COMPTA\) \+ ';\\n' : ''\) \+ r\.code/.test(vite)
    && /if \(id === RESTE\)[^\n]*\.\.\.a\.reste, \.\.\.\(a\.baseCompta/.test(vite),
    'vite.config.js pose la part de Comptabilite en tête de son morceau, et le reste la porte aussi (le filet)');
  dit(/\nimport\s+\w+\s+from\s+["']\.\/i18n\/langues\/fr\.js["'];\s*\n\s*ajouterSourceApp\(/.test(app), 'App.jsx importe ./i18n/langues/fr.js (la cible du greffon) et le pose');
  dit(/ajouterSourceDifferee\(\{\}\)/.test(reste) && !/["'][A-Za-z0-9_]+\.[A-Za-z0-9_.]+["']\s*:/.test(reste), 'fr-reste.js est vide dans le dépôt et appelle ajouterSourceDifferee');
  return ko;
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const remplacer = (avant, apres) => { if (!SRC_ANALYSE.includes(avant)) throw new Error('mutation introuvable : ' + avant.slice(0, 60)); return SRC_ANALYSE.replace(avant, apres); };
    const MUTS = [
      ['les préfixes oubliés', () => remplacer("if (/[._-]$/.test(v)) o.prefixes.add(v); if (/^[._-]/.test(v)) o.suffixes.add(v); return; }", "if (/^[._-]/.test(v)) o.suffixes.add(v); return; }"), {}],
      ['les suffixes oubliés', () => remplacer("if (/[._-]$/.test(v)) o.prefixes.add(v); if (/^[._-]/.test(v)) o.suffixes.add(v); return; }", "if (/[._-]$/.test(v)) o.prefixes.add(v); return; }"), {}],
      ['les fichiers de api/ oubliés', () => remplacer("for (const f of ailleurs) {", "for (const f of []) {"), {}],
      ['les dictionnaires recopiés dans l’extension comptés comme des lecteurs', () => remplacer('for (const w of sansDicosRecopies(s).match(', 'for (const w of s.match('), {}],
      ['les modules ouverts par main.jsx oubliés', () => remplacer("if (d !== APP) for (const g of fermer([d])) demarrage.add(g);", ';'), {}],
      ['aucun écran n’importe le reste', () => remplacer('    if (!lues.length) continue;\n    injecter.add(e);', '    continue;'), {}],
      ['les paires oubliées', () => remplacer("o.paires.add(v(q0) + '\\u0000' + v(qz));", ';').replace("o.paires.add(a.value + '\\u0000' + z.value);", ';'), {}],
      ['une paire lue comme un suffixe seul', () => remplacer('/[A-Za-z0-9]/.test(a) && /[A-Za-z0-9]/.test(b);', 'false;'), {}],
      ['tout le français au démarrage', () => remplacer("(lue(k, exacts, P, S, D) ? base : reste)[k] = v;", '(k.startsWith("zz") && !lue(k, exacts, P, S, D) ? reste : base)[k] = v;'), {}],
      ['Stats réimporté en statique dans App', () => SRC_ANALYSE, { textes: { [P('src/App.jsx')]: "import './ecrans/Stats.jsx';\nimport './ecrans/Compta.jsx';\nimport './ecrans/Ebay.jsx';\n" + textesTemoins()[P('src/App.jsx')] } }],
      ['la découpe des sections retirée (Comptabilite d’un seul tenant)', () => SRC_ANALYSE, { sections: { decouperUneFois: () => ({ faites: [], morceaux: {}, code: '' }) } }],
      ['Republier réimporté en statique dans App', () => SRC_ANALYSE, { textes: { [P('src/App.jsx')]: "import './ecrans/Republier.jsx';\nimport './ecrans/Reglages.jsx';\n" + textesTemoins()[P('src/App.jsx')] } }],
      ['buildStart refait sa propre analyse', () => SRC_ANALYSE, { vite: lireR('vite.config.js').replace('F.analyserCommeLeBuild(RACINE, dico,', 'F.analyser(RACINE, dico,') }],
      ['la part de Comptabilite prend une clé qu’un écran ouvert sans lui lit', () => remplacer('    for (const f of tous) {\n      if (estDico(f) || seul(f)) continue;', '    for (const f of tous) {\n      if (estDico(f) || !gApp.has(f)) continue;'), {}],
      ['la part de Comptabilite pas posée dans son morceau', () => SRC_ANALYSE, { vite: lireR('vite.config.js').replace("'import ' + JSON.stringify(FR_COMPTA) + ';\\n'", "''") }],
      ['le filet ne porte pas la part de Comptabilite', () => SRC_ANALYSE, { vite: lireR('vite.config.js').replace('{ ...a.reste, ...(a.baseCompta || {}) }', 'a.reste') }],
      ['App.jsx importe un autre fichier que fr.js', () => SRC_ANALYSE, { app: lireR('src/App.jsx').replace('import frApp from "./i18n/langues/fr.js";', 'import frApp from "./i18n/langues/fr-complet.js";') }],
    ];
    let rouges = 0;
    for (const [nom, src, opts] of MUTS) {
      const ko = await juger(src(), false, opts);
      console.log((ko ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${ko ? 'rouge (' + ko + ')' : 'VERT (le contrôle ne la voit pas)'}`);
      if (ko) rouges++;
    }
    const ok = rouges === MUTS.length;
    console.log(ok ? `\n✅ audit-francais-differe --prouve : ${rouges}/${MUTS.length} mutations rouges` : `\n❌ audit-francais-differe --prouve : ${MUTS.length - rouges} mutation(s) restée(s) verte(s)`);
    process.exit(ok ? 0 : 1);
  }
  const ko = await juger(SRC_ANALYSE, true);
  console.log(ko ? `\n❌ audit-francais-differe : ${ko} rouge(s)` : '\n✅ audit-francais-differe : le français des écrans à la demande arrive avec eux');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
