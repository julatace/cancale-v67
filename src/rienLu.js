// ── src/rienLu.js — « RIEN N'EST ENCORE LU » (24 déc., nouvel-utilisateur) ─────────────────────────────────────────────────
// Le parcours d'un NOUVEL utilisateur (audit du 24 déc.) : des comptes Vinted connus (leur profil vu une fois), mais ni dressing,
// ni ventes, ni achats jamais rangés, et aucun compte sur un autre site. Les écrans disaient « 0 annonce », « Mis à jour à
// l'instant », « VRM n'a pas pu lire » (un ÉCHEC), « Imprimer les bordereaux » avec 0 bordereau, « Ouvre Ventes une fois ».
// Rien de tout ça n'est vrai : RIEN N'A ENCORE ÉTÉ LU (§5 : « rien lu » ne vaut pas « rien », ni « raté »).
// Trois états, comme partout :
//   true       rien de lu, PROUVÉ : les captures lues, aucune ligne d'annonces / ventes / achats Vinted, et AUCUN compte d'un
//              autre site n'a de LECTURE rangée (un compte relié sans aucune lecture ne compte pas — §5 « pas su » ≠ « rien ») ;
//   false      au moins une lecture rangée (Vinted, ou un autre site dont la première lecture est datée) ;
//   undefined  pas su (lecture en cours, ratée) — jamais « rien lu » par défaut.
// ⚠️ (24 déc., nouveau-client — D1/D2 du parcours) AVANT, un compte relié sur un AUTRE site comptait comme une lecture : un
// vendeur eBay dont les commandes n'étaient JAMAIS lues voyait « 0,00 € · 0 vente · CA 0,00 € » (des 0 pris pour du réel), et un
// compte neuf Vinted + eBay (24,99 €) ratait son écran d'accueil « compte neuf ». Un compte relié n'est pas une lecture : on ne
// compte un autre site que si SA première lecture est datée (`c.lu`, src/comptesLies.js).
// Le geste dépend du SITE (`gesteRienLuDe`) : eBay seul ⇒ « Ouvrir eBay » (le serveur lit ses ventes), jamais « Brancher
// l'extension » (faux pour eBay) ; sinon, l'extension présente dans CE navigateur ⇒ « Ouvrir Vinted » (elle lit l'onglet),
// sinon « Brancher l'extension » (Premiers pas dit l'étape exacte : installer, brancher, ouvrir l'onglet).
import React from 'react';
import { lireCapturesDetail, useComptesAutresSites } from './App.jsx';
import { useFaitsAgir } from './agir/porte.js';
import { etatNavigateur } from './extension/peutFaire.js';
import { useSitesRelies } from './accueilSites.js';   // (24 déc., nouveau-client) les sites où un compte est relié, pour LE geste

const nonVide = (o) => !!(o && typeof o === 'object' && Object.keys(o).some((k) => Number(o[k]) > 0));
// Un compte d'un autre site avec une PREMIÈRE lecture datée (`lu`) : une lecture rangée. Un compte relié sans lecture ne l'est pas.
const siteLu = (l) => Array.isArray(l) && l.some((c) => c && c.lu != null);

// captures : { annonces, ventes, achats } (lireCapturesDetail) | undefined | null ; autres : { leboncoin, vestiaire, ebay }.
export function rienLuDe(captures, autres) {
  if (!captures || typeof captures !== 'object') return undefined;
  if (nonVide(captures.annonces) || nonVide(captures.ventes) || nonVide(captures.achats)) return false;
  const L = autres && typeof autres === 'object' ? [autres.leboncoin, autres.vestiaire, autres.ebay] : [];
  if (L.some(siteLu)) return false;
  if (L.length !== 3 || L.some((l) => !Array.isArray(l))) return undefined;
  return true;
}

// 'ebay' : eBay relié, aucun compte Vinted (son geste est eBay) ; 'ouvrir' : l'extension répond dans ce navigateur ; 'brancher' :
// tout le reste (absente, ailleurs, téléphone, pas su). `sites` : les sites reliés (src/accueilSites.js) — undefined/null = pas su.
export function gesteRienLuDe(F, sites = undefined) {
  const rel = Array.isArray(sites) ? sites : null;
  if (rel && rel.includes('ebay') && !rel.includes('vinted')) return 'ebay';
  if (!F || typeof F !== 'object') return 'brancher';
  let code = '';
  try { code = etatNavigateur({ ...F, telephone: !!F.telephone }).code; } catch (_) { code = ''; }
  return code === 'ok' || code === 'maj' ? 'ouvrir' : 'brancher';
}

