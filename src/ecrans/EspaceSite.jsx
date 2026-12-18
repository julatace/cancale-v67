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
// (17 déc., revue de #2224 — « deux tiers d'écran vides sous les cases ») Sous les cases, « Mes comptes · en ligne » : une rangée
// par compte Vinted des totaux (`vivants.comptes`, les comptes écartés n'y sont pas), avec ses articles en ligne déjà lus par la
// coque (`vivants.enLigne`, la source par compte de la case « Annonces » : `annEnLigne`) — « — » quand ce compte n'est pas
// encore lu. Aucune lecture neuve. Toucher une rangée ouvre « Mes comptes ».
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Page, Pourquoi } from '../natif/index.js';
import { IconeV3 } from '../natif/v3.jsx';
import { load, onCloudReady, lireCapturesDetail } from '../App.jsx';
import { abonnerNombresAnnonces, lireNombresAnnonces } from '../plateformes/nombresAnnonces.js';
import { nombresEspace, chiffreCase, clesPasSu, infosEspace, caseAction, phraseCompte, dernieresDuSite } from './espaceNombres.js';
import { Lab, PhotosQuatre, VignetteVenteV4 } from '../natif/v4.jsx';
import { CaseInventaire } from '../natif/Jeu.jsx';
import './espace-site.css';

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
function CaseRubrique({ cle, icone, nombre, info, action, onClick }) {
  const c = chiffreCase(cle, nombre);
  const libelle = tr('onglets.espace.' + cle);
  const unite = c.unite ? tr(c.unite, { n: Number.isFinite(c.n) ? c.n : 2 }) : '';
  const lu = c.etat === 'lu' ? c.texte + ' ' + unite : c.etat === 'passu' ? tr('esc.passu') : c.etat === 'lecture' ? tr('esc.lecture') : '';
  const ligne = info ? tr(info.cle, { n: info.n }) : '';
  return (
    <button type="button" className="vrm-esc-case" onClick={onClick} aria-label={libelle + (lu ? ', ' + lu : '') + (ligne ? ', ' + ligne : '')}
      data-espace-site-rubrique={cle} data-esc-etat={c.etat} data-esc-n={Number.isFinite(c.n) ? String(c.n) : ''} data-esc-action={action ? '' : undefined}>
      <span className="vrm-esc-ic" aria-hidden="true"><IconeV3 nom={icone} taille={16}/></span>
      <span className={'vrm-esc-n' + (c.texte.length > 5 ? ' vrm-esc-n-long' : '')} data-esc-chiffre="" aria-hidden="true">
        {c.etat === 'lecture' ? <span className="vrm-esc-attente"/> : c.etat === 'sans' ? null : c.texte}
      </span>
      <span className="vrm-esc-pied" aria-hidden="true">
        <span className="vrm-esc-libelle">{libelle}</span>
        <span className="vrm-esc-unite">{c.etat === 'sans' ? '\u00a0' : unite || '\u00a0'}</span>
        <span className="vrm-esc-info" data-esc-info={info ? String(info.n) : ''}>{ligne || '\u00a0'}</span>
      </span>
    </button>
  );
}

// La phrase du haut (Vinted) : « shop_cancale · lu à 13:27 » ; plusieurs comptes ⇒ « 3 comptes · lu à 13:27 », qui ouvre Mes comptes.
function LigneCompte({ comptes, onComptes }) {
  const [lus, setLus] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; lireCapturesDetail().then((d) => { if (vivant) setLus(d ? d.by : null); }).catch(() => { if (vivant) setLus(null); }); return () => { vivant = false; }; }, []);
  // Sa ligne est TOUJOURS réservée (comptes ou heure encore en lecture, rien à dire) : les cases ne bougent jamais.
  const p = lus === undefined ? null : phraseCompte(comptes, lus);
  if (!p) return <p className="vrm-esc-compte" data-esc-compte={lus === undefined || comptes === undefined ? 'lecture' : 'rien'} aria-hidden="true">{'\u00a0'}</p>;
  const texte = tr(p.cle, p.vars);
  if (Array.isArray(comptes) && comptes.length > 1 && onComptes) {
    return <p className="vrm-esc-compte" data-esc-compte="plusieurs"><button type="button" className="sb-lien vrm-esc-compte-lien" onClick={onComptes}>{texte}</button></p>;
  }
  return <p className="vrm-esc-compte" data-esc-compte="un" translate="no">{texte}</p>;
}

