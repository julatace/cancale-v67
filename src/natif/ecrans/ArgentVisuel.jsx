// ════════════════════════════════════════════════════════════════════════════
//  ARGENT VISUEL (24 nov., lot visuel-argent — Julien : « toute l'application visuelle », « pas d'un coup en bloc »,
//  « fais quelque chose sans latence »). Des pièces d'AFFICHAGE seulement : chaque nombre arrive calculé par son
//  propriétaire (src/ecrans/Compta.jsx : `valeurChiffre`, `questionsArgent`, `progressionObjectif`, `jaugeSeuils`,
//  `aVenirPour`/`parEtape`) ; rien n'est recalculé ici, rien n'est arrondi autrement.
//    · `AnneauObjectif` : l'anneau du mois vers SON objectif (src/objectifMois.js) ; pas d'objectif ⇒ rien ; pas su ⇒
//      l'anneau en pointillé et « — » (jamais plein, jamais 0) ;
//    · `BarreChiffre` : la petite barre sous un chiffre du mois (part du plus grand des chiffres montrés), hachurée quand
//      le chiffre est un minimum (« au moins ») ; `CouvertureBarre` : la couverture des prix d'achat (k sur n) ;
//    · `JaugesSeuils` : le CA de l'année (daté au VERSEMENT, la ligne publiée) face au plafond micro et au seuil de TVA
//      (repère du seuil majoré) ; pas su ⇒ piste en pointillé, « — » ; minimum ⇒ « au moins », fin hachurée ;
//    · `AVenirCartes` : l'argent à venir, une carte par étape, son médaillon (src/natif/Jeu.jsx `TuilePaire`).
//  Apparition (`useArrive`/`revele`, src/natif/Jeu.jsx) : déjà connu au premier rendu ⇒ rien ne bouge ; arrivé pendant qu'on
//  regarde, et jamais montré dans la session ⇒ une pousse de 160 ms, 15 ms de décalage par élément (≤ 120 ms). Mouvement réduit ⇒ rien.
//  Aucune couleur orange : l'ardoise (`--n-accent`), le vert « fait », la sarcelle, l'encre.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Carte, TIRET, Anneau, TuilePaire } from '../index.js';
import { useArrive, revele, REVELE_PAS, REVELE_MAX } from '../Jeu.jsx';   // l'apparition partagée « sans latence »
import { PlaceGardee } from '../PlaceGardee.jsx';   // (25 nov., chargement propre) la place de « À venir » gardée pendant la lecture
const retard = (i) => Math.min(Math.max(0, i | 0), REVELE_MAX) * REVELE_PAS;
import './argent-visuel.css';

const pctTexte = (p) => (p == null ? TIRET : String(p).replace('.', ',') + ' %');

// L'anneau de l'objectif. `o` : { etat: 'aucun' | 'passu' | 'lu', type, cible, valeur, pct, partiel, atteint }.
export function AnneauObjectif({ o, montant, nombre = (x) => String(x) }) {
  const neuf = useArrive(!!o && o.etat !== 'encours', 'argent-objectif');
  if (!o || o.etat === 'aucun') return null;
  const f = (x) => (o.type === 'ventes' ? nombre(x) : montant(x));
  const su = o.etat === 'lu' && o.pct != null;
  const cible = f(o.cible);
  return (
    <div className="n-agv-obj" data-agv-objectif={su ? 'lu' : 'passu'} data-agv-objectif-pct={su ? String(o.pct) : ''} data-agv-objectif-cible={String(Math.round(Number(o.cible) * 100))}
      data-agv-anime={neuf ? '1' : undefined} style={{ '--n-agv-c': (2 * Math.PI * 28.5).toFixed(2) }}>
      <Anneau valeur={su ? o.pct : null} total={su ? 100 : null} taille={64} epaisseur={7} fait={!!o.atteint}
        centre={su ? <span className="n-agv-obj-pct">{o.pct}<small>%</small></span> : TIRET}
        libelle={su ? tr('agv.objectifAria', { pct: o.pct, cible }) : tr('agv.objectifPasSu')}/>
      <span className="n-agv-obj-txt" aria-hidden="true">
        <span className="n-agv-obj-lib">{o.atteint ? tr('agv.atteint') : tr('agv.objectif')}</span>
        <span className="n-agv-obj-cible">{tr('agv.sur', { cible })}{su && o.partiel ? <span data-arg-couverture="">{' · ' + tr('v4ns.partiel')}</span> : null}</span>
      </span>
    </div>
  );
}

