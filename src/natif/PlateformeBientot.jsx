// (22 déc., Julien : « Leboncoin et Vestiaire Collective s'affichent “Bientôt”, pour donner envie : vrai logo, mention
// “Bientôt”, pas de geste ; eBay reste fermé tant qu'il n'est pas validé ») L'écran d'une plateforme FERMÉE à ce compte
// (src/plateformesOuvertesApp.js ← api/_lib/plateformes-ouvertes.js) : sa marque, « Bientôt », une phrase. AUCUN bouton.
// La coque le montre à la place de l'écran du site (un lien, une notification, un ancien onglet) : rien du site n'est monté.
import React from 'react';
import { MarqueSite, nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { tr } from '../i18n/index.js';

export default function PlateformeBientot({ site }) {
  const nom = nomMarqueSite(site) || site;
  return (
    <section className="n-plateforme-bientot" data-plateforme-bientot={site} aria-labelledby="n-pf-bientot-titre">
      <span className="n-plateforme-bientot-marque" aria-hidden="true"><MarqueSite site={site} taille={32} forme="tuile" ton="encre"/></span>
      <span className="n-plateforme-bientot-mot">{tr('pf.bientot')}</span>
      <h2 id="n-pf-bientot-titre">{tr('pf.bientot.titre', { site: nom })}</h2>
      <p>{tr('pf.bientot.phrase', { site: nom })}</p>
    </section>
  );
}
