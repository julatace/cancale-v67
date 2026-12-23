// ══════════════════════════════════════════════════════════════════════════════
//  « MES ARTICLES » — LES DOSSIERS DU STUDIO, PAR ARTICLE (14 déc. 2026, lot filigrane-dossiers)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (14 déc.) : « Je veux aussi un dossier où on peut voir les articles qu'on a publiés, parce qu'il y a juste photo. »
// Chaque dossier du studio (une fiche `vrm_fiches_neuves`, origine « en-attente », pas retirée, un N°) devient UNE rangée :
// sa photo, son N°, son titre, son prix, et ce qu'il est devenu sur chaque site. Module PUR (aucune lecture, aucun rendu,
// aucune langue) : l'écran (src/atelier/Articles.jsx) et scripts/audit-articles-dossiers.cjs exécutent CES fonctions.
//
// L'IDENTITÉ (§5) — jamais un titre, jamais une ressemblance :
//   · Vinted : une annonce dont la fiche porte CE N° (`vinted_annonce_numeros`, posé par identité) ; une VENTE dont la ligne
//     porte CE N° (`vinted_sale_overrides`) ;
//   · Leboncoin / Vestiaire : l'identifiant relié à la fiche (`lienLbc.adId`, `lienVc.productId`) présent dans SES annonces lues ;
//   · eBay : le SKU VRM-{N°} lu, ou l'ItemID reconnu par la marque (`ebayMarque.itemId`) — la règle `etatsSitesFiche`.
// LES ÉTATS (trois états, « pas su » ne vaut pas « oui ») :
//   'vendu'      Vinted : une vente porte ce N° ET le N° n'est plus parmi les articles présents chez lui (`vinted_nums_physiques`
//                connu). Une vente sans cette liste ⇒ 'vente' (« Vente reliée ») : jamais « vendu » sur une moitié de preuve ;
//   'en-ligne'   Vinted : une annonce porte ce N° ET il est présent ; autres sites : la règle `etatsSitesFiche` ;
//   'publie'     Vinted : une annonce porte ce N°, la liste des présents n'est pas connue (publié, état pas su) ;
//   'parti'      Vinted : une annonce portait ce N°, il n'est plus présent, aucune vente ne le porte (retirée, vendue ailleurs…) ;
//   'poste'      il a dit l'avoir posté (lien collé, « J'ai posté », brouillon eBay), pas encore vu ;
//   'a-confirmer' une proposition attend SON toucher ;
//   'lecture'    la lecture de ce site est en cours ; 'pas-su' : la lecture a échoué (null) et rien n'est relié ;
//   'a-publier'  rien de tout ça.
import { etatsSitesFiche, estEnAttente } from '../enAttente.js';

export const SITES_ARTICLE = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
// L'ordre du résumé : le plus avancé l'emporte (un article vendu sur Vinted est « vendu », même s'il reste un brouillon eBay).
export const ORDRE_ETATS = Object.freeze(['vendu', 'vente', 'en-ligne', 'publie', 'parti', 'poste', 'a-confirmer', 'lecture', 'pas-su', 'a-publier']);
const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

// Les dossiers du studio : une fiche « en attente » (créée par le studio, l'atelier ou « Nouveau »), pas retirée, avec un N°,
// la plus récente d'abord. Deux fiches au MÊME N° restent deux rangées (jamais fusionnées sur une ressemblance).
export function dossiersArticles(neuves) {
  return Object.values(neuves && typeof neuves === 'object' ? neuves : {})
    .filter((f) => f && f.id && estEnAttente(f) && !f.retireeAt && str(f.numero))
    .sort((a, b) => String(b.creeAt || '').localeCompare(String(a.creeAt || '')) || String(b.id).localeCompare(String(a.id)));
}

// Les cartes d'identité Vinted, une fois pour toutes les rangées : { annonces: Map(cleN → [itemId]), ventes: Set(cleN) }.
export function indexVinted({ annonces = {}, ventes = {}, cle = cleDefaut } = {}) {
  const parN = new Map(), vendus = new Set();
  for (const [id, e] of Object.entries(annonces && typeof annonces === 'object' ? annonces : {})) {
    const k = e && cle(e.numero); if (!k) continue;
    if (!parN.has(k)) parN.set(k, []); parN.get(k).push(String(id));
  }
  for (const e of Object.values(ventes && typeof ventes === 'object' ? ventes : {})) { const k = e && cle(e.numero); if (k) vendus.add(k); }
  return { annonces: parN, ventes: vendus };
}

