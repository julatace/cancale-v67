// ── src/etatExtension/RangeeCompte.jsx — UN COMPTE = UNE RANGÉE de 56 px (31 déc. 2026, v19-extfeuille) ─────────────────────
// Julien (31 déc.) : une carte énorme par compte, six lignes grises, six cadenas répétés. La même rangée partout où l'app liste des
// comptes de l'extension (la feuille « L'extension », la page Extension) : la photo et SA diode, le nom, UNE ligne (quand relu), UNE
// valeur ; un toucher déplie le détail SOUS elle (rien de perdu), un seul ouvert à la fois. Aucune règle ici.
import { nomSecable } from '../nomSecable.jsx';   // (1er janv.) un pseudo long se lit en entier, replié à ses « _ »
import React from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee } from '../natif/index.js';
import { AvatarCompte } from '../natif/CompteV4.jsx';
import './feuille-voyant.css';

// La diode d'un compte (jamais rouge, jamais orange) : vert = agir ; ardoise = ouvert en lecture / à mettre à jour ; gris = le reste.
export const DIODE = { agit: 'vert', lecture: 'ardoise', retard: 'ardoise', ferme: 'gris', passu: 'gris' };

// `taille` 44 : la rangée natif prend ses 56 px (src/natif/Rangee.jsx).
function Tete({ compte, etat, marque }) {
  return <span className="n-voyant-av is-rangee" data-voyant-diode={DIODE[etat] || 'gris'} aria-hidden="true"><AvatarCompte compte={compte} taille={36} site={marque}/><span className="n-voyant-diode"/></span>;
}

export function RangeeCompte({ compte, etat, sous, valeur, ouvert, onBascule, marque = false, attrs = null, children }) {
  const id = React.useId();
  return (
    <>
      <Rangee vignette={<Tete taille={44} compte={compte} etat={etat} marque={marque}/>} titre={<span className="vrm-sensible">{nomSecable(compte.login)}</span>} lignes={2} sousTitre={sous} valeur={valeur} fin="chevron" className="n-rc" onClick={onBascule}
        attrs={{ ...(attrs || {}), 'aria-expanded': ouvert ? 'true' : 'false', 'aria-controls': ouvert ? id : undefined }}/>
      {ouvert ? <div className="n-rc-detail" id={id} data-rc-detail={compte.site + ':' + compte.uid}>{children}</div> : null}
    </>
  );
}

// La liste : les comptes qui comptent, puis UNE rangée « N comptes sans annonce ni vente récente » qui déplie les autres.
export function ListeComptes({ titre = '', visibles, replies = [], cle, rendre, attrs = null }) {
  const [ouvert, setOuvert] = React.useState('');
  const [tous, setTous] = React.useState(false);
  const un = (x) => { const k = cle(x); return <React.Fragment key={k}>{rendre(x, { ouvert: ouvert === k, onBascule: () => setOuvert((o) => (o === k ? '' : k)) })}</React.Fragment>; };
  return (
    <Groupe titre={titre} attrs={{ 'data-rc-liste': String(visibles.length), 'data-rc-replies': String(replies.length), ...(attrs || {}) }}>
      {visibles.map(un)}
      {replies.length ? <Rangee titre={tr('voy.c.replies', { n: replies.length })} lignes={2} fin="chevron" className="n-rc n-rc-replies" onClick={() => setTous((x) => !x)}
        attrs={{ 'data-rc-deplier': '', 'aria-expanded': tous ? 'true' : 'false' }}/> : null}
      {tous ? replies.map(un) : null}
    </Groupe>
  );
}
