// ── LES GUIDES « LA PREMIÈRE FOIS » (22 déc., décision de Julien) ────────────
// Un guide par geste qui compte, montré UNE seule fois, AU MOMENT du geste : quand
// le VRAI bouton apparaît à l'écran pour la première fois, la bulle de la visite
// (src/VisiteBulles.jsx, le SEUL composant de bulle de VRM) se pose dessus, le
// bouton est mis en lumière, au plus 3 étapes, « J'ai compris » ⇒ plus jamais.
//   · Rien ne bloque l'écran : pas de voile qui prend les touchers (mode `guide`) ;
//     toucher le bouton montré, ou ailleurs, ou Échap, range le guide (vu).
//   · Une phrase visible ≤ 8 mots ; le reste sous « Pourquoi ? ».
//   · Un bouton absent ⇒ son étape est sautée ; aucun bouton ⇒ rien n'est montré
//     ET rien n'est noté vu (jamais une bulle qui pointe dans le vide).
//   · La mémoire est SYNCHRONISÉE, par compte VRM, sur le modèle des aides
//     d'accueil (src/accueilReste/aides.js) : `vrm_guides_vus` dans la ligne `main`
//     (SYNC_KEYS d'App.jsx) — un guide vu sur l'iPhone ne revient pas sur l'ordinateur.
//   · Pour qui : un compte NEUF (créé il y a ≤ 30 jours, la règle des aides) ; un
//     vendeur installé n'est jamais interrompu (« pas su » ⇒ rien), sauf s'il a
//     touché « Revoir les guides » (Paramètres → Aide) : la liste des vus est vidée et
//     `revoir` daté, les guides reviennent alors pour lui aussi, chacun une fois.
//   · Mode exemple (données inventées) : jamais (rien ne s'y range).
// La forme rangée : { v: 1, vus: { [cle]: iso }, revoir: iso | null }. Un champ inconnu est ignoré.
// JS pur, sans React : scripts/audit-guides-premiere-fois.cjs l'exécute.
import { compteNeuf } from '../accueilReste/aides.js';

export const CLE_GUIDES = 'vrm_guides_vus';
export const ETAPES_MAX = 3;
export const MOTS_MAX = 8;

// Chaque guide : ses étapes (`cible` = sélecteurs du VRAI bouton ; le premier visible
// gagne), textes `gpf.<guide>.<etape>.t` (titre) · `.p` (la phrase, ≤ 8 mots) · `.y`
// (le « Pourquoi ? »), 5 langues. Le guide part quand UNE de ses cibles est visible.
export const GUIDES = Object.freeze({
  // 1re publication ou série : le « Publier » du « + », la feuille « Vendre partout », la barre d'une série.
  publier: [
    { cle: 'sites', cible: '[data-vp-sites], [data-serie-barre]' },
    { cle: 'geste', cible: '[data-v2-publier], [data-vp-publier], [data-serie-action]' },
  ],
  // 1re republication : la liste à cocher, l'espacement, « Lancer ».
  republier: [
    { cle: 'liste', cible: '[data-republier-liste]' },
    { cle: 'rythme', cible: '[data-republier-esp-choix]' },
    { cle: 'lancer', cible: '[data-republier-lancer]' },
  ],
  // 1ers messages aux favoris : cocher qui reçoit, puis « Écrire ».
  favoris: [
    { cle: 'choisir', cible: '[data-fp-coche]' },
    { cle: 'envoyer', cible: '[data-fp-geste="envoyer"]' },
  ],
  // 1er bordereau : « Imprimer » des colis prêts.
  bordereau: [
    { cle: 'imprimer', cible: '[data-colis-barre-btn="imprimer"]' },
  ],
  // 1er code de retrait : le code d'un colis au point relais.
  retrait: [
    { cle: 'code', cible: '[data-rp-code-grand], [data-rp-code-plein], .vrm-rp-code[data-code-retrait]' },
  ],
  // 1re offre ou contre-offre : « Accepter », puis « Autre prix ».
  offre: [
    { cle: 'accepter', cible: '[data-agir-accepter]' },
    { cle: 'contre', cible: '[data-contre-ouvrir]' },
  ],
  // 1re visite dans Argent : vendu ≠ reçu.
  argent: [
    { cle: 'vendu', cible: '[data-argent-q="vendu"], [data-arg-panneau="vendu"], [data-arg-vendu-fondu], [data-vendu-recu]' },
    { cle: 'recu', cible: '[data-argent-q="recu"], [data-arg-panneau="recu"], [data-arg-recu-liste]' },
  ],
  // 1er N° : la plaque gravée d'un article.
  numero: [
    { cle: 'plaque', cible: '.n-plaque, [data-edition="numero"]' },
  ],
  // L'extension « connectée » + l'onglet vinted.fr ouvert.
  extension: [
    { cle: 'etat', cible: '[data-ecran-extension] .n-br-tete' },
    { cle: 'onglet', cible: '[data-ecran-extension] [data-ext-compte-etat], [data-ecran-extension] [data-tc-ligne]' },
  ],
});
export const CLES_GUIDES = Object.freeze(Object.keys(GUIDES));
export const cleTexte = (guide, etape, quoi) => `gpf.${guide}.${etape}.${quoi}`;
export const nombreDeMots = (t) => String(t || '').trim().split(/\s+/).filter((m) => /[\p{L}\p{N}]/u.test(m)).length;

