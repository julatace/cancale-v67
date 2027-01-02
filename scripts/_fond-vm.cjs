// ════════════════════════════════════════════════════════════════════════════
//  LE VRAI `background.js` DANS UN `vm` — banc commun des audits de la 5.162
//  (audit-budget-lectures, audit-inbox-fusion, audit-frein-vinted).
//
//  · une fausse base Supabase À ÉTAT : ce qui est écrit se relit, la projection
//    `select=` est APPLIQUÉE (§6.3 — une ligne brute rendue à une requête
//    projetée fait lire un champ absent), `meta->>k` est retraduit vers son
//    chemin d'origine (`bancs/_meta.cjs`, la même règle que le SQL) ;
//  · un faux Vinted qui COMPTE chaque requête (méthode, chemin, origine) et
//    mesure combien sont EN VOL en même temps ;
//  · `chrome.storage.local` à état (le budget, la pause, les mémos y vivent) ;
//  · `chrome.scripting.executeScript` exécute VRAIMENT la fonction injectée :
//    ses `fetch('/api/…')` relatifs sont des requêtes de la PAGE de l'onglet —
//    Vinted, ou l'autre site si l'onglet a navigué (`onglets[i].url` est lu à
//    chaque injection, `location` la suit ; une requête partie hors de Vinted
//    est notée dans `j.horsVinted` et reçoit la réponse de ce site : 403).
//  · 5.290 : un faux TRANSPORTEUR (`transporteur(req)` → { status, body,
//    headers } — Mondial Relay, Chronopost, Vinted Go) qui note chaque requête
//    (adresse, en-têtes, `credentials`, `redirect`) et combien sont en vol ; un
//    faux VRM (`vrm(req)` pour `https://vrm.center/api/…`, corps lu) ; l'API
//    `permissions` (`permis` : vrai · faux · 'muet' · fonction(origine) — absente
//    si `permis` n'est pas donné, comme avant) ; toute AUTRE adresse est notée
//    dans `j.ailleurs` et répond 404.
//  Aucune donnée réelle : tout est inventé (le dépôt est public).
//  `--src chemin` (dans `process.argv`) exécute une autre copie du fichier —
//  c'est la preuve sur le code d'AVANT (§6.1).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), vm = require('vm'), path = require('path');
const { metaVersData } = require('./bancs/_meta.cjs');
const { nomLisible } = require('./_like.cjs');
// 5.414 (`toutinterface`) : la FAUSSE PAGE vinted.fr des audits (étapes de `vrm-formulaire.js`), partagée avec les audits à banc propre.
const { fabriquerFaussePage } = require('./_fausse-page-vinted.cjs');
// (1er nov., X4) Un segment numérique NU est un INDEX de tableau pour PostgREST.
const { appliquerSegment, erreurProjection } = require('./_chemin-json.cjs');

function cheminSource(argv = process.argv) {
  const i = argv.indexOf('--src');
  return i > 0 ? path.resolve(argv[i + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
}
const dual = (v) => function (...a) { const cb = a[a.length - 1]; if (typeof cb === 'function') { cb(v); return; } return Promise.resolve(v); };
const copie = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));

// Projection PostgREST : `data`, `id`, `alias:data->a->b`, `alias:data->>k`.
function projette(row, select) {
  if (!select) return { id: row.id, data: row.data };
  const out = {};
  for (const champ of select.split(',')) {
    const m = /^(?:([A-Za-z_]\w*):)?(.+)$/.exec(champ.trim());
    if (!m) continue;
    const alias = m[1], expr = m[2];
    if (expr === 'data' || expr === 'id') { out[alias || expr] = expr === 'id' ? row.id : row.data; continue; }
    const texte = /->>[^>]*$/.test(expr);
    const parts = expr.split(/->>|->/);
    let v = parts[0] === 'data' ? row.data : row[parts[0]];
    for (const p0 of parts.slice(1)) v = appliquerSegment(v, p0);
    if (texte && v != null && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias || parts[parts.length - 1]] = v === undefined ? null : v;
  }
  return out;
}
// Un filtre PostgREST sur un chemin JSON (`data->>status=eq.450`, `…=not.is.null`).
function filtreOk(row, u) {
  const re = /[?&](data(?:->>?[A-Za-z_]+)+)=([^&]+)/g; let m;
  while ((m = re.exec(u))) {
    const parts = m[1].split(/->>|->/); let v = row.data;
    for (const p of parts.slice(1)) v = appliquerSegment(v, p);
    const cond = m[2];
    if (/^eq\./.test(cond) && String(v) !== cond.slice(3)) return false;
    if (cond === 'not.is.null' && v == null) return false;
    if (cond === 'is.null' && v != null) return false;
  }
  return true;
}

