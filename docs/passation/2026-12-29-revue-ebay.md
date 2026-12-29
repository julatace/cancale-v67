# 29 déc. 2026 · revue eBay : corrections

Branche `claude/v18-rv-ebay-29dec` (partie de `claude/v18-suite-28dec`). Extension inchangée (5.818.0). Aucun changement
dans `vinted-sync-extension/`, `.github/` ni CLAUDE.md. Aucune donnée réelle dans le dépôt.

## Corrigé, par thème (un commit par thème)

- **Écritures rejouées (CAS `modifierDonnee`)** : les drapeaux de fermeture sont remis à zéro à chaque essai (achat
  d'étiquette, réservation CRM, veille) ; la synchro complète des annonces fusionne `detail`/`photo` de la ligne relue au
  lieu de l'écraser. Audits : `ebay-etiquette-achat` E9b, `ebay-lecture` H5.
- **Retrait multi-quantité** : la réservation vit dans `reserves` (jamais comptée comme faite) ; refus net ⇒ réservation
  retirée, l'e-mail suivant réessaie ; incertain ⇒ « incertain » ; comptes pas lus ⇒ raison `comptes-pas-su` dite.
  `audit-ebay-variations` R8b, R10 + mutations.
- **CRM** : plancher des faits écartés (une vieille commande ne revient pas) ; livraison triée la plus récente d'abord,
  coupée après le filtre. `audit-ebay-crm` P1, P2 + mutations.
- **Chiffres** : finances lues vides ⇒ pub et bénéfice « — » (jamais 0) ; frais hors vente additionnés par type sur tous
  les comptes ; une pub remboursée (CREDIT) se retire par commande (`audit-ebay-europe-24dec` F9) ; vente sans ligne au
  registre d'eBay ⇒ « versement : — », jamais « en attente » (`audit-espace-ebay` M3b).
- **Lectures** : plus de 1 000 commandes en 90 jours ⇒ une page des commandes récentes ajoutée après la lecture complète
  (`audit-ebay-appels` I6, I7) ; lectures en parallèle (Ventes eBay, Chiffres, Automatismes) ; projection
  `SEL_EBAY_ANNONCES` partagée.
- **Automatismes** : rotation des listes (`tourner`) pour que les mêmes annonces ne passent pas toujours en premier ;
  relance : le quota n'est décompté qu'au vrai envoi, borne de lectures. `audit-ebay-automatismes` R1-R3.
- **Messages** : « incertain » dit comme tel (relire, jamais retour en arrière supposé) ; liste partielle d'annonces
  dite ; rupture « pas su » touchable pour relire ; route sans clés : « eBay n'est pas encore branché dans VRM — rien
  n'a changé » (variables dans `detail`) ; Gérer prend le geste de la 1re erreur BLOQUANTE (comme Publier).
- **Visuel** : six boutons à accent en ligne ⇒ bouton plein natif ; un plein par bloc (publication réussie) ; « Annonce
  eBay {id} » au lieu de « N° {id} » ; nombre plus écrit deux fois (« Publier les prêts ») ; classes `.ebc-` de
  ControleEbay isolées de Chiffres eBay ; pleins eBay à 12 px et `--n-v3-actif` (`audit-bouton-plein` P5) ; 44 px au
  doigt (tuiles, formulaire sur tablette) ; plus de vert ni de teal pour un état ; « Supprimer » d'un brouillon en encre.

## Laissé

- Automatismes : pas de cache côté app de la dernière lecture (la clé par compte seul pourrait montrer la lecture d'un
  autre vendeur sur le même navigateur) ; seul le serveur lit maintenant en parallèle.
- Rouges antérieurs, pas touchés : `audit-ebay-crm --prouve` « favori-exclu-envoye » (ancre absente de
  `api/_lib/favoris-file.js`) ; `audit-coque-tablette` (src/argent/quatre.css, ordre de styles-tablette.css) ; banc
  `bouton-plein` « Relier mon compte eBay » à 36 px (connexion-ebay.css).

Geste de Julien : aucun.
