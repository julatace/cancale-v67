# 23 déc. — Une question répondue ne revient jamais ; Orion refuse l'installation

Branche `claude/pro-orion-23dec`. Deux commits séparables : A (questions, app) et B (fabricant Orion, à prendre par le train de l'extension).

## A. « Ça me demande encore » (Compte pro détecté) et « des messages répétitifs, c'est pas normal »

### Pourquoi « Compte pro détecté » revenait
- `src/vu/MomentPro.jsx` : « Relier » écrivait le lien (`vrm_comptes_pro.liens`) mais **pas la réponse** (`vus`) ; `comptesProAMontrer`
  ne regardait que `vus`. Tant qu'il ne fermait pas la feuille par « Plus tard » ou la croix (iPhone : l'app quittée après « Relié »),
  elle revenait à chaque ouverture.
- La réponse était lue sur la copie de l'appareil seulement, jamais relue dans le nuage avant d'afficher : un appareil dont la copie
  n'avait pas la réponse (stockage vidé, autre profil) pouvait la rejouer.
- Aucun moyen de relier à la main : la feuille était le seul chemin.

### La règle (décision de Julien, 23 déc. : « avec le compte pro, c'est une fois, pas tout le temps »)
Une question qui s'ouvre d'elle-même s'affiche **une seule fois par sujet**, quelle que soit la réponse (relier, oui, non, plus tard,
croix). Aucun délai de retour (la règle « 30 jours » a été retirée le jour même). Seule une situation nouvelle la rouvre (un AUTRE
compte, un autre mois), pour elle seule. La réponse est rangée dans un réglage synchronisé (survit à une déconnexion, à un stockage
vidé, à un autre appareil). Le geste reste joignable à la main.

- Module partagé : `src/questionsPosees.js` (`vrm_questions_posees`, SYNC_KEYS) ; dans l'app `questionPosee(id)` / `noterQuestion(id, r)`
  (src/App.jsx). Audit `scripts/audit-questions-posees.cjs`.
- Compte pro : « Relier » range la réponse ; le registre est relu dans le nuage (`lireRegistreNuage`, une clé projetée) et uni à celui
  de l'appareil avant tout affichage ; nuage « pas su » ⇒ rien. Relier/délier à la main : Paramètres du compte (`src/vu/LienEntreprise.jsx`,
  compte LU pro seulement).
- Pays : lignes françaises (URSSAF, précompte, factures Pro) seulement si le compte est vinted.fr ET `urssafPour` (src/pays.js) ; sinon
  trois lignes neutres sans organisme (`cpro.n1–n3`). Pays du compte LU sur son domaine (`paysDuDomaineVinted`), eBay ⇒ pas su.
  À brancher quand `claude/international-ebay-23dec` sera fusionnée : `pointsPro(pays, plateforme)` (src/fiscalitePays.js) à la place
  de `cpro.n3` (organisme ⇒ `fisc.pro.organisme`, sinon `fisc.pro.neutre`, + son lien officiel).
- Banc `scripts/bancs/moment-pro-reponse.cjs` (R1 Relier ⇒ rechargé, autre appareil : rien ; R2 croix ; R3 Plus tard puis un AUTRE
  compte : pour lui seul, puis plus jamais ; R4 nuage pas su ⇒ rien ; R5 appareil périmé, nuage répondu ⇒ rien ; R6 vinted.es ⇒ neutre).

