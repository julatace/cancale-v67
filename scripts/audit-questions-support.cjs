#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LES 20 QUESTIONS DU SUPPORT » (22 déc., lot lancement-secours) — node scripts/audit-questions-support.cjs [--prouve]
//  1. `questionsSupport` (src/aideFiches.js) rend 20 questions, rangées 1 à 10 (`faq`) puis 11 à 20 (`support`), sans doublon,
//     chaque fiche avec un lien qui ouvre un écran (`?tab=`), 1 à 3 étapes courtes ;
//  2. la page publique public/aide/questions.html (générée par scripts/aide-generer.cjs depuis scripts/aide-contenu.cjs) porte
//     les MÊMES 20 questions, dans le MÊME ordre ; le prix n'y est jamais écrit en dur (il renvoie à /tarifs) ;
//  3. la feuille « ? » de l'app montre les 20 (`questionsSupport`) et le lien vers la page publique ; textes par tr().
//  `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const BASE = process.env.QS_RACINE || RACINE;

const MUTATIONS = {
  'une-de-moins': ['src/aideFiches.js', "{ id: 'faq-iphone', support: 20,", "{ id: 'faq-iphone',"],
  'ordre': ['src/aideFiches.js', "{ id: 'faq-risque', support: 18,", "{ id: 'faq-risque', support: 21,"],
  'page-divergente': ['scripts/aide-contenu.cjs', '"19. L’extension s’est arrêtée : que faire ?"', '"19. L’extension est arrêtée"'],
  'sans-lien': ['src/composants/AideEcranFeuille.jsx', 'href="/aide/questions"', 'href="/aide"'],
};
if (process.argv.includes('--prouve')) {
  const base = spawnSync(process.execPath, [__filename], { encoding: 'utf8' });
  let rate = base.status === 0 ? 0 : 1;
  console.log(`${base.status === 0 ? '✅' : '❌'} code tel quel : ${base.status === 0 ? 'vert' : 'ROUGE'}`);
  for (const [nom, [fic, a, b]] of Object.entries(MUTATIONS)) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qs-mut-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true, filter: (x) => !/\/(assets|natif\/images)\//.test(x) });
    for (const f of ['scripts/aide-contenu.cjs', 'scripts/aide-generer.cjs']) {
      fs.mkdirSync(path.join(tmp, path.dirname(f)), { recursive: true }); fs.copyFileSync(path.join(RACINE, f), path.join(tmp, f));
    }
    fs.cpSync(path.join(RACINE, 'public', 'aide'), path.join(tmp, 'public', 'aide'), { recursive: true });
    const cible = path.join(tmp, fic); const s = fs.readFileSync(cible, 'utf8');
    if (!s.includes(a)) { console.log(`❌ mutation ${nom} : texte introuvable`); rate++; continue; }
    fs.writeFileSync(cible, s.replace(a, b));
    if (fic.startsWith('scripts/')) spawnSync(process.execPath, [path.join(tmp, 'scripts', 'aide-generer.cjs')], { encoding: 'utf8' });
    const r = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, QS_RACINE: tmp } });
    const rouges = (r.stdout || '').split('\n').filter((l) => l.startsWith('❌'));
    const bon = r.status !== 0 && rouges.length > 0; if (!bon) rate++;
    console.log(`${bon ? '✅' : '❌'} mutation « ${nom} » : ${bon ? 'rouge — ' + rouges[0].trim() : 'RESTE VERTE'}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  process.exit(rate ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const lire = (rel) => { try { return fs.readFileSync(path.join(BASE, rel), 'utf8'); } catch (_) { return ''; } };
const decoder = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');

(async () => {
  let A;
  try { A = await import(path.join(BASE, 'src', 'aideFiches.js')); } catch (e) { dit(false, 'src/aideFiches.js se charge', e && e.message); process.exit(1); }
  dit(typeof A.questionsSupport === 'function', 'questionsSupport existe');
  const fiches = A.fichesPour({ vend: 'autre', mode: 'simple' });
  const Q = typeof A.questionsSupport === 'function' ? A.questionsSupport(fiches) : [];
  dit(Q.length === 20, '20 questions du support', Q.length);
  dit(new Set(Q.map((f) => f.id)).size === Q.length, 'aucune question en double');
  const rangs = Q.map((f) => (Number.isInteger(f.faq) ? f.faq : f.support));
  dit(rangs.join(',') === Array.from({ length: 20 }, (_, i) => i + 1).join(','), 'rangées 1 à 20 (les 10 plus posées d’abord)', rangs.join(','));
  dit(A.faqAide(fiches).length === 10, 'les 10 plus posées restent 10 (le « ? » ne s’allonge pas)');
  const mauvaises = Q.filter((f) => !(f.aller && /^\?tab=\w+/.test(f.aller.lien)) || !f.etapes.length || f.etapes.length > A.ETAPES_MAX || f.etapes.some((e) => e.split(/\s+/).length > A.MOTS_MAX_ETAPE));
  dit(!mauvaises.length, 'chaque question : un écran à ouvrir, 1 à 3 étapes courtes', mauvaises.map((f) => f.id).join(', '));

  // 2. La page publique : mêmes questions, même ordre.
  const html = lire('public/aide/questions.html');
  dit(!!html, 'public/aide/questions.html existe (node scripts/aide-generer.cjs)');
  const titres = [...html.matchAll(/<h2[^>]*>([\s\S]*?)<\/h2>/g)].map((m) => decoder(m[1].replace(/<[^>]+>/g, '')).trim()).filter((t) => /^\d+\.\s/.test(t));
  const attendus = Q.map((f, i) => `${i + 1}. ${f.q}`);
  dit(titres.length === 20 && titres.every((t, i) => t === attendus[i]), 'la page publique porte les mêmes 20 questions, dans le même ordre', JSON.stringify(titres.map((t, i) => t === attendus[i] ? '' : t + ' ≠ ' + attendus[i]).filter(Boolean)).slice(0, 300));
  dit(!/\d+,\d\d\s*€/.test(html) && /href="\/tarifs"/.test(html), 'aucun prix écrit en dur sur la page publique : elle renvoie à /tarifs');
  const index = lire('public/aide/index.html');
  dit(/href="questions(\.html)?"|href="\/aide\/questions/.test(index), 'le centre d’aide public mène aux 20 questions');

  // 3. L'app.
  const feuille = lire('src/composants/AideEcranFeuille.jsx');
  dit(/questionsSupport\(fiches\)/.test(feuille) && /data-aide-support=/.test(feuille), 'la feuille « ? » montre les 20 questions (repliées)');
  dit(/href="\/aide\/questions"/.test(feuille) && /tr\('aideF\.vingtPublic'\)/.test(feuille) && /tr\('aideF\.vingt'\)/.test(feuille), 'la feuille mène à la page publique, ses mots par tr()');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/textesEnDur.js`);
    dit(/"aideF\.vingt":/.test(t) && /"aideF\.vingtPublic":/.test(t), `« Voir les 20 questions » en ${l}`);
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
