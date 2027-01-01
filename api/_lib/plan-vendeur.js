// ── SOLO / PRO CÔTÉ SERVEUR : LA VENTE D'UN COMPTE HORS OFFRE SONNE-T-ELLE ? ──
// (19 déc.) En Solo, seules les ventes de la PLATEFORME choisie comptent ; les
// notifications de vente des autres plateformes ne partent pas. La RÈGLE est celle
// de l'app (api/_lib/plan-regle.js, importée telle quelle — jamais une copie) ;
// ici on lit seulement ce que le webhook Stripe a rangé dans la ligne
// `abonnements` du vendeur (colonnes `plan`, migration 028, et `comptes_vendeurs`, 030).
//
// ⚠️ « PAS SU » NE COUPE RIEN : clé de service absente, base injoignable,
//    migration 028 pas passée (colonne absente), abonnement pas vivant ⇒ la
//    notification part, comme avant. Couper une vente du compte vendeur parce
//    que la base a hoqueté lui ferait rater une vente.
// ⚠️ (9 nov., suites serveur) LE PROPRIÉTAIRE DE L'INSTALLATION est Pro, toujours
//    (comme l'app : `regleVentes({ proprietaire: true })`, `api/compte.js` mode
//    abonnement) — même si une ligne `abonnements` disait Solo. Sa désignation
//    (`proprietaireInstallation`, api/_lib/signalement.js) illisible ⇒ on lit la
//    ligne comme pour tout vendeur (elle seule peut brider).
// Lecteurs : notifications de vente (api/email-inbound.js), bilans de la semaine
// et du mois, rappel des offres au prix mini (api/ship-reminders.js), widget
// (api/widget.js) — la RÈGLE appliquée est `compteEcarte` (api/_lib/ventes-regle.js,
// copie refabriquée d'App.jsx) ou `venteHorsPlan` (api/_lib/plan-regle.js).
import { regleVentes, venteHorsPlan, decisionEbayPlan, droitsDuPlan, deuxPlateformesDansOffre } from './plan-regle.js';
import { planServeur } from './offres-serveur.js';
import { proprietaireInstallation } from './signalement.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TTL_MS = 60 * 1000;
const memo = new Map();

// La règle des ventes du vendeur (`regleVentes`), ou `null` (pas su).
export async function regleDuVendeur(owner) {
  if (!owner || !UUID.test(String(owner))) return null;
  const SERVICE = process.env.SUPABASE_SERVICE_KEY || '';
  if (!SERVICE) return null;
  const vu = memo.get(owner);
  if (vu && Date.now() - vu.t < TTL_MS) return vu.v;
  let v = null;
  try {
    const proprio = await proprietaireInstallation();
    if (proprio && proprio === String(owner).toLowerCase()) {
      v = regleVentes({ proprietaire: true });
      if (memo.size > 1000) memo.clear();
      memo.set(owner, { v, t: Date.now() });
      return v;
    }
    // (26 déc., acces-matrice) LE PLAN EFFECTIF, le même que la porte des gestes (`planServeur`, offres-serveur.js) : l'essai en
    // cours (sans carte, offre du dessus), l'impayé de plus de 14 jours et le site de l'offre comptent ICI aussi. Avant, la ligne
    // seule était lue : un essai à 9,99 € Vinted ouvrait le widget, un essai de 19,99 € d'un abonné à 9,99 € le laissait fermé.
    // Ligne pas lue ⇒ « pas su » (null), jamais gardé en mémoire. Ni abonnement ni essai ⇒ règle libre, comme avant (l'accès,
    // lui, est jugé par `accesVendeur`).
    const p = await planServeur(owner, { proprietaire: false, obligatoire: false });
    if (!p || p.ligne === undefined) return null;
    v = p.plan ? p.regle : regleVentes(null);
  } catch (_) { return null; }
  if (memo.size > 1000) memo.clear();
  memo.set(owner, { v, t: Date.now() });
  return v;
}

// Vrai seulement quand c'est SÛR : Solo, plateforme choisie, et ce n'est pas Vinted.
export async function venteHorsPlanServeur(owner, uid) {
  const r = await regleDuVendeur(owner);
  return venteHorsPlan(r, uid);
}

// (26 déc., acces-matrice) UN MOTEUR eBAY DE FOND (passage horaire des automatismes, messages et évaluations automatiques) TOURNE-
// T-IL ENCORE POUR CE VENDEUR ? La même décision que la route eBay (`decisionEbayPlan`, ici sans session) : un réglage allumé sous
// une offre qui l'ouvrait ne continue pas d'agir après une descente ou un changement de site (et la route refuserait de l'éteindre).
// Le réglage reste rangé : il reprend si l'offre le rouvre. « Pas su » ne coupe rien.
export async function moteurEbayOuvert(owner, action = 'autoregler') {
  const r = await regleDuVendeur(owner);
  return !r || !r.plan ? true : decisionEbayPlan(r, action).ok;
}

// (27 déc., audit serveur) LA COMPTA (factures comprises) EST-ELLE FERMÉE PAR SON OFFRE ? Vrai seulement quand c'est SÛR (Starter, Gratuit) :
// plus aucune facture NEUVE n'est numérotée ; lire, renvoyer, partager et annuler (avoir) celles déjà émises reste permis. « Pas su » ⇒ faux.
export const comptaFermee = (owner) => fonctionFermee(owner, 'compta');
// (1er janv. 2027, v21-offres-serveur) LA MÊME question pour TOUT droit de `droitsDuPlan` (`stock`, `achatsRelies`, `kops`, `compta`…) : la
// porte des routes et des passages qui n'ont pas de session (lien partagé, calendrier, notification). Vrai seulement quand c'est SÛR.
// Le Gratuit, lui, est arrêté avant par l'accès (`accesVendeur`).
export async function fonctionFermee(owner, droit) {
  const ferme = (r) => !!(r && r.plan && droitsDuPlan(r.plan, r.plateforme || undefined)[droit] === false);
  if (!ferme(await regleDuVendeur(owner).catch(() => null))) return false;
  memo.delete(owner);   // avant de REFUSER, on relit sans la mémoire de 60 s : il vient peut-être de passer à Pro
  return ferme(await regleDuVendeur(owner).catch(() => null));
}
// (1er janv. 2027) Un moteur de fond qui relie Vinted ET eBay (ses articles Vinted mis sur eBay) : l'offre qui contient les deux (Elite), comme
// la route qui l'allume (`offre-deux`, api/ebay.js). Une descente à Pro ne le laisse plus publier. « Pas su » ne coupe rien.
export async function deuxSitesOuverts(owner) {
  const r = await regleDuVendeur(owner).catch(() => null);
  return !r || !r.plan ? true : deuxPlateformesDansOffre(r, 'vinted', 'ebay');
}
export const MESSAGE_COMPTA_OFFRE = 'Les factures sont dans les offres Pro (19,99 €) et Elite (24,99 €) : aucune facture neuve. Celles déjà émises restent à toi.';

export const oublierPlans = () => memo.clear();
