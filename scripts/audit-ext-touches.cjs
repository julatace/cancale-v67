// ════════════════════════════════════════════════════════════════════════════
//  « AMÉLIORE LE DESIGN DE L'EXTENSION, EN ACCORD AVEC VRM » — LES TOUCHES, LE MOUVEMENT, LES CARTES D'AUTOMATISATION (23 déc.)
//
//  Julien (23 déc.) : « améliore le design de l'extension, avec des beaux boutons, tout parfaitement fait, en accord avec VRM » et
//  « que visuellement on comprenne tout, que l'on puisse bien faire toutes les automatisations ». L'extension prend ce que l'app
//  a posé le même jour : les touches de couleur (src/natif/touches-couleur.css), le mouvement (src/natif/mouvement-v5.css) et
//  l'écran Automatisations (une carte par automatisation, les mêmes mots). On EXÉCUTE vrm-ui.js (vm) et on lit vrm-badge.js :
//   T1. les trois teintes sont celles de l'app, en sombre et en clair (sauge, glacier, sable) ; la feuille n'écrit aucune autre
//       couleur (ni orange, ni violet, ni rouge) ;
//   T2. une teinte n'est JAMAIS un aplat : aucune `background`/`background-color` posée à var(--t-*) hors d'un point (`.point`) ;
//       les diodes passent par un dégradé de 3–4 px ; aucun fond de carte, aucun bouton plein ;
//   T3. le mouvement suit les cinq règles : aucune courbe `linear`/`ease` nue, durées entre 140 et 300 ms, aucune keyframe qui
//       part d'une opacité nulle (le contenu est lisible dès la 1re image), et `prefers-reduced-motion: reduce` neutralise tout ;
//   T4. la feuille est posée APRÈS les couleurs de l'app dans chaque racine (`couleursApp`) ;
//   T5. les cartes d'automatisation : chaque nom et chaque phrase recopiés de l'app (acx_* = ac.a.<cle>.t / .court de
//       src/i18n/langues/<l>/automatismesClairs.js, les 5 langues) ; « Vendu ailleurs » est un groupe, dans l'ordre de l'app ;
//       chaque carte porte son état (`data-etat` : on · off · pas-su · pause) et « Régler » ; l'interrupteur garde l'attribut
//       de l'ancien bouton (même chemin d'écriture, même confirmation).
//  §6.1 : `--racine <arbre d'avant>` ⇒ rouge. `--prouve` : chaque mutation (une règle réaffaiblie) ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };

// ── LES MOTS DES CARTES : une COPIE de l'app, refabriquée par `--recopie` (CLAUDE.md §5 : jamais modifiée à la main) ──────────
//  clé de l'extension → clé de src/i18n/langues/<l>/*.js (première valeur trouvée ; `{nb}` devient `{n}`) ; une clé que l'app n'a
//  pas encore (acc.* de parametres-coherence) garde la valeur posée et n'est pas jugée tant que l'app ne l'a pas.
const CLES_CARTES = { favoris: 'favorisAuto', lot: 'lotFavoris', offres: 'offres', paliers: 'paliers', relance: 'relanceOffres', baisse: 'baisse', bordereau: 'bordereau', msgVente: 'msgVente', msgEvaluation: 'msgEvaluation', eval5: 'eval5' };
const COPIES = Object.assign({},
  ...Object.entries(CLES_CARTES).map(([x, c]) => ({ [`acx_t_${x}`]: [`ac.a.${c}.t`], [`acx_c_${x}`]: [`ac.a.${c}.court`] })),
  { ag6_ailleurs: ['ac.g.ailleurs'], acx_regler: ['acc.regler'], acx_fait_jour: ['acc.faitJour'], acx_on: ['ac.f.allume'], acx_toujours: ['ac.v.toujours'],
    acx_pause_precieux: ['autoT.arret', 'autoRaison.compte_precieux'] });
