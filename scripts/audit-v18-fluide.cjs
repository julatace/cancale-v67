// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : L'APP NE RECHARGE PLUS POUR RIEN (27 déc. — Julien : « améliore la fluidité… ça fait que recharger »)
//      node scripts/audit-v18-fluide.cjs [--prouve]            AUDIT_RACINE=<arbre> : juge un autre arbre
//  Récit : docs/passation/2026-12-27-fluidite-v18.md. Rien de réel : des écrans inventés, dans une page vide.
//  Les vrais modules sont regroupés et EXÉCUTÉS dans Chromium :
//   G  les écrans gardés (src/ecransGardes.jsx) : un signal de l'extension, des transporteurs, un retour sur l'app, une publication d'un
//      autre écran ou une valeur seulement redatée ne remontent plus un écran — il revient tel quel, puis relit CE qu'il a manqué, une
//      fois ; SA saisie (un prix, un N°), elle, le remonte toujours ; caché, il ne lit rien ; un autre vendeur ne le voit jamais ;
//   P  une pose d'état au même contenu ne rend plus le composant (src/poseEgale.js `useEtatEgal`), une fonction de pose voit toujours la
//      dernière valeur, dans l'ordre ;
//   S  le câblage lu dans le code : aucune écoute muette d'un écran gardé ne perd son signal, les publications n'ont pas de lecteur figé,
//      un geste répond avant la vague des autres états, une vague attend la fin du geste, un moteur caché ne se monte pas sous le doigt.
//  `--prouve` : chaque mutation remet un défaut ; l'audit doit devenir ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const ICI = path.join(__dirname, '..');
const R = process.env.AUDIT_RACINE || ICI;
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

