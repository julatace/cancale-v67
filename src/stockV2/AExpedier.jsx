// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « À EXPÉDIER », « À VÉRIFIER » ET « DEPUIS TA DERNIÈRE VISITE » DU STOCK (19 déc. 2026, lot stock-sans-vendus)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « Le stock me propose de ranger des articles qui sont vendus, c'est débile » ; « tout doit être notifié, montré
// visuellement, avec des animations ». Ce que rend ce fichier, LU chez l'appelant (src/ecrans/Stock.jsx, règle
// src/stockVenteEtat.js) — rien n'est écrit ici, aucun N° n'est changé (§5) :
//   · « À expédier » : un article VENDU, encore là, à emballer. SA CASE en grand (la plaque « B7 »), SON N° : il le trouve en
//     deux secondes. Un toucher montre la case (le meuble ouvert, la case allumée). Il n'est jamais proposé « à ranger ».
//   · « À vérifier » : une vente pas sûre (remis en ligne après la vente, Vinted dit vendu sans vente lue) : l'article RESTE.
//   · Une ligne qui part (vendu et expédié) glisse et se replie ; une qui arrive (vente annulée, retour) apparaît en fondu.
//     Mouvement réduit : des fondus seuls (src/stockV2/aexpedier.css).
//   · « Depuis ta dernière visite : 3 retirés, 1 revenu » : UNE ligne, jamais une carte ; « × » l'oublie.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { ListeGroupee, LigneListe } from '../natif/v3.jsx';
import { Lab, VignetteV4, titreTaille } from '../natif/v4.jsx';
import { cx } from '../natif/outils.js';
import { lettresMeubles, libelleCase, estPortant } from './casesV4.js';
import './aexpedier.css';

// L'adresse d'une case (« B7 ») et le meuble en mots (« Étagère A · case 7 »), lus de la place notée (`ou`), jamais devinés.
export function adresseDe(ou, lettres) {
  if (!ou || !ou.meuble) return { adr: '', mots: '' };
  const l = lettres.get(String(ou.meuble.id));
  return { adr: l ? libelleCase(l, ou.i) : '', mots: tr(estPortant(ou.meuble) ? 'v4st.crochetX' : 'v4st.caseX', { m: String(ou.meuble.name || ''), n: nombre(Number(ou.i) + 1) }) };
}

export function DepuisVisite({ d, oublier }) {
  if (!d || (!d.retires.length && !d.revenus.length)) return null;
  const morceaux = [
    d.retires.length ? tr(d.retires.length === 1 ? 'stx.depuis.retire' : 'stx.depuis.retires', { n: nombre(d.retires.length) }) : '',
    d.revenus.length ? tr(d.revenus.length === 1 ? 'stx.depuis.revenu' : 'stx.depuis.revenus', { n: nombre(d.revenus.length) }) : '',
  ].filter(Boolean).join(', ');
  return (
    <p className="stx-depuis" role="status" data-stx-depuis="" data-stx-depuis-retires={String(d.retires.length)} data-stx-depuis-revenus={String(d.revenus.length)}>
      <span className="stx-depuis-txt">{tr('stx.depuis', { liste: morceaux })}</span>
      {oublier ? <button type="button" className="stx-depuis-x" onClick={oublier} aria-label={tr('stx.depuis.oublier')} data-stx-depuis-oublier="">×</button> : null}
    </p>
  );
}

export function AExpedierStock({ lignes, meubles, onVoir }) {
  const lettres = React.useMemo(() => lettresMeubles(meubles || []), [meubles]);
  const L = Array.isArray(lignes) ? lignes : [];
  if (!L.length) return null;
  const n = L.filter((l) => !l.partant).length;
  return (
    <section className="stx" data-stx="aexpedier" data-stx-n={String(n)}>
      <Lab attrs={{ 'data-stx-titre': 'aexpedier' }}>{tr('stx.aExpedier', { n: nombre(n) })}</Lab>
      <ListeGroupee attrs={{ 'data-stx-liste': 'aexpedier' }}>
        {L.map((l) => {
          const { adr, mots } = adresseDe(l.ou, lettres);
          const sous = [tr('v4st.num', { num: String(l.numero) }), l.partant ? tr('stx.parti') : (mots || tr('stx.sansCase')), !l.partant && l.etat === 'vendue' ? tr('stx.envoiPasLu') : ''].filter(Boolean).join(' · ');
          return <LigneListe key={l.cle} className={cx('stx-ligne', l.partant && 'is-sort', l.arrivant && 'is-entre')}
            image={<VignetteV4 src={l.photo || ''} alt=""/>} titre={l.titre ? titreTaille(l.titre, null) : '—'} sous={sous}
            fin={<span className={cx('v4st-plaque', 'stx-case', !adr && 'is-vide')} data-stx-case={adr || ''} aria-label={adr ? tr('stx.caseAria', { c: adr }) : tr('stx.sansCase')}>{adr || '—'}</span>}
            onClick={l.partant || !onVoir || !l.ou ? null : () => onVoir(l)}
            attrs={{ 'data-stx-article': l.cle, 'data-stx-etat': l.partant ? 'parti' : l.etat, 'data-stx-num': String(l.numero), 'data-stx-adr': adr || 'aucune' }}/>;
        })}
      </ListeGroupee>
    </section>
  );
}

export function AVerifierStock({ lignes, meubles, onVoir }) {
  const lettres = React.useMemo(() => lettresMeubles(meubles || []), [meubles]);
  const L = Array.isArray(lignes) ? lignes : [];
  if (!L.length) return null;
  return (
    <section className="stx" data-stx="averifier" data-stx-n={String(L.length)}>
      <Lab attrs={{ 'data-stx-titre': 'averifier' }}>{tr('stx.aVerifier', { n: nombre(L.length) })}</Lab>
      <ListeGroupee attrs={{ 'data-stx-liste': 'averifier' }}>
        {L.map((l) => {
          const { adr } = adresseDe(l.ou, lettres);
          return <LigneListe key={l.cle} className="stx-ligne" image={<VignetteV4 src={l.photo || ''} alt=""/>} titre={l.titre ? titreTaille(l.titre, null) : '—'}
            sous={tr('v4st.num', { num: String(l.numero) }) + ' · ' + tr('stx.raison.' + l.raison)}
            fin={adr ? <span className="v4st-plaque stx-case" data-stx-case={adr}>{adr}</span> : null}
            onClick={onVoir && l.ou ? () => onVoir(l) : null} attrs={{ 'data-stx-article': l.cle, 'data-stx-etat': 'averifier', 'data-stx-raison': l.raison }}/>;
        })}
      </ListeGroupee>
    </section>
  );
}
