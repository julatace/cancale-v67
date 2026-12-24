// (24 déc., prop. 90) Le calculateur public « Combien je touche vraiment ? ». AUCUN barème ici : les nombres viennent des
// attributs data-* de la page, écrits par src/seo/vitrine.js depuis src/seo/fraisOfficiels.js (la seule source). Un barème
// absent (Vinted pro, eBay : pas vérifiable) ⇒ « — » et la phrase qui dit pourquoi. Aucun envoi, aucun cookie.
(function () {
  var f = document.querySelector('[data-calcul]');
  var r = document.querySelector('[data-resultat]');
  if (!f || !r) return;
  var fmt = new Intl.NumberFormat(f.getAttribute('data-locale') || 'fr-FR', { style: 'currency', currency: 'EUR' });
  function centimes(v) {
    var s = String(v || '').replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.');
    if (!/^\d{1,6}(\.\d{1,2})?$/.test(s)) return null;
    var c = Math.round(Number(s) * 100);
    return c > 0 ? c : null;
  }
  function bareme(a) { var x = String(f.getAttribute(a) || ''); if (!x) return null; var p = x.split('|'); return { pct: Number(p[0]), fixe: Number(p[1]) }; }
  function montrer(sel, oui) { var el = r.querySelector(sel); if (el) el.hidden = !oui; }
  function poser(k, c, signe) { var el = r.querySelector('[data-v="' + k + '"]'); if (el) el.textContent = c == null ? '—' : (signe && c > 0 ? '+' : '') + fmt.format(c / 100); }
  function calculer() {
    var site = (f.querySelector('input[name="site"]:checked') || {}).value || 'vinted';
    var compte = (f.querySelector('input[name="compte"]:checked') || {}).value || 'particulier';
    var prix = centimes(f.elements.prix.value), achat = String(f.elements.achat.value || '').trim() ? centimes(f.elements.achat.value) : null;
    montrer('[data-r="vide"]', prix == null);
    montrer('[data-r="chiffres"]', prix != null);
    montrer('[data-pq="vinted-particulier"]', prix != null && site === 'vinted' && compte === 'particulier');
    montrer('[data-pq="vinted-pro"]', prix != null && site === 'vinted' && compte === 'pro');
    montrer('[data-pq="ebay"]', prix != null && site === 'ebay');
    if (prix == null) return;
    var b = bareme('data-' + site + '-' + compte), a = bareme('data-' + site + '-acheteur');
    var frais = b ? Math.ceil(prix * b.pct / 100) + b.fixe : null;
    var recu = frais == null ? null : prix - frais;
    poser('recu', recu); poser('frais', frais);
    poser('benefice', recu != null && achat != null ? recu - achat : null, true);
    poser('acheteur', a ? Math.round(prix * a.pct / 100) + a.fixe : null);
  }
  f.addEventListener('input', calculer);
  f.addEventListener('change', calculer);
  f.addEventListener('submit', function (e) { e.preventDefault(); calculer(); });
  calculer();
})();
