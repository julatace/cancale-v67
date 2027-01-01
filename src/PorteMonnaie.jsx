// ═══════════════════════════════════════════════════════════════════════════
// COMPTA · PORTE-MONNAIE VINTED — une ligne par compte (4 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// Le solde LU (disponible · en attente) de chaque compte, avec la date de
// lecture ; « — » pour un compte jamais lu ; les comptes écartés nommés à part ;
// les virements vers la banque quand le relevé les donne. La règle :
// src/porteMonnaie.js. Rien n'est déduit des ventes.
import React from 'react';
import { localeCourante, tr } from './i18n/index.js';
import { precompteCommence, apresCotisations } from './urssafPrecompte.js';

const eur = (v) => (v == null ? '—' : v.toLocaleString(localeCourante(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €');
const ilYa = (t, maintenant = Date.now()) => { if (!t) return ''; const m = Math.max(0, Math.round((maintenant - t) / 60000)); return m < 60 ? `il y a ${m} min` : m < 48 * 60 ? `il y a ${Math.round(m / 60)} h` : `il y a ${Math.round(m / 1440)} j`; };
const jour = (t) => new Date(t).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' });

export default function PorteMonnaie({ pm, ligne = null }) {
  if (!pm || pm.etat === 'encours') return <div className="vrm-pm" data-pm="encours"><div className="vrm-pm-vide">…</div></div>;
  if (pm.etat === 'passu') return <div className="vrm-pm" data-pm="passu"><div className="vrm-pm-vide">—</div></div>;
  const T = pm.total;
  const dedans = pm.lignes.filter((l) => !l.exclu && !l.devise);   // autre devise : nommée en note, hors liste et hors total
  const partiel = T.lus < T.sur, couv = partiel ? tr('v4.pm.surComptes', { n: T.lus, m: T.sur }) : '';   // (31 déc.) jamais lu, ou lu il y a sept jours ou plus : hors du total, dit
  return (
    <div className="vrm-pm" data-pm="lu" data-pm-dispo={T.dispo == null ? '' : String(T.dispo)} data-pm-attente={T.attente == null ? '' : String(T.attente)} data-pm-manque={T.manque.join(',')}>
      <div className="vrm-pm-total">
        <span className="vrm-pm-case"><small>{[tr('pm.dispo'), couv].filter(Boolean).join(' · ')}</small><b data-pm-total="dispo">{eur(T.dispo)}</b></span>
        <span className="vrm-pm-case"><small>{[tr('pm.attente'), couv].filter(Boolean).join(' · ')}</small><b data-pm-total="attente">{eur(T.attente)}</b></span>
      </div>
      {/* (31 déc., cotisations 2027) « En attente » est avant les cotisations, « Disponible » après : dit, jamais recalculé. */}
      {precompteCommence() ? <div className="vrm-pm-note" data-pm-cotis="">{tr('upc.pm.attente')} {tr('upc.pm.dispo')}</div> : null}
      <ul className="vrm-pm-liste">
        {dedans.map((l) => (
          <li key={l.uid} className="vrm-pm-ligne" data-pm-compte={l.uid} data-pm-jamais={l.jamais ? '1' : undefined} data-pm-vieux={l.vieux ? '1' : undefined} data-pm-ancien={l.ancien ? '1' : undefined}>
            <span className="vrm-pm-nom">{l.nom}<small className={'vrm-pm-quand' + (l.vieux ? ' is-vieux' : '')}>{l.jamais ? 'jamais lu' : l.ancien ? tr('pm.pasCompte', { quand: ilYa(l.at) }) : (l.vieux ? `à confirmer · ${ilYa(l.at)}` : ilYa(l.at))}</small></span>
            <span className="vrm-pm-val" data-pm-val="dispo">{eur(l.dispo)}</span>
            <span className="vrm-pm-val is-gris" data-pm-val="attente">{eur(l.attente)}{(() => { const n = l.vieux ? null : apresCotisations([l], ligne); return n ? <small className="vrm-pm-quand" data-pm-apres={n.c}>{tr('cot.apres', { x: eur(n.c / 100) })}</small> : null; })()}</span>
          </li>
        ))}
      </ul>
      {T.exclus.length > 0 && <div className="vrm-pm-note" data-pm-exclus={T.exclus.join(',')}>Hors total : {T.exclus.join(', ')}</div>}
      {(T.autreDevise || []).length > 0 && <div className="vrm-pm-note" data-pm-devise={T.autreDevise.join(',')}>Autre devise, hors total : {T.autreDevise.join(', ')}</div>}
      {pm.virements.length > 0 && (
        <details className="vrm-pm-virements" data-pm-virements={pm.virements.length}>
          <summary>Virements vers ta banque<span className="vrm-pm-n">{pm.virements.length}</span></summary>
          <ul className="vrm-pm-liste">
            {pm.virements.slice(0, 24).map((v, i) => (
              <li key={v.uid + i} className="vrm-pm-ligne" data-pm-virement={v.uid}>
                <span className="vrm-pm-nom">{v.nom}<small className="vrm-pm-quand">{jour(v.date)}{v.enCours ? ' · en cours' : ''}</small></span>
                <span className="vrm-pm-val">{eur(v.montant)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
