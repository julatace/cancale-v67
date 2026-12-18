// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'ESPACE D'UN SITE (13 déc., Julien : « on peut mettre Vinted dans l'onglet et il y a que les ventes, c'est débile »).
// L'onglet Vinted, Leboncoin ou Vestiaire de la barre au choix (src/ongletsChoix.js) ouvre SON espace : le grand titre du
// site, puis tout ce que VRM sait faire sur ce site. Chaque case ouvre l'écran QUI EXISTE déjà, filtré sur le site (la même
// navigation que les liens `?tab=plat_<site>&section=…`, src/navigationTache.js) : cet écran ne refait aucune règle.
//
// (17 déc., Julien : « la liste de toutes les catégories, je trouve pas ça incroyable … beaucoup plus carré, comme les apps
// d'iPhone et le style de Ma journée ») LA GRILLE CARRÉE : une case par rubrique (icône, un mot, UN nombre vivant quand il a
// un sens), rangées par usage du jour. Chaque nombre vient de SON propriétaire, jamais recalculé ici (§5, une règle par
// notion) — `nombresEspace` (./espaceNombres.js) ne fait que lire :
//   ventes    `vrm_colis_aposter[site]`, frais (`publicationColisFraiche`) — le nombre de Colis, de Ma journée, du badge ;
//   achats    `vrm_colis_retirer.total` (Vinted seul : Achats · Vinted est l'écran qui montre TOUS les retraits, src/retirerSite.js) ;
//   messages  les non lues Vinted de la coque (`msgNonLus`, retirées écartées — la part Vinted de la pastille de Messages) ;
//   annonces  Vinted : `online` des chiffres de l'app (la valeur « en ligne » de la bande) ; Leboncoin, Vestiaire : le nombre
//             que SA liste a publié (src/plateformes/nombresAnnonces.js) ;
//   favoris   `vrm_favoris_nouveaux` et republier `vrm_republier_proposees`, publiés par Ma journée (src/ecrans/Comptabilite.jsx).
// Trois états (§5) : `undefined` on lit (une barre grise de la taille du chiffre) · `null` pas su (« — ») · le nombre.
// Les cases sont CARRÉES (comme les widgets d'iPhone : l'icône en haut, le gros chiffre, le libellé et son unité en bas), de taille
// fixe, et la ligne du chiffre est réservée : rien ne bouge quand les nombres arrivent.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Page, Pourquoi } from '../natif/index.js';
import { IconeV3 } from '../natif/v3.jsx';
import { load, onCloudReady, lireCapturesDetail, useComptesAutresSites } from '../App.jsx';
import { abonnerNombresAnnonces, lireNombresAnnonces } from '../plateformes/nombresAnnonces.js';
import { nombresEspace, chiffreCase, clesPasSu, infosEspace, caseAction, phraseCompte, dernieresDuSite } from './espaceNombres.js';
import { Lab, PhotosQuatre, VignetteVenteV4 } from '../natif/v4.jsx';
import { CaseInventaire } from '../natif/Jeu.jsx';
import './espace-site.css';
import IdentiteSite, { directionIdentite } from './IdentiteSite.jsx';

