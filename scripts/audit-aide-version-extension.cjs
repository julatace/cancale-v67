// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'AIDE D'INSTALLATION DIT LA VERSION SERVIE, JAMAIS UNE VERSION FIGÉE
//        node scripts/audit-aide-version-extension.cjs [--mutation]
//  (18 déc., revue de lancement n°8) public/aide/extension.html disait « la version servie aujourd'hui est la
//  5.409.0 » quand vrm.center servait la 5.684.0 : un client croyait être à jour avec une extension de 275 versions
//  de retard.
//   A1 ni la source (scripts/aide-contenu.cjs) ni la page générée n'écrivent un numéro après « version servie » ;
//   A2 la page porte la case `data-version-extension` (« la plus récente » sans JavaScript) ;
//   A3 public/aide/aide.js, EXÉCUTÉ sur une fausse page : la case prend la version de public/extension-version.json
//      (lue telle quelle) ; fichier illisible ou mal formé ⇒ « la plus récente » reste, jamais un faux numéro.
//  --mutation : chaque règle rougit sur une copie affaiblie (rien n'est écrit).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (rel) => { try { return fs.readFileSync(path.join(R, rel), 'utf8'); } catch (_) { return ''; } };
const etat = () => ({ contenu: lire('scripts/aide-contenu.cjs'), page: lire('public/aide/extension.html'), js: lire('public/aide/aide.js'), version: lire('public/extension-version.json') });

// Joue aide.js sur une page qui a UNE case de version ; rend son texte une fois la lecture faite.
async function jouer(js, reponse) {
  const caseV = { textContent: 'la plus récente', attrs: { 'data-version-extension': '' }, setAttribute(k, v) { this.attrs[k] = v; } };
  const document = {
    readyState: 'complete', documentElement: { setAttribute() {} },
    getElementById: () => null,
    querySelectorAll: (sel) => (sel === '[data-version-extension]' ? [caseV] : []),
    addEventListener() {},
  };
  const appels = [];
  const fetch = (u) => { appels.push(String(u)); if (String(u).includes('/extension-version.json')) return reponse(); return Promise.resolve({ ok: false, json: async () => null }); };
  const ctx = { document, fetch, localStorage: { getItem: () => null }, location: { search: '', href: '' }, URLSearchParams, String, RegExp, Array, Promise };
  ctx.window = ctx;
  try { vm.runInNewContext(js, ctx, { timeout: 2000 }); } catch (e) { return { erreur: e.message }; }
  for (let i = 0; i < 20; i++) await new Promise((ok) => setImmediate(ok));
  return { texte: caseV.textContent, appels };
}

async function juger(x, bavard = true) {
  let ko = 0;
  const dit = (bon, quoi, detail) => { if (!bon) ko++; if (bavard) console.log(`  ${bon ? '✅' : '❌'} ${quoi}${!bon && detail ? ' — ' + detail : ''}`); };
  const fige = /version servie[^.<]{0,40}\d+\.\d{3}/i;
  dit(!fige.test(x.contenu), 'A1 scripts/aide-contenu.cjs : aucun numéro figé après « version servie »', (fige.exec(x.contenu) || [])[0]);
  dit(!fige.test(x.page), 'A1 public/aide/extension.html : aucun numéro figé après « version servie »', (fige.exec(x.page) || [])[0]);
  dit(/<b data-version-extension="">la plus récente<\/b>/.test(x.page), 'A2 la page porte la case de version (« la plus récente » sans JavaScript)');
  let servie = null; try { servie = JSON.parse(x.version).version; } catch (_) {}
  dit(/^\d+(\.\d+){1,3}$/.test(String(servie || '')), 'A3 public/extension-version.json est lisible', x.version.slice(0, 80));
  const ok = await jouer(x.js, async () => ({ ok: true, json: async () => JSON.parse(x.version) }));
  dit(ok.texte === servie && ok.appels.some((u) => u.includes('/extension-version.json')), `A3 aide.js écrit la version servie (${servie})`, JSON.stringify(ok));
  const casse = await jouer(x.js, async () => ({ ok: true, json: async () => ({ version: '<img src=x>' }) }));
  dit(casse.texte === 'la plus récente', 'A3 version mal formée ⇒ « la plus récente » reste', JSON.stringify(casse));
  const panne = await jouer(x.js, async () => ({ ok: false, json: async () => null }));
  dit(panne.texte === 'la plus récente', 'A3 fichier absent (404) ⇒ « la plus récente » reste', JSON.stringify(panne));
  return ko;
}

const MUTATIONS = {
  'numéro figé dans la source': (x) => { x.contenu = x.contenu.replace('La version servie aujourd’hui : {{version-extension}}.', 'La version servie aujourd’hui est la **5.409.0**.'); },
  'numéro figé dans la page': (x) => { x.page = x.page.replace('<b data-version-extension="">la plus récente</b>', '<b>5.409.0</b>'); },
  'aide.js ne lit plus': (x) => { x.js = x.js.replace("function demarrer() { brancher(); versionServie(); }", 'function demarrer() { brancher(); }'); },
  'aide.js sans garde': (x) => { x.js = x.js.replace('if (!/^\\d+(\\.\\d+){1,3}$/.test(v)) return;', ''); },
};

(async () => {
  console.log('── audit-aide-version-extension');
  const ko = await juger(etat());
  console.log(ko ? `❌ audit-aide-version-extension : ${ko} rouge(s)` : '✅ audit-aide-version-extension : tout est vert');
  if (process.argv.includes('--mutation')) {
    let vues = 0;
    for (const [nom, f] of Object.entries(MUTATIONS)) {
      const x = etat(); const avant = JSON.stringify(x); f(x);
      const k = JSON.stringify(x) !== avant ? await juger(x, false) : 0;
      console.log(`  ${k ? '✅' : '❌'} mutation « ${nom} » ⇒ ${k} rouge(s)`); if (k) vues++;
    }
    const toutes = vues === Object.keys(MUTATIONS).length;
    console.log(toutes ? '✅ chaque mutation est vue' : '❌ une mutation passe inaperçue');
    process.exit(ko || !toutes ? 1 : 0);
  }
  process.exit(ko ? 1 : 0);
})();
