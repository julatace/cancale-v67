#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LA BASCULE DES LANGUES (23 déc. 2026, international-ebay-23dec)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) rouvre le choix de la langue (« tu fais toutes les langues que tu peux »), À UNE CONDITION que le
// coordinateur a écrite : « une fois les 5 langues complètes et vérifiées » ; « chaque langue est complète, jamais à moitié
// traduite à l'écran : une langue incomplète ne s'affiche pas dans le choix, et un contrôle l'empêche ».
// Ce contrôle MESURE ce qui reste et TIENT la bascule `CHOIX_LANGUE_OUVERT` (src/i18n/index.js) :
//   B1  la bascule ne s'ouvre QUE sur des langues complètes : clés toutes présentes ET plus aucun texte français en dur
//       (JSX, modules .js, propriétés — les trois compteurs d'audit-traduction et d'audit-traduction-restes) ;
//   B2  chaque langue offerte (`LANGUES`) a TOUTES les clés du français (une langue sans dictionnaire, ou à moitié,
//       ne peut pas entrer dans la liste) ;
//   B3  les documents légaux restent en français et, hors du français, l'écran le dit (« la version française fait
//       foi », traduit dans chaque langue offerte) — accueil et connexion.
// Il imprime « prête à ouvrir : oui / non » et les nombres qui restent.
//   node scripts/audit-langues-pretes.cjs            → le constat (vert tant que la bascule tient)
//   node scripts/audit-langues-pretes.cjs --prouve   → bascule ouverte trop tôt, langue ajoutée sans dictionnaire,
//                                                     mention retirée : chacune doit passer au ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

const MUTATIONS = {
  'ouverte-trop-tot': ['src/i18n/index.js', 'export const CHOIX_LANGUE_OUVERT = false;', 'export const CHOIX_LANGUE_OUVERT = true;', 'B1'],
  'langue-sans-dico': ['src/i18n/index.js', "export const LANGUES = ['fr', 'en', 'es', 'it', 'de'];", "export const LANGUES = ['fr', 'en', 'es', 'it', 'de', 'nl'];", 'B2'],
  'sans-fait-foi': ['src/ecrans/Connexion.jsx', "tr('legal.francaisFaitFoi')", "''", 'B3'],
};
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const texte = (f) => { const m = MUTATIONS[mut]; const s = lire(f); if (m && m[0] === f) { if (!s.includes(m[1])) { console.error('ancre absente : ' + m[1]); process.exit(2); } return s.replace(m[1], m[2]); } return s; };
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${l}${!ok && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };

// Les compteurs des audits de traduction (exécutés, jamais recopiés) : nombre de textes français encore en dur.
function restes() {
  const sortie = (f) => { try { return execFileSync(process.execPath, [path.join(__dirname, f)], { encoding: 'utf8', maxBuffer: 64e6 }); } catch (e) { return String(e.stdout || ''); } };
  const t = sortie('audit-traduction.cjs'), r = sortie('audit-traduction-restes.cjs');
  const jsx = /reste (\d+) dans \d+ fichiers non migrés/.exec(t), mod = /^M .*?: (\d+) dans/m.exec(r), prop = /^P .*?: (\d+) dans/m.exec(r);
  return { jsx: jsx ? Number(jsx[1]) : null, modules: mod ? Number(mod[1]) : null, props: prop ? Number(prop[1]) : null };
}

