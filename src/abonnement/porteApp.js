// ═══════════════════════════════════════════════════════════════════════════
// 9,99 € VINTED = L'EXTENSION SEULE · 9,99 € eBAY = L'APP RESTREINTE — la porte des écrans, côté app (24 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (24 déc., écrit) : « est-ce qu'on priverait pas d'accès les personnes à l'application VRM pour 9,99 ? » — « Ouais, je pense
// qu'on va partir là-dessus » ; « eBay garde l'app » ; « on met rien » ; « si jamais il clique sur le moindre onglet autre que son
// profil, ça lui met : passer à l'offre à 19,99 € » ; « juste en petit pop-up, petit pop-up Dynamic Island ».
// LA RÈGLE est `porteeApp` / `ecranAppOuvert` / `reglageAppOuvert` (api/_lib/plan-regle.js) ; ici, seulement la lire sur la
// réponse du serveur (`/api/compte?mode=abonnement`, `abonnementPublie()`), où `droits.app` porte la portée calculée AVEC le site
// de son offre (rangé par VRM sur l'abonnement). Rien n'est recalculé.
//   · le propriétaire de l'installation ⇒ jamais bridé ;
//   · `droits.app` lu ⇒ la portée du serveur ; sinon le plan lu (`porteeApp(plan, site)`, site pas su ⇒ Vinted : fermé) ;
//   · réponse pas encore arrivée (`undefined`) ⇒ la DERNIÈRE portée lue sur cet appareil pour ce compte (aucun écran fermé ne
//     s'ouvre une fraction de seconde), sinon « complete » comme avant ;
//   · réponse illisible (`null`, `ok: false`) ⇒ la dernière portée lue, sinon « complete » : un hoquet du serveur ne ferme jamais
//     l'app d'un abonné à 19,99 € (la règle « pas su ne bride pas un abonné », CLAUDE.md §5) ; le serveur, lui, refuse seul.
// Pur, hors `memoire` (localStorage, injectable pour les audits).
// ═══════════════════════════════════════════════════════════════════════════
import { porteeApp, ecranAppOuvert, reglageAppOuvert, PORTEES_APP, PORTEE_COMPLETE, PORTEE_EXTENSION, PORTEE_EBAY, OFFRE_CIBLE_APP, AVANTAGES_APP } from '../../api/_lib/plan-regle.js';

export { PORTEE_COMPLETE, PORTEE_EXTENSION, PORTEE_EBAY, OFFRE_CIBLE_APP, AVANTAGES_APP };
export const CLE_PORTEE = 'vrm_portee_app';

// La portée lue dans une réponse du serveur, ou `null` (pas lue).
export function porteeDeLaReponse(x) {
  if (!x || typeof x !== 'object' || x.ok === false) return null;
  if (x.proprietaire === true) return PORTEE_COMPLETE;
  const d = x.droits && typeof x.droits === 'object' ? x.droits : null;
  if (d && PORTEES_APP.includes(d.app)) return d.app;
  if (!('plan' in x)) return null;
  const plan = typeof x.plan === 'string' && x.plan ? x.plan : null;
  const ps = x.plateformeSolo;
  const site = ps && typeof ps === 'object' ? ps.id : (typeof ps === 'string' ? ps : undefined);
  return porteeApp(plan, site);
}

function memoireDefaut() { try { return typeof localStorage !== 'undefined' ? localStorage : null; } catch (_) { return null; } }
export function porteeRetenue(uid, memoire = memoireDefaut()) {
  try { const v = memoire && memoire.getItem(CLE_PORTEE + '_' + String(uid || '')); return PORTEES_APP.includes(v) ? v : null; } catch (_) { return null; }
}
export function retenirPortee(uid, portee, memoire = memoireDefaut()) {
  try { if (memoire && uid && PORTEES_APP.includes(portee)) memoire.setItem(CLE_PORTEE + '_' + String(uid), portee); } catch (_) {}
}

// La portée à appliquer maintenant.
export function porteeAppLue(x, uid = '', memoire = memoireDefaut()) {
  const lue = porteeDeLaReponse(x);
  if (lue) return lue;
  return porteeRetenue(uid, memoire) || PORTEE_COMPLETE;
}

