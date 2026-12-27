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
import { avecPlanPaye, OFFRE_MINIMALE, iaEnLigneDuPlan, iaOfferte, RANG_OFFRE, illimiteOuvertAuxClients } from '../../api/_lib/plan-regle.js';
const PLANS_OFFERTES = Object.keys(RANG_OFFRE).filter((p) => iaOfferte(p));
import { PRIX_OFFRES_CENTIMES, cleNomOffre } from './offresInclus.js';
import { montantCourt } from './PlansSoloPro.jsx';
import { reglePlanCourante } from './planVentes.js';
import { iaOuverte } from './porteIa.js';
import { abonnementPublie } from './etatAbonnement.js';
import { chromePermisIci } from '../iaNavigateur.js';
import { tr } from '../i18n/index.js';
import { ProposerOffre } from './ProposerOffre.jsx';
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
export const raisonIaHorsOffre = () => tr('iaHo.raison', { nom: tr(cleNomOffre(offreIa())), prix: montantCourt(PRIX_OFFRES_CENTIMES[offreIa()] || 0) }) + ' ' + texteMentionTva(abonnementPublie());   // (24 déc.) la mention TVA

// (24 déc.) 9,99 € : les annonces IA de test du mois sont faites (porte `porteIaChrome` 'epuise', plan-regle.js) :
// « Tes 20 annonces IA de test sont faites · dès 19,99 € ». Le nombre et le prix viennent de la règle, rien de recopié.
export const phraseOffertesFinies = () => tr('iaOff.finies', { n: (iaEnLigneDuPlan(PLANS_OFFERTES[0]) || {}).annonces || 0, prix: montantCourt(PRIX_OFFRES_CENTIMES[offreIa()] || 0) });

// ══ (26 déc., Julien : « quand la personne atteint la limite, ça propose l'augmentation du niveau au forfait supérieur ») ══
// L'offre AU-DESSUS pour l'IA : 9,99 € ⇒ 19,99 € ; 19,99 € ⇒ 24,99 € (seulement si elle se vend) ; au-dessus : rien à proposer.
export function offreAuDessusIa(plan) {
  if (plan === 'extension') return offreIa();
  if (plan === 'pro') return illimiteOuvertAuxClients() ? 'illimite' : null;
  return null;
}
// L'IA du mois est-elle au bout ? `etat` : la réponse du serveur (`etatEnLigne`). Rend 'annonces' | 'reponses' | null (pas su ⇒ null).
export function iaAuBout(etat) {
  if (!etat || etat.ok !== true || etat.illimite === true || !(etat.actif === true || etat.offertes === true)) return null;
  const fini = (c) => !!c && Number.isFinite(c.utilise) && Number.isFinite(c.total) && c.total > 0 && c.utilise >= c.total;
  return fini(etat.annonces) ? 'annonces' : fini(etat.reponses) ? 'reponses' : null;
}
// La carte de l'app (ProposerOffre) : ce qui est fini, l'offre au-dessus, son prix, ce qu'elle ajoute, un bouton. Une seule par écran.
export function LimiteIa({ quoi = 'annonces', total = null, plan: planDonne = null }) {
  let plan = planDonne; if (!plan) { try { plan = (reglePlanCourante() || {}).plan || (avecPlanPaye(abonnementPublie()) || {}).plan; } catch (_) { plan = null; } }
  const cible = offreAuDessusIa(plan), dessus = cible ? iaEnLigneDuPlan(cible) : null, ici = iaEnLigneDuPlan(plan);
  if (!cible || !dessus) return null;
  const n = Number.isFinite(total) ? total : (ici && ici[quoi]) || 0;
  return <ProposerOffre raison="ia" plan={plan} cible={cible} titre={tr(quoi === 'reponses' ? 'po.titre.iaReponses' : 'po.titre.iaAnnonces', { n })}
    avantages={[tr('po.av.ia.annonces', { n: dessus.annonces }), tr('po.av.ia.reponses', { n: dessus.reponses })]} attrs={{ 'data-limite-ia': quoi }}/>;
}

export function BoutonIaHorsOffre({ ecran, children, large = false, taille = 'normal' }) {
  return (
    <Bouton variante="teinte" icone={<Glyphe nom="spark" taille={18}/>} indisponible large={large} taille={taille}
      raison={<span data-ia-hors-offre-raison={offreIa()}>{raisonIaHorsOffre()}</span>}
      attrs={{ 'data-ia-hors-offre': ecran, 'aria-disabled': 'true' }}>
      {children || tr('iaHo.bouton')}
    </Bouton>);
}
