// VRM Favoris Test — LE JETON DE LA PAGE. Vinted ne pose plus de <meta name="csrf-token"> : le jeton se lit dans les en-têtes des
// requêtes que la page de Vinted envoie elle-même (`x-csrf-token`), comme l'extension VRM (inject.js). Ce script, dans le monde
// de la page, le RELÈVE (jamais ne l'invente) et COMPTE ce qu'il voit (0.1.2 : diagnostic « injecté », « requêtes vues »). Il ne
// change aucune requête. Posé au chargement (manifeste) ET par le panneau dans un onglet déjà ouvert (idempotent).
(() => {
  if (window.__vrmTestCsrfPose) return; window.__vrmTestCsrfPose = true;
  window.__vrmTestRequetes = 0; window.__vrmTestAvecJeton = 0;
  const garder = (k, v) => { if (typeof v !== 'string' || !v) return false; const kl = String(k || '').toLowerCase(); if (kl === 'x-csrf-token') { window.__vrmTestCsrf = v; return true; } if (kl === 'x-anon-id') window.__vrmTestAnon = v; return false; };
  const lireEntetes = (h) => { let vu = false; try { if (!h) return false; if (h instanceof Headers) { h.forEach((v, k) => { vu = garder(k, v) || vu; }); return vu; } if (Array.isArray(h)) { h.forEach(([k, v]) => { vu = garder(k, v) || vu; }); return vu; } for (const k of Object.keys(h)) vu = garder(k, h[k]) || vu; } catch (_) {} return vu; };
  const f0 = window.fetch;
  window.fetch = function (entree, init) { try { window.__vrmTestRequetes++; let vu = false; if (init && init.headers) vu = lireEntetes(init.headers) || vu; if (entree && typeof entree === 'object' && entree.headers) vu = lireEntetes(entree.headers) || vu; if (vu) window.__vrmTestAvecJeton++; } catch (_) {} return f0.apply(this, arguments); };
  const o0 = XMLHttpRequest.prototype.open, s0 = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.open = function () { try { window.__vrmTestRequetes++; } catch (_) {} return o0.apply(this, arguments); };
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) { try { if (garder(k, v)) window.__vrmTestAvecJeton++; } catch (_) {} return s0.apply(this, arguments); };
})();
