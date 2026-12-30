// ── src/natif/GrilleMenu.jsx — l'écran « Menu » en tuiles groupées (21 nov., onglets-menu) ─────────────
// Julien, 21 nov. : « totalement réorganiser les onglets », « toujours dans le style Vintex », inspiré de Bleam ;
// puis « toute l'application doit être simplifiée et ergonomique ». La 5ᵉ place de la barre du bas ouvre CETTE feuille :
// en tête la carte du compte (⇒ Paramètres), puis des groupes de tuiles en grille de deux colonnes (icône + nom), puis
// au besoin des rangées (interrupteurs). Une tuile entière se touche (jamais un bouton dedans) ; 56 px au moins.
// Props :
//   GrilleMenu   titre (l'en-tête 13 gris du groupe) · pied (une ligne grise sous la grille, rare) · tuiles · attrs
//     tuiles     [{ cle, libelle, icone, pastille, libellePastille, valeur, point, libellePoint, nouveaux, actif, onChoisir, attrs }]
//                pastille : un nombre CONNU (0 / absent ⇒ rien), ambre = un geste à faire
//                valeur   : un texte court à droite (« 2 actives »), jamais en même temps qu'une pastille
//   CarteCompte  avatar (nœud) · nom · sousTitre · onChoisir · attrs
import React from 'react';
import { cx } from './outils.js';
import { Pastille } from './Pastille.jsx';
import { Glyphe } from './icones.jsx';

// (29 déc., revue Menu n° 4, 15, 20, 22) `point` (quelque chose à voir, sans nombre connu : un badge `true`) et `nouveaux` (« Nouveau » ou
// la diode des nouveautés captées, `NouveauEcranOuDiode`) étaient calculés par `groupesMenu` puis JETÉS ici : le Menu du téléphone,
// seul chemin vers E-mails, Stock ou Communauté, restait muet quand la colonne de l'ordinateur les disait. Même règle que la barre du
// bas (BarreOnglets) : une pastille gagne ; sinon le point ; « Nouveau » seulement sans pastille (jamais le même nombre deux fois).
//   libellePoint : ce que lit un lecteur d'écran pour le point (passé par tr() chez l'appelant)
export function TuileMenu({ libelle, icone = null, pastille, libellePastille = '', valeur = '', point = false, libellePoint = '', nouveaux = null, actif = false, onChoisir, attrs = null }) {
  return (
    <button type="button" className="n-tuile-menu" aria-current={actif ? 'page' : undefined} onClick={onChoisir} {...(attrs || {})}>
      {icone ? <span className="n-tuile-menu-icone" aria-hidden="true">{icone}</span> : null}
      <span className="n-tuile-menu-libelle">{typeof libelle === 'string' ? libelle.replace(/ ([?!:;»])/g, '\u00a0$1') : libelle}</span>{/* (10 déc., bugs iPhone) le « ? » ne passe plus seul à la ligne (« Une question ? ») */}
      {pastille ? <Pastille ton="ambre-plein" libelle={libellePastille} className="n-tuile-menu-pastille">{pastille > 99 ? '99+' : pastille}</Pastille>
        : point ? <span className="n-tuile-menu-point" data-n-tuile-point="" role="img" aria-label={libellePoint || undefined}/>
        : valeur ? <span className="n-tuile-menu-valeur">{valeur}</span> : null}
      {pastille || point || !nouveaux ? null : <span className="n-tuile-menu-nouveau" data-n-tuile-nouveau="">{nouveaux}</span>}
    </button>
  );
}

// (9 déc., onglets-au-choix) `action` : UN nœud à droite du titre (« Modifier » du groupe « Plus », comme l'onglet Plus d'iPhone).
export function GrilleMenu({ titre = '', pied = '', tuiles = [], action = null, className = '', attrs = null }) {
  const id = React.useId();
  const visibles = tuiles.filter(Boolean);
  if (!visibles.length) return null;
  return (
    <section className={cx('n-grille-menu', className)} aria-labelledby={titre ? id : undefined} {...(attrs || {})}>
      {titre && action ? <div className="n-grille-menu-tete"><h3 className="n-grille-menu-titre" id={id}>{titre}</h3>{action}</div>
        : titre ? <h3 className="n-grille-menu-titre" id={id}>{titre}</h3> : null}
      <div className="n-grille-menu-tuiles">
        {visibles.map((t) => <TuileMenu key={t.cle} {...t}/>)}
      </div>
      {pied ? <p className="n-grille-menu-pied">{pied}</p> : null}
    </section>
  );
}

export function CarteCompte({ avatar = null, nom = '', sousTitre = '', onChoisir, attrs = null }) {
  return (
    <button type="button" className="n-carte-compte" onClick={onChoisir} {...(attrs || {})}>
      {avatar ? <span className="n-carte-compte-avatar" aria-hidden="true">{avatar}</span> : null}
      <span className="n-carte-compte-textes">
        <span className="n-carte-compte-nom">{nom}</span>
        {sousTitre ? <span className="n-carte-compte-sous">{sousTitre}</span> : null}
      </span>
      <Glyphe nom="chevron" taille={16} className="n-carte-compte-fin"/>
    </button>
  );
}

export default GrilleMenu;
