// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « LES SCRIPTS DE DÉMARRAGE SONT CEUX DE LA PAGE SERVIE » (27 déc. 2026)
//
//  Capture de Julien, 27 déc. 8 h 22, le matin d'une mise en ligne : sur Ventes → « Terminées », le squelette gris passait PAR-DESSUS les
//  onglets. La page venait du réseau (nouvelle version) ; `/demarrage-titres.js`, au nom sans empreinte, venait de la réserve du service
//  worker (version de la veille) et ne donnait pas la forme des écrans que la nouvelle app attend.
//  Ici, le VRAI public/sw.js tourne avec une réserve et un réseau factices :
//    A1 · nouvelle version en ligne : la page ET ses scripts de démarrage viennent du réseau ;
//    A2 · ils sont rangés : à l'ouverture suivante (même version) ils viennent de la réserve, sans attendre le réseau ;
//    A3 · réseau perdu entre la page et son script : celui de la réserve est servi (jamais une erreur) ;
//    A4 · même version : rien n'est redemandé avant la première image ;
//    A5 · ce fichier activé pour la première fois : les scripts gardés sont relus derrière, et l'activation ne les attend pas.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const SW = process.env.SW || path.join(__dirname, '..', 'public', 'sw.js');
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d != null ? ' — ' + JSON.stringify(d) : '')); };
const page = (v) => `<!doctype html><script src="/demarrage-theme.js"></script><script src="/demarrage-titres.js"></script><script type="module" src="/assets/index-${v}.js"></script><link rel="stylesheet" href="/assets/index-${v}.css">`;
const ORIGINE = 'https://vrm.exemple';

function monter(versionGardee, versionEnLigne) {
  const reserve = new Map(), demandes = [], ecoute = {}; const etat = { v: versionEnLigne, coupe: null, retenir: null };
  const cle = (r) => new URL(typeof r === 'string' ? r : r.url, ORIGINE).pathname;
  const rep = (corps, type) => { const r = new Response(corps, { status: 200, headers: { 'content-type': type } }); Object.defineProperty(r, 'type', { value: 'basic' }); const c = r.clone.bind(r); r.clone = () => { const x = c(); Object.defineProperty(x, 'type', { value: 'basic' }); return x; }; return r; };
  const cache = { match: async (r) => (reserve.has(cle(r)) ? new Response(reserve.get(cle(r)), { status: 200 }) : undefined), put: async (r, x) => { reserve.set(cle(r), await x.text()); },
    keys: async () => [...reserve.keys()].map((k) => ({ url: ORIGINE + k })), delete: async (r) => reserve.delete(cle(r)) };
  const fetchFaux = async (r) => {
    const p = cle(r); demandes.push(p); if (etat.retenir) await etat.retenir;
    if (etat.coupe && etat.coupe.test(p)) throw new TypeError('réseau coupé');
    if (p === '/') return rep(page(etat.v), 'text/html'); if (p === '/version-app.json') return rep(JSON.stringify({ index: `/assets/index-${etat.v}.js` }), 'application/json');
    if (/^\/demarrage-/.test(p) || /^\/assets\/index-/.test(p)) return rep(p + ' ' + etat.v, 'text/javascript');
    return new Response('', { status: 404 });
  };
  class Req extends Request { constructor(u, o) { super(typeof u === 'string' ? new URL(u, ORIGINE).href : u, o); } }
  const ctx = { self: null, caches: { open: async () => cache, keys: async () => ['vrm-shell-v6'], delete: async () => true }, clients: { claim: async () => {}, matchAll: async () => [] }, fetch: fetchFaux, Request: Req, Response, Headers, URL, URLSearchParams, setTimeout, clearTimeout, console, location: { origin: ORIGINE }, atob, Uint8Array };
  ctx.self = { addEventListener: (n, f) => { ecoute[n] = f; }, location: { origin: ORIGINE, hostname: 'vrm.exemple' }, registration: {}, skipWaiting: () => {}, clients: ctx.clients };
  if (versionGardee) for (const [k, t] of [['/', page(versionGardee)], [`/assets/index-${versionGardee}.js`, 'x'], [`/assets/index-${versionGardee}.css`, 'x'], ['/demarrage-theme.js', '/demarrage-theme.js ' + versionGardee], ['/demarrage-titres.js', '/demarrage-titres.js ' + versionGardee]]) reserve.set(k, t);
  vm.createContext(ctx); vm.runInContext(fs.readFileSync(SW, 'utf8').replace(/const ATTENTE_RECHAUFFE_MS = \d+;/, 'const ATTENTE_RECHAUFFE_MS = 0;'), ctx, { filename: 'sw.js' });
  const demander = async (p, mode) => { let r = null; const req = { url: ORIGINE + p, method: 'GET', mode: mode || 'no-cors', cache: 'default', destination: mode ? 'document' : 'script', headers: new Headers(), clone() { return this; } }; ecoute.fetch({ request: req, respondWith: (x) => { r = x; }, waitUntil: (x) => { Promise.resolve(x).catch(() => {}); } }); return r ? (await r).text() : null; };
  return { reserve, demandes, etat, demander, ecoute };
}
const calme = () => new Promise((r) => setTimeout(r, 60));

