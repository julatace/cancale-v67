// ═══════════════════════════════════════════════════════════════════════════
// LES OFFRES DU 20 DÉC. DANS L'APP — ce que la réponse du serveur ouvre à l'écran.
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc.) : « le gratuit c'est bien » ; l'Extension 10 € « que pour Vinted » (l'extension sans limite,
// et dans l'app les écrans qui pilotent ses gestes) ; 15 € une plateforme au choix ; 20 € toutes ; « quand une
// personne résilie son abonnement, elle a encore ses anciennes données, mais ses nouvelles sont floutées ».
// Le SERVEUR décide (api/compte.js `mode=abonnement` : `plan`, `droits`, `quotas`, `finAncien`) et refuse chaque
// geste payant (`mode=permis`, audit-offres-serveur) ; ici, seulement l'AFFICHAGE de sa réponse :
//   · `apercuDeLEcran(x, tab)` : l'écran est-il en aperçu (extrait net, reste flouté, aucun geste) ?
//       - abonnement fini / jamais pris quand il est obligatoire (`lectureSeule`, la règle du 8 nov.), le Gratuit et
//         l'offre Extension (21 déc. : VRM en aperçu, Aujourd'hui compris) — sauf les écrans sans donnée ;
//     jamais Paramètres (où l'on change d'offre), jamais pour le propriétaire de l'installation.
//   · `netParDate(fin)` : pour un ANCIEN abonné, une ligne datée d'avant la fin de sa période payée reste nette
//     (sa date : `data-vrm-ts` posé par la liste ; pas de date ⇒ floutée, « pas su » n'est pas « avant ») ;
//   · `lignesQuotas(x)` : « 3/5 ce mois-ci », « 1/2 aujourd’hui », par action, tel que le serveur l'a compté (« — » s'il n'a pas pu).
// « Pas su » ne bride jamais : réponse illisible ⇒ aucun aperçu de plus que la règle du 8 nov.
// ═══════════════════════════════════════════════════════════════════════════
import { apresCoupure, QUOTAS_GRATUIT, ACTIONS_QUOTA, ecranAppOuvert, porteeApp } from '../../api/_lib/plan-regle.js';
import { etatAbonnement, abonnementPublie } from './etatAbonnement.js';
import { porteCompta } from './comptaOffre.js';

// (21 déc., Julien : « tu peux aller sur VRM, mais en gros, tout sera flouté » ; « même 10 euros, il n'y a pas les
// ventes, il n'y a pas les achats ») Le Gratuit ET l'offre Extension : l'extension (sous leurs quotas), VRM en aperçu
// flouté, Aujourd'hui compris. Restent nets les seuls écrans SANS donnée : Paramètres (où l'on change d'offre), le menu,
// les premiers pas, le parrainage, l'extension et ses connexions, le pilotage à distance.
export const ECRANS_SANS_DONNEES = Object.freeze(['settings', 'menu', 'premierspas', 'parrainage', 'extension', 'connexions', 'adistance']);
// Les offres qui n'ont pas VRM (l'extension seule) : la même règle d'écran.
// (22 déc. soir) 9,99 € = tout VRM sans IA : l'Extension n'est PLUS en aperçu (la base l'ouvre, 068 ; ses écritures sont directes).
export const PLANS_APERCU = Object.freeze(['gratuit']);
// (21 déc., Julien) L'écran Automatismes reste NET et MODIFIABLE au Gratuit et à l'Extension : ses réglages partent par le
// serveur (route `automatismes`, src/abonnement/automatismesServeur.js).
export const ECRANS_AUTOMATISMES = Object.freeze(['automatisations']);
// (21 déc., DÉCISION FINALE de Julien : « la version à 10 €, l'extension avec absolument tout, avec une petite partie de
// l'application, mais aucune fonctionnalité CRM ») L'offre Extension voit NETS, en lecture (la base n'écrit rien à son nom,
// 063 §5 ; la garde d'écriture de l'app non plus) : ses ventes (`ventes`, `sales`), ses colis (`colis`, `retraits`), ses achats
// (`achats`), ses annonces (`annonces`) et ses comptes Vinted (`vintedaccounts`) — ce que l'extension capte. Tout le reste
// (compta, statistiques, stock, messages et favoris vus comme clients, eBay et son CRM, Leboncoin, Vestiaire) reste en
// aperçu flouté. La liste est à corriger par Julien (docs/passation/2026-12-21-offres-finales.md).
// (21 déc. soir, Julien : « on peut imprimer les bordereaux pour les colis […] mais pas l'étiquetage de VRM ; […] 20 € avec
// tout le reste : la comptabilité, les achats reliés ») L'Extension voit SES COLIS et imprime SES BORDEREAUX (Colis, l'onglet
// bordereaux et expédition, les retraits) et ses comptes Vinted. Ventes, Achats, Annonces ne servent pas à imprimer (Colis
// porte la liste et le bouton) : retirés, floutés comme le reste. Numéros VRM, compta, achats reliés, stats : Tout VRM.
// ⚠️ (22 déc., QA D1) `colis`, `cat_bord`, `cat_expedition`, `retraits` ne sont JAMAIS montés comme onglets : App.jsx
// (`ONGLETS_DEPLACES`) les envoie dans Ventes (« À envoyer ») et Achats (« À retirer »). Les nommer ici n'ouvrait rien : l'impression
// des bordereaux était floutée sans le dire. Les colis de l'Extension sont des ZONES nettes de ces deux écrans réels.
// (22 déc., Julien : « l'offre à 10 € c'est vraiment que l'extension, et une toute petite partie de l'application : l'impression
// des bordereaux, tu vois tes ventes mais t'as pas la somme, tu vois tes annonces ») + Ventes (la liste ; aucune somme en euros
// n'y est écrite), Annonces et eBay (sa plateforme si c'est eBay) NETS. Aujourd'hui, Argent, Stock, CRM restent floutés.
export const ECRANS_EXTENSION = Object.freeze(['vintedaccounts', 'ventes', 'annonces', 'ebay']);
// (22 déc., QA D1 ; Q3 décidé par le coordinateur : les codes de retrait font partie des colis) Les zones NETTES et TOUCHABLES de
// l'Extension dans un écran par ailleurs en aperçu : Ventes → les colis à envoyer et leurs bordereaux (la section colis, sauf la
// liste « Toutes » des ventes, `data-vv-toutes`) ; Achats → les colis à retirer, leurs points et leurs codes. Le reste flouté.
export const ZONES_EXTENSION = Object.freeze({
  ventes: '[data-colis-hote="ventes"]:not([data-vv-toutes])',
  achats: '[data-achats-section-retirer="montree"], [data-av3-points], [data-av3-liste="retirer"], [data-av3-liste="au-point"], [data-av4-groupe="retirer"], [data-av4-groupe="au-point"]',
});
// Les onglets de vue de la liste des colis (« À envoyer · Envoyés · Toutes ») : toujours touchables, pour revenir aux colis.
export const NAV_ZONES = '[data-colis-onglet-choix]';

// (23 déc., Julien, gratuit ET 9,99 € : « tu peux voir tes achats et tes ventes, mais pas la somme de tout ça » ; « tu peux
// voir retours et litiges, tu peux faire tout ça » ; les bordereaux s'impriment) Le Gratuit voit NETS et utilisables ses
// écrans de DÉTAIL : chaque vente et chaque achat avec son montant, les colis et bordereaux, les retours et litiges, ses
// annonces, ses comptes. Toute somme y est un faux gabarit (src/abonnement/calculsOffre.js) ; les écrans de calculs ne sont
// pas montés (App.jsx `ECRANS_CALCULS`, `EcranCalculsFerme`). Le reste (stock, messages vus comme clients, CRM, autres sites)
// reste en aperçu flouté.
// (23 déc., arbitrages n° 2 et inventaire final) + Messages (lus NETS, ses réponses à la main permises par le serveur : `clic`) et
// l'impression des bordereaux (`cat_bord`) jamais floutée ; les achats et leurs codes de retrait restent nets (déjà là).
export const ECRANS_DETAIL_GRATUIT = Object.freeze(['journee', 'ventes', 'sales', 'achats', 'litiges', 'annonces', 'vintedaccounts', 'dashboard', 'semaine', 'compta', 'comptabilite', 'messages', 'cat_bord']);
export function apercuDeLEcran(x, tab) {
  if (tab === 'settings') return { actif: false, raison: null };
  // (23 déc.) Un écran d'argent fermé par l'offre n'est pas monté : la carte « dès 19,99 € » le remplace (src/abonnement/comptaOffre.js).
  if (porteCompta(x === null ? undefined : x, tab) === 'ferme') return { actif: false, raison: 'compta' };
  const e = etatAbonnement(x === null ? undefined : x);
  if (e.etat === 'proprietaire') return { actif: false, raison: null };
  const plan = x && typeof x === 'object' ? x.plan : null;
  if (PLANS_APERCU.includes(plan) && (ECRANS_SANS_DONNEES.includes(String(tab || '')) || ECRANS_AUTOMATISMES.includes(String(tab || '')))) return { actif: false, raison: null };
  // (22 déc. soir, grille du 22 déc.) L'offre à 9,99 € (abonnement vivant) voit TOUT VRM net : aucun écran en aperçu. L'IA se tait
  // par `iaPermise`, le CRM et Kops par leurs droits, une autre plateforme par le serveur (`mode=permis`).
  // `ECRANS_EXTENSION` / `ZONES_EXTENSION` ne servent plus (l'ancienne offre « essentiel » du 21-22 déc.).
  if (plan === 'extension' && !e.lectureSeule) return { actif: false, raison: null };
  if (plan === 'gratuit' && !(x && x.finAncien) && ECRANS_DETAIL_GRATUIT.includes(String(tab || ''))) return { actif: false, raison: null };
  if (e.lectureSeule || plan === 'gratuit') return { actif: true, raison: x && x.finAncien ? 'ancien' : 'fin' };
  return { actif: false, raison: null };
}

// (1er janv. 2027) L'OFFRE QUI OUVRE UN ÉCRAN EN APERÇU : la moins chère dont l'app l'ouvre (`porteeApp`, `ecranAppOuvert`). « E-mails » s'ouvre
// dès Starter depuis le 26 déc. ; la carte du Gratuit vendait Pro. Tout le reste : Pro. Site : Vinted (le Gratuit est Vinted seul).
export const offreDeLEcran = (tab) => ['extension', 'pro'].find((p) => ecranAppOuvert(porteeApp(p, 'vinted'), String(tab || ''))) || 'pro';

// La règle d'une ligne pour un ancien abonné : nette si SA date est avant la fin (jamais si la date manque).
export const ATTR_DATE_LIGNE = 'data-vrm-ts';
export function netParDate(finIso) {
  if (!Number.isFinite(Date.parse(finIso || ''))) return null;
  return (el) => {
    if (!el || typeof el.getAttribute !== 'function') return false;
    const porteur = el.hasAttribute(ATTR_DATE_LIGNE) ? el : (el.querySelector ? el.querySelector('[' + ATTR_DATE_LIGNE + ']') : null);
    const t = porteur ? Number(porteur.getAttribute(ATTR_DATE_LIGNE)) : NaN;
    return apresCoupure(t, finIso) === false;
  };
}
// La valeur de l'attribut pour une date (ISO ou ms) ; illisible ⇒ undefined (pas d'attribut : la ligne sera floutée).
export const tsLigne = (d) => { const t = typeof d === 'number' ? d : Date.parse(d || ''); return Number.isFinite(t) && t > 0 ? String(t) : undefined; };

// Les quotas du Gratuit, tels que le serveur les a rendus. `[]` hors Gratuit.
export function lignesQuotas(x) {
  const q = x && typeof x === 'object' && x.quotas && typeof x.quotas === 'object' ? x.quotas : null;
  if (!q) return [];
  return ACTIONS_QUOTA.filter((a) => q[a]).map((a) => {
    const l = q[a];
    const plafond = Number.isInteger(l.plafond) ? l.plafond : QUOTAS_GRATUIT[a].plafond;
    const utilise = Number.isInteger(l.utilise) ? Math.min(l.utilise, plafond) : null;
    return { action: a, utilise, plafond, periode: l.periode === 'semaine' || l.periode === 'jour' ? l.periode : 'mois', plein: utilise !== null && utilise >= plafond };
  });
}
// (21 déc.) Les comptes Vinted de l'offre, tels que le serveur les a comptés (« 1/1 compte Vinted ») ; `null` sans limite.
export function ligneComptes(x) {
  const c = x && typeof x === 'object' && x.comptesVinted && typeof x.comptesVinted === 'object' ? x.comptesVinted : null;
  if (!c || !Number.isInteger(c.plafond)) return null;
  const utilise = Number.isInteger(c.utilises) ? Math.min(c.utilises, c.plafond) : null;
  return { utilise, plafond: c.plafond, plein: utilise !== null && utilise >= c.plafond };
}
// (21 déc.) L'offre qui lève une limite atteinte : au Gratuit, Extension ; à l'Extension, Tout VRM.
export const offreSuivante = (plan) => (plan === 'gratuit' ? 'extension' : plan === 'extension' ? 'pro' : null);

// (21 déc. nuit) Cet écran est-il en aperçu flouté, d'après la réponse du serveur reçue par l'app ? (La proposition d'offre y
// porte le bouton plein : un geste de l'écran se fait alors touche.) Réponse pas encore lue ⇒ non.
export function ecranEnApercu(tab) { try { const a = abonnementPublie(); return !!(a && apercuDeLEcran(a, tab).actif); } catch (_) { return false; } }
