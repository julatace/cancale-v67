#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LE PAQUET DU CHROME WEB STORE — public/VRM-extension-webstore.zip (15 déc. 2026)
//
//  Décision de Julien (15 déc.) : publier AUSSI l'extension sur le Chrome Web Store, en « non répertoriée » (seuls
//  ceux qui ont le lien la trouvent), pour qu'elle se mette à jour toute seule — EN GARDANT le zip « un dossier »
//  (§2.6, public/VRM-extension.zip) et les paquets Orion / Kops, inchangés.
//
//      node scripts/paquet-web-store.cjs            fabrique public/VRM-extension-webstore.zip puis le VÉRIFIE
//      node scripts/paquet-web-store.cjs --verifier vérifie seulement le zip déjà livré (rien n'est écrit)
//      node scripts/paquet-web-store.cjs --sortie <fichier.zip>   le même paquet ailleurs (hors dépôt)
//
//  Le paquet : `manifest.json` À LA RACINE (la boutique l'exige ; le zip « un dossier » est refusé par la console),
//  les MÊMES fichiers que l'extension servie, octet pour octet, même version, sans README.md. Il est fabriqué par
//  `paquetWebStore` de `zip-extension.cjs` : `node scripts/zip-extension.cjs` le refait avec les autres zips.
//
//  Ce que la vérification exige (les règles Manifest V3 et du Web Store, lues dans le CODE, pas dans un texte) :
//   · manifeste MV3 à la racine, version = `CODE_VERSION` = manifeste de la source ; nom ≤ 75, résumé ≤ 132 caractères ;
//   · ni `key` ni `update_url` (la boutique donne l'identifiant et l'adresse de mise à jour elle-même) ;
//   · AUCUN code distant : ni `eval(`, ni `new Function(`, ni `importScripts(`, ni `import(` dynamique, ni minuterie
//     à chaîne, ni `executeScript` avec `code`, ni balise `<script>` vers une adresse ; chaque `<script>` posé dans
//     une page a pour source un fichier du paquet ; CSP des pages de l'extension `script-src 'self'` (sans
//     `unsafe-eval` ni hôte) ;
//   · chaque autorisation et chaque hôte du manifeste SERVENT (une lecture du code le prouve, table `USAGES`) et ont
//     leur justification dans docs/web-store/fiche-fr.md ET fiche-en.md — une autorisation nouvelle sans usage ou
//     sans justification ⇒ rouge ;
//   · icônes 16/32/48/128 aux bonnes tailles.
//  Rien n'est publié, aucun compte n'est créé : l'envoi est le geste de Julien (docs/web-store/LISEZMOI.md).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const RACINE = path.join(__dirname, '..');
const SOURCE = path.join(RACINE, 'vinted-sync-extension');
const ZIP_PUBLIC = path.join(RACINE, 'public', 'VRM-extension-webstore.zip');
const ZIP_DOSSIER = path.join(RACINE, 'public', 'VRM-extension.zip');
// (23 déc.) Une fiche par langue de la boutique (= chaque dossier de `_locales`) : fr, en, es, it, de.
const LANGUES_FICHE = ['fr', 'en', 'es', 'it', 'de'];
const FICHES = LANGUES_FICHE.map((l) => path.join(RACINE, 'docs', 'web-store', 'fiche-' + l + '.md'));

// ── Lecteur de zip (en-têtes locaux ; `zip -X` écrit les tailles dans l'en-tête local) ─────────────────────
function lireZip(buf) {
  const out = {};
  let i = 0;
  while ((i = buf.indexOf('PK\x03\x04', i, 'latin1')) >= 0) {
    const meth = buf.readUInt16LE(i + 8);
    const csize = buf.readUInt32LE(i + 18);
    const nlen = buf.readUInt16LE(i + 26), elen = buf.readUInt16LE(i + 28);
    const nom = buf.slice(i + 30, i + 30 + nlen).toString('utf8');
    const deb = i + 30 + nlen + elen;
    let contenu = null;
    try { contenu = meth === 0 ? buf.slice(deb, deb + csize) : zlib.inflateRawSync(buf.slice(deb, deb + csize)); } catch (_) {}
    out[nom] = contenu;
    i = deb + csize;
  }
  return out;
}