// (1er janv. 2027) LES NOMS DE PASSAGE : `setTab('ebay_ventes')`, `'ebay_messages'`, `'ebay_litige'` ne sont pas des écrans — la coque les pose un
// instant puis ouvre Ventes ou Messages sur eBay (App.jsx). Jugés tels quels, ils étaient fermés à Starter eBay : toucher une vente ou un
// message eBay proposait Pro au lieu de s'ouvrir. La porte juge l'écran où l'on ARRIVE.
export const ECRAN_DE_PASSAGE = Object.freeze({ ebay_ventes: 'ventes', ebay_messages: 'messages', ebay_litige: 'ventes' });
// Cet onglet est-il ouvert ? 'ouvert' · 'ferme'.
export function porteEcranApp(portee, tab) {
  return ecranAppOuvert(portee, Object.prototype.hasOwnProperty.call(ECRAN_DE_PASSAGE, tab) ? ECRAN_DE_PASSAGE[tab] : tab) ? 'ouvert' : 'ferme';
}
// Une catégorie de Réglages est-elle ouverte ?
export const reglageOuvertIci = (portee, categorie) => reglageAppOuvert(portee, categorie);
// L'onglet où poser quelqu'un qui arrive sur un écran fermé : Vinted reste où il est (la carte d'accueil le remplace) ;
// eBay part sur ses annonces (un écran ouvert).
export const ongletDeRepli = (portee) => (portee === PORTEE_EBAY ? 'annonces' : null);

// (26 déc., e-mails dès 9,99 €) UN GESTE DE L'ÉCRAN « E-MAILS » (src/boiteEmails.js `gestesEmail`) est-il montré à cette portée ?
// L'achat relié et le N° VRM restent montrés : leur écran est fermé, le toucher mène à l'offre Pro (l'île de `setTab`). Un colis,
// une vente ou une offre ne se montre que si SON écran est ouvert ici : jamais une offre payante posée sur un colis à aller chercher.
const ECRAN_GESTE_EMAIL = Object.freeze({ retrait: 'achats', colis: 'ventes', vente: 'ventes', vcvente: 'ventes', offres: 'messages' });
export function gesteEmailMontre(portee, g) {
  if (!g || g.k === 'achat' || g.k === 'num') return !!g;
  const ecran = ECRAN_GESTE_EMAIL[g.k];
  return !!ecran && ecranAppOuvert(portee, ecran);
}

// (1er janv. 2027) LA RECHERCHE (la loupe, ouverte aussi du Menu) ne passe pas par `setTab` : à 9,99 € Vinted, où l'app ne montre plus rien de ses
// données (24 déc.), elle rendait ses articles et leurs prix d'achat. Un résultat ne se montre que si SON écran est ouvert à cette portée ;
// un type inconnu suit Annonces (fermé quand les données le sont). Réglages, aide et e-mails restent cherchés.
const ECRAN_DU_RESULTAT = Object.freeze({ paire: 'annonces', annonce: 'annonces', vente: 'ventes', colis: 'ventes', acheteur: 'ventes', retour: 'ventes', achat: 'achats', retrait: 'achats', message: 'messages', facture: 'compta', stock: 'garage', email: 'emails' });
export const resultatMontre = (portee, type) => ecranAppOuvert(portee, ECRAN_DU_RESULTAT[type] || 'annonces');
export const indexMontre = (idx, portee) => (!idx || !Array.isArray(idx.entrees) || portee === PORTEE_COMPLETE || idx.entrees.every((e) => resultatMontre(portee, e && e.type)) ? idx
  : (() => { const entrees = idx.entrees.filter((e) => resultatMontre(portee, e && e.type)); return { ...idx, entrees, n: entrees.length, nonLues: [] }; })());
// (1er janv. 2027) LES FEUILLES QUI MONTRENT SES DONNÉES SANS PASSER PAR UN ONGLET (retrouver un colis ou un article, par code ou par photo ; l'arrivée
// d'un colis ; les colis à retirer) : ouvertes par un évènement de la page. Elles suivent l'écran dont elles montrent les données. Le Studio et les
// Publications n'y sont PAS : les annonces rédigées par l'IA de Starter y passent au téléphone (docs/passation/2027-01-01-offres-app.md, « À trancher »).
export const FEUILLES_DE_DONNEES = Object.freeze({ 'vrm:retrouver': 'ventes', 'vrm:arrivee-ouvrir': 'achats', 'vrm:retirer-ouvrir': 'achats', 'vrm:recherche-photo': 'annonces', 'vrm:scanner-filigrane': 'annonces' });
export const feuillesFermees = (portee) => Object.keys(FEUILLES_DE_DONNEES).filter((evt) => !ecranAppOuvert(portee, FEUILLES_DE_DONNEES[evt]));
