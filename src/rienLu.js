// ── src/rienLu.js — « RIEN N'EST ENCORE LU » (24 déc., nouvel-utilisateur) ─────────────────────────────────────────────────
// Le parcours d'un NOUVEL utilisateur (audit du 24 déc.) : des comptes Vinted connus (leur profil vu une fois), mais ni dressing,
// ni ventes, ni achats jamais rangés, et aucun compte sur un autre site. Les écrans disaient « 0 annonce », « Mis à jour à
// l'instant », « VRM n'a pas pu lire » (un ÉCHEC), « Imprimer les bordereaux » avec 0 bordereau, « Ouvre Ventes une fois ».
// Rien de tout ça n'est vrai : RIEN N'A ENCORE ÉTÉ LU (§5 : « rien lu » ne vaut pas « rien », ni « raté »).
// Trois états, comme partout :
//   true       rien de lu, PROUVÉ : les captures lues, aucune ligne d'annonces / ventes / achats Vinted, et les trois autres
//              sites lus sans aucun compte ;
//   false      au moins une lecture rangée (ou un compte sur un autre site) ;
//   undefined  pas su (lecture en cours, ratée) — jamais « rien lu » par défaut.
// Le geste : l'extension présente dans CE navigateur ⇒ « Ouvrir Vinted » (elle lit l'onglet) ; sinon « Brancher l'extension »
// (Premiers pas dit l'étape exacte : installer, brancher, ouvrir l'onglet).
import React from 'react';
import { lireCapturesDetail, useComptesAutresSites } from './App.jsx';
import { useFaitsAgir } from './agir/porte.js';
import { etatNavigateur } from './extension/peutFaire.js';

const nonVide = (o) => !!(o && typeof o === 'object' && Object.keys(o).some((k) => Number(o[k]) > 0));

// captures : { annonces, ventes, achats } (lireCapturesDetail) | undefined | null ; autres : { leboncoin, vestiaire, ebay }.
export function rienLuDe(captures, autres) {
  if (!captures || typeof captures !== 'object') return undefined;
  if (nonVide(captures.annonces) || nonVide(captures.ventes) || nonVide(captures.achats)) return false;
  const L = autres && typeof autres === 'object' ? [autres.leboncoin, autres.vestiaire, autres.ebay] : [];
  if (L.some((l) => Array.isArray(l) && l.length)) return false;
  if (L.length !== 3 || L.some((l) => !Array.isArray(l))) return undefined;
  return true;
}

// 'ouvrir' : l'extension répond dans ce navigateur ; 'brancher' : tout le reste (absente, ailleurs, téléphone, pas su).
export function gesteRienLuDe(F) {
  if (!F || typeof F !== 'object') return 'brancher';
  let code = '';
  try { code = etatNavigateur({ ...F, telephone: !!F.telephone }).code; } catch (_) { code = ''; }
  return code === 'ok' || code === 'maj' ? 'ouvrir' : 'brancher';
}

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
  const cle = gesteRienLuDe(F);
  const faire = cle === 'ouvrir'
    ? () => { try { window.open(LIEN_VINTED_RIEN_LU, '_blank', 'noopener'); } catch (_) { /* rien */ } }
    : () => { if (typeof aller === 'function') { aller('premierspas'); return; } try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=premierspas' })); } catch (_) { /* rien */ } };
  return { cle, faire };
}
