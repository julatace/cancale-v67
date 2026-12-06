// ── src/achats/VueAchats.jsx — « Photos · Liste » : le choix d'affichage d'Achats, TOUJOURS en haut (6 déc.) ──────────────
// Julien (téléphone) : « je ne peux pas mettre en liste une fois que j'ai mis l'autre option ». Avant, le passage d'un affichage
// à l'autre était un lien posé à des endroits différents : « Tableau détaillé » TOUT EN BAS de la grille (après chaque « Voir
// plus »), et « Revenir aux photos » au-dessus du tableau, en texte nu — et l'écran gardait sa position de défilement, si bien
// qu'on arrivait au bas du tableau, le lien hors de vue. Désormais UN contrôle segmenté, le même aux deux affichages, juste sous
// la rangée Plateformes · Comptes ; changer d'affichage ramène en haut de l'écran.
import React from 'react';
import { Segmente } from '../natif/Segmente.jsx';
import { tr } from '../i18n/index.js';
import { poserVueAchats, useVueAchatsVitrine } from './vitrineRetraits.js';

export default function VueAchats() {
  const vitrine = useVueAchatsVitrine();
  const ref = React.useRef(null);
  const choisir = (v) => {
    poserVueAchats(v === 'liste' ? 'tableau' : '');
    // En haut de l'écran : le défilement de la vue d'avant n'a plus de sens (la page, et le conteneur qui défile).
    requestAnimationFrame(() => {
      try {
        window.scrollTo(0, 0);
        let e = ref.current && ref.current.parentElement;
        while (e) { if (e.scrollTop > 0) e.scrollTop = 0; e = e.parentElement; }
      } catch (_) { /* rien : seul le défilement manque */ }
    });
  };
  return (
    <div ref={ref} className="vrm-achats-vue" data-av-vue={vitrine ? 'photos' : 'liste'}>
      <Segmente libelle={tr('av.vue.libelle')} valeur={vitrine ? 'photos' : 'liste'} onChange={choisir}
        options={[{ cle: 'photos', libelle: tr('av.vue.photos'), attrs: { 'data-av-vue-choix': 'photos' } }, { cle: 'liste', libelle: tr('av.vue.liste'), attrs: { 'data-av-vue-choix': 'liste' } }]}/>
    </div>
  );
}
