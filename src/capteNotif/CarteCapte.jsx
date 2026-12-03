// ── UNE NOUVEAUTÉ CAPTÉE = UNE CARTE (3 déc., popups-beaux) ─────────────────────────────────────────────
// Julien : « les pop-up quand on reçoit des nouveaux messages ou des nouvelles ventes qui sont captés c'est
// vraiment dégueulasse, c'est atroce ». La même carte dans le toast (./CapteNotif.jsx) et dans la feuille
// « Depuis ta dernière visite » (./FeuilleArrivee.jsx), au niveau d'une notification d'iOS :
//   [miniature 48]  Vinted · shop_sophie                       à l'instant
//                   Nike Air Max 90 blanche 42                 (le titre de la paire)
//                   Vendu · 80 €                               (LA donnée, en gros ; le montant d'une vente en vert)
// La miniature est la photo de l'article rangée PAR IDENTITÉ (./details.js) ; sans photo, l'icône de la sorte
// dessinée ICI (traits de Lucide, licence ISC) : jamais un carré vide, et elle ne dépend pas de l'`Icon` de l'app
// (un composant monté seul la dessine aussi). Rien d'inventé : ce qui n'est pas su ne s'écrit pas.
import React from 'react';
import { contenuCarte, ilYaTexte, SITE_NOM } from './details.js';

// Traits de Lucide (https://lucide.dev, ISC) — 24 × 24, trait 2, bouts ronds.
const TRAITS = {
  ventes: 'M2 8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z|M12 10a2 2 0 1 0 0 4a2 2 0 1 0 0-4Z|M6 12h.01M18 12h.01',
  achats: 'M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z|M3 6h18|M16 10a4 4 0 0 1-8 0',
  messages: 'M7.9 20A9 9 0 1 0 4 16.1L2 22Z',
  offres: 'M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z|M7.5 7.5h.01',
  bordereaux: 'm7.5 4.27 9 5.15|M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z|m3.3 7 8.7 5 8.7-5|M12 22V12',
  codes: 'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0|M12 7a3 3 0 1 0 0 6a3 3 0 1 0 0-6Z',
  versements: 'M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1|M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4',
  numerotes: 'M4 9h16|M4 15h16|M10 3 8 21|M16 3l-2 18',
  annonces: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z|M9 7a2 2 0 1 0 0 4a2 2 0 1 0 0-4Z|m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21',
  refus: 'm21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3|M12 9v4|M12 17h.01',
  fermer: 'M18 6 6 18|m6 6 12 12',
  chevron: 'm9 18 6-6-6-6',
  bas: 'm6 9 6 6 6-6',
  cloche: 'M10.268 21a2 2 0 0 0 3.464 0|M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326',
};
export function IconeCapte({ nom, taille = 22, className = '' }) {
  const d = TRAITS[nom] || TRAITS.cloche;
  return (
    <svg className={'vrm-cc-svg' + (className ? ' ' + className : '')} data-cc-icone={nom} width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {d.split('|').map((p, i) => <path key={i} d={p}/>)}
    </svg>
  );
}

// Une photo qui ne charge pas ⇒ l'icône reste (elle est dessinée dessous).
function Photo({ src }) {
  const [rate, setRate] = React.useState(false);
  if (!src || rate) return null;
  return <img className="vrm-cc-photo vrm-arr-photo" src={src} alt="" width="48" height="48" loading="eager" referrerPolicy="no-referrer" decoding="async" draggable="false" onError={() => setRate(true)} data-capte-photo-img=""/>;
}

// La miniature : photo (identité) sur l'icône de la sorte ; `pile` = un nombre posé dans le coin (« 3 » messages).
export function Vignette({ s, photo = '', pile = 0 }) {
  return (
    <span className="vrm-cc-vignette vrm-arr-vignette" data-sorte={s}>
      <span className="vrm-cc-icone" aria-hidden="true"><IconeCapte nom={s}/></span>
      <Photo src={photo}/>
      {pile > 1 ? <span className="vrm-cc-pile vrm-arr-pile" aria-hidden="true">{pile}</span> : null}
    </span>
  );
}

// Le contenu d'une carte (sans le bouton qui l'enveloppe : le toast et la feuille posent le leur).
//   s : la sorte · d : le détail propre (ou null) · origine : « Vinted · shop_sophie » · t : l'heure
//   titre / fort : forcés (une carte « lot » : « 2 nouvelles ventes · 1 bordereau ») · nature : le libellé de la sorte
export function ContenuCarte({ s, d = null, origine = '', t = 0, maintenant = Date.now(), tr, titre: titreForce = '', fort: fortForce, nature = '', pile = 0 }) {
  const c = contenuCarte(s, d, tr, nature || undefined);
  const titre = titreForce || c.titre;
  const fort = fortForce !== undefined ? fortForce : c.fort;
  return (
    <>
      <Vignette s={s} photo={d && d.photo} pile={pile}/>
      <span className="vrm-cc-corps vrm-arr-corps">
        <span className="vrm-cc-haut">
          <span className="vrm-cc-origine vrm-arr-meta">{origine}</span>
          {t ? <span className="vrm-cc-heure">{ilYaTexte(t, maintenant, tr)}</span> : null}
        </span>
        <span className="vrm-cc-titre vrm-arr-titre">{titre}</span>
        {fort ? (
          <span className="vrm-cc-fort vrm-arr-extrait" data-capte-second="" data-capte-offre={fort.montant && s === 'offres' ? '1' : undefined} data-cite={fort.cite ? '1' : undefined}>
            {fort.cite ? fort.cite : <>
              {fort.lib}{fort.lib && fort.montant ? ' · ' : ''}
              {fort.montant ? <b className="vrm-cc-montant" data-ton={fort.vert ? 'vert' : undefined} data-capte-montant="">{fort.montant}</b> : null}
              {fort.auLieu ? <span className="vrm-cc-aulieu"> {fort.auLieu}</span> : null}
            </>}
          </span>
        ) : null}
      </span>
    </>
  );
}

export const origineDe = (p, nom) => [SITE_NOM[p] || '', nom || ''].filter(Boolean).join(' · ');
