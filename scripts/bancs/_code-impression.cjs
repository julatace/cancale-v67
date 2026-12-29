// LE VRAI CODE D'IMPRESSION, extrait d'App.jsx pour les bancs qui le rendent dans
// Chromium (rien n'est recopié) — (11 nov., lot thermique).
//   · `regles` : src/impression/thermique.js et src/impression/bordereauExemple.js,
//     sans leurs `export` (déclarations ordinaires dans le script de la page) ;
//   · `impression(APP)` : d'« IMPRIMANTE NORMALE OU THERMIQUE » jusqu'au morceau
//     fin du bloc `poserBordereau` — zoneEtiquette, la pose sur le papier
//     choisi, poserBordereau ; sur un arbre d'AVANT (sans ces repères), la liste
//     des blocs d'origine.
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const sansExport = (s) => s.replace(/^export\s+(?=(const|function|async|let|class)\b)/gm, '');
const lireRegle = (f) => { const p = path.join(RACINE, 'src', 'impression', f); return fs.existsSync(p) ? sansExport(fs.readFileSync(p, 'utf8')) : ''; };
// (16 nov., lot tampons-parametres) + src/impression/tampons.js (LE réglage des tampons) et les noms sous lesquels
// App.jsx l'importe (`CIBLES as CIBLES_TAMPON`).
// (17 nov.) + src/impression/retoursLot.js : le cartouche RETOUR (lot impression-retours) lit `motsTamponRetour`.
// (22 déc., train ext 11 — offres finales) `poserBordereau` demande à src/abonnement/numerosOffre.js ce que le tampon porte
// (`numeroDuTampon`, le VRAI module sans son import) ; le plan de la page de banc n'est pas connu (`reglePlanCourante` ⇒ null,
// la règle dit alors « N° de VRM permis ») et aucun N° n'est écrit dans un titre (`lireNumeroEcrit` ⇒ « absent »).
const numerosOffre = () => { const p = path.join(RACINE, 'src', 'abonnement', 'numerosOffre.js'); if (!fs.existsSync(p)) return '';
  return sansExport(fs.readFileSync(p, 'utf8')).replace(/^import [^\n]*\n/gm, '')
    + '\nif (typeof globalThis.reglePlanCourante === "undefined") globalThis.reglePlanCourante = () => null;'
    + '\nif (typeof globalThis.lireNumeroEcrit === "undefined") globalThis.lireNumeroEcrit = () => ({ etat: "absent" });'
    // (28 déc., lot tampon2) l'offre « pas obligatoire » (libre) : la même hypothèse qu'avant (« N° de VRM permis ») ; une offre
    // PAS LUE écrit le titre seul (audit-tampon-sites le prouve, pas ce banc de mise en page).
    + '\nif (typeof globalThis.abonnementPublie === "undefined") globalThis.abonnementPublie = () => ({ ok: true, obligatoire: false });\n'; };
// (22 déc., lot extension-etiquetage) `poserBordereau` demande à src/etiquetage/numeroVendeur.js ce que le bordereau porte
// (`numeroImprime`, le VRAI module sans ses imports) ; le choix et le droit (numeroVendeurApp.js, qui lit le réglage du
// vendeur, absent du banc) ⇒ le défaut (imprimer le N° de VRM, pas d'étiquetage vendeur), stubs comme numerosOffre().
const numeroVendeur = () => { const p = path.join(RACINE, 'src', 'etiquetage', 'numeroVendeur.js'); if (!fs.existsSync(p)) return '';
  return sansExport(fs.readFileSync(p, 'utf8')).replace(/^import [^\n]*\n/gm, '')
    + '\nif (typeof globalThis.reglageNumeroVendeurChoisi === "undefined") globalThis.reglageNumeroVendeurChoisi = () => ({ imprimer: "vrm" });'
    + '\nif (typeof globalThis.etiquetagePermisIci === "undefined") globalThis.etiquetagePermisIci = () => false;\n'; };
const regles = () => { const t = lireRegle('tampons.js'); return [numerosOffre(), numeroVendeur(), lireRegle('thermique.js'), lireRegle('bordereauExemple.js'), lireRegle('retoursLot.js'), 'if (typeof globalThis.tr === "undefined") globalThis.tr = null;   // les mots du RETOUR en français (`motsTamponRetour`, sans `tr`)', t, t ? 'const CIBLES_TAMPON = CIBLES;' : ''].join('\n'); };
function impression(APP) {
  // (La fin : le bloc `poserBordereau` entier — le repère `⟦→ ecrans/…⟧` qui le suit est
  // remplacé par l'écran lui-même quand `_source-app.cjs` recolle App.jsx.)
  const D = '// ── IMPRIMANTE NORMALE OU THERMIQUE', P = 'const poserBordereau = async';
  const a = APP.indexOf(D), p = a >= 0 ? APP.indexOf(P, a) : -1, b = p > 0 ? APP.indexOf('\n};', p) : -1;
  if (a >= 0 && b > p && APP.includes('const analyserZone = async')) return APP.slice(a, b + 3);
  return null;
}
module.exports = { regles, impression, sansExport, RACINE };