// ── À QUOI SERT CHAQUE AUTORISATION — la preuve est dans le code du paquet ───────────────────────────────
// Une autorisation absente de cette table, ou dont le code ne montre plus l'usage ⇒ rouge : on ne demande rien
// qu'on n'utilise pas (règle du Web Store « autorisations minimales »).
const USAGES = {
  cookies: /chrome\.cookies\.(get|getAll|onChanged)/,
  storage: /chrome\.storage\.(local|session)\./,
  // Sans API : élève le plafond de 10 Mo de storage.local, que l'extension remplit (états, files, mémos).
  unlimitedStorage: /chrome\.storage\.local\.set\(/,
  alarms: /chrome\.alarms\.(create|onAlarm)/,
  scripting: /chrome\.scripting\.executeScript\(/,
  tabs: /chrome\.tabs\.(query|create|update|sendMessage)\(/,
  downloads: /chrome\.downloads\.(download|onCreated)/,
  contextMenus: /chrome\.contextMenus\.(create|onClicked)/,
  power: /\.requestKeepAwake\(/,
  notifications: /chrome\.notifications\.create\(/,
  // (5.764, 22 déc.) le modèle de langue intégré à Chrome quand le service worker n'a pas `LanguageModel` (ia-hors-ecran.html).
  offscreen: /chrome\.offscreen\.createDocument\(/,
};
// Un hôte ⇒ un nom de domaine que le code ou le manifeste (scripts de contenu) vise vraiment.
const domaineDe = (motif) => String(motif).replace(/^https:\/\/(\*\.)?/, '').replace(/\/.*$/, '');

function texteDuPaquet(fichiers, filtre) {
  return Object.entries(fichiers).filter(([n, c]) => c && filtre(n)).map(([, c]) => c.toString('utf8')).join('\n');
}

// Le code de nos fichiers, sans les commentaires (une phrase qui CITE « eval( » ne doit ni faire rougir ni prouver un
// usage), et son arbre : on juge le CODE (acorn, l'analyseur de la chaîne de construction), jamais un texte.
const acorn = require('acorn');
function analyser(js) {
  const commentaires = [];
  let ast = null;
  try { ast = acorn.parse(js, { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, allowAwaitOutsideFunction: true, onComment: (bloc, texte, debut, fin) => commentaires.push([debut, fin]) }); } catch (e) { return { ast: null, code: js, erreur: e.message }; }
  let code = '', k = 0;
  for (const [d, f] of commentaires) { code += js.slice(k, d) + ' '.repeat(f - d).replace(/ /g, (c, i) => (js[d + i] === '\n' ? '\n' : ' ')); k = f; }
  code += js.slice(k);
  return { ast, code };
}
const sansCommentaires = (js) => analyser(js).code;
// Les appels qui exécutent du code venu d'ailleurs, cherchés dans l'ARBRE.
function codeDistantDans(ast) {
  const vus = [];
  const nomAppele = (c) => (c && c.type === 'Identifier') ? c.name : (c && c.type === 'MemberExpression' && !c.computed && c.property.type === 'Identifier' ? c.property.name : (c && c.type === 'MemberExpression' && c.computed && c.property.type === 'Literal' ? String(c.property.value) : ''));
  const chaine = (a) => a && (a.type === 'TemplateLiteral' || (a.type === 'Literal' && typeof a.value === 'string'));
  (function marcher(n) {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'ImportExpression') vus.push('import() dynamique');
    if (n.type === 'CallExpression' || n.type === 'NewExpression') {
      const nom = nomAppele(n.callee);
      if (nom === 'eval') vus.push('eval(');
      if (nom === 'Function' && (n.callee.type === 'Identifier' || /^(window|self|globalThis)$/.test(n.callee.object && n.callee.object.name || ''))) vus.push('Function(…)');
      if (nom === 'importScripts') vus.push('importScripts(');
      if ((nom === 'setTimeout' || nom === 'setInterval') && chaine(n.arguments[0])) vus.push(nom + '("…")');
      if (nom === 'executeScript' && n.arguments[0] && n.arguments[0].type === 'ObjectExpression' && n.arguments[0].properties.some((p) => p.key && (p.key.name === 'code' || p.key.value === 'code'))) vus.push('executeScript({ code })');
    }
    if (n.type === 'MemberExpression' && !n.computed && n.property.name === 'userScripts' && n.object && n.object.name === 'chrome') vus.push('chrome.userScripts');
    for (const k of Object.keys(n)) {
      if (k === 'parent') continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(marcher); else if (v && typeof v.type === 'string') marcher(v);
    }
  })(ast);
  return vus;
}

// Le nom et le résumé que la boutique affiche, langue par langue : `__MSG_x__` lu dans `_locales/<l>/messages.json` du
// paquet (`f` : nom → Buffer), sinon le texte du manifeste tel quel (une seule langue).
function messagesDuPaquet(man, f) {
  const erreurs = [], langues = {};
  const lire = (n) => { const b = f instanceof Map ? f.get(n) : f[n]; return b ? JSON.parse(Buffer.from(b).toString('utf8')) : null; };
  const locs = [...new Set((f instanceof Map ? [...f.keys()] : Object.keys(f)).map((n) => (/^_locales\/([^/]+)\/messages\.json$/.exec(n) || [])[1]).filter(Boolean))];
  const aMsg = ['name', 'description'].some((k) => /^__MSG_\w+__$/.test(String(man[k] || '')));
  if (aMsg && !man.default_locale) erreurs.push('`__MSG_` dans le manifeste sans `default_locale`');
  if (man.default_locale && !locs.includes(man.default_locale)) erreurs.push('`default_locale` ' + man.default_locale + ' sans _locales/' + man.default_locale + '/messages.json');
  for (const l of (locs.length ? locs : ['(manifeste)'])) {
    let t = null; try { t = locs.length ? lire('_locales/' + l + '/messages.json') : {}; } catch (_) { erreurs.push('_locales/' + l + ' illisible'); continue; }
    const v = (k) => { const r = /^__MSG_(\w+)__$/.exec(String(man[k] || '')); if (!r) return man[k]; const m = t && t[r[1]]; if (!m || !m.message) erreurs.push(`message « ${r[1]} » absent de _locales/${l}`); return m && m.message; };
    langues[l] = { name: v('name'), description: v('description') };
  }
  const defaut = langues[man.default_locale] || langues['(manifeste)'] || {};
  return { erreurs, langues, defaut };
}

// ── LA VÉRIFICATION — rend { erreurs:[], infos:{} } ; utilisée aussi par audit-web-store.cjs ───────────────
function verifierPaquet(zipBuf, opts = {}) {
  const source = opts.source || SOURCE;
  const erreurs = [];
  const infos = {};
  const f = lireZip(zipBuf);
  const noms = Object.keys(f).filter((n) => !n.endsWith('/'));
  infos.fichiers = noms.length;
  // (23 déc.) Seul dossier permis : `_locales/<langue>/messages.json` (nom et résumé de la fiche dans chaque langue).
  const LOCALE = /^_locales\/[a-z]{2}(_[A-Z]{2})?\/messages\.json$/;
  const enDossier = noms.filter((n) => n.includes('/') && !LOCALE.test(n));
  if (enDossier.length) erreurs.push('le zip contient un dossier : manifest.json doit être À LA RACINE (' + enDossier.slice(0, 3).join(', ') + ')');
  const locSource = (() => { try { return fs.readdirSync(path.join(source, '_locales')).map((l) => '_locales/' + l + '/messages.json'); } catch (_) { return []; } })();
  for (const n of locSource) if (!f[n]) erreurs.push('fichier manquant : ' + n); else if (!Buffer.from(f[n]).equals(fs.readFileSync(path.join(source, n)))) erreurs.push('fichier différent de la source (zip périmé) : ' + n);
  for (const n of noms.filter((x) => LOCALE.test(x))) if (!locSource.includes(n)) erreurs.push('fichier en trop : ' + n);
  let man = null;
  try { man = JSON.parse(f['manifest.json'].toString('utf8')); } catch (_) { erreurs.push('manifest.json absent de la racine du zip (ou illisible)'); }
  const attendus = fs.readdirSync(source).filter((x) => fs.statSync(path.join(source, x)).isFile() && x !== 'README.md');
  const manquants = attendus.filter((x) => !f[x]);
  // Le paquet EST la source, à trois différences près (scripts/_paquet-boutique.cjs) : la ligne <paquet-boutique>, les accès facultatifs
  // des sites fermés, les commentaires. `comparer` le prouve sur l'arbre du programme, fichier par fichier.
  const PB = require('./_paquet-boutique.cjs');
  const differents = attendus.filter((x) => f[x]).map((x) => { const r = PB.comparer(x, fs.readFileSync(path.join(source, x)), Buffer.from(f[x])); return r && x + ' (' + r + ')'; }).filter(Boolean);
  for (const n of noms) { const c = PB.concurrents(n, Buffer.from(f[n])); if (c.length) erreurs.push(`nom d’un outil concurrent dans ${n} : ${c.slice(0, 5).join(', ')}`); }
  const en_trop = noms.filter((x) => !attendus.includes(x) && !LOCALE.test(x));
  if (manquants.length) erreurs.push('fichiers manquants : ' + manquants.join(', '));
  if (differents.length) erreurs.push('fichiers différents de la source (zip périmé — node scripts/zip-extension.cjs) : ' + differents.join(', '));
  if (en_trop.length) erreurs.push('fichiers en trop (README, Orion, Firefox… n’y vont pas) : ' + en_trop.join(', '));
  if (!man) return { erreurs, infos };

  infos.version = man.version;
  const vSrc = JSON.parse(fs.readFileSync(path.join(source, 'manifest.json'), 'utf8')).version;
  const cv = /const CODE_VERSION\s*=\s*'([^']+)'/.exec(f['background.js'] ? f['background.js'].toString('utf8') : '');
  if (man.manifest_version !== 3) erreurs.push('Manifest V3 exigé (lu : ' + man.manifest_version + ')');
  if (man.version !== vSrc) erreurs.push(`version ${man.version} ≠ source ${vSrc}`);
  if (!cv || cv[1] !== man.version) erreurs.push(`CODE_VERSION ${cv && cv[1]} ≠ manifeste ${man.version}`);
  if ('key' in man) erreurs.push('« key » présent : la boutique donne l’identifiant elle-même (et l’app ne dépend d’aucun identifiant)');
  if ('update_url' in man) erreurs.push('« update_url » présent : la boutique pose sa propre adresse de mise à jour');
  // (23 déc.) Nom et résumé par `__MSG_…__` : chaque langue de `_locales` est jugée (nom ≤ 75, résumé ≤ 132), la langue par
  // défaut doit exister ; un message absent est une erreur (la boutique refuse le paquet).
  const msgs = messagesDuPaquet(man, f);
  for (const e of msgs.erreurs) erreurs.push(e);
  for (const [l, t] of Object.entries(msgs.langues)) {
    if (!t.name || String(t.name).length > 75) erreurs.push(`nom absent ou > 75 caractères (${l})`);
    if (!t.description || [...String(t.description)].length > 132) erreurs.push(`résumé (description du manifeste) absent ou > 132 caractères (${l} : ${[...String(t.description || '')].length})`);
  }
  infos.resume = msgs.defaut.description;
  infos.resumes = Object.fromEntries(Object.entries(msgs.langues).map(([l, t]) => [l, t.description]));
  const csp = (man.content_security_policy && man.content_security_policy.extension_pages) || '';
  const scriptSrc = (/script-src([^;]*)/.exec(csp) || [, ''])[1].trim();
  if (csp && (scriptSrc !== "'self'" && scriptSrc !== "'self' 'wasm-unsafe-eval'")) erreurs.push('CSP des pages de l’extension : script-src doit rester \'self\' (lu : ' + scriptSrc + ')');
  // Icônes
  const png = (b) => (b && b.length > 24 && b.readUInt32BE(0) === 0x89504e47) ? { l: b.readUInt32BE(16), h: b.readUInt32BE(20) } : null;
  for (const [taille, fichier] of Object.entries(man.icons || {})) {
    const d = png(f[fichier]);
    if (!d || d.l !== Number(taille) || d.h !== Number(taille)) erreurs.push(`icône ${taille} : ${fichier} absente ou pas ${taille} × ${taille}`);
  }
  if (!(man.icons || {})['128']) erreurs.push('icône 128 × 128 absente (exigée par la boutique)');

  // ── AUCUN CODE DISTANT ──
  const analyses = Object.fromEntries(noms.filter((n) => /\.js$/.test(n)).map((n) => [n, analyser(f[n].toString('utf8'))]));
  const js = Object.fromEntries(Object.entries(analyses).map(([n, a]) => [n, a.code]));
  infos.codeDistant = [];
  for (const [n, a] of Object.entries(analyses)) {
    if (!a.ast) { infos.codeDistant.push(`${n} : illisible par l’analyseur (${a.erreur}) — pas su ne vaut pas « propre »`); continue; }
    for (const quoi of new Set(codeDistantDans(a.ast))) infos.codeDistant.push(`${n} : ${quoi}`);
  }
  for (const [n, t] of Object.entries(js)) {
    // Chaque <script> posé dans une page : sa source est un fichier du paquet.
    const re = /createElement\(\s*['"]script['"]\s*\)/g; let m;
    while ((m = re.exec(t))) {
      const suite = t.slice(m.index, m.index + 400);
      const src = /\.src\s*=\s*([^;\n]+)/.exec(suite);
      const ok = src && (/^\s*[\w$.]*getURL\(\s*['"][\w./-]+\.js['"]\s*\)\s*$/.test(src[1]) || /^\s*['"][\w./-]+\.js['"]\s*$/.test(src[1]));
      if (!ok) infos.codeDistant.push(`${n} : <script> dont la source n’est pas un fichier du paquet (${src ? src[1].trim().slice(0, 60) : 'sans src'})`);
    }
  }
  for (const n of noms.filter((x) => /\.html?$/.test(x))) {
    const h = f[n].toString('utf8');
    for (const m of h.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const src = /\bsrc\s*=\s*["']([^"']+)["']/.exec(m[1]);
      if (!src && m[2].trim()) infos.codeDistant.push(`${n} : script en ligne (refusé par la CSP MV3)`);
      if (src && (/^[a-z]+:/i.test(src[1]) || src[1].startsWith('//') || !f[src[1].replace(/^\.\//, '')])) infos.codeDistant.push(`${n} : <script src="${src[1]}"> hors du paquet`);
    }
  }
  for (const x of infos.codeDistant) erreurs.push('code distant : ' + x);

  // ── CHAQUE AUTORISATION SERT, ET EST JUSTIFIÉE ──
  const code = Object.values(js).join('\n');
  // `opts.textesFiches` : { 'fiche-en.md': '…' } remplace la fiche lue sur le disque (mutations de l'audit, rien n'est écrit).
  const fiches = FICHES.map((p) => { const t = opts.textesFiches && opts.textesFiches[path.basename(p)]; if (typeof t === 'string') return t; try { return fs.readFileSync(p, 'utf8'); } catch (_) { return null; } });
  if (opts.fiches !== false) fiches.forEach((t, i) => { if (t === null) erreurs.push('fiche absente : ' + path.relative(RACINE, FICHES[i])); });
  // Le résumé de chaque fiche est celui que la boutique affichera dans SA langue (`_locales/<l>`), et chaque langue du paquet a sa fiche.
  if (opts.fiches !== false) {
    const entre = (t, b) => { const r = new RegExp('<!-- ' + b + ' -->\\n([\\s\\S]*?)\\n<!-- /' + b + ' -->').exec(t || ''); return r ? r[1].trim() : null; };
    fiches.forEach((t, i) => { const l = LANGUES_FICHE[i]; const attendu = (infos.resumes || {})[l]; if (t !== null && attendu !== undefined && entre(t, 'resume') !== attendu) erreurs.push(`résumé de fiche-${l}.md ≠ _locales/${l} (« ${attendu} »)`); });
    for (const l of Object.keys(infos.resumes || {})) if (l !== '(manifeste)' && !LANGUES_FICHE.includes(l)) erreurs.push('langue ' + l + ' dans _locales sans fiche docs/web-store/fiche-' + l + '.md');
  }
  infos.permissions = man.permissions || [];
  for (const p of infos.permissions) {
    if (!USAGES[p]) erreurs.push(`autorisation « ${p} » : aucun usage connu (table USAGES) — la retirer, ou prouver son usage et la justifier`);
    else if (!USAGES[p].test(code)) erreurs.push(`autorisation « ${p} » : le code ne s’en sert plus — la retirer du manifeste (nouvelle version)`);
    if (opts.fiches !== false) fiches.forEach((t, i) => { if (t !== null && !t.includes('`' + p + '`')) erreurs.push(`autorisation « ${p} » sans justification dans ${path.basename(FICHES[i])}`); });
  }
  const hotesCs = (man.content_scripts || []).flatMap((c) => c.matches || []);
  infos.hotes = [...new Set([...(man.host_permissions || []), ...(man.optional_host_permissions || [])])];
  const texteManifeste = JSON.stringify(man.content_scripts || []);
  for (const h of infos.hotes) {
    const d = domaineDe(h);
    const reD = new RegExp(d.split('.').map((x) => x.replace(/[-]/g, '\\-')).join('\\\\?\\.'), 'i');   // « vinted.net », ou « vinted\.net » écrit dans une expression régulière
    if (!reD.test(code) && !reD.test(texteManifeste)) erreurs.push(`hôte ${h} : ni le code ni les scripts de contenu ne le visent — le retirer`);
    if (opts.fiches !== false) fiches.forEach((t, i) => { if (t !== null && !t.includes('`' + h + '`')) erreurs.push(`hôte ${h} sans justification dans ${path.basename(FICHES[i])}`); });
  }
  for (const h of [...new Set(hotesCs)].filter((x) => !infos.hotes.includes(x))) {
    if (opts.fiches !== false) fiches.forEach((t, i) => { if (t !== null && !t.includes('`' + h + '`')) erreurs.push(`site des scripts de contenu ${h} sans justification dans ${path.basename(FICHES[i])}`); });
  }
  if (man.externally_connectable) {
    const ec = man.externally_connectable.matches || [];
    if (ec.length !== 1 || ec[0] !== 'https://vrm.center/*') erreurs.push('externally_connectable doit rester la seule app VRM (https://vrm.center/*) : lu ' + JSON.stringify(ec));
  }
  return { erreurs, infos };
}

module.exports = { messagesDuPaquet, verifierPaquet, lireZip, USAGES, ZIP_PUBLIC, ZIP_DOSSIER, sansCommentaires, analyser, codeDistantDans };

if (require.main === module) {
  const args = process.argv.slice(2);
  const iS = args.indexOf('--sortie');
  const sortie = iS >= 0 ? path.resolve(args[iS + 1] || '') : ZIP_PUBLIC;
  if (!args.includes('--verifier')) {
    const { paquetWebStore } = require('./zip-extension.cjs');
    paquetWebStore(SOURCE, sortie);
    console.log('✓ ' + path.relative(process.cwd(), sortie));
  }
  if (!fs.existsSync(sortie)) { console.error('✗ ' + sortie + ' introuvable — node scripts/paquet-web-store.cjs'); process.exit(1); }
  const { erreurs, infos } = verifierPaquet(fs.readFileSync(sortie));
  console.log(`  version ${infos.version} · ${infos.fichiers} fichiers · ${infos.permissions ? infos.permissions.length : 0} autorisations · ${infos.hotes ? infos.hotes.length : 0} hôtes`);
  if (erreurs.length) { console.error('✗ Paquet NON prêt pour le Web Store :\n  · ' + erreurs.join('\n  · ')); process.exit(1); }
  console.log('✓ prêt pour le Chrome Web Store : manifest.json à la racine, même code que le zip servi, aucun code distant, chaque autorisation sert et est justifiée.');
}
