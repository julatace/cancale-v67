// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LA NOUVELLE VERSION EST RANGÉE AVANT D'ÊTRE OUVERTE » (28 déc. 2026, lot vitesse-ouverture)
//
//  Julien, 28 déc. : « l'application doit être beaucoup plus rapide ». Une mise en ligne pendant que l'app est ouverte : la page
//  la voit (src/main.jsx `autoUpdate`) et propose « Mettre à jour » ; le rechargement suivant téléchargeait TOUS les fichiers
//  de la nouvelle version pendant l'écran de démarrage. Maintenant la page demande au service worker de les ranger tout de suite
//  (`VRM_PRECHAUFFER_VERSION`, public/sw.js `prechaufferVersion`). Ici, le VRAI public/sw.js tourne avec une réserve et un
//  réseau factices (même montage qu'audit-demarrage-a-jour) :
//    P1 · la nouvelle version vue : ses fichiers d'ouverture (entrée, feuilles, data-js, data-css, ensuite, ouverture) et ses
//         scripts de démarrage sont rangés, la coquille en dernier ; jamais ceux de la page d'accueil publique (`data-js-accueil`) ;
//    P2 · l'ouverture suivante (le rechargement) : la page ET chacun de ses fichiers viennent de la réserve, aucun au réseau ;
//    P3 · le serveur sert une AUTRE version que celle demandée : rien n'est rangé, la coquille gardée ne change pas ;
//    P4 · un fichier manque (404) : la coquille et les scripts de démarrage ne sont PAS rangés (l'ouverture suivante passe au
//         réseau, comme avant) ;
//    P5 · une navigation part pendant le préchauffage : il s'arrête (plus un fichier demandé), la coquille n'est pas rangée ;
//    P6 · un nom qui n'est pas celui d'un script principal : rien n'est demandé ;
//    P7 · la règle de la page (src/miseAJour.js `doitPrechauffer`) : oui pour « proposer » ou « rien » (version refusée), jamais
//         quand la page recharge tout de suite (la navigation télécharge elle-même), ni pour la même version ;
//    P8 · src/main.jsx l'appelle dans `check` et envoie le message au service worker qui contrôle la page.
//  `node scripts/audit-prechauffer-version.cjs` · `SW=<fichier>` (un autre sw.js, pour la mutation).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
const SW = process.env.SW || path.join(RACINE, 'public', 'sw.js');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d != null ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };
const ORIGINE = 'https://vrm.exemple';
// La forme d'index.html bâti (vite.config.js `prechargerApp` : la balise de public/demarrage-app.js et ses listes).
const fichiersDe = (v) => ({
  js: [`/assets/App-${v}.js`, `/assets/ouvrir-${v}.js`], css: [`/assets/App-${v}.css`, `/assets/Ile-${v}.css`],
  ensuite: [`/assets/Comptabilite-${v}.js`, `/assets/ComptaJuste-${v}.js`], ouverture: [`/assets/Comptabilite-Journee-${v}.js`, `/assets/Courbe-${v}.js`],
  accueil: [`/assets/Accueil-${v}.js`, `/assets/CartesOffres-${v}.js`],
});
const page = (v) => { const f = fichiersDe(v); return `<!doctype html><html><head><script src="/demarrage-app.js" data-js="${f.js.join(',')}" data-css="${f.css.join(',')}" data-js-ensuite="${f.ensuite.join(',')}" data-js-ouverture="ventes=${f.ouverture.join(',')}" data-css-noms="App-${v},Ile-${v}" data-js-accueil="${f.accueil.join(',')}"></script><script src="/demarrage-theme.js"></script><script type="module" crossorigin src="/assets/index-${v}.js"></script><link rel="stylesheet" crossorigin href="/assets/index-${v}.css"></head><body></body></html>`; };
const ouverture = (v) => { const f = fichiersDe(v); return [`/assets/index-${v}.js`, `/assets/index-${v}.css`, ...f.js, ...f.css, ...f.ensuite, ...f.ouverture]; };