const MUTS = {
  'ext-remonte': ['src/ecransGardes.jsx', "if (d && d.type === 'maj') signaler(); });", "if (d && d.type === 'maj') perimer(); });"],
  'retour-app-remonte': ['src/ecransGardes.jsx', 'cacheA >= 20000) signaler();', 'cacheA >= 20000) perimer();'],
  'publication-remonte': ['src/ecransGardes.jsx', 'if (d && d.k && estPublication(d.k)) { signaler(); publier(); return; }', ''],
  'publication-perdue': ['src/ecransGardes.jsx', '{ signaler(); publier(); return; }', '{ signaler(); return; }'],
  'leger-remonte': ['src/ecransGardes.jsx', 'if (d && d.leger === true) { signaler(); return; }', ''],
  'manque-perdu': ['src/ecransGardes.jsx', "vivant.manques.set(moi + k, { e: ev, f });", ''],
  'manque-en-double': ['src/ecransGardes.jsx', "vivant.manques.delete(k.value);\n    try { m.f(m.e); } catch (_) {}", "try { m.f(m.e); m.f(m.e); } catch (_) {} vivant.manques.delete(k.value);"],
  'lit-cache': ['src/ecransGardes.jsx', 'if (!estCache(vivant)) return f(e);', 'f(e); if (!estCache(vivant)) return undefined;'],
  'fondre-oublie': ['src/ecransGardes.jsx', 'if (a && fondre)', 'if (false)'],
  'saisie-jamais-perimee': ['src/ecransGardes.jsx', 'ici.gen === remontage &&', ''],
  'autre-vendeur': ['src/ecransGardes.jsx', "e.liste = []; e.dernier = null; e.cle = cle; PRETS.clear();", 'e.cle = cle;'],
  'vieux-pas-relu': ['src/ecransGardes.jsx', 'for (const fn of [...vivant.vieux]) vivant.manques.set(fn, { e: null, f: fn });', ';'],
  'pose-rend': ['src/poseEgale.js', '    if (Object.is(n, p) && Object.is(der.current.vu, p)) return;\n', ''],
  'filet-muet': ['src/poseEgale.js', ' && Object.is(der.current.vu, p)', ''],
  'pose-vieille': ['src/poseEgale.js', '    der.current.v = n;\n', ''],
  'ecoute-muette': ['src/ecrans/Comptabilite.jsx', 'const transpMaj = ecouteRattrapee(vivant, () => lireTransp());', 'const transpMaj = () => { if (!cache()) lireTransp(); };'],
  'vague-sous-le-doigt': ['src/ecrans/Comptabilite.jsx', 'if (_moteursCaches <= 0 && t - dernierDoigt() < DOIGT_REPOS_MS', 'if (false && t - dernierDoigt() < DOIGT_REPOS_MS'],
  'geste-attend-tout': ['src/ecrans/Comptabilite.jsx', 'if (_vague[i][0] === set)', 'if (true)'],
  'moteur-sous-le-doigt': ['src/App.jsx', 'const reste = REPOS_DOIGT_MS - (Date.now() - _dernierDoigt);', 'const reste = 0;'],
  'saisie-dite-publication': ['src/clesPublications.js', "'vrm_colis_aposter', 'vrm_colis_prets'", "'vinted_annonce_numeros', 'vrm_colis_aposter', 'vrm_colis_prets'"],
  'onglet-de-site-dans-le-toucher': ['src/App.jsx', 'NAV_ESPACE.aller(site, onglet, (tab, faire, sub) => demanderEcran(tab, faire, site, sub))', 'NAV_ESPACE.aller(site, onglet)'],
  // (31 déc.) l'appel passe par une flèche (l'aperçu de l'écran visé a besoin du site) : elle doit encore appeler demanderEcran.
  'onglet-de-site-fleche-vide': ['src/App.jsx', 'NAV_ESPACE.aller(site, onglet, (tab, faire, sub) => demanderEcran(tab, faire, site, sub))', 'NAV_ESPACE.aller(site, onglet, (tab, faire, sub) => faire())'],
  'onglet-jamais-simple': ['src/App.jsx', "    if (NAV_TACHE.jeton !== jeton) return;\n    noterNavigationSimple(tab);", "    if (NAV_TACHE.jeton !== jeton) return;"],
  'onglet-mal-nomme': ['src/App.jsx', 'redirigerOnglet(c.tab, c.section || null, ONGLETS_DEPLACES).tab, () =>', 'c.tab, () =>'],
  'colonne-dans-le-toucher': ['src/App.jsx', '{ demanderEcran(t.id, () => setTab(t.id)); return; }', '{ noterNavigationSimple(t.id); setTab(t.id); return; }'],
  'retour-remonte': ['src/App.jsx', 'noterNavigationSimple(t); setTabBrut(t);', 'setTabBrut(t);'],
  'leger-pas-dit': ['src/App.jsx', 'ev.detail.leger = true;', ''],
};
const FICHIERS = [...new Set(Object.values(MUTS).map((m) => m[0]))];

