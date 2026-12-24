// ════════════════════════════════════════════════════════════════════════════
// AUDIT — LES ÉCHECS DE LA ROUTE eBAY DANS LA LANGUE DU VENDEUR (24 déc., lot ebay-traduction)
// eBay ouvre à toute l'Europe : une phrase d'échec de la route (api/ebay.js, api/_lib/ebay*.js) se lit dans SA langue.
//  T1 la table { phrase → code } (api/_lib/ebay-textes.js) et le français (src/i18n/langues/fr/ebayServeur.js) sont
//     ceux que refabrique scripts/ebay-textes-serveur.cjs depuis le code du serveur (une phrase ajoutée sans eux ⇒ rouge) ;
//  T2 chaque code a sa phrase en en, es, it, de (mêmes variables {x}) ;
//  T3 `avecCodeTexte` pose le code sur un échec connu, ne touche ni une réussite ni une phrase inconnue ;
//  T4 la route passe CHAQUE réponse par `avecCodeTexte` (le `res.json` de `resAvecQuota`, exécuté) ;
//  T5 l'app (src/ebay/erreurServeur.js) : hors français ⇒ la phrase traduite par le code ; en français ⇒ la phrase de la
//     route ; un code sans clé ⇒ la raison, puis la phrase de la route.
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['T1 une phrase ajoutée au serveur sans relancer le script', 'api/_lib/ebay-temps-reel.js', /error: '/, "error: 'Phrase toute neuve, jamais relevée par le script.' || '", 'T1'],
    ['T4 la route ne pose plus le code', 'api/ebay.js', 'return json(avecCodeTexte(corpsAvecQuota(', 'return json((corpsAvecQuota(', 'T4'],
    ['T5 l’app ignore le code', 'src/ebay/erreurServeur.js', "if (langue !== 'fr' && c) {", "if (false && c) {", 'T5'],
    ['T3 le code posé sur une réussite', 'api/_lib/ebay-textes.js', "corps.ok !== false ||", "", 'T3'],
  ];
  let rouges = 0;
  for (const [nom, rel, avant, apres, attendu] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ets-'));
    // Seulement ce que l'audit lit (src/ entier est lourd) : la route, ses modules, le script, les dictionnaires du lot, l'app.
    fs.cpSync(path.join(R, 'api'), path.join(tmp, 'api'), { recursive: true });
    const copier = (rel) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.copyFileSync(path.join(R, rel), path.join(tmp, rel)); };
    for (const rel of ['scripts/ebay-textes-serveur.cjs', 'scripts/audit-ebay-textes-serveur.cjs', 'src/ebay/erreurServeur.js', 'package.json', ...['fr', 'en', 'es', 'it', 'de'].map((l) => `src/i18n/langues/${l}/ebayServeur.js`)]) copier(rel);
    try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(tmp, 'node_modules')); } catch (_) {}
    const f = path.join(tmp, rel); const s = fs.readFileSync(f, 'utf8');
    const t = typeof avant === 'string' ? s.replace(avant, apres) : s.replace(avant, apres);
    if (t === s) { console.log(`❓ ${nom} : mutation pas appliquée`); continue; }
    fs.writeFileSync(f, t);
    const r = spawnSync(process.execPath, [path.join(tmp, 'scripts', 'audit-ebay-textes-serveur.cjs')], { encoding: 'utf8', env: { ...process.env, AUDIT_RACINE: tmp } });
    const rouge = r.status !== 0 && new RegExp('❌ ' + attendu).test(r.stdout || '');
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation rouge : ${nom}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`${rouges}/${MUT.length} mutations rouges`);
  process.exit(rouges === MUT.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : ''}`); };
const imp = async (rel) => import(pathToFileURL(path.join(R, rel)).href + '?v=' + Math.random());
(async () => {
  // T1
  const g = spawnSync(process.execPath, [path.join(R, 'scripts', 'ebay-textes-serveur.cjs'), '--verifier'], { encoding: 'utf8', env: { ...process.env, TEXTES_RACINE: R } });
  dit(g.status === 0, 'T1 table et français refabriqués depuis le serveur (node scripts/ebay-textes-serveur.cjs)', (g.stdout || '') + (g.stderr || ''));
  const T = await imp('api/_lib/ebay-textes.js');
  const table = T.CODES_TEXTE_EBAY || {};
  const n = Object.keys(table).length;
  dit(n > 400, `T1 la table porte les phrases du serveur (${n})`);
  // T2
  const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');
  const fr = (await imp('src/i18n/langues/fr/ebayServeur.js')).default;
  for (const l of ['en', 'es', 'it', 'de']) {
    let d = {}; try { d = (await imp(`src/i18n/langues/${l}/ebayServeur.js`)).default; } catch (_) {}
    const manque = Object.values(table).filter((c) => typeof d['ebs.' + c] !== 'string' || !d['ebs.' + c].trim());
    const v = Object.values(table).filter((c) => typeof d['ebs.' + c] === 'string' && vars(d['ebs.' + c]) !== vars(fr['ebs.' + c]));
    dit(!manque.length && !v.length, `T2 ${l} : chaque code a sa phrase, mêmes variables`, { manque: manque.slice(0, 10), vars: v.slice(0, 10) });
  }
  // T3
  const [phrase, code] = Object.entries(table)[0] || [];
  const e = T.avecCodeTexte({ ok: false, reason: 'x', error: phrase });
  dit(e && e.codeTexte === code && e.error === phrase && e.reason === 'x', 'T3 un échec connu porte son code (le reste intact)', e);
  dit(!('codeTexte' in T.avecCodeTexte({ ok: true, error: phrase })) && !('codeTexte' in T.avecCodeTexte({ ok: false, error: 'Phrase que la table ne connaît pas.' })), 'T3 ni une réussite, ni une phrase inconnue');
  // T4 : le res.json de la route, exécuté (la fonction `resAvecQuota` et ses voisines extraites du fichier)
  const src = fs.readFileSync(path.join(R, 'api', 'ebay.js'), 'utf8');
  const m = src.match(/function resAvecQuota\(res\) \{[\s\S]*?\n\}/);
  let t4 = null;
  if (m) {
    try {
      const f = new Function('avecCodeTexte', 'corpsAvecQuota', '_quotaEbay', m[0] + '\nreturn resAvecQuota;');
      const resAvecQuota = f(T.avecCodeTexte, (o) => o, { getStore: () => null });
      let rendu = null; const res = resAvecQuota({ json: (o) => { rendu = o; return o; } });
      res.json({ ok: false, error: phrase }); t4 = rendu;
    } catch (err) { t4 = String(err); }
  }
  dit(t4 && t4.codeTexte === code, 'T4 la route pose le code sur ce qu’elle répond (resAvecQuota)', t4);
  // T5
  const S = await imp('src/ebay/erreurServeur.js');
  const traduire = (k) => (k === 'ebs.' + code ? 'TRADUIT' : k === 'ebt.panne.quota' ? 'QUOTA' : null);
  dit(S.messageServeurEbay({ ok: false, error: phrase, codeTexte: code }, { langue: 'de', traduire }) === 'TRADUIT', 'T5 hors français : la phrase traduite par son code');
  dit(S.messageServeurEbay({ ok: false, error: phrase, codeTexte: code }, { langue: 'fr', traduire }) === phrase, 'T5 en français : la phrase de la route');
  dit(S.messageServeurEbay({ ok: false, error: 'brut', codeTexte: 'inconnu', reason: 'quota' }, { langue: 'it', traduire }) === 'QUOTA' && S.messageServeurEbay({ ok: false, error: 'brut', codeTexte: 'inconnu' }, { langue: 'es', traduire }) === 'brut', 'T5 un code sans clé : la raison, sinon la phrase de la route');
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-textes-serveur : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
