#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — aucun filtre `like` n'attrape une AUTRE famille de lignes (4 déc., R9)
//
//  Le `_` de LIKE est un joker : `id=like.email_bord_*` lisait aussi
//  `email_bordretour_*` et `email_bordebay_*`, `plantage_*` lisait
//  `plantages_terrain_*`, `coffre_${uid}_*` (uid 35) lisait le coffre du compte 352.
//
//  Ce qui est EXÉCUTÉ :
//   1. `prefixeLike` de src/motifLike.js (importé) et la copie de l'extension
//      (extraite de background.js, exécutée en vm) : mêmes sorties sur un jeu
//      de préfixes, et le motif rendu ne rattrape que son préfixe ;
//   2. chaque motif `like.` écrit dans src/, api/, vinted-sync-extension/ est
//      relevé (un `${prefixeLike('…')}` est ÉVALUÉ ; une autre valeur insérée vaut
//      un identifiant de compte « 35 ») puis jugé avec la VRAIE règle de LIKE
//      (`_` joker, `%`/`*` suite quelconque, `\` échappe) contre chaque famille
//      d'identifiants que le code fabrique (« 352_x » pour les comptes) : il ne
//      doit attraper que ce que le même motif, `_` pris à la lettre, attrape.
//   3. si `psql` et une base locale répondent, la règle de LIKE est recoupée
//      par Postgres lui-même sur les cas trouvés.
//  Mutations (`--mutations`) : le `_` non échappé dans `prefixeLike`, un site
//  ramené à `email_bord_*`, la copie de l'extension faussée ⇒ rouge.
//
//    node scripts/audit-like-joker.cjs [racine] [--mutations]
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { pathToFileURL } = require('url');

const args = process.argv.slice(2);
const MUT = args.includes('--mutations');
const RACINE = path.resolve(args.find((a) => !a.startsWith('--')) || path.join(__dirname, '..'));

