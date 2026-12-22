// ── src/conversionAnnonces.js — VUES → FAVORIS → VENTE, par annonce et par modèle (22 déc., concurrents-vinted) ──────────────
// UNE règle pure (aucune lecture). Entrées, rien d'autre :
//   items    : les annonces lues (`extras.items` de Statistiques : { id, uid, title, brand, views, favourites, createdTs }) ;
//              `views` null = pas su (Vinted rend 0 quand il ne compte pas : déjà mis à null à la lecture), `favourites` null = pas su ;
//   vendus   : Set des identifiants d'annonce dont la vente est PROUVÉE (transaction → `item`, jamais un titre, §5) ;
//   modeleDe : (item) → le modèle (`modeleSur(brand, title)`, la règle de Statistiques) ou '' quand il n'est pas sûr ;
//   ecarte   : (uid) → vrai pour un compte exclu des statistiques ;
//   maintenant (ms), pour l'âge d'une annonce.
// Les taux :
//   favoris / vues   : sur une annonce, seulement à partir de CONV_MIN_VUES vues (en dessous, un taux ne dit rien) ;
//   vente / annonce  : sur un modèle, seulement à partir de CONV_MIN_ANNONCES annonces dont les vues sont lues.
// Le CONSEIL d'une ligne ne compare JAMAIS à d'autres vendeurs : à SA propre moyenne seulement (ses annonces lues), et il dit quoi
// faire en une phrase (la clé `conseil`, son texte par tr() à l'écran) :
//   'photo'      beaucoup vue, peu mise en favori (moins de la moitié de SA moyenne) ⇒ changer la 1re photo ou le titre ;
//   'offre'      mise en favori (au moins CONV_MIN_FAVORIS) mais pas vendue ⇒ faire une offre à ceux qui l'ont mise en favori ;
//   'visibilite' en ligne depuis CONV_AGE_JOURS jours ou plus et vue moins de CONV_MIN_VUES fois ⇒ la republier ;
//   'vendue'     vendue (par identité) ; '' rien à dire (pas assez de données, ou dans sa moyenne).
// Aucun prix conseillé, aucune comparaison avec un autre vendeur.

export const CONV_MIN_VUES = 30;
export const CONV_MIN_ANNONCES = 3;
export const CONV_MIN_FAVORIS = 3;
export const CONV_AGE_JOURS = 14;
const JOUR = 86400000;

const nombre = (x) => (x == null || x === '' || !Number.isFinite(Number(x)) ? null : Number(x));
const pct1 = (n, d) => Math.round((n * 1000) / d) / 10;

function conseilAnnonce(a, moyenne, maintenant) {
  if (a.vendue) return 'vendue';
  const age = a.createdTs ? (maintenant - a.createdTs) / JOUR : null;
  if (a.vues != null && a.vues < CONV_MIN_VUES) return age != null && age >= CONV_AGE_JOURS ? 'visibilite' : '';
  if (a.tauxFav == null) return '';
  if (a.favoris >= CONV_MIN_FAVORIS && moyenne != null && a.tauxFav >= moyenne) return 'offre';
  if (moyenne != null && moyenne > 0 && a.tauxFav < moyenne / 2) return 'photo';
  if (a.favoris >= CONV_MIN_FAVORIS) return 'offre';
  return '';
}

function conseilModele(m, moyenne) {
  if (m.tauxFav == null) return '';
  if (moyenne != null && moyenne > 0 && m.tauxFav < moyenne / 2) return 'photo';
  if (m.tauxVente != null && m.tauxVente < 50 && m.favoris >= CONV_MIN_FAVORIS) return 'offre';
  return '';
}

