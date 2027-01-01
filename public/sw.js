// Service worker : (1) rend l'app installable + consultable hors-ligne (PWA) ;
// (2) sert les PDFs bordereaux via une vraie URL HTTPS pour AirPrint.

// ⚠️ v5 (3 octobre) : la v4 gardait les fichiers de TOUS les déploiements —
// mesuré +1,1 Mo par déploiement, jamais purgé (13 à 21 déploiements par jour).
// Changer le nom fait jeter la v4 entière à l'activation, chez tout le monde.
const CACHE = 'vrm-shell-v6';
// La réserve des QR de « Ma journée hors ligne » (src/journeeHorsLigne.js) :
// remplie par la page pendant que le réseau est là, vidée à la déconnexion.
// ⚠️ PAS une version de la coquille : la purge d'activation la garde.
const CACHE_QR = 'vrm-hl-qr';
// Au plus autant de QR dans la réserve (une journée en porte quelques-uns).
const QR_MAX = 60;
// (10 nov., lot J) La photo partagée depuis l'app Photos, le temps que l'app l'ouvre.
// `vrm-hl-` : la purge d'activation la garde, la déconnexion la vide.
const CACHE_PARTAGE = 'vrm-hl-partage';
const CLE_PARTAGE = '/__vrm_partage_photo';
// (13 nov., point 45) Les photos DÉJÀ VUES du Stock, pour le garage sans réseau
// (src/stockHorsLigne.js). `vrm-hl-` : la purge d'activation la garde, la
// déconnexion la vide. ⚠️ `estPhotoGardable` et `PHOTOS_MAX` ÉGAUX au module.
const CACHE_PHOTOS = 'vrm-hl-photos';
// (17 déc., hors-ligne-pareil — Julien : « les photos des annonces ne sont pas affichées » hors ligne ; « je veux que ce soit
// exactement pareil ») LES PHOTOS DÉJÀ VUES, toutes : chaque image d'un hôte de photos connu (`estPhotoGardable`) que la page
// affiche passe par le réseau D'ABORD (en ligne, rien ne change : la photo du jour) ; vue une fois, elle est gardée ici ; sans
// réseau, la photo gardée est rendue. Une réserve `vrm-hl-*` (gardée à la mise à jour, vidée à la déconnexion), `VUES_MAX` au
// plus (les plus anciennes partent). Rien d'autre n'est rangé : ni la base, ni `/api/`, ni une navigation.
const CACHE_VUES = 'vrm-hl-vues';
const VUES_MAX = 400;
const PHOTOS_MAX = 120;
const HOTES_PHOTOS = /^(?:[a-z0-9-]+\.)*(?:vinted\.net|ebayimg\.com|vestiairecollective\.com)$|^img\.leboncoin\.fr$/;
function estPhotoGardable(u) {
  try {
    if (typeof u !== 'string' || u.length > 600) return false;
    const x = new URL(u);
    return x.protocol === 'https:' && !x.username && !x.password && !x.port && HOTES_PHOTOS.test(x.hostname.toLowerCase());
  } catch (_) { return false; }
}
// Repère de la version servie : le nom du script principal de la page.
const REPERE = '/__vrm_build';
const pdfStore = {};

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil((async () => {
  // Purge les anciens caches de coquille lors d'une mise à jour.
  const keys = await caches.keys();
  // (9 nov.) Les réserves du hors connexion (`vrm-hl-*` : les QR, et les bordereaux déjà
  // ouverts — src/bordereauxHorsLigne.js) sont des DONNÉES du vendeur, pas une version de
  // la coquille : la page les remplit et les vide (déconnexion), la mise à jour les garde.
  await Promise.all(keys.filter(k => k !== CACHE && k !== CACHE_QR && !k.startsWith('vrm-hl-')).map(k => caches.delete(k)));
  await clients.claim();
  // (27 déc.) Les scripts de démarrage gardés par la version d'AVANT de ce fichier : relus une fois, derrière (jamais attendu ici :
  // tant que l'activation dure, le navigateur retient les demandes de la page ; réseau absent ⇒ gardés).
  relireDemarrageGardes().catch(() => {});
  retenirPointPush().catch(() => {});   // (29 déc.) le point d'envoi de l'appareil, pour un renouvellement app fermée
})()));

self.addEventListener('message', event => {
  // (14 nov., ouverture instantanée) L'APP ouverte (jamais la page d'accueil) demande que sa coquille soit
  // rangée tout de suite : sans ça, la 2e ouverture repassait par le réseau (mesuré : 72 fichiers, 2,4 Mo
  // en 3G, 16 s avant les premiers chiffres). Les fichiers `/assets/` (immuables) viennent en général du
  // cache HTTP de la 1re ouverture. Rien n'est rangé si un fichier manque (`relireCoquille`).
  if (event.data && event.data.type === 'VRM_RANGER_COQUILLE') {
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      await noterLangueHorsLigne(cache, event.data.langue);
      if (!(await coquilleComplete(cache))) await relireCoquille(new Request('/'), cache);
      await rechaufferPlusTard(cache);
    })().catch(() => {}));
    return;
  }
  // (24 nov., morceaux-perimes) Une page dit la version qu'elle fait tourner et ses fichiers
  // (src/reserveMorceaux.js) : le ménage (`purgerAncienneVersion`) ne les retire pas tant qu'elle est ouverte.
  if (event.data && event.data.type === 'VRM_GARDER_VERSION' && event.source && event.source.id) {
    event.waitUntil(noterPage(event.source.id, event.data.version, event.data.fichiers).catch(() => {}));
    return;
  }
  // (28 déc., vitesse-ouverture) La page a vu une NOUVELLE version en ligne sans recharger (« Mettre à jour » proposé) :
  // ses fichiers d'ouverture sont rangés maintenant, la coquille en dernier (`prechaufferVersion`).
  if (event.data && event.data.type === 'VRM_PRECHAUFFER_VERSION') {
    event.waitUntil(prechaufferVersion(event.data.index).catch(() => {}));
    return;
  }
  if (event.data && event.data.type === 'STORE_PDF') {
    pdfStore[event.data.id] = event.data.base64;
    if (event.ports[0]) event.ports[0].postMessage({ ok: true });
  }
});

// ── Une seule version en cache ─────────────────────────────────────────────
// Chaque déploiement renomme ses fichiers (`/assets/index-<hash>.js`). Le cache
// « d'abord » les gardait TOUS : l'ancienne version ne sert plus jamais, elle
// ne fait qu'occuper le téléphone. Quand la page annonce un AUTRE script
// principal, on retire tout `/assets/` qu'elle ne nomme pas. Les morceaux
// chargés plus tard (3D, PDF) de la nouvelle version arrivent APRÈS et restent
// jusqu'au déploiement suivant. Rien à purger si la page est illisible, ou si
// c'est la même version (sinon on jetterait à chaque ouverture les morceaux
// chargés à la demande).
async function purgerAncienneVersion(res) {
  const html = await res.text();
  const noms = html.match(/\/assets\/[A-Za-z0-9._-]+/g) || [];
  const principal = noms.find(n => /\/assets\/index-[^/]+\.js$/.test(n));
  if (!principal) return;
  const cache = await caches.open(CACHE);
  const avant = await cache.match(REPERE);
  if (avant && (await avant.text()) === principal) return;
  const garder = new Set([...noms, ...(await nomsGardesHorsLigne(cache)), ...(await nomsDesPagesOuvertes(cache))]);
  for (const r of await cache.keys()) {
    const p = new URL(r.url).pathname;
    if (p.startsWith('/assets/') && !garder.has(p)) await cache.delete(r);
  }
  await cache.put(REPERE, new Response(principal));
}

