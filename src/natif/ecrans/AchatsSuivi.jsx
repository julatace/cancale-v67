// ── src/natif/ecrans/AchatsSuivi.jsx — la fenêtre « Suivi du colis » d'un achat (2 déc., lot achats-kops) ─────────────────
// Julien (captures de Kops) : photo et titre, le statut, une carte transporteur (logo, nom, n° de suivi, copier, « Suivre »),
// le code de retrait, puis la FRISE des événements du transporteur, du plus récent au plus ancien, et un bouton pour rafraîchir.
// Ce qui est montré : ce que VRM a DÉJÀ rangé (le suivi Vinted de SA transaction, la lecture du transporteur de SON n°),
// lu à l'ouverture par `lireFrise(l)` (deux lignes projetées) — jamais un événement inventé. Rien de lu ⇒ « — » et, sous
// « Pourquoi ? », le geste qui complète (ouvrir la commande sur Vinted : l'extension range ce que la page reçoit).
// Le lien « Suivre » est l'adresse PUBLIQUE de suivi du transporteur, ouverte seulement par SON toucher.
// (2 déc., lot frise-transporteur) Le même moment dit par Vinted et par le transporteur n'est montré qu'UNE fois
// (`friseSuivi`), et « Pourquoi ? » dit d'où viennent les étapes (`sourcesDeFrise`) : Vinted (« Suivre le colis ») et/ou
// le transporteur, lu par VRM sur son suivi public par le n° de suivi, avec la date de chaque lecture. Sans n° connu, il
// le dit : c'est le n° (lu chez Vinted) qui permet de lire le transporteur — jamais un titre.
import React from 'react';
import { tr, localeCourante } from '../../i18n/index.js';
import { Feuille } from '../Feuille.jsx';
import { Vignette } from '../Rangee.jsx';
import { Pourquoi } from '../Actions.jsx';
import { friseSuivi, sourcesDeFrise } from '../../achatsKops.js';
import { AnneauDelai, CopierCode } from './AchatsPieces.jsx';
import { ConfirmerAchat, achatAConfirmerIci } from '../../agir/ConfirmerAchat.jsx';
import { RetourAFaire } from '../RetourAFaire.jsx';
import { ArriveA } from '../ArriveA.jsx';
// (19 déc.) Plans sur un appareil Apple, sinon Google Maps — lu une fois.

const quand = (ms) => { try { return new Date(ms).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return ''; } };

