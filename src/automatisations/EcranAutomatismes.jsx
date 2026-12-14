// ── src/automatisations/EcranAutomatismes.jsx — l'écran « Automatismes » (12 déc., une-verite) ─────────────
// Avant : `?tab=automatisations` ouvrait une feuille sur une page VIDE (grisée au téléphone). Les automatismes se
// RÈGLENT toujours dans le panneau de l'extension (décision du 20 nov.) ; cet écran dit seulement lesquels sont
// allumés (lu, jamais deviné : `etatAutomatisations`, la règle de la tuile du Menu) et propose UN geste : le panneau.
import React from 'react';
import { Page, Groupe, Rangee, Vide } from '../natif/index.js';
import { tr } from '../i18n/index.js';
import { groupesAutomatismes } from '../automatisationsEtat.js';
import { bleamDe } from '../reglagesAutoLigne.js';
import { BoutonExtension } from '../BoutonExtension.jsx';
import './automatismes.css';

// Les QUATRE groupes du panneau de l'extension (#2013, `AUTO_GROUPES6`) : mêmes noms, même ordre.
const NOMS = { favoris: 'auto.g.favoris', offres: 'auto.g.offres', baisse: 'auto.g.baisse', apresvente: 'auto.g.apresvente' };

export function EcranAutomatismes({ load }) {
  // Relu à CHAQUE rendu (une lecture de quelques clés) : les réglages arrivent du nuage APRÈS le premier rendu — un calcul
  // mémorisé sur `load` (stable) restait figé sur « pas su ».
  const [, relu] = React.useState(0);
  React.useEffect(() => { const f = () => relu((n) => n + 1); window.addEventListener('vrm:nuage-relu', f); window.addEventListener('vrm:save', f);
    return () => { window.removeEventListener('vrm:nuage-relu', f); window.removeEventListener('vrm:save', f); }; }, []);
  let liste = null; try { liste = groupesAutomatismes(load, bleamDe); } catch (_) { liste = null; }
  // Groupes allumés ; aucun allumé mais un groupe pas su ⇒ « pas su » (jamais « 0 »).
  const on = Array.isArray(liste) ? liste.filter((a) => a.actif === true).length : 0;
  const n = !Array.isArray(liste) ? null : on > 0 || liste.every((a) => a.actif === false) ? on : null;
  // (14 déc., simplifier-reglages — revue visuelle #29) Quatre « — » alignés ne disaient rien : un groupe pas su n'a plus de valeur
  // à droite, et « — : pas encore lu par l'extension » est dit UNE fois sous le groupe. Le geste n'est plus un gros bouton gris
  // pleine largeur : un bouton à la taille de son texte. À l'ordinateur, la colonne garde la largeur d'une liste (720).
  const nPassu = Array.isArray(liste) ? liste.filter((a) => a.actif !== true && a.actif !== false).length : 0;
  return (
    <Page titre={tr('auto.titre')} attrs={{ 'data-ecran-automatismes': '', 'data-auto-actives': n === null ? 'passu' : String(n) }}>
      <div className="n-auto-colonne">
        {n === 0 ? <Vide phrase={tr('auto.e.vide')} detail={tr('auto.e.videDetail')}/> : null}
        {Array.isArray(liste) ? (
          <Groupe pied={!nPassu ? '' : nPassu === liste.length ? tr('auto.e.passuTous') : tr('auto.e.passu')} attrs={{ 'data-auto-liste': '' }}>
            {liste.map((a) => (
              <Rangee key={a.cle} titre={tr(NOMS[a.cle])} valeur={a.actif === true ? tr('auto.e.on') : a.actif === false ? tr('auto.e.off') : (nPassu === liste.length ? '' : '—')}
                attrs={{ 'data-auto-type': a.cle, 'data-auto-etat': a.actif === true ? 'on' : a.actif === false ? 'off' : 'passu' }}/>
            ))}
          </Groupe>
        ) : null}
        <div className="n-auto-geste">
          <BoutonExtension action="automatisations" attrs={{ 'data-auto-regler': '' }}/>
        </div>
      </div>
    </Page>
  );
}
