// ════════════════════════════════════════════════════════════════════════════
//  RELIER ACHATS ET VENTES — LES FILTRES (1er déc. 2026, lot relier-filtres)
// ════════════════════════════════════════════════════════════════════════════
// Julien (capture de « Relier achats et ventes » à l'ordinateur) : des DEUX côtés, un filtre par COMPTE et par STATUT ;
// à droite, CHOISIR ce qu'on voit (Annonces · Ventes · En attente de mise en ligne, à choix multiples) ; puis couleur,
// état, prix, période, vendeur — « Compte » et « Statut » visibles, le reste dans « Filtres ».
//
// RIEN N'EST INVENTÉ ICI. Les STATUTS sont TRADUITS depuis les règles existantes de l'app (jamais réécrites) :
//   · un ACHAT : `etatChezMoi` (src/achatChezMoi.js) — qui contient `auPointRelais` (= `isAtRelayStatus`), la fin
//     prouvée de la règle des retraits (src/retraitPreuves.js, `txFinis`) et la règle d'arrivée ; l'écran passe le
//     `chezMoiDe(a)` de Comptabilité (les preuves publiées), `statutAchatRelier` ne fait que nommer son `etat` ;
//   · une VENTE Vinted : `etapeVente` (src/App.jsx — la même étiquette que Ventes, qui contient `aExpedier`,
//     `isAtRelayStatus` et le départ prouvé) + `aExpedier(o)` ; la liste des ventes ne garde que les ventes PROUVÉES
//     (<preuve-vente-regle> : la liste des ventes lue, annulées écartées) ;
//   · une ANNONCE Vinted : la lecture COMPLÈTE du dressing (<enligne-regle>) — `listings.items` = en ligne,
//     `listings.aConfirmer` (plus de 24 h) = « à vérifier », `_vrmMasquee` = masquée par Vinted ;
//   · un article des AUTRES sites : son `etat` (src/articles/modele.js, `construireArticles`) ;
//   · une fiche « En attente » (src/enAttente.js) : « en attente ».
// « Pas su » est une valeur À PART (« à vérifier »), jamais rangée dans un autre statut.
//
// LA COULEUR : mesurée en lecture seule le 1er déc. — ni les annonces rangées (693, aucune clé `color*`) ni les
// commandes (achats, ventes) ne portent de couleur. La couleur vient donc des MOTS DU TITRE (`extractColors`, déjà
// utilisée par l'app) : ⚠️ COULEUR DEVINÉE — permise pour FILTRER (un filtre n'est pas un lien), JAMAIS pour relier.
// Ce module ne relie rien, n'écrit rien, ne lit rien : l'écran (src/RelierGlisser.jsx) lui passe ses lignes.
// Exécuté par scripts/audit-relier-filtres.cjs (avec mutations).

// ── LES STATUTS (clés stables, libellés par tr('rlf.statut.<clé>')) ──────────────────────────────────────────────
export const STATUTS_ACHAT = Object.freeze(['enroute', 'encours', 'apoint', 'recu', 'annule', 'averifier']);
export const STATUTS_CIBLE = Object.freeze(['enligne', 'pause', 'masquee', 'verification', 'attente', 'corriger', 'bloquee', 'brouillon', 'aenvoyer', 'envoyee', 'vendue', 'annulee', 'averifier']);
export const PAS_SU = 'averifier';

