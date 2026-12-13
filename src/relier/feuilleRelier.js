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
// Rend { certains, suggestions: [{ el, meilleure, raison }], egalite, liste, total }.
export function sectionsRelier({ elements = [], certains = [], propositions = null, ecartes = null, q = '', max = 4 } = {}) {
  const els = Array.isArray(elements) ? elements.filter((x) => cleDe(x)) : [];
  const parCle = new Map(els.map((x) => [cleDe(x), x]));
  const cert = (Array.isArray(certains) ? certains : []).filter((x) => cleDe(x));
  const pris = new Set(cert.map(cleDe));
  const ec = ecartes instanceof Set ? ecartes : new Set();
  const suggestions = [];
  const p = propositions && typeof propositions === 'object' ? propositions : {};
  const brutes = [...(p.meilleure ? [{ ...p.meilleure, _meilleure: true }] : []), ...(Array.isArray(p.autres) ? p.autres : [])];
  for (const s of brutes) {
    const k = cleDe(s);
    if (!k || pris.has(k) || ec.has(k) || !parCle.has(k) || suggestions.length >= max) continue;
    pris.add(k);
    suggestions.push({ el: parCle.get(k), meilleure: !!s._meilleure, raison: s.raison || '', morceaux: Array.isArray(s.morceaux) ? s.morceaux : [] });
  }
  const restants = els.filter((x) => !pris.has(cleDe(x)));
  const liste = restants.filter((x) => correspond(x, q))
    .sort((a, b) => (Number.isFinite(b.t) ? b.t : -Infinity) - (Number.isFinite(a.t) ? a.t : -Infinity));
  return { certains: cert, suggestions, egalite: !!p.egalite && !suggestions.some((s) => s.meilleure), liste, total: restants.length };
}

// Les touchers d'un lien depuis la feuille ouverte : UN (« Relier » sur la rangée). La feuille n'a AUCUNE étape
// « Oui » : le geste s'annule par sa pilule (« Annuler », `gesteVrm`) — §2.10 « pas de confirmation sans risque ».
// Les cas à risque gardent leur question (achat déjà relié ailleurs : le détacher ; lot : le prix de CET article).
export const TOUCHERS_POUR_RELIER = 1;