### Inventaire de ce qui s'ouvre ou s'affiche de soi-même (avant → après)
| question | déclencheur | réponse rangée (avant) | revenait ? | après |
|---|---|---|---|---|
| Compte pro détecté (MomentPro) | compte LU pro, entreprise saisie | `vrm_comptes_pro.vus` (synchro) ; « Relier » rien | oui après « Relier » | une fois par compte, relue dans le nuage, + registre commun ; Paramètres du compte |
| « Bravo, compte pro » (CompteProSiret) | compte LU pro sans entreprise | ligne `vrm_pro_bravo` (base) depuis le 19 déc. | non | inchangé |
| Toujours chez toi ? (cycle article) | annonce supprimée sans preuve de vente | `vrm_cycle_plus_tard` sur l'APPAREIL | oui : 20 h, puis chaque jour | « Plus tard » = plus jamais ; clé synchronisée |
| E-mails : rien n'arrive (Ma journée) | compte sans e-mails | appareil, par jour | oui : chaque jour | une fois par compte (registre commun) ; E-mails et Comptes liés la redisent |
| Conseils du robot | règles du robot | `vrm_robot_guide` (synchro) | oui : « Plus tard » 7 jours | « Plus tard » = plus jamais pour cet événement |
| Compte Vinted déjà relié ailleurs | litige noté par le serveur | appareil (`vrm_deja_relie_vu`) | oui sur un autre appareil | + registre commun (un litige daté autrement revient) |
| Vinted a restreint / suspendu (carte) | état lu par l'extension | appareil (`vrm_restriction_vues`) | oui sur un autre appareil | + registre commun |
| Ton mois avec VRM (rangée, 1er–10) | nouveau mois | appareil (`vrm_bilan_mois_vu`) | oui sur un autre appareil | + registre commun |
| Compte bloqué : pause ? | « banni » lu | `vrm_comptes_bloques` (synchro) | oui : « Plus tard » 24 h | **pas changé** : règle partagée avec background.js (`<compte-bloque-regle>`) ⇒ au prochain train de l'extension |
| Achats sans prix (« Plus tard ») | liste de travail de Ma journée | `vrm_achat_plus_tard` (synchro) | oui : 7 jours | **pas changé** : une liste de travail, pas une feuille (décision du 6 nov.) ; à trancher par Julien |
| Mettre à jour (nouvelle version) | déploiement vu | appareil, par version | non (par version) | inchangé (propre à l'appareil) |
| Bandeau « VRM va mal » | incident ouvert | appareil, par incident | non | inchangé (information, une fois) |
| Guide « Installer sur l'iPhone » | Safari iPhone non installé | appareil | non | inchangé (l'installation est propre à l'appareil) |
| Accueil, visite, parcours, Quoi de neuf, seuils, clôture, décisions | — | synchronisés | non | inchangés |
| Double vérification « Plus tard » | — | — | — | l'écran de démarrage n'existe plus (`cleMfaPlusTard` sans lecteur) |

## B. « Orion ne veut pas installer l'extension »
- Le manifeste Orion de la 5.771 = celui de la 5.764 + les 12 pays Vinted en euros (`payseuro`) : c'est le **seul** changement de ce
  qu'Orion lit à l'installation. Les deux fonds se chargent pareil dans une VM aux API d'Orion (aucune erreur), la syntaxe passe ES2022,
  les archives ont la même forme (deflate, 0644, sans extra). Le 31 oct., une clé ajoutée au manifeste avait fait refuser le paquet.
- Correctif (fabricant Orion seul) : ces 12 hôtes ne vont plus dans le paquet Orion (`PAYS_EURO_HORS_ORION`, scripts/zip-extension.cjs) ;
  le manifeste Orion redevient exactement celui de la 5.764. `orion-base-validee.py` exige leur absence (rouge sur le code d'avant).
  ⚠️ Paquets publics NON régénérés : le train de l'extension monte la version et régénère (prévenu).
- Autre piste non tranchée : depuis la 5.761 le paquet Orion dépasse 10 Mio dézippé (10,70 Mo ; 5.742 : 10,26 Mo).
- Diagnostic : `VRM-Orion-diagnostic-minimal.xpi` (+ `-dossier.zip`, extension vide, autre identifiant) et
  `VRM-Orion-diagnostic-5.742.0.xpi` (blob Git d'origine) ; empreintes `scripts/orion-diagnostic.json` ; marche à suivre dans la notice.

## Geste de Julien
Dans Orion : supprimer l'ancienne VRM, installer la version que le train publiera ; si refus, essayer le paquet minimal puis la 5.742,
et envoyer le message exact d'Orion pour chacun.
