// ── LE PARCOURS ET L'APERÇU D'UN ARTICLE EN ATTENTE (3 déc., lot photos-parcours) ───────────────────────────────────
// Julien (3 déc.) : « un meilleur rendu, un meilleur accompagnement, un meilleur suivi » ; « Au publier, ça peut être encore mieux ».
// - `Frise` : en tête de la fiche, les cinq étapes (Photos · N° · Infos · Achat · Publier), la ligne remplie jusqu'à la dernière
//   faite, l'étape en cours entourée ; chaque étape se touche (elle mène à SON geste : la fiche ne fait rien seule).
// - `Pastilles` : sur chaque rangée du dossier, cinq points (fait / en cours / à faire) et « 3/5 » pour le lecteur d'écran.
// - `Apercu` : l'annonce telle que l'acheteur la verra (photo de couverture, prix, titre, marque · taille, début de la
//   description avec la référence du N°). Rien n'est envoyé d'ici : ce n'est qu'un aperçu.
// La règle : src/enAttente/parcours.js (pure). Tout texte par tr().
import React from 'react';
import { Glyphe } from '../natif/index.js';
import { tr } from '../i18n/index.js';

const ICONE = { photos: 'camera', numero: 'box', infos: 'pencil', achat: 'cart', publier: 'send' };

export function Frise({ parcours, onEtape = null, attrs = null }) {
  if (!parcours) return null;
  const { etapes, faites, total } = parcours;
  const derniere = etapes.reduce((m, e, i) => (e.etat === 'fait' ? i : m), -1);
  return (
    <nav className="eapc-frise" aria-label={tr('eapc.parcours.nom', { n: String(faites), t: String(total) })}
      data-eapc-frise={`${faites}/${total}`} style={{ '--eapc-rempli': String(Math.max(0, derniere) / (total - 1)) }} {...(attrs || {})}>
      <ol className="eapc-frise-liste">
        {etapes.map((e, i) => (
          <li key={e.cle} className="eapc-etape" data-eapc-etape={e.cle} data-etat={e.etat}>
            <button type="button" className="eapc-etape-bouton" onClick={onEtape ? () => onEtape(e.cle) : undefined} disabled={!onEtape}
              aria-current={e.etat === 'en-cours' && etapes.findIndex((x) => x.etat === 'en-cours') === i ? 'step' : undefined}
              aria-label={tr('eapc.etape.' + e.cle) + ' · ' + tr('eapc.etat.' + e.etat)}>
              <span className="eapc-etape-rond" aria-hidden="true">{e.etat === 'fait' ? <Glyphe nom="check" taille={16}/> : <Glyphe nom={ICONE[e.cle]} taille={16}/>}</span>
              <span className="eapc-etape-nom">{tr('eapc.etape.' + e.cle)}</span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function Pastilles({ parcours }) {
  if (!parcours) return null;
  return (
    <span className="eapc-points" role="img" aria-label={tr('eapc.parcours.nom', { n: String(parcours.faites), t: String(parcours.total) })} data-eapc-points={`${parcours.faites}/${parcours.total}`}>
      {parcours.etapes.map((e) => <span key={e.cle} className="eapc-point" data-etat={e.etat} data-eapc-point={e.cle}/>)}
    </span>
  );
}

// `photo` : la couverture (adresse) ; `prix` : nombre (€) ; `description` : le texte déjà suivi de sa référence.
export function Apercu({ photo = '', titre = '', prix = null, marque = '', taille = '', description = '', attrs = null }) {
  const p = Number(String(prix == null ? '' : prix).replace(',', '.'));
  const prixTexte = Number.isFinite(p) && p > 0 ? `${p.toFixed(p % 1 ? 2 : 0).replace('.', ',')} €` : '—';
  const sous = [marque, taille].map((x) => String(x || '').trim()).filter(Boolean).join(' · ');
  return (
    <figure className="eapc-apercu" data-eapc-apercu={prixTexte === '—' ? 'sans-prix' : 'pret'} {...(attrs || {})}>
      <div className="eapc-apercu-photo">{photo ? <img src={photo} alt="" draggable="false"/> : <span className="eapc-apercu-vide"><Glyphe nom="image" taille={28}/></span>}</div>
      <figcaption className="eapc-apercu-textes">
        <span className="eapc-apercu-prix" data-eapc-apercu-prix="">{prixTexte}</span>
        <span className="eapc-apercu-titre">{titre || tr('ea.sansTitre')}</span>
        {sous ? <span className="eapc-apercu-sous">{sous}</span> : null}
        {description ? <span className="eapc-apercu-desc">{description}</span> : null}
      </figcaption>
    </figure>
  );
}