// ── la règle de LIKE (Postgres, échappement par défaut `\`) ──────────────────
function likeVersRegex(motif, joker = true) {
  let s = '^';
  for (let i = 0; i < motif.length; i++) {
    const c = motif[i];
    if (c === '\\' && i + 1 < motif.length) { s += motif[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); continue; }
    if (c === '%') s += '.*';
    else if (c === '_') s += joker ? '.' : '_';
    else s += c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(s + '$', 's');
}
// Ce que PostgREST fait d'une valeur `like.` déjà décodée : `*` → `%`.
const postgrest = (v) => v.replace(/\*/g, '%');

// ── 1. le helper et sa copie ─────────────────────────────────────────────────
function lireFichiers() {
  const out = [];
  const marcher = (d) => {
    if (!fs.existsSync(d)) return;
    for (const f of fs.readdirSync(d)) {
      if (f === 'node_modules' || f.startsWith('.')) continue;
      const p = path.join(d, f);
      const st = fs.statSync(p);
      if (st.isDirectory()) marcher(p);
      else if (/\.(js|jsx|mjs)$/.test(f) && !/\.min\./.test(f)) out.push(p);
    }
  };
  for (const d of ['src', 'api', 'vinted-sync-extension']) marcher(path.join(RACINE, d));
  return out;
}

function copieExtension(src) {
  const m = /const echapperLike = [^\n]*\n(?:[^\n]*\n)?const prefixeLike = [^\n]*\n/.exec(src);
  if (!m) return null;
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(m[0].replace(/const /g, 'var '), ctx);
  return typeof ctx.prefixeLike === 'function' ? ctx.prefixeLike : null;
}

// ── 2. relever les motifs ────────────────────────────────────────────────────
// Rend [{ fichier, ligne, motif (valeur décodée comme PostgREST la reçoit) }].
const illisibles = [];
function releverMotifs(fichier, texte, prefixeLike) {
  const out = [];
  const re = /(^|[=.(,'"`])(i?like)\./g;
  let m;
  while ((m = re.exec(texte))) {
    const debut = m.index + m[0].length;
    const ligneDebut = texte.lastIndexOf('\n', debut) + 1;
    const avant = texte.slice(ligneDebut, debut);
    if (/^\s*(\/\/|\*)/.test(avant) || /\/\/[^'"`]*$/.test(avant)) continue;   // commentaire
    let i = debut, v = '';
    for (;;) {
      const c = texte[i];
      if (c === '$' && texte[i + 1] === '{') {
        let p = 1, j = i + 2;
        while (j < texte.length && p) { if (texte[j] === '{') p++; else if (texte[j] === '}') p--; j++; }
        const expr = texte.slice(i + 2, j - 1).trim();
        // `prefixeLike('…')` ou `prefixeLike(`…${uid}…`)` : ÉVALUÉ (une valeur insérée vaut le compte « 35 »).
        // Un appel qu'on ne sait pas lire est une FAUTE (jamais un motif sauté en silence).
        const appel = /^prefixeLike\(\s*(['"`])((?:[^'"`$]|\$\{[^}]*\})*)\1\s*\)$/.exec(expr);
        if (/^prefixeLike\(/.test(expr) && !appel) illisibles.push(`${path.relative(RACINE, fichier)}:${texte.slice(0, m.index).split('\n').length} ${expr}`);
        v += appel ? prefixeLike(appel[2].replace(/\$\{[^}]*\}/g, '35')) : '§';
        i = j; continue;
      }
      if (c === '\\' && texte[i + 1] === '\\') { v += '\\'; i += 2; continue; }   // `\\` dans le source = `\` envoyé
      if (c && /[A-Za-z0-9_*%]/.test(c)) { v += c; i++; continue; }
      break;
    }
    if (!v.includes('_')) continue;
    let dec; try { dec = decodeURIComponent(v.replace(/§/g, '35')); } catch (_) { dec = v.replace(/§/g, '35'); }
    out.push({ fichier: path.relative(RACINE, fichier), ligne: texte.slice(0, m.index).split('\n').length, motif: postgrest(dec) });
  }
  return out;
}

function familles(textes) {
  const f = new Set();
  for (const t of textes) {
    for (const m of t.matchAll(/['"`]([a-z][a-z0-9]*(?:_[a-z0-9]+)*_)(?:['"`]|\$\{)/g)) f.add(m[1]);
  }
  return [...f];
}

function juger(motifs, fams) {
  const fautes = [];
  for (const x of motifs) {
    const J = likeVersRegex(x.motif, true), L = likeVersRegex(x.motif, false);
    const pris = [];
    for (const fam of fams) for (const s of [fam + 'x1', fam + '352_x', fam + '35_x']) if (J.test(s) && !L.test(s)) { pris.push(s); break; }
    if (pris.length) fautes.push({ ...x, pris });
  }
  return fautes;
}

async function auditer(racineSurcharge) {
  const R = racineSurcharge || RACINE;
  const rouge = [];
  const helperPath = path.join(R, 'src/motifLike.js');
  if (!fs.existsSync(helperPath)) return ['src/motifLike.js absent (prefixeLike)'];
  const { prefixeLike } = await import(pathToFileURL(helperPath).href + '?t=' + Date.now() + Math.random());
  const essais = ['email_bord_', 'plantage_', 'coffre_35_', 'harvest_352_txn_', 'a%b_'];
  for (const p of essais) {
    const re = likeVersRegex(postgrest(decodeURIComponent(prefixeLike(p))));
    if (!re.test(p + 'x') || !re.test(p)) rouge.push(`prefixeLike(${p}) ne rattrape plus son propre préfixe`);
    for (const autre of [p.replace(/_$/, 'retour_') + 'x', p.replace(/_([^_]*)$/, 'Z$1') + 'x', p.slice(0, -1) + '2_x']) {
      if (autre !== p && !autre.startsWith(p) && re.test(autre)) rouge.push(`prefixeLike(${p}) attrape ${autre}`);
    }
  }
  const bg = path.join(R, 'vinted-sync-extension/background.js');
  const copie = fs.existsSync(bg) ? copieExtension(fs.readFileSync(bg, 'utf8')) : null;
  if (!copie) rouge.push('background.js : copie de prefixeLike absente');
  else for (const p of essais) if (copie(p) !== prefixeLike(p)) rouge.push(`copie de l'extension ≠ src/motifLike.js pour ${p}`);

  const RACINE0 = R;
  const fichiers = []; { const marcher = (d) => { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { if (f === 'node_modules' || f.startsWith('.')) continue; const p = path.join(d, f); const st = fs.statSync(p); if (st.isDirectory()) marcher(p); else if (/\.(js|jsx|mjs)$/.test(f) && !/\.min\./.test(f)) fichiers.push(p); } }; for (const d of ['src', 'api', 'vinted-sync-extension']) marcher(path.join(RACINE0, d)); }
  const textes = fichiers.map((f) => fs.readFileSync(f, 'utf8'));
  const fams = familles(textes);
  const motifs = [];
  fichiers.forEach((f, k) => motifs.push(...releverMotifs(f, textes[k], prefixeLike).map((x) => ({ ...x, fichier: path.relative(RACINE0, f) }))));
  if (motifs.length < 100) rouge.push(`seulement ${motifs.length} motifs relevés : le relevé est cassé`);
  if (fams.length < 100) rouge.push(`seulement ${fams.length} familles relevées : le relevé est cassé`);
  for (const x of illisibles.splice(0)) rouge.push(`appel de prefixeLike illisible : ${x}`);
  for (const f of juger(motifs, fams)) rouge.push(`${f.fichier}:${f.ligne} like.${f.motif} attrape ${f.pris.slice(0, 3).join(', ')}`);
  return { rouge, n: motifs.length, fams: fams.length, motifs };
}

(async () => {
  const r = await auditer();
  if (Array.isArray(r)) { console.log('✗ ' + r.join('\n✗ ')); process.exit(1); }
  // Recoupe par Postgres lui-même (si une base locale répond) : la règle émulée = LIKE.
  try {
    const { execFileSync } = require('child_process');
    const q = "select 'email_bordretour_1' like 'email\\_bord\\_%', 'email_bordretour_1' like 'email_bord_%', 'coffre_352_x' like 'coffre\\_35\\_%', 'email_bord_9' like 'email\\_bord\\_%'";
    const o = execFileSync('psql', ['-XAtc', q], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 5000 }).trim();
    const attendu = [likeVersRegex('email\\_bord\\_%').test('email_bordretour_1'), likeVersRegex('email_bord_%').test('email_bordretour_1'), likeVersRegex('coffre\\_35\\_%').test('coffre_352_x'), likeVersRegex('email\\_bord\\_%').test('email_bord_9')].map((b) => (b ? 't' : 'f')).join('|');
    if (o !== attendu) r.rouge.push(`Postgres ne juge pas LIKE comme l'émulation : ${o} ≠ ${attendu}`);
    else console.log('✓ Postgres local recoupe la règle de LIKE (' + o + ')');
  } catch (_) { console.log('· pas de Postgres local : règle de LIKE émulée seulement'); }
  console.log(`· ${r.n} motifs like relevés, ${r.fams} familles d'identifiants`);
  if (r.rouge.length) { console.log('✗ ' + r.rouge.join('\n✗ ')); }
  else console.log('✓ aucun motif like n\'attrape une autre famille ; prefixeLike et sa copie concordent');

  if (MUT) {
    const os = require('os');
    const { execSync } = require('child_process');
    const essai = (nom, fichier, de, vers) => {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'like-mut-'));
      for (const x of ['src', 'api', 'vinted-sync-extension']) execSync(`cp -r ${JSON.stringify(path.join(RACINE, x))} ${JSON.stringify(d)}`);
      const p = path.join(d, fichier); const t = fs.readFileSync(p, 'utf8');
      if (!t.includes(de)) { console.log(`✗ mutation « ${nom} » : texte introuvable`); return false; }
      fs.writeFileSync(p, t.replace(de, vers));
      return auditer(d).then((m) => { fs.rmSync(d, { recursive: true, force: true }); const ok = Array.isArray(m) || m.rouge.length > 0; console.log(`${ok ? '✓' : '✗'} mutation « ${nom} » ⇒ ${ok ? 'rouge' : 'VERT (le contrôle ne voit rien)'}`); return ok; });
    };
    const res = [
      await essai('_ non échappé dans prefixeLike', 'src/motifLike.js', "/[\\\\%_]/g", "/[\\\\%]/g"),
      await essai('copie de l\'extension faussée', 'vinted-sync-extension/background.js', "const echapperLike = (t) => String(t).replace(/[\\\\%_]/g", "const echapperLike = (t) => String(t).replace(/[\\\\%]/g"),
      await essai('Colis relit email_bord_* à nu', 'src/App.jsx', "lireTout(`id=like.${prefixeLike('email_bord_')}&select=id,${champs}`", "lireTout(`id=like.email_bord_*&select=id,${champs}`"),
      await essai('plantages relus à nu (serveur)', 'api/_lib/plantages-comptes.js', "${prefixeLike('plantage_')}", 'plantage_*'),
    ];
    if (res.some((x) => !x)) process.exit(1);
  }
  process.exit(r.rouge.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
