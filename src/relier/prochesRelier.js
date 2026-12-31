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
  // (22 déc., lot achats-ia — Julien : « la date de retrait, des défauts similaires, un prix cohérent ») :
  chrono: 3,        // × e^(−jours / 10) : jours entre le RETRAIT (ou la réception) de l'achat et la MISE EN LIGNE de l'article
  chronoJours: 10,
  defaut: 1.5,      // un même défaut écrit des deux côtés (« tache », « semelle usée »)
  prix: 0.5,        // vendu (ou affiché) au-dessus du prix payé
  prixBas: -1,      // vendu sous 60 % du prix payé
});
// L'écart de score sous lequel deux suggestions sont « à égalité » (les règles HÉSITENT) : la feuille ne met alors aucune
// proposition en avant et demande à la photo de départager (src/relier/departageAchat.js).
export const ECART_PROCHES = 3;

// ── (22 déc., lot achats-ia) LES DÉFAUTS ÉCRITS ────────────────────────────────
// Un défaut décrit des deux côtés (« légère tache », « semelle usée ») rapproche ; un défaut n'est JAMAIS un mot du modèle
// (« tache » en commun ne fait pas deux mêmes modèles). Familles, six langues, mots entiers sans accents.
const DEFAUTS = {
  tache: ['tache', 'taches', 'tachee', 'tachees', 'stain', 'stains', 'stained', 'fleck', 'flecken', 'macchia', 'macchie', 'mancha', 'manchas', 'vlek', 'vlekken'],
  usure: ['use', 'usee', 'usees', 'uses', 'usure', 'usures', 'worn', 'wear', 'abgenutzt', 'getragen', 'usurata', 'usurate', 'gastada', 'gastadas', 'versleten'],
  trou: ['trou', 'trous', 'troue', 'trouee', 'hole', 'holes', 'loch', 'buco', 'agujero', 'gat'],
  rayure: ['rayure', 'rayures', 'raye', 'rayee', 'eraflure', 'eraflures', 'scratch', 'scratches', 'scuff', 'scuffs', 'kratzer', 'graffio', 'rasguno'],
  decolle: ['decolle', 'decollee', 'decollees', 'decollement', 'unstuck', 'peeling', 'geloest', 'scollata', 'despegada'],
  jauni: ['jauni', 'jaunie', 'jaunies', 'jaunissement', 'yellowed', 'yellowing', 'vergilbt', 'ingiallita', 'amarillenta'],
  pli: ['pli', 'plis', 'crease', 'creases', 'creased', 'falten', 'pieghe', 'arrugas'],
};
const MOT_DEFAUT = new Map();
for (const [f, mots] of Object.entries(DEFAUTS)) for (const m of mots) MOT_DEFAUT.set(m, f);
export function defautsTexte(texte) {
  const out = new Set();
  for (const w of normMots(texte).split(' ')) { const f = MOT_DEFAUT.get(w); if (f) out.add(f); }
  return out;
}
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

