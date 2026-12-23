// ════════════════════════════════════════════════════════════════════════════
//  LE CLOUD D'ANNONCES ET LA REMISE EN VENTE (22 déc. 2026, chantier `cloud-annonces`)
// ════════════════════════════════════════════════════════════════════════════
// Julien (conversation B, relevée le 22 déc., `docs/passation/2026-12-22-conversation-B-video.md` §4) : « Enregistrer dans le
// cloud » garde une copie complète de l'annonce ; un écran « Cloud » liste les annonces gardées ; « Remettre en ligne » marche
// même après une vente, sur le compte choisi.
//
// LE CLOUD EXISTE DÉJÀ : c'est le COFFRE de l'extension (`coffre_{uid}_{item}`, background.js `archiverAnnonce`, 28 oct.) — chaque
// annonce Vinted lue est rangée EN ENTIER (titre, description, prix, marque, taille, état, catégorie, liens des photos) par compte,
// à chaque lecture du dressing, et réécrite par chaque republication (« Sauvegarder dans le cloud » du panneau, 5.571). Ce lot ne
// crée AUCUNE donnée : il MONTRE ce coffre (lecture projetée, jamais `select=data`, §4.4) et branche la remise en vente.
//
// L'ÉTAT D'UNE ANNONCE GARDÉE — par IDENTITÉ seulement (§5 : l'identifiant d'annonce, jamais un titre) :
//   'passu'     les annonces ne sont pas lues en entier (lecture en cours, partielle, en erreur) : « — », aucun geste ;
//   'en-ligne'  présente dans la lecture (en ligne, masquée par Vinted, « à confirmer ») : rien à remettre (Republier existe) ;
//   'republiee' une republication l'a remplacée (le coffre de la nouvelle porte `recreeDe` = elle) : la nouvelle a SON coffre ;
//   'revenue'   vendue puis REVENUE, prouvé : vente annulée avant l'envoi (`txnAnnuleeAvantEnvoi`) ou retour revenu en stock
//               (`retoursSuivis.remises`) — l'article est chez lui ;
//   'vendue'    vente PROUVÉE (état de commande lu, pas revenue) ;
//   'absente'   rien de tout ça : plus dans la lecture, sans vente prouvée (supprimée, ou jamais relue) — JAMAIS dite vendue
//               ni supprimée (§5 : rien ne se déduit d'une absence).
//
// LA REMISE EN VENTE — par le chemin existant de l'extension, aucune requête nouvelle :
//   'revenue' et 'vendue' ⇒ « Remettre en vente » AUTOMATIQUE : la commande `republier` mode « remise » (src/agir/porte.js, porte
//               `remettreEnVente`) ⇒ `recreerVinted` avec `dupliquer` — le moteur de republication par les requêtes de la page
//               vinted.fr (attributs → photos → brouillon → mise en ligne, comme Vintex, délais au hasard), celui de « Stock auto »
//               (5.410.4) : l'annonce VENDUE n'est JAMAIS supprimée (§3 : une suppression reste SON toucher). L'extension refuse
//               si la lecture complète du compte (< 24 h) montre l'annonce encore en ligne, ou si elle ne sait pas (« pas su »).
//               'vendue' (pas revenue) : l'avertissement de Julien, dit UNE fois, avant (les règles de Vinted demandent de vendre
//               un article qu'on a vraiment).
//   'absente'  ⇒ « À la main » seulement (« Republier à la main » accompagné, depuis ce coffre) : le moteur relit l'annonce chez
//               Vinted avant d'agir et s'arrête si elle n'existe plus (404) — rien n'est promis qu'il ne sait pas faire.
//   'en-ligne' ⇒ « Republier » (le chemin existant) ; 'republiee' et 'passu' ⇒ aucun geste.
// Le compte de la remise est celui de l'annonce gardée (l'extension agit au nom du compte de l'onglet, §3) ; la remettre sur un
// AUTRE compte n'est pas promis (la recette de l'annonce se relit sur SON compte).
//
// Règles PURES : rien n'écrit, rien ne part. Exécutées par scripts/audit-cloud-annonces.cjs.
// ════════════════════════════════════════════════════════════════════════════

// La lecture : SCALAIRES projetés (§4.4), la première photo seule, les lignes retirées écartées (`meta->>supprime`).
export const SELECT_CLOUD = 'id,t:data->>title,p:data->>price,b:data->>brand,s:data->>size,e:data->>etat,np:data->>nPhotos,ph:data->photos->>0,sv:data->>savedAt,fs:data->>firstSavedAt,r:meta->>recreeDe';
export const REQUETE_CLOUD = `id=like.coffre_*&meta->>supprime=is.null&select=${SELECT_CLOUD}`;
// La description, lue À LA DEMANDE pour UNE annonce (la feuille de l'article), jamais pour toute la liste.
export const requeteDescription = (compte, id) => `id=eq.coffre_${compte}_${id}&select=d:data->>desc,photos:data->photos`;

