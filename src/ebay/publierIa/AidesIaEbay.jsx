// ════════════════════════════════════════════════════════════════════════════
//  « L'IA REMPLIT L'ANNONCE » — LE BLOC DE LA PUBLICATION eBAY (23 déc. 2026, lot ebay-publier-ia)
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 22 h 40) : TOUT ce qui aide à publier sur eBay est fait par l'IA, réservé à Tout VRM 19,99 ; à 9,99
// pendant les annonces IA offertes. Hors offre : visibles, ÉTEINTES, la carte Tout VRM (`BoutonIaHorsOffre`) ; aucune
// version « règles ». Plan ou compteur pas lu : rien n'est dit (§5 « pas su »).
// Le bloc ne lit et n'écrit rien lui-même : le formulaire (src/ecrans/Ebay.jsx) lui passe l'état et les gestes.
// MOUVEMENT (skill animate) — rare (un remplissage par annonce) ⇒ animé ; but : indiquer l'état (l'IA travaille, où elle
// en est) ; outil : transitions CSS ; propriétés : transform + opacity seulement ; courbe : --n-courbe-entree (ease-out
// fort) ; durées ≤ 240 ms ; étapes décalées de 60 ms ; mouvement réduit : fondus seuls.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import Robot from '../../robot/Robot.jsx';
import { Bouton, Glyphe, Pourquoi } from '../../natif/index.js';
import { IaClair } from '../../ia/IaClair.jsx';   // (27 déc.) ce que l'IA fait, dit partout pareil
import { BoutonIaHorsOffre } from '../../abonnement/IaHorsOffre.jsx';
import { tr } from '../../i18n/index.js';
import { aidesActives } from './porte.js';
import { champsDe, SCHEMAS } from './mesures.js';
import { NePlusDemander } from '../../enAttente/QuestionPrix.jsx';
import './publier-ia.css';

const ETAPES = ['photos', 'texte', 'recherche', 'categorie', 'lecture', 'details'];
const eur = (c) => (Number.isFinite(c) ? (c / 100).toFixed(2).replace('.', ',') + ' €' : '—');
const nomChamp = (k) => (k.startsWith('asp:') ? k.slice(4) : k.startsWith('mes:') ? tr('epia.mes.' + k.slice(4)) : tr('epia.champ.' + k));

function SchemaMesures({ forme, actif }) {
  const s = SCHEMAS[forme];
  if (!s) return null;
  return (
    <svg className="epia-schema" viewBox="0 0 100 100" aria-hidden="true" data-epia-schema={forme}>
      <path d={s.contour} className="epia-schema-contour"/>
      {Object.entries(s.traits).map(([trait, [x1, y1, x2, y2]]) => (
        <line key={trait} x1={x1} y1={y1} x2={x2} y2={y2} className={'epia-schema-trait' + (actif === trait ? ' is-actif' : '')}/>))}
    </svg>);
}