// La petite barre d'un chiffre : `part` 0..1 (null = pas su ⇒ pointillé), `partiel` ⇒ fin hachurée.
export function BarreChiffre({ part, partiel = false, ton = 'accent', neuf = false, rang = 0, attrs = null }) {
  const su = part != null && Number.isFinite(part);
  const p = su ? Math.max(0, Math.min(1, part)) : 0;
  return (
    <span className="n-agv-barre" aria-hidden="true" data-agv-barre-su={su ? '1' : '0'} data-agv-barre-part={su ? p.toFixed(3) : ''} data-agv-partiel={partiel ? '1' : undefined} data-agv-ton={ton} {...(attrs || {})}>
      {su && p > 0 ? <span className={'n-agv-barre-plein' + (neuf ? ' n-agv-pousse' : '')} style={{ width: (Math.max(2, p * 100)).toFixed(1) + '%', ...(neuf ? { animationDelay: retard(rang) + 'ms' } : {}) }}/> : null}
    </span>
  );
}

// La couverture des prix d'achat : k cases pleines sur n (au-delà de 24, une barre continue).
export function CouvertureBarre({ k, n }) {
  if (!(n > 0) || !(k >= 0)) return null;
  return (
    <span className="n-agv-couv" role="img" aria-label={tr('agv.couvAria', { k, n })} data-agv-couv={`${k}/${n}`}>
      {n <= 24 ? Array.from({ length: n }, (_, i) => <i key={'case-' + i} data-plein={i < k ? '1' : undefined}/>)
        : <span className="n-agv-couv-continu"><span style={{ width: ((k / n) * 100).toFixed(1) + '%' }}/></span>}
    </span>
  );
}

// Une jauge de seuil. `pct` = la part de la règle (`position().pct`, déjà arrondie au dixième) ; `marque` = un repère
// (le seuil majoré de TVA), en part du seuil.
function Jauge({ nom, cle, pct, seuil, etat, partiel, marque = null, montant, neuf, rang }) {
  const su = pct != null && Number.isFinite(pct);
  // Avec un repère au-delà du seuil (le majoré), la piste va jusqu'au repère : le seuil est posé à 100 / part %.
  const max = marque ? marque.part : 1;
  const w = su ? Math.min(100, Math.max(0, pct) / max) : 0;
  const etatTxt = etat === 'proche' ? tr('agv.proche') : (etat && etat !== 'ok') ? tr('agv.depasse') : '';
  return (
    <div className="n-agv-jauge" data-agv-jauge={cle} data-agv-jauge-su={su ? '1' : '0'} data-agv-jauge-pct={su ? String(pct) : ''} data-agv-jauge-etat={etat || ''}
      data-agv-jauge-seuil={String(Math.round(seuil * 100))} data-agv-partiel={partiel ? '1' : undefined}
      role="img" aria-label={su ? tr('agv.jaugeAria', { nom, pct: String(pct).replace('.', ','), seuil: montant(seuil) }) : tr('agv.jaugePasSu', { nom })}>
      <div className="n-agv-jauge-tete" aria-hidden="true">
        <span className="n-agv-jauge-nom">{nom}{etatTxt ? <b className="n-agv-jauge-etat">{' · ' + etatTxt}</b> : null}</span>
        <span className="n-agv-jauge-pct">{su ? pctTexte(pct) : TIRET}</span>
      </div>
      <div className="n-agv-jauge-piste" aria-hidden="true">
        {su && w > 0 ? <span className={'n-agv-jauge-plein' + (neuf ? ' n-agv-pousse' : '')} style={{ width: w.toFixed(2) + '%', ...(neuf ? { animationDelay: retard(rang) + 'ms' } : {}) }}/> : null}
        {marque ? <span className="n-agv-jauge-seuil" style={{ left: (100 / max).toFixed(2) + '%' }}/> : null}
      </div>
      <div className="n-agv-jauge-pied" aria-hidden="true">
        <span className="n-agv-jauge-borne" style={marque ? { width: (100 / max).toFixed(2) + '%' } : undefined}>{su ? montant(seuil) : ''}</span>
        {marque ? <span>{tr('agv.majore', { seuil: montant(marque.seuil) })}</span> : null}
      </div>
    </div>
  );
}

