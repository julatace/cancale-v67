// ═══════════════════════════════════════════════════════════════════════════
// LA CARTE D'OFFRE DU FIL (24 nov., lot messages-pro)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, devant la carte d'avant : « ça fait encore beaucoup trop vieux […] je veux quelque chose fait par un
// professionnel du design ». Une seule carte, à sa place dans le fil (là où l'acheteur a fait l'offre, comme Vinted) :
//   · « Offre de 70 € » en grand, le prix affiché barré à côté ;
//   · UNE puce calme : la marge face au prix d'achat (`LignePlancher puce`, la même règle que le bénéfice) quand il est
//     saisi, sinon le lien « Ajouter le prix d'achat » ; le prix mini seulement s'il est posé ;
//   · la paire de gestes (`GestesOffreVinted` : Refuser · Accepter, Proposer en discret ; Accepter DEMANDE toujours).
// Affichage seul : aucune règle ici. Les montants viennent de l'écran (identité de l'offre : tx + offer_request_id).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Glyphe, Pourquoi } from '../natif/index.js';
import { comparaisonMinimum } from '../actionsClaires.js';
import '../messages/messages-21dec.css';   // (21 déc., messages-favoris) la carte d'offre comme Vinted : à gauche, l'état « Proposée »

const heure = (ts) => { const d = ts ? new Date(ts) : null; return d && Number.isFinite(d.getTime()) ? d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' }) : ''; };
const ok = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;

export function CarteOffre({ qui = '', offre, affiche = null, mini = null, fmt, quand = null, plancher = null, gestes = null, attrs = null }) {
  const cmp = comparaisonMinimum(offre, mini);
  const h = heure(quand);
  const barre = ok(affiche) && ok(offre) && Math.round(affiche * 100) !== Math.round(offre * 100);
  // (29 nov., 5.463) l'écart au prix affiché, en % (seulement sous le prix ; prix pas su ⇒ rien).
  const ecart = ok(affiche) && ok(offre) && offre < affiche ? Math.round((1 - offre / affiche) * 100) : null;
  // (29 déc., revue messages) l'écart et « sous le mini de X » sont dits UNE fois, sur la ligne d'aide ; « Pourquoi ? » ne garde que ce
  //    qu'elle ne dit pas (le plancher, le montant du minimum atteint).
  const puceMini = cmp.etat === 'minimum-atteint'
      ? <span className="vrm-mp-puce" data-offre-niveau="minimum-atteint" data-mp-mini={String(mini)}><Glyphe nom="check" taille={13}/>{tr('mpro.offre.miniAtteint', { m: fmt(mini) })}</span>
      : null;
  const aide = [ecart != null ? <span key="e" data-mp-ecart={String(ecart)} aria-label={tr('agir.offre.ecart.aria', { n: ecart })}>{tr('agir.offre.ecart', { n: ecart })}</span> : null,
    cmp.etat === 'minimum-atteint' ? <span key="m">{tr('beau.offre.miniOk')}</span> : cmp.etat === 'sous-minimum' ? <span key="m" data-offre-niveau="sous-minimum" data-mp-mini={String(mini)}>{tr('mpro.offre.sousMini', { m: fmt(cmp.ecart) })}</span> : null]
    .filter(Boolean).flatMap((x, i) => (i ? [' · ', x] : [x]));
  return (
    <section className="vrm-mp-offre vmo-actionnable" data-mp-offre="" data-vmo-etat="proposee" aria-label={tr('mpro.offre.titre', { m: fmt(offre) })} {...(attrs || {})}>
      <p className="vrm-mp-offre-qui"><span className="vrm-mp-offre-qui-t">{qui ? <span className="vrm-sensible" data-stream-type="acheteur">{qui}</span> : null}{qui && h ? ' · ' : ''}{h ? <time dateTime={new Date(quand).toISOString()}>{h}</time> : null}</span>
        <span className="vmo-tag vmo-ton-ambre" data-vmo-tag="proposee">{tr('mo.etat.proposee')}</span></p>
      <p className="vrm-mp-offre-prix">
        <span className="vrm-mp-offre-de">{tr('mpro.offre.de')}</span>{' '}<b data-montant="" data-mp-montant={String(offre)}>{fmt(offre)}</b>
        {barre ? <s className="vrm-mp-offre-affiche" data-mp-affiche={String(affiche)} aria-label={tr('mpro.offre.affiche', { m: fmt(affiche) })}>{fmt(affiche)}</s> : null}
      </p>
      {/* (3 déc., messages-beaux 2 — « trop de texte », « no pills ») UNE ligne d'aide compacte (« −18 % · mini atteint »), le détail
          (écart, marge face au prix d'achat, prix mini) sous « Pourquoi ? » : rien n'est retiré, tout est rangé. */}
      {aide.length ? <p className="vrm-mp-offre-aide" data-mp-aide="">{aide}</p> : null}
      {plancher || puceMini ? <Pourquoi attrs={{ 'data-mp-offre-detail': '' }}><div className="vrm-mp-offre-puces">{plancher}{puceMini}</div></Pourquoi> : null}
      {gestes}
    </section>
  );
}
export default CarteOffre;