export function conversionAnnonces({ items = null, vendus = null, modeleDe = () => '', ecarte = () => false, maintenant = Date.now() } = {}) {
  if (!items || typeof items !== 'object') return null;   // pas lu ⇒ pas su (jamais une liste vide)
  const V = vendus instanceof Set ? vendus : new Set();
  const annonces = [];
  for (const it of Object.values(items)) {
    if (!it || it.id == null) continue;
    if (it.uid != null && ecarte(String(it.uid))) continue;
    const vues = nombre(it.views);
    if (vues == null || !(vues > 0)) continue;   // vues pas sues : l'annonce n'entre dans AUCUN taux
    const favoris = nombre(it.favourites);
    const a = { id: String(it.id), uid: it.uid == null ? '' : String(it.uid), titre: String(it.title || ''), modele: '', vues, favoris,
      vendue: V.has(String(it.id)), createdTs: nombre(it.createdTs), tauxFav: favoris != null && vues >= CONV_MIN_VUES ? pct1(favoris, vues) : null };
    // `modeleSur` rend { cle, nom } : le NOM (une chaîne) ; un objet sans nom ⇒ '' (jamais « [object Object] » à l'écran).
    try { const m = modeleDe(it); a.modele = typeof m === 'string' ? m : m && typeof m.nom === 'string' ? m.nom : ''; } catch (_) { a.modele = ''; }
    annonces.push(a);
  }
  // SA moyenne : favoris / vues sur ses annonces assez vues (favoris lus).
  let sv = 0, sf = 0, nMoy = 0;
  for (const a of annonces) if (a.tauxFav != null) { sv += a.vues; sf += a.favoris; nMoy++; }
  const moyenne = nMoy >= CONV_MIN_ANNONCES && sv > 0 ? pct1(sf, sv) : null;
  for (const a of annonces) a.conseil = conseilAnnonce(a, moyenne, maintenant);
  // Par modèle (un modèle sûr seulement).
  const parModele = new Map();
  for (const a of annonces) {
    if (!a.modele) continue;
    const m = parModele.get(a.modele) || { modele: a.modele, annonces: 0, vues: 0, vuesFav: 0, favoris: 0, ventes: 0 };
    m.annonces++; m.vues += a.vues; if (a.vendue) m.ventes++;
    if (a.favoris != null) { m.vuesFav += a.vues; m.favoris += a.favoris; }
    parModele.set(a.modele, m);
  }
  const modeles = [...parModele.values()].map((m) => {
    const assez = m.annonces >= CONV_MIN_ANNONCES;
    const x = { modele: m.modele, annonces: m.annonces, vues: m.vues, favoris: m.favoris, ventes: m.ventes,
      tauxFav: assez && m.vuesFav >= CONV_MIN_VUES ? pct1(m.favoris, m.vuesFav) : null,
      tauxVente: assez ? Math.round((m.ventes * 100) / m.annonces) : null };
    x.conseil = conseilModele(x, moyenne);
    return x;
  }).sort((a, b) => b.annonces - a.annonces || b.vues - a.vues || (a.modele < b.modele ? -1 : 1));
  annonces.sort((a, b) => b.vues - a.vues || (a.id < b.id ? -1 : 1));
  // LA phrase de l'écran : le premier conseil utile (modèle d'abord, puis annonce la plus vue), sinon rien.
  const ORDRE = ['photo', 'offre', 'visibilite'];
  const tete = modeles.find((m) => ORDRE.includes(m.conseil)) || annonces.find((a) => ORDRE.includes(a.conseil)) || null;
  return { annonces, modeles, moyenne, nMoyenne: nMoy, phrase: tete ? { conseil: tete.conseil, sur: tete.modele && !tete.id ? tete.modele : tete.titre } : null };
}

// Les annonces dont la vente est PROUVÉE, par leur transaction (`txn[tx].item`) : jamais un titre.
export function annoncesVendues(ventes, txn, { estAnnulee = () => false, ecarte = () => false } = {}) {
  if (!Array.isArray(ventes) || !txn || typeof txn !== 'object') return null;
  const s = new Set();
  for (const o of ventes) {
    if (!o || estAnnulee(o) || ecarte(o)) continue;
    const tx = String(o.transaction_id || '');
    const t = tx && txn[tx];
    if (t && t.item != null && String(t.item)) s.add(String(t.item));
  }
  return s;
}
