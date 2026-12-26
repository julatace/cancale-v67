// Centre d'aide VRM (8 nov.) — servi par VRM (la politique de contenu n'autorise
// aucun script en ligne). Trois choses :
//   1. le thème choisi dans l'app (`vinted_dark`), sinon celui du système ;
//   2. la recherche de la page d'accueil : dans le navigateur, sur
//      index-recherche.json (titre, résumé, texte des articles), sans accents ni
//      majuscules ; chaque mot tapé doit se trouver. Rien n'est envoyé nulle part.
(function () {
  try {
    var v = localStorage.getItem('vinted_dark');
    if (v === 'true' || v === 'false') document.documentElement.setAttribute('data-theme', v === 'true' ? 'dark' : 'light');
  } catch (e) {}

  var plat = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' '); };
  function brancher() {
    var champ = document.getElementById('q');
    var liste = document.getElementById('articles');
    if (!champ || !liste) return;
    var lignes = Array.prototype.slice.call(liste.querySelectorAll('li[data-article]'));
    var rien = document.getElementById('rien');
    var dit = document.getElementById('resultat');
    var index = null;
    fetch('/aide/index-recherche.json', { credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (Array.isArray(j)) { index = {}; j.forEach(function (a) { index[a.slug] = plat(a.titre + ' ' + a.resume + ' ' + a.mots); }); filtrer(); }
    }).catch(function () {});
    function filtrer() {
      var mots = plat(champ.value).split(/\s+/).filter(function (m) { return m.length > 1; });
      var n = 0;
      lignes.forEach(function (li) {
        var texte = (index && index[li.getAttribute('data-article')]) || plat(li.textContent);
        var ok = mots.every(function (m) { return texte.indexOf(m) >= 0; });
        li.hidden = !ok; if (ok) n++;
      });
      if (rien) rien.hidden = n > 0;
      if (dit) dit.textContent = mots.length ? (n === 0 ? '' : n + (n > 1 ? ' articles' : ' article')) : '';
    }
    champ.addEventListener('input', filtrer);
    var form = champ.form;
    if (form) form.addEventListener('submit', function (e) { e.preventDefault(); var vus = lignes.filter(function (l) { return !l.hidden; }); if (vus.length === 1) { var a = vus[0].querySelector('a'); if (a) location.href = a.href; } });
    try { var q = new URLSearchParams(location.search).get('q'); if (q) { champ.value = q; filtrer(); } } catch (e) {}
  }
  // 3. (18 déc.) La version de l'extension SERVIE (public/extension-version.json, montée avec chaque version) :
  //    jamais un numéro figé dans la page. Illisible ⇒ « la plus récente » reste (jamais un faux numéro).
  function versionServie() {
    var cases = document.querySelectorAll('[data-version-extension]');
    if (!cases.length || typeof fetch !== 'function') return;
    fetch('/extension-version.json', { cache: 'no-store', credentials: 'omit' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var v = j && String(j.version || '');
      if (!/^\d+(\.\d+){1,3}$/.test(v)) return;
      for (var i = 0; i < cases.length; i++) { cases[i].textContent = v; cases[i].setAttribute('data-version-extension', v); }
    }).catch(function () {});
  }
  function demarrer() { brancher(); versionServie(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();

// (24 déc. 2026, proposition 65) « TTC » ou « TVA non applicable, art. 293 B du CGI » à côté des prix : lu dans
// public/legal/editeur.js (`tva`), la même règle que l'app (api/_lib/mention-tva.js) ; pas su ⇒ « TTC » reste.
(function () {
  if (typeof document === 'undefined') return;
  var cibles = document.querySelectorAll('[data-mention-tva]');
  if (!cibles.length) return;
  var poser = function () {
    var E = window.VRM_EDITEUR || {};
    var t = typeof E.tva === 'string' ? E.tva : '';
    var franchise = /293\s*B/i.test(t) && /non\s+applicable/i.test(t);
    for (var i = 0; i < cibles.length; i++) { cibles[i].textContent = franchise ? 'TVA non applicable, art. 293 B du CGI' : 'TTC'; cibles[i].setAttribute('data-mention-tva', franchise ? 'franchise' : 'ttc'); }
  };
  if (window.VRM_EDITEUR) return poser();
  var s = document.createElement('script'); s.src = '/legal/editeur.js'; s.async = true; s.onload = poser; document.head.appendChild(s);
})();
