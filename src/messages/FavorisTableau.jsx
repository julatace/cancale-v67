// ── src/messages/FavorisTableau.jsx — UNE LIGNE DU TABLEAU DES FAVORIS, À L'ORDINATEUR (26 déc., refonte de l'ordinateur) ──
// Affichage seul : le choix, les états et l'envoi restent dans FavorisMessages.jsx et PiloteFavoris. Le « ⋯ » ouvre l'annonce (un lien)
// ou choisit cette seule personne puis ouvre la feuille « Écrire » (rien ne part sans son « Envoyer »).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Vignette } from '../natif/Rangee.jsx';
import { Glyphe } from '../natif/icones.jsx';
import { MarqueNouveau } from '../vu/Nouveaute.jsx';

const euros = (n) => (Number(n) > 0 ? `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })} €` : '');
const heure = (ms) => (Number(ms) > 0 ? new Date(Number(ms)).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : '');
// ── À L'ORDINATEUR (26 déc., refonte) : LE TABLEAU ─ case · vignette · « X a ajouté ton article Y à ses favoris » · statut · reçue le · ⋯
// Les mêmes personnes, le même choix, les mêmes états ; le téléphone garde ses rangées. Dessin : src/natif/refonte-modifier.css.
export const PERIODES = [['tout', 0], ['h24', 1], ['j3', 3], ['j7', 7], ['j30', 30]];
const jourHeure = (ms) => { if (!(Number(ms) > 0)) return '—'; const d = new Date(Number(ms)); return d.toLocaleDateString(localeCourante(), { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }); };
export function LigneTableau({ x, coche, onBasculer, programme, onSeul }) {
  const etatTag = programme ? 'programme' : x.etat;
  const cochable = x.cochable === true && !programme;
  const nom = x.pseudo || tr('mf.quelquun');
  const statut = etatTag === 'choisir' ? tr('fc.f.e.non') : etatTag === 'envoye' ? tr('mf.etat.envoye', { heure: heure(x.heure) || '—' }) : tr('mf.etat.' + etatTag);
  const [avant, milieu, apres] = tr('mf.phrase', { p: '\u0001', t: '\u0001' }).split('\u0001');
  const Boite = cochable ? 'label' : 'div';
  const menu = React.useRef(null);
  const fermer = () => { if (menu.current) menu.current.open = false; };
  return <div className="vmf-entree vft-entree">
    <Boite data-vmf-age={x.ancien ? 'ancien' : x.dateInconnue ? 'inconnu' : 'recent'} className={'vmf-rangee vft-rangee' + (cochable ? ' vmf-cochable' : '') + (coche ? ' is-coche' : '')} data-vmf-rangee={x.id} data-vmf-etat={etatTag} data-vmf-coche={cochable ? (coche ? 'oui' : 'non') : undefined}>
      {cochable ? <><input type="checkbox" className="vmf-case-in" checked={coche} onChange={onBasculer} aria-label={tr('mf.cocher', { p: nom })}/>
        <span className="vmf-case" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg></span></> : <span className="vmf-case-place" aria-hidden="true"/>}
      <Vignette src={x.photo} taille={40} alt=""/>
      <span className="vft-quoi">
        {x.etat === 'choisir' ? <MarqueNouveau genre="favoris" id={x.cle} t={x.recu} hote="[data-vmf-rangee]"/> : x.etat === 'envoye' && x.heure ? <MarqueNouveau genre="favenvois" id={x.cle} t={x.heure} hote="[data-vmf-rangee]"/> : null}
        <span className="vft-phrase">{avant}<b className="vmf-pseudo vrm-sensible" data-stream-type="acheteur">{nom}</b>{milieu}<span className="vmf-titre">{x.titre || '—'}</span>{apres}</span>
        <span className="vft-sous">{x.num ? <span className="vmf-num">N°{x.num}</span> : null}{x.prix != null ? <span className="vmf-prix">{euros(x.prix)}</span> : null}{x.ancien ? <span className="vmf-tag vmf-ton-gris" data-vmf-ancien="">{tr('mf.ancien')}</span> : null}{x.aConfirmer ? <span className="vmf-tag vmf-ton-gris" data-vmf-aconfirmer="">{tr('mf.aConfirmer')}</span> : null}</span>
      </span>
      <span className="vft-statut" data-vmf-tag={etatTag === 'choisir' ? undefined : etatTag} data-vft-statut={etatTag}>{statut}</span>
      <span className="vft-quand">{jourHeure(x.recu)}</span>
      <span aria-hidden="true"/>
    </Boite>
    {x.itemId || (cochable && onSeul) ? <details className="vft-menu" ref={menu} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }} onKeyDown={(e) => { if (e.key === 'Escape' && menu.current && menu.current.open) { e.stopPropagation(); fermer(); } }}>
      <summary aria-label={tr('mf.actions', { p: nom })} data-vft-plus={x.id}><Glyphe nom="more" taille={16}/></summary>
      <div className="vft-menu-liste">
        {cochable && onSeul ? <button type="button" onClick={() => { fermer(); onSeul(); }} data-vft-seul={x.id}>{tr('mf.unSeul')}</button> : null}
        {x.itemId ? <a href={`https://www.vinted.fr/items/${encodeURIComponent(x.itemId)}`} target="_blank" rel="noopener noreferrer" onClick={fermer}>{tr('mf.voir')}</a> : null}
      </div>
    </details> : null}
  </div>;
}
