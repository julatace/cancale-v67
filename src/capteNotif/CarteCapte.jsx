// ── UNE NOUVEAUTÉ CAPTÉE = UNE CARTE (3 déc., popups-beaux) ─────────────────────────────────────────────
// Julien : « les pop-up quand on reçoit des nouveaux messages ou des nouvelles ventes qui sont captés c'est
// vraiment dégueulasse, c'est atroce » ; puis, pour tous les écrans : « simple, minimaliste, beau ; les couleurs
// sont bien ». La même carte dans le toast (./CapteNotif.jsx) et dans la feuille « Depuis ta dernière visite »
// (./FeuilleArrivee.jsx), DEUX lignes, une surface douce sans bordure :
//   [miniature 40]  Nike Air Max 90 blanche 42                 il y a 1 min     (le titre)
//                   Vendu · 80 €  shop_sophie · Vinted                         (le détail : la donnée, puis le compte)
// La miniature est la photo de l'article rangée PAR IDENTITÉ (./details.js) ; sans photo, l'icône de la sorte, celle
// de l'app (`Glyphe` ⇒ `ICON_PATHS`, posée par App.jsx : les icônes appartiennent au lot icônes, rien n'est dessiné ici).
// Rien d'inventé : ce qui n'est pas su ne s'écrit pas.
import React from 'react';
import { Glyphe } from '../natif/icones.jsx';
import { contenuCarte, ilYaTexte, SITE_NOM } from './details.js';

// L'icône de chaque sorte (noms d'ICON_PATHS, les mêmes que la feuille avant) : la miniature quand aucune photo n'est connue.
export const ICONE_SORTE = Object.freeze({ refus: 'alert', ventes: 'cash', codes: 'pin', bordereaux: 'box', achats: 'bag', offres: 'tag', messages: 'chat', versements: 'wallet', numerotes: 'tag', annonces: 'tag' });

// Une photo qui ne charge pas ⇒ l'icône reste (elle est dessinée dessous).
function Photo({ src }) {
  const [rate, setRate] = React.useState(false);
  if (!src || rate) return null;
  return <img className="vrm-cc-photo vrm-arr-photo" src={src} alt="" width="40" height="40" referrerPolicy="no-referrer" decoding="async" draggable="false" onError={() => setRate(true)} data-capte-photo-img=""/>;
}

// La miniature : photo (identité) sur l'icône de la sorte ; `pile` = un nombre posé dans le coin (« 3 » messages).
export function Vignette({ s, photo = '', pile = 0 }) {
  return (
    <span className="vrm-cc-vignette vrm-arr-vignette" data-sorte={s}>
      <span className="vrm-cc-icone" aria-hidden="true"><Glyphe nom={ICONE_SORTE[s] || 'bell2'} taille={20}/></span>
      <Photo src={photo}/>
      {pile > 1 ? <span className="vrm-cc-pile vrm-arr-pile" aria-hidden="true">{pile}</span> : null}
    </span>
  );
}

// Le contenu d'une carte (sans le bouton qui l'enveloppe : le toast et la feuille posent le leur).
//   s : la sorte · d : le détail propre (ou null) · origine : « shop_sophie · Vinted » · t : l'heure
//   titre / fort : forcés (une carte de nombres : « 2 nouvelles ventes · 1 bordereau ») · nature : le libellé de la sorte
export function ContenuCarte({ s, d = null, origine = '', t = 0, maintenant = Date.now(), tr, titre: titreForce = '', fort: fortForce, nature = '', pile = 0 }) {
  const c = contenuCarte(s, d, tr, nature || undefined);
  const titre = titreForce || c.titre;
  const fort = fortForce !== undefined ? fortForce : c.fort;
  return (
    <>
      <Vignette s={s} photo={d && d.photo} pile={pile}/>
      <span className="vrm-cc-corps vrm-arr-corps">
        <span className="vrm-cc-l1">
          <span className="vrm-cc-titre vrm-arr-titre">{titre}</span>
          {t ? <span className="vrm-cc-heure">{ilYaTexte(t, maintenant, tr)}</span> : null}
        </span>
        <span className="vrm-cc-l2">
          {fort ? (
            <span className="vrm-cc-fort vrm-arr-extrait" data-capte-second="" data-capte-offre={fort.montant && s === 'offres' ? '1' : undefined} data-cite={fort.cite ? '1' : undefined}>
              {fort.cite ? fort.cite : <>
                {fort.lib}{fort.lib && fort.montant ? ' · ' : ''}
                {fort.montant ? <b className="vrm-cc-montant" data-ton={fort.vert ? 'vert' : undefined} data-capte-montant="">{fort.montant}</b> : null}
                {fort.auLieu ? <span className="vrm-cc-aulieu"> {fort.auLieu}</span> : null}
              </>}
            </span>
          ) : null}
          {origine ? <span className="vrm-cc-origine vrm-arr-meta">{origine}</span> : null}
        </span>
      </span>
    </>
  );
}

export const origineDe = (p, nom) => [nom || '', SITE_NOM[p] || ''].filter(Boolean).join(' · ');