// `J` : le retour de `jaugeSeuils` (src/microEntreprise.js) ou null (pas su) ; `etat` : 'encours' | 'lu'.
export function JaugesSeuils({ J, annee, montant, etat = 'lu' }) {
  const neuf = useArrive(etat !== 'encours', 'argent-seuils');
  const nomP = tr('agv.plafond'), nomT = tr('agv.tva');
  return (
    <Carte titre={tr('agv.seuils', { annee: String(annee) })} className="n-agv-seuils" attrs={{ 'data-agv-seuils': etat === 'encours' ? 'encours' : J ? 'lu' : 'passu', 'data-agv-ca': J ? String(Math.round(J.ca * 100)) : '' }}>
      <div className="n-agv-seuils-ca" data-agv-anime={neuf ? '1' : undefined}>
        <span className="n-agv-seuils-ca-lib">{tr('agv.recuAnnee', { annee: String(annee) })}</span>
        <span className="n-agv-seuils-ca-v" data-arg-montant="" data-n-vide={J ? undefined : '1'}>{J ? montant(J.ca) : TIRET}{J && J.partiel ? <small className="n-agv-seuils-couv" data-arg-couverture="">{' · ' + tr('v4ns.partiel')}</small> : null}</span>
      </div>
      {etat === 'encours' ? <div className="n-agv-squelette-jauges" aria-hidden="true"><i/><i/></div> : (<>
        <Jauge cle="plafond" nom={nomP} pct={J ? J.plafond.pct : null} seuil={J ? J.plafond.seuil : 0} etat={J ? J.plafond.etat : ''} partiel={!!(J && J.partiel)} montant={montant} neuf={neuf} rang={0}/>
        <Jauge cle="tva" nom={nomT} pct={J ? J.tva.pct : null} seuil={J ? J.tva.seuil : 0} etat={J ? J.tva.etat : ''} partiel={!!(J && J.partiel)} montant={montant} neuf={neuf} rang={1}
          marque={J && J.tva.majore ? { seuil: J.tva.majore, part: J.tva.majore / J.tva.seuil } : null}/>
      </>)}
    </Carte>
  );
}

// L'argent à venir en cartes. `A` : `liveStats.aVenir` (la règle de la coque) ; `T` : `aVenirPour(A, {})` (le total,
// déjà dit sur la rangée « À venir » des chiffres : il n'est pas redit ici). Une étape seule ⇒ son nombre de ventes (son
// montant serait le total, redit).
const ICONE_ETAPE = { envoyer: 'box', route: 'truck', livree: 'home', versement: 'wallet', autre: 'clock' };
const GENRE_ETAPE = { envoyer: 'rappel', route: 'arrivee', livree: 'arrivee', versement: 'argent', autre: 'offre' };
// La hauteur de « À venir » (titre + une rangée de cartes, 390 px) tenue sur un appareil qui ne l'a jamais mesurée.
const HAUTEUR_AVENIR = 115;
export function AVenirCartes({ A, montant, onOuvrir, Icon, sansTitre = false }) {
  const pret = !!A && !A.enCours;
  const neuf = useArrive(pret, 'argent-avenir');
  // (25 nov., chargement propre — banc chargement-structure : « À venir » arrivait après l'écran et poussait « Versements
  // de novembre » de 91 px, CLS 0,05) Pendant la lecture, la hauteur de la dernière fois est tenue (src/natif/PlaceGardee.jsx).
  if (!pret) return <PlaceGardee cle="argent-avenir" pret={false} defaut={HAUTEUR_AVENIR}/>;
  const parEtape = (A.parEtape || []).filter((g) => g.n > 0);
  if (!parEtape.length) return <PlaceGardee cle="argent-avenir" pret defaut={HAUTEUR_AVENIR}/>;
  const seul = parEtape.length === 1;
  return (<PlaceGardee cle="argent-avenir" pret defaut={HAUTEUR_AVENIR}>
    <section className="n-agv-avenir" aria-label={tr('agv.aVenir')} data-agv-avenir={String(parEtape.length)}>
      {sansTitre ? null : <h2 className="n-agv-avenir-titre">{tr('agv.aVenir')}</h2>}
      <div className="n-agv-avenir-grille">
        {parEtape.map((g, i) => (
          <button key={g.etape} type="button" {...revele(i, 'n-agv-av-carte', neuf)}
            onClick={onOuvrir} data-agv-etape={g.etape} data-eur={String(Math.round(g.eur * 100))} data-agv-n={String(g.n)}>
            <TuilePaire icone={ICONE_ETAPE[g.etape] || 'clock'} genre={GENRE_ETAPE[g.etape] || 'offre'} Icon={Icon} taille="m"/>
            <span className="n-agv-av-txt">
              <span className="n-agv-av-lib">{tr('verre2.etape.' + g.etape)}</span>
              <span className="n-agv-av-v" data-arg-montant="">{seul ? tr('agv.ventes', { n: g.n }) : montant(g.eur)}</span>
              {seul ? null : <span className="n-agv-av-n">{tr('agv.ventes', { n: g.n })}</span>}
            </span>
          </button>
        ))}
      </div>
    </section>
  </PlaceGardee>);
}
