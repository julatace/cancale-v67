// lbc.js — sur leboncoin.fr, dans TON navigateur. Plus aucun panneau (5.130).
//
// Julien, 2 octobre : « tout doit être centralisé dans VRM ; l'extension est
// simplement là pour capter ». Ce fichier fait trois choses, sans rien afficher
// d'autre que la petite carte VRM (vrm-badge.js) :
//  1. il RELAIE ce que lbc-inject.js capte (annonces, ventes, codes, étapes) ;
//  2. il enregistre la carte du formulaire de dépôt (noms de champs, jamais un
//     contenu saisi) ;
//  3. quand l'APP a demandé « Publier sur Leboncoin » pour une paire, il remplit
//     le dépôt (photos, titre, description, prix, catégorie, pointure, état) et
//     publie SANS booster — décision de Julien du 20 septembre. Le bandeau en
//     bas à gauche dit, pendant ce temps, ce qui est fait.
(function () {
  // 5.361 (revue, 110-115 — famille « minuteries et écouteurs orphelins ») :
  // une minuterie permanente de la page s'ARRÊTE quand l'extension a été mise à
  // jour ou retirée (`chrome.runtime.id` disparu) — sinon elle tournait pour
  // rien jusqu'à la fermeture de l'onglet, à côté de la nouvelle copie.
  const extVivante = () => { try { return !!(chrome.runtime && chrome.runtime.id); } catch (_) { return false; } };
  const minuterieVivante = (fn, ms) => { const id = setInterval(() => { if (!extVivante()) { clearInterval(id); return; } try { const r = fn(); if (r && typeof r.catch === 'function') r.catch(() => {}); } catch (_) {} }, ms); return id; };
  // 5.379 (15 nov., page Leboncoin noire sur Orion) : rien dans un cadre posé par un AUTRE
  // site, et rien du tout quand VRM s'est mis de côté sur cet onglet (le disjoncteur de
  // lbc-relay.js, `vrm_lbc_de_cote`, 30 min) — la page se charge comme sans VRM.
  try {
    const t = window.top;
    if (t && typeof t === 'object' && t !== window) {
      const ao = location.ancestorOrigins;
      if (ao && typeof ao.length === 'number' && ao.length) { for (let i = 0; i < ao.length; i++) if (!/^https:\/\/([a-z0-9-]+\.)*leboncoin\.fr$/i.test(String(ao[i]))) return; }
      else if (!/(^|\.)leboncoin\.fr$/i.test(String(t.location.hostname))) return;
    }
  } catch (_) { return; }
  try { const v = JSON.parse(sessionStorage.getItem('vrm_lbc_de_cote') || 'null'); const age = Date.now() - Number(v && v.t); if (v && typeof v === 'object' && age >= 0 && age < 1800000) return; } catch (_) {}
  if (window.__vrmLbcLoaded) return; window.__vrmLbcLoaded = true;
  // (intégration 11nov-g2, sécurité des comptes 5.366) « n'agir que si tu es là » — le bloc de vc.js :
  // un VRAI geste (isTrusted) dans la page du haut de leboncoin.fr est signalé au fond, au plus une
  // fois par 30 s, sans rien d'autre (la plateforme est lue par le fond dans l'ADRESSE de l'onglet).
  try {
    let vuPresence = 0;
    const presence = (e) => {
      if (!e || e.isTrusted !== true || document.visibilityState !== 'visible' || window.top !== window) return;
      const t = Date.now(); if (t - vuPresence < 30000) return; vuPresence = t;
      try { chrome.runtime.sendMessage({ from: 'vrm-presence', action: 'la' }, () => { void chrome.runtime.lastError; }); } catch (_) {}
    };
    for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(ev, presence, { capture: true, passive: true });
  } catch (_) {}
  // ⚠️⚠️ ET SI LE FORMULAIRE DE DÉPÔT VIT DANS UN CADRE (iframe) ? Le script ne
  //    tournait que dans la page du haut (`all_frames: false`) : l'enregistreur
  //    n'aurait alors **jamais rien vu**, et le dépôt fait à la main aurait été
  //    fait pour rien. Il tourne désormais dans TOUS les cadres de leboncoin.fr
  //    — mais le PANNEAU, lui, ne se dessine que dans la page du haut : sinon on
  //    en aurait un par cadre. Dans un cadre, on n'enregistre, on n'affiche rien.
  const DANS_UN_CADRE = (() => { try { return window.top !== window; } catch (_) { return true; } })();
  const send = (m) => new Promise((res) => { try { chrome.runtime.sendMessage(Object.assign({ from: 'cancale-lbc' }, m), (r) => res(r || { ok: false })); } catch (_) { res({ ok: false }); } });




  // ── CAPTURE de TES annonces Leboncoin (passif : on lit ce que la page a déjà
  //    chargé, aucune requête en plus). Leboncoin est du Next.js → les données
  //    sont dans la balise <script id="__NEXT_DATA__"> du DOM. On y cherche les
  //    objets « annonce » (un prix + un titre) et on remonte les champs utiles.
  //    Sert au dispatcher (LBC → choisir un compte Vinted) et à la synchro inverse.
  // ⚠️⚠️ CETTE CAPTURE ÉTAIT MORTE EN SILENCE — ET PERSONNE NE POUVAIT LE SAVOIR.
  // Mesuré le 12 septembre : `lbc_listings` ET `lbc_accounts` sont ABSENTES de sa
  // base, alors que `lbc_recon` (écrite par un autre chemin) existe depuis le
  // 2 août. Or le compte Leboncoin se lit sur N'IMPORTE QUELLE page dès que
  // `__NEXT_DATA__` est là : s'il n'a jamais été écrit, c'est que cet élément
  // n'existe plus (Leboncoin est passé au routeur « app » de Next, qui diffuse
  // ses données dans `self.__next_f` au lieu de `__NEXT_DATA__`).
  // Conséquence : le panneau annonçait « 📊 0 annonce sur Leboncoin », aucun
  // rapprochement automatique, et surtout **aucun « à retirer »** — donc le
  // « vendue sur Vinted → retire-la » qu'il vient de demander ne pouvait pas
  // marcher, sans que rien ne le dise. C'est « rien lu ne vaut pas rien », sur
  // cet écran-ci.
  // ⇒ On essaie les DEUX sources, et on REMONTE ce qu'on a trouvé (`lbcCapture`)
  //   pour que le panneau puisse dire « je n'ai pas encore vu tes annonces »
  //   plutôt qu'un zéro inventé. Je n'ai jamais pu voir la page (403 depuis mes
  //   outils) : c'est donc l'extension qui mesure, comme pour le formulaire eBay.
  function donneesNext() {
    // 1) L'ancien format : un <script id="__NEXT_DATA__"> avec tout le JSON.
    try {
      const el = document.getElementById('__NEXT_DATA__');
      if (el && el.textContent) return { data: JSON.parse(el.textContent), source: 'next_data' };
    } catch (_) {}
    // 2) Le routeur « app » : les données arrivent en morceaux dans
    //    `self.__next_f`, sous forme de fragments de texte. On en extrait les
    //    objets JSON qui ressemblent à des annonces, sans rien supposer du reste.
    try {
      const f = self.__next_f;
      if (Array.isArray(f) && f.length) {
        const txt = f.map((c) => (Array.isArray(c) ? c[1] : c)).filter((x) => typeof x === 'string').join('');
        if (txt) return { data: objetsDuFlux(txt), source: 'next_f' };
      }
    } catch (_) {}
    return { data: null, source: 'aucune_source' };
  }
  // Extrait les objets JSON complets d'un flux texte. On ne parse QUE ce qui est
  // du JSON valide et bien fermé : un fragment tronqué est ignoré, jamais deviné.
  function objetsDuFlux(txt) {
    const out = [];
    let i = 0;
    while (i < txt.length && out.length < 400) {
      const d = txt.indexOf('{', i);
      if (d < 0) break;
      let p = 0, fin = -1, chaine = false, ech = false;
      for (let j = d; j < txt.length && j < d + 20000; j++) {
        const c = txt[j];
        if (ech) { ech = false; continue; }
        if (c === '\\') { ech = true; continue; }
        if (c === '"') { chaine = !chaine; continue; }
        if (chaine) continue;
        if (c === '{') p++;
        else if (c === '}') { p--; if (!p) { fin = j; break; } }
      }
      if (fin < 0) { i = d + 1; continue; }
      const brut = txt.slice(d, fin + 1);
      if (/"(subject|list_id|ad_id)"/.test(brut)) {
        try { out.push(JSON.parse(brut)); } catch (_) {}
      }
      i = fin + 1;
    }
    return out;
  }
  // Le numéro porté par « VRM-B125 » / « VRM-125 » (la même règle que l'app et
  // le fond : majuscules, sans tiret, « 007 » = « 7 »).
  function refVRMTexte(txt) {
    const m = /VRM[-\s]?((?:[A-Z]{1,3})?\d{1,6})(?!\d)/i.exec(String(txt || ''));
    if (!m) return '';
    let s = m[1].toUpperCase(); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1');
    return s;
  }
  function captureLbcListings() {
    let listings = [];
    const src = donneesNext();
    try {
      if (src.data) {
        const data = src.data;
        const found = [];
        const seen = new Set();
        const looksLikeAd = (o) => o && typeof o === 'object' && (o.subject || o.title) && (o.price != null || o.price_cents != null || (o.attributes && o.price));
        const walk = (node, depth) => {
          if (!node || depth > 8 || found.length > 120) return;
          if (Array.isArray(node)) { for (const v of node) walk(v, depth + 1); return; }
          if (typeof node !== 'object') return;
          if (looksLikeAd(node)) {
            const id = String(node.list_id || node.ad_id || node.id || '');
            if (id && !seen.has(id)) {
              seen.add(id);
              const price = Array.isArray(node.price) ? node.price[0] : (node.price != null ? node.price : (node.price_cents != null ? node.price_cents / 100 : null));
              const body = String(node.body || node.description || '');
              found.push({
                id, subject: node.subject || node.title || '', price, url: node.url || '',
                body: body.slice(0, 400),
                ref: refVRMTexte(body) || refVRMTexte(node.subject) || null,
                images: (node.images && (node.images.urls || node.images.thumb_urls)) || node.image_urls || [],
                category: (node.category_name || node.category_id || ''),
                status: node.status || node.ad_status || '',
                // COMPTE LEBONCOIN proprietaire de l'annonce. Julien peut avoir
                // plusieurs comptes LBC : sans cette info, toutes les annonces
                // se melangeaient dans un seul tas et on ne savait plus laquelle
                // republier depuis quel compte.
                lbcUser: String((node.owner && (node.owner.user_id || node.owner.store_id)) || node.user_id || node.store_id || ''),
                lbcUserName: String((node.owner && (node.owner.name || node.owner.pseudo)) || node.owner_name || ''),
              });
            }
          }
          for (const k in node) { if (Object.prototype.hasOwnProperty.call(node, k)) walk(node[k], depth + 1); }
        };
        walk(data, 0);
        listings = found;
      }
    } catch (_) {}
    // Qui est connecte sur cette page ? Leboncoin met la session dans
    // __NEXT_DATA__. On le remonte pour que l'app sache quels comptes LBC sont
    // reellement branches, et lequel a servi a publier quoi.
    let account = null;
    try {
      if (src.data) {
        const data = src.data;
        const walk = (node, depth) => {
          if (account || !node || depth > 8 || typeof node !== 'object') return;
          if (Array.isArray(node)) { for (const v of node) walk(v, depth + 1); return; }
          const id = node.user_id || node.userId || node.store_id;
          const name = node.pseudo || node.pseudonym || node.name || node.email;
          // (17 oct.) Un { user_id, pseudo } n'est PAS forcément la session : sur
          // une page d'annonce c'est son VENDEUR. On n'en prend un que s'il porte
          // une donnée privée (l'email), et il ne désigne jamais « le compte
          // connecté » (seul `members/me/account` le fait, côté fond).
          if (id && name && node.email) {
            account = { id: String(id), name: String(name), seenAt: new Date().toISOString() };
            return;
          }
          for (const k in node) if (Object.prototype.hasOwnProperty.call(node, k)) walk(node[k], depth + 1);
        };
        walk(data, 0);
      }
    } catch (_) {}
    // ⚠️ ON REMONTE LA MESURE, PAS SEULEMENT LE RÉSULTAT. Sans ça, « 0 annonce
    //    captée » et « je n'ai pas pu lire la page » sont le même silence — et
    //    c'est le silence qui a caché pendant des semaines que cette capture ne
    //    marchait plus. Aucune donnée d'annonce ici : juste ce qui existe.
    try {
      send({
        // ⚠️ NOM DISTINCT, ET CE N'EST PAS UN DÉTAIL : `lbcCapture` existe déjà et
        //    transporte les ANNONCES. Mon premier jet réutilisait ce nom — le
        //    handler du fond prenait le premier des deux et **avalait la vraie
        //    capture** en silence. C'est le banc qui l'a vu (champs `undefined`)
        //    avant que ça ne parte. Un diagnostic ne doit jamais partager le
        //    canal de la donnée qu'il observe.
        action: 'lbcDiag',
        source: src.source,
        vues: listings.length,
        compte: !!account,
        url: location.href.slice(0, 160),
        // Ce que la page porte VRAIMENT, pour viser juste au prochain passage.
        a_next_data: !!document.getElementById('__NEXT_DATA__'),
        a_next_f: !!(self.__next_f && self.__next_f.length),
      });
    } catch (_) {}
    // ⚠️⚠️ CE QUI EST SUR LA PAGE N'EST PAS FORCÉMENT À LUI.
    // Mesuré le 13 septembre, juste après la mise à jour : la capture a rangé
    // **81 « annonces »** — des chalets, des gîtes, un appartement à La Plagne.
    // C'était le flux `api/discovery/category/53` de la page qu'il regardait.
    // Mon parser prenait tout objet en forme d'annonce, sans se demander À QUI
    // elle est. Conséquences : le compteur aurait annoncé « 81 annonces sur
    // Leboncoin », et le rapprochement aurait travaillé sur des inconnues.
    // ⇒ On ne garde que ce qu'on peut ATTRIBUER : l'annonce porte une référence
    //   `VRM-{n°}` (c'est nous qui l'y mettons), OU son propriétaire est le
    //   compte connecté sur la page. Le reste est ignoré — pas caché, ignoré :
    //   il n'a jamais été à lui.
    //   C'est la même discipline que « mieux vaut un blanc qu'un faux » (§5).
    const moi = account && account.id ? String(account.id) : null;
    const aMoi = (l) => !!(l && (l.ref || (moi && String(l.lbcUser || '') === moi)));
    const avant = listings.length;
    listings = listings.filter(aMoi);
    if (avant !== listings.length) {
      try { send({ action: 'lbcDiag', source: src.source, vues: listings.length, ecartees: avant - listings.length, compte: !!account, url: location.href.slice(0, 160), a_next_data: !!document.getElementById('__NEXT_DATA__'), a_next_f: !!(self.__next_f && self.__next_f.length) }); } catch (_) {}
    }
    if (listings.length || account) {
      send({ action: 'lbcCapture', url: location.href, listings, account });
    }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
  // 5.188 : le HTML de nos propres gabarits (valeurs passées par `esc`) est posé
  // par DOMParser plutôt que `innerHTML =` — même résultat, et c'est la forme que
  // les boutiques (Firefox, Edge) relisent sans avertissement.
  const poserHtml = (el, html) => { const d = new DOMParser().parseFromString('<body>' + String(html) + '</body>', 'text/html'); el.replaceChildren(...Array.from(d.body.childNodes)); };


  // Un message bref sur la page de dépôt (ce qui vient d'être rempli). Plus de
  // panneau : il vit seul, en bas, et disparaît. VRM Noir (§7).
  function toast(t) {
    // 5.519 (3 déc., popups-beaux) : l'île dynamique de l'extension (vrm-ui.js `ile`), comme dans l'app.
    if (globalThis.VRM_UI && globalThis.VRM_UI.ile) { globalThis.VRM_UI.ile(t); return; }
    try {
      const el = document.createElement('div');
      el.setAttribute('data-vrm', 'toast');
      el.textContent = t;
      if (globalThis.VRM_UI) globalThis.VRM_UI.habiller(el, 'toast'); else el.style.cssText = 'position:fixed;left:50%;bottom:84px;transform:translateX(-50%);max-width:min(460px,calc(100vw - 32px));background:#10141B;color:#E8ECF2;border:1px solid #1E2530;padding:10px 14px;border-radius:10px;font:600 12.5px/1.45 -apple-system,system-ui,sans-serif;z-index:2147483646;box-shadow:0 1px 2px rgba(0,0,0,.35),0 12px 30px rgba(0,0,0,.3);opacity:0;transition:opacity .2s';   // 5.406 : la feuille commune (vrm-ui.js)
      document.documentElement.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = '1'; });
      setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }, 2200);
    } catch (_) {}
  }
  // Pré-remplissage BEST-EFFORT du formulaire « Déposer une annonce ».
  // Leboncoin change souvent son formulaire : si un champ n'est pas trouvé, on
  // ne casse rien (l'utilisateur a toujours les boutons « copier »).
  function setField(el, val) {
    if (!el) return false;
    try {
      const proto = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(el, val);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    } catch (_) { return false; }
  }
  // ⚠️ LA GARDE D'EN-TÊTE EXISTAIT DANS `ebay.js`, PAS ICI — sur le script le
  //    plus utilisé des deux. Le panneau tourne sur TOUTES les pages de
  //    Leboncoin : cliquer « Pré-remplir » depuis une page de résultats visait
  //    la barre de recherche et annonçait « 1 champ pré-rempli » sur une page où
  //    rien d'utile n'a été rempli. On écarte en-tête, pied de page, navigation
  //    et recherche — et un champ caché ou désactivé.
  const DANS_ENTETE = (el) => !!el.closest('header, footer, [role="search"], [role="banner"], [role="navigation"], nav, form[action*="recherche"]');
  // ⚠️ ET UN CHAMP DE FILTRE N'EST PAS UN CHAMP DE DÉPÔT. Le panneau tourne sur
  //    TOUTES les pages de Leboncoin : une page de résultats porte « Prix min »
  //    et « Prix max », qui correspondent parfaitement à `/prix|price|montant/`.
  //    Y écrire son prix ne remplit rien d'utile — et le panneau annoncerait
  //    « 1 champ rempli ». On les écarte par ce qu'ils SONT, pas par l'URL :
  //    borner sur l'adresse casserait le pré-remplissage aux étapes suivantes du
  //    dépôt, dont je ne connais pas les URL (une nouveauté ne doit pas éteindre
  //    ce qui marchait).
  const PAS_UN_CHAMP_DE_DEPOT = /recherch|\bmin\b|\bmax\b|filtr|\btri\b|code.?postal|localisation|mot.?cl/i;
  function findField(patterns) {
    const els = Array.from(document.querySelectorAll('input, textarea'));
    for (const p of patterns) {
      for (const el of els) {
        if (el.type === 'hidden' || el.disabled) continue;
        if (DANS_ENTETE(el)) continue;
        const lab = (el.labels && el.labels[0] && el.labels[0].innerText) || '';
        const hay = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.placeholder || '') + ' ' + lab).toLowerCase();
        if (PAS_UN_CHAMP_DE_DEPOT.test(hay)) continue;
        if (p.test(hay)) return el;
      }
    }
    return null;
  }
  // ⚠️⚠️ LE PANNEAU ANNONÇAIT « (dont la réf VRM-401) » MÊME QUAND LA RÉFÉRENCE
  // N'AVAIT PAS ÉTÉ MISE. Mesuré le 12 septembre sur la structure que SON
  // navigateur a rapportée de la vraie page de dépôt (`lbc_recon`, 2 août) :
  // cette page ne contient qu'UN SEUL champ — `name="subject"`, « Que
  // proposez-vous aujourd'hui ? ». C'est un formulaire en ÉTAPES : ni la
  // description, ni le prix, ni la référence n'y existent. La référence n'était
  // donc JAMAIS remplie, et le message disait le contraire à chaque fois.
  // Ce n'est pas un détail d'affichage : la référence `VRM-{n°}` est ce qui
  // relie l'annonce Leboncoin à la paire SANS rapprochement par titre (§5). Sans
  // elle, « vendue sur Vinted → à retirer de Leboncoin » ne peut pas la
  // reconnaître — et il vend la même paire deux fois.
  // ⇒ On dit CE QUI a été rempli, on nomme ce qui manque, et on rappelle que la
  //   référence est dans la description copiée (`buildLbcAd` l'y met en haut et
  //   en bas). Le chiffre, jamais la promesse — leçon du bandeau eBay.
  // ══════════════════════════════════════════════════════════════════════════
  // LES PHOTOS S'ATTACHENT — MESURÉ, PAS SUPPOSÉ
  // ══════════════════════════════════════════════════════════════════════════
  // Ce que le dossier affirmait (« un navigateur interdit de remplir un champ
  // fichier par programme ») est FAUX, et je l'avais écrit. Ce qui est interdit
  // c'est `input.value = '/chemin/…'`. `input.files = dataTransfer.files`, lui,
  // marche : la page reçoit un vrai `File` et son `change` part. Vérifié dans
  // Chromium le 13 septembre, puis au banc sur le VRAI `lbc.js`.
  // ⇒ Julien n'a plus rien à télécharger : le fond lit les octets (le CDN de
  //   Vinted n'a pas d'en-tête CORS, la page seule ne peut pas), on fabrique les
  //   fichiers ici, et on les attache.
  // ⚠️ On n'invente aucun clic : `input.files` et un `change` sont l'API du
  //   navigateur, pas un faux clic de souris (§3 — ce qui est refusé, c'est
  //   piloter la souris à l'aveugle sur Vinted).
  function champsFichier() {
    return Array.from(document.querySelectorAll('input[type="file"]'))
      .filter((el) => !el.disabled && !DANS_ENTETE(el));
  }
  function fichiersDepuis(photos, numero) {
    const out = [];
    for (let i = 0; i < photos.length; i++) {
      const p = photos[i];
      if (!p || !p.b64) continue;
      try {
        const bin = atob(p.b64);
        const buf = new Uint8Array(bin.length);
        for (let j = 0; j < bin.length; j++) buf[j] = bin.charCodeAt(j);
        const type = p.type || 'image/jpeg';
        const ext = /png/.test(type) ? 'png' : (/webp/.test(type) ? 'webp' : 'jpg');
        out.push(new File([buf], `VRM-${numero}-${i + 1}.${ext}`, { type }));
      } catch (_) {}
    }
    return out;
  }
  const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
  function zonePhotos() {
    return document.querySelector('[class*="drop"],[class*="Drop"],[data-testid*="photo"],[class*="photo"],[class*="upload"],[class*="Upload"],[aria-label*="photo" i]');
  }
  // Combien de VIGNETTES d'aperçu de photos sont visibles (blob:/data:). C'est
  // ainsi qu'on SAIT combien de photos Leboncoin a réellement acceptées, sans
  // voir sa page : on avance jusqu'à ce que ce nombre atteigne le nôtre.
  // ⚠️⚠️ MESURÉ LE 20 SEPTEMBRE : ce compteur est AVEUGLE sur le vrai dépôt.
  //    Leboncoin téléverse chaque photo (`api/pintad/v1/public/upload/image`) et
  //    affiche la vignette RENVOYÉE par le serveur (une URL https), PAS un
  //    `blob:`/`data:`. Il rendait donc **0** quoi qu'il arrive — d'où la fausse
  //    réussite « tout attaché » alors qu'il n'y avait que la couverture. On ne
  //    PILOTE donc plus le remplissage dessus (on pilote sur ce qu'on POSE) ; il
  //    ne sert qu'à confirmer, quand il le peut. Un `null` veut dire « pas su ».
  function apercusPhotos() {
    try { return document.querySelectorAll('img[src^="blob:"], img[src^="data:"]').length; } catch (_) { return 0; }
  }
  // ── SONDE (lecture seule, aucun contenu) : à quoi ressemblent les vignettes
  //    acceptées, pour MESURER — sans voir sa page — combien Leboncoin a pris et
  //    sous quelle forme. Le prochain dépôt me dira la vérité, et je pourrai
  //    alors compter juste. *Faire mesurer par ce qui y a accès.*
  function sondePhotos() {
    const c = (s) => { try { return document.querySelectorAll(s).length; } catch (_) { return 0; } };
    let bg = 0;
    try { for (const el of document.querySelectorAll('[style*="background-image"]')) if (/url\(/i.test(el.getAttribute('style') || '')) bg++; } catch (_) {}
    return {
      blob: c('img[src^="blob:"]'), data: c('img[src^="data:"]'),
      http: c('img[src^="http"]'), canvas: c('canvas'), bg,
      fichierMultiple: (() => { const f = champsFichier()[0]; return f ? !!f.multiple : null; })(),
    };
  }
  function poserFichiers(input, fichiers) {
    try {
      const dt = new DataTransfer(); fichiers.forEach((f) => dt.items.add(f));
      input.files = dt.files;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    } catch (_) { return false; }
  }
  function dropSur(zone, fichiers) {
    try {
      const dt = new DataTransfer(); fichiers.forEach((f) => dt.items.add(f));
      ['dragenter', 'dragover', 'drop'].forEach((t) => zone.dispatchEvent(new DragEvent(t, { bubbles: true, cancelable: true, dataTransfer: dt })));
      return true;
    } catch (_) { return false; }
  }
  // La raison, dite en clair (§2.7 : il n'est pas développeur). 5.690 (18 déc.) : plus aucun service tiers ni clé ;
  // une photo n'est détourée que dans le Studio photo de VRM (dans son navigateur).
  function raisonDetourage(r) {
    const t = {
      'studio': 'détoure-la dans le Studio photo de VRM',
      'pas-une-photo': `la couverture n'est pas une photo ${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).de || 'de l’article'}`,
      'trop-lourde': 'la photo est trop lourde',
    };
    return t[r] || 'détoure-la dans le Studio photo de VRM';
  }
  async function attacherPhotos(ad) {
    // ⚠️ Compte PARTICULIER : jusqu'à 15 photos. Compte PRO : 5 max sans le pack.
    //    On ENVOIE jusqu'à 15 et Leboncoin plafonne lui-même selon le compte.
    const urls = (ad.photos || []).slice(0, 15);
    if (!urls.length) return { n: 0, raison: 'aucune photo à attacher' };
    if (!champsFichier()[0] && !zonePhotos()) return { n: 0, raison: 'aucun champ photo sur cette étape' };
    const r = await send({ action: 'photoBytes', urls, max: 15 });
    const photos = (r && r.ok && Array.isArray(r.photos)) ? r.photos : [];
    const fichiers = fichiersDepuis(photos, ad.numero);
    const rates = photos.filter((p) => p && p.erreur).length;   // le CDN a refusé
    // Une photo détourée dans le Studio photo de VRM revient marquée `detoure` (le fond relit SA version choisie) ;
    // ici on ne fait que COMPTER ce qui est revenu détouré, pour le dire.
    const raisons = photos.filter((p) => p && p.detoure === false && p.detourage).map((p) => p.detourage);
    const detourageRaison = raisons.find((r) => r !== 'pas-une-photo') || raisons[0] || '';
    if (!fichiers.length) return { n: 0, rates, raison: rates ? 'les photos n\'ont pas pu être lues' : 'aucune photo lisible' };

    const base = apercusPhotos();
    const champGarde = () => { const f = champsFichier()[0]; return f && f.files ? f.files.length : 0; };
    // ⚠️⚠️ DEUX UPLOADERS, DEUX GESTES OPPOSÉS — et le SEUL signal fiable pour les
    //    distinguer n'est PAS l'attribut `multiple`, mais si le champ GARDE le
    //    fichier qu'on vient d'y poser :
    //    · champ CONTRÔLÉ (source de vérité) → il garde `input.files` → on pose
    //      tout d'un coup (un séquentiel le REMPLACERAIT par une seule).
    //    · uploader « à chaque change » (le vrai dépôt Leboncoin, mesuré le
    //      20 sept. : `multiple:true` pourtant) → il lit UNE photo, l'envoie au
    //      serveur, et VIDE le champ. Un envoi groupé n'y dépose que la couverture
    //      (« il n'y a qu'une seule photo qui se téléverse »). Il faut les poser
    //      UNE PAR UNE, chacune dans son propre `change`.
    //    On POSE la première, puis on REGARDE : le champ l'a-t-il gardée ?
    let placees = 0, voie = 'seq', manques = 0;
    { const first = champsFichier()[0]; let ok = first ? poserFichiers(first, [fichiers[0]]) : false;
      if (!ok) { const z = zonePhotos(); if (z) ok = dropSur(z, [fichiers[0]]); }
      if (ok) placees = 1; }
    await attendre(700);
    if (placees === 1 && champGarde() >= 1 && fichiers.length > 1) {
      // CONTRÔLÉ : il a gardé la 1re → on remplace par TOUTES d'un coup.
      const f = champsFichier()[0];
      if (f) { poserFichiers(f, fichiers); voie = 'multiple'; placees = fichiers.length; await attendre(900); }
    }
    if (voie === 'seq') {
      // « À chaque change » : il a vidé le champ (ou ne le garde pas). On continue
      //  photo par photo, sans jamais reposer la même (pas de doublon), en
      //  re-cherchant le champ à chaque fois (l'uploader le remonte). On pilote
      //  sur ce qu'on POSE — le compteur de vignettes est aveugle ici.
      const cap = fichiers.length * 4 + 8;
      for (let garde = 0; garde < cap && placees < fichiers.length && manques < 4; garde++) {
        const vues0 = apercusPhotos() - base;
        if (vues0 >= fichiers.length) break;           // vignettes comptables ET complètes
        let input = null;
        for (let e = 0; e < 6 && !input; e++) { input = champsFichier()[0]; if (!input) await attendre(300); }
        let ok = false;
        if (input) ok = poserFichiers(input, [fichiers[placees]]);
        if (!ok) { const z = zonePhotos(); if (z) ok = dropSur(z, [fichiers[placees]]); }
        if (ok) { placees++; manques = 0; } else { manques++; }
        await attendre(700);
      }
    }
    const vues = apercusPhotos() - base;
    // On ne PRÉTEND jamais plus que ce qu'on a envoyé. « confirmées » = ce qu'on a
    // pu COMPTER (vignettes blob/data, ou fichiers gardés par un champ contrôlé) ;
    // sinon `null` = « pas su » (les vignettes de Leboncoin sont hors de portée).
    const confirmees = vues > 0 ? Math.min(vues, fichiers.length)
      : (voie === 'multiple' && champGarde() >= 1 ? Math.min(champGarde(), fichiers.length) : null);
    const n = confirmees != null ? Math.max(confirmees, placees) : placees;
    // ── SONDE renvoyée au fond (lecture seule, aucun contenu) pour MESURER la
    //    vraie mécanique de l'uploader — le prochain dépôt me dira la vérité.
    try { send({ action: 'photoDiag', diag: Object.assign({ envoyees: placees, lisibles: fichiers.length, rates, voie, at: new Date().toISOString() }, sondePhotos()) }); } catch (_) {}
    // « dont N détourées » ne compte que les photos réellement POSÉES : un
    // sous-total plus grand que le total serait un chiffre faux (§5).
    const lisibles = photos.filter((p) => p && p.b64);
    const detourees = lisibles.slice(0, Math.min(placees, fichiers.length)).filter((p) => p.detoure === true).length;
    return { n: Math.min(n, fichiers.length), envoyees: placees, confirmees, rates, total: fichiers.length, voie, detourees, detourageRaison };
  }

  // ⚠️⚠️ LE CHAMP `price_cents` PREND DES EUROS (16 octobre, mesuré).
  // Le 19 septembre on avait lu le NOM du champ et posé des centimes (« 54 » y
  // donnait 0,54 €). Remesuré sur son dépôt du 15 octobre (`lbc_recon.etapes`,
  // 5.177) : le champ s'intitule « Prix de vente souhaité* » et il y a tapé
  // lui-même un prix de 2 ou 3 caractères — des EUROS. Nos « 5400 » donnaient
  // donc 5 400 € : le « prix au pif » de sa plainte (« je veux le même que sur
  // Vinted »). On pose les euros tels quels (« 54 », « 54,50 »), et on RELIT
  // ce que le champ garde : s'il ne garde pas notre nombre, on le dit.
  let prixRelu = null;
  function poserPrix(euros, siVide) {
    const el = document.querySelector('input[name="price_cents"]') || document.querySelector('input[name="price"]') || findField([/prix|price|montant/]);
    if (!el) return false;
    if (siVide && String(el.value || '').trim()) return false;   // ne pas écraser une correction manuelle
    const n = Number(String(euros).replace(',', '.'));
    if (!isFinite(n) || n <= 0) return false;
    const txt = Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ',');
    const ok = setField(el, txt);
    const garde = Number(String(el.value || '').replace(/\s/g, '').replace(',', '.'));
    prixRelu = { voulu: n, garde: isFinite(garde) ? garde : null };
    return ok;
  }
  // ── LE PRIX DE LA PAGE EST-IL CELUI DE VRM ? (revue du 19 oct.) ────────────
  //   `prixRelu` était calculé… et lu NULLE PART : la publication partait quel
  //   que soit le prix resté dans le champ. Or `poserPrix(…, siVide)` ne touche
  //   pas un champ déjà rempli (Leboncoin peut y écrire un prix suggéré ; un
  //   champ peut aussi réécrire ce qu'on tape, ou le lire en centimes). Prouvé
  //   au banc sur l'avant (`audit-argent-lbc.cjs`, cas C) : un prix de 150 €
  //   posé par la page partait tel quel, VRM voulant 99 €. On ne lutte pas avec
  //   le champ (on n'écrase pas) : on RELIT, et une paire dont le prix affiché
  //   n'est pas celui de VRM — ou illisible — n'est PAS publiée toute seule.
  //   Le constat est gardé dans l'onglet (sessionStorage) : l'étape options est
  //   une autre adresse, le champ prix n'y est plus.
  const lireEuros = (v) => {
    const t = String(v == null ? '' : v).replace(/[\s\u00a0\u202f€]/g, '').replace(/eur(?:os?)?$/i, '');
    if (!t) return '';
    if (!/^\d{1,7}(?:[.,]\d{1,2})?$/.test(t)) return NaN;
    return Number(t.replace(',', '.'));
  };
  const champPrix = () => document.querySelector('input[name="price_cents"]') || document.querySelector('input[name="price"]') || findField([/prix|price|montant/]);
  const clePrixPage = (ad) => 'vrmPrixPage:' + String(ad && ad.id);
  function noterPrixPage(ad) {
    if (!ad) return;
    const el = champPrix(); if (!el || DANS_ENTETE(el)) return;
    const vu = lireEuros(el.value);
    if (vu === '') return;                                         // vide : rien à juger encore
    const voulu = Number(String(ad.price == null ? '' : ad.price).replace(',', '.'));
    const ok = isFinite(voulu) && voulu > 0 && isFinite(vu) && Math.round(vu * 100) === Math.round(voulu * 100);
    try { sessionStorage.setItem(clePrixPage(ad), JSON.stringify({ ok, vu: isFinite(vu) ? vu : null, voulu: isFinite(voulu) ? voulu : null })); } catch (_) {}
  }
  const fmtEuros = (n) => (Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace('.', ',')) + ' €';
  function prixRefus(ad) {
    if (!ad) return null;
    noterPrixPage(ad);
    let e = null;
    try { e = JSON.parse(sessionStorage.getItem(clePrixPage(ad)) || 'null'); } catch (_) { e = null; }
    if (!e || e.ok) return null;
    if (e.voulu == null) return `VRM n'a pas de prix lisible pour ${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).ce || 'cet article'} — rien n'est publié : mets le prix et publie toi-même, sans booster`;
    if (e.vu == null) return 'je n\'ai pas pu relire le prix de la page (VRM : ' + fmtEuros(e.voulu) + ') — rien n\'est publié : vérifie le prix et publie toi-même, sans booster';
    return 'le prix sur la page (' + fmtEuros(e.vu) + ') n\'est pas celui de VRM (' + fmtEuros(e.voulu) + ') — rien n\'est publié : vérifie le prix et publie toi-même, sans booster';
  }
  // ── LA LOCALISATION — Julien, 16 oct. : « elle doit mettre ce que le vendeur
  //    a rempli dans VRM ». Mesuré (`lbc_recon.etapes`) : un champ
  //    `name="location"` en liste à choisir, dont les propositions s'écrivent
  //    « Vannes (56000) ». On tape SA ville (`ad.ville`, Réglages de VRM), puis
  //    on ne clique QUE la proposition « Ville (code postal) » qui porte ce nom
  //    exact, et seulement s'il n'y en a qu'UNE — deux communes du même nom ⇒
  //    on ne choisit pas à sa place (mieux vaut un blanc qu'un faux, §5).
  let _villeFaite = '';
  async function poserLocalisation(ad) {
    const ville = String((ad && ad.ville) || '').trim();
    if (!ville || _villeFaite === String(ad.id)) return false;
    const box = document.querySelector('input[name="location"]');
    if (!box || DANS_ENTETE(box)) return false;
    if (String(box.value || '').trim()) { _villeFaite = String(ad.id); return false; }   // déjà renseignée (son profil) : on ne touche pas
    _villeFaite = String(ad.id);
    try { box.focus(); } catch (_) {}
    setField(box, ville);
    const norm = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    const cible = norm(ville);
    for (let k = 0; k < 12; k++) {
      await attendre(300);
      const opts = Array.from(document.querySelectorAll('[role="option"]')).filter((o) => !DANS_ENTETE(o));
      const bons = opts.filter((o) => { const m = /^(.*?)\s*\(\d{5}\)\s*$/.exec(String(o.textContent || '').trim()); return m && norm(m[1]) === cible; });
      if (bons.length === 1) { try { bons[0].click(); } catch (_) {} toast('📍 Localisation : ' + String(bons[0].textContent || '').trim()); return true; }
      if (bons.length > 1) { toast('📍 Plusieurs communes « ' + ville + ' » : choisis la tienne'); return false; }
    }
    toast('📍 Je n\'ai pas trouvé « ' + ville + ' » dans la liste : choisis ta ville');
    return false;
  }
  // Capture la STRUCTURE du formulaire de dépôt Leboncoin (noms/libellés des champs)
  // pour que je puisse brancher le pré-remplissage exactement (réf, catégorie…).
  let derniereEtape = '';
  // ══════════════════════════════════════════════════════════════════════════
  // ⚠️⚠️ « C'EST DIFFÉRENT POUR CHAQUE ANNONCE » — Julien, 17 septembre, et il a
  //       raison : le dépôt Leboncoin n'a pas les mêmes étapes selon la
  //       CATÉGORIE. Des chaussures n'ont pas les champs d'un livre.
  // ══════════════════════════════════════════════════════════════════════════
  // Trois choses manquaient pour que l'enregistrement serve à quelque chose, et
  // les trois font qu'un dépôt fait à la main aurait été fait pour rien :
  //
  //  1. ⚠️⚠️ **SEULS LES `<select>` NATIFS ÉTAIENT REGARDÉS.** Leboncoin est une
  //     application React : ses listes sont presque sûrement des composants
  //     (`role="combobox"` + `role="listbox"`), pas des `<select>`. Dans ce cas
  //     on rapportait **zéro liste** — donc ni catégorie, ni état, ni pointure,
  //     c'est-à-dire exactement ce qu'on vient chercher. Je ne peux pas le
  //     vérifier moi-même (leboncoin.fr me répond 403) : on couvre **les deux
  //     formes**, et l'étape DIT laquelle elle a trouvée.
  //  2. **Rien ne disait DANS QUELLE CATÉGORIE l'étape avait été vue.** Recevoir
  //     un champ « Pointure » sans savoir sur quel chemin, c'est risquer de le
  //     remplir sur le formulaire d'un livre. La catégorie choisie est donc
  //     notée — c'est un libellé d'option, pas un contenu saisi.
  //  3. **Aucun ordre, et deux dépôts se mélangeaient.** Chaque visite porte un
  //     identifiant et chaque étape son rang : on saura quelle étape suit
  //     laquelle, et laquelle appartient à quelle annonce.
  //
  // ⚠️ LA PROMESSE DE CONFIDENTIALITÉ NE BOUGE PAS : ce qu'il TAPE (titre,
  //    description, prix) ne part jamais. Seuls partent des noms de champs et
  //    des libellés d'options — y compris celui qu'il a choisi dans une liste.
  const DEPOT_ID = Math.random().toString(36).slice(2, 8);
  // ⚠️ LA VERSION QUI A ÉCRIT L'ÉTAPE. Sans elle je dois DEVINER si une étape
  //    manquante vient d'un défaut ou d'une extension plus ancienne — et le
  //    dossier dit noir sur blanc de ne plus redéduire une version. Mesuré le
  //    17 septembre : trois étapes enregistrées, aucune n'était le formulaire du
  //    milieu, et je n'avais aucun moyen de savoir laquelle des versions
  //    tournait. On l'écrit.
  const EXT_VER = (() => { try { return (chrome.runtime.getManifest() || {}).version || ''; } catch (_) { return ''; } })();
  let ordreEtape = 0;

  // ⚠️⚠️ ET `querySelectorAll` NE TRAVERSE PAS LE SHADOW DOM. Une application
  //    moderne peut y enfermer tout son formulaire : on chercherait alors dans
  //    une page vide sans le savoir — le même « 0 liste » que les composants,
  //    mais silencieux. On descend dans les racines fantômes, borné (300
  //    racines) pour ne jamais bloquer la page.
  function tousLesNoeuds(sel) {
    const out = [];
    const racines = [document];
    let vues = 0;
    while (racines.length && vues < 300) {
      const r = racines.shift(); vues++;
      let n = [];
      try { n = Array.from(r.querySelectorAll(sel)); } catch (_) { n = []; }
      for (const el of n) out.push(el);
      let tous = [];
      try { tous = Array.from(r.querySelectorAll('*')); } catch (_) { tous = []; }
      for (const el of tous) if (el.shadowRoot) racines.push(el.shadowRoot);
    }
    return out;
  }

  // Le texte visible d'un élément, borné (un composant de liste affiche sa
  // valeur choisie en clair).
  function texteVisible(el, max) {
    try { return String((el.innerText || el.textContent || '')).replace(/\s+/g, ' ').trim().slice(0, max || 40); } catch (_) { return ''; }
  }
  function libelleDe(el) {
    try {
      if (el.labels && el.labels[0]) return texteVisible(el.labels[0], 50);
      const al = el.getAttribute && el.getAttribute('aria-label'); if (al) return String(al).slice(0, 50);
      const lb = el.getAttribute && el.getAttribute('aria-labelledby');
      if (lb) { const n = document.getElementById(lb); if (n) return texteVisible(n, 50); }
      const p = el.closest && el.closest('label'); if (p) return texteVisible(p, 50);
    } catch (_) {}
    return '';
  }
  // TOUTES les listes déroulantes de la page : les `<select>` natifs ET les
  // composants. `forme` dit laquelle des deux, pour que la prochaine passe vise
  // juste au lieu de supposer.
  function listesDeroulantes() {
    const out = [];
    try {
      tousLesNoeuds('select').filter(estDuDepot).forEach((el) => {
        const opts = Array.from(el.options || []);
        out.push({ forme: 'select', name: el.name || '', id: el.id || '', label: libelleDe(el),
          choisi: (el.selectedIndex >= 0 && opts[el.selectedIndex] ? String(opts[el.selectedIndex].textContent || '').trim().slice(0, 40) : ''),
          options: opts.slice(0, 25).map((o) => String(o.textContent || '').trim().slice(0, 40)) });
      });
    } catch (_) {}
    try {
      // Les composants : ce qu'une page React expose vraiment.
      tousLesNoeuds('[role="combobox"], [role="listbox"], [aria-haspopup="listbox"], [aria-haspopup="menu"]').forEach((el) => {
        if (el.tagName && el.tagName.toLowerCase() === 'select') return;      // déjà pris
        // ⚠️ Mesuré : les quatre « listes » de son dépôt étaient la BARRE DE
        //    RECHERCHE de l'en-tête (« Valider votre recherche »).
        if (!estDuDepot(el)) return;
        let options = [];
        // ⚠️ Le CODE de chaque option, jamais vu jusqu'ici. Leboncoin soumet un
        //    code (`{value,label}` de fforms/fdata), pas le libellé : sans lui,
        //    la passe qui remplit Pointure/État ne peut que DEVINER (le défaut le
        //    plus coûteux du projet). On relève donc les attributs qui portent
        //    peut-être ce code — value/data-value/data-qa-id/id — pour que la
        //    prochaine passe vise le vrai code de SA page, pas un mapping supposé.
        //    LECTURE SEULE : uniquement des libellés d'options et des attributs
        //    de structure, jamais un contenu saisi (même promesse que les étapes).
        let optcodes = [];
        try {
          const id = el.getAttribute('aria-controls') || el.getAttribute('aria-owns');
          const boite = (id && document.getElementById(id)) || el.parentElement;
          if (boite) {
            const els = Array.from(boite.querySelectorAll('[role="option"], [role="menuitem"]')).slice(0, 25);
            options = els.map((o) => texteVisible(o, 40));
            optcodes = els.map((o) => ({
              t: texteVisible(o, 40),
              v: (o.getAttribute('data-value') || o.getAttribute('value') || o.getAttribute('data-qa-id')
                || o.getAttribute('data-testid') || o.id || '').slice(0, 60),
            }));
          }
        } catch (_) {}
        out.push({ forme: 'composant', name: el.getAttribute('name') || '', id: el.id || '',
          qa: el.getAttribute('data-qa-id') || el.getAttribute('data-testid') || '',
          role: el.getAttribute('role') || '', controls: !!(el.getAttribute('aria-controls') || el.getAttribute('aria-owns')),
          label: libelleDe(el), choisi: texteVisible(el, 40), options, optcodes });
      });
    } catch (_) {}
    return out;
  }
  // La catégorie sur laquelle on se trouve : le fil d'Ariane s'il existe, sinon
  // la valeur choisie d'une liste dont le libellé parle de catégorie. Vide si on
  // ne SAIT pas — on n'invente pas un chemin (§5, mieux vaut un blanc qu'un faux).
  function categorieCourante(listes) {
    try {
      const fil = document.querySelector('nav[aria-label*="il d’ariane" i], nav[aria-label*="il d\'ariane" i], nav[aria-label*="readcrumb" i], [class*="readcrumb"]');
      if (fil) { const t = texteVisible(fil, 120); if (t) return t; }
    } catch (_) {}
    const l = (listes || []).find((x) => /cat[ée]gorie|rubrique|type de bien/i.test(String(x.label || '') + ' ' + String(x.name || '')));
    return (l && l.choisi) || '';
  }


  // ══════════════════════════════════════════════════════════════════════════
  // ⚠️⚠️ CE QUI N'EST PAS LE FORMULAIRE DE DÉPÔT
  // ══════════════════════════════════════════════════════════════════════════
  // MESURÉ sur son vrai dépôt du 17 septembre, et c'est ce qui gâchait tout :
  // sur trois étapes enregistrées, **deux ne portaient que du bruit** —
  // `high-contrast-toggle`, `search-header-mobile-input`,
  // `search-header-extendable-input` (l'en-tête du site) et une volée de champs
  // cachés `id, ev, dl, rl, if, ts, iw, sw, sh, v, r` (du pistage). Les quatre
  // « listes » vues étaient la barre de recherche (« Valider votre recherche »).
  // Pendant ce temps le VRAI formulaire — catégorie, photos, prix — n'a jamais
  // été enregistré : le bruit changeait la signature et consommait les places.
  // C'est la garde `DANS_ENTETE` d'`ebay.js`, qu'il fallait ici aussi.
  const BRUIT = /high-contrast|search-header|cookie|consent|newsletter|recherche|autocomplete|^(id|ev|dl|rl|if|ts|iw|sw|sh|v|r|u|t|c)$/i;
  function estDuDepot(el) {
    try {
      if (el.type === 'hidden') return false;                     // pistage
      if (el.closest && el.closest('header, footer, nav, [role="banner"], [role="contentinfo"], [role="search"], form[action*="recherche"]')) return false;
      const cle = String(el.name || el.id || el.getAttribute('data-qa-id') || '');
      if (cle && BRUIT.test(cle)) return false;
      // Un champ qu'on ne voit pas n'est pas une étape à remplir.
      const r = el.getBoundingClientRect ? el.getBoundingClientRect() : null;
      if (r && r.width === 0 && r.height === 0 && el.type !== 'file') return false;
      return true;
    } catch (_) { return true; }                                   // « pas su » ne retire rien
  }

  function captureDepositForm() {
    try {
      if (!/depos|d[ée]p[oô]t|\/ai\/|creation|nouvelle-annonce/i.test(location.href)) return;
      // La page de FIN n'est pas une étape du formulaire — mesuré : elle a
      // fourni deux des trois étapes enregistrées, et rien d'utilisable.
      if (/confirmation|merci|succes|succ[eè]s/i.test(location.href)) return;
      const fields = [];
      tousLesNoeuds('input, select, textarea').filter(estDuDepot).forEach((el) => {
        // ⚠️ AUCUNE valeur saisie : ni `el.value`, ni le texte d'un textarea.
        //    Mais on note SI le champ est déjà rempli et sa LONGUEUR — Leboncoin
        //    écrit parfois la description lui-même, et je dois savoir lesquels
        //    pour ne pas les écraser (§ « adapte face à l'auto-remplissage »).
        //    Un booléen et un nombre, jamais le texte.
        const val = (() => { try { return String(el.value || ''); } catch (_) { return ''; } })();
        // ⚠️ `multiple`/`accept` sur un champ fichier : c'est CE qui décide si on
        //    pose toutes les photos d'un coup ou une par une. On le relève pour
        //    ne plus deviner (« une seule photo se téléverse », Julien 19 sept.).
        fields.push({ tag: el.tagName.toLowerCase(), type: el.type || '', name: el.name || '', id: el.id || '', ph: el.placeholder || '', aria: el.getAttribute('aria-label') || '', label: libelleDe(el), qa: el.getAttribute('data-qa-id') || el.getAttribute('data-testid') || '', rempli: !!val.trim(), len: val.length, multiple: el.type === 'file' ? !!el.multiple : undefined, accept: el.type === 'file' ? (el.accept || '') : undefined });
      });
      const sels = listesDeroulantes();
      // ── LA LIVRAISON (« Envoi ») ────────────────────────────────────────
      // Julien, 23 sept. : « active la livraison quand tu republies, mes
      // annonces partent SANS livraison ». Mesuré : le dépôt SOUMET bien
      // `extended_attributes.shipping.shipping_types[]` — donc le contrôle
      // existe — mais il n'est PAS un <input>/<select> : c'est un composant
      // React (toggle/checkbox), que `captureDepositForm` manquait. On le
      // RELÈVE ici (libellé, rôle, état coché) — LECTURE SEULE, jamais une
      // valeur saisie — pour câbler « livraison ON » à coup sûr la prochaine
      // passe. On ne l'active PAS à l'aveugle : un poids de colis faux fait
      // payer le mauvais prix d'envoi (§ « le boost coûte de l'argent »).
      const MOTS_LIV = /livrais|envoi|coliss|mondial|remise\s*en\s*main|point\s*relais|\bpoids\b|\bweight\b|shipping|exp[eé]di|chronopost|shop2shop|\bcolis\b|\brelais\b/i;
      const livraison = [];
      try {
        tousLesNoeuds('[role="switch"],[role="checkbox"],[role="radio"],input[type="checkbox"],input[type="radio"],button,[data-qa-id]').forEach((el) => {
          if (!estDuDepot(el)) return;
          const g = (a) => { try { return (el.getAttribute && el.getAttribute(a)) || ''; } catch (_) { return ''; } };
          const lib = [libelleDe(el), g('aria-label'), el.name || el.id || g('data-qa-id'), String(el.textContent || '').slice(0, 60)].join(' ');
          if (!MOTS_LIV.test(lib)) return;
          const ac = g('aria-checked');
          livraison.push({ tag: (el.tagName || '').toLowerCase(), type: el.type || '', role: g('role'),
            name: el.name || '', id: el.id || '', qa: g('data-qa-id') || g('data-testid'),
            label: (libelleDe(el) || String(el.textContent || '').trim()).slice(0, 60),
            checked: ac || (el.checked != null ? String(!!el.checked) : '') });
        });
      } catch (_) {}
      const fileInputs = tousLesNoeuds('input[type="file"]');
      const fichiers = fileInputs.length;
      const fichiersMultiple = fileInputs.some((el) => el.multiple);
      const categorie = categorieCourante(sels);
      // La signature dédoublonne les étapes identiques — mais deux CATÉGORIES
      // donnent deux formulaires différents, donc la catégorie en fait partie.
      const signature = fields.map((f) => f.name || f.id).join('|') + '#' + sels.length + '#' + fichiers + (categorie ? '#' + categorie.slice(0, 40) : '') + (livraison.length ? '#L' + livraison.length : '');
      if (signature === derniereEtape) return;
      derniereEtape = signature;
      if (fields.length || sels.length || fichiers) {
        ordreEtape++;
        chrome.runtime.sendMessage({ from: 'cancale-lbc', action: 'lbcForm', url: location.href,
          fields: fields.slice(0, 150), selects: sels.slice(0, 30), livraison: livraison.slice(0, 30), fichiers, fichiersMultiple,
          categorie, depot: DEPOT_ID, ordre: ordreEtape, ver: EXT_VER,
          boutons: tousLesNoeuds('button,[role="button"],input[type="submit"]').filter((el) => !DANS_ENTETE(el) && !(el.closest && el.closest('#vrm-lbc-banner,#vrm-badge,[data-vrm]')))
            .map((el) => { const t = String(el.innerText || el.value || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim(); return { t: t.slice(0, 50), prix: PRIX_ARGENT.test(t), off: !!el.disabled || el.getAttribute('aria-disabled') === 'true' }; })
            .filter((b) => b.t).slice(0, 25),
          optionsCochees: optionsBoost().filter(estCoche).length,
          etape: signature.slice(0, 160) }, () => { void (chrome.runtime && chrome.runtime.lastError); });   // 19 déc. : jamais une promesse rejetée hors du try
      }
    } catch (_) {}
  }



  // ── REMPLISSAGE AUTOMATIQUE DE LA PAGE DE DEPOT ─────────────────────────
  // Leboncoin est une application a page unique : le formulaire n'existe pas
  // encore quand la page finit de charger, et il se reconstruit a chaque etape.
  // On surveille donc l'apparition des champs et on remplit des qu'ils sont la.
  // ⚠️ On remplit, on ne publie PAS : c'est toi qui relis et qui valides.
  // ⚠️ CE COMMENTAIRE DISAIT ENCORE « les photos ne peuvent pas être injectées,
  //    un navigateur interdit de remplir un champ fichier par programme » — la
  //    phrase mesurée FAUSSE le 13 septembre, dans le fichier même où je venais
  //    de l'attacher quinze lignes plus haut. `attacherPhotos` les attache, et
  //    rien ne touche son disque. *Une suppression « terminée » se vérifie sur ce
  //    qui RESTE*, commentaires compris : un commentaire faux se relit comme une
  //    règle.
  let pending = null, pendingTries = 0, pendingDone = 0, pendingTimer = null, pendingArrete = false;
  // `photosEnCours` : le fond lit (et détoure) les photos — jusqu'à 45 s. Tant
  // qu'elles ne sont pas posées, on NE clique PAS « Continuer » : l'étape photo
  // partirait sans elles.
  let photosFaites = false, photosEtat = null, photosEnCours = false;
  // (5.186, « elle ne publie pas jusqu'au bout ») : mesuré le 17 oct., son dépôt
  // est arrivé sur `/deposer-une-annonce/options` puis plus rien. La publication
  // n'y partait que si des photos avaient été envoyées PAR CETTE PAGE — or
  // l'étape options est une autre adresse : une page rechargée y repart sans
  // mémoire. On retient l'envoi dans l'onglet (sessionStorage), et sur l'étape
  // options elle-même (aucun champ photo, les photos sont derrière) la
  // publication n'attend plus. Les photos ne sont pas une question d'argent ;
  // les options payantes le sont, et elles sont vérifiées à part.
  const photosPretes = () => {
    if (photosEtat && (photosEtat.envoyees || photosEtat.n || 0) > 0) return true;
    try { if (pending && sessionStorage.getItem('vrmPhotosEnvoyees:' + String(pending.id)) === '1') return true; } catch (_) {}
    return /\/options(\/|$)/.test(location.pathname) && champsFichier().length === 0;
  };
  const lancerPhotos = () => {
    photosFaites = true; photosEnCours = true;
    direProgres();
    attacherPhotos(pending).then((r) => { photosEtat = r; try { if (r && (r.envoyees || r.n || 0) > 0) sessionStorage.setItem('vrmPhotosEnvoyees:' + String(pending.id), '1'); } catch (_) {} }, () => {}).finally(() => { photosEnCours = false; banner(); direProgres(); });
  };
  let publieFait = false, publieEtat = null, cliqueFait = false;   // cliqueFait : jamais remis à faux (pas de second clic de publication)
  // ── 5.182 : L'AVANCEMENT, DIT À L'APP ─────────────────────────────────────
  // La fiche de VRM montre le dépôt en direct : l'étape, les photos POSÉES sur
  // le total (et confirmées quand on peut les compter), le champ obligatoire qui
  // manque, le refus de publier. Des nombres et des libellés de Leboncoin —
  // jamais un contenu saisi. Envoyé seulement quand ça CHANGE.
  let champManquant = null, _dernierProgres = '';
  function progresCourant() {
    const p = { champs: pendingDone };
    if (photosEtat) p.photos = { posees: photosEtat.envoyees != null ? photosEtat.envoyees : (photosEtat.n || 0), total: photosEtat.total != null ? photosEtat.total : ((pending && pending.photos) || []).length, confirmees: photosEtat.confirmees, rates: photosEtat.rates || 0 };
    if (publieEtat && !publieEtat.ok) { p.etape = 'publication-refusee'; p.raison = publieEtat.raison || ''; }
    else if (champManquant) { p.etape = 'champ-manquant'; p.manque = champManquant; }
    else if (photosEnCours) p.etape = 'photos';
    else if (estEtapePublication()) p.etape = 'publication';
    else if (photosEtat) p.etape = 'etapes';
    else p.etape = 'remplissage';
    return p;
  }
  function direProgres() {
    if (!pending) return;
    let p; try { p = progresCourant(); } catch (_) { return; }
    const cle = JSON.stringify(p);
    if (cle === _dernierProgres) return;
    _dernierProgres = cle;
    send({ action: 'depotProgres', id: pending.id, progres: p });
  }
  // ── LA PUBLICATION SE PROUVE À LA PAGE DE CONFIRMATION (5.186) ───────────
  //   Julien : « ça doit capter tout seul si j'ai publié ou pas ». Mesuré : un
  //   dépôt réussi finit sur `/deposer-une-annonce/confirmation`. Arrivé là,
  //   dans l'onglet ouvert POUR la paire (le service worker ne la rend qu'à lui),
  //   elle est marquée publiée — qu'il ait cliqué lui-même ou que VRM l'ait fait.
  //   Un dépôt abandonné ne voit jamais cette page : il ne marque rien.
  const PAGE_CONFIRMATION = /\/deposer-une-annonce\/confirmation/i;
  async function confirmerDepot() {
    const r = await send({ action: 'getPending' });
    const ad = (r && r.ok && r.ad) ? r.ad : null;
    if (!ad) return;
    clearInterval(pendingTimer);
    pending = ad;
    publieEtat = { ok: true };
    send({ action: 'markPosted', id: ad.id, numero: ad.numero != null ? String(ad.numero) : '' });   // sort de la file (et l'app le sait) ; 5.409 : le N° part avec, l'annonce créée le garde
    send({ action: 'setPending', ad: null });     // ne pas republier
    try { send({ action: 'depotProgres', id: ad.id, progres: { etape: 'publication' } }); } catch (_) {}
    banner();
  }
  async function autoPrefill() {
    if (PAGE_CONFIRMATION.test(location.href)) { await confirmerDepot(); return; }
    if (!/deposer|depot|d[ée]p[oô]t/i.test(location.href)) return;
    const r = await send({ action: 'getPending' });
    pending = (r && r.ok && r.ad) ? r.ad : null;
    if (!pending) return;
    banner();
    _dernierProgres = ''; direProgres();
    clearInterval(pendingTimer);
    pendingTimer = setInterval(() => {
      pendingTries++;
      const n = fillNow(pending);
      if (n > pendingDone) { pendingDone = n; banner(); }
      direProgres();
      // Les photos : dès qu'une étape porte un champ fichier, on attache. Une
      // seule fois — ré-attacher écraserait ce qu'il vient d'ajouter lui-même.
      if (!photosFaites && champsFichier().length) lancerPhotos();
      // ⚠️ PUBLIER SANS BOOSTER — seulement pour une paire qu'IL a lancée par le
      //   bouton (`pending.publier !== false`), seulement à l'étape des boosts
      //   (mesurée), et seulement si des photos ont été ENVOYÉES (sinon Leboncoin
      //   refuse de toute façon — on ne clique pas pour rien). Une fois.
      if (!publieFait && !cliqueFait && pending.publier !== false && estEtapePublication() && photosPretes()) {
        publieFait = true;
        // 5.186 : le clic ne PROUVE pas la publication. La paire n'est marquée
        // publiée qu'à la page de CONFIRMATION de Leboncoin (`confirmerDepot`).
        publierSansBooster().then((r) => {
          if (r && r.ok) cliqueFait = true; publieEtat = r && r.ok ? Object.assign({ attente: true, t: Date.now() }, r) : r; banner(); direProgres();
        });
      }
      // On s'arrete au bout de 90 s : au-dela, soit c'est rempli, soit la page
      // n'est pas celle qu'on croit — inutile de tourner en fond.
      // ⚠️ MAIS IL FAUT LE DIRE. Le dépôt Leboncoin se fait en ÉTAPES (mesuré :
      //    la première page ne porte qu'un champ, « Que proposez-vous ? ») ;
      //    choisir la catégorie, remplir l'état, arriver au prix prend plus de
      //    90 secondes. Passé ce délai, le remplissage s'arrêtait EN SILENCE :
      //    il attendait que les champs suivants se remplissent seuls, et rien ne
      //    venait. Le bandeau dit maintenant que c'est à lui de cliquer.
      // ⚠️ 11 octobre : et l'APP doit le savoir. Le bouton « Publier » de VRM
      //    restait « Publication en cours… » 15 minutes, sans un mot, après un
      //    dépôt qui n'aboutissait pas (reproduit 2 sur 2). On le dit au
      //    service worker : l'app propose « Réessayer ».
      // Clic fait, pas de confirmation après 30 s : on le DIT, et on ne reclique
      // jamais (une seconde publication — ou un second paiement — est pire).
      if (publieEtat && publieEtat.attente && Date.now() - publieEtat.t > 30000) { publieEtat = { ok: false, raison: 'j\'ai cliqué « ' + (publieEtat.bouton || 'Publier') + ' », mais Leboncoin n\'a pas confirmé la publication — vérifie dans Mes annonces' }; banner(); direProgres(); }
      if (pendingTries > 90) { clearInterval(pendingTimer); pendingArrete = true; send({ action: 'depotArrete', id: pending.id, raison: 'arret' }); banner(); }
    }, 1000);
  }
  // ── LES MENUS D'ATTRIBUTS DE LEBONCOIN sont des COMPOSANTS React (mesuré sur
  //    le vrai dépôt de Julien, `lbc_recon.etapes`) : un `[role="combobox"]`
  //    (`:form-field-_r_XX_`) + une liste `[role="option"]`. `choisirListe` ne
  //    voyait que les `<select>` natifs → il ne remplissait RIEN (« ça ne met pas
  //    la catégorie ni le reste »). `choisirComposant` OUVRE le menu et CLIQUE
  //    l'option — exactement le geste d'un humain, pas une valeur posée en douce.
  //    ⚠️ Les identifiants `_r_XX_` CHANGENT à chaque rendu React : on trouve le
  //    menu par son LIBELLÉ, jamais par un id figé.
  function labelCombobox(el) {
    let lbl = el.getAttribute('aria-label') || '';
    const lb = el.getAttribute('aria-labelledby');
    if (lb) { try { for (const id of lb.split(/\s+/)) { const e = document.getElementById(id); if (e) lbl += ' ' + (e.innerText || ''); } } catch (_) {} }
    const id = el.getAttribute('id');
    if (id) { try { const l = document.querySelector('label[for="' + ((window.CSS && CSS.escape) ? CSS.escape(id) : id) + '"]'); if (l) lbl += ' ' + (l.innerText || ''); } catch (_) {} }
    const f = el.closest('div,fieldset,section'); if (f) { const l = f.querySelector('label'); if (l) lbl += ' ' + (l.innerText || ''); }
    return lbl.toLowerCase();
  }
  // 5.662 (`lbcgrille`) : les libellés d'un menu, CHACUN À PART (aria-label, aria-labelledby, label[for], label du bloc),
  //    sans « * » ni espaces en trop — pour reconnaître le champ au libellé EXACT de la grille de Leboncoin.
  function libellesCombobox(el) {
    const out = [];
    const pousse = (t) => { const v = String(t || '').replace(/\s*\*\s*$/, '').replace(/\s+/g, ' ').trim().toLowerCase(); if (v && out.indexOf(v) < 0) out.push(v); };
    pousse(el.getAttribute('aria-label'));
    const lb = el.getAttribute('aria-labelledby');
    if (lb) { try { for (const id of lb.split(/\s+/)) { const e = document.getElementById(id); if (e) pousse(e.innerText); } } catch (_) {} }
    const id = el.getAttribute('id');
    if (id) { try { const l = document.querySelector('label[for="' + ((window.CSS && CSS.escape) ? CSS.escape(id) : id) + '"]'); if (l) pousse(l.innerText); } catch (_) {} }
    const f = el.closest('div,fieldset,section'); if (f) { const l = f.querySelector('label'); if (l) pousse(l.innerText); }
    return out;
  }
  // Le menu dont UN libellé est EXACTEMENT `champ`, l'option au libellé EXACT `option` ; un seul menu, une seule option —
  //    sinon rien (jamais un menu voisin, jamais une option voisine).
  async function choisirSurChampExact(champ, option) {
    const n = (t) => String(t || '').replace(/\s*\*\s*$/, '').replace(/\s+/g, ' ').trim().toLowerCase();
    const c = n(champ), cible = n(option);
    if (!c || !cible) return false;
    const boxes = Array.from(document.querySelectorAll('[role="combobox"]')).filter((el) => !DANS_ENTETE(el) && libellesCombobox(el).indexOf(c) >= 0);
    if (boxes.length !== 1) return false;
    const box = boxes[0];
    const val = String(box.value || box.getAttribute('data-choisi') || box.textContent || '').trim();
    if (n(val) === cible) return true;
    try { box.focus(); box.click(); } catch (_) {}
    await new Promise((r) => setTimeout(r, 160));
    const opts = Array.from(document.querySelectorAll('[role="option"]')).filter((o) => n(o.textContent) === cible);
    if (opts.length === 1) { try { opts[0].click(); } catch (_) {} return true; }
    try { box.blur(); } catch (_) {}
    return false;
  }
  async function choisirComposant(motif, valeurExacte) {
    // ⚠️ CORRESPONDANCE EXACTE, une seule valeur — jamais « le premier qui
    //    ressemble » ni un « premier de la liste ». Aucune option exacte ⇒ on
    //    laisse VIDE (mieux vaut un blanc qu'un faux, §5) : un attribut faux sur
    //    une annonce publiée est le coût le plus élevé du projet.
    const cible = String(valeurExacte || '').trim();
    if (!cible) return false;
    const boxes = Array.from(document.querySelectorAll('[role="combobox"]')).filter((el) => !DANS_ENTETE(el));
    for (const box of boxes) {
      if (!motif.test(labelCombobox(box))) continue;
      const val = String(box.value || box.getAttribute('data-choisi') || '').trim();
      if (val) return false;                          // déjà choisi : on ne touche pas
      try { box.focus(); box.click(); } catch (_) {}
      await new Promise((r) => setTimeout(r, 160));    // le menu React s'ouvre
      const opt = Array.from(document.querySelectorAll('[role="option"]'))
        .find((o) => String(o.textContent || '').trim().toLowerCase() === cible.toLowerCase());
      if (opt) { try { opt.click(); } catch (_) {} return true; }
      try { box.blur(); } catch (_) {}                 // referme le menu, rien choisi
      return false;
    }
    return false;
  }
  // ── LA MARQUE (17 octobre — Julien : « la marque ne s'est pas remplie toute
  //    seule »). Mesuré sur son dépôt du 15 octobre (`lbc_recon.etapes`, 5.177) :
  //    Univers, Type, Pointure et État remplis, **Marque vide**. Le menu Marque
  //    n'est PAS une liste fixe : il n'en montre que 11 (« A Bathing Ape »…
  //    « Airstep ») et FILTRE à la frappe. `choisirComposant` ouvrait le menu et
  //    cherchait « Nike » parmi ces 11 — jamais trouvée, donc rien.
  //    ⇒ On TAPE la marque de la paire (celle que Vinted donne, `ad.marque`),
  //    on attend la liste filtrée, et on ne clique QUE l'option dont le libellé
  //    est EXACTEMENT la marque (casse et accents ignorés). Aucune option exacte
  //    ⇒ on EFFACE ce qu'on a tapé et on laisse vide : un texte libre laissé
  //    dans le champ ne serait pas une marque choisie, et une marque « à peu
  //    près » (Nike pour Nike SB) est un attribut faux (§5).
  const normMarque = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  async function choisirComposantRecherche(motif, valeurExacte) {
    const cible = normMarque(valeurExacte);
    if (!cible) return false;
    const boxes = Array.from(document.querySelectorAll('[role="combobox"]')).filter((el) => !DANS_ENTETE(el));
    for (const box of boxes) {
      if (!motif.test(labelCombobox(box))) continue;
      const val = String(box.value || box.getAttribute('data-choisi') || '').trim();
      if (val) return false;                          // déjà choisie (souvent par Leboncoin lui-même)
      const ecrivable = box.tagName === 'INPUT' && !box.readOnly;
      try { box.focus(); box.click(); } catch (_) {}
      if (ecrivable) setField(box, String(valeurExacte).trim());
      let opt = null;
      for (let i = 0; i < 10 && !opt; i++) {          // la liste filtrée arrive (≤ 1,5 s)
        await new Promise((r) => setTimeout(r, 150));
        opt = Array.from(document.querySelectorAll('[role="option"]')).find((o) => normMarque(o.textContent) === cible) || null;
      }
      if (opt) { try { opt.click(); } catch (_) {} return true; }
      if (ecrivable) setField(box, '');               // rien d'exact : on n'y laisse pas un texte libre
      try { box.blur(); } catch (_) {}
      return false;
    }
    return false;
  }
  // ── LA COULEUR (17 octobre). Leboncoin écrit ses couleurs en groupes
  //    (« Bleu / Ciel », « Gris / Anthracite », mesuré sur son dépôt). La couleur
  //    de la paire est celle que Vinted AFFICHE (`ad.couleur`, « Bleu ») : on ne
  //    clique que l'option dont le libellé, découpé sur « / », contient
  //    EXACTEMENT ce mot (« Bleu » ∈ « Bleu / Ciel »), jamais une ressemblance
  //    (« Bleu marine » ne prend pas « Bleu / Ciel »). Deux couleurs Vinted ⇒
  //    seule la première est cherchée. Rien d'exact ⇒ laissé vide (§5).
  function optionCouleurExacte(lib, cible) {
    const n = normMarque(lib); if (!n || !cible) return false;
    return n === cible || n.split('/').map((x) => x.trim()).includes(cible);
  }
  async function choisirCouleur(valeur) {
    const cible = normMarque(String(valeur || '').split('/')[0]);
    if (!cible) return false;
    const boxes = Array.from(document.querySelectorAll('[role="combobox"]')).filter((el) => !DANS_ENTETE(el));
    for (const box of boxes) {
      if (!/couleur|colou?r/.test(labelCombobox(box))) continue;
      const val = String(box.value || box.getAttribute('data-choisi') || '').trim();
      if (val) return false;
      try { box.focus(); box.click(); } catch (_) {}
      await new Promise((r) => setTimeout(r, 160));
      const opts = Array.from(document.querySelectorAll('[role="option"]')).filter((o) => optionCouleurExacte(o.textContent, cible));
      if (opts.length === 1) { try { opts[0].click(); } catch (_) {} return true; }
      try { box.blur(); } catch (_) {}              // aucune, ou deux options qui la portent : on ne choisit pas
      return false;
    }
    return false;
  }
  // On ne remplit ces menus qu'UNE fois par paire (l'observateur du formulaire
  // rappelle fillNow à chaque mutation — sans ça on ré-ouvrirait le menu en
  // boucle). Réinitialisé par « Re-remplir » (fillNowForce).
  let _composFaits = new Set(); let _composEnCours = false; let _essaisMarque = {};
  // (15 nov., 5.381) UN CRITÈRE SÛR REMPLACE LA PRÉDICTION DE LEBONCOIN. Leboncoin
  //   pré-remplit Univers et Type d'après la photo et le titre (sa prédiction) : une
  //   basket femme pouvait partir en « Homme ». Quand la fiche de VRM porte le critère
  //   (`ad.criteres`, tiré de la catégorie Vinted ou de SA réponse), on choisit l'option
  //   au libellé EXACT, même si le menu en montre déjà une autre. Pas d'option exacte ⇒
  //   rien (le menu garde ce qu'il avait) et la publication s'arrête (`criteresPasPoses`).
  const criteresPasPoses = (ad) => {
    const cr = ad && ad.criteres && typeof ad.criteres === 'object' ? ad.criteres : null;
    if (!cr) return grillePasPosee(ad);
    const cle = (q) => String(ad.id) + ':' + q;
    return [cr.univers && !_composFaits.has(cle('u')) ? 'Univers « ' + cr.univers + ' »' : '', cr.type && !_composFaits.has(cle('t')) ? 'Type « ' + cr.type + ' »' : ''].filter(Boolean).concat(grillePasPosee(ad));
  };
  // 5.662 (`lbcgrille`) : chaque critère de la grille de Leboncoin porté par la copie doit être POSÉ avant « Publier ».
  const grillePasPosee = (ad) => (ad && Array.isArray(ad.grille) ? ad.grille : []).filter((g) => g && g.champ && g.option && !_composFaits.has(String(ad.id) + ':g:' + g.cle)).map((g) => g.champ + ' « ' + g.option + ' »');
  async function choisirComposantSur(motif, valeurExacte) {
    const cible = String(valeurExacte || '').replace(/\s+/g, ' ').trim();
    if (!cible) return false;
    const n = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
    const boxes = Array.from(document.querySelectorAll('[role="combobox"]')).filter((el) => !DANS_ENTETE(el));
    for (const box of boxes) {
      if (!motif.test(labelCombobox(box))) continue;
      const val = String(box.value || box.getAttribute('data-choisi') || box.textContent || '').trim();
      if (n(val) === n(cible)) return true;            // déjà la bonne
      try { box.focus(); box.click(); } catch (_) {}
      await new Promise((r) => setTimeout(r, 160));
      const opts = Array.from(document.querySelectorAll('[role="option"]')).filter((o) => n(o.textContent) === n(cible));
      if (opts.length === 1) { try { opts[0].click(); } catch (_) {} return true; }
      try { box.blur(); } catch (_) {}
      // pas l'option dans CE menu (un autre au libellé voisin) : on essaie le suivant
    }
    return false;
  }
  async function remplirComposants(ad) {
    if (_composEnCours) return 0; _composEnCours = true;
    let k = 0;
    try {
      const cle = (q) => String(ad.id) + ':' + q;
      const cr = ad.criteres && typeof ad.criteres === 'object' ? ad.criteres : null;
      // UNIVERS et TYPE (capacité `lbccriteres`) : seulement depuis la fiche de VRM.
      if (cr && cr.univers && !_composFaits.has(cle('u')) && await choisirComposantSur(/univers|genre/, cr.univers)) { _composFaits.add(cle('u')); k++; }
      if (cr && cr.type && !_composFaits.has(cle('t')) && await choisirComposantSur(/type de chaussures|type de v[êe]tement|type|produit/, cr.type)) { _composFaits.add(cle('t')); k++; }
      // 5.662 (`lbcgrille`) : TOUS les critères de SA catégorie, lus dans la grille de Leboncoin (champ et option exacts).
      for (const g of (Array.isArray(ad.grille) ? ad.grille : []).slice(0, 40)) {
        if (!g || !g.cle || _composFaits.has(cle('g:' + g.cle))) continue;
        if (await choisirSurChampExact(g.champ, g.option)) { _composFaits.add(cle('g:' + g.cle)); k++; }
      }
      // POINTURE : sa taille Vinted (« 40.5 » → « 40,5 » côté Leboncoin) — ou la taille
      // TRADUITE par VRM dans la grille de Leboncoin (« L / 40 / 12 » ⇒ « 40 - L »).
      if (cr && cr.taille && !_composFaits.has(cle('p'))) { if (await choisirComposantSur(/pointure|taille|size/, cr.taille)) { _composFaits.add(cle('p')); k++; } }
      const taille = String(ad.taille || '').trim().replace('.', ',');
      if (taille && !_composFaits.has(cle('p')) && await choisirComposant(/pointure|taille|size/, taille)) { _composFaits.add(cle('p')); k++; }
      // ÉTAT : son état Vinted, par correspondance EXACTE. « Satisfaisant »
      // (Vinted) ≠ « État satisfaisant » (Leboncoin) : pas de correspondance
      // exacte ⇒ laissé vide, exprès.
      const etat = String(ad.etat || '').trim();
      if (etat && !_composFaits.has(cle('e')) && await choisirComposant(/[ée]tat|condition/, etat)) { _composFaits.add(cle('e')); k++; }
      // MARQUE : celle de Vinted, tapée puis choisie par correspondance EXACTE.
      const marque = String((cr && cr.marque) || ad.marque || '').trim();
      // Deux essais au plus : sans ça on retaperait la marque à chaque seconde
      // pendant 90 s sous ses doigts (une marque absente de la liste reste absente).
      if (marque && !_composFaits.has(cle('m')) && (_essaisMarque[cle('m')] = (_essaisMarque[cle('m')] || 0) + 1) <= 2
          && await choisirComposantRecherche(/marque|brand/, marque)) { _composFaits.add(cle('m')); k++; }
      // COULEUR : celle que Vinted affiche, sur une option exacte seulement.
      const couleur = String((cr && cr.couleur) || ad.couleur || '').trim();
      if (couleur && !_composFaits.has(cle('c')) && await choisirCouleur(couleur)) { _composFaits.add(cle('c')); k++; }
    } catch (_) {}
    _composEnCours = false;
    if (k) toast('👟 ' + k + ' menu' + (k > 1 ? 's' : '') + ' rempli' + (k > 1 ? 's' : '') + ' (pointure / état / marque / couleur)');
    return k;
  }
  // ── LA LIVRAISON — Julien, 23 sept. : « active la livraison quand tu
  //    republies » puis « pour mon cas c'était activé par défaut ». On GARANTIT
  //    donc que l'interrupteur maître d'envoi reste ACTIVÉ, sans jamais toucher
  //    au POIDS ni aux méthodes (Leboncoin garde ses valeurs par défaut, celles
  //    qu'il utilise déjà — un poids faux coûterait de l'argent, §3/§5).
  //    Sûr par construction : on n'agit QUE sur un contrôle au libellé
  //    clairement « livraison/envoi », et SEULEMENT s'il est ÉTEINT ; sinon
  //    on ne touche à rien (déjà activé, illisible, ou absent → no-op).
  const MOTS_LIV_MAITRE = /proposer\s+la\s+livraison|je\s+propose\s+la\s+livraison|activer\s+la\s+livraison|mode\s+d.envoi|^\s*livraison\s*$|^\s*envoi\s*$/i;
  function activerLivraison() {
    try {
      const cands = tousLesNoeuds('[role="switch"],[role="checkbox"],input[type="checkbox"]').filter(estDuDepot);
      for (const el of cands) {
        const g = (a) => { try { return (el.getAttribute && el.getAttribute(a)) || ''; } catch (_) { return ''; } };
        const lib = [libelleDe(el), g('aria-label'), String(el.textContent || '').slice(0, 60)].join(' ');
        if (!MOTS_LIV_MAITRE.test(lib)) continue;
        const ac = g('aria-checked');
        const connu = ac === 'true' || ac === 'false' || typeof el.checked === 'boolean';
        if (!connu) return 'illisible';                          // état inconnu → on ne touche pas
        const on = ac === 'true' || (ac === '' && el.checked === true);
        if (on) return 'deja';                                   // déjà activée (son défaut) → rien
        try { el.click(); } catch (_) {}                         // éteinte → on l'active (clic humain)
        return 'active';
      }
      return 'absent';
    } catch (_) { return 'absent'; }
  }
  // ── LA CATÉGORIE — mesuré au RENDU (capture d'écran de Julien, 20 sept.) :
  //    c'est des BOUTONS RADIO (« Mode > Chaussures », « Loisirs > Sport »,
  //    « Mode > Vêtements »), pas une liste. On clique celui qui correspond à sa
  //    catégorie (`ad.category`, « Chaussures » pour ses paires). Repli : la
  //    liste « Ou choisissez une autre catégorie » (un composant), au cas où
  //    aucune suggestion ne colle.
  // (28 oct., Julien : « la catégorie ne correspond peut-être pas exactement,
  // elle doit trouver celle qui correspond ».) Leboncoin propose 3 catégories
  // (« Mode > Chaussures », « Mode > Vêtements »…) et un champ « Ou choisissez
  // une autre catégorie ». On compare le DERNIER segment du libellé, EXACTEMENT
  // (« Chaussures » ≠ « Chaussures enfants ») ; sinon on cherche dans le champ et
  // on ne clique qu'une option au dernier segment exact. Rien d'exact ⇒ rien
  // n'est coché (l'annonce reste à compléter, et le bandeau le dit).
  const normCat = (t) => String(t || '').replace(/\s+/g, ' ').trim().toLowerCase();
  const dernierSegment = (t) => normCat(String(t || '').split('>').pop());
  let _catRecherche = 0;
  function choisirCategorie(ad) {
    // ⚠️ Plus de défaut « Chaussures » : catégorie inconnue ⇒ on ne coche RIEN,
    //    Leboncoin la propose (il la devine du titre) et l'utilisateur choisit.
    const cat = normCat(ad.category);
    if (!cat) return false;
    // (13 déc., lbc-categories) « Famille > Jeux & Jouets » : un nom que deux rubriques portent arrive avec SA
    // rubrique. On compare alors le libellé ENTIER (« Famille > Jeux & Jouets » ≠ « Loisirs > Jeux & Jouets ») ;
    // sans rubrique, le dernier segment exact, comme avant. On tape la feuille seule dans la recherche.
    const parts = cat.split('>').map((x) => x.trim()).filter(Boolean);
    const feuille = parts.length ? parts[parts.length - 1] : cat;
    const rubrique = parts.slice(0, -1).join(' > ');
    const plein = (t) => normCat(t).split('>').map((x) => x.trim()).filter(Boolean).join(' > ');
    const colle = (t) => dernierSegment(t) === feuille && (!rubrique || plein(t) === rubrique + ' > ' + feuille);
    const radios = Array.from(document.querySelectorAll('input[type="radio"],[role="radio"]')).filter((el) => !el.disabled && !DANS_ENTETE(el));
    for (const rb of radios) {
      let lab = (libelleDe(rb) || '');
      if (!lab) { const c = rb.closest('label,li,div,button'); if (c) { try { lab = (c.innerText || ''); } catch (_) {} } }
      if (colle(lab)) {
        if (rb.checked || rb.getAttribute('aria-checked') === 'true') return false;
        try { rb.click(); } catch (_) {}
        return true;
      }
    }
    // Aucune suggestion exacte : le champ de recherche de catégorie (une fois
    // tapé, on regarde les options à chaque passage du minuteur, 20 s au plus).
    const champs = Array.from(document.querySelectorAll('input[type="text"],input[type="search"],input:not([type])')).filter((el) => !el.disabled && !DANS_ENTETE(el) && /cat[ée]gorie/i.test(((libelleDe(el) || '') + ' ' + (el.placeholder || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.name || ''))));
    const ch = champs[0];
    if (!ch) return false;
    const opts = Array.from(document.querySelectorAll('[role="option"],[role="listbox"] li,[role="menuitem"]')).filter((o) => !DANS_ENTETE(o) && colle(o.innerText || o.textContent));
    if (opts.length === 1) { try { opts[0].click(); } catch (_) {} return true; }
    if (opts.length > 1) return false;          // deux options au même nom : on ne tranche pas
    if (normCat(ch.value) !== feuille && Date.now() - _catRecherche > 20000) {
      _catRecherche = Date.now();
      try { ch.focus(); setField(ch, String(ad.category).split('>').pop().trim()); } catch (_) {}
    }
    return false;
  }

  // ⚠️⚠️ JAMAIS « Publier » — on n'AVANCE que d'une étape (§3/§5 : aucune
  //    publication à l'aveugle). On n'accepte QUE « Continuer »/« Suivant », et
  //    on écarte tout bouton qui publie, dépose, valide, paye ou finalise.
  const BTN_PUBLIER = /publier|d[ée]poser|mettre en ligne|payer|valider|confirmer|finaliser|en ligne/i;
  const BTN_AVANCER = /continuer|suivant|[ée]tape suivante/i;
  function cliquerContinuer() {
    // ⚠️⚠️ ARGENT (17 oct., Julien : « elle active le booster automatiquement »).
    //   L'étape des options payantes n'est JAMAIS franchie par « Continuer » :
    //   seul `publierSansBooster` y agit, après avoir VÉRIFIÉ qu'aucune option
    //   n'est active. Avant, l'enchaînement des étapes y cliquait « Continuer »
    //   comme ailleurs — une option active (pré-cochée, ou cochée par erreur)
    //   partait alors vers le paiement.
    if (estEtapePublication()) return false;
    const btns = Array.from(document.querySelectorAll('button,[role="button"],input[type="submit"],a[role="button"]')).filter((el) => !DANS_ENTETE(el));
    for (const b of btns) {
      const t = (((b.innerText || b.value || '') + ' ' + (b.getAttribute('aria-label') || '')) || '').trim();
      if (!t) continue;
      if (BTN_PUBLIER.test(t)) continue;              // ⚠️ on ne publie jamais tout seul
      if (PRIX_ARGENT.test(t)) continue;              // ⚠️ un bouton qui porte un prix ou un boost : jamais
      if (NOM_BOOST.test(t)) continue;                // ⚠️ un bouton qui NOMME une option payante (« … et mettre en avant », « Urgent ») : jamais
      if (BTN_AVANCER.test(t)) {
        if (b.disabled || b.getAttribute('aria-disabled') === 'true') return false;
        try { b.click(); } catch (_) {}
        return true;
      }
    }
    return false;
  }
  // Enchaîne les étapes tout seul : après avoir rempli ce qu'on peut, on clique
  // « Continuer ». Une fois par étape (signature), quelques essais puis on cède —
  // si ça n'avance pas, c'est qu'un champ OBLIGATOIRE qu'on ne devine pas manque
  // (ex. Univers/Type) : on le DIT plutôt que de tourner en rond.
  let _avanceFaite = new Set(); const _avanceEssais = {}; let _avanceEnCours = false;
  async function avancer() {
    // Une étape qui porte un champ photo n'avance pas avant que les photos soient
    // POSÉES (elles peuvent mettre 45 s à revenir du détourage).
    const photosAttendues = () => photosEnCours || (!photosFaites && champsFichier().length > 0);
    if (_avanceEnCours || photosAttendues()) return; const sig = derniereEtape; if (!sig || _avanceFaite.has(sig)) return;
    const n = (_avanceEssais[sig] = (_avanceEssais[sig] || 0) + 1);
    if (n > 4) {
      if (n === 5) {
        // 5.182 : l'app le dit AUSSI, en nommant le champ (libellé de Leboncoin).
        champManquant = champsObligatoiresVides();
        toast('⚠️ ' + (champManquant.length ? champManquant.join(', ') + ' : à choisir' : 'Un champ obligatoire reste à choisir (ex. Univers)') + ' — fais-le, je continue');
        direProgres();
      }
      return;
    }
    _avanceEnCours = true;
    try { await attendre(1100); if (!photosAttendues() && cliquerContinuer()) { _avanceFaite.add(sig); champManquant = null; toast('→ étape suivante'); } } catch (_) {}
    _avanceEnCours = false;
  }
  // ══════════════════════════════════════════════════════════════════════════
  // PUBLIER — SANS BOOSTER (Julien, 20 sept. : « c'est toi qui appuies sur
  // publier sans booster, ça me dérange pas »). C'est SA décision d'owner.
  // ⚠️⚠️ LE BOOST = DE L'ARGENT. La seule erreur pire qu'un clic manuel serait de
  //   cocher un boost. Mesuré (`lbc_recon.etapes`) : l'étape options ne porte que
  //   des CASES À COCHER de boost (gallery, daily_bump, sub_toplist, urgent…),
  //   toutes inspectables. La garantie « sans booster » est donc SÛRE :
  //   1) on DÉCOCHE toute option payante ; s'il en reste une cochée → on NE
  //      publie pas (on le dit) ;
  //   2) on clique un bouton de publication GRATUITE — jamais un bouton qui porte
  //      un PRIX (€ / 9,90) ni « booster/remonter/payer/premium/pack/option ».
  //   Au pire (bouton introuvable, forme inconnue) : rien n'est cliqué, il publie
  //   à la main — jamais un faux, jamais une dépense.
  // ⚠️ Une option payante se reconnaît à son NOM (mesuré : gallery, gallery30,
  //   daily_bump, daily_bump30, sub_toplist, urgent) OU à un PRIX dans son
  //   libellé (« Pendant 7 jours 7 € ») — une case, un radio ou un interrupteur.
  //   Une case DANS un interrupteur déjà compté n'est comptée qu'une fois (sinon
  //   on la cliquait deux fois : décochée puis recochée).
  // ⚠️ Revue du 19 oct. (rouge sur l'avant, `audit-argent-lbc.cjs`) : « EUR »
  //   n'était pas un prix (« Publier (2 EUR) » passait), « mettre en avant » non
  //   plus, et `\bà la une\b` ne pouvait JAMAIS matcher (« à » n'est pas un
  //   caractère de mot pour `\b` : il fallait une lettre collée devant).
  const PRIX_ARGENT = /€|\beuros?\b|\beur\b|\d[.,]\d{2}\b|booster|boost|remont|payer|paiement|premium|\bpack\b|(?:^|[^a-zà-ÿ])[àa] la une|mise en avant|mettre en avant/i;
  const NOM_BOOST = /(gallery|galerie|bump|remont|toplist|top.?liste|urgent|boost|mise en avant|mettre en avant|premium|\bpack\b|photos?\s*suppl|[àa] la une|logo)/i;
  function optionsBoost() {
    // ⚠️ 19 oct. : une option peut aussi être un INTERRUPTEUR `aria-pressed` (un
    //   bouton) — restée allumée, elle passait inaperçue et la publication partait
    //   avec elle (rouge sur l'avant, cas F).
    const tous = Array.from(document.querySelectorAll('input[type="checkbox"],input[type="radio"],[role="checkbox"],[role="switch"],[role="radio"],[aria-pressed]')).filter((cb) => {
      if (DANS_ENTETE(cb)) return false;
      if (cb.closest && cb.closest('#vrm-lbc-banner,#vrm-badge,[data-vrm]')) return false;
      const nom = ((cb.name || cb.getAttribute('name') || '') + ' ' + (cb.id || '') + ' ' + (cb.getAttribute('aria-label') || '')).toLowerCase();
      const lib = String(libelleDe(cb) || (cb.hasAttribute('aria-pressed') ? (cb.innerText || cb.textContent || '') : '') || '');
      if (NOM_BOOST.test(nom) || NOM_BOOST.test(lib)) return true;
      // Un choix qui porte un PRIX est payant (sauf « 0 € » / « gratuit ») —
      // SEULEMENT sur l'étape des options (mesurée : `/deposer-une-annonce/options`).
      // Ailleurs, un prix est celui d'un mode de livraison : on n'y touche pas.
      if (!/\/options(\/|$)/.test(location.pathname)) return false;
      return /€|\beuros?\b/i.test(lib) && !/\b0(?:[.,]00)?\s*€|gratuit|sans option|aucune option/i.test(lib);
    });
    return tous.filter((cb) => !(cb.tagName === 'INPUT' && cb.parentElement && tous.some((o) => o !== cb && o.tagName !== 'INPUT' && o.contains(cb))));
  }
  const estCoche = (cb) => {
    if (cb.tagName === 'INPUT') return !!cb.checked || cb.getAttribute('aria-checked') === 'true';
    if (cb.getAttribute('aria-checked') === 'true' || cb.getAttribute('aria-pressed') === 'true') return true;
    const inp = cb.querySelector && cb.querySelector('input[type="checkbox"],input[type="radio"]');
    return !!(inp && inp.checked);
  };
  // Le choix GRATUIT d'un groupe de radios (« Sans option », « Gratuit »), s'il existe.
  function radioGratuit() {
    if (!/\/options(\/|$)/.test(location.pathname)) return null;   // jamais « gratuit » d'un mode de livraison
    return Array.from(document.querySelectorAll('input[type="radio"],[role="radio"]')).find((r) => {
      if (DANS_ENTETE(r)) return false;
      const lib = String(libelleDe(r) || r.getAttribute('aria-label') || '');
      return /sans option|aucune option|gratuit|\b0(?:[.,]00)?\s*€/i.test(lib) && !NOM_BOOST.test(lib);
    }) || null;
  }
  // Le bouton de publication est-il celui d'une OPTION (dans sa carte) ? Le plus
  // petit bloc qui le contient et contient aussi une option payante ne doit en
  // contenir qu'UNE pour être une carte d'option — alors c'est « ajouter cette
  // option », jamais « publier ».
  function dansCarteOption(b, opts) {
    let el = b.parentElement;
    for (let i = 0; el && i < 6; i++, el = el.parentElement) {
      const n = opts.filter((o) => el.contains(o)).length;
      if (n === 1) return true;
      if (n > 1) return false;
    }
    return false;
  }
  async function publierSansBooster() {
    // 0) (19 oct.) le prix affiché doit être celui de VRM, et on ne publie
    //    qu'UNE fois par onglet : une page rechargée après le clic (sans
    //    confirmation) recliquait — une seconde publication (rouge sur l'avant).
    const prixKO = prixRefus(pending);
    if (prixKO) return { ok: false, raison: prixKO };
    // (15 nov., 5.381) un critère sûr de la fiche que la page n'a pas pris (Univers, Type) :
    //   on ne publie pas une annonce que Leboncoin aurait classée autrement — il le choisit.
    const pasPoses = criteresPasPoses(pending);
    if (pasPoses.length) return { ok: false, raison: pasPoses.join(' et ') + ' : pas trouvé sur Leboncoin — rien n\'est publié, choisis-le et publie toi-même, sans booster' };
    const cleClic = 'vrmPublieClique:' + String(pending && pending.id);
    let dejaClique = true;
    try { dejaClique = !!sessionStorage.getItem(cleClic); } catch (_) { dejaClique = true; }   // pas su ⇒ on ne clique pas
    if (dejaClique) return { ok: false, raison: `j'ai déjà cliqué « Publier » pour ${(globalThis.VRM_MOTS ? globalThis.VRM_MOTS.mots() : {}).ce || 'cet article'} dans cet onglet — vérifie dans Mes annonces ; je ne reclique jamais (une seconde publication est pire)` };
    // 1) décocher toute option payante — une à une, en vérifiant.
    const radio = radioGratuit();
    if (radio && !estCoche(radio)) { try { radio.click(); } catch (_) {} }
    for (const cb of optionsBoost()) {
      if (!estCoche(cb)) continue;
      if (cb.tagName !== 'INPUT' && (cb.getAttribute('role') === 'radio')) continue;   // un radio ne se décoche pas : le choix gratuit l'a fait
      try { cb.click(); } catch (_) {}
      await attendre(120);
    }
    await attendre(450);
    // ⚠️ Deux lectures à 300 ms d'intervalle : une option que React recoche
    //   après notre clic ne doit pas passer entre les deux.
    if (optionsBoost().some(estCoche)) return { ok: false, raison: 'une option payante est encore active — rien n\'est publié : publie toi-même, sans booster' };
    await attendre(300);
    const opts = optionsBoost();
    if (opts.some(estCoche)) return { ok: false, raison: 'une option payante est encore active — rien n\'est publié : publie toi-même, sans booster' };
    // 2) le bouton de publication GRATUITE — et SEULEMENT lui.
    // ⚠️ Plus de « bouton le plus bas » deviné : il a cliqué des boutons qui
    //   AJOUTAIENT une option. On ne clique qu'un bouton dont le libellé dit
    //   publier/déposer/mettre en ligne/continuer sans option, ou « Continuer »
    //   quand AUCUNE option n'est active (vérifié deux fois ci-dessus) — jamais
    //   un bouton à prix, jamais un bouton dans la carte d'une option.
    const PUBLIER = /publier|d[ée]poser\s+(?:mon|l)|d[ée]poser l['’]annonce|mettre en ligne|valider\s+(?:mon|l['’])\s*annonce|continuer sans|sans option/i;
    const CONTINUER = /^\s*(continuer|suivant|valider)\s*$/i;
    const NEG = /annuler|retour|pr[ée]c[ée]dent|revenir|\bback\b|supprim|brouillon|plus tard|aper[çc]u|pr[ée]visualis|ajouter|s[ée]lectionner|choisir/i;
    const libBtn = (b) => (((b.innerText || b.value || '') + ' ' + (b.getAttribute('aria-label') || '')) || '').replace(/\s+/g, ' ').trim();
    const actif = (b) => !b.disabled && b.getAttribute('aria-disabled') !== 'true' && !!libBtn(b);
    const NOTRE_UI = (el) => !!el.closest('#vrm-lbc-banner,#vrm-badge,[data-vrm]');
    const btns = Array.from(document.querySelectorAll('button,[role="button"],input[type="submit"],a[role="button"]')).filter((el) => !DANS_ENTETE(el) && !NOTRE_UI(el));
    // ⚠️ 19 oct. : un bouton qui NOMME une option payante (« Publier avec le logo
    //   Urgent ») l'AJOUTE — même sans prix écrit. Jamais cliqué (rouge sur l'avant).
    const sur = (b) => actif(b) && !PRIX_ARGENT.test(libBtn(b)) && !NOM_BOOST.test(libBtn(b)) && !NEG.test(libBtn(b)) && !dansCarteOption(b, opts);
    const publier = btns.find((b) => sur(b) && PUBLIER.test(libBtn(b))) || btns.find((b) => sur(b) && CONTINUER.test(libBtn(b))) || null;
    if (!publier) return { ok: false, raison: 'je n\'ai pas trouvé de bouton de publication gratuite sur cette étape — rien n\'est cliqué, publie toi-même, sans booster' };
    // Dernière vérification, au moment même du clic.
    if (optionsBoost().some(estCoche)) return { ok: false, raison: 'une option payante s\'est activée — rien n\'est publié' };
    const prixKO2 = prixRefus(pending);
    if (prixKO2) return { ok: false, raison: prixKO2 };
    try { sessionStorage.setItem(cleClic, String(Date.now())); } catch (_) { return { ok: false, raison: 'je ne peux pas retenir le clic dans cet onglet — rien n\'est publié : publie toi-même, sans booster' }; }
    try { publier.click(); } catch (_) {}
    return { ok: true, bouton: libBtn(publier).slice(0, 40) };
  }
  // On est à l'étape de publication quand l'étape des boosts (cases mesurées) est
  // là : c'est la dernière, tout le reste a été rempli pour y arriver.
  const estEtapePublication = () => optionsBoost().length > 0;
  function fillNow(ad) {
    let n = 0;
    // 5.182 : un champ corrigé dans la fiche de VRM est posé (borné) ; sinon la
    //    règle d'avant (on ne remplit que le vide).
    if (ad.titreEdite ? poserFiche('titre', findField([/titre|title|subject|proposez/]), ad.title)
      : setIfEmpty(findField([/titre|title|subject|proposez/]), ad.title)) n++;
    { const d = ad.descriptionEditee ? poserDescriptionFiche(ad) : poserDescription(ad); if (d.fait || d.ref) n++; }   // jamais d'écrasement hors fiche ; la réf est garantie
    if (ad.prixEdite ? poserPrixFiche(ad.price) : poserPrix(ad.price, true)) n++;   // §11 : le prix a UNE règle, une seule
    poserLocalisation(ad);
    if (setIfEmpty(findField([/référ|referen|\bref\b|\bsku\b|identifiant|code.?article|numéro.?article/]), refAd(ad))) n++;
    // ⚠️ « ça ne met pas la catégorie ni le reste » (Julien, 13 septembre). Les
    //    listes déroulantes ne sont pas des `input` : `findField` ne les voyait
    //    même pas. `choisirListe` couvre le cas d'un `<select>` natif (repli),
    //    `remplirComposants` (async, ci-dessous) couvre les COMPOSANTS React —
    //    la vraie forme mesurée sur son dépôt. On ne choisit QUE si une option
    //    correspond VRAIMENT — sinon on laisse vide (une catégorie fausse fait
    //    plus de mal que pas de catégorie, leçon eBay).
    if (ad.category && choisirListe([/cat[ée]gorie|category|rubrique/], [ad.category])) n++;
    if (choisirListe([/[ée]tat|condition|state/], [ad.etat])) n++;
    if (choisirListe([/marque|brand/], [ad.marque])) n++;
    if (choisirListe([/pointure|taille|size/], [ad.taille])) n++;
    // La CATÉGORIE — des boutons RADIO (« Mode > Chaussures »…), mesuré au rendu.
    if (choisirCategorie(ad)) n++;
    // Les menus React (pointure, état) — sans bloquer le comptage synchrone.
    remplirComposants(ad);
    if (activerLivraison() === 'active') n++;   // garantir l'envoi activé (son défaut)
    noterPrixPage(ad);                          // 19 oct. : ce que le champ GARDE, jugé contre le prix de VRM
    // Puis on enchaîne l'étape : clic « Continuer » (JAMAIS « Publier »).
    avancer();
    return n;
  }
  // Une liste déroulante : on ne prend une option que si son libellé contient
  // vraiment ce qu'on cherche. Aucune approximation, aucun « premier de la
  // liste » — laisser vide est toujours préférable à choisir faux (§5).
  function choisirListe(motifs, valeurs) {
    const sels = Array.from(document.querySelectorAll('select')).filter((el) => !el.disabled && !DANS_ENTETE(el));
    for (const m of motifs) {
      for (const el of sels) {
        const lab = (el.labels && el.labels[0] && el.labels[0].innerText) || '';
        const hay = ((el.name || '') + ' ' + (el.id || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + lab).toLowerCase();
        if (!m.test(hay)) continue;
        if (String(el.value || '').trim()) return false;          // déjà choisi : on ne touche pas
        for (const v of (valeurs || [])) {
          const cible = String(v || '').trim().toLowerCase();
          if (!cible) continue;
          const opt = Array.from(el.options || []).find((o) => {
            const t = String(o.textContent || '').trim().toLowerCase();
            return t === cible || (t.length > 2 && cible.includes(t)) || (cible.length > 2 && t.includes(cible));
          });
          if (opt) {
            el.value = opt.value;
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          }
        }
        return false;                                             // trouvé le champ, aucune option qui colle
      }
    }
    return false;
  }
  // On ne remplit QUE les champs vides : sinon, a chaque passage, on effacerait
  // ce que tu viens de corriger a la main.
  function setIfEmpty(el, val) {
    if (!el || !val) return false;
    if (String(el.value || '').trim()) return false;
    return setField(el, val);
  }
  // ── 5.182 : LA FICHE DE L'APP ─────────────────────────────────────────────
  // Un champ CORRIGÉ dans VRM (titre, description, prix) est posé même si
  // Leboncoin y a déjà écrit quelque chose : c'est son choix explicite, fait
  // dans la fiche. Au plus 3 fois par champ — Leboncoin réécrit parfois sa
  // description à une étape suivante ; au-delà, c'est quelqu'un qui corrige sur
  // la page, et on le laisse faire (on n'entre pas en lutte avec lui).
  const _posesFiche = {};
  function poserFiche(cle, el, val) {
    if (!el || val == null || String(val) === '') return false;
    if (String(el.value || '') === String(val)) return true;      // déjà en place
    const n = (_posesFiche[cle] = (_posesFiche[cle] || 0) + 1);
    if (n > 3) return false;
    return setField(el, String(val));
  }
  function poserPrixFiche(euros) {
    const el = document.querySelector('input[name="price_cents"]') || document.querySelector('input[name="price"]') || findField([/prix|price|montant/]);
    if (!el) return false;
    const voulu = Number(String(euros).replace(',', '.'));
    const garde = Number(String(el.value || '').replace(/\s/g, '').replace(',', '.'));
    if (isFinite(voulu) && isFinite(garde) && String(el.value || '').trim() && garde === voulu) return true;
    const n = (_posesFiche.prix = (_posesFiche.prix || 0) + 1);
    if (n > 3) return false;
    return poserPrix(euros, false);
  }
  // La description corrigée dans la fiche : posée telle quelle (elle porte déjà
  // la référence — la règle partagée l'y remet si besoin) ; si on a cédé la
  // place, la règle d'avant garantit au moins la référence.
  function poserDescriptionFiche(ad) {
    const el = findField([/description|texte|body|détail|detail/]);
    if (!el) return { trouve: false, fait: false, garde: false, ref: false };
    if (poserFiche('description', el, ad.description)) return { trouve: true, fait: true, garde: false, ref: true };
    return poserDescription(ad);
  }
  // Les champs OBLIGATOIRES encore vides de l'étape (libellé marqué « * », ou
  // `required`/`aria-required`). Des LIBELLÉS de Leboncoin, jamais un contenu
  // saisi — c'est ce que l'app affiche (« Univers* reste à choisir »).
  function champsObligatoiresVides() {
    const out = [];
    try {
      for (const el of tousLesNoeuds('input, textarea, select')) {
        if (!estDuDepot(el) || el.type === 'file' || el.type === 'radio' || el.type === 'checkbox' || el.disabled) continue;
        const lib = String(libelleDe(el) || el.getAttribute('placeholder') || '').replace(/\s+/g, ' ').trim();
        const requis = el.required || el.getAttribute('aria-required') === 'true' || /\*\s*$/.test(lib);
        if (!requis || String(el.value || '').trim()) continue;
        const nom = lib.replace(/\s*\*\s*$/, '').trim();
        if (nom && out.indexOf(nom) < 0) out.push(nom);
        if (out.length >= 5) break;
      }
    } catch (_) {}
    return out;
  }
  // La description : Leboncoin l'écrit PARFOIS lui-même (Julien, 19 sept.). On ne
  // l'écrase JAMAIS — mais la référence VRM-{n°} doit y être : c'est elle qui
  // relie l'annonce à la paire, sans rapprochement par titre (§5). Sinon
  // « vendue sur Vinted → retire-la » ne reconnaît plus l'annonce.
  //  • champ VIDE → on met la description complète (elle porte déjà la réf) ;
  //  • champ DÉJÀ REMPLI (Leboncoin ou lui) → on GARDE son texte et on ajoute la
  //    réf à la fin, UNE seule fois (jamais un doublon).
  // Rend { fait, garde, ref } pour que le bandeau dise ce qui s'est passé.
  // 5.640 (`lbcrepubseul`) : la référence VRM de la fiche — jamais « VRM- » sans N° (une copie Leboncoin peut ne pas en avoir).
  function refAd(ad) { return String((ad && ad.ref) || (ad && String(ad.numero || '').trim() ? 'VRM-' + String(ad.numero).trim() : '')); }
  function poserDescription(ad) {
    const el = findField([/description|texte|body|détail|detail/]);
    if (!el) return { trouve: false, fait: false, garde: false, ref: false };
    const ref = refAd(ad);
    const actuel = String(el.value || '');
    if (!ref) return actuel.trim() ? { trouve: true, fait: false, garde: true, ref: false } : { trouve: true, fait: setField(el, ad.description), garde: false, ref: false };   // 5.640 : une annonce sans N° (copie Leboncoin) — aucune « VRM- » inventée
    if (!actuel.trim()) { const ok = setField(el, ad.description); return { trouve: true, fait: ok, garde: false, ref: /VRM-(?:[A-Z]{1,3})?\d/i.test(ad.description) }; }
    // La réf ENTIÈRE, jamais un morceau : « VRM-12 » n'est pas dans « VRM-125 ».
    const dejaRef = new RegExp(ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![0-9A-Z])', 'i').test(actuel);
    if (dejaRef) return { trouve: true, fait: false, garde: true, ref: true };
    const ok = setField(el, actuel.replace(/\s+$/, '') + '\n\nRéférence : ' + ref);
    return { trouve: true, fait: false, garde: true, ref: ok };
  }
  function banner() {
    let el = document.getElementById('vrm-lbc-banner');
    if (!el) {
      el = document.createElement('div');
      el.id = 'vrm-lbc-banner';
      if (globalThis.VRM_UI) globalThis.VRM_UI.habiller(el, 'bandeau'); else el.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:2147483646;max-width:300px;background:#10141B;color:#E8ECF2;border:1px solid #1E2530;border-radius:12px;padding:12px 14px;font:12px/1.5 -apple-system,system-ui,sans-serif;box-shadow:0 1px 2px rgba(0,0,0,.35),0 16px 40px rgba(0,0,0,.36)';   // 5.406 : la feuille commune (vrm-ui.js)
      document.documentElement.appendChild(el);
    }
    // 29 déc. (revue ext-panneau) : UNE phrase visible (ce qui compte : la publication, sinon « Reprendre », sinon les photos),
    //   le détail sous « Pourquoi ? » ; dans la langue de l'écran (VRM_UI.T, clés `lb29_*`) ; ni émoji, ni orange, ni vert.
    const UIb = globalThis.VRM_UI, FRb = !UIb || typeof UIb.langue !== 'function' || UIb.langue() === 'fr';
    const TB = (k, fr, v) => { if (!FRb && UIb.MOTS && UIb.MOTS[k]) return UIb.T(k, v); let t = fr; for (const x of Object.keys(v || {})) t = t.split('{' + x + '}').join(String(v[x])); return t; };
    const pas = (n, k1, kn, fr1, frn, v) => (Number(n) === 1 ? TB(k1, fr1, v) : TB(kn, frn, v));
    const dt = (r) => (FRb ? raisonDetourage(r) : TB({ studio: 'lb29_dt_studio', 'pas-une-photo': 'lb29_dt_pas_photo', 'trop-lourde': 'lb29_dt_lourde' }[r] || 'lb29_dt_studio', raisonDetourage(r)));
    const ph = [];
    let phTete = '';
    if (photosEtat) {
      if (photosEtat.n > 0) {
        // On dit ce qu'on SAIT : « attachées » quand on a pu compter les vignettes, sinon « envoyées » + vérifie (les vignettes
        // de Leboncoin ne sont pas comptables de l'extérieur — mesuré le 20 sept.).
        phTete = photosEtat.confirmees != null
          ? TB('lb29_ph_conf', 'Photos attachées : {k}/{n}.', { k: photosEtat.confirmees, n: photosEtat.total })
          : TB('lb29_ph_env', 'Photos envoyées au formulaire : {n}. Vérifie qu’elles y sont toutes.', { n: photosEtat.envoyees });
        if (photosEtat.rates) ph.push(TB('lb29_ph_rates', 'Illisibles : {n}.', { n: photosEtat.rates }));
        if (photosEtat.detourees) ph.push(TB('lb29_ph_det', 'Détourées : {n} (ton fond).', { n: photosEtat.detourees }));
        if (photosEtat.detourageRaison && !(photosEtat.detourees && photosEtat.detourageRaison === 'pas-une-photo')) ph.push(TB('lb29_ph_fond', 'Fond d’origine gardé : {r}.', { r: dt(photosEtat.detourageRaison) }));
        if (photosEtat.total <= 6) ph.push(TB('lb29_ph_peu', 'Seules {n} photos sont captées de Vinted : rouvre l’annonce sur Vinted (extension à jour) pour les avoir toutes.', { n: photosEtat.total }));
      } else phTete = TB('lb29_ph_aucune', 'Aucune photo attachée : {r}.', { r: photosEtat.raison || TB('lb29_raison_inconnue', 'raison inconnue') });
    } else phTete = TB('lb29_ph_attente', 'J’attache les photos dès que l’étape photo s’affiche.');
    const arrete = pendingArrete && !(publieEtat && publieEtat.ok);
    const pqOuvert = !!(el.querySelector('[data-lbc-pourquoi]') || {}).open;   // SON « Pourquoi ? » ouvert le reste
    // Statut de PUBLICATION : ce qui compte, dit clairement.
    const tete = publieEtat
      ? (publieEtat.ok
          ? (publieEtat.attente ? TB('lb29_pub_attente', 'Publication envoyée sans booster : j’attends la confirmation de Leboncoin.') : TB('lb29_pub_ok', 'Publiée sans booster.'))
          : TB('lb29_pub_non', 'Je n’ai pas publié : {r}.', { r: publieEtat.raison || TB('lb29_a_faire', 'à faire toi-même') }))
      : arrete ? TB('lb29_reprendre_t', 'Le dépôt se fait en étapes : si une nouvelle étape s’affiche, touche « Reprendre ».') : phTete;
    const detail = [
      pas(pendingDone, 'lb29_champs_1', 'lb29_champs_n', '1 champ rempli.', '{n} champs remplis.', { n: pendingDone }) + ' ' + TB('lb29_categorie', 'Catégorie : {c}.', { c: pending.category || '—' }),
      ...(tete === phTete ? [] : [phTete]), ...ph,
      ...(publieEtat && arrete ? [TB('lb29_reprendre_t', 'Le dépôt se fait en étapes : si une nouvelle étape s’affiche, touche « Reprendre ».')] : []),
      TB('lb29_pied', 'VRM remplit tout et publie sans booster (aucune option payante). Tu peux relire avant que ça parte.'),
    ];
    poserHtml(el,
      '<div style="font-weight:700;font-size:13px;margin-bottom:3px">N°' + esc(String(pending.numero || '?')) + ' — ' + esc(String(pending.title || '').slice(0, 46)) + '</div>' +
      '<div data-lbc-tete style="font-weight:600">' + esc(tete) + '</div>' +
      '<details data-lbc-pourquoi style="margin-top:6px"' + (pqOuvert ? ' open' : '') + '><summary style="cursor:pointer;opacity:.75">' + esc(TB('lb29_pourquoi', 'Pourquoi ?')) + '</summary>' +
      detail.map((x) => '<div style="opacity:.75;margin-top:3px">' + esc(x) + '</div>').join('') + '</details>' +
      '<div style="display:flex;gap:6px;margin-top:9px">' +
      (arrete
        ? '<button id="vrm-refill" style="flex:1;border:1px solid currentColor;background:transparent;color:inherit;border-radius:9px;padding:7px;font-size:11.5px;font-weight:600;cursor:pointer">' + esc(TB('lb29_reprendre', 'Reprendre')) + '</button>'
        : '') +
      '<button id="vrm-close" title="' + esc(TB('lb29_fermer', 'Fermer')) + '" aria-label="' + esc(TB('lb29_fermer', 'Fermer')) + '" style="border:1px solid currentColor;background:transparent;color:inherit;opacity:.75;border-radius:9px;padding:7px 11px;font-size:11.5px;cursor:pointer">✕</button>' +
      '</div>');
    // 20 octobre (iPhone, Orion · Firefox Android) : AU DOIGT, le bandeau tient
    // dans l'écran (390 px) et ses boutons font 44 px — à la souris, rien ne change.
    let auDoigt = false;
    try { auDoigt = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches && window.matchMedia('(hover: none)').matches); } catch (_) { auDoigt = false; }
    if (auDoigt) {
      el.style.maxWidth = 'calc(100vw - 32px)';
      el.style.right = '16px';
      el.style.fontSize = '13px';
      for (const b of el.querySelectorAll('button')) { b.style.minHeight = '44px'; b.style.minWidth = '44px'; b.style.fontSize = '13px'; }
    }
    const refill = el.querySelector('#vrm-refill');
    if (refill) refill.onclick = reprendre;
    // Fermer le bandeau, c'est laisser tomber CE dépôt : l'app doit le savoir
    // (sinon son bouton reste « Publication en cours… » pendant 15 min).
    el.querySelector('#vrm-close').onclick = () => {
      clearInterval(pendingTimer); el.remove();
      if (pending) send({ action: 'depotArrete', id: pending.id, raison: 'bandeau-ferme' });
      send({ action: 'setPending', ad: null });
    };
  }
  // « ↻ Reprendre » — ici, ou depuis l'app (« Réessayer » sur un dépôt arrêté :
  // le service worker remet cet onglet devant et nous le demande).
  function reprendre() {
    if (!pending) return;
    pendingDone = fillNowForce(pending);
    pendingArrete = false; pendingTries = 0; publieFait = false; publieEtat = null; champManquant = null;
    send({ action: 'depotRepris', id: pending.id });
    // « Reprendre » rend ses essais à l'enchaînement des étapes (sinon une étape
    // tentée 4 fois pendant le détourage resterait bloquée pour toujours).
    for (const k of Object.keys(_avanceEssais)) delete _avanceEssais[k];
    clearInterval(pendingTimer);
    pendingTimer = setInterval(() => {
      pendingTries++;
      const n2 = fillNow(pending);
      if (n2 > pendingDone) { pendingDone = n2; banner(); }
      direProgres();
      if (!photosFaites && champsFichier().length) lancerPhotos();
      if (!publieFait && !cliqueFait && pending.publier !== false && estEtapePublication() && photosPretes()) {
        publieFait = true;
        publierSansBooster().then((r) => { if (r && r.ok) cliqueFait = true; publieEtat = r && r.ok ? Object.assign({ attente: true, t: Date.now() }, r) : r; banner(); direProgres(); });
      }
      if (pendingTries > 90) { clearInterval(pendingTimer); pendingArrete = true; send({ action: 'depotArrete', id: pending.id, raison: 'arret' }); banner(); }
    }, 1000);
    banner();
  }
  function fillNowForce(ad) {
    let n = 0;
    if (setField(findField([/titre|title|subject/]), ad.title)) n++;
    // « Reprendre » rend ses essais aux champs de la fiche (au cas où on serait revenu en arrière).
    for (const k of Object.keys(_posesFiche)) delete _posesFiche[k];
    { const d = ad.descriptionEditee ? poserDescriptionFiche(ad) : poserDescription(ad); if (d.fait || d.ref) n++; }   // même face à « Re-remplir » : on n'écrase pas l'auto-description de Leboncoin (sauf celle corrigée dans la fiche)
    if (poserPrix(ad.price)) n++;   // §11 : la même règle de prix que partout
    _villeFaite = ''; poserLocalisation(ad);
    if (refAd(ad) && setField(findField([/référ|referen|\bref\b|\bsku\b|identifiant|code.?article|numéro.?article/]), refAd(ad))) n++;
    if (choisirCategorie(ad)) n++;
    // « Re-remplir » relance aussi les menus React et l'enchaînement d'étape
    // (on oublie qu'on les a déjà faits, au cas où on serait revenu en arrière).
    _composFaits = new Set(); _essaisMarque = {}; remplirComposants(ad);
    if (activerLivraison() === 'active') n++;
    _avanceFaite = new Set(); avancer();
    return n;
  }

  // Le démarrage : capter, et — sur une page de dépôt lancée depuis l'APP —
  // remplir et publier. Plus de panneau ni de liste à charger (5.130).
  function demarrer() {
    autoPrefill();
    captureLbcListings();
    captureDepositForm();
  }
  if (!DANS_UN_CADRE) {
    // « Réessayer » dans l'app, sur un dépôt arrêté dont l'onglet est encore
    // ouvert : le service worker remet CET onglet devant et nous demande de
    // reprendre (jamais un second dépôt pour la même paire).
    // ⚠️ Revue du 11 octobre : le service worker juge l'onglet VIVANT par notre
    //    RÉPONSE (avant : par sa seule existence — un onglet parti sur vinted.fr
    //    bloquait la paire pour toujours). On répond donc toujours : `vivant` =
    //    sommes-nous encore sur une page de dépôt, pour CETTE paire ;
    //    `reprendre` = avons-nous vraiment repris.
    try {
      chrome.runtime.onMessage.addListener((m, _expediteur, repondre) => {
        if (!m || (m.__vrmLbc !== 'reprendre' && m.__vrmLbc !== 'vivant')) return;
        const surDepot = /deposer|depot|d[ée]p[oô]t/i.test(location.href) && !/\/confirmation/i.test(location.href);   // la même page que `autoPrefill`
        const sienne = () => !!pending && String(pending.id) === String(m.id);
        const dire = (r) => { try { repondre(Object.assign({ ok: true }, r)); } catch (_) {} };
        if (m.__vrmLbc === 'vivant') { dire({ depot: surDepot, sienne: sienne() }); return; }
        if (!surDepot) { dire({ repris: false }); return; }
        if (sienne()) { reprendre(); dire({ repris: true }); return; }
        // La page a été rechargée : on relit la paire en dépôt (le service
        // worker ne la rend qu'à l'onglet ouvert pour elle), puis on dit.
        autoPrefill().then(() => dire({ repris: sienne() }), () => dire({ repris: false }));
        return true;
      });
    } catch (_) {}
    demarrer();
    // Leboncoin est une SPA : on relit après une navigation interne, et au
    // retour sur l'onglet.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) demarrer(); });
    let lastUrl = location.href;
    minuterieVivante(() => { if (location.href !== lastUrl) { lastUrl = location.href; setTimeout(demarrer, 1200); } }, 2000);
  } else {
    // Dans un cadre : la seule chose qui compte est d'enregistrer l'étape.
    captureDepositForm();
  }

  // ══════════════════════════════════════════════════════════════════════════
  //  LES ÉTAPES DU DÉPÔT SE SUIVENT SANS CHANGER D'ADRESSE
  // ══════════════════════════════════════════════════════════════════════════
  // ⚠️⚠️ `captureDepositForm()` ne tournait QUE dans `load()` — c'est-à-dire au
  //    démarrage, au retour sur l'onglet, et quand `location.href` CHANGE. Or le
  //    dépôt Leboncoin est un assistant : il remplace l'étape **sur place**,
  //    sans toucher à l'adresse. Les étapes 2, 3, 4… n'étaient donc jamais
  //    enregistrées — exactement la seule chose pour laquelle ce code existe.
  //    Et ça colle à la mesure : `lbc_recon.form` porte UNE étape (le titre),
  //    écrite le 13 septembre, et rien d'autre depuis le 2 août.
  // ⇒ On regarde le FORMULAIRE, pas l'URL. La signature dédoublonne déjà, donc
  //   réobserver ne coûte rien ; ce qui coûterait, c'est une étape manquée.
  // ⚠️ BORNÉ : uniquement sur les pages de dépôt, au plus une capture par
  //    seconde, et on s'arrête après 12 étapes distinctes — un assistant n'en a
  //    pas trente, et une page qui mute sans fin ne doit pas nous faire tourner
  //    en boucle.
  (function surveillerLesEtapes() {
    try {
      if (!/depos|d[ée]p[oô]t|\/ai\/|creation|nouvelle-annonce/i.test(location.href)) return;
      let enAttente = null, vues = 0;
      const MAX_ETAPES = 24;   // le bruit en consommait la moitié (mesuré)
      const obs = new MutationObserver(() => {
        if (vues >= MAX_ETAPES) { try { obs.disconnect(); } catch (_) {} return; }
        if (enAttente) return;
        enAttente = setTimeout(() => {
          enAttente = null;
          const avant = derniereEtape;
          captureDepositForm();
          if (derniereEtape !== avant) vues++;   // une étape VRAIMENT nouvelle
        }, 1000);
      });
      obs.observe(document.documentElement, { childList: true, subtree: true });
    } catch (_) { /* pas d'observateur : on garde le comportement d'avant */ }
  })();
})();
