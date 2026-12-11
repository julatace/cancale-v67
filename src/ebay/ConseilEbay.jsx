// ── src/ebay/ConseilEbay.jsx — L'ENVELOPPE DES CONSEILS eBAY (11 déc. ; réduite le 11 déc. au soir, coordination robot) ──
// UNE SEULE voie pour le robot : le moteur (src/conseils/, ligne posée par la coque sous le titre, src/robot/ici.jsx).
// Cette enveloppe ne DESSINE AUCUNE ligne (jamais deux robots ni deux lignes de conseil sur un écran). Elle fait deux choses :
//   1. elle PUBLIE ce que l'écran a jugé (src/ebay/conseils.js `aPublier`) sous SA source (`ebay.conseils` pour l'espace,
//      `ebay.conseils.compte` pour « eBay relié ») : le moteur le relit (`donneesEbay`, `REGLES_EBAY`) sur Ma journée ET sur
//      l'espace eBay (`plat_ebay`) ;
//   2. (l'espace seulement, `portes`) elle tient les PORTES des gestes qui n'ont pas de partie de l'espace à toucher
//      (reconnecter, régler, publier, corriger, niveau — `PORTES_EBAY`) : le geste du moteur (`clic: [data-econ-ouvrir="<id>"]`,
//      `versMoteur`) touche la porte de CE conseil, qui appelle le geste de l'espace. Portes `hidden`, hors de la tabulation :
//      la rangée du robot porte déjà le nom du geste (rien de visible en double).
import React from 'react';
import { aPublier, SOURCE_EBAY, PORTES_EBAY } from './conseils.js';
import { publierChiffre } from '../accompagnement.js';

export default function ConseilEbay({ donnees, onGeste = null, publier = false, source = SOURCE_EBAY, portes = false }) {
  const pub = publier ? aPublier(donnees) : null;
  const cle = pub ? JSON.stringify(pub.conseils) : '';
  // Republié seulement quand les conseils changent (Ma journée et la ligne de l'espace relisent ce que l'écran a jugé).
  React.useEffect(() => { if (pub) publierChiffre(source, pub); }, [cle, source]);   // eslint-disable-line react-hooks/exhaustive-deps
  if (!portes || !onGeste) return null;
  return (
    <div hidden data-econ-portes="">
      {Object.entries(PORTES_EBAY).map(([id, ecran]) => <button key={id} type="button" tabIndex={-1} data-econ-ouvrir={id} data-econ-geste={ecran} onClick={() => onGeste({ ecran }, { id })}/>)}
    </div>
  );
}