if (process.argv.includes('--prouve')) {
  let n = 0; const noms = Object.keys(MUTS).filter((k) => !process.env.MUT || process.env.MUT.split(',').includes(k));
  for (const k of noms) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-fluide-'));
    fs.symlinkSync(path.join(ICI, 'node_modules'), path.join(dir, 'node_modules')); fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
    for (const d of fs.readdirSync(path.join(ICI, 'src'))) if (!FICHIERS.includes('src/' + d) && d !== 'ecrans') fs.symlinkSync(path.join(ICI, 'src', d), path.join(dir, 'src', d));
    fs.mkdirSync(path.join(dir, 'src/ecrans')); for (const f of FICHIERS) fs.copyFileSync(path.join(ICI, f), path.join(dir, f));
    const [f, a, b] = MUTS[k]; const t = fs.readFileSync(path.join(dir, f), 'utf8');
    if (!t.includes(a)) { console.log(`❌ mutation introuvable : ${k}`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(dir, f), t.replace(a, () => b));
    let code = 0; try { execFileSync(process.execPath, [__filename], { stdio: 'pipe', env: { ...process.env, AUDIT_RACINE: dir } }); } catch (e) { code = e.status; }
    console.log(`${code === 1 ? '✅' : '❌'} mutation « ${k} » ⇒ ${code === 1 ? 'ROUGE' : 'pas attrapée (' + code + ')'}`); if (code === 1) n++;
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`\n${n}/${noms.length} mutations attrapées`); process.exit(n === noms.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d != null && d !== '' ? ' — ' + d : '')); };
const sans = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ── La page : deux écrans gardés inventés (A lit, B publie) et un composant à état. ──
const PAGE = `
import React from 'react'; import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom';
import * as G from ${JSON.stringify(path.join(R, 'src/ecransGardes.jsx'))};
import * as P from ${JSON.stringify(path.join(R, 'src/poseEgale.js'))};
const J = window.J = { montages: {}, lectures: [], pub: 0, vieux: 0, rendus: 0 };
window.G = G; window.P = P;
function Ecran({ nom }) {
  const v = G.useVivant();
  React.useState(() => { J.montages[nom] = (J.montages[nom] || 0) + 1; return 0; });
  React.useEffect(() => {
    if (!G.ecouteRattrapee) { const f = (e) => { if (G.estCache(v)) return; J.lectures.push(nom + ':' + e.detail.quoi); }; addEventListener('vrm:ext', f); return () => removeEventListener('vrm:ext', f); }
    const f = G.ecouteRattrapee(v, (e) => { J.lectures.push(nom + ':' + e.detail.quoi + ':' + [].concat(e.detail.uids || e.detail.uid || []).join('+')); }, (e) => e.detail.quoi,
      (a, b) => ({ detail: { ...b.detail, uids: [...new Set([].concat(a.detail.uids || a.detail.uid, b.detail.uid))] } }));
    addEventListener('vrm:ext', f);
    const o1 = v.surPublication(() => { J.pub++; }), o2 = v.surVieux(() => { J.vieux++; });
    return () => { removeEventListener('vrm:ext', f); o1(); o2(); };
  }, [v]);
  return React.createElement('p', { id: 'e-' + nom }, 'Écran ' + nom);
}
let aller, vendeur;
function Coque() { const [t, st] = React.useState('achats'); const [c, sc] = React.useState('v1'); aller = st; vendeur = sc; return React.createElement(G.EcransGardes, { ecran: t, cle: c }, React.createElement(Ecran, { nom: t, key: t })); }
window.transition = React.startTransition; window.dunBloc = flushSync;
window.va = async (t, simple = true) => { if (simple) G.noterNavigationSimple(t); aller(t); await new Promise((k) => setTimeout(k, 60)); };
window.vendeur = async (c) => { vendeur(c); await new Promise((k) => setTimeout(k, 60)); };
window.calme = (ms = 400) => new Promise((k) => setTimeout(k, ms));
window.dire = (n, d) => dispatchEvent(new CustomEvent(n, { detail: d }));
// L'état égal
let poser; function Etat() { const [v, p] = (P.useEtatEgal || (() => [{}, () => {}]))({ a: 1 }); poser = p; J.rendus++; window.valeur = v; return null; }
window.poser = (x) => poser(x);
createRoot(document.getElementById('a')).render(React.createElement(Coque)); createRoot(document.getElementById('b')).render(React.createElement(Etat));
window.pret = true;
`;