export function FenetreSuivi({ ligne: l, lireFrise = null, onFermer, onCode = null, Icon = null }) {
  const [lu, setLu] = React.useState(undefined);            // undefined : en cours · null : pas su · { vinted, transporteur }
  const [tour, setTour] = React.useState(0);
  const [copie, setCopie] = React.useState(false);
  // (29 déc., revue colis) `lireFrise` est recréée à chaque rendu de Comptabilite : gardée dans une réf, elle ne relance plus
  // la lecture (frise vidée, 2 lectures réseau) à chaque rendu — seulement pour une autre ligne ou « Relire » (`tour`).
  const lireRef = React.useRef(lireFrise); lireRef.current = lireFrise;
  const aLecteur = !!lireFrise;
  React.useEffect(() => {
    let vivant = true;
    if (!l || !lireRef.current) { setLu(null); return undefined; }
    setLu(undefined);
    Promise.resolve().then(() => lireRef.current(l, { frais: tour > 0 })).then((r) => { if (vivant) setLu(r || null); }).catch(() => { if (vivant) setLu(null); });
    return () => { vivant = false; };
  }, [l && l.cle, aLecteur, tour]);
  if (!l) return null;
  const evs = lu ? friseSuivi(lu) : [];
  const src = sourcesDeFrise(evs);
  const nomT = (l.transporteur && l.transporteur.nom) || tr('ak.frise.leTransporteur');
  const dit = (ms) => (Number.isFinite(ms) ? quand(ms) : '—');
  const pourquoiSources = !evs.length ? '' : [
    src.vinted && src.transporteur ? tr('ak.frise.sources.les2', { transporteur: nomT, v: dit(lu.luVinted), t: dit(lu.luTransporteur) })
      : src.transporteur ? tr('ak.frise.sources.transporteur', { transporteur: nomT, t: dit(lu.luTransporteur) })
      : tr('ak.frise.sources.vinted', { v: dit(lu.luVinted) }),
    src.communs ? tr('ak.frise.sources.communs', { n: String(src.communs) }) : '',
    !src.transporteur ? tr(l.suivi ? 'ak.frise.sources.transpPasLu' : 'ak.frise.sansNumero') : '',
  ].filter(Boolean).join(' ');
  const ic = (n, t = 18) => (Icon ? <Icon name={n} size={t}/> : null);
  const copier = async () => { try { await navigator.clipboard.writeText(l.suivi.n); setCopie(true); setTimeout(() => setCopie(false), 1500); } catch (_) {} };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr("ak.suivi.titre")} attrs={{ 'data-ak-suivi': l.cle }}>
      <div className="ak-suivi">
        <div className="ak-suivi-tete">
          <Vignette src={l.photo || ''} alt="" taille={56}/>
          <div className="ak-suivi-tete-texte">
            <span className="ak-suivi-titre">{l.titre || tr('tableau.sansTitre')}</span>
            <span className="ak-suivi-sous">{[l.prix, l.vendeur].filter(Boolean).join(' · ')}</span>
          </div>
          <span className="n-tt-etiquette" data-tt-ton={l.statut === 'retirer' ? 'accent' : 'neutre'} data-ak-suivi-statut={l.onglet || ''}>{tr('ak.onglet.' + (l.onglet || 'averifier'))}</span>
        </div>

        {/* (19 déc.) Le transporteur s'écrit UNE fois : la carte du suivi seulement s'il y a un n° (jamais une carte « — » seule),
            et « Arrive à » ne le redit pas alors. Sans n°, c'est « Arrive à » qui le porte. */}
        {l.suivi ? <div className="ak-carte" data-ak-carte-transporteur={(l.transporteur && l.transporteur.cle) || ''}>
          <span className="ak-carte-logo" aria-hidden="true">{l.transporteur && l.transporteur.logo ? l.transporteur.logo : ic('truck', 20)}</span>
          <span className="ak-carte-texte">
            {l.transporteur && l.transporteur.nom && !l.transporteur.raison ? <span className="ak-carte-nom">{l.transporteur.nom}</span> : null}
            <span className="ak-carte-n" data-ak-suivi-n={l.suivi ? l.suivi.n : ''}>{l.suivi ? l.suivi.n : '—'}</span>
          </span>
          {l.suivi ? <button type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone" data-ak-copier-suivi="" aria-label={tr('tableau.copierSuivi', { n: l.suivi.n })} title={copie ? tr('tableau.copie') : tr('tableau.copierSuivi', { n: l.suivi.n })} onClick={copier}>{ic(copie ? 'check' : 'copy', 18)}</button> : null}
          {l.suivi && l.suivi.lien && l.suivi.lien.url ? <a className="ak-suivre" href={l.suivi.lien.url} target="_blank" rel="noreferrer noopener" data-ak-suivre="">{ic('sortir', 16)}<span>{tr('ak.suivre')}</span></a> : null}
        </div> : null}

        {/* (19 déc.) « Arrive à » : le point de CET achat, lu avec SON n° de suivi (src/destinationAchat.js) — « — » si la ligne ne le porte pas.
            À retirer, le code et le QR restent dans la carte du code (un même chiffre n'est jamais écrit deux fois), le point dans la case. */}
        {/* (21 déc., ext. `kopsretours`) « Retour à faire avant le … » et le litige de CET achat (par SON n°). */}
        {l.retourAF || l.litigeOutil ? <RetourAFaire c={l.retourAF || null} litige={l.litigeOutil || null} onOuvrir={l.ouvrirRetour && l.ouvrirRetour.current ? (c) => l.ouvrirRetour.current(c) : null} onParti={(l.ouvrirRetour && l.ouvrirRetour.parti) || null} Icon={Icon} attrs={{ 'data-ak-retour-af': l.cle }}/> : null}
        {achatAConfirmerIci(l) ? <ConfirmerAchat key={String(l.cle)} l={l}/> : null}
        <ArriveA d={!('destination' in l) ? null : l.destination && l.destination.connu && l.statut === 'retirer' ? { ...l.destination, code: '', qr: '' } : l.destination} geste={l.gesteDest || null}
          sansTransporteur={!!l.suivi} Icon={Icon} logo={!l.suivi && l.transporteur && l.transporteur.logo && !l.transporteur.raison ? l.transporteur.logo : null} nomTransporteur={!l.suivi && l.transporteur && !l.transporteur.raison ? (l.transporteur.nom || '') : ''} attrs={{ 'data-ak-arrive-a': l.cle }} via={l.via || ''} infos={l.outilInfos || null}/>

        {l.statut === 'retirer' ? (
          <div className="ak-carte ak-carte-code" data-ak-carte-code={l.code ? '1' : '0'}>
            <span className="ak-carte-texte">
              <span className="ak-carte-libelle">{tr('tableau.col.code')}</span>
              {l.code ? <CopierCode code={l.code} grand/> : <span className="ak-code-vide" data-ak-code-vide="">—</span>}
              {l.point && !(l.destination && l.destination.connu) ? <span className="ak-carte-point">{[l.point.nom, l.point.adresse].filter(Boolean).join(' · ')}</span> : null}
            </span>
            <AnneauDelai d={l.delai}/>
            {l.qr && onCode ? <button type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone" data-ak-qr="" aria-label={tr('ak.voirQr')} title={tr('ak.voirQr')} onClick={() => onCode(l)}>{ic('qr', 20)}</button> : null}
          </div>
        ) : null}

        <div className="ak-frise-tete">
          <span className="ak-frise-titre">{tr('ak.frise')}</span>
          {lu && lu.aucuneSource ? null : <button type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone" data-ak-rafraichir="" aria-label={tr('tableau.rafraichir')} title={tr('tableau.rafraichir')}
            disabled={lu === undefined} aria-busy={lu === undefined ? 'true' : undefined} onClick={() => setTour((t) => t + 1)}>{ic('sync', 18)}</button>}
        </div>
        {lu === undefined ? <div className="ak-frise-attente" data-ak-frise="lecture" aria-busy="true"><span className="n-os"/><span className="n-os"/><span className="n-os"/></div>
          : !evs.length ? (
            <div className="ak-frise-vide" data-ak-frise={lu === null ? 'passu' : 'vide'}>
              <ol className="ak-frise">
                {['ak.etape.expedie', 'ak.etape.transit', 'ak.etape.point'].map((k) => <li key={k} className="ak-ev" data-ak-ev-connu="0"><span className="ak-ev-point" aria-hidden="true"/><span className="ak-ev-texte"><span className="ak-ev-libelle">{tr(k)}</span><span className="ak-ev-quand">—</span></span></li>)}
              </ol>
              <Pourquoi attrs={{ 'data-ak-pourquoi': '', 'data-ak-sources': lu === null ? 'passu' : l.suivi ? 'aucune' : 'sans-numero' }}>{lu === null ? tr('ak.frise.passu') : [tr('ak.frise.completer'), l.suivi ? '' : tr('ak.frise.sansNumero')].filter(Boolean).join(' ')}</Pourquoi>
            </div>
          ) : (
            <>
            <ol className="ak-frise" data-ak-frise="lu" data-ak-frise-n={String(evs.length)}>
              {evs.map((e, i) => (
                <li key={e.cle} className="ak-ev" data-ak-ev={e.source} data-ak-ev-sources={(e.sources || [e.source]).join(' ')} data-ak-ev-premier={i === 0 ? '1' : undefined} data-ak-ev-ms={String(e.ms)}>
                  <span className="ak-ev-point" aria-hidden="true"/>
                  <span className="ak-ev-texte">
                    <span className="ak-ev-libelle">{e.libelle || e.code}</span>
                    <span className="ak-ev-quand">{[quand(e.ms), e.lieu].filter(Boolean).join(' · ')}</span>
                  </span>
                </li>
              ))}
            </ol>
            <Pourquoi attrs={{ 'data-ak-pourquoi': 'sources', 'data-ak-sources': src.vinted && src.transporteur ? 'les2' : src.transporteur ? 'transporteur' : 'vinted', 'data-ak-communs': String(src.communs) }}>{pourquoiSources}</Pourquoi>
            </>
          )}
      </div>
    </Feuille>
  );
}
export default FenetreSuivi;