const LANGS = ['fr', 'en', 'es', 'it', 'de'];
function motsApp(l) {
  const dir = path.join(__dirname, '..', 'src', 'i18n', 'langues', l);
  let tout = '';
  try { for (const f of fs.readdirSync(dir).sort((a, b) => (a === 'automatismesClairs.js' ? -1 : b === 'automatismesClairs.js' ? 1 : a < b ? -1 : 1))) if (f.endsWith('.js')) tout += fs.readFileSync(path.join(dir, f), 'utf8') + '\n'; } catch (_) { return () => null; }
  return (k) => {
    const e = k.replace(/\./g, '\\.');
    let m = new RegExp(`"${e}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(tout);
    if (!m) m = new RegExp(`"${e}"\\s*:\\s*\\{[^}]*"other"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`).exec(tout);
    return m ? JSON.parse('"' + m[1] + '"').replace(/\{nb\}/g, '{n}') : null;
  };
}
function valeurApp(cleExt, l, lire) {
  const src = COPIES[cleExt]; if (!src) return null;
  if (cleExt === 'acx_pause_precieux') { const a = lire(src[0]), r = lire(src[1]); return a && r ? a.replace('{raison}', r) : null; }
  return lire(src[0]);
}
if (args.includes('--recopie')) {
  const p = path.join(__dirname, '..', 'vinted-sync-extension', 'vrm-ui.js');
  let t = fs.readFileSync(p, 'utf8'), n = 0;
  const L = Object.fromEntries(LANGS.map((l) => [l, motsApp(l)]));
  const q = (v) => "'" + String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
  for (const k of Object.keys(COPIES)) {
    const re = new RegExp(`^(    ${k}: \\{ )fr: [^\\n]*\\},$`, 'm');
    const m = re.exec(t); if (!m) { console.log(`❌ ${k} : ligne introuvable dans vrm-ui.js`); process.exit(1); }
    const vals = LANGS.map((l) => valeurApp(k, l, L[l]));
    if (vals.some((v) => v == null)) { console.log(`·  ${k} : l'app ne l'a pas (encore) — gardée`); continue; }
    const ligne = `    ${k}: { ${LANGS.map((l, i) => `${l}: ${q(vals[i])}`).join(', ')} },`;
    if (ligne !== m[0]) { t = t.replace(m[0], ligne); n++; console.log(`✏️  ${k}`); }
  }
  fs.writeFileSync(p, t);
  console.log(`\n✅ --recopie : ${n} clé(s) refabriquée(s) depuis l'app`);
  process.exit(0);
}

if (args.includes('--prouve')) {
  const MUT = [
    ['le glacier devient bleu vif', 'vrm-ui.js', (t) => t.replace("--t-glacier:#9BD1E1;", "--t-glacier:#0A84FF;")],
    ['une teinte en aplat de carte', 'vrm-ui.js', (t) => t.replace(".carte[data-grand].carte .au6-li.au8 { position: relative; display: block; padding: 0; border: 0; border-radius: 22px; background: var(--n-carte); }", ".carte[data-grand].carte .au6-li.au8 { position: relative; display: block; padding: 0; border: 0; border-radius: 22px; background: var(--t-sauge); }")],
    ['un mouvement linéaire', 'vrm-ui.js', (t) => t.replace("animation: vrm-m-monte 240ms var(--m-sortie) both;", "animation: vrm-m-monte 240ms linear both;")],
    ['une entrée de 600 ms', 'vrm-ui.js', (t) => t.replace("--m-moyen: 220ms;", "--m-moyen: 600ms;")],
    ['plus de mouvement réduit', 'vrm-ui.js', (t) => t.replace("@media (prefers-reduced-motion: reduce) {\n    .vu-btn, .carte[data-grand].carte :is(", "@media (min-width: 99999px) {\n    .vu-btn, .carte[data-grand].carte :is(")],
    ['la feuille posée avant les couleurs', 'vrm-ui.js', (t) => t.replace("racine.appendChild(tt);", "racine.insertBefore(tt, racine.firstChild);")],
    ['un nom qui n’est plus celui de l’app', 'vrm-ui.js', (t) => t.replace("acx_t_offres: { fr: 'Accepter les offres'", "acx_t_offres: { fr: 'Offres automatiques'")],
    ['la carte sans son état', 'vrm-badge.js', (t) => t.replace('data-auto-etat="${et.k}"', 'data-auto-x="${et.k}"')],
    ['« Automatismes » revient', 'vrm-ui.js', (t) => t.replace('(dans VRM → Automatisations)', '(dans VRM → Automatismes)')],
    ['l’état dit deux fois (la ligne répète l’interrupteur)', 'vrm-ui.js', (t) => t.replace('.au8:has(.sw7) .au8-et[data-simple] { visibility: hidden; }', '.au8:has(.sw7) .au8-et[data-simple] { visibility: visible; }')],
    ['« Vendu ailleurs » rangé dans l’après-vente', 'vrm-badge.js', (t) => t.replace("const AUTO_GROUPES_ORDRE6 = ['favoris', 'offres', 'baisse', 'ailleurs', 'apresvente'];", "const AUTO_GROUPES_ORDRE6 = ['favoris', 'offres', 'baisse', 'apresvente'];")],
  ];
  let bon = 0;
  for (const [nom, f, m] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'touches-'));
    fs.mkdirSync(path.join(tmp, 'vinted-sync-extension'));
    for (const x of ['vrm-ui.js', 'vrm-badge.js']) fs.copyFileSync(path.join(EXT, x), path.join(tmp, 'vinted-sync-extension', x));
    const p = path.join(tmp, 'vinted-sync-extension', f), avant = fs.readFileSync(p, 'utf8'), apres = m(avant);
    if (apres === avant) { console.log(`❌ mutation « ${nom} » : introuvable`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, apres);
    const r = require('child_process').spawnSync(process.execPath, [__filename, '--racine', tmp], { encoding: 'utf8' });
    if (r.status === 1) { bon++; console.log(`✅ mutation « ${nom} » ⇒ rouge`); } else console.log(`❌ mutation « ${nom} » non détectée`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(bon === MUT.length ? `\n✅ audit-ext-touches --prouve : ${bon}/${MUT.length}` : `\n❌ audit-ext-touches --prouve : ${bon}/${MUT.length}`);
  process.exit(bon === MUT.length ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 600) : ''}`); } };

let U = null;
try {
  const ctx = { console, navigator: { language: 'fr' }, chrome: { i18n: { getUILanguage: () => 'fr' }, runtime: {} }, location: { hostname: 'banc' } };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(lire('vrm-ui.js'), ctx);
  U = ctx.VRM_UI;
} catch (e) { U = null; }
const CSS = (U && U.CSS_TOUCHES) || '';
const sansCom = CSS.replace(/\/\*[\s\S]*?\*\//g, '');

console.log('\nT1. Les trois teintes de l’app, sombre et clair ; aucune autre couleur');
// La vérité est le fichier de l'app quand il est dans l'arbre ; tant que sa branche (offres-v3) n'est pas fusionnée, ses valeurs du
// 23 déc. recopiées ici (src/natif/touches-couleur.css, en-tête : sauge #9ED7B5 / #29734E, glacier #9BD1E1 / #1D6E82, sable #DAC593 / #6E6418).
let APP = '';
try { APP = fs.readFileSync(path.join(__dirname, '..', 'src', 'natif', 'touches-couleur.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''); } catch (_) {
  APP = ':root { --t-sauge: #29734E; --t-glacier: #1D6E82; --t-sable: #6E6418; } :root[data-theme="dark"] { --t-sauge: #9ED7B5; --t-glacier: #9BD1E1; --t-sable: #DAC593; }';
  console.log('  (src/natif/touches-couleur.css pas encore dans cet arbre : valeurs du 23 déc. recopiées)');
}
const tirer = (txt, sel) => { const i = txt.indexOf(sel); if (i < 0) return {}; const f = txt.indexOf('}', i); const o = {}; for (const m of txt.slice(i, f).matchAll(/--t-(sauge|glacier|sable)\s*:\s*(#[0-9A-Fa-f]{6})/g)) o[m[1]] = m[2].toUpperCase(); return o; };
const appClair = tirer(APP, ':root {'), appSombre = tirer(APP, ':root[data-theme="dark"]');
const ext = (nom) => { const m = new RegExp(`const ${nom} = '([^']+)'`).exec(lire('vrm-ui.js')); const o = {}; if (m) for (const x of m[1].matchAll(/--t-(sauge|glacier|sable):(#[0-9A-Fa-f]{6})/g)) o[x[1]] = x[2].toUpperCase(); return o; };
const exS = ext('TOUCHES_SOMBRE'), exC = ext('TOUCHES_CLAIR');
dit(!!CSS, 'vrm-ui.js exécuté : la feuille des touches existe (VRM_UI.CSS_TOUCHES)');
dit(Object.keys(appSombre).length === 3 && JSON.stringify(exS) === JSON.stringify(appSombre), 'sombre : sauge, glacier, sable = l’app', JSON.stringify({ ext: exS, app: appSombre }));
dit(Object.keys(appClair).length === 3 && JSON.stringify(exC) === JSON.stringify(appClair), 'clair : sauge, glacier, sable = l’app', JSON.stringify({ ext: exC, app: appClair }));
const autres = Array.from(sansCom.matchAll(/#[0-9A-Fa-f]{6}\b|#[0-9A-Fa-f]{3}\b|rgba?\([^)]*\)/g)).map((m) => m[0].toUpperCase()).filter((c) => !Object.values(appSombre).concat(Object.values(appClair)).includes(c));
dit(!!CSS && !autres.length, 'la feuille n’écrit aucune autre couleur (ni orange, ni violet, ni rouge)', autres.join(' '));

console.log('\nT2. Une teinte n’est jamais un aplat');
const regles = Array.from(sansCom.matchAll(/([^{}]+)\{([^{}]*)\}/g)).map((m) => ({ sel: m[1].trim(), corps: m[2] }));
const aplats = regles.filter((r) => /background(-color)?\s*:\s*var\(--t-/.test(r.corps) && !/^\.vu-racine \.point\.(ok|geste)$/.test(r.sel)).map((r) => r.sel.slice(0, 90));
dit(!!CSS && !aplats.length, 'aucun fond posé à une teinte hors du point d’état de la fenêtre', aplats.join(' · '));
const diodes = regles.filter((r) => /var\(--t-d\)/.test(r.corps) && /radial-gradient/.test(r.corps));
dit(diodes.length >= 2 && diodes.every((r) => /var\(--t-d\) 0 [34]px/.test(r.corps)), 'les diodes : un dégradé de 3–4 px (jamais une pastille pleine)', diodes.length);

console.log('\nT3. Le mouvement : jamais linéaire, 140–300 ms, lisible à la 1re image, rien sous le mouvement réduit');
const enMouvement = sansCom.split('@media (prefers-reduced-motion: reduce)')[0];
const nus = Array.from(enMouvement.matchAll(/\b(linear|ease|ease-in|ease-out|ease-in-out)\b(?![-(])/g)).map((m) => m[0]);
dit(!!CSS && !nus.length, 'aucune courbe linéaire ou « ease » nue', nus.join(' '));
const durees = Array.from(enMouvement.matchAll(/\b(\d{2,4})ms\b/g)).map((m) => +m[1]).filter((d) => d > 100);
dit(durees.length > 0 && durees.every((d) => d >= 140 && d <= 300), 'durées entre 140 et 300 ms', durees.join(','));
const kf = Array.from(sansCom.matchAll(/@keyframes\s+[\w-]+\s*\{\s*from\s*\{([^}]*)\}/g)).map((m) => m[1]);
dit(kf.length >= 1 && kf.every((c) => !/opacity\s*:\s*0(\.0*)?\s*[;}]?/.test(c)), 'aucune keyframe ne part d’une opacité nulle', kf.join(' | '));
const reduit = (/@media \(prefers-reduced-motion: reduce\) \{([\s\S]*?)\n  \}/.exec(sansCom) || [])[1] || '';
dit(/animation:\s*none !important/.test(reduit) && /transition:\s*none !important/.test(reduit) && /\.au8/.test(reduit) && /\.conf5/.test(reduit), 'prefers-reduced-motion : animations et transitions neutralisées (cartes et confirmations comprises)');

console.log('\nT4. Posée APRÈS les couleurs de l’app, dans chaque racine');
const UIsrc = lire('vrm-ui.js');
const ca = (/function couleursApp\(racine\) \{([\s\S]*?)\n  \}/.exec(UIsrc) || [])[1] || '';
dit(/racine\.appendChild\(st\);[\s\S]*CSS_TOUCHES[\s\S]*racine\.appendChild\(tt\);/.test(ca), '`couleursApp` : les couleurs, puis les touches (appendChild, dans cet ordre)');

console.log('\nT5. Les cartes d’automatisation : les mots et l’ordre de l’app, l’état, « Régler »');
const BADGE = lire('vrm-badge.js');
const ecarts = [];
const M = (U && U.MOTS) || {};
for (const l of LANGS) {
  const lireL = motsApp(l);
  for (const k of Object.keys(COPIES)) {
    const v = valeurApp(k, l, lireL);
    const obligatoire = /^acx_[tc]_/.test(k) || k === 'ag6_ailleurs';
    if (v == null) { if (obligatoire) ecarts.push(`${l} ${k} : absent de l’app`); continue; }
    const e = M[k] && M[k][l];
    if (e !== v) ecarts.push(`${l} ${k} « ${e} » ≠ app « ${v} »`);
  }
}
dit(!!U && !ecarts.length, 'chaque mot des cartes = celui de l’app, clé à clé, 5 langues (refabriqués par --recopie, jamais à la main)', ecarts.slice(0, 8).join(' · '));
const ordre = (/const AUTO_GROUPES_ORDRE6 = \[([^\]]*)\]/.exec(BADGE) || [])[1] || '';
dit(ordre.replace(/\s|'/g, '') === 'favoris,offres,baisse,ailleurs,apresvente' && /ailleurs: \['retirer'\]/.test(BADGE), 'les groupes dans l’ordre de l’app (favoris · offres · prix · vendu ailleurs · après-vente)', ordre);
const ordreOffres = (/offres: \[([^\]]*)\],\n\s*baisse:/.exec(BADGE) || [])[1] || '';
dit(/^'offres', 'paliers', 'relance'/.test(ordreOffres), 'dans « Offres » : accepter, paliers, relance d’abord (l’ordre de l’app)', ordreOffres);
dit(/<li class="tu17-t" data-tu17="\$\{x\.id\}" data-auto-rangee="\$\{x\.id\}" data-auto-etat="\$\{et\.k\}"/.test(BADGE) && /const etat17 = \(x\) => [^\n]*: autoEtat8\(x\)\)/.test(BADGE) && /function autoEtat8\(x\)/.test(BADGE) && /k: 'pas-su', t: '—'/.test(BADGE) && /TU\('acx_regler'\)/.test(BADGE), 'chaque carte porte son état (on · off · pas-su · pause ; pas lu ⇒ « — ») et « Régler »');
// (24 déc., parametres-coherence) L'écran s'appelle « Automatisations » partout : aucun texte fr des MOTS ne dit « Automatisme(s) ».
{ const vieux = [...UIsrc.matchAll(/\bfr: (["'])((?:(?!\1).)*)\1/g)].map((m) => m[2]).filter((t) => /\bAutomatismes?\b/.test(t));
  dit(!vieux.length, 'un seul mot : « Automatisations », jamais « Automatismes » dans un texte fr', vieux.slice(0, 3)); }
// (24 déc.) L'état n'est dit qu'UNE fois : « Allumé / Éteint » tout court se tait quand l'interrupteur est là ; une carte SANS
// interrupteur (Réponses rapides) garde sa ligne — sinon rien ne dirait son état.
dit(/\.au8:has\(\.sw7\) \.au8-et\[data-simple\] \{ visibility: hidden; \}/.test(UIsrc) && /k: 'off', t: TU\('acx_off'\), simple: true/.test(BADGE) && !/k: 'pause'[^}]*simple: true/.test(BADGE), 'l’état dit une fois : l’interrupteur, la ligne seulement pour ajouter (arrêt et raison, fait aujourd’hui)');
const sw = (/function autoSwitch6\(x\) \{([\s\S]*?)\n  \}/.exec(BADGE) || [])[1] || '';
dit(/data-rf-auto/.test(sw) && /data-ra-bascule=/.test(sw) && /data-bm-bascule=/.test(sw), 'l’interrupteur garde l’attribut de l’ancien bouton (même écriture, même confirmation)');

console.log(ko ? `\n❌ audit-ext-touches : ${ok} verts, ${ko} rouge(s)` : `\n✅ audit-ext-touches : ${ok} verts`);
process.exit(ko ? 1 : 0);
