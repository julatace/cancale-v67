// VRM Relevé — monde ISOLÉ (document_start). Aucune requête, aucun clic :
//  1. le relais : il prend le canal privé ouvert par page.js (le premier seulement) et remet les formes au fond ;
//  2. la FORME des données embarquées de chaque page ouverte (`__NEXT_DATA__`, `<script type="application/json">`,
//     `ld+json`, états hydratés) : `mesForme` (regle.js, chargée avant ce fichier). Les scripts qui ne sont pas du JSON
//     (`self.__next_f`, `window.__…STATE__ =`) : leur présence et leur taille seulement.
/* global mesChemin, mesParams, mesForme */
(function () {
  'use strict';
  if (window.__vrmReleveRelais) return; window.__vrmReleveRelais = true;
  const vers = (m) => { try { chrome.runtime.sendMessage(Object.assign({ releve: true }, m), () => { void chrome.runtime.lastError; }); } catch (_) {} };
  let canal = null;
  window.addEventListener('message', (ev) => {
    try {
      if (canal || ev.source !== window || ev.origin !== location.origin || !ev.data || ev.data.__vrmReleve !== 'canal' || !ev.ports || !ev.ports[0]) return;
      canal = ev.ports[0];
      canal.onmessage = (e) => { const m = e && e.data; if (m && m.sorte === 'reponses' && Array.isArray(m.ev)) vers({ sorte: 'reponses', ev: m.ev }); };
      canal.postMessage({ ok: true });
    } catch (_) {}
  });
  // Le nom d'un élément : son id et ses attributs data-* — une valeur seulement si c'est un mot (jamais une donnée).
  const mot = (v) => /^[A-Za-z_][A-Za-z0-9_-]{0,39}$/.test(String(v || '')) && !/\d{2,}/.test(String(v));
  const nomDe = (s) => {
    const a = [];
    if (s.id) a.push('#' + (mot(s.id) ? s.id : '{x}'));
    for (const at of Array.from(s.attributes || [])) if (/^data-[a-z0-9-]{1,40}$/.test(at.name)) a.push(`[${at.name}${at.value ? '=' + (mot(at.value) ? at.value : '{x}') : ''}]`);
    return ('script' + a.join('')).slice(0, 200);
  };
  const ETAT_EN_LIGNE = /__INITIAL_STATE__|__PRELOADED_STATE__|__APOLLO_STATE__|__NUXT__|__REDUX_STATE__|window\.__[A-Za-z_]*(?:STATE|DATA|PROPS)[A-Za-z_]*\s*=/;
  const vus = new Set();
  const releverPage = () => {
    try {
      const elements = [];
      let nextF = 0, nextT = 0;
      for (const s of Array.from(document.scripts || [])) {
        if (s.src) continue;
        const t = s.textContent || '';
        if (!t.trim()) continue;
        const type = (s.getAttribute('type') || '').toLowerCase();
        if (s.id === '__NEXT_DATA__' || /json/.test(type)) {
          let j; try { j = JSON.parse(t); } catch (_) { j = undefined; }
          elements.push(Object.assign({ quoi: nomDe(s), type: /ld\+json/.test(type) ? 'ld+json' : 'json', taille: t.length }, j === undefined ? { illisible: true } : mesForme(j)));
        } else if (/self\.__next_f\.push/.test(t)) { nextF++; nextT += t.length; }
        else if (ETAT_EN_LIGNE.test(t)) elements.push({ quoi: nomDe(s), type: 'script-etat', taille: t.length });
        if (elements.length >= 40) break;
      }
      if (nextF) elements.push({ quoi: 'self.__next_f', type: 'next-flight', taille: nextT, morceaux: nextF });
      if (!elements.length) return;
      const chemin = mesChemin(location.pathname);
      const cle = chemin + '|' + elements.map((e) => e.quoi + ':' + (e.forme ? e.forme.length : e.taille)).join(',');
      if (vus.has(cle)) return;
      vus.add(cle);
      vers({ sorte: 'page', chemin, params: mesParams(location.href), elements });
    } catch (_) {}
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(releverPage, 0));
  else setTimeout(releverPage, 0);
  window.addEventListener('load', () => setTimeout(releverPage, 1500));
})();
