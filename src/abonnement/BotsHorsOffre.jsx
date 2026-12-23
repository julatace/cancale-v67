// ═══════════════════════════════════════════════════════════════════════════
// LES BOTS D'ACHAT HORS OFFRE — visibles, étiquetés, menant à l'offre (23 déc. 2026, lot achats-sans-kops)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Kops, c'est dans l'option payante. Si on appuie sur Kops, ça renvoie vers le forfait » ; « Kops, V-Tools, Souk…
// tous les bots ». Une rangée par bot (`BOTS_ACHAT`, plan-regle — la liste unique), « Inclus dans {offre} » ; un toucher
// ouvre l'écran des offres SUR l'offre qui les inclut (`OFFRE_CIBLE_BOTS`). Rien n'est lu des bots ici. Dans l'offre ⇒ rien ;
// réponse pas encore lue ⇒ rien (on ne propose pas une offre à un abonné sur un doute).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { BOTS_ACHAT, NOMS_BOTS, OFFRE_CIBLE_BOTS } from './calculsOffre.js';
import { kopsDansOffreApp } from './kopsOffre.js';
import { abonnementPublie, suivreAbonnement } from './etatAbonnement.js';
import { IconeOffre } from './ProposerOffre.jsx';
import { ouvrirOffres } from './ouvrirOffres.js';
import { cleNomOffre } from './offresInclus.js';
import { Groupe, Rangee } from '../natif/index.js';
import { tr } from '../i18n/index.js';

export function useBotsDansOffre() {
  const [x, setX] = React.useState(() => abonnementPublie());
  React.useEffect(() => suivreAbonnement(setX), []);
  return kopsDansOffreApp(x).etat;
}

export function BotsHorsOffre({ ecran = 'achats' }) {
  const etat = useBotsDansOffre();
  if (etat !== 'non') return null;
  const offre = tr(cleNomOffre(OFFRE_CIBLE_BOTS));
  return (
    <Groupe titre={tr('calculs.bots.groupe')} attrs={{ 'data-bots-hors-offre': ecran }}>
      {BOTS_ACHAT.map((b) => (
        <Rangee key={b} titre={NOMS_BOTS[b] || b} sousTitre={tr('calculs.inclusCourt', { offre })} fin="chevron"
          icone={<span className="po-verrou-ic" aria-hidden="true"><IconeOffre nom="cadenas" taille={18}/></span>}
          onClick={() => ouvrirOffres(OFFRE_CIBLE_BOTS)} attrs={{ 'data-bot-verrou': b, 'data-proposer-cible': OFFRE_CIBLE_BOTS }}/>
      ))}
    </Groupe>
  );
}
export default BotsHorsOffre;