// ── (24 nov., morceaux-perimes) LES FICHIERS D'UNE PAGE ENCORE OUVERTE ─────────────
// Une page restée sur une ancienne version (l'iPhone : des heures en arrière-plan ; un 2e onglet) demande
// plus tard un écran jamais ouvert : son fichier n'existe plus sur le serveur (Vercel ne sert que la mise
// en ligne courante — mesuré : 404). Le ménage ci-dessus ne garde plus seulement la nouvelle version : il
// garde aussi les fichiers de chaque page OUVERTE (dite par elle, `VRM_GARDER_VERSION`), tant qu'elle
// l'est. Une page fermée ⇒ sa ligne part au ménage suivant, ses fichiers avec. Au plus 8 pages notées.
const CLE_PAGES = '/__vrm_pages';
const RE_FICHIER_PAGE = /^\/assets\/[A-Za-z0-9._-]+\.(?:js|css|woff2)$/;
async function lirePages(cache) {
  try { const r = await cache.match(CLE_PAGES); const j = r ? await r.json() : null; return j && typeof j === 'object' && !Array.isArray(j) ? j : {}; } catch (_) { return {}; }
}
async function noterPage(id, version, fichiers) {
  if (typeof id !== 'string' || !id || typeof version !== 'string' || !Array.isArray(fichiers)) return;
  const cache = await caches.open(CACHE);
  const pages = await lirePages(cache);
  pages[id] = { v: version.slice(0, 80), f: fichiers.filter((n) => typeof n === 'string' && RE_FICHIER_PAGE.test(n)).slice(0, 600), at: Date.now() };
  const ids = Object.keys(pages).sort((a, b) => pages[b].at - pages[a].at).slice(0, 8);
  const garde = {}; for (const k of ids) garde[k] = pages[k];
  await cache.put(CLE_PAGES, new Response(JSON.stringify(garde), { headers: { 'content-type': 'application/json' } }));
}
// Les fichiers des pages encore ouvertes ; les pages fermées sont oubliées au passage.
async function nomsDesPagesOuvertes(cache) {
  try {
    const pages = await lirePages(cache);
    const ouvertes = new Set((await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).map((c) => c.id));
    const garde = {}, noms = [];
    for (const [id, p] of Object.entries(pages)) {
      if (!ouvertes.has(id) || !p || !Array.isArray(p.f)) continue;
      garde[id] = p; noms.push(...p.f);
    }
    await cache.put(CLE_PAGES, new Response(JSON.stringify(garde), { headers: { 'content-type': 'application/json' } }));
    return noms;
  } catch (_) { return []; }
}

