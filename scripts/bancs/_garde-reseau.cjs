// ════════════════════════════════════════════════════════════════════════════
//  LA GARDE RÉSEAU DES BANCS (11 nov.) — aucun banc ne joint un vrai serveur.
//
//  Constat (journaux d'authentification de la PRODUCTION, 11 nov. 11:45 → 11:57) :
//  toutes les ~7 s, depuis des runners GitHub Actions, des GET /auth/v1/user avec un
//  jeton de banc (« invalid number of segments »), des POST /token refresh invalides,
//  des GET /auth/v1/settings. Des bancs laissaient sortir des requêtes : une route
//  `/^https?:\/\/(?!localhost)/ → r.continue()` (abonnement-propre, raccourcis-siri…),
//  ou aucune route du tout pour `/auth/v1/`.
//
//  Posée sur `playwright` (chromium / webkit / firefox : launch, launchPersistentContext),
//  pour TOUT navigateur d'un banc, d'un test ou d'un audit :
//   1. la base et le site de production ne se RÉSOLVENT plus (Chromium :
//      `--host-resolver-rules`, sauf si le banc pose ses propres règles — session.cjs
//      les envoie vers SON serveur local), et le contexte les refuse (`route` → abort) ;
//   2. toute réponse venue du RÉSEAU (adresse de serveur connue) d'un hôte qui n'est pas
//      local, et toute tentative vers la production (même refusée), est NOTÉE ;
//   3. à la fin du processus, une seule note ⇒ « ❌ garde réseau … » et code 1 : le banc
//      est ROUGE. Une réponse servie par le banc (`route.fulfill`) n'a pas d'adresse de
//      serveur : elle ne compte pas.
//  Chargée par `_porte-banc.cjs` et par NODE_OPTIONS (workflows, lancer-bancs/audits).
//  Rien à régler : il n'existe PAS d'interrupteur pour la retirer. `BANC_GARDE_TRACE=1` dit seulement
//  la page et le type de chaque requête vers la production refusée (diagnostic).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const PROD = /(^|\.)(supabase\.co|supabase\.in|vrm\.center)$/i;
const LOCAL = /^(localhost|127\.\d+\.\d+\.\d+|\[::1\]|::1|0\.0\.0\.0)$/i;
const REGLES = 'MAP lgonxzrzjcqthjtbdpzo.supabase.co ~NOTFOUND, MAP *.supabase.co ~NOTFOUND, MAP *.supabase.in ~NOTFOUND, MAP vrm.center ~NOTFOUND, MAP *.vrm.center ~NOTFOUND, MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1';   // (31 déc.) TOUT nom, pas seulement la production : aucun vrai site (Vinted compris)
const notes = [];
const hote = (u) => { try { const x = new URL(u); return /^(https?|wss?):$/.test(x.protocol) ? x.hostname : ''; } catch (_) { return ''; } };
const noter = (quoi, u) => { if (notes.length < 50) notes.push(`${quoi} ${String(u).slice(0, 160)}`); };

// (13 nov., integration-13nov-ci) UN BANC QUI SERT LUI-MÊME LES VRAIS NOMS (e2e-extension, session) :
// Chromium lancé SANS proxy (`--no-proxy-server`) et avec ses propres `--host-resolver-rules` qui envoient
// vrm.center / la base vers 127.0.0.1:PORT. Ces requêtes ne sortent pas de la machine : la garde ne les
// refuse plus (elle cassait « App + vraie extension » : net::ERR_BLOCKED_BY_CLIENT sur vrm.center).
// Elle reste stricte : une réponse d'un de ces noms qui ne vient PAS exactement de 127.0.0.1:PORT
// (règle ignorée, proxy) est notée ; sans `--no-proxy-server`, aucun nom n'est tenu pour local.
const LOOPBACK_IP = /^(127\.\d+\.\d+\.\d+|\[?::1\]?)$/;
function cartesLocales(o) {
  const args = (o && Array.isArray(o.args)) ? o.args.map(String) : [];
  if (!args.includes('--no-proxy-server')) return [];
  const r = args.find((a) => /^--host-resolver-rules=/.test(a));
  if (!r) return [];
  const out = [];
  for (const regle of r.replace(/^--host-resolver-rules=/, '').split(',')) {
    const m = regle.trim().match(/^MAP\s+(\S+)\s+(127\.\d+\.\d+\.\d+|localhost):(\d+)$/i);
    if (!m) continue;
    const motif = require('../_like.cjs').likeRegex(m[1], 'i');
    out.push({ motif, port: Number(m[3]) });
  }
  return out;
}
const carteDe = (cartes, h) => (cartes || []).find((c) => c.motif.test(h)) || null;