(async () => {
  if (process.argv.includes('--prouve')) {
    let vus = 0;
    for (const [k, [, , , ctrl]] of Object.entries(MUTATIONS)) {
      let s = '';
      try { s = execFileSync(process.execPath, [__filename, '--mutation=' + k], { encoding: 'utf8', maxBuffer: 64e6 }); } catch (e) { s = String(e.stdout || ''); }
      const rouge = new RegExp('^KO  ' + ctrl, 'm').test(s);
      console.log(`${rouge ? 'OK ' : 'KO '} mutation ${k} ⇒ ${ctrl} ${rouge ? 'rouge' : 'reste vert'}`);
      if (rouge) vus++;
    }
    const total = Object.keys(MUTATIONS).length;
    console.log(`\n${vus === total ? '✅' : '❌'} audit-langues-pretes --prouve : ${vus}/${total}`);
    process.exit(vus === total ? 0 : 1);
  }
  delete globalThis.__vrmBancLangues;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'langues-pretes-'));
  try {
    fs.cpSync(path.join(R, 'src', 'i18n'), path.join(tmp, 'i18n'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'i18n', 'index.js'), texte('src/i18n/index.js'));
    require('./_i18n-copie.cjs').pointerServeurI18n(path.join(tmp, 'i18n', 'index.js'));   // (24 déc.) l'import du serveur, vers le vrai module
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    globalThis.localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
    const I = await import(pathToFileURL(path.join(tmp, 'i18n', 'index.js')).href);
    const L = path.join(tmp, 'i18n', 'langues');
    const charge = async (l) => {
      const a = path.join(L, l + '-accueil.js'), b = path.join(L, l + '.js');
      if (!fs.existsSync(a) || !fs.existsSync(b)) return null;
      return { ...(await import(pathToFileURL(a).href)).default, ...(await import(pathToFileURL(b).href)).default };
    };
    const fr = await charge('fr');
    const clesFr = Object.keys(fr).filter((k) => String(fr[k]).trim());
    const manques = {};
    for (const l of I.LANGUES.filter((x) => x !== 'fr')) {
      const d = await charge(l);
      manques[l] = d ? clesFr.filter((k) => !String(d[k] == null ? '' : d[k]).trim()).length : clesFr.length;
    }
    const languesIncompletes = Object.entries(manques).filter(([, v]) => v > 0).map(([l, v]) => `${l} : ${v} clé(s)`);
    const r = restes();
    const resteTotal = (r.jsx == null || r.modules == null || r.props == null) ? null : r.jsx + r.modules + r.props;
    const prete = languesIncompletes.length === 0 && resteTotal === 0;
    console.log(`ℹ️  ${clesFr.length} clés françaises ; clés manquantes : ${JSON.stringify(manques)}`);
    console.log(`ℹ️  textes français encore en dur : JSX ${r.jsx} · modules .js ${r.modules} · propriétés ${r.props} (total ${resteTotal == null ? 'pas su' : resteTotal})`);
    console.log(`ℹ️  prête à ouvrir le choix de la langue : ${prete ? 'OUI' : 'NON'}`);

    // B1
    dit(I.CHOIX_LANGUE_OUVERT === false || prete, `B1 la bascule ne s'ouvre que sur des langues complètes (ouverte : ${I.CHOIX_LANGUE_OUVERT ? 'oui' : 'non'} ; prête : ${prete ? 'oui' : 'non'})`,
      { CHOIX_LANGUE_OUVERT: I.CHOIX_LANGUE_OUVERT, resteTotal, languesIncompletes });
    // B2
    dit(languesIncompletes.length === 0 && I.LANGUES.every((l) => I.NOMS_LANGUES[l] && I.LOCALES[l]), `B2 chaque langue offerte (${I.LANGUES.join(', ')}) a toutes ses clés, son nom et sa région`, languesIncompletes);
    // B3
    const cnx = texte('src/ecrans/Connexion.jsx'), acc = texte('src/Accueil.jsx');
    const mention = [];
    for (const l of I.LANGUES) { const d = await charge(l); if (!d || !String(d['legal.francaisFaitFoi'] || '').trim()) mention.push(l); }
    dit(!mention.length && /langueCourante\(\) !== 'fr' \? <small data-legal-fait-foi="" [^>]*>\{tr\('legal\.francaisFaitFoi'\)\}/.test(cnx)
      && /langue !== 'fr' \? <p className="petit" data-legal-fait-foi="">\{tr\('legal\.francaisFaitFoi'\)\}/.test(acc) && /<html lang="fr">/.test(lire('public/legal/cgv.html')),
    'B3 CGV en français ; hors du français, « la version française fait foi » est dit (accueil, connexion), dans chaque langue', mention);
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} }
  console.log(`\n${ko ? '❌' : '✅'} audit-langues-pretes : ${n - ko} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
