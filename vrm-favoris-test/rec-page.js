// VRM Enregistreur — DANS LA PAGE vinted.fr (monde MAIN, dès son chargement). Il n'agit JAMAIS : il OBSERVE, et seulement entre
// « Démarrer » et « Arrêter » (le pont lui dit l'état). Ce qu'il note est une FORME, jamais une valeur :
//   · requêtes (fetch, XHR) : méthode, hôte (www/api), chemin aux nombres remplacés par :id1, :id2… (le même nombre garde le même
//     rang, pour lire l'ordre), noms des paramètres, NOMS des en-têtes (x-csrf-token / x-anon-id : présent + longueur), forme du
//     corps (clés, types, longueur des textes), statut et forme de la réponse ;
//   · gestes : clics (rôle, libellé court d'un BOUTON seulement, sélecteur stable, page), saisies (champ, longueur), navigation ;
//   · le jeton : où il est LISIBLE dans la page (meta, __NEXT_DATA__, objets globaux, cookie non HttpOnly, stockages) — présent
//     et longueur, jamais la valeur.
(() => {
  if (window.__vrmRecPose) return; window.__vrmRecPose = true;
  let actif = false, n = 0;
  const ids = new Map();   // valeur → rang (la valeur ne sort jamais d'ici)
  const rang = (v) => { const k = String(v); if (!ids.has(k)) ids.set(k, ids.size + 1); return ids.get(k); };
  const t0 = Date.now();
  const envoyer = (e) => { if (!actif) return; e.n = ++n; e.t = Math.round((Date.now() - t0) / 100) / 10; try { window.postMessage({ vrmRecEvenement: true, e }, location.origin); } catch (_) {} };
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.vrmRecEtat !== true) return;
    const avant = actif; actif = !!ev.data.actif;
    if (actif && !avant) { envoyer({ type: 'page', page: chemin(location.href) }); sourcesJeton(); }
  });
  window.postMessage({ vrmRecDemande: true }, location.origin);

  // ── LES FORMES ──
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  function chemin(u) {
    try {
      const x = new URL(String(u), location.href);
      const hote = x.hostname === location.hostname ? 'page' : (/^([a-z0-9-]+)\.vinted\./i.exec(x.hostname) || [])[1] || 'autre-hote';
      const p = x.pathname.split('/').map((s) => (/^\d+$/.test(s) ? ':id' + rang(s) : UUID.test(s) ? ':uuid' + rang(s) : /^\d+-/.test(s) ? ':id' + rang(s.split('-')[0]) + '-…' : s.length > 40 ? ':long' : s)).join('/');
      const q = [...x.searchParams.keys()];
      return `${hote}${p}${q.length ? '?' + q.join('&') : ''}`;
    } catch (_) { return ':url-illisible'; }
  }
  function forme(v, prof = 0) {
    if (v === null) return 'null';
    if (typeof v === 'string') return UUID.test(v) ? 'uuid' : /^\d+$/.test(v) ? 'nombre-texte' : `texte(${v.length})`;
    if (typeof v === 'number') return 'nombre';
    if (typeof v === 'boolean') return 'booléen';
    if (Array.isArray(v)) return `[${v.length}]${v.length ? forme(v[0], prof + 1) : ''}`;
    if (typeof v === 'object') { if (prof > 3) return '{…}'; return '{' + Object.keys(v).slice(0, 20).map((k) => `${/^\d+$/.test(k) ? ':cle' : k}:${forme(v[k], prof + 1)}`).join(', ') + '}'; }
    return typeof v;
  }
  function formeCorps(b) {
    if (b == null) return '';
    try {
      if (typeof b === 'string') { try { return forme(JSON.parse(b)); } catch (_) { return /=/.test(b) ? 'formulaire{' + b.split('&').map((p) => p.split('=')[0]).join(', ') + '}' : `texte(${b.length})`; } }
      if (typeof FormData !== 'undefined' && b instanceof FormData) return 'FormData{' + [...b.keys()].join(', ') + '}';
      if (typeof URLSearchParams !== 'undefined' && b instanceof URLSearchParams) return 'formulaire{' + [...b.keys()].join(', ') + '}';
      if (typeof Blob !== 'undefined' && b instanceof Blob) return `blob(${b.size})`;
    } catch (_) {}
    return typeof b;
  }
  const SENSIBLES = /^(x-csrf-token|x-anon-id|authorization|cookie)$/i;
  function entetes(h) {
    const out = [];
    try {
      const ajouter = (k, v) => { const kl = String(k).toLowerCase(); out.push(SENSIBLES.test(kl) ? `${kl}=présent(${String(v || '').length})` : kl); };
      if (!h) return out;
      if (h instanceof Headers) h.forEach((v, k) => ajouter(k, v)); else if (Array.isArray(h)) h.forEach(([k, v]) => ajouter(k, v)); else for (const k of Object.keys(h)) ajouter(k, h[k]);
    } catch (_) {}
    return out;
  }
  async function formeReponse(r) { try { const t = await r.clone().text(); try { return forme(JSON.parse(t)); } catch (_) { return `texte(${t.length})`; } } catch (_) { return '?'; } }

  // ── LES REQUÊTES ──
  const f0 = window.fetch;
  window.fetch = function (entree, init) {
    const p = f0.apply(this, arguments);
    if (actif) try {
      const url = typeof entree === 'string' ? entree : (entree && entree.url) || String(entree);
      const m = String((init && init.method) || (entree && entree.method) || 'GET').toUpperCase();
      const h = entetes((init && init.headers) || (entree && entree.headers));
      const c = formeCorps(init && init.body);
      p.then(async (r) => envoyer({ type: 'requête', via: 'fetch', m, chemin: chemin(url), entetes: h, corps: c, statut: r.status, reponse: await formeReponse(r) }))
        .catch(() => envoyer({ type: 'requête', via: 'fetch', m, chemin: chemin(url), entetes: h, corps: c, statut: 'échec réseau' }));
    } catch (_) {}
    return p;
  };
  const X = XMLHttpRequest.prototype, o0 = X.open, s0 = X.setRequestHeader, e0 = X.send;
  X.open = function (m, u) { this.__vrmRec = { m: String(m || 'GET').toUpperCase(), u, h: [] }; return o0.apply(this, arguments); };
  X.setRequestHeader = function (k, v) { try { if (this.__vrmRec) this.__vrmRec.h.push(...entetes({ [k]: v })); } catch (_) {} return s0.apply(this, arguments); };
  X.send = function (b) {
    const r = this.__vrmRec;
    if (actif && r) { const c = formeCorps(b); this.addEventListener('loadend', () => { let rep = '?'; try { rep = forme(JSON.parse(this.responseText)); } catch (_) { rep = `texte(${String(this.responseText || '').length})`; } envoyer({ type: 'requête', via: 'xhr', m: r.m, chemin: chemin(r.u), entetes: r.h, corps: c, statut: this.status, reponse: rep }); }); }
    return e0.apply(this, arguments);
  };

  // ── LES GESTES ──
  function selecteur(el) {
    const tid = el.getAttribute && (el.getAttribute('data-testid') || el.getAttribute('data-test-id'));
    if (tid) return `[data-testid="${tid.replace(/\d+/g, 'N').slice(0, 60)}"]`;
    if (el.id && !/\d{3,}/.test(el.id)) return '#' + el.id.slice(0, 40);
    const nom = el.getAttribute && el.getAttribute('name'); if (nom) return `${el.tagName.toLowerCase()}[name="${nom.slice(0, 30)}"]`;
    const cls = String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').split(/\s+/).filter((c) => c && !/\d{3,}/.test(c)).slice(0, 2);
    return el.tagName.toLowerCase() + (cls.length ? '.' + cls.join('.') : '');
  }
  const propre = (s) => String(s || '').replace(/\s+/g, ' ').replace(/\d+([.,]\d+)?/g, 'nombre').trim().slice(0, 40);
  document.addEventListener('click', (ev) => {
    if (!actif) return;
    const el = ev.target && ev.target.closest && ev.target.closest('button, a, [role="button"], [role="menuitem"], [role="tab"], input, label, textarea, select, [data-testid]');
    if (!el) return;
    const role = el.getAttribute('role') || el.tagName.toLowerCase() + (el.type ? `[${el.type}]` : '');
    // Le libellé : celui d'un BOUTON seulement (« Envoyer », « Faire une offre ») ; jamais le texte d'un lien (pseudo, titre).
    const bouton = /^(button|input\[submit\]|input\[button\])/.test(role) || el.getAttribute('role') === 'button' || el.getAttribute('role') === 'menuitem' || el.getAttribute('role') === 'tab';
    envoyer({ type: 'clic', role, libelle: bouton ? propre(el.getAttribute('aria-label') || el.innerText || el.value) : '', selecteur: selecteur(el), lien: el.tagName === 'A' ? chemin(el.href) : '', page: chemin(location.href) });
  }, true);
  const longueurs = new WeakMap();
  document.addEventListener('input', (ev) => { const el = ev.target; if (!actif || !el || !('value' in el)) return; longueurs.set(el, String(el.value || '').length); }, true);
  // Un champ de TEXTE est noté une fois, à sa sortie (focusout) ; « change » ne note que les autres (case, liste, fichier).
  document.addEventListener('change', (ev) => { const el = ev.target; if (!actif || !el || longueurs.has(el) || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && /^(text|search|email|tel|number|url|password)?$/.test(el.type || ''))) return; envoyer({ type: 'saisie', champ: selecteur(el), libelle: propre(el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('placeholder'))), longueur: 'value' in el ? String(el.value || '').length : 0, page: chemin(location.href) }); }, true);
  document.addEventListener('focusout', (ev) => { const el = ev.target; if (!actif || !el || !longueurs.has(el)) return; envoyer({ type: 'saisie', champ: selecteur(el), libelle: propre(el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('placeholder'))), longueur: longueurs.get(el), page: chemin(location.href) }); longueurs.delete(el); }, true);
  const hp = history.pushState, hr = history.replaceState;
  history.pushState = function () { const r = hp.apply(this, arguments); envoyer({ type: 'navigation', page: chemin(location.href) }); return r; };
  history.replaceState = function () { const r = hr.apply(this, arguments); envoyer({ type: 'navigation', page: chemin(location.href), remplace: true }); return r; };
  window.addEventListener('popstate', () => envoyer({ type: 'navigation', page: chemin(location.href), retour: true }));

  // ── D'OÙ VIENT LE JETON (présent + longueur, jamais la valeur) ──
  function sourcesJeton() {
    const s = [];
    try { const mt = document.querySelector('meta[name="csrf-token"]'); s.push(`meta csrf-token : ${mt && mt.content ? 'présent(' + mt.content.length + ')' : 'absent'}`); } catch (_) {}
    try {
      const nd = document.getElementById('__NEXT_DATA__');
      const txt = nd ? nd.textContent || '' : '';
      const m = /"(csrf[_-]?token|csrfToken|CSRF_TOKEN)"\s*:\s*"([^"]{8,})"/i.exec(txt);
      s.push(`__NEXT_DATA__ : ${nd ? 'présent' : 'absent'} · clé jeton : ${m ? m[1] + ' présent(' + m[2].length + ')' : 'absente'}`);
    } catch (_) {}
    try {
      let vu = '';
      for (const sc of document.querySelectorAll('script:not([src])')) { const m = /["']?(csrf[_-]?token|csrfToken|CSRF_TOKEN)["']?\s*[:=]\s*\\?["']([^"'\\]{8,})/i.exec(sc.textContent || ''); if (m) { vu = `${m[1]} présent(${m[2].length})`; break; } }
      s.push(`scripts de la page : ${vu || 'aucun jeton écrit'}`);
    } catch (_) {}
    try { const g = Object.keys(window).filter((k) => /csrf/i.test(k)); s.push(`objets globaux « csrf » : ${g.length ? g.map((k) => k + (typeof window[k] === 'string' ? ' présent(' + window[k].length + ')' : ' (' + typeof window[k] + ')')).join(', ') : 'aucun'}`); } catch (_) {}
    try { const c = String(document.cookie || '').split(';').map((x) => x.trim().split('=')).filter(([k]) => k); const j = c.filter(([k]) => /csrf|xsrf/i.test(k)); s.push(`cookies lisibles : ${c.length} (noms « csrf » : ${j.length ? j.map(([k, v]) => k + ' présent(' + String(v || '').length + ')').join(', ') : 'aucun'})`); } catch (_) {}
    for (const [nom, st] of [['localStorage', window.localStorage], ['sessionStorage', window.sessionStorage]]) {
      try { const ks = []; for (let i = 0; i < st.length; i++) { const k = st.key(i); if (/csrf|xsrf|token/i.test(k)) ks.push(k.replace(/\d{3,}/g, 'N') + ' présent(' + String(st.getItem(k) || '').length + ')'); } s.push(`${nom} : ${ks.length ? ks.join(', ') : 'aucune clé « csrf/token »'}`); } catch (_) {}
    }
    envoyer({ type: 'jeton', sources: s });
  }
  window.addEventListener('load', () => { if (actif) { envoyer({ type: 'page', page: chemin(location.href), chargee: true }); sourcesJeton(); } });
})();