// (22 déc.) en plus : recuMs/recuSource (côté achat : retrait ou réception lus), enLigneMs (côté article : mise en ligne), prix,
//   description (défauts écrits), role ('article' par défaut ; 'achat' quand la cible est l'achat), lot.
// cible : { titre, marque?, taille?, couleur?, photo?, avantMs?, apresMs?, refuses?: Set de clés « Pas celui-ci » } — avantMs : un élément daté (t) au plus tard
//   à ce moment n'est gardé que s'il est STRICTEMENT avant (un achat commandé avant la mise en ligne) ; apresMs : t ≥ apresMs.
// elements : [{ cle, titre, marque?, taille?, couleur?, photo?, t?, tFrais?, relieAilleurs? }] — tFrais : la date de fraîcheur
//   (mise en ligne, arrivée, retrait), sinon t.
// Rend [{ cle, score, morceaux: [{ cle: 'marque'|'modele'|'taille'|'couleur'|'photo', vars }] }], les meilleurs d'abord.
const msLu = (v) => { const n = v == null || v === '' ? NaN : Number(v); return Number.isFinite(n) && n > 0 ? n : null; };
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
    const communs = [...motsC].filter((w) => motsE.has(w) && !mq.has(w) && !MOT_DEFAUT.has(w));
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
    const nC = [...motsC].filter((w) => !mq.has(w) && !MOT_DEFAUT.has(w)).length || 1, nE = [...motsE].filter((w) => !mq.has(w) && !MOT_DEFAUT.has(w)).length || 1;
    const couv = (communs.length / nC + communs.length / nE) / 2;
    let score = POIDS_PROCHES.mots * couv + POIDS_PROCHES.motsN * Math.min(4, communs.length);
    const morceaux = [{ cle: 'marque', vars: {} }, { cle: 'modele', vars: { mots: communs.filter((w) => !w.includes(':')).slice(0, 3).join(' ') || communs[0].replace(':', ' ') } }];
    if (tailleC && tailleE === tailleC) { score += POIDS_PROCHES.taille; morceaux.push({ cle: 'taille', vars: { taille: String(tailleC).replace('.', ',') } }); }
    if (accord) { score += POIDS_PROCHES.couleur; morceaux.push({ cle: 'couleur', vars: { couleur: accord } }); }
    const photoE = urlNorm(urlDe(el.photo));
    if (photoC && photoE && photoC === photoE) { score += POIDS_PROCHES.photo; morceaux.push({ cle: 'photo', vars: {} }); }
    // (22 déc., lot achats-ia) LA DATE DE RETRAIT : un article mis en ligne PEU APRÈS le retrait (ou la réception) de l'achat
    // est un bon candidat. Le retrait est porté par le côté ACHAT (`recuMs`), la mise en ligne par le côté ARTICLE (`enLigneMs`),
    // quel que soit le sens de la feuille. Une mise en ligne AVANT le retrait (plus d'un jour) n'ajoute rien.
    const recuMs = msLu(cible.recuMs) ?? msLu(el.recuMs) ?? NaN;   // (31 déc.) « pas lu » (null) n'est pas 1970 : la feuille disait « arrivé le 1 janv. »
    const enLigneMs = msLu(cible.enLigneMs) ?? msLu(el.enLigneMs) ?? NaN;
    if (Number.isFinite(recuMs) && Number.isFinite(enLigneMs) && enLigneMs >= recuMs - J) {
      const jr = Math.max(0, (enLigneMs - recuMs) / J);
      score += POIDS_PROCHES.chrono * Math.exp(-jr / POIDS_PROCHES.chronoJours);
      morceaux.unshift({ cle: 'chrono', vars: { recuMs, enLigneMs, source: (cible.recuSource || el.recuSource) === 'clic' ? 'retire' : 'arrive' } });
    }
    // Un même défaut écrit des deux côtés.
    const defC = defautsTexte(titreC + ' ' + (cible.description || '')), defE = defautsTexte(titre + ' ' + (el.description || ''));
    const defaut = [...defC].find((f) => defE.has(f));
    if (defaut) { score += POIDS_PROCHES.defaut; morceaux.push({ cle: 'defaut', vars: { defaut } }); }
    // Un prix cohérent : vendu (ou affiché) au-dessus du prix payé ; bien en dessous ⇒ moins probable (jamais écarté ; un lot ne compte pas).
    const roleAchat = cible.role === 'achat';
    const pVente = Number(roleAchat ? el.prix : cible.prix), pAchat = Number(roleAchat ? cible.prix : el.prix);
    if (!(roleAchat ? cible.lot : el.lot) && pVente > 0 && pAchat > 0) {
      if (pVente >= pAchat) { score += POIDS_PROCHES.prix; morceaux.push({ cle: 'prix', vars: {} }); } else if (pVente < 0.6 * pAchat) score += POIDS_PROCHES.prixBas;
    }
    const tf = Number.isFinite(Number(el.tFrais)) ? Number(el.tFrais) : t;
    const jours = Number.isFinite(tf) ? Math.max(0, (maintenant - tf) / J) : null;
    if (jours != null) score += POIDS_PROCHES.frais * Math.exp(-jours / POIDS_PROCHES.fraisJours);
    out.push({ cle: String(el.cle), score: Math.round(score * 100) / 100, tf: Number.isFinite(tf) ? tf : -Infinity, morceaux });
  }
  out.sort((x, y) => (y.score - x.score) || (y.tf - x.tf) || (x.cle < y.cle ? -1 : 1));
  return out.slice(0, Math.max(0, max)).map(({ tf, ...r }) => r);
}