// Les rubriques de chaque site, DANS L'ORDRE DE L'USAGE DU JOUR : [clé, icône v3, où mener]. `section` : la tâche filtrée sur
// le site ; `vue` : un écran à part. Envoyer d'abord, puis répondre, retirer, les annonces, et les outils.
export const RUBRIQUES_SITE = Object.freeze({
  vinted: [['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }], ['achats', 'colis', { section: 'achats' }],
    ['annonces', 'chaussure', { section: 'annonces' }], ['favoris', 'coeur', { vue: 'favoris' }], ['republier', 'repub', { vue: 'republier' }]],
  leboncoin: [['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }], ['annonces', 'chaussure', { section: 'annonces' }]],
  vestiaire: [['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }], ['annonces', 'chaussure', { section: 'annonces' }]],
});
export const SITES_ESPACE = Object.freeze(Object.keys(RUBRIQUES_SITE));

// Relit les publications quand elles changent (Colis, retraits, nombres d'annonces) : jamais un sondage.
function usePublications() {
  const [, maj] = React.useReducer((n) => n + 1, 0);
  const [pret, poserPret] = React.useState(false);
  React.useEffect(() => {
    const f = (e) => { if (e && e.type === 'vrm:save' && !(e.detail && (/^vrm_(colis_aposter|colis_retirer|favoris_nouveaux|republier_proposees|dernieres_ventes)$/.test(e.detail.k)))) return; maj(); };
    window.addEventListener('vrm:colis', f); window.addEventListener('vrm:save', f);
    const stop1 = abonnerNombresAnnonces(maj);
    const stop2 = onCloudReady ? onCloudReady(() => { poserPret(true); maj(); }) : null;
    return () => { window.removeEventListener('vrm:colis', f); window.removeEventListener('vrm:save', f); stop1(); if (typeof stop2 === 'function') stop2(); };
  }, []);
  return { aposter: load('vrm_colis_aposter', null), retirer: load('vrm_colis_retirer', null), favoris: load('vrm_favoris_nouveaux', null), republier: load('vrm_republier_proposees', null), dernieres: load('vrm_dernieres_ventes', null), annonces: lireNombresAnnonces(), pret };
}

// (17 déc. soir) Ma journée pour modèle : le chiffre gros et blanc, le libellé et l'unité plus petits en gris clair, UNE petite
// ligne utile quand elle est sue (`info`), l'icône dans une tuile claire de 28 px ; la case qui demande un geste (`action`) se
// distingue à l'encre seule. La ligne utile a sa hauteur réservée : rien ne bouge quand elle arrive.
function CaseRubrique({ cle, icone, nombre, info, action, onClick, cache = false }) {
  const c0 = chiffreCase(cle, nombre);
  // (18 déc., capture de Julien : « 0 Republier proposées » ne sert à rien) un 0 SANS geste (favoris, republier) ne s'écrit pas en
  // grand : la case dit « à jour ». Un chiffre déjà écrit dans le bloc d'identité (A) ne s'écrit pas une seconde fois (§7).
  const zero = c0.etat === 'lu' && c0.n === 0 && ZERO_A_JOUR.has(cle);
  const c = cache && c0.etat === 'lu' ? { ...c0, etat: 'ailleurs', texte: '' } : zero ? { ...c0, etat: 'ajour', texte: '' } : c0;
  const libelle = tr('onglets.espace.' + cle);
  const unite = c.unite ? tr(c.unite, { n: Number.isFinite(c.n) ? c.n : 2 }) : '';
  const lu = c.etat === 'ajour' ? tr('esc.ajour') : c.etat === 'ailleurs' ? c0.texte + ' ' + unite : c.etat === 'lu' ? c.texte + ' ' + unite : c.etat === 'passu' ? tr('esc.passu') : c.etat === 'lecture' ? tr('esc.lecture') : '';
  const ligne = info ? tr(info.cle, { n: info.n }) : '';
  return (
    <button type="button" className="vrm-esc-case" onClick={onClick} aria-label={libelle + (lu ? ', ' + lu : '') + (ligne ? ', ' + ligne : '')}
      data-espace-site-rubrique={cle} data-esc-etat={c0.etat} data-esc-vue={c.etat !== c0.etat ? c.etat : undefined} data-esc-n={Number.isFinite(c.n) ? String(c.n) : ''} data-esc-action={action ? '' : undefined}>
      <span className="vrm-esc-ic" aria-hidden="true"><IconeV3 nom={icone} taille={16}/></span>
      <span className={'vrm-esc-n' + (c.texte.length > 5 ? ' vrm-esc-n-long' : '')} data-esc-chiffre="" aria-hidden="true">
        {c.etat === 'lecture' ? <span className="vrm-esc-attente"/> : c.etat === 'sans' || c.etat === 'ailleurs' ? null : c.etat === 'ajour' ? <span className="vrm-esc-ajour"><IconeV3 nom="coche" taille={20}/></span> : c.texte}
      </span>
      <span className="vrm-esc-pied" aria-hidden="true">
        <span className="vrm-esc-libelle">{libelle}</span>
        <span className="vrm-esc-unite">{c.etat === 'sans' ? '\u00a0' : c.etat === 'ajour' ? tr('esc.ajour') : unite || '\u00a0'}</span>
        <span className="vrm-esc-info" data-esc-info={info ? String(info.n) : ''}>{ligne || '\u00a0'}</span>
      </span>
    </button>
  );
}

const ZERO_A_JOUR = new Set(['favoris', 'republier']);

// La phrase du haut (Vinted) : « shop_cancale · lu à 13:27 » ; plusieurs comptes ⇒ « 3 comptes · lu à 13:27 », qui ouvre Mes comptes.
function useLus(actif = true) {
  const [lus, setLus] = React.useState(undefined);
  React.useEffect(() => { if (!actif) return undefined; let vivant = true; lireCapturesDetail().then((d) => { if (vivant) setLus(d ? d.by : null); }).catch(() => { if (vivant) setLus(null); }); return () => { vivant = false; }; }, [actif]);
  return lus;
}
function LigneCompte({ comptes, onComptes }) {
  const lus = useLus();
  // Sa ligne est TOUJOURS réservée (comptes ou heure encore en lecture, rien à dire) : les cases ne bougent jamais.
  const p = lus === undefined ? null : phraseCompte(comptes, lus);
  if (!p) return <p className="vrm-esc-compte" data-esc-compte={lus === undefined || comptes === undefined ? 'lecture' : 'rien'} aria-hidden="true">{'\u00a0'}</p>;
  const texte = tr(p.cle, p.vars);
  if (Array.isArray(comptes) && comptes.length > 1 && onComptes) {
    return <p className="vrm-esc-compte" data-esc-compte="plusieurs"><button type="button" className="sb-lien vrm-esc-compte-lien" onClick={onComptes}>{texte}</button></p>;
  }
  return <p className="vrm-esc-compte" data-esc-compte="un" translate="no">{texte}</p>;
}

// `vivants` : ce que la coque sait déjà, passé par App.jsx — { online, nonLus, ventesJour, aConfirmer, comptes } (undefined on lit · null pas su · nombre).
export default function EspaceSite({ site, onAller, vivants = null }) {
  useLangue();
  const pubs = usePublications();
  const l = RUBRIQUES_SITE[site] || [];
  const n = nombresEspace(site, { ...pubs, ...(vivants || {}) });
  const infos = infosEspace(site, vivants || {});
  const action = caseAction(l.map(([cle]) => cle), n);
  // (18 déc., « ça n'a pas d'identité ») LE BLOC D'IDENTITÉ du site (src/ecrans/IdentiteSite.jsx), sous le titre : il reprend la
  // phrase du compte (Vinted) ; en A le grand chiffre « en ligne » (la case Annonces ne le redit pas) ; en C les photos des
  // dernières ventes (la bande du bas ne les redit pas).
  const dir = directionIdentite();
  const comptes = vivants ? vivants.comptes : undefined;
  const lus = useLus(!!dir && site === 'vinted');
  const pc = dir && site === 'vinted' && lus !== undefined ? phraseCompte(comptes, lus) : null;
  const ligne = pc ? tr(pc.cle, pc.vars) : '';
  // Leboncoin, Vestiaire : les comptes que l'extension a lus (src/comptesLies.js, le même registre que Mes sites) ; un compte sans
  // pseudo lu ne s'invente pas (le bloc dit « Ton compte »).
  const [autres] = useComptesAutresSites(!!dir && site !== 'vinted');
  const ca = site !== 'vinted' && autres && Array.isArray(autres[site]) ? autres[site].filter((c) => c && !c.nonIdentifie) : null;
  const qui = site === 'vinted'
    ? (Array.isArray(comptes) && comptes.length ? (comptes.length === 1 ? String(comptes[0].login || '') : tr('esc.c.plusieurs', { n: comptes.length })) : '')
    : (ca && ca.length ? (ca.length === 1 ? String(ca[0].nom || '') : tr('esc.c.plusieurs', { n: ca.length })) : '');
  const dvs = dernieresDuSite(pubs.dernieres, site);
  const photos = dvs.map((x) => x.photo).filter(Boolean);
  const enLigneHeros = dir === 'a' && Number.isFinite(n.annonces);
  const ventesDansVitrine = dir === 'c' && photos.length > 0;
  const allerComptes = site === 'vinted' && Array.isArray(comptes) && comptes.length > 1 && onAller ? () => onAller({ vue: 'vintedaccounts' }) : null;
  return (
    <Page titre={tr('onglets.site.' + site)} attrs={{ 'data-espace-site': site, 'data-esc-identite': dir || undefined }}>
      {dir ? <IdentiteSite site={site} direction={dir} ligne={ligne} qui={qui} enLigne={n.annonces} photos={photos} onComptes={allerComptes} onVentes={onAller ? () => onAller({ section: 'ventes' }) : null}/> : null}
      {site === 'vinted' && !dir ? <LigneCompte comptes={comptes} onComptes={() => onAller && onAller({ vue: 'vintedaccounts' })}/> : null}
      <div className="vrm-esc-grille" data-espace-site-rubriques={site} data-esc-cases={String(l.length)}>
        {l.map(([cle, icone, ou]) => (
          <CaseRubrique key={cle} cle={cle} icone={icone} nombre={n[cle]} info={infos[cle]} action={action === cle} cache={cle === 'annonces' && enLigneHeros} onClick={() => onAller && onAller(ou)}/>
        ))}
      </div>
      {/* (17 déc. soir) « Dernières ventes » de CE site : la bande de Ma journée (mêmes vignettes, le prix dessous), cachée sans vente. */}
      {(() => { const dv = ventesDansVitrine ? [] : dvs; return dv.length ? (
        <div className="vrm-esc-ventes" data-esc-dernieres={String(dv.length)}>
          <Lab>{tr('v2.dv.titre')}</Lab>
          <PhotosQuatre pied={dv.map((l) => l.prix || '')} attrs={{ 'data-esc-ventes-photos': '' }}>
            {dv.map((l, k) => (
              <CaseInventaire key={l.cle} i={k} arrive={false} onClick={() => { if (l.num) { try { window.dispatchEvent(new CustomEvent('vrm:fiche-article', { detail: l.num })); } catch (_) {} } else if (onAller) onAller({ section: 'ventes' }); }}
                attrs={{ className: 'n-inventaire-case n-v4-ph', 'data-esc-vente': l.cle, 'aria-label': (l.titre || tr('v2.dv.vente', { site: l.site })) + (l.num ? ' · N°' + l.num : '') + (l.prix ? ' · ' + l.prix : '') }}>
                <VignetteVenteV4 l={l}/>
              </CaseInventaire>))}
          </PhotosQuatre>
        </div>) : null; })()}
      {/* « — » dit sa raison, repliée sous « Pourquoi ? » (sous les cases : rien ne bouge quand elle apparaît). */}
      {(() => { const sans = clesPasSu(l.map(([cle]) => cle), n); return sans.length ? (
        <div className="vrm-esc-pourquoi"><Pourquoi attrs={{ 'data-esc-pourquoi': sans.join(',') }}>{sans.map((cle) => <p key={cle}>{tr('esc.r.' + (cle === 'messages' && site !== 'vinted' ? 'messagesAutre' : cle))}</p>)}</Pourquoi></div>) : null; })()}
    </Page>
  );
}
