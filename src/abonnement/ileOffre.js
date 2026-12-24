// (24 déc. 2026) L'ÎLE « PASSER À 19,99 € » — Julien : « juste en petit pop-up, petit pop-up Dynamic Island ». Un onglet fermé à
// 9,99 € (règle : ./porteApp.js → api/_lib/plan-regle.js) ne s'ouvre pas : l'île s'ouvre en haut (la file unique
// src/natif/ile.js, fond de carte du thème) ; un toucher ouvre la montée d'offre (Réglages → Abonnement, 19,99 € au centre) ;
// elle part seule (durée de `dureeIle`) ou d'un geste ; la MÊME clé ⇒ jamais deux îles empilées. Pur (aucun React).
import { montrerIle, dureeIle } from '../natif/ile.js';
import { ouvrirOffres } from './ouvrirOffres.js';
import { PRIX_PRO_CENTIMES } from '../../api/_lib/plan-regle.js';
import { OFFRE_CIBLE_APP, PORTEE_EBAY } from './porteApp.js';
import { tr, localeCourante } from '../i18n/index.js';

export const CLE_ILE_OFFRE = 'offre-app-19';
export const prixCible = () => (PRIX_PRO_CENTIMES / 100).toLocaleString(localeCourante(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€';

export function montrerIleOffreApp(portee, ecran = '') {
  const prix = prixCible();
  return montrerIle({
    cle: CLE_ILE_OFFRE,
    t0: tr(portee === PORTEE_EBAY ? 'esx.ile.t0Ebay' : 'esx.ile.t0'),
    t1: tr('esx.ile.t1', { prix }),
    icone: 'spark',
    duree: dureeIle(tr('esx.ile.t1', { prix }), { action: true }),
    ouvrir: () => { ouvrirOffres(OFFRE_CIBLE_APP); },
    attrs: { 'data-ile-offre-app': portee, 'data-ile-offre-ecran': String(ecran || '') },
  });
}