export default function AidesIaEbay({
  porte, reste = null, travail = { etat: 'repos' }, onLancer, etatEbay = null,
  mesures = null, onMesure, photos = null, onVerifierPhotos, recevras = null,
  prixQ = null, onOuiPrix, nePlus = false, onNePlus = null, onSemblable = null, onPlusieurs = null, voix = null, onVoix = null, onModele = null,
}) {
  const [mesActive, setMesActive] = React.useState('');
  if (porte === 'pas-su' || !porte) return null;
  if (!aidesActives(porte)) {
    return (
      <section className="epia is-hors-offre" data-epia="hors-offre" aria-labelledby="epia-titre">
        <div className="epia-tete">
          <span className="epia-robot" aria-hidden="true"><Robot attitude="pose" taille={28}/></span>
          <div className="epia-tete-txt"><p className="epia-titre" id="epia-titre">{tr('epia.titre')}</p>
            <p className="epia-sous" data-epia-liste-eteinte="">{tr('epia.horsOffre.liste')}</p></div>
        </div>
        <BoutonIaHorsOffre ecran="ebay-publier" large/>
      </section>);
  }
  const enCours = travail.etat === 'encours';
  const fini = travail.etat === 'fini';
  const b = travail.bilan || null;
  const iEtape = Math.max(0, ETAPES.indexOf(travail.etape || 'photos'));
  const forme = mesures && mesures.forme;
  return (
    <section className={'epia' + (enCours ? ' is-encours' : '')} data-epia={travail.etat} data-epia-porte={porte} aria-labelledby="epia-titre" aria-busy={enCours ? 'true' : undefined}>
      <div className="epia-tete">
        <span className="epia-robot" aria-hidden="true" data-epia-robot={enCours ? 'lit' : fini ? 'bien' : 'pose'}><Robot attitude={enCours ? 'lit' : fini ? 'bien' : 'pose'} taille={28}/></span>
        <div className="epia-tete-txt">
          <p className="epia-titre" id="epia-titre">{tr('epia.titre')}</p>
          <p className="epia-sous">{porte === 'offertes' && reste != null ? tr('epia.offertes', { n: String(reste) }) : tr('epia.sous')}</p>
        </div>
        <Bouton variante="teinte" taille="compact" icone={<Glyphe nom="spark" taille={16}/>} chargement={enCours} onClick={() => { onLancer(); return ''; }}
          attrs={{ 'data-epia-lancer': '' }}>{fini || travail.etat === 'echec' ? tr('epia.refaire') : tr('epia.remplir')}</Bouton>
      </div>

      {travail.etat !== 'echec' ? <IaClair lieu="annonce"/> : null}
      {enCours ? (
        <ol className="epia-etapes" role="status" aria-live="polite">
          {ETAPES.slice(0, iEtape + 1).map((e, k) => (
            <li key={e} className={'epia-etape' + (k === iEtape ? ' is-courante' : ' is-faite')} style={{ '--i': k }} data-epia-etape={e}>
              <span className="epia-etape-signe" aria-hidden="true">{k === iEtape ? null : <Glyphe nom="check" taille={12}/>}</span>
              <span>{tr('epia.etape.' + e)}</span>
            </li>))}
        </ol>) : null}

      {fini && b ? (
        <div className="epia-bilan" role="status" data-epia-remplis={String(b.remplis)} data-epia-averifier={String(b.verifier)}>
          <p className="epia-bilan-ligne"><Glyphe nom="check" taille={14}/>
            <span>{b.remplis ? (b.verifier ? tr('epia.bilan', { n: String(b.remplis), v: String(b.verifier) }) : tr('epia.bilanSur', { n: String(b.remplis) })) : tr('epia.rien')}</span></p>
          {travail.partiel ? <p className="epia-note">{tr('epia.partiel')}</p> : null}
          {b.aVerifier && b.aVerifier.length ? (
            <ul className="epia-averifier" aria-label={tr('epia.aVerifier')}>
              {b.aVerifier.slice(0, 12).map((champ) => <li key={champ} className="epia-puce is-ambre" data-epia-averifier-champ={champ}>{nomChamp(champ)}</li>)}
            </ul>) : null}
        </div>) : null}

      {travail.etat === 'echec' ? (
        <div className="epia-bilan is-echec" role="status" data-epia-echec={travail.raison || 'panne'}>
          <p className="epia-bilan-ligne"><Glyphe nom="alert" taille={14}/><span>{travail.raison === 'epuise' ? tr('epia.echec.epuise') : travail.raison === 'photos' ? tr('epia.echec.photos') : tr('epia.echec')}</span></p>
          <p className="epia-note">{tr('epia.echec.pq')}</p>
        </div>) : null}

      <div className="epia-lignes">
        {etatEbay && etatEbay.label ? (
          <div className="epia-ligne" data-epia-etat-ebay={etatEbay.id || ''}>
            <span className="epia-ligne-lib">{tr('epia.etatEbay')}</span>
            <span className="epia-ligne-val"><b>{etatEbay.label}</b>{etatEbay.definition ? <small data-epia-definition="">{etatEbay.definition}</small> : null}</span>
            {etatEbay.definition ? <Pourquoi>{tr('epia.etatEbay.pq')}</Pourquoi> : null}
          </div>) : null}

        {forme ? (
          <div className="epia-ligne epia-mesures" data-epia-mesures={forme}>
            <span className="epia-ligne-lib">{tr('epia.mesures')}</span>
            <div className="epia-mesures-corps">
              <SchemaMesures forme={forme} actif={mesActive}/>
              <div className="epia-mesures-champs">
                {champsDe(forme).map((ch) => {
                  const v = mesures.valeurs && mesures.valeurs[ch.cle];
                  const av = (mesures.aVerifier || []).includes(ch.cle);
                  return (
                    <label key={ch.cle} className={'epia-mes' + (av ? ' is-verifier' : '')} data-epia-mesure={ch.cle} data-epia-mesure-ia={mesures.ia && mesures.ia.includes(ch.cle) ? '1' : undefined}>
                      <span>{tr('epia.mes.' + ch.cle)}</span>
                      <span className="epia-mes-champ"><input inputMode="decimal" value={v == null ? '' : String(v).replace('.', ',')} onFocus={() => setMesActive(ch.cle)} onBlur={() => setMesActive('')}
                        onChange={(e) => onMesure(ch.cle, e.target.value)} aria-describedby={av ? 'epia-av-' + ch.cle : undefined}/><i>{tr('epia.cm')}</i></span>
                      {av ? <small id={'epia-av-' + ch.cle}>{tr('epia.aVerifier')}</small> : null}
                    </label>);
                })}
              </div>
            </div>
            <Pourquoi>{tr('epia.mesures.pq')}</Pourquoi>
          </div>) : null}

        {photos ? (
          <div className="epia-ligne" data-epia-photos={photos.every((p) => p.ok === true) ? 'ok' : 'points'}>
            <span className="epia-ligne-lib">{tr('epia.photos')}</span>
            {photos.every((p) => p.ok === true) ? <span className="epia-ligne-val"><span className="epia-puce is-vert">{tr('epia.photos.ok')}</span></span> : (
              <ul className="epia-ligne-val epia-photos">
                {photos.map((p, i) => (p.ok === true ? null : (
                  <li key={'photo-' + (i + 1)} data-epia-photo={i}><b>{tr('epia.photos.n', { n: String(i + 1) })}</b> {p.points.map((x) => tr('epia.ph.' + x.cle)).join(' · ')}</li>)))}
              </ul>)}
            <Pourquoi>{tr('epia.photos.pq')}</Pourquoi>
          </div>) : onVerifierPhotos ? (
          <div className="epia-ligne"><span className="epia-ligne-lib">{tr('epia.photos')}</span>
            <button type="button" className="sb-lien" onClick={onVerifierPhotos} data-epia-photos-verifier="">{tr('epia.photos.verifier')}</button></div>) : null}

        {recevras ? (
          <div className="epia-ligne" data-epia-recevras={recevras.etat} data-epia-net={recevras.netC != null ? String(recevras.netC) : undefined}>
            <span className="epia-ligne-lib">{tr('epia.recevras')}</span>
            {recevras.etat === 'ok' ? (
              <span className="epia-ligne-val"><b className="epia-chiffre">{eur(recevras.netC)}</b>
                <small>{tr('epia.recevras.frais', { f: eur(recevras.fraisC) }) + ' · '}{recevras.source === 'lu' ? tr('epia.recevras.lu', { n: String(recevras.n) }) : tr('epia.recevras.grille', { d: recevras.depuis || '' })}{recevras.ht ? ' · ' + tr('epia.recevras.ht') : ''}</small></span>
            ) : <span className="epia-ligne-val epia-tiret">— <small>{recevras.etat === 'sansPrix' ? tr('epia.recevras.sansPrix') : tr('epia.recevras.pasLu')}</small></span>}
            <Pourquoi>{tr('epia.recevras.port')}{recevras.lien ? <> <a href={recevras.lien} target="_blank" rel="noreferrer">{tr('epia.recevras.source')}</a></> : null}</Pourquoi>
          </div>) : null}

        {prixQ && prixQ.etat !== 'sansPrix' ? (
          <div className={'epia-ligne epia-prix' + (prixQ.etat === 'accorde' ? ' is-accorde' : '')} data-epia-prix={prixQ.etat}>
            <span className="epia-ligne-lib">{prixQ.etat === 'accorde' ? tr('epia.prix.accorde') : prixQ.etat === 'poseSeul' ? tr('na.qp.poseParVrm', { prix: (prixQ.prixC / 100).toFixed(2).replace('.', ',').replace(/,00$/, '') }) : prixQ.etat === 'sien' ? tr('epia.prix.sien') : tr('epia.prix.titre')}
              {prixQ.source === 'ventes' || prixQ.source === 'marge' ? <small className="epia-note" data-epia-prix-source={prixQ.source}>{tr('na.qp.' + prixQ.source)}</small> : null}</span>
            <span className="epia-ligne-val"><b className="epia-chiffre">{eur(prixQ.prixC)}</b>
              {prixQ.etat === 'sousPlancher' ? <small className="epia-ambre">{tr('epia.prix.sous', { p: (prixQ.plancherC / 100).toFixed(2).replace('.', ',') })}</small> : null}</span>
            {prixQ.etat === 'aDemander' ? <Bouton variante="teinte" taille="compact" icone={<Glyphe nom="check" taille={16}/>} onClick={() => { onOuiPrix(); return ''; }} attrs={{ 'data-epia-prix-oui': '' }}>{tr('epia.prix.oui')}</Bouton> : null}
          </div>) : null}
        {nePlus && onNePlus ? <NePlusDemander onRepondre={onNePlus}/> : null}
      </div>

      <div className="epia-actions" role="group">
        {onSemblable ? <button type="button" className="epia-action" onClick={onSemblable} data-epia-semblable=""><Glyphe nom="copy" taille={18}/><span>{tr('epia.semblable')}</span></button> : null}
        {onPlusieurs ? <button type="button" className="epia-action" onClick={onPlusieurs} data-epia-plusieurs=""><Glyphe nom="pile" taille={18}/><span>{tr('epia.plusieurs')}</span></button> : null}
        {onVoix ? <button type="button" className={'epia-action' + (voix && voix.ecoute ? ' is-ecoute' : '')} onClick={onVoix} aria-pressed={voix && voix.ecoute ? 'true' : 'false'} data-epia-voix=""><Glyphe nom="mic" taille={18}/><span>{tr('epia.voix')}</span></button> : null}
        {onModele ? <button type="button" className="epia-action" onClick={onModele} data-epia-modele=""><Glyphe nom="gabarit" taille={18}/><span>{tr('epia.modele')}</span></button> : null}
      </div>
      {voix && voix.message ? <p className="epia-note" role="status" data-epia-voix-message="">{voix.message}</p> : null}
    </section>);
}