// `physiques` : Set des clés de N° présents chez lui (la liste publiée par Annonces) | null (pas publiée : pas su).
// `sites` : la lecture de src/enAttente/sites.js `lireSitesArticle` | undefined (en cours) | null (ratée).
// Rend { sites: { vinted, leboncoin, vestiaire, ebay }, etat (le résumé), publies: [sites où il est en ligne ou vendu] }.
export function etatArticle(fiche, { index = { annonces: new Map(), ventes: new Set() }, physiques = null, sites, cle = cleDefaut } = {}) {
  const f = fiche || {}, k = cle(f.numero);
  const lu = sites || {};
  const base = etatsSitesFiche(f, { cle, vus: {
    vinted: false,
    leboncoin: lu.leboncoin ? lu.leboncoin.ids : null, vestiaire: lu.vestiaire ? lu.vestiaire.ids : null,
    ebay: lu.ebay || null, ebayIds: lu.ebayIds || null } });
  const out = {};
  // Vinted : par le N° posé sur SES annonces et SES ventes (identité), jamais par le titre.
  const annonce = !!k && (index.annonces.get(k) || []).length > 0;
  const vente = !!k && index.ventes.has(k);
  const present = physiques instanceof Set ? physiques.has(k) : null;
  out.vinted = vente ? (present === false ? 'vendu' : 'vente')
    : annonce ? (present === true ? 'en-ligne' : present === false ? 'parti' : 'publie')
    : base.vinted;
  // Leboncoin, Vestiaire, eBay : la règle de la fiche « En attente » ; lecture en cours ⇒ 'lecture', ratée ⇒ 'pas-su' (sauf un
  // lien posé, qui reste « posté » : pas su ne vaut pas « en ligne »).
  for (const s of ['leboncoin', 'vestiaire', 'ebay']) {
    const e = base[s];
    if (e !== 'a-publier') { out[s] = e; continue; }
    out[s] = sites === undefined ? 'lecture' : sites === null || lu[s] === null || lu[s] === undefined ? 'pas-su' : 'a-publier';
  }
  const etat = ORDRE_ETATS.find((x) => SITES_ARTICLE.some((s) => out[s] === x)) || 'a-publier';
  const publies = SITES_ARTICLE.filter((s) => ['vendu', 'vente', 'en-ligne', 'publie'].includes(out[s]));
  return { sites: out, etat, publies };
}

// Les filtres de l'écran : « Publiés » (en ligne, publié ou vendu quelque part), « À publier » (ni l'un ni l'autre), « Tous ».
export function filtrerArticles(lignes, filtre = 'tous') {
  if (filtre === 'publies') return lignes.filter((l) => l.e.publies.length > 0);
  if (filtre === 'a-publier') return lignes.filter((l) => l.e.publies.length === 0);
  return lignes;
}

// LA MARQUE D'UN DOSSIER DÉJÀ ENREGISTRÉ (la panne du 14 déc. : photos marquées, fiche jamais dite « marquées ») : on la PROUVE
// en relisant chaque photo du dossier avec SA clé. `lus` : [{ etat: 'lu', id } | { etat: 'rien' } | null] (une par photo).
// « marquées » seulement si TOUTES les photos se relisent avec l'identifiant de CETTE fiche ; une seule autre, illisible ou
// absente ⇒ rien n'est écrit (pas su ne vaut pas oui).
export function marqueProuvee(fiche, lus) {
  const id = Number(fiche && fiche.marqueId);
  if (!fiche || fiche.marquees || !Number.isInteger(id) || id <= 0) return false;
  const l = Array.isArray(lus) ? lus : [];
  return l.length > 0 && l.every((x) => x && x.etat === 'lu' && Number(x.id) === id);
}

// (14 déc., filigrane-dossiers — « Reconnu par VRM ») LE PARCOURS D'UN DOSSIER SUR VINTED : chaque annonce qui a porté SON N°
// (par identité, `vinted_annonce_numeros`), la plus récente d'abord. La plus récente est « en ligne » si le N° est présent chez
// lui, « partie » s'il ne l'est plus, « pas su » sans la liste ; les plus anciennes sont « remplacées » (supprimées puis
// republiées, sur ce compte ou un autre). Rend [{ id, uid, at, role: 'en-ligne' | 'partie' | 'publie' | 'remplacee' }].
export function parcoursVinted(fiche, { annonces = {}, physiques = null, cle = cleDefaut } = {}) {
  const k = cle(fiche && fiche.numero); if (!k) return [];
  const l = Object.entries(annonces && typeof annonces === 'object' ? annonces : {})
    .filter(([, e]) => e && cle(e.numero) === k)
    .map(([id, e]) => ({ id: String(id), uid: str(e.accountId), at: str(e.numberedAt) }))
    .sort((a, b) => b.at.localeCompare(a.at) || b.id.localeCompare(a.id));
  const present = physiques instanceof Set ? physiques.has(k) : null;
  return l.map((x, i) => ({ ...x, role: i > 0 ? 'remplacee' : present === true ? 'en-ligne' : present === false ? 'partie' : 'publie' }));
}
