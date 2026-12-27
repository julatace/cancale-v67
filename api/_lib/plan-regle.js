// ══════════════════════════════════════════════════════════════════════════════
// LES OFFRES — LA RÈGLE (ventes par plateforme, gestes, quotas du Gratuit, coupure)
// ══════════════════════════════════════════════════════════════════════════════
// ⚠️⚠️⚠️ 21 déc. 2026 — DÉCISION FINALE de Julien (docs/passation/2026-12-21-offres-finales.md) : TROIS offres, aucune autre.
//   · GRATUIT : 1 compte Vinted, 5 republications et 10 messages aux favoris PAR MOIS (+ 2 offres acceptées seules par
//     jour, 21 déc. matin), VRM en aperçu, ses nouvelles ventes Vinted continuent de s'enregistrer ;
//   · EXTENSION 10 € : l'extension sans quota, 5 comptes Vinted, VRM « essentiel » (ventes, achats, colis, en lecture),
//     ni CRM ni Kops ;
//   · TOUT VRM (`pro`) 20 € : tout, comptes illimités, Kops (cette offre SEULE).
//   Les prix, offres vendues et limites : api/_lib/plan-offres.js (`LIMITES_OFFRES`). `solo` (15 €) N'EST PLUS VENDU : ni
//   paiement, ni essai, ni écran ; un ancien abonnement à ses clés Stripe reste reconnu (rien ne lui est retiré).
//   Ce qui suit (20 déc.) reste vrai pour la mécanique, pas pour les offres.
// ⚠️⚠️ 20 déc. 2026 (Julien, mot pour mot : « le gratuit c'est bien ; 15 € une plateforme au choix (Vinted,
// Leboncoin, Vestiaire ou eBay), tout, illimité, compta comprise ; 20 € toutes les plateformes », puis « un plan à
// 10 balles où ça fait juste l'extension ») — remplace le 19 déc. (Solo 20 € / Pro 25 €) :
//
//   · GRATUIT (`gratuit`, aucun abonnement vivant) : Vinted seul ; l'extension sous QUOTAS (`QUOTAS_GRATUIT` :
//     5 republications et 10 messages aux favoris par mois, 2 offres acceptées par jour, comptés par le SERVEUR) ;
//     dans l'app un aperçu (Aujourd'hui et les ventes du mois, le reste en extrait flouté — CLAUDE.md §3).
//   · EXTENSION (`extension`, 10,00 € / mois `vrm_extension_mensuel` ; 100,00 € / an `vrm_extension_annuel`) :
//     une plateforme parmi `PLATEFORMES_EXTENSION` (Vinted aujourd'hui ; Vestiaire s'y ajoutera en UNE ligne quand
//     ses messages aux favoris marcheront), tous les gestes de l'extension sans limite (republier, favoris,
//     automatismes) ; l'app en aperçu + les écrans qui pilotent ces gestes ; ni compta, ni statistiques.
//   · UNE PLATEFORME (`solo`, 15,00 € / mois `vrm_solo_mensuel` ; 150,00 € / an `vrm_solo_annuel`) : UNE
//     plateforme choisie par LUI (jamais devinée), tout VRM sans limite, compta comprise.
//   · TOUTES LES PLATEFORMES (`pro`, 20,00 € / mois `vrm_toutes_mensuel` ; 200,00 € / an `vrm_toutes_annuel`).
//   · LES ACHATS ne sont JAMAIS limités dans une offre payante (`achatHorsPlan`).
//   · Kops, V-Tools (lecture de l'extension, `bilanlecture`) ne sont PAS des
//     plateformes : ce qu'ils lisent, ce sont des comptes VINTED (`plateformeDe`).
//   · ANCIEN ABONNÉ (abonnement fini, essai fini) : ce qui date d'AVANT la fin reste lisible (lecture seule) ; ce
//     qui date d'APRÈS, ou dont la date n'est pas sue, est flouté (`apresCoupure`) jusqu'à ce qu'il reprenne.
//
// UNE règle, UN propriétaire (§11) : l'app (src/abonnement/planVentes.js,
// App.jsx), le serveur (api/compte.js, notifications de vente, bilans, widget) ET
// l'extension (par la réponse de la route `permis`) suivent CE fichier — jamais une copie.
// Pur : aucune lecture, aucune écriture.
//
// ⚠️ « PAS SU » NE BRIDE JAMAIS UN ABONNÉ. Le plan vient du PRIX Stripe réel de SON
//    abonnement (jamais d'un champ du navigateur). Plan illisible, prix inconnu,
//    abonnement souscrit avant les CGV qui décrivent cette offre
//    (`CGV_PLANS_DEPUIS`), Solo SANS plateforme choisie ⇒ comportement libre :
//    tout compte. Le propriétaire de l'installation : tout, toujours.
// ⚠️ L'IDENTITÉ est celle de la PLATEFORME de la vente (la source qui l'a lue :
//    vente Vinted, vente Leboncoin…) — jamais un pseudo, jamais un titre. Et une
//    vente dont le compte n'est pas relevé n'est jamais écartée (« pas su » ne
//    vaut pas « oui ») : 50 comptes identiques ne changent rien à la règle.
// ⚠️ RIEN N'EST SUPPRIMÉ : une vente hors offre sort des TOTAUX et se montre en
//    aperçu (extrait net, reste flouté, `inert`) ; changer d'offre rend tout.
// ══════════════════════════════════════════════════════════════════════════════

export const PLAN_GRATUIT = 'gratuit';
export const PLAN_EXTENSION = 'extension';
export const PLAN_SOLO = 'solo';
export const PLAN_PRO = 'pro';
// (22 déc., NOUVELLE GRILLE de Julien, mot pour mot : « 20 €, c'est pour une seule plateforme ; pour 2 plateformes, c'est
// 25 € » ; « stock, compta, achats reliés, CRM, N° VRM, filigrane et IA : tout VRM dès 20 € pour UNE plateforme ») :
//   · 0 €  `gratuit`   : inchangé (Vinted, quotas, annonces actuelles lues à l'ouverture) ;
//   · 10 € `extension` (`vrm_extension_*`) : UNE plateforme choisie — Vinted (l'extension seule) ou eBay (la base : offres
//          aux personnes qui suivent, remise en vente, bordereaux) — sans limite, AUCUNE IA ;
//   · 20 € `pro`       (`vrm_toutes_*`) : UNE plateforme choisie (Vinted ou eBay), TOUT VRM (IA, CRM, stock, compta…) ;
//   · 25 € `illimite`  (`vrm_illimite_*`) : Vinted ET eBay, puis Leboncoin et Vestiaire, tout VRM, plafonds larges
//          (l'ancien « Illimité » est fusionné ici).
// Ce que chaque fonction demande au MINIMUM : `OFFRE_MINIMALE` (une ligne par fonction) — changer d'avis = une ligne.
// ⚠️ Un abonnement `pro` souscrit AVANT cette grille (`CGV_GRILLE_DEPUIS`) n'est jamais bridé à une plateforme.
// `solo` (15 €, « Une plateforme ») n'est plus vendu : ses abonnés gardent leur plateforme et tout VRM.
export const PLAN_ILLIMITE = 'illimite';
export const CGV_GRILLE_DEPUIS = '2026-12-22';
// Les CGV qui décrivent Solo = UNE PLATEFORME (public/legal/cgv.html, `CGV_VERSION`
// d'api/compte.js). Un abonnement Solo accepté AVANT n'est jamais bridé : ses CGV
// promettaient autre chose (un compte par plateforme ; tous ses comptes avant le 9 nov.).
export const CGV_PLANS_DEPUIS = '2026-12-19';
// L'offre Extension est décrite par les CGV du 20 déc. : un abonnement Extension accepté avant (impossible en
// principe) n'est jamais bridé.
export const CGV_EXTENSION_DEPUIS = '2026-12-20';
// Changer de plateforme : une fois tous les 30 jours (le premier choix est libre).
export const JOURS_CHANGEMENT_VENDEUR = 30;
const JOUR_MS = 86400000;

export const uidValide = (u) => /^\d{1,20}$/.test(String(u == null ? '' : u).trim());

// Les clés de recherche des six prix Stripe (geste de Julien, sans secret). (20 déc.) De NOUVELLES clés : un prix
// Stripe ne se modifie pas, il se recrée ; les nouveaux prix portent des clés neuves, les anciens sont archivés et
// leurs abonnés gardent leur prix (Stripe ne touche pas à un abonnement existant).
export const CLE_PRIX_EXTENSION = 'vrm_extension_mensuel';
export const CLE_PRIX_EXTENSION_ANNUEL = 'vrm_extension_annuel';
export const CLE_PRIX_SOLO = 'vrm_solo_mensuel';
export const CLE_PRIX_PRO = 'vrm_toutes_mensuel';
export const CLE_PRIX_SOLO_ANNUEL = 'vrm_solo_annuel';
export const CLE_PRIX_PRO_ANNUEL = 'vrm_toutes_annuel';
export const CLE_PRIX_ILLIMITE = 'vrm_illimite_mensuel';
export const CLE_PRIX_ILLIMITE_ANNUEL = 'vrm_illimite_annuel';
// Les clés d'AVANT (16,99 € / 19,99 € puis 20 € / 25 €) : un abonnement souscrit sous ces prix garde son plan
// (Solo = une plateforme, ou pas su s'il a accepté des CGV plus anciennes ; Pro = tout).
export const ANCIENNES_CLES_SOLO = Object.freeze(['vrm_mensuel']);
export const ANCIENNES_CLES_PRO = Object.freeze(['vrm_pro_mensuel', 'vrm_pro_annuel']);
// (1er déc., « 2 mois offerts ») L'année = 10 × le mois.
export const MOIS_PAYES_ANNUEL = 10;

// Les noms, phrases et montants des offres vivent dans plan-offres.js (la page
// d'accueil les lit sans emporter la règle) ; ré-exportés ici à l'identique.
import { PLATEFORMES_POUR_TOUS } from './plateformes-ouvertes.js';   // (23 déc.) la liste « Bientôt » : UNE source pour vendre et pour ouvrir
import { OFFRES, OFFRES_VENDUES, LIMITES_OFFRES, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES, PRIX_ANNUEL_CENTIMES, prixRemise, IA_EN_LIGNE } from './plan-offres.js';
export { OFFRES, OFFRES_VENDUES, LIMITES_OFFRES, PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES, PRIX_ANNUEL_CENTIMES, prixRemise, IA_EN_LIGNE };
// (21 déc.) Les offres qu'on peut PAYER (paiement, changement d'offre) et ESSAYER (3 jours sans carte) : jamais `solo`.
// (22 déc., grille) 10 €, 20 € et 25 €.
export const PLANS_PAYANTS = Object.freeze(OFFRES_VENDUES.filter((p) => p !== PLAN_GRATUIT));