// ── La coquille de l'app (11 nov., lot app-installable) ──────────────────────
// Les adresses servies par index.html (l'app et la page d'accueil). Le reste
// (pages statiques) ne touche jamais au cache de la coquille.
function estCoquille(url) {
  return url.origin === self.location.origin && (url.pathname === '/' || url.pathname === '/index.html');
}
// La coquille gardée, seulement si son script principal ET ses feuilles sont en
// cache. Une coquille dont un fichier manque n'est pas servie (écran blanc).
async function coquilleComplete(cache) {
  const res = await cache.match('/');
  if (!res || !res.ok) return null;
  const html = await res.clone().text();
  const noms = (html.match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g) || []);
  const principal = noms.find(n => /\/assets\/index-[^/]+\.js$/.test(n));
  if (!principal) return null;
  const requis = [principal, ...noms.filter(n => /\.css$/.test(n) && /\/assets\/index-/.test(n))];
  for (const n of new Set(requis)) if (!(await cache.match(n))) return null;
  return res;
}
// (5 déc.) Le script principal d'une coquille (`/assets/index-<empreinte>.js`) ; '' si illisible.
async function principalDe(res) {
  try { const t = await res.clone().text(); const m = t.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/); return m ? m[0] : ''; } catch (_) { return ''; }
}
// (5 déc.) La version EN LIGNE (le script principal servi maintenant), ou null : pas de réponse en `ms`, hors ligne, illisible.
async function versionEnLigne(ms) {
  try {
    const lire = fetch('/version-app.json?_v=' + Date.now(), { cache: 'no-store', credentials: 'same-origin' })
      .then((r) => (r && r.ok ? r.json() : null)).then((j) => (j && typeof j.index === 'string' && /^\/assets\/index-[A-Za-z0-9_-]+\.js$/.test(j.index) ? j.index : null)).catch(() => null);
    return await Promise.race([lire, new Promise((r) => setTimeout(() => r(null), ms))]);
  } catch (_) { return null; }
}
// Relit la coquille au réseau, sans rien servir : rangée pour la prochaine ouverture.
// Ses fichiers (`/assets/`, immuables) sont rangés AVANT elle : la prochaine
// ouverture est instantanée ET à jour. Un fichier qui manque ⇒ coquille pas rangée.
// (14 nov., ouverture instantanée) UNE RÉPONSE SE RANGE ENTIÈRE. `cache.put` d'un corps qui arrive encore
// du réseau tient la réserve pendant tout le téléchargement (Chromium sérialise les écritures d'une même
// réserve) : la coquille de l'ouverture suivante attendait derrière un morceau en cours de réchauffage
// (mesuré : 650 ms avant le premier octet de la page, en 3G, processeur ×4). Le corps est d'abord lu en
// entier, HORS de la réserve, puis rangé d'un coup. Le corps lu est déjà décodé : l'en-tête d'encodage part.
async function ranger(cache, cle, res) {
  const corps = await res.arrayBuffer();
  const h = new Headers(res.headers); h.delete('content-encoding'); h.delete('content-length');
  await cache.put(cle, new Response(corps, { status: res.status, statusText: res.statusText, headers: h }));
}
async function relireCoquille(req, cache) {
  const fresh = await fetch(req.url, { cache: 'no-store', credentials: 'same-origin' });
  if (!fresh || !fresh.ok || fresh.type !== 'basic') return;
  const html = await fresh.clone().text();
  const noms = [...new Set(html.match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g) || [])].slice(0, 40);
  for (const n of noms) {
    if (await cache.match(n)) continue;
    const r = await fetch(n, { credentials: 'same-origin' });
    if (!r || r.status !== 200 || r.type !== 'basic') return;
    await ranger(cache, n, r);
  }
  // (14 nov., ouverture instantanée) Les scripts de démarrage que la page lit AVANT de s'afficher
  // (`/demarrage-*.js` : thème, densité, préchargement) : rangés AVEC la coquille qui les nomme. Servis
  // au réseau d'abord, ils coûtaient un aller-retour entier avant la première image (≈ 0,6 s en 3G).
  for (const n of nomsDemarrage(html)) {
    const r = await fetch(n, { cache: 'no-store', credentials: 'same-origin' }).catch(() => null);
    if (r && r.status === 200 && r.type === 'basic') await ranger(cache, n, r);
  }
  await ranger(cache, '/', fresh);
}
// Les scripts classiques de démarrage nommés par la coquille (jamais plus de 6, jamais autre chose).
const RE_DEMARRAGE = /^\/demarrage-[a-z-]{1,24}\.js$/;
function nomsDemarrage(html) {
  return [...new Set((String(html).match(/\/demarrage-[a-z-]{1,24}\.js/g) || []))].filter((n) => RE_DEMARRAGE.test(n)).slice(0, 6);
}
async function relireDemarrageGardes() {
  const cache = await caches.open(CACHE);
  for (const r of await cache.keys()) {
    const p = new URL(r.url).pathname; if (!RE_DEMARRAGE.test(p)) continue;
    const res = await fetch(p, { cache: 'no-store', credentials: 'same-origin' }).catch(() => null);
    if (res && res.status === 200 && res.type === 'basic') await ranger(cache, p, res);
  }
}
// ── (28 déc., vitesse-ouverture — Julien : « l'application doit être beaucoup plus rapide ») LA NOUVELLE VERSION RANGÉE AVANT
// D'ÊTRE OUVERTE. Une mise en ligne pendant que l'app est ouverte : la page la voit (src/main.jsx, `autoUpdate`, chaque minute)
// et propose « Mettre à jour » ; elle se recharge au prochain retour au premier plan (src/miseAJour.js). Ce rechargement
// partait au RÉSEAU : la coquille gardée était l'ancienne (`versionEnLigne` ≠), et chaque fichier de la nouvelle version
// (≈ 1,8 Mo compressés : App, sa feuille, Comptabilite…) était téléchargé PENDANT l'écran de démarrage. Ici, dès que la page la
// voit, ses fichiers d'ouverture sont rangés un par un (jamais une rafale), puis la coquille en DERNIER : l'ouverture suivante
// la trouve complète et à jour (règle 2 : servie tout de suite), ses fichiers viennent de la réserve.
// Les MÊMES fichiers que cette ouverture aurait téléchargés de toute façon, plus tôt. Garde-fous : seulement le nom d'un
// script principal ; seulement si le serveur sert ENCORE cette version (sinon rien) ; une version à la fois ; un fichier qui
// manque ou un réseau coupé ⇒ la coquille n'est PAS rangée (l'ouverture suivante passe au réseau, comme avant) ; jamais la
// page d'accueil publique (`data-js-accueil`) ; au plus PRECHAUFFE_MAX fichiers. Rien n'est purgé ici (la page ouverte garde
// les siens, `VRM_GARDER_VERSION`) : le ménage reste celui de la navigation suivante.
const RE_PRINCIPAL = /^\/assets\/index-[A-Za-z0-9_-]+\.js$/;
const PRECHAUFFE_MAX = 300;
let _prechauffe = null;
function fichiersOuverture(html) {
  const sansAccueil = String(html).replace(/\sdata-js-accueil="[^"]*"/g, '');
  return [...new Set(sansAccueil.match(/\/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g) || [])].slice(0, PRECHAUFFE_MAX);
}
function prechaufferVersion(index) {
  if (typeof index !== 'string' || !RE_PRINCIPAL.test(index)) return Promise.resolve(false);
  if (_prechauffe && _prechauffe.index === index) return _prechauffe.p;
  if (_prechauffe) return _prechauffe.p.then(() => prechaufferVersion(index));
  const etat = { index, arret: false, p: null };
  const p = (async () => {
    const cache = await caches.open(CACHE);
    const gardee = await cache.match('/');
    if (gardee && (await principalDe(gardee)) === index && (await coquilleComplete(cache))) return true;   // déjà rangée
    const fresh = await fetch('/', { cache: 'no-store', credentials: 'same-origin' });
    if (!fresh || !fresh.ok || fresh.type !== 'basic') return false;
    const html = await fresh.clone().text();
    if ((html.match(/\/assets\/index-[A-Za-z0-9_-]+\.js/) || [])[0] !== index) return false;   // une AUTRE version est en ligne
    for (const n of fichiersOuverture(html)) {
      if (etat.arret) return false;   // une navigation est partie : elle télécharge elle-même ce qui manque
      if (await cache.match(n)) continue;
      const r = await fetch(n, { credentials: 'same-origin' });   // réseau coupé : lève, la coquille n'est pas rangée
      if (!r || r.status !== 200 || r.type !== 'basic') return false;
      await ranger(cache, n, r);
    }
    // Les scripts de démarrage et la coquille se rangent ENSEMBLE, à la fin : jamais une coquille d'une version avec les scripts
    // d'une autre (audit-demarrage-a-jour).
    const demarrage = [];
    for (const n of nomsDemarrage(html)) {
      const r = await fetch(n, { cache: 'no-store', credentials: 'same-origin' }).catch(() => null);
      if (!r || r.status !== 200 || r.type !== 'basic') return false;
      demarrage.push([n, r]);
    }
    if (etat.arret) return false;
    for (const [n, r] of demarrage) await ranger(cache, n, r);
    await ranger(cache, '/', fresh);
    return true;
  })().catch(() => false);
  etat.p = p.finally(() => { if (_prechauffe === etat) _prechauffe = null; });
  _prechauffe = etat;
  return etat.p;
}
const DEMARRAGE_AU_RESEAU = new Set();
async function relireDemarrage(cache) {
  try { for (const r of await cache.keys()) { const p = new URL(r.url).pathname; if (RE_DEMARRAGE.test(p)) DEMARRAGE_AU_RESEAU.add(p); } } catch (_) {}
}
// (14 nov.) Le réchauffage des morceaux (un par un, jusqu'à 160) attend que l'ouverture soit passée :
// lancé tout de suite, il prenait le réseau aux lectures du démarrage (mesuré : chaque ouverture en
// 3G partageait son débit avec un morceau à la fois). Rien d'autre ne change : il part, plus tard.
const ATTENTE_RECHAUFFE_MS = 15000;
const rechaufferPlusTard = (cache) => new Promise((r) => setTimeout(r, ATTENTE_RECHAUFFE_MS)).then(() => rechaufferMorceaux(cache));

