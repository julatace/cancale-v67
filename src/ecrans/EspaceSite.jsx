// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'ESPACE D'UN SITE (13 déc., Julien : « on peut mettre Vinted dans l'onglet et il y a que les ventes, c'est débile »).
// L'onglet Vinted, Leboncoin ou Vestiaire de la barre au choix (src/ongletsChoix.js) ouvrait la seule tâche Ventes filtrée
// sur le site. Il ouvre désormais SON espace, comme l'onglet eBay : le grand titre du site, puis tout ce que VRM sait faire
// sur ce site. Chaque case ouvre l'écran QUI EXISTE déjà, filtré sur le site (la même navigation que les liens
// `?tab=plat_<site>&section=…`, src/navigationTache.js) : cet écran ne refait aucune règle.
// ⚠️ (17 déc., revue — « une liste nue de 6 liens, icônes de 16 px, deux tiers d'écran vides ») Les rubriques sont des TUILES,
// celles de l'onglet « Plus » (GrilleMenu, classes `n-menu-v4` : trois par rangée, icône 22 au-dessus du nom), et chaque case
// porte SON nombre quand une source le publie déjà pour CE site (`compteurs`, posé par l'app : `valeurChiffre` de la carte des
// chiffres et la part Vinted des non-lus) — « — » quand la source existe mais n'a pas répondu, rien quand aucune source ne
// compte cette rubrique sur ce site (jamais un 0 inventé, CLAUDE.md §5). À l'ordinateur le titre est posé par la page
// (`ECRANS_TITRE_PAGE_ORDI`, App.jsx) : l'île de la loupe et de la cloche s'aligne sur lui, plus sur la première rangée.
// (17 déc., revue 2 — « deux tiers d'écran vides sous les tuiles ») Sous les tuiles, « Mes comptes » : une rangée par compte
// du site (ceux des totaux, les comptes écartés n'y sont pas), avec ses articles en ligne lus par la coque (`annEnLigne`, la
// MÊME source que la carte « En ligne ») — « — » quand ce compte n'a pas encore été lu. Aucune lecture neuve chez le site.
// Toucher une rangée ouvre « Mes comptes ». `comptes` : undefined ⇒ rien (site sans comptes connus de VRM).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { Page, Groupe, Rangee } from '../natif/index.js';
import { GrilleMenu } from '../natif/GrilleMenu.jsx';
import { IconeV3 } from '../natif/v3.jsx';
import '../natif/v4-menu.css';   // les tuiles de « Plus » (chargée avec ce morceau, à la demande : rien au démarrage)

// Les rubriques de chaque site : [clé, icône v3, où mener]. `section` : la tâche filtrée sur le site ; `vue` : un écran à part.
export const RUBRIQUES_SITE = Object.freeze({
  vinted: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['achats', 'colis', { section: 'achats' }],
    ['messages', 'message', { section: 'messages' }], ['favoris', 'etiquette', { vue: 'favoris' }], ['republier', 'repub', { vue: 'republier' }]],
  leboncoin: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }]],
  vestiaire: [['annonces', 'chaussure', { section: 'annonces' }], ['ventes', 'camion', { section: 'ventes' }], ['messages', 'message', { section: 'messages' }]],
});
export const SITES_ESPACE = Object.freeze(Object.keys(RUBRIQUES_SITE));

// Le texte d'un compteur : un nombre lu ⇒ « 12 » (« 12+ » s'il est partiel, comme la carte des colis) ; `null` (la source
// existe, rien de lu) ⇒ « — » ; `undefined` (aucune source pour cette rubrique sur ce site) ⇒ rien.
export function texteCompteur(c) {
  if (c === undefined) return '';
  if (c === null || !Number.isFinite(Number(c && typeof c === 'object' ? c.n : c))) return '—';
  const n = Number(typeof c === 'object' ? c.n : c);
  return nombre(n) + (typeof c === 'object' && c.partiel ? '+' : '');
}

export default function EspaceSite({ site, onAller, compteurs = null, comptes = undefined, onComptes = null }) {
  const l = RUBRIQUES_SITE[site] || [];
  const tuiles = l.map(([cle, icone, ou]) => {
    const c = compteurs ? compteurs[cle] : undefined;
    const valeur = texteCompteur(c);
    return { cle, libelle: tr('onglets.espace.' + cle), icone: <IconeV3 nom={icone} taille={22}/>, valeur,
      onChoisir: () => onAller && onAller(ou),
      attrs: { 'data-espace-site-rubrique': cle, 'data-espace-compteur': c === undefined ? undefined : valeur, 'aria-label': valeur ? `${tr('onglets.espace.' + cle)} · ${valeur}` : undefined } };
  });
  return (
    <Page titre={tr('onglets.site.' + site)} attrs={{ 'data-espace-site': site }}>
      <div className="n-menu n-menu-v4 n-espace-site" data-espace-site-rubriques={site}>
        <GrilleMenu tuiles={tuiles} attrs={{ 'data-espace-site-grille': site }}/>
      {/* dans la feuille du Menu v4 : la carte de « Plus » (aplat, rayon 22, aucun contour), alignée sur les tuiles */}
      {Array.isArray(comptes) && comptes.length ? (
        <Groupe titre={tr('onglets.espace.comptes')} attrs={{ 'data-espace-site-comptes': site }}>
          {comptes.map((c) => {
            const v = texteCompteur(c.n);
            return <Rangee key={c.uid} titre={c.nom} valeur={v} onClick={onComptes || null}
              attrs={{ 'data-espace-compte': c.uid, 'data-espace-compte-enligne': v, 'aria-label': `${c.nom} · ${tr('onglets.espace.comptesEnLigne', { n: v })}` }}/>;
          })}
        </Groupe>
      ) : null}
      </div>
    </Page>
  );
}
