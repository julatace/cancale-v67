// Mesure d'audience sans cookie (Vercel Web Analytics, même origine), vrm.center seul ; adresse nettoyée avant
// l'envoi (ni requête, ni ancre, ni N°/identifiant). Détail : docs/passation/2026-12-01-accueil-public.md.
(function () {
  try {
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
    var s = document.createElement('script');
    s.defer = true; s.src = '/_vercel/insights/script.js';
    document.head.appendChild(s);
  } catch (e) { /* jamais gênant */ }
})();
