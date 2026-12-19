// Mesure d'audience sans cookie (Vercel Web Analytics, même origine), vrm.center seul ; adresse nettoyée avant
// l'envoi (ni requête, ni ancre, ni N°/identifiant). Détail : docs/passation/2026-12-01-accueil-public.md.
(function () {
  // (18 déc.) La valeur de MESURE_AUDIENCE (src/accueil-reglages.js) : éteinte, rien n'est chargé ni envoyé.
  // scripts/audit-confidentialite-sous-traitants.cjs exige que les deux soient identiques.
  var MESURE_AUDIENCE = false;
  try {
    if (!MESURE_AUDIENCE) return;
    if (location.hostname !== 'vrm.center') return;
    var nettoyer = function (u) {
      try {
        var x = new URL(u, location.origin);
        var morceaux = x.pathname.split('/');
        if (morceaux[1] === 'r' && morceaux.length > 2) return x.origin + '/r/:x';
        return x.origin + morceaux.map(function (m) { return /\d/.test(m) || m.length > 24 ? ':x' : m; }).join('/');
      } catch (e) { return location.origin + '/'; }
    };
    window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
    window.va('beforeSend', function (ev) { if (!ev) return null; ev.url = nettoyer(ev.url); return ev; });
    // (6 déc.) Le script n'est posé que s'il est servi en JavaScript : tant que Web Analytics n'est pas activé sur
    // Vercel, l'adresse répond 404 en texte et la console criait une erreur à chaque ouverture.
    var src = '/_vercel/insights/script.js';
    if (typeof fetch !== 'function') return;
    fetch(src, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      var type = (r && r.headers && r.headers.get('content-type')) || '';
      if (!r.ok || !/javascript/i.test(type)) return;
      var s = document.createElement('script');
      s.defer = true; s.src = src;
      document.head.appendChild(s);
    }).catch(function () { /* jamais gênant */ });
  } catch (e) { /* jamais gênant */ }
})();
