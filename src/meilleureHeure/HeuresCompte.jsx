// ── src/meilleureHeure/HeuresCompte.jsx — LES MEILLEURES HEURES D'UN COMPTE (23 déc., idée 2 de « Les 8 ») ─────────────
// Une ligne sous l'intertitre de chaque compte de « À republier » : « Ventes surtout le dimanche, 18 h–21 h » et la couverture
// (« sur 64 ventes datées à l'heure »). La règle : ./meilleureHeure.js (`meilleureHeureCompte` : ventes PROUVÉES de CE
// compte, datées au jour de la vente, heure de Paris, 30 au moins). Pas assez ⇒ « pas assez de ventes pour conclure » ;
// pas su ⇒ « — » et pourquoi. Une SUGGESTION : rien ne se programme d'ici (l'heure se choisit dans l'atelier du panneau,
// « Programmer à … », qui propose ce même moment). Tout le texte par tr() (5 langues, clés `mhc.*`).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Pourquoi } from '../natif/Actions.jsx';

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

export function texteHeures(r) {
  if (!r || r.etat === 'passu') return tr('mhc.passu');
  if (r.etat === 'aucune') return tr('mhc.aucune');
  if (r.etat === 'peu') return tr('mhc.peu');
  if (r.etat === 'plat') return tr('mhc.plat');
  if (r.etat === 'ok') return tr('mhc.phrase', { jour: tr('mh.jour.' + JOURS[r.jour]), debut: r.debut, fin: r.fin % 24 });
  return '';
}

export function HeuresCompte({ r }) {
  if (r === undefined || (r && r.etat === 'encours')) return null;
  const etat = !r ? 'passu' : r.etat;
  const n = r && Number.isFinite(r.n) ? r.n : null;
  const couv = etat === 'peu' ? tr('mhc.couvPeu', { n, seuil: r.seuil }) : (etat === 'ok' || etat === 'plat') && n != null ? tr('mhc.couv', { n }) : '';
  return (
    <div className="n-mhc" data-mhc={etat} data-mhc-compte={r && r.uid ? r.uid : ''} data-mhc-n={n == null ? '' : String(n)}
      data-mhc-jour={etat === 'ok' ? String(r.jour) : undefined} data-mhc-debut={etat === 'ok' ? String(r.debut) : undefined}>
      <span className="n-mhc-texte"><span className="n-mhc-phrase">{texteHeures(r)}</span>{couv ? <span className="n-mhc-couv" data-mhc-couverture="">{couv}</span> : null}</span>
      <Pourquoi attrs={{ 'data-mhc-pourquoi': '' }}>{tr('mhc.pourquoi')}</Pourquoi>
    </div>
  );
}