(async () => {
  console.log('S — le câblage');
  const C = sans(lire('src/ecrans/Comptabilite.jsx')), A = sans(lire('src/App.jsx')), E = sans(lire('src/ecransGardes.jsx'));
  // Une écoute d'un SIGNAL (window.addEventListener) qui commence par se taire quand l'écran est caché perd ce signal, sauf si elle le note.
  const muettes = [];
  for (const [nom, t] of [['Comptabilite', C], ['App', A]]) for (const m of t.matchAll(/const (\w+) = (?:async )?\(?\w*\)? => \{\s*if \((?:cache\(\)|estCache\(\w+\))\) return;/g)) {
    const suite = t.slice(m.index, m.index + 9000); const ev = new RegExp(`addEventListener\\('([\\w:-]+)', ?${m[1]}\\)`).exec(suite); const signal = ev && ev[1];
    if (signal && !['vrm:vue'].includes(signal)) muettes.push(`${nom} ${signal}`);   // « ouvre cette vue » s'adresse à l'écran montré seul : la noter l'ouvrirait plus tard
  }
  const rattrape = (n) => new RegExp(`addEventListener\\('${n}', ?(\\w+)\\)`, 'g');
  const nonRattrapes = [];
  for (const n of ['vrm:transp-maj', 'vrm:suivis-relire', 'vrm:suivis-manuels', 'vrm:neuf', 'online']) for (const m of C.matchAll(rattrape(n))) {
    const avant = C.slice(Math.max(0, m.index - 14000), m.index); const i = avant.lastIndexOf(`const ${m[1]} = `); const d = i < 0 ? '' : avant.slice(i, i + 700);
    if (!/^const \w+ = ecouteRattrapee\(/.test(d) && !/surRetour|aRelire = true/.test(avant.slice(i)) && /cache\(\)/.test(d)) nonRattrapes.push(n);
  }
  dit(!muettes.length && !nonRattrapes.length && /ecouteRattrapee\(vivant/.test(C), 'S1 aucune écoute d’un écran gardé ne perd un signal (elle le note et le rejoue)', [...muettes, ...nonRattrapes].join(', '));
  const src = lire('src/clesPublications.js'); const cles = [...sans(src).matchAll(/'(v(?:rm|inted)_[a-z0-9_]+)'/g)].map((x) => x[1]);
  const saisies = ['vinted_annonce_numeros', 'vinted_used_numeros', 'vinted_sale_overrides', 'vinted_buyprice_by_num', 'vinted_pairs_lost', 'vinted_txn_link', 'vinted_offvinted_buys', 'vinted_accounts_hidden', 'vrm_comptes_exclus', 'vrm_compta', 'vrm_urssaf_declare', 'vinted_ship_done', 'vinted_pickup_done', 'vinted_retours_recus', 'vrm_lbc_dates', 'vrm_annulees_lui'];
  dit(cles.length > 10 && !cles.some((k) => saisies.includes(k)), 'S2 aucune clé que SON geste écrit n’est dite « publication »', cles.filter((k) => saisies.includes(k)).join(', ') || cles.length + ' clés');
  // Un lecteur FIGÉ : la clé lue une seule fois au montage (`useState(() => load('k'…))`, `useMemo(…, [])`) sans écoute de cette clé dans le fichier.
  const figes = [];
  for (const k of cles) for (const [nom, t] of [['Comptabilite', C], ['App', A]]) for (const m of t.matchAll(new RegExp(`useState\\(\\(\\) => load\\('${k}'`, 'g'))) {
    if (k === 'vrm_geo_cache_v2') continue;   // la mémoire des adresses déjà cherchées : elle ne fait que s'allonger, son écran la complète lui-même
    if (!new RegExp(`(ecouterSauvegarde|useLigneSynchro)\\([^)]*'${k}'|k === '${k}'`).test(t)) figes.push(nom + ' ' + k); void m;
  }
  dit(!figes.length, 'S3 aucune publication n’a de lecteur figé au montage', figes.join(', '));
  const vague = C.slice(C.indexOf('const viderVague'), C.indexOf('const _indexBordsItem'));
  dit(/if \(_moteursCaches <= 0 && t - dernierDoigt\(\) < DOIGT_REPOS_MS && t - _vagueDepuis < VAGUE_RETENUE_MS\)/.test(vague), 'S4 une vague de lectures attend la fin du geste (bornée), jamais redessinée sous le doigt');
  dit(/if \(enGeste\(\)\) \{ for \(let i = 0; i < _vague\.length;\) \{ if \(_vague\[i\]\[0\] === set\)/.test(vague), 'S5 un geste applique d’abord ce qui attend pour SON état, pas la vague entière');
  dit(/const \[v, set\] = useEtatEgal\(init\);/.test(vague) && /return useEtatEgal\(init\);/.test(A), 'S6 les états du moteur et de la coque passent par `useEtatEgal`');
  const mc = A.slice(A.indexOf('function MoteurCache'), A.indexOf('function RepliRetirerAchats('));
  // (29 déc.) Le repos se mesure sur l'horloge MONOTONE (`instantMono`) : `Date.now()` figé ou reculé gardait un doigt « à l'instant » pour toujours.
  dit(/const reste = REPOS_DOIGT_MS - \(instantMono\(\) - _dernierDoigt\); if \(reste > 0\)/.test(mc), 'S7 un moteur caché ne se monte pas pendant qu’on touche, tape ou défile');
  { const ecoute = A.slice(A.indexOf('let _dernierDoigt'), A.indexOf('function MoteurCache'));
    dit(/const instantMono = \(\) => \{[^\n]*performance\.now\(\)/.test(A) && /window\.addEventListener\(ev, \(\) => \{ const t = instantMono\(\);/.test(ecoute) && /const t = instantMono\(\);/.test(vague) && !/Date\.now\(\)/.test(ecoute + mc),
      'S7b le doigt, le moteur caché et la vague lisent la MÊME horloge monotone (jamais Date.now)'); }
  dit(/changementParesseux\(k, avantTxt, r\.v\)\) ev\.detail\.leger = true;/.test(A), 'S8 une publication seulement redatée est annoncée « légère »');
  // Les barres : jamais d'écran calculé DANS le toucher, et chaque toucher dit « simple changement d'onglet ».
  const de = A.slice(A.indexOf('function demanderEcran('), A.indexOf('function ouvrirEntree('));
  dit(/apresLImage\(/.test(de) && (de.match(/noterNavigationSimple\(tab\)/g) || []).length >= 3 && /React\.startTransition\(faire\)/.test(de) && /flushSync\(faire\)/.test(de) && /NAV_TACHE\.montre !== tab/.test(de), 'S9 `demanderEcran` : l’image d’abord, l’écran en tâche interruptible, un filet, un simple changement d’onglet');
  // (31 déc.) Depuis l'aperçu de l'écran visé (v18-fluide, a80344f421), le 3e argument est une flèche qui passe le site :
  // l'appel se lit jusqu'à SA fin de ligne (`…);`), et la flèche doit appeler `demanderEcran(tab, faire, …)`.
  const horsDemande = [...A.matchAll(/NAV_ESPACE\.aller\(site, onglet([^\n]*?)\);/g)].map((m) => m[1]);
  dit(horsDemande.length === 1 && /^, (?:demanderEcran|\(tab, faire, sub\) => demanderEcran\(tab, faire, site, sub\))/.test(horsDemande[0]) && /if \(demander\) \{ const v = c\.reglagesSite \? \{ tab: 'settings', sub: null \} : redirigerOnglet\(c\.tab, c\.section \|\| null, ONGLETS_DEPLACES\); demander\(v\.tab, \(\) => NAV_ESPACE\.aller\(site, o\.id\), v\.sub\); return; \}/.test(A), 'S10 un onglet d’un site (Vinted, eBay) passe par `demanderEcran` : l’écran gardé revient, le toucher répond', horsDemande.join(' | '));
  dit(/\{ demanderEcran\(t\.id, \(\) => setTab\(t\.id\)\); return; \}/.test(A), 'S11 la colonne de l’ordinateur aussi');
  dit(/noterNavigationSimple\(t\); setTabBrut\(t\);/.test(A) && /noterNavigationSimple\(dernierN1Ref\.current \|\| 'journee'\); setTab\(/.test(A), 'S12 « ‹ » et le retour du téléphone reprennent l’écran gardé');
  void E;

  console.log('G — les écrans gardés, exécutés');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'v18-page-')); const entree = path.join(tmp, 'e.jsx'); fs.writeFileSync(entree, PAGE);
  const { build } = require(path.join(ICI, 'node_modules', 'esbuild'));
  let js = ''; try { const r = await build({ entryPoints: [entree], bundle: true, write: false, format: 'iife', jsx: 'automatic', loader: { '.js': 'jsx' }, define: { 'process.env.NODE_ENV': '"production"' }, nodePaths: [path.join(ICI, 'node_modules')], logLevel: 'silent' }); js = r.outputFiles[0].text; } catch (e) { dit(false, 'G0 les modules se regroupent', String(e.message).slice(0, 200)); }
  if (js) {
    const { chromium } = require(path.join(ICI, 'node_modules', 'playwright'));
    const nav = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--no-sandbox'] });
    const ouvrir = async () => { const pg = await nav.newPage(); await pg.route('**/*', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><main id="a"></main><div id="b"></div>' })); await pg.goto('http://banc.test/'); await pg.addScriptTag({ content: js }); await pg.waitForFunction(() => window.pret && document.getElementById('e-achats')); await pg.evaluate(() => calme(60)); return pg; };
    try {
      let pg = await ouvrir();
      const jouer = (f, a) => pg.evaluate(f, a);
      // Un aller-retour, avec `pendant` joué écran caché.
      const tour = async (pendant, a) => jouer(async ([src, x]) => { const m0 = J.montages.achats; await va('ventes'); J.lectures.length = 0; J.pub = 0; J.vieux = 0; await (0, eval)('(' + src + ')')(x); await calme(80); const cache = J.lectures.filter((l) => /^achats/.test(l)).length; await va('achats'); const la = !!document.getElementById('e-achats'); await calme(500); return { remonte: J.montages.achats - m0, cache, la, lectures: J.lectures.filter((l) => /^achats/.test(l)), pub: J.pub, vieux: J.vieux }; }, [String(pendant), a]);
      let r = await tour(() => {});
      dit(r.remonte === 0 && r.la, 'G1 rien n’a changé : le même écran revient, sans remontage', JSON.stringify(r));
      r = await tour(() => { dire('vrm:ext', { type: 'maj', quoi: 'ventes', uid: '1' }); dire('vrm:ext', { type: 'maj', quoi: 'ventes', uid: '1' }); dire('vrm:ext', { type: 'maj', quoi: 'ventes', uid: '2' }); dire('vrm:ext', { type: 'maj', quoi: 'achats', uid: '3' }); });
      dit(r.remonte === 0, 'G2 un signal de l’extension ne remonte plus l’écran', `${r.remonte} remontage(s)`);
      dit(r.cache === 0, 'G3 caché, il ne lit rien', r.cache);
      dit(r.lectures.length === 2 && r.lectures.includes('achats:ventes:1+2') && r.lectures.includes('achats:achats:3'), 'G4 à son retour, il relit ce qu’il a manqué : une fois par sorte, aucun compte perdu', r.lectures.join(' '));
      r = await tour(() => { dire('vrm:transp-maj'); dire('vrm:suivis-manuels'); });
      dit(r.remonte === 0, 'G5 un état relu chez le transporteur, un suivi ajouté : l’écran revient tel quel', `${r.remonte} remontage(s)`);
      r = await tour(() => { dire('vrm:save', { k: 'vrm_stock_vendus', inchange: false }); dire('vrm:save', { k: 'vrm_colis_aposter', inchange: false }); dire('vrm:save', { k: 'vrm_colis_retirer', distant: true }); });
      dit(r.remonte === 0 && r.pub === 1, 'G6 une publication d’un autre écran : pas de remontage, redessiné UNE fois', JSON.stringify([r.remonte, r.pub]));
      r = await tour(() => { dire('vrm:save', { k: 'vrm_autre_date', inchange: false, leger: true }); dire('vrm:save', { k: 'vrm_captes_vus' }); dire('vrm:save', { k: 'vrm_robot_guide', distant: true }); });
      dit(r.remonte === 0, 'G7 une valeur seulement redatée, la mémoire du robot : rien ne remonte', `${r.remonte} remontage(s)`);
      r = await tour(() => { const vraie = Date.now; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); Date.now = () => vraie() + 30000; Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); Date.now = vraie; });
      dit(r.remonte === 0, 'G8 revenir sur l’app après 30 s ne remonte plus les écrans gardés', `${r.remonte} remontage(s)`);
      r = await tour(() => { const v = Date.now; const d = 15 * 60000; Date.now = () => v() + d; });
      dit(r.remonte === 0 && r.vieux === 1, 'G9 caché plus de 10 min : montré tout de suite, puis relu en entier', JSON.stringify([r.remonte, r.vieux]));
      await pg.close(); pg = await ouvrir();
      for (const [k, d] of [['vinted_buyprice_by_num', {}], ['vinted_annonce_numeros', { distant: true }], ['vrm_comptes_exclus', {}]]) {
        r = await tour((x) => { dire('vrm:save', { k: x[0], inchange: false, ...x[1] }); }, [k, d]);
        dit(r.remonte === 1, `G10 SA saisie (${k}) remonte l’écran : jamais périmé`, `${r.remonte} remontage(s)`);
      }
      r = await jouer(async () => { const m0 = J.montages.achats; await va('ventes'); await va('achats', false); return J.montages.achats - m0; });
      dit(r === 1, 'G11 un lien (pas la barre) remonte l’écran : il lit sa demande', r);
      r = await jouer(async () => { await va('ventes'); const m0 = J.montages.achats, v0 = J.montages.ventes; await vendeur('v2'); const seul = document.querySelectorAll('[id^=e-]').length; await va('achats'); return { a: J.montages.achats - m0, v: J.montages.ventes - v0, seul }; });
      dit(r.a === 1 && r.v === 1 && r.seul === 1, 'G12 un autre vendeur : aucun écran gardé du précédent ne revient', JSON.stringify(r));

      console.log('P — une pose égale ne rend rien');
      // Juste après un vrai changement : React, lui, rend encore une fois pour une valeur identique (sa file n'est pas encore vide).
      r = await jouer(async () => { poser({ a: 5 }); await calme(60); const n0 = J.rendus; poser((p) => ({ ...p })); await calme(60); const n = J.rendus - n0; poser({ a: 1 }); await calme(60); poser({ a: 1 }); await calme(60); return n; });
      dit(r === 0, 'P0 une pose égale juste après un changement : aucun rendu', `${r} rendu(s)`);
      r = await jouer(async () => { await calme(30); const n0 = J.rendus; poser({ a: 1 }); poser((p) => ({ ...p })); poser((p) => p); await calme(60); return J.rendus - n0; });
      dit(r === 0, 'P1 trois poses au même contenu : aucun rendu', `${r} rendu(s)`);
      r = await jouer(async () => { const n0 = J.rendus; poser((p) => ({ a: p.a + 1 })); poser((p) => ({ a: p.a + 1 })); poser((p) => ({ a: p.a * 10 })); await calme(60); return { v: valeur.a, n: J.rendus - n0 }; });
      dit(r.v === 30 && r.n >= 1, 'P2 des poses en chaîne : chacune voit la précédente, l’ordre est gardé', JSON.stringify(r));
      r = await jouer(async () => { poser({ a: 7 }); poser({ a: 30 }); await calme(60); return valeur.a; });
      dit(r === 30, 'P3 une pose qui revient à la valeur montrée est la dernière gagnante', r);
      // (1er janv. 2027) Le filet d'un onglet (src/App.jsx `allerA`) redemande d'un bloc ce qu'une transition retarde : la même valeur, pas encore AFFICHÉE.
      r = await jouer(async () => { window.transition(() => poser({ a: 41 })); window.dunBloc(() => poser({ a: 41 })); const v = valeur.a; await calme(60); poser({ a: 30 }); await calme(60); return v; });
      dit(r === 41, 'P4 une valeur demandée en transition puis redemandée d’un bloc s’affiche tout de suite (le filet des onglets)', r);
      await pg.close();
    } catch (e) { dit(false, 'la page répond', String(e.message).split('\n')[0]); }
    await nav.close();
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\naudit-v18-fluide : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
