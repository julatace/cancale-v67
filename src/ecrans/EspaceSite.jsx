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
import { Page, Pourquoi, Groupe, Rangee } from '../natif/index.js';
import { AvatarCompte } from '../natif/CompteV4.jsx';
import { IconeV3 } from '../natif/v3.jsx';
import { load, onCloudReady, lireCapturesDetail, useComptesAutresSites, fetchVintedListings, fetchVintedOrders, orderPhoto, classifyOrderStatus, isAtRelayStatus, tsCommande, lbcListingsSession, annonceLbcEnVente, PhotoVinted } from '../App.jsx';
import { photoArticle } from '../photosArticles.js';
import { abonnerNombresAnnonces, lireNombresAnnonces } from '../plateformes/nombresAnnonces.js';
import { nombresEspace, chiffreCase, clesPasSu, infosEspace, caseAction, phraseCompte, dernieresDuSite, apercuPhotos, caseAchats, compterLues, PHOTOS_CASE_MAX, comptesIdentifies } from './espaceNombres.js';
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
// (18 déc. soir, « Achats et Annonces ont l'air vides ») LES VIGNETTES d'une case (`photos` : undefined on lit · null pas su · liste) :
//   · la case dont le chiffre est déjà dans le bloc d'identité (Annonces en A) montre, à la place du chiffre, la BANDE des dernières
//     annonces en ligne (3 photos de 40 px, leur place réservée : rien ne bouge quand elles arrivent) ;
//   · une case qui garde son chiffre (Achats) porte une PILE de ses articles en haut à droite (décor, aria-hidden).
function Vignette({ src }) {
  const [ko, setKo] = React.useState(false);
  // Par PhotoVinted (audit-photos-vinted) : une photo de Vinted part sans référent, avec le secours de l'extension.
  return ko ? <span className="vrm-esc-vg vrm-esc-vg-vide"/> : <PhotoVinted className="vrm-esc-vg" src={src} width="40" height="40" loading="lazy" onError={() => setKo(true)}/>;
}
const RELIRE_EN_OUVRANT = new Set(['ventes', 'achats']);
function CaseRubrique({ cle, icone, nombre, info, action, onClick, cache = false, photos, source }) {
  const c0 = chiffreCase(cle, nombre);
  // (18 déc., capture de Julien : « 0 Republier proposées » ne sert à rien) un 0 SANS geste (favoris, republier) ne s'écrit pas en
  // grand : la case dit « à jour ». Un chiffre déjà écrit dans le bloc d'identité (A) ne s'écrit pas une seconde fois (§7).
  const zero = c0.etat === 'lu' && c0.n === 0 && ZERO_A_JOUR.has(cle);
  const c = cache && c0.etat === 'lu' ? { ...c0, etat: 'ailleurs', texte: '' } : zero ? { ...c0, etat: 'ajour', texte: '' } : c0;
  const libelle = tr('onglets.espace.' + cle);
  const unite = c.unite ? tr(c.unite, { n: Number.isFinite(c.n) ? c.n : 2 }) : '';
  // « à jour » se dit au lecteur d'écran AVEC son 0 (« 0 proposées, à jour ») : le nombre lu n'est jamais tu.
  const lu = c.etat === 'ajour' ? c0.texte + ' ' + unite + ', ' + tr('esc.ajour') : c.etat === 'ailleurs' ? c0.texte + ' ' + unite : c.etat === 'lu' ? c.texte + ' ' + unite : c.etat === 'passu' ? tr('esc.passu') : c.etat === 'lecture' ? tr('esc.lecture') : '';
  // (20 déc., revue : « — » sur chaque case avec la même phrase pesait) « — » dit sa raison UNE fois, sous la grille (`esc.passuUne`,
  // avec « Pourquoi ? ») ; seule la case que toucher RELIT (Ventes, Achats) garde « Touche pour relire » : c'est un geste.
  const ligne = info ? tr(info.cle, { n: info.n, ...(info.vars || {}) }) : c.etat === 'passu' && RELIRE_EN_OUVRANT.has(cle) ? tr('esc.i.relire') : '';
  const ph = Array.isArray(photos) ? photos.slice(0, PHOTOS_CASE_MAX) : photos;
  const bande = c.etat === 'ailleurs';
  const pile = !bande && Array.isArray(ph) && ph.length > 0;
  const dit = Array.isArray(ph) && ph.length ? tr(cle === 'achats' ? (Number.isFinite(c0.n) && c0.n > 0 ? 'esc.a.relais' : 'esc.a.achats') : 'esc.a.annonces', { n: ph.length }) : '';
  return (
    <button type="button" className={'vrm-esc-case' + (pile ? ' vrm-esc-case-pile' : '')} onClick={onClick} aria-label={libelle + (lu ? ', ' + lu : '') + (ligne ? ', ' + ligne : '') + (dit ? ', ' + dit : '')}
      data-espace-site-rubrique={cle} data-esc-etat={c0.etat} data-esc-vue={c.etat !== c0.etat ? c.etat : undefined} data-esc-n={Number.isFinite(c.n) ? String(c.n) : ''} data-esc-source={source || undefined} data-esc-action={action ? '' : undefined} data-esc-au-moins={info && info.auMoins ? '1' : undefined}
      data-esc-photos={Array.isArray(ph) ? String(ph.length) : ph === null ? 'passu' : photos === undefined && bande ? 'lecture' : undefined}>
      <span className="vrm-esc-ic" aria-hidden="true"><IconeV3 nom={icone} taille={20}/></span>
      {pile ? <span className="vrm-esc-pile" aria-hidden="true" data-esc-pile={String(ph.length)}>{ph.map((u, i) => <Vignette key={u + i} src={u}/>)}</span> : null}
      <span className={'vrm-esc-n' + (c.texte.length > 5 ? ' vrm-esc-n-long' : '')} data-esc-chiffre="" aria-hidden="true">
        {bande ? (Array.isArray(ph) && ph.length ? <span key="bande" className="vrm-esc-bande" data-esc-bande={String(ph.length)}>{ph.map((u, i) => <Vignette key={u + i} src={u}/>)}</span>
          : ph === undefined ? <span key="bande-attente" className="vrm-esc-bande" data-esc-bande="lecture">{[0, 1, 2].map((i) => <span key={i} className="vrm-esc-vg vrm-esc-vg-vide"/>)}</span>
          : <span key="voir" className="vrm-esc-voir">{tr('esc.voir')}</span>)
          // (clé : une attente qui devient la bande est un AUTRE élément, pas une barre qui grandit — rien ne « bouge »)
          : c.etat === 'lecture' ? <span key="attente" className="vrm-esc-attente"/> : c.etat === 'sans' ? null : c.etat === 'ajour' ? <span className="vrm-esc-ajour"><IconeV3 nom="coche" taille={20}/></span> : c.texte}
      </span>
      <span className="vrm-esc-pied" aria-hidden="true">
        <span className="vrm-esc-libelle">{libelle}</span>
        <span className="vrm-esc-unite">{c.etat === 'sans' ? '\u00a0' : c.etat === 'ajour' ? tr('esc.ajour') : unite || '\u00a0'}</span>
        <span className="vrm-esc-info" data-esc-info={info ? String(info.n) : ''} data-esc-raison={!info && ligne ? '' : undefined}>{ligne || '\u00a0'}</span>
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

// (20 déc., Julien : « l'onglet Vinted, pas dégueu, mais peaufine » ; « je n'ai pas ma photo de profil sur mon compte Vinted ») MES COMPTES,
// sous les cases : une rangée par compte Vinted — SA photo de profil captée (AvatarCompte, l'initiale sinon), son pseudo, l'heure de
// sa dernière lecture (la même source que la phrase du haut, `lireCapturesDetail`) ; la rangée ouvre « Mes comptes ». Aucun chiffre
// nouveau : une heure pas sue ne s'écrit pas (jamais « — » répété sur chaque rangée).
function luDe(c, lus) {
  const p = lus && typeof lus === 'object' ? phraseCompte([c], lus) : null;
  if (!p || p.cle === 'esc.c.un') return '';
  return tr(p.cle === 'esc.c.un.heure' ? 'esc.cpt.heure' : 'esc.cpt.jours', p.vars);
}
function MesComptes({ comptes, lus, onComptes }) {
  if (!Array.isArray(comptes) || !comptes.length) return null;
  return (
    <div className="vrm-esc-comptes" data-espace-site-comptes={String(comptes.length)}>
      <Groupe titre={tr('esc.cpt.titre')}>
        {comptes.map((c) => {
          const uid = String(c && c.vinted_user_id || ''), login = String(c && c.login || '');
          return (
            <Rangee key={uid || login} titre={login || tr('esc.cpt.sansNom')} valeur={luDe(c, lus) || null} fin="chevron" onClick={onComptes}
              icone={<AvatarCompte compte={{ uid, login, site: 'vinted' }} taille={32} site={false}/>}
              attrs={{ 'data-espace-compte': uid, translate: 'no' }}/>
          );
        })}
      </Groupe>
    </div>
  );
}

// LES PHOTOS DES CASES (18 déc. soir) : relues dans ce que l'app a DÉJÀ capté — le dressing (`fetchVintedListings`, ses annonces en
// ligne), les achats (`fetchVintedOrders`, « purchased »), les annonces Leboncoin en vente (`lbcListingsSession`, la règle
// `annonceLbcEnVente`). Moisson seule (`harvestOnly`) : jamais un appel à Vinted pour une vignette. Les mêmes lectures (cachées)
// que la coque et les écrans : aucun octet de plus en temps normal. Vestiaire : aucune photo lue ici ⇒ null (la case dit « Voir la
// liste »). Rend { annonces, achats: { relais, derniers } } (undefined on lit · null pas su).
function useApercus(site, comptes, actif) {
  const [ap, setAp] = React.useState({ annonces: undefined, achats: undefined });
  const cle = site + '|' + (Array.isArray(comptes) ? comptes.map((c) => String(c && c.vinted_user_id)).join(',') : String(comptes));
  React.useEffect(() => {
    let vivant = true;
    const poser = (k, v) => { if (vivant) setAp((p) => ({ ...p, [k]: v })); };
    if (!actif) return () => { vivant = false; };
    if (site === 'vinted') {
      if (!Array.isArray(comptes)) { if (comptes === null) { poser('annonces', null); poser('achats', null); } return () => { vivant = false; }; }
      if (!comptes.length) { poser('annonces', null); poser('achats', null); return () => { vivant = false; }; }
      Promise.all(comptes.map((a) => fetchVintedListings(a, 1, { harvestOnly: true }).catch(() => null)))
        .then((L) => poser('annonces', apercuPhotos(L, (it) => it.photo))).catch(() => poser('annonces', null));
      Promise.all(comptes.map((a) => fetchVintedOrders(a, 'purchased', 1, 'all', { harvestOnly: true }).catch(() => null)))
        .then((L) => {
          const regle = { garder: (o) => classifyOrderStatus(o.status) !== 'cancelled', trier: (x, y) => tsCommande(y) - tsCommande(x) };
          const derniers = apercuPhotos(L, orderPhoto, regle);
          const auRelais = (o) => regle.garder(o) && isAtRelayStatus(String(o.status || ''));
          const relais = apercuPhotos(L, orderPhoto, { ...regle, garder: auRelais });
          const relaisN = compterLues(L, auRelais, (o) => o.transaction_id || o.id);
          poser('achats', derniers == null ? null : { relais: relais || [], relaisN, derniers });
        }).catch(() => poser('achats', null));
    } else if (site === 'leboncoin') {
      Promise.resolve(lbcListingsSession()).then((ls) => poser('annonces', ls && ls.items && typeof ls.items === 'object'
        ? apercuPhotos([{ ok: true, items: Object.values(ls.items) }], photoArticle, { garder: (ad) => annonceLbcEnVente(ad) }) : null)).catch(() => poser('annonces', null));
    } else poser('annonces', null);
    return () => { vivant = false; };
  }, [cle, actif]);   // eslint-disable-line react-hooks/exhaustive-deps
  return ap;
}

// `vivants` : ce que la coque sait déjà, passé par App.jsx — { online, nonLus, ventesJour, aConfirmer, comptes } (undefined on lit · null pas su · nombre).
export default function EspaceSite({ site, onAller, vivants = null }) {
  useLangue();
  const pubs = usePublications();
  const l = RUBRIQUES_SITE[site] || [];
  const n = nombresEspace(site, { ...pubs, ...(vivants || {}) });
  const infos = infosEspace(site, { ...(vivants || {}), aposter: pubs.aposter });
  const action = caseAction(l.map(([cle]) => cle), n);
  // (18 déc., « ça n'a pas d'identité ») LE BLOC D'IDENTITÉ du site (src/ecrans/IdentiteSite.jsx), sous le titre : il reprend la
  // phrase du compte (Vinted) ; en A le grand chiffre « en ligne » (la case Annonces ne le redit pas) ; en C les photos des
  // dernières ventes (la bande du bas ne les redit pas).
  const dir = directionIdentite();
  const comptes = vivants ? vivants.comptes : undefined;
  const lus = useLus(site === 'vinted');
  const pc = dir && site === 'vinted' && lus !== undefined ? phraseCompte(comptes, lus) : null;
  const ligne = pc ? tr(pc.cle, pc.vars) : '';
  // Leboncoin, Vestiaire : les comptes que l'extension a lus (src/comptesLies.js, le même registre que Mes sites) ; un compte sans
  // pseudo lu ne s'invente pas (le bloc dit « Ton compte »).
  const [autres] = useComptesAutresSites(!!dir && site !== 'vinted');
  const ca = site !== 'vinted' && autres && Array.isArray(autres[site]) ? comptesIdentifies(autres[site]) : null;
  const qui = site === 'vinted'
    ? (Array.isArray(comptes) && comptes.length ? (comptes.length === 1 ? String(comptes[0].login || '') : tr('esc.c.plusieurs', { n: comptes.length })) : '')
    : (ca && ca.length ? (ca.length === 1 ? String(ca[0].nom || '') : tr('esc.c.plusieurs', { n: ca.length })) : '');
  const dvs = dernieresDuSite(pubs.dernieres, site);
  const enLigneHeros = dir === 'a' && Number.isFinite(n.annonces);
  const ap = useApercus(site, comptes, dir === 'a');
  return (
    <Page titre={tr('onglets.site.' + site)} attrs={{ 'data-espace-site': site, 'data-esc-identite': dir || undefined }}>
      {dir ? <IdentiteSite site={site} direction={dir} ligne={ligne} qui={qui} enLigne={n.annonces} comptes={site === 'vinted' && Array.isArray(comptes) ? comptes : null}/> : null}
      {site === 'vinted' && !dir ? <LigneCompte comptes={comptes} onComptes={() => onAller && onAller({ vue: 'vintedaccounts' })}/> : null}
      <div className="vrm-esc-grille" data-espace-site-rubriques={site} data-esc-cases={String(l.length)}>
        {l.map(([cle, icone, ou]) => {
          // Achats (A) : le nombre publié, sinon celui des achats lus au point relais, sinon « — » et « Derniers achats » (caseAchats).
          const ca = dir === 'a' && cle === 'achats' ? caseAchats(n.achats, ap.achats) : null;
          const info = infos[cle] || (ca && ca.derniers ? { cle: 'esc.i.derniersAchats', n: '' } : undefined);
          return (
            <CaseRubrique key={cle} cle={cle} icone={icone} nombre={ca ? ca.nombre : n[cle]} info={info} action={action === cle} cache={cle === 'annonces' && enLigneHeros}
              source={ca ? ca.source : undefined} photos={dir !== 'a' ? undefined : cle === 'annonces' ? ap.annonces : ca ? ca.photos : undefined} onClick={() => onAller && onAller(ou)}/>
          );
        })}
      </div>
      {/* « — » dit sa raison UNE fois, collée aux cases qu'elle explique (20 déc. : « Pourquoi ? » flottait seul en bas de page),
          le détail par case replié sous « Pourquoi ? » (rien ne bouge quand elle apparaît). */}
      {(() => { const sans = clesPasSu(l.map(([cle]) => cle), n); return sans.length ? (
        <div className="vrm-esc-pourquoi" data-esc-passu-une={String(sans.length)}>
          <p className="vrm-esc-passu-une">{tr('esc.passuUne')}</p>
          <Pourquoi attrs={{ 'data-esc-pourquoi': sans.join(',') }}>{sans.map((cle) => <p key={cle}>{tr('esc.r.' + (cle === 'messages' && site !== 'vinted' ? 'messagesAutre' : cle))}</p>)}</Pourquoi>
        </div>) : null; })()}
      {site === 'vinted' ? <MesComptes comptes={comptes} lus={lus} onComptes={() => onAller && onAller({ vue: 'vintedaccounts' })}/> : null}
      {/* (17 déc. soir) « Dernières ventes » de CE site : la bande de Ma journée (mêmes vignettes, le prix dessous), cachée sans vente. */}
      {(() => { const dv = dvs; return dv.length ? (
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
    </Page>
  );
}