// LES PLATEFORMES. Une seule liste, dans l'ordre de l'écran.
export const PLATEFORMES = Object.freeze(['vinted', 'leboncoin', 'ebay', 'vestiaire']);
// Les plateformes autres que Vinted (leurs ventes portent `compteDeVente`).
export const PLATEFORMES_SOLO = Object.freeze(['leboncoin', 'ebay', 'vestiaire']);
export const NOMS_PLATEFORMES_SOLO = Object.freeze({ vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' });
export const plateformeValide = (p) => PLATEFORMES.includes(String(p == null ? '' : p));
// (20 déc.) L'offre Extension et le Gratuit : les plateformes PERMISES. Aujourd'hui Vinted seul ; Julien : « Vinted
// ou Vestiaire Collective, quand les messages aux favoris Vestiaire marcheront » ⇒ ajouter 'vestiaire' ICI, rien d'autre.
// (22 déc., Julien : « l'abonnement à 10 €, qu'une seule application, au choix : Vinted ou eBay ; deux plateformes, c'est
// 20 € ») L'offre Extension couvre UNE plateforme CHOISIE par lui, rangée CÔTÉ SERVEUR (métadonnée `META_PLATEFORME` de
// SON abonnement Stripe, posée par la route `compte-vendeur` sur SON toucher confirmé — jamais par le navigateur), parmi
// `PLATEFORMES_EXTENSION_CHOIX`. On ne PROPOSE que celles de `PLATEFORMES_EXTENSION` (ouvertes aux clients : Vinted
// seul tant qu'eBay est fermé) ; aucun choix rangé ⇒ Vinted. Vinted : l'extension ; eBay : tout par le serveur (API eBay,
// `ACTIONS_EBAY_EXTENSION`). Leboncoin et Vestiaire s'y ajouteront de la même façon. Un seul prix Stripe Extension.
// (23 déc., Julien, lot essentiel-leger) La grille est la MÊME pour Vinted et pour eBay : 9,99 € et 19,99 € = Vinted OU eBay, au choix ;
// 24,99 € = les deux. eBay reste « Bientôt » dans le choix tant qu'il n'est pas ouvert (`PLATEFORMES_EXTENSION` ci-dessous).
export const PLATEFORMES_EXTENSION_CHOIX = Object.freeze(['vinted', 'ebay']);
// (23 déc., train 6 — « personne ne paie quelque chose de fermé ») Les plateformes PROPOSÉES au choix des offres à une
// plateforme (9,99 / 19,99) et l'offre à 24,99 (Vinted ET eBay) se DÉRIVENT de la liste « Bientôt » (api/_lib/plateformes-ouvertes.js
// `PLATEFORMES_POUR_TOUS`) : eBay fermé aux clients ⇒ eBay ne se choisit pas et 24,99 ne se paie pas ; ouvrir eBay (UNE ligne
// là-bas) rouvre les deux d'un coup. Jamais une seconde liste ici.
export const PLATEFORMES_EXTENSION = Object.freeze(PLATEFORMES_EXTENSION_CHOIX.filter((p) => PLATEFORMES_POUR_TOUS.includes(p)));
export const ILLIMITE_PLATEFORMES = Object.freeze(['vinted', 'ebay']);
export const illimiteOuvertAuxClients = () => ILLIMITE_PLATEFORMES.every((p) => PLATEFORMES_POUR_TOUS.includes(p));
// (22 déc., nouvelle grille) Les offres À UNE PLATEFORME choisie : 10 € et 20 € — mêmes choix, même rangement serveur.
export const PLANS_UNE_PLATEFORME = Object.freeze(['extension', 'pro']);
export const plateformeExtension = (choix) => (PLATEFORMES_EXTENSION_CHOIX.includes(String(choix == null ? '' : choix)) ? String(choix) : PLATEFORMES_EXTENSION[0]);
// ⚠️⚠️ (24 déc., Julien, par écrit : « il y a 2 offres à 10 € et 2 offres à 19,99 €. Donc, à chaque fois, une pour Vinted et une
// pour eBay ») LES OFFRES PAYANTES PAR SITE — la liste que l'écran montre et que le serveur vend : 9,99 € Vinted, 9,99 € eBay,
// 19,99 € Vinted, 19,99 € eBay (un prix Stripe par offre, le SITE rangé sur l'abonnement : `META_PLATEFORME`), puis 24,99 € les
// deux. Une version est OUVERTE quand son site l'est aux clients (`PLATEFORMES_EXTENSION`, dérivée de la liste « Bientôt ») ;
// fermée, elle se montre « Bientôt » et ne se paie pas. scripts/audit-offres-par-site.cjs refuse qu'une des quatre manque.
export const OFFRES_PAR_SITE = Object.freeze(PLANS_UNE_PLATEFORME.flatMap((plan) => PLATEFORMES_EXTENSION_CHOIX.map((site) => Object.freeze({ plan, site, cle: plan + ':' + site }))));
export const versionsDuPlan = (plan) => OFFRES_PAR_SITE.filter((v) => v.plan === plan);
export const versionOuverte = (plan, site, ouvertes = PLATEFORMES_EXTENSION) => PLANS_UNE_PLATEFORME.includes(plan) && PLATEFORMES_EXTENSION_CHOIX.includes(site) && ouvertes.includes(site);
// LE SITE CHOISI AU PAIEMENT (paiement, essai, changement d'offre) d'une offre à un site. `{ ok, plateforme }` :
//   · son choix, s'il est une version OUVERTE ⇒ ce site ;
//   · un site fermé (« Bientôt ») ou inconnu ⇒ refusé (jamais remplacé en silence par un autre) ;
//   · aucun choix : s'il n'existe qu'UNE version ouverte, c'est elle (rien à choisir) ; s'il y en a plusieurs ⇒ refusé :
//     le site n'est JAMAIS deviné (« pas su » ne vaut pas « oui »).
// Une offre qui n'est pas à un site (24,99 €) : `{ ok: true, plateforme: '' }`.
export function siteAuPaiement(plan, choix, ouvertes = PLATEFORMES_EXTENSION) {
  if (!PLANS_UNE_PLATEFORME.includes(plan)) return Object.freeze({ ok: true, plateforme: '' });
  const c = String(choix == null ? '' : choix).trim();
  if (c) return versionOuverte(plan, c, ouvertes) ? Object.freeze({ ok: true, plateforme: c }) : Object.freeze({ ok: false, plateforme: null, raison: PLATEFORMES_EXTENSION_CHOIX.includes(c) ? 'bientot' : 'plateforme' });
  return ouvertes.length === 1 ? Object.freeze({ ok: true, plateforme: ouvertes[0] }) : Object.freeze({ ok: false, plateforme: null, raison: 'choisir' });
}
export const PLATEFORMES_GRATUIT = Object.freeze(['vinted']);
// (19 déc., coordinateur) LA PLATEFORME D'UNE SOURCE DE LECTURE. Kops, V-Tools, « l'outil » de ses comptes
// d'achat ne lisent que des comptes VINTED : ils sont rangés sous Vinted, jamais une plateforme à part (un
// Solo « Vinted » a tous ses comptes Vinted, y compris ceux vus par Kops ou V-Tools). Inconnu ⇒ `null`.
// (23 déc.) Les sources « bots d'achat » : des outils tiers qui lisent des comptes VINTED (Kops, V-Tools, Souk ; un bot
// ajouté demain s'ajoute ICI). Les achats lus DIRECTEMENT sur Vinted ne sont pas des bots : ouverts à toutes les offres.
export const BOTS_ACHAT = Object.freeze(['kops', 'vtools', 'souk']);
export const NOMS_BOTS = Object.freeze({ kops: 'Kops', vtools: 'V-Tools', souk: 'Souk' });
export const estBotAchat = (s) => { const k = String(s == null ? '' : s).trim().toLowerCase().replace(/^v-tools$/, 'vtools'); return BOTS_ACHAT.includes(k); };
// (23 déc.) Chaque bot d'achat (`BOTS_ACHAT`, Souk compris) lit des comptes Vinted.
const SOURCES_VINTED = Object.freeze(['vinted', ...BOTS_ACHAT, 'v-tools', 'outil']);
export function plateformeDe(source) {
  const s = String(source == null ? '' : source).trim().toLowerCase();
  if (SOURCES_VINTED.includes(s)) return 'vinted';
  return plateformeValide(s) ? s : null;
}
// ── (21 déc. soir, Julien : « l'extension marche pour Leboncoin, Vestiaire sur l'offre à 20 euros » ; « oui eBay aussi à 20 € »)
// LA PLATEFORME EST-ELLE DANS L'OFFRE ? Le SEUL nom de cette règle, partout : le serveur (route `permis`, sorte
// 'plateforme', et chaque geste), l'extension (`plateformeDansOffre(site)` de background.js, qui demande cette sorte) et
// l'écran. Vinted : toutes les offres. Leboncoin, Vestiaire, eBay : Tout VRM seul (`LIMITES_OFFRES[plan].plateformes`).
// `plan` : 'gratuit' · 'extension' · 'pro' · 'solo' (ancien, bridé par `decisionGeste`) · `null` = abonnement pas encore
// exigé (comme avant : rien n'est limité) · `undefined` = PAS SU ⇒ non (seul Vinted reste).
// Le premier argument peut aussi être une RÈGLE (`regleDuPlan` : { plan, plateforme, bride }) : un ancien Solo bridé
// n'a que SA plateforme ; puis la même règle sur `r.plan`.
// (22 déc., grille 10 / 20 / 25 €) 10 € et 20 € (`PLANS_UNE_PLATEFORME`) : SA plateforme choisie, rangée par le serveur
// (`plateformeExtension` : Vinted sans choix) — portée par la RÈGLE ({ plan, plateforme }) ; un plan seul (sans la règle)
// n'ouvre que Vinted. 25 € (`illimite`) : toutes. Gratuit : Vinted.
export function plateformeDansOffre(plan, site) {
  const p = plateformeDe(site);
  if (!p) return false;
  if (plan && typeof plan === 'object') {
    if (PLANS_UNE_PLATEFORME.includes(plan.plan)) return p === plateformeExtension(plan.plateforme);
    if (plan.bride === true && plan.plateforme && plan.plateforme !== p) return false;
    return plateformeDansOffre(plan.plan == null ? null : plan.plan, p);
  }
  if (plan === undefined) return p === 'vinted';
  if (plan === null || plan === PLAN_SOLO) return true;
  if (PLANS_UNE_PLATEFORME.includes(plan)) return p === PLATEFORMES_EXTENSION[0];
  const L = LIMITES_OFFRES[plan];
  return !!L && (L.plateformes === 'toutes' || p === 'vinted');
}
// (22 déc. soir) DEUX PLATEFORMES DANS L'OFFRE ? « Mettre les articles d'un compte Vinted sur eBay » demande l'offre qui
// contient Vinted ET eBay (la porte unique : `plateformeDansOffre` sur les deux). Une offre à UNE plateforme (Solo, même
// ancien) ne le propose pas : ce geste relie deux plateformes. `null` (abonnement pas exigé) ⇒ oui ; `undefined` ⇒ non.
export function deuxPlateformesDansOffre(plan, a, b) {
  const p = plan && typeof plan === 'object' ? (plan.plan == null ? null : plan.plan) : plan;
  if (p === PLAN_SOLO) return false;
  return plateformeDansOffre(plan, a) === true && plateformeDansOffre(plan, b) === true;
}
// La métadonnée de SON abonnement Stripe qui porte la plateforme (posée par la route
// `compte-vendeur` ou au paiement — jamais par le navigateur), et `_le` sa date.
export const META_PLATEFORME = 'vrm_plateforme_solo';

// L'identifiant d'un compte vendeur, propre, ou `null` (illisible ⇒ pas su).
// Sert à dire « ce compte est CONNU » : un compte pas relevé n'est jamais écarté.
export function idCompteVendeur(plateforme, x) {
  const s = String(x == null ? '' : x).trim();
  if (plateforme === 'vinted') return uidValide(s) ? s : null;
  if (plateforme === 'leboncoin') { const id = s.replace(/^lbc-account:/i, ''); return /^[\w-]{1,64}$/.test(id) ? id : null; }
  if (plateforme === 'ebay') return s === 'principal' || /^[0-9a-f]{16}$/.test(s) ? s : null;
  if (plateforme === 'vestiaire') return s !== '-' && /^[\w-]{1,40}$/.test(s) ? s : null;
  return null;
}

// Le PLAN d'un prix Stripe. `pro` : la clé Toutes les plateformes (mois ou an, nouvelles ou anciennes), ou
// l'identifiant / la clé posé dans `STRIPE_PRIX_PRO` (facultatif). `solo` : la clé Une plateforme (mois ou an,
// ou l'ancienne `vrm_mensuel`). `extension` : la clé Extension (mois ou an). Autre chose ⇒ `null` (pas su).
export function planDuPrix(prix, { prixPro = '', cleSolo = CLE_PRIX_SOLO } = {}) {
  if (!prix || typeof prix !== 'object') return null;
  const id = String(prix.id || ''), cle = String(prix.lookup_key || '');
  const pro = String(prixPro || '').trim();
  if ((pro && (id === pro || cle === pro)) || cle === CLE_PRIX_PRO || cle === CLE_PRIX_PRO_ANNUEL || ANCIENNES_CLES_PRO.includes(cle)) return PLAN_PRO;
  if ((cleSolo && cle === cleSolo) || cle === CLE_PRIX_SOLO || cle === CLE_PRIX_SOLO_ANNUEL || ANCIENNES_CLES_SOLO.includes(cle)) return PLAN_SOLO;
  if (cle === CLE_PRIX_EXTENSION || cle === CLE_PRIX_EXTENSION_ANNUEL) return PLAN_EXTENSION;
  if (cle === CLE_PRIX_ILLIMITE || cle === CLE_PRIX_ILLIMITE_ANNUEL) return PLAN_ILLIMITE;
  return null;
}

// Le plan d'un ABONNEMENT Stripe (l'objet `subscription`) : un seul article,
// quantité 1. `{ plan, plateforme, plateformeLe, raison, prixId, articleId }` ;
// `plan` vaut `null` quand ce n'est pas sûr (plusieurs articles, prix inconnu,
// Solo aux CGV d'avant le 19 déc.).
const PLANS_META = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);
export function planDeLAbonnement(sub, opts = {}) {
  const vide = { plan: null, plateforme: null, plateformeLe: null, raison: 'illisible' };
  if (!sub || typeof sub !== 'object') return vide;
  const articles = sub.items && Array.isArray(sub.items.data) ? sub.items.data.filter(Boolean) : [];
  if (articles.length !== 1) return { ...vide, raison: 'articles' };
  const a = articles[0], p = a && (a.price || a.plan);
  if (!p || (a.quantity != null && a.quantity !== 1)) return { ...vide, raison: 'article' };
  const m = sub.metadata && typeof sub.metadata === 'object' ? sub.metadata : {};
  let plan = planDuPrix(p, opts);
  // (23 déc., prix gelé : « ton prix est gelé tant que tu restes abonné ») Un prix qui a perdu sa clé de recherche (Julien l'a
  // transférée à un NOUVEAU prix de la même offre) : l'abonnement garde son prix chez Stripe, et son offre se relit de
  // `vrm_plan`, rangé par le serveur à la souscription et au changement d'offre (jamais par le client).
  if (!plan && !String(p.lookup_key || '') && PLANS_META.includes(String(m.vrm_plan || ''))) plan = String(m.vrm_plan);
  let raison = plan ? null : 'prix-inconnu';
  // Solo souscrit sous des CGV qui promettaient autre chose : jamais bridé.
  if (plan === PLAN_SOLO && !(String(m.cgv_version || '') >= CGV_PLANS_DEPUIS)) { plan = null; raison = 'cgv-anterieures'; }
  if (plan === PLAN_EXTENSION && !(String(m.cgv_version || '') >= CGV_EXTENSION_DEPUIS)) { plan = null; raison = 'cgv-anterieures'; }
  // (22 déc.) Un `pro` souscrit sous les CGV d'avant la grille (« toutes les plateformes ») : jamais bridé ⇒ `illimite`.
  if (plan === PLAN_PRO && !(String(m.cgv_version || '') >= CGV_GRILLE_DEPUIS)) { plan = PLAN_ILLIMITE; raison = 'cgv-anterieures-grille'; }
  const brut = String(m[META_PLATEFORME] || '').trim();
  const plateforme = plateformeValide(brut) ? brut : null;
  const plateformeLe = plateforme && Number.isFinite(Date.parse(m[META_PLATEFORME + '_le'] || '')) ? String(m[META_PLATEFORME + '_le']) : null;
  return { plan, plateforme, plateformeLe, raison, prixId: String(p.id || ''), articleId: String(a.id || '') };
}

// LA RÈGLE DES VENTES. Entrée : ce que le serveur dit (`plan`, `plateformeSolo`
// — `{ id }` ou le nom —, `proprietaire`) ou la ligne `abonnements` (`comptesVendeurs`
// = `{ plateforme }`). Sortie : `{ plan, plateforme, bride }`. `bride` n'est vrai
// QUE pour un plan SÛR qui borne les plateformes, hors propriétaire : Une plateforme avec sa plateforme CHOISIE,
// Extension et Gratuit (Vinted, `PLATEFORMES_EXTENSION[0]`).
const LIBRE = Object.freeze({ plan: null, plateforme: null, bride: false });
const PLANS = Object.freeze([PLAN_GRATUIT, PLAN_EXTENSION, PLAN_SOLO, PLAN_PRO, PLAN_ILLIMITE]);
export const planValide = (p) => PLANS.includes(p);
export function regleVentes(x) {
  if (!x || typeof x !== 'object') return LIBRE;
  if (x.proprietaire === true) return Object.freeze({ plan: PLAN_ILLIMITE, plateforme: null, bride: false });
  const plan = planValide(x.plan) ? x.plan : null;
  if (plan === PLAN_GRATUIT) return Object.freeze({ plan, plateforme: PLATEFORMES_GRATUIT[0], bride: true });
  const ps = x.plateformeSolo;
  const cvs = x.comptesVendeurs && typeof x.comptesVendeurs === 'object' ? x.comptesVendeurs : null;
  const brut = ps && typeof ps === 'object' ? ps.id : (ps != null ? ps : (cvs ? cvs.plateforme : null));
  // (22 déc.) Extension : SA plateforme choisie (Vinted ou eBay), Vinted sans choix.
  // (22 déc., grille) 20 € (`pro`) : pareil — UNE plateforme choisie, Vinted sans choix.
  if (plan === PLAN_EXTENSION || plan === PLAN_PRO) return Object.freeze({ plan, plateforme: plateformeExtension(brut), bride: true });
  const p = plateformeValide(brut) ? String(brut) : null;
  const bride = plan === PLAN_SOLO && !!p;
  return Object.freeze({ plan, plateforme: bride ? p : null, bride });
}

// La vente (ou l'annonce, le colis à envoyer, l'offre) d'un compte VINTED est-elle
// HORS de l'offre ? Vrai seulement si : Solo sûr, plateforme choisie qui n'est PAS
// Vinted, et le compte de la vente est connu. Compte pas relevé ⇒ jamais écartée.
export function venteHorsPlan(regle, uid) {
  if (!regle || regle.bride !== true || !regle.plateforme || regle.plateforme === 'vinted') return false;
  return uidValide(uid);
}

// La vente d'un compte Leboncoin / eBay / Vestiaire est-elle HORS de l'offre ?
// `compte` : l'identité que la vente porte (`compteDeVente`, api/_lib/comptes-exclus.js).
// Vrai seulement si : Solo sûr, plateforme choisie ≠ celle de la vente, compte connu.
export function venteAutreHorsPlan(regle, plateforme, compte) {
  if (!regle || regle.bride !== true || !regle.plateforme || !PLATEFORMES_SOLO.includes(plateforme)) return false;
  if (regle.plateforme === plateforme) return false;
  return !!idCompteVendeur(plateforme, compte);
}
// Un COMPTE VENDEUR lu par une SOURCE (vinted, kops, vtools, leboncoin, ebay, vestiaire)
// est-il hors de l'offre ? Kops / V-Tools ⇒ Vinted. Source inconnue ⇒ jamais (pas su).
export function compteVendeurHorsPlan(regle, source, id) {
  const p = plateformeDe(source);
  if (!p) return false;
  return p === 'vinted' ? venteHorsPlan(regle, id) : venteAutreHorsPlan(regle, p, id);
}
// LES ACHATS : jamais limités dans une offre payante, quelle que soit la source (21 déc. : le Gratuit n'a plus de quota
// d'achats reliés ; VRM y est en aperçu).
export const achatHorsPlan = () => false;
// Une plateforme au moins est-elle bridée ? (Solo sûr, plateforme choisie.)
export const brideAutres = (r) => !!r && r.bride === true && !!r.plateforme;
// La signature de la règle : change QUAND la plateforme change (l'app se remonte).
export const signatureRegle = (r) => (r && r.bride === true && r.plateforme ? (r.plan || 'solo') + ':' + r.plateforme : 'libre');

// Les comptes Vinted dont les VENTES sont hors de l'offre (pour dire leurs noms).
export function comptesHorsPlan(regle, comptes) {
  if (!regle || !regle.bride) return [];
  return (Array.isArray(comptes) ? comptes : []).filter((c) => c && venteHorsPlan(regle, c.uid != null ? c.uid : c.vinted_user_id));
}

// Le prochain changement permis (ISO) ; `null` = permis maintenant. Premier
// choix (aucune date) : permis. Date illisible ⇒ permis (on ne bloque pas sur un « pas su »).
export function prochainChangement(le, maintenant = Date.now()) {
  const t = Date.parse(le || '');
  if (!Number.isFinite(t)) return null;
  const fin = t + JOURS_CHANGEMENT_VENDEUR * JOUR_MS;
  return fin > maintenant ? new Date(fin).toISOString() : null;
}

// ══════════════════════════════════════════════════════════════════════════════
// (20 déc.) CE QUE CHAQUE OFFRE OUVRE — LES DROITS, LES GESTES, LES QUOTAS, LA COUPURE
// ══════════════════════════════════════════════════════════════════════════════
// LES QUOTAS DU GRATUIT (Julien, 20 déc.), comptés par le SERVEUR (route `permis`, table `quotas_gratuits`,
// migration 063), par compte VRM, au jour, au mois civil ou à la semaine (lundi → dimanche), heure de Paris.
// (21 déc., Julien : « 2 offres acceptées par jour ») `offre` : les offres acceptées seules par le moteur, 2 par jour ;
// le quota d'achats reliés est retiré.
// (21 déc., décision finale) « 5 republications, 10 messages aux favoris PAR MOIS » : les plafonds viennent de
// `LIMITES_OFFRES.gratuit` (plan-offres.js), jamais recopiés ici.
const LG = LIMITES_OFFRES.gratuit;
export const QUOTAS_GRATUIT = Object.freeze({
  republication: Object.freeze({ plafond: LG.republications, periode: 'mois' }),
  offre: Object.freeze({ plafond: LG.offresJour, periode: 'jour' }),
  favori: Object.freeze({ plafond: LG.favoris, periode: 'mois' }),
});
export const ACTIONS_QUOTA = Object.freeze(Object.keys(QUOTAS_GRATUIT));

// (21 déc., Julien : « même 10 euros, il n'y a pas les ventes, il n'y a pas les achats ») Extension comme Gratuit côté
// VRM : `app: 'apercu'` (tout flouté, Aujourd'hui compris) ; ses gestes de l'extension restent, sans quota.
// Ce que l'offre ouvre. `app` : 'complete' (tout VRM) · 'pilotage' (aperçu + écrans qui pilotent les gestes de
// l'extension) · 'apercu' (Aujourd'hui, ventes du mois, le reste en extrait flouté). `plateformes` : `null` = toutes.
// Plan `null` (pas su, abonnement d'avant) ⇒ tout : « pas su » ne bride jamais un abonné.
// `offresAutoVinted` (20 déc., Julien : dans l'offre à 10 €, « un prix minimum à accepter et l'extension accepte toute
// seule les offres au-dessus, en envoyant un message ») : l'acceptation automatique au-dessus du « Prix mini accepté »,
// le message d'acceptation et le réglage lui-même. Extension et au-dessus : sans limite ; Gratuit (21 déc.) : sous le
// quota `offre` (2 par jour). Côté geste, c'est la sorte `offre` de `decisionGeste` (une offre acceptée par le moteur).
// `reglagesAutomatismes` : l'écran Automatismes reste lisible et modifiable (route `automatismes`, api/_lib/automatismes.js).
// (22 déc., Julien — « gratuits légers ») Des droits de plus, lus par le serveur (route `lignes-geste`, cron), l'app et
// l'extension, jamais recalculés ailleurs :
//   · `ia` : l'IA (celle de Chrome comme une IA en ligne) — LA porte unique est `iaPermise(plan)` ci-dessous ;
//   · `historique` : ventes passées, achats, transactions anciennes rangés. Gratuit : non (ses annonces ACTUELLES seules) ;
//   · `captureFond` : une lecture en tâche de fond est rangée. Gratuit : non — une lecture ponctuelle à l'ouverture de
//     l'app ou du panneau (`api/_lib/gratuits-legers.js`, fenêtre ouverte par le serveur) ;
//   · `totaux` : sommes, totaux, analyses, compta. Gratuit et 9,99 € : non (23 déc., le détail reste lisible) ;
//   · `effacementInactif` : données effacées après 3 mois sans utilisation (Gratuit jamais payé seulement ; tâche ÉTEINTE
//     tant que Julien ne l'a pas allumée, api/_lib/gratuits-legers.js).
// (22 déc., NOUVELLE GRILLE) CE QUE CHAQUE FONCTION DEMANDE AU MINIMUM — la table unique. Rang : gratuit 0 · extension
// (10 €) 1 · pro (20 €) et solo (ancien 15 €, rien ne lui est retiré) 2 · illimite (25 €) 3. Julien a tranché le 22 déc. :
// tout VRM dès 20 € pour UNE plateforme ; deux plateformes ou plus ⇒ 25 €. Changer d'avis = changer UNE ligne.
export const RANG_OFFRE = Object.freeze({ gratuit: 0, extension: 1, solo: 2, pro: 2, illimite: 3 });
// (22 déc. soir) 9,99 € = tout VRM SANS IA sur sa plateforme : stock, achats reliés, N° VRM, filigrane dès `extension` ;
// (23 déc.) la compta (totaux, analyses, statistiques, export) dès 19,99 € — le détail des ventes et des achats reste à 9,99 € ;
// l'IA, le CRM (et Kops, `LIMITES_OFFRES`) dès 19,99 € ; plusieurs plateformes à 24,99 €.
export const OFFRE_MINIMALE = Object.freeze({
  ia: PLAN_PRO,                    // l'IA (celle de Chrome comme une IA en ligne) — JAMAIS à 10 €
  negociation: PLAN_PRO,           // (26 déc., Julien) la contre-offre AUTOMATIQUE par paliers : 19,99 € et + ; à la main, toutes les offres
  crm: PLAN_PRO,                   // fiches acheteurs (23 déc., arbitrage n° 3 : relances prédéfinies et évaluation de l'acheteur = automatisations, dès 9,99 €)
  // ⚠️ (23 déc., Julien, lot essentiel-leger) « le stock ne peut plus être juste » sans tout VRM : l'ÉCRAN Stock dès 19,99 €.
  // Les numéros eux-mêmes ne changent jamais (aucune réattribution) ; le N° reste visible sur la fiche, les rangées et le
  // bordereau ; seule la vue du Stock est fermée (src/abonnement/stockOffre.js, `EcranStockFerme`).
  stock: PLAN_PRO,
  compta: PLAN_PRO,                      // (23 déc., Julien : « à partir de 19,99 la compta ») totaux, analyses, statistiques, export, URSSAF
  // (23 déc., essentiel-leger) Relier une vente à son achat (et le bénéfice), la numérotation VRM, le filigrane : Tout VRM.
  achatsRelies: PLAN_PRO,
  emails: PLAN_EXTENSION,                // (26 déc.) e-mails reliés et triés, dès 9,99 € (app et extension)
  numerosVrm: PLAN_PRO,                  // N° de rangement VRM (pool, N° donné seul, N° VRM tamponné)
  filigrane: PLAN_PRO,
  messagerieIaEbay: PLAN_PRO,      // l'IA dans la messagerie eBay
  // (23 déc., Julien : « Kops, c'est dans l'option payante » ; « Kops, V-Tools, Souk… tous les bots ») LES BOTS D'ACHAT
  // (`BOTS_ACHAT`) : l'offre qui les ouvre. Paramétrable ICI seulement (app, serveur et extension lisent cette ligne).
  bots: PLAN_PRO,
  // (23 déc., Julien, gratuit et 9,99 € : « tu peux voir le détail, mais pas la somme et les calculs qui vont avec » ; « ni
  // les analyses ») LES SOMMES, CALCULS, STATISTIQUES ET ANALYSES : l'offre qui les ouvre. En dessous, un faux gabarit
  // (src/abonnement/calculsOffre.js), jamais le vrai chiffre ; le détail (chaque vente, chaque achat) reste net.
  calculs: PLAN_PRO,
  plusieursPlateformes: PLAN_ILLIMITE,   // Vinted ET eBay
  leboncoin: PLAN_ILLIMITE,        // quand ils ouvriront
  vestiaire: PLAN_ILLIMITE,
});
// La fonction est-elle ouverte à ce plan ? Plan `null` (pas su, paiements pas ouverts) ⇒ oui : « pas su » ne bride
// jamais un abonné. Fonction inconnue ⇒ non (liste fermée).
export function offreOuvre(plan, fonction) {
  if (plan == null) return true;
  const min = OFFRE_MINIMALE[String(fonction || '')];
  if (!min) return false;
  const r = RANG_OFFRE[plan];
  return r != null && r >= RANG_OFFRE[min];
}
// (21 déc., décision finale) `comptesVinted` (1 · 5 · null = sans limite), `kops`, `crm`, `numerosVrm`, `achatsRelies`,
// `filigrane` et `app` viennent de `LIMITES_OFFRES` (plan-offres.js). Plan `null` (pas su, abonnement d'avant, paiements pas
// encore ouverts) ⇒ tout, comme avant. Un ancien `solo` : tout sauf Kops.
// (22 déc., grille 10 / 20 / 25 €) 20 € (`pro`) = tout VRM sur UNE plateforme ; 25 € (`illimite`) = toutes ; les droits
// « tout VRM » se lisent dans la table `OFFRE_MINIMALE` (offreOuvre).
const limitesDe = (plan) => LIMITES_OFFRES[plan] || (plan === PLAN_SOLO || plan == null ? LIMITES_OFFRES.illimite : LIMITES_OFFRES.pro);
export function droitsDuPlan(plan, site = undefined) {
  const L = limitesDe(plan);
  // (24 déc.) 9,99 € : la portée de l'app dépend du SITE de son offre (Vinted = l'extension seule ; eBay = l'app restreinte, sans
  // automatisations) — `porteeApp`, plus bas. Sans site dit, Vinted (le plus fermé : « pas su » ferme).
  if (plan === PLAN_EXTENSION) {
    const d = droitsDuPlanBase(plan, L);
    const portee = porteeApp(plan, site);
    return Object.freeze({ ...d, app: portee, appComplete: false, detailApp: portee === PORTEE_EBAY && d.historique === true, automatismes: portee === PORTEE_EBAY ? false : d.automatismes });
  }
  const d = droitsDuPlanBase(plan, L);
  return Object.freeze({ ...d, appComplete: d.app === 'complete', detailApp: d.historique === true });
}
function droitsDuPlanBase(plan, L) {
  // (23 déc.) Kops et les autres bots : `OFFRE_MINIMALE.bots` (un ancien `solo` : non, comme avant).
  const commun = { comptesVinted: L.comptesVinted, kops: plan === PLAN_SOLO ? false : offreOuvre(plan, 'bots'), calculs: offreOuvre(plan, 'calculs'), negociation: offreOuvre(plan, 'negociation'), stock: offreOuvre(plan, 'stock'), crm: L.crm, numerosVrm: L.numerosVrm, achatsRelies: L.achatsRelies, filigrane: L.filigrane };
  if (plan === PLAN_GRATUIT) return Object.freeze({ ...commun, app: L.app, compta: false, export: false, statistiques: false, automatismes: false, offresAutoVinted: true, reglagesAutomatismes: true, quotas: QUOTAS_GRATUIT, plateformes: PLATEFORMES_GRATUIT, ia: false, historique: false, captureFond: false, totaux: false, effacementInactif: true });
  const tout = offreOuvre(plan, 'compta');
  const unePf = PLANS_UNE_PLATEFORME.includes(plan);
  return Object.freeze({ ...commun, app: tout ? 'complete' : L.app, compta: tout, export: tout, statistiques: tout, automatismes: true, offresAutoVinted: true, reglagesAutomatismes: true, quotas: null,
    plateformes: unePf ? PLATEFORMES_EXTENSION : null, ia: iaPermise(plan), historique: true, captureFond: true, totaux: tout, effacementInactif: false });
}

// ══════════════════════════════════════════════════════════════════════════════
// (24 déc. 2026) 9,99 € = L'EXTENSION SEULE (Vinted) · eBay : L'APP RESTREINTE — LA RÈGLE DES ÉCRANS DE L'APP
// ══════════════════════════════════════════════════════════════════════════════
// Julien, écrit le 24 déc. : « est-ce qu'on priverait pas d'accès les personnes à l'application VRM pour 9,99 ? », puis
// « Ouais, je pense qu'on va partir là-dessus » ; à la question de l'offre eBay : « eBay garde l'app » ; puis « on met rien »
// (ni achats ni ventes) : « si jamais il clique sur le moindre onglet autre que son profil, ça lui met : passer à l'offre à
// 19,99 € ». Remplace « l'Essentiel allégé » du 23 déc. (docs/passation/2026-12-24-essentiel-extension.md).
//   · 9,99 € VINTED (`extension`, site vinted — ou site PAS SU) : portée `extension`. Dans l'app : Réglages (Mon compte : profil,
//     abonnement, connexion) et le Menu ; tout autre écran est FERMÉ (non monté) : l'île « Passer à 19,99 € ».
//   · 9,99 € eBAY (`extension`, site ebay) : portée `ebay`. Les écrans eBay de base (annonces, ventes, offres, bordereaux) et les
//     comptes ; SANS automatisations (`droitsDuPlan(plan, 'ebay').automatismes === false`, route eBay `ACTIONS_EBAY_AUTOMATISMES`).
//   · Gratuit : `apercu` (inchangé) · 19,99 €, 24,99 €, ancien solo, plan `null` (paiements pas exigés) : `complete` (inchangé).
//   · Propriétaire de l'installation : jamais bridé (`PLAN_PROPRIETAIRE` ⇒ `complete` ; la route le traite avant).
// LISTES FERMÉES : un écran absent est FERMÉ (« pas su » ferme). Changer d'avis = changer UNE liste ici.
export const PORTEE_COMPLETE = 'complete';
export const PORTEE_APERCU = 'apercu';
export const PORTEE_EXTENSION = 'extension';
export const PORTEE_EBAY = 'ebay';
export const PORTEES_APP = Object.freeze([PORTEE_COMPLETE, PORTEE_APERCU, PORTEE_EXTENSION, PORTEE_EBAY]);
// L'offre qui rouvre toute l'app (le bouton « Passer à 19,99 € »).
export const OFFRE_CIBLE_APP = PLAN_PRO;
// Les onglets de l'app ouverts à 9,99 € Vinted : Réglages (profil, Mon compte, abonnement) et le Menu (la navigation : chaque
// tuile mène à l'île).
// (24 déc., soir, Julien) + la page de l'extension et Connexions : sans elles, un client ne peut ni installer ni relier l'extension.
// (24 déc., train app 7 — décision : « c'est son argent », IBAN et filleuls ; sans lui la clause Parrainage des CGV v10 serait
// fausse) + Parrainage, à 9,99 € Vinted comme à 9,99 € eBay.
// (24 déc., Julien, après explication : « Ah oui, bien sûr, ouais, on fait ça, hein. ») + « À distance » : piloter depuis le téléphone
// l'extension restée allumée sur l'ordinateur (répondre, accepter / contre-offre, republier, pause, reprendre, tout arrêter). Ses
// gestes passent par la file `cmd_dist_*` (famille 'commande' de 9,99 €, api/_lib/gratuits-legers.js `FAMILLES_PLAN`, revérifiée
// par api/_lib/lignes-geste.js) ; l'écran n'y montre que ce qu'il faut pour agir (src/aDistance/EcranADistance.jsx `restreint`).
// « Mes comptes » (`vintedaccounts`), Ventes, Annonces, Stock, Argent restent fermés. Gratuit : la famille n'y est pas (403 « offre »).
// (26 déc., Julien, écrit : « à partir de 9,99, je veux quand même qu'on puisse avoir le tri des mails, que l'on puisse relier ses
// mails à l'application ») + « E-mails » (`emails`), à 9,99 € Vinted comme à 9,99 € eBay : relier sa boîte et lire ses e-mails triés.
// Le même écran vit dans l'extension (vrm-mails.js). Les N° VRM et les achats reliés n'y passent pas (`droitsEmails`, plus bas).
export const ECRANS_APP_EXTENSION = Object.freeze(['settings', 'menu', 'extension', 'connexions', 'parrainage', 'adistance', 'emails']);
// À 9,99 € eBay : + les écrans eBay de base (annonces, ventes et bordereaux, messages et offres, l'espace eBay) et ses comptes.
export const ECRANS_APP_EBAY = Object.freeze(['settings', 'menu', 'annonces', 'ventes', 'messages', 'espace_ebay', 'ebay', 'ebay_annonces', 'cat_bord', 'messites', 'vintedaccounts', 'parrainage', 'emails']);
// Les catégories de Réglages ouvertes (src/parametres/categories.js, et `site-ebay` : les réglages du site eBay).
// (24 déc., soir) + Apparence (langue, thème) et Notifications : régler l'essentiel ; le lien de parrain est dans Mon compte.
export const REGLAGES_APP_EXTENSION = Object.freeze(['compte', 'apparence', 'notifications']);
export const REGLAGES_APP_EBAY = Object.freeze(['compte', 'plateformes', 'ventes', 'apparence', 'notifications', 'aide', 'site-ebay']);
// Les actions de la route eBay fermées à 9,99 € eBay : les AUTOMATISMES (réglage et passage des automatismes eBay, des relances
// et de l'évaluation automatiques). Les lire reste permis (l'écran dit « dès 19,99 € »).
export const ACTIONS_EBAY_AUTOMATISMES = Object.freeze(['autoregler', 'autolancer', 'crmregler', 'crmpasser']);
export function porteeApp(plan, site = undefined) {
  if (plan == null || plan === PLAN_PROPRIETAIRE) return PORTEE_COMPLETE;
  if (plan === PLAN_GRATUIT) return PORTEE_APERCU;
  if (plan === PLAN_EXTENSION) return site === 'ebay' ? PORTEE_EBAY : PORTEE_EXTENSION;   // site pas su ⇒ Vinted (fermé)
  return RANG_OFFRE[plan] != null ? PORTEE_COMPLETE : PORTEE_EXTENSION;                   // plan inconnu ⇒ fermé
}
export function ecranAppOuvert(portee, ecran) {
  if (portee === PORTEE_COMPLETE || portee === PORTEE_APERCU) return true;
  const e = String(ecran == null ? '' : ecran);
  if (portee === PORTEE_EXTENSION) return ECRANS_APP_EXTENSION.includes(e);
  if (portee === PORTEE_EBAY) return ECRANS_APP_EBAY.includes(e);
  return false;   // portée inconnue ⇒ fermé
}
export function reglageAppOuvert(portee, categorie) {
  if (portee === PORTEE_COMPLETE || portee === PORTEE_APERCU) return true;
  const c = String(categorie == null ? '' : categorie);
  if (portee === PORTEE_EXTENSION) return REGLAGES_APP_EXTENSION.includes(c);
  if (portee === PORTEE_EBAY) return REGLAGES_APP_EBAY.includes(c);
  return false;
}
// Les 3 avantages de 19,99 € dits sur la carte : les fonctions que `OFFRE_MINIMALE` réserve à l'offre cible, dans cet ordre.
export const AVANTAGES_APP = Object.freeze(['stock', 'compta', 'ia'].filter((k) => OFFRE_MINIMALE[k] === OFFRE_CIBLE_APP));
// LES ROUTES DE DONNÉES DE L'APP (le widget de l'iPhone : colis à envoyer, ventes du jour). À la portée `extension`, aucune n'est
// servie ; à la portée `ebay`, elles servent ses données eBay (ses ventes, ses colis : les écrans de base) ; la route eBay a sa
// propre porte (`decisionEbayPlan`, automatismes fermés).
// (24 déc.) + `automatismes` : l'écran Automatismes de l'app (la route laisse passer ce que l'extension règle, `par: 'extension'`).
export const ROUTES_APP = Object.freeze(['widget', 'automatismes']);
export function routeAppOuverte(portee, route) {
  if (!ROUTES_APP.includes(String(route || ''))) return true;
  return portee !== PORTEE_EXTENSION;
}
// (26 déc.) CE QUE L'ÉCRAN « E-MAILS » MONTRE SELON L'OFFRE (la route `/api/email-rattacher?mode=journal` l'applique, api/_lib/
// emails-offre.js ; l'app et l'extension lisent sa réponse). `emails` : dès 9,99 €. `numeros` : le N° VRM lu dans un e-mail.
// `achats` : le chemin vers un achat relié. Plan `null` (pas exigé, pas su) ⇒ tout, comme partout.
export const droitsEmails = (plan) => Object.freeze(plan === PLAN_PROPRIETAIRE ? { emails: true, numeros: true, achats: true }
  : { emails: offreOuvre(plan, 'emails'), numeros: offreOuvre(plan, 'numerosVrm'), achats: offreOuvre(plan, 'achatsRelies') });
// (21 déc.) LE COMPTE VINTED d'un geste est-il dans l'offre ? `rang` : sa place parmi les comptes Vinted que le serveur a
// vus pour ce compte VRM (1 = le premier ; migration 064 `vrm_compte_offre_prendre`), `-1` = plus de place, `null` = pas su.
// Rend 'ok' · 'comptes' (au-delà de la limite) · 'pas-su' (rang pas lu, ou compte pas dit alors que l'offre limite).
export function decisionCompte(plan, rang) {
  const max = droitsDuPlan(plan).comptesVinted;
  if (max == null) return 'ok';
  if (rang === null || rang === undefined || !Number.isInteger(rang)) return 'pas-su';
  if (rang < 1) return 'comptes';
  return rang <= max ? 'ok' : 'comptes';
}

// (22 déc., Julien : « l'offre à 10 € n'a AUCUNE IA, ni en ligne ni celle de Chrome ; l'IA est réservée à partir de
// 20 € ») LA PORTE DE L'IA — la SEULE, lue dans `OFFRE_MINIMALE.ia`. L'app (src/iaNavigateur.js `apiModele`), le serveur
// (toute IA en ligne, `droitsIa`) et l'extension la suivent. Aucune autre liste d'offres IA ne doit exister.
// (23 déc., intégration IA — grille du 22 déc.) :
//   · FERMÉE : Gratuit, 9,99 € (`extension`), et « PAS SU » (plan `null`, inconnu, illisible) ;
//   · OUVERTE : 19,99 € (`pro`), 24,99 € (`illimite`), l'ancien `solo` (abonnés d'avant, jamais bridés), le propriétaire
//     (`PLAN_PROPRIETAIRE`, posé seulement d'après le serveur).
// Sans IA, chaque fonction garde ses RÈGLES (catalogue, champs) : seule l'aide de l'IA se tait.
// La traduction intégrée au navigateur (API Translator) n'est pas une IA qui rédige : elle reste.
// ⚠️ La porte de l'offre ne suffit pas pour l'IA EN LIGNE : elle reste fermée aux clients tant que le banc n'a pas dit
// « PRÊT » (api/_lib/ia-en-ligne.js `iaOuverteDe`, Administration → « Tester l'IA »).
export const PLAN_PROPRIETAIRE = 'proprietaire';
// (23 déc.) Les offres cibles, lues dans la table (changer d'avis = UNE ligne de `OFFRE_MINIMALE`).
export const OFFRE_CIBLE_BOTS = OFFRE_MINIMALE.bots;
export const OFFRE_CIBLE_CALCULS = OFFRE_MINIMALE.calculs;
// (23 déc., essentiel-leger) L'offre qui ouvre l'écran Stock (la carte « Disponible avec Tout VRM »).
export const OFFRE_CIBLE_STOCK = OFFRE_MINIMALE.stock;
export const stockOuvert = (plan) => plan === PLAN_PROPRIETAIRE || offreOuvre(plan, 'stock');
// Les offres SANS sommes ni calculs (aujourd'hui : gratuit et 9,99 €), dérivées de la table.
export const OFFRES_SANS_CALCULS = Object.freeze(Object.keys(RANG_OFFRE).filter((p) => !offreOuvre(p, 'calculs')));
export const calculsOuverts = (plan) => plan === PLAN_PROPRIETAIRE || offreOuvre(plan, 'calculs');
// (23 déc.) Les champs de SOMMES de la réponse du widget (api/widget.js) : `null` hors offre — jamais le vrai chiffre dans
// la réponse. Les colis (à envoyer, à retirer) restent : c'est du détail, pas un calcul d'argent.
export const CHAMPS_CALCULS_WIDGET = Object.freeze(['moneyMonth', 'salesMonth', 'moneyAuMoins', 'moneyNonComptees', 'received', 'receivedAuMoins', 'receivedManque', 'receivedADater', 'pending']);
export function masquerCalculs(corps, plan) {
  if (!corps || typeof corps !== 'object' || plan == null || calculsOuverts(plan)) return corps;
  const c = { ...corps };
  for (const k of CHAMPS_CALCULS_WIDGET) if (k in c) c[k] = null;
  c.calculs = { ferme: true, offre: OFFRE_CIBLE_CALCULS };
  return c;
}
// ════════════════════════════════════════════════════════════════════════════
// (23 déc., Julien, lot essentiel-leger) LES FLUX QUE L'EXTENSION N'ENVOIE PLUS hors de l'offre qui les lit.
// Gratuit et 9,99 € n'ont ni la compta ni la santé détaillée des comptes : ce qui ne sert QU'À elles ne part plus au
// serveur. Mesuré dans le code (23 déc.) : `_profile` (le profil DU VENDEUR : photo, Compte relié, vacances, facture),
// `_feedbacks` (avis reçus : règle « avis », alerte avis négatif) et `_membres` (note de l'acheteur sur la fiche d'une
// vente) servent des écrans ouverts à 9,99 ⇒ JAMAIS coupés. Coupés :
//   · compta : `_billing` (porte-monnaie, sommes), `_releve_*` et `_versement_*` (date de versement du CA déclaré ; la
//     transaction 450 reste la source principale), `_forme_releve` ;
//   · santé détaillée : `_avis_laisses` (lu par la seule santé des comptes, une analyse).
// LA règle : `fluxHorsOffre(plan, id)` — vrai seulement pour un plan LU qui n'ouvre pas la compta (`compta`). Plan `null`
// (pas su, abonné d'avant, paiements pas exigés) ⇒ faux : rien n'est coupé. La MÊME liste : l'extension (background.js
// `FLUX_HORS_OFFRE_RE`, vérifiée par scripts/audit-essentiel-leger.cjs), la route `lignes-geste`, la migration 076.
// Rien de déjà rangé n'est supprimé : une ligne refusée laisse celle d'avant telle quelle.
// ════════════════════════════════════════════════════════════════════════════
export const FLUX_HORS_OFFRE = Object.freeze([
  Object.freeze({ nom: 'compta', re: /^harvest_[1-9]\d{0,19}_(?:billing|forme_releve|releve_[A-Za-z0-9_-]{1,40}|versement_[A-Za-z0-9_-]{1,40})$/ }),
  Object.freeze({ nom: 'sante', re: /^harvest_[1-9]\d{0,19}_avis_laisses$/ }),
]);
export const familleFluxHorsOffre = (id) => { const s = String(id == null ? '' : id); const f = FLUX_HORS_OFFRE.find((x) => x.re.test(s)); return f ? f.nom : null; };
export const PLANS_FLUX_LEGERS = Object.freeze(Object.keys(RANG_OFFRE).filter((p) => !offreOuvre(p, 'compta')));
export function fluxHorsOffre(plan, id) {
  if (typeof plan !== 'string' || RANG_OFFRE[plan] == null || plan === PLAN_PROPRIETAIRE) return false;
  if (offreOuvre(plan, 'compta')) return false;
  return familleFluxHorsOffre(id) != null;
}
export const PHRASE_FLUX_HORS_OFFRE = 'Ton porte-monnaie et tes relevés ne sont pas envoyés à VRM : la compta est dans l’offre Pro.';
export const PLANS_SANS_IA = Object.freeze(Object.keys(RANG_OFFRE).filter((p) => !offreOuvre(p, 'ia')));
export const iaPermise = (plan) => plan === PLAN_PROPRIETAIRE || (typeof plan === 'string' && RANG_OFFRE[plan] != null && offreOuvre(plan, 'ia'));
// Le plan qui décide de l'IA, depuis la RÉPONSE DU SERVEUR (`/api/compte` : `plan`, `planRaison`, `proprietaire`) — jamais
// d'un champ écrit par le navigateur. Propriétaire ⇒ `PLAN_PROPRIETAIRE` ; un abonnement d'avant les CGV des plans, laissé
// sans plan pour n'être jamais bridé (`planRaison` « cgv-anterieures », planDeLAbonnement) ⇒ `solo` (rien ne lui est retiré) ;
// sinon le plan lu ; rien de lisible ⇒ `null` (pas su ⇒ fermée).
export function planIaDe(x) {
  if (!x || typeof x !== 'object') return null;
  if (x.proprietaire === true) return PLAN_PROPRIETAIRE;
  if (typeof x.plan === 'string' && x.plan) return x.plan;
  if (planValide(x.planPaye)) return x.planPaye;   // (26 déc.) tout est ouvert, SON offre dit encore SON IA
  if (x.planRaison === 'cgv-anterieures') return PLAN_SOLO;
  return null;
}

// LA PÉRIODE d'un quota, en heure de Paris : `D2026-12-21` (le jour), `M2026-12` (mois civil) ou `S2026-12-14`
// (le lundi de la semaine).
function partsParis(t) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
  const o = {}; for (const x of f.formatToParts(new Date(t))) o[x.type] = x.value;
  return { a: Number(o.year), m: Number(o.month), j: Number(o.day) };
}
export function periodeQuota(action, maintenant = Date.now()) {
  const q = QUOTAS_GRATUIT[action];
  if (!q) return null;
  const { a, m, j } = partsParis(maintenant);
  if (q.periode === 'jour') return `D${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
  if (q.periode === 'mois') return `M${a}-${String(m).padStart(2, '0')}`;
  const d = new Date(Date.UTC(a, m - 1, j));
  const lundi = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * JOUR_MS);
  return `S${lundi.toISOString().slice(0, 10)}`;
}

// LES GESTES DE L'EXTENSION. `sorte` : republier · favori · achat (relier un achat) · offre · baisse_prix ·
// bordereau · clic (son geste à la main : répondre, accepter, contre-offre) · auto. `site` : vinted · leboncoin ·
// vestiaire · ebay. Rend `{ ok, quota, raison }` : `quota` = l'action à décompter (Gratuit seulement) ;
// `raison` = 'plateforme' (hors de l'offre) · 'plan' (geste réservé aux offres payantes).
// Un BORDEREAU n'est jamais refusé sur une plateforme de l'offre (une obligation d'envoi : un colis ne reste pas
// en plan faute d'abonnement). Plan `null` (pas su) ⇒ permis.
const SORTE_QUOTA = Object.freeze({ republier: 'republication', favori: 'favori', offre: 'offre' });
// (21 déc.) `kops` : lire Kops (une source, aucune action) — Tout VRM seul (`droitsDuPlan(plan).kops`).
// (21 déc. soir) `filigrane` : lire / poser la marque de VRM (ancienne annonce reconnue, N° suivi) — Tout VRM seul.
export const SORTES_GESTE = Object.freeze(['republier', 'favori', 'achat', 'offre', 'baisse_prix', 'bordereau', 'clic', 'auto', 'kops', 'filigrane', 'plateforme', 'negocier',
  // (27 déc.) Les sortes que l'extension demande aussi, et que la route refusait (400) même à un abonné : `message` (réponse, relance,
  // absence automatiques), `modif_annonce` (SON « Enregistrer »), `masquer` (vendue ailleurs), `depot`, `evaluation`.
  // `scripts/audit-v18-annonces.cjs` relève chaque sorte de l'extension et l'exige ici.
  'message', 'modif_annonce', 'masquer', 'depot', 'evaluation']);
// (21 déc.) Au Gratuit, la sorte `offre` ne vaut que pour l'acceptation automatique : `cle` « accepte:<tx> » ⇒ quota
// `offre` (2 par jour) ; « refuse:<tx> » (le refus sous SON seuil, du même réglage) ⇒ permis sans décompte ; une
// vérification sans clé (le moteur regarde s'il peut agir) ⇒ le quota vérifié ; tout autre geste d'offre (contre-offre
// par paliers, Agent VRM) ⇒ refusé (« plan »).
export const CLE_ACCEPTE = /^accepte:[\w.-]{1,100}$/;
export const CLE_REFUSE = /^refuse:[\w.-]{1,100}$/;
export function decisionGeste(regle, site, sorte, { cle = null, verifier = false } = {}) {
  const r = regle && typeof regle === 'object' ? regle : LIBRE;
  const p = plateformeDe(site);
  // (21 déc.) Kops : Tout VRM seul. Plan `null` (paiements pas ouverts, abonnement d'avant) ⇒ comme avant, permis.
  // (21 déc. soir) « Cette plateforme est-elle dans mon offre ? » (l'extension, avant de capter une page Leboncoin,
  // Vestiaire ou eBay) : la même règle, sans quota.
  if (sorte === 'plateforme') return plateformeDansOffre(r, p) ? Object.freeze({ ok: true, quota: null, raison: null }) : Object.freeze({ ok: false, quota: null, raison: 'plateforme' });
  if (sorte === 'filigrane') return r.plan && droitsDuPlan(r.plan).filigrane !== true ? Object.freeze({ ok: false, quota: null, raison: 'filigrane' }) : Object.freeze({ ok: true, quota: null, raison: null });
  if (sorte === 'kops') return r.plan && droitsDuPlan(r.plan).kops !== true ? Object.freeze({ ok: false, quota: null, raison: 'kops' }) : Object.freeze({ ok: true, quota: null, raison: null });
  // (26 déc., Julien : « la version sans IA, donc il n'y a pas de négociation par palier ») demandé AVANT chaque contre-offre automatique.
  if (sorte === 'negocier' && r.plan && !offreOuvre(r.plan, 'negociation')) return Object.freeze({ ok: false, quota: null, raison: 'negocier' });
  if (r.plan === PLAN_GRATUIT || r.plan === PLAN_EXTENSION) {
    // (22 déc.) La plateforme du geste doit être dans SON offre — 10 € et 20 € : SA plateforme choisie (Vinted sans choix).
    // (22 déc. soir) 9,99 € comme 19,99 € : le BORDEREAU d'une vente faite ailleurs reste permis (obligation d'envoi).
    if (!plateformeDansOffre(r, p) && !(r.plan === PLAN_EXTENSION && sorte === 'bordereau')) return Object.freeze({ ok: false, quota: null, raison: 'plateforme' });
    // (24 déc.) Relier un achat est dans Tout VRM (23 déc., Julien : « les achats reliés à partir de 19,99 ») : à 9,99 €, la route le
    // refuse aussi (avant : permis par le serveur alors que l'offre ne le comprend pas). La table : `achatsRelies` (plan-offres).
    if (r.plan === PLAN_EXTENSION && sorte === 'achat' && droitsDuPlan(PLAN_EXTENSION).achatsRelies !== true) return Object.freeze({ ok: false, quota: null, raison: 'plan' });
    if (r.plan === PLAN_EXTENSION) return Object.freeze({ ok: true, quota: null, raison: null });
    if (sorte === 'bordereau') return Object.freeze({ ok: true, quota: null, raison: null });
    // (23 déc., arbitrage n° 2) Au Gratuit, les gestes FAITS À LA MAIN (son clic : répondre, accepter, contre-offrir…) sont permis,
    // sans quota ; seules les automatisations sont fermées (republier, favoris, offres auto : leurs quotas ; le reste : 'plan').
    if (sorte === 'clic' || sorte === 'modif_annonce') return Object.freeze({ ok: true, quota: null, raison: null });
    // Une offre acceptée seule : sous le quota `offre` (2 par jour) ; les autres automatismes (baisse, republication
    // automatique) et relier un achat : jamais au Gratuit.
    if (sorte === 'offre') {
      const k = cle == null ? '' : String(cle);
      if (CLE_REFUSE.test(k)) return Object.freeze({ ok: true, quota: null, raison: null });
      if (CLE_ACCEPTE.test(k) || (!k && verifier === true)) return Object.freeze({ ok: true, quota: 'offre', raison: null });
      return Object.freeze({ ok: false, quota: null, raison: 'plan' });
    }
    const q = SORTE_QUOTA[sorte];
    return q ? Object.freeze({ ok: true, quota: q, raison: null }) : Object.freeze({ ok: false, quota: null, raison: 'plan' });
  }
  if (r.bride === true && r.plateforme && p && p !== r.plateforme && sorte !== 'bordereau') return Object.freeze({ ok: false, quota: null, raison: 'plateforme' });
  return Object.freeze({ ok: true, quota: null, raison: null });
}

// LE PLAN EFFECTIF, côté serveur (api/compte.js) : propriétaire ⇒ `pro` ; abonnement vivant ⇒ le plan lu de SON prix
// Stripe (`null` = pas su ⇒ libre) ; sinon un essai SANS CARTE en cours ⇒ son plan ; sinon `gratuit`.
// `statut` : celui de la ligne `abonnements` (undefined = pas lu ⇒ `null`, jamais « gratuit » sur un hoquet).
// ⚠️ `obligatoire` : le réglage de la BASE (`vrm_reglages.abonnement_obligatoire`, lu par `vrm_acces`). Tant que Julien
//    ne l'a pas passé à '1' (paiements ouverts), un compte sans abonnement garde tout, comme avant (`null`) : le Gratuit
//    et ses quotas ne s'appliquent qu'une fois l'abonnement obligatoire. Pas su ⇒ `false` (on ne bride pas sur un hoquet).
const STATUTS_VIVANTS = Object.freeze(['active', 'trialing', 'past_due']);
// (24 déc., D5) UN IMPAYÉ GARDE L'ACCÈS 14 JOURS AU PLUS, comptés depuis le PREMIER échec (`abonnements.impaye_depuis`, posé
// par le webhook), vérifiés ICI — la même borne que la base (`vrm_regle_acces`, 006 : `coalesce(impaye_depuis, now()) >
// now() - 14 days`), sans dépendre du calendrier de relances de Stripe (qui peut réessayer plus longtemps). Date absente ⇒
// comme la base : l'accès reste (le webhook la pose avec le statut) ; date illisible ⇒ pareil.
export const IMPAYE_ACCES_MS = 14 * 864e5;
export function statutVivant(statut, impayeDepuis = null, maintenant = Date.now()) {
  const st = String(statut || '');
  if (!STATUTS_VIVANTS.includes(st)) return false;
  if (st !== 'past_due') return true;
  const d = Date.parse(impayeDepuis || '');
  return !Number.isFinite(d) || maintenant - d < IMPAYE_ACCES_MS;
}
export function planEffectif({ proprietaire = false, obligatoire = false, statut, planAbonnement = null, essai = null, impayeDepuis = null, maintenant = Date.now() } = {}) {
  if (proprietaire === true) return PLAN_ILLIMITE;
  if (statut === undefined) return null;
  if (statutVivant(statut, impayeDepuis, maintenant)) {
    const pa = planValide(planAbonnement) && planAbonnement !== PLAN_GRATUIT ? planAbonnement : null;
    // (23 déc., Julien : « un abonné à 9,99 qui prend les 3 jours d'essai de 19,99 ») L'abonné EXTENSION en règle peut essayer
    // Tout VRM : pendant l'essai, les droits de l'essai ; son abonnement continue tel quel (rien prélevé de plus) ; à la fin,
    // retour SEUL à l'Extension (le plan de son abonnement). Jamais au-dessus d'un autre plan payé.
    if (String(statut) === 'active' && pa === PLAN_EXTENSION && essaiEnCours(essai, maintenant)) return essai.plan;
    return pa;
  }
  if (essaiEnCours(essai, maintenant)) return essai.plan;
  return obligatoire === true ? PLAN_GRATUIT : null;
}

// ── (26 déc., promesses n° 2) UN ABONNÉ N'A JAMAIS MOINS QU'UN COMPTE SANS ABONNEMENT ─────────────────────────────────────
// Tant que `abonnement_obligatoire` vaut 0, un compte sans abonnement a tout (`null`). Un Starter qui payait, lui, tombait sur
// SES limites. La règle : réglage LU à « offert » ⇒ les DROITS sont ceux de tout le monde (`null`, tout ouvert) ; l'offre payée
// reste connue à part (`planPaye` : l'écran Abonnement, ses annonces IA, son essai). Réglage à 1, ou PAS LU ⇒ les droits de son
// offre, comme décidé. Le Gratuit n'existe que réglage à 1 : jamais touché ici. `base` : 'offert' · 'exige' · null (lireAccesBase).
export function droitsOuverts(plan, base) { return !!plan && plan !== PLAN_GRATUIT && plan !== PLAN_PROPRIETAIRE && base === 'offert'; }
// La réponse de `mode=abonnement` vue par un écran qui parle de l'OFFRE (la sienne, en changer, la résilier) et non des droits.
export const avecPlanPaye = (x) => (x && typeof x === 'object' && planValide(x.planPaye) && x.plan == null ? { ...x, plan: x.planPaye } : x);

// L'ESSAI SANS CARTE (Julien, 20 déc. : « on garde les 3 jours gratuits pour les 15 et 20 euros, sans engagement et
// sans carte bancaire ») : sur Une plateforme et Toutes les plateformes seulement ; à la fin, retour seul au Gratuit,
// rien n'est prélevé. Début et fin rangés par le serveur (table `essais_sans_carte`, migration 063).
// (21 déc.) Plus d'offre à 15 €. (22 déc., 17 h 53, décision de Julien) L'essai sans carte couvre TOUTES les offres
// payantes : 10, 20 et 25 € — un seul par compte, toutes offres confondues (routeEssaiSansCarte, api/_lib/offres-serveur.js).
// (23 déc., lot essentiel-leger, REMPLACÉ) l'essai sur 9,99 € et 19,99 € seulement.
// ⚠️ (24 déc., décision de Julien : « Toutes les offres ») L'essai de 3 jours vaut pour TOUTES les offres payantes : 9,99 €,
// 19,99 € ET 24,99 € — toujours UN par compte, toutes offres confondues. 24,99 € reste « Bientôt » tant qu'eBay l'est
// (`illimiteOuvertAuxClients`, route `essai-sans-carte` : 409), jamais par cette liste.
export const PLANS_ESSAI = Object.freeze([PLAN_EXTENSION, PLAN_PRO, PLAN_ILLIMITE]);
export function essaiEnCours(essai, maintenant = Date.now()) {
  if (!essai || typeof essai !== 'object' || !PLANS_ESSAI.includes(essai.plan)) return false;
  const d = Date.parse(essai.debut || ''), f = Date.parse(essai.fin || '');
  return Number.isFinite(d) && Number.isFinite(f) && d <= maintenant && maintenant < f;
}

// LA COUPURE D'UN ANCIEN ABONNÉ (Julien, 20 déc. : « quand une personne résilie son abonnement, elle a encore ses
// anciennes données, mais ses nouvelles sont floutées »). `fin` : la fin de sa dernière période payée ou de son essai,
// lue par le SERVEUR (jamais un champ du navigateur). Une donnée est « après » si sa date (capture ou vente,
// `harvestTs` / `data.capturedAt`, jamais `updated_at`) est après la fin — ou si sa date n'est PAS SUE (on ne montre
// pas net ce qu'on ne sait pas dater). Fin illisible ⇒ `null` : la règle d'aperçu ordinaire s'applique.
export function apresCoupure(dateMs, finIso) {
  const f = Date.parse(finIso || '');
  if (!Number.isFinite(f)) return null;
  const t = Number(dateMs);
  if (!Number.isFinite(t) || t <= 0) return true;
  return t > f;
}

// (22 déc.) L'OFFRE EXTENSION SUR eBAY : tout par le serveur (API eBay), sans extension, sans IA. Les actions de la route
// eBay (api/ebay.js) permises à un abonné Extension qui a choisi eBay : se connecter, CAPTER ses annonces, les REMETTRE
// en vente, faire une OFFRE aux personnes qui suivent l'annonce (le geste officiel d'eBay, `send_offer_to_interested_buyers` ;
// on n'écrit jamais librement à ceux qui suivent), et leurs automatismes — en illimité. Tout le reste (messagerie, CRM,
// compta, promotions…) est pour Tout VRM. Liste FERMÉE : une action absente est refusée.
export const ACTIONS_EBAY_EXTENSION = Object.freeze(['authurl', 'apptoken', 'status', 'deconnecter', 'chercher', 'alertes', 'vendudirect',
  'sync', 'relire', 'limites', 'parametres', 'categories', 'quantiteslire', 'photosannonce',
  'relancer', 'relanceverif', 'recreer', 'dormantes', 'rupture', 'retirer', 'remettreretrait',
  'offreinfo', 'offre', 'autolire', 'autoregler', 'autolancer', 'importannonces']);
// La décision, pure : `regle` = celle du serveur (`regleVentes`), `action` = celle de la route. Rend `{ ok, raison }` :
// 'plateforme' (son offre à 10 € est sur une autre plateforme) · 'plan' (action réservée à Tout VRM) · null.
export function decisionEbayPlan(regle, action) {
  const r = regle && typeof regle === 'object' ? regle : LIBRE;
  if (r.plan === PLAN_GRATUIT) return Object.freeze({ ok: false, raison: 'plateforme' });
  // 10 € et 20 € : eBay doit être SA plateforme choisie (`plateformeDansOffre`, la règle commune).
  if (PLANS_UNE_PLATEFORME.includes(r.plan) && (!plateformeDansOffre(r, 'ebay') || r.plateforme !== 'ebay')) return Object.freeze({ ok: false, raison: 'plateforme' });
  // (24 déc., « eBay garde l'app », sans automatisations) 9,99 € eBay : les automatismes eBay sont fermés.
  if (r.plan === PLAN_EXTENSION && ACTIONS_EBAY_AUTOMATISMES.includes(String(action || ''))) return Object.freeze({ ok: false, raison: 'plan' });
  // (22 déc. soir) 9,99 € = tout VRM sans IA : toutes les actions eBay de SA plateforme ; le CRM (`crm*`) garde sa porte
  // (`droitsDuPlan(plan).crm`, api/ebay.js). `ACTIONS_EBAY_EXTENSION` n'est plus une limite (gardée pour mémoire).
  return Object.freeze({ ok: true, raison: null });
}

// ══════════════════════════════════════════════════════════════════════════════
// (22 déc., lot ia-en-ligne) L'IA EN LIGNE — LA RÈGLE (droits du mois, crédits, coût réservé, plafonds)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (22 déc., décision finale) : l'IA de Chrome reste gratuite et illimitée partout ; l'IA EN LIGNE (sur téléphone
// et tout navigateur, plus forte) : Tout VRM 25 annonces + 1 000 réponses par mois, 24,99 € 300 annonces + 5 000
// réponses (26 déc.), les autres plans 0. Quantités : `IA_EN_LIGNE` (plan-offres.js). « On ne paiera pas tant
// que la personne n'aura pas payé ; on paiera grâce au paiement de la personne. »
//   · PAYÉ = la ligne `abonnements` lue en base par le SERVEUR : statut Stripe `active` ET période en cours. `trialing`
//     (essai Stripe), `past_due` (impayé), l'essai sans carte, le propriétaire sans abonnement ⇒ 0.
//   · LE MOIS est le mois civil, heure de Paris (`periodeIa`) : aucun report.
//   · UNE GÉNÉRATION = une annonce produite (titre, description, hashtags, mots-clés, champs, retouches photo), qu'elle
//     soit publiée par l'extension, à la main ou pas du tout. Les 3 premières générations d'un MÊME article dans le mois
//     coûtent 1 crédit (`IA_GENERATIONS_PAR_CREDIT`), la 4e un autre, etc. Une réponse = 1 crédit. Une génération peut
//     poser plusieurs questions au modèle (la catégorie cran par cran), bornées (`IA_DEMANDES_PAR_GENERATION` : 8 pour une
//     annonce — une descente de catégorie Vinted a au plus 6 crans, plus l'annonce et un essai —, 4 pour une réponse ;
//     revue du 22 déc. : 30 laissait 90 demandes pour 1 crédit). Le regroupement n'existe que pour un article VÉRIFIÉ par le
//     serveur (api/_lib/ia-en-ligne.js `lireIdentite` + `articleConnu`) ; un identifiant inconnu = 1 crédit par demande.
//   · CHANGER D'OFFRE en cours de mois : le total devient celui de la NOUVELLE offre, le compteur ne bouge pas.
// Pur : la base (migration 067, `vrm_ia_prendre`) reçoit ces nombres en paramètres : la règle reste ICI.
export const IA_GENERATIONS_PAR_CREDIT = 3;
export const IA_SORTES = Object.freeze(['annonce', 'reponse']);
// (22 déc., coût — Julien) annonce : UNE requête (tout en JSON), une 2e seulement si un champ obligatoire manque ET qu'il la demande.
// La descente de catégorie (sorte « categorie », hors de l'annonce en une requête : la catégorie d'un AUTRE site, cran par cran)
// garde son propre plafond par génération : 6 crans au plus (une descente Vinted a au plus 6 crans), comptée en annonce.
export const IA_DEMANDES_PAR_GENERATION = Object.freeze({ annonce: 2, categorie: 6, prix: 1, reponse: 4, favori: 1, favori_lot: 2 });   // (24 déc.) prix : UNE demande par génération ; (27 déc.) favori_lot : une 2e, pour compléter à 30, dans le même crédit
export const IA_DEMANDES_PAR_MINUTE = 20;
// Le plafond GLOBAL de dépense du mois, pour TOUT VRM (Tout VRM + Illimité + tout le reste) : au-delà, plus aucun appel,
// et l'Administration le dit. Proposé : 200 €, à confirmer par Julien.
export const IA_PLAFOND_GLOBAL_CENTIMES = 20000;
// Le TARIF du fournisseur, en micro-euros par million de jetons (1 $ compté 1 € : borne haute). Gemini 2.5 Flash, niveau
// payant : 0,30 $ en entrée (texte, image), 2,50 $ en sortie — page officielle cloud.google.com/vertex-ai/generative-ai/
// pricing, relevée le 22 déc. 2026. À REVOIR si le modèle (`IA_EN_LIGNE_MODELE`) change.
export const IA_TARIF = Object.freeze({ entreeMicroParMillion: 300000, sortieMicroParMillion: 2500000 });
// Les bornes d'une demande (refusée au-delà, AVANT tout appel). `contexte` et `memoire` : ceux de l'agent des réponses
// (construireContexte, memoireVendeur), bornés et comptés dans le coût comme le reste.
export const IA_BORNES = Object.freeze({
  images: 6, octetsImage: 400 * 1024, caracteres: 24000, texte: 12000, contexte: 8000, memoire: 4000, schema: 12000,
  sortieAnnonce: 2048, sortieReponse: 400, delaiMs: 25000,
  sortiePrix: 160, textePrix: 1600,   // (24 déc., lot ia-prix-propose) le prix : sortie de 160 jetons, demande de 1 600 caractères au plus
  sortieFavori: 120,   // (24 déc., favoris-ia) un message à un favori : 1 ou 2 phrases (src/favorisIa.js `FAVORI_IA.sortieJetons`)
  sortieFavoriLot: 4096,   // (27 déc.) trente messages d'un coup (src/favorisIa.js `FAVORI_LOT.sortieJetons`)
  jetonsParImage: 1290,   // borne haute (une image de 1024×1024 ; VRM envoie 768 px au plus)
});

export const periodeIa = (maintenant = Date.now()) => { const { a, m } = partsParis(maintenant); return `M${a}-${String(m).padStart(2, '0')}`; };
export function abonnementPaye(statut, finPeriode, maintenant = Date.now()) {
  const f = Date.parse(finPeriode || '');
  return String(statut || '') === 'active' && Number.isFinite(f) && f > maintenant;
}
// LES DROITS DU MOIS, depuis la ligne `abonnements` LUE en base ({ plan, statut, fin_periode }). Rend
// { plan, annonces, reponses, illimiteAffiche, budgetCentimes } — tout à 0 hors abonné PAYÉ d'une offre que `iaPermise`
// ouvre (la porte unique) ; le propriétaire de l'installation (`proprietaire`, établi par le serveur) aussi.
// Les QUANTITÉS seules viennent d'`IA_EN_LIGNE` ; le propriétaire prend celles de 19,99 € (`pro`).
// (23 déc., décision du coordinateur) L'ancien `solo` garde l'IA du navigateur (`iaPermise`) mais n'a AUCUN crédit d'IA en
// ligne : un ancien abonné n'est jamais bridé, mais on ne lui ajoute pas un service qui coûte (pas de ligne dans `IA_EN_LIGNE`).
// (23 déc., lot essentiel-leger) Les annonces IA OFFERTES à 9,99 € : une ligne `offertes` dans `IA_EN_LIGNE` (annonces seules).
export const iaOfferte = (plan) => typeof plan === 'string' && plan !== PLAN_PROPRIETAIRE && !iaPermise(plan)
  && Object.prototype.hasOwnProperty.call(IA_EN_LIGNE, plan) && IA_EN_LIGNE[plan].offertes === true;
// ── (24 déc., Julien, mot pour mot : « l'IA de Chrome, elle peut [l']utiliser pour les 10 annonces gratuites ») LA PORTE DE
// L'IA DE CHROME, PAR USAGE. `iaPermise` (ci-dessus) reste fermée à 9,99 € ; ces annonces OFFERTES (`iaOfferte`) ouvrent
// l'IA de Chrome SEULEMENT pour CRÉER une annonce (titre, description, catégorie, état : les usages `USAGES_IA_OFFERTE`),
// dans la limite du MÊME compteur que l'IA en ligne (`IA_EN_LIGNE[plan].annonces`, compté par le SERVEUR : route
// api/ai.js?mode=en-ligne, action « chrome », `vrm_ia_prendre`). Messages, négociation, réponses, lecture d'un ticket… :
// fermés à 9,99 €. Sans l'IA de Chrome, les mêmes 10 annonces passent par l'IA en ligne (même compteur).
// `porteIaChrome({ plan, usage, utilise })` ⇒ 'ouverte' (iaPermise : 19,99 € et plus, ancien solo, propriétaire) ·
// 'offerte' (9,99 €, usage d'annonce, compteur lu < 10) · 'epuise' (9,99 €, compteur lu ≥ 10 : « dès 19,99 € ») ·
// 'hors-offre' (Gratuit, 9,99 € pour un autre usage) · 'pas-su' (plan ou compteur pas lu ⇒ FERMÉE).
// L'app (src/abonnement/porteIaOffertes.js), le serveur (action « chrome ») et l'extension (messages seuls : `iaDansOffre`,
// fermée à 9,99 €) suivent CETTE règle (scripts/audit-ia-offertes-chrome.cjs).
export const USAGES_IA_OFFERTE = Object.freeze(['annonce', 'categorie']);
export const iaOfferteUsage = (plan, usage) => iaOfferte(plan) && USAGES_IA_OFFERTE.includes(String(usage == null ? '' : usage));
export function porteIaChrome({ plan, usage, utilise } = {}) {
  if (iaPermise(plan)) return 'ouverte';
  if (typeof plan !== 'string' || !Object.prototype.hasOwnProperty.call(RANG_OFFRE, plan)) return 'pas-su';
  if (!iaOfferteUsage(plan, usage)) return 'hors-offre';
  if (!Number.isInteger(utilise) || utilise < 0) return 'pas-su';
  return utilise < IA_EN_LIGNE[plan].annonces ? 'offerte' : 'epuise';
}
export const iaChromeOuverte = (x) => { const p = porteIaChrome(x); return p === 'ouverte' || p === 'offerte'; };
// (23 déc., essentiel-leger) Ce que le catalogue AFFICHE de l'IA en ligne d'une offre : la même porte que `droitsIa`
// (iaPermise ou iaOfferte), sans l'abonnement (une offre, pas un client). `null` ⇒ aucune IA en ligne dans cette offre.
export function iaEnLigneDuPlan(plan) {
  const D = (iaPermise(plan) || iaOfferte(plan)) && Object.prototype.hasOwnProperty.call(IA_EN_LIGNE, plan) ? IA_EN_LIGNE[plan] : null;
  return D ? Object.freeze({ annonces: D.annonces, reponses: D.reponses, offertes: D.offertes === true }) : null;
}
export function droitsIa({ abonnement = null, maintenant = Date.now(), proprietaire = false } = {}) {
  const lu = abonnement && typeof abonnement.plan === 'string' && abonnement.plan ? abonnement.plan : null;
  const plan = proprietaire === true ? PLAN_PROPRIETAIRE : (lu && abonnementPaye(abonnement.statut, abonnement.fin_periode, maintenant) ? lu : null);
  const D = plan === PLAN_PROPRIETAIRE ? IA_EN_LIGNE[PLAN_PRO] : ((iaPermise(plan) || iaOfferte(plan)) && Object.prototype.hasOwnProperty.call(IA_EN_LIGNE, plan) ? IA_EN_LIGNE[plan] : null);
  return Object.freeze(D ? { plan, annonces: D.annonces, reponses: D.reponses, illimiteAffiche: D.illimiteAffiche, budgetCentimes: D.budgetCentimes,
      offertes: D.offertes === true, generationsParCredit: Number.isInteger(D.generationsParCredit) && D.generationsParCredit > 0 ? D.generationsParCredit : IA_GENERATIONS_PAR_CREDIT }
    : { plan: null, annonces: 0, reponses: 0, illimiteAffiche: false, budgetCentimes: 0, offertes: false, generationsParCredit: IA_GENERATIONS_PAR_CREDIT });
}
export function generationCoute(sorte, rang) {
  if (sorte !== 'annonce') return true;
  return Math.max(0, Math.floor(Number(rang) || 0)) % IA_GENERATIONS_PAR_CREDIT === 0;
}
export function coutReserveMicro({ images = 0, caracteres = 0, sortieMax = 0 } = {}) {
  const ent = Math.max(0, images) * IA_BORNES.jetonsParImage + Math.max(0, caracteres);
  return Math.ceil((ent * IA_TARIF.entreeMicroParMillion + Math.max(0, sortieMax) * IA_TARIF.sortieMicroParMillion) / 1e6);
}
export function coutReelMicro(usage) {
  if (!usage || typeof usage !== 'object') return null;
  const e = Number(usage.promptTokenCount), s = Number(usage.candidatesTokenCount || 0) + Number(usage.thoughtsTokenCount || 0);
  if (!Number.isFinite(e) || !Number.isFinite(s) || e < 0 || s < 0) return null;
  return Math.ceil((e * IA_TARIF.entreeMicroParMillion + s * IA_TARIF.sortieMicroParMillion) / 1e6);
}
