// (24 déc., prop. 94) Le compteur public : un nombre LU par le serveur (api/_lib/compteur-public.js : agrégé, anonyme,
// arrondi vers le bas, en cache), affiché seulement s'il est sûr. Pas de réponse, pas de nombre ⇒ rien ne s'affiche.
(function () {
  var els = document.querySelectorAll('[data-compteur-public]');
  if (!els.length || !window.fetch) return;
  fetch('/api/compte?mode=compteur-public', { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    var n = j && j.ok === true && Number.isInteger(j.vendeurs) && j.vendeurs > 0 ? j.vendeurs : null;
    if (n == null) return;
    Array.prototype.forEach.call(els, function (el) {
      var loc = el.getAttribute('data-locale') || 'fr-FR';
      var forme = new Intl.PluralRules(loc).select(n) === 'one' ? 'data-un' : 'data-autre';
      el.textContent = String(el.getAttribute(forme) || '').replace('{n}', new Intl.NumberFormat(loc).format(n));
      el.setAttribute('data-compteur-n', String(n));
      el.hidden = false;
      var pq = el.nextElementSibling;
      if (pq && pq.hasAttribute('data-compteur-pq')) pq.hidden = false;
    });
  }).catch(function () {});
})();