// `vinted(req)` → { status, body } (body : objet → JSON, chaîne → texte).
// `lectureKO(u)` → vrai pour faire échouer une LECTURE de la base (522).
function faireFond({ src, lignes = {}, vinted = () => ({ status: 404, body: {} }), lectureKO = () => false, ecritureKO = () => false, retardLecture = () => 0,
  connecte = '111', comptes = null, store = {}, cdn = null, onglets = [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], firefox = null, retirer = null,
  transporteur = null, vrm = null, permis = undefined, permisAccorde = undefined, vraisComptes = false, globales = null, ongletsVrais = false, notifications = false, langue = null, scriptsDynamiques = false, manifeste = null, installType = undefined } = {}) {
  // 21 oct. : l'extension exige une session VRM pour toute lecture/écriture (main f9d3245) ; une session de banc par défaut, sauf si l'audit la règle lui-même.
  // 20 nov. (ext. 5.410.3) : la republication par le FORMULAIRE et la séquence des favoris « comme Bleam » sont la méthode
  // par défaut ; les audits d'avant jugent la méthode DIRECTE (toujours choisissable) — sauf ceux qui demandent le défaut.
  if (store.vrmCommeBleam === undefined && !store.__commeBleamDefaut) store.vrmCommeBleam = { methode: 'formulaire', favoris: false };   // 5.414 : le formulaire est la seule méthode
  delete store.__commeBleamDefaut;
  // 5.476 (`favorispage`) : les favoris passent par la PAGE seulement (le chemin des requêtes de la 5.455 est retiré) ;
  // `vrmFavorisChemin` n'est plus lu. `__favorisVintex` (ancien drapeau des audits) est simplement ôté.
  // 5.549 (Julien, 5 déc. : « fais comme Vintex ») : les favoris repartent par défaut par les requêtes de la page ; les audits de la
  // 5.476–5.548 jugent le chemin par la PAGE (gardé en réserve, `vrmFavorisChemin: 'interface'`) — sauf ceux qui demandent le
  // défaut (`__favorisRequetes`, ex. audit-favoris-requetes-vintex).
  if (store.vrmFavorisChemin === undefined && !store.__favorisRequetes) store.vrmFavorisChemin = 'interface';
  delete store.__favorisRequetes;
  // 5.571 (`repubrequetes`, Julien, 7 déc. : « tu fais tout comme Vintex ») : la republication part par défaut par les requêtes
  // de la page ; les audits d'avant jugent le formulaire, gardé en réserve (`vrmRepubChemin: 'formulaire'`) — sauf ceux qui
  // demandent le défaut (`__repubRequetes`, ex. audit-repub-requetes-vintex).
  if (store.vrmRepubChemin === undefined && !store.__repubRequetes) store.vrmRepubChemin = 'formulaire';
  delete store.__repubRequetes;
  // 5.569 (`modifannonce`, Julien, 7 déc. : « tu fais tout pareil » que Vintex) : une annonce se MODIFIE par défaut par les
  // requêtes de la page ; les audits d'avant jugent le formulaire (gardé en réserve, `vrmModifChemin: 'interface'`) — sauf ceux
  // qui demandent le défaut (`__modifRequetes`, ex. audit-modifier-annonce-vintex).
  if (store.vrmModifChemin === undefined && !store.__modifRequetes) store.vrmModifChemin = 'interface';
  delete store.__modifRequetes;
  // 5.803 (24 déc., « comme Vintex ») : la moisson ne demande plus la liste de « Mes commandes » (les ventes viennent de la boîte
  // puis du détail) ; les audits d'avant jugent la liste, gardée en réserve (`vrmCmdChemin: 'liste'`) — sauf ceux qui demandent
  // le défaut (`__cmdVintex`, ex. audit-ventes-comme-vintex).
  if (store.vrmCmdChemin === undefined && !store.__cmdVintex) store.vrmCmdChemin = 'liste';
  delete store.__cmdVintex;
  const messagerieNouvelle = !!store.__favorisVintex;   // ces audits servent la NOUVELLE messagerie (inquiries, uuid) : la fausse page l'emploie
  delete store.__favorisVintex;
  if (store.vrmSession === undefined && !store.__sansSession) store.vrmSession = { access_token: 'jeton.banc.defaut', refresh_token: 'r', user_id: 'owner-banc', email: 'banc@vrm.test', expires_at: Date.now() + 365*864e5 };

  // (5.366) « N'agir que si tu es là » : par défaut, le banc est quelqu'un qui vient d'utiliser
  // l'onglet (un audit qui juge la présence pose lui-même `vrmSecu`).
  if (store.vrmSecu === undefined) { const t = Date.now(); store.vrmSecu = { presence: { vinted: t, vestiaire: t, leboncoin: t } }; }
  const SRC = fs.readFileSync(src || cheminSource(), 'utf8');
  let ecouteur = null;
  const j = { vinted: [], enVol: 0, maxEnVol: 0, posts: [], evts: [], diags: [], journal: [], tampon: { n: {}, rates: {} }, horsVinted: [], injections: 0, minuteries: [],
    transp: [], transpEnVol: 0, transpMaxEnVol: 0, vrmApi: [], ailleurs: [], permisContains: [], permisRequetes: [], permisAjout: [] };
  // `chrome.storage.onChanged` à état (20 octobre : la boîte aux lettres du relais de la page l'utilise).
  const ecoutesStockage = [];
  // 22 oct. : les écouteurs de `chrome.tabs.onUpdated` (une page Vinted qui charge) — `ongletMaj` les rejoue.
  const ecoutesOnglets = [];
  const signaler = (changes) => { if (!Object.keys(changes).length) return; for (const f of ecoutesStockage.slice()) { try { f(changes, 'local'); } catch (_) {} } };
  const rep = (status, body, ctype = 'application/json') => {
    const texte = typeof body === 'string' ? body : JSON.stringify(body == null ? null : body);
    return { ok: status >= 200 && status < 400, status, headers: { get: () => ctype },
      json: async () => JSON.parse(texte), text: async () => texte, clone() { return this; },
      arrayBuffer: async () => Buffer.from(texte).buffer, blob: async () => new Blob([texte]) };
  };
  // Une réponse avec de VRAIS en-têtes (`get` par nom, insensible à la casse) :
  // `rep()` rend le type pour N'IMPORTE QUEL nom, ce qui ferait lire un
  // `cf-mitigated` à toute réponse de transporteur.
  const repH = (status, body, headers = {}) => {
    const texte = typeof body === 'string' ? body : JSON.stringify(body == null ? null : body);
    const h = {}; for (const k of Object.keys(headers || {})) h[k.toLowerCase()] = String(headers[k]);
    if (h['content-type'] === undefined) h['content-type'] = typeof body === 'string' ? 'text/plain' : 'application/json';
    return { ok: status >= 200 && status < 300, status, headers: { get: (k) => (h[String(k).toLowerCase()] !== undefined ? h[String(k).toLowerCase()] : null) },
      json: async () => JSON.parse(texte), text: async () => texte, clone() { return this; },
      arrayBuffer: async () => Buffer.from(texte).buffer };
  };
  const HOTES_TRANSP = /^https:\/\/(?:www\.mondialrelay\.(?:fr|be)|ws\.chronopost\.fr|carrier\.vintedgo\.com|www\.chronopost\.fr|vintedgo\.com)\//;
  const appelTransporteur = async (url, opts) => {
    const u = new URL(url);
    const entree = { url, hote: u.host, chemin: u.pathname + u.search, methode: String((opts && opts.method) || 'GET').toUpperCase(),
      headers: copie((opts && opts.headers) || {}), credentials: opts && opts.credentials, redirect: opts && opts.redirect, cache: opts && opts.cache, at: Date.now() };
    j.transp.push(entree);
    j.transpEnVol++; j.transpMaxEnVol = Math.max(j.transpMaxEnVol, j.transpEnVol);
    await new Promise((r) => setTimeout(r, 3));
    let r;
    try { r = transporteur ? await transporteur(entree) : null; } finally { j.transpEnVol--; }
    if (r && r.reseau) throw new TypeError('Failed to fetch');
    r = r || { status: 404, body: '' };
    return repH(r.status, r.body, r.headers || {});
  };
  const appelVrm = async (url, opts) => {
    const u = new URL(url);
    let corps = null; try { corps = opts && opts.body ? JSON.parse(opts.body) : null; } catch (_) { corps = opts && opts.body; }
    const entree = { url, mode: u.searchParams.get('mode'), methode: String((opts && opts.method) || 'GET').toUpperCase(),
      headers: copie((opts && opts.headers) || {}), corps, octets: opts && opts.body ? Buffer.byteLength(String(opts.body)) : 0, at: Date.now() };
    j.vrmApi.push(entree);
    let r = vrm ? await vrm(entree) : null;
    if (r && r.reseau) throw new TypeError('Failed to fetch');
    // (20 déc., offres 10/15/20) Le permis des gestes (`mode=permis`) : sans réponse de l'audit, le serveur dit « permis,
    // rien de limité » — comme le vrai tant que l'abonnement n'est pas exigé (un faux VRM qui ne connaît pas cette route,
    // `null` ou 404, compte comme sans réponse). Un audit des offres répond lui-même (200, 403, 429, 502…).
    if (entree.mode === 'permis' && (!r || r.status === 404)) r = { status: 200, body: { ok: true, plan: null, quota: null } };
    // (24 déc., train ext 19, `tierslignes`) Les lignes des outils tiers (`mode=lignes-tiers`) : sans réponse de l'audit, le faux
    // VRM les range comme le vrai (api/_lib/tiers-comptes.js) : chaque ligne écrite, toutes acceptées. Un audit qui répond lui-même
    // (refus, 503, 404, 429) garde SA réponse.
    //   Une ligne dont l'écriture est refusée par l'audit (`ecritureKO`, comme pour PostgREST) ⇒ 503, rien d'écrit (le vrai
    //   serveur ne range pas une passe à moitié).
    if (entree.mode === 'lignes-tiers' && !r && entree.methode === 'POST' && corps && Array.isArray(corps.lignes) && corps.lignes.some((l) => l && l.id != null && ecritureKO(String(l.id)))) r = { status: 503, body: {} };
    if (entree.mode === 'lignes-tiers' && !r && entree.methode === 'POST' && corps && Array.isArray(corps.lignes)) {
      for (const l of corps.lignes) if (l && l.id != null) lignes[l.id] = copie(l.data);
      j.lignesTiers = (j.lignesTiers || []).concat([corps.lignes.map((l) => l.id)]);
      r = { status: 200, body: { ok: true, acceptees: corps.lignes.map((l) => l.id), refusees: [], raisons: {}, comptesRefuses: [] } };
    }
    r = r || { status: 404, body: { error: 'introuvable' } };
    return repH(r.status, r.body, { 'content-type': 'application/json' });
  };
  const appelVinted = async (url, opts, origine) => {
    const u = String(url);
    const chemin = u.replace(/^https:\/\/[^/]+/, '');
    const entree = { methode: String((opts && opts.method) || 'GET').toUpperCase(), chemin, origine, at: Date.now() };
    // 5.583 : l'HÔTE (non énumérable : rien ne change pour les audits qui comparent `j.vinted`) et le transport (`xhr` | `fetch`).
    Object.defineProperty(entree, 'hote', { value: (/^https:\/\/([^/]+)/.exec(u) || [])[1] || '', enumerable: false });
    Object.defineProperty(entree, 'transport', { value: (opts && opts.__transport) || 'fetch', enumerable: false });
    // 23 oct. : le signal d'interruption de la requête (non énumérable : rien ne change pour les audits qui comparent `j.vinted`).
    Object.defineProperty(entree, 'signal', { value: opts && opts.signal, enumerable: false });
    // 27 oct. : le corps envoyé (non énumérable aussi) — pour les audits qui
    // doivent vérifier CE qui part (ex. le prix baissé d'une republication).
    Object.defineProperty(entree, 'corps', { value: opts && opts.body, enumerable: false });
    // 29 oct. : les en-têtes envoyés (non énumérables) — Republier part de la page, sans `Authorization`.
    Object.defineProperty(entree, 'entetes', { value: (opts && opts.headers) || {}, enumerable: false });
    Object.defineProperty(entree, 'credentials', { value: opts && opts.credentials, enumerable: false });
    j.vinted.push(entree);
    j.enVol++; j.maxEnVol = Math.max(j.maxEnVol, j.enVol);
    await new Promise((r) => setTimeout(r, 3));
    let r;
    try { r = await vinted(entree); } finally { j.enVol--; }
    r = r || { status: 404, body: {} };
    // (5.366) Un faux Vinted peut rendre des EN-TÊTES (`headers` : Retry-After, x-datadome…) ;
    // sans eux, seul `content-type` répond (avant : tout en-tête rendait le type — un
    // `x-datadome` aurait toujours été « présent »).
    const ct = typeof r.body === 'string' ? 'text/html' : 'application/json';
    const base = rep(r.status, r.body, ct);
    const h = {}; for (const k of Object.keys(r.headers || {})) h[k.toLowerCase()] = String(r.headers[k]);
    base.headers = { get: (k) => { const c = String(k).toLowerCase(); return h[c] !== undefined ? h[c] : (c === 'content-type' ? ct : null); } };
    return base;
  };
  const ctx = {
    console: { log() {}, warn() {}, error() {} },
    setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 2)), clearTimeout, setInterval: (fn, ms) => { j.minuteries.push(ms); return 0; }, clearInterval,
    URL, URLSearchParams, TextDecoder, TextEncoder, Buffer, AbortController, AbortSignal, FormData, Blob, Intl, crypto: require('crypto').webcrypto,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'), atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    chrome: {
      runtime: { onInstalled: { addListener(fn) { (j.surInstalle = j.surInstalle || []).push(fn); } }, onStartup: { addListener(fn) { (j.surDemarrage = j.surDemarrage || []).push(fn); } },
        // (24 déc., audit-installation-extension) la page ouverte à la désinstallation est NOTÉE.
        setUninstallURL: (u, cb) => { (j.desinstallation = j.desinstallation || []).push(String(u)); if (typeof cb === 'function') cb(); }, onMessage: { addListener(fn) { ecouteur = fn; } },
        getManifest: () => (manifeste ? copie(manifeste) : { version: '5.162.0' }), lastError: null, id: 'x', getURL: (p) => 'chrome-extension://x/' + p },
      alarms: { create() {}, onAlarm: { addListener() {} } },
      cookies: { get: dual(null), getAll: dual([]), onChanged: { addListener() {} } },
      downloads: { onCreated: { addListener() {} } },
      action: { setBadgeText() {}, setBadgeBackgroundColor() {}, setTitle() {}, onClicked: { addListener() {} }, setPopup() {} },
      tabs: { onUpdated: { addListener(fn) { ecoutesOnglets.push(fn); } }, onActivated: { addListener() {} }, onRemoved: { addListener(fn) { (j.surFerme = j.surFerme || []).push(fn); } }, query: async () => onglets,
        get: async (id) => { const t = onglets.find((o) => o && o.id === id); if (!t) throw new Error('No tab with id: ' + id); return copie(t); },
        sendMessage: (id, m, cb) => { if (m && m.__vmrEvt) j.evts.push(m.evt); if (typeof cb === 'function') cb(); },
        // 5.410.3 : l'onglet qui travaille (republication par le formulaire) — créé, puis mené de page en page.
        create: async (o = {}) => { const t = { id: 100 + onglets.length, url: String(o.url || 'https://www.vinted.fr/'), status: 'complete', active: o.active !== false, windowId: 1 }; onglets.push(t); (j.ongletsCrees = j.ongletsCrees || []).push(copie(t)); (j.ongletsOptions = j.ongletsOptions || []).push(copie(o)); return copie(t); },
        update: async (id, o = {}) => { const t = onglets.find((x) => x && x.id === id); if (!t) throw new Error('No tab with id: ' + id); if (o.url) { t.url = String(o.url); (j.navigations = j.navigations || []).push({ id, url: t.url }); } if (o.active != null) t.active = !!o.active; return copie(t); } },
      storage: { local: {
        get(k, cb) { const cles = Array.isArray(k) ? k : (typeof k === 'string' ? [k] : Object.keys(k || {})); const out = {}; for (const c of cles) if (store[c] !== undefined) out[c] = copie(store[c]); if (typeof cb === 'function') { cb(out); return; } return Promise.resolve(out); },
        set(o, cb) { const ch = {}; for (const k of Object.keys(o || {})) ch[k] = { oldValue: copie(store[k]), newValue: copie(o[k]) }; Object.assign(store, copie(o)); setTimeout(() => signaler(ch), 0); if (typeof cb === 'function') { cb(); return; } return Promise.resolve(); },
        remove(k, cb) { for (const c of [].concat(k)) delete store[c]; if (typeof cb === 'function') { cb(); return; } return Promise.resolve(); },
      }, onChanged: { addListener(f) { ecoutesStockage.push(f); }, removeListener(f) { const i = ecoutesStockage.indexOf(f); if (i >= 0) ecoutesStockage.splice(i, 1); } } },
      webNavigation: { onCompleted: { addListener() {} } },
      scripting: { executeScript: async ({ target, func, args, files }) => {
        // Le document COURANT de l'onglet (aucune épingle d'origine, comme Chrome).
        const t = onglets.find((o) => o && target && o.id === target.tabId) || onglets[0];
        // 5.479 (`ongletsVrais`, audit-onglet-travail-tenu) : comme Chrome, un onglet fermé ou déchargé refuse l'injection.
        if (ongletsVrais && target && target.tabId != null) { const v = onglets.find((o) => o && o.id === target.tabId); if (!v) throw new Error('No tab with id: ' + target.tabId); if (v.discarded) throw new Error('Cannot access contents of the page. Extension manifest must request permission to access the respective host.'); }
        j.injections++;
        // 5.410.3 : un fichier injecté (vrm-formulaire.js) est NOTÉ ; l'audit sert lui-même la page (`globalThis.__vrmFormulaire`).
        // 5.414 (`toutinterface`) : sans page servie par l'audit, une FAUSSE PAGE vinted.fr minimale répond aux étapes
        //    (`__vrmFormulaire`) : c'est ELLE qui envoie ses requêtes à faux Vinted (origine « page », la forme que la vraie
        //    page envoie), comme le fait Vinted quand VRM clique. Le service worker n'en fabrique aucune. Les audits
        //    d'avant gardent ainsi leurs juges (ordre, corps, refus, plafonds) sur ce que la page envoie.
        //    `ctx.__vrmPage` (réglable par l'audit) : { vu:false } (le message/l'offre n'apparaît pas), { manque:'nom' }
        //    (un élément introuvable), { captcha:true }, { favoriConv: id } (conversation déjà là, aucune création).
        if (Array.isArray(files) && files.includes('vrm-formulaire.js') && (!ctx.__vrmFormulaire || ctx.__vrmFormulaire.__emule)) {
          const emule = fabriquerFaussePage({ ctx, j, tab: t });
          emule.__emule = true;
          ctx.__vrmFormulaire = emule;
        }
        if (Array.isArray(files)) { (j.fichiers = j.fichiers || []).push({ tabId: t && t.id, files: files.slice() }); return [{ result: undefined }]; }
        try { ctx.location = new URL((t && t.url) || 'https://www.vinted.fr/'); } catch (_) { ctx.location = undefined; }
        // 5.583 : PENDANT la fonction injectée, une requête à une adresse ENTIÈRE de Vinted (api.vinted.fr) part de la PAGE.
        ctx.__dansPage = (ctx.__dansPage || 0) + 1;
        try { return [{ result: await func(...(args || [])) }]; } finally { ctx.__dansPage--; }
      } },
      windows: { onRemoved: { addListener() {} } },
      contextMenus: { create() {}, onClicked: { addListener() {} }, removeAll: dual(undefined) },
    },
    // 5.583 : XMLHttpRequest de la PAGE (comme la page de Vinted et Vintex, `ty: xmlhttprequest`) : routé vers le faux Vinted,
    //   origine « page », en-têtes et cookies (`withCredentials`) notés comme pour `fetch`.
    XMLHttpRequest: class {
      constructor() { this.status = 0; this.responseText = ''; this._h = {}; this._rh = null; this.withCredentials = false; this.timeout = 0; }
      open(m, u) { this._m = String(m || 'GET').toUpperCase(); this._u = String(u || ''); }
      setRequestHeader(k, v) { this._h[k] = v; }
      getResponseHeader(k) { return this._rh ? this._rh.get(k) : null; }
      send(body) {
        const u = /^\//.test(this._u) ? 'https://www.vinted.fr' + this._u : this._u;
        if (!/^https:\/\/[^/]*vinted\.(fr|com|it|de)\//.test(u)) { setTimeout(() => this.onerror && this.onerror(), 0); return; }
        // Par `ctx.fetch` (un audit qui l'enveloppe pour noter les requêtes les voit aussi), dans la page : origine « page ».
        const op = { method: this._m, headers: Object.assign({}, this._h), body, credentials: this.withCredentials ? 'include' : 'same-origin', __transport: 'xhr' };
        ctx.__dansPage = (ctx.__dansPage || 0) + 1;
        let pr; try { pr = Promise.resolve(ctx.fetch(u, op)); } finally { ctx.__dansPage--; }
        pr.then(async (r) => { this.status = r.status; this._rh = r.headers; try { this.responseText = await r.text(); } catch (_) { this.responseText = ''; } this.onload && this.onload(); },
                () => { this.onerror && this.onerror(); });
      }
    },
    fetch: async (url, opts = {}) => {
      const u0 = String(url);
      // Une requête relative vient de la PAGE de l'onglet (fonction injectée).
      if (/^\//.test(u0)) {
        const o = ctx.location && ctx.location.origin;
        if (o && !/(^|\.)vinted\.(fr|com|it|de)$/.test(ctx.location.hostname)) {
          j.horsVinted.push({ url: o + u0, headers: copie(opts.headers || {}), credentials: opts.credentials });
          return rep(403, '<html>Access denied</html>', 'text/html');
        }
        return appelVinted('https://www.vinted.fr' + u0, opts, 'page');
      }
      if (/^https:\/\/[^/]*vinted\.(fr|com|it|de)\//.test(u0)) return appelVinted(u0, opts, ctx.__dansPage > 0 ? 'page' : 'fond');
      // 28 oct. : le CDN des photos Vinted (recréation d'une annonce), servi par l'audit.
      if (/^https:\/\/images\d*\.vinted\.net\//.test(u0)) { j.cdn = (j.cdn || 0) + 1; const c = cdn ? cdn(u0) : null; return c ? rep(c.status || 200, c.body || 'JPEGDATA', 'image/jpeg') : rep(404, ''); }
      if (/^https:\/\/vrm\.center\/api\//.test(u0)) return appelVrm(u0, opts);
      if (HOTES_TRANSP.test(u0)) return appelTransporteur(u0, opts);
      if (!/\/rest\/v1\//.test(u0)) { j.ailleurs.push({ url: u0, methode: String(opts.method || 'GET').toUpperCase() }); return rep(404, {}); }
      const prefer = String((opts.headers && (opts.headers.Prefer || opts.headers.prefer)) || '');
      if ((opts.method || 'GET') === 'POST') {
        let rows = []; try { rows = JSON.parse(opts.body || '[]'); } catch (_) {}
        if (rows.some((r) => r && ecritureKO(String(r.id)))) return rep(503, '{}');
        // 5.356 : `resolution=ignore-duplicates,return=representation` (création
        // d'une ligne par comparer-et-échanger) — une ligne déjà là n'est PAS
        // touchée et la réponse est vide, comme PostgREST.
        if (/ignore-duplicates/.test(prefer)) {
          const pris = rows.filter((r) => r && r.id != null && lignes[r.id] === undefined);
          j.posts.push(pris.map((r) => r.id));
          for (const r of pris) lignes[r.id] = copie(r.data);
          return /return=representation/.test(prefer) ? rep(201, pris.map((r) => ({ id: r.id }))) : rep(201, '');
        }
        j.posts.push(rows.map((r) => r.id));
        for (const r of rows) if (r && r.id != null) lignes[r.id] = copie(r.data);
        return rep(201, '');
      }
      // 5.356 : PATCH conditionnel (`id=eq.X&data->>rev=eq.N`), comme PostgREST :
      // seules les lignes qui passent le filtre sont réécrites, la réponse les nomme.
      if ((opts.method || 'GET') === 'PATCH') {
        const u = decodeURIComponent(metaVersData(u0));
        const eq = /[?&]id=eq\.([^&]+)/.exec(u);
        if (eq && ecritureKO(String(eq[1]))) return rep(503, '{}');
        if (!eq || lignes[eq[1]] === undefined || !filtreOk({ id: eq[1], data: lignes[eq[1]] }, u)) return /return=representation/.test(prefer) ? rep(200, []) : rep(204, '');
        let corps = {}; try { corps = JSON.parse(opts.body || '{}'); } catch (_) {}
        if (corps && corps.data !== undefined) lignes[eq[1]] = copie(corps.data);
        (j.patchs = j.patchs || []).push(eq[1]);
        return /return=representation/.test(prefer) ? rep(200, [{ id: eq[1] }]) : rep(204, '');
      }
      if ((opts.method || 'GET') !== 'GET') return rep(204, '');
      const u = decodeURIComponent(metaVersData(u0));
      if (/app_data\?select=owner&limit=1/.test(u)) return rep(400, { message: 'column app_data.owner does not exist' });
      if (lectureKO(nomLisible(u))) return rep(522, '<html>522</html>', 'text/html');
      const sel = (/[?&]select=([^&]+)/.exec(u) || [])[1] || '';
      // PostgREST lit un segment NUMÉRIQUE nu comme un index de tableau (int) : au-delà
      // de 2 147 483 647 il répond 400 (mesuré le 28 oct. sur `data->10312441750`).
      if (/->\d+/.test(sel) && (sel.match(/->(\d+)/g) || []).some((x) => Number(x.slice(2)) > 2147483647)) return rep(400, { code: '22003', message: 'value out of range for type integer' });
      { const e400 = erreurProjection(sel); if (e400) return rep(e400.status, e400.body); }
      const eq = /[?&]id=eq\.([^&]+)/.exec(u), like = /[?&]id=like\.([^&]+)/.exec(u), dans = /[?&]id=in\.\(([^)]*)\)/.exec(u);
      const sortie = [];
      if (eq) { if (lignes[eq[1]] !== undefined) sortie.push({ id: eq[1], data: lignes[eq[1]] }); }
      else if (dans) { for (const k of dans[1].split(',')) if (lignes[k] !== undefined) sortie.push({ id: k, data: lignes[k] }); }
      else if (like) {
        const re = require(require('path').join(__dirname, '_like.cjs')).likeRegex(like[1]);   // comme Postgres : « _ » = un caractère quelconque
        for (const k of Object.keys(lignes)) if (re.test(k)) sortie.push({ id: k, data: lignes[k] });
      }
      // Pagination par `Range` (sbGetTout) : on sert tout d'un coup, c'est un banc.
      if (opts.headers && opts.headers.Range && !/^0-/.test(opts.headers.Range)) return rep(200, []);
      // 28 oct. : `retardLecture(u)` → ms : la réponse est l'état de la base AU MOMENT
      // de la lecture, rendue plus tard (une lecture lente pendant qu'un autre écrit).
      const res = rep(200, sortie.filter((r) => filtreOk(r, u)).map((r) => projette(r, sel)));
      const ms = retardLecture(nomLisible(u));
      return ms > 0 ? new Promise((ok) => setTimeout(() => ok(res), ms)) : res;
    },
  };
  // 5.793 (`lbcvcoptionnel`) : `scriptsDynamiques: true` donne `chrome.scripting.registerContentScripts` /
  //  `getRegisteredContentScripts` / `unregisterContentScripts`, À ÉTAT (`j.scriptsDyn` : id → définition ; `j.scriptsDynJournal` :
  //  chaque appel). `manifeste` : ce que `chrome.runtime.getManifest()` rend (défaut : la version seule, comme avant).
  if (scriptsDynamiques) {
    j.scriptsDyn = {}; j.scriptsDynJournal = [];
    const S = ctx.chrome.scripting;
    S.registerContentScripts = async (l) => { const ids = (l || []).map((x) => x.id); j.scriptsDynJournal.push(['register', ids]); for (const x of l || []) { if (!x.id || j.scriptsDyn[x.id] || /^_/.test(x.id)) throw new Error('Duplicate script ID ' + x.id); } for (const x of l || []) j.scriptsDyn[x.id] = Object.assign({ runAt: 'document_idle', allFrames: false, world: 'ISOLATED', persistAcrossSessions: true }, copie(x)); };
    S.getRegisteredContentScripts = async (f) => { const ids = f && Array.isArray(f.ids) ? f.ids : null; return Object.values(j.scriptsDyn).filter((x) => !ids || ids.includes(x.id)).map(copie); };
    S.unregisterContentScripts = async (f) => { const ids = f && Array.isArray(f.ids) ? f.ids : Object.keys(j.scriptsDyn); j.scriptsDynJournal.push(['unregister', ids.slice()]); for (const id of ids) { if (!j.scriptsDyn[id]) throw new Error('Nonexistent script ID ' + id); delete j.scriptsDyn[id]; } };
  }
  // L'API `permissions` (5.290) : seulement si l'audit la décrit — sinon elle
  // manque, comme avant (le fond se tait : « pas su »).
  if (permis !== undefined) {
    const permisDe = (o) => (typeof permis === 'function' ? permis(o) : permis);
    const accordes = new Set();
    ctx.chrome.permissions = {
      contains(q, cb) {
        const origins = (q && q.origins) || [];
        j.permisContains.push(origins.slice());
        const vals = origins.map((o) => (accordes.has(o) ? true : permisDe(o)));
        if (vals.some((v) => v === 'muet')) return typeof cb === 'function' ? undefined : new Promise(() => {});
        const v = vals.every((x) => x === true);
        if (typeof cb === 'function') { Promise.resolve().then(() => cb(v)); return; }
        return Promise.resolve(v);
      },
      request(q, cb) {
        const origins = (q && q.origins) || [];
        j.permisRequetes.push(origins.slice());
        const ok = permisAccorde === undefined ? false : !!(typeof permisAccorde === 'function' ? permisAccorde(origins) : permisAccorde);
        if (ok) for (const o of origins) accordes.add(o);
        if (ok) setTimeout(() => { for (const f of j.permisAjout) { try { f({ origins }); } catch (_) {} } }, 0);
        if (typeof cb === 'function') { Promise.resolve().then(() => cb(ok)); return; }
        return Promise.resolve(ok);
      },
      onAdded: { addListener(f) { j.permisAjout.push(f); } },
      onRemoved: { addListener(f) { (j.permisRetrait = j.permisRetrait || []).push(f); } },
    };
  }
  ctx.self = ctx; ctx.globalThis = ctx; ctx.window = undefined;
  if (messagerieNouvelle) ctx.__vrmMessagerieDefaut = 'nouvelle';
  // 5.361 : `self.addEventListener` du service worker (ex. `unhandledrejection`), noté dans `j.globales`.
  j.globales = {};
  ctx.addEventListener = (type, fn) => { (j.globales[type] = j.globales[type] || []).push(fn); };
  if (globales) Object.assign(ctx, globales);
  // 29 déc. : `chrome.management.getSelf` (le type d'installation : 'normal' = Chrome Web Store, 'development' = dossier chargé à la main).
  if (installType !== undefined) { ctx.chrome.management = { getSelf: (cb) => { const x = { installType }; if (typeof cb === 'function') { cb(x); return undefined; } return Promise.resolve(x); } }; ctx.chrome.runtime.id = 'abcdefghijklmnopabcdefghijklmnop'; }
  // `retirer` (20 octobre) : imite un navigateur à qui il MANQUE des API
  // (Orion iPhone, Safari, Firefox pour Android) — chaque chemin pointé
  // (`alarms`, `windows.update`, `runtime.onMessageExternal`…) est SUPPRIMÉ
  // avant que le fond ne démarre, exactement comme s'il n'existait pas.
  for (const chemin of retirer || []) {
    const parts = String(chemin).split('.'); let o = ctx.chrome;
    for (const k of parts.slice(0, -1)) o = o && o[k];
    if (o) delete o[parts[parts.length - 1]];
  }
  // (31 déc., données) Les écouteurs de l'app (`onMessageExternal`) sont gardés : `j.externe(msg)` joue un message de vrm.center.
  if (!ctx.chrome.runtime.onMessageExternal && !(retirer || []).includes('runtime.onMessageExternal')) { const ext = []; ctx.chrome.runtime.onMessageExternal = { addListener(fn) { ext.push(fn); } };
    j.externe = (msg, sender) => new Promise((res) => { if (!ext.length) { res(undefined); return; } const r = ext[0](msg, sender || { origin: 'https://vrm.center', url: 'https://vrm.center/' }, res); if (r !== true) setTimeout(() => res(undefined), 5); }); }
  // 5.565 (revue des notifications) : `notifications: true` donne au fond les notifications de Chrome, COMPTÉES dans
  //  `j.notifs` ({ id, titre, message }) ; `j.clicNotif(id)` joue SON toucher (les écouteurs `onClicked` du fond).
  //  `langue: 'de'` : la langue du navigateur (`chrome.i18n.getUILanguage`). Absents : rien ne change pour les autres audits.
  if (notifications) {
    j.notifs = []; j.notifsEffacees = []; const clics = [];
    ctx.chrome.notifications = { create(id, o, cb) { j.notifs.push({ id: String(id), titre: String((o && o.title) || ''), message: String((o && o.message) || '') }); if (typeof cb === 'function') cb(id); },
      clear(id, cb) { j.notifsEffacees.push(String(id)); if (typeof cb === 'function') cb(true); }, onClicked: { addListener(fn) { clics.push(fn); } } };
    j.clicNotif = (id) => { for (const f of clics.slice()) f(id); return clics.length; };
  }
  if (langue) ctx.chrome.i18n = { getUILanguage: () => String(langue), getMessage: () => '' };
  // `firefox` (5.188) : imite Firefox — `browser.*` rend des promesses,
  // `chrome.*` n'accepte QUE des rappels (sans rappel il ne rend rien : le pire
  // cas). `firefox.compat` = le source de compat-firefox.js, exécuté AVANT le
  // fond, comme dans le paquet (`background.scripts`). Sans lui, le fond tourne
  // sur ce `chrome` à rappels seuls : c'est la preuve que la compat compte.
  if (firefox) {
    const promesses = ctx.chrome;
    const ECOUTE = /^(addListener|removeListener|hasListener)$/;
    const rappelsSeuls = (o) => new Proxy(o, { get(c, k) {
      const v = c[k];
      if (typeof v === 'function') return function (...a) {
        if (ECOUTE.test(String(k)) || typeof a[a.length - 1] === 'function') return v.apply(c, a);
        const r = v.apply(c, a); if (r && typeof r.then === 'function') { r.catch(() => {}); return undefined; } return r;
      };
      return v && typeof v === 'object' ? rappelsSeuls(v) : v;
    } });
    ctx.browser = promesses;
    ctx.chrome = rappelsSeuls(promesses);
  }
  // 5.479 (`ongletsVrais`) : les gestes de Chrome sur un onglet — déchargé, rechargé, fermé, renuméroté — et leurs évènements.
  if (ongletsVrais) {
    const T = ctx.chrome.tabs;
    let prochainId = 100; const cre0 = T.create; T.create = async (o = {}) => { const t0 = await cre0(o); const t = onglets.find((x) => x && x.id === t0.id && x.url === t0.url && !x.__n); prochainId = Math.max(prochainId + 1, 101); if (t) { t.__n = 1; t.id = prochainId; } const c = copie(t || t0); delete c.__n; return c; };   // un n° jamais redonné (comme Chrome)
    j.surRemplace = j.surRemplace || [];
    T.onReplaced = { addListener(fn) { j.surRemplace.push(fn); } };
    T.reload = async (id) => { const t = onglets.find((x) => x && x.id === id); if (!t) throw new Error('No tab with id: ' + id); t.discarded = false; t.status = 'complete'; (j.recharges = j.recharges || []).push(id); return undefined; };
    T.discard = async (id) => { const t = onglets.find((x) => x && x.id === id); if (!t) throw new Error('No tab with id: ' + id); t.discarded = true; t.status = 'unloaded'; return copie(t); };
    T.remove = async (id) => { const i = onglets.findIndex((x) => x && x.id === id); if (i < 0) throw new Error('No tab with id: ' + id); onglets.splice(i, 1); (j.fermes = j.fermes || []).push(id); for (const f of (j.surFerme || []).slice()) { try { f(id, { windowId: 1, isWindowClosing: false }); } catch (_) {} } };
    const upd0 = T.update; T.update = async (id, o = {}) => { const r = await upd0(id, o); const t = onglets.find((x) => x && x.id === id); if (t && o.autoDiscardable != null) { t.autoDiscardable = !!o.autoDiscardable; (j.tenus = j.tenus || []).push([id, !!o.autoDiscardable]); } if (t && o.url) { t.discarded = false; t.status = 'complete'; } return t ? copie(t) : r; };
    // Chrome remplace l'onglet (nouveau n°) : le même document, un autre n°.
    j.renumeroter = (ancien, nouveau) => { const t = onglets.find((x) => x && x.id === ancien); if (!t) return false; t.id = nouveau; for (const f of j.surRemplace.slice()) { try { f(nouveau, ancien); } catch (_) {} } return true; };
    // Julien ferme l'onglet (onRemoved, rien d'autre).
    j.fermerParLui = (id) => T.remove(id);
  }
  vm.createContext(ctx);
  if (firefox && firefox.compat) vm.runInContext(firefox.compat, ctx, { filename: 'compat-firefox.js' });
  vm.runInContext(SRC, ctx, { filename: 'background.js' });
  // Les portes du monde extérieur, remplacées pour COMPTER.
  // 5.361 : `vraisComptes` garde le VRAI `getStoredAccounts` (lecture de `vinted_accounts`
  // par la fausse base) — pour juger sa réponse « pas su » (null) ; sinon remplacé comme avant.
  if (!vraisComptes) ctx.getStoredAccounts = async () => (comptes || [{ vinted_user_id: connecte || '111', login: 'compte_banc', domain: 'www.vinted.fr', access_token: 'jeton' }]).map(a=>({...a,owner:store.vrmSession?.user_id}));
  ctx.activeAccountId = async () => connecte;
  ctx.activeUidForDomain = async () => connecte;
  ctx.noterDiag = async (k) => { j.diags.push(k); };
  ctx.echantillonRate = async () => {};
  ctx.majTampon = (fn) => { try { fn(j.tampon); } catch (_) {} return Promise.resolve(); };
  ctx.logActivity = async (t) => { j.journal.push(String(t)); };
  const envoyer = (msg, sender) => new Promise((res) => {
    if (!ecouteur) { res(undefined); return; }
    const r = ecouteur(msg, sender || { origin: 'https://vrm.center', url: 'https://vrm.center/' }, res);
    if (r !== true) setTimeout(() => res(undefined), 5);
  });
  const ongletMaj = (tabId, info, tab) => { for (const f of ecoutesOnglets.slice()) { try { f(tabId, info, tab); } catch (_) {} } };
  return { ctx, j, store, lignes, envoyer, signaler, ongletMaj };
}
module.exports = { faireFond, cheminSource, projette };
