// VRM Relevé — monde ISOLÉ (document_start). Deux rôles, aucune requête, aucun clic :
//  1. le relais : il prend le canal privé ouvert par page.js (le premier seulement) et remet chaque réponse au fond ;
//  2. les DONNÉES EMBARQUÉES de chaque page ouverte, lues dans le HTML une fois chargé : `__NEXT_DATA__`, les
//     `<script type="application/json">` et `ld+json` (états hydratés, magasins React), et les scripts en ligne qui
//     posent un état (`self.__next_f.push`, `window.__…STATE__`, `__NUXT__`…). 2 Mo par élément, sinon tronqué et dit.
(function () {
  'use strict';
  if (window.__vrmReleveRelais) return; window.__vrmReleveRelais = true;
  const MAX = 2 * 1024 * 1024;
  const vers = (m) => { try { chrome.runtime.sendMessage(Object.assign({ releve: true, page: location.href }, m), () => { void chrome.runtime.lastError; }); } catch (_) {} };
  let canal = null;
  window.addEventListener('message', (ev) => {
    try {
      if (canal || ev.source !== window || ev.origin !== location.origin || !ev.data || ev.data.__vrmReleve !== 'canal' || !ev.ports || !ev.ports[0]) return;
      canal = ev.ports[0];
      canal.onmessage = (e) => { const m = e && e.data; if (m && m.sorte === 'reponse') vers(m); };
      canal.postMessage({ ok: true });
    } catch (_) {}
  });
  const coupe = (t) => ({ contenu: t.length > MAX ? t.slice(0, MAX) : t, tronque: t.length > MAX, tailleOrigine: t.length });
  const nomDe = (s) => {
    const a = [];
    if (s.id) a.push('#' + s.id);
    for (const at of Array.from(s.attributes || [])) if (/^data-|^type$/.test(at.name)) a.push(`[${at.name}${at.value && at.value.length < 80 ? '="' + at.value + '"' : ''}]`);
    return ('script' + a.join('')).slice(0, 200);
  };
  const ETAT_EN_LIGNE = /self\.__next_f\.push|__NEXT_DATA__|__INITIAL_STATE__|__PRELOADED_STATE__|__APOLLO_STATE__|__NUXT__|__REDUX_STATE__|window\.__[A-Za-z_]*(?:STATE|DATA|PROPS)[A-Za-z_]*\s*=/;
  const vus = new Set();
  const releverPage = () => {
    try {
      const elements = [];
      const nextF = [];
      for (const s of Array.from(document.scripts || [])) {
        if (s.src) continue;
        const t = s.textContent || '';
        if (!t.trim()) continue;
        const type = (s.getAttribute('type') || '').toLowerCase();
        if (s.id === '__NEXT_DATA__' || /json/.test(type)) elements.push(Object.assign({ quoi: nomDe(s), type: type || 'script' }, coupe(t)));
        else if (/self\.__next_f\.push/.test(t)) nextF.push(t);
        else if (ETAT_EN_LIGNE.test(t)) elements.push(Object.assign({ quoi: nomDe(s), type: 'script-etat' }, coupe(t)));
        if (elements.length >= 59) break;
      }
      if (nextF.length) elements.push(Object.assign({ quoi: 'self.__next_f (' + nextF.length + ' morceaux)', type: 'next-flight' }, coupe(nextF.join('\n'))));
      if (!elements.length) return;
      const cle = location.href + '|' + elements.map((e) => e.quoi + ':' + e.tailleOrigine).join(',');
      if (vus.has(cle)) return;
      vus.add(cle);
      vers({ sorte: 'page', url: location.href, titre: String(document.title || '').slice(0, 300), elements });
    } catch (_) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(releverPage, 0));
  else setTimeout(releverPage, 0);
  window.addEventListener('load', () => setTimeout(releverPage, 1500));
})();
