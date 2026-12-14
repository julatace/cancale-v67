// VRM Kops · relais.js — monde ISOLÉ de la page (8 déc., le « copieur »). Passe au fond ce que page.js a vu dans CETTE
// page (même fenêtre seulement), sans rien y ajouter. Aucun accès à la page, aucun clic.
(() => {
  'use strict';
  if (globalThis.__vrmKopsRelais) return;
  globalThis.__vrmKopsRelais = true;
  const ETIQ = '__vrmKopsCopie1';
  addEventListener('message', (ev) => {
    try {
      if (ev.source !== window) return;
      const d = ev.data;
      if (!d || typeof d !== 'object' || d[ETIQ] !== 1) return;
      const m = { kopsCopie: 1, page: String(d.page || ''), frame: d.frame === 'iframe' ? 'iframe' : 'haut', at: String(d.at || '') };
      if (d.element && typeof d.element === 'object') m.element = d.element;
      else if (d.vue && typeof d.vue === 'object') m.vue = d.vue;
      else if (d.pageVue && typeof d.pageVue === 'object') m.pageVue = d.pageVue;
      else return;
      chrome.runtime.sendMessage(m, () => { void chrome.runtime.lastError; });
    } catch (_) {}
  });
})();