// ── (11 nov., lot hors-ligne) TOUTE L'APP HORS LIGNE ────────────────────────
// Un écran à la demande (`src/ecrans/*`) jamais ouvert en ligne n'était pas en cache :
// hors ligne il restait sur « La page n'a pas pu se charger ». Le build publie la liste de
// SES morceaux (`/hors-ligne-assets.json`, vite.config.js) ; en ligne, une fois la
// coquille rangée, on range ceux qui manquent, UN PAR UN (jamais une rafale), MAX_MORCEAUX_HL au plus.
// Un échec arrête là (la prochaine ouverture reprend). La liste rangée dit aussi à la purge
// ce qu'elle doit garder (sinon elle jetterait ces morceaux au déploiement suivant).
const LISTE_HL = '/hors-ligne-assets.json';
// (15 nov., rouges-connus) La borne était 160 : le paquet en compte 165 depuis le 15 nov. — les 5 derniers n'étaient
// JAMAIS rangés et leurs écrans restaient « La page n'a pas pu se charger » hors ligne (banc stock-hors-reseau O :
// 160/165 deux fois). Une borne garde son rôle (jamais une liste sans fin), au-dessus de ce que l'app livre.
// (1er déc., lot retraits-hors-ligne) 400 était dépassé : le paquet en compte 465 — les 65 derniers dans l'ordre alphabétique
// (`react`, `qrcode`, `retraitsVue`, `rangeeVente`…) n'étaient JAMAIS rangés et Achats › À retirer, rouvert sans réseau,
// tombait sur « Mettre à jour VRM » (banc codes-hors-ligne, phase 3, rouge sur main). Le banc vérifie désormais que le
// paquet tient sous la borne.
// (22 déc., hors-ligne-22dec) 800 était dépassé à son tour : le paquet en compte 830 — les 30 derniers (`v4-ordinateur.css`,
// `v4-menu.css`, `venteArrivee`, `ventesSites`…) n'étaient jamais rangés et Aujourd'hui, rouvert sans réseau, tombait sur
// « Mettre à jour VRM » (banc hors-ligne-ecrans, H0 et H1). Une borne large (2 000), que le banc compare au paquet.
const MAX_MORCEAUX_HL = 2000;
let _rechauffe = null;
function rechaufferMorceaux(cache) {
  if (_rechauffe) return _rechauffe;
  _rechauffe = (async () => {
    const r = await fetch(LISTE_HL, { cache: 'no-store', credentials: 'same-origin' });
    if (!r || !r.ok || r.type !== 'basic') return;
    const j = await r.clone().json().catch(() => null);
    const l = j && Array.isArray(j.fichiers) ? [...j.fichiers, ...morceauxDeLangue(j, await langueHorsLigne(cache))].filter((n) => typeof n === 'string' && /^\/assets\/[A-Za-z0-9._-]+\.(?:js|css)$/.test(n)).slice(0, MAX_MORCEAUX_HL) : null;
    if (!l) return;
    await cache.put(LISTE_HL, r);
    for (const n of l) {
      if (await cache.match(n)) continue;
      const x = await fetch(n, { credentials: 'same-origin' });   // réseau coupé : lève, on s'arrête là
      if (!x || x.status !== 200 || x.type !== 'basic') continue;  // un fichier absent n'arrête pas les autres
      await ranger(cache, n, x);
    }
  })().catch(() => {}).finally(() => { _rechauffe = null; });
  return _rechauffe;
}
async function nomsGardesHorsLigne(cache) {
  try { const r = await cache.match(LISTE_HL); const j = r ? await r.json() : null; return j && Array.isArray(j.fichiers) ? [...j.fichiers, ...morceauxDeLangue(j, await langueHorsLigne(cache))] : []; } catch (_) { return []; }
}
// (19 nov., capacite-3000) LA LANGUE DU VENDEUR SEULE. La liste du build range à part les
// dictionnaires des autres langues (`langues`, vite.config.js) : on ne range que ceux de la
// langue que la page a dite (`VRM_RANGER_COQUILLE`, src/main.jsx). En français (ou rien dit) :
// aucun — ≈ 670 Ko compressés de moins par appareil et par déploiement. Une langue chargée par
// l'app passe de toute façon par le cache des fichiers du build (immuables, plus bas).
const CLE_LANGUE_HL = '/__vrm-langue-hors-ligne';
const LANGUES_HL = ['fr', 'en', 'es', 'it', 'de'];
async function noterLangueHorsLigne(cache, l) {
  if (!LANGUES_HL.includes(l)) return;
  try { await cache.put(CLE_LANGUE_HL, new Response(l)); } catch (_) {}
}
async function langueHorsLigne(cache) {
  try { const r = await cache.match(CLE_LANGUE_HL); const l = r ? (await r.text()).trim() : ''; return LANGUES_HL.includes(l) ? l : 'fr'; } catch (_) { return 'fr'; }
}
function morceauxDeLangue(j, l) {
  const m = j && j.langues && typeof j.langues === 'object' && l !== 'fr' ? j.langues[l] : null;
  return Array.isArray(m) ? m.filter((n) => typeof n === 'string') : [];
}

