// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT « MESSAGES NE RETIENT PLUS LE TOUCHER SUIVANT » (1er janv. 2027 — toucher Ventes pendant que Messages se rouvre : 2 à 5 s, ×4).
//    node scripts/audit-messages-sobre.cjs [--mutations]
//   F. `lireFormeVue` (src/attente/formesVues.js, EXÉCUTÉE) : 400 conversations ⇒ au plus 9 mesurées ; la place rendue est la bonne ;
//      une rangée cachée est sautée ; rien noté dès qu'on a défilé.
//   M. Messages : l'écran des conversations est isolé (React.memo) SANS se figer — la signature, la langue, la minute, et chaque rendu de
//      l'hôte tant qu'une conversation Vinted est ouverte ; les gestes appellent la dernière fonction de l'hôte.
//   I. Aucune largeur de fenêtre lue dans la pose de Messages ; le titre et la bande des états se mesurent avant l'image.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'); const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'); const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
const S0 = { formes: lire('src/attente/formesVues.js'), fils: lire('src/ecrans/FilsTous.jsx'), page: lire('src/natif/Page.jsx'), stc: lire('src/natif/StatutsChoix.jsx'), app: lire('src/App.jsx') };

async function juger(S) {
  const KO = [], OK = []; const dit = (b, q) => (b ? OK : KO).push(q);
  // ── F ──
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'sobre-')); const f = path.join(d, 'formes.mjs'); fs.writeFileSync(f, S.formes);
  let mesures = 0; const boite = (top, height, width = 380) => ({ top, height, width, bottom: top + height });
  const rangee = (top, h, w) => ({ getClientRects: () => { mesures++; return h ? [1] : []; }, getBoundingClientRect: () => { mesures++; return boite(top, h, h ? (w || 380) : 0); } });
  const rangs = [rangee(0, 0), ...Array.from({ length: 400 }, (_, i) => rangee(160 + i * 72, 72))];
  const tete = { closest: () => null, getBoundingClientRect: () => boite(0, 100) };
  const main = { scrollTop: 0, offsetWidth: 390, getBoundingClientRect: () => boite(0, 800, 390), querySelectorAll: (s) => (/vg-fil/.test(s) ? rangs : []), querySelector: () => null };
  global.window = { scrollY: 0 }; global.innerHeight = 844;
  global.document = { querySelector: (s) => (s === '.vrm-main' ? main : /n-barre-titre/.test(s) ? tete : null) };
  let v = null; try { const m = await import(pathToFileURL(f).href + '?' + Math.random()); v = m.lireFormeVue('messages'); const n = mesures; dit(n <= 9, `F1 400 conversations : ${n} mesurées (9 au plus)`);
    dit(v && v.r.length === 7 && v.r[0][0] === 56 && v.r[0][1] === 72 && v.r[6][0] === 56 + 6 * 72, 'F2 la place des 7 premières rangées est juste, la rangée cachée sautée');
    global.window.scrollY = 50; dit(m.lireFormeVue('messages') === null, 'F3 écran défilé : rien noté'); } catch (e) { dit(false, 'F lireFormeVue : ' + e.message); }
  fs.rmSync(d, { recursive: true, force: true });
  // ── M ──
  const fils = sansCom(S.fils); const hote = (/export function FilsTous\(props\) \{([\s\S]*?)\n\}/.exec(fils) || [])[1] || '';
  dit(/const FilsTousVue = React\.memo\(/.test(fils) && /<FilsTousVue /.test(hote), 'M1 l’écran des conversations est isolé des rendus de la coque');
  dit(/vintedGarde=\{vintedGarde\}/.test(hote) && /sigVinted=\{sigVinted\}/.test(hote) && /stableListe\(gardeFils\('vinted'\), vinted\)/.test(hote) && /vinted=\{undefined\}/.test(hote), 'M2 la liste stable ET sa signature (complétée sur place) le redessinent');
  dit(/rendreVinted=\{vintedOuvert \? props\.rendreVinted : gestes\.rendreVinted\}/.test(hote), 'M3 une conversation Vinted ouverte suit chaque rendu de l’hôte');
  dit(/langue=\{langueCourante\(\)\}/.test(hote) && /minute=\{Math\.floor\(Date\.now\(\) \/ 60000\)\}/.test(hote), 'M4 la langue et l’heure le redessinent');
  dit(/useLayoutEffect\(\(\) => \{ hote\.current = props; \}\)/.test(hote) && /const f = hote\.current\[k\]/.test(hote), 'M5 les gestes appellent la dernière fonction de l’hôte');
  // ── I ──
  const pose = (/const refEspace = React\.useRef\(null\);([\s\S]*?)\n  \}, \[\]\);/.exec(fils) || [])[1] || '';
  dit(pose && !/let large = window\.innerWidth|large = window\.innerWidth/.test(pose) && /matchMedia\('\(min-width: 1000px\)'\)/.test(pose), 'I1 Messages ne lit pas la largeur de la fenêtre dans sa pose');
  dit(/requestAnimationFrame\(\(\) => \{ image = 0; ajuster\(\); \}\)/.test(sansCom(S.page)), 'I2 le titre se mesure avant l’image');
  dit(/requestAnimationFrame\(caler\)/.test(sansCom(S.stc)), 'I3 la bande des états se mesure avant l’image');
  dit(/NAV_TACHE\.demande \|\| Date\.now\(\) - touche < 1200/.test(sansCom(S.app)), 'I4 la place des rangées ne se note pas juste après un toucher');
  return { KO, OK };
}
const MUT = [
  ['formes', 'if (L.length >= max) break;', ''], ['formes', 'if (b.top >= innerHeight + 200) break;', 'if (b.top >= innerHeight + 200) continue;', 1], ['formes', 'if (!(b.height > 4) || !(b.width > 0)) continue;', ''],
  ['fils', 'const FilsTousVue = React.memo(', 'const FilsTousVue = ('], ['fils', ' sigVinted={sigVinted}', ''], ['fils', 'rendreVinted={vintedOuvert ? props.rendreVinted : gestes.rendreVinted}', 'rendreVinted={gestes.rendreVinted}'],
  ['fils', ' minute={Math.floor(Date.now() / 60000)}', ''], ['fils', 'let large = lireLarge();', 'let large = window.innerWidth >= 1000;'], ['page', 'image = requestAnimationFrame(() => { image = 0; ajuster(); });', 'ajuster();'], ['stc', 'image = requestAnimationFrame(caler);', 'caler();'], ['app', 'NAV_TACHE.demande || Date.now() - touche < 1200', 'false'],
];
(async () => {
  const r = await juger(S0); for (const q of r.OK) console.log('  ✅ ' + q); for (const q of r.KO) console.log('  ❌ ' + q);
  let rate = 0;
  if (process.argv.includes('--mutations')) for (const [k, a, b, egal] of MUT) { if (!S0[k].includes(a)) { rate++; console.log('  ❌ mutation introuvable : ' + a); continue; } const m = await juger({ ...S0, [k]: S0[k].replace(a, b) }); const vu = m.KO.length > 0; if (!vu && !egal) rate++; console.log((vu ? '  ✅ rouge ' : egal ? '  ·  sans effet ici (7 rangées suffisent) ' : '  ❌ PAS VUE ') + a.slice(0, 60)); }
  const ok = !r.KO.length && !rate; console.log((ok ? '✅' : '❌') + ' audit-messages-sobre'); process.exit(ok ? 0 : 1);
})();
