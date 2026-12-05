// Audit : LES RÈGLES DU MOUVEMENT DES ÉCRANS (5 déc. 2026, lot animations ; src/natif/mouvement.js). Exécute le vrai module.
//   M1  un chiffre ne compte que d'une VRAIE valeur précédente : `doitCompter(null|undefined|NaN, x)` = non ; vers « pas su » = non ;
//   M2  la valeur intermédiaire part de l'avant, arrive à l'après, reste entre les deux, au centime ;
//   M3  les blocs : on descend les enveloppes à un seul enfant ; 8 au plus ; seuls les visibles et dans la fenêtre ;
//   M4  mouvement coupé ⇒ AUCUNE animation créée ; sinon transform seul, 15 ms par rang, 220 ms ;
//   M5  Ma journée et Messages n'ont pas d'entrée ; 15 ms × 8 = 120 ms (src/CLAUDE.md).
// `--prouve` : chaque mutation de la règle doit faire rougir l'audit.
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const SRC = path.join(__dirname, '..', 'src', 'natif', 'mouvement.js');
const MUTATIONS = {
  'compte-depuis-rien': ["export const doitCompter = (avant, apres) => Number.isFinite(avant) && Number.isFinite(apres) && avant !== apres;", "export const doitCompter = (avant, apres) => Number.isFinite(apres) && avant !== apres;"],
  'sans-plafond': ["return [...hote.children].filter((el) => vis(el) && fen(el)).slice(0, max);", "return [...hote.children].filter((el) => vis(el) && fen(el));"],
  'coupe-ignoree': ["  if (coupe || !Array.isArray(blocs)) return 0;", "  if (!Array.isArray(blocs)) return 0;"],
  'opacite': ["const ENTREE_IMAGES = [{ transform: 'translateY(10px)' }, { transform: 'none' }];", "const ENTREE_IMAGES = [{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }];"],
  // Une échelle pendant l'entrée : une cible de 44 px mesurée à 43 (banc navigation-tache).
  'echelle': ["const ENTREE_IMAGES = [{ transform: 'translateY(10px)' }, { transform: 'none' }];", "const ENTREE_IMAGES = [{ transform: 'translateY(10px) scale(0.985)' }, { transform: 'none' }];"],
  'journee-animee': ["export const ECRANS_SANS_ENTREE = Object.freeze(['journee', 'messages', 'cat_msg']);", "export const ECRANS_SANS_ENTREE = Object.freeze(['messages', 'cat_msg']);"],
};
const arg = process.argv.slice(2);
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status !== 0 && /^❌/m.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} »`); if (rouge) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
(async () => {
  let src = fs.readFileSync(SRC, 'utf8');
  if (mut) { const m = MUTATIONS[mut]; if (!m || !src.includes(m[0])) { console.log('❌ mutation introuvable : ' + mut); process.exit(1); } src = src.replace(m[0], m[1]); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mouvement-')); const f = path.join(dir, 'mouvement.mjs'); fs.writeFileSync(f, src);
  const M = await import(pathToFileURL(f).href);
  let ko = 0, n = 0;
  const dit = (c, m, d) => { n++; if (c) console.log('✅ ' + m); else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d) : '')); } };
  // M1
  dit(!M.doitCompter(null, 12) && !M.doitCompter(undefined, 12) && !M.doitCompter(NaN, 12), 'M1 · jamais compter depuis « pas su » (null, absent, NaN)');
  dit(!M.doitCompter(10, null) && !M.doitCompter(10, 10) && M.doitCompter(10, 12), 'M1 · jamais vers « pas su » ; une valeur égale ne compte pas ; 10 → 12 compte');
  // M2
  dit(M.valeurIntermediaire(100, 124, 0) === 100 && M.valeurIntermediaire(100, 124, 1) === 124, 'M2 · part de l’avant, arrive à l’après');
  const mi = M.valeurIntermediaire(100, 124, 0.5); dit(mi > 100 && mi < 124 && Math.round(mi * 100) === mi * 100, 'M2 · entre les deux, au centime', mi);
  dit(M.valeurIntermediaire(124, 100, 2) === 100 && M.valeurIntermediaire(124, 100, -1) === 124, 'M2 · t borné à [0, 1]');
  // M3 — un faux arbre (seuls `children` et les fonctions données servent)
  const el = (id, enfants = [], vis = true) => ({ id, children: enfants, vis });
  const feuilles = Array.from({ length: 12 }, (_, i) => el('b' + i));
  feuilles[2].vis = false;
  const racine = el('r', [el('enveloppe', [el('page', feuilles)])]);
  const b = M.blocsDeLEcran(racine, { visible: (x) => x.vis, dansFenetre: (x) => x.id !== 'b5' });
  dit(b.length === 8, 'M3 · 8 blocs au plus', b.length);
  dit(b[0].id === 'b0' && !b.some((x) => x.id === 'b2' || x.id === 'b5'), 'M3 · on descend les enveloppes ; invisibles et hors fenêtre écartés', b.map((x) => x.id));
  // M4
  const anim = []; const faux = (id) => ({ id, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; }, animate(k, o) { anim.push({ id, k, o }); return {}; } });
  dit(M.animerEntree([faux('a'), faux('b')], { coupe: true }) === 0 && anim.length === 0, 'M4 · mouvement coupé ⇒ aucune animation créée');
  const nb = M.animerEntree([faux('a'), faux('b'), faux('c')], { coupe: false });
  dit(nb === 3 && anim.every((x) => x.k.every((f) => Object.keys(f).every((p) => p === 'transform'))), 'M4 · transform seulement (aucune opacité)', anim.map((x) => Object.keys(x.k[0])));
  dit(anim.map((x) => x.o.delay).join() === '0,15,30' && anim.every((x) => x.o.duration === 220), 'M4 · 15 ms par rang, 220 ms', anim.map((x) => x.o.delay));
  dit(anim.every((x) => x.k.every((f) => !/scale/.test(String(f.transform || '')))), 'M4 · jamais d’échelle : une cible garde ses 44 px pendant l’entrée', anim.map((x) => x.k[0].transform));
  // M5
  dit(M.ECRANS_SANS_ENTREE.includes('journee') && M.ECRANS_SANS_ENTREE.includes('cat_msg'), 'M5 · ni Ma journée ni Messages');
  dit(M.DECALAGE_MS * M.BLOCS_MAX <= 120, 'M5 · décalage total ≤ 120 ms (src/CLAUDE.md)');
  console.log(`\n${n - ko}/${n} contrôles verts${ko ? ` — ${ko} rouge(s)` : ''}.`);
  process.exit(ko ? 1 : 0);
})();