(async () => {
  const S = ['/demarrage-theme.js', '/demarrage-titres.js'];
  let m = monter('AVANT', 'NEUF');
  const p = await m.demander('/', 'navigate'); const t = []; for (const s of S) t.push(await m.demander(s));
  dit(/index-NEUF/.test(p) && t.every((x) => / NEUF$/.test(x)), 'A1 nouvelle version : la page et ses scripts de démarrage viennent tous du réseau', t);
  await calme();
  dit(S.every((s) => / NEUF$/.test(m.reserve.get(s))), 'A2 ils sont rangés avec elle', S.map((s) => m.reserve.get(s)));
  m.demandes.length = 0; m.etat.retenir = new Promise(() => {}); const encore = await Promise.race([m.demander(S[1]), new Promise((r) => setTimeout(() => r('attend le réseau'), 300))]);
  dit(/ NEUF$/.test(encore), 'A2 l’ouverture suivante les prend dans la réserve, sans attendre le réseau', encore);
  m = monter('AVANT', 'NEUF'); m.etat.coupe = /demarrage-/; await m.demander('/', 'navigate'); const secours = await m.demander(S[1]).catch((e) => String(e));
  dit(/ AVANT$/.test(secours), 'A3 réseau perdu juste après la page : le script de la réserve, jamais une erreur', secours);
  m = monter('MEME', 'MEME'); await m.demander('/', 'navigate'); m.etat.retenir = new Promise(() => {}); const meme = await Promise.race([m.demander(S[1]), new Promise((r) => setTimeout(() => r('attend le réseau'), 300))]);
  dit(/ MEME$/.test(meme), 'A4 même version : le script vient de la réserve, tout de suite', meme);
  m = monter('AVANT', 'NEUF'); let lache; m.etat.retenir = new Promise((r) => { lache = r; }); let fini = null; m.ecoute.activate({ waitUntil: (x) => { fini = x; } });
  const attendu = await Promise.race([Promise.resolve(fini).then(() => 'active'), new Promise((r) => setTimeout(() => r('attend le réseau'), 300))]); lache(); m.etat.retenir = null; await calme();
  dit(attendu === 'active' && S.every((s) => / NEUF$/.test(m.reserve.get(s))), 'A5 à l’activation : relus derrière, sans retenir la page', [attendu, S.map((s) => m.reserve.get(s))]);
  console.log(ko ? `❌ audit-demarrage-a-jour : ${ko} rouge(s)` : '✅ audit-demarrage-a-jour : la page et ses scripts de démarrage sont de la même version');
  process.exit(ko ? 1 : 0);
})();
