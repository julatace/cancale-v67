// ════════════════════════════════════════════════════════════════════════════
//  VRM APPRENTIE — LES REQUÊTES DE LA PAGE, EN FORME SEULEMENT (monde de la page, document_start).
//  On REGARDE ce que la page de Leboncoin / Vestiaire envoie elle-même pendant que Julien publie : méthode, adresse
//  (sa forme), clés et types du corps et de la réponse. Jamais une valeur, jamais un en-tête, jamais un cookie.
//  Éteint tant que l'apprentie n'enregistre pas (`data-vrm-apprentie="1"` posé par apprentie.js sur <html>).
//  Rien n'est envoyé, rien n'est modifié : la requête de la page part telle quelle, la réponse lui revient telle quelle.
// ════════════════════════════════════════════════════════════════════════════
(() => {
  if (window.__vrmApprentieReseau) return;
  window.__vrmApprentieReseau = true;
  const R = window.VrmApprentieRegle;
  if (!R) return;
  const actif = () => { try { return document.documentElement.getAttribute('data-vrm-apprentie') === '1'; } catch (_) { return false; } };
  const debut = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const dire = (q) => { try { window.postMessage({ __vrmApprentieReseau: 1, q }, location.origin); } catch (_) {} };
  async function formeReponse(res) {
    try {
      const ct = String(res.headers.get('content-type') || '');
      if (!/json/i.test(ct)) return [];
      const l = Number(res.headers.get('content-length') || 0);
      if (l > 2e6) return ['(racine):gros'];
      return R.formeValeur(await res.clone().json());
    } catch (_) { return []; }
  }
  const noter = (m, url, corps, st, reponse, ms) => {
    const a = R.formeAdresse(url, location.href);
    if (!a) return;
    dire({ m: String(m || 'GET').toUpperCase(), h: a.h, p: a.p, q: a.q, corps, st, reponse, ms: Math.round(ms) });
  };

  const fetch0 = window.fetch;
  if (typeof fetch0 === 'function') {
    window.fetch = function (entree, init) {
      if (!actif()) return fetch0.apply(this, arguments);
      let m = 'GET', url = '', corps = [];
      try {
        if (typeof Request !== 'undefined' && entree instanceof Request) { m = entree.method; url = entree.url; }
        else url = String(entree && entree.href || entree);
        if (init && init.method) m = init.method;
        corps = init && 'body' in init ? R.formeCorps(init.body) : [];
      } catch (_) {}
      const t0 = debut();
      const p = fetch0.apply(this, arguments);
      try {
        p.then(async (res) => { noter(m, url, corps, res.status, await formeReponse(res), debut() - t0); }, () => noter(m, url, corps, 0, [], debut() - t0));
      } catch (_) {}
      return p;
    };
  }
  const X = window.XMLHttpRequest && window.XMLHttpRequest.prototype;
  if (X) {
    const open0 = X.open, send0 = X.send;
    X.open = function (m, url) { try { this.__vrmA = { m, url: String(url) }; } catch (_) {} return open0.apply(this, arguments); };
    X.send = function (b) {
      if (actif() && this.__vrmA) {
        const info = this.__vrmA, t0 = debut();
        let corps = []; try { corps = R.formeCorps(b); } catch (_) {}
        try {
          this.addEventListener('loadend', () => {
            let rep = [];
            try { if (/json/i.test(String(this.getResponseHeader('content-type') || ''))) { const j = this.responseType === 'json' ? this.response : (this.responseType === '' || this.responseType === 'text' ? JSON.parse(this.responseText) : null); if (j != null) rep = R.formeValeur(j); } } catch (_) { rep = []; }
            noter(info.m, info.url, corps, this.status, rep, debut() - t0);
          });
        } catch (_) {}
      }
      return send0.apply(this, arguments);
    };
  }
})();
