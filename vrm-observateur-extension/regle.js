// VRM Observateur — règle pure (aussi exécutée par le banc).
// Rien de ce qui est rangé n'est une valeur : adresses normalisées, noms de
// champs, types, tailles, heures. Les identifiants deviennent {id}.
const OBS = (() => {
  const VINTED = /(^|\.)vinted\.[a-z.]+$/i;
  function estVinted(host) { return VINTED.test(host || ''); }
  // 2.1 (27 nov.) : Vestiaire Collective est noté EXACTEMENT comme Vinted (mêmes règles d'anonymat) —
  // `www.`, `fr.`, `apiv2.`… : tout sous-domaine de vestiairecollective.com, jamais un hôte qui l'imite.
  const VESTIAIRE = /(^|\.)vestiairecollective\.com$/i;
  function estVestiaire(host) { return VESTIAIRE.test(host || ''); }
  // Un site SUIVI : ses chemins, ses paramètres et ses corps (en formes) sont notés ; ailleurs, l'hôte seul.
  // 2.3 (26 déc., Julien : « un VRM Observateur, il va juste regarder tout ce que fait Vintex ») : son tableau de bord vintex.app.
  const VINTEX = /(^|\.)vintex\.app$/i;
  function estVintex(host) { return VINTEX.test(host || ''); }
  function estSuivi(host) { return estVinted(host) || estVestiaire(host) || estVintex(host); }
  // 1.1 (29 oct., messages aux favoris) : un identifiant devient une EMPREINTE
  // courte ({id:a3f9c1}), salée par un sel propre à cet ordinateur : on voit que
  // « la conversation créée » et « la réponse » visent la MÊME, sans la valeur.
  let SEL = 'vrm';
  function poserSel(s) { if (s) SEL = String(s); }
  function empreinte(v) {
    let h = 0x811c9dc5; const t = SEL + '|' + String(v);
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h.toString(16).padStart(8, '0').slice(0, 6);
  }
  const CLE_ID = /(^id$|_id$|_ids$|Id$|Ids$)/;
  function cheminNormalise(p) {
    return String(p || '')
      .split('/')
      .map((s) => {
        if (!s) return s;
        if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)) return '{uuid:' + empreinte(s.toLowerCase()) + '}';
        if (/^\d{3,}$/.test(s)) return '{id:' + empreinte(s) + '}';
        if (/\d{3,}/.test(s)) return '{id}';
        if (/^[0-9a-f]{16,}$/i.test(s)) return '{x}';
        if (s.length > 40) return '{x}';
        if (/[@%]/.test(s)) return '{x}';   // 2.1 : une adresse e-mail ou un segment encodé ne se garde jamais
        return s;
      })
      .join('/');
  }
  function forme(v, prof = 0, cle = '') {
    if (v === null) return 'null';
    if (Array.isArray(v)) {
      if (!v.length) return '[]';
      if (CLE_ID.test(cle) && v.every((x) => typeof x === 'number' || (typeof x === 'string' && /^\d{1,15}$/.test(x)))) return ['n=' + v.length, 'ids:' + v.slice(0, 10).map(empreinte).join(',')];
      return ['n=' + v.length, prof < 5 ? forme(v[0], prof + 1, cle) : '…'];
    }
    const t = typeof v;
    if (t === 'object') {
      if (prof >= 5) return '{…}';
      const o = {};
      let n = 0;
      for (const k of Object.keys(v)) {
        if (n++ >= 60) { o['…'] = 'plus'; break; }
        const cle = /\d{3,}/.test(k) || k.length > 40 ? '{k}' : k;
        o[cle] = forme(v[k], prof + 1, k);
      }
      return o;
    }
    if (CLE_ID.test(cle) && (t === 'number' || (t === 'string' && /^[\w-]{1,40}$/.test(v)))) return 'id:' + empreinte(v);
    if (t === 'string') return 'texte:' + v.length;   // la LONGUEUR seulement (le même message à chacun ?)
    return t; // number, boolean
  }
  function formeCorps(details) {
    const rb = details && details.requestBody;
    if (!rb) return null;
    if (rb.formData) {
      const o = {};
      for (const k of Object.keys(rb.formData)) o[/\d{3,}/.test(k) ? '{k}' : k] = 'n=' + (rb.formData[k] || []).length;
      return { formData: o };
    }
    if (Array.isArray(rb.raw)) {
      let octets = 0, fichiers = 0, texte = '';
      for (const r of rb.raw) {
        if (r.file) fichiers++;
        if (r.bytes) {
          octets += r.bytes.byteLength;
          if (texte.length < 200000) {
            try { texte += new TextDecoder('utf-8', { fatal: false }).decode(r.bytes); } catch (_) {}
          }
        }
      }
      let json;
      try { json = texte ? JSON.parse(texte) : undefined; } catch (_) { json = undefined; }
      if (json !== undefined) return { json: forme(json), octets };
      // multipart : on ne garde que les noms des parties
      const noms = [];
      const re = /[;\s]name="([^"]{1,60})"/g;
      let m;
      while ((m = re.exec(texte)) && noms.length < 30) noms.push(/\d{3,}/.test(m[1]) ? '{k}' : m[1]);
      // 2.2 (7 déc., téléversement des photos d'une republication) : pour CHAQUE partie, son nom, « fichier ou champ » et
      //    son type déclaré (image/jpeg…) — jamais le nom du fichier, jamais un octet de l'image ni la valeur d'un champ.
      const parts = [];
      const reP = /Content-Disposition:\s*form-data;([^\r\n]{0,400})(?:\r?\n([^\r\n]{0,200}))?/gi;
      let mp;
      while ((mp = reP.exec(texte)) && parts.length < 30) {
        const n = /\bname="([^"]{1,60})"/.exec(mp[1]);
        const ct = /^Content-Type:\s*([\w.+-]{1,40}\/[\w.+-]{1,60})/i.exec(String(mp[2] || ''));
        parts.push({ nom: n ? (/\d{3,}/.test(n[1]) ? '{k}' : n[1]) : '?', fichier: /\bfilename=/.test(mp[1]), type: ct ? ct[1].toLowerCase() : undefined });
      }
      return { octets, fichiers, parties: noms.length ? noms : undefined, multipart: parts.length ? parts : undefined };
    }
    return null;
  }
  // ── 2.2 (7 déc., Julien : « capte ce que fait Vintex et copie exactement ») LES EN-TÊTES : leurs NOMS seulement ──
  // Jamais une valeur (ni jeton, ni cookie, ni identifiant) — sauf les en-têtes du NAVIGATEUR qui disent d'où part la
  // requête (`sec-fetch-site|mode|dest` : quelques mots fixes) et le TYPE du corps (`content-type` sans ses paramètres :
  // ni `boundary`, ni `charset`). Ce sont des formes : « x-csrf-token présent ? », « accept-language ? », dans quel ordre.
  const SEC_OK = /^(same-origin|same-site|cross-site|none|cors|no-cors|navigate|same-origin|websocket|empty|document|iframe|image|script|style|font|worker|manifest|object|embed|audio|video|track|report|xslt|serviceworker|sharedworker|frame)$/;
  function nomEntete(n) { const x = String(n || '').toLowerCase().trim(); return /^[a-z0-9-]{1,60}$/.test(x) && !/\d{3,}|[0-9a-f]{8,}/.test(x) ? x : '{x}'; }
  function typeCorps(v) { const m = /^\s*([\w.+-]{1,40}\/[\w.+-]{1,60})/.exec(String(v || '')); return m ? m[1].toLowerCase() : '{x}'; }
  function entetes(liste) {
    if (!Array.isArray(liste)) return undefined;
    const noms = [], sec = {}; let ct;
    for (const h of liste.slice(0, 80)) {
      if (!h || typeof h !== 'object') continue;
      const n = nomEntete(h.name); noms.push(n);
      if (/^sec-fetch-(site|mode|dest)$/.test(n) && SEC_OK.test(String(h.value || ''))) sec[n.slice(10)] = String(h.value);
      if (n === 'content-type') ct = typeCorps(h.value);
    }
    return { noms, ...(Object.keys(sec).length ? { sec } : {}), ...(ct ? { ct } : {}) };
  }
  // La réponse d'un REFUS (4xx/5xx) : les noms de ses en-têtes et son type (une page anti-robot porte `x-datadome`, une
  //    erreur de Vinted est du JSON) — pour distinguer un 403 de garde d'un 403 métier. Jamais une valeur.
  function entetesReponse(liste) {
    if (!Array.isArray(liste)) return undefined;
    const noms = []; let ct;
    for (const h of liste.slice(0, 80)) { if (!h || typeof h !== 'object') continue; const n = nomEntete(h.name); noms.push(n); if (n === 'content-type') ct = typeCorps(h.value); }
    return { noms, ...(ct ? { ct } : {}) };
  }
  // D'où part la requête : un onglet (la page, ou un script qu'une extension a posé DANS la page — même initiateur),
  //    une page d'extension, ou hors de tout onglet (le service worker d'une extension : `tabId` = -1).
  function contexte(details, depuisExt) { return Number(details && details.tabId) < 0 ? (depuisExt ? 'extension-fond' : 'hors-onglet') : depuisExt ? 'extension-page' : 'onglet'; }
  // Une requête « intéressante » : vers Vinted (hors bruit publicitaire), ou
  // partie d'une page Vinted vers un autre hôte (hôte seul).
  const BRUIT = /\/(vendorlist|api\/bid|api\/config\/prebid|a\/api\/fastlane|maps\/api|api\/esp\/increment)/;
  function qIds(sp) {
    const o = {}; let n = 0;
    for (const [k, v] of sp) { if (n >= 10) break; if (/^\d{3,15}$/.test(v) || (CLE_ID.test(k) && /^[\w-]{1,40}$/.test(v))) { o[k] = 'id:' + empreinte(v); n++; } }
    return n ? o : undefined;
  }
  function entree(details) {
    // (2.1) `versVinted` / `depuisVinted` veulent dire « vers / depuis un site SUIVI » (Vinted ou Vestiaire).
    let u;
    try { u = new URL(details.url); } catch (_) { return null; }
    const init = details.initiator || details.documentUrl || '';
    let hInit = '';
    try { hInit = init ? new URL(init).hostname : ''; } catch (_) {}
    const versVinted = estSuivi(u.hostname);
    const depuisVinted = estSuivi(hInit);
    const depuisExt = /^chrome-extension:\/\//.test(init);
    if (!versVinted && !depuisVinted && !(depuisExt && versVinted)) return null;
    if (!/^(?:https?|wss?):$/.test(u.protocol)) return null;   // 2.3 : la liaison directe (websocket) du tableau de bord aussi
    if (details.type === 'image' || details.type === 'font' || details.type === 'stylesheet' || details.type === 'media') return null;
    const chemin = cheminNormalise(u.pathname);
    if (versVinted && BRUIT.test(chemin)) return null;
    const e = {
      t: Math.round(details.timeStamp),
      m: details.method,
      h: u.hostname,
      site: estVestiaire(u.hostname) ? 'vestiaire' : estVinted(u.hostname) ? 'vinted' : estVintex(u.hostname) ? 'vintex' : undefined,
      p: versVinted ? chemin : '',
      q: versVinted ? [...u.searchParams.keys()].slice(0, 20) : undefined,
      qid: versVinted ? qIds(u.searchParams) : undefined,
      ty: details.type,
      de: depuisExt ? 'extension:' + init.slice(19, 51) : (hInit || '?'),
      onglet: details.tabId,
      ctx: contexte(details, depuisExt),
    };
    if (versVinted && details.method !== 'GET') {
      const c = formeCorps(details);
      if (c) e.corps = c;
    }
    return e;
  }
  // ── 2.0 (26 nov., Julien : « tous les faits et gestes doivent être reproduits ») LES GESTES DANS LA PAGE ──
  // Un geste = sa SORTE (clic, frappe, défilement…), s'il vient d'un vrai doigt (`isTrusted`) ou d'un script, et la
  // SIGNATURE de l'élément touché : balise, rôle, type, data-testid, nom de champ, et le libellé d'un BOUTON (texte
  // d'interface, chiffres remplacés par #, 30 signes au plus). Jamais une valeur tapée (sa longueur), jamais un lien
  // vers une personne (un libellé avec @ ou un identifiant tombe).
  const propre = (v, n = 40) => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); if (!t || /@/.test(t)) return undefined; return t.replace(/\d+/g, '#').slice(0, n); };
  function signature(el) {
    if (!el || typeof el !== 'object') return null;
    const tag = String(el.tag || '').toLowerCase().slice(0, 20);
    const bouton = tag === 'button' || el.role === 'button' || el.role === 'menuitem' || el.role === 'tab' || el.role === 'option' || (tag === 'input' && /^(submit|button)$/.test(el.type || ''));
    const o = { tag };
    if (el.role) o.role = propre(el.role, 20);
    if (el.type) o.type = propre(el.type, 20);
    if (el.testid) o.testid = propre(el.testid, 60);
    if (el.name) o.nom = propre(el.name, 40);
    if (el.aria) o.aria = propre(el.aria, 40);
    if (el.placeholder) o.indice = propre(el.placeholder, 40);
    if (bouton && el.texte) o.texte = propre(el.texte, 30);
    if (el.href) { try { const u = new URL(el.href); o.lien = estSuivi(u.hostname) ? cheminNormalise(u.pathname) : u.hostname; } catch (_) {} }
    if (Array.isArray(el.ancetres)) { const a = el.ancetres.map((x) => propre(x, 60)).filter(Boolean).slice(0, 4); if (a.length) o.dans = a; }
    return o;
  }
  const SORTES = ['clic', 'appui', 'frappe', 'touche', 'focus', 'defile', 'envoi', 'page', 'onglet', 'visible'];
  function geste(g) {
    if (!g || !SORTES.includes(g.k)) return null;
    const e = { k: g.k, t: Math.round(Number(g.t) || 0), vrai: g.vrai === true, onglet: Number.isFinite(g.onglet) ? g.onglet : undefined };
    if (g.el) { const s = signature(g.el); if (s) e.el = s; }
    if (g.k === 'frappe') e.longueur = Math.min(Number(g.longueur) || 0, 100000);
    if (g.k === 'touche') e.touche = ['lettre', 'chiffre', 'Enter', 'Backspace', 'Tab', 'Escape', 'espace', 'fleche', 'autre'].includes(g.touche) ? g.touche : 'autre';
    if (g.k === 'defile') e.y = Math.round(Number(g.y) || 0);
    if (g.k === 'page' || g.k === 'onglet') { try { const u = new URL(g.url); e.h = u.hostname; e.p = estSuivi(u.hostname) ? cheminNormalise(u.pathname) : ''; e.q = estSuivi(u.hostname) ? [...u.searchParams.keys()].slice(0, 20) : undefined; } catch (_) { return null; } if (g.quoi) e.quoi = propre(g.quoi, 20); }
    if (g.k === 'visible') e.etat = g.etat === 'visible' ? 'visible' : 'cache';
    return e;
  }
  // ── 2.3 LA MISE EN PAGE D'UN ÉCRAN de vintex.app (« je veux ce style-là ») : des MESURES seulement — place, taille, police,
  //    couleurs, arrondis. Le texte : celui des boutons, onglets, titres et en-têtes de colonne (interface), jamais un contenu de
  //    liste, jamais un nom de compte (`_`), un e-mail ou un chiffre.
  const CSS_OK = ['color', 'background-color', 'font', 'letter-spacing', 'border', 'border-radius', 'box-shadow', 'padding', 'gap', 'display', 'transition', 'opacity', 'backdrop-filter'];
  function ecran(x) {
    if (!x || !Array.isArray(x.els)) return null;
    let u; try { u = new URL(x.url); } catch (_) { return null; }
    if (!estVintex(u.hostname)) return null;
    const n = (v) => Math.round(Number(v) || 0);
    const els = x.els.slice(0, 260).map((e) => {
      const o = { tag: propre(e.tag, 16), r: (Array.isArray(e.r) ? e.r : []).slice(0, 4).map(n), css: {} };
      for (const k of CSS_OK) { const v = e.css && e.css[k]; if (typeof v === 'string' && v && !/url\(/i.test(v)) o.css[k] = v.slice(0, 160); }
      if (e.role) o.role = propre(e.role, 20);
      const t = e.interface === true ? propre(e.texte, 40) : undefined; if (t && !/_/.test(t)) o.texte = t;
      return o;
    });
    return { t: n(x.t), p: cheminNormalise(u.pathname), large: n(x.large), haut: n(x.haut), sombre: x.sombre === true, fenetre: x.fenetre === true, els };
  }
  return { ecran, estVintex, cheminNormalise, forme, formeCorps, entree, entetes, entetesReponse, contexte, estVinted, estVestiaire, estSuivi, poserSel, empreinte, signature, geste };
})();
if (typeof module !== 'undefined') module.exports = OBS;