// Les mots et l'icône d'un geste (la même règle pour chaque écran : Aujourd'hui, Argent) : un seul endroit (§11).
export function texteGesteRienLu(cle) {
  if (cle === 'ebay') return { bouton: 'v4.vide.rienLu.ebay', icone: 'shop', ligne: 'v4.vide.rienLu.ligneEbay' };
  if (cle === 'ouvrir') return { bouton: 'v4.vide.rienLu.ouvrir', icone: 'shop', ligne: 'v4.vide.rienLu.ligne' };
  return { bouton: 'v4.vide.rienLu.brancher', icone: 'link', ligne: 'v4.vide.rienLu.ligne' };
}
// (24 déc.) Un LIEN ouvert dans un onglet neuf pour eBay (window.open), comme Vinted : la CSP n'a pas à le permettre.
export const LIEN_EBAY_RIEN_LU = 'https://www.ebay.fr/';

// (24 déc.) Un LIEN ouvert dans un onglet neuf (window.open), pas une ressource chargée par la page : la CSP n'a pas à le permettre.
export const LIEN_VINTED_RIEN_LU = 'https://www.vinted.fr/';

let _memo;   // la dernière réponse sûre (true/false) : un écran rouvert ne repasse pas par « pas su »
export function useRienLu(actif = true) {
  const [cap, setCap] = React.useState(undefined);
  const [autres] = useComptesAutresSites(actif);
  React.useEffect(() => {
    if (!actif) return undefined;
    let mort = false;
    const lire = () => lireCapturesDetail().then((d) => { if (!mort) setCap(d || null); }, () => { if (!mort) setCap(null); });
    lire();
    // Une capture rangée par l'extension pendant que l'écran est ouvert : relue (l'état disparaît dès la 1re lecture).
    const f = (e) => { const d = e && e.detail; if (!d || d.type === 'maj') setTimeout(lire, 400); };
    window.addEventListener('vrm:ext', f);
    return () => { mort = true; window.removeEventListener('vrm:ext', f); };
  }, [actif]);
  const v = rienLuDe(cap, autres);
  if (v === true || v === false) _memo = v;
  return v === undefined ? _memo : v;
}

// Le geste, prêt à poser : { cle, faire }. `aller(tab)` : la navigation de l'écran (sinon l'événement de la coque).
export function useGesteRienLu(aller = null) {
  const F = useFaitsAgir();
  const sites = useSitesRelies();   // (24 déc., nouveau-client) eBay seul ⇒ geste eBay, pas « Brancher l'extension »
  const cle = gesteRienLuDe(F, sites);
  const faire = cle === 'ouvrir'
    ? () => { try { window.open(LIEN_VINTED_RIEN_LU, '_blank', 'noopener'); } catch (_) { /* rien */ } }
    : cle === 'ebay'
    ? () => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=plat_ebay' })); } catch (_) { /* rien */ } }
    : () => { if (typeof aller === 'function') { aller('premierspas'); return; } try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=premierspas' })); } catch (_) { /* rien */ } };
  return { cle, faire };
}

// (2 janv. 2027, v25) UNE SEULE EXPLICATION PAR ÉCRAN : tant que « pas encore lues » est à l'écran (VideRienLu), la ligne d'état de lecture
// (src/EtatLecture.jsx, « Ventes en cours de lecture · Pourquoi ? ») se tait : elle redisait la même chose, et pas avec les mêmes mots.
const _dits = new Set(), _ecoute = new Set();
export function useDireRienLu(ecran, oui) {
  React.useEffect(() => {
    if (!oui) return undefined;
    _dits.add(ecran); _ecoute.forEach((f) => f());
    return () => { _dits.delete(ecran); _ecoute.forEach((f) => f()); };
  }, [ecran, oui]);
}
export function useRienLuDit(ecran) {
  const [v, setV] = React.useState(() => _dits.has(ecran));
  React.useEffect(() => { const f = () => setV(_dits.has(ecran)); f(); _ecoute.add(f); return () => { _ecoute.delete(f); }; }, [ecran]);
  return v;
}
// (2 janv. 2027, v25) « Une semaine avec VRM » attend qu'une VENTE ou une ANNONCE soit réellement lue, sur n'importe quel site. Les mêmes trois états.
export function venteOuAnnonceLueDe(captures, autres) {
  const L = autres && typeof autres === 'object' ? [autres.leboncoin, autres.vestiaire, autres.ebay] : [];
  if (L.some(siteLu) || (captures && typeof captures === 'object' && (nonVide(captures.annonces) || nonVide(captures.ventes)))) return true;
  return captures && typeof captures === 'object' && L.length === 3 && L.every((l) => Array.isArray(l)) ? false : undefined;
}
export function useVenteOuAnnonceLue(actif = true) {
  const [cap, setCap] = React.useState(undefined);
  const [autres] = useComptesAutresSites(actif);
  React.useEffect(() => { if (!actif) return undefined; let mort = false; lireCapturesDetail().then((d) => { if (!mort) setCap(d || null); }, () => { if (!mort) setCap(null); }); return () => { mort = true; }; }, [actif]);
  return venteOuAnnonceLueDe(cap, autres);
}
