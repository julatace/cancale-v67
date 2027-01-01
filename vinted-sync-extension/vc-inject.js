// vc-inject.js — tourne dans le MAIN world de vestiairecollective.com.
// ── VESTIAIRE COLLECTIVE : APPRENDRE À LIRE LE SITE, SANS RIEN LIRE DE SES DONNÉES ──
// Julien, 4 octobre : « commence à faire Vestiaire Collective bien ». Mesuré :
// AUCUNE donnée Vestiaire en base, et le site est inaccessible d'ici (403) — on
// ne connaît ni ses adresses d'API ni la forme de ses pages. Écrire un analyseur
// de ventes aujourd'hui serait deviner (§4.10, §6.3).
// ⇒ On fait MESURER le site par son navigateur, comme pour Leboncoin : on
//   enveloppe fetch/XHR pour regarder les réponses que la page charge DÉJÀ
//   (aucune requête de plus, aucun clic, aucun délai « humain » — §3), et on
//   relève uniquement :
//     · les CHEMINS d'API vus (méthode + chemin normalisé + code de réponse) ;
//     · la STRUCTURE des réponses JSON (chemins de clés + type de feuille) ;
//     · les familles de PAGES visitées ;
//     · les HÔTES tiers (le nom seul, jamais le chemin) — pour savoir si l'API
//       vit ailleurs.
//   ⚠️ JAMAIS UNE VALEUR : ni un nom, ni un prix, ni une adresse, ni un message.
//   Les identifiants dans les chemins et les clés deviennent `{id}` / `{uuid}`.
// Rien n'est encore « capté » : le jour où la structure dit où vivent une vente,
// son montant net et sa date, on écrira l'analyseur — pas avant.
(function () {
  'use strict';
  // 20 octobre (Orion iPhone, tout navigateur qui ignorerait `world: "MAIN"`
  // dans le manifeste) : ce fichier tournerait alors dans le monde ISOLÉ — où
  // envelopper fetch/XHR ne voit RIEN de la page, en silence. Le signe est
  // sûr : seul un script de contenu isolé voit `chrome.runtime.id`, et il n'a
  // pas de `document.currentScript`. Dans ce cas on se pose dans la page par
  // une balise <script> (ressource web-accessible), comme inject.js sur Vinted.
  // Sur Chrome et Firefox (monde MAIN honoré) rien ne change.
  try {
    const rt = (typeof chrome !== 'undefined' && chrome && chrome.runtime) || null;
    if (!document.currentScript && rt && rt.id && typeof rt.getURL === 'function') {
      const s = document.createElement('script');
      s.src = rt.getURL('vc-inject.js');
      s.onload = function () { this.remove(); };
      (document.head || document.documentElement).appendChild(s);
      return;
    }
  } catch (_) {}
  if (window.__vrmVcInjected) return; window.__vrmVcInjected = true;
  const TAG = 'CANCALE_VC';
  // ⚠️⚠️ 17 déc. (audit extension, constat 3) — UN CANAL PRIVÉ AVEC vc.js, COMME VINTED ET LEBONCOIN.
  //    Avant : les ORDRES du fond (texte du message, offre, jeton) et les RÉSULTATS (« envoyé », annonces, identité
  //    `moi`) passaient par `window.postMessage` : un script de vestiairecollective.com lisait le jeton puis postait
  //    `{etape:'fini', message:true}` — VRM notait « envoyé » sans que rien ne soit parti. Désormais, dès le chargement
  //    (document_start, monde MAIN, AVANT tout script de la page), un `MessageChannel` ; son second port est remis UNE
  //    fois à vc.js, qui ne croit que lui. Références natives figées (comme inject.js) : `canal.postMessage(…)` et
  //    `e.data` ne sont jamais relus sur le prototype. « Envoyé » reste ce que la page a RELU (inchangé) : le canal
  //    empêche seulement qu'un tiers le dise à sa place.
  const RA = Reflect.apply;
  let PM = null, LIRE_DATA = null;
  try { PM = MessagePort.prototype.postMessage; } catch (_) { PM = null; }
  try { const ds = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data'); LIRE_DATA = ds && typeof ds.get === 'function' ? ds.get : null; } catch (_) { LIRE_DATA = null; }
  const lireEvenement = (e) => (LIRE_DATA ? RA(LIRE_DATA, e, []) : (e && e.data));
  let canalVc = null;
  const ecoutesOrdresVc = [];
  // 29 déc. (revue ext-panneau, comme Leboncoin le 24 déc.) — L'ACCUSÉ ET LA SECONDE OFFRE. Le monde MAIN peut passer AVANT
  //    le relais isolé (vc.js), même à document_start : le port remis alors était perdu, `canalVc` du relais restait vide
  //    sans limite, et le premier script de la page qui postait un port devenait le canal. Désormais vc.js dit « prêt » sur
  //    la fenêtre et accuse réception (`canal-ok`) sur le port ; si notre offre est déjà passée sans accusé quand « prêt »
  //    arrive, on en remet UNE aussitôt (dans la même distribution que « prêt » : avant tout script de la page, nos écoutes
  //    étant posées au chargement). Tant qu'aucun port n'a d'accusé, ce qui part va aux ports offerts, gardé (borné) pour la
  //    seconde offre ; l'accusé désigne LE port.
  let portsVc = [], canalOk = false, offreVue = false, renvoye = false;
  const avantOk = []; let octetsAvantOk = 0;
  const offrirCanal = () => {
    const mc = new MessageChannel(), p = mc.port1;
    if (typeof PM !== 'function') PM = Object.getPrototypeOf(p).postMessage;   // (bancs sans `MessagePort` global : figé ici, au chargement)
    // Chaque écoute d'ordre reçoit `{ source: window, data }` (la forme d'avant) : seul ce port en apporte.
    p.onmessage = (e) => { let d = null; try { d = lireEvenement(e); } catch (_) { return; } if (!d || typeof d !== 'object') return;
      if (d.__tag === 'CANCALE_VC_RELAY' && d.kind === 'canal-ok') { if (!canalOk) { canalOk = true; canalVc = p; portsVc = [p]; avantOk.length = 0; octetsAvantOk = 0; } return; }
      if (d.__tag !== 'CANCALE_VC_ORDRE' || (canalOk && p !== canalVc)) return; const ev = { source: window, data: d }; for (let i = 0; i < ecoutesOrdresVc.length; i++) { try { const r = ecoutesOrdresVc[i](ev); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (_) {} } };
    portsVc[portsVc.length] = p; canalVc = p;
    window.postMessage({ __tag: 'CANCALE_VC_CANAL' }, location.origin, [mc.port2]);
  };
  try { offrirCanal(); } catch (_) { canalVc = null; }
  try {
    window.addEventListener('message', (event) => {
      if (canalOk || renvoye || event.source !== window) return;
      let d = null; try { d = lireEvenement(event); } catch (_) { return; }
      if (!d || typeof d !== 'object') return;
      if (d.__tag === 'CANCALE_VC_CANAL') { offreVue = true; return; }   // notre offre est passée (ou une autre avant elle)
      if (d.__tag !== 'CANCALE_VC_RELAY' || d.kind !== 'pret' || !offreVue) return;   // offre pas encore passée : elle arrive APRÈS « prêt »
      renvoye = true;
      const garde = avantOk.splice(0); octetsAvantOk = 0;
      try { offrirCanal(); } catch (_) { return; }
      for (let i = 0; i < garde.length; i++) { try { RA(PM, canalVc, [garde[i]]); } catch (_) {} }
    });
  } catch (_) {}
  const surOrdreVc = (fn) => { ecoutesOrdresVc[ecoutesOrdresVc.length] = fn; };
  const post = (payload) => {
    if (!canalVc) return;
    const m = Object.assign({ __tag: TAG }, payload);
    if (!canalOk) {
      if (!renvoye) { let t = 0; try { t = JSON.stringify(m).length; } catch (_) { t = 0; } if (t && t <= 1500000) { avantOk[avantOk.length] = m; octetsAvantOk += t; while (avantOk.length > 64 || octetsAvantOk > 4000000) { const x = avantOk.shift(); try { octetsAvantOk -= JSON.stringify(x).length; } catch (_) {} } } }
      for (let i = 0; i < portsVc.length; i++) { try { RA(PM, portsVc[i], [m]); } catch (_) {} }
      return;
    }
    try { RA(PM, canalVc, [m]); } catch (_) {}
  };
  const NOISE = /(datadome|captcha|track|metric|telemetr|analytic|consent|pixel|gtm|beacon|sentry|hotjar|optimizely|segment\.io)/i;
  const DE_VC = (url) => { try { return /(^|\.)vestiairecollective\.com$/i.test(new URL(url, location.origin).hostname); } catch (_) { return false; } };
  const hoteDe = (url) => { try { return new URL(url, location.origin).hostname; } catch (_) { return ''; } };

  // Un identifiant ne part jamais : UUID, longues suites hexadécimales, nombres
  // de 3 chiffres ou plus, et tout segment qui n'a pas la forme d'un mot.
  const sansId = (x) => String(x)
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '{uuid}')
    .replace(/[0-9a-f]{16,}/gi, '{id}')
    .replace(/\d{3,}/g, '{id}');
  const normChemin = (p) => String(p || '').split('/').map((s) => {
    if (!s) return s;
    if (/^\{(id|uuid)\}$/.test(s)) return s;
    if (/^[a-z][a-z0-9_-]{0,30}$/i.test(s) && !/\d{3,}/.test(s)) return s;
    if (/\.(s?html?|json)$/i.test(s)) return '{page}.' + s.split('.').pop();
    return '{x}';
  }).join('/').slice(0, 160);
  const cleSure = (k) => (/@|\d{3,}|[0-9a-f]{16,}/i.test(k) || k.length > 40) ? '{k}' : k;
  // 5.299 (1er nov.) — UN TEXTE COUPÉ NE COUPE JAMAIS UN ÉMOJI EN DEUX. `slice`
  // compte en unités UTF-16 : couper à 160 au milieu d'un émoji laisse une
  // moitié (« surrogate » seul) ; `JSON.stringify` l'écrit `\ud83d`, et la base
  // (jsonb de Postgres) REFUSE toute la ligne — un aperçu de message avec un
  // émoji à la mauvaise place empêchait d'enregistrer TOUTES les conversations.
  // On retire les moitiés orphelines et on coupe avant un émoji entamé.
  const bienForme = (x) => String(x == null ? '' : x).replace(/[\ud800-\udbff](?![\udc00-\udfff])|(^|[^\ud800-\udbff])[\udc00-\udfff]/g, '$1');
  const coupe = (x, n) => { let t = bienForme(x); if (t.length <= n) return t; t = t.slice(0, n); return /[\ud800-\udbff]$/.test(t) ? t.slice(0, -1) : t; };

  function cheminsDeCles(v, prefixe, out, prof) {
    if (!out) out = []; if (out.length > 300 || (prof || 0) > 6) return out;
    if (Array.isArray(v)) { if (v.length) cheminsDeCles(v[0], (prefixe || '') + '[]', out, (prof || 0) + 1); return out; }
    if (v && typeof v === 'object') {
      for (const k of Object.keys(v).slice(0, 80)) cheminsDeCles(v[k], (prefixe ? prefixe + '.' : '') + cleSure(k), out, (prof || 0) + 1);
      return out;
    }
    // La FEUILLE : son chemin et son TYPE, jamais sa valeur.
    if (prefixe) out.push(prefixe + ':' + (v === null ? 'null' : typeof v));
    return out;
  }

  const typeCourt = (ctype) => { const c = String(ctype || '').toLowerCase(); return /pdf/.test(c) ? 'pdf' : /json/.test(c) ? 'json' : /html/.test(c) ? 'html' : /image/.test(c) ? 'img' : ''; };
  const chemins = new Set(), hotes = {}, pages = new Set(), schemas = {};
  let sale = false;
  const noteVu = (url, methode, statut, ctype) => {
    try {
      if (NOISE.test(url)) return;
      if (!DE_VC(url)) { const h = hoteDe(url); if (h && Object.keys(hotes).length < 40) { hotes[h] = (hotes[h] || 0) + 1; sale = true; } return; }
      let chemin = ''; try { chemin = new URL(url, location.origin).pathname; } catch (_) { chemin = String(url).split('?')[0]; }
      const rec = ((methode ? String(methode).toUpperCase() + ' ' : '') + hoteDe(url) + normChemin(sansId(chemin)) + (statut ? ' → ' + statut : '') + (typeCourt(ctype) ? ' [' + typeCourt(ctype) + ']' : '')).slice(0, 200);
      if (!chemins.has(rec) && chemins.size < 300) { chemins.add(rec); sale = true; }
    } catch (_) {}
  };
  const noteSchema = (url, texte) => {
    try {
      if (!DE_VC(url) || NOISE.test(url) || !texte || texte.length > 1500000) return;
      let ep = ''; try { const u = new URL(url, location.origin); ep = u.hostname + normChemin(sansId(u.pathname)); } catch (_) { return; }
      if (schemas[ep] || Object.keys(schemas).length >= 60) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      const cles = cheminsDeCles(obj).map(sansId).slice(0, 200);
      if (cles.length) { schemas[ep] = cles; sale = true; }
    } catch (_) {}
  };
  const notePage = () => { try { const f = normChemin(sansId(location.pathname)); if (!pages.has(f) && pages.size < 60) { pages.add(f); sale = true; } } catch (_) {} };
  notePage();
  try {
    const ps = history.pushState, rs = history.replaceState;
    history.pushState = function () { const r = ps.apply(this, arguments); notePage(); return r; };
    history.replaceState = function () { const r = rs.apply(this, arguments); notePage(); return r; };
    window.addEventListener('popstate', notePage);
  } catch (_) {}
  // Envoi groupé, au plus toutes les 5 s, et seulement s'il y a du neuf.
  setInterval(() => {
    if (!sale) return; sale = false;
    post({ kind: 'vcrecon', chemins: [...chemins], hotes: Object.assign({}, hotes), pages: [...pages], schemas: Object.assign({}, schemas),
      nextData: !!document.getElementById('__NEXT_DATA__'), nextFlux: !!(window.self && window.self.__next_f) });
  }, 5000);


  // ══════════════════════════════════════════════════════════════════════════
  // TES ANNONCES ET LEUR BOOST (27 octobre, 5.236)
  // ══════════════════════════════════════════════════════════════════════════
  // Julien : « l'extension doit sur Vestiaire, comme pour Vinted et Leboncoin,
  // capter si des annonces ont été boostées — ce n'est pas au vendeur de le
  // faire ». La seule liste de SES annonces vue chez lui est
  // `users/me/product-listings` (mesuré le 26 oct., vide ce jour-là : la FORME
  // d'une annonce n'a jamais été vue). Donc, sur cette réponse seulement :
  //   · l'identifiant de chaque annonce (le sien, pas une donnée personnelle) ;
  //   · son BOOST, lu sur une clé dont le NOM le dit (boost, promoted, featured,
  //     sponsored, spotlight, highlight, bump…) : `true`/`false`, un nombre > 0,
  //     une date encore à venir, ou un objet `{active|enabled|isActive}`. Aucune
  //     clé de ce nom ⇒ `null` (« pas su »), jamais « non boostée » ;
  //   · la référence `VRM-{n°}` si un texte de l'annonce la porte — SEULEMENT la
  //     référence, jamais le texte (c'est elle qui relie à la paire, §5).
  // Et le NOM des clés lues (jamais leur valeur), pour viser juste ensuite.
  const BOOST_CLE = /boost|promot|featur|sponsor|spotlight|highlight|bump|mise.?en.?avant|visibility.?(?:option|boost)/i;
  const RE_REF = /VRM-([A-Z]{0,3}\d{1,6})\b/i;
  function lireBoost(v) {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'number') return v > 0;
    if (typeof v === 'string') {
      if (/^(true|active|on|yes|enabled|boosted)$/i.test(v)) return true;
      if (/^(false|inactive|off|no|disabled|none|)$/i.test(v)) return false;
      const t = Date.parse(v); if (isFinite(t)) return t > Date.now();
      return null;
    }
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      for (const k of ['active', 'isActive', 'enabled', 'isEnabled', 'status']) if (k in v) { const r = lireBoost(v[k]); if (r !== null) return r; }
      for (const k of ['endDate', 'endsAt', 'end_date', 'expiresAt', 'expirationDate', 'until']) if (v[k]) { const t = Date.parse(v[k]); if (isFinite(t)) return t > Date.now(); }
    }
    return null;
  }
  function boostDe(o) {
    let res = null; const cles = [];
    const visite = (x, prof) => {
      if (!x || typeof x !== 'object' || prof > 2) return;
      for (const k of Object.keys(x).slice(0, 80)) {
        if (BOOST_CLE.test(k)) { cles.push(cleSure(k)); const b = lireBoost(x[k]); if (b === true) res = true; else if (b === false && res === null) res = false; }
        else if (x[k] && typeof x[k] === 'object' && !Array.isArray(x[k])) visite(x[k], prof + 1);
      }
    };
    visite(o, 0);
    return { boost: res, cles: [...new Set(cles)].slice(0, 6) };
  }
  function refDe(o) {
    let ref = '';
    const visite = (x, prof) => {
      if (ref || !x || prof > 2) return;
      if (typeof x === 'string') { const m = x.match(RE_REF); if (m) ref = m[1].toUpperCase(); return; }
      if (typeof x !== 'object') return;
      for (const k of Object.keys(x).slice(0, 80)) visite(x[k], prof + 1);
    };
    visite(o, 0);
    return ref;
  }
  // 5.314 (2 nov.) — LA FORME RÉELLE DE « MES ARTICLES » (mesurée chez Julien,
  // noms de clés seulement) : chaque élément est une ENVELOPPE
  // `{ type: 'published', published: { product: { id, headline, subHeadline,
  // price: { cents, currency }, sellerEarnings, picturePath, path }, listingDate,
  // negotiationsSummary } }`. Sans id au premier niveau, la liste entière tombait
  // en « forme inconnue » : aucune annonce Vestiaire n'était lue. On DÉPLIE
  // l'enveloppe (son contenu, plus `status` = le type) ; une annonce prend
  // l'identifiant de SON produit. Rien d'autre n'est deviné.
  const enveloppe = (e) => (e && typeof e === 'object' && !Array.isArray(e) && e.id == null && e.productId == null && e.product_id == null
    && typeof e.type === 'string' && /^[\w-]{1,40}$/.test(e.type) && e[e.type] && typeof e[e.type] === 'object' && !Array.isArray(e[e.type])) ? e[e.type] : null;
  // 5.316 — LA PHOTO D'UN ARTICLE : Vestiaire n'écrit que le NOM du fichier
  // (« 73026101-1_3.jpg », `picturePath` / `imageUrl`) ; ses pages l'affichent
  // depuis https://images.vestiairecollective.com/produit/{nom} (adresse relevée
  // dans ses propres réponses). Un nom d'une autre forme ⇒ pas de photo.
  const photoVc = (nom) => (typeof nom === 'string' && /^\d{5,12}-\d{1,3}_\d{1,3}\.(jpe?g|png|webp)$/i.test(nom) ? 'https://images.vestiairecollective.com/produit/' + nom : '');
  function deplier(e) {
    const env = enveloppe(e);
    if (!env) return e;
    const out = Object.assign({}, env, { status: e.type });
    const p = env.product && typeof env.product === 'object' && !Array.isArray(env.product) ? env.product : null;
    if (out.id == null && p && p.id != null) out.productId = p.id;
    if (p && photoVc(p.picturePath)) out.picture = photoVc(p.picturePath);
    // Le titre affiché : « headline » et « subHeadline » de Vestiaire, mis bout à
    // bout (affichage seul, jamais une identité — §5).
    if (p && out.name == null && (typeof p.headline === 'string' || typeof p.subHeadline === 'string')) out.name = [p.headline, p.subHeadline].filter((x) => typeof x === 'string' && x.trim()).join(' ');
    return out;
  }
  function tableauAnnonces(obj) {
    const cands = [];
    const visite = (x, prof) => {
      if (!x || typeof x !== 'object' || prof > 3) return;
      if (Array.isArray(x)) { const d = x.map(deplier); if (d.length && d.every((e) => e && typeof e === 'object' && (e.id != null || e.productId != null || e.product_id != null))) cands.push(d); return; }
      for (const k of Object.keys(x)) visite(x[k], prof + 1);
    };
    visite(obj, 0);
    return cands.sort((a, b) => b.length - a.length)[0] || null;
  }
  // 5.295 — LES FAVORIS d'une annonce : un NOMBRE, lu sur une clé dont le nom le
  // dit (likes, favorites, wishlist…) ; une LISTE de personnes n'en donne que la
  // longueur (jamais qui). Aucune clé ⇒ `null` (« pas su »), jamais 0.
  const CLE_FAVORIS = /^(likes|likesCount|likes_count|likeCount|like_count|nbLikes|nb_likes|numberOfLikes|favorites|favoritesCount|favorites_count|favouritesCount|favourites_count|favourites|wishlistCount|wishlist_count|wishCount|wishes|followers|followersCount)$/i;
  function favorisDe(o) {
    let n = null, cle = '';
    const visite = (x, prof) => {
      if (n != null || !x || typeof x !== 'object' || Array.isArray(x) || prof > 2) return;
      for (const k of Object.keys(x).slice(0, 80)) {
        const v = x[k];
        if (CLE_FAVORIS.test(k)) {
          if (typeof v === 'number' && isFinite(v) && v >= 0) { n = Math.floor(v); cle = k; return; }
          if (Array.isArray(v)) { n = v.length; cle = k + '[]'; return; }
          if (v && typeof v === 'object' && typeof v.count === 'number') { n = Math.floor(v.count); cle = k + '.count'; return; }
        } else if (v && typeof v === 'object' && !Array.isArray(v)) visite(v, prof + 1);
      }
    };
    visite(o, 0);
    return { n, cle };
  }
  const idDe = (e) => String(e.id != null ? e.id : (e.productId != null ? e.productId : e.product_id)).slice(0, 40);
  // 5.410 (20 nov., lot lbc-vc-interesses) — LA DATE DE MISE EN LIGNE d'un article : MESURÉE le 20 nov. dans
  // « Mes articles » (`users/me/product-listings?…&sort=listingDate:desc`), clé `listingDate` à côté du produit,
  // une date ISO avec fuseau (« 2026-10-30T14:53:37+00:00 »). Lue sous CE nom seulement : une date valide, ni
  // avant Vestiaire, ni dans le futur ; sinon '' (pas su — le fond datera alors à la 1re lecture, « au moins »).
  function dateMiseVc(e) {
    const v = e && typeof e === 'object' ? e.listingDate : null;
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) return '';
    const t = Date.parse(v);
    return Number.isFinite(t) && t > Date.UTC(2009, 0, 1) && t < Date.now() + 864e5 ? new Date(t).toISOString() : '';
  }
  // 5.410 — les NÉGOCIATIONS d'un article (mesurées : `negotiationsSummary.{totalNegotiationsCount,
  // ongoingNegotiationsCount, pendingSellerActionCount}`) : trois NOMBRES, jamais qui. Rien de lu ⇒ null.
  function negosVc(e) {
    const s = e && typeof e === 'object' ? e.negotiationsSummary : null;
    if (!s || typeof s !== 'object' || Array.isArray(s)) return null;
    const n = (x) => (Number.isInteger(x) && x >= 0 && x < 100000 ? x : null);
    const r = { total: n(s.totalNegotiationsCount), enCours: n(s.ongoingNegotiationsCount), aToi: n(s.pendingSellerActionCount) };
    return r.total == null && r.enCours == null && r.aToi == null ? null : r;
  }
  // 5.296 (1er nov.) — LA FICHE D'UNE ANNONCE : Julien veut ses annonces Vestiaire
  // « en fiches comme Vinted ». La forme d'une annonce de `product-listings`
  // n'a JAMAIS été vue pleine chez lui : on ne lit que des clés dont le NOM dit
  // ce qu'elles portent, et rien d'autre (« pas su » ⇒ vide, jamais deviné) :
  //   · le TITRE (name/title…) — affichage seul, JAMAIS une identité (§5) ;
  //   · UNE photo : une adresse https d'un hôte vestiairecollective.com, sous une
  //     clé picture/photo/image… ;
  //   · le PRIX avec le nom de sa clé (comme une vente) ;
  //   · l'ÉTAT de l'annonce (status/state…) — un mot court recopié tel quel.
  //   Jamais rien sous une clé de personne (`PAS_ACHETEUR`).
  // Et la FORME de la première annonce (noms de clés et types, jamais une valeur)
  // pour viser juste ensuite.
  const CLE_TITRE = /^(name|title|productName|product_name|displayName|display_name)$/i;
  const CLE_PHOTO = /^(picture|pictures|photo|photos|image|images|thumbnail|thumbnails|cover|coverPicture|cover_picture|mainPicture|main_picture|path|url|src|large|medium|small)$/i;
  const CLE_PRIX = /^(price|prices|sellingPrice|selling_price|listingPrice|listing_price|salePrice|sale_price|amount)$/i;
  const CLE_STATUT_ANNONCE = /^(status|state|productStatus|product_status|listingStatus|listing_status|publicationStatus|publication_status)$/i;
  // 5.299 (1er nov.) — LA FICHE SE LIT DU PLUS PROCHE AU PLUS PROFOND, et jamais
  // chez le vendeur ni la marque. Avant, la lecture descendait dans le premier
  // objet rencontré : une annonce `{ brand: { name: 'Nike' }, name: 'Dunk Low' }`
  // prenait « Nike » pour titre (la clé `brand` venait avant), et
  // `{ seller: { picture: … }, pictures: [...] }` prenait l'AVATAR du vendeur
  // pour photo de l'annonce. ⇒ niveau par niveau (la clé de l'annonce elle-même
  // gagne), et rien sous une clé de vendeur, de marque, de profil ou de logo.
  const PAS_FICHE = /seller|vendor|owner|shop|store|brand|designer|avatar|profile|logo|badge|flag|icon/i;
  function photoAnnonce(e) {
    let out = '';
    const essai = (x) => {
      if (out || typeof x !== 'string') return;
      try { const u = new URL(x, location.origin); if (u.protocol === 'https:' && !u.username && !u.password && /(^|\.)vestiairecollective\.com$/i.test(u.hostname) && /\.(jpe?g|png|webp|avif)(\?|$)|\/(images?|pictures?|photos?)\//i.test(u.pathname)) out = u.href.slice(0, 400); } catch (_) {}
    };
    // Niveau par niveau : [valeur, profondeur, sous une clé de photo ?] ; les
    // chaînes d'un niveau passent avant tout ce qui est plus profond.
    let niveau = [[e, 0, false]];
    while (niveau.length && !out) {
      const suivant = [];
      for (const [x, prof, sousPhoto] of niveau) {
        if (out || x == null || prof > 4) continue;
        if (typeof x === 'string') { if (sousPhoto) essai(x); continue; }
        if (Array.isArray(x)) { for (const v of x.slice(0, 6)) suivant.push([v, prof + 1, sousPhoto]); continue; }
        if (typeof x !== 'object') continue;
        for (const k of Object.keys(x).slice(0, 80)) { if (PAS_ACHETEUR.test(k) || PAS_FICHE.test(k)) continue; suivant.push([x[k], prof + 1, sousPhoto || CLE_PHOTO.test(k)]); }
      }
      niveau = suivant;
    }
    return out;
  }
  function ficheAnnonce(e) {
    const out = { titre: '', prix: null, statut: '' };
    let niveau = [[e, '']];
    for (let prof = 0; prof <= 2 && niveau.length; prof++) {
      const suivant = [];
      for (const [x, chemin] of niveau) {
        if (!x || typeof x !== 'object' || Array.isArray(x)) continue;
        for (const k of Object.keys(x).slice(0, 80)) {
          const v = x[k];
          if (PAS_ACHETEUR.test(k) || PAS_FICHE.test(k)) continue;
          if (!out.titre && CLE_TITRE.test(k) && typeof v === 'string' && v.trim()) out.titre = coupe(v.replace(/\s+/g, ' ').trim(), 120);
          if (!out.statut && CLE_STATUT_ANNONCE.test(k) && (typeof v === 'string' || typeof v === 'number')) { const t = String(v); if (/^[\w .:-]{1,40}$/.test(t)) out.statut = t; }
          if (!out.prix && CLE_PRIX.test(k)) {
            if (typeof v === 'number' && isFinite(v)) out.prix = { valeur: v, devise: '', cle: chemin + k };
            else if (v && typeof v === 'object' && !Array.isArray(v)) {
              const n = typeof v.amount === 'number' ? v.amount : (typeof v.value === 'number' ? v.value : (typeof v.cents === 'number' ? v.cents / 100 : (typeof v.amount === 'string' && /^\d+([.,]\d+)?$/.test(v.amount) ? Number(v.amount.replace(',', '.')) : null)));
              const d = typeof v.currency === 'string' ? v.currency : (typeof v.currencyCode === 'string' ? v.currencyCode : '');
              if (n != null && isFinite(n)) out.prix = { valeur: n, devise: /^[A-Z]{3}$/.test(d) ? d : '', cle: chemin + k + (typeof v.cents === 'number' ? '.cents' : '') };
            }
          }
          if (v && typeof v === 'object' && !Array.isArray(v) && !CLE_PRIX.test(k)) suivant.push([v, chemin + k + '.']);
        }
      }
      niveau = suivant;
    }
    out.photo = photoAnnonce(e);
    return out;
  }
  // ⚠️ (31 oct., 5.294) UNE LISTE FILTRÉE N'EST PAS LA LISTE. Le fond tient une
  // liste pour ENTIÈRE quand la page 0 rend autant d'éléments que le `total`
  // annoncé — et alors il REMPLACE (annonces) ou retire ce qui n'y est plus
  // (« à expédier », « non lu »). Or ce total est celui de la REQUÊTE : un onglet
  // ou une recherche (`?status=sold`, `?q=…`) rend le total du filtre, et une
  // seule annonce « vendue » effaçait toutes les autres, un onglet vide disait
  // « Aucune annonce sur Vestiaire », une vente « à expédier » cachée par un
  // filtre ne l'était plus. Même règle que la liste complète Leboncoin (la
  // requête ne filtre sur RIEN) : hors pagination, tri et langue, le total n'est
  // pas transmis (`null` ⇒ la page ne fait que compléter, « au moins »). Les
  // paramètres que Vestiaire met vraiment n'ont jamais été vus : liste blanche,
  // le doute garde tout.
  const PARAMS_NEUTRES = /^(offset|limit|page|per_?page|pagesize|page_?size|sort|sort_?by|sort_?order|order|order_?by|direction|lang|language|locale|iso_?country|country|currency|site_?id|_|t|ts)$/i;
  const sansFiltre = (u) => { for (const k of u.searchParams.keys()) if (!PARAMS_NEUTRES.test(k)) return false; return true; };
  // 5.597 (10 déc., « l'extension lit mal les ventes sur Vestiaire ») — LES PARAMÈTRES DE LANGUE DE VESTIAIRE.
  // Chaque appel `apiv2` porte `x-siteid`, `x-language`, `x-currency` (mesuré : protocole du 28 nov., « à expédier »
  // `…?isoCountry=FR&x-siteid=1&x-language=fr&x-currency=EUR&limit=10&offset=0`). Ils disent le site et la langue, ils
  // ne trient aucune vente — mais `sansFiltre` les prenait pour des filtres : AUCUNE liste de ventes n'était jamais
  // « entière » (`total: null`, mesuré le 15 nov. et le 1er déc.), une vente expédiée ou annulée restait « à expédier »
  // pour toujours. Pour les listes de VENTES seulement (annonces, messages, achats : inchangés, à décider), ces trois-là
  // sont neutres ; `status` (« Mes ventes » par onglet) reste un filtre (le doute garde tout).
  const PARAMS_LANGUE_VC = /^x-(siteid|language|currency)$/i;
  const sansFiltreVentes = (u) => { for (const k of u.searchParams.keys()) if (!PARAMS_NEUTRES.test(k) && !PARAMS_LANGUE_VC.test(k)) return false; return true; };
  // 5.299 (1er nov.) — « RIEN LU » NE VAUT PAS « LISTE VIDE ». Quand aucune
  // liste n'est trouvée dans la réponse, ce n'est une liste VIDE que si la
  // réponse a la forme connue d'une liste vide (`[]`, `{data: []}`, ou un total
  // de 0) ; sinon c'est un FORMAT INCONNU (champ renommé, autre API) : le fond
  // n'en tire rien — ni fraîcheur, ni « aucune annonce » — et garde sa forme.
  const listeConnue = (obj, arr) => arr.length > 0 || (Array.isArray(obj) && obj.length === 0) || (obj && Array.isArray(obj.data) && obj.data.length === 0) || !!(obj && obj.meta && obj.meta.count === 0);
  const formeInconnue = (obj) => cheminsDeCles(obj).map(sansId).filter((c) => !PAS_ACHETEUR.test(c.split(':')[0])).slice(0, 60);
  // 5.299 — UNE LISTE EN PLUSIEURS PAGES. Seule la page 0 qui rend tout faisait
  // foi : au-delà d'une page (plus de 20, 48… annonces), la liste n'était jamais
  // ENTIÈRE, et une annonce vendue ou supprimée restait « en ligne » pour
  // toujours. La règle de la liste complète Leboncoin (22 oct.) : les pages lues
  // dans CE document, à la MÊME requête (hors pagination), au MÊME total, sur le
  // MÊME compte, en moins de 3 minutes, dont les identifiants DISTINCTS
  // atteignent le total ⇒ la liste est entière (on envoie ses identifiants) ;
  // un total qui change repart de zéro ; plus d'identifiants que le total ⇒
  // incohérent, rien ne décide. En mémoire de la page seulement.
  const PARAMS_PAGE = /^(offset|limit|page|per_?page|pagesize|page_?size|_|t|ts)$/i;
  const lots = new Map();
  // 5.711 (19 déc., Julien : « les messages aux j'aime Vestiaire n'ont jamais marché ») : l'adresse de « Mes articles » que
  // SA page a demandée dans CE document (le chemin et sa query, telle quelle). Le fond peut demander à la page de la relire
  // en entier (`vclecture` « annonces » : la MÊME adresse, seul `offset` change) ; jamais vue ⇒ rien n'est relu (« ouvre Mes articles »).
  let derniereListeVc = '';
  function lotComplet(famille, u, total, ids) {
    if (typeof total !== 'number' || !(total > 0) || total > 2000) return null;
    const req = [...u.searchParams.entries()].filter(([k]) => !PARAMS_PAGE.test(k)).map(([k, v]) => k + '=' + v).sort().join('&');
    const tete = famille + '|' + u.hostname + u.pathname + '|';
    const cle = tete + req + '|' + total + '|' + moiId;
    for (const k of [...lots.keys()]) if (k.startsWith(tete) && k !== cle) lots.delete(k);
    let l = lots.get(cle);
    if (!l || Date.now() - l.t0 > 180000) { l = { ids: new Set(), t0: Date.now() }; lots.set(cle, l); }
    for (const id of ids) l.ids.add(String(id));
    if (l.ids.size > total) { lots.delete(cle); return null; }
    return l.ids.size === total ? [...l.ids] : null;
  }
  function noteAnnonces(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !/\/users\/me\/product-listings\/?$/i.test(u.pathname)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      const arr = tableauAnnonces(obj) || [];
      const offset = Number(u.searchParams.get('offset') || (obj.meta && obj.meta.offset) || 0) || 0;
      const total = obj.meta && typeof obj.meta.count === 'number' && sansFiltre(u) ? obj.meta.count : null;
      const items = arr.slice(0, 200).map((e) => { const b = boostDe(e); const f = favorisDe(e); const fi = ficheAnnonce(e); return { id: idDe(e), boost: b.boost, cles: b.cles, ref: refDe(e), favoris: f.n, cleFavoris: f.cle, titre: fi.titre, photo: fi.photo, prix: fi.prix, statut: fi.statut, misEnLigne: dateMiseVc(e), negos: negosVc(e) }; }).filter((x) => /^[\w-]{1,40}$/.test(x.id));
      const forme = arr.length ? cheminsDeCles(arr[0]).map(sansId).filter((c) => !PAS_ACHETEUR.test(c.split(':')[0])).slice(0, 120) : [];
      if (!listeConnue(obj, arr)) { post({ kind: 'vcannonces', items: [], offset, total: null, lus: 0, forme: [], inconnu: formeInconnue(obj), moi: moiId }); return; }
      if (/^https:$/.test(u.protocol) && u.searchParams.has('offset')) derniereListeVc = u.href;
      post({ kind: 'vcannonces', items, offset, total, lus: arr.length, forme, complet: lotComplet('annonces', u, total, items.map((x) => x.id)), moi: moiId });
      retenirPrixVus(url, items);
    } catch (_) {}
  }
  // 5.439 (22 nov.) — LES COMPTEURS DE « MES ARTICLES » (Julien : « voir quand une annonce est en attente de
  // validation »). Mesuré chez lui le 22 nov. (noms de clés seulement) : `users/me/products/count` rend
  // `data.{ productOnSale, productWaitingPicture, productWaitingValidation, productSold, productRefused,
  // productUnreceived }`, des nombres. C'est la PAGE qui fait cette requête : VRM la lit au passage, n'en envoie
  // aucune (rien dans le budget de lecture). Chaque nombre est lu sous SON nom, entier ≥ 0, sinon `null`
  // (« pas su », jamais 0) ; aucune des six clés ⇒ rien n'est dit.
  function noteArticlesCompte(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !/\/users\/me\/products\/count\/?$/i.test(u.pathname)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      const d = obj && typeof obj === 'object' && obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data) ? obj.data : null;
      if (!d) return;
      const n = (k) => (typeof d[k] === 'number' && isFinite(d[k]) && d[k] >= 0 && d[k] < 100000 ? Math.floor(d[k]) : null);
      const c = { enVente: n('productOnSale'), attentePhoto: n('productWaitingPicture'), attenteValidation: n('productWaitingValidation'), vendues: n('productSold'), refusees: n('productRefused'), nonRecues: n('productUnreceived') };
      if (Object.values(c).every((x) => x == null)) return;
      post({ kind: 'vccompteurs', compteurs: c, moi: moiId });
    } catch (_) {}
  }
  // La CRÉATION d'une annonce : son identifiant, rendu par Vestiaire, relie
  // l'annonce à la paire que VRM vient de préparer dans cet onglet (le fond
  // n'accepte que l'onglet du dépôt). Une écriture 2xx sur un chemin d'article.
  // Un libellé lu sous un nom CONNU seulement (objet { title | name | label } ou texte) ; les trois niveaux, ou rien.
  function categorieDeReponseVc(o) {
    if (!o || typeof o !== 'object') return null;
    const lib = (v) => { const x = v && typeof v === 'object' ? (v.title != null ? v.title : v.name != null ? v.name : v.label) : v; return typeof x === 'string' && x.trim() && x.length <= 80 ? x.replace(/\s+/g, ' ').trim() : ''; };
    const de = (noms) => { for (const n of noms) { const t = lib(o[n]); if (t) return t; } return ''; };
    const r = { univers: de(['universe', 'univers', 'depositUniverse']), categorie: de(['category', 'categorie', 'depositCategory']), sous: de(['subCategory', 'sub_category', 'subcategory', 'depositSubCategory']) };
    return r.univers && r.categorie && r.sous ? r : null;
  }
  function notePublication(url, methode, statut, texte) {
    try {
      if (!DE_VC(url) || !/^(POST|PUT|PATCH)$/i.test(String(methode || '')) || !(statut >= 200 && statut < 300)) return;
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!/product|listing|draft|item|article/i.test(u.pathname) || /search|like|recommend|cart|basket|order/i.test(u.pathname)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      const cand = obj && (obj.data && typeof obj.data === 'object' ? obj.data : obj);
      // (19 nov., 5.409) Ce que le dépôt dit de L'ARTICLE (formes mesurées dans `vc_recon`) : l'identifiant numérique du
      // brouillon (`/product-drafts/{n}`, `productDraftId`, `preduct.id`) et les fichiers des photos envoyées
      // (`photos[].path`). Le fond s'en sert pour retrouver l'annonce publiée dans « Mes annonces » par IDENTITÉ
      // (même identifiant ou même fichier photo) — jamais par son titre.
      try {
        const mB = /\/product-drafts\/(\d{5,12})(?:\/|$)/.exec(u.pathname);
        const b0 = mB ? mB[1] : (cand && cand.productDraftId != null ? String(cand.productDraftId) : (cand && cand.preduct && cand.preduct.id != null ? String(cand.preduct.id) : ''));
        const ph = cand && Array.isArray(cand.photos) ? cand.photos.map((x) => (x && typeof x.path === 'string' ? x.path.slice(0, 300) : '')).filter(Boolean).slice(0, 12) : [];
        if (/^\d{5,12}$/.test(b0) || ph.length) post({ kind: 'vcdepotinfo', brouillon: /^\d{5,12}$/.test(b0) ? b0 : '', photos: ph });
      } catch (_) {}
      const id = cand && (cand.id != null ? cand.id : (cand.productId != null ? cand.productId : cand.product_id));
      if (id == null || !/^[\w-]{1,40}$/.test(String(id))) return;
      // (19 nov., 5.409, publier-agent) LA CATÉGORIE ENREGISTRÉE, si la réponse du dépôt la porte (univers › catégorie ›
      // sous-catégorie, libellés du site) ; une forme qui ne la porte pas ⇒ rien (« posée, pas relue », jamais devinée).
      const categorie = categorieDeReponseVc(cand);
      post({ kind: 'vcpublie', productId: String(id), chemin: normChemin(sansId(u.pathname)), methode: String(methode).toUpperCase(), ...(categorie ? { categorie } : {}) });
    } catch (_) {}
  }


  // ══════════════════════════════════════════════════════════════════════════
  // TES VENTES (27 octobre, 5.237)
  // ══════════════════════════════════════════════════════════════════════════
  // Julien : « fais pareil pour capter les ventes Vestiaire ». Même méthode que
  // le boost : on lit ce que la page charge DÉJÀ (aucune requête de plus, §3),
  // sur deux familles de réponses seulement :
  //   · `users/me/awaiting-shipping-items` (vue chez lui, vide le 26 oct.) :
  //     les ventes À EXPÉDIER ;
  //   · une liste de VENTES du vendeur (`users/me/…sales|sold|transactions`,
  //     `/sales`) — jamais vue d'ici : reconnue à son chemin.
  //   Jamais le panier ni les achats (`orders/current…`, `cart`, `basket`).
  // De chaque vente, des SCALAIRES seulement : son identifiant, celui de
  // l'article, la référence `VRM-{n°}` (la seule chose lue dans un texte), un
  // état (un mot court sous status/state), une date, un montant AVEC le nom de
  // sa clé (on ne sait pas encore si c'est le prix ou ce qui t'est versé).
  // ⚠️ JAMAIS le nom, l'adresse, l'email ni le message de l'acheteur.
  const CLE_ETAT = /^(status|state|orderStatus|order_status|shippingStatus|shipping_status|step|statusLabel|transactionStatus)$/i;
  const CLE_DATE = /date|created|sold|paid|ordered|At$/i;
  const CLE_MONTANT = /^(price|amount|total|totalPrice|total_price|totalAmount|total_amount|paidAmount|paid_amount|sellerPrice|seller_price|earning|earnings|payout|netAmount|net_amount|sellingPrice|selling_price)$/i;
  const PAS_ACHETEUR = /buyer|customer|address|recipient|shipping_?address|email|phone|message|user|member|interlocutor|sender|participant|author|counterpart|contact/i;
  // 5.316 — CE QUE VESTIAIRE TE VERSE : `sellerEarning` (« 203,23 € », une
  // chaîne mise en forme) — mesuré sur ta vente du 2 nov. Lu seulement s'il est
  // écrit en euros, au centime.
  const eurosEcrits = (t) => { const m = /^\s*(\d{1,3}(?:[\s\u00a0\u202f.]?\d{3})*|\d+)(?:,(\d{2}))?\s*€\s*$/.exec(String(t || '')); return m ? Number(m[1].replace(/[\s\u00a0\u202f.]/g, '')) + (m[2] ? Number(m[2]) / 100 : 0) : null; };
  // 5.374 (13 nov., Julien : « l'extension a mal capté la vente de Vestiaire sur Orion sur mon
  // iPhone ») — LA DATE DE VENTE. Mesuré sur sa vente du 2 nov. (réponses gardées par la 5.315) :
  //   · `/ots/sales` (« Mes ventes ») : `soldDate` « 2026-11-02 14:17:41 » et
  //     `orderConfirmationDate` « 2026-11-02 14:17:40 » — heure de Paris, SANS fuseau ;
  //   · `/users/me/awaiting-shipping-items` (« à expédier ») : `soldDate` = l'HEURE DE LA LECTURE
  //     (21:00:32, la seconde même de la visite), `orderConfirmationDate` « November 02, 2026 ».
  //   La règle générale (première clé qui contient « date ») prenait ce `soldDate`-là : chaque
  //   visite de « à expédier » redatait la vente au moment de la visite (rangé : 21:00:32, vendue
  //   à 14:17:41). ⇒ la date ne vient que d'une clé NOMMÉE : « Mes ventes » → `soldDate` (sinon
  //   `orderConfirmationDate`) ; « à expédier » → le JOUR de `orderConfirmationDate` seulement.
  //   Et jamais `Date.parse` : WebKit (le moteur d'Orion et de Safari sur iPhone) ne garantit pas
  //   la forme « AAAA-MM-JJ HH:MM:SS » — la date tombait en silence sur l'iPhone. Une forme lue
  //   chiffre par chiffre ; le fond y pose le fuseau de Paris (`dateVcIso`).
  const MOIS_EN = { january: 1, february: 2, march: 3, april: 4, may: 5, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };
  const deux = (n) => String(n).padStart(2, '0');
  const jourValide = (a, m, j) => a >= 2000 && a <= 2100 && m >= 1 && m <= 12 && j >= 1 && j <= new Date(Date.UTC(a, m, 0)).getUTCDate();
  function dateLue(v) {
    const t = String(v == null ? '' : v).trim();
    let m = /^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(t);
    if (m) {
      if (!jourValide(+m[1], +m[2], +m[3])) return '';
      if (m[4] == null) return `${m[1]}-${m[2]}-${m[3]}`;
      if (+m[4] > 23 || +m[5] > 59 || +(m[6] || 0) > 59) return '';
      const fz = m[7] ? (m[7] === 'Z' ? 'Z' : m[7].replace(/^([+-]\d{2})(\d{2})$/, '$1:$2')) : '';
      return `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || '00'}${fz}`;
    }
    m = /^([A-Za-z]+)\.? (\d{1,2}),? (\d{4})$/.exec(t);
    if (m && MOIS_EN[m[1].toLowerCase()] && jourValide(+m[3], MOIS_EN[m[1].toLowerCase()], +m[2])) return `${m[3]}-${deux(MOIS_EN[m[1].toLowerCase()])}-${deux(m[2])}`;
    return '';
  }
  const CLES_DATE_VENTES = ['soldDate', 'sold_date', 'soldAt', 'sold_at', 'saleDate', 'sale_date', 'orderConfirmationDate', 'order_confirmation_date', 'createdAt', 'created_at'];
  const CLES_JOUR_A_EXPEDIER = ['orderConfirmationDate', 'createdAt', 'created_at'];   // JAMAIS `soldDate` ici
  function dateVenteDe(e, source) {
    if (!e || typeof e !== 'object') return { date: '', cle: '' };
    if (source === 'a-expedier') {
      for (const k of CLES_JOUR_A_EXPEDIER) { const d = dateLue(e[k]); if (d) return { date: d.slice(0, 10), cle: k }; }
      return { date: '', cle: '' };
    }
    for (const k of CLES_DATE_VENTES) { const d = dateLue(e[k]); if (d) return { date: d, cle: k }; }
    return { date: '', cle: '' };
  }
  function scalairesVente(e, source) {
    const out = { etat: '', date: '', montant: null, prixVente: null };
    if (e && typeof e.sellerEarning === 'string' && eurosEcrits(e.sellerEarning) != null) out.montant = { valeur: eurosEcrits(e.sellerEarning), devise: 'EUR', cle: 'sellerEarning' };
    // 5.340 — LE PRIX DE VENTE de l'article (`sellerPrice`, une chaîne à côté de
    // `sellerEarning`, mesurée dans `vc_ventes.forme` le 10 nov.) : pour la facture
    // Pro. Lu SEULEMENT s'il est écrit en euros au centime ; sinon rien (jamais deviné).
    if (e && typeof e.sellerPrice === 'string') { const pv = eurosEcrits(e.sellerPrice); if (pv != null && pv > 0) out.prixVente = { valeur: pv, devise: 'EUR', cle: 'sellerPrice' }; }
    const visite = (x, prof, chemin) => {
      if (!x || typeof x !== 'object' || prof > 2) return;
      for (const k of Object.keys(x).slice(0, 80)) {
        const v = x[k];
        if (PAS_ACHETEUR.test(k)) continue;
        if (!out.etat && CLE_ETAT.test(k) && (typeof v === 'string' || typeof v === 'number')) { const t = String(v); if (/^[\w .:-]{1,40}$/.test(t)) out.etat = t; }
        // (hors ventes : messages, achats) la règle d'avant — validée chiffre par chiffre (WebKit).
        if (!source && !out.date && CLE_DATE.test(k) && typeof v === 'string' && dateLue(v.slice(0, 30))) out.date = v.slice(0, 30);
        if (!out.montant && CLE_MONTANT.test(k)) {
          if (typeof v === 'number') out.montant = { valeur: v, devise: '', cle: chemin + k };
          else if (v && typeof v === 'object') {
            const n = typeof v.amount === 'number' ? v.amount : (typeof v.value === 'number' ? v.value : (typeof v.cents === 'number' ? v.cents / 100 : (typeof v.amount === 'string' && /^\d+([.,]\d+)?$/.test(v.amount) ? Number(v.amount.replace(',', '.')) : null)));
            const d = typeof v.currency === 'string' ? v.currency : (typeof v.currencyCode === 'string' ? v.currencyCode : '');
            if (n != null && isFinite(n)) out.montant = { valeur: n, devise: /^[A-Z]{3}$/.test(d) ? d : '', cle: chemin + k + (typeof v.cents === 'number' ? '.cents' : '') };
          }
        }
        if (v && typeof v === 'object' && !Array.isArray(v)) visite(v, prof + 1, chemin + k + '.');
      }
    };
    visite(e, 0, '');
    if (source) { const dv = dateVenteDe(e, source); out.date = dv.date; out.dateCle = dv.cle; }
    return out;
  }
  function refVente(e) {
    // La référence se lit sur l'ARTICLE (sa description), jamais dans un champ
    // de l'acheteur ou un message.
    let ref = '';
    const visite = (x, prof) => {
      if (ref || !x || prof > 3) return;
      if (typeof x === 'string') { const m = x.match(RE_REF); if (m) ref = m[1].toUpperCase(); return; }
      if (typeof x !== 'object') return;
      for (const k of Object.keys(x).slice(0, 80)) { if (PAS_ACHETEUR.test(k)) continue; visite(x[k], prof + 1); }
    };
    visite(e, 0);
    return ref;
  }
  // 5.240 — LE COLIS d'une vente : la date limite d'envoi (une clé dont le NOM
  // le dit), le transporteur et le n° de suivi (la règle des achats), et SI un
  // bordereau existe — seulement `true` : son adresse ne part jamais (elle peut
  // suffire à l'ouvrir), on l'imprime sur Vestiaire.
  const CLE_LIMITE = /^(shipBy|ship_by|shipByDate|ship_by_date|shippingDeadline|shipping_deadline|deadline|dueDate|due_date|sendBefore|send_before|shippingLimitDate|expectedShippingDate|expected_shipping_date|limitDate|limit_date)$/i;
  const CLE_ETIQUETTE = /^(label|labelUrl|label_url|shippingLabel|shipping_label|shippingLabelUrl|waybill|waybillUrl|prepaidLabel|labelPdf|label_pdf)$/i;
  function colisVente(e) {
    const out = { limite: '', etiquette: null };
    const visite = (x, prof) => {
      if (!x || typeof x !== 'object' || prof > 3) return;
      for (const k of Object.keys(x).slice(0, 80)) {
        const v = x[k];
        if (PAS_ACHETEUR.test(k)) continue;
        if (!out.limite && CLE_LIMITE.test(k) && typeof v === 'string' && /\d{4}-\d{2}-\d{2}/.test(v) && dateLue(v.slice(0, 30))) out.limite = v.slice(0, 30);   // 5.374 : lue chiffre par chiffre (WebKit)
        if (CLE_ETIQUETTE.test(k)) { if ((typeof v === 'string' && /^https?:\/\//i.test(v)) || (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length)) out.etiquette = true; else if (out.etiquette !== true && (v === null || v === '' || v === false)) out.etiquette = false; continue; }
        if (v && typeof v === 'object' && !Array.isArray(v)) visite(v, prof + 1);
      }
    };
    visite(e, 0);
    return out;
  }
  // 5.243 (Julien, 27 oct. : « l'extension doit s'adapter à la différence entre
  // les catégories Vinted et Vestiaire pour publier toute seule ») : le
  // CATALOGUE du dépôt — `deposit/catalog` (univers → catégories) et
  // `deposit/brands` — que la page de dépôt charge déjà. Ce sont des libellés
  // PUBLICS (ceux du site), aucune donnée de personne : on le garde ENTIER,
  // comme le catalogue Leboncoin, et on dit s'il a été coupé.
  const VC_CATALOGUE_MAX = 3000000;
  const vcCatVu = {};
  function noteCatalogue(url, texte) {
    try {
      let p = ''; try { p = new URL(url, location.origin).pathname; } catch (_) { return; }
      if (!/\/deposit\/(catalog|brands)(\/|$)/i.test(p)) return;
      const t = String(texte || '');
      if (!t || t[0] !== '{' && t[0] !== '[') return;
      const cle = p.replace(/\/+$/, '');
      if (vcCatVu[cle] === t.length) return;
      vcCatVu[cle] = t.length;
      post({ kind: 'vccatalogue', chemin: cle.slice(0, 160), body: t.slice(0, VC_CATALOGUE_MAX), coupe: t.length > VC_CATALOGUE_MAX });
    } catch (_) {}
  }
  // 5.316 — LE SUIVI D'UNE VENTE (`/contents/timeline/seller?product=…`, la page
  // « Mes ventes » d'un article) : le transporteur choisi, le n° de suivi, le
  // BORDEREAU (un PDF déposé par Vestiaire, adresse signée et datée), la date
  // limite d'envoi, l'étape et la date de paiement estimée. Rien de l'acheteur.
  function noteTimeline(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !/\/contents\/timeline\/seller\/?$/i.test(u.pathname)) return;
      const pid = String(u.searchParams.get('product') || '');
      if (!/^\d{3,15}$/.test(pid)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      const d = obj && obj.data && typeof obj.data === 'object' ? obj.data : null;
      if (!d) return;
      noterModeleVeille('suivi', u);   // 5.590 : la frise que la page a demandée (seul `product` changera)
      const st = d.steps && typeof d.steps === 'object' ? d.steps : {};
      const exp = st.sellerShipment && st.sellerShipment.shipmentDetails && typeof st.sellerShipment.shipmentDetails === 'object' ? st.sellerShipment.shipmentDetails : {};
      const lab = typeof exp.shippingLabelUrl === 'string' ? exp.shippingLabelUrl : (typeof exp.labelUrl === 'string' ? exp.labelUrl : '');
      let bordereau = '';
      try { const b = new URL(lab); if (b.protocol === 'https:' && /^[a-z0-9][a-z0-9.-]{1,62}\.s3(?:[.-][a-z0-9-]+)*\.amazonaws\.com$/i.test(b.hostname) && /\.pdf$/i.test(b.pathname)) bordereau = b.href.slice(0, 2000); } catch (_) {}
      const etapes = Object.keys(st).filter((k) => st[k] && typeof st[k] === 'object' && typeof st[k].status === 'string').reduce((o, k) => { o[k] = st[k].status.slice(0, 20); return o; }, {});
      // 5.435 (22 nov., choix 2b) — LE COLIS RETOUR, si la frise vendeur en a une étape : une clé qui DIT retour
      // (`buyerReturn`, `returnShipment`…, jamais devinée), son n° sous `trackingNumber`, son transporteur. JAMAIS VU : la
      // capture l'apprend ; rien de l'acheteur.
      const cleRetour = Object.keys(st).find((k) => /return|retour/i.test(k) && st[k] && typeof st[k] === 'object' && !Array.isArray(st[k]));
      let retour = null;
      if (cleRetour) {
        const r0 = st[cleRetour]; const sd = r0.shipmentDetails && typeof r0.shipmentDetails === 'object' ? r0.shipmentDetails : r0;
        retour = { cle: cleRetour.slice(0, 40), statut: typeof r0.status === 'string' ? r0.status.slice(0, 20) : '',
          suivi: typeof sd.trackingNumber === 'string' && /^[A-Z0-9]{6,40}$/i.test(sd.trackingNumber) ? sd.trackingNumber : '',
          transporteur: sd.chosenCarrier && typeof sd.chosenCarrier.carrierName === 'string' ? sd.chosenCarrier.carrierName.slice(0, 40) : (typeof sd.carrierName === 'string' ? sd.carrierName.slice(0, 40) : '') };
      }
      post({ kind: 'vctimeline', productId: pid,
        transporteur: exp.chosenCarrier && typeof exp.chosenCarrier.carrierName === 'string' ? exp.chosenCarrier.carrierName.slice(0, 40) : '',
        suivi: typeof exp.trackingNumber === 'string' && /^[A-Z0-9]{6,40}$/i.test(exp.trackingNumber) ? exp.trackingNumber : '',
        bordereau, typeBordereau: typeof exp.labelType === 'string' ? exp.labelType.slice(0, 30) : '',
        statut: typeof d.status === 'string' ? d.status.slice(0, 40) : '', etapes,
        paiementEstime: d.header && typeof d.header.date === 'string' ? d.header.date.slice(0, 40) : '',
        // 5.481 (1er déc., « Vestiaire nickel ») — LA DATE DE VERSEMENT : seulement quand la frise dit le paiement FAIT
        // (`sellerPayment.status === 'done'`), le texte de Vestiaire tel quel (`displayDate`, ≤ 40 car. ; l'app le lit par
        // `dateEcriteVc`). Pas fait, ou pas de date ⇒ rien (jamais une date estimée à sa place).
        verseLe: st.sellerPayment && typeof st.sellerPayment === 'object' && st.sellerPayment.status === 'done' && typeof st.sellerPayment.displayDate === 'string' ? st.sellerPayment.displayDate.trim().slice(0, 40) : '',
        acheteurId: acheteurDeFrise(st, pid), moi: moiId, retour });
    } catch (_) {}
  }
  // 5.610 (11 déc., vestiaire-egalite — Julien : « la photo de l'acheteur n'apparaît pas » sur sa vente Vestiaire) L'IDENTIFIANT
  // de l'acheteur, tel que la frise le porte pour « Contacter l'acheteur » (`steps.sellerShipment.actions.contact.customerId`,
  // MESURÉ le 11 déc. : c'est la première moitié de la clé de SA conversation `{acheteur}-{article}`). Seulement s'il nomme CET
  // article (`tracking.productId`, quand il est là), n'est pas le compte lui-même, et a la forme d'un identifiant. Rien d'autre
  // de l'acheteur (ni nom, ni adresse) : sa photo et son pseudo viennent de `notePersonnesVc`, par cet identifiant.
  function acheteurDeFrise(st, pid) {
    try {
      const ct = st && st.sellerShipment && st.sellerShipment.actions && st.sellerShipment.actions.contact;
      if (!ct || typeof ct !== 'object') return '';
      const id = typeof ct.customerId === 'string' || typeof ct.customerId === 'number' ? String(ct.customerId) : '';
      const tp = ct.tracking && (typeof ct.tracking.productId === 'number' || typeof ct.tracking.productId === 'string') ? String(ct.tracking.productId) : '';
      if (!/^\d{3,12}$/.test(id) || (moiId && id === String(moiId)) || (tp && tp !== String(pid))) return '';
      return id;
    } catch (_) { return ''; }
  }
  // 5.365 : la source d'une liste de ventes d'après son CHEMIN ('' = pas une liste de ventes).
  function sourceVentes(u) {
    const ch = u.pathname;
    if (/current|cart|basket|purchase|bought|achat/i.test(ch)) return '';
    return /\/users\/me\/awaiting-shipping-items\/?$/i.test(ch) ? 'a-expedier'
      : (/\/users\/me\/[\w-]*(sales|sold|transactions)[\w-]*\/?$/i.test(ch) || /\/sales\/?$/i.test(ch)) ? 'ventes' : '';
  }
  // 5.374 : `origine` = '' (réponse vue au vol) · 'relue' (rattrapée, voir `rattraperVentes`).
  function noteVentes(url, texte, origine) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url)) return;
      const source = sourceVentes(u);
      if (!source) return;
      ventesVuesUrls.add(u.href);
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      lirePageUneFois();   // le compte de la page (`__NEXT_DATA__`) AVANT la vente : elle part avec lui
      if (source === 'ventes') noterModeleImport('ventes', u);
      if (origine !== 'relue') noterModeleVeille('ventes', u);   // 5.590 : l'adresse EXACTE, rejouée à la visite suivante
      const pq = paquetVentes(u, obj, source);
      post(Object.assign({ kind: 'vcventes', origine: origine === 'relue' ? 'relue' : '' }, pq, pq.inconnu ? {} : { complet: lotComplet('ventes-' + source, u, pq.total, pq.ventes.map((x) => x.id)) }));
    } catch (_) {}
  }
  const ventesVuesUrls = new Set();

  // ══════════════════════════════════════════════════════════════════════════
  // 5.374 (13 nov.) — LA VENTE VESTIAIRE SUR ORION (iPhone)
  // ══════════════════════════════════════════════════════════════════════════
  // Julien : « l'extension a mal capté la vente de Vestiaire Collective sur Orion sur mon
  // iPhone ». Mesuré (lecture seule, 13 nov.) : depuis le 3 nov., seul l'iPhone (Orion, 5.368)
  // passe sur Vestiaire ; il a rangé le fil des notifications et le compteur (lus au fil de
  // l'eau), JAMAIS une vente : `vc_ventes` est resté à la lecture du 2 nov. (ordinateur).
  //  1. Sur Orion, ce capteur était posé par une balise `<script src>` — chargée APRÈS les
  //     premières requêtes de la page : la liste des ventes, demandée au chargement de « Mes
  //     ventes », passait avant lui. (Le paquet Orion le pose désormais EN LIGNE, comme
  //     inject.js sur Vinted : scripts/extension-orion/orion-main.js.) Et s'il arrive encore
  //     tard (page qui refuse le script en ligne) : `rattraperVentes`.
  //  2. Le COMPTE : la page ne demande jamais `/users/me` (le compte connecté est servi DANS la
  //     page, `__NEXT_DATA__` → `dehydratedState`, requête `["user.user"]`, mesuré le 2 nov.) :
  //     `vc_session` n'avait jamais été écrit, chaque vente rangée portait `compte: ''`. On lit
  //     son `id` SEUL (jamais le nom, l'e-mail, l'adresse que la même requête porte).
  //  3. Les VENTES que la page porterait elle-même (une requête de `dehydratedState` dont la CLÉ
  //     nomme les ventes) : lues comme « Mes ventes », PARTIELLES (jamais « liste entière » ⇒
  //     rien ne sort de « à expédier ») ; une forme inconnue ⇒ sa forme seule part, rien n'est
  //     rangé (« pas su »). Aussi `/_next/data/…json` (changement de page sans rechargement).
  const KEY_VENTES = /(^|[^a-z])(sales?|sold|awaiting[-_ .]?shipping)([^a-z]|$)/i;
  const KEY_PAS_VENTES = /purchase|bought|cart|basket|checkout|achat|recap|count|status|stats|summary|order(?![-_ ]?sales)/i;
  const PAGE_U = (() => { try { return new URL(location.origin + '/__page__'); } catch (_) { return null; } })();
  const vusPage = new Set();
  function requetesDePage(obj) {
    const pp = obj && obj.props && obj.props.pageProps ? obj.props.pageProps : (obj && obj.pageProps ? obj.pageProps : null);
    const q = pp && pp.dehydratedState && typeof pp.dehydratedState === 'object' ? pp.dehydratedState.queries : null;
    return Array.isArray(q) ? q.slice(0, 80) : [];
  }
  function notePageVc(obj) {
    try {
      const qs = requetesDePage(obj);
      if (!qs.length) return;
      // Le compte d'abord : les ventes de la même page partent avec lui.
      for (const q of qs) {
        const k = Array.isArray(q && q.queryKey) ? q.queryKey : [];
        const d = q && q.state && q.state.status === 'success' ? q.state.data : null;
        if (k[0] !== 'user.user' || !d || typeof d !== 'object' || Array.isArray(d)) continue;
        const id = (typeof d.id === 'number' || typeof d.id === 'string') ? String(d.id) : '';
        if (!/^\d{1,15}$/.test(id)) continue;
        if (moiId && moiSource === 'users/me') break;          // `/users/me` lu dans ce document fait foi
        if (moiId !== id) { moiId = id; moiSource = 'page'; post({ kind: 'vcmoi', id, source: 'page', forme: ['user.user.id'] }); }
        posterAvatarVc(d);
        break;
      }
      for (const q of qs) {
        const k = Array.isArray(q && q.queryKey) ? q.queryKey : [];
        const lib = k.map((x) => (typeof x === 'string' ? x : '')).join(' ').slice(0, 200);
        if (!KEY_VENTES.test(lib) || KEY_PAS_VENTES.test(lib) || !PAGE_U) continue;
        if (!q.state || q.state.status !== 'success' || q.state.data == null || typeof q.state.data !== 'object') continue;
        const source = /awaiting|to[-_ ]?ship|shipping/i.test(lib) ? 'a-expedier' : 'ventes';
        const pq = paquetVentes(PAGE_U, q.state.data, source);
        const sig = source + '|' + JSON.stringify(pq.inconnu ? pq.inconnu : pq.ventes);
        if (vusPage.has(sig)) continue; vusPage.add(sig);
        // PARTIELLE toujours : ni total, ni liste entière (la page peut n'en porter qu'une partie).
        post(Object.assign({ kind: 'vcventes', origine: 'page', cleRequete: sansId(lib).slice(0, 80) }, pq, { total: null }));
      }
    } catch (_) {}
  }
  let pageLue = false;
  function lirePageUneFois() {
    if (pageLue) return;
    try {
      const el = document.getElementById('__NEXT_DATA__');
      if (!el) return;
      pageLue = true;
      let obj = null; try { obj = JSON.parse(el.textContent || ''); } catch (_) { return; }
      notePageVc(obj);
    } catch (_) {}
  }
  function notePageData(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !/^\/_next\/data\//.test(u.pathname)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      notePageVc(obj);
    } catch (_) {}
  }
  // LE CAPTEUR ARRIVÉ APRÈS LA PAGE : la liste des ventes que la page a DÉJÀ demandée avant lui
  // (le minutage des ressources du navigateur le dit : `performance`, demandée avant la pose)
  // est relue UNE fois, à l'adresse EXACTE que la page a demandée (sa propre lecture, sur SON
  // compte, dans SON onglet) — GET seulement, `apiv2` de Vestiaire, deux adresses au plus par
  // page, avec les en-têtes que la page vient d'envoyer (gardés en mémoire ici, jamais
  // transmis). Sur Chrome (capteur posé avant la page) rien ne la déclenche.
  const T_POSE = (() => { try { return performance.now(); } catch (_) { return 0; } })();
  let rattrapageFait = false;
  async function rattraperVentes() {
    if (rattrapageFait) return; rattrapageFait = true;
    try {
      if (window.top !== window || !(T_POSE > 0)) return;
      let entrees = []; try { entrees = performance.getEntriesByType('resource') || []; } catch (_) { return; }
      const manquees = [];
      for (const e of entrees) {
        if (!e || !(Number(e.startTime) < T_POSE)) continue;
        let u; try { u = new URL(String(e.name || '')); } catch (_) { continue; }
        if (u.protocol !== 'https:' || u.username || u.password || !/^apiv2\./i.test(u.hostname) || !DE_VC(u.href)) continue;
        if (!sourceVentes(u) || ventesVuesUrls.has(u.href) || manquees.some((x) => x.href === u.href)) continue;
        manquees.push(u);
        if (manquees.length >= 2) break;
      }
      if (!manquees.length) return;
      for (let i = 0; i < 16 && !entetesApi; i++) await new Promise((r) => setTimeout(r, 500));
      for (const u of manquees) {
        if (ventesVuesUrls.has(u.href)) continue;            // la page l'a redemandée entre-temps : déjà lue
        const h = {};
        for (const [k, v] of Object.entries(entetesApi || {})) if (!ENTETES_INTERDITS.test(k)) h[k] = v;
        h.accept = h.accept || 'application/json';
        let res = null;
        try { res = await origFetch.call(window, u.href, { method: 'GET', credentials: 'include', headers: h }); } catch (_) { res = null; }
        const ct = res && res.headers && res.headers.get ? String(res.headers.get('content-type') || '') : '';
        if (!res || !(res.status >= 200 && res.status < 300) || !/json/i.test(ct)) { post({ kind: 'vcrattrapage', source: sourceVentes(u), statut: res ? Number(res.status) || 0 : 0 }); continue; }
        let t = ''; try { t = String(await res.text()); } catch (_) { continue; }
        noteVentes(u.href, t, 'relue');
      }
    } catch (_) {}
  }
  try {
    // Toujours APRÈS la fin de ce fichier (`moiId`, `entetesApi`, `origFetch` sont déclarés plus bas).
    const plusTard = () => { setTimeout(() => { lirePageUneFois(); setTimeout(() => { rattraperVentes(); }, 1500); }, 0); };
    if (document.readyState === 'complete' || document.readyState === 'interactive') plusTard();
    else if (document.addEventListener) document.addEventListener('DOMContentLoaded', plusTard, { once: true });
  } catch (_) {}
  // 5.597 (10 déc.) — LA TRACE DE FORME D'UNE LISTE DE VENTES, SANS AUCUNE VALEUR. La PAGINATION de « Mes ventes »
  // (`ots/sales`, `meta.limit` 10 mesuré) n'a jamais été vue au-delà de la page 1 : avec plus de 10 ventes dans un onglet,
  // VRM ne sait pas comment Vestiaire demande la suite. On garde, pour la session suivante : le chemin, les NOMS des
  // paramètres, l'onglet (`status`, un mot MAJUSCULE de Vestiaire, sinon rien), `offset`/`limit`/`page` (des nombres),
  // les NOMS des clés de `meta`, le nombre annoncé (`meta.count`) et le nombre lu. Jamais un identifiant, un prix, un nom.
  function traceListeVentes(u, obj, lus) {
    try {
      const n = (x) => { const v = Number(x); return Number.isInteger(v) && v >= 0 && v < 1e6 ? v : null; };
      const p = u.searchParams;
      const st = p.getAll('status').filter((s) => /^[A-Z][A-Z_]{1,29}$/.test(s)).slice(0, 4);
      const meta = obj && obj.meta && typeof obj.meta === 'object' && !Array.isArray(obj.meta) ? obj.meta : null;
      return {
        chemin: u.pathname.replace(/\d{3,}/g, '{n}').slice(0, 80),
        params: [...new Set([...p.keys()].filter((k) => /^[\w.-]{1,30}$/.test(k)))].sort().slice(0, 20),
        status: st, offset: n(p.get('offset')), limit: n(p.get('limit')), page: n(p.get('page')),
        meta: meta ? Object.keys(meta).filter((k) => /^[\w.-]{1,30}$/.test(k)).slice(0, 20) : [],
        count: meta ? n(meta.count) : null, metaOffset: meta ? n(meta.offset) : null, metaLimit: meta ? n(meta.limit) : null,
        lus: n(lus),
      };
    } catch (_) { return null; }
  }
  // 5.365 : la lecture d'UNE page de ventes, sans rien envoyer (la visite ET l'import la partagent).
  function paquetVentes(u, obj, source) {
    {
      const arr = tableauAnnonces(obj) || [];
      const offset = Number(u.searchParams.get('offset') || (obj.meta && obj.meta.offset) || 0) || 0;
      const total = obj.meta && typeof obj.meta.count === 'number' && sansFiltreVentes(u) ? obj.meta.count : null;
      const ventes = arr.slice(0, 200).map((e) => {
        const prod = e.product && typeof e.product === 'object' ? e.product : (e.item && typeof e.item === 'object' ? e.item : null);
        const pid = prod && prod.id != null ? String(prod.id) : (e.productId != null ? String(e.productId) : (e.product_id != null ? String(e.product_id) : ''));
        const sc = scalairesVente(e, source);
        const cv = colisVente(e); const sv = suiviAchat(e);
        const fi = ficheAnnonce(e);
        const titre = [typeof e.brandName === 'string' ? e.brandName.trim() : '', fi.titre].filter(Boolean).join(' ').slice(0, 140);
        // 5.600 (11 déc.) — QUELLE ACTION Vestiaire attend (`action.type` de « Mes ventes », vu dans la forme mesurée) : un
        // MOT machine seul (lettres, chiffres, _ . -, ≤ 40), jamais le titre ni l'adresse (`action.context.url`). Absent ⇒ ''.
        const actionVc = e.action && typeof e.action === 'object' && typeof e.action.type === 'string' && /^[A-Za-z][\w.-]{0,39}$/.test(e.action.type.trim()) ? e.action.type.trim() : '';
        // 5.677.0 (17 déc., stats-tous-sites) LA MARQUE, CHAMP À PART (`brandName` de la vente) : les statistiques la
        // lisent sans jamais la tirer du titre. Un nom court et propre (≤ 60), sinon rien.
        const marqueVc = typeof e.brandName === 'string' && /^[^<>{}]{1,60}$/.test(e.brandName.trim()) ? e.brandName.trim() : '';
        return { id: idDe(e), ...(marqueVc ? { marque: marqueVc } : {}), productId: /^[\w-]{1,40}$/.test(pid) ? pid : '', ref: refVente(e), etat: sc.etat, actionVc, date: sc.date, dateCle: sc.dateCle || '', montant: sc.montant, ...(sc.prixVente ? { prixVente: sc.prixVente } : {}), limite: cv.limite, etiquette: cv.etiquette, suivi: sv.suivi, transporteur: sv.transporteur, titre, photo: photoVc(e.imageUrl) || photoAnnonce(e) };
      }).filter((x) => /^[\w-]{1,40}$/.test(x.id));
      // La FORME d'une vente (noms de clés et types, jamais une valeur) : pour viser juste ensuite.
      const forme = arr.length ? cheminsDeCles(arr[0]).map(sansId).filter((c) => !PAS_ACHETEUR.test(c.split(':')[0])).slice(0, 120) : [];
      const trace = traceListeVentes(u, obj, arr.length);
      if (!listeConnue(obj, arr)) return { source, ventes: [], offset, total: null, lus: 0, forme: [], inconnu: formeInconnue(obj), moi: moiId, trace };
      return { source, ventes, offset, total, lus: arr.length, forme, moi: moiId, trace };
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TES MESSAGES (27 octobre, 5.238)
  // ══════════════════════════════════════════════════════════════════════════
  // Julien : « fais pareil pour les messages Vestiaire ». Même méthode : ce que
  // la page charge DÉJÀ, aucune requête de plus (§3).
  //   · Le COMPTEUR (mesuré le 26 oct. : `notification-feed-counter/v2` →
  //     `data.unseen.messages`, un nombre) : le nombre de messages non lus.
  //   · Une LISTE de conversations (`…/conversations`, `…/messages`, `…/inbox`,
  //     `…/threads` — jamais vue d'ici : reconnue à son chemin), jamais le
  //     support (`zendesk`, `partners`) ni le fil des notifications.
  // De chaque conversation, des SCALAIRES seulement : son identifiant, celui de
  // l'article, la référence `VRM-{n°}` lue sur l'ARTICLE, « non lu » (une clé
  // dont le NOM le dit), une date. ⚠️ JAMAIS le texte d'un message, ni le nom,
  // le pseudo ou la photo de l'autre personne (PAS_ACHETEUR écarte `message`,
  // `user`, `member`, `buyer`…). Et la page où la liste a été vue (sans les
  // identifiants) : c'est elle que VRM ouvre, jamais une adresse devinée.
  const CLE_NON_LU = /^(unread|isUnread|is_unread|unreadCount|unread_count|unreadMessages|unreadMessagesCount|unseen|unseenCount|hasUnread|has_unread|read|isRead|is_read|seen|isSeen)$/i;
  function nonLuDe(e) {
    for (const k of Object.keys(e || {}).slice(0, 80)) {
      if (!CLE_NON_LU.test(k)) continue;
      const v = e[k]; const lu = /^(is_?)?(read|seen|isRead|isSeen)$/i.test(k);
      if (typeof v === 'boolean') return lu ? !v : v;
      if (typeof v === 'number' && isFinite(v)) return lu ? v === 0 : v > 0;
    }
    return null;   // aucune clé qui le dise : « pas su »
  }
  function noteCompteur(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !/\/notification-feed-counter(\/v\d+)?\/?$/i.test(u.pathname)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      const un = obj && obj.data && obj.data.unseen;
      if (!un || typeof un.messages !== 'number' || !isFinite(un.messages) || un.messages < 0) return;
      post({ kind: 'vccompteur', messages: Math.floor(un.messages), moi: moiId });
    } catch (_) {}
  }
  function noteMessages(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url)) return;
      const ch = u.pathname;
      if (/zendesk|partners|notification|support|help/i.test(ch)) return;
      if (!/\/(conversations?|messages|messaging|inbox|threads?|chats?)\/?$/i.test(ch)) return;
      // 5.295 : `…/conversations/{id}/messages` est UN fil (`noteFil`), pas la liste.
      if (/\/(?:conversations?|threads?|chats?)\/[\w-]*\d[\w-]*\/messages\/?$/i.test(ch)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      const arr = tableauAnnonces(obj) || [];
      const offset = Number(u.searchParams.get('offset') || (obj.meta && obj.meta.offset) || 0) || 0;
      const total = obj.meta && typeof obj.meta.count === 'number' && sansFiltre(u) ? obj.meta.count : null;
      const conversations = arr.slice(0, 200).map((e) => {
        const prod = e.product && typeof e.product === 'object' ? e.product : (e.item && typeof e.item === 'object' ? e.item : null);
        const pid = prod && prod.id != null ? String(prod.id) : (e.productId != null ? String(e.productId) : (e.product_id != null ? String(e.product_id) : ''));
        // 5.295 : l'aperçu du dernier message (son TEXTE seulement, jamais son auteur nommé).
        const ap = apercuConv(e);
        return { id: String(e.id != null ? e.id : '').slice(0, 40), productId: /^[\w-]{1,40}$/.test(pid) ? pid : '', ref: refVente(e), nonLu: nonLuDe(e), date: scalairesVente(e).date, apercu: ap ? ap.t : '', apercuDeMoi: ap ? ap.deMoi : null };
      }).filter((x) => /^[\w-]{1,40}$/.test(x.id));
      for (const c of conversations) if (ID_CONV.test(c.id)) convsVues.add(c.id);
      const forme = arr.length ? cheminsDeCles(arr[0]).map(sansId).filter((c) => !PAS_ACHETEUR.test(c.split(':')[0])).slice(0, 120) : [];
      if (!listeConnue(obj, arr)) { post({ kind: 'vcmessages', conversations: [], offset, total: null, lus: 0, forme: [], inconnu: formeInconnue(obj), page: normChemin(sansId(location.pathname)), moi: moiId }); return; }
      post({ kind: 'vcmessages', conversations, offset, total, lus: arr.length, forme, complet: lotComplet('messages', u, total, conversations.map((x) => x.id)), page: normChemin(sansId(location.pathname)), moi: moiId });
    } catch (_) {}
  }

  // ══════════════════════════════════════════════════════════════════════════
  // TES ACHATS (27 octobre, 5.239)
  // ══════════════════════════════════════════════════════════════════════════
  // Julien : « fais pareil pour les achats Vestiaire ». Ce que la page charge
  // DÉJÀ, aucune requête de plus (§3). Mesuré le 26 oct. : seul le panier en
  // cours (`orders/current-light`, 204) a été vu — JAMAIS lu ici (un panier
  // n'est pas un achat). La liste de tes achats (`users/me/…orders|purchases|
  // bought…`, `/purchases`) n'a jamais été vue d'ici : reconnue à son chemin.
  // De chaque achat, des SCALAIRES seulement : son identifiant, celui de
  // l'article, le NOM de l'article (pour que tu le reconnaisses — jamais un
  // rapprochement, §5), un état, une date, un montant avec le nom de sa clé, et
  // le n° de suivi du colis avec son transporteur. ⚠️ JAMAIS le vendeur, ton
  // adresse, ton email, un message (PAS_ACHETEUR + vendeur).
  const PAS_ACHAT = /seller|vendor|shop|store|address|recipient|email|phone|message|user|member|customer|buyer|contact|payment|card|iban/i;
  const CLE_SUIVI = /^(trackingNumber|tracking_number|trackingCode|tracking_code|parcelNumber|parcel_number|shipmentNumber)$/i;
  const CLE_TRANSP = /^(carrier|carrierName|carrier_name|shippingCarrier|transporter)$/i;
  function nomArticle(prod) {
    if (!prod || typeof prod !== 'object') return '';
    const b = prod.brand && typeof prod.brand === 'object' ? prod.brand.name : prod.brand;
    const t = typeof prod.name === 'string' ? prod.name : (typeof prod.title === 'string' ? prod.title : '');
    return coupe([typeof b === 'string' ? b : '', t].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(), 80);
  }
  function suiviAchat(e) {
    const out = { suivi: '', transporteur: '' };
    const visite = (x, prof) => {
      if (!x || typeof x !== 'object' || prof > 3) return;
      for (const k of Object.keys(x).slice(0, 80)) {
        const v = x[k];
        if (PAS_ACHAT.test(k)) continue;
        if (!out.suivi && CLE_SUIVI.test(k) && (typeof v === 'string' || typeof v === 'number') && /^[A-Z0-9]{6,40}$/i.test(String(v))) out.suivi = String(v).toUpperCase();
        if (!out.transporteur && CLE_TRANSP.test(k)) { const t = typeof v === 'string' ? v : (v && typeof v.name === 'string' ? v.name : ''); if (/^[\w .&'-]{1,30}$/.test(t)) out.transporteur = t; }
        if (v && typeof v === 'object' && !Array.isArray(v)) visite(v, prof + 1);
      }
    };
    visite(e, 0);
    return out;
  }
  function scalairesAchat(e) {
    // Les scalaires de la vente, mais sans jamais descendre chez le vendeur.
    const propre = {};
    for (const k of Object.keys(e || {}).slice(0, 80)) if (!PAS_ACHAT.test(k)) propre[k] = e[k];
    return scalairesVente(propre);
  }
  // 5.365 : une liste d'ACHATS d'après son CHEMIN.
  function estListeAchats(u) {
    const ch = u.pathname;
    if (/current|cart|basket|checkout|sales|sold|awaiting-shipping|selling/i.test(ch)) return false;
    // 5.608 (11 déc., Julien : « absolument tout voir », mesuré dans `vc_recon` le 11 déc.) : la page « Mes achats » demande
    // `ots/orders` (le pendant de `ots/sales`, MÊME hôte apiv2) — jamais reconnue jusqu'ici, aucun achat Vestiaire n'était rangé.
    return /\/users\/me\/[\w-]*(orders|purchases|bought|buyings?)[\w-]*\/?$/i.test(ch) || /\/purchases\/?$/i.test(ch) || /^\/(?:v\d+\/)?ots\/orders\/?$/i.test(ch);
  }
  function noteAchats(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !estListeAchats(u)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      noterModeleImport('achats', u);
      post(Object.assign({ kind: 'vcachats' }, paquetAchats(u, obj)));
    } catch (_) {}
  }
  function paquetAchats(u, obj) {
    {
      const arr = tableauAnnonces(obj) || [];
      const offset = Number(u.searchParams.get('offset') || (obj.meta && obj.meta.offset) || 0) || 0;
      const total = obj.meta && typeof obj.meta.count === 'number' && sansFiltre(u) ? obj.meta.count : null;
      const achats = arr.slice(0, 200).map((e) => {
        const prod = e.product && typeof e.product === 'object' ? e.product : (e.item && typeof e.item === 'object' ? e.item : null);
        const pid = prod && prod.id != null ? String(prod.id) : (e.productId != null ? String(e.productId) : (e.product_id != null ? String(e.product_id) : ''));
        const sc = scalairesAchat(e); const sv = suiviAchat(e);
        // 5.608 : une rangée de `ots/orders` a la forme de `ots/sales` (`productId`, `productName`, `brandName`, `imageUrl`,
        // `orderConfirmationDate` — forme de `ots/sales` mesurée ; celle d'`ots/orders` pas encore vue PLEINE) : son identité est
        // l'identifiant de l'ARTICLE acheté (aucun `id` à part). La photo : seulement une adresse d'images.vestiairecollective.com.
        const idA = e.id != null ? String(e.id) : (e.orderId != null ? String(e.orderId) : (pid && e.id == null ? pid : ''));
        const nomOts = coupe([typeof e.brandName === 'string' ? e.brandName : '', typeof e.productName === 'string' ? e.productName : ''].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim(), 80);
        const ph = typeof e.imageUrl === 'string' && /^https:\/\/images\.vestiairecollective\.com\/[^\s"'<>\\]{1,300}$/i.test(e.imageUrl) ? e.imageUrl : '';
        const dOts = typeof e.orderConfirmationDate === 'string' && dateLue(e.orderConfirmationDate.slice(0, 30)) ? e.orderConfirmationDate.slice(0, 30) : '';
        return { id: idA.slice(0, 40), productId: /^[\w-]{1,40}$/.test(pid) ? pid : '', nom: nomArticle(prod) || nomOts, etat: sc.etat || (typeof e.status === 'string' && /^[\w .:-]{1,40}$/.test(e.status) ? e.status : ''), date: sc.date || dOts, montant: sc.montant, suivi: sv.suivi, transporteur: sv.transporteur, photo: ph };
      }).filter((x) => /^[\w-]{1,40}$/.test(x.id));
      const forme = arr.length ? cheminsDeCles(arr[0]).map(sansId).filter((c) => !PAS_ACHAT.test(c.split(':')[0])).slice(0, 120) : [];
      if (!listeConnue(obj, arr)) return { achats: [], offset, total: null, lus: 0, forme: [], inconnu: formeInconnue(obj), page: normChemin(sansId(location.pathname)), moi: moiId };
      return { achats, offset, total, lus: arr.length, forme, page: normChemin(sansId(location.pathname)), moi: moiId };
    }
  }

  // ══════════════════════════════════════════════════════════════════════════
  // L'HISTORIQUE VESTIAIRE (11 nov., 5.365) — « tout l'historique, comme Vinted »
  // ══════════════════════════════════════════════════════════════════════════
  // Le MODÈLE : l'adresse EXACTE d'une page de « Mes ventes » / « Mes achats » que
  // la page a elle-même demandée, sans filtre (`sansFiltre`), et qui porte un
  // paramètre de pagination que VESTIAIRE a mis (`offset` + `limit`, ou `page`).
  // Jamais une adresse devinée, jamais un paramètre ajouté : sans pagination vue,
  // rien n'est importé (le fond dit « va à la page 2 une fois »).
  // L'ORDRE `importpage` vient du fond seulement (vc.js) : une page du modèle,
  // au nom du compte de CETTE page (`moiId`), lue par `origFetch` (pas la
  // capture : la lecture est rendue au fond, qui la range et SAIT si la base l'a
  // prise). Des GET seulement.
  const PAGINE = (u) => { const p = u.searchParams; const n = (k) => p.has(k) && /^\d{1,6}$/.test(p.get(k)); return (n('offset') && (n('limit') || n('per_page') || n('perPage') || n('pageSize'))) || n('page'); };
  const modelesVus = new Set();
  function noterModeleImport(quoi, u) {
    try {
      if (!sansFiltre(u) || !PAGINE(u) || !/^apiv2\./i.test(u.hostname) && !/(^|\.)vestiairecollective\.com$/i.test(u.hostname)) return;
      if (!moiId) return;
      const cle = quoi + '|' + moiId + '|' + u.href;
      if (modelesVus.has(cle)) return; modelesVus.add(cle);
      post({ kind: 'vcimportmodele', quoi, url: u.href.slice(0, 600), moi: moiId });
    } catch (_) {}
  }
  let importEnCours = false;
  try { surOrdreVc(async (event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'importpage') return;
    const jeton = String(d.jeton || '');
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    const fin = (o) => post(Object.assign({ kind: 'vcimportresultat', jeton }, o));
    if (window.top !== window || !/(^|\.)vestiairecollective\.com$/i.test(location.hostname)) return fin({ statut: 0, erreur: 'pas-vestiaire' });
    let u; try { u = new URL(String(d.url || '')); } catch (_) { return fin({ statut: 0, erreur: 'adresse' }); }
    const quoi = d.quoi === 'achats' ? 'achats' : (d.quoi === 'ventes' ? 'ventes' : '');
    if (u.protocol !== 'https:' || u.username || u.password || !DE_VC(u.href) || !sansFiltre(u) || !PAGINE(u)
      || !quoi || (quoi === 'ventes' ? sourceVentes(u) !== 'ventes' : !estListeAchats(u))) return fin({ statut: 0, erreur: 'adresse' });
    if (!moiId || String(d.compte || '') !== moiId) return fin({ statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });
    if (importEnCours) return fin({ statut: 0, erreur: 'en-cours' });
    importEnCours = true;
    try {
      const h = {};
      for (const [k, v] of Object.entries(entetesApi || {})) if (!ENTETES_INTERDITS.test(k)) h[k] = v;
      h.accept = h.accept || 'application/json';
      let statut = 0, texte = '';
      try {
        const res = await origFetch.call(window, u.href, { method: 'GET', credentials: 'include', headers: h });
        statut = Number(res.status) || 0;
        if (statut >= 200 && statut < 300) texte = String(await res.text());
      } catch (e) { return fin({ statut: 0, erreur: 'reseau' }); }
      if (!(statut >= 200 && statut < 300)) return fin({ statut });
      let obj = null; try { obj = JSON.parse(texte); } catch (_) {}
      if (!obj || typeof obj !== 'object') return fin({ statut, paquet: { inconnu: ['(pas du json)'] }, moi: moiId });
      const paquet = quoi === 'ventes' ? paquetVentes(u, obj, 'ventes') : paquetAchats(u, obj);
      fin({ statut, quoi, paquet, moi: moiId });
    } finally { importEnCours = false; }
  }); } catch (_) {}

  // ══════════════════════════════════════════════════════════════════════════
  // 5.590 (9 déc.) — LA VEILLE DES VENTES À LA VISITE
  // ══════════════════════════════════════════════════════════════════════════
  // Julien vend un sac sur Vestiaire : la vente n'était lue que s'il ouvrait « Mes ventes » (mesuré : visites du 4 déc. sans
  // relecture des ventes, la vente du 9 déc. absente). Le MODÈLE : l'adresse EXACTE d'une liste de ventes (`ots/sales…`) et
  // d'une frise vendeur (`contents/timeline/seller?product=…`) que la PAGE a elle-même demandées (jamais une adresse devinée) ;
  // le fond les garde PAR COMPTE et, à une visite suivante de vestiairecollective.com sur CE compte, demande à CETTE page de
  // relire la liste (et la frise d'une vente en cours : son bordereau) — GET seulement, dans le budget de LECTURE, une à la
  // fois. La réponse passe par les MÊMES capteurs (`noteVentes`, `noteTimeline`) : aucune règle de rangement neuve.
  const modelesVeilleVus = new Set();
  function noterModeleVeille(quoi, u) {
    try {
      if (!moiId || window.top !== window) return;
      if (u.protocol !== 'https:' || u.username || u.password || !/^apiv2\./i.test(u.hostname) || !DE_VC(u.href)) return;
      const cle = quoi + '|' + moiId + '|' + (quoi === 'suivi' ? '' : u.href);
      if (modelesVeilleVus.has(cle)) return; modelesVeilleVus.add(cle);
      post({ kind: 'vcveillemodele', quoi, url: u.href.slice(0, 600), moi: moiId });
    } catch (_) {}
  }
  const estSuiviVc = (u) => /\/contents\/timeline\/seller\/?$/i.test(u.pathname) && /^\d{3,15}$/.test(String(u.searchParams.get('product') || ''));
  let veilleEnCours = false;
  try { surOrdreVc(async (event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'veillepage') return;
    const jeton = String(d.jeton || '');
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    const fin = (o) => post(Object.assign({ kind: 'vcveilleresultat', jeton }, o));
    if (window.top !== window || !/(^|\.)vestiairecollective\.com$/i.test(location.hostname)) return fin({ statut: 0, erreur: 'pas-vestiaire' });
    let u; try { u = new URL(String(d.url || '')); } catch (_) { return fin({ statut: 0, erreur: 'adresse' }); }
    const quoi = d.quoi === 'suivi' ? 'suivi' : (d.quoi === 'ventes' ? 'ventes' : '');
    if (u.protocol !== 'https:' || u.username || u.password || !/^apiv2\./i.test(u.hostname) || !DE_VC(u.href) || !quoi
      || (quoi === 'ventes' ? !sourceVentes(u) : !estSuiviVc(u))) return fin({ statut: 0, erreur: 'adresse' });
    if (!moiId || String(d.compte || '') !== moiId) return fin({ statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });
    if (veilleEnCours) return fin({ statut: 0, erreur: 'en-cours' });
    veilleEnCours = true;
    try {
      const h = {};
      for (const [k, v] of Object.entries(entetesApi || {})) if (!ENTETES_INTERDITS.test(k)) h[k] = v;
      h.accept = h.accept || 'application/json';
      let statut = 0, texte = '', ct = '';
      try {
        const res = await origFetch.call(window, u.href, { method: 'GET', credentials: 'include', headers: h });
        statut = Number(res.status) || 0; ct = String((res.headers && res.headers.get && res.headers.get('content-type')) || '');
        if (statut >= 200 && statut < 300) texte = String(await res.text());
      } catch (_) { return fin({ statut: 0, erreur: 'reseau' }); }
      if (!(statut >= 200 && statut < 300)) return fin({ statut });
      if (!/json/i.test(ct)) return fin({ statut, erreur: 'forme' });
      if (quoi === 'suivi') { noteTimeline(u.href, texte); return fin({ statut, quoi }); }
      noteVentes(u.href, texte, 'relue');
      let obj = null; try { obj = JSON.parse(texte); } catch (_) {}
      const pq = obj && typeof obj === 'object' ? paquetVentes(u, obj, sourceVentes(u)) : null;
      const ventes = pq && Array.isArray(pq.ventes) ? pq.ventes.slice(0, 60).map((x) => ({ productId: x.productId || '', etat: String(x.etat || '').slice(0, 40), etiquette: x.etiquette === true ? true : (x.etiquette === false ? false : null) })) : null;
      return fin({ statut, quoi, ventes, inconnu: !!(pq && pq.inconnu) });
    } finally { veilleEnCours = false; }
  }); } catch (_) {}

  // ══════════════════════════════════════════════════════════════════════════
  // LE COMPTE OUVERT, TES CONVERSATIONS EN CLAIR, ET RÉPONDRE SUR SON CLIC
  // (31 octobre, 5.295)
  // ══════════════════════════════════════════════════════════════════════════
  // Julien : « au moins pouvoir lire les messages et écrire aux personnes, sans
  // forcément automatiser ». Toujours la même méthode : ce que la page charge
  // DÉJÀ, aucune requête de plus (§3). ⚠️ Aucune de ces réponses n'a jamais été
  // vue d'ici (seuls `notification-feed-counter/v2`, `users/me/product-listings`,
  // `users/me/awaiting-shipping-items`, `orders/current-light`, `deposit/*` et
  // le support `partners/zendesk/conversations` l'ont été) : chacune est
  // reconnue à son CHEMIN et à des noms de clés qui disent ce qu'ils portent ;
  // autre chose ⇒ rien (« pas su »), et sa FORME (clés + types) part avec pour
  // viser juste ensuite.
  //   · LE COMPTE (`/users/me`) : son identifiant seulement — `data.id` (la
  //     forme des réponses de l'API v2, `{meta, data}`) ou `id` à la racine.
  //     Il dit QUEL compte Vestiaire est ouvert dans CET onglet (le fond le
  //     tient par onglet) et qui a écrit un message (`deMoi`).
  //   · UN FIL (`…/conversations/{id}` ou `…/conversations/{id}/messages`) : le
  //     TEXTE des messages (une clé body/text/content/message), leur date, et
  //     s'ils sont DE TOI (une clé booléenne qui le dit, ou l'auteur = le
  //     compte ouvert ; sinon `null`). ⚠️ JAMAIS le nom, le pseudo, la photo
  //     ni l'adresse de l'autre personne.
  //   · LA LISTE (5.238, `noteMessages`) gagne l'aperçu du dernier message.
  //   · RÉPONDRE : rien ne part à l'aveugle. L'adresse et la forme du corps
  //     s'APPRENNENT quand TU envoies un message toi-même sur la page (une
  //     écriture 2xx sur un chemin de conversation) : la « recette » garde la
  //     méthode, l'hôte, le chemin avec l'identifiant de la conversation remis
  //     en `{conv}`, la clé du texte, les autres clés et leurs valeurs SI ce
  //     sont des mots (`"type": "message"`), et les NOMS des en-têtes — jamais
  //     une valeur d'en-tête, jamais ton texte. Une recette qui demanderait de
  //     deviner (deux identifiants, une valeur inconnue, une conversation jamais
  //     vue dans cet onglet) est notée « pas rejouable », avec sa raison.
  //     VRM ne la rejoue que sur TON clic, depuis cet onglet, avec les en-têtes
  //     que la page elle-même vient d'envoyer (gardés en MÉMOIRE ici, jamais
  //     transmis) — exactement la requête qu'aurait faite la page.
  let moiId = '';
  const convsVues = new Set();
  let entetesApi = null;
  const ID_CONV = /^(?=[\w-]*\d)[\w-]{3,40}$/;
  const PAS_FIL = /zendesk|partners|notification|support|help|report|block|signal/i;
  // 5.586 (9 déc.) — LA PHOTO DE PROFIL DU COMPTE DE CE DOCUMENT (et de lui seul : `data.id` = `moiId`), lue sur ce que la page
  // a chargé : `users/profile/{id}`, `users/{id}`, `users/me` (`{ data: { id, picture: { path } } }`, MESURÉ le 9 déc.) et la
  // requête `user.user` de `__NEXT_DATA__` (`picture.path`, même forme). Le chemin `/profil/…` vit sous images.vestiairecollective.com ;
  // « missing_avatar » (pas de photo) ou une autre forme ⇒ rien ne part. Jamais la photo d'une autre personne.
  const avatarsVcVus = new Set();
  // 5.608 (11 déc., Julien : « la photo de profil de son compte, toujours pas ») — MESURÉ dans `vc_recon` le 11 déc. : la photo
  // n'était JAMAIS rangée (`profils_sites` absente de la base) : la page « Mes ventes » ne demande ni `users/me` ni `users/{id}` du
  // compte, et la requête `user.user` de la page n'a pas été vue portant `picture.path`. La page du vendeur demande `seller/stats`
  // (`data.userInfo.{id,username,picture}`, forme MESURÉE le 2 nov.) : son `userInfo` est le compte connecté — lu ici, seulement
  // si son `id` est celui du document. Une photo redimensionnée (`images.vestiairecollective.com/…/profil/…`) est acceptée.
  // Le PSEUDO (`username`, public : celui que voient les acheteurs) part avec la photo — jamais le prénom, l'e-mail, l'adresse.
  function avatarVcDe(d) {
    const p = d && typeof d === 'object' && d.picture && typeof d.picture === 'object' ? d.picture.path : (d && typeof d.picture === 'string' ? d.picture : (d && typeof d.picturePath === 'string' ? d.picturePath : ''));
    let v = typeof p === 'string' ? p.trim() : '';
    if (!v || /missing_avatar|default_avatar|avatar_default/i.test(v)) return '';
    if (/^\/?profil\/[\w.-]{1,120}$/.test(v)) v = 'https://images.vestiairecollective.com/' + v.replace(/^\//, '');
    return /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/i.test(v) ? v : '';
  }
  function posterAvatarVc(d) {
    if (!moiId || !d || typeof d !== 'object' || Array.isArray(d) || String(d.id == null ? '' : d.id) !== moiId) return;
    const url = avatarVcDe(d), nom = pseudoVcDe(d);
    if (!url && !nom) return;
    if (avatarsVcVus.has(moiId + '|' + url + '|' + nom)) return;
    avatarsVcVus.add(moiId + '|' + url + '|' + nom);
    post({ kind: 'vcavatar', id: moiId, url, nom });
  }
  function pseudoVcDe(d) {
    const u = d && typeof d === 'object' && typeof d.username === 'string' ? d.username.trim() : '';
    return /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,39}$/u.test(u) ? u : '';
  }
  function noteAvatarVc(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url)) return;
      const profil = /^\/(?:v\d+\/)?users\/(?:profile\/)?(?:me|\d{1,15})\/?$/i.test(u.pathname);
      const stats = /^\/(?:v\d+\/)?seller\/stats\/?$/i.test(u.pathname);
      if (!profil && !stats) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      const d = obj && obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data) ? obj.data : obj;
      posterAvatarVc(stats ? (d && d.userInfo && typeof d.userInfo === 'object' ? d.userInfo : null) : d);
    } catch (_) {}
  }
  // 5.610 (11 déc., vestiaire-egalite) — LA PHOTO DE PROFIL DES PERSONNES QUI TE PARLENT, par leur IDENTIFIANT Vestiaire, lue
  // dans ce que la page a DÉJÀ reçu (aucune requête de VRM) ; formes MESURÉES le 11 déc. :
  //   · la cloche (`notification-feed`, `…/v2`) : `data[].profileLink.path` = « /membres/profil-{id}.shtml » et
  //     `data[].profilePicture.url` (la photo de CETTE personne) — pas de pseudo pris ici (le nom affiché n'est pas prouvé le sien) ;
  //   · une conversation (`chat/channel/…`) : `data.buyer.{id, username, picture.path}` (l'autre personne ; `seller` = toi, ignoré) ;
  //   · les offres (`…/negotiations`) : `buyer.{id, username, picture.path}` quand l'id y est.
  // « missing_avatar » ⇒ `photo: ''` dit (pas de photo : l'app montre ses initiales). Jamais le compte lui-même ; jamais un nom
  // réel, un e-mail, une adresse. Un identifiant qui n'a pas la forme ⇒ rien.
  const personnesVcVues = new Map();
  function photoPersonneVc(p) {
    let v = typeof p === 'string' ? p.trim() : '';
    if (!v) return null;
    if (/missing_avatar|default_avatar|avatar_default/i.test(v)) return '';
    if (/^\/?profil\/[\w.-]{1,120}$/.test(v)) v = 'https://images.vestiairecollective.com/' + v.replace(/^\//, '');
    return /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/i.test(v) ? v : null;
  }
  function personneVcDe(id0, photo0, pseudo0) {
    const id = typeof id0 === 'string' || typeof id0 === 'number' ? String(id0) : '';
    if (!/^\d{3,12}$/.test(id) || (moiId && id === String(moiId))) return null;
    const photo = photoPersonneVc(photo0);
    const ps = typeof pseudo0 === 'string' ? pseudo0.trim() : '';
    const pseudo = /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,39}$/u.test(ps) ? ps : '';
    if (photo == null && !pseudo) return null;
    return { id, ...(photo != null ? { photo } : {}), ...(pseudo ? { pseudo } : {}) };
  }
  function notePersonnesVc(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url)) return;
      const cloche = /\/notification-feed(?:\/v\d+)?\/?$/i.test(u.pathname);
      const canal = /\/chat\/channel(?:\/[\w-]{0,60})?\/?$/i.test(u.pathname);
      const negos = /\/negotiations\/?$/i.test(u.pathname);
      if (!cloche && !canal && !negos) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      const d = obj && typeof obj === 'object' ? obj.data : null;
      const out = [];
      const pic = (b) => (b && b.picture && typeof b.picture === 'object' ? b.picture.path : (b && typeof b.picturePath === 'string' ? b.picturePath : ''));
      if (cloche && Array.isArray(d)) {
        for (const e of d.slice(0, 200)) {
          const m = e && e.profileLink && typeof e.profileLink.path === 'string' ? /^\/membres\/profil-(\d{3,12})\.shtml$/.exec(e.profileLink.path) : null;
          const ph = e && e.profilePicture && typeof e.profilePicture === 'object' ? (e.profilePicture.url || e.profilePicture.path) : '';
          const p = m ? personneVcDe(m[1], ph, '') : null; if (p) out.push(p);
        }
      } else if (canal && d && typeof d === 'object') {
        for (const c of (Array.isArray(d) ? d : [d]).slice(0, 100)) { const b = c && c.buyer; const p = b ? personneVcDe(b.id, pic(b), b.username) : null; if (p) out.push(p); }
      } else if (negos && d) {
        for (const c of (Array.isArray(d) ? d : [d]).slice(0, 100)) { const b = c && c.buyer; const p = b ? personneVcDe(b.id, pic(b), b.username) : null; if (p) out.push(p); }
      }
      const neufs = out.filter((p) => { const k = p.id + '|' + (p.photo == null ? '?' : p.photo) + '|' + (p.pseudo || ''); if (personnesVcVues.get(p.id) === k) return false; personnesVcVues.set(p.id, k); return true; });
      if (neufs.length) post({ kind: 'vcpersonnes', personnes: neufs.slice(0, 200), moi: moiId });
    } catch (_) {}
  }
  function noteMoi(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !/^\/(?:v\d+\/)?users\/me\/?$/i.test(u.pathname)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
      const d = obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data) ? obj.data : null;
      if (d && d.type != null && !/user|member|account|profile/i.test(String(d.type))) return;
      const brut = d ? d.id : obj.id;
      if (!(typeof brut === 'string' || typeof brut === 'number')) return;
      const id = String(brut);
      if (!/^[\w-]{1,40}$/.test(id)) return;
      moiId = id; moiSource = 'users/me';
      post({ kind: 'vcmoi', id, forme: cheminsDeCles(obj).map(sansId).slice(0, 80) });
    } catch (_) {}
  }
  const CLE_TEXTE_MSG = /^(body|text|content|message|messageText|message_text|msg)$/i;
  const CLE_MOI_MSG = /^(isMine|is_mine|mine|fromMe|from_me|isOwn|is_own|own|sentByMe|sent_by_me|isSender|is_sender|outgoing|isOutgoing|is_outgoing)$/i;
  const CLE_AUTEUR_ID = /^(senderId|sender_id|authorId|author_id|fromId|from_id|userId|user_id|ownerId|owner_id)$/i;
  const CLE_AUTEUR = /^(sender|author|from|user|owner|createdBy|created_by)$/i;
  const CLE_DATE_MSG = /^(createdAt|created_at|sentAt|sent_at|date|timestamp|time|updatedAt|updated_at)$/i;
  const propreTexte = (s, max) => coupe(String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, ' ').replace(/[ \t]+/g, ' ').trim(), max || 2000);
  function texteMsg(e, prof) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || (prof || 0) > 1) return '';
    for (const k of Object.keys(e).slice(0, 60)) {
      if (!CLE_TEXTE_MSG.test(k)) continue;
      const v = e[k];
      if (typeof v === 'string' && v.trim()) return propreTexte(v);
      if (v && typeof v === 'object') { const t = texteMsg(v, (prof || 0) + 1); if (t) return t; }
    }
    return '';
  }
  function deMoiMsg(e) {
    for (const k of Object.keys(e || {}).slice(0, 60)) {
      if (CLE_MOI_MSG.test(k) && typeof e[k] === 'boolean') return e[k];
      if (/^direction$/i.test(k) && typeof e[k] === 'string') { if (/^(out|outgoing|sent)$/i.test(e[k])) return true; if (/^(in|incoming|received)$/i.test(e[k])) return false; }
    }
    if (!moiId) return null;
    let auteur = null;
    for (const k of Object.keys(e || {}).slice(0, 60)) {
      const v = e[k];
      if (CLE_AUTEUR_ID.test(k) && (typeof v === 'string' || typeof v === 'number')) { auteur = String(v); break; }
      if (CLE_AUTEUR.test(k) && v && typeof v === 'object' && (typeof v.id === 'string' || typeof v.id === 'number')) { auteur = String(v.id); break; }
    }
    return auteur == null ? null : auteur === moiId;
  }
  function dateMsg(e) {
    for (const k of Object.keys(e || {}).slice(0, 60)) {
      if (!CLE_DATE_MSG.test(k)) continue;
      const v = e[k];
      if (typeof v === 'string' && /\d{4}-\d{2}-\d{2}/.test(v) && isFinite(Date.parse(v))) return new Date(Date.parse(v)).toISOString();
      if (typeof v === 'number' && v > 1.5e9) { const ms = v < 1e12 ? v * 1000 : v; if (ms < Date.now() + 86400000) return new Date(ms).toISOString(); }
    }
    return '';
  }
  function tableauMessages(obj) {
    const cands = [];
    const visite = (x, prof) => {
      if (!x || typeof x !== 'object' || prof > 4) return;
      if (Array.isArray(x)) { const n = x.filter((e) => texteMsg(e)).length; if (n) cands.push([n, x]); for (const e of x.slice(0, 5)) visite(e, prof + 1); return; }
      for (const k of Object.keys(x).slice(0, 60)) visite(x[k], prof + 1);
    };
    visite(obj, 0);
    return (cands.sort((a, b) => b[0] - a[0])[0] || [0, null])[1];
  }
  function noteFil(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || PAS_FIL.test(u.pathname)) return;
      const m = /\/(?:conversations?|threads?|chats?)\/([\w-]{3,40})(?:\/messages)?\/?$/i.exec(u.pathname);
      if (!m || !ID_CONV.test(m[1])) return;
      const conv = m[1];
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      const arr = tableauMessages(obj) || [];
      const messages = arr.slice(0, 200).map((e) => {
        const id = e && (typeof e.id === 'string' || typeof e.id === 'number') && /^[\w-]{1,40}$/.test(String(e.id)) ? String(e.id) : '';
        return { id, t: texteMsg(e), deMoi: deMoiMsg(e), at: dateMsg(e) };
      }).filter((x) => x.t);
      const racine = obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data) ? obj.data : obj;
      const prod = racine.product && typeof racine.product === 'object' ? racine.product : (racine.item && typeof racine.item === 'object' ? racine.item : null);
      const pid = prod && prod.id != null ? String(prod.id) : (racine.productId != null ? String(racine.productId) : '');
      convsVues.add(conv);
      const forme = arr.length ? cheminsDeCles(arr[0]).map(sansId).filter((c) => !/name|pseudo|avatar|picture|photo|email|phone|address/i.test(c.split(':')[0])).slice(0, 80) : [];
      post({ kind: 'vcfil', conv, productId: /^[\w-]{1,40}$/.test(pid) ? pid : '', ref: refVente(racine), messages, lus: arr.length, forme, moi: moiId, page: normChemin(sansId(location.pathname)) });
    } catch (_) {}
  }
  const CLE_APERCU = /^(lastMessage|last_message|latestMessage|latest_message|preview|lastMessagePreview|last_message_preview|snippet)$/i;
  function apercuConv(e) {
    for (const k of Object.keys(e || {}).slice(0, 80)) {
      if (!CLE_APERCU.test(k)) continue;
      const v = e[k];
      if (typeof v === 'string' && v.trim()) return { t: propreTexte(v, 160), deMoi: null };
      if (v && typeof v === 'object' && !Array.isArray(v)) { const t = texteMsg(v); if (t) return { t: coupe(t, 160), deMoi: deMoiMsg(v) }; }
    }
    return null;
  }

  // ══════════════════════════════════════════════════════════════════════════
  // 5.317 (3 nov.) — LA MESSAGERIE VESTIAIRE PASSE PAR « STREAM »
  // ══════════════════════════════════════════════════════════════════════════
  // Julien (3 nov., 10 h 02) : « les messages Vestiaire ne marchent pas, ils ne
  // sont pas captés, même avec la dernière extension ». MESURÉ dans ce que la
  // 5.315/5.316 a gardé chez lui (noms de clés et hôtes, lecture seule) :
  //   · la page `/chat/` charge `apiv2…/chat/user/token` ⇒ `{ userToken: {
  //     provider: 'stream' } }` puis `POST apiv2…/chat/channel/` ⇒ `{ id:
  //     '{acheteur}-{article}', type: 'chat_channel', product: '{article}' }` ;
  //   · les conversations et leurs messages viennent ENSUITE d'un autre hôte,
  //     `chat.stream-chat.com` (relevé 14 fois dans `vc_recon.hotes`) — un
  //     service de messagerie (Stream Chat) que la page appelle elle-même ;
  //   · `vc-inject` ne lisait QUE les réponses de vestiairecollective.com : aucune
  //     conversation, aucun fil n'a jamais été rangé (`vc_fil_*` : 0 ligne) ;
  //   · la seule LISTE sur vestiairecollective.com est le fil des notifications
  //     `notification-feed?category=messages` (une carte par conversation :
  //     `productLink.meta.data.id` = la conversation, `lastChatMessage`,
  //     `date`, `status`, `senderId`, `productTitle`, `productPicture`) — que
  //     `noteMessages` écartait exprès (« jamais le fil des notifications »).
  // ⇒ On lit, toujours SANS aucune requête de plus (ce que la page charge déjà) :
  //   · les réponses REST de Stream que la page reçoit (`POST /channels` = la
  //     liste, `POST /channels/{type}/{id}/query` = une conversation ouverte,
  //     `POST …/message` = un message que TU viens d'envoyer) : par conversation
  //     son identifiant, l'article, « non lu » (la ligne `read` du compte
  //     ouvert), et ses messages (texte, date, « de toi ») — JAMAIS un nom, un
  //     pseudo ni une photo de personne ;
  //   · le compte ouvert : Stream reçoit `user_id` dans l'adresse de CHAQUE
  //     requête de la page (le compte pour lequel Vestiaire a délivré le jeton) —
  //     seulement s'il a la forme d'un identifiant Vestiaire (des chiffres), et
  //     jamais à la place d'un `/users/me` lu dans ce document ;
  //   · le fil des notifications « messages » : une conversation par carte, le
  //     titre et la photo de l'ARTICLE (jamais ceux de la personne).
  // Aucune permission ajoutée : c'est la page qui parle à Stream, on regarde ses
  // réponses ; le fond de l'extension n'appelle jamais Stream.
  // 5.412 — LA CONVERSATION OUVERTE dans cette page : la dernière que la page a chargée chez sa messagerie
  // (`…/channels/{type}/{id}/query`) ou ouverte chez Vestiaire (`POST /chat/channel/`). vc-ecrire.js la demande
  // avant d'écrire (le bon destinataire, par identifiant) ; rien ne sort de ce navigateur.
  let convOuverte = '', convOuverteAt = 0;
  try { surOrdreVc((event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'convouverte' || typeof d.jeton !== 'string') return;
    post({ kind: 'vcconvouverte', jeton: d.jeton.slice(0, 64), conv: convOuverte, at: convOuverteAt, moi: moiId });
  }); } catch (_) {}
  const DE_STREAM = (url) => { try { const u = new URL(url, location.origin); return u.protocol === 'https:' && /(^|\.)(stream-chat\.com|stream-io-api\.com)$/i.test(u.hostname); } catch (_) { return false; } };
  let moiSource = '';
  function noteMoiStream(url) {
    try {
      if (!DE_STREAM(url)) return;
      const id = new URL(url, location.origin).searchParams.get('user_id') || '';
      if (!/^\d{3,15}$/.test(id)) return;
      if (moiId && moiSource !== 'stream') return;   // `/users/me` lu dans ce document fait foi
      if (moiId === id) return;
      moiId = id; moiSource = 'stream';
      post({ kind: 'vcmoi', id, source: 'stream', forme: [] });
    } catch (_) {}
  }
  const CANAL_ARTICLE = /^\d{3,15}-(\d{3,15})$/;    // mesuré : « {acheteur}-{article} »
  const idCanal = (ch) => {
    if (!ch || typeof ch !== 'object') return '';
    const id = typeof ch.id === 'string' || typeof ch.id === 'number' ? String(ch.id) : (typeof ch.cid === 'string' ? ch.cid.split(':').pop() : '');
    return ID_CONV.test(id) ? id : '';
  };
  const articleCanal = (ch, conv) => {
    for (const k of ['product', 'productId', 'product_id']) {
      const v = ch && ch[k];
      if ((typeof v === 'string' || typeof v === 'number') && /^\d{3,15}$/.test(String(v))) return String(v);
      if (v && typeof v === 'object' && (typeof v.id === 'string' || typeof v.id === 'number') && /^\d{3,15}$/.test(String(v.id))) return String(v.id);
    }
    const m = CANAL_ARTICLE.exec(conv || ''); return m ? m[1] : '';
  };
  const SANS_PERSONNE = /name|pseudo|avatar|image|picture|photo|email|phone|address|bio|language|country|city/i;
  // Un message Stream : son texte (`text`), sa date, son auteur comparé au compte
  // ouvert. Un message supprimé ou sans texte (photo seule) ne passe pas.
  function messageStream(e) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
    if (e.type === 'deleted' || e.deleted_at) return null;
    const t = typeof e.text === 'string' && e.text.trim() ? propreTexte(e.text) : '';
    if (!t) return null;
    const id = (typeof e.id === 'string' || typeof e.id === 'number') && /^[\w-]{1,40}$/.test(String(e.id)) ? String(e.id) : '';
    const auteur = e.user && typeof e.user === 'object' && (typeof e.user.id === 'string' || typeof e.user.id === 'number') ? String(e.user.id) : (typeof e.user_id === 'string' ? e.user_id : '');
    return { id, t, deMoi: moiId && auteur ? auteur === moiId : null, at: dateMsg(e) };
  }
  // « Non lu » : la ligne `read` du COMPTE OUVERT (`unread_messages`) ; compte
  // pas su, ou aucune ligne ⇒ `null` (pas su), jamais « lu ».
  function nonLuStream(etat) {
    if (!moiId || !etat || !Array.isArray(etat.read)) return null;
    for (const r of etat.read.slice(0, 50)) {
      const u = r && r.user && (typeof r.user.id === 'string' || typeof r.user.id === 'number') ? String(r.user.id) : (r && typeof r.user_id === 'string' ? r.user_id : '');
      if (u !== moiId) continue;
      const n = r.unread_messages;
      return typeof n === 'number' && isFinite(n) ? n > 0 : null;
    }
    return null;
  }
  function etatCanalStream(etat) {
    if (!etat || typeof etat !== 'object' || Array.isArray(etat) || !etat.channel || typeof etat.channel !== 'object') return null;
    const conv = idCanal(etat.channel);
    if (!conv) return null;
    const messages = Array.isArray(etat.messages) ? etat.messages.slice(-200).map(messageStream).filter(Boolean) : null;
    const dernier = messages && messages.length ? messages[messages.length - 1] : null;
    const ch = etat.channel;
    const date = dernier && dernier.at ? dernier.at : dateMsg({ date: ch.last_message_at || ch.updated_at || '' });
    return { conv, productId: articleCanal(ch, conv), nonLu: nonLuStream(etat), date, apercu: dernier ? coupe(dernier.t, 160) : '', apercuDeMoi: dernier ? dernier.deMoi : null, messages };
  }
  const formeStream = (x) => cheminsDeCles(x).map(sansId).filter((c) => !SANS_PERSONNE.test(c.split(':')[0])).slice(0, 80);
  const pageIci = () => normChemin(sansId(location.pathname));
  function postConvsStream(etats, lus, forme) {
    const conversations = etats.map((s) => ({ id: s.conv, productId: s.productId, ref: '', nonLu: s.nonLu, date: s.date, apercu: s.apercu, apercuDeMoi: s.apercuDeMoi, source: 'stream' }));
    for (const s of etats) convsVues.add(s.conv);
    // Jamais « la liste entière » : la page ne demande que les conversations récentes.
    post({ kind: 'vcmessages', conversations, offset: 0, total: null, lus, forme, page: pageIci(), moi: moiId });
    for (const s of etats) if (s.messages) post({ kind: 'vcfil', conv: s.conv, productId: s.productId, ref: '', messages: s.messages, lus: s.messages.length, forme: [], moi: moiId, page: pageIci() });
  }
  function noteStream(url, methode, statut, texte) {
    try {
      if (!DE_STREAM(url) || !(statut >= 200 && statut < 300)) return;
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      const p = u.pathname.replace(/\/+$/, '');
      const liste = /^\/channels$/i.test(p);
      const une = /^\/channels\/[\w-]{1,40}\/[\w-]{3,64}\/query$/i.test(p);
      const envoi = /^\/channels\/[\w-]{1,40}\/([\w-]{3,64})\/message$/i.exec(p);
      if (!liste && !une && !envoi) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
      if (envoi) {
        const conv = ID_CONV.test(envoi[1]) ? envoi[1] : '';
        const m = messageStream(obj.message);
        if (conv && m && convsVues.has(conv)) post({ kind: 'vcfil', conv, productId: '', ref: '', messages: [m], lus: 1, forme: [], moi: moiId, page: pageIci() });
        // 5.412 (21 nov., « on ne fait plus les requêtes ») : un message que LA PAGE vient d'envoyer — la preuve que
        // l'envoi par l'interface (vc-ecrire.js) est parti, ou la leçon de SON envoi à la main. Seulement un message
        // DU COMPTE OUVERT ; il ne quitte pas ce navigateur (vc-ecrire.js le compare, rien ne part au fond).
        if (conv && m && m.deMoi === true) post({ kind: 'vcenvoivu', conv, t: m.t, id: m.id });
        return;
      }
      if (liste) {
        // « rien lu » ≠ « liste vide » : `{channels: []}` est une liste vide, autre chose une forme inconnue.
        if (!Array.isArray(obj.channels)) { post({ kind: 'vcmessages', conversations: [], offset: 0, total: null, lus: 0, forme: [], inconnu: formeStream(obj), page: pageIci(), moi: moiId }); return; }
        const etats = obj.channels.slice(0, 200).map(etatCanalStream).filter(Boolean);
        if (obj.channels.length && !etats.length) { post({ kind: 'vcmessages', conversations: [], offset: 0, total: null, lus: 0, forme: [], inconnu: formeStream(obj.channels[0]), page: pageIci(), moi: moiId }); return; }
        postConvsStream(etats, obj.channels.length, obj.channels.length ? formeStream(obj.channels[0]) : []);
        return;
      }
      const s = etatCanalStream(obj);
      if (s && une) { convOuverte = s.conv; convOuverteAt = Date.now(); }
      if (!s) { post({ kind: 'vcmessages', conversations: [], offset: 0, total: null, lus: 0, forme: [], inconnu: formeStream(obj), page: pageIci(), moi: moiId }); return; }
      postConvsStream([s], 1, formeStream(obj));
    } catch (_) {}
  }
  // Le fil des notifications « messages » de Vestiaire : une carte par
  // conversation (mesuré). Seules les cartes dont le lien dit `type: 'chat'`.
  const photoProduitVc = (p) => { try { const u = new URL(p && typeof p === 'object' ? String(p.url || '') : ''); return u.protocol === 'https:' && u.hostname === 'images.vestiairecollective.com' && /^\/produit\/[\w.-]{1,60}$/.test(u.pathname) ? u.href : ''; } catch (_) { return ''; } };
  function noteFluxMessages(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !/\/notification-feed(\/v\d+)?\/?$/i.test(u.pathname)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || !Array.isArray(obj.data)) return;
      const par = new Map();
      for (const e of obj.data.slice(0, 200)) {
        const lien = e && e.productLink && e.productLink.meta;
        if (!lien || lien.type !== 'chat' || !lien.data) continue;
        const conv = String(lien.data.id == null ? '' : lien.data.id);
        if (!ID_CONV.test(conv)) continue;
        const date = dateMsg({ date: e.date });
        const prec = par.get(conv);
        if (prec && prec.date >= date) continue;
        const auteur = typeof e.senderId === 'string' || typeof e.senderId === 'number' ? String(e.senderId) : '';
        const deMoi = moiId && auteur ? auteur === moiId : null;
        // « lu » : la carte est lue (`status: 'read'`) ou c'est TON message ; un autre mot ⇒ pas su.
        const nonLu = deMoi === true || e.status === 'read' ? false : null;
        const ap = typeof e.lastChatMessage === 'string' && e.lastChatMessage.trim() ? propreTexte(e.lastChatMessage, 160) : '';
        const m = CANAL_ARTICLE.exec(conv);
        par.set(conv, { id: conv, productId: m ? m[1] : '', ref: '', nonLu, date, apercu: ap, apercuDeMoi: ap ? deMoi : null,
          titre: typeof e.productTitle === 'string' ? coupe(e.productTitle.replace(/\s+/g, ' ').trim(), 120) : '', photo: photoProduitVc(e.productPicture), source: 'notifications' });
      }
      if (!par.size) return;
      for (const id of par.keys()) convsVues.add(id);
      post({ kind: 'vcmessages', conversations: [...par.values()], offset: 0, total: null, lus: par.size, forme: [], page: '/chat/', moi: moiId });
    } catch (_) {}
  }
  // ── 5.392 (15 nov., lot favoris-sites) LES PERSONNES QUI ONT AIMÉ TES ARTICLES ──
  // MESURÉ (lecture seule, 15 nov.) : le fil des notifications « updates » de Vestiaire
  // porte une carte par « j'aime » — `eventType: 'custom_community'`, texte « … vient
  // d'aimer votre pièce, envoyez-lui un message ! », lien `productLink.meta` =
  // `{ type: 'chat', data: { id: '{acheteur}-{article}' } }` (58 cartes chez lui). C'est
  // Vestiaire qui nomme la personne et invite à lui écrire : le geste natif existe.
  // Ce qui sort de la page : l'ARTICLE, l'IDENTIFIANT numérique de la personne (pour lui
  // faire, sur TON clic, l'offre que Vestiaire propose) et la date — jamais son pseudo,
  // son nom, son avatar ni le texte de la carte. Le fond le garde dans CE navigateur
  // (`chrome.storage.local`), jamais en base : la base ne reçoit que des NOMBRES.
  const CARTE_AIME = /like_item/i;
  const TEXTE_AIME = /\b(aim|like|gefällt|piace|gusta)/i;
  // 5.621 (12 déc., Julien : « Un acheteur » sur chaque rangée) : le PSEUDO de la personne d'une carte « j'aime », lu dans SA phrase
  //    (« {pseudo} vient d’aimer votre pièce… », mesurée le 28 nov.) — le texte AVANT le verbe (un pseudo peut porter une espace),
  //    sinon le premier mot. Un libellé seulement : la personne reste reliée par son IDENTIFIANT (`{acheteur}-{produit}`) ; le
  //    pseudo ne quitte pas ce navigateur (le fond le range dans `chrome.storage.local`, jamais dans la base).
  const PSEUDO_AIME_OK = /^[\p{L}\p{N}][\p{L}\p{N}._' -]{0,39}$/u;
  function pseudoDeCarteAime(texte) {
    const t = String(texte || '').replace(/<[^>]{0,200}>/g, '').replace(/\s+/g, ' ').trim().slice(0, 200);
    const m = /^(.{1,40}?)\s+(?:vient d|a aimé|aime |a ajouté|just liked|has liked|liked |ha messo|le gusta|ha añadido|gefällt|hat .{0,20}geliked)/i.exec(t) || /^([^\s<>"&]{1,40})\s/.exec(t);
    const ps = m ? m[1].trim() : '';
    return PSEUDO_AIME_OK.test(ps) ? ps : '';
  }
  // ⚠️ 20 déc. (Julien : « ça s'appelle pas des favoris, c'est des messages des personnes intéressées, c'est dans la cloche ») —
  //   ces cartes SONT les « personnes intéressées » de Vestiaire (« … vient d’aimer votre pièce, envoyez-lui un message ! »,
  //   mesurées dans sa base : 58 cartes `custom_community` de `notification-feed/v2?category=updates`, lien `productLink.mobile`
  //   « …buyerSellerChat&productId=…&channelId={acheteur}-{article}…like_item… » ; aucun champ `deeplink`). Elles sont reconnues
  //   par leur FORME, plus seulement par l'adresse : une carte de la cloche = un tableau de cartes, chacune avec une identité de
  //   conversation `{acheteur}-{article}` (méta `chat`, sinon `channelId=` du lien), un événement « communauté » ou un lien
  //   `like_item`, et le signal d'intérêt (lien `like_item`, ou la phrase « aimer / intéressé »). Un MESSAGE (expéditeur, dernier
  //   message, `chat_message_*`) n'en est jamais une. Une adresse que VRM ne connaît pas encore (Vestiaire l'a changée) part avec
  //   son modèle (`adresse`, `connue: false`) : le fond ne l'apprend que si au moins une carte porte sur un article de CE compte
  //   (sinon c'est un sosie : rien n'est rangé, rien n'est appris).
  const TEXTE_INTERET = /int[ée]ress|interest|interesad|interessat|interessiert/i;
  const ID_CANAL_AIME = /^(\d{3,15})-(\d{3,15})$/;
  const CLOCHE_CONNUE = /\/notification-feed(\/v\d+)?\/?$/i;
  function lienCarte(e) { const l = e && (e.productLink || e.product_link); return l && typeof l === 'object' ? l : {}; }
  function canalDeCarte(e) {
    const l = lienCarte(e), meta = l.meta;
    if (meta && meta.type === 'chat' && meta.data && ID_CANAL_AIME.test(String(meta.data.id == null ? '' : meta.data.id))) return String(meta.data.id);
    const m = /[?&]channelId=(\d{3,15}-\d{3,15})(?:&|$)/.exec(String(l.mobile || l.deeplink || ''));
    return m ? m[1] : '';
  }
  function estCarteInteret(e) {
    if (!e || typeof e !== 'object') return false;
    const ev = String(e.eventType || e.event_type || '');
    if (/chat_message|message_new/i.test(ev) || e.senderId != null || e.lastChatMessage != null) return false;   // un message, pas un intérêt
    const l = lienCarte(e), dl = String(l.mobile || '') + ' ' + String(l.deeplink || '') + ' ' + String(l.url || '');
    const texte = String(e.textBody || e.text || '');
    if (!/community|like|interest/i.test(ev) && !CARTE_AIME.test(dl)) return false;
    return CARTE_AIME.test(dl) || TEXTE_AIME.test(texte) || TEXTE_INTERET.test(texte);   // une autre carte « communauté » : rien
  }
  // Le tableau de cartes d'une réponse (`data[]` aujourd'hui ; `data.items`, `items`, `results`, `notifications` si Vestiaire le déplace).
  function cartesDe(obj) {
    if (!obj || typeof obj !== 'object') return null;
    const d = obj.data;
    for (const a of [d, d && d.items, d && d.notifications, obj.items, obj.results, obj.notifications]) if (Array.isArray(a)) return a;
    return null;
  }
  // Une carte « intéressé » : { produit, acheteur, at, pseudo, photo } — ou null.
  function aimeDeCarte(e) {
    if (!estCarteInteret(e)) return null;
    const m = ID_CANAL_AIME.exec(canalDeCarte(e));
    if (!m) return null;
    if (moiId && m[1] === moiId) return null;                                            // jamais soi-même
    const pp = String((e.productPicture && e.productPicture.path) || '');
    return { produit: m[2], acheteur: m[1], at: dateMsg({ date: e.date }) || '', pseudo: pseudoDeCarteAime(e.textBody || e.text), photo: /^\/produit\/[\w.-]{1,80}$/.test(pp) ? 'https://images.vestiairecollective.com' + pp : '' };
  }
  // Le MODÈLE d'une adresse de la page (hôte Vestiaire, chemin, paramètres ; `offset` devient `{offset}`) — ou ''.
  function modeleAdresseCloche(url) {
    try {
      const u = new URL(url, location.origin);
      if (u.protocol !== 'https:' || !/(^|\.)vestiairecollective\.com$/i.test(u.hostname) || !/^[\w/.-]{1,160}$/.test(u.pathname)) return '';
      const q = new URLSearchParams(u.search); if (q.has('offset')) q.set('offset', 'OFFSET_VRM');
      const s = u.origin + u.pathname + (String(q) ? '?' + String(q).replace('OFFSET_VRM', '{offset}') : '');
      return s.length <= 400 ? s : '';
    } catch (_) { return ''; }
  }
  function noteAimes(url, texte) {
    try {
      if (!DE_VC(url)) return;
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!/"(?:productLink|product_link)"/.test(String(texte || '').slice(0, 400000))) return;   // pas une liste de cartes : rien à lire
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      const cartes = cartesDe(obj);
      if (!cartes) return;
      const aimes = [];
      for (const e of cartes.slice(0, 200)) { const a = aimeDeCarte(e); if (a) aimes.push({ produit: a.produit, acheteur: a.acheteur, at: a.at, pseudo: a.pseudo }); }
      if (!aimes.length) return;
      const connue = CLOCHE_CONNUE.test(u.pathname);
      post(Object.assign({ kind: 'vcaimes', aimes: aimes.slice(0, 200), page: pageIci(), moi: moiId, connue }, connue ? {} : { adresse: modeleAdresseCloche(url) }));
    } catch (_) {}
  }
  // L'ouverture d'une conversation (`POST apiv2…/chat/channel/`, mesurée) : son
  // identifiant et son article — jamais l'acheteur ni le vendeur.
  function noteCanal(url, methode, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !/\/chat\/channel\/?$/i.test(u.pathname)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      const d = obj && obj.data;
      if (!d || d.type !== 'chat_channel') return;
      const conv = String(d.id == null ? '' : d.id);
      if (!ID_CONV.test(conv)) return;
      convsVues.add(conv);
      convOuverte = conv; convOuverteAt = Date.now();
      post({ kind: 'vcmessages', conversations: [{ id: conv, productId: articleCanal(d, conv), ref: '', nonLu: null, date: '', apercu: '', apercuDeMoi: null, source: 'canal' }], offset: 0, total: null, lus: 1, forme: [], page: '/chat/', moi: moiId });
    } catch (_) {}
  }

  // ⚠️⚠️ 5.690 (17 déc., Julien : « les messages favoris ne marchent pas du tout sur Vestiaire ») — MESURÉ dans sa base
  // (`panel_diag_capture`, Chrome 1ce54e…) : `vc_fav_channel_400 = 3` — chaque envoi s'arrêtait à la PREMIÈRE requête,
  // l'ouverture de la conversation (`POST apiv2 /chat/channel/`), refusée 400, AVANT tout message (`vc_aimes` : 22 j'aime,
  // `prevenues: 0`). Le corps envoyé était celui mesuré le 28 nov. ; la page de Vestiaire, elle, l'ouvre sans refus (son clic
  // sur un j'aime de la cloche). ⇒ COMME VINTEX : VRM REJOUE LA REQUÊTE QUE LA PAGE A FAITE ELLE-MÊME. Quand la page ouvre une
  // conversation (réponse 2xx `chat_channel`, identifiant `{acheteur}-{produit}`), sa requête devient la RECETTE : l'adresse
  // (chemin, paramètres), la forme du corps (chaque valeur qui est l'acheteur, le vendeur ou l'article devient une case, avec SON
  // type — texte ou nombre ; le reste n'est gardé que si c'est une petite constante sans identifiant, sinon pas de recette) et
  // les NOMS de ses en-têtes. Gardée dans CE navigateur (stockage de la page), jamais en base, aucune valeur personnelle. Les
  // VALEURS des en-têtes restent dans la mémoire de la page (celles qu'elle vient d'envoyer). Sans recette, la forme mesurée
  // le 28 nov. ; refusée ⇒ le geste est dit : ouvrir UN j'aime dans la cloche (la page l'ouvre, VRM apprend), puis réessayer.
  const CLE_CANAL_MEMO = 'vrmVcCanalRecette';
  let entetesCanal = null;
  const CONST_OK = (v) => v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1000) || (typeof v === 'string' && v.length <= 40 && !/\d{4,}/.test(v) && !/[@\s]/.test(v));
  function gabaritCanal(v, ids, prof) {
    if (prof > 3) return { ko: true };
    if (Array.isArray(v)) return { ko: true };
    if (v && typeof v === 'object') {
      const o = {}; const ks = Object.keys(v); if (ks.length > 20) return { ko: true };
      for (const k of ks) { if (!/^[\w.-]{1,40}$/.test(k)) return { ko: true }; const g = gabaritCanal(v[k], ids, prof + 1); if (g.ko) return g; o[k] = g.v; }
      return { v: o };
    }
    if ((typeof v === 'string' || typeof v === 'number') && v !== '') {
      for (const [nom, id] of ids) if (id && String(v) === id) return { v: { $vrm: nom, n: typeof v === 'number' } };
    }
    return CONST_OK(v) ? { v } : { ko: true };
  }
  function noteCanalRecette(url, methode, corps, entetes, texte) {
    try {
      if (!/^POST$/i.test(String(methode || '')) || typeof corps !== 'string' || corps.length > 4000) return;
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (u.origin !== API_FAV || !/^\/chat\/channel\/?$/.test(u.pathname)) return;
      let rep; try { rep = JSON.parse(texte); } catch (_) { return; }
      const d = rep && rep.data;
      const m = d && d.type === 'chat_channel' ? /^(\d{3,15})-(\d{3,15})$/.exec(String(d.id == null ? '' : d.id)) : null;
      if (!m) return;
      const vendeur = String((d.seller && d.seller.id) || moiId || '');
      if (!ID_FAV.test(vendeur)) return;
      let obj; try { obj = JSON.parse(corps); } catch (_) { return; }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
      const ids = [['acheteur', m[1]], ['produit', m[2]], ['vendeur', vendeur]];
      const g = gabaritCanal(obj, ids, 0); if (g.ko) return;
      const vu = JSON.stringify(g.v);
      if (!/"\$vrm":"acheteur"/.test(vu) || !/"\$vrm":"produit"/.test(vu)) return;
      const q = [];
      for (const [k, v] of u.searchParams) {
        if (!/^[\w.-]{1,40}$/.test(k) || q.length >= 12) return;
        const id = ids.find(([, x]) => x === v);
        if (id) q.push([k, { $vrm: id[0] }]); else if (/^[\w.-]{0,20}$/.test(v) && !/\d{4,}/.test(v)) q.push([k, v]); else return;
      }
      const e = nomsEntetes(entetes);
      const noms = Object.keys(e).filter((k) => /^[a-z0-9-]{1,40}$/.test(k) && !ENTETES_INTERDITS.test(k)).slice(0, 20);
      entetesCanal = {}; for (const k of noms) entetesCanal[k] = e[k];
      const r = { v: 1, at: Date.now(), chemin: u.pathname, q, corps: g.v, entetes: noms };
      try { localStorage.setItem(CLE_CANAL_MEMO, JSON.stringify(r)); } catch (_) {}
    } catch (_) {}
  }
  function recetteCanalGardee() {
    try {
      const r = JSON.parse(localStorage.getItem(CLE_CANAL_MEMO) || 'null');
      if (!r || r.v !== 1 || !/^\/chat\/channel\/?$/.test(String(r.chemin || '')) || !r.corps || typeof r.corps !== 'object' || !Array.isArray(r.q)) return null;
      return r;
    } catch (_) { return null; }
  }
  function remplirCanal(v, vals) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      if (typeof v.$vrm === 'string') { const x = vals[v.$vrm]; return x == null ? undefined : (v.n ? Number(x) : String(x)); }
      const o = {}; for (const k of Object.keys(v)) { const y = remplirCanal(v[k], vals); if (y === undefined) return undefined; o[k] = y; } return o;
    }
    return v;
  }
  // La requête d'ouverture : la recette apprise de la page, sinon la forme mesurée le 28 nov. ; `recette` dit laquelle.
  function requeteCanalFav(acheteur, vendeur, produit, hj) {
    const vals = { acheteur, vendeur, produit };
    const r = recetteCanalGardee();
    if (r) {
      const corps = remplirCanal(r.corps, vals);
      const qs = r.q.map(([k, v]) => [k, v && typeof v === 'object' ? vals[v.$vrm] : v]);
      if (corps !== undefined && qs.every(([, v]) => v != null && v !== '')) {
        const h = Object.assign({}, hj);
        for (const k of r.entetes || []) if (/^[a-z0-9-]{1,40}$/.test(k) && !ENTETES_INTERDITS.test(k)) { const val = (entetesCanal && entetesCanal[k] != null) ? entetesCanal[k] : (entetesApi && entetesApi[k] != null ? entetesApi[k] : null); if (val != null) h[k] = val; }
        const p = new URLSearchParams(); for (const [k, v] of qs) p.append(k, String(v));
        const ch = p.toString();
        return { adresse: `${API_FAV}${r.chemin}${ch ? '?' + ch : ''}`, corps, h, recette: 'page' };
      }
    }
    return { adresse: `${API_FAV}/chat/channel/`, corps: { buyerId: acheteur, sellerId: vendeur, productId: produit }, h: hj, recette: 'mesuree' };
  }

  // ── APPRENDRE COMMENT LA PAGE ENVOIE UN MESSAGE ─────────────────────────
  const CHEMIN_ENVOI = /(conversation|message|thread|chat|inbox)/i;
  const PAS_ENVOI = /zendesk|partners|support|notification|help|report|block|signal|read|seen|typing|archive|delete|mark/i;
  const ENTETES_INTERDITS = /^(cookie|content-length|host|connection|origin|referer|user-agent|accept-encoding|content-type)$/i;
  const nomsEntetes = (h) => {
    const out = {};
    try {
      if (!h) return out;
      if (typeof h.forEach === 'function' && !Array.isArray(h)) h.forEach((v, k) => { out[String(k).toLowerCase()] = String(v); });
      else if (Array.isArray(h)) for (const [k, v] of h) out[String(k).toLowerCase()] = String(v);
      else if (typeof h === 'object') for (const k of Object.keys(h)) out[String(k).toLowerCase()] = String(h[k]);
    } catch (_) {}
    return out;
  };
  const noterEntetesPage = (url, h) => { try { if (!DE_VC(url) || !/^apiv2\./i.test(hoteDe(url))) return; const e = nomsEntetes(h); if (Object.keys(e).length) entetesApi = e; } catch (_) {} };
  function recetteEnvoi(url, methode, corps, entetes) {
    let u; try { u = new URL(url, location.origin); } catch (_) { return null; }
    // 5.317 — un message que TU envoies passe par Stream (mesuré : la page n'écrit
    // rien sur vestiairecollective.com en envoyant). Son corps porte un
    // identifiant fabriqué par la page et le jeton de Stream voyage dans un
    // en-tête : rien n'y est sûr à refaire. On le NOTE (pas rejouable, raison
    // dite) — VRM ne l'envoie jamais à ta place.
    if (DE_STREAM(url) && /^(POST|PUT)$/i.test(String(methode || '')) && /^\/channels\/[\w-]{1,40}\/[\w-]{3,64}\/message\/?$/i.test(u.pathname))
      return { methode: String(methode).toUpperCase(), hote: u.hostname, chemin: normChemin(sansId(u.pathname)), rejouable: false, raison: 'messagerie-stream' };
    if (!DE_VC(url) || !/^(POST|PUT)$/i.test(String(methode || ''))) return null;
    if (!CHEMIN_ENVOI.test(u.pathname) || PAS_ENVOI.test(u.pathname)) return null;
    // 5.317 — ouvrir une conversation ou demander le jeton de la messagerie n'est
    // PAS un envoi (mesuré : `POST /chat/channel/` notait un faux « essai »).
    if (/\/chat\/(channel|user)(\/|$)/i.test(u.pathname)) return null;
    const base = { methode: String(methode).toUpperCase(), hote: u.hostname, chemin: normChemin(sansId(u.pathname)) };
    const non = (raison) => ({ ...base, rejouable: false, raison });
    if (typeof corps !== 'string') return non('corps-illisible');
    let obj; try { obj = JSON.parse(corps); } catch (_) { return non('corps-pas-json'); }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return non('corps-pas-objet');
    const feuilles = []; let tableau = false;
    const marche = (v, ch) => {
      if (ch.length > 4) { tableau = true; return; }
      if (Array.isArray(v)) { tableau = true; return; }
      if (v && typeof v === 'object') { for (const k of Object.keys(v).slice(0, 30)) marche(v[k], ch.concat(k)); return; }
      feuilles.push([ch, v]);
    };
    marche(obj, []);
    if (tableau) return non('corps-tableau');
    const textes = feuilles.filter(([ch, v]) => CLE_TEXTE_MSG.test(ch[ch.length - 1]) && typeof v === 'string');
    if (textes.length !== 1) return non('texte-introuvable');
    const segs = u.pathname.split('/');
    const idSegs = segs.map((s, i) => (ID_CONV.test(s) && /\d/.test(s) ? i : -1)).filter((i) => i >= 0);
    if (idSegs.length > 1) return non('chemin-ambigu');
    let conv = idSegs.length === 1 ? segs[idSegs[0]] : '';
    const fixes = [];
    for (const [ch, v] of feuilles) {
      if (ch === textes[0][0]) continue;
      if (!conv && (typeof v === 'string' || typeof v === 'number') && convsVues.has(String(v))) conv = String(v);
      if (conv && (typeof v === 'string' || typeof v === 'number') && String(v) === conv) { fixes.push([ch.map((k) => cleSure(k)), '{conv}', typeof v]); continue; }
      if (typeof v === 'boolean' || v === null) { fixes.push([ch.map((k) => cleSure(k)), v, typeof v]); continue; }
      if (typeof v === 'string' && /^[A-Za-z_.:-]{1,40}$/.test(v)) { fixes.push([ch.map((k) => cleSure(k)), v, 'string']); continue; }
      return non('valeur-inconnue');
    }
    if (fixes.some(([ch]) => ch.includes('{k}')) || textes[0][0].some((k) => cleSure(k) === '{k}')) return non('cle-illisible');
    if (!conv) return non('conversation-introuvable');
    if (!convsVues.has(conv)) return non('conversation-non-vue');
    if (u.search && /\d{3,}|@/.test(u.search)) return non('adresse-a-parametres');
    const modele = segs.map((s, i) => (idSegs.length === 1 && i === idSegs[0] ? '{conv}' : s)).join('/');
    const noms = Object.keys(nomsEntetes(entetes)).filter((k) => !ENTETES_INTERDITS.test(k)).slice(0, 20);
    return { ...base, rejouable: true, raison: '', modele, recherche: u.search || '', cleTexte: textes[0][0], fixes, entetes: noms };
  }
  // 5.412 (21 nov., décision de Julien : « on ne fait plus les requêtes » pour les ÉCRITURES) : aucune requête
  // d'envoi n'est plus apprise pour être REJOUÉE — un message part par l'INTERFACE de la page (vc-ecrire.js, qui
  // apprend le champ et le bouton de SON envoi à la main). `recetteEnvoi` reste lisible pour l'histoire ; plus rien
  // ne part au fond (`vc_envoi` est désormais écrit par l'apprentissage de l'interface).
  const RECETTES_REQUETE = false;
  function noteEnvoi(url, methode, statut, corps, entetes) {
    try {
      if (!RECETTES_REQUETE) return;
      if (!(statut >= 200 && statut < 300)) return;
      const r = recetteEnvoi(url, methode, corps, entetes);
      if (r) post({ kind: 'vcenvoiappris', recette: r });
    } catch (_) {}
  }
  // ── L'ENVOI PAR REQUÊTE : RETIRÉ (21 nov., décision de Julien : « on ne fait plus les requêtes » pour les
  //    écritures). L'ordre « repondre » qui rejouait une recette n'existe plus : un message part par l'INTERFACE de
  //    la page (vc-ecrire.js : champ, saisie lettre à lettre, « Envoyer », vérifié). Ne pas le remettre.
  // `poser` reste : les offres et les prix (5.319, 5.364) bâtissent encore leur corps avec lui.
  const poser = (o, ch, v) => { let x = o; for (let i = 0; i < ch.length - 1; i++) { if (!x[ch[i]] || typeof x[ch[i]] !== 'object') x[ch[i]] = {}; x = x[ch[i]]; } x[ch[ch.length - 1]] = v; };

  // (5.366) Un CONTRÔLE ANTI-ROBOT de Vestiaire (DataDome, captcha) se reconnaît à ses
  // en-têtes ou au début du texte : seul le OUI/NON sort (et le Retry-After), jamais le texte.
  const defiDe = (res, txt) => {
    const st = Number(res && res.status) || 0;
    // `x-datadome: protected` accompagne aussi les réponses normales : seulement sur un refus (≥ 400).
    try { if (res && res.headers && st >= 400 && (/protected|blocked/i.test(String(res.headers.get('x-datadome') || '')) || /^\d+$/.test(String(res.headers.get('x-dd-b') || '').trim()))) return true; } catch (_) {}
    try { if (res && res.headers && /^challenge$/i.test(String(res.headers.get('cf-mitigated') || '').trim())) return true; } catch (_) {}
    return st >= 400 && /captcha-delivery\.com|geo\.captcha|\bdatadome\b|\bcaptcha\b|cf-chl|challenge-platform|hcaptcha|recaptcha|turnstile|just a moment/i.test(String(txt || '').slice(0, 6000));
  };
  const raDe = (res) => { try { const v = res && res.headers && res.headers.get('retry-after'); return v ? String(v).slice(0, 40) : ''; } catch (_) { return ''; } };
  // ── 5.319 (4 nov., Julien : « voir les offres reçues sur Vestiaire et y répondre
  //    depuis VRM ») — LES OFFRES (« négociations »). MESURÉ sur sa base (lecture
  //    seule, 4 nov.) : la page charge `GET apiv2…/negotiations?role=seller&withEvents=true`
  //    ⇒ `{ data: [ { id, type: 'negotiation', product: { id, name, brand: { name },
  //    pictures: [{ path }], path, price: { cents } }, events: [{ action: 'offer' |
  //    'accept', createdBy: 'buyer' | 'seller', price: { cents }, sellerPvnPrice,
  //    creationDate }], isOpened, isClosed, isAccepted, initialPrice, minOffer,
  //    maxOffer, expirationDate, sellerRemainingOffers, buyer, seller } ] }` (les
  //    événements du plus récent au plus ancien). Rien n'est DEMANDÉ : on lit ce que
  //    la page charge déjà. ⚠️ JAMAIS la personne : ni le nom, ni le pseudo, ni
  //    l'avatar, ni l'identifiant de l'acheteur ne sortent (son identifiant reste
  //    en MÉMOIRE de cette page, pour refaire la requête de la page elle-même).
  //  · RÉPONDRE (accepter, refuser, contre-offre) : la requête n'a JAMAIS été vue
  //    chez lui. Elle s'APPREND quand TU réponds toi-même à une offre sur la page
  //    (une écriture 2xx sur un chemin de négociation dont la réponse montre TON
  //    geste en dernier) : la « recette » d'UN geste garde la méthode, l'hôte, le
  //    chemin avec les identifiants remis en `{nego}` / `{produit}` / `{acheteur}`,
  //    les clés du corps (le prix remis en `{prixCents}` ou `{prix}`, les mots
  //    tels quels) et les NOMS des en-têtes — jamais une valeur d'en-tête. Une
  //    valeur qu'on ne sait pas refaire ⇒ « pas rejouable », avec sa raison.
  //    VRM ne la rejoue que sur TON clic, depuis cet onglet, au nom du compte de
  //    l'onglet, sur une offre que CETTE page a vue.
  const negosVues = new Map();   // id → { produit, acheteur, aToi, offreCents, initialCents } — mémoire de la page
  const ID_NEGO = /^\d{3,15}$/;
  const centsVc = (p) => (p && typeof p === 'object' && p.cents != null && isFinite(Number(p.cents)) && String(p.currency || 'EUR').toUpperCase() === 'EUR' ? Math.round(Number(p.cents)) : null);
  const ACTION_OFFRE = (a) => { const s = String(a || '').toLowerCase(); return s === 'offer' || s === 'counter_offer' || s === 'counteroffer' ? 'offer' : s === 'accept' || s === 'accepted' ? 'accept' : /^(decline|declined|refuse|refused|reject|rejected)$/.test(s) ? 'decline' : /^(cancel|cancelled|canceled|expire|expired)$/.test(s) ? 'close' : ''; };
  const PAR_OFFRE = (c) => { const s = String(c || '').toLowerCase(); return s === 'buyer' ? 'acheteur' : s === 'seller' ? 'vendeur' : ''; };
  function evenementsNego(n) {
    const brut = Array.isArray(n.events) ? n.events.slice(0, 40) : [];
    return brut.map((e) => (e && typeof e === 'object' ? { action: ACTION_OFFRE(e.action), par: PAR_OFFRE(e.createdBy), cents: centsVc(e.price), net: centsVc(e.sellerPvnPrice), at: /^\d{4}-\d{2}-\d{2}T/.test(String(e.creationDate || '')) ? String(e.creationDate).slice(0, 30) : '' } : null))
      .filter((e) => e && e.action && e.at).sort((a, b) => (Date.parse(a.at) || 0) - (Date.parse(b.at) || 0));
  }
  function ficheNego(n) {
    if (!n || typeof n !== 'object' || Array.isArray(n) || String(n.type || '') !== 'negotiation') return null;
    const id = String(n.id == null ? '' : n.id);
    if (!ID_NEGO.test(id)) return null;
    const prod = n.product && typeof n.product === 'object' ? n.product : {};
    const produit = /^\d{3,15}$/.test(String(prod.id == null ? '' : prod.id)) ? String(prod.id) : '';
    const evs = evenementsNego(n);
    const der = evs[evs.length - 1] || null;
    const ouverte = n.isOpened === true && n.isClosed !== true;
    const offreA = [...evs].reverse().find((e) => e.action === 'offer' && e.par === 'acheteur') || null;
    const marque = prod.brand && typeof prod.brand === 'object' && typeof prod.brand.name === 'string' ? prod.brand.name : '';
    const nom = typeof prod.name === 'string' ? prod.name : '';
    const pic = Array.isArray(prod.pictures) && prod.pictures[0] && typeof prod.pictures[0] === 'object' ? prod.pictures[0].path : '';
    const lien = typeof prod.path === 'string' && /^\/[\w\-/.]{1,300}\.shtml$/i.test(prod.path) ? 'https://fr.vestiairecollective.com' + prod.path : '';
    const exp = /^\d{4}-\d{2}-\d{2}T/.test(String(n.expirationDate || '')) ? String(n.expirationDate).slice(0, 30) : '';
    return {
      id, produit, ouverte, fermee: n.isClosed === true, acceptee: n.isAccepted === true,
      // « À toi de répondre » : ouverte, et le DERNIER geste est une offre de l'acheteur.
      aToi: !!(ouverte && der && der.action === 'offer' && der.par === 'acheteur'),
      titre: coupe(propreTexte([marque, nom].filter(Boolean).join(' '), 140), 140), photo: photoVc(pic), lien,
      offre: offreA ? offreA.cents : null, net: offreA ? offreA.net : null,
      initial: centsVc(n.initialPrice) != null ? centsVc(n.initialPrice) : centsVc(prod.price),
      min: centsVc(n.minOffer), expire: exp,
      resteVendeur: Number.isFinite(n.sellerRemainingOffers) ? n.sellerRemainingOffers : null,
      dernier: der ? { action: der.action, par: der.par, cents: der.cents, at: der.at } : null,
      evenements: evs.slice(-10).map((e) => ({ action: e.action, par: e.par, cents: e.cents, at: e.at })),
      _acheteur: n.buyer && /^\d{3,15}$/.test(String(n.buyer.id == null ? '' : n.buyer.id)) ? String(n.buyer.id) : '',
      _vendeur: n.seller && /^\d{3,15}$/.test(String(n.seller.id == null ? '' : n.seller.id)) ? String(n.seller.id) : '',
    };
  }
  // Ce qui sort de la page : la fiche sans l'acheteur ni le vendeur (gardés ici).
  const ficheSortie = (f) => { const o = Object.assign({}, f); delete o._acheteur; delete o._vendeur; return o; };
  const retenirNego = (f) => { negosVues.set(f.id, { produit: f.produit, acheteur: f._acheteur, aToi: f.aToi, offreCents: f.offre, initialCents: f.initial }); if (negosVues.size > 400) negosVues.delete(negosVues.keys().next().value); };
  const CHEMIN_NEGO = /negotiation/i;
  const PAS_NEGO = /initial-conditions|conditions-view|eligib/i;
  function noteOffres(url, methode, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_VC(url) || !CHEMIN_NEGO.test(u.pathname) || PAS_NEGO.test(u.pathname)) return;
      // Les offres que TU fais sur l'article d'un autre (rôle acheteur) ne sont pas les tiennes à trancher.
      if (/(^|[?&])role=buyer(&|$)/i.test(u.search)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      const d = obj.data;
      const liste = Array.isArray(d);
      const brut = liste ? d.slice(0, 200) : (d && typeof d === 'object' ? [d] : null);
      if (!brut) { post({ kind: 'vcoffres', offres: [], liste: false, inconnu: cheminsDeCles(obj).map(sansId).slice(0, 60), page: pageIci(), moi: moiId }); return; }
      const fiches = brut.map(ficheNego);
      // Une liste dont un élément n'a pas la forme mesurée n'est pas « lue en entier ».
      if (fiches.some((f) => !f)) { post({ kind: 'vcoffres', offres: [], liste: false, inconnu: cheminsDeCles(obj).map(sansId).slice(0, 60), page: pageIci(), moi: moiId }); return; }
      const miennes = fiches.filter((f) => {
        if (liste) return /(^|[?&])role=seller(&|$)/i.test(u.search) || /\/selling-offers\//i.test(u.pathname) || (moiId && f._vendeur === moiId);
        // Une réponse seule : TON article (vendeur = compte ouvert), ou TON geste de vendeur.
        return (moiId && f._vendeur === moiId) || (!/^GET$/i.test(String(methode || 'GET')) && f.dernier && f.dernier.par === 'vendeur');
      });
      for (const f of miennes) retenirNego(f);
      // 5.467 (`vcaccepteroffre`) : ce que la PAGE dit d'une offre, pour l'acceptation par l'interface (vc-offre-ui.js,
      //    même navigateur, jamais en base) — TON geste de vendeur lu dans SA réponse (la preuve « acceptée / refusée »).
      //    (La conversation de l'offre ne sort que sur demande, `offreetat`, jamais d'elle-même : l'acheteur reste ici.)
      for (const f of miennes) {
        if (f.dernier && f.dernier.par === 'vendeur' && (f.dernier.action === 'accept' || f.dernier.action === 'decline')) post({ kind: 'vcoffregestevu', nego: f.id, action: f.dernier.action, at: f.dernier.at });
        // 5.472 (`vccontreoffre`) : TA contre-offre (une offre du vendeur APRÈS une offre de l'acheteur), avec SON prix lu.
        else if (f.dernier && f.dernier.par === 'vendeur' && f.dernier.action === 'offer' && Number.isInteger(f.dernier.cents)
          && f.evenements.slice(0, -1).some((e) => e.action === 'offer' && e.par === 'acheteur')) post({ kind: 'vcoffregestevu', nego: f.id, action: 'offer', cents: f.dernier.cents, at: f.dernier.at });
      }
      if (!miennes.length && !liste) return;
      post({ kind: 'vcoffres', offres: miennes.map(ficheSortie), liste, page: pageIci(), moi: moiId });
    } catch (_) {}
  }
  // ⚠️ La recette d'UN geste, apprise de TA réponse faite sur la page.
  function recetteOffre(url, methode, corps, entetes, texte) {
    let u; try { u = new URL(url, location.origin); } catch (_) { return null; }
    if (!DE_VC(url) || !/^(POST|PUT|PATCH)$/i.test(String(methode || '')) || !CHEMIN_NEGO.test(u.pathname) || PAS_NEGO.test(u.pathname)) return null;
    let obj; try { obj = JSON.parse(texte); } catch (_) { return null; }
    const f = obj && obj.data && !Array.isArray(obj.data) ? ficheNego(obj.data) : null;
    if (!f || !f.dernier || f.dernier.par !== 'vendeur') return null;
    const evs = f.evenements;
    const avantAcheteur = evs.slice(0, -1).some((e) => e.action === 'offer' && e.par === 'acheteur');
    // 5.392 : une offre que TU proposes d'abord (aucune offre de la personne avant) est le geste
    // « favori » — celui que Vestiaire propose depuis « … vient d'aimer votre pièce ».
    const geste = f.dernier.action === 'accept' ? 'accepter' : f.dernier.action === 'decline' ? 'refuser' : (f.dernier.action === 'offer' && avantAcheteur) ? 'contre'
      : (f.dernier.action === 'offer' && !avantAcheteur && f.evenements.every((e) => e.par === 'vendeur')) ? 'favori' : '';
    if (!geste) return null;
    const base = { geste, methode: String(methode).toUpperCase(), hote: u.hostname, chemin: normChemin(sansId(u.pathname)) };
    const non = (raison) => ({ ...base, rejouable: false, raison });
    const ids = { '{nego}': f.id, '{produit}': f.produit, '{acheteur}': f._acheteur };
    const quoi = (v) => { const s = String(v); for (const k of Object.keys(ids)) if (ids[k] && s === ids[k]) return k; return ''; };
    const segs = u.pathname.split('/');
    const modeleSegs = [];
    for (const s of segs) {
      const q = s ? quoi(s) : '';
      if (q) { modeleSegs.push(q); continue; }
      if (/\d{3,}/.test(s)) return non('chemin-ambigu');
      modeleSegs.push(s);
    }
    const modele = modeleSegs.join('/');
    if (!modele.includes('{nego}') && !modele.includes('{produit}')) { /* l'identité peut être dans le corps */ }
    if (u.search && /\d{3,}|@/.test(u.search)) return non('adresse-a-parametres');
    // Le prix de TON geste : celui de l'événement (contre-offre), sinon l'offre de l'acheteur.
    const prixGeste = f.dernier.cents != null ? f.dernier.cents : f.offre;
    const fixes = [];
    let avecPrix = false, sansCorps = false;
    if (corps == null || corps === '') sansCorps = true;
    else {
      if (typeof corps !== 'string') return non('corps-illisible');
      let c; try { c = JSON.parse(corps); } catch (_) { return non('corps-pas-json'); }
      if (!c || typeof c !== 'object' || Array.isArray(c)) return non('corps-pas-objet');
      const feuilles = []; let tableau = false;
      const marche = (v, ch) => {
        if (ch.length > 4 || Array.isArray(v)) { tableau = true; return; }
        if (v && typeof v === 'object') { for (const k of Object.keys(v).slice(0, 30)) marche(v[k], ch.concat(k)); return; }
        feuilles.push([ch, v]);
      };
      marche(c, []);
      if (tableau) return non('corps-tableau');
      for (const [ch, v] of feuilles) {
        const cles = ch.map((k) => cleSure(k));
        if (cles.includes('{k}')) return non('cle-illisible');
        const q = (typeof v === 'string' || typeof v === 'number') ? quoi(v) : '';
        if (q) { fixes.push([cles, q, typeof v]); continue; }
        if (prixGeste != null && typeof v === 'number' && v === prixGeste) { fixes.push([cles, '{prixCents}', 'number']); avecPrix = true; continue; }
        if (prixGeste != null && (typeof v === 'number' || (typeof v === 'string' && /^\d{1,6}([.,]\d{1,2})?$/.test(v))) && Math.round(Number(String(v).replace(',', '.')) * 100) === prixGeste) { fixes.push([cles, '{prix}', typeof v]); avecPrix = true; continue; }
        if (typeof v === 'boolean' || v === null) { fixes.push([cles, v, typeof v]); continue; }
        if (typeof v === 'string' && /^[A-Za-z_.:-]{1,40}$/.test(v)) { fixes.push([cles, v, 'string']); continue; }
        return non('valeur-inconnue');
      }
    }
    if ((geste === 'contre' || geste === 'favori') && !avecPrix) return non('prix-introuvable');
    if (geste === 'favori') {
      // Une offre NEUVE : l'article ET la personne doivent être des trous de la recette (jamais une valeur figée).
      if (!modele.includes('{produit}') && !fixes.some((x) => x[1] === '{produit}')) return non('article-introuvable');
      if (!f._acheteur || (!modele.includes('{acheteur}') && !fixes.some((x) => x[1] === '{acheteur}'))) return non('personne-introuvable');
      if (modele.includes('{nego}') || fixes.some((x) => x[1] === '{nego}')) return non('offre-existante');
    } else {
      if (!modele.includes('{nego}') && !modele.includes('{produit}') && !fixes.some((x) => x[1] === '{nego}' || x[1] === '{produit}')) return non('offre-introuvable');
      if (!negosVues.has(f.id)) return non('offre-non-vue');
    }
    const noms = Object.keys(nomsEntetes(entetes)).filter((k) => !ENTETES_INTERDITS.test(k)).slice(0, 20);
    return { ...base, rejouable: true, raison: '', modele, recherche: u.search || '', fixes, sansCorps, entetes: noms };
  }
  function noteReponseOffre(url, methode, statut, corps, entetes, texte) {
    try {
      if (!(statut >= 200 && statut < 300)) return;
      // La recette AVANT de retenir la réponse : `offre-non-vue` se juge sur ce que la page avait vu.
      const r = recetteOffre(url, methode, corps, entetes, texte);
      if (r) post({ kind: 'vcoffreappris', recette: r });
      noteOffres(url, methode, texte);
    } catch (_) {}
  }
  // ── 5.467 (`vcaccepteroffre`) : CE QUE CETTE PAGE SAIT D'UNE OFFRE, demandé par vc-offre-ui.js avant et après le clic ──
  //    (vue par la page, encore à toi, le prix de l'acheteur, l'article, sa conversation, le compte de la page). Lecture seule.
  try { surOrdreVc((event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'offreetat' || typeof d.jeton !== 'string') return;
    const nego = String(d.nego || '');
    const m = ID_NEGO.test(nego) ? negosVues.get(nego) : null;
    post({ kind: 'vcoffreetat', jeton: d.jeton.slice(0, 64), nego, vue: !!m, aToi: !!(m && m.aToi), offreCents: m && Number.isInteger(m.offreCents) ? m.offreCents : null,
      produit: m ? String(m.produit || '') : '', conv: m && m.acheteur && m.produit ? m.acheteur + '-' + m.produit : '', moi: moiId });
  }); } catch (_) {}
  // ── 5.539 (`vcsupprime`) : UNE ANNONCE SUPPRIMÉE, VUE DANS LA RÉPONSE DE VESTIAIRE (sa suppression à la main, ou celle que
  //    VRM fait sur SON clic). Seulement : réponse 2xx de Vestiaire ; DELETE, ou POST/PUT/PATCH dont le chemin dit retirer ;
  //    un chemin de produit (jamais une offre, un message, un « j'aime », un panier, une photo, un brouillon…) ; UN SEUL
  //    identifiant de produit (chemin, sinon corps envoyé). Rien d'autre n'est noté : ni le corps, ni les en-têtes.
  const SUPPR_VERBE = /(delete|remove|withdraw|archive|unpublish|deactivat|retir|supprim)/i;
  const SUPPR_OBJET = /(product|item|listing|annonce)/i;
  const PAS_SUPPR = /(negotiat|offer|message|conversation|channel|favou?rite|like|wishlist|cart|basket|follow|notification|photo|picture|image|draft|search|alert|address|stream|review|order|transaction)/i;
  function noteSuppressionVc(url, meth, statut, corps) {
    try {
      if (!DE_VC(url) || !(statut >= 200 && statut < 300)) return;
      const m = String(meth || 'GET').toUpperCase();
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      const chemin = u.pathname || '';
      if (!SUPPR_OBJET.test(chemin) || PAS_SUPPR.test(chemin)) return;
      if (!(m === 'DELETE' || (/^(POST|PUT|PATCH)$/.test(m) && SUPPR_VERBE.test(chemin)))) return;
      const ids = new Set((chemin.match(/\/(\d{3,15})(?=\/|$)/g) || []).map((x) => x.slice(1)));
      if (!ids.size && typeof corps === 'string' && corps.length < 4000) {
        let o = null; try { o = JSON.parse(corps); } catch (_) { o = null; }
        const prendre = (x) => { if (x && typeof x === 'object' && !Array.isArray(x)) for (const k of ['id', 'productId', 'product_id']) { const v = x[k]; if ((typeof v === 'string' || typeof v === 'number') && /^\d{3,15}$/.test(String(v))) ids.add(String(v)); } };
        prendre(o); if (o && typeof o === 'object') prendre(o.data);
      }
      if (ids.size !== 1) return;
      const produit = [...ids][0];
      post({ kind: 'vcsupprimevu', produit, methode: m, chemin: chemin.replace(/\d{3,15}/g, '{n}').slice(0, 140) });
    } catch (_) {}
  }
  // Le compte ouvert dans CETTE page (vc-suppr-ui.js le demande avant de toucher quoi que ce soit). Lecture seule.
  try { surOrdreVc((event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'moietat' || typeof d.jeton !== 'string') return;
    post({ kind: 'vcmoietat', jeton: d.jeton.slice(0, 64), moi: moiId });
  }); } catch (_) {}
  // ── RÉPONDRE À UNE OFFRE, SUR SON CLIC (l'ordre vient du fond par vc.js) ──
  let offreEnCours = false;
  try { surOrdreVc(async (event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'offre') return;
    const jeton = String(d.jeton || ''), nego = String(d.nego || ''), geste = String(d.geste || '');
    const r = d.recette;
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    const fin = (o) => post(Object.assign({ kind: 'vcoffreresultat', jeton }, o));
    if (window.top !== window || !/(^|\.)vestiairecollective\.com$/i.test(location.hostname)) return fin({ statut: 0, erreur: 'pas-vestiaire' });
    if (geste === 'favori') return offrirAUnePersonne(d, r, fin);
    if (!ID_NEGO.test(nego) || !/^(accepter|refuser|contre)$/.test(geste)) return fin({ statut: 0, erreur: 'invalide' });
    const prixDemande = Number(d.prixCents);
    if (geste === 'contre' && !(Number.isInteger(prixDemande) && prixDemande > 0 && prixDemande < 10000000)) return fin({ statut: 0, erreur: 'invalide' });
    if (!r || r.rejouable !== true || r.geste !== geste || !/^(POST|PUT|PATCH)$/.test(String(r.methode)) || !/(^|\.)vestiairecollective\.com$/i.test(String(r.hote || ''))
      || typeof r.modele !== 'string' || !/^\/[\w\-/{}.]*$/.test(r.modele) || !Array.isArray(r.fixes)) return fin({ statut: 0, erreur: 'recette' });
    if (offreEnCours) return fin({ statut: 0, erreur: 'en-cours' });
    // Au nom du compte OUVERT DANS CETTE PAGE seulement.
    if (d.compte !== undefined && (!moiId || String(d.compte) !== moiId)) return fin({ statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });
    const mem = negosVues.get(nego);
    if (!mem) return fin({ statut: 0, erreur: 'offre-non-vue' });
    if (!mem.aToi) return fin({ statut: 0, erreur: 'plus-a-toi' });
    if (geste === 'contre' && mem.offreCents != null && prixDemande <= mem.offreCents) return fin({ statut: 0, erreur: 'invalide' });
    if (geste === 'contre' && mem.initialCents != null && prixDemande >= mem.initialCents) return fin({ statut: 0, erreur: 'invalide' });
    const prix = geste === 'contre' ? prixDemande : mem.offreCents;
    const vals = { '{nego}': nego, '{produit}': mem.produit, '{acheteur}': mem.acheteur };
    const besoin = (k) => r.modele.includes(k) || r.fixes.some((x) => x && x[1] === k);
    for (const k of Object.keys(vals)) if (besoin(k) && !vals[k]) return fin({ statut: 0, erreur: 'recette' });
    if ((besoin('{prixCents}') || besoin('{prix}')) && !(Number.isInteger(prix) && prix > 0)) return fin({ statut: 0, erreur: 'recette' });
    const h = {};
    for (const n of (Array.isArray(r.entetes) ? r.entetes : [])) {
      const k = String(n).toLowerCase();
      if (ENTETES_INTERDITS.test(k)) continue;
      if (!entetesApi || entetesApi[k] == null) return fin({ statut: 0, erreur: 'entetes' });
      h[k] = entetesApi[k];
    }
    h.accept = h.accept || 'application/json';
    let corps = null;
    if (!r.sansCorps) {
      corps = {};
      try {
        for (const [ch, v, t] of r.fixes) {
          let x = v;
          if (v === '{prixCents}') x = prix;
          else if (v === '{prix}') x = t === 'number' ? prix / 100 : (prix % 100 ? (prix / 100).toFixed(2) : String(prix / 100));
          else if (typeof v === 'string' && vals[v] !== undefined) x = t === 'number' ? Number(vals[v]) : vals[v];
          poser(corps, ch.map(String), x);
        }
      } catch (_) { return fin({ statut: 0, erreur: 'recette' }); }
      h['content-type'] = 'application/json';
    }
    let chemin = r.modele;
    for (const k of Object.keys(vals)) chemin = chemin.split(k).join(encodeURIComponent(vals[k] || ''));
    const adresse = 'https://' + r.hote + chemin + (/^\?[\w=&.%:-]*$/.test(String(r.recherche || '')) ? r.recherche : '');
    offreEnCours = true;
    try {
      let statut = 0, rep = '', erreur = '', defi = false, ra = '';
      try {
        const res = await origFetch.call(window, adresse, Object.assign({ method: r.methode, credentials: 'include', headers: h }, corps ? { body: JSON.stringify(corps) } : {}));
        statut = Number(res.status) || 0;
        try { rep = String(await res.text()).slice(0, 400000); } catch (_) {}
        defi = defiDe(res, rep); ra = raDe(res);
      } catch (e) { erreur = String((e && e.message) || e).slice(0, 80) || 'reseau'; }
      // La réponse dit-elle TON geste en dernier ? (sinon : « fait » n'est pas dit)
      let confirme = null;
      if (statut >= 200 && statut < 300) {
        try {
          const j = JSON.parse(rep); const f = j && j.data && !Array.isArray(j.data) ? ficheNego(j.data) : null;
          if (f && f.id === nego && f.dernier) {
            confirme = f.dernier.par === 'vendeur' && f.dernier.action === (geste === 'accepter' ? 'accept' : geste === 'refuser' ? 'decline' : 'offer');
            retenirNego(f);
            post({ kind: 'vcoffres', offres: [ficheSortie(f)], liste: false, page: pageIci(), moi: moiId });
          }
        } catch (_) {}
      }
      fin({ statut, confirme, erreur, defi, ra });
    } finally { offreEnCours = false; }
  }); } catch (_) {}

  // ── 5.392 : UNE offre à UNE personne qui a aimé l'article (l'ordre vient du fond, sur SON clic) ──
  // Au nom du compte ouvert dans CETTE page ; la recette « favori » APPRISE de son propre geste ;
  // l'article et la personne en chiffres ; « fait » seulement si Vestiaire RENVOIE une négociation
  // de CET article dont le dernier geste est TON offre, à CE prix.
  async function offrirAUnePersonne(d, r, fin) {
    const produit = String(d.produit || ''), acheteur = String(d.acheteur || '');
    const prix = Number(d.prixCents);
    if (!/^\d{3,15}$/.test(produit) || !/^\d{3,15}$/.test(acheteur) || !(Number.isInteger(prix) && prix >= 100 && prix < 10000000)) return fin({ statut: 0, erreur: 'invalide' });
    if (!r || r.rejouable !== true || r.geste !== 'favori' || !/^(POST|PUT|PATCH)$/.test(String(r.methode)) || !/(^|\.)vestiairecollective\.com$/i.test(String(r.hote || ''))
      || typeof r.modele !== 'string' || !/^\/[\w\-/{}.]*$/.test(r.modele) || !Array.isArray(r.fixes)) return fin({ statut: 0, erreur: 'recette' });
    if (offreEnCours) return fin({ statut: 0, erreur: 'en-cours' });
    if (d.compte !== undefined && (!moiId || String(d.compte) !== moiId)) return fin({ statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });
    if (moiId && acheteur === moiId) return fin({ statut: 0, erreur: 'invalide' });
    const vals = { '{produit}': produit, '{acheteur}': acheteur };
    const besoin = (k) => r.modele.includes(k) || r.fixes.some((x) => x && x[1] === k);
    if (besoin('{nego}') || !besoin('{produit}') || !besoin('{acheteur}') || !(besoin('{prixCents}') || besoin('{prix}'))) return fin({ statut: 0, erreur: 'recette' });
    const h = {};
    for (const n of (Array.isArray(r.entetes) ? r.entetes : [])) {
      const k = String(n).toLowerCase();
      if (ENTETES_INTERDITS.test(k)) continue;
      if (!entetesApi || entetesApi[k] == null) return fin({ statut: 0, erreur: 'entetes' });
      h[k] = entetesApi[k];
    }
    h.accept = h.accept || 'application/json';
    let corps = null;
    if (!r.sansCorps) {
      corps = {};
      try {
        for (const [ch, v, t] of r.fixes) {
          let x = v;
          if (v === '{prixCents}') x = prix;
          else if (v === '{prix}') x = t === 'number' ? prix / 100 : (prix % 100 ? (prix / 100).toFixed(2) : String(prix / 100));
          else if (typeof v === 'string' && vals[v] !== undefined) x = t === 'number' ? Number(vals[v]) : vals[v];
          poser(corps, ch.map(String), x);
        }
      } catch (_) { return fin({ statut: 0, erreur: 'recette' }); }
      h['content-type'] = 'application/json';
    }
    let chemin = r.modele;
    for (const k of Object.keys(vals)) chemin = chemin.split(k).join(encodeURIComponent(vals[k]));
    const adresse = 'https://' + r.hote + chemin + (/^\?[\w=&.%:-]*$/.test(String(r.recherche || '')) ? r.recherche : '');
    offreEnCours = true;
    try {
      let statut = 0, rep = '', erreur = '', defi = false, ra = '';
      try {
        const res = await origFetch.call(window, adresse, Object.assign({ method: r.methode, credentials: 'include', headers: h }, corps ? { body: JSON.stringify(corps) } : {}));
        statut = Number(res.status) || 0;
        try { rep = String(await res.text()).slice(0, 400000); } catch (_) {}
        defi = defiDe(res, rep); ra = raDe(res);
      } catch (e) { erreur = String((e && e.message) || e).slice(0, 80) || 'reseau'; }
      let confirme = null;
      if (statut >= 200 && statut < 300) {
        try {
          const j = JSON.parse(rep); const f = j && j.data && !Array.isArray(j.data) ? ficheNego(j.data) : null;
          confirme = !!(f && f.produit === produit && f._acheteur === acheteur && f.dernier && f.dernier.par === 'vendeur' && f.dernier.action === 'offer' && f.dernier.cents === prix);
          if (f) { retenirNego(f); post({ kind: 'vcoffres', offres: [ficheSortie(f)], liste: false, page: pageIci(), moi: moiId }); }
        } catch (_) { confirme = false; }
      }
      fin({ statut, confirme, erreur, defi, ra });
    } finally { offreEnCours = false; }
  }

  // ── 5.364 (11 nov., Julien : « baisser le prix en série sur Vestiaire, sur mon
  //    clic ») — LE PRIX D'UNE ANNONCE. La requête qui change un prix n'a JAMAIS été
  //    vue chez lui (mesuré le 11 nov. : `vc_recon.chemins` ne porte aucune
  //    écriture sur un article publié). Elle s'APPREND, comme les offres, de SON
  //    geste fait à la main sur vestiairecollective.com : une écriture 2xx dont le
  //    chemin ou le corps porte un article que CETTE page a montré dans « Mes
  //    articles », et dont le corps porte UN prix différent de celui lu. La recette
  //    n'est « apprise » qu'une fois le NOUVEAU prix RELU (dans la réponse, ou dans
  //    « Mes articles » relu ensuite) : un prix mal compris (euros pris pour des
  //    centimes) ne devient jamais rejouable. Jamais une valeur d'en-tête.
  const annoncesVuesPrix = new Map();   // productId → { cents, url } — mémoire de la page
  const prixEnAttente = new Map();      // productId → { cents, recette, at }
  const PAS_PRIX = /negotiation|deposit|draft|like|favorite|favourite|notification|chat|search|recommend|cart|basket|order|session|reconciliation|photo|picture|message|conversation|follow|report/i;
  const CLE_PRIX_ECRIT = /price|prix|amount|cents/i;
  const centsFiche = (fi) => (fi && fi.prix && typeof fi.prix.valeur === 'number' && isFinite(fi.prix.valeur) && /price/i.test(String(fi.prix.cle || '')) && (!fi.prix.devise || fi.prix.devise === 'EUR') ? Math.round(fi.prix.valeur * 100) : null);
  function retenirPrixVus(url, items) {
    for (const x of items) {
      if (!x || !/^\d{3,15}$/.test(String(x.id || ''))) continue;
      const c = centsFiche({ prix: x.prix });
      if (c == null) continue;
      annoncesVuesPrix.set(String(x.id), { cents: c, url: String(url).slice(0, 600) });
      if (annoncesVuesPrix.size > 600) annoncesVuesPrix.delete(annoncesVuesPrix.keys().next().value);
      // Le nouveau prix RELU dans « Mes articles » ⇒ la recette en attente est apprise.
      const att = prixEnAttente.get(String(x.id));
      if (att && att.cents === c && Date.now() - att.at < 15 * 60000) { prixEnAttente.delete(String(x.id)); post({ kind: 'vcprixappris', recette: Object.assign({}, att.recette, { relu: 'liste' }) }); }
    }
  }
  // Le prix d'un article dans une réponse (l'article lui-même, ou une liste qui le porte).
  function centsDansReponse(obj, pid) {
    try {
      const cand = [];
      const d = obj && obj.data !== undefined ? obj.data : obj;
      if (Array.isArray(d)) cand.push(...d.map(deplier)); else if (d && typeof d === 'object') cand.push(deplier(d));
      for (const e of cand) {
        if (!e || typeof e !== 'object') continue;
        const id = String(e.id != null ? e.id : (e.productId != null ? e.productId : (e.product && e.product.id != null ? e.product.id : '')));
        if (id !== pid) continue;
        const c = centsFiche(ficheAnnonce(e));
        if (c != null) return c;
      }
    } catch (_) {}
    return null;
  }
  function recettePrix(url, methode, corps, entetes) {
    let u; try { u = new URL(url, location.origin); } catch (_) { return null; }
    if (!DE_VC(url) || !/^(POST|PUT|PATCH)$/i.test(String(methode || '')) || PAS_PRIX.test(u.pathname)) return null;
    if (typeof corps !== 'string' || !corps) return null;
    let c; try { c = JSON.parse(corps); } catch (_) { return null; }
    if (!c || typeof c !== 'object' || Array.isArray(c)) return null;
    // L'article : un segment du chemin, sinon une valeur du corps, que CETTE page a montré.
    const segs = u.pathname.split('/');
    let pid = segs.find((s) => /^\d{3,15}$/.test(s) && annoncesVuesPrix.has(s)) || '';
    const feuilles = []; let tableau = false;
    const marche = (v, ch) => {
      if (ch.length > 4 || Array.isArray(v)) { tableau = true; return; }
      if (v && typeof v === 'object') { for (const k of Object.keys(v).slice(0, 30)) marche(v[k], ch.concat(k)); return; }
      feuilles.push([ch, v]);
    };
    marche(c, []);
    if (!pid) { const f = feuilles.find(([, v]) => (typeof v === 'string' || typeof v === 'number') && annoncesVuesPrix.has(String(v))); if (f) pid = String(f[1]); }
    if (!pid) return null;                               // pas une annonce que la page a montrée : rien à apprendre
    const avant = annoncesVuesPrix.get(pid).cents;
    const base = { methode: String(methode).toUpperCase(), hote: u.hostname, chemin: normChemin(sansId(u.pathname)) };
    const non = (raison) => ({ recette: { ...base, rejouable: false, raison }, pid, cents: null });
    if (tableau) return non('corps-tableau');
    const modeleSegs = [];
    for (const s of segs) {
      if (s === pid) { modeleSegs.push('{produit}'); continue; }
      if (/\d{3,}/.test(s)) return non('chemin-ambigu');
      modeleSegs.push(s);
    }
    if (u.search && /\d{3,}|@/.test(u.search)) return non('adresse-a-parametres');
    const fixes = []; let cents = null, nPrix = 0;
    for (const [ch, v] of feuilles) {
      const cles = ch.map((k) => cleSure(k));
      if (cles.includes('{k}')) return non('cle-illisible');
      if ((typeof v === 'string' || typeof v === 'number') && String(v) === pid) { fixes.push([cles, '{produit}', typeof v]); continue; }
      const chemin = ch.join('.');
      const nombre = typeof v === 'number' ? v : (typeof v === 'string' && /^\d{1,7}([.,]\d{1,2})?$/.test(v) ? Number(v.replace(',', '.')) : null);
      if (nombre != null && isFinite(nombre) && CLE_PRIX_ECRIT.test(chemin)) {
        const enCents = /cents/i.test(chemin) ? (Number.isInteger(nombre) ? nombre : null) : Math.round(nombre * 100);
        if (enCents == null || !(enCents > 0)) return non('prix-illisible');
        nPrix++; cents = enCents;
        fixes.push([cles, /cents/i.test(chemin) ? '{prixCents}' : '{prix}', typeof v]);
        continue;
      }
      if (typeof v === 'boolean' || v === null) { fixes.push([cles, v, typeof v]); continue; }
      if (typeof v === 'string' && /^[A-Za-z_.:-]{1,40}$/.test(v)) { fixes.push([cles, v, 'string']); continue; }
      return non('valeur-inconnue');
    }
    if (nPrix !== 1) return nPrix ? non('plusieurs-prix') : null;
    if (cents === avant) return null;                     // pas un changement de prix
    const noms = Object.keys(nomsEntetes(entetes)).filter((k) => !ENTETES_INTERDITS.test(k)).slice(0, 20);
    return { recette: { ...base, rejouable: true, raison: '', modele: modeleSegs.join('/'), recherche: u.search || '', fixes, entetes: noms }, pid, cents };
  }
  function notePrixManuel(url, methode, statut, corps, entetes, texte) {
    try {
      if (!(statut >= 200 && statut < 300) || prixVcEnCours) return;
      const r = recettePrix(url, methode, corps, entetes);
      if (!r) return;
      if (!r.recette.rejouable) { post({ kind: 'vcprixappris', recette: r.recette }); return; }
      // Le nouveau prix relu dans la RÉPONSE ⇒ appris tout de suite ; sinon en attente de « Mes articles ».
      let lu = null; try { lu = texte ? centsDansReponse(JSON.parse(texte), r.pid) : null; } catch (_) { lu = null; }
      if (lu === r.cents) { post({ kind: 'vcprixappris', recette: Object.assign({}, r.recette, { relu: 'reponse' }) }); return; }
      prixEnAttente.set(r.pid, { cents: r.cents, recette: r.recette, at: Date.now() });
      post({ kind: 'vcprixappris', recette: Object.assign({}, r.recette, { rejouable: false, raison: 'pas-encore-relu' }) });
    } catch (_) {}
  }
  // ── BAISSER UN PRIX, SUR SON CLIC (l'ordre vient du fond par vc.js) ──
  let prixVcEnCours = false;
  try { surOrdreVc(async (event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'prix') return;
    const jeton = String(d.jeton || ''), produit = String(d.produit || '');
    const r = d.recette;
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    const fin = (o) => post(Object.assign({ kind: 'vcprixresultat', jeton }, o));
    if (window.top !== window || !/(^|\.)vestiairecollective\.com$/i.test(location.hostname)) return fin({ statut: 0, erreur: 'pas-vestiaire' });
    const avant = Number(d.avantCents), apres = Number(d.apresCents);
    if (!/^\d{3,15}$/.test(produit) || !Number.isInteger(avant) || !Number.isInteger(apres) || !(apres >= 100) || !(apres < avant)) return fin({ statut: 0, erreur: 'invalide' });
    if (!r || r.rejouable !== true || !/^(POST|PUT|PATCH)$/.test(String(r.methode)) || !/(^|\.)vestiairecollective\.com$/i.test(String(r.hote || ''))
      || typeof r.modele !== 'string' || !/^\/[\w\-/{}.]*$/.test(r.modele) || !Array.isArray(r.fixes)) return fin({ statut: 0, erreur: 'recette' });
    if (prixVcEnCours) return fin({ statut: 0, erreur: 'en-cours' });
    if (d.compte !== undefined && (!moiId || String(d.compte) !== moiId)) return fin({ statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });
    // Le prix LU AVANT, dans cette page : celui que tu as vu dans l'aperçu, sinon rien ne part.
    const vu = annoncesVuesPrix.get(produit);
    if (!vu) return fin({ statut: 0, erreur: 'annonce-non-vue' });
    if (vu.cents !== avant) return fin({ statut: 0, erreur: 'prix-change', prixVuCents: vu.cents });
    const h = {};
    for (const n of (Array.isArray(r.entetes) ? r.entetes : [])) {
      const k = String(n).toLowerCase();
      if (ENTETES_INTERDITS.test(k)) continue;
      if (!entetesApi || entetesApi[k] == null) return fin({ statut: 0, erreur: 'entetes' });
      h[k] = entetesApi[k];
    }
    h.accept = h.accept || 'application/json';
    const corps = {};
    try {
      for (const [ch, v, t] of r.fixes) {
        let x = v;
        if (v === '{prixCents}') x = t === 'string' ? String(apres) : apres;
        else if (v === '{prix}') x = t === 'number' ? apres / 100 : (apres % 100 ? (apres / 100).toFixed(2) : String(apres / 100));
        else if (v === '{produit}') x = t === 'number' ? Number(produit) : produit;
        poser(corps, ch.map(String), x);
      }
    } catch (_) { return fin({ statut: 0, erreur: 'recette' }); }
    h['content-type'] = 'application/json';
    const adresse = 'https://' + r.hote + r.modele.split('{produit}').join(encodeURIComponent(produit)) + (/^\?[\w=&.%:-]*$/.test(String(r.recherche || '')) ? r.recherche : '');
    prixVcEnCours = true;
    try {
      let statut = 0, rep = '', erreur = '', defi = false, ra = '';
      try {
        const res = await origFetch.call(window, adresse, { method: r.methode, credentials: 'include', headers: h, body: JSON.stringify(corps) });
        statut = Number(res.status) || 0;
        try { rep = String(await res.text()).slice(0, 400000); } catch (_) {}
        // (intégration 11nov-g2) La sécurité des comptes (5.366) voit aussi la baisse de prix : défi anti-robot (oui/non) et Retry-After.
        defi = defiDe(res, rep); ra = raDe(res);
      } catch (e) { erreur = String((e && e.message) || e).slice(0, 80) || 'reseau'; }
      // RELIRE APRÈS : la réponse si elle porte l'article, sinon « Mes articles » relu (la même adresse que la page).
      let prixVuCents = null, relu = '';
      if (statut >= 200 && statut < 300) {
        try { prixVuCents = rep ? centsDansReponse(JSON.parse(rep), produit) : null; if (prixVuCents != null) relu = 'reponse'; } catch (_) {}
        if (prixVuCents == null && vu.url) {
          try {
            const hl = Object.assign({}, h); delete hl['content-type'];
            const res2 = await origFetch.call(window, vu.url, { method: 'GET', credentials: 'include', headers: hl });
            if (res2.status >= 200 && res2.status < 300) {
              const t2 = String(await res2.text());
              noteAnnonces(vu.url, t2);
              prixVuCents = centsDansReponse(JSON.parse(t2), produit);
              if (prixVuCents != null) relu = 'liste';
            }
          } catch (_) {}
        }
        if (prixVuCents != null) annoncesVuesPrix.set(produit, { cents: prixVuCents, url: vu.url });
      }
      fin({ statut, prixVuCents, relu, erreur, defi, ra });
    } finally { prixVcEnCours = false; }
  }); } catch (_) {}

  // ══ 5.459 (28 nov., Julien : « fais-le toi-même dans l'extension ») — J'AIME VESTIAIRE : LA CLOCHE, LE MESSAGE, L'OFFRE ══
  // La spécification : docs/passation/2026-11-28-vestiaire-favoris-protocole.md (MESURÉE sur son compte). Tout part de CETTE
  // page (fetch de la page, cookies de la page, en-têtes que la page vient d'envoyer), une requête à la fois, au nom du compte
  // OUVERT ici (`moiId`), sur l'ordre du fond (SON clic dans le panneau) ; rien n'est inventé ni maquillé :
  //  · lire la cloche : `GET apiv2…/notification-feed/v2?offset=…&limit=60&category=updates` (pages de 60) — une carte
  //    `custom_community` « … vient d'aimer votre pièce » = { produit, acheteur } par l'identifiant de conversation
  //    `{acheteur}-{produit}` (jamais le pseudo pour relier ; le pseudo n'est qu'un libellé, gardé dans CE navigateur) ;
  //  · écrire à UNE personne : `POST /chat/channel/` (bloqué ⇒ rien) → `GET /chat/user/token` → Stream `query` (watch) →
  //    `query` (messages : un message du vendeur ⇒ « déjà contacté », rien) → `read` → ≥ 7 s → `POST …/message` ;
  //  · l'offre (facultative) : `GET …/negotiation-initial-conditions-view` (bornes `minOffer`/`maxOffer`) → `GET
  //    …/active-negotiation` (une négociation existe ⇒ pas d'offre) → ≥ 3,4 s → `POST /products/{p}/negotiations` ;
  //    prix entier, remonté au plancher, borné par Vestiaire ; si le texte annonce l'offre, l'offre part AVANT et le
  //    message seulement si Vestiaire l'a acceptée ;
  //  · vérification anti-robot visible, 401/403/429, défi ⇒ arrêt, la raison rendue au fond.
  // Stream : la clé (`api_key`), la connexion (`connection_id`) et le client (`x-stream-client`) sont ceux que la PAGE
  // vient d'utiliser (lus sur SES requêtes) ; jamais vus ⇒ rien ne part (« ouvre tes messages Vestiaire dans cet onglet »).
  let streamPage = null;
  function noteStreamPage(url, h) {
    try {
      if (!DE_STREAM(url)) return;
      const u = new URL(url, location.origin);
      const k = u.searchParams.get('api_key') || '', c = u.searchParams.get('connection_id') || '', us = u.searchParams.get('user_id') || '';
      if (!/^[\w-]{4,60}$/.test(k)) return;
      const e = nomsEntetes(h);
      const cl = /^[\w .\/=+:-]{1,120}$/.test(String(e['x-stream-client'] || '')) ? String(e['x-stream-client']) : '';
      streamPage = { hote: u.hostname, apiKey: k, conn: /^[\w-]{4,120}$/.test(c) ? c : ((streamPage && streamPage.apiKey === k && streamPage.conn) || ''), user: /^\d{3,15}$/.test(us) ? us : '', client: cl || ((streamPage && streamPage.client) || ''), at: Date.now() };
    } catch (_) {}
  }
  // 5.562 (7 déc.) : Stream ouvre sa connexion par WebSocket (`wss://…/connect?api_key=…`) et donne le `connection_id` dans
  //    son PREMIER message (`health.check`, avec `me.id`) — jamais dans une requête si la page n'a encore rien demandé. Lus
  //    ici, sans rien changer au WebSocket de la page ; la clé (publique, la même pour tout Vestiaire) gardée dans la page.
  const CLE_STREAM_MEMO = 'vrmVcStreamCle';
  const jetonStreamDe = (ut) => { const t = typeof ut === 'string' ? ut : ut && typeof ut === 'object' && typeof ut.token === 'string' ? ut.token : ''; return t.length >= 20 && t.length <= 4000 ? t : null; };
  const DE_STREAM_WS = (u) => u && u.protocol === 'wss:' && /(^|\.)(stream-chat\.com|stream-io-api\.com)$/i.test(u.hostname);
  function noteStreamMessage(hote, apiKey, data) {
    try {
      if (typeof data !== 'string' || data.length > 200000 || data.indexOf('connection_id') < 0) return;
      const m = JSON.parse(data); const c = m && m.connection_id; const me = m && m.me && m.me.id;
      if (!/^[\w-]{4,120}$/.test(String(c || ''))) return;
      streamPage = { hote, apiKey, conn: String(c), user: /^\d{3,15}$/.test(String(me || '')) ? String(me) : ((streamPage && streamPage.user) || ''), client: (streamPage && streamPage.client) || '', at: Date.now() };
      if (/^\d{3,15}$/.test(String(me || '')) && (!moiId || moiSource === 'stream') && moiId !== String(me)) { moiId = String(me); moiSource = 'stream'; post({ kind: 'vcmoi', id: moiId, source: 'stream', forme: [] }); }
    } catch (_) {}
  }
  function noteStreamWs(url, ws) {
    try {
      const u = new URL(String(url));
      if (!DE_STREAM_WS(u)) return;
      const k = u.searchParams.get('api_key') || '';
      if (!/^[\w-]{4,60}$/.test(k)) return;
      const hote = u.hostname.replace(/^ws\./i, '');
      try { localStorage.setItem(CLE_STREAM_MEMO, JSON.stringify({ k, hote })); } catch (_) {}
      if (!streamPage || streamPage.apiKey !== k) streamPage = { hote, apiKey: k, conn: '', user: '', client: '', at: Date.now() };
      ws.addEventListener('message', (e) => noteStreamMessage(hote, k, e && e.data));
      ws.addEventListener('close', () => { try { if (streamPage && streamPage.apiKey === k) streamPage.conn = ''; } catch (_) {} });
    } catch (_) {}
  }
  const WS0Vrm = window.WebSocket || null;   // l'original : la connexion de VRM ne passe jamais par l'enveloppe
  try {
    const WS0 = WS0Vrm;
    if (WS0) {
      const WSv = function WebSocket(url, protocols) { const ws = arguments.length > 1 ? new WS0(url, protocols) : new WS0(url); noteStreamWs(url, ws); return ws; };
      WSv.prototype = WS0.prototype;
      for (const k of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) try { Object.defineProperty(WSv, k, { value: WS0[k] }); } catch (_) {}
      window.WebSocket = commeNatifWs(WSv, WS0);
    }
  } catch (_) {}
  function commeNatifWs(f, orig) {
    try {
      for (const k of ['name', 'length']) Object.defineProperty(f, k, { value: orig[k], configurable: true });
      const texte = Function.prototype.toString.call(orig);
      Object.defineProperty(f, 'toString', { value: function toString() { return texte; }, configurable: true, writable: true });
    } catch (_) {}
    return f;
  }
  // La connexion de VRM : la clé vue (ou gardée), SON jeton ; attend `health.check` 10 s au plus ; fermée à la fin de l'envoi.
  let wsVrm = null;
  const STREAM_VIVANT_MS = 120000;   // une connexion Stream vivante donne signe de vie (health.check) toutes les ~30 s
  function connexionStreamFav(sp0, jeton, vendeur) {
    return new Promise((resolve) => {
      let fini = false; const fin = (v) => { if (!fini) { fini = true; resolve(v); } };
      try {
        const hote = sp0.hote || 'chat.stream-chat.com';
        const json = JSON.stringify({ user_id: String(vendeur), user_details: { id: String(vendeur) }, client_request_id: idRequete() });
        const url = `wss://${hote}/connect?json=${encodeURIComponent(json)}&api_key=${encodeURIComponent(sp0.apiKey)}&authorization=${encodeURIComponent(jeton)}&stream-auth-type=jwt`;
        try { if (wsVrm) wsVrm.close(); } catch (_) {}
        if (!WS0Vrm) return fin(null);
        const ws = new WS0Vrm(url); wsVrm = ws;
        ws.addEventListener('message', (e) => { try { const m = JSON.parse(String(e.data || '')); if (m && /^[\w-]{4,120}$/.test(String(m.connection_id || ''))) { streamPage = { hote, apiKey: sp0.apiKey, conn: String(m.connection_id), user: /^\d{3,15}$/.test(String((m.me && m.me.id) || '')) ? String(m.me.id) : String(vendeur), client: sp0.client || '', at: Date.now(), vrm: true }; fin(streamPage); } } catch (_) {} });
        ws.addEventListener('error', () => fin(null));
        ws.addEventListener('close', () => { fin(null); try { if (streamPage && streamPage.vrm) streamPage.conn = ''; } catch (_) {} if (wsVrm === ws) wsVrm = null; });
        setTimeout(() => fin(null), 10000);
      } catch (_) { fin(null); }
    });
  }
  function cleStreamGardee() { try { const o = JSON.parse(localStorage.getItem(CLE_STREAM_MEMO) || 'null'); return o && /^[\w-]{4,60}$/.test(String(o.k || '')) ? { hote: /^[\w.-]{4,80}$/.test(String(o.hote || '')) ? String(o.hote) : 'chat.stream-chat.com', apiKey: String(o.k), conn: '', user: '', client: '' } : null; } catch (_) { return null; } }
  const SEL_VERIF_VC = 'iframe[src*="captcha-delivery"], iframe[src*="datadome"], #datadome-captcha, iframe[src*="recaptcha"], iframe[src*="hcaptcha"], iframe[src*="challenges.cloudflare"]';
  function verifVisibleVc() {
    try { for (const el of document.querySelectorAll(SEL_VERIF_VC)) { const r = el.getBoundingClientRect(); if (r && r.width > 20 && r.height > 20) return true; } } catch (_) {}
    return false;
  }
  const API_FAV = 'https://apiv2.vestiairecollective.com';
  const Q_FAV = 'isoCountry=FR&x-siteid=1&x-language=fr&x-currency=EUR';
  const ID_FAV = /^\d{3,15}$/;
  // 5.562 : mesuré (protocole §2), apiv2 n'a besoin que des cookies de la page — aucun en-tête vu n'est plus « rien ne part ».
  const entetesFav = () => {
    const h = {};
    for (const k of Object.keys(entetesApi || {})) if (!ENTETES_INTERDITS.test(k) && !/^(authorization)$/i.test(k)) h[k] = entetesApi[k];
    h.accept = h.accept || 'application/json';
    return h;
  };
  const attendreFav = (ms) => new Promise((r) => setTimeout(r, Math.max(0, Number(ms) || 0)));
  const idRequete = () => { try { if (self.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (_) {} return Date.now().toString(16) + '-' + Math.random().toString(16).slice(2, 10); };
  // UNE requête de la page ; une vérification visible ⇒ rien ne part.
  async function requeteFav(adresse, methode, corps, h) {
    if (verifVisibleVc()) return { statut: 0, json: null, erreur: 'verification', defi: true, ra: '' };
    let statut = 0, texte = '', erreur = '', defi = false, ra = '';
    try {
      const res = await origFetch.call(window, adresse, Object.assign({ method: methode, credentials: DE_STREAM(adresse) ? 'omit' : 'include', headers: h }, corps != null ? { body: JSON.stringify(corps) } : {}));
      statut = Number(res.status) || 0;
      try { texte = String(await res.text()).slice(0, 400000); } catch (_) {}
      defi = defiDe(res, texte); ra = raDe(res);
    } catch (e) { erreur = 'reseau'; }
    let json = null; try { json = texte ? JSON.parse(texte) : null; } catch (_) { json = null; }
    return { statut, json, erreur, defi, ra, motif: statut >= 400 ? motifRefusFav(json) : '', code: statut >= 400 ? codeRefusFav(json) : '' };
  }
  // 5.621 (diagnostic, Santé du panneau) : le CODE d'erreur que le serveur donne (Stream : un petit nombre, `code` ; apiv2 :
  //    `errors[0].code`, un mot) — jamais son texte. Gardé seulement s'il a la forme d'un code (aucun identifiant : pas de
  //    suite de 4 chiffres ou plus), sinon ''.
  function codeRefusFav(j) {
    try {
      if (!j || typeof j !== 'object') return '';
      const e0 = Array.isArray(j.errors) && j.errors[0] && typeof j.errors[0] === 'object' ? j.errors[0] : null;
      const c = String(j.code != null ? j.code : e0 && e0.code != null ? e0.code : '');
      return /^(\d{1,3}|[A-Za-z][\w.:-]{0,39})$/.test(c) && !/\d{4,}/.test(c) ? c : '';
    } catch (_) { return ''; }
  }
  // 5.621 (12 déc., Julien : « Rien n'est parti (refus 400) », sans savoir QUELLE requête ni pourquoi) — LE MOTIF D'UN REFUS,
  // en UN mot choisi ici (jamais le texte du serveur : il peut porter un identifiant). Stream répond
  // `{ code, message, StatusCode }` (code 4 = entrée refusée, 16 = introuvable, 17 = pas le droit, 40/41/43 = jeton) ;
  // apiv2 répond `{ errors: [{ code, title, detail }] }` ou `{ message }`. Rien de reconnu ⇒ ''.
  function motifRefusFav(j) {
    try {
      if (!j || typeof j !== 'object') return '';
      const e0 = Array.isArray(j.errors) && j.errors[0] && typeof j.errors[0] === 'object' ? j.errors[0] : null;
      const t = [j.message, j.error, j.detail, e0 && e0.title, e0 && e0.detail, e0 && e0.code].filter((x) => typeof x === 'string').join(' ').slice(0, 600);
      const c = Number(j.code);
      if (/connection[_ ]?id|connection/i.test(t)) return 'connexion';
      if ([40, 41, 43].includes(c) || /\b(jwt|token|signature|expired)\b/i.test(t)) return 'jeton';
      if (/eligib/i.test(t)) return 'eligibilite';
      if (/block|banned|muted/i.test(t)) return 'bloque';
      if (c === 17 || /not allowed|permission|forbidden|not a member/i.test(t)) return 'droits';
      if (c === 16 || /not found|does ?n.t exist|does not exist|introuvable/i.test(t)) return 'introuvable';
      if (c === 9 || /rate limit|too many/i.test(t)) return 'rythme';
      if (c === 4 || /invalid|required|must be|validation/i.test(t)) return 'entree';
      return '';
    } catch (_) { return ''; }
  }
  const reussie = (r) => r.statut >= 200 && r.statut < 300;
  // Un refus qui ARRÊTE tout (le fond pose la pause, la sécurité du compte) : défi, vérification, 401/403/429, réseau.
  const arretFav = (r) => r.defi || r.erreur === 'verification' || r.erreur === 'reseau' || r.statut === 401 || r.statut === 403 || r.statut === 429;
  // 20 déc. : la cloche se relit à l'adresse APPRISE de la page quand Vestiaire en a changé (`d.adresse`, validée par le fond :
  //   hôte Vestiaire, `{offset}` seul changé), sinon à l'adresse mesurée le 28 nov. Les cartes se lisent par leur forme (`cartesDe`).
  function adresseClocheFav(d) {
    const a = String((d && d.adresse) || '');
    try {
      const u = new URL(a.replace('{offset}', '0'));
      if (a.length <= 400 && u.protocol === 'https:' && /(^|\.)vestiairecollective\.com$/i.test(u.hostname) && !/[{}]/.test(a.replace('{offset}', ''))) return a;
    } catch (_) {}
    return `${API_FAV}/notification-feed/v2?offset={offset}&limit=60&category=updates&${Q_FAV}`;
  }
  async function lireClocheFav(d, fin) {
    if (!moiId || String(d.compte || '') !== moiId) return fin({ etape: 'compte', statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });
    const h = entetesFav(); if (!h) return fin({ etape: 'cloche', statut: 0, erreur: 'entetes' });
    const modele = adresseClocheFav(d);
    let pas = 60; try { pas = Math.min(100, Math.max(1, Number(new URL(modele.replace('{offset}', '0')).searchParams.get('limit')) || 60)); } catch (_) {}
    const pages = modele.includes('{offset}') ? Math.min(10, Math.max(1, Math.floor(Number(d.pages) || 5))) : 1;
    const aimes = [], vus = new Set(); let lues = 0, complet = false, statut = 0;
    for (let i = 0; i < pages; i++) {
      const r = await requeteFav(modele.replace('{offset}', String(i * pas)), 'GET', null, h);
      statut = r.statut;
      if (!reussie(r)) return fin({ etape: 'cloche', statut: r.statut, erreur: r.erreur || 'refus', defi: r.defi, ra: r.ra, aimes, lues });
      const data = cartesDe(r.json);
      if (!data) return fin({ etape: 'cloche', statut: r.statut, erreur: 'forme', aimes, lues });
      lues += data.length;
      for (const e of data.slice(0, 200)) { const a = aimeDeCarte(e); if (a && !vus.has(a.acheteur + '-' + a.produit)) { vus.add(a.acheteur + '-' + a.produit); aimes.push(a); } }
      if (data.length < pas) { complet = true; break; }
      if (i < pages - 1) await attendreFav(1200 + Math.floor(Math.random() * 1800));
    }
    fin({ etape: 'fini', statut, aimes: aimes.slice(0, 600), lues, complet });
  }
  // Les bornes d'une offre lues chez Vestiaire (centimes) — ou null (rien d'inventé : une forme inconnue ⇒ pas d'offre).
  function bornesOffreFav(json, prixC) {
    const cents = (v) => {
      if (v && typeof v === 'object') {
        if (Number.isInteger(v.cents) && v.cents > 0) return v.cents;
        const a = v.amount != null ? v.amount : v.value;
        if (typeof a === 'number' && isFinite(a) && a > 0) return Math.round(a * 100);
        return null;
      }
      if (typeof v === 'number' && isFinite(v) && v > 0 && (!prixC || v * 100 <= prixC)) return Math.round(v * 100);   // un nombre nu : des euros (offre en euros entiers), jamais au-dessus du prix
      return null;
    };
    let min = null, max = null;
    const marche = (o, p) => {
      if (!o || typeof o !== 'object' || p > 3) return;
      for (const k of Object.keys(o).slice(0, 60)) {
        if (/^min(imum)?Offer$/i.test(k) && min == null) min = cents(o[k]);
        else if (/^max(imum)?Offer$/i.test(k) && max == null) max = cents(o[k]);
        else if (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) marche(o[k], p + 1);
      }
    };
    marche(json && json.data && typeof json.data === 'object' ? json.data : json, 0);
    return min != null && max != null && min <= max ? { min, max } : null;
  }
  let favEnCours = false;
  async function envoyerAUnAime(d, fin) {
    const produit = String(d.produit || ''), acheteur = String(d.acheteur || ''), vendeur = String(d.compte || '');
    const modele = typeof d.texte === 'string' ? d.texte.slice(0, 2000) : '';
    const o = d.offre && typeof d.offre === 'object' ? d.offre : null;
    const trace = [];
    let pseudoCanal = '';   // 5.621 : le pseudo que Vestiaire donne pour CETTE personne (`data.buyer`, même identifiant)
    let canal = '';         // 5.690 : 'page' (la requête apprise de la page) ou 'mesuree' (la forme du 28 nov.)
    const finir = (x) => fin(Object.assign({ trace }, pseudoCanal ? { pseudo: pseudoCanal } : {}, canal ? { canal } : {}, x));
    if (!ID_FAV.test(produit) || !ID_FAV.test(acheteur) || !modele.trim()) return finir({ etape: 'invalide', statut: 0, erreur: 'invalide' });
    if (o && !(Number.isInteger(o.prixCents) && o.prixCents >= 100 && Number.isInteger(o.voulueCents) && o.voulueCents >= 100 && o.voulueCents < o.prixCents && (o.plancherCents == null || Number.isInteger(o.plancherCents)))) return finir({ etape: 'invalide', statut: 0, erreur: 'invalide' });
    if (!o && /\{prix_offre\}/.test(modele)) return finir({ etape: 'invalide', statut: 0, erreur: 'invalide' });
    if (!moiId || vendeur !== moiId) return finir({ etape: 'compte', statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });
    if (acheteur === moiId) return finir({ etape: 'invalide', statut: 0, erreur: 'invalide' });
    if (favEnCours || offreEnCours) return finir({ etape: 'invalide', statut: 0, erreur: 'en-cours' });
    const h = entetesFav(); if (!h) return finir({ etape: 'channel', statut: 0, erreur: 'entetes' });
    const conv = acheteur + '-' + produit;
    const hj = Object.assign({}, h, { 'content-type': 'application/json' });
    const stop = (etape, r) => finir({ etape, statut: r.statut, erreur: r.erreur || (r.statut === 404 ? 'introuvable' : 'refus'), defi: r.defi === true, ra: r.ra || '', motif: r.motif || '', code: r.code || '' });
    favEnCours = true;
    try {
      // 1. la conversation (ce que fait la page au clic sur la notification) ; bloquée ⇒ rien.
      // 5.690 : la requête que la PAGE a faite pour ouvrir une conversation (apprise), sinon la forme mesurée le 28 nov.
      const rc = requeteCanalFav(acheteur, vendeur, produit, hj); canal = rc.recette;
      let r = await requeteFav(rc.adresse, 'POST', rc.corps, rc.h); trace.push('channel');
      if (!reussie(r)) return stop('channel', r);
      const ch = r.json && r.json.data;
      if (!ch || ch.type !== 'chat_channel' || String(ch.id) !== conv) return finir({ etape: 'channel', statut: r.statut, erreur: 'canal-inconnu' });
      { const b = ch.buyer && typeof ch.buyer === 'object' ? ch.buyer : null; const u = b && String(b.id == null ? '' : b.id) === acheteur && typeof b.username === 'string' ? b.username.trim() : ''; if (PSEUDO_AIME_OK.test(u)) pseudoCanal = u; }
      const bloque = ch.globalBlock === true || ch.channelBlock === true || [ch.buyer, ch.seller].some((p) => p && typeof p === 'object' && (p.globalBlock === true || p.channelBlock === true));
      if (bloque) return finir({ etape: 'bloque', statut: r.statut, saute: 'bloque' });
      // 2. le jeton de la messagerie (Stream), demandé par la page à chaque ouverture.
      r = await requeteFav(`${API_FAV}/chat/user/token`, 'GET', null, h); trace.push('token');
      if (!reussie(r)) return stop('token', r);
      // 5.562 (7 déc.) : MESURÉ le 3 nov., `userToken` est un OBJET `{ token, provider: 'stream', expirationDate }` — la 5.459
      //    n'acceptait qu'un texte : AUCUN envoi n'a jamais pu partir (« Rien n'est parti (jeton 200) »). Les deux formes.
      const jeton = jetonStreamDe(r.json && r.json.data && r.json.data.userToken);
      if (!jeton) return finir({ etape: 'token', statut: r.statut, erreur: 'jeton' });
      let sp = streamPage || cleStreamGardee();
      // 5.621 (12 déc., la cause la plus probable du « refus 400 » de Julien) : une connexion Stream VIVANTE reçoit un
      //    `health.check` (avec son `connection_id`) toutes les 30 s environ, et chacun rafraîchit `streamPage.at`. Plus de 2 min
      //    sans nouvelle (Mac en veille, onglet gelé, réseau changé) : la connexion de la page est très probablement morte chez
      //    Stream sans que son WebSocket se soit fermé — la réutiliser rend 400 au `query(watch)`. VRM ouvre alors SA connexion
      //    (le jeton que Vestiaire vient de donner) AVANT de lire le fil, sans rien demander à Julien.
      if (sp && sp.apiKey && sp.conn && !sp.vrm && !(Date.now() - Number(sp.at || 0) < STREAM_VIVANT_MS)) sp = Object.assign({}, sp, { conn: '' });
      // 5.562 : la clé vue (requête ou WebSocket de la page), mais pas de connexion vivante ⇒ VRM ouvre SA connexion Stream
      //    avec le jeton que Vestiaire vient de donner, comme la page le fait en ouvrant la messagerie.
      if (sp && sp.apiKey && !sp.conn) sp = await connexionStreamFav(sp, jeton, vendeur);
      if (!sp || !sp.apiKey || !sp.conn) return finir({ etape: 'stream', statut: 0, erreur: 'stream-pas-vu' });
      if (sp.user && sp.user !== vendeur) return finir({ etape: 'stream', statut: 0, erreur: 'autre-compte' });
      const base = `https://${sp.hote}/channels/messaging/${encodeURIComponent(conv)}`;
      let qs = `?user_id=${encodeURIComponent(vendeur)}&connection_id=${encodeURIComponent(sp.conn)}&api_key=${encodeURIComponent(sp.apiKey)}`;
      const hs = () => Object.assign({ authorization: jeton, 'stream-auth-type': 'jwt', 'content-type': 'application/json', 'x-client-request-id': idRequete() }, sp.client ? { 'x-stream-client': sp.client } : {});
      // 3. le fil : déjà un message du vendeur ⇒ « déjà contacté », rien n'est écrit.
      r = await requeteFav(base + '/query' + qs, 'POST', { data: {}, state: true, watch: true, presence: false }, hs()); trace.push('watch');
      // 5.621 (12 déc., « Rien n'est parti (refus 400) ») : `watch: true` exige une connexion VIVANTE à Stream. La connexion
      //    reprise de la page (son WebSocket, ou un `connection_id` lu sur une de ses requêtes) peut être morte sans que la page
      //    l'ait fermée (veille du Mac, réseau changé, onglet en arrière-plan) : Stream répond alors 400. UNE fois, et
      //    seulement pour cette LECTURE du fil (rien n'est écrit chez la personne) : VRM ouvre SA connexion avec le jeton que
      //    Vestiaire vient de donner, puis relit le fil. Toujours 400 ⇒ rien ne part, l'étape et le motif sont dits.
      if (r.statut === 400 && !r.defi && !sp.vrm) {
        const sp2 = await connexionStreamFav(sp, jeton, vendeur); trace.push('stream');
        if (sp2 && sp2.conn && (!sp2.user || sp2.user === vendeur)) {
          sp = sp2;
          qs = `?user_id=${encodeURIComponent(vendeur)}&connection_id=${encodeURIComponent(sp.conn)}&api_key=${encodeURIComponent(sp.apiKey)}`;
          r = await requeteFav(base + '/query' + qs, 'POST', { data: {}, state: true, watch: true, presence: false }, hs()); trace.push('watch');
        }
      }
      if (!reussie(r)) return stop('watch', r);
      r = await requeteFav(base + '/query' + qs, 'POST', { data: {}, state: true, messages: { limit: 25, id_lt: null } }, hs()); trace.push('messages');
      if (!reussie(r)) return stop('messages', r);
      const msgs = r.json && Array.isArray(r.json.messages) ? r.json.messages : null;
      if (!msgs) return finir({ etape: 'messages', statut: r.statut, erreur: 'fil-illisible' });
      if (msgs.some((m) => m && m.type !== 'deleted' && !m.deleted_at && ((m.user && String(m.user.id) === vendeur) || String(m.user_id || '') === vendeur))) return finir({ etape: 'deja', statut: r.statut, saute: 'deja' });
      r = await requeteFav(base + '/read' + qs, 'POST', {}, hs()); trace.push('read');
      if (arretFav(r)) return stop('read', r);
      // 4. l'offre (facultative) : bornes lues, aucune négociation en cours, prix entier remonté au plancher et borné.
      const faireOffre = async () => {
        await attendreFav(Math.max(3400, Number(d.delaiOffreMs) || 0));
        if (verifVisibleVc()) return { stop: { statut: 0, erreur: 'verification', defi: true }, etape: 'offre' };
        let x = await requeteFav(`${API_FAV}/products/${produit}/negotiation-initial-conditions-view?${Q_FAV}`, 'GET', null, h); trace.push('conditions');
        if (arretFav(x)) return { stop: x, etape: 'conditions' };
        const bornes = reussie(x) ? bornesOffreFav(x.json, o.prixCents) : null;
        if (!bornes) return { saute: 'bornes-pas-lues' };
        x = await requeteFav(`${API_FAV}/products/${produit}/active-negotiation?${Q_FAV}`, 'GET', null, h); trace.push('active');
        if (arretFav(x)) return { stop: x, etape: 'active' };
        if (reussie(x) && x.json && x.json.data && typeof x.json.data === 'object') return { saute: 'negociation-en-cours' };
        if (x.statut !== 404 && !reussie(x)) return { saute: 'negociation-pas-su' };
        let e = Math.floor(o.voulueCents / 100);
        if (o.plancherCents != null && e * 100 < o.plancherCents) e = Math.ceil(o.plancherCents / 100);
        const minE = Math.ceil(bornes.min / 100), maxE = Math.floor(bornes.max / 100);
        if (e < minE) e = minE;
        if (e > maxE) e = maxE;
        if (o.plancherCents != null && e * 100 < o.plancherCents) return { saute: 'bornes-sous-plancher' };
        if (!(e >= 1) || e * 100 >= o.prixCents) return { saute: 'offre-au-prix' };
        x = await requeteFav(`${API_FAV}/products/${produit}/negotiations?${Q_FAV}`, 'POST', { offerInWholeNumber: e, buyerId: acheteur, sellerCurrency: 'EUR' }, hj); trace.push('offre');
        if (!reussie(x)) return arretFav(x) ? { stop: x, etape: 'offre' } : { saute: 'offre-refusee', statut: x.statut };
        const n = x.json && x.json.data;
        const pc = n && n.price && Number.isInteger(n.price.cents) ? n.price.cents : null;
        const ok = !!(n && n.type === 'negotiation' && n.lastEvent && n.lastEvent.action === 'offer' && n.isClosed !== true && (pc == null || pc === e * 100));
        return ok ? { ok: true, cents: e * 100 } : { saute: 'offre-pas-confirmee', incertaine: true, cents: e * 100 };
      };
      let offre = null;
      if (o && o.avant === true) {
        const of = await faireOffre();
        if (of.stop) return stop(of.etape, of.stop);
        if (!of.ok) return finir({ etape: 'offre', statut: of.statut || 0, saute: of.saute, offre: of.incertaine ? { cents: of.cents, confirme: false } : null });
        offre = { cents: of.cents, confirme: true };
      }
      // 5. le message (≥ 7 s après l'ouverture du fil, comme sa frappe mesurée).
      await attendreFav(Math.max(7000, Number(d.delaiMessageMs) || 0));
      if (verifVisibleVc()) return finir({ etape: 'message', statut: 0, erreur: 'verification', defi: true, offre });
      const texte = offre ? modele.split('{prix_offre}').join(String(offre.cents / 100) + ' €') : modele;
      r = await requeteFav(base + '/message' + qs, 'POST', { message: { text: texte } }, hs()); trace.push('message');
      if (!reussie(r)) return finir({ etape: 'message', statut: r.statut, erreur: r.erreur || 'refus', defi: r.defi === true, ra: r.ra || '', offre, motif: r.motif || '', code: r.code || '' });
      const mm = r.json && r.json.message;
      let message = !!(mm && mm.text === texte && mm.user && String(mm.user.id) === vendeur);
      // 5.690 : « envoyé » seulement RELU — le fil relu chez Stream (une lecture) doit montrer CE message, de CE vendeur
      //    (même identifiant si Stream l'a donné, même texte). Pas relu ⇒ « pas confirmé », jamais « envoyé ».
      if (message) {
        await attendreFav(1200 + Math.floor(Math.random() * 1300));
        const rr = await requeteFav(base + '/query' + qs, 'POST', { data: {}, state: true, messages: { limit: 25, id_lt: null } }, hs()); trace.push('relu');
        const lus = reussie(rr) && rr.json && Array.isArray(rr.json.messages) ? rr.json.messages : null;
        message = !!(lus && lus.some((x) => x && x.type !== 'deleted' && !x.deleted_at && (!mm.id || String(x.id) === String(mm.id)) && x.text === texte && ((x.user && String(x.user.id) === vendeur) || String(x.user_id || '') === vendeur)));
      }
      if (o && o.avant !== true) {
        const of = await faireOffre();
        if (of.stop) return finir({ etape: of.etape, statut: of.stop.statut, erreur: of.stop.erreur || 'refus', defi: of.stop.defi === true, ra: of.stop.ra || '', message });
        offre = of.ok ? { cents: of.cents, confirme: true } : (of.incertaine ? { cents: of.cents, confirme: false } : null);
        return finir({ etape: 'fini', statut: r.statut, message, offre, sauteOffre: of.ok ? '' : of.saute });
      }
      finir({ etape: 'fini', statut: r.statut, message, offre });
    } finally { favEnCours = false; }
  }
  try { surOrdreVc((event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'vcfav') return;
    const jeton = String(d.jeton || '');
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    const fin = (o) => post(Object.assign({ kind: 'vcfavresultat', jeton }, o));
    if (window.top !== window || !/(^|\.)vestiairecollective\.com$/i.test(location.hostname)) return fin({ etape: 'invalide', statut: 0, erreur: 'pas-vestiaire' });
    if (d.quoi === 'lire') lireClocheFav(d, fin).catch(() => fin({ etape: 'cloche', statut: 0, erreur: 'interrompu' }));
    else if (d.quoi === 'envoi') envoyerAUnAime(d, fin).catch(() => fin({ etape: 'invalide', statut: 0, erreur: 'interrompu' }));
    else fin({ etape: 'invalide', statut: 0, erreur: 'invalide' });
  }); } catch (_) {}

  // ══ 5.537 (4 déc., parité Vestiaire) — LA VEILLE DES MESSAGES ET LA SANTÉ DE TON COMPTE, PAR LA PAGE ══════════════
  // L'ordre `vclecture` (du fond seulement) : UNE lecture que la page fait comme le site, au nom du compte de CETTE page
  // (`moiId`), avec ses en-têtes (`entetesFav`), une vérification visible ⇒ rien ne part (`requeteFav`). Deux adresses
  // ÉCRITES ICI, jamais une adresse reçue :
  //   · `messages` : le fil des notifications « messages » (`notification-feed/v2?category=messages`, forme MESURÉE le
  //     3 nov. : `data[]`, `productLink.meta.{type:'chat', data.id}`, `date`, `senderId`, `lastChatMessage`, `productTitle`) ;
  //   · `moi` : TON profil (`users/{id}`, forme MESURÉE le 28 oct. : `data.sellerRating.badge`, `.goals.{conformity,cx,
  //     shipping,volume}`, `data.statistics.{passRate,productsSold}`, `data.vacation.{active,hasOngoingOrUpcomingVacation}`).
  // Jamais un nom, un pseudo, un avatar, une adresse ni un e-mail : des nombres, des mots de Vestiaire, le texte du message
  // (Julien, 28 nov. : la notification montre la vraie question) et le titre de l'article.
  const nbVc = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  function santeVcDeJson(o) {
    const d = o && o.data && typeof o.data === 'object' ? o.data : null;
    if (!d || String(d.id == null ? '' : d.id) !== moiId) return null;
    const sr = d.sellerRating && typeof d.sellerRating === 'object' ? d.sellerRating : {};
    const g = sr.goals && typeof sr.goals === 'object' ? sr.goals : {};
    const st = d.statistics && typeof d.statistics === 'object' ? d.statistics : {};
    const va = d.vacation && typeof d.vacation === 'object' ? d.vacation : {};
    return { badge: typeof sr.badge === 'string' && /^[\w -]{1,40}$/.test(sr.badge) ? sr.badge : '', objectifs: { conformite: nbVc(g.conformity), cx: nbVc(g.cx), expedition: nbVc(g.shipping), volume: nbVc(g.volume) },
      passRate: nbVc(st.passRate), vendus: nbVc(st.productsSold), vacances: typeof va.active === 'boolean' ? va.active : null, vacancesPrevues: typeof va.hasOngoingOrUpcomingVacation === 'boolean' ? va.hasOngoingOrUpcomingVacation : null };
  }
  function messagesVcDeJson(o) {
    if (!o || !Array.isArray(o.data)) return null;
    const par = new Map();
    for (const e of o.data.slice(0, 120)) {
      const lien = e && e.productLink && e.productLink.meta;
      if (!lien || lien.type !== 'chat' || !lien.data) continue;
      if (e.eventType && e.eventType !== 'chat_message_new') continue;
      const conv = String(lien.data.id == null ? '' : lien.data.id);
      if (!ID_CONV.test(conv)) continue;
      const at = Date.parse(dateMsg({ date: e.date }) || '');
      if (!Number.isFinite(at)) continue;
      const prec = par.get(conv); if (prec && prec.at >= at) continue;
      const auteur = typeof e.senderId === 'string' || typeof e.senderId === 'number' ? String(e.senderId) : '';
      par.set(conv, { conv, at, deMoi: moiId && auteur ? auteur === moiId : null, apercu: typeof e.lastChatMessage === 'string' ? propreTexte(e.lastChatMessage, 600) : '',
        titre: typeof e.productTitle === 'string' ? coupe(e.productTitle.replace(/\s+/g, ' ').trim(), 90) : '', lu: e.status === 'read' });
    }
    return [...par.values()];
  }
  let lectureVcEnCours = false;
  try { surOrdreVc(async (event) => {
    const d = event && event.data;
    if (event.source !== window || !d || d.__tag !== 'CANCALE_VC_ORDRE' || d.kind !== 'vclecture') return;
    const jeton = String(d.jeton || '');
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    const fin = (o) => post(Object.assign({ kind: 'vclectureresultat', jeton }, o));
    if (window.top !== window || !/(^|\.)vestiairecollective\.com$/i.test(location.hostname)) return fin({ statut: 0, erreur: 'pas-vestiaire' });
    if (!moiId || String(d.compte || '') !== moiId) return fin({ statut: 0, erreur: moiId ? 'autre-compte' : 'compte-pas-su' });
    if (!(d.quoi === 'messages' || d.quoi === 'moi' || d.quoi === 'annonces')) return fin({ statut: 0, erreur: 'invalide' });
    const h = entetesFav(); if (!h) return fin({ statut: 0, erreur: 'entetes' });
    // 5.711 : UNE page de « Mes articles », à l'adresse que SA page a demandée (seul `offset` change) ; la réponse suit le
    //    chemin de la capture ordinaire (`noteAnnonces` : mêmes champs, même compte) — rien d'autre ne quitte la page.
    if (d.quoi === 'annonces') {
      if (!derniereListeVc) return fin({ statut: 0, quoi: 'annonces', erreur: 'liste-pas-vue', moi: moiId });
      const off = Math.max(0, Math.min(5000, Math.floor(Number(d.offset) || 0)));
      let u2; try { u2 = new URL(derniereListeVc); u2.searchParams.set('offset', String(off)); } catch (_) { return fin({ statut: 0, quoi: 'annonces', erreur: 'liste-pas-vue', moi: moiId }); }
      if (lectureVcEnCours) return fin({ statut: 0, erreur: 'en-cours' });
      lectureVcEnCours = true;
      try {
        const r = await requeteFav(u2.href, 'GET', null, h);
        if (!reussie(r)) return fin({ statut: r.statut, erreur: r.erreur || 'refus', defi: r.defi === true });
        const arr = r.json && typeof r.json === 'object' ? (tableauAnnonces(r.json) || []) : null;
        if (!arr || !listeConnue(r.json, arr)) return fin({ statut: r.statut, quoi: 'annonces', erreur: 'forme', moi: moiId });
        noteAnnonces(u2.href, JSON.stringify(r.json));
        const lim = Math.floor(Number(u2.searchParams.get('limit')) || 0);
        const total = r.json.meta && typeof r.json.meta.count === 'number' ? r.json.meta.count : null;
        return fin({ statut: r.statut, quoi: 'annonces', lus: arr.length, total, limite: lim > 0 ? lim : arr.length, moi: moiId });
      } finally { lectureVcEnCours = false; }
    }
    if (lectureVcEnCours) return fin({ statut: 0, erreur: 'en-cours' });
    lectureVcEnCours = true;
    try {
      const adresse = d.quoi === 'messages' ? `${API_FAV}/notification-feed/v2?offset=0&limit=60&category=messages&${Q_FAV}` : `${API_FAV}/users/${moiId}?${Q_FAV}`;
      const r = await requeteFav(adresse, 'GET', null, h);
      if (!reussie(r)) return fin({ statut: r.statut, erreur: r.erreur || 'refus', defi: r.defi === true });
      if (d.quoi === 'moi') { try { posterAvatarVc(r.json && r.json.data); } catch (_) {} const sv = santeVcDeJson(r.json); return fin(sv ? { statut: r.statut, quoi: 'moi', sante: sv, moi: moiId } : { statut: r.statut, quoi: 'moi', erreur: 'forme', moi: moiId }); }
      const l = messagesVcDeJson(r.json);
      return fin(l ? { statut: r.statut, quoi: 'messages', convs: l, moi: moiId } : { statut: r.statut, quoi: 'messages', erreur: 'forme', moi: moiId });
    } finally { lectureVcEnCours = false; }
  }); } catch (_) {}

  // ⛔ 5.323 (6 nov., Julien : « coupe la capture Vestiaire ») — LA CAPTURE BRUTE
  //    DE LA 5.315 EST RETIRÉE. Elle envoyait au fond la réponse JSON ENTIÈRE de
  //    chaque appel Vestiaire, les données de page (`__NEXT_DATA__`) et tout PDF
  //    reçu (bordereaux) : noms, e-mails, adresses, téléphones d'acheteurs partaient
  //    dans `vc_brut_*` (`audit-vc-recon` rouge). Personne ne les lisait : chaque
  //    fonction Vestiaire a son propre lecteur ci-dessus (annonces, ventes, achats,
  //    messages, offres, suivi, recettes apprises), qui ne garde que ses champs.
  //    ⚠️ NE PAS la remettre (ni une « liste noire » de clés : c'est une liste
  //    blanche par fonction qui protège, jamais un filtre après coup).

  // 5.379 (15 nov., revue « inoffensif par construction », après la page Leboncoin noire sur
  // Orion) : rien de ce que VRM lit AVANT l'appel ne peut lever vers la page (un `init` aux
  // propriétés piégées, une adresse `URL`), et l'enveloppe garde le nom, la longueur et le
  // texte de l'original.
  const commeNatif = (f, orig) => {
    try {
      for (const k of ['name', 'length']) Object.defineProperty(f, k, { value: orig[k], configurable: true });
      const texte = Function.prototype.toString.call(orig);
      Object.defineProperty(f, 'toString', { value: function toString() { return texte; }, configurable: true, writable: true });
    } catch (_) {}
    return f;
  };
  const origFetch = window.fetch;
  if (origFetch) {
    window.fetch = commeNatif(function (input, init) {
      let url = '', meth = 'GET', ent = null, corpsEnvoye = null;
      try {
        url = (typeof input === 'string') ? input : (typeof URL !== 'undefined' && input instanceof URL) ? input.href : (input && input.url) || '';
        meth = (init && init.method) || (typeof input === 'object' && input && input.method) || 'GET';
        ent = (init && init.headers) || (typeof input === 'object' && input && input.headers) || null;
        corpsEnvoye = init && typeof init.body === 'string' ? init.body : null;
      } catch (_) {}
      try { noterEntetesPage(url, ent); noteMoiStream(url); noteStreamPage(url, ent); } catch (_) {}
      const p = origFetch.apply(this, arguments);
      try {
        p.then((res) => {
          // 5.690 : la conversation que la PAGE ouvre (son clic dans la cloche) — lue à part, AVANT tout le reste : une autre
          //    lecture qui lève ne doit jamais la faire manquer (mesuré dans l'audit : elle ne s'apprenait pas).
          try { if (/^POST$/i.test(String(meth)) && res.status >= 200 && res.status < 300 && /\/chat\/channel\/?(\?|$)/.test(String(url))) res.clone().text().then((t) => noteCanalRecette(url, meth, corpsEnvoye, ent, t)).catch(() => {}); } catch (_) {}
          try {
            const ct = res.headers && res.headers.get && res.headers.get('content-type');
            noteVu(url, meth, res.status, ct);
            noteSuppressionVc(url, meth, res.status, corpsEnvoye);
            if ((DE_VC(url) || DE_STREAM(url)) && /^(POST|PUT)$/i.test(String(meth))) noteEnvoi(url, meth, res.status, corpsEnvoye, ent);
            if (DE_STREAM(url) && res.status >= 200 && res.status < 300 && /json/i.test(String(ct || ''))) res.clone().text().then((t) => noteStream(url, meth, res.status, t)).catch(() => {});
            // 5.299 : une réponse d'ERREUR (401, 404, 500…) n'est ni une liste, ni un compte, ni un schéma.
            // 5.364 : TON changement de prix à la main (réponse JSON ou non) ⇒ la recette du prix.
            if (DE_VC(url) && res.status >= 200 && res.status < 300 && /^(POST|PUT|PATCH)$/i.test(String(meth)) && !/json/i.test(String(ct || ''))) notePrixManuel(url, meth, res.status, corpsEnvoye, ent, '');
            if (DE_VC(url) && res.status >= 200 && res.status < 300 && /json/i.test(String(ct || ''))) res.clone().text().then((t) => { if (/^(POST|PUT|PATCH)$/i.test(String(meth))) { notePrixManuel(url, meth, res.status, corpsEnvoye, ent, t); noteReponseOffre(url, meth, res.status, corpsEnvoye, ent, t); } else noteOffres(url, meth, t); noteSchema(url, t); noteCatalogue(url, t); noteMoi(url, t); noteAvatarVc(url, t); notePersonnesVc(url, t); noteAnnonces(url, t); noteArticlesCompte(url, t); noteVentes(url, t); notePageData(url, t); noteTimeline(url, t); noteCompteur(url, t); noteMessages(url, t); noteFluxMessages(url, t); noteAimes(url, t); noteCanal(url, meth, t); noteFil(url, t); noteAchats(url, t); notePublication(url, meth, res.status, t); }).catch(() => {});
          } catch (_) {}
        }).catch(() => {});
      } catch (_) {}
      return p;
    }, origFetch);
  }
  const OX = window.XMLHttpRequest;
  if (OX) {
    const origOpen = OX.prototype.open, origSend = OX.prototype.send, origSetH = OX.prototype.setRequestHeader;
    OX.prototype.open = commeNatif(function (method, url) { try { this.__vcUrl = url; this.__vcMeth = method; this.__vcH = null; } catch (_) {} return origOpen.apply(this, arguments); }, origOpen);
    if (origSetH) OX.prototype.setRequestHeader = commeNatif(function (k, v) { try { (this.__vcH = this.__vcH || {})[String(k)] = String(v); } catch (_) {} return origSetH.apply(this, arguments); }, origSetH);
    OX.prototype.send = commeNatif(function (corpsXhr) {
      try { noterEntetesPage(this.__vcUrl || '', this.__vcH); noteMoiStream(String(this.__vcUrl || '')); noteStreamPage(String(this.__vcUrl || ''), this.__vcH); this.__vcCorps = typeof corpsXhr === 'string' ? corpsXhr : null; } catch (_) {}
      try {
        this.addEventListener('load', function () {
          try {
            const url = this.__vcUrl || '';
            const ct = this.getResponseHeader && this.getResponseHeader('content-type');
            noteVu(url, this.__vcMeth, this.status, ct);
            noteSuppressionVc(url, this.__vcMeth, this.status, this.__vcCorps);
            // 5.299 : une page qui demande `responseType = 'json'` était ignorée (rien n'était lu).
            let t = null;
            try { t = this.responseType === 'json' ? (this.response == null ? null : JSON.stringify(this.response)) : (this.responseType === '' || this.responseType === 'text') ? this.responseText : null; } catch (_) { t = null; }
            if ((DE_VC(url) || DE_STREAM(url)) && /^(POST|PUT)$/i.test(String(this.__vcMeth || ''))) noteEnvoi(url, this.__vcMeth, this.status, this.__vcCorps, this.__vcH);
            if (t && DE_STREAM(url) && this.status >= 200 && this.status < 300 && /json/i.test(String(ct || ''))) noteStream(url, this.__vcMeth, this.status, t);
            if (DE_VC(url) && this.status >= 200 && this.status < 300 && /^(POST|PUT|PATCH)$/i.test(String(this.__vcMeth || ''))) notePrixManuel(url, this.__vcMeth, this.status, this.__vcCorps, this.__vcH, t && /json/i.test(String(ct || '')) ? t : '');
            if (t && this.status >= 200 && this.status < 300 && /json/i.test(String(ct || ''))) { if (DE_VC(url) && /^(POST|PUT|PATCH)$/i.test(String(this.__vcMeth || ''))) { noteCanalRecette(url, this.__vcMeth, this.__vcCorps, this.__vcH, t); noteReponseOffre(url, this.__vcMeth, this.status, this.__vcCorps, this.__vcH, t); } else if (DE_VC(url)) noteOffres(url, this.__vcMeth, t); noteSchema(url, t); noteCatalogue(url, t); noteMoi(url, t); noteAvatarVc(url, t); notePersonnesVc(url, t); noteAnnonces(url, t); noteArticlesCompte(url, t); noteVentes(url, t); notePageData(url, t); noteTimeline(url, t); noteCompteur(url, t); noteMessages(url, t); noteFluxMessages(url, t); noteAimes(url, t); noteCanal(url, this.__vcMeth, t); noteFil(url, t); noteAchats(url, t); notePublication(url, this.__vcMeth, this.status, t); }
          } catch (_) {}
        });
      } catch (_) {}
      return origSend.apply(this, arguments);
    }, origSend);
  }
})();
