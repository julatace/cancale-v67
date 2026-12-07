// ── src/choixCompte.js — LA règle du choix de compte (4 déc., lot sélecteur de comptes) ─────────────────────────────────
// Julien, sur l'écran E-mails, le filtre des comptes ouvert : « Une liste comme ça n'est pas possible » — 22 lignes en vrac,
// pseudos, adresses iCloud / Gmail / relais Apple, « Compte Vinted · adresse », sans ordre ni site, le même compte deux fois.
// Une règle pour tous les filtres de compte de l'app (le composant : src/natif/ChoixCompte.jsx) :
//   · chaque compte UNE fois (clé = site + identifiant), sous son PSEUDO ; une adresse e-mail n'est jamais un titre de
//     compte, seulement son sous-titre ;
//   · groupés par site, dans l'ordre Vinted · Leboncoin · Vestiaire · eBay (un site inconnu : « Autres », en dernier) ;
//   · triés : le compte ouvert dans l'onglet, puis les comptes vendeurs actifs, puis les autres ; alphabétique dedans ;
//   · les adresses qu'AUCUNE identité ne relie à un compte : un groupe à part, en bas, jamais mélangé aux comptes.
// ⚠️ §5 : une adresse se relie à un compte PAR IDENTITÉ seulement (le registre `vinted_account_emails` lu par le serveur,
//    `api/_lib/reception-email.js` → `comptes: [{ id, nom, existe }]`) — jamais par ressemblance du pseudo et de l'adresse.
// Aucune donnée n'est écrite ici ; rien n'est deviné.

export const ORDRE_SITES = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
export const SEUIL_RECHERCHE = 8;

