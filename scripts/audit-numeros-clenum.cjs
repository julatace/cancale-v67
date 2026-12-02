// ════════════════════════════════════════════════════════════════════════════
//  GARDIEN — FAMILLE « DEUX N° SE COMPARENT PAR cleNum » (11 nov., familles de l'app)
//  §5 : l'identité d'un N° est `cleNum` (majuscules, sans espace ni tiret, « 007 » = « 7 »,
//  et depuis le 2 déc. — Julien : « oui, fais tout bien » — « B007 » = « B 7 » = « b7 » = « B7 » :
//  préfixe de lettres + partie numérique sans zéros en tête ; un N° sans chiffres reste tel quel).
//  Comparer deux N° par `String(a) === String(b)` ou par `.trim().toLowerCase()` rate
//  « 07 » contre « 7 » : la paire n'est plus vue vendue, rangée, au garage.
//   0. la RÈGLE elle-même, sur une batterie de cas écrite ici (api/_lib/numerotation.js) ;
//   T. TOUTES les copies de la règle trouvées par leur nom dans src/, api/, vinted-sync-extension/
//      (cleNum*, cleN, cleNumero*, cleDefaut, cleNumDefaut, cleNumStock…) rendent la batterie ;
//      le VRAI background.js exécuté (scripts/_fond-vm.cjs) aussi ; aucune forme ancienne
//      (« 007 » = « 7 » sans les lettres) ne reste dans le code (cliquet à zéro) ;
//   A. les copies locales de `cleNum` (modules chargés seuls par d'autres audits) et celle
//      d'App.jsx rendent EXACTEMENT celle de api/_lib/numerotation.js ;
//   B. les règles corrigées, exécutées (reprise du N°, annulée chez toi, garage) ;
//   C. aucune comparaison `String(…num…) === String(…num…)` ni `a.num === b.num` dans src/
//      (liste blanche NOMMÉE) ; le motif `….trim().toLowerCase()` sur un N° ne peut que
//      diminuer (cliquet).
//    node scripts/audit-numeros-clenum.cjs            → contrôle
//    node scripts/audit-numeros-clenum.cjs --prouve   → chaque mutation doit faire rougir
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const os = require('os');
const { spawnSync } = require('child_process');
const { sansCommentaires, fichiers, extraire } = require('./_mutations-gardien.cjs');
// (2 déc.) Comme `prouver` de _mutations-gardien, mais l'arbre muté porte AUSSI vinted-sync-extension/ (le vrai
// background.js est exécuté par la section T).
function prouver(script, MUT, R) {
  let tues = 0;
  for (const [nom, fichier, de, vers] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-mut-'));
    try {
      for (const d of ['api', 'src', 'scripts', 'vinted-sync-extension', 'supabase']) fs.cpSync(path.join(R, d), path.join(tmp, d), { recursive: true, filter: (x) => !/node_modules|\/fx\/|\.zip$/.test(x) });
      try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
      fs.writeFileSync(path.join(tmp, 'package.json'), fs.readFileSync(path.join(R, 'package.json')));
      const f = path.join(tmp, fichier);
      const txt = fs.readFileSync(f, 'utf8');
      if (!txt.includes(de)) { console.log(`❌ mutation « ${nom} » : texte à réaffaiblir introuvable dans ${fichier} (mettre la mutation à jour)`); continue; }
      fs.writeFileSync(f, txt.replace(de, vers));
      const r = spawnSync('node', [path.join(tmp, 'scripts', path.basename(script))], { encoding: 'utf8', env: { ...process.env, VRM_RACINE: tmp } });
      const rouges = ((r.stdout || '').match(/^❌/mg) || []).length;
      console.log(`${rouges ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${rouges ? '' : ' — LA MUTATION SURVIT'}`);
      if (rouges) tues++;
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  console.log(`\n${tues}/${MUT.length} mutations tuées`);
  return tues === MUT.length;
}
const NOUVEAU = " else s = s.replace(/^([A-Z]+)0+(?=\\d+$)/, '$1');";

const R = process.env.VRM_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['reprise du N° en majuscules seulement', 'src/repriseNumero.js', "const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\\s\\-_.]/g, ''); if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));" + NOUVEAU + " return s; };", "const cleNum = (v) => String(v == null ? '' : v).trim().toUpperCase();"],
    // (2 déc.) « B007 » ≠ « B7 » retrouvé à UN endroit ⇒ rouge : la règle, une copie de l'app, le fond, Leboncoin, le serveur.
    ['règle : B007 redevient ≠ B7', 'api/_lib/numerotation.js', "  if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));" + NOUVEAU, "  if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));"],
    ['App.jsx : B007 ≠ B7', 'src/App.jsx', "  if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));" + NOUVEAU + "\n  return s;\n};", "  if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));\n  return s;\n};"],
    ['copie locale (stockJournee) : B007 ≠ B7', 'src/stockJournee.js', ":s.replace(/^([A-Z]+)0+(?=\\d+$)/,'$1');};", ":s;};"],
    ['copie des recherches (0* gourmand → aucun)', 'src/recherchePhrase.js', "const m = /^([A-Z]+)0*(\\d+)$/.exec(s); if (m) s = m[1] + m[2];", "const m = null;"],
    ['extension (fond) : cleNum B007 ≠ B7', 'vinted-sync-extension/background.js', "function cleNum(v) {\n  let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\\s\\-_.]/g, '');\n  if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));" + NOUVEAU, "function cleNum(v) {\n  let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\\s\\-_.]/g, '');\n  if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));"],
    ['extension (Leboncoin) : VRM-B007 ≠ B7', 'vinted-sync-extension/lbc.js', "let s = m[1].toUpperCase(); if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));" + NOUVEAU, "let s = m[1].toUpperCase(); if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));"],
    ['base (052) : B007 ≠ B7', 'supabase/migrations/052-cle-num-lettres.sql', "                      when s ~ '^[A-Z]+0+[0-9]+$' then regexp_replace(s, '^([A-Z]+)0+([0-9])', '\\1\\2')\n", ''],
    ['serveur eBay : B007 ≠ B7', 'api/ebay.js', "  if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));" + NOUVEAU, "  if (/^\\d+$/.test(s)) s = String(parseInt(s, 10));"],
    ['photo partagée : N° comparés en texte brut', 'src/ecrans/Comptabilite.jsx', "if (m[pk]) { if (cleNum(numeros[m[pk]].numero) !== cleNum(numeros[k].numero)) dup.add(pk); }", "if (m[pk]) { if (String(numeros[m[pk]].numero) !== String(numeros[k].numero)) dup.add(pk); }"],
    ['garage : N° en minuscules', 'src/ecrans/Comptabilite.jsx', "    const si = arr.findIndex(v => v != null && cleNum(v) === target);", "    const si = arr.findIndex(v => v != null && String(v).trim().toLowerCase() === String(target).toLowerCase() && String(v).trim().toLowerCase() === String(v).trim().toLowerCase());"],
    ['fil unique : N° comparés en texte brut', 'src/filUnique.js', "else if (A.num && cleNum(A.num) === cleNum(B.num) && ", "else if (A.num && A.num === B.num && "],
    ['annulée chez toi : clé par défaut sans cleNum', 'src/annuleesChezToi.js', "const k = typeof cle === 'function' ? cle : cleNum;", "const k = typeof cle === 'function' ? cle : (n) => String(n == null ? '' : n).trim().toUpperCase();"],
  ];
  process.exit(prouver(__filename, MUT, R) ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const ECHANTILLON = ['007', '7', 'B 12', 'b12', 'B-12', 'AB_125', 'ab.125', ' 42 ', '', null, undefined, 'B007', 0, '00', 'N°7'];

(async () => {
  let ref = null;
  try { ref = (await import('file://' + path.join(R, 'api', '_lib', 'numerotation.js'))).cleNum; } catch (e) { dit(false, 'api/_lib/numerotation.js se charge', e.message); }
  // ── 0 · LA RÈGLE (2 déc., Julien : « B007 » = « B7 ») — attendus écrits ICI, pas recopiés de la règle.
  const BATTERIE = [['B007', 'B7'], ['b 07', 'B7'], ['B7', 'B7'], ['B 7', 'B7'], ['b7', 'B7'], ['B-007', 'B7'], ['007', '7'], ['7', '7'],
    ['B', 'B'], ['AB012', 'AB12'], ['0', '0'], ['00', '0'], ['B0', 'B0'], ['B000', 'B0'], ['B125', 'B125'], ['B07X', 'B07X'], ['', '']];
  const sortieB = (f) => BATTERIE.map(([x]) => { try { return f(x); } catch (e) { return 'ERR ' + e.message; } });
  const attenduB = BATTERIE.map(([, y]) => y);
  console.log('── 0 · La règle : « B007 » = « b 07 » = « B7 », « 007 » = « 7 », « B » et « B0 » restent');
  if (ref) { const r = sortieB(ref); dit(JSON.stringify(r) === JSON.stringify(attenduB), 'api/_lib/numerotation.js : cleNum rend la batterie', BATTERIE.map(([x], i) => r[i] !== attenduB[i] ? `${x}→${r[i]} (attendu ${attenduB[i]})` : '').filter(Boolean).join(' · ')); }

  // ── T · TOUTES les copies de la règle, trouvées par leur nom (pas une liste à tenir à la main)
  console.log('\n── T · Toutes les copies de la règle rendent la même batterie');
  const NOMS = /^(cleNum\w*|cleN|cleNumero\w*|cleDefaut|cleNumDefaut|cleNumStock|cleNumeroPhrase)$/;
  const DEF = /^[ \t]*(?:export )?(?:(?:const|let|var) (\w+)\s*=\s*\((\w+)\)\s*=>|function (\w+)\((\w+)\)\s*\{)/mg;
  const extraireIndente = (src, i0) => {   // la définition à partir de i0 : fin à l'accolade/au « ; » de premier niveau
    let prof = 0, vu = false;
    for (let i = i0; i < src.length; i++) {
      const c = src[i];
      if ('([{'.includes(c)) { prof++; if (c === '{') vu = true; }
      else if (')]}'.includes(c)) { prof--; if (vu && prof === 0 && c === '}') { const reste = src.slice(i + 1, i + 3); return src.slice(i0, i + 1) + (reste.startsWith(';') ? ';' : ''); } }
      else if (c === ';' && prof === 0) return src.slice(i0, i + 1);
      else if (c === '\n' && prof === 0 && vu) return src.slice(i0, i);
    }
    return null;
  };
  const racines = ['src', 'api'].map((d) => path.join(R, d));
  const tous = [...racines.flatMap((d) => fichiers(d)), ...fs.readdirSync(path.join(R, 'vinted-sync-extension')).filter((f) => /\.js$/.test(f) && f !== 'background.js').map((f) => path.join(R, 'vinted-sync-extension', f))];
  const divergent = [], illisibles = []; let vus = 0;
  for (const f of tous) {
    const rel = path.relative(R, f).split(path.sep).join('/');
    const src = sansCommentaires(fs.readFileSync(f, 'utf8'));
    DEF.lastIndex = 0; let m;
    while ((m = DEF.exec(src))) {
      const nom = m[1] || m[3];
      if (!NOMS.test(nom)) continue;
      const t = extraireIndente(src, m.index + (m[0].length - m[0].trimStart().length));
      // une simple redirection (`cleNumSync = (v) => cleNum(v)`) ou une clé qui n'est pas un N° (autre arité, gabarit) : jugée ailleurs
      if (!t || !/toUpperCase/.test(t)) continue;
      // Une constante du même fichier qu'elle lit (`RE_NUM`…) est reprise TELLE QUELLE du fichier (jamais imitée).
      let pre = '', f0 = null, err = null;
      for (let essai = 0; essai < 4 && !f0; essai++) {
        const ctx = { String, parseInt, Number, str: (v) => (v == null ? '' : String(v).trim()) }; vm.createContext(ctx);
        try { vm.runInContext(pre + t.trim().replace(/^export /, '').replace(/^(const|let) /, 'var ') + `\n;this.__f = ${nom};`, ctx); const r0 = ctx.__f('7'); void r0; f0 = ctx.__f; }
        catch (e) {
          err = e; const manque = /^(\w+) is not defined/.exec(e.message);
          const d = manque && new RegExp(`^[ \\t]*(?:export )?const ${manque[1]}\\s*=`, 'm').exec(src);
          if (!d) break;
          pre += ((i1) => src.slice(i1, src.indexOf('\n', i1) < 0 ? src.length : src.indexOf('\n', i1)))(d.index).trim()   /* une constante = sa ligne */.replace(/^export /, '').replace(/^const /, 'var ') + '\n';
        }
      }
      if (!f0) { illisibles.push(`${rel}:${nom} (${err && err.message})`); continue; }
      vus++;
      const r = sortieB(f0);
      // Une copie qui VALIDE (rend '' pour ce qui n'est pas un N° : « B », « B07X ») est juste : elle ne change aucune identité.
      const pasUnNumero = (y) => !/^[A-Z]{0,3}\d+$/.test(y);
      const ecarts = BATTERIE.map(([x], i) => (r[i] !== attenduB[i] && !(r[i] === '' && pasUnNumero(attenduB[i])) ? `${x}→${r[i]}` : '')).filter(Boolean);
      if (ecarts.length) divergent.push(`${rel}:${nom} ${ecarts.join(',')}`);
    }
  }
  dit(vus >= 40, `au moins 40 copies de la règle trouvées dans src/, api/ et l'extension (${vus})`, String(vus));
  dit(!illisibles.length, 'chaque copie trouvée s’exécute seule', illisibles.slice(0, 6).join(' · '));
  dit(!divergent.length, `les ${vus} copies rendent la batterie (« B007 » = « B7 »…)`, divergent.slice(0, 8).join(' · '));
  // Les formes anonymes (lambda passée en argument, boucle) ne se trouvent pas par leur nom : la forme ancienne
  // « chiffres seuls » non suivie des lettres est interdite partout (cliquet à zéro).
  const ANCIEN = /\/\^\\d\+\$\/\.test\((\w+)\)\s*\)\s*\1\s*=\s*String\(parseInt\(\1,\s*10\)\);(?!\s*else)|\/\^\\d\+\$\/\.test\((\w+)\)\s*\?\s*String\(parseInt\(\2,\s*10\)\)\s*:\s*\2\s*[;)]/;
  const anciens = [];
  for (const f of [...tous, path.join(R, 'vinted-sync-extension', 'background.js')]) {
    const texte = sansCommentaires(fs.readFileSync(f, 'utf8'));   // le texte entier : esbuild met le « else » à la ligne
    const re = new RegExp(ANCIEN.source, 'g'); let a;
    while ((a = re.exec(texte))) anciens.push(`${path.relative(R, f)}:${texte.slice(0, a.index).split('\n').length}`);
  }
  dit(!anciens.length, 'aucune forme ancienne (« 007 » = « 7 » sans « B007 » = « B7 ») dans src/, api/, l’extension', anciens.slice(0, 8).join(' · '));
  // Le VRAI background.js, exécuté : cleNum (fond) et cleNumero (N° écrit dans la description).
  try {
    const { faireFond } = require(path.join(R, 'scripts', '_fond-vm.cjs'));
    const F = await faireFond({ src: path.join(R, 'vinted-sync-extension', 'background.js') });
    // (cleNumero vit dans des fermetures recopiées de src/ — numeroEcrit, publier/* — : jugées par T sur leur source,
    //  leur copie par `audit-numero-etiquette` et `recopier-gardes-extension --verifie`.)
    const fns = vm.runInContext('({ cleNum: typeof cleNum === "function" ? cleNum : null })', F.ctx);
    for (const n of ['cleNum']) {
      const r = fns[n] ? sortieB(fns[n]) : null;
      dit(r && JSON.stringify(r) === JSON.stringify(attenduB), `extension (vrai background.js exécuté) : ${n} rend la batterie`, r ? JSON.stringify(r) : 'absente');
    }
  } catch (e) { dit(false, 'le vrai background.js se charge dans le vm', e.message); }
  // La copie SQL (052, écrite, à appliquer par Julien) : ses motifs, rejoués tels quels (PostgreSQL ~ et regexp_replace).
  {
    const sql = (() => { try { return fs.readFileSync(path.join(R, 'supabase', 'migrations', '052-cle-num-lettres.sql'), 'utf8'); } catch (_) { return ''; } })();
    const m1 = /when s ~ '(\^\[0-9\]\+\$)' then coalesce\(nullif\(ltrim\(s, '0'\), ''\), '0'\)\s*when s ~ '([^']+)' then regexp_replace\(s, '([^']+)', '\\1\\2'\)/.exec(sql);
    let r = null;
    if (m1) {
      const enChiffres = new RegExp(m1[1]), aLettres = new RegExp(m1[2]), rempl = new RegExp(m1[3]);
      const pg = (x) => { const s2 = String(x).trim().toUpperCase().replace(/[\s\-_.]/g, ''); return enChiffres.test(s2) ? (s2.replace(/^0+/, '') || '0') : aLettres.test(s2) ? s2.replace(rempl, '$1$2') : s2; };
      r = sortieB(pg);
    }
    dit(r && JSON.stringify(r) === JSON.stringify(attenduB), 'base (052, vrm_cle_num) : la même batterie', r ? JSON.stringify(r) : 'motifs introuvables');
  }
  // lbc.js : « VRM-B007 » dans une annonce Leboncoin = le N° B7 (refVRMTexte, exécutée).
  {
    const src = fs.readFileSync(path.join(R, 'vinted-sync-extension', 'lbc.js'), 'utf8');
    const i = src.indexOf('function refVRMTexte(');
    const t = i >= 0 ? extraireIndente(src, i) : null;
    let r = null;
    if (t) { const ctx = { String, parseInt }; vm.createContext(ctx); try { vm.runInContext(t + '\n;this.f = refVRMTexte;', ctx); r = ['VRM-B007', 'vrm b07', 'VRM-B7', 'VRM-007', 'VRM-AB012'].map(ctx.f); } catch (e) { r = ['ERR ' + e.message]; } }
    dit(JSON.stringify(r) === JSON.stringify(['B7', 'B7', 'B7', '7', 'AB12']), 'extension (Leboncoin) : « VRM-B007 » = « VRM-B7 » = B7', JSON.stringify(r));
  }

  console.log('── A · Une seule identité de N° : les copies rendent la même chose que api/_lib/numerotation.js');
  const sorties = (f) => ECHANTILLON.map((x) => { try { return f(x); } catch (e) { return 'ERR'; } });
  const attendu = ref ? sorties(ref) : [];
  const COPIES = ['src/App.jsx', 'src/repriseNumero.js', 'src/annuleesChezToi.js', 'src/annoncesActions.js', 'src/filUnique.js'];
  for (const f of COPIES) {
    const src = f === 'src/App.jsx' ? require(path.join(R, 'scripts', '_source-app.cjs')).sourceApp(R) : lire(f);
    const t = extraire(src, 'cleNum');
    if (!t) { dit(false, `${f} : une règle cleNum (copie ou import)`, 'introuvable'); continue; }
    const ctx = { String, parseInt }; vm.createContext(ctx);
    try { vm.runInContext(t.replace(/^const /, 'var ') + '\n;this.f = cleNum;', ctx); } catch (e) { dit(false, `${f} : cleNum s’exécute`, e.message); continue; }
    const s = sorties(ctx.f);
    dit(JSON.stringify(s) === JSON.stringify(attendu), `${f} : cleNum identique (« 007 » = « 7 », « B 12 » = « B12 »)`, JSON.stringify(s));
  }

  console.log('\n── B · Les règles corrigées, exécutées');
  {
    const APP = require(path.join(R, 'scripts', '_source-app.cjs')).sourceApp(R);
    const ctx = { String, parseInt, Array, Object, isNaN }; vm.createContext(ctx);
    const noms = ['cleNum', 'garageCellOf'];
    const absents = [];
    for (const n of noms) { const t = extraire(APP, n); if (!t) { absents.push(n); continue; } try { vm.runInContext(t.replace(/^const /, 'var ') + `\n;this.${n} = ${n};`, ctx); } catch (e) { absents.push(n + ' ' + e.message); } }
    dit(!absents.length, 'App.jsx : garageCellOf se lit', absents.join(', '));
    if (ctx.garageCellOf) {
      const r = ctx.garageCellOf({ col_0: ['', '007'], col_1: ['B 12'] }, '7');
      const r2 = ctx.garageCellOf({ col_1: ['B 12'] }, 'b12');
      dit(r && r.slot === 2 && r2 && r2.col === 2, 'garage : « 007 » rangé est trouvé pour « 7 », « B 12 » pour « b12 »', JSON.stringify([r, r2]));
    }
  }
  // (2 déc.) « B07 » sur une fiche et « B7 » sur une AUTRE : un même N° ⇒ un DOUBLON à trancher (la règle des
  // doublons de toujours, `conflitsDeNumeros` puis `doublonsAReattribuer` — jamais réglé en silence ailleurs).
  {
    const APP = require(path.join(R, 'scripts', '_source-app.cjs')).sourceApp(R);
    const ctx = { String, parseInt, Array, Object, Set }; vm.createContext(ctx);
    let ok2 = true;
    for (const n of ['cleNum', 'conflitsDeNumeros']) { const t = extraire(APP, n); if (!t) { ok2 = false; continue; } try { vm.runInContext(t.replace(/^const /, 'var ') + `\n;this.${n} = ${n};`, ctx); } catch (_) { ok2 = false; } }
    let c = null;
    if (ok2 && ctx.conflitsDeNumeros) {
      const porteurs = {}; for (const [id, num] of [['1', 'B07'], ['2', 'B7']]) { const k = ctx.cleNum(num); (porteurs[k] = porteurs[k] || []).push({ type: 'annonce', id }); }
      c = ctx.conflitsDeNumeros(porteurs);
    }
    dit(Array.isArray(c) && c.length === 1 && c[0].numero === 'B7' && c[0].porteurs.length === 2, '« B07 » et « B7 » sur deux fiches = UN numéro porté deux fois (doublon à trancher)', JSON.stringify(c));
  }
  try {
    const M = await import('file://' + path.join(R, 'src', 'annuleesChezToi.js'));
    const e = M.etatRemise({ nouvelId: 99 }, { num: '7', numeros: { 99: { numero: '007' } } });
    dit(e === 'fait', 'vente annulée remise en ligne : la nouvelle annonce qui porte « 007 » porte bien le N°7', e);
  } catch (e) { dit(false, 'src/annuleesChezToi.js se charge', e.message); }
  try {
    const M = await import('file://' + path.join(R, 'src', 'repriseNumero.js'));
    const noms = Object.keys(M).filter((k) => typeof M[k] === 'function');
    dit(noms.length > 0, 'src/repriseNumero.js se charge', noms.join(','));
  } catch (e) { dit(false, 'src/repriseNumero.js se charge', e.message); }

  console.log('\n── C · Aucune comparaison de deux N° sans cleNum dans src/');
  const P_STRING = /String\(\s*[\w.?\[\]]*(?:numero|num|Num)\w*\s*\)\s*(?:\.trim\(\))?\s*[!=]==\s*String\(\s*[\w.?\[\]]*(?:numero|num|Num)\w*\s*\)/g;
  const P_CHAMP = /[\w.?]+\.(?:numero|num)\s*[!=]==\s*[\w.?]+\.(?:numero|num)\b/g;
  const P_MINUSC = /(?:numero|num|Num)\w*\)?\s*(?:\|\|\s*'')?\)?\.trim\(\)\.toLowerCase\(\)/g;
  // Liste blanche NOMMÉE (raison) : la ligne entière doit contenir ce texte.
  const BLANCHE = [
    ['src/App.jsx', 'conflitsNum', 'pastille « doublon » de la zone Colis (agent principal) — à reprendre là-bas'],
  ];
  const PLAFOND_MINUSC = { 'src/App.jsx': 2, 'src/ecrans/Ebay.jsx': 1, 'src/ecrans/Stock.jsx': 1 };   // recherche de pièce et réservés du garage (App), recherche eBay (texte tapé), garage 2D (Stock) : à reprendre
  const trop = [], minusc = [];
  for (const f of fichiers(path.join(R, 'src'))) {
    const rel = ((r) => (r === 'src/ecrans/Comptabilite.jsx' ? 'src/App.jsx' : r))(path.relative(R, f).split(path.sep).join('/'));   // (22 nov.) Comptabilite = App.jsx découpé (mêmes plafonds, même liste blanche)
    const t = sansCommentaires(fs.readFileSync(f, 'utf8'));
    for (const ligne of t.split('\n')) {
      for (const re of [P_STRING, P_CHAMP]) {
        re.lastIndex = 0;
        const m = ligne.match(re);
        if (!m) continue;
        const ok2 = m.every((x) => /ficheExtra\.num/.test(x)) || BLANCHE.some(([bf, bt]) => bf === rel && ligne.includes(bt));
        if (!ok2) trop.push(`${rel} : ${m[0]}`);
      }
    }
    const n = (t.match(P_MINUSC) || []).length;
    if (n > (PLAFOND_MINUSC[rel] || 0)) minusc.push(`${rel} ${n} > ${PLAFOND_MINUSC[rel] || 0}`);
  }
  dit(!trop.length, 'aucun `String(…num…) === String(…num…)` ni `a.num === b.num` (cleNum des deux côtés)', trop.slice(0, 8).join(' · '));
  dit(!minusc.length, '`….trim().toLowerCase()` sur un N° : pas un de plus (cliquet)', minusc.join(', '));

  console.log(`\n${ko ? '❌' : '✅'} N° par cleNum : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
