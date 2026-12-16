// ── src/reprise/useReprise.js — les crochets React du registre des feuilles (14 déc., reprise-apres-rechargement) ──────
// La règle et la mémoire : ./feuilles.js. Trois crochets, posés par l'écran qui PORTE la feuille (jamais dans la feuille) :
//   useFeuilleReprise(nom, identite)      note la feuille ouverte (identite = objet) / l'oublie quand elle se ferme (null)
//                                         ou quand l'écran qui la porte disparaît (changement d'onglet) ;
//   useReprendreFeuille(nom, pret, ouvrir) au chargement, une fois, quand l'écran a lu ses données (`pret`) ET que le
//                                         nuage est prêt (§5, `onCloudReady`) : `ouvrir(p)` rouvre la feuille et rend
//                                         true (ouverte), false (la cible n'existe plus) ou null (pas su : réessayé au
//                                         prochain `pret`) ;
//   useEtapeReprise(nom, identite, initiale, valides)  l'étape d'une feuille à étapes, notée à chaque changement et
//                                         reprise à la réouverture (jamais en arrière d'une étape prouvée).
import React from 'react';
import { tr } from '../i18n/index.js';
import { montrerIle, dureeIle } from '../natif/ile.js';
import { noterFeuille, oublierFeuille, prendreFeuille, prendreEtape, noterEtapeFeuille, etapeAReprendre, repriseDeps, identiteFeuille } from './feuilles.js';

// La clé est un JSON.stringify de ce module : la relire ne lève pas, mais un JSON.parse se garde toujours (audit-stockage-sur).
const relireCle = (c) => { try { return JSON.parse(c); } catch (_) { return null; } };

export function useFeuilleReprise(nom, identite) {
  const cle = identite ? JSON.stringify(identiteFeuille(nom, identite) || null) : '';
  const ouverte = React.useRef(false);
  React.useEffect(() => {
    if (cle && cle !== 'null') { ouverte.current = true; noterFeuille(nom, relireCle(cle)); }
    else if (ouverte.current) { ouverte.current = false; oublierFeuille(nom); }
  }, [nom, cle]);
  // L'écran qui porte la feuille disparaît (autre onglet) : la feuille n'est plus ouverte. (Un rechargement, lui, ne
  // démonte rien : la note reste.)
  React.useEffect(() => () => { if (ouverte.current) { ouverte.current = false; oublierFeuille(nom); } }, [nom]);
}

// La phrase courte quand la feuille ne peut pas revenir (sa cible n'existe plus).
export function direFeuillePartie() {
  const t1 = tr('reprise.feuille.partie');
  montrerIle({ cle: 'reprise:feuille', t1, t0: tr('reprise.t0'), icone: 'info', sorte: 'info', duree: dureeIle(t1), attrs: { 'data-reprise-feuille': 'partie' } });
}

export function useReprendreFeuille(nom, pret, ouvrir, accepte) {
  const ouvrirRef = React.useRef(ouvrir); ouvrirRef.current = ouvrir;
  const accepteRef = React.useRef(accepte); accepteRef.current = accepte;
  const [nuage, setNuage] = React.useState(false);
  React.useEffect(() => { let vivant = true; const off = repriseDeps().pret(() => { if (vivant) setNuage(true); }); return () => { vivant = false; if (typeof off === 'function') off(); }; }, []);
  const attente = React.useRef(null);
  React.useEffect(() => {
    if (!pret || !nuage) return;
    const x = attente.current || prendreFeuille(nom, accepteRef.current ? (p) => accepteRef.current(p) : undefined);
    if (!x) return;
    let r = null; try { r = ouvrirRef.current(x.p, x); } catch (_) { r = null; }
    if (r === true) { attente.current = null; return; }
    if (r === false) { attente.current = null; oublierFeuille(nom); direFeuillePartie(); return; }
    attente.current = x;   // pas su : on garde, le prochain `pret` réessaie
  }, [nom, pret, nuage]);
}

// (15 déc., reprise-partout) Le cas le plus courant en UNE ligne : une feuille portée par un état de l'écran.
//   useFeuilleEtat(nom, identite, ouvrir, { pret, accepte })
// note `identite` (null = fermée) et, au chargement, rouvre par `ouvrir(p)` (true / false / null comme ci-dessus).
export function useFeuilleEtat(nom, identite, ouvrir, o = {}) {
  useFeuilleReprise(nom, identite);
  useReprendreFeuille(nom, o.pret === undefined ? true : !!o.pret, ouvrir, o.accepte);
}

export function useEtapeReprise(nom, identite, initiale, valides, plancher) {
  const [e, setE] = React.useState(() => {
    const i = typeof initiale === 'function' ? initiale() : initiale;
    const pl = typeof plancher === 'function' ? plancher() : plancher;
    return etapeAReprendre(prendreEtape(nom, identite), i, valides, pl);
  });
  const cle = JSON.stringify(identiteFeuille(nom, identite) || null);
  React.useEffect(() => { if (cle !== 'null') noterEtapeFeuille(nom, relireCle(cle), e); }, [nom, cle, e]);
  return [e, setE];
}
