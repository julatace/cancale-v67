// AUDIT — « Où je vends ? » ne dit jamais 0,00 € pour un site dont l'argent n'est pas lu (19 déc., clic-partout).
//   node scripts/audit-stats-site-pas-su.cjs
// Trouvé par le banc clic-partout (scripts/bancs/clic-partout.cjs, C11) : Statistiques au téléphone (StatsQuestions,
// 18 déc.) écrivait « eBay 0,00 € » et « Vestiaire 0,00 € » alors qu'Argent disait « sans eBay » / « Vestiaire pas lu » :
// `repartitionSites` (src/statsPanorama.js) pose `eur: 0, auMoins: true` pour un site dont AUCUNE vente n'a d'argent lu,
// et le panorama le disait déjà « — » ; la carte-question non. §5 : « au moins 0 € » ne se dit jamais, « pas su » ≠ 0.
//   A. la règle : `eurSiteConnu` rend null pour un site pas lu et pour un site à 0 « au moins » ; le montant sinon ;
//   B. StatsQuestions écrit chaque montant de site (rangée, feuille, data-stq-rang-v) par cette règle, jamais `x.eur` brut.
// `--prouve` : chaque mutation doit rendre l'audit rouge.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');

async function juger(src) {
  const ko = [];
  const dit = (ok, m) => { if (!ok) ko.push(m); };
  // A — la règle, exécutée (le module réel, ou sa mutation, écrit dans un fichier temporaire à côté).
  const tmp = path.join(R, 'src', `.audit-stats-site-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(tmp, src.panorama);
  try {
    const M = await import('file://' + tmp);
    dit(typeof M.eurSiteConnu === 'function', 'A0 src/statsPanorama.js exporte `eurSiteConnu`');
    if (typeof M.eurSiteConnu === 'function') {
      const lignes = [
        { plateforme: 'Vinted', vendu: 60, n: 1 }, { plateforme: 'Vinted', vendu: 40, n: 1 },
      ];
      let R0 = null; try { R0 = M.repartitionSites(lignes.map((l) => ({ ...l, prix: l.vendu })), ['Vestiaire (pas lu)'], [{ plateforme: 'eBay' }]); } catch (_) { R0 = null; }
      const site = (k) => R0 && R0.sites.find((s) => s.k === k);
      dit(M.eurSiteConnu({ k: 'eBay', n: 0, eur: 0, lu: true, auMoins: true }) === null, 'A1 un site sans aucune vente à l’argent lu (au moins 0) ⇒ null, jamais 0');
      dit(M.eurSiteConnu({ k: 'Vestiaire', n: null, eur: null, lu: false }) === null, 'A2 un site pas lu ⇒ null');
      dit(M.eurSiteConnu({ k: 'Vinted', n: 2, eur: 100, lu: true }) === 100, 'A3 un site lu ⇒ son montant');
      dit(M.eurSiteConnu({ k: 'Vinted', n: 0, eur: 0, lu: true }) === 0, 'A4 un site lu, vraiment à zéro ⇒ 0 (un zéro lu reste un zéro)');
      dit(M.eurSiteConnu({ k: 'Vinted', n: 3, eur: 80, lu: true, auMoins: true }) === 80, 'A5 un minimum non nul ⇒ son montant');
      if (R0) { dit(!site('eBay') || M.eurSiteConnu(site('eBay')) === null, 'A6 repartitionSites + eurSiteConnu : eBay non compté ⇒ null'); dit(!site('Vestiaire') || M.eurSiteConnu(site('Vestiaire')) === null, 'A7 Vestiaire pas lu ⇒ null'); }
    }
  } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
  // B — l'écran (commentaires retirés : on juge le code).
  const sq = src.questions.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  dit(/import\s*\{[^}]*\beurSiteConnu\b[^}]*\}\s*from\s*'..\/..\/statsPanorama\.js'/.test(sq), 'B1 StatsQuestions importe eurSiteConnu');
  const bloc = (sq.split("k=\"sites\"")[1] || '').split('</Question>')[0];
  dit(/valeur=\{eurSiteConnu\(x\) == null \? '—'/.test(bloc), 'B2 la rangée d’un site écrit « — » par eurSiteConnu');
  dit(/'data-stq-rang-v': eurSiteConnu\(x\) == null \? ''/.test(bloc), 'B3 data-stq-rang-v suit la même règle');
  dit(!/valeur=\{x\.eur == null \? '—' : eur\(x\.eur\)\}/.test(sq) && !/valeur: x\.eur == null \? '—' : eur\(x\.eur\)/.test(sq), 'B4 aucun montant de site écrit sur `x.eur == null` seul (rangée ou feuille)');
  return ko;
}

(async () => {
  const src = { panorama: lire('src/statsPanorama.js').replace(/from '\.\//g, `from '${'file://' + path.join(R, 'src')}/`), questions: lire('src/natif/ecrans/StatsQuestions.jsx') };
  const ko = await juger(src);
  for (const m of ko) console.log('✗ ' + m);
  console.log(ko.length ? `❌ audit-stats-site-pas-su : ${ko.length} rouge(s)` : '✅ audit-stats-site-pas-su : un site sans argent lu se dit « — », jamais 0,00 €');
  if (process.argv.includes('--prouve')) {
    const MUT = [
      ['la règle rend le montant brut', (s) => ({ ...s, panorama: s.panorama.replace(/export const eurSiteConnu = \(s\) => \([^\n]*\n/, 'export const eurSiteConnu = (s) => (s ? s.eur : null);\n') })],
      ['la règle oublie le « au moins 0 »', (s) => ({ ...s, panorama: s.panorama.replace(' || (s.auMoins && !(s.eur > 0))', '') })],
      ['la rangée revient à x.eur', (s) => ({ ...s, questions: s.questions.replace("valeur={eurSiteConnu(x) == null ? '—' : eur(x.eur)}", "valeur={x.eur == null ? '—' : eur(x.eur)}") })],
      ['la feuille revient à x.eur', (s) => ({ ...s, questions: s.questions.replace("valeur: eurSiteConnu(x) == null ? '—' : eur(x.eur)", "valeur: x.eur == null ? '—' : eur(x.eur)") })],
    ];
    let tenues = 0;
    for (const [nom, f] of MUT) { const k = await juger(f(src)); console.log(`  mutation « ${nom} » : ${k.length ? 'ROUGE ✓' : 'verte ✗'}`); if (k.length) tenues++; }
    console.log(tenues === MUT.length ? '✅ chaque mutation est rouge' : `❌ ${MUT.length - tenues} mutation(s) passent`);
    if (tenues !== MUT.length) process.exit(1);
  }
  process.exit(ko.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
