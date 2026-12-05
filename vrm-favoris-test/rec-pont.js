// VRM Enregistreur — le PONT (monde isolé) : dit à la page si l'enregistrement est actif, et passe ses événements au fond.
(() => {
  const dire = (actif) => window.postMessage({ vrmRecEtat: true, actif: !!actif }, location.origin);
  chrome.storage.local.get('vrmRecActif').then((v) => dire(v.vrmRecActif)).catch(() => {});
  chrome.storage.onChanged.addListener((c) => { if (c.vrmRecActif) dire(c.vrmRecActif.newValue); });
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.vrmRecEvenement !== true || !ev.data.e) return;
    try { chrome.runtime.sendMessage({ vrmRec: 'evenement', e: ev.data.e }); } catch (_) {}
  });
  window.addEventListener('message', (ev) => { if (ev.source === window && ev.data && ev.data.vrmRecDemande === true) chrome.storage.local.get('vrmRecActif').then((v) => dire(v.vrmRecActif)).catch(() => {}); });
})();
