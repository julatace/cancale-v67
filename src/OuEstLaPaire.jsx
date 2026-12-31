// ── src/OuEstLaPaire.jsx — « Où est-elle ? » : le N° et sa place, en très grand (1er déc., lot ou-est-la-paire) ──────────
// Une feuille, ouverte d'UN toucher depuis la pop-up d'une vente, la ligne de la vente ou sa fiche (`demanderOuEst`,
// src/ouEstLaPaire.js). Le N° énorme, le meuble, la rangée et la case en grands chiffres, la phrase courte (« tout en
// haut, case 3 depuis la gauche »), le mini-plan du meuble avec SA case allumée, et « Voir dans le Stock » (la surbrillance
// du Stock : l'écran Stock s'ouvre sur ce N°, `locate`). « Pas rangée » se dit avec sa raison, jamais une case devinée.
// Aucune règle ici : la réponse vient de `ouEstLaPaire` (la place de « la paire à sortir », par le N° — jamais un titre).
// Retour (iPhone / Android), Échap et × ferment (`FermeAuRetourUi`). Rien n'est écrit.
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from './i18n/index.js';
import { FermeAuRetourUi } from './ui/retour.jsx';
import { ouEstLaPaire } from './ouEstLaPaire.js';
import './natif/ou-est.css';
import { verrouillerDefilement } from './verrouDefilement.js';

function Plan({ plan }) {
  if (!plan) return null;
  return (
    <div className="n-oe-plan" role="img" aria-label={tr('oe.plan')} data-oe-plan={plan.lignes.length + 'x' + plan.cols.length}
      style={{ gridTemplateColumns: `repeat(${plan.cols.length}, minmax(0, 1fr))` }}>
      {plan.lignes.flatMap((l) => l.cases.map((c) => <i key={l.r + '-' + c.c} data-oe-case={c.etat} data-r={c.r} data-c={c.c}/>))}
    </div>
  );
}

export function FeuilleOuEst({ r, titre = '', photo = '', Photo = null, Icon = null, onFermer, onStock = null }) {
  const fermer = React.useRef(onFermer); fermer.current = onFermer;
  const fermerMaintenant = React.useCallback(() => { if (fermer.current) fermer.current(); }, []);
  React.useEffect(() => verrouillerDefilement(document.documentElement), []);   // (30 déc.) le verrou COMPTÉ (src/verrouDefilement.js)
  const boutonFermer = React.useRef(null);
  React.useEffect(() => { try { boutonFermer.current && boutonFermer.current.focus({ preventScroll: true }); } catch (_) { /* rien */ } }, []);
  const L = r.lieu;
  const raison = !L ? (r.raison === 'rienRange' ? tr('oe.rienRange') : (r.raison === 'pasRange' ? tr('oe.inconnu.pasRange', { num: r.num }) : tr('sortir.inconnu.' + r.raison, { num: r.num }))) : '';
  const corps = (
    <div className="n-oe-voile" data-oe-voile="" data-noswipe="1" onClick={(e) => { if (e.target === e.currentTarget) fermerMaintenant(); }}>
      <FermeAuRetourUi fermer={fermerMaintenant}/>
      <div className="n-oe" role="dialog" aria-modal="true" aria-label={r.num ? tr('oe.dialogue', { num: r.num }) : tr('oe.bouton')}
        data-oe="" data-oe-num={r.num} data-oe-etat={L ? 'range' : r.raison} data-oe-meuble={L ? L.meubleId : ''} data-oe-rangee={L ? String(L.rangee) : ''} data-oe-colonne={L ? String(L.colonne) : ''}>
        <header className="n-oe-tete">
          {/* La photo passe par le chemin des photos Vinted de l'app (`PhotoVinted`) ; sans lui, aucune image. */}
          {photo && Photo ? <Photo className="n-oe-photo" src={photo} alt="" loading="lazy" decoding="async"/> : null}
          <span className="n-oe-titre">{titre}</span>
          <button type="button" ref={boutonFermer} className="sb-rond n-oe-fermer" data-oe-fermer="" aria-label={tr('oe.fermer')} title={tr('oe.fermer')} onClick={fermerMaintenant}>
            {Icon ? <Icon name="close" size={20}/> : '×'}
          </button>
        </header>
        {r.num ? <div className="n-oe-num" data-oe-grand="" aria-hidden="true"><span className="n-oe-num-pre">{tr('natif.plaque.prefixe')}</span><span className="n-oe-num-n">{r.num}</span></div> : null}
        {L ? (
          <section className="n-oe-lieu" data-oe-lieu="">
            <p className="n-oe-meuble">{Icon ? <Icon name="home" size={20}/> : null}<span>{L.nom || tr('sortir.meuble')}</span></p>
            <div className="n-oe-tuiles">
              {L.pile ? <>
                <div className="n-oe-tuile"><span>{tr('oe.colonne')}</span><b data-oe-v="colonne">{L.colonne}</b></div>
                <div className="n-oe-tuile"><span>{tr('oe.boite')}</span><b data-oe-v="boite">{L.depuisBas}</b><small>{tr('oe.depuisBas')}</small></div>
              </> : <>
                <div className="n-oe-tuile"><span>{tr('oe.rangee')}</span><b data-oe-v="rangee">{L.rangee}</b></div>
                <div className="n-oe-tuile"><span>{tr('oe.case')}</span><b data-oe-v="case">{L.colonne}</b></div>
              </>}
            </div>
            <Plan plan={r.plan}/>
          </section>
        ) : (
          <section className="n-oe-lieu is-inconnu" data-oe-inconnu={r.raison}>
            <p className="n-oe-meuble"><span>{tr('oe.pasRangee')}</span></p>
            <p className="n-oe-aide">{raison}</p>
          </section>
        )}
        {onStock && r.num && r.raison !== 'doublon' ? (
          <footer className="n-oe-pied">
            <button type="button" className="sb-touche n-oe-stock" data-oe-stock="" onClick={() => { fermerMaintenant(); onStock(r.num); }}>
              {Icon ? <Icon name="home" size={18}/> : null}<span>{L ? tr('oe.voirStock') : tr('oe.ranger')}</span>
            </button>
          </footer>
        ) : null}
      </div>
    </div>
  );
  return typeof document !== 'undefined' ? createPortal(corps, document.body) : corps;
}

// La feuille chargée à la demande (src/OuEstLaPaireHote.jsx) : `d` = { num, titre, photo } ; `lire()` rend
// { slots, meubles, doublons } (lus à l'ouverture : la place la plus fraîche) ; `cle` : l'identité des N° (`cleNum`).
export default function FeuilleOuEstLue({ d, lire, cle, Photo = null, Icon = null, onStock = null, onFermer }) {
  const r = React.useMemo(() => {
    let s = {}; try { s = (lire && lire()) || {}; } catch (_) { s = {}; }
    return ouEstLaPaire(d.num, { ...s, ...(cle ? { cle } : {}) });
  }, [d, lire, cle]);
  return <FeuilleOuEst r={r} titre={d.titre} photo={d.photo} Photo={Photo} Icon={Icon} onStock={onStock} onFermer={onFermer}/>;
}
