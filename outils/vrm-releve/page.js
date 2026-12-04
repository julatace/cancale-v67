// VRM Relevé — monde de la PAGE (document_start). On ÉCOUTE ce que la page reçoit, rien d'autre :
//  · aucune requête, aucun clic : `fetch` et `XMLHttpRequest` sont enveloppés en appelant TOUJOURS ce qui était là avant
//    (le fetch natif, ou l'enveloppe d'une autre extension comme VRM, qui continue donc de recevoir ses réponses) ;
//  · la réponse est lue sur une COPIE (`clone()`) : la page et les autres écouteurs reçoivent la leur, intacte ;
//  · on ne garde que la FORME (`<forme-regle>`, calculée ICI : aucune valeur ne quitte la page) ; aucun en-tête n'est lu ;
//  · regroupé par chemin, remis toutes les 2 s au relais (relais.js) par un canal privé (MessageChannel).
(function () {
  'use strict';
  if (window.__vrmReleveVu) return;
  try { Object.defineProperty(window, '__vrmReleveVu', { value: true }); } catch (_) { return; }
  // <forme-regle> — ne garde d'une réponse que sa FORME : le chemin de l'adresse (un nombre, un uuid, un segment qui porte
  // 3 chiffres ou plus ⇒ :id ; ce qui suit /member/, /user/… ou ne ressemble pas à un mot ⇒ :x), les NOMS des paramètres,
  // et pour le corps les chemins des clés, le TYPE de chaque feuille (string, number, boolean, null) et la longueur des
  // listes. JAMAIS une valeur : ni nom, adresse, e-mail, IBAN, message, ni montant. Une clé qui ressemble à une donnée
  // (deux chiffres de suite, @, espace, plus de 40 signes) devient {k} ; un objet-dictionnaire n'a qu'une entrée {k}.
  const MES_FORME_MAX = 120, MES_PROF_MAX = 6, MES_TYPES = /^(?:string|number|boolean|null|objet|liste)$/;
  function mesCle(k) { const t = String(k == null ? '' : k); return t === '{k}' || (/^[A-Za-z_$][A-Za-z0-9_$-]{0,39}$/.test(t) && !/\d{2,}/.test(t)) ? t : '{k}'; }
  function mesSegment(s, avant) {
    const x = String(s == null ? '' : s);
    if (!x || x === ':id' || x === ':x') return x;
    if (/^\d+$/.test(x) || /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x) || /^[0-9a-f]{16,}$/i.test(x) || /\d{3,}/.test(x)) return ':id';
    if (/^(?:member|members|user|users|profile|profiles|u|seller|sellers|buyer|buyers|people)$/i.test(String(avant || '')) && !/^(?:me|current|current_user|self|settings|notifications|items|favourites|favorites|feedback|feedbacks)$/i.test(x)) return ':x';
    if (x.length > 40 || !/^[A-Za-z0-9_.~-]+$/.test(x)) return ':x';
    return x;
  }
  function mesChemin(p) {
    let s = String(p == null ? '' : p).split(/[?#]/)[0];
    try { s = decodeURIComponent(s); } catch (_) {}
    const a = s.split('/').slice(0, 14);
    return a.map((x, i) => (i === 0 ? '' : mesSegment(x, a[i - 1]))).join('/').slice(0, 200);
  }
  function mesParams(url) {
    const out = [];
    try { for (const k of new URL(String(url || ''), 'https://x.invalid/').searchParams.keys()) { const c = mesCle(k); if (!out.includes(c)) out.push(c); if (out.length >= 20) break; } } catch (_) {}
    return out;
  }
  // { forme: ['chemin:type', …], listes: { chemin: longueur } } — chemin racine « $ », élément de liste « [] ».
  function mesForme(v) {
    const forme = new Set(), listes = {};
    const marche = (x, pre, prof) => {
      if (forme.size >= MES_FORME_MAX) return;
      if (Array.isArray(x)) {
        forme.add(pre + ':liste'); listes[pre] = Math.max(Number(listes[pre]) || 0, Math.min(x.length, 100000));
        if (prof < MES_PROF_MAX) { let n = 0; for (const e of x) { if (e == null) continue; marche(e, pre + '[]', prof + 1); if (++n >= 3) break; } }
        return;
      }
      if (x && typeof x === 'object') {
        forme.add(pre + ':objet');
        if (prof >= MES_PROF_MAX) return;
        const ks = Object.keys(x), sures = ks.map(mesCle), nk = sures.filter((c) => c === '{k}').length;
        if (ks.length > 40 || nk * 2 > ks.length) { let n = 0; for (const k of ks) { marche(x[k], pre + '.{k}', prof + 1); if (++n >= 3) break; } return; }
        for (let i = 0; i < ks.length && i < 60; i++) marche(x[ks[i]], pre + '.' + sures[i], prof + 1);
        return;
      }
      forme.add(pre + ':' + (x === null ? 'null' : typeof x === 'string' ? 'string' : typeof x === 'number' ? 'number' : typeof x === 'boolean' ? 'boolean' : 'null'));
    };
    try { marche(v, '$', 0); } catch (_) {}
    return { forme: [...forme].slice(0, MES_FORME_MAX), listes };
  }
  // Une forme déjà faite, repassée à la règle (le fond) : ce qui n'a pas la forme « chemin:type » tombe.
  function mesFormeSure(l) {
    const out = [];
    for (const s of (Array.isArray(l) ? l : []).slice(0, MES_FORME_MAX)) {
      const m = /^(\$[^:]{0,240}):([a-z]{1,8})$/.exec(String(s == null ? '' : s));
      if (!m || !MES_TYPES.test(m[2])) continue;
      // Un segment qui n'est pas déjà propre (une donnée découpée par ses points) fait tomber TOUTE l'entrée.
      const ch = m[1].split('.').map((p, i) => { if (i === 0) return /^\$(?:\[\])*$/.test(p) ? p : null; const a = /^(.*?)((?:\[\])*)$/.exec(p); return mesCle(a[1]) === a[1] ? a[1] + a[2] : null; });
      if (ch.includes(null)) continue;
      const t = ch.join('.') + ':' + m[2];
      if (!out.includes(t)) out.push(t);
    }
    return out;
  }
  // </forme-regle>
  let port = null, minut = null;
  const tampon = new Map();
  const ouvrirCanal = () => {
    try {
      const mc = new MessageChannel();
      mc.port1.onmessage = (e) => { if (!port && e && e.data && e.data.ok === true) { port = mc.port1; if (tampon.size) vider(); } };
      window.postMessage({ __vrmReleve: 'canal' }, location.origin, [mc.port2]);
    } catch (_) {}
  };
  ouvrirCanal();
  let essais = 0;
  const relance = setInterval(() => { if (port || ++essais > 20) { clearInterval(relance); return; } ouvrirCanal(); }, 500);
  const vider = () => { minut = null; if (!port || !tampon.size) return; const ev = [...tampon.values()].slice(0, 100); tampon.clear(); try { port.postMessage({ sorte: 'reponses', ev }); } catch (_) {} };
  const typeLisible = (type) => !type || /json|text\/plain|javascript/i.test(type);
  const noter = (via, methode, url, statut, type, t) => {
    try {
      if (typeof t !== 'string' || !t) return;
      let j;
      const d = t.trimStart()[0];
      if (!/json/i.test(type || '') && d !== '{' && d !== '[') return;
      try { j = t.length < 20000000 ? JSON.parse(t) : undefined; } catch (_) { j = undefined; }
      if (j === undefined && !/json/i.test(type || '')) return;
      let u; try { u = new URL(String(url || ''), location.href); } catch (_) { return; }
      const m = String(methode || 'GET').toUpperCase().slice(0, 10), h = u.hostname.toLowerCase(), p = mesChemin(u.pathname), q = mesParams(u.href), st = Number(statut) || 0;
      const f = j === undefined ? null : mesForme(j);
      const cle = m + ' ' + h + ' ' + p;
      let e = tampon.get(cle);
      if (!e) { if (tampon.size >= 300) return; e = { via: [], methode: m, hote: h, chemin: p, params: [], statuts: {}, types: [], forme: [], listes: {}, vues: 0, tailleMax: 0 }; tampon.set(cle, e); }
      e.vues++; e.statuts[st] = (e.statuts[st] || 0) + 1; e.tailleMax = Math.max(e.tailleMax, t.length);
      if (!e.via.includes(via)) e.via.push(via);
      const ty = String(type || '').split(';')[0].trim().toLowerCase().slice(0, 60); if (ty && !e.types.includes(ty) && e.types.length < 4) e.types.push(ty);
      for (const k of q) if (!e.params.includes(k) && e.params.length < 20) e.params.push(k);
      if (f) { for (const s of f.forme) if (!e.forme.includes(s) && e.forme.length < MES_FORME_MAX) e.forme.push(s); for (const k of Object.keys(f.listes)) e.listes[k] = Math.max(Number(e.listes[k]) || 0, f.listes[k]); }
      if (!minut) minut = setTimeout(vider, 2000);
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
            res.clone().text().then((t) => noter('fetch', methode, res.url || url, res.status, type, t), () => {});
          } catch (_) {}
        }, () => {});
      } catch (_) {}
      return p;
    }, fetchAvant);
  }
  // ── XMLHttpRequest : l'adresse notée à `open`, la réponse lue à `loadend` (un écouteur de plus, rien de remplacé) ──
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
            if (typeof t === 'string' && (x.responseType === 'json' || typeLisible(type))) noter('xhr', r.methode, x.responseURL || r.url, x.status, type || (x.responseType === 'json' ? 'application/json' : ''), t);
          } catch (_) {}
        });
      } catch (_) {}
      return sendAvant.apply(this, arguments);
    }, sendAvant);
  }
  try { window.addEventListener('pagehide', () => { if (tampon.size) vider(); }); } catch (_) {}
})();
