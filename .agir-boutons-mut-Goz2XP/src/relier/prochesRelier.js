// ════════════════════════════════════════════════════════════════════════════
//  « RELIER » — LES ARTICLES PROCHES, LES PLUS RÉCENTS D'ABORD (18 déc. 2026, lot relier-achat-suggestions)
// ════════════════════════════════════════════════════════════════════════════
// Julien (18 déc.) : « pour relier les achats, il faut que ce soit beaucoup plus naturel ; il faut que ça propose des
// vraies annonces qui ont un rapport avec l'article qui doit être relié […] je publie une paire et elle a été publiée pour
// la première fois aujourd'hui : ça peut me proposer soit les retraits les plus récents, soit les annonces qui
// correspondent le plus. »
//
// MESURÉ avant (récit : docs/passation/2026-12-18-relier-achat-suggestions.md) : la feuille « Relier » ne montrait en
// « Suggestions » que la règle stricte de l'affectation (src/liaisonAchat.js : taille ET couleur connues, achat CHEZ LUI,
// affectation calculée seulement sur certains écrans) ; le plus souvent elle était vide et la feuille ouvrait « Tous » trié
// par date : la première rangée était n'importe quoi (une Sacai sous une Puma).
//
// ICI, une PROPOSITION (§5 : la ressemblance est permise pour proposer, JAMAIS pour relier — rien ici n'écrit) :
//   ÉCARTÉ (jamais proposé) :
//     · la marque de la cible pas sue ⇒ rien n'est proposé (jamais « au hasard ») ;
//     · une autre MARQUE (la marque de l'élément, reconnue ou écrite dans son titre ; sinon son titre doit la porter) ;
//     · AUCUN mot de modèle en commun ; deux versions différentes (« novablast 4 » / « 3 ») ; deux modèles reconnus différents ;
//     · tailles connues des deux côtés et différentes ; couleurs connues des deux côtés et sans accord ;
//     · hors de la chronologie posée par l'app (un achat commandé APRÈS la mise en ligne n'est pas elle) ;
//     · un élément relié ailleurs (`relieAilleurs`) — l'app ne les passe déjà pas.
//   RANGÉ : ce qui correspond le plus (mots du modèle dans les deux sens, taille, couleur, même photo), PLUS la fraîcheur
//   (mise en ligne, arrivée ou retrait le plus récent : aujourd'hui pèse le plus) ; à score égal, le plus récent d'abord.
// Module PUR, exécuté par scripts/audit-relier-proches.cjs (avec mutations) et par src/relier/feuilleRelier.js.
import { motsCles, versionsDe, couleursTexte, couleursAccord } from '../liaisonAchat.js';
import { normMots, memeMarque, marqueAnnonce, titrePorteMarque, tailleNorm, tailleDuTitre } from '../suggestionsAchat.js';

const J = 86400e3;
export const POIDS_PROCHES = Object.freeze({
  mots: 6,          // × la part des mots du modèle retrouvés (moyenne des deux sens)
  motsN: 0.5,       // × le nombre de mots en commun (plafonné à 4)
  taille: 3,
  couleur: 2,
  photo: 6,         // la même photo (adresse identique)
  frais: 4,         // × e^(−jours / 7) : aujourd'hui = 4, une semaine ≈ 1,5, un mois ≈ 0,05
  fraisJours: 7,
});
export const MAX_PROCHES = 5;

const urlDe = (p) => (typeof p === 'string' ? p : p && typeof p === 'object' ? String(p.url || p.full_size_url || '') : '');
const urlNorm = (u) => String(u || '').split('?')[0].trim();
const modelesCompatibles = (x, y) => !x || !y || x === y || x.startsWith(y + ' ') || y.startsWith(x + ' ');
const tailleDe = (champ, titre) => (champ ? tailleNorm(champ) : '') || tailleDuTitre(titre || '');

// La marque d'un côté : le champ prouvé par le titre (`marqueAnnonce`), sinon la marque reconnue dans le titre.
function marqueDe_(x, marqueDe) {
  const titre = String((x && x.titre) || '');
  return marqueAnnonce({ marque: (x && x.marque) || '', titre }, marqueDe) || normMots(marqueDe(titre) || '');
}

