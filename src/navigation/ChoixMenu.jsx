// ── src/navigation/ChoixMenu.jsx — UNE TUILE DU MENU, DEUX CHEMINS (31 déc. 2026) ────────────────────────────────────
// Julien (31 déc.) : « mieux trier, mieux ranger » ; « Favoris ouvre Vinted alors qu'on a Vinted et eBay ». Une tuile qui mène à deux
// endroits ouvre cette feuille : deux rangées, un toucher. Les gestes sont ceux d'avant, reçus de la coque (rien n'est refait ici).
import React from 'react';
import { Feuille, Groupe, Rangee, LogoSite } from '../natif/index.js';
import { tr, nombre } from '../i18n/index.js';

let demande = null;
const ecoutes = new Set();
export function ouvrirChoixMenu(sorte, lignes) { demande = { sorte, lignes: (lignes || []).filter(Boolean) }; ecoutes.forEach((f) => f(demande)); }

export function HoteChoixMenu() {
  const [d, setD] = React.useState(null);
  React.useEffect(() => { ecoutes.add(setD); return () => { ecoutes.delete(setD); }; }, []);
  if (!d) return null;
  const fermer = () => setD(null);
  const valeur = (v) => (v === undefined ? undefined : v === null ? '—' : (v.partiel ? tr('menu.fav.auMoins', { n: nombre(v.n) }) : nombre(v.n)));
  return (
    <Feuille ouverte onFermer={fermer} titre={tr('menu.choix.' + d.sorte)} detente="auto" attrs={{ 'data-choix-menu': d.sorte }}>
      <Groupe>
        {d.lignes.map((l) => <Rangee key={l.cle} icone={l.site ? <LogoSite site={l.site} taille={l.site === 'ebay' ? 20 : 28}/> : l.icone} titre={l.titre} sousTitre={l.sous} valeur={valeur(l.valeur)} fin="chevron"
          onClick={() => { fermer(); l.faire(); }} attrs={{ 'data-choix': l.cle, ...(l.attrs || {}) }}/>)}
      </Groupe>
    </Feuille>
  );
}