function surveiller(ctx, cartes) {
  if (!ctx || ctx.__vrmGardeReseau) return ctx;
  ctx.__vrmGardeReseau = true;
  // (14 nov., fiabilité prod) UNE ÉCRITURE DE SORTIE NE QUITTE JAMAIS LE BANC. Mesuré dans les journaux de la
  // PRODUCTION (13 → 14 nov.) : des PATCH `app_data?id=eq.main&…&data->>rev=eq.N` et ~240 OPTIONS par jour venus
  // de `http://localhost:10033/10038` (bancs WebKit en CI) — l'envoi de sortie de l'app (App.jsx, `pagehide` ⇒
  // PATCH `keepalive: true`). Une requête `keepalive` (et `sendBeacon`) survit à la page : les routes de Playwright
  // ne la voient PAS (banc garde-keepalive.cjs, K2), Chromium la laisse filer, WebKit (sans règle de résolution)
  // jusqu'à la base. Dans la page, vers la production seulement : `keepalive` est retiré (la requête reste une
  // requête de la page, que les routes du banc servent, ou qui meurt avec elle) et un `sendBeacon` n'envoie rien.
  // `BANC_GARDE_KEEPALIVE=0` la retire (pour prouver le banc rouge) — la garde elle-même reste.
  // (17 nov., lot design-v2) LE NOUVEAU DESIGN EST ALLUMÉ PAR DÉFAUT en production (src/designV2/reglage.js). Les bancs
  // jugent l'apparence d'AVANT (leurs sélecteurs, leurs mesures) : sans choix posé, un banc voit « Ancien design »
  // (`vrm_design_v2` = '0'), comme un vendeur qui l'a choisi. Un banc qui pose '1' (design-v2*, design-v2-chargement)
  // garde son choix ; `BANC_DESIGN_V2=defaut` (ou `sessionStorage.banc_defaut_v2`) laisse le défaut de l'app : allumé.
  // (19 nov., « VRM natif ») « Ancien design » n'est plus un réglage (src/designV2/reglage.js). Le DOM d'avant le 17 nov.
  // ne vit plus que pour ces bancs : il se demande par la clé d'ÉCHAFAUDAGE `vrm_banc_dom_ancien`. Un banc qui pose
  // encore `vrm_design_v2` ('0' : le DOM d'avant ; '1' : le design) est traduit ici, à chaque chargement de page.
  try {
    ctx.addInitScript((defaut) => {
      try {
        const v = localStorage.getItem('vrm_design_v2');
        const ancien = v === '0' || (v === null && !defaut && sessionStorage.getItem('banc_defaut_v2') !== '1');
        if (ancien) localStorage.setItem('vrm_banc_dom_ancien', '1'); else localStorage.removeItem('vrm_banc_dom_ancien');
      } catch (_) {}
    }, process.env.BANC_DESIGN_V2 === 'defaut');
  } catch (_) {}
  if (process.env.BANC_GARDE_KEEPALIVE !== '0') {
    try {
      ctx.addInitScript((sortie) => {
        try {
          if (window.__vrmGardeKeepalive) return; window.__vrmGardeKeepalive = true;
          const PROD = /(^|\.)(supabase\.co|supabase\.in|vrm\.center)$/i;
          const versProd = (u) => { try { return PROD.test(new URL(String(u), location.href).hostname); } catch (_) { return false; } };
          // (2 déc., chasse aux bugs n°3) UNE PAGE QUI S'EN VA N'ÉMET PLUS RIEN VERS LA PRODUCTION. Mesuré par la chasse
          // n°1 (journaux de la base, 1er-2 déc.) : ~100 PATCH par jour, 401, depuis les bancs WebKit de la CI — même
          // sans `keepalive`, une requête lancée au `pagehide` pendant que Playwright ferme la page échappe à ses routes
          // sous WebKit. Après `pagehide` (écouteur posé AVANT ceux de l'app), un appel vers la production est refusé
          // DANS la page, sans partir (l'app le tient pour « réseau coupé » et le rejoue au prochain démarrage).
          // `BANC_GARDE_SORTIE=0` retire cette règle (prouver le banc garde-sortie-webkit rouge).
          let partie = false;
          if (sortie) addEventListener('pagehide', () => { partie = true; }, true);
          const refus = () => new TypeError('banc : la page s’en va, rien ne part vers la production');
          const f0 = window.fetch;
          if (typeof f0 === 'function') window.fetch = function (entree, init) {
            const u = typeof entree === 'string' ? entree : (entree && entree.url) || '';
            if (partie && versProd(u)) return Promise.reject(refus());
            if (init && init.keepalive && versProd(u)) { const o = Object.assign({}, init); delete o.keepalive; return f0.call(this, entree, o); }
            return f0.call(this, entree, init);
          };
          const X = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
          if (X && typeof X.open === 'function' && typeof X.send === 'function') {
            const o0 = X.open, s0 = X.send;
            X.open = function (m, u) { try { this.__vrmVersProd = versProd(u); } catch (_) {} return o0.apply(this, arguments); };
            X.send = function () { if (partie && this.__vrmVersProd) { try { this.abort(); } catch (_) {} return; } return s0.apply(this, arguments); };
          }
          const b0 = navigator.sendBeacon;
          if (typeof b0 === 'function') navigator.sendBeacon = function (u, d) { return versProd(u) ? false : b0.call(navigator, u, d); };
        } catch (_) {}
      }, process.env.BANC_GARDE_SORTIE !== '0').catch(() => {});
    } catch (_) {}
  }
  try {
    // La production : refusée au niveau du contexte (une route du banc qui `fulfill` passe AVANT).
    ctx.route((u) => PROD.test(u.hostname) && !carteDe(cartes, u.hostname), (r) => { noter('production', r.request().url()); if (process.env.BANC_GARDE_TRACE) { const q = r.request(); let fr = ''; try { fr = q.frame().url(); } catch (_) { fr = 'sw?'; } console.log('GARDE', q.method(), q.resourceType(), fr, q.url().slice(0, 200)); } return r.abort('blockedbyclient'); }).catch(() => {});
  } catch (_) {}
  try {
    // (18 déc., train) LES PHOTOS DES SITES DEMANDÉES PAR LE SERVICE WORKER. Depuis « hors-ligne-pareil » (public/sw.js,
    // `estPhotoGardable`), une image vinted.net / ebayimg.com / vestiairecollective.com / img.leboncoin.fr affichée par la page
    // est refaite PAR LE SERVICE WORKER : ce `fetch` ne passe pas par les routes de la PAGE (`pg.route`) d'un banc, et la
    // CI le voyait joindre le vrai hôte (offres-objectif, messagerie : garde rouge). Coupée ici, au niveau du contexte — comme
    // en local, où la règle de résolution de Chromium la fait échouer ; une route du banc posée sur le contexte passe avant.
    const HOTES_PHOTOS = /^(?:[a-z0-9-]+\.)*(?:vinted\.net|ebayimg\.com|vestiairecollective\.com)$|^img\.leboncoin\.fr$/;
    ctx.route((u) => HOTES_PHOTOS.test(u.hostname) && !carteDe(cartes, u.hostname), (r) => r.abort('blockedbyclient')).catch(() => {});
  } catch (_) {}
  try {
    // (28 nov., ext. 5.460) LA VÉRIFICATION ANTI-ROBOT DE LA CONNEXION DE L'EXTENSION, SERVIE ICI. Le formulaire de
    // connexion (vrm-badge.js, popup.js) pose en cadre `https://vrm.center/verif-extension.html`, qui charge Turnstile chez
    // Cloudflare. Tout test ou banc qui ouvre le panneau pas connecté demandait donc la production (CI rouge, PR #1461).
    // Pour TOUS (posée sur le contexte, AVANT les routes du banc : une route du banc garde la main) : la VRAIE page du dépôt
    // (public/verif-extension.*) et un faux Turnstile (`_faux-turnstile.cjs`) — rien ne sort, rien n'est noté. Un banc qui
    // sert vrm.center depuis son propre serveur local garde sa page ; Turnstile, lui, n'est JAMAIS demandé à Cloudflare.
    const { servirVerif } = require('./_faux-turnstile.cjs');
    ctx.route((u) => (u.hostname === 'vrm.center' && /^\/verif-extension\.(html|js)$/.test(u.pathname) && !carteDe(cartes, u.hostname)) || (u.hostname === 'challenges.cloudflare.com' && /^\/turnstile\//.test(u.pathname)),
      (r) => { if (!servirVerif(r)) return r.abort('blockedbyclient'); }).catch(() => {});
  } catch (_) {}
  try {
    // Une requête vers la production qui a ÉCHOUÉ AU RÉSEAU (nom non résolu — la règle ci-dessus —, proxy, connexion) :
    // elle est partie. Un `route.abort()` du banc (failed, aborted, internetdisconnected…) ne compte pas : rien n'est sorti.
    const RESEAU = /ERR_NAME_NOT_RESOLVED|ERR_NAME_RESOLUTION_FAILED|ERR_TUNNEL_CONNECTION_FAILED|ERR_PROXY|ERR_CONNECTION_(REFUSED|RESET|CLOSED|TIMED_OUT)|ERR_CERT|ERR_SSL|ERR_TIMED_OUT|ERR_ADDRESS_UNREACHABLE/;
    ctx.on('requestfailed', (q) => { const h = hote(q.url()); const f = (q.failure() || {}).errorText || ''; if (h && PROD.test(h) && !carteDe(cartes, h) && RESEAU.test(f)) noter('production', q.url() + ' (' + f + ')'); });
    ctx.on('response', (rep) => {
      const h = hote(rep.url()); if (!h || LOCAL.test(h)) return;
      const carte = carteDe(cartes, h);
      Promise.resolve().then(() => rep.serverAddr()).then((a) => { if (a && carte && LOOPBACK_IP.test(String(a.ipAddress)) && Number(a.port) === carte.port) return; if (a) noter((PROD.test(h) ? 'production' : 'hôte réel') + ` (réponse de ${a.ipAddress}:${a.port})`, rep.url()); }).catch(() => {});
    });
  } catch (_) {}
  return ctx;
}
function argsAvecRegles(o) {
  const opts = Object.assign({}, o || {});
  const args = Array.isArray(opts.args) ? opts.args.slice() : [];
  if (!args.some((a) => /^--host-resolver-rules=/.test(String(a)))) args.push(`--host-resolver-rules=${REGLES}`);
  // (31 déc.) Derrière un proxy (HTTPS_PROXY), c'est LUI qui résout les noms : la règle ci-dessus ne valait plus rien, et le
  // service worker d'une VRAIE extension chargée par un banc (hors des routes de Playwright) demandait www.vinted.fr et la base.
  // Un banc n'a jamais de proxy, sauf celui qu'il pose lui-même.
  if (!opts.proxy && !args.some((a) => /^--(no-proxy-server|proxy-server=)/.test(String(a)))) args.push('--no-proxy-server');
  opts.args = args;
  return opts;
}
// (11 nov., vert-11nov) LA LANGUE PAR DÉFAUT DES BANCS : depuis la traduction (src/i18n), l'app suit la
// langue du navigateur quand le vendeur n'a rien choisi. Un Chromium lancé sans langue prend celle de la
// machine (en-US sur un runner GitHub, ici aussi) : les bancs, qui jugent l'app en français, voyaient
// « Today · Listings · Sales ». Un contexte sans `locale` reçoit donc 'fr-FR' (celle de Julien) ; un banc
// qui veut juger une autre langue la pose lui-même (`locale: 'en-US'`) et la garde.
const avecLangue = (o) => (o && typeof o === 'object' && o.locale ? o : Object.assign({}, o || {}, { locale: 'fr-FR' }));
// (13 nov., integration-13nov-ci) SOUS WEBKIT (et Firefox), AUCUN SERVICE WORKER. Mesuré en CI
// (sonde, 13 nov.) : une fois `sw.js` de l'app installé, les requêtes de la page vers la base passent
// par le service worker, que les routes de Playwright NE VOIENT PAS sous WebKit — ni celles du banc,
// ni le refus de la garde : `connexion-claire` a reçu une réponse de la VRAIE base (172.64.x:443), et
// le banc, lui, ne recevait rien (63 rouges « aucune donnée chargée »). Chromium, lui, route le trafic
// du service worker. Aucun interrupteur : un contexte WebKit/Firefox de banc n'a jamais de service worker.
const sansServiceWorker = (o) => Object.assign({}, o || {}, { serviceWorkers: 'block' });
// (2 déc., chasse aux bugs n°3) SOUS WEBKIT (et Firefox), UN TROU NOIR À LA PLACE D'INTERNET. Chromium a ses règles de
// résolution (la base ne se résout plus) ; WebKit n'en a pas : une requête qui échappe aux routes de Playwright (lancée
// pendant que la page se ferme — ~100 PATCH par jour, 401, mesurés par la chasse n°1 dans les journaux de la base)
// joignait la VRAIE base. Un navigateur WebKit/Firefox de banc sort donc par un « proxy » local qui ne transmet RIEN :
// il note l'hôte demandé, ne transmet rien (un tunnel vers la production reste muet jusqu'à la fermeture de la page, le reste est coupé). Les routes du banc servent avant lui ; localhost passe à côté. Un banc
// qui pose son propre `proxy` le garde. Aucun interrupteur.
const net = require('net');
const trouNoir = { port: null, pret: null, tentatives: [] };
function demarrerTrouNoir() {
  if (trouNoir.pret) return trouNoir.pret;
  trouNoir.pret = new Promise((ok) => {
    const srv = net.createServer((c) => {
      c.on('error', () => {});
      // La connexion ne retient jamais le processus du banc (`unref`).
      try { c.unref(); } catch (_) {}
      c.once('data', (b) => {
        const l = String(b).split('\r\n')[0];
        const tunnel = l.match(/^CONNECT\s+\[?([^\s\]]+?)\]?(?::\d+)?\s/i);
        const m = tunnel || l.match(/^\w+\s+\w+:\/\/\[?([^/\s:\]]+)/i);
        if (trouNoir.tentatives.length < 500) trouNoir.tentatives.push(m ? m[1].toLowerCase() : '?');
        // Un tunnel vers la PRODUCTION reste OUVERT et MUET : rien n'est transmis, il attend la fermeture de la page. Le
        // couper faisait écrire à WebKit « Failed to preconnect to https://…supabase.co » (le `<link rel=preconnect>` de
        // index.html) dans la console — rouge du banc nouveau-vendeur (CI de la PR #1653). Une requête de banc vers la
        // production est toujours servie par ses routes ou refusée par la garde : seuls l'avant-connexion et une fuite
        // arrivent ici. Tout autre hôte est coupé tout de suite (une requête qui attendrait bloquerait le banc).
        if (!(tunnel && PROD.test(tunnel[1]))) c.destroy();
      });
    });
    srv.on('error', () => ok(null));
    srv.listen(0, '127.0.0.1', () => { srv.unref(); trouNoir.port = srv.address().port; ok(trouNoir.port); });
  });
  return trouNoir.pret;
}
async function avecTrouNoir(o) {
  if (o && o.proxy) return o;
  const port = await demarrerTrouNoir();
  return port ? Object.assign({}, o || {}, { proxy: { server: `http://127.0.0.1:${port}`, bypass: 'localhost,127.0.0.1,[::1]' } }) : (o || {});
}
function poserSur(type, chromium) {
  if (!type || type.__vrmGardeReseau) return;
  type.__vrmGardeReseau = true;
  const opts = (o) => avecLangue(chromium ? o : sansServiceWorker(o));
  const l0 = type.launch.bind(type);
  type.launch = async (o, ...r) => {
    const b = await l0(chromium ? argsAvecRegles(o) : await avecTrouNoir(o), ...r);
    const cartes = chromium ? cartesLocales(o) : [];
    const nc = b.newContext.bind(b), np = b.newPage.bind(b);
    b.newContext = async (o, ...x) => surveiller(await nc(opts(o), ...x), cartes);
    b.newPage = async (o, ...x) => { const p = await np(opts(o), ...x); surveiller(p.context(), cartes); return p; };
    return b;
  };
  const p0 = type.launchPersistentContext.bind(type);
  type.launchPersistentContext = async (d, o, ...r) => surveiller(await p0(d, chromium ? avecLangue(argsAvecRegles(o)) : await avecTrouNoir(opts(o)), ...r), chromium ? cartesLocales(o) : []);
}
function poserGarde(pw) {
  if (!pw) return;
  poserSur(pw.chromium, true); poserSur(pw.webkit, false); poserSur(pw.firefox, false);
}
let finPosee = false;
function poserFin() {
  if (finPosee) return; finPosee = true;
  process.on('exit', () => {
    if (!notes.length) return;
    const uniques = [...new Set(notes)];
    process.stdout.write(`\n❌ garde réseau : ${uniques.length} requête(s) vers un hôte réel depuis un banc (aucun banc ne joint la production ni Internet) — ${uniques.slice(0, 6).join(' ¦ ')}\n`);
    process.exitCode = 1;
    try { process.reallyExit(1); } catch (_) {}
  });
}
// (19 déc., audit complet) LE PROCESSUS NODE LUI-MÊME NE JOINT PLUS LA PRODUCTION. La garde ne tenait que les navigateurs
// Playwright : `audit-coherence.cjs` lisait, à CHAQUE lancement (CI comprise), `app_data?id=like.harvest_%_orders_%&select=data`
// sur la VRAIE base avec la clé publique (§4.4 : jamais `select=data` sur une ligne lourde ; §6 : un audit sert des données
// inventées). Ici, un `fetch` ou un `http(s).request` de Node vers la production est REFUSÉ sans partir et NOTÉ (le banc,
// l'audit ou le test est rouge). Une requête servie par un faux `fetch` du script ne passe pas ici (il remplace celui-ci).
// Aucun interrupteur, comme le reste de la garde.
function poserGardeNode() {
  const versProd = (u) => { try { const h = typeof u === 'string' ? new URL(u).hostname : (u instanceof URL ? u.hostname : (u && (u.hostname || String(u.host || '').replace(/:\d+$/, ''))) || ''); return !!h && PROD.test(h); } catch (_) { return false; } };
  const urlDe = (u) => { try { return typeof u === 'string' ? u : (u instanceof URL ? u.href : (u && u.url) || `${(u && u.protocol) || 'https:'}//${(u && (u.hostname || u.host)) || '?'}${(u && u.path) || ''}`); } catch (_) { return '?'; } };
  if (typeof globalThis.fetch === 'function' && !globalThis.fetch.__vrmGardeNode) {
    const f0 = globalThis.fetch;
    const f = function (entree, init) {
      const u = typeof entree === 'string' || entree instanceof URL ? String(entree) : (entree && entree.url) || '';
      if (versProd(u)) { noter('production (Node)', u); return Promise.reject(new TypeError('garde réseau : la production est refusée depuis un banc ou un audit')); }
      return f0.call(this, entree, init);
    };
    f.__vrmGardeNode = true;
    globalThis.fetch = f;
  }
  for (const nom of ['http', 'https']) {
    let mod; try { mod = require(nom); } catch (_) { continue; }
    for (const fn of ['request', 'get']) {
      const o = mod[fn]; if (typeof o !== 'function' || o.__vrmGardeNode) continue;
      const w = function (a, b) {
        const cible = (typeof a === 'string' || a instanceof URL) ? a : (a && typeof a === 'object' ? a : b);
        if (versProd(cible)) { noter('production (Node)', urlDe(cible)); throw new Error('garde réseau : la production est refusée depuis un banc ou un audit'); }
        return o.apply(this, arguments);
      };
      w.__vrmGardeNode = true;
      mod[fn] = w;
    }
  }
}
poserGardeNode();
poserFin();
try { poserGarde(require('playwright')); } catch (_) {}
try { poserGarde(require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'))); } catch (_) {}
module.exports = { poserGarde, notesGardeReseau: notes, trouNoir, demarrerTrouNoir, avecLangue, cartesLocales, carteDe };