export function lireGuides(brut) {
  let o = brut;
  if (typeof o === 'string') { try { o = JSON.parse(o); } catch (_) { o = null; } }
  o = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  const vus = {};
  if (o.vus && typeof o.vus === 'object') for (const [k, v] of Object.entries(o.vus)) if (CLES_GUIDES.includes(k) && typeof v === 'string' && v) vus[k] = v;
  const revoir = typeof o.revoir === 'string' && o.revoir ? o.revoir : null;
  return { v: 1, vus, revoir };
}
export const guideVu = (reglage, cle) => !!lireGuides(reglage).vus[cle];

// Les guides sont-ils allumés pour ce compte ? Neuf (≤ 30 j), ou « Revoir les guides » touché.
export function guidesActifs(reglage, { creeLe, maintenant = Date.now(), exemple = false } = {}) {
  if (exemple) return false;
  if (lireGuides(reglage).revoir) return true;
  return compteNeuf(creeLe, maintenant);
}
// CE guide peut-il partir ? (allumé, connu, pas encore vu)
export function guideAMontrer(reglage, cle, ctx = {}) {
  if (!CLES_GUIDES.includes(cle)) return false;
  if (!guidesActifs(reglage, ctx)) return false;
  return !guideVu(reglage, cle);
}
// Le premier guide à montrer parmi ceux dont une cible est visible (`visible(sel)` ⇒ bool).
export function prochainGuide(reglage, visible, ctx = {}) {
  if (!guidesActifs(reglage, ctx)) return null;
  for (const cle of CLES_GUIDES) {
    if (guideVu(reglage, cle)) continue;
    if (GUIDES[cle].some((e) => visible(e.cible))) return cle;
  }
  return null;
}

// Les écritures : chacune rend la NOUVELLE valeur à ranger (jamais une mutation).
// « J'ai compris » (ou fermé par lui : toucher ailleurs, le bouton montré, Échap) ⇒ vu.
// 'rien' (aucune cible visible) ⇒ rien n'est noté : ce n'est pas lui qui a fermé.
export function noterGuide(reglage, cle, raison = 'compris', at = new Date().toISOString()) {
  const r = lireGuides(reglage);
  if (!CLES_GUIDES.includes(cle) || raison === 'rien') return r;
  return { ...r, vus: { ...r.vus, [cle]: at } };
}
// « Revoir les guides » : la liste vidée, datée (les guides reviennent, même pour un compte installé).
export const revoirGuides = (reglage, at = new Date().toISOString()) => ({ ...lireGuides(reglage), vus: {}, revoir: at });

// Les étapes d'un guide, prêtes pour la bulle (textes passés par `tr`).
export function etapesGuide(cle, tr) {
  return (GUIDES[cle] || []).slice(0, ETAPES_MAX).map((e) => ({
    cle: `${cle}-${e.cle}`, cible: e.cible,
    titre: tr(cleTexte(cle, e.cle, 't')), texte: tr(cleTexte(cle, e.cle, 'p')), pourquoi: tr(cleTexte(cle, e.cle, 'y')),
  }));
}

// ── LES ÉCRANS VIDES (22 déc.) : chacun dit quoi faire en une ligne + UN bouton, qui mène au geste.
// `allerOnglet` passe par la navigation de la coque (`vrm:aller`, App.jsx) : aucun écran n'importe App.jsx.
export const allerOnglet = (tab) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + tab })); } catch (_) {} };
