// (22 déc., Julien : « Leboncoin et Vestiaire Collective s'affichent “Bientôt”, pour donner envie : vrai logo, mention
// “Bientôt”, pas de geste ; eBay reste fermé tant qu'il n'est pas validé ») L'écran d'une plateforme FERMÉE à ce compte
// (src/plateformesOuvertesApp.js ← api/_lib/plateformes-ouvertes.js) : sa marque, « Bientôt », une phrase. AUCUN geste du site ;
// (24 déc., 78) pour Leboncoin et Vestiaire, « Préviens-moi quand … ouvre » (src/attente/Previens.jsx).
// La coque le montre à la place de l'écran du site (un lien, une notification, un ancien onglet) : rien du site n'est monté.
import React from 'react';
import { MarqueSite, nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { sitesProposes } from '../sitesProposes.js';
import { PreviensMoi } from '../attente/Previens.jsx';
import { plateformeCachee } from '../plateformesVisibles.js';   // (30 déc., lancement) une plateforme cachée : rien (la coque ramène à Ma journée)   // (24 déc., arrivee-client — 78) « Préviens-moi quand … ouvre »

const ouverts = () => { const l = sitesProposes().map((s) => nomMarqueSite(s) || s); try { return new Intl.ListFormat(localeCourante(), { type: 'conjunction' }).format(l); } catch (_) { return l.join(', '); } };   // (27 déc.) eBay est ouvert : la phrase le dit

export default function PlateformeBientot({ site }) {
  if (plateformeCachee(site)) return null;
  const nom = nomMarqueSite(site) || site;
  return (
    <section className="n-plateforme-bientot" data-plateforme-bientot={site} aria-labelledby="n-pf-bientot-titre">
      <span className="n-plateforme-bientot-marque" aria-hidden="true"><MarqueSite site={site} taille={32} forme="tuile" ton="encre"/></span>
      <span className="n-plateforme-bientot-mot">{tr('pf.bientot')}</span>
      <h2 id="n-pf-bientot-titre">{tr('pf.bientot.titre', { site: nom })}</h2>
      <p>{tr('pf.bientot.phrase', { site: nom, ouverts: ouverts() })}</p>
      {/* (24 déc., Julien — 78) Leboncoin et Vestiaire : un toucher, un e-mail le jour J (remplace « aucun bouton » pour eux seuls). */}
      <PreviensMoi site={site} nom={nom}/>
    </section>
  );
}