const str = (v) => (v == null ? '' : String(v));
export const estAdresseEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str(v).trim());
const sansAccent = (v) => str(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const comparer = (a, b) => str(a).localeCompare(str(b), 'fr', { sensitivity: 'base', numeric: true });
const siteDe = (c) => { const s = sansAccent(c && c.site); return ORDRE_SITES.includes(s) ? s : s ? 'autre' : 'vinted'; };

// Un compte d'entrée : { id, nom, site?, sousTitre?, n?, actif?, connecte?, valeur? }. Rendu : la même forme, nettoyée,
// avec `cle` (site:id), `titre` (le pseudo, jamais une adresse) et `valeur` (ce que l'écran filtre ; défaut : l'id).
// Un nom qui est une adresse e-mail descend en sous-titre ; le titre devient « sans pseudo » (`sansPseudo: true`, l'écran
// le dit dans SA langue).
export function nettoyerCompte(c) {
  if (!c || c.id == null || str(c.id) === '') return null;
  const site = siteDe(c);
  const nom = str(c.nom).trim();
  const nomEstAdresse = estAdresseEmail(nom);
  const sous = [nomEstAdresse ? nom : '', str(c.sousTitre).trim()].filter(Boolean);
  return {
    cle: site + ':' + str(c.id), id: str(c.id), site,
    titre: nom && !nomEstAdresse ? nom : '', sansPseudo: !nom || nomEstAdresse,
    sousTitre: [...new Set(sous)].join(' · '),
    n: Number.isFinite(c.n) ? c.n : null,
    actif: c.actif !== false, connecte: !!c.connecte,
    valeur: c.valeur != null && str(c.valeur) !== '' ? str(c.valeur) : str(c.id),
    attrs: c.attrs || null,
  };
}

// Deux entrées du même compte (même site, même id) n'en font qu'UNE : le premier pseudo connu, les sous-titres réunis,
// le nombre le plus grand (jamais une somme : ce serait compter deux fois), actif / connecté si l'une l'est.
function fusionner(a, b) {
  return { ...a,
    titre: a.titre || b.titre, sansPseudo: a.sansPseudo && b.sansPseudo,
    sousTitre: [...new Set([a.sousTitre, b.sousTitre].filter(Boolean).join(' · ').split(' · '))].filter(Boolean).join(' · '),
    n: a.n == null ? b.n : b.n == null ? a.n : Math.max(a.n, b.n),
    actif: a.actif || b.actif, connecte: a.connecte || b.connecte };
}

const ordre = (a, b) => (a.connecte !== b.connecte ? (a.connecte ? -1 : 1)
  : a.actif !== b.actif ? (a.actif ? -1 : 1)
  : a.sansPseudo !== b.sansPseudo ? (a.sansPseudo ? 1 : -1)
  : comparer(a.titre || a.sousTitre, b.titre || b.sousTitre) || comparer(a.id, b.id));

// → { groupes: [{ site, comptes: [...] }], nonRelies: [{ cle, adresse, valeur, raison, n }], total }
export function rangerComptes(comptes, nonRelies = []) {
  const parCle = new Map();
  for (const brut of Array.isArray(comptes) ? comptes : []) {
    const c = nettoyerCompte(brut);
    if (!c) continue;
    parCle.set(c.cle, parCle.has(c.cle) ? fusionner(parCle.get(c.cle), c) : c);
  }
  const groupes = [...ORDRE_SITES, 'autre']
    .map((site) => ({ site, comptes: [...parCle.values()].filter((c) => c.site === site).sort(ordre) }))
    .filter((g) => g.comptes.length);
  const vus = new Set();
  const nr = [];
  for (const a of Array.isArray(nonRelies) ? nonRelies : []) {
    const adresse = str(a && (a.adresse != null ? a.adresse : a)).trim();
    if (!adresse || vus.has(adresse.toLowerCase())) continue;
    vus.add(adresse.toLowerCase());
    nr.push({ cle: 'adr:' + adresse.toLowerCase(), adresse, valeur: str(a && a.valeur != null ? a.valeur : adresse), raison: (a && a.raison) || 'aucun', n: Number.isFinite(a && a.n) ? a.n : null });
  }
  nr.sort((a, b) => comparer(a.adresse, b.adresse));
  return { groupes, nonRelies: nr, total: parCle.size + nr.length };
}

// La recherche (dès SEUIL_RECHERCHE lignes) : pseudo ou adresse, sans accents ni casse.
export function filtrerRangement(r, q) {
  const m = sansAccent(q);
  if (!m) return r;
  const ok = (...t) => t.some((x) => sansAccent(x).includes(m));
  return { ...r,
    groupes: r.groupes.map((g) => ({ ...g, comptes: g.comptes.filter((c) => ok(c.titre, c.sousTitre)) })).filter((g) => g.comptes.length),
    nonRelies: r.nonRelies.filter((a) => ok(a.adresse)) };
}

// ── E-mails : les adresses de réception du journal → des comptes (par identité) et des adresses non reliées ─────────────
// `adresses` : la forme de `/api/email-rattacher?mode=journal` : [{ adresse, nom, comptes?: [{ id, nom, existe }] }].
// Un compte relié (et toujours présent) ⇒ une ligne Vinted sous son pseudo, l'adresse en sous-titre, `valeur` = l'adresse
// (c'est elle que la route filtre). Une adresse reliée à aucun compte présent (aucun, ou un compte retiré) ⇒ « non reliée ».
// Ancienne route (sans `comptes`) : rien n'est relié par le nom — l'adresse va dans « non reliées » (mieux vaut un blanc
// qu'un faux, §5) sauf si la route a posé UN nom (elle ne le pose que pour UN compte relié par le registre).
export function comptesDesAdresses(adresses) {
  const comptes = [], nonRelies = [];
  for (const a of Array.isArray(adresses) ? adresses : []) {
    const adresse = str(a && a.adresse).trim();
    if (!adresse) continue;
    const lies = Array.isArray(a.comptes) ? a.comptes.filter((c) => c && c.id != null && c.existe !== false) : null;
    if (lies && lies.length) {
      for (const c of lies) comptes.push({ id: str(c.id), site: 'vinted', nom: str(c.nom), sousTitre: adresse, valeur: adresse });
    } else if (!lies && str(a.nom).trim()) {
      comptes.push({ id: 'adr:' + adresse.toLowerCase(), site: 'vinted', nom: str(a.nom), sousTitre: adresse, valeur: adresse });
    } else {
      nonRelies.push({ adresse, valeur: adresse, raison: Array.isArray(a.comptes) && a.comptes.length ? 'retire' : 'aucun' });
    }
  }
  return { comptes, nonRelies };
}
