#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « UN MESSAGE AU FOND NE LAISSE JAMAIS UNE PROMESSE REJETÉE » (19 déc.)
//
//  Mesuré au banc `scripts/bancs/extension-simulee.cjs` (scénario G : le service worker MV3 tué en pleine lecture,
//  ce que Chrome fait à tout moment) : la page vinted.fr levait « Uncaught (in promise) Error: A listener indicated an
//  asynchronous response by returning true, but the message channel closed before a response was received ».
//  Cause : `chrome.runtime.sendMessage(m)` SANS rappel rend une promesse ; le `try { … } catch` qui l'entoure ne voit
//  pas son rejet (il arrive plus tard). content.js (le relais de TOUTES les captures d'inject.js) et lbc.js (la
//  recette du formulaire Leboncoin) l'envoyaient ainsi.
//
//  LA RÈGLE : dans chaque script de contenu du manifeste, un `runtime.sendMessage(…)` porte un rappel (dernier
//  argument : une fonction), ou sa promesse est tenue (`.then` / `.catch`, `await`, `return`, ou passée à une
//  fonction qui la tient : `avecDelai(`, `sansRejet(`…).
//
//  Preuve (§6.1) : rouge sur le code d'avant (`--src <dossier de l'extension>`), et `--prouve` retire le rappel de
//  content.js dans une copie : l'audit doit rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const EXT = path.resolve(arg('--src') || path.join(__dirname, '..', 'vinted-sync-extension'));

// Retire commentaires et textes (en gardant les positions) pour juger le code, pas son orthographe (§6.4).
function nettoyer(s) {
  let o = '', i = 0;
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (c === '/' && d === '/') { while (i < s.length && s[i] !== '\n') { o += ' '; i++; } continue; }
    if (c === '/' && d === '*') { o += '  '; i += 2; while (i < s.length && !(s[i] === '*' && s[i + 1] === '/')) { o += s[i] === '\n' ? '\n' : ' '; i++; } o += '  '; i += 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      const q = c; o += q; i++;
      while (i < s.length && s[i] !== q) { if (s[i] === '\\') { o += '  '; i += 2; continue; } o += s[i] === '\n' ? '\n' : ' '; i++; }
      o += q; i++; continue;
    }
    o += c; i++;
  }
  return o;
}
// Les arguments de l'appel ouvert en `debut` (la parenthèse) : rend { fin, args: [texte…] } au niveau 0.
function argumentsDe(s, debut) {
  let n = 0, cur = '', args = [];
  for (let i = debut; i < s.length; i++) {
    const c = s[i];
    if (c === '(' || c === '[' || c === '{') { n++; if (n === 1 && c === '(') continue; }
    else if (c === ')' || c === ']' || c === '}') { n--; if (n === 0) { args.push(cur); return { fin: i, args }; } }
    else if (c === ',' && n === 1) { args.push(cur); cur = ''; continue; }
    cur += c;
  }
  return null;
}
const TENUE_AVANT = /(await|return|avecDelai\(|sansRejet\(|Promise\.race\(\[|=>)\s*$/;
function fautes(fichier) {
  const brut = fs.readFileSync(fichier, 'utf8');
  const s = nettoyer(brut);
  const out = [];
  const re = /\bruntime\.sendMessage\s*\(/g;
  let m;
  while ((m = re.exec(s))) {
    const ouvre = m.index + m[0].length - 1;
    const a = argumentsDe(s, ouvre);
    if (!a) continue;
    const dernier = a.args[a.args.length - 1].trim();
    const rappel = a.args.length >= 2 && /^(async\s*)?(\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>|^(async\s+)?function\b/.test(dernier);
    const apres = s.slice(a.fin + 1, a.fin + 40);
    const tenueApres = /^\s*\.\s*(then|catch|finally)\s*\(/.test(apres);
    const avant = s.slice(Math.max(0, m.index - 60), m.index).replace(/chrome\.\s*$|browser\.\s*$|\w+\.\s*$/, '');
    const tenueAvant = TENUE_AVANT.test(avant);
    // Un appel qui ne fait que DÉCRIRE l'API (dans un texte) a été vidé par `nettoyer` ; ici, du code seulement.
    if (!rappel && !tenueApres && !tenueAvant) out.push({ ligne: brut.slice(0, m.index).split('\n').length, extrait: brut.slice(m.index, m.index + 70).replace(/\s+/g, ' ') });
  }
  return out;
}
function scriptsDeContenu(dir) {
  const mf = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const l = new Set();
  for (const c of mf.content_scripts || []) for (const j of c.js || []) l.add(j);
  return [...l].filter((f) => fs.existsSync(path.join(dir, f)));
}
function juger(dir) {
  const r = [];
  for (const f of scriptsDeContenu(dir)) for (const x of fautes(path.join(dir, f))) r.push(`${f}:${x.ligne} ${x.extrait}`);
  return r;
}

if (process.argv.includes('--prouve')) {
  // Mutation : le rappel de content.js retiré dans une copie ⇒ rouge.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-msg-rejet-'));
  fs.cpSync(EXT, tmp, { recursive: true });
  const f = path.join(tmp, 'content.js');
  const s = fs.readFileSync(f, 'utf8');
  const t = s.replace('chrome.runtime.sendMessage(m, () => { void (chrome.runtime && chrome.runtime.lastError); });', 'chrome.runtime.sendMessage(m);');
  if (t === s) { console.log('❌ mutation : le rappel de content.js est introuvable (l’audit ne mute plus rien)'); process.exit(2); }
  fs.writeFileSync(f, t);
  const r = juger(tmp);
  fs.rmSync(tmp, { recursive: true, force: true });
  const bon = r.some((x) => /^content\.js:/.test(x));
  console.log(`${bon ? '✅' : '❌'} mutation « rappel retiré de content.js » : ${bon ? 'rouge' : 'RESTE VERTE'}`);
  process.exit(bon ? 0 : 1);
}

const r = juger(EXT);
const n = scriptsDeContenu(EXT).length;
if (r.length) {
  console.log(`❌ ${r.length} message(s) au fond sans rappel ni promesse tenue (un fond MV3 tué ⇒ « Uncaught (in promise) » sur la page) :`);
  for (const x of r) console.log('   ' + x);
  process.exit(1);
}
console.log(`✅ audit-messages-sans-rejet : ${n} scripts de contenu, chaque runtime.sendMessage porte un rappel ou une promesse tenue`);
