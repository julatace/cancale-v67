// ── src/natif/PlaceGardee.jsx — LA PLACE D'UN BLOC QUI ARRIVE TARD (25 nov., chargement propre) ─────────────────────
// Julien : « quand les données s'affichent c'est moche, long et déstructuré ». Un bloc qui n'existe que s'il y a quelque
// chose à dire (les alertes de tête d'Aujourd'hui, l'argent à venir…) arrivait APRÈS l'écran et poussait tout ce qui
// était dessous (banc chargement-structure : jusqu'à 88 px, CLS 0,07).
//
// La règle : tant que ses données ne sont pas lues (`pret` faux), le bloc tient la HAUTEUR qu'il avait la dernière fois
// sur CET appareil (mesurée quand tout était lu, rangée sous `vrm_place_{cle}` — préfixe `vrm_` : effacée avec les données
// locales à la déconnexion) par un squelette (`.n-os`, reflet doux, coupé sous prefers-reduced-motion). Rien la dernière
// fois ⇒ rien de réservé. Jamais un contenu inventé : seulement la place, muette (`aria-hidden`).
// Props :
//   cle       la clé de la place, AVEC le compte VRM (« journee-alertes:{uid} ») ;
//   pret      vrai quand les données dont dépend le bloc sont lues (sa présence ou son absence est sûre) ;
//   children  le bloc (rien ⇒ aucun bloc à montrer) ;
//   rayon     l'arrondi du squelette (px, 16 par défaut : celui des cartes) ;
//   defaut    la hauteur tenue sur un appareil qui n'a encore rien mesuré (0 par défaut : rien) — pour un bloc presque
//             toujours là (« À venir » d'Argent : une rangée de cartes).
import React from 'react';

export const STABLE_MS = 1200;
const CLE = (c) => 'vrm_place_' + String(c || '');
const lire = (c) => { try { const v = Number(localStorage.getItem(CLE(c))); return Number.isFinite(v) && v > 0 && v < 1600 ? Math.round(v) : 0; } catch (_) { return 0; } };

// (8 déc., cases fixes) Une place est-elle déjà mesurée sur cet appareil ? (un bloc qui a, sinon, sa propre forme d'attente)
export const placeConnue = (cle) => lire(cle) > 0;

export function PlaceGardee({ cle, pret = false, children = null, rayon = 16, defaut = 0 }) {
  const [h0] = React.useState(() => { try { if (localStorage.getItem(CLE(cle)) != null) return lire(cle); } catch (_) { /* rien */ } return defaut > 0 ? defaut : 0; });
  const ref = React.useRef(null);
  const ecrit = React.useRef(null), minuteur = React.useRef(0);
  const present = children != null && children !== false;
  React.useLayoutEffect(() => {
    if (!pret || !cle) return;
    let h = present && ref.current ? ref.current.offsetHeight : 0;
    // (27 déc.) une marge négative du bloc (« Pourquoi ? » d'Aujourd'hui) traverse ce cadre : la place tenue est celle qu'il prend vraiment.
    if (h && ref.current.firstElementChild) { const c = getComputedStyle(ref.current.firstElementChild); h += Math.min(0, parseFloat(c.marginTop) || 0) + Math.min(0, parseFloat(c.marginBottom) || 0); }
    h = Math.max(0, Math.round(h));
    if (ecrit.current === h) return;
    ecrit.current = h;
    // (1er janv.) Rangée une fois la hauteur POSÉE (`STABLE_MS` sans changer). Quitter la page coupe les lectures en route : un compte devient
    // « pas lu » le temps d'une image, sa ligne de 42 px était mesurée, et Aujourd'hui remontait de 42 px à l'ouverture suivante (iPhone, 5,5 s).
    clearTimeout(minuteur.current);
    minuteur.current = setTimeout(() => { try { localStorage.setItem(CLE(cle), String(h)); } catch (_) { /* navigation privée : rien gardé */ } }, STABLE_MS);
  });
  React.useEffect(() => () => clearTimeout(minuteur.current), []);
  if (present) return <div ref={ref} className="n-place-gardee" data-place-gardee={cle}>{children}</div>;
  if (!pret && h0) {
    return (
      <div className="n-place-gardee" data-place-attente={cle} aria-hidden="true">
        <span className="n-os" style={{ display: 'block', height: h0, borderRadius: rayon }}/>
      </div>
    );
  }
  return null;
}

export default PlaceGardee;
