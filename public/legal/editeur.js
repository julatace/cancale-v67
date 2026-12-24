// ════════════════════════════════════════════════════════════════════════
//  L'IDENTITÉ DE L'ÉDITEUR — UNE SEULE SOURCE pour les cinq pages légales.
//  ⚠️ Ces informations appartiennent à Julien : elles ne se devinent pas
//  (CLAUDE.md §2.3). Tant qu'un champ vaut null, la page affiche
//  « à compléter » en surligné — jamais une valeur inventée.
//  Pour les remplir : remplacer null par le texte entre guillemets.
//  ⚠️ (22 octobre) LE SERVEUR LIT AUSSI CE FICHIER (api/_lib/mentions-legales.js)
//  et REFUSE D'OUVRIR LE PAIEMENT tant qu'un champ de `VRM_EDITEUR_OBLIGATOIRES`
//  est vide : on ne vend pas un abonnement sur des CGV qui ne disent ni qui
//  vend, ni où écrire pour se rétracter. Le fichier reste un simple script (pas
//  d'import, pas d'export) : il marche dans les pages ET dans le serveur.
// ════════════════════════════════════════════════════════════════════════
(typeof window !== 'undefined' ? window : globalThis).VRM_EDITEUR = {
  nom: 'David Fournier, nom commercial Shop Cancale',            // raison sociale ou « Prénom Nom (entrepreneur individuel) »
  forme: 'Entrepreneur individuel (micro-entreprise)',          // ex. « Entrepreneur individuel (micro-entreprise) », « SAS au capital de 1 000 € »
  adresse: '114 rue Marceau, 93100 Montreuil',        // adresse du siège / domiciliation
  siret: '94135104100020',          // 14 chiffres
  rcs: 'Immatriculé au Registre national des entreprises, SIREN 941 351 041',            // ex. « RCS Saint-Malo 123 456 789 » ou « non inscrit au RCS »
  tva: 'TVA non applicable, art. 293 B du CGI',            // n° de TVA intracommunautaire, ou « TVA non applicable, art. 293 B du CGI »
  email: 'vrm.vinted35+contact@gmail.com',          // adresse de contact (aussi point de contact DSA et demandes RGPD)
  telephone: '07 49 66 55 70',      // obligatoire pour une activité commerciale (LCEN art. 6-III)
  directeur: 'David Fournier',      // directeur de la publication (souvent le représentant légal)
  // (22 déc.) n° de TVA intracommunautaire de VRM (ex. « FR12345678901 ») : null tant qu'il n'existe pas. Sans lui, aucune
  // facture ne porte « Autoliquidation » (elles restent en 293 B). Facultatif : il n'ouvre ni ne ferme le paiement.
  tvaIntracom: null,
  mediateur: null,      // médiateur de la consommation : nom + site web (art. L612-1 C. conso)
};
// Les libellés, et les champs sans lesquels le paiement reste FERMÉ (tous :
// identité, adresse, immatriculation, TVA, contact, téléphone, directeur de la
// publication, médiateur — art. L111-1, L221-5, L612-1 C. conso, LCEN art. 6-III).
(typeof window !== 'undefined' ? window : globalThis).VRM_EDITEUR_LIBELLES = { nom: 'raison sociale', forme: 'forme juridique', adresse: 'adresse', siret: 'SIRET',
  rcs: 'immatriculation', tva: 'TVA', email: 'e-mail de contact', telephone: 'téléphone',
  directeur: 'directeur de la publication', mediateur: 'médiateur de la consommation' };
(typeof window !== 'undefined' ? window : globalThis).VRM_EDITEUR_OBLIGATOIRES = ['nom', 'forme', 'adresse', 'siret', 'rcs', 'tva', 'email', 'telephone', 'directeur'];
// ⚠️ 22 déc. (décision de Julien, prévenu du risque : « on va ouvrir le paiement quand même, je vais m'en occuper
//    après du médiateur ») : le médiateur ne ferme plus le paiement. Tant qu'il est vide, les pages disent
//    honnêtement « en cours de désignation » — jamais un médiateur inventé. Le remettre dans la liste dès qu'il est posé.
(typeof window !== 'undefined' ? window : globalThis).VRM_EDITEUR_EN_ATTENTE = { mediateur: 'en cours de désignation' };
(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;   // lu par le serveur : rien à afficher
  var E = window.VRM_EDITEUR || {};
  var aCompleter = window.VRM_EDITEUR_LIBELLES || {};
  var enAttente = window.VRM_EDITEUR_EN_ATTENTE || {};
  // (24 déc., vitrine-langues) Les pages légales TRADUITES (public/legal/{en,es,it,de}/) : les deux mots d'attente dans la
  // langue de la page (les valeurs de Julien restent telles qu'il les a écrites). Texte source : src/i18n/langues/*/vitrine.js
  // (`lg.attente.mediateur`, `lg.aCompleter`) — scripts/audit-legal-traductions.cjs vérifie qu'ils sont identiques.
  var MOTS = { en: ['being appointed', 'to be completed'], es: ['en proceso de designación', 'por completar'],
    it: ['in corso di designazione', 'da completare'], de: ['wird benannt', 'noch auszufüllen'] };
  var lg = MOTS[(document.documentElement.getAttribute('lang') || 'fr').slice(0, 2)];
  var motCompleter = lg ? lg[1] : 'à compléter';
  if (lg) { var t = {}; for (var k0 in enAttente) t[k0] = k0 === 'mediateur' ? lg[0] : enAttente[k0]; enAttente = t; }
  document.querySelectorAll('[data-e]').forEach(function (el) {
    var k = el.getAttribute('data-e'); var v = E[k];
    if (v) { if (k === 'email') { el.innerHTML = ''; var a = document.createElement('a'); a.href = 'mailto:' + v; a.textContent = v; el.appendChild(a); } else el.textContent = v; }
    else if (enAttente[k]) { el.textContent = enAttente[k]; }
    else { el.textContent = motCompleter + ' : ' + (aCompleter[k] || k); el.className = 'todo'; }
  });
})();
