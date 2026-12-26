# 24 déc. 2026 — 9,99 € Vinted = l'extension seule · 9,99 € eBay = l'app restreinte (lot `claude/essentiel-extension-24dec`)

Le code fait foi ; ce fichier dit le pourquoi.

## La décision, mot pour mot (Julien, écrit le 24 déc.)
- « est-ce qu'on priverait pas d'accès les personnes à l'application VRM pour 9,99 ? »
- « Ouais, je pense qu'on va partir là-dessus. Et c'est pas 10 euros, hein, c'est 9,99, mais tu m'as compris. »
- Question : « Mais l'extension ne gère pas eBay (eBay passe par l'app). Pour l'offre 9,99 € eBay, on fait quoi ? » — réponse : « eBay garde l'app (Recommandé) ».
- « Ouais, non, en vrai, on met rien. Comme ça, au moins, si jamais il clique sur le moindre onglet autre que son profil, bah, ça lui met, passer à l'offre à 19,99 €, tu vois? »
- « Ouais, mais ça doit être beau, ça doit être, clair, ça doit être beau gosse. »
- « Tu vois, juste en petit pop-up, petit pop-up Dynamic Island, ça serait d'art. »

## Ce que ça remplace
L'« Essentiel allégé » du 23 déc. (`2026-12-23-essentiel-leger.md`) : à 9,99 €, l'app montrait encore le détail des ventes,
des achats, des messages et des colis (ni stock, ni compta, ni IA). C'est fini pour Vinted : à 9,99 € Vinted, l'app ne montre
plus rien de ses données. Le reste de l'Essentiel allégé (5 comptes, automatisations sans limite dans l'extension, 10 annonces IA
offertes, flux hors offre) ne change pas.

## La grille (la règle : `api/_lib/plan-regle.js`, `porteeApp`, `ecranAppOuvert`, `reglageAppOuvert`, `routeAppOuverte`)
| offre | portée de l'app | ouvert dans l'app |
|---|---|---|
| Gratuit | `apercu` | inchangé (aperçu, CLAUDE.md §3) |
| **9,99 € Vinted** (ou site pas su) | `extension` | **Réglages → Mon compte** (profil, abonnement, connexion, lien de parrain, sortir), **Apparence** (langue), **Notifications**, le **Menu**, la **page de l'extension** et **Connexions** (installer, relier l'extension). Tout autre onglet (Aujourd'hui, Annonces, Ventes et Achats avec leurs colis, Automatismes, Comptes Vinted, pilotage à distance, premiers pas, écran parrainage…) : l'île « Passer à 19,99 € » |
| **9,99 € eBay** | `ebay` | Réglages (sans Extension et automatismes, Prix, Stock, Argent, Données), Menu, **Annonces, Ventes (et bordereaux), Messages (offres), espace eBay, comptes**. Fermés : Aujourd'hui, Achats, Stock, Compta, Statistiques, Automatismes… |
| 19,99 €, 24,99 €, ancien solo, paiements pas exigés (plan `null`) | `complete` | inchangé |
| Propriétaire de l'installation | `complete` | jamais bridé |

- Listes FERMÉES : un écran nouveau ou inconnu est fermé à 9,99 € tant qu'il n'est pas ajouté à `ECRANS_APP_EBAY`.
- Plan inconnu ⇒ fermé. Site de l'offre pas su ⇒ Vinted (fermé).
- Le site est rangé par VRM sur l'abonnement Stripe (`META_PLATEFORME`, déjà en place) ; la réponse
  `/api/compte?mode=abonnement` calcule `droits` AVEC ce site (`droits.app` = la portée).

## Le serveur
- `droitsDuPlan(plan, site)` : `app` = la portée, `appComplete`, `detailApp`, et à 9,99 € eBay `automatismes: false`.
- Route eBay (`decisionEbayPlan`) : à 9,99 € eBay, `ACTIONS_EBAY_AUTOMATISMES` (`autoregler`, `autolancer`, `crmregler`,
  `crmpasser`) refusées (402 `offre`). Annonces, ventes, offres, bordereaux restent permis.
- Widget de l'iPhone : 9,99 € Vinted ⇒ 403 `offre-extension`, AVANT toute lecture (exécuté : `audit-abonnement` « widget 9,99 € »).
- Route `automatismes` : à 9,99 € Vinted, ce qui vient de l'APP ⇒ 403 `offre-extension` ; ce que le panneau de l'extension règle
  (`par: 'extension'`, `reglagesAutoParServeur`) passe : c'est l'offre elle-même. `par` est déclaré par l'appelant : c'est une
  borne d'écran, pas une barrière de sécurité (les mêmes réglages sont permis à ce plan par l'extension).