// `etat` : le `etat` de `etatChezMoi` / `chezMoiDe(a)` (src/achatChezMoi.js : ETATS_CHEZ, ETATS_PAS_CHEZ).
const ACHAT_DE = { finalise: 'recu', 'retire-clic': 'recu', retire: 'recu', livre: 'recu', 'au-point': 'apoint', 'en-route': 'enroute', 'en-cours': 'encours', hors: 'annule', 'pas-su': PAS_SU };
export function statutAchatRelier(etatChez) {
  const e = etatChez && typeof etatChez === 'object' ? etatChez.etat : etatChez;
  return ACHAT_DE[String(e || '')] || PAS_SU;
}
// `etape` : le résultat de `etapeVente(o, …)` ({ step, label }) ; `aExp` : `aExpedier(o)`.
// step 4 = finalisée ; 2-3 = partie (postée, envoyée, en transit, au relais, livrée) ; 0 = annulée / retour / suspendue ;
// 1 + aExpedier = à envoyer ; 1 sans aExpedier (« En cours », « Vue par e-mail ») = PAS SU.
export function statutVenteRelier(etape, aExp = false) {
  if (!etape || typeof etape !== 'object' || !Number.isFinite(etape.step)) return PAS_SU;
  if (etape.step === 4) return 'vendue';
  if (etape.step === 2 || etape.step === 3) return 'envoyee';
  if (etape.step === 0) return 'annulee';
  if (etape.step === 1 && aExp === true) return 'aenvoyer';
  return PAS_SU;
}
// Une annonce Vinted : `etat` = `etatAnnonceVinted(it)` (src/annoncesActions.js : 'en-ligne' | 'brouillon' | 'masquee' |
// 'verification') ; `aConfirmer` : lue il y a plus de 24 h (<enligne-regle>) ⇒ « à vérifier » — sauf masquée par Vinted
// (toujours chez lui, `<masquees-regle>`).
const ANNONCE_DE = { 'en-ligne': 'enligne', brouillon: 'brouillon', masquee: 'masquee', verification: 'verification' };
export function statutAnnonceVinted(etat, { aConfirmer = false } = {}) {
  const e = String(etat || '');
  if (e === 'masquee') return 'masquee';
  if (aConfirmer) return PAS_SU;
  return ANNONCE_DE[e] || PAS_SU;
}
// Un article des autres sites (src/articles/modele.js `etat`).
const ARTICLE_DE = { enligne: 'enligne', masquee: 'masquee', pause: 'pause', aconfirmer: PAS_SU, vendue: 'vendue', bloque: 'bloquee', corriger: 'corriger', refusee: 'corriger', attente: 'attente', brouillon: 'brouillon' };
export function statutArticleRelier(etat) { return ARTICLE_DE[String(etat || '')] || PAS_SU; }

// ── LE TYPE (à droite) : ce qu'on voit — Annonces · Ventes · En attente ────────────────────────────────────────
export const TYPES_CIBLE = Object.freeze(['annonce', 'vente', 'attente']);

// ── LA COULEUR DEVINÉE (mots du titre) — marquée comme telle ─────────────────────────────────────────────────
// `couleursDe(titre)` : la règle de l'app (`extractColors`). Rend [{ cle, devinee: true }] — jamais lue chez un site.
export function couleursDevinees(titre, couleursDe) {
  if (typeof couleursDe !== 'function') return [];
  let cs = [];
  try { cs = couleursDe(String(titre || '')) || []; } catch (_) { cs = []; }
  return [...new Set(cs.filter((c) => typeof c === 'string' && c.trim()).map((c) => c.trim().toLowerCase()))].map((cle) => ({ cle, libelle: cle, devinee: true }));
}

// ── LE MOTEUR ─────────────────────────────────────────────────────────────────────────────────────────────────
// Facettes à choix UNIQUE (une valeur) sauf `type` (plusieurs) ; bornes : prix (min, max), période (du, au, en ms).
export const FACETTES_RELIER = Object.freeze(['type', 'compte', 'statut', 'site', 'marque', 'taille', 'couleur', 'etat', 'vendeur']);
export const VISIBLES = Object.freeze(['compte', 'statut']);                 // dans la rangée
export const DANS_FILTRES = Object.freeze(['site', 'marque', 'taille', 'couleur', 'etat', 'vendeur', 'prix', 'periode']);   // dans la feuille « Filtres »
const ORDRE_SITES = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];
const sansAccents = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '');
export function normCle(k, v) {
  const s = String(v == null ? '' : v).trim(); if (!s) return '';
  if (k === 'taille') return s.replace(',', '.').replace(/\s+/g, ' ');
  if (k === 'compte') return s;                     // un identifiant de compte : tel quel
  return sansAccents(s).toLowerCase();
}
// Une ligne ⇒ ses valeurs pour la facette k : [{ cle, libelle }] (une couleur peut en avoir deux).
function valeurs(x, k, lire) {
  const f = lire && typeof lire[k] === 'function' ? lire[k] : null; if (!f) return [];
  let v; try { v = f(x); } catch (_) { v = null; }
  const arr = Array.isArray(v) ? v : [v];
  const out = [];
  for (const e of arr) {
    if (e == null || e === '') continue;
    const o = typeof e === 'object' ? e : { cle: e, libelle: e };
    const c = normCle(k, o.cle); if (!c) continue;
    if (!out.some((y) => y.cle === c)) out.push({ cle: c, libelle: String(o.libelle == null || o.libelle === '' ? o.cle : o.libelle).trim() });
  }
  return out;
}
const nombre = (v) => { if (v == null || v === '') return null; if (typeof v === 'number') return Number.isFinite(v) ? v : null; const t = String(v).replace(',', '.').replace(/[^\d.-]/g, ''); if (!/\d/.test(t)) return null; const n = Number(t); return Number.isFinite(n) ? n : null; };
const ms = (v) => { if (v == null || v === '') return null; const n = typeof v === 'number' ? (v < 1e12 ? v * 1000 : v) : Date.parse(String(v)); return Number.isFinite(n) && n > 0 ? n : null; };