// « Mes comptes · en ligne » (Vinted) : chaque compte, ses articles en ligne lus (`enLigne[uid]`) ou « — ». Rien tant que les
// comptes ne sont pas connus (aucune place réservée : la liste est SOUS tout le reste, elle ne pousse rien).
function ComptesEnLigne({ comptes, enLigne, onComptes }) {
  // Comptes encore en lecture : la place des rangées (le nombre de comptes gardé sur l'appareil à la dernière lecture), vide et
  // muette — rien ne bouge quand ils arrivent. Aucun compte gardé ⇒ rien.
  if (comptes === undefined) {
    let k = 0; try { const c = JSON.parse(localStorage.getItem('vinted_accounts') || 'null'); k = Array.isArray(c) ? c.length : 0; } catch (_) { k = 0; }
    return k ? <div className="vrm-esc-comptes" data-espace-site-comptes="lecture" aria-hidden="true" style={{ visibility: 'hidden' }}><Lab>{'\u00a0'}</Lab><div className="vrm-esc-comptes-carte" style={{ height: 54 * k + 'px' }}/></div> : null;
  }
  if (!Array.isArray(comptes) || !comptes.length) return null;
  const noms = load('vinted_account_labels', {}) || {};
  return (
    <div className="vrm-esc-comptes" data-espace-site-comptes="vinted">
      <Lab>{tr('onglets.espace.comptes')}</Lab>
      <div className="vrm-esc-comptes-carte">
        {comptes.map((a) => {
          const uid = String(a.vinted_user_id); const nom = noms[uid] || a.login || '#' + uid;
          const n = enLigne && Number.isFinite(enLigne[uid]) ? enLigne[uid] : null;
          const v = n == null ? '—' : nombre(n);
          return (
            <button key={uid} type="button" className="vrm-esc-compte-l" onClick={onComptes || undefined} data-espace-compte={uid} data-espace-compte-enligne={v}
              aria-label={nom + ' · ' + tr('onglets.espace.comptesEnLigne', { n: v })}>
              <span className="vrm-esc-compte-nom" translate="no">{nom}</span><span className="vrm-esc-compte-n" aria-hidden="true">{v}</span>
            </button>);
        })}
      </div>
    </div>
  );
}

// `vivants` : ce que la coque sait déjà, passé par App.jsx — { online, nonLus, ventesJour, aConfirmer, comptes } (undefined on lit · null pas su · nombre).
export default function EspaceSite({ site, onAller, vivants = null }) {
  useLangue();
  const pubs = usePublications();
  const l = RUBRIQUES_SITE[site] || [];
  const n = nombresEspace(site, { ...pubs, ...(vivants || {}) });
  const infos = infosEspace(site, vivants || {});
  const action = caseAction(l.map(([cle]) => cle), n);
  return (
    <Page titre={tr('onglets.site.' + site)} attrs={{ 'data-espace-site': site }}>
      {site === 'vinted' ? <LigneCompte comptes={vivants ? vivants.comptes : undefined} onComptes={() => onAller && onAller({ vue: 'vintedaccounts' })}/> : null}
      <div className="vrm-esc-grille" data-espace-site-rubriques={site} data-esc-cases={String(l.length)}>
        {l.map(([cle, icone, ou]) => (
          <CaseRubrique key={cle} cle={cle} icone={icone} nombre={n[cle]} info={infos[cle]} action={action === cle} onClick={() => onAller && onAller(ou)}/>
        ))}
      </div>
      {/* (17 déc., revue de #2224) Juste sous les cases, AU-DESSUS de « Dernières ventes » (qui peut arriver plus tard : elle ne la
          pousse pas). Sa place est tenue dès la première image quand les comptes sont encore en lecture (banc espace-site-carre K3). */}
      {site === 'vinted' ? <ComptesEnLigne comptes={vivants ? vivants.comptes : undefined} enLigne={vivants ? vivants.enLigne : null} onComptes={() => onAller && onAller({ vue: 'vintedaccounts' })}/> : null}
      {/* (17 déc. soir) « Dernières ventes » de CE site : la bande de Ma journée (mêmes vignettes, le prix dessous), cachée sans vente. */}
      {(() => { const dv = dernieresDuSite(pubs.dernieres, site); return dv.length ? (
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
