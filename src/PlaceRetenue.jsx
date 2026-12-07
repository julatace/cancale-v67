// ════════════════════════════════════════════════════════════════════════════
//  LA PLACE RETENUE (1er déc., chargement sans écran vide — Julien : « zéro saut de mise en page quand les données
//  arrivent ; chaque chiffre à sa place réservée »).
//
//  Un bloc dont la HAUTEUR dépend de ses données (la carte « À venir » d'Argent et d'Aujourd'hui…) arrivait APRÈS l'écran et
//  poussait tout ce qui est dessous (banc chargement-sans-vide : CLS 0,06 à 0,18). On ne peut pas deviner sa hauteur… mais
//  on connaît celle qu'il avait la DERNIÈRE fois sur CET appareil, à CETTE largeur : elle tient sa place, en squelette
//  (une brique `n-os`, aucun chiffre), tant que ses données sont en lecture. Rien de mémorisé (1re fois) ⇒ le bloc se
//  rend comme avant (son propre squelette s'il en a un). La hauteur rangée est celle du contenu rendu, données LÀ.
//  Clé `vrm_place:<nom>:<largeur>` (préfixe `vrm_` : effacée avec les données locales à la déconnexion). Aucune donnée
//  du vendeur n'y est rangée : un nombre de pixels.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';

const largeur = () => { try { return Math.round((window.innerWidth || 0) / 10) * 10; } catch (_) { return 0; } };
export const clePlace = (nom, l = largeur()) => `vrm_place:${nom}:${l}`;
export function lirePlace(nom) { try { const v = Number(localStorage.getItem(clePlace(nom))); return Number.isFinite(v) && v >= 0 && v <= 3000 ? v : null; } catch (_) { return null; } }

export function PlaceRetenue({ nom, enLecture, children, className = '' }) {
  const [memo] = React.useState(() => lirePlace(nom));
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (enLecture) return undefined;
    const el = ref.current; if (!el) return undefined;
    let t = 0;
    const ranger = () => { clearTimeout(t); t = setTimeout(() => { try { localStorage.setItem(clePlace(nom), String(Math.round(el.getBoundingClientRect().height))); } catch (_) {} }, 800); };
    ranger();
    let ro = null;
    try { ro = new ResizeObserver(ranger); ro.observe(el); } catch (_) {}
    return () => { clearTimeout(t); try { if (ro) ro.disconnect(); } catch (_) {} };
  }, [enLecture, nom]);
  if (enLecture && memo != null) {
    return memo > 0
      ? <div className={'vrm-place-retenue' + (className ? ' ' + className : '')} data-place-retenue={nom} aria-hidden="true" style={{ height: memo }}><span className="n-os" style={{ display: 'block', height: '100%', borderRadius: 16 }}/></div>
      : null;
  }
  return <div ref={ref} className={className || undefined} data-place-nom={nom}>{children}</div>;
}
export default PlaceRetenue;