// Le choix d'un côté, nettoyé (ce qui est gardé sur l'appareil peut être vieux ou abîmé).
export function choixPropre(c) {
  const s = c && typeof c === 'object' ? c : {};
  const out = {};
  for (const k of FACETTES_RELIER) {
    if (k === 'type') { const t = Array.isArray(s.type) ? s.type.filter((x) => TYPES_CIBLE.includes(x)) : []; if (t.length && t.length < TYPES_CIBLE.length) out.type = [...new Set(t)]; continue; }
    const v = normCle(k, s[k]); if (v) out[k] = v;
  }
  for (const k of ['prixMin', 'prixMax']) { const n = nombre(s[k]); if (n != null && n >= 0) out[k] = n; }
  for (const k of ['du', 'au']) { const n = ms(s[k]); if (n != null) out[k] = n; }
  return out;
}
// Combien de filtres actifs (le badge) : chaque facette choisie, le prix (une borne ou deux = 1), la période (= 1).
export function nombreActifs(c, quelles = null) {
  const s = choixPropre(c); let n = 0;
  for (const k of FACETTES_RELIER) if (s[k] != null && (!quelles || quelles.includes(k))) n++;
  if ((s.prixMin != null || s.prixMax != null) && (!quelles || quelles.includes('prix'))) n++;
  if ((s.du != null || s.au != null) && (!quelles || quelles.includes('periode'))) n++;
  return n;
}
// Une ligne passe-t-elle le choix (sauf la facette `sauf`) ?
function passe(x, s, lire, sauf) {
  for (const k of FACETTES_RELIER) {
    if (k === sauf || s[k] == null) continue;
    const vs = valeurs(x, k, lire).map((y) => y.cle);
    if (k === 'type') { if (!vs.some((v) => s.type.includes(v))) return false; continue; }
    if (!vs.includes(s[k])) return false;            // « pas su » (aucune valeur lue) ⇒ sort : jamais rangé dans une valeur
  }
  if (sauf !== 'prix' && (s.prixMin != null || s.prixMax != null)) {
    const p = nombre(lire && typeof lire.prix === 'function' ? (() => { try { return lire.prix(x); } catch (_) { return null; } })() : null);
    if (p == null || (s.prixMin != null && p < s.prixMin) || (s.prixMax != null && p > s.prixMax)) return false;
  }
  if (sauf !== 'periode' && (s.du != null || s.au != null)) {
    const d = ms(lire && typeof lire.date === 'function' ? (() => { try { return lire.date(x); } catch (_) { return null; } })() : null);
    const fin = s.au != null ? s.au + 86400e3 - 1 : null;   // « au » = toute la journée
    if (d == null || (s.du != null && d < s.du) || (fin != null && d > fin)) return false;
  }
  return true;
}
// LA LISTE MONTRÉE : toutes les facettes et bornes du choix.
export function filtrerRelier(liste, choix, lire) {
  if (!Array.isArray(liste)) return liste;
  const s = choixPropre(choix);
  if (!nombreActifs(s)) return liste;
  return liste.filter((x) => passe(x, s, lire, null));
}
// LES COMPTEURS : pour chaque facette, ses valeurs comptées sur la liste filtrée par TOUT LE RESTE du choix — choisir
// une valeur de compteur n montre donc exactement n lignes (le même calcul que la liste). Une valeur choisie reste
// proposée même à 0 (pour pouvoir la retirer). Triés : sites dans leur ordre, statuts/types dans leur ordre, tailles
// en nombre, le reste par nombre puis nom.
export function compterRelier(liste, choix, lire, { ordreStatuts = null } = {}) {
  const s = choixPropre(choix);
  const L = Array.isArray(liste) ? liste : [];
  const out = {};
  for (const k of FACETTES_RELIER) {
    if (!lire || typeof lire[k] !== 'function') { out[k] = []; continue; }
    const m = new Map();
    for (const x of L) {
      if (!passe(x, s, lire, k)) continue;
      for (const v of valeurs(x, k, lire)) { const e = m.get(v.cle) || { cle: v.cle, libelle: v.libelle, n: 0 }; e.n++; m.set(v.cle, e); }
    }
    const pris = k === 'type' ? (s.type || []) : s[k] != null ? [s[k]] : [];
    for (const c of pris) if (!m.has(c)) m.set(c, { cle: c, libelle: c, n: 0 });
    const vals = [...m.values()];
    const rang = (ordre, c) => { const i = ordre.indexOf(c); return i < 0 ? 999 : i; };
    if (k === 'site') vals.sort((a, b) => rang(ORDRE_SITES, a.cle) - rang(ORDRE_SITES, b.cle));
    else if (k === 'type') vals.sort((a, b) => rang(TYPES_CIBLE, a.cle) - rang(TYPES_CIBLE, b.cle));
    else if (k === 'statut') { const o = ordreStatuts || [...STATUTS_ACHAT, ...STATUTS_CIBLE]; vals.sort((a, b) => rang(o, a.cle) - rang(o, b.cle)); }
    else if (k === 'taille') vals.sort((a, b) => (Number((/(\d+(?:\.\d+)?)/.exec(a.cle) || [])[1]) || 1e9) - (Number((/(\d+(?:\.\d+)?)/.exec(b.cle) || [])[1]) || 1e9) || a.cle.localeCompare(b.cle, 'fr'));
    else vals.sort((a, b) => b.n - a.n || a.libelle.localeCompare(b.libelle, 'fr'));
    out[k] = vals;
  }
  // Les bornes lues (pour les champs « de / à ») et combien de lignes n'ont pas de prix / de date (dit, jamais compté dedans).
  const prix = [], dates = []; let sansPrix = 0, sansDate = 0;
  for (const x of L) {
    if (!passe(x, s, lire, 'prix')) { /* hors du reste */ } else { const p = nombre(lire && lire.prix ? (() => { try { return lire.prix(x); } catch (_) { return null; } })() : null); if (p == null) sansPrix++; else prix.push(p); }
    if (passe(x, s, lire, 'periode')) { const d = ms(lire && lire.date ? (() => { try { return lire.date(x); } catch (_) { return null; } })() : null); if (d == null) sansDate++; else dates.push(d); }
  }
  out.bornes = { prixMin: prix.length ? Math.min(...prix) : null, prixMax: prix.length ? Math.max(...prix) : null, du: dates.length ? Math.min(...dates) : null, au: dates.length ? Math.max(...dates) : null, sansPrix, sansDate };
  return out;
}
// Basculer un type (à droite) : plusieurs choisis ; tous choisis = aucun filtre ; le dernier retiré ⇒ tous.
export function basculerType(choix, t) {
  if (!TYPES_CIBLE.includes(t)) return choixPropre(choix);
  const s = choixPropre(choix);
  const cur = s.type ? [...s.type] : [...TYPES_CIBLE];
  const n = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t];
  const out = { ...s }; delete out.type;
  if (n.length && n.length < TYPES_CIBLE.length) out.type = TYPES_CIBLE.filter((x) => n.includes(x));
  return out;
}
export const typesChoisis = (choix) => { const s = choixPropre(choix); return s.type ? s.type : [...TYPES_CIBLE]; };

// ── LA MÉMOIRE (par appareil : un confort, jamais une donnée) ────────────────────────────────────────────────────
export const CLE_FILTRES_RELIER = 'vrm_relier_filtres_2';
export function lireChoixGardes(stock = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  try { const v = JSON.parse((stock && stock.getItem(CLE_FILTRES_RELIER)) || 'null'); if (v && typeof v === 'object') return { achats: choixPropre(v.achats), cibles: choixPropre(v.cibles) }; } catch (_) {}
  return { achats: {}, cibles: {} };
}
export function garderChoix(f, stock = (typeof localStorage !== 'undefined' ? localStorage : null)) {
  try { if (stock) stock.setItem(CLE_FILTRES_RELIER, JSON.stringify({ achats: choixPropre(f && f.achats), cibles: choixPropre(f && f.cibles) })); } catch (_) {}
}