export const ETATS_CLOUD = Object.freeze(['passu', 'en-ligne', 'republiee', 'revenue', 'vendue', 'absente']);
export const FILTRES_CLOUD = Object.freeze(['remettre', 'tout', 'en-ligne']);
const ID = /^\d{4,15}$/;
const COMPTE = /^\d{1,20}$/;

// Une ligne du coffre ⇒ une annonce gardée, ou null (forme fausse : jamais devinée).
export function ligneCloud(r) {
  const m = /^coffre_(\d{1,20})_(\d{4,15})$/.exec(String((r && r.id) || ''));
  if (!m) return null;
  const prix = Number(String(r.p == null ? '' : r.p).replace(',', '.'));
  const n = Number(r.np);
  const photo = typeof r.ph === 'string' && /^https:\/\//i.test(r.ph) ? r.ph : '';
  return {
    cle: m[0], compte: m[1], id: m[2],
    titre: String(r.t || '').replace(/\s+/g, ' ').trim().slice(0, 140),
    prix: Number.isFinite(prix) && prix > 0 ? Math.round(prix * 100) / 100 : null,
    marque: String(r.b || '').trim().slice(0, 60), taille: String(r.s || '').trim().slice(0, 40), etatArticle: String(r.e || '').trim().slice(0, 60),
    nPhotos: Number.isFinite(n) && n > 0 ? Math.round(n) : (photo ? 1 : 0), photo,
    gardeeLe: Date.parse(r.fs || r.sv || '') || 0, majLe: Date.parse(r.sv || '') || 0,
    recreeDe: ID.test(String(r.r || '')) ? String(r.r) : '',
  };
}

// Les ventes Vinted ⇒ Map(idAnnonce → 'vendue' | 'revenue'). Par IDENTITÉ (`identite(o)` : transaction → item_id), jamais un titre.
//   vendue(o)  : vrai seulement si la vente est PROUVÉE (état de commande lu qui ne la fait pas revenir) ;
//   revenue(o) : vrai seulement si son retour chez lui est PROUVÉ (annulée avant l'envoi) ;
//   revenus    : identifiants d'annonce revenus d'un retour (prouvé, `retoursSuivis.remises`).
// La plus RÉCENTE vente d'une annonce décide (une annonce remise en vente puis revendue est « vendue »).
export function ventesParAnnonce(ventes, { identite, vendue, revenue, revenus = null } = {}) {
  const out = new Map();
  if (!Array.isArray(ventes) || typeof identite !== 'function') return out;
  const l = ventes.filter((o) => o && o.transaction_id != null).slice().sort((a, b) => (Date.parse(a.date || '') || 0) - (Date.parse(b.date || '') || 0));
  for (const o of l) {
    let id = ''; try { id = String(identite(o) || ''); } catch (_) { id = ''; }
    if (!ID.test(id)) continue;
    let rev = false, vend = false;
    try { rev = typeof revenue === 'function' && revenue(o) === true; } catch (_) { rev = false; }
    try { vend = !rev && typeof vendue === 'function' && vendue(o) === true; } catch (_) { vend = false; }
    if (rev) out.set(id, 'revenue'); else if (vend) out.set(id, 'vendue');
  }
  for (const x of revenus instanceof Set ? revenus : Array.isArray(revenus) ? revenus : []) { const id = String(x || ''); if (ID.test(id) && out.get(id) === 'vendue') out.set(id, 'revenue'); }
  return out;
}

// Map(ancienId → nouvelId) : les republications (le coffre de la NOUVELLE porte `recreeDe` = l'ancienne).
export function republications(lignes) {
  const out = new Map();
  for (const l of Array.isArray(lignes) ? lignes : []) if (l && l.recreeDe && l.recreeDe !== l.id) out.set(l.recreeDe, l.id);
  return out;
}

// L'état d'UNE annonce gardée (voir l'en-tête). `presentes` : Set des identifiants présents (lecture complète), ou null (pas su).
export function etatCloud(l, { presentes = null, ventes = null, recrees = null } = {}) {
  if (!l || !ID.test(String(l.id || ''))) return 'passu';
  if (!(presentes instanceof Set)) return 'passu';
  if (presentes.has(l.id)) return 'en-ligne';
  const v = ventes instanceof Map ? ventes.get(l.id) : undefined;
  if (recrees instanceof Map && recrees.has(l.id) && v !== 'revenue') return 'republiee';
  if (v === 'revenue') return 'revenue';
  if (v === 'vendue') return 'vendue';
  return 'absente';
}

