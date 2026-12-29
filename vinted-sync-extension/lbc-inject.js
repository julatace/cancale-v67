// lbc-inject.js — tourne dans le MAIN world de leboncoin.fr.
// OBSERVATION PURE : on enveloppe fetch/XHR pour LIRE les réponses que la page
// charge déjà (tes annonces), sans faire la moindre requête en plus. On envoie
// les réponses « annonces » au content script (lbc.js) qui les relaie au
// background. Un mouchard note aussi les chemins d'API vus (pour brancher juste).
(function () {
  'use strict';
  // 20 octobre (Orion iPhone, tout navigateur qui ignorerait `world: "MAIN"`
  // dans le manifeste) : ce fichier tournerait alors dans le monde ISOLÉ — où
  // envelopper fetch/XHR ne voit RIEN de la page, en silence. Le signe est
  // sûr : seul un script de contenu isolé voit `chrome.runtime.id`, et il n'a
  // pas de `document.currentScript`. Dans ce cas on se pose dans la page par
  // une balise <script> (ressource web-accessible), comme inject.js sur Vinted.
  // Sur Chrome et Firefox (monde MAIN honoré) rien ne change.
  // ⚠️ 5.379 (15 nov., Julien sur Orion iPhone : « Leboncoin marche pas », la page reste
  //    noire) — INOFFENSIF PAR CONSTRUCTION, trois portes AVANT tout le reste :
  //  1. un cadre dont un parent n'est pas leboncoin.fr (pub, paiement, captcha posés par
  //     un autre site) : rien du tout ;
  //  2. « VRM s'est mis de côté » sur CET onglet (le disjoncteur de lbc-relay.js :
  //     `vrm_lbc_de_cote` dans le sessionStorage de l'onglet, 30 min) : rien du tout, la
  //     page se charge exactement comme sans VRM ;
  //  3. le repli Orion (monde isolé) pose la balise et S'ARRÊTE TOUJOURS. Avant : si la
  //     racine du document n'existait pas encore, `appendChild` levait, l'erreur était
  //     avalée et TOUT le capteur tournait dans le monde isolé — il offrait au relais
  //     un faux canal privé (le premier arrivé gagne) et les ordres du fond partaient
  //     vers une copie qui ne voyait aucun compte. Et une balise refusée par la page
  //     (règle de sécurité) restait plantée dans <html> : elle se retire désormais aussi
  //     sur erreur.
  {
    let ici = true;
    try {
      const t = window.top;
      if (t && typeof t === 'object' && t !== window) {
        const ao = location.ancestorOrigins;
        if (ao && typeof ao.length === 'number' && ao.length) { for (let i = 0; i < ao.length; i++) if (!/^https:\/\/([a-z0-9-]+\.)*leboncoin\.fr$/i.test(String(ao[i]))) ici = false; }
        else if (!/(^|\.)leboncoin\.fr$/i.test(String(t.location.hostname))) ici = false;
      }
    } catch (_) { ici = false; }
    if (!ici) return;
    try { const v = JSON.parse(sessionStorage.getItem('vrm_lbc_de_cote') || 'null'); const age = Date.now() - Number(v && v.t); if (v && typeof v === 'object' && age >= 0 && age < 1800000) return; } catch (_) {}
  }
  let isole = false, rtIsole = null;
  try {
    const rt = (typeof chrome !== 'undefined' && chrome && chrome.runtime) || null;
    if (!document.currentScript && rt && rt.id && typeof rt.getURL === 'function') { isole = true; rtIsole = rt; }
  } catch (_) {}
  if (isole) {
    try {
      const poser = () => {
        const racine = document.head || document.documentElement; if (!racine) return false;
        const s = document.createElement('script');
        s.src = rtIsole.getURL('lbc-inject.js');
        s.onload = s.onerror = function () { try { this.remove(); } catch (_) {} };
        racine.appendChild(s); return true;
      };
      if (!poser()) { const mo = new MutationObserver(() => { try { if (poser()) mo.disconnect(); } catch (_) { mo.disconnect(); } }); mo.observe(document, { childList: true, subtree: true }); }
    } catch (_) {}
    return;   // jamais le capteur dans le monde isolé
  }
  if (window.__vrmLbcInjected) return; window.__vrmLbcInjected = true;
  const TAG = 'CANCALE_LBC';
  const CAPTEUR_VERSION='5.818.0';
  // ⚠️⚠️ 5.362 (revue, moyennes 60 et 63) — UN CANAL PRIVÉ AVEC lbc-relay.js POUR
  //    LES ORDRES. Les ordres du fond (pause, suppression, réponse — leur jeton, le
  //    texte du message) et leurs résultats passaient par `window.postMessage(…,'*')` :
  //    tout script de la page les lisait, et pouvait poster un faux résultat 200
  //    (« supprimée / envoyé » sans que rien ne soit parti) ou une fausse recette
  //    « apprise ». Dès le chargement (document_start, monde MAIN, AVANT tout script
  //    de la page), un `MessageChannel` ; son second port est remis UNE fois au
  //    relais, qui ne croit que lui pour les ordres, les résultats et les recettes.
  // ⚠️⚠️ 17 déc. (audit extension, constats 1 et 2) — LES DONNÉES AUSSI, ET LES RÉFÉRENCES NATIVES FIGÉES.
  //    (1) Les DONNÉES (ventes, identité du compte de l'onglet, annonces, boîte…) partaient encore par
  //        `window.postMessage(m,'*')` : un script de la page pouvait poser une fausse identité Leboncoin sur
  //        l'onglet, ou une fausse vente (qui déclenche « retirée partout »). Elles passent désormais par le
  //        canal privé, comme les ordres ; le relais n'écoute plus `window` pour `CANCALE_LBC`.
  //    (2) Comme inject.js : `Reflect.apply`, `MessagePort.prototype.postMessage` et le getter `data` des
  //        événements sont copiés au chargement (document_start, avant la page) ; `canalOrdres.postMessage(…)`
  //        et `e.data` ne sont plus jamais relus sur le prototype (une page qui les remplace ne vole pas le port).
  const RA = Reflect.apply;
  let PM = null, LIRE_DATA = null;
  try { PM = MessagePort.prototype.postMessage; } catch (_) { PM = null; }
  try { const ds = Object.getOwnPropertyDescriptor(MessageEvent.prototype, 'data'); LIRE_DATA = ds && typeof ds.get === 'function' ? ds.get : null; } catch (_) { LIRE_DATA = null; }
  const lireEvenement = (e) => (LIRE_DATA ? RA(LIRE_DATA, e, []) : (e && e.data));
  let canalOrdres = null;
  const ecoutesOrdres = [];
  // (24 déc., banc lbc-demarrage) Le monde MAIN peut précéder le relais isolé : la remise du port (`CANCALE_LBC_CANAL`) part
  //   alors vers une fenêtre où personne n'écoute, et le port est perdu. Le relais ACCUSE la remise par le canal privé
  //   (`canal-ok`) ; tant qu'il ne l'a pas fait, ce qui part est gardé EN MÉMOIRE (borné, aucune persistance). Le relais dit
  //   « prêt » sur la fenêtre à son chargement (document_start) ; sans accusé 250 ms plus tard, UN nouveau canal est remis (une
  //   fois au plus) et ce qui était gardé y repart. Les DONNÉES ne passent jamais par `window` (constat 2 du 17 déc. tenu).
  // 29 déc. (revue ext-panneau) : la seconde offre part AUSSITÔT, dans la même distribution que « prêt » (avant tout script de
  //   la page : nos écoutes sont posées au chargement), et seulement si notre offre est déjà passée (sinon elle arrive APRÈS
  //   « prêt » : jamais doublée). Avant : 250 ms d'attente, pendant lesquelles un script de la page pouvait remettre SON port.
  //   Tant qu'aucun accusé, ce qui part va aux ports offerts ; l'accusé désigne LE port (l'autre se tait).
  let canalOk = false, renvoye = false, offreVue = false, octetsAvantOk = 0, portsLbc = [];
  const avantOk = [];
  const ouvrirCanal = () => {
    const mc = new MessageChannel(), p = mc.port1;
    canalOrdres = p;
    if (typeof PM !== 'function') PM = Object.getPrototypeOf(p).postMessage;   // (bancs sans `MessagePort` global : figé ici, au chargement)
    p.onmessage = (e) => { let d = null; try { d = lireEvenement(e); } catch (_) { return; } if (!d || typeof d !== 'object') return;
      if (d.__tag === 'CANCALE_LBC_RELAY' && d.kind === 'canal-ok') { if (!canalOk) { canalOk = true; canalOrdres = p; portsLbc = [p]; avantOk.length = 0; octetsAvantOk = 0; } return; }
      if (canalOk && p !== canalOrdres) return;
      for (let i = 0; i < ecoutesOrdres.length; i++) { try { ecoutesOrdres[i](d); } catch (_) {} } };
    portsLbc[portsLbc.length] = p;
    window.postMessage({ __tag: 'CANCALE_LBC_CANAL' }, location.origin, [mc.port2]);
  };
  try { ouvrirCanal(); } catch (_) { canalOrdres = null; }
  const envoyerCanal = (m) => {
    if (!canalOrdres) return false;
    if (!canalOk) {
      if (!renvoye) { let taille = 0; try { taille = JSON.stringify(m).length; } catch (_) { taille = 0; } if (taille && taille <= 1500000) { avantOk[avantOk.length] = m; octetsAvantOk += taille; while (avantOk.length > 64 || octetsAvantOk > 4000000) { const x = avantOk.shift(); try { octetsAvantOk -= JSON.stringify(x).length; } catch (_) {} } } }
      let ok = false; for (let i = 0; i < portsLbc.length; i++) { try { RA(PM, portsLbc[i], [m]); ok = true; } catch (_) {} } return ok;
    }
    try { RA(PM, canalOrdres, [m]); return true; } catch (_) { return false; }
  };
  try {
    window.addEventListener('message', (event) => {
      if (canalOk || renvoye || event.source !== window) return;
      let d = null; try { d = lireEvenement(event); } catch (_) { return; }
      if (!d || typeof d !== 'object') return;
      if (d.__tag === 'CANCALE_LBC_CANAL') { offreVue = true; return; }   // notre offre est passée (ou une autre avant elle)
      if (d.__tag !== 'CANCALE_LBC_RELAY' || d.kind !== 'pret' || !offreVue) return;
      renvoye = true;
      const garde = avantOk.splice(0); octetsAvantOk = 0;
      try { ouvrirCanal(); } catch (_) { return; }
      for (let i = 0; i < garde.length; i++) { try { RA(PM, canalOrdres, [garde[i]]); } catch (_) {} }
    });
  } catch (_) {}
  const surOrdre = (fn) => { ecoutesOrdres[ecoutesOrdres.length] = fn; };
  const versRelais = (payload) => { envoyerCanal(Object.assign({ __tag: 'CANCALE_LBC' }, payload)); };
  // Le monde MAIN peut précéder le relais isolé, même à document_start : un port garde ses messages jusqu'à ce que le
  // relais l'ouvre (aucun rejeu sur `window`, aucune persistance). Pas de canal ⇒ rien ne part.
  let sequence=0;
  const post = (payload) => {
    const m=Object.assign({__tag:TAG,__vrmSequence:++sequence},payload);
    envoyerCanal(m);
    return m.__vrmSequence;
  };
  envoyerCanal({__tag:'CANCALE_LBC_CAPTEUR',kind:'actif',version:CAPTEUR_VERSION});


  // Une réponse « intéressante » = du JSON qui parle d'annonces. On reste large
  // (Leboncoin a plusieurs endpoints) mais on évite le bruit (pub, tracking).
  const AD_HINT = /(list_id|\"ads\"|\"subject\"|annonce|myads|\/ads|classified|listing|dashboard|selection|owner)/i;
  // ⚠️ L'IDENTITÉ DU COMPTE CONNECTÉ vit souvent dans une réponse `/account`,
  //    `/user`, `/me`, `/pro`… que `AD_HINT` ne matche pas. On la laisse passer
  //    aussi : le background y lit à QUI (id + nom + pro/particulier) appartient
  //    la session, pour relier ensuite chaque annonce à son compte. Julien aura
  //    plusieurs comptes Leboncoin — sans ce lien, tout se mélange.
  const ACCOUNT_HINT = /(\/account|\/users?\b|\/me\b|profile|\/pro\/|dashboard|store_id|\"siren\"|pseudo)/i;
  const NOISE = /(datadome|captcha|track|metric|event|telemetr|analytic|consent|pixel|gtm|batch\.bmcdn|xiti|adservice)/i;

  // ⚠️⚠️ ON N'ÉCHANTILLONNE QUE LEBONCOIN. Mesuré le 17 septembre sur sa base :
  //    **3 des 6 échantillons gardés n'étaient pas Leboncoin** — `fast.nexx360.io`,
  //    `ib.adnxs.com`, `hbopenbid.pubmatic.com`, des enchères publicitaires. Elles
  //    passent `AD_HINT` justement parce qu'une enchère parle d'« ads », et elles
  //    évinçaient les réponses de Leboncoin, les seules qui servent. Une réponse
  //    d'un tiers n'a rien à faire dans sa base : on ne la relaie pas.
  const DE_LEBONCOIN = (url) => {
    try {
      const u = new URL(url, location.origin);
      return /(^|\.)leboncoin\.fr$/i.test(u.hostname);
    } catch (_) { return false; }        // adresse illisible ⇒ on ne relaie pas
  };

  // LE CATALOGUE : les codes exacts que le formulaire de dépôt attend (catégorie,
  // marque, taille, état). Deux endpoints, tous deux VUS dans son navigateur.
  // Ils partent dans leur propre ligne, ENTIERS — pas dans le flot d'échantillons
  // où ils étaient coupés à 9 000 caractères et évincés par le reste.
  // ⚠️⚠️ MESURÉ LE 17 SEPTEMBRE — ET C'EST LA VRAIE CARTE. Julien : « il y a des
  //    choses que je remplis, d'autres où c'est fait tout seul ». Ses
  //    `lbc_recon.paths` disent pourquoi, et où regarder :
  //      api/adsubmit/dynamic-deposit/config   ← LE FORMULAIRE EST **DYNAMIQUE**
  //      api/ad-prediction/v2/public/adparams  ← ce que Leboncoin PRÉ-REMPLIT
  //      api/consumergoods/proxy/v2/pages/ad-submit
  //      _next/data/…/deposer-une-annonce/options.json
  //      api/pintad/v1/public/upload/image     ← l'envoi des photos
  //      api/adsubmit/v2/classifieds           ← la soumission
  //    Le formulaire n'est pas écrit en dur : il est CONSTRUIT à partir d'une
  //    config renvoyée par l'API, et cette config change avec la catégorie.
  //    C'est exactement « c'est différent pour chaque annonce », et ça se lit
  //    **dans la réponse**, pas en scrutant des `<div role="combobox">`.
  //    ⇒ On garde ces réponses-là ENTIÈRES. C'est infiniment plus sûr que le DOM.
  const CATALOGUE = /(\/data\/v\d+\/(fdata|fforms)\b|adsubmit|ad-prediction|ad-submit|dynamic-deposit|adparams|deposer-une-annonce.*\.json|\/upload\/image)/i;
  const CAT_MAX = 3000000;   // mesuré : à 400 000 le catalogue arrivait COUPÉ

  // ⚠️⚠️ LA VENTE LEBONCOIN — « capter le bordereau comme sur Vinted ». Mesuré le
  //    20 sept. : ses chemins portent enfin la surface d'une vente —
  //      api/consumergoods/proxy/v{n}/pages/transactions/{id}   ← le détail vente
  //      _next/data/…/compte/part/transaction/{id}.json · mes-transactions.json
  //      api/pro-order-proxy/v2/users/own_orders                ← les commandes
  //      api/delivery-configurator-api/v1/configs               ← la livraison
  //      api/consumergoods/purchase/v1/purchases/{id}/action/…  ← les actions
  //    Mais leur CORPS ne partait pas (AD_HINT/ACCOUNT_HINT ne matchent pas une
  //    transaction). On les relaie donc — c'est une LECTURE de SES propres ventes
  //    (§3), rangée dans une ligne dédiée. Sans ça, sa prochaine vente est perdue
  //    pour l'analyse, exactement comme le dépôt qu'on avait jeté (le défaut le
  //    plus coûteux du projet). Le jour où j'ai la forme, je câble « vendue → à
  //    retirer » + la capture du bordereau (PDF) — pas avant (on ne devine pas).
  const VENTE_HINT = /(consumergoods\/proxy\/v\d+\/pages\/transactions|compte\/part\/(transaction|mes-transactions)|pro-order-proxy|own_orders|delivery-configurator|purchases\/[^/]+\/(action|delivery|label)|\/orders?\b)/i;
  const VENTE_MAX = 150000;
  // ⚠️⚠️ MESURÉ le 20 sept. : le détail d'une transaction Leboncoin (_next/data)
  //    porte sa vraie donnée (livraison, bordereau, état) APRÈS ~150 000
  //    caractères de TRADUCTIONS (`pageProps.messages`) — le plafond coupait
  //    juste avant. On fait sauter ce bruit pur (i18n + flags A/B) AVANT de
  //    caper : ni donnée de vente, ni donnée perso là-dedans, que des libellés
  //    d'interface. Ce qui reste (purchaseId, article, prix, livraison…) rentre.
  const allegeVente = (txt) => {
    try {
      const j = JSON.parse(txt);
      const pp = (j && j.pageProps) || j;
      if (pp && typeof pp === 'object') { delete pp.messages; delete pp.confidence; delete pp.experimentContext; delete pp._sentryTraceData; delete pp.i18n; }
      return JSON.stringify(j);
    } catch (_) { return null; }   // Un JSON illisible n'est jamais tronqué puis présenté comme reçu.
  };

  // ⚠️ ET LA FORME DE CE QUI PART. La requête de soumission dit, mieux que tout
  //    le reste, quels champs Leboncoin attend vraiment. Mais elle contient SON
  //    annonce — titre, description, prix. **On n'envoie donc QUE les chemins de
  //    clés, jamais les valeurs** : la promesse de confidentialité ne bouge pas,
  //    et c'est la structure qui sert, pas le contenu.
  // ⚠️⚠️ ON NOTE **TOUTE** ÉCRITURE LEBONCOIN, PAS SEULEMENT LE DÉPÔT.
  //    Mesuré le 17 septembre : ses 232 chemins Leboncoin portent bien plus que
  //    le dépôt — `api/ad-classifier/v2/classify` (c'est LUI qui devine la
  //    catégorie depuis le titre : voilà « ce qui est fait tout seul »),
  //    `api/ad-prediction/v1/public/description-price` (la description ET le
  //    prix proposés), `api/ad-geoloc/v2/autocomplete`, `api/options/v7/pricing/
  //    classifieds`, `api/pintad/v1/public/expired`…
  //    Et quand Julien décrit un bouton que je n'ai jamais vu, la seule façon de
  //    savoir ce qu'il envoie est de l'AVOIR NOTÉ. C'est déjà ce que fait
  //    `inject.js` sur Vinted (`writereq`), et c'est comme ça que j'ai trouvé
  //    son `PUT …/shipment/order` : cette moitié-là manquait côté Leboncoin.
  //    ⇒ Toute requête qui MODIFIE quelque chose (POST/PUT/PATCH/DELETE) est
  //      notée — **chemins de clés et types uniquement, jamais les valeurs**.
  const ENVOI = /leboncoin\.fr\/(api|messaging|finder|_next)/i;
  const MODIFIE = /^(POST|PUT|PATCH|DELETE)$/i;
  function cheminsDeCles(v, prefixe, out, prof) {
    if (!out) out = []; if (out.length > 400 || (prof || 0) > 6) return out;
    if (Array.isArray(v)) { if (v.length) cheminsDeCles(v[0], (prefixe || '') + '[]', out, (prof || 0) + 1); return out; }
    if (v && typeof v === 'object') {
      for (const k of Object.keys(v).slice(0, 80)) cheminsDeCles(v[k], (prefixe ? prefixe + '.' : '') + k, out, (prof || 0) + 1);
      return out;
    }
    // La FEUILLE : on note son chemin et son TYPE, jamais sa valeur.
    if (prefixe) out.push(prefixe + ':' + (v === null ? 'null' : typeof v));
    return out;
  }
  // ⚠️ UN UUID EST UN IDENTIFIANT (4 octobre) : la règle « 3 chiffres ou plus →
  //    {id} » mangeait le DÉBUT d'un UUID et laissait le reste — les UUID de ses
  //    conversations et de son compte partaient dans `lbc_recon`, et chaque
  //    conversation créait sa propre clé de schéma. On les remplace d'abord.
  const sansUuid = (x) => String(x).replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, '{uuid}');
  const noteEnvoi = (url, corps, methode) => {
    try {
      if (!DE_LEBONCOIN(url) || !ENVOI.test(url)) return;
      if (methode && !MODIFIE.test(methode)) return;
      // Un corps vide compte aussi : le bouton peut n'envoyer qu'une adresse.
      if (!corps) { post({ kind: 'lbcenvoi', url: sansUuid(url), methode: String(methode || ''), cles: ['(sans corps)'] }); return; }
      let cles = [];
      if (typeof corps === 'string') { try { cles = cheminsDeCles(JSON.parse(corps)); } catch (_) { return; } }
      else if (corps instanceof FormData) { cles = [...corps.keys()].slice(0, 80).map((k) => k + ':formdata'); }
      else return;
      if (cles.length) post({ kind: 'lbcenvoi', url: sansUuid(url), methode: String(methode || ''), cles: cles.slice(0, 400) });
    } catch (_) {}
  };
  // ⚠️⚠️ LE MOUCHARD DE CHEMINS — À PARITÉ AVEC CELUI DE VINTED (`inject.js`).
  //    Julien veut « capter le bordereau du Bon Coin comme sur Vinted » : le jour
  //    d'une vente, Leboncoin émet une étiquette (un PDF, ou une réponse qui y
  //    mène). Pour la RECONNAÎTRE parmi des dizaines d'appels, un chemin nu ne
  //    suffit pas — un GET qui répond un `pdf` ne se lit pas comme un JSON de
  //    vente, et un 403 ne se corrige pas comme un 200. On note donc, par chemin,
  //    **la méthode + le statut + le TYPE de réponse** — JAMAIS le corps, JAMAIS
  //    la query (la promesse de confidentialité ne bouge pas). C'est la même
  //    mesure qui a fait trouver le `PUT …/shipment/order` de Vinted.
  //    On garde Leboncoin, plus **tout PDF** (un bordereau peut être servi par le
  //    transporteur) et **tout échec ≥400** ; jamais le bruit publicitaire en
  //    200/json, qui évincerait les seuls chemins qui servent (leçon du catalogue).
  const seenPaths = new Set(); let seenDirty = false;
  const typeCourt = (ctype) => {
    const c = String(ctype || '').toLowerCase();
    return /pdf/.test(c) ? 'pdf' : /json/.test(c) ? 'json' : /html/.test(c) ? 'html'
      : /image/.test(c) ? 'img' : /(octet|binary|zip)/.test(c) ? 'bin' : '';
  };
  const noteSeen = (url, methode, statut, ctype) => {
    try {
      if (NOISE.test(url)) return;
      const t = typeCourt(ctype);
      const s = Number(statut) || 0;
      if (!DE_LEBONCOIN(url) && t !== 'pdf' && !(s >= 400)) return;
      let host = '', chemin = '';
      try { const u = new URL(url, location.origin); host = u.host; chemin = u.pathname; }
      catch (_) { chemin = String(url).split('?')[0]; }
      chemin = sansUuid(chemin).replace(/\/\d{3,}/g, '/{id}').replace(/\/[0-9a-f]{16,}/gi, '/{id}');
      const rec = ((methode ? String(methode).toUpperCase() + ' ' : '') + host + chemin
        + (s ? ' → ' + s : '') + (t ? ' [' + t + ']' : '')).slice(0, 160);
      // (20 oct.) Un chemin revu remonte en dernier (ordre = du plus ancien au
      // plus récent), et ce sont les 200 PLUS RÉCENTS qui partent : la ligne de
      // base, pleine, remplace désormais les plus anciens par ceux-là.
      if (seenPaths.has(rec)) seenPaths.delete(rec); else seenDirty = true;
      seenPaths.add(rec);
      if (seenPaths.size > 400) seenPaths.delete(seenPaths.values().next().value);
    } catch (_) {}
  };
  setInterval(() => { if (seenDirty) { seenDirty = false; post({ kind: 'lbcpaths', paths: [...seenPaths].slice(-200) }); } }, 4000);

  // ── LA CARTE COMPLÈTE DE LEBONCOIN (Julien, 23 sept. : « capte tout ») ─────
  //    Pour CHAQUE réponse JSON Leboncoin, on relève sa STRUCTURE — chemins de
  //    clés + TYPE de feuille, JAMAIS une valeur (même règle que `lbcenvoi`).
  //    Une seule fois par endpoint et par page (dédup), borné. Le jour où on
  //    cherche un champ (vente, bordereau, compte, messagerie, livraison…), on
  //    sait exactement où il vit — sans deviner, sans que Julien ait à me le
  //    montrer. Les identifiants dans les chemins deviennent `{id}` : aucune
  //    donnée qui désigne quelqu'un ne part.
  const schemaVus = new Set();
  const noteSchema = (url, text) => {
    try {
      let ep = '';
      try { const u = new URL(url, location.origin); ep = u.host + u.pathname; } catch (_) { ep = String(url).split('?')[0]; }
      ep = sansUuid(ep).replace(/\/\d{3,}/g, '/{id}').replace(/\/[0-9a-f]{16,}/gi, '/{id}');
      if (schemaVus.has(ep)) return;
      let obj = null; try { obj = JSON.parse(text); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      schemaVus.add(ep);
      const cles = cheminsDeCles(obj)
        .map((c) => sansUuid(c).replace(/\.\d{3,}(?=[.:[])/g, '.{id}').replace(/\.[0-9a-f]{16,}(?=[.:[])/gi, '.{id}'))
        .slice(0, 200);
      if (cles.length) post({ kind: 'lbcschema', endpoint: ep, cles });
    } catch (_) {}
  };

  // ── LE DÉTAIL DES TRANSACTIONS, LU ACTIVEMENT (1er oct.) ─────────────────
  // Mesuré : la LISTE (`v3/pages/transactions`) ne dit pas si tu es vendeur ou
  // acheteur ; seul le DÉTAIL (`v2/pages/transactions/{id}`, relevé dans tes
  // requêtes) porte `is_seller` et le statut à jour. La vente des Air Max 1
  // olive n'avait été vue qu'en liste (21 sept.) : côté inconnu, statut figé à
  // « ongoing » → elle ne sortait nulle part.
  // ⇒ Quand la liste s'affiche, on lit le détail des transactions non
  //   annulées : LECTURE de tes propres données (§3), 5 au plus par page, une par
  //   une, avec les MÊMES en-têtes que Leboncoin vient d'envoyer. Une transaction
  //   terminée n'est plus relue ; une en cours, pas avant 6 h. La réponse passe
  //   par le même chemin que si tu avais ouvert la transaction.
  let entetesLbc = null;                                   // copiés d'une vraie requête du site
  const DETAIL_MAX = 5, DETAIL_REVOIR_MS = 6 * 3600e3;
  const FINI = /^(done|cancelled|canceled|closed|refunded)$/i;
  const memoDetail = () => { try { return JSON.parse(localStorage.getItem('vrm_lbc_detail_vus') || '{}') || {}; } catch (_) { return {}; } };
  const ecrireMemo = (m) => { try { localStorage.setItem('vrm_lbc_detail_vus', JSON.stringify(m)); } catch (_) {} };
  let detailEnCours = false;
  const detailsTentes=new Map(),accusesTransactions=new Map();
  surOrdre(d=>{   // 17 déc. : l'accusé du relais arrive par le canal privé (une page ne peut plus marquer un détail « intégré »)
    if(d?.__tag!=='CANCALE_LBC_ACCUSE'||!Number.isSafeInteger(d.sequence))return;
    const a=accusesTransactions.get(d.sequence);if(!a)return;clearTimeout(a.timer);accusesTransactions.delete(d.sequence);
    if(d.ok===true){const memo=memoDetail();memo[a.id]={t:Date.now(),st:a.st,preuve:'detail-integre-v1'};ecrireMemo(memo);}
  });
  const envoyerAvecAccuse=payload=>{
    const seq=post(payload);if(payload.kind!=='lbcvente')return;
    const id=/transactions?\/(\d+)/.exec(payload.url)?.[1];if(!id)return;
    try{const j=JSON.parse(payload.body),d=j?.pageProps?.transaction||j?.pageProps?.data||j;if(typeof d?.is_seller!=='boolean')return;
      const st=typeof d.step==='string'?d.step:d.step?.status||'';
      const timer=setTimeout(()=>accusesTransactions.delete(seq),25000);
      accusesTransactions.set(seq,{id,st,timer});
    }catch(_){}
  };
  const lireDetails = async (listeTexte) => {
    if (detailEnCours) return;
    let arr; try { arr = JSON.parse(listeTexte); } catch (_) { return; }
    if (!Array.isArray(arr)) return;
    const memo = memoDetail(); const now = Date.now();
    const aLire = arr.map((t) => t && {
      id: String((t.id && t.id.purchase_id) || t.purchase_id || ''),
      st: typeof t.step === 'string' ? t.step : ((t.step && t.step.status) || ''),
    }).filter((t) => t && t.id && !/cancel/i.test(t.st)).filter((t) => {
      const m = memo[t.id];
      if(now-(detailsTentes.get(t.id)||0)<60000)return false;
      if (!m || m.preuve!=='detail-integre-v1') return true;
      if (FINI.test(m.st || '')) return false;             // déjà lue une fois terminée
      return now - (m.t || 0) > DETAIL_REVOIR_MS;
    }).slice(0, DETAIL_MAX);
    if (!aLire.length) return;
    detailEnCours = true;
    try {
      for (const t of aLire) {
        detailsTentes.set(t.id,Date.now());
        const url = 'https://api.leboncoin.fr/api/consumergoods/proxy/v2/pages/transactions/' + encodeURIComponent(t.id);
        let st = t.st;
        try {
          // window.fetch (notre crochet) : la réponse repasse par `handle`, donc
          // elle est rangée exactement comme une transaction ouverte à la main.
          const res = await window.fetch(url, { method: 'GET', credentials: 'include', headers: entetesLbc || { Accept: 'application/json' } });
          if ([401,403,429].includes(res.status)) break;   // refusé : on s'arrête
          if (!res.ok) continue;
          if (res.ok) { try { const j=await res.clone().json(),d=j?.pageProps?.transaction||j?.pageProps?.data||j;if(typeof d?.is_seller!=='boolean'||!d.item||!d.step)continue;st=typeof d.step==='string'?d.step:d.step.status||st; } catch (_) {continue;} }
        } catch (_) {continue;}
        // Le mémo durable attend l'accusé du fond, pas la seule réponse HTTP.
      }
    } finally { detailEnCours = false; }
  };

  // Attribution des listes : identité privée du compte, dans ce document.
  // Les compteurs restent lisibles mais ne déclenchent plus l'envoi des annonces.
  // Les listes attendent jusqu'à 90 secondes ; deux identités privées différentes
  // dans le même document bloquent toute nouvelle attribution.
  const MOI_LISTE = /(\/adfinder\/v\d+\/myads\b|\/classifieds\/analysis\/list)/i;
  let sessDoc = '', basculeDoc = false;
  const listesEnAttente = [];
  const noterCompteurDoc = (id) => {
    if(comptePriveDoc)return;
    if (!sessDoc) {
      sessDoc = id;
      // Les listes attendent l'identité privée ; un compteur n'en est pas la preuve.
    } else if (id !== sessDoc && !basculeDoc) {
      basculeDoc = true;
      // On conserve les listes en attente pour une éventuelle identité privée.
    }
  };
  const posterListeMoi=(url,body)=>posterDonneeMoi('lbcraw',url,body);
  const posterDonneeMoi = (kind, url, body) => {
    // Un détail porte déjà is_seller : on peut le lire sans inventer un compte.
    // Seules les annonces exigent une identité privée pour prouver leur propriétaire.
    if(kind==='lbcvente'&&!comptePriveDoc){envoyerAvecAccuse({kind,url,body,session:''});return;}
    if (basculeDoc && comptePriveDoc) return;
    if (comptePriveDoc) { envoyerAvecAccuse({ kind, url, body, session: sessDoc }); return; }
    if (listesEnAttente.length >= 3) clearTimeout(listesEnAttente.shift().t);
    const x = { kind, url, body, t: 0 };
    x.t = setTimeout(() => { const i = listesEnAttente.indexOf(x); if (i >= 0) listesEnAttente.splice(i, 1); }, 90000);
    listesEnAttente.push(x);
  };


  let comptePriveDoc='';
  const sessionPrivee=(url,text)=>{
    let u,j;try{u=new URL(url,location.origin);j=JSON.parse(text);}catch(_){return false;}
    if(u.username||u.password||u.origin!=='https://api.leboncoin.fr'||!/^\/api\/account\/v\d+\/members\/me\/account\/?$/.test(u.pathname))return false;
    const a=j?.account,m=j?.member,id=String(a?.account_id||''),nom=m?.nickname?.value;
    if(!['string','number'].includes(typeof a?.account_id)||!['string','number'].includes(typeof m?.account_id)||!/^[a-z0-9_-]{1,64}$/i.test(id)||String(m?.account_id||'')!==id||typeof nom!=='string'||!nom.trim())return false;
    const cle='lbc-account:'+id;
    const preuve={account:{account_id:id,type:typeof a.type==='string'?a.type:''},member:{account_id:id,nickname:{value:nom.slice(0,60)}}};
    post({kind:'lbcsessionprivee',url:u.origin+u.pathname,preuve});
    if(comptePriveDoc&&comptePriveDoc!==cle){basculeDoc=true;return true;}
    if(!comptePriveDoc)basculeDoc=false;
    comptePriveDoc=cle;sessDoc=cle;
    while(listesEnAttente.length){const x=listesEnAttente.shift();clearTimeout(x.t);if(!basculeDoc)envoyerAvecAccuse({kind:x.kind,url:x.url,body:x.body,session:cle});}
    return true;
  };
  // ── LA DATE DES VENTES (20 oct., 5.196) ────────────────────────────────────
  // La date de VENTE n'est que dans la LISTE des transactions (`created_at`) ;
  // le détail n'en porte aucune. Une vente ouverte directement (un lien, une
  // notification) n'était donc jamais datée tant qu'il ne repassait pas par
  // « Mes transactions ». ⇒ On retient les adresses EXACTES des listes que le
  // site a lui-même demandées (jamais une adresse devinée) et les ventes qu'on
  // y a vues datées ; quand un détail « je suis le vendeur » arrive pour une
  // vente jamais vue datée, on relit ces listes — LECTURE de ses données (§3),
  // 3 au plus, une par une, pas avant 6 h.
  // ── L'HISTORIQUE LEBONCOIN (11 nov., 5.365) ─────────────────────────────
  // Le MODÈLE : l'adresse EXACTE d'une liste « Mes transactions » que le site a
  // lui-même demandée, et qui porte un paramètre de pagination que LEBONCOIN a
  // mis (`page`, ou `offset` + `limit`). Jamais une adresse devinée, jamais un
  // paramètre ajouté. L'ORDRE `importpage` (du fond seulement, par lbc-relay.js)
  // relit UNE page de ce modèle, ou UN détail `v2/pages/transactions/{id}` (la
  // même adresse que `lireDetails`), au nom du compte privé de CETTE page, par
  // `origFetch` : la réponse (allégée, bornée) repart au fond, qui la range et
  // sait si la base l'a prise. Des GET seulement.
  const LISTE_TX = /^\/api\/consumergoods\/proxy\/v\d+\/pages\/transactions\/?$/i;
  const DETAIL_TX = /^\/api\/consumergoods\/proxy\/v2\/pages\/transactions\/\d{1,15}$/;
  const pagineLbc = (u) => { const p = u.searchParams; const n = (k) => p.has(k) && /^\d{1,6}$/.test(p.get(k)); return n('page') || (n('offset') && (n('limit') || n('size') || n('per_page'))); };
  const modelesLbcVus = new Set();
  const noterModeleImportLbc = (url) => {
    try {
      const u = new URL(url, location.origin);
      if (u.origin !== 'https://api.leboncoin.fr' || !LISTE_TX.test(u.pathname) || !pagineLbc(u)) return;
      const moi = moiLbc(); if (!moi) return;
      const cle = moi + '|' + u.href; if (modelesLbcVus.has(cle)) return; modelesLbcVus.add(cle);
      versRelais({ kind: 'lbcimportmodele', url: u.href.slice(0, 600), moi });   // 5.370 : canal privé (comme la recette apprise, 5.362)
    } catch (_) {}
  };
  let importLbcEnCours = false;
  // ⚠️ 5.370 (comme les ordres de 5.362) : l'ordre d'importer une page et son résultat passent
  //    par le CANAL PRIVÉ (`surOrdre` / `versRelais`), jamais par `window.postMessage` : un script
  //    de la page ne lit plus l'ordre et ne peut plus poster un faux résultat.
  try { surOrdre(async (d) => {
    if (!d || d.__tag !== 'CANCALE_LBC_ORDRE' || d.kind !== 'importpage') return;
    const jeton = String(d.jeton || '');
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    const fin = (o) => versRelais(Object.assign({ kind: 'lbcimportresultat', jeton }, o));
    if (window.top !== window || !/(^|\.)leboncoin\.fr$/i.test(location.hostname)) return fin({ statut: 0, erreur: 'pas-leboncoin' });
    let u; try { u = new URL(String(d.url || '')); } catch (_) { return fin({ statut: 0, erreur: 'adresse' }); }
    if (u.origin !== 'https://api.leboncoin.fr' || u.username || u.password || !((LISTE_TX.test(u.pathname) && pagineLbc(u)) || (DETAIL_TX.test(u.pathname) && !u.search))) return fin({ statut: 0, erreur: 'adresse' });
    const moi = moiLbc();
    if (!moi || String(d.compte || '') !== moi) return fin({ statut: 0, erreur: moi ? 'autre-compte' : 'compte-pas-su' });
    if (importLbcEnCours) return fin({ statut: 0, erreur: 'en-cours' });
    importLbcEnCours = true;
    try {
      let statut = 0, texte = '';
      try {
        const res = await origFetch.call(window, u.href, { method: 'GET', credentials: 'include', headers: entetesLbc || { Accept: 'application/json' } });
        statut = Number(res.status) || 0;
        if (statut >= 200 && statut < 300) texte = String(await res.text());
      } catch (_) { return fin({ statut: 0, erreur: 'reseau' }); }
      if (!(statut >= 200 && statut < 300)) return fin({ statut });
      const c = allegeVente(texte);
      if (!c) return fin({ statut, erreur: 'format' });
      if (new TextEncoder().encode(c).length > VENTE_MAX) return fin({ statut, erreur: 'taille' });
      fin({ statut, url: u.href, corps: c, session: sessDoc, moi });
    } finally { importLbcEnCours = false; }
  }); } catch (_) {}
  const LISTES_CLE = 'vrm_lbc_listes', DATEES_CLE = 'vrm_lbc_datees', RELU_CLE = 'vrm_lbc_listes_relues';
  const lireLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (_) { return d; } };
  const ecrireLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const noterListe = (url, text) => {
    let arr; try { arr = JSON.parse(text); } catch (_) { return; }
    if (!Array.isArray(arr)) return;
    noterModeleImportLbc(url);
    const l = lireLS(LISTES_CLE, []).filter((u) => u !== url); l.push(url); ecrireLS(LISTES_CLE, l.slice(-3));
    const d = lireLS(DATEES_CLE, {});
    for (const t of arr) { const id = String((t && ((t.id && t.id.purchase_id) || t.purchase_id)) || ''); if (id && t && typeof t.created_at === 'string' && !isNaN(Date.parse(t.created_at))) d[id] = 1; }
    const ks = Object.keys(d); if (ks.length > 500) for (const k of ks.slice(0, ks.length - 500)) delete d[k];
    ecrireLS(DATEES_CLE, d);
  };
  let relectureListes = false;
  const relusParNous = new Set();               // nos propres relectures : elles ne relancent pas la lecture des détails
  const dateSiVendeur = async (url, text) => {
    try {
      if (relectureListes) return;
      const m = /pages\/transactions\/(\d+)/.exec(url); if (!m) return;
      let j; try { j = JSON.parse(text); } catch (_) { return; }
      const d = (j && j.pageProps && j.pageProps.transaction) || j;
      if (!d || d.is_seller !== true) return;
      if (lireLS(DATEES_CLE, {})[m[1]]) return;                  // déjà vue datée
      if (Date.now() - Number(lireLS(RELU_CLE, 0)) < DETAIL_REVOIR_MS) return;
      const listes = lireLS(LISTES_CLE, []);
      if (!listes.length) return;                                 // aucune adresse du site : rien deviné
      ecrireLS(RELU_CLE, Date.now());
      relectureListes = true;
      for (const u of listes.slice(-3)) {
        try {
          relusParNous.add(u);
          const res = await window.fetch(u, { method: 'GET', credentials: 'include', headers: entetesLbc || { Accept: 'application/json' } });
          if (res.status === 401 || res.status === 403 || res.status === 429) break;
        } catch (_) {}
      }
    } finally { relectureListes = false; }
  };


  // ── LA LISTE COMPLÈTE D'UN VENDEUR (22 octobre — proposition 14) ──────────
  // Mesuré (lecture seule) : sa page profil Leboncoin charge
  // `POST api.leboncoin.fr/api/adfinder/v2/owner_listing`, corps
  // `{limit, offset, sort_by, sort_order, filters:{owner:{user_id}, enums:{ad_type}}}`,
  // réponse `{total, total_active, max_pages, referrer_id, ads:[{list_id, owner:{user_id}}]}`.
  // Une liste ne DÉCIDE que si elle est PROUVÉE complète, sinon rien :
  //   · la requête ne filtre QUE sur le vendeur (aucun mot-clé, aucune catégorie,
  //     aucune annonce mise à part — la v1 « autres annonces du vendeur » exclut
  //     l'annonce affichée : elle ne décide jamais) ;
  //   · chaque annonce rendue est à CE vendeur ;
  //   · le total annoncé est atteint par les annonces distinctes de toutes les
  //     pages lues dans ce document, au même total, en moins de 3 minutes (une
  //     liste qui bouge entre deux pages repart de zéro) ;
  //   · un total nul ne décide rien (une réponse vide peut être un hoquet).
  // On n'envoie que des identifiants et le total : la décision (« plus vue sur
  // Leboncoin ») est prise par le fond, sur SES comptes seulement.
  const OWNER_LISTING = /^https:\/\/api\.leboncoin\.fr\/api\/adfinder\/v2\/owner_listing\/?(?:\?.*)?$/i;
  const requeteProprietaire = (corps) => {
    let r; try { r = typeof corps === 'string' ? JSON.parse(corps) : null; } catch (_) { return null; }
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    for (const k of Object.keys(r)) if (!['limit', 'offset', 'filters', 'sort_by', 'sort_order'].includes(k)) return null;
    const f = r.filters;
    if (!f || typeof f !== 'object' || Array.isArray(f)) return null;
    for (const k of Object.keys(f)) if (k !== 'owner' && k !== 'enums') return null;
    const o = f.owner;
    if (!o || typeof o !== 'object' || Object.keys(o).length !== 1 || typeof o.user_id !== 'string' || !/^[0-9a-f-]{8,64}$/i.test(o.user_id)) return null;
    if (f.enums !== undefined) {
      const e = f.enums;
      if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
      for (const k of Object.keys(e)) if (k !== 'ad_type') return null;
      if (e.ad_type !== undefined && !(Array.isArray(e.ad_type) && e.ad_type.length === 1 && e.ad_type[0] === 'offer')) return null;
    }
    const offset = r.offset === undefined ? 0 : r.offset;
    if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(r.limit) || r.limit <= 0) return null;
    return { owner: o.user_id, offset, tri: String(r.sort_by || '') + '/' + String(r.sort_order || '') };
  };
  const reponseProprietaire = (texte, owner) => {
    let j; try { j = JSON.parse(texte); } catch (_) { return null; }
    if (!j || typeof j !== 'object' || !Array.isArray(j.ads) || !Number.isInteger(j.total) || j.total < 0) return null;
    if (j.referrer_id != null && String(j.referrer_id) !== '') return null;      // une annonce mise à part
    const ids = [];
    for (const a of j.ads) {
      const id = a && a.list_id;
      if (!(Number.isSafeInteger(id) || /^\d{1,15}$/.test(String(id == null ? '' : id)))) return null;
      if (String((a.owner && a.owner.user_id) || '') !== owner) return null;    // l'annonce d'un autre : pas SA liste
      ids.push(String(id));
    }
    if (new Set(ids).size !== ids.length) return null;
    return { total: j.total, ids };
  };
  const lecturesProprio = new Map();          // cle → { ids:Set, t0, envoye } — en mémoire, ce document seulement
  // ── « MES ANNONCES » (29 oct.) : LA MÊME PREUVE, SUR SA PAGE PRIVÉE ──────
  // Julien : « il n'y a plus que 2 annonces et VRM en a encore 8 ». MESURÉ (sa
  // base, lecture seule) : sa page « Mes annonces » ne charge plus `myads` mais
  // `POST api.leboncoin.fr/api/dashboard/v1/search`, corps
  // `{context, filters:{owner:{user_id}}, limit, offset, sort_by, sort_order,
  //   include_inactive, include_draft}`, réponse
  // `{total, account_stats, pivot, ads:[{list_id, status, owner:{user_id}, …}]}`.
  // Ses annonces passaient (lbcraw) mais ne DÉCIDAIENT rien : une annonce
  // supprimée ou expirée n'en sortait jamais (8 « en ligne » pour 2). On applique
  // la règle de la liste publique : requête filtrée sur le SEUL vendeur, chaque
  // annonce à lui, le total atteint par toutes les pages lues ⇒ elle décide ;
  // une page partielle ne décide rien (§4.2).
  const DASHBOARD = /^https:\/\/api\.leboncoin\.fr\/api\/dashboard\/v\d+\/search\/?(?:\?.*)?$/i;
  const LISTE_VENDEUR = (u) => OWNER_LISTING.test(String(u || '')) || DASHBOARD.test(String(u || ''));
  const requeteTableau = (corps) => {
    let r; try { r = typeof corps === 'string' ? JSON.parse(corps) : null; } catch (_) { return null; }
    if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
    for (const k of Object.keys(r)) if (!['context', 'filters', 'limit', 'offset', 'sort_by', 'sort_order', 'include_inactive', 'include_draft', 'pivot'].includes(k)) return null;
    const f = r.filters;
    if (!f || typeof f !== 'object' || Array.isArray(f) || Object.keys(f).length !== 1) return null;
    const o = f.owner;
    if (!o || typeof o !== 'object' || Object.keys(o).length !== 1 || typeof o.user_id !== 'string' || !/^[0-9a-f-]{8,64}$/i.test(o.user_id)) return null;
    for (const k of ['include_inactive', 'include_draft']) if (r[k] !== undefined && typeof r[k] !== 'boolean') return null;
    const offset = r.offset === undefined ? 0 : r.offset;
    if (!Number.isInteger(offset) || offset < 0 || (r.limit !== undefined && (!Number.isInteger(r.limit) || r.limit <= 0))) return null;
    return { owner: o.user_id, offset, tri: 'tableau/' + String(r.sort_by || '') + '/' + String(r.sort_order || '') + '/' + String(r.include_inactive === true) + '/' + String(r.include_draft === true) };
  };
  const noterListeProprietaire = (url, texte, corpsReq) => {
    const u = String(url || '');
    if (!LISTE_VENDEUR(u)) return;
    const req = DASHBOARD.test(u) ? requeteTableau(corpsReq) : requeteProprietaire(corpsReq); if (!req) return;
    const rep = reponseProprietaire(texte, req.owner); if (!rep) return;
    const cle = req.owner + '|' + req.tri + '|' + rep.total;
    // Un autre total pour ce vendeur : la liste a bougé, on repart.
    for (const k of [...lecturesProprio.keys()]) if (k.startsWith(req.owner + '|') && k !== cle) lecturesProprio.delete(k);
    let l = lecturesProprio.get(cle);
    if (!l || Date.now() - l.t0 > 180000) { l = { ids: new Set(), t0: Date.now(), envoye: false }; lecturesProprio.set(cle, l); }
    for (const id of rep.ids) l.ids.add(id);
    if (l.ids.size > rep.total) { lecturesProprio.delete(cle); return; }           // incohérent : rien ne décide
    if (rep.total > 0 && l.ids.size === rep.total && !l.envoye) {
      l.envoye = true;
      post({ kind: 'lbclistecomplete', owner: req.owner, ids: [...l.ids], total: rep.total });
    }
  };

  // ── « MES ANNONCES » LUE EN ENTIER, TOUTES LES PAGES (5.335, 9 nov.) ───────
  // Julien : « j'ai plus que 1 annonce, les données de Leboncoin circulent très
  // mal ». Une liste ne DÉCIDE (« en ligne », « plus en ligne ») que lue EN
  // ENTIER ; or la page « Mes annonces » ne charge que la page qu'il regarde
  // (35 annonces) : au-delà, la liste n'était jamais complète. ⇒ Quand le SITE a
  // lui-même demandé une page de SA liste privée (`dashboard/v1/search` filtrée
  // sur le SEUL vendeur, `requeteTableau`), on relit les pages qui manquent avec
  // la MÊME requête (son corps, ses en-têtes ; seul `offset` change) — une
  // LECTURE de ses propres données (§3), une page à la fois, 700 ms entre deux,
  // 30 pages au plus, arrêt sur 401/403/429. Les réponses repassent par le
  // crochet : rangées et comptées exactement comme si il avait cliqué « suivant ».
  // Jamais une requête inventée : sans requête du site, rien ne part.
  const pagesDemandees = new Set();
  let paginationEnCours = false;
  const completerListe = async (url, texte, corpsReq) => {
    const u = String(url || '');
    if (!DASHBOARD.test(u) || paginationEnCours) return;
    const req = requeteTableau(corpsReq); if (!req) return;
    const rep = reponseProprietaire(texte, req.owner); if (!rep || !(rep.total > 0)) return;
    let r; try { r = JSON.parse(corpsReq); } catch (_) { return; }
    const pas = Number.isInteger(r.limit) && r.limit > 0 ? r.limit : rep.ids.length;
    if (!(pas > 0) || rep.total <= pas && req.offset === 0) return;       // tout tient sur la page vue
    const cle = req.owner + '|' + req.tri + '|' + rep.total;
    if (pagesDemandees.has(cle)) return;
    pagesDemandees.add(cle); paginationEnCours = true;
    try {
      let n = 0;
      for (let off = 0; off < rep.total && n < 30; off += pas) {
        if (off === req.offset) continue;
        const l = lecturesProprio.get(cle); if (l && l.ids.size >= rep.total) break;
        await new Promise((ok) => setTimeout(ok, 700)); n++;
        let res;
        try { res = await window.fetch(u, { method: 'POST', credentials: 'include', headers: Object.assign({ Accept: 'application/json' }, entetesApi || {}, { 'Content-Type': 'application/json' }), body: JSON.stringify(Object.assign({}, r, { offset: off })) }); } catch (_) { break; }
        if (!res || [401, 403, 429].includes(res.status)) break;
      }
    } finally { paginationEnCours = false; }
  };

  // ── LES EN-TÊTES DU SITE, POUR LA MISE EN PAUSE SUR SON CLIC (22 oct.) ─────
  // La mise en pause part de CETTE page, avec les en-têtes que Leboncoin met
  // lui-même sur ses appels à son API (jamais vus d'ici : on les recopie, on ne
  // les devine pas). Gardés en mémoire, dans la page — jamais envoyés ailleurs,
  // jamais rangés. Seuls leurs NOMBRE part dans le diagnostic.
  let entetesApi = null, entetesPintad = null, entetesMsg = null;
  const SANS_ENTETE = /^(content-type|content-length|cookie|host|x-vrm)$/i;
  const noterEntetes = (url, h) => {
    try {
      if (!/^https:\/\/api\.leboncoin\.fr\/api\//i.test(String(url || '')) || !h) return;
      const o = h instanceof Headers ? Object.fromEntries(h.entries()) : (Array.isArray(h) ? Object.fromEntries(h) : Object.assign({}, h));
      for (const k of Object.keys(o)) if (SANS_ENTETE.test(k) || typeof o[k] !== 'string') delete o[k];
      if (!Object.keys(o).length) return;
      if (/\/api\/pintad\//i.test(url)) entetesPintad = o; else entetesApi = o;
      // 5.318 : ceux de la MESSAGERIE à part (une réponse repart avec eux, jamais devinés).
      if (/\/messaging\//i.test(url)) entetesMsg = o;
    } catch (_) {}
  };

  // ── UNE SUPPRESSION / MISE EN PAUSE FAITE SUR LA PAGE (29 oct.) ─────────
  // MESURÉ (`lbc_recon.envois`) : le bouton « Supprimer » de Leboncoin envoie
  // `DELETE api.leboncoin.fr/api/pintad/v1/public/manual/delete/ads`, corps
  // `{list_ids:[nombre]}` (vu le 28 oct. à 22:47, après la vente de la N°18 sur
  // Vinted), et « Mettre en pause » `PUT …/manual/pause/ads`, même corps. VRM
  // n'en savait rien : l'annonce restait « en ligne » jusqu'à une liste complète.
  // On relaie, SEULEMENT sur une réponse 2xx de Leboncoin, les identifiants et
  // ce qui a été fait — jamais autre chose. Le fond ne marque que SES annonces.
  // 5.426 (`retirerpartout`) : + la RÉACTIVATION d'une annonce en pause. ⚠️ SUPPOSÉE (jamais vue d'ici, 403) : la même famille
  // que la pause (`…/manual/{verbe}/ads`, corps `{list_ids}`) avec un verbe de remise en ligne. Une autre forme ⇒ rien n'est
  // reconnu, le geste n'est jamais appris, et VRM dit « réactive-la toi-même » (jamais un « fait » deviné).
  const RETRAIT_PAGE = /^https:\/\/api\.leboncoin\.fr\/api\/pintad\/v\d+\/public\/manual\/(delete|pause|unpause|resume|reactivate|activate)\/ads\/?(?:\?.*)?$/i;
  const noterRetraitPage = (url, methode, corps, statut) => {
    try {
      const m = RETRAIT_PAGE.exec(String(url || ''));
      if (!m || !(statut >= 200 && statut < 300)) return;
      if (!/^(delete|pause)$/i.test(m[1])) return;   // 5.426 : une réactivation n'est pas un retrait (le relais ne la note pas)
      const quoi = m[1].toLowerCase() === 'delete' ? 'supprime' : 'pause';
      if ((quoi === 'supprime' && !/^DELETE$/i.test(methode || '')) || (quoi === 'pause' && !/^PUT$/i.test(methode || ''))) return;
      let j; try { j = typeof corps === 'string' ? JSON.parse(corps) : null; } catch (_) { return; }
      const ids = (j && Array.isArray(j.list_ids) ? j.list_ids : []).map((x) => String(x)).filter((x) => /^\d{5,15}$/.test(x));
      if (!ids.length || ids.length > 50) return;
      post({ kind: 'lbcretraitvu', quoi, ids, statut });
    } catch (_) {}
  };

  const STATS_JOUR = /^https:\/\/api\.leboncoin\.fr\/api\/stats\/proxy\/v\d+\/classified\/history\/daily\/?(?:\?|$)/i;
  const noterStatsJour = (url, text) => {
    try {
      let u; try { u = new URL(url); } catch (_) { return; }
      const ids = [...u.searchParams.entries()].filter(([, v]) => /^\d{5,15}$/.test(v)).map(([, v]) => v);
      if (new Set(ids).size !== 1) return;
      let j; try { j = JSON.parse(text); } catch (_) { return; }
      if (!Array.isArray(j) || !j.length || j.length > 400) return;
      const nb = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e7 ? Math.round(v) : null);
      const jours = j.filter((x) => x && typeof x === 'object' && !Array.isArray(x) && typeof x.Date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(x.Date));
      if (!jours.length) return;
      jours.sort((a, b) => (a.Date < b.Date ? -1 : a.Date > b.Date ? 1 : 0));
      const der = jours[jours.length - 1];
      let vues = 0, vuesConnues = 0;
      for (const x of jours) { const v = nb(x.Views); if (v != null) { vues += v; vuesConnues++; } }
      post({ kind: 'lbcstatsannonce', id: ids[0], favoris: nb(der.TotalFavorites), messages: nb(der.TotalMessages), vues: vuesConnues ? vues : null, du: jours[0].Date.slice(0, 10), au: der.Date.slice(0, 10), jours: jours.length });
    } catch (_) {}
  };
  const handle = (url, text, ctype, statut = 200, corpsReq = null) => {
    try {
      if (NOISE.test(url)||statut<200||statut>=300) return;
      if (!text || text.length > 8000000) return;
      if (ctype && !/json/i.test(ctype)) return;
      if (!DE_LEBONCOIN(url)) return;                       // ni pub, ni tiers
      // ⚠️ Un jeton de connexion temps réel : rien, nulle part, pas même ses clés.
      if (/\/realtime\/credentials/i.test(url)) return;
      if(sessionPrivee(url,text))return;
      // Alléger les grosses réponses de transaction AVANT le plafond générique.
      // Ne jamais couper du JSON : la fin contient souvent la vraie transaction.
      if(VENTE_HINT.test(url)){
        const c=allegeVente(text);
        if(c)noteSchema(url,c);
        if(!c||new TextEncoder().encode(c).length>VENTE_MAX){post({kind:'lbcblocage',famille:'transactions',raison:c?'taille':'format'});return;}
        posterDonneeMoi('lbcvente',url,c);
        if(/consumergoods\/proxy\/v\d+\/pages\/transactions(?:\?|$)/i.test(url)){noterListe(url,c);if(relusParNous.has(url))relusParNous.delete(url);else setTimeout(()=>lireDetails(c),800);}
        else if(/consumergoods\/proxy\/v\d+\/pages\/transactions\/\d+/i.test(url))setTimeout(()=>dateSiVendeur(url,c),800);
        return;
      }
      if(text.length>1500000)return;

      noteSchema(url, text);                                // la structure, jamais les valeurs
      try { noteParite526(url, text); } catch (_) {}         // 5.537 : note, santé, vente ↔ conversation (des nombres)
      // 5.643 : la messagerie (liste et fils, `messaging-items-api`) ne part JAMAIS entière en `lbcraw` : ses aperçus
      // passaient `AD_HINT` (« subject », « owner »). Ce qu'il faut en a été pris juste au-dessus, champ par champ.
      if (/\/api\/messaging-items-api\//i.test(url)) return;
      // ── LES STATISTIQUES D'UNE ANNONCE (29 oct.) : DES NOMBRES, JAMAIS QUI ──
      // Julien veut « les messages aux favoris, tout pareil » sur Leboncoin.
      // MESURÉ (schéma rangé le 22 oct.) : la page « Statistiques » d'une annonce
      // charge `GET …/stats/proxy/v2/classified/history/daily`, une liste par jour
      // `[{Date, Favorites, TotalFavorites, Views, Messages, TotalMessages, …}]` —
      // des COMPTES, aucun nom : Leboncoin ne dit pas QUI a mis en favori.
      // L'annonce visée est dans la query (forme jamais vue) : on n'attribue que si
      // UN SEUL paramètre porte un identifiant d'annonce ; sinon rien.
      if (STATS_JOUR.test(url)) { noterStatsJour(url, text); return; }
      // ── LA MESSAGERIE (4 octobre) : SEULEMENT LE NOMBRE DE NON-LUS ─────────
      // Julien : « dans Leboncoin, il y ait les messages ». Mesuré : la page
      // recharge elle-même un compteur `{userId, unread, pollingTime}` — un
      // NOMBRE, par compte. On relaie ce nombre et rien d'autre. ⚠️ Aucune
      // réponse de messagerie ne part en `lbcraw` ni en échantillon : un jour un
      // message contiendra « annonce » ou « owner », et le texte d'un client
      // finirait dans la base. Lire les fils viendra après avoir MESURÉ leur
      // forme (un passage de Julien), pas avant.
      if (/\/messaging\//i.test(url)) {
        const m = /\/messaging\/proxy\/api\/hal\/([0-9a-f-]{8,64})\/counter\/?(?:\?|$)/i.exec(url);
        if (m) { try { const o = JSON.parse(text); const n = Number(o && o.unread); if (Number.isFinite(n) && n >= 0) { post({ kind: 'lbcmsgcompteur', userId: m[1], unread: Math.round(n) }); noterCompteurDoc(m[1]); } } catch (_) {} }
        // 5.318 (3 nov., Julien : répondre depuis VRM) : UN FIL — le texte, la date,
        // « de toi » ; jamais un nom, jamais en `lbcraw`.
        else noteFilLbc(url, text);
        return;
      }
      // ── UNE OFFRE / NÉGOCIATION : SA STRUCTURE SEULE, JAMAIS SES VALEURS (27 oct.) ──
      // Julien veut « accepter au-dessus d'un prix mini » aussi sur Leboncoin. Pour
      // le câbler sans deviner, il faut d'abord MESURER la forme d'une offre LBC et
      // de son éventuel seuil d'auto-acceptation — ce que `noteSchema` (ci-dessus)
      // fait déjà. MAIS le corps d'une offre porte le PRIX, le SEUIL, le NOM de
      // l'acheteur : s'il mentionne l'annonce (`list_id`, `subject`, `owner`…), il
      // passait `AD_HINT` et partait ENTIER en `lbcraw`. C'est le défaut de la
      // messagerie (4 octobre), sur la négociation. On ne connaît pas encore
      // l'endpoint réel (403) : on garde LARGE par prudence — la structure suffit à
      // mesurer, la valeur ne doit jamais partir. `mieux vaut un blanc qu'un faux`.
      if (/(negotiat|\boffers?\b|counter.?offer|best.?offer|\/deals?\b|accept.?price)/i.test(url)) return;
      // Ses comptes Leboncoin liés (le sélecteur de compte) : identifiant, nom,
      // pro ou non. JAMAIS l'email. Le relais habituel continue en dessous.
      if (/\/authenticator\/v\d+\/users\/me\/linked_accounts/i.test(url)) {
        try {
          const o = JSON.parse(text);
          const arr = Array.isArray(o) ? o : ((o && (o.linked_accounts || o.accounts)) || []);
          const comptes = (Array.isArray(arr) ? arr : []).map((a) => a && ({ id: String(a.user_id || a.id || ''), name: String(a.display_name || a.name || '').slice(0, 60), pro: !!a.is_business_user })).filter((c) => c && c.id).slice(0, 10);
          if (comptes.length) post({ kind: 'lbccomptes', comptes });
        } catch (_) {}
      }
      if (CATALOGUE.test(url)) {
        // On le garde entier dans la limite, et on DIT s'il a été coupé : la
        // moitié d'un catalogue a l'air d'un catalogue.
        post({ kind: 'lbccatalogue', url, body: text.slice(0, CAT_MAX), coupe: text.length > CAT_MAX });
        return;
      }
      if (!AD_HINT.test(text) && !AD_HINT.test(url) && !ACCOUNT_HINT.test(url) && !ACCOUNT_HINT.test(text)) return;
      if (MOI_LISTE.test(url)) { posterListeMoi(url, text); return; }
      post({ kind: 'lbcraw', url, body: text });
      // APRÈS les annonces : la liste complète ne part qu'une fois rangées (même file).
      try { noterListeProprietaire(url, text, corpsReq); } catch (_) {}
      try { completerListe(url, text, corpsReq); } catch (_) {}
    } catch (_) {}
  };


  // ── 5.318 (3 nov.) LIRE UN FIL, APPRENDRE L'ENVOI, RÉPONDRE SUR SON CLIC ─────
  // Julien a choisi « répondre aux messages Leboncoin depuis VRM ». La forme de
  // Vestiaire (vc-inject.js, 5.295) :
  //   · UN FIL (`…/conversations/{id}` ou `…/conversations/{id}/messages`) : le
  //     TEXTE de chaque message (une clé text/body/content/message), sa date, et
  //     s'il est DE TOI (une clé booléenne qui le dit, ou l'auteur = le compte
  //     privé de CE document) ; ⚠️ JAMAIS le nom, le pseudo, la photo de l'autre ;
  //   · RÉPONDRE : rien ne part à l'aveugle. L'adresse et la forme du corps
  //     s'APPRENNENT quand TU envoies un message toi-même sur la page (une
  //     écriture 2xx de la messagerie) : méthode, hôte, chemin avec la
  //     conversation remise en `{conv}` et ton compte en `{moi}`, la clé du
  //     texte, les mots fixes, les NOMS des en-têtes — jamais ton texte, jamais
  //     une valeur d'en-tête. Ce qui demanderait de deviner est « pas rejouable ».
  //     L'ordre ne vient que du fond (SA commande dans l'app), et ne part qu'au
  //     nom du compte privé de CETTE page.
  // ⚠️ NON MESURÉ : la forme réelle des réponses de messagerie de Leboncoin.
  const convsVuesLbc = new Set();
  // 5.416 : la DERNIÈRE conversation dont la page a chargé les messages (lue par lbc-ecrire.js avant de taper).
  const derniereConvLbc = { conv: '', at: 0 };
  // 5.466 (`lbcaccepteroffre`) : les offres vues dans CET onglet (n° du message → conversation) — l'identité d'une réponse à une offre.
  const offresVuesLbc = new Map();
  // 5.416 (21 nov., « on ne fait plus les requêtes ») : une écriture vue n'est plus une RECETTE à rejouer.
  const RECETTES_REQUETE_LBC = false;
  const ID_CONV_LBC = /^(?=[\w-]*\d)[\w-]{3,64}$/;
  const moiLbc = () => (comptePriveDoc && !basculeDoc ? String(comptePriveDoc).replace(/^lbc-account:/, '') : '');
  const CLE_TEXTE_LBC = /^(text|body|content|message|messageText|message_text|msg)$/i;
  const CLE_MOI_LBC = /^(isMine|is_mine|mine|fromMe|from_me|isOwn|is_own|own|sentByMe|sent_by_me|isSender|is_sender|outgoing|isOutgoing|is_outgoing|is_me|isMe)$/i;
  const CLE_AUTEUR_ID_LBC = /^(senderId|sender_id|authorId|author_id|fromId|from_id|userId|user_id|ownerId|owner_id)$/i;
  const CLE_AUTEUR_LBC = /^(sender|author|from|user|owner|createdBy|created_by)$/i;
  const CLE_DATE_LBC = /^(createdAt|created_at|sentAt|sent_at|date|timestamp|time|creationDate|creation_date)$/i;
  const SANS_PERSONNE_LBC = /name|pseudo|avatar|picture|photo|image|email|phone|address|partner/i;
  const coupeLbc = (x, n) => { const t = String(x == null ? '' : x).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]+/g, ' ').replace(/[ \t]+/g, ' ').trim(); return t.length > n ? t.slice(0, n) : t; };
  function texteMsgLbc(e, prof) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || (prof || 0) > 1) return '';
    for (const k of Object.keys(e).slice(0, 60)) {
      if (!CLE_TEXTE_LBC.test(k)) continue;
      const v = e[k];
      if (typeof v === 'string' && v.trim()) return coupeLbc(v, 2000);
      if (v && typeof v === 'object') { const t = texteMsgLbc(v, (prof || 0) + 1); if (t) return t; }
    }
    return '';
  }
  function deMoiMsgLbc(e, moi) {
    for (const k of Object.keys(e || {}).slice(0, 60)) {
      if (CLE_MOI_LBC.test(k) && typeof e[k] === 'boolean') return e[k];
      if (/^direction$/i.test(k) && typeof e[k] === 'string') { if (/^(out|outgoing|sent)$/i.test(e[k])) return true; if (/^(in|incoming|received)$/i.test(e[k])) return false; }
    }
    if (!moi) return null;
    let auteur = null;
    for (const k of Object.keys(e || {}).slice(0, 60)) {
      const v = e[k];
      if (CLE_AUTEUR_ID_LBC.test(k) && (typeof v === 'string' || typeof v === 'number')) { auteur = String(v); break; }
      if (CLE_AUTEUR_LBC.test(k) && v && typeof v === 'object' && (typeof v.id === 'string' || typeof v.id === 'number' || typeof v.user_id === 'string')) { auteur = String(v.id != null ? v.id : v.user_id); break; }
    }
    return auteur == null ? null : auteur.replace(/^lbc-account:/, '') === moi;
  }
  // 5.459 (28 nov.) — L'IDENTIFIANT DE LA PERSONNE d'une conversation, pour la liste d'exclusion SEULEMENT : `conversationContext.partnerId`
  // (mesuré, la conversation de CE fil), sinon l'auteur des messages qui n'est pas toi s'il est UNIQUE (deux auteurs ⇒ '' :
  // rien n'est deviné). Jamais un nom ni une photo ; le fond le garde dans CE navigateur (`vrmLbcPartenaires`), jamais en base.
  function partenaireFilLbc(arr, moi, ctxConv, conv) {
    if (!moi) return '';
    const pid = ctxConv && (typeof ctxConv.partnerId === 'string' || typeof ctxConv.partnerId === 'number') && String(ctxConv.conversationId) === String(conv) ? String(ctxConv.partnerId).replace(/^lbc-account:/, '') : '';
    if (/^[0-9a-z_-]{6,64}$/i.test(pid)) return pid.toLowerCase();
    const vus = new Set();
    for (const e of (Array.isArray(arr) ? arr : []).slice(0, 200)) {
      let a = null;
      for (const k of Object.keys(e || {}).slice(0, 60)) {
        const v = e[k];
        if (CLE_AUTEUR_ID_LBC.test(k) && (typeof v === 'string' || typeof v === 'number')) { a = String(v); break; }
        if (CLE_AUTEUR_LBC.test(k) && v && typeof v === 'object' && (typeof v.id === 'string' || typeof v.id === 'number' || typeof v.user_id === 'string')) { a = String(v.id != null ? v.id : v.user_id); break; }
      }
      if (a == null) continue;
      a = a.replace(/^lbc-account:/, '');
      if (a !== moi) vus.add(a);
    }
    const l = [...vus];
    return l.length === 1 && /^[0-9a-z_-]{6,64}$/i.test(l[0]) ? l[0].toLowerCase() : '';
  }
  function dateMsgLbc(e) {
    for (const k of Object.keys(e || {}).slice(0, 60)) {
      if (!CLE_DATE_LBC.test(k)) continue;
      const v = e[k];
      if (typeof v === 'string' && /\d{4}-\d{2}-\d{2}/.test(v) && isFinite(Date.parse(v))) return new Date(Date.parse(v)).toISOString();
      if (typeof v === 'number' && v > 1.5e9) { const ms = v < 1e12 ? v * 1000 : v; if (ms < Date.now() + 86400000) return new Date(ms).toISOString(); }
    }
    return '';
  }
  function tableauMessagesLbc(obj) {
    const cands = [];
    const visite = (x, prof) => {
      if (!x || typeof x !== 'object' || prof > 4) return;
      if (Array.isArray(x)) { const n = x.filter((e) => texteMsgLbc(e)).length; if (n) cands.push([n, x]); for (const e of x.slice(0, 5)) visite(e, prof + 1); return; }
      for (const k of Object.keys(x).slice(0, 60)) if (!SANS_PERSONNE_LBC.test(k)) visite(x[k], prof + 1);
    };
    visite(obj, 0);
    return (cands.sort((a, b) => b[0] - a[0])[0] || [0, null])[1];
  }
  // ── 5.435 (22 nov., Julien, choix 2c) — UNE OFFRE REÇUE DANS UNE CONVERSATION LEBONCOIN ──
  // ⚠️ JAMAIS VUE : aucune offre Leboncoin n'a été mesurée (403 d'ici ; `lbc_recon` n'en montre aucune). Cette capture
  // l'APPRENDRA sans rien deviner : un message n'est une offre que s'il le DIT (une clé de type — `type`, `messageType`,
  // `kind`, `template`… — dont la valeur nomme une offre / une proposition de prix, ou une clé `offer` / `priceProposal`
  // qui porte un objet), sur le message lui-même ou un objet joint (2 niveaux) ; le MONTANT n'est gardé que si son unité
  // est écrite dans le nom de la clé (`…cents` / `…Cents` ⇒ centimes, `…euros` ⇒ euros) — sinon « pas su » (null), jamais
  // un montant supposé. La FORME de la 1re offre vue (chemins de clés, sans valeur ni personne) part avec le fil
  // (`formeOffre`) : c'est elle qui dira, la première fois, ce que Leboncoin envoie vraiment.
  const CLE_TYPE_OFFRE_LBC = /^(type|messageType|message_type|kind|category|subType|sub_type|subtype|attachmentType|attachment_type|template|templateName|template_name|contentType|content_type)$/i;
  const MOT_OFFRE_LBC = /(^|[^a-z])(offer|offre|price ?proposal|proposal|proposition|bargain|negotiation|counter ?offer|make ?offer)([^a-z]|$)/i;
  const CLE_OBJET_OFFRE_LBC = /^(offer|offre|priceProposal|price_proposal|proposal|bargain|negotiation)$/i;
  const CLE_JOINT_LBC = /^(attachment|attachments|payload|metadata|meta|content|data|body|extra|extras|custom|customData|custom_data)$/i;
  function montantOffreLbc(o) {
    for (const k of Object.keys(o || {}).slice(0, 60)) {
      const v = o[k];
      if (/cent/i.test(k) && /(amount|price|prix|montant|value|offer)/i.test(k) && Number.isInteger(v) && v > 0 && v < 1e8) return v;
      if (/euro/i.test(k) && /(amount|price|prix|montant|value|offer)/i.test(k) && typeof v === 'number' && v > 0 && v < 1e6) return Math.round(v * 100);
    }
    return null;
  }
  function offreMsgLbc(e, prof) {
    if (!e || typeof e !== 'object' || Array.isArray(e) || (prof || 0) > 2) return null;
    let marque = false, statut = '', cible = e;
    for (const k of Object.keys(e).slice(0, 60)) {
      const v = e[k];
      if (CLE_TYPE_OFFRE_LBC.test(k) && typeof v === 'string' && v.length <= 60 && MOT_OFFRE_LBC.test(v.replace(/[_-]+/g, ' '))) marque = true;
      if (CLE_OBJET_OFFRE_LBC.test(k) && v && typeof v === 'object' && !Array.isArray(v)) { marque = true; cible = v; }
    }
    if (marque) {
      for (const o of [cible, e]) for (const k of Object.keys(o || {}).slice(0, 60)) if (!statut && /^(status|state|statut)$/i.test(k) && typeof o[k] === 'string' && /^[\w .-]{1,30}$/.test(o[k])) statut = o[k];
      const c = montantOffreLbc(cible) != null ? montantOffreLbc(cible) : montantOffreLbc(e);
      return { c, s: statut.slice(0, 30) };
    }
    for (const k of Object.keys(e).slice(0, 60)) {
      if (!CLE_JOINT_LBC.test(k) || SANS_PERSONNE_LBC.test(k)) continue;
      const v = e[k];
      const l = Array.isArray(v) ? v.slice(0, 5) : [v];
      for (const x of l) { const r = offreMsgLbc(x, (prof || 0) + 1); if (r) return r; }
    }
    return null;
  }
  const cheminPage = () => String(location.pathname || '').replace(/[^\w/.-]/g, '').slice(0, 160);
  function noteFilLbc(url, texte) {
    try {
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      if (!DE_LEBONCOIN(url) || /counter|credentials|notification|report|block|signal/i.test(u.pathname)) return;
      const m = /\/(?:conversations?|threads?)\/([\w-]{3,64})(?:\/(?:messages|items))?\/?$/i.exec(u.pathname);
      if (!m || !ID_CONV_LBC.test(m[1])) return;
      const conv = m[1];
      // Le compte : celui du chemin (`/hal/{id}/`) s'il y est ET qu'il est celui de la page ; sinon celui de la page.
      const duChemin = (/\/hal\/([0-9a-z_-]{8,64})\//i.exec(u.pathname) || [])[1] || '';
      const moi = moiLbc();
      // Sans compte privé lu dans CE document, le texte ne quitte pas la page (on ne saurait pas de qui il est).
      if (!moi || (duChemin && duChemin !== moi)) return;
      let obj; try { obj = JSON.parse(texte); } catch (_) { return; }
      if (!obj || typeof obj !== 'object') return;
      const arr = tableauMessagesLbc(obj) || [];
      const messages = arr.slice(0, 200).map((e) => {
        const id = e && (typeof e.id === 'string' || typeof e.id === 'number') && /^[\w-]{1,64}$/.test(String(e.id)) ? String(e.id) : '';
        return { id, t: texteMsgLbc(e), deMoi: deMoiMsgLbc(e, moi), at: dateMsgLbc(e) };
      }).filter((x) => x.t);
      // 5.435 : les OFFRES du fil (identité : le n° du message ; jamais qui), et la forme de la 1re (structure seule).
      const offres = [];
      let formeOffre = [];
      for (const e of arr.slice(0, 200)) {
        const o = offreMsgLbc(e); if (!o) continue;
        const id = e && (typeof e.id === 'string' || typeof e.id === 'number') && /^[\w-]{1,64}$/.test(String(e.id)) ? String(e.id) : '';
        if (!id) continue;
        offres.push({ id, at: dateMsgLbc(e), deMoi: deMoiMsgLbc(e, moi), c: o.c, s: o.s });
        if (!formeOffre.length) formeOffre = cheminsDeCles(e).map((c) => sansUuid(c)).filter((c) => !SANS_PERSONNE_LBC.test(c.split(':')[0])).slice(0, 60);
      }
      convsVuesLbc.add(conv);
      derniereConvLbc.conv = conv; derniereConvLbc.at = Date.now();
      for (const o of offres) offresVuesLbc.set(o.id, conv);
      derniereConvLbc.offres = offres.map((o) => ({ id: o.id, at: o.at, deMoi: o.deMoi, c: o.c, s: o.s }));
      // 5.466 (`lbcaccepteroffre`) : les offres de CE fil, telles que la page vient de les charger (n°, montant, statut, de qui) —
      //    lbc-ecrire.js les relit avant de toucher « Accepter » (CETTE offre, ce montant, encore en attente).
      versRelais({ kind: 'lbcconvvue', conv, moi, at: derniereConvLbc.at, offres: offres.map((o) => ({ id: o.id, at: o.at, deMoi: o.deMoi, c: o.c, s: o.s })) });   // 5.416 : canal privé, pour lbc-ecrire.js
      const forme = arr.length ? cheminsDeCles(arr[0]).map((c) => sansUuid(c)).filter((c) => !SANS_PERSONNE_LBC.test(c.split(':')[0])).slice(0, 80) : [];
      // 5.410 (20 nov., lot lbc-vc-interesses) — L'ANNONCE DE LA CONVERSATION. MESURÉ (lbc_recon, 22 oct.) : la
      // réponse `…/hal/{moi}/conversations/{conv}/messages` porte `conversationContext.itemId` (l'annonce dont la
      // personne parle) et `itemType`. Lue sous CE nom seulement, un identifiant d'annonce Leboncoin (6 à 12
      // chiffres) ; jamais `partnerId`, `partnerName`, ni la photo de la personne (clés de personne écartées).
      const ctxConv = obj.conversationContext && typeof obj.conversationContext === 'object' && !Array.isArray(obj.conversationContext) ? obj.conversationContext : null;
      const annonce = ctxConv && (typeof ctxConv.itemId === 'string' || typeof ctxConv.itemId === 'number') && /^\d{6,12}$/.test(String(ctxConv.itemId)) && (ctxConv.conversationId == null || String(ctxConv.conversationId) === conv) ? String(ctxConv.itemId) : '';
      post({ kind: 'lbcfil', conv, messages, lus: arr.length, forme, moi, page: cheminPage(), annonce, offres, formeOffre, partenaire: partenaireFilLbc(arr, moi, ctxConv, conv) });
    } catch (_) {}
  }
  // ── APPRENDRE COMMENT LA PAGE ENVOIE UN MESSAGE ──
  const PAS_ENVOI_LBC = /counter|credentials|read|seen|typing|archive|delete|mark|block|report|signal|notification/i;
  const ENTETES_INTERDITS_LBC = /^(cookie|content-length|host|connection|origin|referer|user-agent|accept-encoding|content-type)$/i;
  const nomsEntetesLbc = (h) => {
    const out = {};
    try {
      if (!h) return out;
      if (typeof h.forEach === 'function' && !Array.isArray(h)) h.forEach((v, k) => { out[String(k).toLowerCase()] = String(v); });
      else if (Array.isArray(h)) for (const [k, v] of h) out[String(k).toLowerCase()] = String(v);
      else if (typeof h === 'object') for (const k of Object.keys(h)) out[String(k).toLowerCase()] = String(h[k]);
    } catch (_) {}
    return out;
  };
  const cleSureLbc = (k) => (/^[A-Za-z_][\w-]{0,40}$/.test(String(k)) ? String(k) : '{k}');
  function recetteEnvoiLbc(url, methode, corps, entetes) {
    let u; try { u = new URL(url, location.origin); } catch (_) { return null; }
    if (!DE_LEBONCOIN(url) || !/^(POST|PUT)$/i.test(String(methode || ''))) return null;
    if (!/\/messaging\//i.test(u.pathname) || PAS_ENVOI_LBC.test(u.pathname)) return null;
    const base = { methode: String(methode).toUpperCase(), hote: u.hostname, chemin: sansUuid(u.pathname).replace(/\/\d{3,}/g, '/{id}').slice(0, 160) };
    const non = (raison) => ({ ...base, rejouable: false, raison });
    const moi = moiLbc();
    if (!moi) return non('compte-pas-su');
    if (typeof corps !== 'string') return non('corps-illisible');
    let obj; try { obj = JSON.parse(corps); } catch (_) { return non('corps-pas-json'); }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return non('corps-pas-objet');
    const feuilles = []; let tableau = false;
    const marche = (v, ch) => {
      if (ch.length > 4 || Array.isArray(v)) { tableau = true; return; }
      if (v && typeof v === 'object') { for (const k of Object.keys(v).slice(0, 30)) marche(v[k], ch.concat(k)); return; }
      feuilles.push([ch, v]);
    };
    marche(obj, []);
    if (tableau) return non('corps-tableau');
    const textes = feuilles.filter(([ch, v]) => CLE_TEXTE_LBC.test(ch[ch.length - 1]) && typeof v === 'string');
    if (textes.length !== 1) return non('texte-introuvable');
    // Le chemin : ton compte ⇒ `{moi}`, une conversation VUE dans l'onglet ⇒ `{conv}` ;
    // tout autre identifiant ⇒ pas rejouable (il faudrait le deviner).
    const segs = u.pathname.split('/');
    let conv = '';
    const modeleSegs = [];
    for (const sg of segs) {
      if (sg && sg === moi) { modeleSegs.push('{moi}'); continue; }
      if (sg && convsVuesLbc.has(sg)) { if (conv && conv !== sg) return non('chemin-ambigu'); conv = sg; modeleSegs.push('{conv}'); continue; }
      if (ID_CONV_LBC.test(sg) && /\d/.test(sg) && sg.length >= 3 && !/^v\d+$/i.test(sg)) return non('chemin-ambigu');
      modeleSegs.push(sg);
    }
    const fixes = [];
    for (const [ch, v] of feuilles) {
      if (ch === textes[0][0]) continue;
      const cs = ch.map((k) => cleSureLbc(k));
      if ((typeof v === 'string' || typeof v === 'number') && String(v).replace(/^lbc-account:/, '') === moi && String(v) === moi) { fixes.push([cs, '{moi}', typeof v]); continue; }
      if (!conv && (typeof v === 'string' || typeof v === 'number') && convsVuesLbc.has(String(v))) conv = String(v);
      if (conv && (typeof v === 'string' || typeof v === 'number') && String(v) === conv) { fixes.push([cs, '{conv}', typeof v]); continue; }
      if (typeof v === 'boolean' || v === null) { fixes.push([cs, v, typeof v]); continue; }
      if (typeof v === 'string' && /^[A-Za-z_.:-]{1,40}$/.test(v)) { fixes.push([cs, v, 'string']); continue; }
      return non('valeur-inconnue');
    }
    if (fixes.some(([ch]) => ch.includes('{k}')) || textes[0][0].some((k) => cleSureLbc(k) === '{k}')) return non('cle-illisible');
    if (!conv) return non('conversation-non-vue');
    if (u.search && /\d{3,}|@/.test(u.search)) return non('adresse-a-parametres');
    const noms = Object.keys(nomsEntetesLbc(entetes)).filter((k) => !ENTETES_INTERDITS_LBC.test(k)).slice(0, 20);
    return { ...base, rejouable: true, raison: '', modele: modeleSegs.join('/'), recherche: u.search || '', cleTexte: textes[0][0].map(String), fixes, entetes: noms };
  }
  function noteEnvoiMsgLbc(url, methode, statut, corps, entetes) {
    if (!RECETTES_REQUETE_LBC) return;   // 5.416 : plus aucune recette apprise pour être rejouée
    try {
      if (!(statut >= 200 && statut < 300)) return;
      const r = recetteEnvoiLbc(url, methode, corps, entetes);
      if (r) versRelais({ kind: 'lbcenvoiappris', recette: r });   // 5.362 : canal privé seulement
    } catch (_) {}
  }
  // ── 5.363 (11 nov., lot lbc-plus) : BAISSER UN PRIX, APPRIS SUR SON GESTE ─────
  // Julien veut « baisser le prix en série sur Leboncoin ». La requête de
  // Leboncoin qui change un prix n'a JAMAIS été vue (403 d'ici) : rien ne part à
  // l'aveugle. Comme l'envoi d'un message (5.318), la forme s'APPREND quand IL
  // change un prix lui-même sur leboncoin.fr (une écriture 2xx faite PAR LA
  // PAGE) : méthode, hôte, chemin avec l'annonce en `{ad}`, la clé du prix et son
  // unité (lue dans le NOM de la clé : « cent » ⇒ centimes, sinon euros), les
  // mots fixes, les NOMS des en-têtes — jamais une valeur d'en-tête, jamais le
  // prix qu'il a tapé. Une écriture qui porte AUTRE CHOSE que l'annonce et son
  // prix (titre, description, photos…) n'est PAS rejouable : la refaire
  // demanderait de renvoyer toute l'annonce (« corps-complet »).
  // Les adresses d'argent (paiement, options, boost), de messagerie, de pause ou
  // de suppression ne sont jamais apprises.
  const PAS_PRIX_LBC = /messaging|\/manual\/|negotiat|offer|deal|pay|order|checkout|wallet|shipping|transaction|boost|bump|urgent|gallery|toplist|package|product|option|favorit|saved|search|finder|stats|realtime|credential|auth|login|report/i;
  const CLE_PRIX_LBC = /^(price|prices|price_cents|prix|amount)$/i;
  const CLE_ID_LBC = /^(list_?ids?|ad_?ids?|ids?|classified_?ids?)$/i;
  const ID_AD_LBC = /^\d{6,12}$/;
  function recettePrixLbc(url, methode, corps, entetes) {
    let u; try { u = new URL(url, location.origin); } catch (_) { return null; }
    if (!DE_LEBONCOIN(url) || !/^(POST|PUT|PATCH)$/i.test(String(methode || ''))) return null;
    if (PAS_PRIX_LBC.test(u.pathname)) return null;
    if (typeof corps !== 'string' || !/price|prix|amount/i.test(corps)) return null;
    const base = { methode: String(methode).toUpperCase(), hote: u.hostname, chemin: sansUuid(u.pathname).replace(/\/\d{3,}/g, '/{id}').slice(0, 160), page: cheminPage() };
    const non = (raison) => ({ ...base, rejouable: false, raison });
    const moi = moiLbc();
    if (!moi) return non('compte-pas-su');
    let obj; try { obj = JSON.parse(corps); } catch (_) { return non('corps-pas-json'); }
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return non('corps-pas-objet');
    const prix = [], ids = [], fixes = [];
    let trop = false, autre = '';
    const marche = (v, ch) => {
      if (trop || autre) return;
      if (ch.length > 4) { autre = 'corps-profond'; return; }
      const k = ch.length ? String(ch[ch.length - 1]) : '';
      if (Array.isArray(v)) {
        if (v.length === 1 && typeof v[0] === 'number' && CLE_PRIX_LBC.test(k)) { prix.push([ch, v[0], 'tableau']); return; }
        if (v.length === 1 && (typeof v[0] === 'number' || typeof v[0] === 'string') && CLE_ID_LBC.test(k) && ID_AD_LBC.test(String(v[0]))) { ids.push([ch, String(v[0]), typeof v[0] === 'number' ? 'tableau-nombre' : 'tableau-texte']); return; }
        autre = 'corps-tableau'; return;
      }
      if (v && typeof v === 'object') { const ks = Object.keys(v); if (ks.length > 12) { trop = true; return; } for (const c of ks) marche(v[c], ch.concat(c)); return; }
      if (CLE_PRIX_LBC.test(k) && typeof v === 'number') { prix.push([ch, v, 'nombre']); return; }
      if (CLE_ID_LBC.test(k) && (typeof v === 'number' || typeof v === 'string') && ID_AD_LBC.test(String(v))) { ids.push([ch, String(v), typeof v === 'number' ? 'nombre' : 'texte']); return; }
      if (typeof v === 'boolean' || v === null) { fixes.push([ch, v, typeof v]); return; }
      if (typeof v === 'string' && /^[A-Za-z_.:-]{1,40}$/.test(v)) { fixes.push([ch, v, 'string']); return; }
      autre = 'corps-complet';
    };
    marche(obj, []);
    if (trop || fixes.length > 8) return non('corps-complet');
    if (autre) return non(autre);
    if (prix.length !== 1) return non(prix.length ? 'plusieurs-prix' : 'prix-introuvable');
    const cleOk = (c) => /^[A-Za-z_][\w-]{0,40}$/.test(String(c));
    if (![...prix, ...ids, ...fixes].every(([ch]) => ch.every(cleOk))) return non('cle-illisible');
    // L'annonce : UN identifiant, dans le chemin et/ou le corps (toujours le même).
    const segs = u.pathname.split('/');
    const dansChemin = segs.filter((s) => ID_AD_LBC.test(s));
    const toutes = new Set([...dansChemin, ...ids.map((x) => x[1])]);
    if (toutes.size !== 1) return non(toutes.size ? 'plusieurs-annonces' : 'annonce-introuvable');
    const ad = [...toutes][0];
    const modele = segs.map((s) => (s === ad ? '{ad}' : s)).join('/');
    if (/\/\d{3,}(\/|$)/.test(modele)) return non('chemin-ambigu');
    if (u.search && /\d{3,}|@/.test(u.search)) return non('adresse-a-parametres');
    const [chPrix, , formePrix] = prix[0];
    const unite = /cent/i.test(chPrix[chPrix.length - 1]) ? 'cts' : 'eur';
    const noms = Object.keys(nomsEntetesLbc(entetes)).filter((k) => !ENTETES_INTERDITS_LBC.test(k)).slice(0, 20);
    return { ...base, rejouable: true, raison: '', modele, recherche: u.search || '', clePrix: chPrix.map(String), formePrix, unite,
      cleIds: ids.map(([ch, , f]) => [ch.map(String), f]), fixes: fixes.map(([ch, v, t]) => [ch.map(String), v, t]), entetes: noms };
  }
  function noteEnvoiPrixLbc(url, methode, statut, corps, entetes) {
    if (!RECETTES_REQUETE_LBC) return;   // 5.416 : plus aucune recette apprise pour être rejouée
    try {
      if (!(statut >= 200 && statut < 300)) return;
      const r = recettePrixLbc(url, methode, corps, entetes);
      if (r) versRelais({ kind: 'lbcprixappris', recette: r });   // 5.372 : canal privé
    } catch (_) {}
  }
  // Le prix que la RÉPONSE de Leboncoin montre pour CETTE annonce (euros), ou null.
  function prixDansReponseLbc(j, ad) {
    let vu = null;
    const lire = (o, prof) => {
      if (vu != null || !o || typeof o !== 'object' || prof > 5) return;
      if (Array.isArray(o)) { for (const x of o.slice(0, 50)) lire(x, prof + 1); return; }
      const idO = o.list_id != null ? o.list_id : o.ad_id != null ? o.ad_id : o.id;
      const sienne = idO == null || String(idO) === ad;
      if (sienne) for (const k of Object.keys(o)) {
        if (!CLE_PRIX_LBC.test(k)) continue;
        const v = Array.isArray(o[k]) && o[k].length === 1 ? o[k][0] : o[k];
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) { vu = /cent/i.test(k) ? v / 100 : v; return; }
      }
      for (const k of Object.keys(o).slice(0, 40)) if (o[k] && typeof o[k] === 'object') lire(o[k], prof + 1);
    };
    lire(j, 0);
    return vu;
  }
  // Certaines pages contiennent déjà les données : aucun fetch n'aura lieu.
  // La source est le document privé exact, jamais un objet public du DOM.
  const cheminInitial=location.pathname;
  const lireDocumentInitial=()=>{
    if(window.top!==window||location.pathname!==cheminInitial)return;
    const el=document.getElementById('__NEXT_DATA__');if(!el?.textContent||el.textContent.length>8000000)return;
    let j;try{j=JSON.parse(el.textContent);}catch(_){return;}
    const p=j?.props?.pageProps||j?.pageProps;if(!p||typeof p!=='object')return;
    const url=location.origin+cheminInitial;
    if(/^\/compte\/(?:part|pro)\/mes-annonces\/?$/.test(cheminInitial)){
      const ads=Array.isArray(p.ads)?p.ads:Array.isArray(p.data?.ads)?p.data.ads:null;
      if(ads){const body=JSON.stringify({ads});noteSchema(url,body);if(body.length<=1500000)posterListeMoi(url,body);}
    }else if(/^\/compte\/(?:part|pro)\/transaction\/\d+\/?$/.test(cheminInitial)){
      const d=p.transaction||p.data;
      if(d&&typeof d.is_seller==='boolean')handle(url,JSON.stringify({pageProps:{transaction:d}}),'application/json',200);
    }else if(/^\/compte\/(?:part|pro)\/mes-transactions\/?$/.test(cheminInitial)&&Array.isArray(p.transactions)){
      handle(url,JSON.stringify(p.transactions),'application/json',200);
    }
  };
  // 5.379 : jamais une exception qui sort d'ici (inoffensif par construction).
  const lireDocumentInitialSur=()=>{try{lireDocumentInitial();}catch(_){}};
  try{if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',lireDocumentInitialSur,{once:true});else lireDocumentInitialSur();}catch(_){}

  // ⚠️ 5.379 (15 nov., Orion iPhone, page Leboncoin noire) — LES ENVELOPPES NE CHANGENT RIEN
  //    POUR LA PAGE. Le `fetch` / XHR d'origine est appelé TOUJOURS une fois, avec ses
  //    arguments et son `this`, et la page reçoit SA promesse, inchangée ; tout ce que VRM
  //    fait avant ou après est dans un try. La copie (`clone()`) n'est lue QUE si la réponse
  //    peut servir (`lisible` : Leboncoin, 2xx, JSON ou sans type, moins de 8 Mo) — avant,
  //    CHAQUE réponse était copiée et lue en entier : images, flux de la page (Next.js
  //    diffuse ses écrans en continu), tout, jusqu'au bout, dans la mémoire du téléphone.
  //    Et l'enveloppe garde le nom, la longueur et le texte (`toString`) de l'original :
  //    un script qui vérifie que `fetch` est celui du navigateur n'y voit pas de différence.
  const commeNatif = (f, orig) => {
    try {
      for (const k of ['name', 'length']) Object.defineProperty(f, k, { value: orig[k], configurable: true });
      const texte = Function.prototype.toString.call(orig);
      Object.defineProperty(f, 'toString', { value: function toString() { return texte; }, configurable: true, writable: true });
    } catch (_) {}
    return f;
  };
  const lisible = (url, statut, ct, taille) => {
    try {
      if (!(statut >= 200 && statut < 300) || NOISE.test(url) || !DE_LEBONCOIN(url)) return false;
      if (ct && !/json/i.test(ct)) return false;
      return !(Number(taille) > 8000000);
    } catch (_) { return false; }
  };
  const origFetch = window.fetch;
  if (origFetch) {
    window.fetch = commeNatif(function (input, init) {
      let url = '', meth = 'GET', corpsReq = null, corpsRetrait = null;
      try {
        url = (typeof input === 'string') ? input : (input instanceof URL ? input.href : (input && input.url) || '');
        meth = (init && init.method) || (typeof input === 'object' && input && input.method) || 'GET';
      } catch (_) {}
      try { if (MODIFIE.test(meth)) noteEnvoi(url, init && init.body, meth); } catch (_) {}
      // La liste d'un vendeur : son corps de requête dit si elle peut DÉCIDER (22 oct.).
      try { if (init && typeof init.body === 'string' && LISTE_VENDEUR(url)) corpsReq = init.body; } catch (_) {}
      try { noterEntetes(url, init && init.headers); } catch (_) {}
      try { if (init && typeof init.body === 'string' && RETRAIT_PAGE.test(url)) corpsRetrait = init.body; } catch (_) {}
      // En-têtes d'une requête du SITE vers ses transactions : on les réutilise
      // tels quels pour lire le détail (restent dans la page, jamais envoyés ailleurs).
      try {
        if (/api\.leboncoin\.fr\/api\/consumergoods\//i.test(url) && init && init.headers && !/vrm/i.test(String(init.headers['x-vrm'] || ''))) {
          const h = init.headers instanceof Headers ? Object.fromEntries(init.headers.entries()) : Object.assign({}, init.headers);
          if (Object.keys(h).length) entetesLbc = h;
        }
      } catch (_) {}
      const p = origFetch.apply(this, arguments);
      try {
        p.then((res) => {
          try {
            if (/vinted|supabase/i.test(url)) return; // ne touche pas aux autres domaines
            const ct = res.headers && res.headers.get && res.headers.get('content-type');
            noteSeen(url, meth, res.status, ct);
            if (corpsRetrait) noterRetraitPage(url, meth, corpsRetrait, res.status);
            if (MODIFIE.test(meth)) gesteVuLbc(url, meth, init && typeof init.body === 'string' ? init.body : null, res.status, (k) => String((res.headers && res.headers.get && res.headers.get(k)) || ''));   // 5.416 : la PREUVE d'un geste fait par l'interface
            if (MODIFIE.test(meth) && /\/messaging\//i.test(url)) noteEnvoiMsgLbc(url, meth, res.status, init && typeof init.body === 'string' ? init.body : null, init && init.headers);
            else if (MODIFIE.test(meth)) noteEnvoiPrixLbc(url, meth, res.status, init && typeof init.body === 'string' ? init.body : null, init && init.headers);
            if (lisible(url, res.status, ct, res.headers && res.headers.get && res.headers.get('content-length'))) res.clone().text().then((t) => handle(url, t, ct, res.status, corpsReq)).catch(() => {});
          } catch (_) {}
        }, () => {});
      } catch (_) {}
      return p;
    }, origFetch);
  }

  const OX = window.XMLHttpRequest;
  if (OX) {
    const origOpen = OX.prototype.open, origSend = OX.prototype.send, origSetH = OX.prototype.setRequestHeader;
    OX.prototype.open = commeNatif(function (method, url) { try { this.__lbcUrl = url; this.__lbcMeth = method; this.__lbcH = null; } catch (_) {} return origOpen.apply(this, arguments); }, origOpen);
    if (origSetH) OX.prototype.setRequestHeader = commeNatif(function (k, v) { try { (this.__lbcH = this.__lbcH || {})[String(k)] = String(v); } catch (_) {} return origSetH.apply(this, arguments); }, origSetH);
    OX.prototype.send = commeNatif(function (corps) {
      try { if (MODIFIE.test(this.__lbcMeth || '')) noteEnvoi(this.__lbcUrl || '', corps, this.__lbcMeth); } catch (_) {}
      try { this.__lbcCorpsMsg = (typeof corps === 'string' && /\/messaging\//i.test(this.__lbcUrl || '')) ? corps : null; } catch (_) {}
      try { this.__lbcCorpsPrix = (typeof corps === 'string' && corps.length < 4000 && MODIFIE.test(this.__lbcMeth || '')) ? corps : null; } catch (_) {}
      try { this.__lbcCorpsGeste = (typeof corps === 'string' && corps.length < 200000 && MODIFIE.test(this.__lbcMeth || '')) ? corps : null; } catch (_) {}
      try { this.__lbcCorps = (typeof corps === 'string' && LISTE_VENDEUR(this.__lbcUrl || '')) ? corps : null; this.__lbcRetrait = (typeof corps === 'string' && RETRAIT_PAGE.test(this.__lbcUrl || '')) ? corps : null; noterEntetes(this.__lbcUrl || '', this.__lbcH); } catch (_) {}
      try {
        this.addEventListener('load', function () {
          try {
            const url = String(this.__lbcUrl || '');
            if (/vinted|supabase/i.test(url)) return;
            const ct = this.getResponseHeader && this.getResponseHeader('content-type');
            noteSeen(url, this.__lbcMeth, this.status, ct);
            if (this.__lbcRetrait) noterRetraitPage(url, this.__lbcMeth, this.__lbcRetrait, this.status);
            if (MODIFIE.test(this.__lbcMeth || '')) { const x = this; gesteVuLbc(url, this.__lbcMeth, this.__lbcCorpsGeste, this.status, (k) => String((x.getResponseHeader && x.getResponseHeader(k)) || '')); }   // 5.416
            if (MODIFIE.test(this.__lbcMeth || '') && /\/messaging\//i.test(url)) noteEnvoiMsgLbc(url, this.__lbcMeth, this.status, this.__lbcCorpsMsg, this.__lbcH);
            else if (MODIFIE.test(this.__lbcMeth || '')) noteEnvoiPrixLbc(url, this.__lbcMeth, this.status, this.__lbcCorpsPrix, this.__lbcH);
            if (!lisible(url, this.status, ct, 0)) return;   // 5.379 : rien n'est relu (ni recopié) qui ne puisse servir
            const t = this.responseType === 'json' ? JSON.stringify(this.response) : (this.responseType === '' || this.responseType === 'text') ? this.responseText : null;
            if (t) handle(url, t, ct, this.status, this.__lbcCorps || null);
          } catch (_) {}
        });
      } catch (_) {}
      return origSend.apply(this, arguments);
    }, origSend);
  }

  // ══ 5.416.0 (21 nov.) — « ON NE FAIT PLUS LES REQUÊTES » (Julien) ═════════════════════════════════════
  // Plus AUCUNE écriture ne part d'ici : la mise en pause, la suppression, la réponse dans un fil et le
  // changement de prix (anciens ordres `pause`, `supprime`, `repondre`, `prix`, retirés) se font par
  // l'INTERFACE de la page — lbc-ecrire.js clique et tape dans l'onglet, et c'est la PAGE qui envoie.
  // Ce capteur ne fait plus que REGARDER ce que la page envoie (`gesteVuLbc`) et le dire, par le canal
  // privé, à lbc-ecrire.js (via lbc-relay.js) : c'est la PREUVE qu'un geste a abouti (ou non), et c'est
  // aussi ce qui apprend l'interface à son premier geste fait à la main. Rien n'en sort vers le fond ni
  // vers la base (le texte d'un message reste dans le navigateur, le temps de la vérification).
  // Un seul ordre reste : `etat`, une LECTURE (le compte privé de CE document, la dernière conversation
  // chargée par la page).
  const ID_AD_GESTE = /^\d{6,12}$/;
  const defiDeLbc = (statut, hd) => {
    try {
      return (statut >= 400 && (/protected|blocked/i.test(hd('x-datadome')) || /^\d+$/.test(String(hd('x-dd-b')).trim()))) || /^challenge$/i.test(String(hd('cf-mitigated')).trim());
    } catch (_) { return false; }
  };
  // Le prix et l'annonce qu'une écriture de la page porte : UNE annonce (chemin et corps d'accord) et UN prix
  // (en euros ; une clé « …cent… » est en centimes). Sinon null — rien n'est dit (pas de preuve).
  function prixDansCorpsLbc(u, corps) {
    if (typeof corps !== 'string' || corps.length > 200000 || !/price|prix|amount/i.test(corps)) return null;
    let obj; try { obj = JSON.parse(corps); } catch (_) { return null; }
    if (!obj || typeof obj !== 'object') return null;
    const prix = new Set(), ids = new Set();
    for (const sg of u.pathname.split('/')) if (ID_AD_GESTE.test(sg)) ids.add(sg);
    const marche = (v, k, prof) => {
      if (prof > 6) return;
      if (Array.isArray(v)) {
        if (v.length === 1 && typeof v[0] === 'number' && CLE_PRIX_LBC.test(k)) { prix.add(/cent/i.test(k) ? v[0] / 100 : v[0]); return; }
        if (CLE_ID_LBC.test(k)) { for (const x of v.slice(0, 50)) if ((typeof x === 'number' || typeof x === 'string') && ID_AD_GESTE.test(String(x))) ids.add(String(x)); return; }
        for (const x of v.slice(0, 50)) marche(x, '', prof + 1);
        return;
      }
      if (v && typeof v === 'object') { for (const c of Object.keys(v).slice(0, 80)) marche(v[c], c, prof + 1); return; }
      if (CLE_PRIX_LBC.test(k) && typeof v === 'number' && Number.isFinite(v)) prix.add(/cent/i.test(k) ? v / 100 : v);
      else if (CLE_ID_LBC.test(k) && (typeof v === 'number' || typeof v === 'string') && ID_AD_GESTE.test(String(v))) ids.add(String(v));
    };
    marche(obj, '', 0);
    const cents = new Set([...prix].map((x) => Math.round(x * 100)));
    if (ids.size !== 1 || cents.size !== 1) return null;
    const euros = [...cents][0] / 100;
    return euros > 0 ? { ad: [...ids][0], euros } : null;
  }
  // Ce que la page vient d'ENVOYER (méthode ≠ GET, sur leboncoin.fr), réduit à ce qui prouve un geste :
  //  · pause / suppression : `…/manual/(pause|delete)/ads` et les identifiants du corps ;
  //  · message : la conversation (vue dans CET onglet) et LE texte (la seule clé texte du corps) ;
  //  · prix : l'annonce et le prix (une seule de chaque).
  // Quel que soit le statut (un refus 403/429 se dit aussi), avec le compte privé de CE document.
  function gesteVuLbc(url, methode, corps, statut, hd) {
    try {
      if (!MODIFIE.test(String(methode || '')) || !DE_LEBONCOIN(url)) return;
      let u; try { u = new URL(url, location.origin); } catch (_) { return; }
      const st = Number(statut) || 0, moi = moiLbc(), defi = defiDeLbc(st, hd || (() => ''));
      const m = RETRAIT_PAGE.exec(u.href);
      if (m) {
        const verbe = m[1].toLowerCase();
        const quoi = verbe === 'delete' ? 'supprime' : verbe === 'pause' ? 'pause' : 'reprise';
        if ((quoi === 'supprime' && !/^DELETE$/i.test(methode)) || (quoi === 'pause' && !/^PUT$/i.test(methode)) || (quoi === 'reprise' && !/^(PUT|POST)$/i.test(methode))) return;
        let j; try { j = JSON.parse(corps); } catch (_) { return; }
        const ids = (j && Array.isArray(j.list_ids) ? j.list_ids : []).map(String).filter((x) => ID_AD_GESTE.test(x));
        if (!ids.length || ids.length > 50) return;
        versRelais({ kind: 'lbcgestevu', quoi, ids, statut: st, moi, defi });
        return;
      }
      // 5.466 (`lbcaccepteroffre`) — une RÉPONSE À UNE OFFRE envoyée par la page (accepter / refuser). ⚠️ JAMAIS MESURÉE : rien
      // n'est écrit en dur. Une écriture l'est quand elle nomme une offre (chemin, clé ou valeur courte : offer / offre /
      // proposal…) ET UN seul sens (accept · declin/refus/reject), et qu'elle porte l'identité d'une conversation ou d'une offre
      // VUE dans cet onglet. Le texte d'un message (clés texte) n'est jamais lu pour ça : « j'accepte » écrit n'est pas un geste.
      const og = offreGesteLbc(u, corps);
      if (og) { versRelais(Object.assign({ kind: 'lbcgestevu', quoi: 'offre', verbe: og.verbe, conv: og.conv, offre: og.offre, statut: st, moi, defi }, og.c != null ? { c: og.c } : {})); return; }
      if (/\/messaging\//i.test(u.pathname)) {
        if (PAS_ENVOI_LBC.test(u.pathname)) return;
        let obj; try { obj = JSON.parse(corps); } catch (_) { return; }
        if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return;
        const textes = [], valeurs = [];
        const marche = (v, k, prof) => {
          if (prof > 4 || Array.isArray(v)) return;
          if (v && typeof v === 'object') { for (const c of Object.keys(v).slice(0, 30)) marche(v[c], c, prof + 1); return; }
          if (typeof v === 'string' && CLE_TEXTE_LBC.test(k)) textes.push(v);
          else if (typeof v === 'string' || typeof v === 'number') valeurs.push(String(v));
        };
        marche(obj, '', 0);
        if (textes.length !== 1) return;
        const convs = new Set([...u.pathname.split('/'), ...valeurs].filter((x) => x && convsVuesLbc.has(x)));
        if (convs.size !== 1) return;
        versRelais({ kind: 'lbcgestevu', quoi: 'message', conv: [...convs][0], texte: textes[0].slice(0, 2100), statut: st, moi, defi });
        return;
      }
      if (PAS_PRIX_LBC.test(u.pathname)) return;
      const p = prixDansCorpsLbc(u, corps);
      if (p) versRelais({ kind: 'lbcgestevu', quoi: 'prix', ad: p.ad, euros: p.euros, statut: st, moi, defi });
    } catch (_) {}
  }
  const MOT_OFFRE_GESTE_LBC = /offer|offre|proposal|proposition|bargain|negotiat/i;
  // Le montant d'une écriture (5.472) : UN seul montant dont la clé dit l'unité, cherché jusqu'à 3 niveaux ; deux différents ⇒ rien.
  function montantGesteLbc(obj) {
    const vus = new Set();
    const marche = (o, prof) => {
      if (!o || typeof o !== 'object' || prof > 3) return;
      if (Array.isArray(o)) { for (const x of o.slice(0, 10)) marche(x, prof + 1); return; }
      const m = montantOffreLbc(o); if (m != null) vus.add(m);
      for (const k of Object.keys(o).slice(0, 40)) if (!SANS_PERSONNE_LBC.test(k) && o[k] && typeof o[k] === 'object') marche(o[k], prof + 1);
    };
    marche(obj, 0);
    return vus.size === 1 ? [...vus][0] : null;
  }
  function offreGesteLbc(u, corps) {
    const mots = [], valeurs = [];
    for (const sg of u.pathname.split('/')) if (sg) { mots.push(sg); valeurs.push(sg); }
    let obj = null;
    if (typeof corps === 'string' && corps.length < 50000 && corps.trim()) { try { obj = JSON.parse(corps); } catch (_) { obj = null; } }
    const marche = (v, k, prof) => {
      if (prof > 4) return;
      if (Array.isArray(v)) { for (const x of v.slice(0, 20)) marche(x, k, prof + 1); return; }
      if (v && typeof v === 'object') { for (const c of Object.keys(v).slice(0, 40)) { if (!CLE_TEXTE_LBC.test(c)) mots.push(c); marche(v[c], c, prof + 1); } return; }
      if (CLE_TEXTE_LBC.test(k) || SANS_PERSONNE_LBC.test(k)) return;
      if (typeof v === 'string' && /^[\w .:-]{1,40}$/.test(v)) { mots.push(v); valeurs.push(v); }
      else if (typeof v === 'number') valeurs.push(String(v));
    };
    if (obj && typeof obj === 'object') marche(obj, '', 0);
    if (!mots.some((m) => MOT_OFFRE_GESTE_LBC.test(m))) return null;
    const acc = mots.some((m) => /accept/i.test(m)), ref = mots.some((m) => /declin|refus|reject/i.test(m));
    // 5.472 (`lbccontreoffre`) — UNE CONTRE-OFFRE envoyée par la page : ni accepter ni refuser, et un MONTANT lu (clé qui dit
    //    son unité : `…cents…`, `…euros…`). ⚠️ Jamais mesurée : rien en dur ; sans montant lisible ce n'est pas un geste.
    const ctr = !acc && !ref ? montantGesteLbc(obj) : null;
    if (acc === ref && ctr == null) return null;
    const offresIci = [...new Set(valeurs.filter((x) => offresVuesLbc.has(x)))];
    if (offresIci.length > 1) return null;
    const convs = new Set(valeurs.filter((x) => convsVuesLbc.has(x)));
    if (offresIci.length === 1) convs.add(offresVuesLbc.get(offresIci[0]));
    if (convs.size !== 1) return null;
    if (ctr != null) return { verbe: 'contrer', conv: [...convs][0], offre: offresIci[0] || '', c: ctr };
    return { verbe: acc ? 'accepter' : 'refuser', conv: [...convs][0], offre: offresIci[0] || '' };
  }
  // ── `etat` : une LECTURE pour lbc-ecrire.js (compte privé de CE document, dernière conversation chargée).
  try { surOrdre((d) => {
    if (!d || d.__tag !== 'CANCALE_LBC_ORDRE' || d.kind !== 'etat') return;
    const jeton = String(d.jeton || '');
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    versRelais({ kind: 'lbcetat', jeton, moi: window.top === window ? moiLbc() : '', conv: derniereConvLbc.conv, convAt: derniereConvLbc.at, offres: derniereConvLbc.offres || [] });   // 5.466 : + les offres du fil chargé
  }); } catch (_) {}
  // ══ 5.537 (4 déc., parité Leboncoin) — LA NOTE D'UNE PERSONNE, LA SANTÉ DE TON COMPTE, LA VENTE D'UNE CONVERSATION ══
  // Formes MESURÉES (lbc_recon.schemas, 8 et 23 nov.) :
  //   · `GET api/user-card/v2/{uuid}/infos` → `feedback.overall_score` (nombre 0–1, 0.98 mesuré) et
  //     `feedback.received_count` (entier, 43 mesuré) — la carte de la personne ;
  //   · `GET api/trust-feedback/public/users/sdrn:leboncoin:user:{uuid}/reputation` → `reputation.feedback.overallScore`,
  //     `reputation.feedback.receivedCount` ;
  //   · `GET api/trust-feedback/public/users/sdrn:leboncoin:user:{uuid}/feedback` → `result[].feedback.score` (nombre,
  //     ÉCHELLE JAMAIS MESURÉE) : APPRENTI — les valeurs vues partent (des nombres), rien n'est jugé « négatif » ici ;
  //   · `GET api/messaging-items-api/v3/conversations` → `conversations[].conversation_id`, `.last_message_sent_at`,
  //     `.last_message_preview`, `.unseen_counter`, `.item.id`, `.item.subject`, `.partners[].id` ;
  //   · `GET api/messaging-items-api/v3/conversations/{uuid}` → `item.id`, `ongoing_integrations[].attributes[].value`,
  //     `.actions[].href` : les NUMÉROS qui y sont écrits (6 à 15 chiffres) partent comme candidats ; le fond ne relie une
  //     vente que si SON numéro de transaction y est écrit tel quel (identité, §5) — jamais par l'article seul.
  // Jamais un nom, une photo, un texte d'avis. Une forme qui ne porte pas le champ ⇒ ses clés partent (apprenti), rien d'autre.
  const RE_UUID_LBC = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const nbLbc = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const formeLbc = (o, pre, out, prof) => {
    out = out || []; if (!o || typeof o !== 'object' || (prof || 0) > 3 || out.length > 60) return out;
    for (const k of Object.keys(o).slice(0, 30)) {
      if (/name|picture|avatar|text|preview|description|email|phone|location|subject/i.test(k)) continue;
      const v = o[k], t = v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
      out.push((pre ? pre + '.' : '') + k + ':' + t);
      if (t === 'object') formeLbc(v, (pre ? pre + '.' : '') + k, out, (prof || 0) + 1);
    }
    return out.slice(0, 60);
  };
  function carteProfilLbc(obj) {
    const f = obj && typeof obj === 'object' && obj.feedback && typeof obj.feedback === 'object' ? obj.feedback : null;
    const overall = f ? nbLbc(f.overall_score) : null, n = f ? nbLbc(f.received_count) : null;
    return { overall, n, forme: overall == null || n == null ? formeLbc(obj) : [] };
  }
  function convsLbc(obj) {
    const l = obj && Array.isArray(obj.conversations) ? obj.conversations : null;
    if (!l) return null;
    const out = [];
    for (const c of l.slice(0, 60)) {
      if (!c || typeof c !== 'object') continue;
      const conv = String(c.conversation_id || '');
      if (!/^[\w-]{3,64}$/.test(conv)) continue;
      const at = Date.parse(String(c.last_message_sent_at || ''));
      const un = nbLbc(c.unseen_counter);
      const it = c.item && typeof c.item === 'object' ? c.item : {};
      const pid = Array.isArray(c.partners) && c.partners.length === 1 && c.partners[0] ? String(c.partners[0].id || '') : '';
      out.push({ conv, at: Number.isFinite(at) ? at : 0, nonLu: un == null ? null : un > 0, apercu: typeof c.last_message_preview === 'string' ? c.last_message_preview.slice(0, 600) : '',
        item: /^\d{5,15}$/.test(String(it.id || '')) ? String(it.id) : '', titre: typeof it.subject === 'string' ? it.subject.replace(/\s+/g, ' ').trim().slice(0, 90) : '',
        partenaire: RE_UUID_LBC.test(pid) ? pid.toLowerCase() : '' });
    }
    return out;
  }
  function numerosConvLbc(obj) {
    const vus = new Set();
    const prendre = (v) => { const s = String(v == null ? '' : v); const re = /(?:^|[^\d])(\d{6,15})(?![\d])/g; let m; while ((m = re.exec(s)) && vus.size < 40) vus.add(m[1]); };
    const parcourir = (ints) => { for (const g of (Array.isArray(ints) ? ints : []).slice(0, 20)) { if (!g || typeof g !== 'object') continue; for (const a of (Array.isArray(g.attributes) ? g.attributes : []).slice(0, 30)) if (a && (typeof a.value === 'string' || typeof a.value === 'number')) prendre(a.value); for (const a of (Array.isArray(g.actions) ? g.actions : []).slice(0, 20)) if (a && typeof a.href === 'string') prendre(a.href); } };
    parcourir(obj && obj.ongoing_integrations);
    parcourir(obj && obj.conversationContext && obj.conversationContext.integrations);
    return [...vus];
  }
  // 5.586 (9 déc.) — LA PHOTO DE PROFIL DU COMPTE DE CE DOCUMENT, et de lui seul (uuid = `moiLbc()`), lue sur ce que la page a chargé :
  // `api/profile-picture/v1/users/{uuid}/picture` → `{ default, small_url, medium_url, large_url, extra_large_url }` et la carte
  // `user-card` → `profile_picture.{is_default, default, medium_url…}` (formes MESURÉES, lbc_recon.schemas, 23 nov.). Photo par défaut,
  // adresse vide ou hors leboncoin.fr ⇒ rien ne part. Jamais la photo d'une autre personne.
  function avatarLbcDe(p) {
    if (!p || typeof p !== 'object' || Array.isArray(p) || p.default === true || p.is_default === true) return '';
    for (const k of ['medium_url', 'large_url', 'small_url', 'extra_large_url']) {
      const v = typeof p[k] === 'string' ? p[k] : '';
      if (/^https:\/\/(?:[a-z0-9-]+\.)*leboncoin\.fr\/[^\s"'<>\\]{1,400}$/i.test(v)) return v;
    }
    return '';
  }
  function posterAvatarLbc(uuid, p, moi) {
    if (!moi || String(uuid || '').toLowerCase() !== String(moi).toLowerCase()) return;
    const url = avatarLbcDe(p);
    if (url) post({ kind: 'lbcavatar', uuid: String(uuid).toLowerCase(), url, moi: String(moi).toLowerCase() });
  }
  function noteParite526(url, text) {
    let u; try { u = new URL(url, location.origin); } catch (_) { return; }
    if (u.origin !== 'https://api.leboncoin.fr') return;
    const moi = moiLbc();
    let m = /^\/api\/profile-picture\/v1\/users\/([0-9a-f-]{36})\/picture$/i.exec(u.pathname);
    if (m && RE_UUID_LBC.test(m[1])) { if (moi && m[1].toLowerCase() === moi.toLowerCase()) { let o; try { o = JSON.parse(text); } catch (_) { return; } posterAvatarLbc(m[1], o, moi); } return; }
    m = /^\/api\/user-card\/v2\/([0-9a-f-]{36})\/infos$/i.exec(u.pathname);
    if (m && RE_UUID_LBC.test(m[1])) { let o; try { o = JSON.parse(text); } catch (_) { return; } const c = carteProfilLbc(o); post({ kind: 'lbcprofil', uuid: m[1].toLowerCase(), overall: c.overall, n: c.n, forme: c.forme, moi }); posterAvatarLbc(m[1], o && o.profile_picture, moi); return; }
    m = /^\/api\/trust-feedback\/public\/users\/sdrn:leboncoin:user:([0-9a-f-]{36})\/(reputation|feedback)$/i.exec(u.pathname);
    if (m && RE_UUID_LBC.test(m[1]) && moi && m[1].toLowerCase() === moi.toLowerCase()) {
      let o; try { o = JSON.parse(text); } catch (_) { return; }
      if (m[2] === 'reputation') { const f = o && o.reputation && o.reputation.feedback; post({ kind: 'lbcprofil', uuid: m[1].toLowerCase(), overall: f ? nbLbc(f.overallScore) : null, n: f ? nbLbc(f.receivedCount) : null, forme: f ? [] : formeLbc(o), moi }); return; }
      const res = o && Array.isArray(o.result) ? o.result : null;
      const scores = res ? res.slice(0, 60).map((r) => r && r.feedback ? nbLbc(r.feedback.score) : null).filter((x) => x != null) : [];
      const total = o && o.pagination ? nbLbc(o.pagination.totalCount) : null;
      post({ kind: 'lbcavis', uuid: m[1].toLowerCase(), scores, total, moi });
      return;
    }
    // 5.643 (13 déc., Julien : « tout capter bien sur Le Bon Coin ») : LA LISTE de ses conversations, telle que SA page l'a
    // chargée (aucune requête de VRM) — au nom du compte de CE document seulement ; le fond la range (`lbc_boite`).
    if (/^\/api\/messaging-items-api\/v3\/conversations\/?$/i.test(u.pathname)) { if (!moi) return; let o; try { o = JSON.parse(text); } catch (_) { return; } const convs = convsLbc(o); if (convs && convs.length) post({ kind: 'lbcboite', convs, moi }); return; }
    m = /^\/api\/messaging-items-api\/v3\/conversations\/([\w-]{3,64})$/i.exec(u.pathname);
    if (m) { let o; try { o = JSON.parse(text); } catch (_) { return; } const it = o && o.item && typeof o.item === 'object' ? o.item : {}; post({ kind: 'lbcconvtx', conv: m[1], item: /^\d{5,15}$/.test(String(it.id || '')) ? String(it.id) : '', tx: numerosConvLbc(o), moi }); return; }
  }
  // L'ORDRE `lecture` (du fond seulement, canal privé) : UNE lecture que la page fait comme le site, au nom du compte de CE
  // document. Deux adresses ÉCRITES ICI (jamais une adresse reçue) : la carte d'une personne, ta liste de conversations.
  // 5.640 (`lbcrepubseul`) : l'annonce que la page d'annonce porte (`__NEXT_DATA__` → pageProps.ad), CELLE de cet identifiant,
  // réduite aux champs d'une copie (titre, texte, prix, photos, catégorie, critères, propriétaire, lieu). Pas trouvée ⇒ la
  // forme (des noms de clés, jamais un contenu), et le fond ne supprime rien.
  function annonceDePageLbc(html, id) {
    const m = /<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(String(html || ''));
    if (!m) return { erreur: 'forme', forme: ['sans-next-data'] };
    let j = null; try { j = JSON.parse(m[1]); } catch (_) { return { erreur: 'format' }; }
    const pp = (j && j.props && j.props.pageProps) || {};
    const a = pp.ad && typeof pp.ad === 'object' ? pp.ad : null;
    if (!a || String(a.list_id) !== id) return { erreur: 'forme', forme: Object.keys(pp).slice(0, 40) };
    const im = a.images && typeof a.images === 'object' ? a.images : {};
    const pick = {
      list_id: a.list_id, subject: a.subject, body: a.body, price: a.price, price_cents: a.price_cents, status: a.status,
      category_id: a.category_id, category_name: a.category_name,
      images: { urls_large: Array.isArray(im.urls_large) ? im.urls_large.slice(0, 20) : [], urls: Array.isArray(im.urls) ? im.urls.slice(0, 20) : [] },
      attributes: (Array.isArray(a.attributes) ? a.attributes : []).slice(0, 60).map((x) => ({ key: x && x.key, value: x && x.value, value_label: x && x.value_label })),
      owner: a.owner && typeof a.owner === 'object' ? { user_id: a.owner.user_id, store_id: a.owner.store_id, type: a.owner.type } : null,
      location: a.location && typeof a.location === 'object' ? { city: a.location.city, zipcode: a.location.zipcode } : null,
    };
    const texte = JSON.stringify(pick);
    return texte.length <= 300000 ? { annonce: texte } : { erreur: 'trop-long' };
  }
  let lectureLbcEnCours = false;
  try { surOrdre(async (d) => {
    if (!d || d.__tag !== 'CANCALE_LBC_ORDRE' || d.kind !== 'lecture') return;
    const jeton = String(d.jeton || '');
    if (!/^[a-z0-9-]{8,64}$/i.test(jeton)) return;
    const fin = (o) => versRelais(Object.assign({ kind: 'lbclectureresultat', jeton }, o));
    if (window.top !== window || !/(^|\.)leboncoin\.fr$/i.test(location.hostname)) return fin({ statut: 0, erreur: 'pas-leboncoin' });
    const moi = moiLbc();
    if (!moi || String(d.compte || '') !== moi) return fin({ statut: 0, erreur: moi ? 'autre-compte' : 'compte-pas-su' });
    let adresse = '';
    if (d.quoi === 'profil' && RE_UUID_LBC.test(String(d.uuid || ''))) adresse = `https://api.leboncoin.fr/api/user-card/v2/${String(d.uuid).toLowerCase()}/infos`;
    else if (d.quoi === 'conversations') adresse = 'https://api.leboncoin.fr/api/messaging-items-api/v3/conversations';
    // (21 déc., <lbc-tx-fond-regle> du fond) SON portefeuille, à l'adresse que SA page « Mon portefeuille » a demandée (forme
    // relevée le 23 nov. : { available, incoming }, deux nombres) — au nom du compte de CE document seulement.
    else if (d.quoi === 'portefeuille') adresse = 'https://api.leboncoin.fr/api/ewallet-account-public-api/v1/ewallet';
    // 5.640 (`lbcrepubseul`) : la PAGE d'UNE de ses annonces (son identifiant seul), pour en prendre la copie avant de la republier.
    else if (d.quoi === 'annonce' && /^\d{6,12}$/.test(String(d.uuid || ''))) adresse = 'https://www.leboncoin.fr/ad/x/' + String(d.uuid);
    // 5.662 (`lbcgrille`) : la GRILLE du dépôt que Leboncoin sert pour UNE catégorie (son identifiant en chiffres), à l'adresse
    // que SA page de dépôt appelle (forme mesurée le 15 déc. dans `lbc_catalogue`), au nom du compte de CE document seulement.
    // Elle dit les critères de la catégorie, lesquels sont obligatoires et leurs options : la copie ne devine rien.
    else if (d.quoi === 'grille' && /^\d{1,5}$/.test(String(d.uuid || ''))) adresse = 'https://api.leboncoin.fr/api/adsubmit/dynamic-deposit/config?user_id=' + encodeURIComponent(moi) + '&ad_type=sell&account_type=private&category=' + String(d.uuid) + '&user_has_phone=true&user_journey=deposit';
    else return fin({ statut: 0, erreur: 'invalide' });
    if (lectureLbcEnCours) return fin({ statut: 0, erreur: 'en-cours' });
    lectureLbcEnCours = true;
    try {
      let statut = 0, texte = '';
      try { const res = await origFetch.call(window, adresse, { method: 'GET', credentials: 'include', headers: d.quoi === 'annonce' ? { Accept: 'text/html' } : (entetesLbc || { Accept: 'application/json' }) }); statut = Number(res.status) || 0; if (statut >= 200 && statut < 300) texte = String(await res.text()).slice(0, 2000000); } catch (_) { return fin({ statut: 0, erreur: 'reseau' }); }
      if (!(statut >= 200 && statut < 300)) return fin({ statut });
      if (d.quoi === 'annonce') return fin(Object.assign({ statut, quoi: 'annonce', moi }, annonceDePageLbc(texte, String(d.uuid))));
      if (d.quoi === 'grille') return texte.length <= 600000 ? fin({ statut, quoi: 'grille', grille: texte, moi }) : fin({ statut, erreur: 'trop-long' });
      let o = null; try { o = JSON.parse(texte); } catch (_) { return fin({ statut, erreur: 'format' }); }
      if (d.quoi === 'profil') { const c = carteProfilLbc(o); posterAvatarLbc(String(d.uuid), o && o.profile_picture, moi); return fin({ statut, quoi: 'profil', uuid: String(d.uuid).toLowerCase(), overall: c.overall, n: c.n, forme: c.forme, moi }); }
      if (d.quoi === 'portefeuille') { const ok = o && typeof o === 'object' && !Array.isArray(o) && typeof o.available === 'number' && isFinite(o.available) && typeof o.incoming === 'number' && isFinite(o.incoming); return fin(ok ? { statut, quoi: 'portefeuille', available: o.available, incoming: o.incoming, moi } : { statut, quoi: 'portefeuille', erreur: 'forme', forme: formeLbc(o), moi }); }
      const convs = convsLbc(o);
      return fin(convs ? { statut, quoi: 'conversations', convs, moi } : { statut, quoi: 'conversations', erreur: 'forme', forme: formeLbc(o), moi });
    } finally { lectureLbcEnCours = false; }
  }); } catch (_) {}
})();