- Route `lignes-geste` : GARDÉE ouverte à 9,99 € Vinted, contrairement à la demande relayée du 24 déc. soir. Seule l'extension
  l'appelle (`lignesGesteParServeur`, background.js) : ce sont les lignes de travail de ses automatisations (offres acceptées,
  favoris, bordereaux…). La fermer arrêterait ce que l'abonné à 9,99 € paie. À trancher par Julien si l'intention était autre.
- ⚠️ Pas fait : les lignes `app_data` lues par l'app directement (PostgREST, RLS `vrm_acces_pour`) ne sont pas fermées en base.
  L'écran fermé ne les lit pas (il n'est pas monté), mais la coque (`AppCoeur`) charge encore ses données au démarrage. Fermer en
  base demande une migration (non écrite ici) ; l'extension écrit ces mêmes lignes.

## L'app
- `src/abonnement/porteApp.js` lit la portée dans la réponse du serveur ; `usePorteeApp` la retient sur l'appareil par compte
  (`vrm_portee_app_<uid>`) : à la prochaine ouverture, aucun écran fermé ne s'ouvre une seconde. Réponse illisible ⇒ la dernière
  portée lue, sinon « complète » (un hoquet ne ferme jamais l'app d'un abonné à 19,99 €). Première ouverture sur un appareil
  neuf : l'app peut s'afficher le temps de la réponse.
- `setTab` : un onglet fermé ne s'ouvre pas ; l'île s'ouvre (`montrerIleOffreApp`, file unique `src/natif/ile.js`, clé unique ⇒
  jamais empilées) ; son toucher ouvre Réglages → Abonnement sur l'offre 19,99 € (`ouvrirOffres('pro')`).
- Écran fermé atteint autrement (lien direct, reprise, l'accueil `journee`) : la carte `EcranOffreExtension` À LA PLACE de
  `<EcransGardes>` — aucun écran monté. C'est aussi l'accueil d'un abonné 9,99 € Vinted. 9,99 € eBay : renvoyé sur Annonces.
- Réglages : catégories filtrées (`reglageOuvertIci`).

## Les 10 annonces IA offertes (question du coordinateur)
L'extension sait créer une annonce : « À publier » (`vinted-sync-extension/vrm-publier.js`, actions `pretListe`,
`pretModifier`, `pretPublier`) remplit la fiche et la publie. Elle n'a pas de génération IA d'annonce. À brancher au train
extension :
1. dans la fiche de `vrm-publier.js`, un bouton « Rédiger avec l'IA » (5 langues) ;
2. le fond (`background.js`) : action `pretIaRediger` — lire la porte du serveur (`porteIaChrome` / `iaOfferteUsage` de
   `claude/ia-offertes-chrome-24dec`, dans la réponse `mode=permis` ou `mode=abonnement`), réserver 1 annonce sur
   `api/ai.js?mode=en-ligne` action `chrome` avec l'identité de l'article (le même compteur que l'app), puis générer avec l'IA de
   Chrome (`raApiIA`, document hors écran) sur le prompt de `src/publier/moteurIA.js`, puis écrire les champs par `pretModifier` ;
3. refus du serveur (0/10, pas payé, essai) ⇒ la raison dite, rien généré.
Tant que ce n'est pas livré, à 9,99 € Vinted les 10 annonces offertes ne sont joignables nulle part (« Nouvel article » de
l'app est fermé). Décision à prendre par Julien.

## Abonnés actuels et CGV antérieures
- La table `abonnements` avait 0 ligne le 24 déc. au matin, et le paiement n'est pas ouvert : personne n'est concerné.
- Un abonnement Extension aux CGV d'avant le 20 déc. ⇒ plan `null` ⇒ app complète (jamais bridé, audit S4i).
- ⚠️ Les CGV (`public/legal/cgv.html`, encadré et `#essentiel`) disent encore « tes ventes, tes achats, tes messages et tes
  colis » à 9,99 € : à réécrire, avec un nouveau `CGV_VERSION`, AVANT d'ouvrir le paiement. Pas fait ici (fichier tenu par
  `claude/abonnement-montee-24dec`).

## Vérifié
- `scripts/audit-essentiel-extension.cjs` : offre par offre, site par site, les 40 onglets d'App.jsx, Réglages, serveur, app,
  île exécutée ; `--prouve` : chaque mutation rend l'audit rouge.
- `scripts/audit-abonnement.cjs` : route du widget exécutée à 9,99 € Vinted et eBay.
