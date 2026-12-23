// ═══════════════════════════════════════════════════════════════════════════
// LA VITESSE DE VENTE D'UN MODÈLE, SITE PAR SITE (15 déc. 2026, choisi par Julien dans l'étude des concurrents)
// docs/passation/2026-12-15-vitesse-par-site.md
// ═══════════════════════════════════════════════════════════════════════════
// « Ce modèle part en 4 j sur Vinted, 11 j sur Leboncoin · sur 9 ventes » : pour un même modèle, le nombre MÉDIAN de jours
// entre la mise en ligne de l'annonce et la vente, sur chaque site (Vinted, Leboncoin, eBay, Vestiaire), d'après SES ventes
// seulement. Montré sur la fiche d'un article, dans « Publier ailleurs », et dans Argent → Statistiques (une carte).
//
// LES RÈGLES :
//   · le MODÈLE est un REGROUPEMENT POUR UNE STATISTIQUE, jamais une identité (CLAUDE.md §5) : la clé `modele` des lignes
//     (`clesVenteStats` d'App.jsx = `extractModel` du titre, la même que « Ce qui part vite » de Statistiques et d'eBay).
//     Rien n'est relié, rien n'est écrit, aucun article n'est désigné par cette clé ;
//   · une vente ne compte dans le DÉLAI que si la date de mise en ligne de SON annonce est LUE par son identité (Vinted : la
//     transaction → l'annonce ; Leboncoin, Vestiaire : l'identifiant que la vente porte ; eBay : le n° d'annonce →
//     `StartTime` lu) — src/lignesReleve.js, src/delaisSites.js, src/ebay/chiffres.js. Jamais une date devinée ;
//   · la médiane est celle de `delaisPar` (src/statsVentes.js) — une seule règle des délais dans VRM ;
//   · SEUIL HONNÊTE : moins de SEUIL_VITESSE (3) ventes DATÉES sur un site ⇒ « — » pour ce site (une médiane d'une ou
//     deux ventes ne dit rien) ; l'échantillon est toujours dit (« sur 7 ventes ») ;
//   · « pas su » ≠ 0 : un site dont les ventes ou les dates ne sont pas lues est `su: false` (l'écran dit « — · pas lu »),
//     jamais « 0 vente » ; `undefined` = lecture en cours, `null` = rien de lu du tout ;
//   · AUCUN PRIX ici (prix conseillé refusé par Julien, CLAUDE.md §3) : seulement des jours et des nombres de ventes.
// Module PUR : exécuté par scripts/audit-vitesse-sites.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { delaisPar } from './statsVentes.js';

export const SITES_VITESSE = Object.freeze(['Vinted', 'Leboncoin', 'eBay', 'Vestiaire']);
export const SEUIL_VITESSE = 3;
export const MAX_MODELES = 8;

// La clé de regroupement : le modèle lu dans le titre, en minuscules, espaces resserrés. '' = pas de modèle (rien à dire).
export const cleModele = (m) => String(m == null ? '' : m).toLowerCase().normalize('NFKC').replace(/\s+/g, ' ').trim();

// Les lignes de ventes de TOUS les sites, et ce qui est su de chacun.
//   releve : les lignes du relevé de Ventes (`lignesDuReleve`) — Vinted, Leboncoin, Vestiaire (et eBay, ÉCARTÉ ici : sa date
//            de mise en ligne vient des annonces eBay lues, pas du relevé) · null (pas lu) · undefined (en cours) ;
//   ebay   : les lignes de `lignesEbayVendues` · null · undefined ;
//   datesSu: { Vinted, Leboncoin, Vestiaire } — les dates de mise en ligne de ce site ont-elles été LUES ? (false ⇒ pas su).
// Rend undefined (en cours) · null (rien de lu) · { lignes, su: { site: bool } }.
export function lignesVitesse({ releve, ebay, datesSu = {} } = {}) {
  if (releve === undefined || ebay === undefined) return undefined;
  if (!Array.isArray(releve) && !Array.isArray(ebay)) return null;
  const su = {
    Vinted: Array.isArray(releve) && datesSu.Vinted !== false,
    Leboncoin: Array.isArray(releve) && datesSu.Leboncoin !== false,
    Vestiaire: Array.isArray(releve) && datesSu.Vestiaire !== false,
    eBay: Array.isArray(ebay),
  };
  const lignes = [];
  if (Array.isArray(releve)) for (const l of releve) if (l && l.plateforme !== 'eBay' && SITES_VITESSE.includes(l.plateforme)) lignes.push(l);
  if (Array.isArray(ebay)) for (const l of ebay) if (l) lignes.push({ ...l, plateforme: 'eBay' });
  return { lignes, su };
}

