// (13 déc. 2026, plus aucune animation) Si l'app n'est pas ouverte au bout de 8 s, la phrase « Ça prend plus de temps
// que d'habitude » et « Recharger » apparaissent d'un coup (avant : une animation CSS de 8 s de délai). Aucun mouvement.
(function () {
  try {
    setTimeout(function () {
      var d = document.getElementById('vrm-demarrage');
      if (d && d.isConnected) d.setAttribute('data-boot-lent', '');
    }, 8000);
  } catch (_) {}
})();
