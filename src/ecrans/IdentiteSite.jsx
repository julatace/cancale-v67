// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'IDENTITÉ D'UN ESPACE DE SITE (18 déc., Julien : « quand tu arrives sur l'onglet Vinted, c'est trop sobre — pas trop sobre,
// mais ça n'a pas d'identité »). Un bloc sous le titre de l'espace (Vinted, Leboncoin, Vestiaire : src/ecrans/EspaceSite.jsx ;
// eBay : l'accueil de src/ecrans/EspaceEbay.jsx) : la MÊME structure pour les quatre sites, l'identité de CHAQUE site.
// La direction A « Enseigne », choisie le 18 déc. (B « Carte de membre » et C « Vitrine » abandonnées et retirées) : une carte
// héros comme celle de Ma journée : la marque du site en tuile, SON grand chiffre (les articles en ligne, le nombre de la case
// Annonces, qui ne l'écrit plus une seconde fois), la marque en très grand filigrane et un halo léger (la teinte de Vinted ; un
// neutre pour les trois autres : l'orange de Leboncoin et les couleurs d'eBay sont refusées dans VRM, Vestiaire est noir et blanc).
// Règles : aucun chiffre nouveau (le chiffre de A est `online` / le nombre publié par la liste du site / `annoncesEnLigneDe` d'eBay,
// déjà calculés ailleurs, §5) ; « pas su » ⇒ A écrit « — » ET sa raison (18 déc. soir ; jamais 0, jamais une enseigne muette) ; la teinte d'un site
// n'est jamais un accent d'action (aucun bouton dans le bloc, sauf le bloc entier quand il ouvre un écran) ; textes par tr().
// Le réglage de banc `vrm_identite_banc` (a | aucune) choisit la direction pour les captures (scripts/bancs/identite-sites.cjs).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { MarqueSite, nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { AvatarCompte } from '../natif/CompteV4.jsx';
import { texteNombre } from './espaceNombres.js';
import './espace-site.css';

import { directionIdentite } from './identiteDirection.js';
export { directionIdentite, DIRECTION_IDENTITE, DIRECTIONS_IDENTITE } from './identiteDirection.js';

const nbLu = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null);

// A — L'ENSEIGNE
// Les sites dont l'extension lit les annonces quand il ouvre sa page (eBay se lit par sa route) : la raison du « — » dit ce geste.
const OUVRIR_POUR_LIRE = new Set(['vinted', 'leboncoin', 'vestiaire']);
// (20 déc.) Les photos de profil de SES comptes Vinted (3 au plus, superposées) devant la phrase du compte : l'enseigne est la SIENNE.
const AVATARS_MAX = 3;
function Enseigne({ site, ligne, enLigne, aConfirmer, comptes }) {
  const n = nbLu(enLigne);
  // (19 déc., « je ne vois que 2 annonces en ligne ») Les articles « à confirmer » (comptes pas relus depuis 24 h) se DISENT sous le
  // grand chiffre : un « 2 » seul faisait croire que le reste avait disparu. Le nombre publié par l'écran Annonces, rien de recompté.
  const ac = nbLu(aConfirmer);
  return (
    <section className="vrm-ids vrm-ids-a" data-identite="a" data-ids-site={site} aria-label={nomMarqueSite(site)}>
      <span className="vrm-ids-halo" aria-hidden="true"/>
      <span className="vrm-ids-filigrane" aria-hidden="true"><MarqueSite site={site} taille={32} ton="encre"/></span>
      <div className="vrm-ids-tete">
        <MarqueSite site={site} taille={32} forme="tuile" ton="encre" className="vrm-ids-tuile"/>
        {Array.isArray(comptes) && comptes.length ? <span className="vrm-ids-avatars" data-ids-avatars={String(Math.min(AVATARS_MAX, comptes.length))} aria-hidden="true">
          {comptes.slice(0, AVATARS_MAX).map((c) => <AvatarCompte key={String(c.vinted_user_id)} compte={{ uid: String(c.vinted_user_id || ''), login: String(c.login || ''), site: 'vinted' }} taille={26} site={false}/>)}
        </span> : null}
        {ligne ? <span className="vrm-ids-ligne" data-ids-texte="" translate="no">{ligne}</span> : null}
      </div>
      {n != null ? (
        <div className="vrm-ids-corps">
          <span className="vrm-ids-chiffre" data-ids-chiffre="" data-ids-texte="">{texteNombre(n)}</span>
          <span className="vrm-ids-libelle" data-ids-texte="">{tr('ids.enligne', { n })}</span>
          {ac ? <span className="vrm-ids-aconfirmer" data-ids-aconfirmer={String(ac)} data-ids-texte="">{tr('ids.aconfirmer', { n: ac })}</span> : null}
        </div>
      ) : enLigne === null ? (
        // (18 déc. soir, revue des planches) Pas su : « — » ET sa raison, comme une case — jamais une enseigne muette, jamais 0.
        <div className="vrm-ids-corps" data-ids-passu="">
          <span className="vrm-ids-chiffre" data-ids-chiffre="" data-ids-texte="">—</span>
          <span className="vrm-ids-libelle" data-ids-texte="" data-ids-raison="">{OUVRIR_POUR_LIRE.has(site) ? tr('ids.passu.ouvrir', { site: nomMarqueSite(site) }) : tr('ids.passu')}</span>
        </div>
      ) : null}
    </section>
  );
}

// Props : site · direction ('a', sinon rien) · ligne (« compte · lu à 13:27 », déjà traduite) · qui (le pseudo, ou « 3 comptes »)
// · enLigne (nombre | null | undefined).
// Le fondu sous la tête (défaut 6 de la capture de Julien : les cases passaient sous le titre, coupées net) : un drapeau sur la
// racine tant qu'un espace de site est monté (espace-site.css `data-vrm-ids-fondu`), jamais un `:has` (§7).
function useFonduTete(actif) {
  React.useEffect(() => {
    if (!actif || typeof document === 'undefined') return undefined;
    const r = document.documentElement; r.setAttribute('data-vrm-ids-fondu', '');
    return () => r.removeAttribute('data-vrm-ids-fondu');
  }, [actif]);
}

export default function IdentiteSite({ site, direction, ligne = '', qui = '', enLigne, aConfirmer = null, comptes = null }) {
  useFonduTete(direction === 'a');
  if (direction === 'a') return <Enseigne site={site} ligne={ligne || qui} enLigne={enLigne} aConfirmer={aConfirmer} comptes={comptes}/>;
  return null;
}
