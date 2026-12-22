// ════════════════════════════════════════════════════════════════════════════
//  LE PRIX DE DÉPART PROPOSÉ (22 déc. 2026, annonce-complete) — décision de Julien du 22 déc., qui REMPLACE son refus du
//  11 oct. « prix conseillé à la mise en ligne » : « l'IA propose un prix de départ, mais il faut que ce soit vraiment
//  pertinent ». Puis : pas de recherche sur le web ni de « prix du marché » (annulé le même jour).
//
//  LA RÈGLE, PURE : `prixDepart(article, ventes, { prixAchat })`.
//   · SOURCES RÉELLES SEULEMENT : SES ventes (le relevé des ventes finalisées, joint à SES fiches par le N° — identité).
//     Jamais un prix venu du modèle de langue : aucun module d'IA n'est importé ici, la sortie d'une IA n'entre jamais.
//     (Plus tard, si c'est permis : des statistiques AGRÉGÉES et anonymes de tous les vendeurs, N ventes au moins par case.)
//   · COMPARABLES (la ressemblance est permise pour une PROPOSITION, §5 ; c'est SON geste qui la valide) : même marque
//     (validée), même type (ou même catégorie), taille proche (±1, ou la même taille de vêtement), état proche (un cran) ;
//     le modèle, s'il est connu et assez représenté, resserre la liste.
//   · MOINS DE `N_MIN` comparables ⇒ AUCUN prix (« Pas assez de ventes comparables pour proposer un prix »). « Pas su » ≠ un prix.
//   · LE CALCUL : la médiane, ajustée par la VITESSE (vendus en ≤ 1 jour en moyenne ⇒ +5 % ; plus de 30 jours ⇒ −10 %) et
//     l'ÉTAT (meilleur que la médiane des comparables ⇒ +5 %, moins bon ⇒ −5 %) ; arrondi « à la Vinted » (45, jamais 44,37) ;
//     la fourchette = quartiles arrondis ; JAMAIS sous le plancher : prix d'achat + 10 % s'il est connu.
//   · LA PREUVE : « 6 ventes comparables, médiane 48 €, vendues en 9 jours en moyenne » + la liste (photo, titre, prix).
// Exécuté par scripts/audit-prix-depart.cjs.
// ════════════════════════════════════════════════════════════════════════════

export const N_MIN = 3;
export const PLANCHER_MARGE = 0.10;
const ETATS = ['neuf avec etiquette', 'neuf sans etiquette', 'tres bon etat', 'bon etat', 'satisfaisant'];
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const num = (x) => { const n = Number(String(x == null ? '' : x).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const rangEtat = (e) => { const k = norm(e); const i = ETATS.findIndex((x) => k === x || k.startsWith(x)); return i; };
const typeDe = (cat) => { const l = String(cat || '').split(/\s*[>›]\s*/).filter(Boolean); return norm(l[l.length - 1] || ''); };
const mediane = (a) => { const s = a.slice().sort((x, y) => x - y); if (!s.length) return null; const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const quantile = (a, q) => { const s = a.slice().sort((x, y) => x - y); if (!s.length) return null; const p = (s.length - 1) * q; const b = Math.floor(p); return s[b] + (s[Math.min(s.length - 1, b + 1)] - s[b]) * (p - b); };

// L'arrondi « à la Vinted » : sous 20 €, à l'euro ; de 20 à 100 €, à 5 € près ; au-delà, à 10 € près.
export function arrondiVinted(x) {
  const n = Number(x); if (!Number.isFinite(n) || n <= 0) return null;
  const pas = n < 20 ? 1 : n < 100 ? 5 : 10;
  return Math.max(1, Math.round(n / pas) * pas);
}
// Le même arrondi, vers le HAUT (pour ne jamais passer sous un plancher).
function arrondiHaut(x) { const n = Number(x); const pas = n < 20 ? 1 : n < 100 ? 5 : 10; return Math.ceil(n / pas) * pas; }

function tailleProche(a, b) {
  const x = num(a), y = num(b);
  if (x != null && y != null) return Math.abs(x - y) <= 1;
  return !!norm(a) && norm(a) === norm(b);
}

// Les ventes comparables à `article` ({ marque, categorie, taille, etat, modele }). `ventes` : [{ prix, marque, categorie,
// taille, etat, modele, jours, titre, photo, numero }]. La marque doit être connue des deux côtés : sans marque, rien.
export function comparables(article, ventes) {
  const a = article || {}; const m = norm(a.marque); const t = typeDe(a.categorie);
  if (!m || !t) return [];
  const ra = rangEtat(a.etat);
  const l = (Array.isArray(ventes) ? ventes : []).filter((v) => {
    if (!v || !(num(v.prix) > 0)) return false;
    if (norm(v.marque) !== m) return false;
    if (typeDe(v.categorie) !== t && norm(v.categorie) !== norm(a.categorie)) return false;
    if (a.taille && v.taille && !tailleProche(a.taille, v.taille)) return false;
    if (ra >= 0) { const rv = rangEtat(v.etat); if (rv >= 0 && Math.abs(rv - ra) > 1) return false; }
    return true;
  });
  const mo = norm(a.modele);
  if (mo) { const memes = l.filter((v) => norm(v.modele) === mo); if (memes.length >= N_MIN) return memes; }
  return l;
}

// Rend { prix: null, raison: 'peu', n } — ou { prix, min, max, n, mediane, joursMoyen, plancher, preuve: [ventes], raison: 'ok' }.
export function prixDepart(article, ventes, { prixAchat = null } = {}) {
  const l = comparables(article, ventes);
  if (l.length < N_MIN) return { prix: null, raison: 'peu', n: l.length };
  const prix = l.map((v) => num(v.prix));
  const med = mediane(prix);
  const jours = l.map((v) => num(v.jours)).filter((j) => j != null && j >= 0);
  const joursMoyen = jours.length ? Math.round(jours.reduce((s, j) => s + j, 0) / jours.length) : null;
  let k = 1;
  if (joursMoyen != null && jours.length >= N_MIN) { if (joursMoyen <= 1) k += 0.05; else if (joursMoyen > 30) k -= 0.10; }
  const ra = rangEtat(article && article.etat);
  const rangs = l.map((v) => rangEtat(v.etat)).filter((r) => r >= 0);
  if (ra >= 0 && rangs.length >= N_MIN) { const rm = mediane(rangs); if (ra < rm) k += 0.05; else if (ra > rm) k -= 0.05; }
  const achat = num(prixAchat);
  const plancher = achat != null && achat > 0 ? achat * (1 + PLANCHER_MARGE) : null;
  let p = arrondiVinted(med * k);
  if (plancher != null && p < plancher) p = arrondiHaut(plancher);
  let min = arrondiVinted(quantile(prix, 0.25)), max = arrondiVinted(quantile(prix, 0.75));
  if (plancher != null && min < plancher) min = arrondiHaut(plancher);
  if (max < p) max = p; if (min > p) min = p;
  const preuve = l.slice().sort((x, y) => num(y.prix) - num(x.prix)).map((v) => ({ prix: num(v.prix), titre: String(v.titre || ''), photo: v.photo || '', numero: v.numero || '', jours: num(v.jours) }));
  return { prix: p, min, max, n: l.length, mediane: Math.round(med * 100) / 100, joursMoyen, plancher: plancher == null ? null : Math.round(plancher * 100) / 100, preuve, raison: 'ok' };
}
