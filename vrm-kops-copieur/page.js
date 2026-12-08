// ══════════════════════════════════════════════════════════════════════════════
//  VRM Kops · page.js — monde de la PAGE (8 déc., le « copieur »)
//  Julien (8 déc.) : « elle doit juste capter tout le site pour qu'on voie ce qu'il faut prendre en compte » — un outil
//  de DÉCOUVERTE : rien n'est lu ni interprété ici, tout est copié tel quel pour être regardé ensuite.
//  Ce script ÉCOUTE ce que la page reçoit, pendant que LUI navigue — et rien d'autre :
//    · les réponses de fetch et de XMLHttpRequest (texte ou JSON, tous les statuts) ;
//    · les messages des WebSocket et des EventSource que la page ouvre ;
//    · les données posées dans le document (__NEXT_DATA__, scripts JSON, morceaux __next_f de Next.js) ;
//    · un INSTANTANÉ de chaque page vue : adresse, titre, texte visible, HTML du contenu principal (tailles bornées).
//  Jamais : une requête à lui, un clic, une navigation, un corps de requête, un en-tête. La réponse rendue à la page est
//  l'originale. Ce qui ressemble à un secret (jeton, mot de passe, cookie, clé) est remplacé par « [retiré] » AVANT de
//  quitter la page.
// ══════════════════════════════════════════════════════════════════════════════
(() => {
  'use strict';
  if (window.__vrmKopsCopie) return;
  try { Object.defineProperty(window, '__vrmKopsCopie', { value: true }); } catch (_) { return; }
  const ETIQ = '__vrmKopsCopie1';
  const MAX = 3e6;                          // une réponse plus grosse : comptée, pas copiée
  const haut = (() => { try { return window === window.top; } catch (_) { return false; } })();
  const cadre = haut ? 'haut' : 'iframe';

  // ── Les secrets : jamais copiés ──────────────────────────────────────────────
  const CLE_SECRETE = /(?:^|[_-])(?:token|tokens|access[_-]?token|refresh[_-]?token|id[_-]?token|jwt|password|passwd|pwd|secret|api[_-]?key|apikey|authorization|auth|cookie|cookies|session[_-]?id|sessionid|csrf|xsrf|otp|totp|cvv|cvc|card[_-]?number|iban)$/i;
  const RE_JWT = /eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g;
  const RE_BEARER = /Bearer\s+[A-Za-z0-9._~+/=-]{12,}/gi;
  function masquerTexte(t) { return String(t).replace(RE_JWT, '[retiré]').replace(RE_BEARER, 'Bearer [retiré]'); }
  function masquerObjet(x, prof = 0) {
    if (prof > 40) return null;
    if (typeof x === 'string') return masquerTexte(x);
    if (Array.isArray(x)) return x.map((e) => masquerObjet(e, prof + 1));
    if (x && typeof x === 'object') { const o = {}; for (const k of Object.keys(x)) o[k] = CLE_SECRETE.test(k) ? '[retiré]' : masquerObjet(x[k], prof + 1); return o; }
    return x;
  }
  // Un corps : JSON ⇒ masqué clé par clé ; sinon le texte, ses jetons ôtés.
  function corpsPropre(t) {
    const s = String(t);
    const d = s.trim();
    const sansPrefixe = /^\d{1,3}[[{]/.test(d) ? d.replace(/^\d{1,3}/, '') : d;   // trame socket.io « 42[…] »
    if (sansPrefixe[0] === '{' || sansPrefixe[0] === '[') {
      try { return (sansPrefixe === d ? '' : d.slice(0, d.length - sansPrefixe.length)) + JSON.stringify(masquerObjet(JSON.parse(sansPrefixe))); } catch (_) { /* pas du JSON entier */ }
    }
    return masquerTexte(s);
  }
  function urlPropre(u) {
    try {
      const x = new URL(String(u), location.href);
      for (const k of [...x.searchParams.keys()]) if (CLE_SECRETE.test(k) || /sig|signature|key|code/i.test(k)) x.searchParams.set(k, '[retiré]');
      x.username = ''; x.password = '';
      return x.href.slice(0, 2000);
    } catch (_) { return String(u || '').slice(0, 2000); }
  }
  const page = () => urlPropre(location.href);

  // ── L'envoi au relais (monde isolé de la même page) ──────────────────────────
  function poster(o) { try { window.postMessage(Object.assign({ [ETIQ]: 1, page: page(), frame: cadre, at: new Date().toISOString() }, o), '*'); } catch (_) {} }
  // Une réponse VUE (comptée, même si elle n'est pas copiée) ; copiée si c'est du texte.
  function vue(kind, url, method, status, contentType, corps) {
    const u = urlPropre(url);
    const ct = String(contentType || '').slice(0, 100);
    if (typeof corps !== 'string') { poster({ vue: { kind, url: u, method, status, contentType: ct, copie: false, raison: 'pas-du-texte' } }); return; }
    if (corps.length > MAX) { poster({ vue: { kind, url: u, method, status, contentType: ct, copie: false, raison: 'trop-gros', taille: corps.length } }); return; }
    if (!corps.trim()) { poster({ vue: { kind, url: u, method, status, contentType: ct, copie: false, raison: 'vide' } }); return; }
    poster({ element: { kind, url: u, method: String(method || 'GET').toUpperCase().slice(0, 10), status: Number(status) || 0, contentType: ct, body: corpsPropre(corps) } });
  }
  const texteType = (ct) => !ct || /json|text|javascript|x-component|xml|ndjson|graphql/i.test(ct);

  // ── fetch : on lit un CLONE, après coup ───────────────────────────────────────
  try {
    const f0 = window.fetch;
    if (typeof f0 === 'function') {
      window.fetch = function (entree, init) {
        const p = f0.apply(this, arguments);
        try {
          const url = entree && typeof entree === 'object' && 'url' in entree ? entree.url : entree;
          const method = (init && init.method) || (entree && typeof entree === 'object' && entree.method) || 'GET';
          p.then((r) => {
            try {
              const ct = String((r.headers && r.headers.get && r.headers.get('content-type')) || '');
              if (/event-stream/i.test(ct)) { poster({ vue: { kind: 'fetch', url: urlPropre(url), method, status: r.status, contentType: ct, copie: false, raison: 'flux' } }); return; }
              if (!texteType(ct)) { vue('fetch', url, method, r.status, ct, null); return; }
              r.clone().text().then((t) => vue('fetch', url, method, r.status, ct, t), () => {});
            } catch (_) {}
          }, () => {});
        } catch (_) {}
        return p;
      };
    }
  } catch (_) {}

  // ── XMLHttpRequest : un écouteur « loadend » en plus ──────────────────────────
  try {
    const X = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
    if (X) {
      const open0 = X.open, send0 = X.send;
      X.open = function (method, url) { try { this.__vrmKopsCopie = { method, url }; } catch (_) {} return open0.apply(this, arguments); };
      X.send = function () {
        try {
          const i = this.__vrmKopsCopie;
          if (i) this.addEventListener('loadend', () => {
            try {
              const ct = String(this.getResponseHeader && this.getResponseHeader('content-type') || '');
              const rt = this.responseType;
              let t = null;
              if (rt === '' || rt === 'text') t = this.responseText;
              else if (rt === 'json') { try { t = JSON.stringify(this.response); } catch (_) {} }
              vue('xhr', i.url, i.method, this.status, ct, t);
            } catch (_) {}
          });
        } catch (_) {}
        return send0.apply(this, arguments);
      };
    }
  } catch (_) {}

  // ── WebSocket : un écouteur « message » en plus ; rien n'est envoyé ───────────
  const versTexte = (d, fin) => {
    if (typeof d === 'string') return fin(d);
    try {
      if (d instanceof ArrayBuffer) { if (d.byteLength <= MAX) return fin(new TextDecoder('utf-8', { fatal: false }).decode(d)); return fin(null); }
      if (typeof Blob !== 'undefined' && d instanceof Blob) { if (d.size <= MAX) { d.text().then(fin, () => fin(null)); return undefined; } return fin(null); }
    } catch (_) {}
    return fin(null);
  };
  try {
    const W0 = window.WebSocket;
    if (typeof W0 === 'function') {
      const W = function (url, protocoles) {
        const ws = arguments.length > 1 ? new W0(url, protocoles) : new W0(url);
        try {
          poster({ vue: { kind: 'ws-ouverte', url: urlPropre(url), method: 'WS', status: 0, contentType: '', copie: false, raison: 'ouverture' } });
          ws.addEventListener('message', (ev) => { versTexte(ev.data, (t) => vue('ws', url, 'WS', 0, typeof ev.data === 'string' ? 'text' : 'binaire', t)); });
        } catch (_) {}
        return ws;
      };
      W.prototype = W0.prototype;
      for (const k of ['CONNECTING', 'OPEN', 'CLOSING', 'CLOSED']) { try { Object.defineProperty(W, k, { value: W0[k] }); } catch (_) {} }
      window.WebSocket = W;
    }
  } catch (_) {}

  // ── EventSource : chaque type d'événement que la page écoute ─────────────────
  try {
    const E0 = window.EventSource;
    if (typeof E0 === 'function') {
      const E = function (url, cfg) {
        const es = arguments.length > 1 ? new E0(url, cfg) : new E0(url);
        try {
          const types = new Set();
          const ecouter = (type) => { if (types.has(type) || types.size > 30) return; types.add(type); E0.prototype.addEventListener.call(es, type, (ev) => { try { vue('sse', url, 'SSE', 0, 'event-stream:' + String(type).slice(0, 40), typeof ev.data === 'string' ? ev.data : null); } catch (_) {} }); };
          ecouter('message');
          es.addEventListener = function (type) { try { ecouter(String(type)); } catch (_) {} return E0.prototype.addEventListener.apply(this, arguments); };
        } catch (_) {}
        return es;
      };
      E.prototype = E0.prototype;
      for (const k of ['CONNECTING', 'OPEN', 'CLOSED']) { try { Object.defineProperty(E, k, { value: E0[k] }); } catch (_) {} }
      window.EventSource = E;
    }
  } catch (_) {}

  // ── Les données posées dans le document ──────────────────────────────────────
  const dejaDoc = new Set();
  function lireDocument() {
    try {
      for (const s of document.querySelectorAll('script#__NEXT_DATA__, script[type="application/json"], script[type="application/ld+json"], script#__NUXT_DATA__')) {
        const t = s.textContent || '';
        const cle = (s.id || s.type) + ':' + t.length + ':' + t.slice(0, 64);
        if (!t.trim() || dejaDoc.has(cle)) continue;
        dejaDoc.add(cle);
        vue('document', location.href + '#' + (s.id || s.type), 'DOC', 200, s.type || 'application/json', t);
      }
      const nf = window.__next_f;
      if (Array.isArray(nf)) {
        const morceaux = nf.map((x) => (Array.isArray(x) && typeof x[1] === 'string' ? x[1] : '')).filter(Boolean);
        const t = morceaux.join('');
        const cle = 'next_f:' + t.length;
        if (t && !dejaDoc.has(cle)) { dejaDoc.add(cle); vue('document', location.href + '#__next_f', 'DOC', 200, 'text/x-component', t); }
        if (!nf.__vrmKopsCopie) {
          const push0 = nf.push;
          try { Object.defineProperty(nf, '__vrmKopsCopie', { value: true }); } catch (_) {}
          nf.push = function () { const r = push0.apply(this, arguments); try { for (const x of arguments) if (Array.isArray(x) && typeof x[1] === 'string' && x[1].trim()) vue('document', location.href + '#__next_f', 'DOC', 200, 'text/x-component', x[1]); } catch (_) {} return r; };
        }
      }
    } catch (_) {}
  }

  // ── Ce que la page EST : son adresse, ses cadres (« pages vues ») ────────────
  function direPage() {
    let iframes = [];
    try { iframes = [...document.querySelectorAll('iframe')].slice(0, 20).map((f) => urlPropre(f.src || 'about:blank')); } catch (_) {}
    poster({ pageVue: { url: page(), frame: cadre, titre: String(document.title || '').slice(0, 120), iframes } });
  }
  try {
    for (const k of ['pushState', 'replaceState']) {
      const h0 = history[k];
      history[k] = function () { const r = h0.apply(this, arguments); try { setTimeout(direPage, 50); } catch (_) {} return r; };
    }
    addEventListener('popstate', () => setTimeout(direPage, 50));
  } catch (_) {}
  // ── L'instantané de la page : ce qu'il VOIT (texte visible) et le HTML du contenu principal, scripts ôtés ──────
  const MAX_TEXTE = 200000, MAX_HTML = 600000;
  function instantane() {
    try {
      if (!document.body) return;
      const racine = document.querySelector('main, [role="main"], #__next, #root, #app') || document.body;
      const copie = racine.cloneNode(true);
      for (const x of copie.querySelectorAll('script, style, noscript, svg, template')) x.remove();
      for (const x of copie.querySelectorAll('input, textarea')) { x.removeAttribute('value'); if (x.tagName === 'TEXTAREA') x.textContent = ''; }
      let html = copie.outerHTML || '';
      const coupeHtml = html.length > MAX_HTML; if (coupeHtml) html = html.slice(0, MAX_HTML);
      let texte = String(document.body.innerText || '');
      const coupeTexte = texte.length > MAX_TEXTE; if (coupeTexte) texte = texte.slice(0, MAX_TEXTE);
      const corps = JSON.stringify({ url: page(), titre: String(document.title || '').slice(0, 300), racine: racine === document.body ? 'body' : (racine.tagName.toLowerCase() + (racine.id ? '#' + racine.id : '')), texte: masquerTexte(texte), html: masquerTexte(html), coupe: { texte: coupeTexte, html: coupeHtml } });
      poster({ element: { kind: 'instantane', url: page() + '#instantane', method: 'VUE', status: 200, contentType: 'application/json', body: corps } });
    } catch (_) {}
  }
  let minuterie = 0;
  const instantaneBientot = (ms) => { try { clearTimeout(minuterie); minuterie = setTimeout(instantane, ms); } catch (_) {} };
  try {
    for (const k of ['pushState', 'replaceState']) {
      const h1 = history[k];
      history[k] = function () { const r = h1.apply(this, arguments); instantaneBientot(2500); return r; };
    }
    addEventListener('popstate', () => instantaneBientot(2500));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) instantaneBientot(1000); });
  } catch (_) {}

  direPage();
  const plusTard = () => { lireDocument(); direPage(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', plusTard, { once: true }); else plusTard();
  addEventListener('load', () => { plusTard(); setTimeout(plusTard, 3000); instantaneBientot(2500); setTimeout(instantane, 10000); }, { once: true });
})();
