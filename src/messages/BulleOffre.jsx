// ── src/messages/BulleOffre.jsx — UNE OFFRE DANS LE FIL, COMME VINTED (21 déc., lot messages-favoris-21dec) ─────────────────────
// Julien : « fais le même affichage que pour Vinted, mais dans VRM ». La carte se pose du côté de celui qui a fait l'offre
// (l'acheteur à gauche, toi à droite) : « Offre » en petit, le MONTANT en grand, le prix d'avant barré, l'écart, et l'étiquette
// d'état (proposée · contre-offre · acceptée · refusée · expirée · remplacée · à vérifier) — la règle : ./offreCarte.js.
// Les GESTES (Accepter, Refuser, Contre-offre) ne sont posés que sur l'offre à trancher (`gestes`, la carte de l'écran,
// GestesOffreVinted : la porte `peutAgir`, Accepter DEMANDE toujours, le plancher) ; ici, rien n'agit.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { montant } from '../format.js';
import { etatCarteOffre, coteOffre, ecartOffre, TON_OFFRE } from './offreCarte.js';
import './messages-21dec.css';

const heure = (ts) => { const d = ts ? new Date(ts) : null; return d && Number.isFinite(d.getTime()) ? d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : ''; };

export function BulleOffre({ offre, quand = null, tranchee = null, close = false, affiche = null, gestes = null, attrs = null, enfants = null }) {
  if (!offre) return null;
  const etat = etatCarteOffre(offre, { tranchee, close });
  const cote = coteOffre(offre);
  const dev = offre.devise || 'EUR';
  const avant = Number(offre.ancien) > 0 ? Number(offre.ancien) : Number(affiche) > 0 ? Number(affiche) : null;
  const barre = avant != null && Number(offre.montant) > 0 && Math.round(avant * 100) !== Math.round(Number(offre.montant) * 100);
  const ecart = ecartOffre(offre.montant, avant);
  const h = heure(quand);
  const qui = cote === 'moi' ? tr('mo.taOffre') : cote === 'eux' ? tr('mo.sonOffre') : tr('mo.offre');
  return (
    // `vrm-chat-offer-event` et `data-offer-status` (acceptee · refusee · close · autre) : la forme d'hier, lue par les bancs du fil.
    <div className={'vmo vmo-' + cote + ' vrm-chat-offer-event'} data-vmo-etat={etat} data-vmo-cote={cote}
      data-offer-status={close && !tranchee ? 'close' : etat === 'acceptee' || etat === 'refusee' ? etat : 'autre'} data-offer-side={offre.sens} {...(attrs || {})}>
      <div className="vmo-carte">
        <div className="vmo-haut">
          <span className="vmo-qui">{qui}</span>
          <span className={'vmo-tag vmo-ton-' + TON_OFFRE[etat]} data-vmo-tag={etat}>{tr(close && !tranchee ? 'mo.etat.close' : 'mo.etat.' + etat)}</span>
        </div>
        <div className="vmo-prix">
          <b data-montant="" data-vmo-montant={String(offre.montant)}>{montant(offre.montant, { devise: dev })}</b>
          {barre ? <s className="vmo-avant" data-vmo-avant={String(avant)}><span className="vmo-cache">{tr('mo.auLieuDe') + ' '}</span>{montant(avant, { devise: dev })}</s> : null}
          {ecart != null ? <span className="vmo-ecart">−{ecart} %</span> : null}
        </div>
        {enfants}
        {h ? <time className="vmo-heure" dateTime={new Date(quand).toISOString()}>{h}</time> : null}
        {gestes ? <div className="vmo-gestes">{gestes}</div> : null}
      </div>
    </div>
  );
}
export default BulleOffre;