// Le geste que l'état permet. { voie: 'auto' | 'main' | 'republier' | null, avertir }.
export function remiseDe(etat) {
  if (etat === 'revenue') return { voie: 'auto', avertir: false };
  if (etat === 'vendue') return { voie: 'auto', avertir: true };
  if (etat === 'absente') return { voie: 'main', avertir: false };
  if (etat === 'en-ligne') return { voie: 'republier', avertir: false };
  return { voie: null, avertir: false };
}

// La liste de l'écran : chaque annonce gardée avec son état, filtrée, cherchée, rangée par compte (les plus récentes d'abord).
//   filtre 'remettre' (revenues, vendues, absentes) · 'tout' · 'en-ligne' ; `ecarte(compte)` : un compte exclu n'apparaît pas.
//   `cherche` : mots du titre, de la marque, de la taille, ou l'identifiant / le N° exact — une RECHERCHE (son œil choisit),
//   jamais une identité.
export function listeCloud(lignes, { presentes = null, ventes = null, recrees = null, filtre = 'remettre', cherche = '', ecarte = null, numeroDe = null } = {}) {
  const q = String(cherche || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  const mots = q ? q.split(/\s+/) : [];
  const out = [];
  const vus = new Set();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || !COMPTE.test(String(l.compte || '')) || vus.has(l.cle)) continue;
    vus.add(l.cle);
    if (typeof ecarte === 'function' && ecarte(l.compte)) continue;
    const etat = etatCloud(l, { presentes, ventes, recrees });
    if (filtre === 'remettre' && !['revenue', 'vendue', 'absente'].includes(etat)) continue;
    if (filtre === 'en-ligne' && etat !== 'en-ligne') continue;
    let num = ''; try { num = typeof numeroDe === 'function' ? String(numeroDe(l.id) || '') : ''; } catch (_) { num = ''; }
    if (mots.length) {
      const foin = [l.titre, l.marque, l.taille, l.id, num].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (!mots.every((m) => foin.includes(m))) continue;
    }
    out.push({ ...l, etat, num, remise: remiseDe(etat) });
  }
  const rang = { revenue: 0, vendue: 1, absente: 2, 'en-ligne': 3, republiee: 4, passu: 5 };
  return out.sort((a, b) => (filtre === 'remettre' ? (rang[a.etat] - rang[b.etat]) : 0) || (b.majLe - a.majLe) || (a.cle < b.cle ? -1 : 1));
}

// Les comptes, dans l'ordre de la liste, avec leurs annonces : [{ compte, lignes }].
export function parCompte(liste) {
  const m = new Map();
  for (const l of Array.isArray(liste) ? liste : []) { if (!m.has(l.compte)) m.set(l.compte, []); m.get(l.compte).push(l); }
  return [...m].map(([compte, lignes]) => ({ compte, lignes }));
}

// Les nombres du haut de l'écran : chaque état compté sur TOUTES les annonces gardées (pas su ⇒ null, jamais 0).
export function comptesCloud(lignes, ctx = {}) {
  if (!(ctx.presentes instanceof Set)) return null;
  const n = { total: 0, 'en-ligne': 0, republiee: 0, revenue: 0, vendue: 0, absente: 0 };
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || (typeof ctx.ecarte === 'function' && ctx.ecarte(l.compte))) continue;
    const e = etatCloud(l, ctx); n.total++; if (n[e] != null) n[e]++;
  }
  return n;
}

// La commande de la remise (la porte de l'app la dépose ; l'extension la traduit en `recreerVinted` + `dupliquer`).
// Rend null si l'état ne permet pas la remise automatique (jamais une commande pour une annonce en ligne ou pas sue).
export function commandeRemise(l) {
  if (!l || !COMPTE.test(String(l.compte || '')) || !ID.test(String(l.id || ''))) return null;
  if (remiseDe(l.etat).voie !== 'auto') return null;
  return { site: 'vinted', compte: String(l.compte), geste: 'remettreEnVente', distGeste: 'republier', args: { id: String(l.id), mode: 'remise' }, num: String(l.num || '').slice(0, 12) };
}

// L'avertissement (une annonce VENDUE, pas revenue) n'est dit qu'UNE fois par lecteur (`vrm_cloud_averti`, localStorage, sous try).
export const CLE_AVERTI = 'vrm_cloud_averti';
export function dejaAverti() { try { return localStorage.getItem(CLE_AVERTI) === '1'; } catch (_) { return false; } }
export function noterAverti() { try { localStorage.setItem(CLE_AVERTI, '1'); } catch (_) { /* rien */ } }