// Un site, pour les lignes d'UN modèle (déjà filtrées).
function bilanSite(site, su, lignes, min) {
  if (!su) return { site, su: false, n: null, nDelai: null, mediane: null, assez: false };
  const D = delaisPar(lignes.filter((l) => l.plateforme === site), () => '');
  const nDelai = D.nDelai || 0;
  const assez = nDelai >= min;
  return { site, su: true, n: D.n, nDelai, mediane: assez ? D.mediane : null, assez };
}

// LE MODÈLE D'UN ARTICLE. src : la sortie de `lignesVitesse` ; modele : la clé de l'article (`extractModel` de SON titre).
// Rend undefined · null · { etat: 'inconnu' } (pas de modèle) ·
//   { etat: 'ok' | 'peu' | 'aucune', modele, sites: [{ site, su, n, nDelai, mediane, assez }], n, nDelai, passu: [sites] }
//   'ok' : au moins un site au seuil ; 'peu' : des ventes, aucun site au seuil ; 'aucune' : aucune vente de ce modèle lue.
export function vitesseDuModele(src, modele, { min = SEUIL_VITESSE } = {}) {
  if (src === undefined) return undefined;
  if (!src) return null;
  const k = cleModele(modele);
  if (!k) return { etat: 'inconnu' };
  const L = src.lignes.filter((l) => cleModele(l.modele) === k);
  const sites = SITES_VITESSE.map((s) => bilanSite(s, src.su[s], L, min));
  const n = sites.reduce((a, s) => a + (s.n || 0), 0);
  const nDelai = sites.reduce((a, s) => a + (s.nDelai || 0), 0);
  const passu = sites.filter((s) => !s.su).map((s) => s.site);
  const etat = sites.some((s) => s.assez) ? 'ok' : n ? 'peu' : 'aucune';
  return { etat, modele: String(modele).trim(), sites, n, nDelai, passu };
}

// LA VUE D'ARGENT : les modèles dont au moins un site atteint le seuil, les plus vendus (en ventes datées) d'abord.
// Rend undefined · null · { modeles: [vitesseDuModele…], sitesVus: [sites qui ont au moins une vente, ou pas sus], passu }.
export function vitessesParModele(src, { min = SEUIL_VITESSE, max = MAX_MODELES } = {}) {
  if (src === undefined) return undefined;
  if (!src) return null;
  const noms = new Map();
  for (const l of src.lignes) { const k = cleModele(l.modele); if (k && !noms.has(k)) noms.set(k, String(l.modele).trim()); }
  const tous = [...noms.values()].map((m) => vitesseDuModele(src, m, { min })).filter((r) => r && r.etat === 'ok');
  tous.sort((a, b) => b.nDelai - a.nDelai || b.n - a.n || (a.modele < b.modele ? -1 : a.modele > b.modele ? 1 : 0));
  const modeles = tous.slice(0, max);
  const passu = SITES_VITESSE.filter((s) => !src.su[s]);
  const sitesVus = SITES_VITESSE.filter((s) => !src.su[s] || modeles.some((m) => (m.sites.find((x) => x.site === s) || {}).n > 0));
  return { modeles, total: tous.length, sitesVus, passu, min };
}

// Les jours d'une médiane, arrondis au jour (« 0,4 j » ⇒ « < 1 j ») ; null ⇒ null.
export const joursArrondis = (j) => (j == null || !Number.isFinite(Number(j)) ? null : Number(j) < 1 ? 0 : Math.round(Number(j)));
