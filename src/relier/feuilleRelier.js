// ════════════════════════════════════════════════════════════════════════════
//  « RELIER » — UNE SEULE FEUILLE, UN SEUL GESTE (12 déc. 2026, lot relier-simple)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Pour relier les articles c'est assez compliqué. » Mesuré avant (récit :
// docs/passation/2026-12-12-relier-simple.md) : depuis une vente, la grille « façon Bleam »
// (« Relier » choisit, « Oui » relie = 3 touchers) ; depuis une annonce ou la fiche, une AUTRE
// feuille (filtres, sections, « Relier » puis confirmation) ; depuis un achat, une troisième
// (« Relier » puis « Oui ») ; plus « Glisser » et « Plus de choix » dans chaque en-tête.
//
// Ici : CE QUE la feuille unique montre, dans l'ordre — un module PUR, sans écriture :
//   1. CERTAINS : ce qui est déjà relié par identité (le n° de transaction posé, `buyFromId`) —
//      montré, jamais re-proposé ; « Délier » à côté ;
//   2. SUGGESTIONS : la règle pondérée existante (src/liaisonAchat.js, rangée par
//      src/relierPropositions.js) — ressemblance PERMISE pour proposer (§5), jamais pour relier :
//      rien n'est relié sans SON toucher sur « Relier » de CETTE rangée (identité = sa clé) ;
//      « Pas celui-ci » l'écarte ;
//   3. TOUS : le reste, du plus récent au plus ancien, filtré par la recherche (mots du titre,
//      N°, n° de transaction, site) — la recherche ne relie rien, elle trouve.
// Aucune règle d'identité n'est réécrite : le module ne fait que RANGER ce que l'app lui passe.
// Exécuté par scripts/audit-relier-simple.cjs (avec mutations) et la feuille src/relier/FeuilleRelier.jsx.

import { prochesRelier, MAX_PROCHES, ECART_PROCHES } from './prochesRelier.js';
import { reglesHesitent } from './departageAchat.js';

const sansAccent = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const cleDe = (x) => (x && x.cle != null ? String(x.cle) : '');

// Les mots tapés trouvent une rangée si CHACUN est dans son titre, son N°, sa clé ou son site.
export function correspond(el, q) {
  const mots = sansAccent(q).split(/\s+/).filter(Boolean);
  if (!mots.length) return true;
  const n = String((el && el.num) || '');
  const foin = sansAccent([el && el.titre, n, n ? 'n' + n : '', n ? 'n°' + n : '', cleDe(el), el && el.site].filter(Boolean).join(' '));
  return mots.every((m) => foin.includes(m));
}

