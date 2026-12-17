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
//             que SA liste a publié (src/plateformes/nombresAnnonces.js).
// Trois états (§5) : `undefined` on lit (une barre grise de la taille du chiffre) · `null` pas su (« — ») · le nombre.
// Les cases ont une taille FIXE et la ligne du chiffre est réservée : rien ne bouge quand les nombres arrivent.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Page } from '../natif/index.js';
import { IconeV3 } from '../natif/v3.jsx';
import { load, onCloudReady } from '../App.jsx';
import { abonnerNombresAnnonces, lireNombresAnnonces } from '../plateformes/nombresAnnonces.js';
import { nombresEspace, chiffreCase } from './espaceNombres.js';
import './espace-site.css';

// Les rubriques de chaque site, DANS L'ORDRE DE L'USAGE DU JOUR : [clé, icône v3, où mener]. `section` : la tâche filtrée sur
// le site ; `vue` : un écran à part. Envoyer d'abord, puis répondre, retirer, les annonces, et les outils.
export const RUBRIQUES_SITE = Object.freeze({
  vinted: [['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }], ['achats', 'colis', { section: 'achats' }],
    ['annonces', 'chaussure', { section: 'annonces' }], ['favoris', 'etiquette', { vue: 'favoris' }], ['republier', 'repub', { vue: 'republier' }]],
  leboncoin: [['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }], ['annonces', 'chaussure', { section: 'annonces' }]],
  vestiaire: [['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }], ['annonces', 'chaussure', { section: 'annonces' }]],
});
export const SITES_ESPACE = Object.freeze(Object.keys(RUBRIQUES_SITE));

// Relit les publications quand elles changent (Colis, retraits, nombres d'annonces) : jamais un sondage.
function usePublications() {
  const [, maj] = React.useReducer((n) => n + 1, 0);
  const [pret, poserPret] = React.useState(false);
  React.useEffect(() => {
    const f = (e) => { if (e && e.type === 'vrm:save' && !(e.detail && (e.detail.k === 'vrm_colis_aposter' || e.detail.k === 'vrm_colis_retirer'))) return; maj(); };
    window.addEventListener('vrm:colis', f); window.addEventListener('vrm:save', f);
    const stop1 = abonnerNombresAnnonces(maj);
    const stop2 = onCloudReady ? onCloudReady(() => { poserPret(true); maj(); }) : null;
    return () => { window.removeEventListener('vrm:colis', f); window.removeEventListener('vrm:save', f); stop1(); if (typeof stop2 === 'function') stop2(); };
  }, []);
  return { aposter: load('vrm_colis_aposter', null), retirer: load('vrm_colis_retirer', null), annonces: lireNombresAnnonces(), pret };
}

function CaseRubrique({ cle, icone, nombre, onClick }) {
  const c = chiffreCase(cle, nombre);
  const libelle = tr('onglets.espace.' + cle);
  const unite = c.unite ? tr(c.unite, { n: Number.isFinite(c.n) ? c.n : 2 }) : '';
  const lu = c.etat === 'lu' ? c.texte + ' ' + unite : c.etat === 'passu' ? tr('esc.passu') : c.etat === 'lecture' ? tr('esc.lecture') : '';
  return (
    <button type="button" className="vrm-esc-case" onClick={onClick} aria-label={lu ? `${libelle}, ${lu}` : libelle}
      data-espace-site-rubrique={cle} data-esc-etat={c.etat} data-esc-n={Number.isFinite(c.n) ? String(c.n) : ''}>
      <span className="vrm-esc-tete" aria-hidden="true">
        <span className="vrm-esc-ic"><IconeV3 nom={icone} taille={20}/></span>
        <span className={'vrm-esc-n' + (c.texte.length > 5 ? ' vrm-esc-n-long' : '')} data-esc-chiffre="">
          {c.etat === 'lecture' ? <span className="vrm-esc-attente"/> : c.etat === 'sans' ? null : c.texte}
        </span>
      </span>
      <span className="vrm-esc-pied" aria-hidden="true">
        <span className="vrm-esc-libelle">{libelle}</span>
        <span className="vrm-esc-unite">{c.etat === 'sans' ? '\u00a0' : unite || '\u00a0'}</span>
      </span>
    </button>
  );
}

// `vivants` : ce que la coque sait déjà, passé par App.jsx — { online, nonLus } (undefined on lit · null pas su · nombre).
export default function EspaceSite({ site, onAller, vivants = null }) {
  useLangue();
  const pubs = usePublications();
  const l = RUBRIQUES_SITE[site] || [];
  const n = nombresEspace(site, { ...pubs, ...(vivants || {}) });
  return (
    <Page titre={tr('onglets.site.' + site)} attrs={{ 'data-espace-site': site }}>
      <div className="vrm-esc-grille" data-espace-site-rubriques={site} data-esc-cases={String(l.length)}>
        {l.map(([cle, icone, ou]) => (
          <CaseRubrique key={cle} cle={cle} icone={icone} nombre={n[cle]} onClick={() => onAller && onAller(ou)}/>
        ))}
      </div>
    </Page>
  );
}
