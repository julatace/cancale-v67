// ── src/natif/BarreOnglets.jsx — la barre d'onglets du téléphone (contrat NATIF.md §2) ───
// 5 onglets de MÊME largeur, icône 24 + libellé 10/600, l'actif en --n-accent, 49 px + zone sûre.
// Elle est fixe en bas ; la coque réserve la place (rien ne passe dessous sans marge).
// Props :
//   onglets    [{ cle, libelle, icone, pastille, libellePastille, attrs }]   (attrs : data-* de l'app, posés sur le bouton)
//              icone : nœud (icône de l'app, taille 24) ; pastille : un nombre (0 / absent ⇒ rien), `true` ⇒ un point ambre
//              libellePastille : ce que dit le lecteur d'écran (« 3 colis à envoyer »)
//   actif      la `cle` de l'onglet courant (aucune ⇒ aucun onglet actif : l'écran vient de « Plus »)
//              central : vrai ⇒ l'icône est posée dans un disque plein (« Publier », 21 nov. : la place du milieu, même largeur)
//              ouvert  : vrai ⇒ l'onglet ouvre une feuille montrée (aria-expanded) — « Menu » devient « Fermer »
//   onChoisir  (cle) => …   — retoucher l'onglet actif appelle aussi onChoisir (l'écran remonte en haut)
//   libelle    le nom de la navigation (défaut : « Navigation principale »)
//   attrs      data-* / ref de l'app, posés sur <nav> (ex. { ref, 'data-en-cours': '1' })
// Exemple :
//   <BarreOnglets actif={tab} onChoisir={setTab} onglets={[
//     { cle: 'aujourdhui', libelle: "Aujourd'hui", icone: <Icon name="home" size={24}/> },
//     { cle: 'ventes', libelle: 'Ventes', icone: <Icon name="truck" size={24}/>, pastille: 3 } ]}/>
import React from 'react';
import { tr } from '../i18n/index.js';
import { cx } from './outils.js';
import { Pastille } from './Pastille.jsx';

// (30 nov., marque-lue — Julien : « un plus en plein milieu en bas ») `centre` = { libelle, icone, onClick, attrs } : un rond « + »
// posé ENTRE les onglets (deux à gauche, les autres à droite), dans SA colonne : les 5 onglets restent égaux, rien n'est
// caché dessous ; ce n'est pas un onglet (jamais `aria-current`) : il ouvre une feuille.
// (4 déc., bouton-plus — « A · Île du milieu ») `centre.ouvert` : l'île qu'il ouvre est montrée ⇒ `aria-expanded`, le « + » tourne
// en « × » (CSS, ressort), `centre.libelleOuvert` (« Fermer ») devient son nom. Le rond est une pilule (60 × 44).
export function BarreOnglets({ onglets = [], actif = '', onChoisir, libelle = '', className = '', attrs = null, centre = null }) {
  const k = centre ? Math.floor(onglets.length / 2) : -1;
  const iActif = onglets.findIndex((o) => o.cle === actif);
  const style = { '--n-onglets-n': onglets.length || 1 };
  if (centre) style.gridTemplateColumns = `repeat(${k}, minmax(0, 1fr)) var(--n-l-plus, 72px) repeat(${onglets.length - k}, minmax(0, 1fr))`;
  const plus = centre ? (
    <button key="__plus" type="button" className="n-onglet-plus sb-rond" aria-label={centre.ouvert && centre.libelleOuvert ? centre.libelleOuvert : centre.libelle}
      title={centre.ouvert && centre.libelleOuvert ? centre.libelleOuvert : centre.libelle} aria-haspopup="dialog"
      aria-expanded={centre.ouvert == null ? undefined : (centre.ouvert ? 'true' : 'false')} data-n-plus-ouvert={centre.ouvert ? '' : undefined}
      onClick={(e) => { if (centre.onClick) centre.onClick(e); }} {...(centre.attrs || {})}>
      <span className="n-onglet-plus-disque" aria-hidden="true">{centre.icone}</span>
    </button>
  ) : null;
  return (
    <nav className={cx('n-onglets', className)} aria-label={libelle || tr('natif.nav.nom')} data-n-onglets="" data-n-plus={centre ? '' : undefined} style={style} {...(attrs || {})}>
      {onglets.map((o, i) => [i === k ? plus : null,
        <button
          key={o.cle}
          type="button"
          className={o.central ? 'n-onglet n-onglet-central' : 'n-onglet'}
          data-n-onglet={o.cle}
          aria-current={o.cle === actif ? 'page' : undefined}
          aria-expanded={o.ouvert == null ? undefined : (o.ouvert ? 'true' : 'false')}
          aria-haspopup={o.ouvert == null ? undefined : 'dialog'}
          onClick={(e) => { if (onChoisir) onChoisir(o.cle, e); }}
          {...(o.attrs || {})}
        >
          <span className={o.central ? 'n-onglet-icone n-onglet-disque' : 'n-onglet-icone'} aria-hidden="true">
            {o.icone}
            {o.pastille === true ? <span className="n-onglet-point"/> : o.pastille ? <Pastille ton="ambre-plein" className="n-onglet-pastille">{o.pastille}</Pastille> : null}
          </span>
          <span className="n-onglet-libelle">{o.libelle}</span>
          {o.pastille && o.libellePastille ? <span className="n-lu-seul">{o.libellePastille}</span> : null}
        </button>,
      ])}
      {/* (3 déc., style île) le curseur qui GLISSE sous l'onglet actif (ressort) : sa place vient de son rang, posée sur lui seul
          (jamais sur la barre ni la racine : rien n'invalide le style du document). Posé en dernier (les sélecteurs `:first-child`). */}
      <i className="n-onglets-marque" aria-hidden="true" data-n-aucun={iActif < 0 ? '' : undefined}
        style={{ '--n-i': Math.max(0, iActif), '--n-apres': centre && iActif >= k ? 1 : 0 }}/>
    </nav>
  );
}

export default BarreOnglets;
