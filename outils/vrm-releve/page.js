// VRM Relevé — monde de la PAGE (document_start). On ÉCOUTE ce que la page reçoit, rien d'autre :
//  · aucune requête, aucun clic : on enveloppe `fetch` et `XMLHttpRequest` en appelant TOUJOURS ce qui était là avant
//    (le fetch natif, ou l'enveloppe d'une autre extension comme VRM, qui continue donc de recevoir ses réponses) ;
//  · la réponse est lue sur une COPIE (`clone()`) : la page et les autres écouteurs reçoivent la leur, intacte ;
//  · on garde : méthode, adresse complète, statut, type, corps JSON (2 Mo au plus, sinon tronqué et dit) — JAMAIS un
//    en-tête (ni Authorization, ni cookie : on ne les lit même pas) ;
//  · le relais (relais.js, monde isolé) reçoit par un canal privé (MessageChannel) et remet au fond.
(function () {
  'use strict';
  if (window.__vrmReleveVu) return;
  try { Object.defineProperty(window, '__vrmReleveVu', { value: true }); } catch (_) { return; }
  const MAX = 2 * 1024 * 1024;
  let port = null;
  const file = [];
  const ouvrirCanal = () => {
    try {
      const mc = new MessageChannel();
      mc.port1.onmessage = (e) => { if (!port && e && e.data && e.data.ok === true) { port = mc.port1; while (file.length) port.postMessage(file.shift()); } };
      window.postMessage({ __vrmReleve: 'canal' }, location.origin, [mc.port2]);
    } catch (_) {}
  };
  ouvrirCanal();
  let essais = 0;
  const relance = setInterval(() => { if (port || ++essais > 20) { clearInterval(relance); return; } ouvrirCanal(); }, 500);
  const envoyer = (m) => { if (port) { try { port.postMessage(m); } catch (_) {} } else { file.push(m); if (file.length > 300) file.shift(); } };
  const absolue = (u) => { try { return new URL(String(u || ''), location.href).href; } catch (_) { return String(u || ''); } };
  // Un corps « JSON » : annoncé comme tel, ou du texte qui en a la forme et se lit.
  const typeLisible = (type) => !type || /json|text\/plain|javascript/i.test(type);
  const estJson = (type, t) => {
    if (typeof t !== 'string' || !t) return false;
    if (/json/i.test(type || '')) return true;
    const d = t.trimStart()[0];
    if (d !== '{' && d !== '[') return false;
    if (t.length > 8 * MAX) return true;
    try { JSON.parse(t); return true; } catch (_) { return false; }
  };
  const garder = (via, methode, url, statut, type, t) => {
    try {
      if (!estJson(type, t)) return;
      envoyer({ sorte: 'reponse', via, methode: String(methode || 'GET').toUpperCase(), url: absolue(url), statut: Number(statut) || 0,
        type: String(type || '').slice(0, 120), corps: t.length > MAX ? t.slice(0, MAX) : t, tronque: t.length > MAX, tailleOrigine: t.length });
    } catch (_) {}
  };
  const commeAvant = (f, avant) => {
    try {
      for (const k of ['name', 'length']) Object.defineProperty(f, k, { value: avant[k], configurable: true });
      const texte = Function.prototype.toString.call(avant);
      Object.defineProperty(f, 'toString', { value: function toString() { return texte; }, configurable: true, writable: true });
    } catch (_) {}
    return f;
  };
  // ── fetch : chaîné sur ce qui était là ──
  const fetchAvant = window.fetch;
  if (typeof fetchAvant === 'function') {
    window.fetch = commeAvant(function (input, init) {
      let url = '', methode = 'GET';
      try {
        url = typeof input === 'string' ? input : (typeof URL !== 'undefined' && input instanceof URL) ? input.href : (input && input.url) || '';
        methode = (init && init.method) || (input && typeof input === 'object' && input.method) || 'GET';
      } catch (_) {}
      const p = fetchAvant.apply(this, arguments);
      try {
        p.then((res) => {
          try {
            const type = (res && res.headers && res.headers.get && res.headers.get('content-type')) || '';
            if (!typeLisible(type) || !res.clone) return;
            res.clone().text().then((t) => garder('fetch', methode, res.url || url, res.status, type, t), () => {});
          } catch (_) {}
        }, () => {});
      } catch (_) {}
      return p;
    }, fetchAvant);
  }
  // ── XMLHttpRequest : on note l'adresse à `open`, on lit à `loadend` (un écouteur de plus, rien de remplacé) ──
  const X = window.XMLHttpRequest;
  if (X && X.prototype) {
    const openAvant = X.prototype.open, sendAvant = X.prototype.send;
    X.prototype.open = commeAvant(function (methode, url) {
      try { this.__vrmReleve = { methode: String(methode || 'GET'), url: typeof url === 'string' ? url : String(url || '') }; } catch (_) {}
      return openAvant.apply(this, arguments);
    }, openAvant);
    X.prototype.send = commeAvant(function () {
      try {
        const x = this;
        x.addEventListener('loadend', function () {
          try {
            const r = x.__vrmReleve || {};
            const type = (x.getResponseHeader && x.getResponseHeader('content-type')) || '';
            let t = null;
            if (x.responseType === '' || x.responseType === 'text') t = x.responseText;
            else if (x.responseType === 'json') t = x.response == null ? null : JSON.stringify(x.response);
            if (typeof t === 'string' && (x.responseType === 'json' || typeLisible(type))) garder('xhr', r.methode, x.responseURL || r.url, x.status, type || (x.responseType === 'json' ? 'application/json' : ''), t);
          } catch (_) {}
        });
      } catch (_) {}
      return sendAvant.apply(this, arguments);
    }, sendAvant);
  }
})();
