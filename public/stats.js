// ── LA MESURE D'AUDIENCE DE vrm.center (1er déc. 2026, décision de Julien : « active les stats ») ──
// Vercel Web Analytics, servi par vrm.center lui-même (/_vercel/insights/script.js) : AUCUN cookie, aucun
// identifiant stocké sur l'appareil, aucun service tiers, aucun événement personnalisé. Seulement des pages vues,
// agrégées. Ce qui part, et seulement ça : l'ADRESSE de la page, nettoyée ici avant tout envoi —
//   • jamais la suite de l'adresse (`?tab=…`, `?exemple`, un code de parrainage, un jeton) ni l'ancre (`#…`) ;
//   • tout morceau de chemin qui porte un chiffre ou est long (un N°, un identifiant) devient « :x » ;
//   • un lien de parrainage `/r/<code>` devient `/r/:x`.
// Seulement sur vrm.center (ni les bancs, ni les copies locales). Le taux visite → inscription se lit en comparant
// les pages vues de « / » (Vercel → Analytics) aux nouveaux comptes de l'onglet admin (récit du 1er déc.).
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
  } catch (e) { /* une mesure qui rate ne gêne jamais la page */ }
})();