// ── Notifications push (ventes en temps réel, même app fermée) ──
// (5 nov.) Le serveur joint le numéro de l'entrée du centre de notifications
// (`notif`) : ajouté à l'adresse, l'app marque cette entrée lue à l'ouverture.
// Seulement un entier, seulement sur un chemin de l'app.
const avecNotif = (url, n) => {
  const u = String(url || '/');
  if (!Number.isSafeInteger(n) || n <= 0 || !u.startsWith('/')) return u;
  return u + (u.includes('?') ? '&' : '?') + 'notif=' + n;
};
// (8 nov.) La forme vient du serveur (api/_lib/notif-belle.js) : icône de VRM,
// badge MONOCHROME (Android le dessine dans la barre d'état), étiquette par
// genre ou par objet, `renotify` seulement pour un fait nouveau, une action
// (Android, Chrome, Edge ; iOS l'ignore) qui ouvre le même écran que le toucher.
// L'image n'arrive que prouvée (la photo de l'e-mail de CETTE vente).
const cheminApp = (u) => (typeof u === 'string' && u.startsWith('/') && !u.startsWith('//') ? u : '/');
const ICONE_VRM = '/vrm-icon-v7-192.png', BADGE_VRM = '/vrm-badge-96.png';
const SAFARI = (() => { try { const u = String(self.navigator && self.navigator.userAgent || ''); return /AppleWebKit/.test(u) && !/Chrome|Chromium|CriOS|Edg|OPR|Android/.test(u); } catch (_) { return false; } })();
async function signalerApp() {
  const fen = await clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const c of fen) { try { if (estCoquille(new URL(c.url))) c.postMessage({ type: 'vrm-signal' }); } catch (_) {} }
}
async function montrerDansApp(ev) {
  try {
    const fen = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const c = fen.find((x) => { try { return estCoquille(new URL(x.url)) && x.visibilityState === 'visible' && x.focused !== false; } catch (_) { return false; } });
    if (!c) return false;
    return await new Promise((ok) => {
      const canal = new MessageChannel(); const t = setTimeout(() => ok(false), 800);
      canal.port1.onmessage = (m) => { clearTimeout(t); ok(!!(m && m.data && m.data.montree)); };
      try { c.postMessage({ type: 'vrm-evenement', ev }, [canal.port2]); } catch (_) { clearTimeout(t); ok(false); }
    });
  } catch (_) { return false; }
}
self.addEventListener('push', event => {
  try { event.waitUntil(retenirPointPush()); } catch (_) {}   // (29 déc.) le dernier point d'envoi vu (renouvellement app fermée)
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (_) { data = { body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'VRM';
  const actions = Array.isArray(data.actions) ? data.actions.filter((x) => x && typeof x.action === 'string' && typeof x.title === 'string').slice(0, 2) : [];
  // Regroupée (`tagGroupe`) : elle prend l'étiquette du genre et ferme celles du
  // même genre déjà affichées (« 3 bordereaux prêts à imprimer » au lieu de trois).
  const tag = typeof data.tagGroupe === 'string' && data.tagGroupe ? data.tagGroupe : (typeof data.tag === 'string' && data.tag ? data.tag : 'vrm');
  const genre = typeof data.genre === 'string' ? data.genre : '';
  const opts = {
    body: data.body || '',
    icon: ICONE_VRM,
    badge: BADGE_VRM,
    tag,
    renotify: data.renotify !== false,   // même étiquette : re-sonne seulement pour un fait nouveau
    timestamp: Date.now(),
    data: {
      genre,
      url: avecNotif(cheminApp(data.url), data.notif),
      actions: Object.fromEntries(actions.map((x) => [x.action, avecNotif(cheminApp(x.url || data.url), data.notif)])),
    },
  };
  if (actions.length) opts.actions = actions.map((x) => ({ action: x.action, title: x.title }));
  // (15 nov.) La langue du texte (celle du compte, api/_lib/notif-redaction.js) : le
  // lecteur d'écran prononce juste. ⚠️ Le « from VRM » qu'iOS écrit sous le titre n'est
  // PAS dans cette charge : iOS l'ajoute à toute notification d'une app web de l'écran
  // d'accueil (le nom vient du manifeste ou de celui choisi à l'ajout), en anglais.
  if (typeof data.lang === 'string' && /^(fr|en|es|it|de)$/.test(data.lang)) opts.lang = data.lang;
  if (typeof data.image === 'string' && /^https:\/\/images\d*\.vinted\.net\//.test(data.image)) opts.image = data.image;
  event.waitUntil((async () => {
    // (25 nov., Julien : « elle doit se mettre à jour si elle reçoit un mail ou que quelque chose se met à jour sur Vinted »)
    // Toute fenêtre de l'app (visible ou en arrière-plan) reçoit « du neuf » : elle sonde les VERSIONS de ses lignes au
    // plus tôt (src/VeilleTempsReel.jsx) — une page gelée par iOS le reçoit à son retour. Aucune donnée dans le message.
    signalerApp().catch(() => {});
    if (data.tagGroupe && genre && self.registration.getNotifications) {
      try { for (const n of await self.registration.getNotifications()) if (n.data && n.data.genre === genre) n.close(); } catch (_) {}
    }
    // (23 nov., Julien : « quand une vente arrive […] je veux un beau pop-up, là c'est moche ») L'app OUVERTE ET AU PREMIER
    // PLAN montre elle-même la carte (src/natif/PopEvenements.jsx) avec les MÊMES données : titre, texte, adresse, photo
    // prouvée, geste. Elle répond « montrée » sur le canal ; sans réponse en 800 ms (écran de connexion, app pas montée),
    // la notification du système part comme avant. Safari (iPhone, Mac) exige une notification à chaque envoi : elle part
    // puis se referme aussitôt quand l'app l'a montrée.
    const montree = await montrerDansApp({ title, body: opts.body, url: opts.data.url, image: opts.image || null, genre, tag, actions: actions.map((x) => ({ title: x.title, url: opts.data.actions[x.action] })) });
    if (montree && !SAFARI) return;
    await self.registration.showNotification(title, opts);
    if (montree && self.registration.getNotifications) { try { for (const n of await self.registration.getNotifications({ tag })) n.close(); } catch (_) {} }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const d = event.notification.data || {};
  const url = (event.action && d.actions && d.actions[event.action]) || d.url || '/';
  // (11 nov., lot avis-negatif) Un lien vers les avis du compte SUR VINTED (et lui seul :
  // la même forme que src/avisNegatif.js, RE_LIEN_AVIS) s'ouvre tel quel, dans une fenêtre
  // à lui — l'app ouverte n'y peut rien (elle ne sait aller que vers ses écrans).
  if (/^https:\/\/www\.vinted\.[a-z]{2,3}(\.[a-z]{2})?\/member\/\d{1,20}\?tab=feedback$/.test(url)) { event.waitUntil(clients.openWindow(url)); return; }
  // (15 déc., lot publier-prepare-robot) « N° 12 en ligne » : le lien de L'ANNONCE, refait par le serveur depuis le site et
  // son identifiant (api/_lib/enligne-notif.js, lienAnnonceEnLigne) — ces trois formes seulement.
  if (/^https:\/\/(www\.vinted\.fr\/items\/\d{4,15}|www\.leboncoin\.fr\/ad\/x\/\d{6,15}|fr\.vestiairecollective\.com\/[\w-]{1,40}\.shtml)$/.test(url)) { event.waitUntil(clients.openWindow(url)); return; }
  // (31 déc., v19) L'adresse est AUSSI rangée (src/notifEnAttente.js) : une app en train de s'ouvrir, ou rechargée au retour de
  // l'arrière-plan, n'entend pas le message — elle prend l'adresse ici, une fois. Jamais attendu avant d'ouvrir (le geste expire).
  const jeton = String(Date.now()) + '-' + Math.random().toString(36).slice(2, 8);
  const range = rangerNotif(url, jeton);
  event.waitUntil((async () => {
    // (11 nov., lot app-installable) Seule une fenêtre de L'APP (la coquille `/`)
    // sait sauter d'écran : une page statique ouverte (aide, CGU, statut) ne
    // l'entend pas. La plus récemment vue d'abord. Aucune ⇒ l'app s'ouvre sur
    // l'adresse (l'app installée sur iPhone et Android, l'onglet ailleurs).
    const all = await clients.matchAll({ type: 'window', includeUncontrolled: true });
    const app = all.filter((c) => { try { return estCoquille(new URL(c.url)); } catch (_) { return false; } })
      .sort((a, b) => (b.focused - a.focused) || ((b.visibilityState === 'visible') - (a.visibilityState === 'visible')));
    for (const c of app) {
      try { if ('focus' in c) await c.focus(); } catch (_) {}
      // App déjà ouverte : on lui dit vers quel onglet sauter.
      try { c.postMessage({ type: 'open-url', url, jeton }); await range; return; } catch (_) {}
    }
    await clients.openWindow(url);
    await range;
  })());
});
const CACHE_NOTIF = 'vrm-hl-notif', CLE_NOTIF = '/__vrm_notif_attente__';   // les mêmes que src/notifEnAttente.js (audit-notif-attente)
async function rangerNotif(url, jeton) {
  try { const c = await caches.open(CACHE_NOTIF); await c.put(CLE_NOTIF, new Response(JSON.stringify({ url: String(url), jeton, at: Date.now() }), { headers: { 'content-type': 'application/json' } })); } catch (_) { /* pas de cache : le message seul, comme avant */ }
}

// ── ⚠️ RENOUVELLEMENT AUTO DE L'ABONNEMENT PUSH ──────────────────────────────
// Apple/Chrome font TOURNER le jeton d'abonnement (« subscription ») de temps en
// temps. Sans écouter cet événement, l'ancien jeton devient muet et les
// notifications s'arrêtent SANS erreur visible — c'est exactement le « je reçois
// plus de notif » de Julien. Ici on se ré-abonne tout seul et on renvoie le
// nouveau jeton au serveur.
// ⚠️ ÉGALE à src/vapid.js et à api/_lib/push.js (audit-vapid.cjs) : un
// service worker ne peut pas importer un module de l'app.
const VAPID_PUBLIC = 'BIImaPEF-sZb0ohfXGjjR2eKYVVAyz1I3-fYXNlsSUrTQfGM4le_OxJbUML2YyL5ctFea-LS7NfPD9RotDJ0bbc';
function vapidKey(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4);
  const s = (b64 + pad).replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(s); const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) arr[i] = raw.charCodeAt(i);
  return arr;
}
// (29 déc., revue coque) Le service worker n'a pas de session : sans elle, `/api/push` refusait (401) le nouvel abonnement en
// silence, et les notifications se taisaient jusqu'à la prochaine ouverture de l'app. Il prouve maintenant l'appareil par SON
// ANCIEN point d'envoi (`oldSubscription`, sinon le dernier qu'il a vu, retenu ici à l'activation et à chaque notification
// reçue) : `action: 'renouveler'`, que la route n'accepte que si cet ancien point est inscrit chez UN vendeur.
const PUSH_POINT = 'vrm-hl-push', PUSH_POINT_URL = '/__vrm_push_point';
async function retenirPointPush() {
  try {
    const s = await self.registration.pushManager.getSubscription();
    const c = await caches.open(PUSH_POINT);
    if (s && s.endpoint) await c.put(PUSH_POINT_URL, new Response(s.endpoint));
  } catch (_) {}
}
async function pointPushRetenu() {
  try { const c = await caches.open(PUSH_POINT); const r = await c.match(PUSH_POINT_URL); return r ? await r.text() : ''; } catch (_) { return ''; }
}
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil((async () => {
    try {
      const ancien = (event.oldSubscription && event.oldSubscription.endpoint) || await pointPushRetenu();
      const sub = event.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: vapidKey(VAPID_PUBLIC) });
      if (!ancien || ancien === sub.endpoint) return;   // rien pour prouver l'appareil : l'app le refera à la prochaine ouverture
      const r = await fetch('/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'renouveler', ancien, sub: sub.toJSON() }) });
      if (r && r.ok) await retenirPointPush();
    } catch (_) { /* ré-abonnement impossible : l'app le refera à la prochaine ouverture */ }
  })());
});

// Stratégie réseau :
//  - /print-pdf/{id} : servi depuis la mémoire (bordereaux AirPrint).
//  - navigation (chargement de la page) : réseau d'abord, cache en secours
//    (permet d'ouvrir l'app hors-ligne avec le dernier écran connu).
//  - assets même origine (JS/CSS/images du build) : cache d'abord, réseau sinon,
//    et on met en cache au passage. On ne touche JAMAIS aux appels Supabase /
//    Vinted / proxy (cross-origin) : ils passent directement au réseau, pour ne
//    pas servir de données périmées.
// (29 nov., banc offres-objectif) UNE RÉPONSE DE LA RÉSERVE SE REND RECOPIÉE. Mesuré (Chrome 149 et 158) : une réponse
// tirée de la réserve (`cache.match`) et rendue telle quelle à `respondWith` garde son corps DANS la réserve ; qu'un
// ramasse-miettes passe dans le service worker avant que la page l'ait lu, et la lecture échoue côté page — toutes
// celles en vol d'un coup : « Failed to fetch dynamically imported module », l'écran (ou l'app entière, quand c'est
// App ou la pilule de mise à jour) sur « Mettre à jour VRM » alors qu'aucune version n'est sortie, ou l'écran
// d'ouverture qui ne part plus (index / react). Le module raté reste raté pour TOUTE la page (Chrome le garde) : la
// relance de `chargerSur` n'y peut rien. Forcé (`--js-flags=--expose-gc`, un `gc()` après chaque réponse) : 8 pages
// sur 14 tombaient ; avec la copie : 0 (docs/passation/2026-11-29-banc-offres-objectif.md). D'où : le corps est lu EN
// ENTIER dans le service worker, puis rendu en mémoire. Une lecture qui échoue ⇒ null : l'appelant passe au réseau.
async function copieSure(res) {
  if (!res) return null;
  try {
    const corps = await res.arrayBuffer();
    const h = new Headers(res.headers); h.delete('content-encoding'); h.delete('content-length');
    return new Response(corps, { status: res.status, statusText: res.statusText, headers: h });
  } catch (_) { return null; }
}
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);

  // 1) Bordereaux PDF en mémoire.
  if (url.pathname.startsWith('/print-pdf/')) {
    const id = url.pathname.slice('/print-pdf/'.length);
    const base64 = pdfStore[id];
    if (base64) {
      event.respondWith((async () => {
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return new Response(bytes, {
          status: 200,
          headers: {
            'Content-Type': 'application/pdf',
            'Content-Length': String(bytes.length),
            'Content-Disposition': 'inline; filename="bordereau.pdf"',
          },
        });
      })());
    }
    return;
  }

  // 1 bis) Les QR de Ma journée hors ligne : `/hl-qr?u=<adresse>`. La réserve
  //    d'abord (c'est hors ligne qu'on les demande) ; sinon le réseau, sans
  //    cookie ni référent. Rien ⇒ 404 : la page dit « donne le code ».
  //    ⚠️⚠️ (22 oct., revue) SEULEMENT CE QUE LA PAGE DE VRM DEMANDE. Une
  //    NAVIGATION vers `/hl-qr?u=…` (un lien ou une redirection posés par
  //    n'importe quel site) faisait aller chercher ET RANGER durablement
  //    n'importe quelle adresse, de n'importe quelle taille, dans le stockage
  //    de vrm.center. Une navigation n'est jamais un QR : 404, rien n'est
  //    demandé, rien n'est rangé. Le reste ne passe que pour une IMAGE (le QR
  //    affiché hors ligne) ou la mise en réserve de `rechaufferQr` (en-tête
  //    `x-vrm-hl-qr`) ; et la réserve garde au plus `QR_MAX` entrées (les plus
  //    anciennes partent d'abord).
  if (url.pathname === '/hl-qr') {
    event.respondWith((async () => {
      try {
        if (req.mode === 'navigate') return new Response('', { status: 404 });
        const c = await caches.open(CACHE_QR);
        const hit = await c.match(req);
        if (hit) { const copie = await copieSure(hit); if (copie) return copie; }
        const demandeDeVrm = req.destination === 'image' || req.headers.get('x-vrm-hl-qr') === '1';
        const u = url.searchParams.get('u') || '';
        if (demandeDeVrm && /^https:\/\//i.test(u)) {
          const res = await fetch(u, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
          // (22 oct.) C'est ICI que le QR entre dans la réserve : la page ne va
          // plus le chercher elle-même. Sa politique de sécurité du contenu
          // (connect-src, vercel.json) refuserait les hôtes des transporteurs —
          // ils changent ; ce fichier-ci n'est pas sous
          // cette politique (vercel.json l'exclut, `/((?!sw\.js).*)`).
          if (res && (res.ok || res.type === 'opaque')) {
            try {
              await c.put(req, res.clone());
              const cles = await c.keys();
              for (const k of cles.slice(0, Math.max(0, cles.length - QR_MAX))) await c.delete(k);
            } catch (_) {}
          }
          return res;
        }
      } catch (_) {}
      return new Response('', { status: 404 });
    })());
    return;
  }

  // 1 bis') (13 nov., point 45) LES PHOTOS DÉJÀ VUES DU STOCK : `/hl-photo?u=<adresse>`
  //    (src/stockHorsLigne.js). Même règle que les QR : la réserve d'abord ; sinon,
  //    SEULEMENT ce que la page de VRM demande (une IMAGE, ou l'en-tête
  //    `x-vrm-hl-photo` de `retenirPhoto`), SEULEMENT un hôte de photos connu
  //    (`estPhotoGardable`, ÉGALE à celle du module — audit-stock-hors-ligne), sans
  //    cookie ni référent ; rangée, `PHOTOS_MAX` au plus (les plus anciennes partent).
  //    Une navigation n'est jamais une photo (404). Rien d'autre n'est rangé : ni la
  //    base, ni `/api/`. Pas gardée et pas de réseau ⇒ 404 (la vignette sans photo).
  if (url.pathname === '/hl-photo') {
    event.respondWith((async () => {
      try {
        if (req.mode === 'navigate') return new Response('', { status: 404 });
        const u = url.searchParams.get('u') || '';
        if (!estPhotoGardable(u)) return new Response('', { status: 404 });
        const c = await caches.open(CACHE_PHOTOS);
        const cle = '/hl-photo?u=' + encodeURIComponent(u);
        // La mise en réserve demandée par la page (`retenirPhoto`, requête `cors` à en-tête) : une
        // réponse opaque ne peut pas lui être rendue (le navigateur la refuserait) — on répond 204
        // (rangée) ou 404. Une IMAGE reçoit la photo elle-même.
        const mise = req.headers.get('x-vrm-hl-photo') === '1';
        const hit = await c.match(cle);
        if (hit) { if (mise) return new Response(null, { status: 204 }); const copie = await copieSure(hit); if (copie) return copie; }
        if (mise || req.destination === 'image') {
          const res = await fetch(u, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
          let range = false;
          if (res && (res.ok || res.type === 'opaque')) {
            try {
              await c.put(cle, res.clone());
              range = true;
              const cles = await c.keys();
              for (const k of cles.slice(0, Math.max(0, cles.length - PHOTOS_MAX))) await c.delete(k);
            } catch (_) {}
          }
          return mise ? new Response(null, { status: range ? 204 : 404 }) : res;
        }
      } catch (_) {}
      return new Response('', { status: 404 });
    })());
    return;
  }

  // 1 bis'') (17 déc., hors-ligne-pareil) Les photos affichées par la page (annonces, ventes, achats…) : réseau d'abord, gardées
  //    une fois vues, rendues sans réseau (voir `CACHE_VUES`).
  if (req.method === 'GET' && req.destination === 'image' && req.mode !== 'navigate' && url.origin !== self.location.origin && estPhotoGardable(req.url)) {
    event.respondWith((async () => {
      try {
        const res = await fetch(req);
        if (res && (res.ok || res.type === 'opaque')) {
          const copie = res.clone();
          event.waitUntil((async () => {
            try {
              const c = await caches.open(CACHE_VUES);
              if (await c.match(req.url)) return;
              await c.put(req.url, copie);
              const cles = await c.keys();
              for (const k of cles.slice(0, Math.max(0, cles.length - VUES_MAX))) await c.delete(k);
            } catch (_) {}
          })());
        }
        return res;
      } catch (e) {
        try { const c = await caches.open(CACHE_VUES); const hit = await c.match(req.url); if (hit) return hit; } catch (_) {}
        return new Response('', { status: 504 });
      }
    })());
    return;
  }

  // 1 ter) (10 nov., lot J) PARTAGER UNE PHOTO VERS VRM (`share_target` du manifeste) :
  //    l'app Photos envoie la photo en POST ici. Rien n'est écrit en base : la photo
  //    attend dans la réserve de l'appareil (`CACHE_PARTAGE`, une seule, 15 Mo au plus,
  //    une image seulement) et l'app ouvre « Nouvel achat » avec elle
  //    (`?tab=achats&achat=1&photo=partage`, src/partagePhoto.js) ; l'app la retire dès
  //    qu'elle l'a lue. Pas d'image ⇒ « Nouvel achat » sans photo.
  if (url.pathname === '/partage-achat' && req.method === 'POST') {
    event.respondWith((async () => {
      let ok = false;
      try {
        const fd = await req.formData();
        // (29 nov., lot en-attente) LE LIEN D'UNE ANNONCE partagé vers VRM (app Vinted / Leboncoin → Partager → VRM,
        // Android) : seul l'identifiant d'annonce est repris (aucun autre texte), l'app ouvre « En attente » avec lui
        // (src/enAttente/EnAttente.jsx) ; c'est SON toucher qui choisit l'article à relier. Rien n'est écrit ici.
        const partageTexte = ['url', 'text', 'title'].map((k) => String(fd.get(k) || '')).join(' ');
        const mV = /vinted\.[a-z.]{2,6}\/(?:[a-z]{2}\/)?items\/(\d{5,14})/i.exec(partageTexte);
        const mL = mV ? null : /leboncoin\.fr\/(?:ad\/[a-z_]+|[a-z_]+)\/(\d{7,12})/i.exec(partageTexte);
        const aPhoto = fd.getAll('photo').some((x) => x && typeof x === 'object' && x.size > 0);
        if (!aPhoto && (mV || mL)) {
          const lien = mV ? `https://www.vinted.fr/items/${mV[1]}` : `https://www.leboncoin.fr/ad/a/${mL[1]}`;
          return Response.redirect(new URL('/?tab=annonces&enattente=lien&lien=' + encodeURIComponent(lien), self.location.origin).href, 303);
        }
        const f = fd.getAll('photo').find((x) => x && typeof x === 'object' && /^image\//.test(x.type || '') && x.size > 0 && x.size <= 15 * 1024 * 1024);
        if (f) {
          const c = await caches.open(CACHE_PARTAGE);
          await c.put(CLE_PARTAGE, new Response(f, { headers: { 'content-type': f.type, 'x-vrm-partage-at': String(Date.now()) } }));
          ok = true;
        }
      } catch (_) {}
      return Response.redirect(new URL('/?tab=achats&achat=1' + (ok ? '&photo=partage' : ''), self.location.origin).href, 303);
    })());
    return;
  }

  // ⚠️ JAMAIS DE CACHE SUR /api/. Ces routes répondent à des questions dont la
  // réponse change (la clé IA est-elle configurée ? les chiffres du widget) :
  // mises en cache par la règle 3 ci-dessous — même origine, GET, non-navigation
  // — elles seraient figées pour toujours sur leur première réponse.
  if (url.pathname.startsWith('/api/')) return;
  // Ne jamais mettre un lien de récupération en cache ni le remplacer par la coque privée.
  if (url.pathname === '/recuperation.html' || url.pathname.startsWith('/recuperation.')) return;
  // (6 nov.) La page d'état publique (/etat, public/etat.html) : une vraie page
  // statique — la navigation ci-dessous la rangerait sous « / » à la place de
  // l'app (comme les pages légales). Elle va au réseau, sans cache : un état
  // gardé en cache dirait « Tout fonctionne » d'hier.
  if (url.pathname === '/etat' || url.pathname.startsWith('/etat.') || url.pathname === '/etat-version.json') return;
  // (13 nov., lot 50) La page publique /confiance : statique, au réseau (comme /etat).
  if (url.pathname === '/confiance' || url.pathname.startsWith('/confiance.')) return;
  // (8 nov.) Le centre d'aide (/aide, public/aide/) : des pages statiques, au réseau —
  // sinon la navigation les rangerait sous « / » et ouvrirait l'app à leur place.
  if (url.pathname === '/aide' || url.pathname.startsWith('/aide/')) return;

  // On ne gère que le GET même origine ; le reste (POST, cross-origin) au réseau.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  // ⚠️ Les pages légales (/legal/*.html) sont de vraies pages statiques : la
  // navigation ci-dessous range la réponse sous « / » — ouvrir les CGU aurait
  // remplacé l'app en cache par les CGU. Elles vont au réseau, sans cache.
  if (url.pathname.startsWith('/legal/')) return;

  // 2) Navigation.
  //    (11 nov., lot app-installable) Seule la COQUILLE de l'app (`/`, `/index.html`)
  //    est rangée sous « / ». Une autre page statique (`/statut`, `/f/…`,
  //    `/extension-retour.html`…) passait par ici et REMPLAÇAIT l'app en cache :
  //    elle va au réseau, comme les pages légales.
  if (req.mode === 'navigate' && !estCoquille(url)) return;
  if (req.mode === 'navigate') {
    if (_prechauffe) _prechauffe.arret = true;   // (28 déc.) la navigation télécharge elle-même : le préchauffage s'arrête
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      // (11 nov.) OUVERTURE INSTANTANÉE au 2e lancement : la coquille gardée est
      // servie tout de suite, SI tous ses fichiers sont là (sinon : page blanche hors
      // ligne). Le réseau la relit derrière : la suivante est la nouvelle version, et
      // la page propose « Mettre à jour » (src/miseAJour.js). Les DONNÉES ne passent
      // jamais par ici (Supabase, /api/ : réseau), elles sont relues par l'app.
      // Un rechargement demandé (`location.reload`, « Mettre à jour ») va au réseau.
      const voulueFraiche = req.cache === 'reload' || req.cache === 'no-cache' || req.cache === 'no-store';
      let gardee = voulueFraiche ? null : await coquilleComplete(cache);
      // (5 déc., audit-site-3 — iPhone de Julien : « l'écran s'affiche d'abord en NOIR, puis passe en gris ») Une coquille gardée
      // d'une version DÉPASSÉE n'est plus servie : elle peignait l'ancienne app (ses couleurs d'hier), puis la page voyait la
      // nouvelle version et se rechargeait. La version en ligne (`/version-app.json`, ≈ 60 octets) est lue d'abord, 600 ms au plus :
      // différente ⇒ la coquille du réseau ; pas de réponse à temps (hors ligne, réseau lent) ⇒ la gardée, comme avant.
      if (gardee) {
        const enLigne = await versionEnLigne(600);
        if (enLigne && enLigne !== (await principalDe(gardee))) gardee = null;
      }
      const servie = gardee ? await copieSure(gardee.clone()) : null;
      if (servie) {
        event.waitUntil(relireCoquille(req, cache).then(() => rechaufferPlusTard(cache)).catch(() => {}));
        event.waitUntil(purgerAncienneVersion(gardee).catch(() => {}));
        return servie;
      }
      try {
        const fresh = await fetch(req);
        if (fresh.ok) {
          // (27 déc., capture de Julien : le squelette de Ventes PAR-DESSUS ses onglets, le matin d'une mise en ligne) La coquille
          // vient du réseau : ses scripts de démarrage AUSSI. Ceux de la réserve sont ceux de la version d'avant (même nom, autre
          // contenu) : la nouvelle app se dessinait sur la forme d'attente de l'ancienne. Notés AVANT de rendre la page : la règle
          // 2 bis les demande au réseau d'abord, une fois (la réserve ne sert que si le réseau manque).
          await relireDemarrage(cache);
          ranger(cache, '/', fresh.clone()).catch(() => {});
          event.waitUntil(purgerAncienneVersion(fresh.clone()).then(() => rechaufferPlusTard(cache)).catch(() => {}));
        }
        return fresh;
      } catch (_) {
        const cached = await copieSure((await cache.match('/')) || (await cache.match(req)));
        if (cached) return cached;
        // ⚠️⚠️ JAMAIS `Response.error()` SUR UNE NAVIGATION. Mesuré chez Julien :
        // sur Edge, ça affichait « impossible d'ouvrir cette page » de façon
        // COLLANTE — le service worker brickait l'onglet, et l'app ne s'ouvrait
        // plus JAMAIS sur ce navigateur (elle marchait sur Chrome). Un secours
        // qui rend l'app inaccessible est pire que pas de secours. On renvoie
        // une petite page qui explique et propose de réessayer — jamais un
        // cul-de-sac. Elle réessaie une fois toute seule, sans boucler.
        // (29 déc., revue coque) Elle dit CE qui manque (le réseau) et le geste ; sombre comme l'app (clair seulement si
        // c'est SON choix, mêmes réglages que public/demarrage-theme.js) ; elle réessaie UNE fois (marque de l'onglet), puis
        // au retour du réseau (`online`) — plus un rechargement toutes les 4 s, sans fin.
        return new Response(
          '<!doctype html><html lang="fr"><head><meta charset="utf-8">' +
          '<meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<meta name="theme-color" content="#0B0B0D">' +
          '<title>VRM</title><style>body{margin:0;font-family:system-ui,-apple-system,sans-serif;background:#0B0B0D;color:#F4F4F5;display:flex;min-height:100vh;align-items:center;justify-content:center}' +
          '.d{color:#A1A1AA}.b{border:none;background:#F4F4F5;color:#0B0B0D;border-radius:12px;min-height:44px;padding:0 18px;font-size:15px;font-weight:600;cursor:pointer;font-family:inherit}' +
          'html.c body{background:#F2F2F7;color:#1C1C1E}html.c .d{color:#636366}html.c .b{background:#1C1C1E;color:#fff}</style></head>' +
          '<body data-vrm-sw-secours="">' +
          '<div style="max-width:360px;padding:24px;text-align:center">' +
          '<div style="font-size:17px;font-weight:700;margin-bottom:8px">Pas de réseau</div>' +
          '<div class="d" style="font-size:13px;line-height:1.5;margin-bottom:16px">Reconnecte-toi à Internet, puis touche « Réessayer ». Tes données sont intactes.</div>' +
          '<button class="b" onclick="location.reload()">Réessayer</button>' +
          '<script>(function(){function l(k){try{var v=localStorage.getItem(k);return v?JSON.parse(v):null}catch(e){return null}}' +
          'try{var m=l("vrm_apparence"),a=l("vinted_dark"),h=new Date().getHours(),s=false;try{s=matchMedia("(prefers-color-scheme: dark)").matches}catch(e){}' +
          'if(m!=="clair"&&m!=="sombre"&&m!=="auto"&&m!=="soir")m=a===false?"clair":"sombre";' +
          'var c=m==="clair"||(m==="auto"&&!s)||(m==="soir"&&h>=7&&h<19);if(c){document.documentElement.className="c";var t=document.querySelector("meta[name=theme-color]");if(t)t.setAttribute("content","#F2F2F7")}}catch(e){}' +
          'addEventListener("online",function(){location.reload()});' +
          'try{if(!sessionStorage.getItem("vrm_sw_reessai")){sessionStorage.setItem("vrm_sw_reessai","1");setTimeout(function(){location.reload()},4000)}}catch(e){}})()</script>' +
          '</div></body></html>',
          { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        );
      }
    })());
    return;
  }

  // 2 bis) (14 nov., ouverture instantanée) Les scripts de démarrage (`/demarrage-*.js`) : ils bloquent la
  //    première image (scripts classiques du <head>). Rangés avec la coquille (`relireCoquille`), ils sont
  //    servis DEPUIS LE CACHE — la même version que la coquille servie — et relus au réseau derrière
  //    (la coquille relue les range de nouveau). Pas en cache ⇒ le réseau, comme avant.
  if (RE_DEMARRAGE.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(url.pathname);
      const auReseau = DEMARRAGE_AU_RESEAU.delete(url.pathname);   // la coquille vient d'arriver du réseau : son script aussi
      if (hit && !auReseau) { const copie = await copieSure(hit); if (copie) return copie; }
      try {
        const res = await fetch(auReseau ? new Request(url.pathname, { cache: 'no-cache', credentials: 'same-origin' }) : req);
        if (res && res.status === 200 && res.type === 'basic' && !url.search) ranger(cache, url.pathname, res.clone()).catch(() => {});
        if (res && res.ok) return res;
        return (await copieSure(hit)) || res;
      } catch (_) { return (await copieSure(hit)) || Response.error(); }
    })());
    return;
  }

  // 3) Fichiers du build (`/assets/`, hashés donc immuables) : cache d'abord.
  //    ⚠️ SEULEMENT eux. Tout le reste (le zip de l'extension, les logos, le
  //    manifeste) garde le MÊME nom d'un déploiement à l'autre : servi « cache
  //    d'abord », il restait figé pour toujours sur sa première version — le
  //    lien « Télécharger l'extension » sans `?v=` rendait l'ANCIEN zip, le
  //    défaut le plus coûteux du projet (§ zip). Ceux-là : réseau d'abord,
  //    cache en secours (hors-ligne).
  const immuable = url.pathname.startsWith('/assets/');
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit && immuable) { const copie = await copieSure(hit.clone()); if (copie) return copie; }
    try {
      let res = await fetch(req);
      // (17 déc., urgence-ecran) Un fichier du build en 404 : vercel.json pose `immutable` sur TOUTE adresse /assets/, 404
      // compris — le navigateur pouvait garder ce 404 un an (une mise en ligne en cours de propagation à 20 h 41) et chaque
      // relance retombait dessus. Relu UNE fois au réseau, sans le cache HTTP ; toujours 404 ⇒ rendu tel quel.
      if (immuable && res && res.status === 404) { try { res = await fetch(req, { cache: 'reload' }); } catch (_) {} }
      // ⚠️ Une adresse AVEC paramètres n'entre pas dans le cache : la vérification
      // de version (`/?_v=<horodatage>`, main.jsx, chaque minute) y laissait une
      // copie de la page à chaque fois, jamais relue ni purgée.
      if (res && res.status === 200 && res.type === 'basic' && !url.search) ranger(cache, req, res.clone()).catch(() => {});
      return res;
    } catch (_) {
      return (await copieSure(hit)) || Response.error();
    }
  })());
});
