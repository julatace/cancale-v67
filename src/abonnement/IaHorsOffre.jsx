// ═══════════════════════════════════════════════════════════════════════════
// L'IA HORS OFFRE, VISIBLE ET ÉTEINTE (23 déc. 2026, parcours 9,99 €) — coordinateur : « les fonctions IA de l'app, pour
// une cliente à 9,99 €, doivent être VISIBLES et éteintes, avec la raison et l'offre qui les donne, comme le reste de
// l'app (`peutAgir`, bouton éteint avec la raison). Une par écran au plus, sans carte de reproche (§2.10). »
//  · `iaHorsOffre()` : vrai seulement quand c'est SÛR — le plan courant est LU (planVentes, tiré du serveur) et la porte
//    unique de l'IA (`iaOuverte`, porteIa.js ← `iaPermise`) est fermée. Plan pas lu ⇒ faux (« pas su » ne dit rien).
//  · `raisonIaHorsOffre()` : « Avec Tout VRM, 19,99 € » — le nom et le prix de l'offre qui OUVRE l'IA
//    (`OFFRE_MINIMALE.ia`, plan-regle.js ; prix de la grille, offresInclus.js) : rien de recopié.
//  · `<BoutonIaHorsOffre ecran>` : le bouton de la fonction, `indisponible` + la raison dessous (le composant natif
//    `Bouton`, comme `BoutonAgir`). Il n'envoie RIEN ; aucun lien, aucune carte : une ligne grise sous un bouton gris.
//  Inventaire des écrans (banc offre-999-parcours, A6) : Nouvel article, Série, fiche depuis une photo, assistant de
//  rangement, réponses automatiques, réponse écrite par l'IA (Messages). Déjà dits ailleurs : IA de Chrome (Paramètres,
//  IaOrdinateur), IA en ligne (Abonnement, IaEnLigneCompteur), « Publier tout seul » (ReglagesPublier).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { texteMentionTva } from './MentionTva.jsx';
import { OFFRE_MINIMALE, iaEnLigneDuPlan, iaOfferte, RANG_OFFRE } from '../../api/_lib/plan-regle.js';
const PLANS_OFFERTES = Object.keys(RANG_OFFRE).filter((p) => iaOfferte(p));
import { PRIX_OFFRES_CENTIMES, cleNomOffre } from './offresInclus.js';
import { montantCourt } from './PlansSoloPro.jsx';
import { reglePlanCourante } from './planVentes.js';
import { iaOuverte } from './porteIa.js';
import { chromePermisIci } from '../iaNavigateur.js';
import { tr } from '../i18n/index.js';
import { Bouton, Glyphe } from '../natif/index.js';

export function iaHorsOffre() {
  try {
    const r = reglePlanCourante();
    if (!r || r.plan == null) return false;
    return !iaOuverte();
  } catch (_) { return false; }
}

// L'IA du NAVIGATEUR seule (réponse proposée, assistant de rangement, réponses automatiques) : elle n'existe qu'à
// l'ordinateur ; au téléphone, aucune mention (Julien, 9 déc.) — hors offre ET ordinateur.
export const iaHorsOffreIci = (n) => { try { return iaHorsOffre() && chromePermisIci(n); } catch (_) { return false; } };

export const offreIa = () => OFFRE_MINIMALE.ia;
export const raisonIaHorsOffre = () => tr('iaHo.raison', { nom: tr(cleNomOffre(offreIa())), prix: montantCourt(PRIX_OFFRES_CENTIMES[offreIa()] || 0) }) + ' ' + texteMentionTva();   // (24 déc.) la mention TVA

// (24 déc.) 9,99 € : les 10 annonces IA offertes du mois sont faites (porte `porteIaChrome` 'epuise', plan-regle.js) :
// « Tes 10 annonces IA offertes sont faites · dès 19,99 € ». Le nombre et le prix viennent de la règle, rien de recopié.
export const phraseOffertesFinies = () => tr('iaOff.finies', { n: (iaEnLigneDuPlan(PLANS_OFFERTES[0]) || {}).annonces || 10, prix: montantCourt(PRIX_OFFRES_CENTIMES[offreIa()] || 0) });

export function BoutonIaHorsOffre({ ecran, children, large = false, taille = 'normal' }) {
  return (
    <Bouton variante="teinte" icone={<Glyphe nom="spark" taille={18}/>} indisponible large={large} taille={taille}
      raison={<span data-ia-hors-offre-raison={offreIa()}>{raisonIaHorsOffre()}</span>}
      attrs={{ 'data-ia-hors-offre': ecran, 'aria-disabled': 'true' }}>
      {children || tr('iaHo.bouton')}
    </Bouton>);
}