// cible : { titre, marque?, taille?, couleur?, photo?, avantMs?, apresMs?, refuses?: Set de clés « Pas celui-ci » } — avantMs : un élément daté (t) au plus tard
//   à ce moment n'est gardé que s'il est STRICTEMENT avant (un achat commandé avant la mise en ligne) ; apresMs : t ≥ apresMs.
// elements : [{ cle, titre, marque?, taille?, couleur?, photo?, t?, tFrais?, relieAilleurs? }] — tFrais : la date de fraîcheur
//   (mise en ligne, arrivée, retrait), sinon t.
// Rend [{ cle, score, morceaux: [{ cle: 'marque'|'modele'|'taille'|'couleur'|'photo', vars }] }], les meilleurs d'abord.
export function prochesRelier({ cible, elements, marqueDe, couleursDe, modeleDe = null, maintenant = Date.now(), max = MAX_PROCHES } = {}) {
  if (!cible || !Array.isArray(elements) || typeof marqueDe !== 'function' || typeof couleursDe !== 'function') return [];
  const titreC = String(cible.titre || '');
  const marque = marqueDe_(cible, marqueDe);
  if (!marque) return [];
  const motsC = motsCles(titreC, marque, couleursDe);
  if (!motsC.size) return [];
  const versC = versionsDe(motsC);
  const mq = new Set(marque.split(' ').filter(Boolean));
  const tailleC = tailleDe(cible.taille, titreC);
  const coulC = couleursTexte([cible.couleur || '', titreC].join(' '), couleursDe, true);
  const modeleC = typeof modeleDe === 'function' ? modeleDe(titreC) : null;
  const photoC = urlNorm(urlDe(cible.photo));
  const out = [];
  for (const el of elements) {
    if (!el || el.cle == null || el.relieAilleurs) continue;
    if (cible.refuses instanceof Set && cible.refuses.has(String(el.cle))) continue;   // « Pas celui-ci » : ce couple ne revient pas
    const t = Number(el.t);
    if (Number.isFinite(cible.avantMs) && Number.isFinite(t) && !(t < cible.avantMs)) continue;
    if (Number.isFinite(cible.apresMs) && Number.isFinite(t) && t < cible.apresMs) continue;
    const titre = String(el.titre || '');
    const me = marqueDe_(el, marqueDe);
    if (me ? !memeMarque(me, marque) : !titrePorteMarque(titre, marque)) continue;
    const motsE = motsCles(titre, marque, couleursDe);
    const communs = [...motsC].filter((w) => motsE.has(w) && !mq.has(w));
    if (!communs.length) continue;
    const versE = versionsDe(motsE);
    let versionAutre = false;
    for (const [b, v] of versC) { const ve = versE.get(b); if (ve && ve !== v) { versionAutre = true; break; } }
    if (versionAutre) continue;
    if (modeleC && typeof modeleDe === 'function' && !modelesCompatibles(modeleC, modeleDe(titre))) continue;
    const tailleE = tailleDe(el.taille, titre);
    if (tailleC && tailleE && tailleC !== tailleE) continue;
    const accord = couleursAccord(coulC, couleursTexte([el.couleur || '', titre].join(' '), couleursDe, true));
    if (accord === '') continue;
    const nC = [...motsC].filter((w) => !mq.has(w)).length || 1, nE = [...motsE].filter((w) => !mq.has(w)).length || 1;
    const couv = (communs.length / nC + communs.length / nE) / 2;
    let score = POIDS_PROCHES.mots * couv + POIDS_PROCHES.motsN * Math.min(4, communs.length);
    const morceaux = [{ cle: 'marque', vars: {} }, { cle: 'modele', vars: { mots: communs.filter((w) => !w.includes(':')).slice(0, 3).join(' ') || communs[0].replace(':', ' ') } }];
    if (tailleC && tailleE === tailleC) { score += POIDS_PROCHES.taille; morceaux.push({ cle: 'taille', vars: { taille: String(tailleC).replace('.', ',') } }); }
    if (accord) { score += POIDS_PROCHES.couleur; morceaux.push({ cle: 'couleur', vars: { couleur: accord } }); }
    const photoE = urlNorm(urlDe(el.photo));
    if (photoC && photoE && photoC === photoE) { score += POIDS_PROCHES.photo; morceaux.push({ cle: 'photo', vars: {} }); }
    const tf = Number.isFinite(Number(el.tFrais)) ? Number(el.tFrais) : t;
    const jours = Number.isFinite(tf) ? Math.max(0, (maintenant - tf) / J) : null;
    if (jours != null) score += POIDS_PROCHES.frais * Math.exp(-jours / POIDS_PROCHES.fraisJours);
    out.push({ cle: String(el.cle), score: Math.round(score * 100) / 100, tf: Number.isFinite(tf) ? tf : -Infinity, morceaux });
  }
  out.sort((x, y) => (y.score - x.score) || (y.tf - x.tf) || (x.cle < y.cle ? -1 : 1));
  return out.slice(0, Math.max(0, max)).map(({ tf, ...r }) => r);
}
