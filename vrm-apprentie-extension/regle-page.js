// ════════════════════════════════════════════════════════════════════════════
//  VRM APPRENTIE — LA RÈGLE (19 déc. 2026, Julien : « prépare-moi une extension à part qui va apprendre tous
//  les faits et gestes pour publier une annonce sur Le Bon Coin et sur Vestiaire Collective »).
//
//  Fonctions PURES, chargées à trois endroits (la même copie, aucune autre) :
//   · le monde ISOLÉ de la page (apprentie.js) : repères d'un champ, genre, champ sensible ;
//   · le monde de la PAGE (reseau-page.js) : la FORME d'une requête (clés et types, jamais une valeur) ;
//   · le fond (background.js) : la fiche finale REBÂTIE champ par champ (liste blanche) avant d'être gardée.
//  Et par le banc (scripts/audit-apprentie.cjs), dans Node.
//
//  ⚠️ CE QUI N'EST JAMAIS GARDÉ : un mot de passe, une carte, un IBAN, un téléphone, une adresse, un e-mail, un nom
//  (« champ sensible » : ni valeur, ni longueur) ; le texte de l'annonce (titre, description, prix, choix de taille,
//  de marque…) — remplacé par un modèle « {titre} » avec sa longueur et ses limites ; la valeur d'un cookie, d'un
//  jeton, d'un en-tête ; une valeur de requête (seulement « draft.title:string »).
// ════════════════════════════════════════════════════════════════════════════
(function (racine) {
  'use strict';
  if (racine.VrmApprentieRegle && racine.VrmApprentieRegle.V === 1) return;
  const R = { V: 1, FORMAT: 'vrm-geste-appris', VERSION_FORMAT: 1 };

  R.SITES = {
    leboncoin: { nom: 'Leboncoin', hote: /(?:^|\.)leboncoin\.fr$/i, depart: 'https://www.leboncoin.fr/deposer-une-annonce' },
    vestiaire: { nom: 'Vestiaire Collective', hote: /(?:^|\.)vestiairecollective\.com$/i, depart: 'https://fr.vestiairecollective.com/smart-listing/' },
  };
  R.siteDeHote = (h) => { const x = String(h || ''); for (const k of Object.keys(R.SITES)) if (R.SITES[k].hote.test(x)) return k; return null; };

  const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
  R.norm = norm;

  // ── Les GENRES d'un champ : ce qu'il porte de l'annonce (l'ordre compte : le premier qui répond gagne). ──
  const GENRES = [
    ['prix', /\b(?:prix|price|montant|amount|tarif)\b/],
    ['titre', /\b(?:titre|title|subject|intitule|nom de l'annonce|nom de votre article)\b/],
    ['description', /\b(?:description|descriptif|details? de l'article|decris)\b/],
    ['photos', /\b(?:photos?|images?|pictures?|upload|televers)/],
    ['taille', /\b(?:taille|size|pointure)\b/],
    ['marque', /\b(?:marque|brand|designer|createur)\b/],
    ['etat', /\b(?:etat|condition)\b/],
    ['categorie', /\b(?:categories?|category|univers|rubrique|sous-categorie)\b/],
    ['couleur', /\b(?:couleurs?|colou?rs?)\b/],
    ['matiere', /\b(?:matieres?|materials?)\b/],
    ['modele', /\b(?:modeles?|models?)\b/],
    ['livraison', /\b(?:livraison|shipping|delivery|envoi|colis|poids|weight|expedition)\b/],
  ];
  R.GENRES = GENRES.map((g) => g[0]).concat(['texte', 'liste', 'case', 'choix', 'bouton', 'sensible']);
  // Les genres dont le CHOIX est le contenu de l'annonce : le texte de l'option n'est jamais gardé.
  R.GENRES_CONTENU = new Set(['prix', 'titre', 'description', 'taille', 'marque', 'etat', 'categorie', 'couleur', 'matiere', 'modele', 'texte']);

  // ── Le champ SENSIBLE : rien de lui n'est gardé (ni valeur, ni longueur). ──
  const SENSIBLE_MOTS = /(?:mot de passe|password|passwd|\bmdp\b|\bcarte\b|\bcard\b|\bcvc\b|\bcvv\b|cryptogramme|expiration|\biban\b|\bbic\b|swift|\brib\b|telephone|\btel\b|phone|mobile|portable|adresse|address|\brue\b|street|code postal|postal|\bzip\b|\bville\b|\bcity\b|localisation|location|e-?mail|courriel|\bnom\b|prenom|firstname|first name|lastname|last name|surname|siret|naissance|birth|paiement|payment)/;
  const SENSIBLE_AUTO = /^(?:cc-|current-password|new-password|one-time-code|tel|street-address|address-|postal-code|country|email|name|given-name|family-name|additional-name|bday|organization|username)/;
  R.estSensible = function (d) {
    // d : { type, autocomplete, texte } — `texte` = étiquette + name + id + placeholder + aria (normalisés).
    const ty = String(d && d.type || '').toLowerCase();
    if (/^(?:password|email|tel)$/.test(ty)) return true;
    const ac = String(d && d.autocomplete || '').toLowerCase().trim();
    if (ac && ac !== 'off' && ac !== 'on' && ac.split(/\s+/).some((x) => SENSIBLE_AUTO.test(x))) return true;
    return SENSIBLE_MOTS.test(norm(d && d.texte));
  };
  R.genreDe = function (d) {
    // d : { tag, type, role, texte, sensible }
    if (d && d.sensible) return 'sensible';
    const ty = String(d && d.type || '').toLowerCase(), tag = String(d && d.tag || '').toLowerCase();
    if (ty === 'file') return 'photos';
    const t = norm(d && d.texte);
    for (const [g, re] of GENRES) if (re.test(t)) return g;
    if (tag === 'textarea') return 'description';
    if (ty === 'checkbox' || d.role === 'checkbox' || d.role === 'switch') return 'case';
    if (ty === 'radio' || d.role === 'radio') return 'choix';
    if (tag === 'select' || d.role === 'combobox' || d.role === 'listbox') return 'liste';
    if (tag === 'button' || d.role === 'button' || tag === 'a') return 'bouton';
    return 'texte';
  };

  // ── Une chaîne d'INTERFACE gardée (nom de bouton, étiquette) : courte, sans chiffre, sans prix, sans valeur saisie. ──
  R.texteSur = function (s, saisies) {
    const t = norm(s);
    if (!t || t.length > 40 || /[0-9€$£@]/.test(t)) return '';
    for (const v of saisies || []) { const n = norm(v); if (n.length >= 3 && (t.includes(n) || n.includes(t))) return ''; }
    return t;
  };
  const stable = (v) => typeof v === 'string' && v.length >= 2 && v.length <= 60 && !/\d{3,}/.test(v) && !/[0-9a-f]{8,}/i.test(v) && !/[\s"'<>]/.test(v);
  R.stable = stable;
  const idStable = (v) => typeof v === 'string' && /^[a-z][a-z_-]{1,40}$/i.test(v);
  R.idStable = idStable;
  // Une classe CSS de chemin : pas une classe fabriquée (« sc-1x2y3z », « css-9a8b7c », « _a1B2c »).
  R.classeStable = (c) => typeof c === 'string' && /^[a-z][a-z-]{2,30}$/i.test(c) && !/^(?:sc|css|jsx|emotion|styled)-/i.test(c) && !/[A-Z].*[A-Z].*[0-9]/.test(c);

  // ── La forme d'une adresse : l'hôte, le chemin dont les identifiants deviennent {id}, les clés de la requête seules. ──
  R.formeChemin = function (p) {
    return String(p == null ? '' : p).split(/[?#]/)[0].split('/').map((s, i) => {
      if (i === 0 || !s) return s;
      let x = s;
      try { x = decodeURIComponent(s); } catch (_) {}
      if (/^\d+$/.test(x)) return '{id}';
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x)) return '{uuid}';
      if (/\d{4,}/.test(x) || /[0-9a-f]{12,}/i.test(x)) return /^[a-z-]+[-_]\d+$/i.test(x) ? '{slug}-{id}' : '{x}';
      if (x.length > 40 || !/^[A-Za-z0-9_.-]+$/.test(x)) return '{x}';
      return x;
    }).join('/').slice(0, 200);
  };
  R.formeAdresse = function (u, base) {
    let url;
    try { url = new URL(String(u), base || 'https://www.leboncoin.fr/'); } catch (_) { return null; }
    if (!/^https?:$/.test(url.protocol)) return null;
    const cles = [];
    for (const k of url.searchParams.keys()) { if (cles.length >= 10) break; if (/^[A-Za-z_][\w.[\]-]{0,30}$/.test(k) && !/\d{3,}/.test(k) && !cles.includes(k)) cles.push(k); }
    return { h: url.hostname.toLowerCase(), p: R.formeChemin(url.pathname), q: cles };
  };
  R.formePage = function (href) { const a = R.formeAdresse(href); return a ? a.h + a.p : ''; };

  // ── La FORME d'un corps : « draft.title:string », « photos[].id:number », jamais une valeur. Le format de
  //    `obsCorpsFond` de l'extension principale (comparerRecettes) : une ligne « chemin:type ». ──
  const cleSure = (k) => { const t = String(k == null ? '' : k); return /^[A-Za-z_$][\w$-]{0,39}$/.test(t) && !/\d{3,}/.test(t) ? t : '{x}'; };
  R.cleSure = cleSure;
  R.formeValeur = function (v) {
    const out = [];
    const typeDe = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x);
    const marche = (x, pre, prof) => {
      if (out.length >= 60) return;
      if (x && typeof x === 'object' && !Array.isArray(x) && prof < 5) {
        const ks = Object.keys(x);
        if (!ks.length) out.push((pre || '(racine)') + ':object');
        for (const k of ks.slice(0, 60)) marche(x[k], pre ? pre + '.' + cleSure(k) : cleSure(k), prof + 1);
      } else if (Array.isArray(x) && prof < 5) {
        if (x.length) marche(x[0], (pre || '') + '[]', prof + 1); else out.push((pre || '(racine)') + ':array');
      } else out.push((pre || '(racine)').slice(0, 80) + ':' + typeDe(x));
    };
    marche(v, '', 0);
    return [...new Set(out)].slice(0, 60);
  };
  // Un corps tel que `fetch` / XHR le reçoit ⇒ sa forme (dans le monde de la page : la valeur n'en sort jamais).
  R.formeCorps = function (b) {
    try {
      if (b == null) return [];
      if (typeof b === 'string') {
        const s = b.trim();
        if (/^[[{]/.test(s)) { try { return R.formeValeur(JSON.parse(s)); } catch (_) { return ['(racine):texte']; } }
        if (/^[\w.%[\]-]+=/.test(s)) { const out = []; for (const p of s.split('&').slice(0, 40)) { const k = p.split('=')[0]; let d = k; try { d = decodeURIComponent(k); } catch (_) {} out.push(cleSure(d.replace(/\[\]$/, '')) + ':form'); } return [...new Set(out)]; }
        return ['(racine):texte'];
      }
      if (typeof FormData !== 'undefined' && b instanceof FormData) {
        const out = []; for (const [k, v] of b.entries()) { const f = (typeof Blob !== 'undefined' && v instanceof Blob); out.push(cleSure(String(k).replace(/\[\]$/, '')) + (f ? ':fichier' : ':form')); if (out.length >= 40) break; }
        return [...new Set(out)];
      }
      if (typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams) return [...new Set([...b.keys()].slice(0, 40).map((k) => cleSure(k) + ':form'))];
      if (typeof Blob !== 'undefined' && b instanceof Blob) return ['(racine):' + (/^image\//.test(b.type) ? 'image' : 'blob')];
      if (typeof ArrayBuffer !== 'undefined' && (b instanceof ArrayBuffer || ArrayBuffer.isView(b))) return ['(racine):binaire'];
      if (typeof ReadableStream !== 'undefined' && b instanceof ReadableStream) return ['(racine):flux'];
    } catch (_) {}
    return ['(racine):inconnu'];
  };
  // Le bruit : mesure d'audience, publicité, consentement, anti-robot, erreurs. Jamais gardé.
  R.BRUIT = /(?:analytics|collect|tracking|tracker|beacon|pixel|datadome|captcha|sentry|newrelic|nr-data|hotjar|didomi|consent|doubleclick|googletag|gtm|google-analytics|segment|amplitude|mixpanel|optimizely|criteo|adservice|\/ads?\/|tag-manager|clarity|braze|logs?\b|\/metrics|\/events?\b|\/rum\b)/i;
  R.BRUIT_HOTE = /^(?:analytics|tracking|tracker|collect|stats?|metrics|logs?|events?|rum|beacon|pixel|tag|tags|ads?|captcha|consent|sentry)[.-]/i;
  R.requeteUtile = function (m, adr, site) {
    if (!adr || !site || !R.SITES[site] || !R.SITES[site].hote.test(adr.h)) return false;
    if (R.BRUIT_HOTE.test(adr.h) || R.BRUIT.test(adr.p)) return false;
    if (/\.(?:js|css|png|jpe?g|gif|webp|svg|woff2?|ico|map)$/i.test(adr.p)) return false;
    const mm = String(m || 'GET').toUpperCase();
    return mm !== 'GET' || /\/(?:api|graphql|gql)\b|\/v\d\//i.test(adr.p);
  };

  // ── LA FICHE REBÂTIE (liste blanche) : ce qui n'a pas la forme attendue tombe. Le fond la rejoue avant de garder ;
  //    l'app VRM la rejoue (src/gestesAppris/regle.js) avant d'écrire. ──
  const ACTIONS = ['page', 'cliquer', 'saisir', 'choisir', 'cocher', 'televerser', 'deposer', 'envoyer'];
  R.ACTIONS = ACTIONS;
  const SIG_TAGS = ['button', 'a', 'input', 'textarea', 'select', 'label', 'div', 'span', 'li', 'p', 'img', 'svg', 'h1', 'h2', 'h3', 'ul', 'form'];
  const ent = (v, min, max) => (v !== null && v !== undefined && v !== '' && Number.isFinite(Number(v)) ? Math.max(min, Math.min(max, Math.round(Number(v)))) : null);
  const txt = (v, max, re) => { const s = typeof v === 'string' ? v.slice(0, max) : ''; return s && (!re || re.test(s)) ? s : ''; };
  const RE_TEXTE = /^[a-z' -]{1,40}$/;     // texte d'interface normalisé (aucun chiffre, aucune majuscule, aucun symbole)
  const RE_MODELE = /^\{[a-z]+(?:\.\d)?\}$/;
  function sigSure(s) {
    if (!s || typeof s !== 'object' || !SIG_TAGS.includes(s.tag)) return null;
    const o = { tag: s.tag };
    if (stable(s.testid)) o.testid = s.testid;
    if (idStable(s.id)) o.id = s.id;
    if (typeof s.role === 'string' && /^[a-z]{2,20}$/.test(s.role)) o.role = s.role;
    if (typeof s.type === 'string' && /^[a-z]{2,12}$/.test(s.type)) o.type = s.type;
    if (stable(s.name) && /^[\w-]+$/.test(s.name)) o.name = s.name;
    const t = txt(s.texte, 40, RE_TEXTE); if (t) o.texte = t;
    if (typeof s.dialogue === 'boolean') o.dialogue = s.dialogue;
    if (stable(s.ancre)) o.ancre = s.ancre;
    if (Number.isInteger(s.rang) && Number.isInteger(s.nb) && s.rang >= 0 && s.nb > s.rang && s.nb <= 50) { o.rang = s.rang; o.nb = s.nb; }
    return o;
  }
  R.sigSure = sigSure;
  const PAR = ['testid', 'name', 'id', 'label', 'role', 'placeholder', 'aria', 'texte', 'css'];
  function repereSur(r) {
    if (!r || typeof r !== 'object' || !PAR.includes(r.par)) return null;
    if (r.par === 'css') { const v = txt(r.v, 300, /^[a-z0-9 >:().#_[\]="'-]+$/i); return v && !/\d{3,}/.test(v) ? { par: 'css', v } : null; }
    if (r.par === 'role') { const role = txt(r.role, 20, /^[a-z]{2,20}$/); const nom = txt(r.nom, 40, RE_TEXTE); return role ? (nom ? { par: 'role', role, nom } : { par: 'role', role }) : null; }
    if (r.par === 'testid' || r.par === 'name') return stable(r.v) ? { par: r.par, v: r.v } : null;
    if (r.par === 'id') return idStable(r.v) ? { par: 'id', v: r.v } : null;
    const v = txt(r.v, 40, RE_TEXTE); return v ? { par: r.par, v } : null;
  }
  R.repereSur = repereSur;
  function pageSure(p) { const s = txt(p, 220, /^[a-z0-9.-]+\/[A-Za-z0-9_.{}/-]*$/); return s; }
  function etapeSure(e, n) {
    if (!e || typeof e !== 'object' || !ACTIONS.includes(e.action)) return null;
    const o = { n, action: e.action, page: pageSure(e.page) };
    o.genre = R.GENRES.includes(e.genre) ? e.genre : 'texte';
    if (e.action !== 'page') {
      const c = e.cible && typeof e.cible === 'object' ? e.cible : {};
      const sig = sigSure(c.sig);
      const reperes = (Array.isArray(c.reperes) ? c.reperes : []).map(repereSur).filter(Boolean).slice(0, 8);
      if (!sig && !reperes.length) return null;     // un geste sans repère ne se rejoue pas : il n'est pas gardé
      o.cible = { sig, reperes };
      // L'OPTION choisie (« 42 », « Nike », « Très bon état ») est le contenu de l'annonce : jamais un repère, seulement
      // son modèle « {taille} ». L'étiquette d'un champ à saisir (« Titre de l'annonce ») est de l'interface : gardée.
      const estListe = o.cible.sig && (o.cible.sig.tag === 'select' || o.cible.sig.role === 'combobox');   // la liste elle-même : son étiquette est de l'interface
      if (e.action !== 'saisir' && !estListe && R.GENRES_CONTENU.has(o.genre)) {
        if (o.cible.sig) delete o.cible.sig.texte;
        o.cible.reperes = o.cible.reperes.filter((r) => r.par !== 'texte' && r.par !== 'aria' && r.par !== 'label' && !(r.par === 'role' && r.nom));
        if (o.cible.sig && !o.cible.sig.testid && !o.cible.sig.id && !o.cible.sig.name && !o.cible.reperes.length) o.cible.sig = null;
      }
      if (!o.cible.sig && !o.cible.reperes.length && e.action !== 'choisir') return null;
    }
    if (o.genre === 'sensible') o.sensible = true;
    else if (e.action === 'saisir' && e.saisie && typeof e.saisie === 'object') {
      const s = {};
      s.modele = RE_MODELE.test(e.saisie.modele) ? e.saisie.modele : '{' + o.genre + '}';
      const l = ent(e.saisie.longueur, 0, 100000); if (l != null) s.longueur = l;
      const mx = ent(e.saisie.max, 1, 100000); if (mx != null) s.max = mx;
      const mn = ent(e.saisie.min, 0, 100000); if (mn != null) s.min = mn;
      if (/^(?:text|number|search|textarea|contenteditable|decimal|numeric)$/.test(String(e.saisie.nature || ''))) s.nature = e.saisie.nature;
      o.saisie = s;
    }
    if (e.action === 'choisir' && o.genre !== 'sensible') {
      const op = e.option && typeof e.option === 'object' ? e.option : {};
      o.option = { modele: RE_MODELE.test(op.modele) ? op.modele : '{' + o.genre + '}' };
      const nb = ent(op.nb, 0, 500); if (nb != null) o.option.nb = nb;
      if (!R.GENRES_CONTENU.has(o.genre)) { const t = txt(op.texte, 40, RE_TEXTE); if (t) o.option.texte = t; }
    }
    if ((e.action === 'televerser' || e.action === 'deposer') && e.fichiers && typeof e.fichiers === 'object') {
      o.fichiers = { nombre: ent(e.fichiers.nombre, 0, 50) || 0, types: (Array.isArray(e.fichiers.types) ? e.fichiers.types : []).filter((t) => /^(?:image|video)\/[a-z0-9.+-]{2,20}$/.test(t)).slice(0, 5) };
    }
    if (e.action === 'cocher') o.coche = e.coche === true;
    const a = e.attente && typeof e.attente === 'object' ? e.attente : {};
    o.attente = { ms: ent(a.ms, 0, 600000) || 0 };
    const ap = (Array.isArray(a.apparu) ? a.apparu : []).map((x) => {
      if (!x || typeof x !== 'object') return null;
      const role = txt(x.role, 20, /^[a-z]{2,20}$/); if (!role) return null;
      const r = { role }; const nom = txt(x.nom, 40, RE_TEXTE); if (nom) r.nom = nom; const s = sigSure(x.sig); if (s) r.sig = s; return r;
    }).filter(Boolean).slice(0, 4);
    if (ap.length) o.attente.apparu = ap;
    if (e.attente && e.attente.navigation === true) o.attente.navigation = true;
    return o;
  }
  R.etapeSure = etapeSure;
  function requeteSure(q) {
    if (!q || typeof q !== 'object') return null;
    const m = txt(String(q.m || '').toUpperCase(), 7, /^(?:GET|POST|PUT|PATCH|DELETE)$/); if (!m) return null;
    const h = txt(q.h, 80, /^[a-z0-9.-]+$/); const p = txt(q.p, 200, /^\/[A-Za-z0-9_.{}/-]*$/); if (!h || !p) return null;
    const ligne = (l) => (Array.isArray(l) ? l : []).filter((c) => typeof c === 'string' && /^[\w$.{}()[\]-]{1,90}:[a-z]{3,10}$/.test(c) && !/\d{3,}/.test(c)).slice(0, 60);
    const o = { m, h, p, q: (Array.isArray(q.q) ? q.q : []).filter((k) => typeof k === 'string' && /^[A-Za-z_][\w.[\]-]{0,30}$/.test(k) && !/\d{3,}/.test(k)).slice(0, 10), corps: ligne(q.corps) };
    o.st = ent(q.st, 0, 599) || 0;
    o.reponse = ligne(q.reponse);
    const ap = ent(q.apres, 0, 10000); if (ap != null) o.apres = ap;   // le n° de l'étape qui l'a précédée
    o.ms = ent(q.ms, 0, 3600000) || 0;
    return o;
  }
  R.requeteSure = requeteSure;
  R.ficheSure = function (f) {
    if (!f || typeof f !== 'object' || f.format !== R.FORMAT || !R.SITES[f.site]) return null;
    const etapes = (Array.isArray(f.etapes) ? f.etapes : []).slice(0, 400).map((e, i) => etapeSure(e, i + 1)).filter(Boolean).map((e, i) => Object.assign(e, { n: i + 1 }));
    const requetes = (Array.isArray(f.requetes) ? f.requetes : []).slice(0, 300).map(requeteSure).filter(Boolean);
    const d = Date.parse(f.appris);
    const out = {
      format: R.FORMAT, v: R.VERSION_FORMAT, site: f.site, geste: 'publier',
      id: txt(f.id, 40, /^[a-z0-9-]{6,40}$/) || 'g-' + (Number.isFinite(d) ? d.toString(36) : '0'),
      appris: Number.isFinite(d) ? new Date(d).toISOString() : null,
      duree: ent(f.duree, 0, 86400000) || 0,
      outil: txt(f.outil, 20, /^\d+\.\d+\.\d+$/) || '',
      depart: pageSure(f.depart),
      etapes, requetes,
    };
    const fin = f.fin && typeof f.fin === 'object' ? f.fin : {};
    const ie = etapes.findIndex((e) => e.action === 'envoyer');
    const conf = fin.confirmation && typeof fin.confirmation === 'object' ? fin.confirmation : {};
    out.fin = { envoyer: ie >= 0 ? etapes[ie].n : null, confirmation: { page: pageSure(conf.page), titre: txt(conf.titre, 80, /^[a-z' !.,-]{1,80}$/), vue: conf.vue === true } };
    const genres = [];
    for (const e of etapes) if (!genres.includes(e.genre) && e.genre !== 'bouton') genres.push(e.genre);
    out.resume = { etapes: etapes.length, requetes: requetes.length, champs: genres, sensibles: etapes.filter((e) => e.sensible).length, complet: out.fin.envoyer != null };
    return out;
  };

  racine.VrmApprentieRegle = R;
})(typeof globalThis !== 'undefined' ? globalThis : this);
