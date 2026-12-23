// ════════════════════════════════════════════════════════════════════════════
//  « SEUIL DE TVA » — la jauge et l'alerte, à côté des factures (10 nov., lot T)
// ════════════════════════════════════════════════════════════════════════════
// La règle : src/seuilTvaFacture.js (`alerteSeuilTva`, sur `jaugeSeuils` de
// src/microEntreprise.js — la même jauge que Comptabilité). Ici, seulement
// l'affichage :
//   · une jauge du CA de l'année face au seuil de franchise (85 000 € en 2026) ;
//   · une alerte AMBRE à 80 % puis au dépassement, avec ce que ça change, et
//     LA porte : « Mon régime de TVA » ouvre « Ma facture » sur ce champ ;
//   · rien sur un « pas su » (pas de ligne publiée, fiche illisible) ;
//   · déjà en TVA (classique ou marge) : une ligne neutre, aucune alerte.
// Chargé à la demande depuis Comptabilité → Factures (src/ecrans/Compta.jsx).
import React from 'react';
import './facture-tva.css';
import { useLigneUrssaf, useProfilFiscal } from './App.jsx';
import { useFicheFacturation, FicheFacturation } from './FacturePro.jsx';
import { alerteSeuilTva, phrasesSeuilTva } from './seuilTvaFacture.js';
import { tr, localeCourante } from './i18n/index.js';
import { BoutonBase } from './composants/Bouton.jsx';   // (20 nov.) le bouton natif (src/natif/Bouton.jsx) par son relais

const eur = (n) => `${Math.round(Number(n) || 0).toLocaleString(localeCourante()).replace(/ | /g, ' ')} €`;
const pct = (p) => `${String(Math.floor(p))} %`;

export default function SeuilTvaFactures({ deps }) {
  const ligne = useLigneUrssaf();
  const pf = useProfilFiscal();
  const cfg = useFicheFacturation(deps);
  const [ouvrir, setOuvrir] = React.useState(false);
  const activite = pf && pf.activite === 'services' ? 'services' : 'vente';
  const regime = cfg === undefined ? undefined : cfg === null ? null : String(cfg.tva_regime || '');
  const a = React.useMemo(() => alerteSeuilTva({ ligne, activite, regime }), [ligne, activite, regime]);
  if (!a) return null;                                   // pas su : on se tait (§5)
  const p = phrasesSeuilTva(a);
  const am = a.partiel ? 'au moins ' : '';
  return (
    <section className={`vrm-stva${a.alerte ? ' is-alerte' : ''}`} data-seuil-tva={a.etat} data-seuil-tva-alerte={a.alerte || ''}
      data-seuil-tva-ca={String(a.ca)} data-seuil-tva-partiel={a.partiel ? '1' : ''} data-seuil-tva-regime={a.regimeSu ? (a.regime || 'aucun') : 'passu'}
      aria-label={tr('td.seuilTva')}>
      {/* (2 déc., lot argent-v2 — « pas assez de graphisme ») Un anneau (la part du seuil), le chiffre en grand, ce qui reste ;
          aucune phrase au premier niveau hors alerte. Mêmes données (alerteSeuilTva), mêmes data-*. */}
      <div className="vrm-stva-corps">
        <span className="vrm-stva-anneau" role="meter" aria-valuemin={0} aria-valuemax={a.majore} aria-valuenow={Math.round(a.ca)} aria-label={`${am}${eur(a.ca)} / ${eur(a.seuil)}`}
          data-seuil-tva-pct={String(Math.floor(a.pct))}>
          <svg viewBox="0 0 64 64" aria-hidden="true"><circle className="vrm-stva-anneau-fond" cx="32" cy="32" r="27"/><circle className="vrm-stva-anneau-plein" cx="32" cy="32" r="27" pathLength="100" strokeDasharray={`${Math.max(0.5, Math.min(100, (a.ca / a.seuil) * 100))} 100`} transform="rotate(-90 32 32)"/></svg>
          <b>{tr('ars.tva.pct', { p: String(Math.floor(a.pct)) })}</b>
        </span>
        <span className="vrm-stva-chiffres">
          <span className="vrm-stva-titre">{tr('ars.tva.titre', { annee: String(a.annee) })}</span>
          <span className="vrm-stva-chiffre">{a.partiel ? <small>{tr('ars.tva.auMoins')} </small> : null}<b>{eur(a.ca)}</b> <small>/ {eur(a.seuil)}</small></span>
          {a.alerte ? null : <span className="vrm-stva-calme" data-seuil-tva-texte="">{a.assujetti ? tr('ars.tva.deja') : a.etat === 'ok' ? tr(a.partiel ? 'ars.tva.resteAuPlus' : 'ars.tva.reste', { v: eur(a.reste) }) : a.etat === 'proche' ? tr('ars.tva.pct', { p: String(Math.floor(a.pct)) }) : p.titre}</span>}
        </span>
      </div>
      {a.alerte ? (
        <div className="vrm-stva-alerte" role="status" data-seuil-tva-texte="">
          <b>{a.partiel && a.etat === 'proche' ? `Tu factures sans TVA : au moins ${pct(a.pct)} du seuil.` : p.titre}</b>
          <span>{p.change}</span>
          {p.plus ? <span>{p.plus}</span> : null}
          {a.regime === '' ? <span data-seuil-tva-pas-choisi="">Ton régime de TVA n'est pas encore choisi.</span> : null}
          <BoutonBase variante="secondaire" className="vrm-stva-porte" data-seuil-tva-porte="tva_regime" aria-expanded={ouvrir} onClick={() => setOuvrir((v) => !v)}>
            {ouvrir ? 'Fermer Ma facture' : 'Mon régime de TVA'}
          </BoutonBase>
        </div>
      ) : null}
      <details className="vrm-stva-pourquoi">
        <summary>{tr('natif.pourquoi')}</summary>
        <p>Le chiffre : l'argent reçu de tes plateformes en {a.annee}, comme dans Comptabilité.{a.partiel ? ` C'est un minimum : ${a.raisons.join(' · ')}.` : ''}</p>
        <p>Franchise de TVA, {activite === 'services' ? 'prestations de services' : 'vente de marchandises'} : {eur(a.seuil)}, seuil majoré {eur(a.majore)} (service-public.fr, F21746). Au-dessus de {eur(a.seuil)}, la TVA s'applique au 1er janvier suivant ; au-dessus de {eur(a.majore)}, le jour même.</p>
      </details>
      {ouvrir ? <div className="vrm-stva-fiche" data-seuil-tva-fiche=""><FicheFacturation deps={deps} focus="tva_regime"/></div> : null}
    </section>
  );
}
