// VRM Favoris Test 0.1.1 — LE JETON DE LA PAGE (5 déc., rapport de Julien : « jeton csrf NON » puis HTTP 400 à la création).
// Vinted ne pose plus de balise <meta name="csrf-token"> : le jeton ne se lit que dans les en-têtes des requêtes que la page
// de Vinted envoie elle-même (`x-csrf-token`), comme le fait l'extension VRM (inject.js). Ce script, dans le monde de la page
// et dès son chargement, le RELÈVE (jamais ne l'invente) et le garde dans la page pour le panneau. Il ne change aucune requête.
(() => {
  if (window.__vrmTestCsrfPose) return; window.__vrmTestCsrfPose = true;
  const garder = (k, v) => { if (typeof v !== 'string' || !v) return; const kl = String(k || '').toLowerCase(); if (kl === 'x-csrf-token') window.__vrmTestCsrf = v; else if (kl === 'x-anon-id') window.__vrmTestAnon = v; };
  const lireEntetes = (h) => { try { if (!h) return; if (h instanceof Headers) { h.forEach((v, k) => garder(k, v)); return; } if (Array.isArray(h)) { h.forEach(([k, v]) => garder(k, v)); return; } for (const k of Object.keys(h)) garder(k, h[k]); } catch (_) {} };
  const f0 = window.fetch;
  window.fetch = function (entree, init) { try { if (init && init.headers) lireEntetes(init.headers); if (entree && typeof entree === 'object' && entree.headers) lireEntetes(entree.headers); } catch (_) {} return f0.apply(this, arguments); };
  const s0 = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.setRequestHeader = function (k, v) { try { garder(k, v); } catch (_) {} return s0.apply(this, arguments); };
})();
