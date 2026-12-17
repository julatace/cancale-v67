// ═══════════════════════════════════════════════════════════════════════════
// « MES COMPTES » RANGÉ PAR SITE — LA RÈGLE (17 déc. 2026, sites-suite, audit S1.5)
// ═══════════════════════════════════════════════════════════════════════════
// Avant : « Vinted · dans les totaux » d'abord, puis « Autres sites » en vrac (Leboncoin nommé « Moi », eBay et Vestiaire
// introuvables, l'interrupteur sans mot). Maintenant, comme Réglages d'iPhone : UN groupe par site, dans un ordre FIXE
// (Vinted, Leboncoin, eBay, Vestiaire), chaque compte avec son vrai pseudo, son état et l'interrupteur « Dans les totaux ».
// Module PUR (aucune lecture, aucun React) : `scripts/audit-mes-comptes-sites.cjs` l'exécute et le mute.
//
// Un site a SON groupe quand il a au moins un compte, OU quand il l'a choisi (« Où vends-tu ? », `plateformes`) : un site
// choisi sans compte montre une rangée « Pas relié · Relier » (vers Mes sites) — on ne parle pas de Vinted à un vendeur eBay
// seul (banc ebay-seul E1), et un site choisi ne disparaît jamais. `plateformes` pas su (`null`) : les sites qui ont des comptes.
// ═══════════════════════════════════════════════════════════════════════════

export const ORDRE_SITES_COMPTES = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);

// `lignes` : les rangées de la liste (src/comptesAjoutes.js `listeComptes`, { site, … }) ; `plateformes` : tableau | null.
// ⇒ [{ site, lignes, vide }] dans l'ordre fixe. Une ligne d'un site inconnu n'est jamais perdue : elle rejoint la fin.
export function groupesParSite(lignes, plateformes = null) {
  const L = Array.isArray(lignes) ? lignes.filter((r) => r && typeof r === 'object') : [];
  const choisis = Array.isArray(plateformes) ? plateformes : null;
  // (17 déc.) AUCUN compte et ses sites pas sus : les quatre groupes, chacun avec son « Ajouter un compte » (sinon rien pour commencer).
  if (!L.length && !choisis) return ORDRE_SITES_COMPTES.map((site) => ({ site, lignes: [], vide: true }));
  const out = [];
  for (const site of ORDRE_SITES_COMPTES) {
    const l = L.filter((r) => r.site === site);
    if (l.length || (choisis && choisis.includes(site))) out.push({ site, lignes: l, vide: !l.length });
  }
  const inconnus = L.filter((r) => !ORDRE_SITES_COMPTES.includes(r.site));
  if (inconnus.length) out.push({ site: 'autre', lignes: inconnus, vide: false });
  return out;
}

// Ce que dit la rangée d'un compte connecté sous son pseudo (une ligne, jamais le nom du site : le groupe le dit déjà).
//   'achats'   un compte Vinted rangé « pour mes achats » ;
//   'lu'       lu il y a … (la date LUE ; pas sue ⇒ rien) ;
//   'ebay'     eBay : lu par la connexion officielle ;
//   ''         rien à dire.
export function sousCompte({ site, lu = null, achats = false } = {}) {
  if (achats) return 'achats';
  if (Number.isFinite(Number(lu)) && Number(lu) > 0) return 'lu';
  if (site === 'ebay') return 'ebay';
  return '';
}

// (17 déc., sites-suite — relecture : « n° 8442aaaa » à l'écran est illisible) Un compte SANS pseudo lu se dit « Compte Leboncoin 1, 2… » :
// son rang parmi les comptes sans pseudo du MÊME site, rangés par identifiant (stable : ni l'ordre de lecture ni l'arrivée d'un compte
// nommé ne le change). `aPseudo(nom)` : vrai pour un pseudo LU (src/comptesLies.js `nomLu`, jamais « n° … »). ⇒ Map(`site:id` → rang).
export function rangsSansPseudo(lignes, aPseudo = (n) => !!n) {
  const par = new Map();
  for (const r of Array.isArray(lignes) ? lignes : []) {
    if (!r || r.id == null || aPseudo(r.nom)) continue;
    const l = par.get(r.site) || []; if (!l.includes(String(r.id))) l.push(String(r.id)); par.set(r.site, l);
  }
  const out = new Map();
  for (const [site, ids] of par) ids.sort().forEach((id, i) => out.set(site + ':' + id, i + 1));
  return out;
}
