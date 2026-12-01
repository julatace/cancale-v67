#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA PAGE PUBLIQUE vrm.center/nouveautes (1er déc., lot nouveautes-publique)
//          node scripts/audit-nouveautes-publiques.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
//   R  la règle (src/nouveautesPubliques.js EXÉCUTÉ, sur des lignes inventées ET sur la
//      vraie liste) : le propriétaire seul n'y est jamais ; une ligne qui parle de la
//      cuisine (banc, audit, migration, Supabase…) n'y est pas ; aucun n° de version ;
//      la version « article » d'abord ; groupée par semaine (lundi), la plus récente en
//      haut, et dans la semaine du plus récent au plus ancien ; aucun HTML injecté ;
//   B  le branchement : greffon de build (vite.config.js), réécriture /nouveautes, aucun
//      script en ligne (politique de contenu), le service worker la laisse au réseau,
//      lien dans le pied de la page d'accueil (clé tr dans les 5 langues), sitemap.
// `--prouve` : chaque règle réaffaiblie ⇒ ROUGE exigé.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

if (process.argv.includes('--prouve')) {
  const MUTS = [
    ['le propriétaire publié', 'src/nouveautesPubliques.js', "export const POUR_PUBLIC = Object.freeze(['tous', 'sneakers', 'autre', 'pro']);", "export const POUR_PUBLIC = Object.freeze(['tous', 'sneakers', 'autre', 'pro', 'proprietaire']);"],
    ['la cuisine publiée', 'src/nouveautesPubliques.js', 'if (interne(titre) || interne(phrase)) return null;', ''],
    ['le n° de version gardé', 'src/nouveautesPubliques.js', "out = out.replace(VERSION, 'l’extension ')", 'out = out'],
    ['le texte « paire » d’abord', 'src/nouveautesPubliques.js', 'sansVersion(n.titreArt || n.titre)', 'sansVersion(n.titre)'],
    ['semaines dans le désordre', 'src/nouveautesPubliques.js', '.sort((a, b) => (a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0))', '.sort(() => 0)'],
    ['semaine au dimanche', 'src/nouveautesPubliques.js', 'const recul = (j + 6) % 7;', 'const recul = j;'],
    ['HTML non échappé', 'src/nouveautesPubliques.js', "const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')", "const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/<!/g, '&lt;')"],
    ['greffon débranché', 'vite.config.js', 'versionEtat(), nouveautesPubliques(),', 'versionEtat(),'],
    ['lien du pied retiré', 'src/Accueil.jsx', '<a href="/nouveautes" data-lien-nouveautes="">', '<a href="/nouveautez" data-lien-nouveautes="">'],
  ];
  let rouges = 0;
  for (const [nom, f, avant, apres] of MUTS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'nvp-'));
    for (const g of ['src/nouveautesPubliques.js', 'src/nouveautes.js', 'src/nouveautesCle.js', 'vite.config.js', 'vercel.json', 'src/Accueil.jsx', 'public/sw.js', 'public/sitemap.xml']) {
      fs.mkdirSync(path.dirname(path.join(d, g)), { recursive: true }); fs.copyFileSync(path.join(R, g), path.join(d, g));
    }
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { const g = `src/i18n/langues/${l}-accueil.js`; fs.mkdirSync(path.dirname(path.join(d, g)), { recursive: true }); fs.copyFileSync(path.join(R, g), path.join(d, g)); }
    const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`  ❌ mutation introuvable : ${nom}`); rouges = -999; continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: d }, encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'}`);
    if (rouge) rouges++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${rouges}/${MUTS.length} mutations rougissent`);
  process.exit(rouges === MUTS.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 240) : '')); };

(async () => {
  const url = (f) => 'file://' + path.join(R, f);
  let M, N;
  try { M = await import(url('src/nouveautesPubliques.js')); N = await import(url('src/nouveautes.js')); } catch (e) { dit(false, 'les modules se chargent', e.message); return fin(); }
  const { lignePublique, semainesPubliques, pageNouveautes, lundiDe, sansVersion } = M;

  console.log('R · la règle');
  const L = (o) => ({ id: 'x', date: '2026-11-26', titre: 'Titre', phrase: 'Phrase.', tab: 'journee', pour: 'tous', mode: 'tous', ...o });
  dit(lignePublique(L({ pour: 'proprietaire' })) === null, 'le propriétaire seul : jamais publié');
  dit(lignePublique(L({ pour: 'pro' })) !== null && lignePublique(L({ pour: 'sneakers' })) !== null, 'pro et sneakers : publiés');
  for (const mot of ['banc', 'audit', 'migration 049', 'Supabase', 'Vercel', 'Julien', 'la PR', '`code`']) dit(lignePublique(L({ phrase: `Avec ${mot} ici.` })) === null, `« ${mot} » : la ligne n’est pas publique`);
  dit(lignePublique(L({ phrase: 'Un lot aux favoris, celle-ci.' })) !== null, '« lot », « celle-ci » : publiés (pas de faux interne)');
  dit(sansVersion('Extension 5.476.0 : clics et frappe.') === 'Clics et frappe.', '« Extension 5.476.0 : » retiré', sansVersion('Extension 5.476.0 : clics et frappe.'));
  dit(!/\d+\.\d+/.test(sansVersion('Vestiaire : Extension 5.459 : message.')), 'aucun n° de version au milieu', sansVersion('Vestiaire : Extension 5.459 : message.'));
  dit(sansVersion('eBay : tout') === 'eBay : tout', '« eBay » garde sa minuscule');
  const art = lignePublique(L({ titre: 'Ta paire vendue', titreArt: 'Ton article vendu' }));
  dit(art && art.titre === 'Ton article vendu', 'la version « article » d’abord');
  dit(lundiDe('2026-11-30') === '2026-11-30' && lundiDe('2026-12-06') === '2026-11-30' && lundiDe('2026-12-01') === '2026-11-30' && lundiDe('2026-11-29') === '2026-11-23', 'la semaine commence le lundi', [lundiDe('2026-11-30'), lundiDe('2026-12-06'), lundiDe('2026-11-29')].join(','));
  const S = semainesPubliques([L({ id: 'a', date: '2026-11-24', titre: 'A' }), L({ id: 'b', date: '2026-12-01', titre: 'B' }), L({ id: 'c', date: '2026-11-26', titre: 'C' }), L({ id: 'd', date: '2026-11-26', titre: 'c' })]);
  dit(S.length === 2 && S[0].lundi === '2026-11-30' && S[1].lundi === '2026-11-23', 'la semaine la plus récente en haut', JSON.stringify(S.map((s) => s.lundi)));
  dit(S[1] && S[1].lignes.map((x) => x.id).join() === 'c,a', 'dans la semaine : du plus récent au plus ancien, un même titre une fois', S[1] && S[1].lignes.map((x) => x.id).join());
  const html = pageNouveautes([L({ titre: '<img src=x onerror=alert(1)>' })]);
  dit(!/<img src=x/.test(html) && /&lt;img/.test(html), 'aucun HTML injecté');
  const sain = pageNouveautes([L()]);
  dit(!/<script>/.test(sain) && !/<script[^>]*>[^<]/.test(sain) && !/\sstyle=/.test(sain) && !/\son[a-z]+=/.test(sain), 'aucun script ni style en ligne (politique de contenu)');
  const vraie = pageNouveautes(N.NOUVEAUTES);
  const n = Number((vraie.match(/data-nouveautes-publiques="(\d+)"/) || [])[1]);
  dit(n > 0, `la vraie liste : ${n} nouveautés publiques`);
  dit(!N.NOUVEAUTES.filter((x) => x.pour === 'proprietaire').some((x) => vraie.includes(`data-nouveaute="${x.id}"`)), 'la vraie page : aucune ligne du propriétaire');
  dit(!/Extension \d+\.\d+/i.test(vraie), 'la vraie page : aucun n° de version d’extension');

  console.log('B · le branchement');
  const vite = lire('vite.config.js');
  dit(/nouveautesPubliques\(\)/.test(vite.split('plugins:')[1] || '') && /fileName:\s*'nouveautes\.html'/.test(vite), 'greffon de build : nouveautes.html émis à chaque build');
  let rw = []; try { rw = JSON.parse(lire('vercel.json')).rewrites || []; } catch (_) {}
  dit(rw.some((r) => r.source === '/nouveautes' && r.destination === '/nouveautes.html'), 'vercel.json : /nouveautes ⇒ /nouveautes.html');
  const sw = lire('public/sw.js');
  dit(/function estCoquille\(url\)\s*\{\s*return url\.origin === self\.location\.origin && \(url\.pathname === '\/' \|\| url\.pathname === '\/index\.html'\);/.test(sw), 'service worker : /nouveautes n’est pas la coquille (au réseau)');
  const acc = lire('src/Accueil.jsx');
  const pied = acc.slice(acc.indexOf('<footer'), acc.indexOf('</footer>'));
  dit(/<a href="\/nouveautes"[^>]*>\{tr\('accueil\.pied\.nouveautes'\)\}<\/a>/.test(pied), 'pied de l’accueil : lien « Nouveautés »');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) dit(/"accueil\.pied\.nouveautes":\s*"[^"]+"/.test(lire(`src/i18n/langues/${l}-accueil.js`)), `clé tr en ${l}`);
  dit(/https:\/\/vrm\.center\/nouveautes</.test(lire('public/sitemap.xml')), 'sitemap : /nouveautes');
  fin();
})();
function fin() { console.log(`\n${ok} verts, ${ko} rouges`); process.exit(ko ? 1 : 0); }