// elements : [{ cle, titre, photo, site, prix, t, num, ... }] — tout ce qu'on PEUT relier (déjà filtré par l'app).
// certains : [{ cle, ... }] — reliés par identité (montrés en tête). propositions : { meilleure, autres, egalite } dont chaque
// entrée porte `cle` (la clé d'un élément) et `morceaux` (sa raison, src/relierPropositions.js `raisonsProposition`) ; une proposition dont la clé n'est pas dans `elements` n'est pas montrée.
// ecartes : Set des clés écartées pendant cette ouverture (« Pas celui-ci »).
// (18 déc., lot relier-achat-suggestions — Julien : « que ça propose des vraies annonces qui ont un rapport ») `cible` (ce qu'on
// relie, LU : { titre, marque, taille, couleur, photo, avantMs, apresMs }) et `lecture` ({ marqueDe, couleursDe, modeleDe }, les
// règles de l'app) : après les propositions de la règle pondérée, les éléments PROCHES (src/relier/prochesRelier.js : même
// marque, un mot du modèle en commun, rien de contradictoire), les plus proches et les plus récents d'abord — 5 au plus.
// Rend { certains, suggestions: [{ el, meilleure, raison, morceaux, proche }], egalite, liste, total }.
// (22 déc., lot achats-ia) `departage` : { etape: 'image' | 'iaChrome', ordre: [cles], tete } — le résultat de
// src/relier/departageAchat.js quand les règles HÉSITENT : il RE-CLASSE les suggestions (la tête porte `departage`), il ne
// rend JAMAIS une suggestion « meilleure » ni « sûre », et l'égalité reste dite (pas de proposition mise en avant).
// Rend aussi `hesite` : les règles hésitent (aucune meilleure, les deux premières à moins d'ECART_PROCHES, ou l'égalité de la règle).
export function sectionsRelier({ elements = [], certains = [], propositions = null, ecartes = null, q = '', max = MAX_PROCHES,
  cible = null, lecture = null, maintenant = Date.now(), departage = null } = {}) {
  const els = Array.isArray(elements) ? elements.filter((x) => cleDe(x)) : [];
  const parCle = new Map(els.map((x) => [cleDe(x), x]));
  const cert = (Array.isArray(certains) ? certains : []).filter((x) => cleDe(x));
  const pris = new Set(cert.map(cleDe));
  const ec = ecartes instanceof Set ? ecartes : new Set();
  const suggestions = [];
  const p = propositions && typeof propositions === 'object' ? propositions : {};
  const brutes = [...(p.meilleure ? [{ ...p.meilleure, _meilleure: true }] : []), ...(Array.isArray(p.autres) ? p.autres : [])];
  const pousser = (s, extra = {}) => { const k = cleDe(s); if (!k || pris.has(k) || ec.has(k) || !parCle.has(k) || suggestions.length >= max) return;
    pris.add(k); suggestions.push({ el: parCle.get(k), meilleure: !!s._meilleure, raison: s.raison || '', morceaux: Array.isArray(s.morceaux) ? s.morceaux : [], ...extra }); };
  if (cible && lecture) {
    // (18 déc., relier-achat-suggestions) LA meilleure (« très probable », ou nettement devant) reste en tête ; les AUTRES
    // propositions de la règle pondérée et les proches sont rangées ENSEMBLE par l'ordre des proches (ressemblance + fraîcheur :
    // l'article mis en ligne aujourd'hui avant celui d'il y a 5 jours) ; une autre que les proches n'ont pas retenue vient après.
    const tete = brutes.filter((s) => s._meilleure);
    for (const s of tete) pousser(s);
    const autres = brutes.filter((s) => !s._meilleure);
    const parCleAutre = new Map(autres.map((s) => [cleDe(s), s]));
    let proches = [];
    try { proches = prochesRelier({ cible, elements: els.filter((x) => !pris.has(cleDe(x)) && !ec.has(cleDe(x))), ...lecture, maintenant, max: els.length }); } catch (_) { proches = []; }
    for (const pr of proches) { const a = parCleAutre.get(pr.cle); if (a) pousser(a, { score: pr.score }); else pousser({ cle: pr.cle, morceaux: pr.morceaux }, { proche: true, score: pr.score }); }
    for (const s of autres) pousser(s);
  } else for (const s of brutes) pousser(s);
  // (22 déc., lot achats-ia) Les règles hésitent-elles ? Alors AUCUNE proposition n'est mise en avant (pas de duel), et la photo
  // peut départager — un re-classement, jamais une certitude.
  const aMeilleure = suggestions.some((x) => x.meilleure);
  const hesite = !aMeilleure && suggestions.length >= 2 && (!!p.egalite || reglesHesitent(suggestions, ECART_PROCHES));
  if (hesite && departage && Array.isArray(departage.ordre) && (departage.etape === 'image' || departage.etape === 'iaChrome')) {
    const rang = new Map(departage.ordre.map((k, i) => [String(k), i]));
    suggestions.sort((x, y) => (rang.has(cleDe(x.el)) ? rang.get(cleDe(x.el)) : 1e6) - (rang.has(cleDe(y.el)) ? rang.get(cleDe(y.el)) : 1e6));
    const t = suggestions.find((x) => cleDe(x.el) === String(departage.tete || ''));
    if (t) { t.departage = departage.etape; t.morceaux = [...t.morceaux, { cle: departage.etape === 'iaChrome' ? 'photoIa' : 'photoProche', vars: {} }]; }
  }
  const restants = els.filter((x) => !pris.has(cleDe(x)));
  const liste = restants.filter((x) => correspond(x, q))
    .sort((a, b) => (Number.isFinite(b.t) ? b.t : -Infinity) - (Number.isFinite(a.t) ? a.t : -Infinity));
  return { certains: cert, suggestions, egalite: hesite, hesite, liste, total: restants.length };
}

// Les touchers d'un lien depuis la feuille ouverte : UN (« Relier » sur la rangée). La feuille n'a AUCUNE étape
// « Oui » : le geste s'annule par sa pilule (« Annuler », `gesteVrm`) — §2.10 « pas de confirmation sans risque ».
// Les cas à risque gardent leur question (achat déjà relié ailleurs : le détacher ; lot : le prix de CET article).
export const TOUCHERS_POUR_RELIER = 1;