function monter(versionGardee, versionEnLigne) {
  const reserve = new Map(), demandes = [], ecoute = {}; const etat = { v: versionEnLigne, absent: null, retenir: null, apres: null };
  const cle = (r) => new URL(typeof r === 'string' ? r : r.url, ORIGINE).pathname;
  const rep = (corps, type) => { const r = new Response(corps, { status: 200, headers: { 'content-type': type } }); Object.defineProperty(r, 'type', { value: 'basic' }); const c = r.clone.bind(r); r.clone = () => { const x = c(); Object.defineProperty(x, 'type', { value: 'basic' }); return x; }; return r; };
  const cache = { match: async (r) => (reserve.has(cle(r)) ? new Response(reserve.get(cle(r)), { status: 200 }) : undefined), put: async (r, x) => { reserve.set(cle(r), await x.text()); },
    keys: async () => [...reserve.keys()].map((k) => ({ url: ORIGINE + k })), delete: async (r) => reserve.delete(cle(r)) };
  const fetchFaux = async (r) => {
    const p = cle(r); demandes.push(p);
    if (etat.retenir && /^\/assets\//.test(p)) { const t = etat.retenir; etat.retenir = null; await t; }
    if (etat.absent && etat.absent.test(p)) return new Response('', { status: 404 });
    if (p === '/') return rep(page(etat.v), 'text/html');
    if (p === '/version-app.json') return rep(JSON.stringify({ index: `/assets/index-${etat.v}.js` }), 'application/json');
    if (/^\/demarrage-/.test(p) || /^\/assets\//.test(p)) return rep(p + ' ' + etat.v, 'text/javascript');
    return new Response('', { status: 404 });
  };
  class Req extends Request { constructor(u, o) { super(typeof u === 'string' ? new URL(u, ORIGINE).href : u, o); } }
  const ctx = { self: null, caches: { open: async () => cache, keys: async () => ['vrm-shell-v6'], delete: async () => true }, clients: { claim: async () => {}, matchAll: async () => [] }, fetch: fetchFaux, Request: Req, Response, Headers, URL, URLSearchParams, setTimeout, clearTimeout, console, location: { origin: ORIGINE }, atob, Uint8Array };
  ctx.self = { addEventListener: (n, f) => { ecoute[n] = f; }, location: { origin: ORIGINE, hostname: 'vrm.exemple' }, registration: {}, skipWaiting: () => {}, clients: ctx.clients };
  if (versionGardee) { reserve.set('/', page(versionGardee)); for (const n of [...ouverture(versionGardee), '/demarrage-app.js', '/demarrage-theme.js']) reserve.set(n, n + ' ' + versionGardee); }
  vm.createContext(ctx);
  // Le réchauffage complet (15 s après une navigation) n'est pas ce qu'on juge ici : il ne part jamais pendant l'audit.
  vm.runInContext(fs.readFileSync(SW, 'utf8').replace(/const ATTENTE_RECHAUFFE_MS = \d+;/, 'const ATTENTE_RECHAUFFE_MS = 1e9;'), ctx, { filename: 'sw.js' });
  const attentes = [];
  const message = (data) => { ecoute.message({ data, source: { id: 'page-1' }, ports: [], waitUntil: (x) => { attentes.push(Promise.resolve(x).catch(() => {})); } }); return Promise.all(attentes.splice(0)); };
  const demander = async (p, mode) => { let r = null; const req = { url: ORIGINE + p, method: 'GET', mode: mode || 'no-cors', cache: 'default', destination: mode ? 'document' : 'script', headers: new Headers(), clone() { return this; } }; ecoute.fetch({ request: req, respondWith: (x) => { r = x; }, waitUntil: (x) => { Promise.resolve(x).catch(() => {}); } }); return r ? (await r).text() : null; };
  return { reserve, demandes, etat, message, demander };
}
const calme = () => new Promise((r) => setTimeout(r, 80));
const version = (html) => ((String(html || '').match(/\/assets\/index-([A-Za-z0-9_-]+)\.js/) || [])[1] || null);

(async () => {
  // ── P1 / P2 ──
  let m = monter('AVANT', 'NEUF');
  await m.message({ type: 'VRM_PRECHAUFFER_VERSION', index: '/assets/index-NEUF.js' });
  const manquent = ouverture('NEUF').filter((n) => !/ NEUF$/.test(m.reserve.get(n) || ''));
  dit(!manquent.length, `P1 les ${ouverture('NEUF').length} fichiers d'ouverture de la nouvelle version sont rangés`, manquent);
  dit(version(m.reserve.get('/')) === 'NEUF' && / NEUF$/.test(m.reserve.get('/demarrage-theme.js') || '') && / NEUF$/.test(m.reserve.get('/demarrage-app.js') || ''), 'P1 la coquille et ses scripts de démarrage sont ceux de la nouvelle version', [version(m.reserve.get('/')), m.reserve.get('/demarrage-theme.js')]);
  const accueil = fichiersDe('NEUF').accueil.filter((n) => m.demandes.includes(n) || m.reserve.has(n));
  dit(!accueil.length, 'P1 rien de la page d’accueil publique (data-js-accueil) n’est téléchargé', accueil);
  const ordre = m.demandes.filter((p) => p === '/' || /^\/assets\//.test(p));
  dit(ordre[0] === '/' && ordre.filter((p) => p === '/').length === 1, 'P1 la coquille est lue une fois, avant ses fichiers', ordre.slice(0, 4));
  // L'ouverture suivante : la page (rechargement) et chacun de ses fichiers.
  m.demandes.length = 0;
  const p2 = await m.demander('/', 'navigate');
  const servis = []; for (const n of ouverture('NEUF')) servis.push([n, await m.demander(n)]);
  await calme();
  // (La relecture de fond de la coquille, `relireCoquille`, peut demander d'autres noms : ce n'est pas l'ouverture.)
  const auReseau = m.demandes.filter((p) => ouverture('NEUF').includes(p));
  dit(version(p2) === 'NEUF', 'P2 le rechargement ouvre la nouvelle version', version(p2));
  dit(!auReseau.length && servis.every(([n, t]) => t === n + ' NEUF'), `P2 aucun de ses ${servis.length} fichiers ne passe par le réseau (tous viennent de la réserve)`, auReseau);
  // Le même message une 2e fois : déjà rangée, aucun fichier redemandé.
  m.demandes.length = 0; await m.message({ type: 'VRM_PRECHAUFFER_VERSION', index: '/assets/index-NEUF.js' });
  dit(!m.demandes.some((p) => /^\/assets\//.test(p)), 'P2 redemandé pour une version déjà rangée : rien n’est retéléchargé', m.demandes);

  // ── P3 : une autre version en ligne ──
  m = monter('AVANT', 'AUTRE');
  await m.message({ type: 'VRM_PRECHAUFFER_VERSION', index: '/assets/index-NEUF.js' });
  dit(version(m.reserve.get('/')) === 'AVANT' && !m.demandes.some((p) => /^\/assets\//.test(p)), 'P3 le serveur sert une autre version : aucun fichier demandé, la coquille gardée ne change pas', [version(m.reserve.get('/')), m.demandes]);

  // ── P4 : un fichier manque ──
  m = monter('AVANT', 'NEUF'); m.etat.absent = /Courbe-NEUF/;
  await m.message({ type: 'VRM_PRECHAUFFER_VERSION', index: '/assets/index-NEUF.js' });
  dit(version(m.reserve.get('/')) === 'AVANT' && /AVANT$/.test(m.reserve.get('/demarrage-theme.js') || ''), 'P4 un fichier manque (404) : ni la coquille ni ses scripts de démarrage ne sont rangés', [version(m.reserve.get('/')), m.reserve.get('/demarrage-theme.js')]);

  // ── P5 : une navigation pendant le préchauffage ──
  m = monter('AVANT', 'NEUF'); let lache; m.etat.retenir = new Promise((r) => { lache = r; });
  const enCours = m.message({ type: 'VRM_PRECHAUFFER_VERSION', index: '/assets/index-NEUF.js' });
  await calme();
  const avantNav = m.demandes.filter((p) => /^\/assets\//.test(p)).length;
  m.demander('/', 'navigate').catch(() => {});
  await calme(); const nNav = m.demandes.length; lache(); await enCours; await calme();
  const apresNav = m.demandes.slice(nNav).filter((p) => /^\/assets\//.test(p));
  dit(avantNav === 1 && apresNav.length === 0, 'P5 une navigation part : le préchauffage s’arrête (plus aucun fichier demandé par lui)', { avantNav, apresNav });
  dit(version(m.reserve.get('/')) !== 'NEUF' || m.reserve.get('/') === page('NEUF'), 'P5 la coquille n’est pas rangée par un préchauffage arrêté', version(m.reserve.get('/')));

  // ── P6 : un nom quelconque ──
  m = monter('AVANT', 'NEUF');
  for (const x of ['/assets/App-NEUF.js', 'https://ailleurs.exemple/assets/index-NEUF.js', '/assets/index-NEUF.js?x=1', null, 42]) await m.message({ type: 'VRM_PRECHAUFFER_VERSION', index: x });
  dit(!m.demandes.length, 'P6 un nom qui n’est pas un script principal : rien n’est demandé', m.demandes);

  // ── P7 : la règle de la page ──
  const { doitPrechauffer, decisionMaj } = await import(path.join(RACINE, 'src', 'miseAJour.js'));
  const cas = [
    [{ actuelle: 'assets/index-A.js', serveur: 'assets/index-B.js', decision: 'proposer' }, true],
    [{ actuelle: 'assets/index-A.js', serveur: 'assets/index-B.js', decision: 'rien' }, true],
    [{ actuelle: 'assets/index-A.js', serveur: 'assets/index-B.js', decision: 'recharger' }, false],
    [{ actuelle: 'assets/index-A.js', serveur: 'assets/index-A.js', decision: 'rien' }, false],
    [{ actuelle: null, serveur: 'assets/index-B.js', decision: 'proposer' }, false],
    [{ actuelle: 'assets/index-A.js', serveur: null, decision: 'proposer' }, false],
  ];
  const faux = cas.filter(([a, att]) => doitPrechauffer(a) !== att);
  dit(!faux.length, `P7 doitPrechauffer : ${cas.length} cas (proposer/rien ⇒ oui ; recharger, même version, inconnue ⇒ non)`, faux);
  // La décision réelle d'une page visible, sans geste en cours : « proposer » ⇒ préchauffée.
  const d = decisionMaj({ actuelle: 'assets/index-A.js', serveur: 'assets/index-B.js' });
  dit(d === 'proposer' && doitPrechauffer({ actuelle: 'assets/index-A.js', serveur: 'assets/index-B.js', decision: d }), 'P7 une page visible qui voit une mise en ligne la préchauffe', d);

  // ── P8 : src/main.jsx l'appelle ──
  const main = fs.readFileSync(path.join(RACINE, 'src', 'main.jsx'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
  const corpsCheck = (main.match(/const check = async \(\) => \{[\s\S]*?\n  \};/) || [''])[0];
  dit(/doitPrechauffer\(\{\s*actuelle:\s*current,\s*serveur:\s*fp/.test(corpsCheck) && /serviceWorker\.controller[\s\S]{0,120}postMessage\(\{\s*type:\s*'VRM_PRECHAUFFER_VERSION',\s*index:\s*'\/'\s*\+\s*fp\s*\}/.test(corpsCheck), 'P8 src/main.jsx `check` demande le préchauffage au service worker de la page', corpsCheck.slice(0, 120));

  console.log(ko ? `❌ audit-prechauffer-version : ${ko} rouge(s)` : '✅ audit-prechauffer-version : une version vue en ligne est rangée avant d’être ouverte');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit-prechauffer-version a planté :', e && e.stack); process.exit(1); });
