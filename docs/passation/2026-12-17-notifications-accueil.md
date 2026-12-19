# 17 déc. — « Notifications au choix » et « Accueil personnalisé »

Deux choix de Julien du 17 déc. (« propose des améliorations beaucoup mieux pour les utilisateurs »), deux PR séparées :
`claude/notifications-choix-17dec` (A) et `claude/accueil-perso-17dec` (B).

## A. Notifications au choix — un interrupteur par événement et par site

### Inventaire : ce qui sonne aujourd'hui, et d'où (mesuré dans le code le 17 déc.)

| événement | catégorie (`cat`) | source | site connu ? | fichier |
|---|---|---|---|---|
| **Vente faite** | `vente` | e-mail « Vendu » de Vinted | Vinted | `api/email-inbound.js` (`sale-${key}`) |
| | `vente` | e-mail de vente Vestiaire / Leboncoin / eBay (`cls.site`) | oui | `api/email-inbound.js` (`vente-email-…`) |
| | `vente` | e-mail Vestiaire (bordereau de vente) | Vestiaire | `api/email-inbound.js` (`vc-vente-…`) |
| | `vente` | l'extension a capté une vente (Vinted, Leboncoin, Vestiaire) | oui (`p`) | `api/_lib/push-capte.js` |
| | `vente` | passage des ventes Leboncoin, eBay, Vestiaire déjà lues | oui (`v.site`) | `api/ship-reminders.js` (`notifsVentesSites`) |
| | `vente` | commande eBay vue par la veille directe | eBay | `api/_lib/ebay-direct-route.js` |
| **Offre reçue** | `offre` | e-mail d'offre Vinted | Vinted | `api/email-inbound.js` (`offer-${key}`) |
| | `offre` | l'extension (Vinted, Leboncoin, Vestiaire) | oui (`p`) | `api/_lib/push-capte.js` |
| | `offre` | « mode ordinateur allumé » (veille de l'extension, offres Vinted) | Vinted | `api/_lib/push-serveur.js` |
| | `offre` | meilleure offre eBay (veille eBay) | eBay | `api/_lib/ebay-veille.js` |
| **Colis à retirer** | `colis` | code lu dans une conversation Vinted (extension) | Vinted | `api/push.js` `retrait` → `notifierRetraitConversation` |
| | `colis` | e-mail Vinted « Utilise le code X » | Vinted | `api/email-inbound.js` (`relais-conv-…`) |
| | `colis` | suivi Vinted d'un achat « au point relais » | Vinted | `api/_lib/suivi-vinted.js` |
| | `colis` | e-mail du transporteur « disponible » | **non** (le transporteur ne dit pas le site) | `api/email-inbound.js` (`cleNotifColis`) |
| | `colis` | rappel avant la fin de garde | **non** | `api/ship-reminders.js` (`retrait-…`) |
| **Bordereau prêt** | `expedier` | e-mail « Bordereau d'envoi » de Vinted | Vinted | `api/email-inbound.js` (`bord-…`) |
| **Paiement reçu** | `argent` | e-mail « Commande finalisée » de Vinted | Vinted | `api/email-inbound.js` (`final-…`) |

Rien d'autre n'existe : aucun bordereau Leboncoin / eBay / Vestiaire ne fait sonner (eBay : l'acheteur paie l'étiquette, §2.8) ;
aucun versement eBay, Leboncoin ou Vestiaire n'est lu ; un colis à retirer d'un achat hors Vinted n'arrive que par le
transporteur (site inconnu). Ces cases sont **absentes** de l'écran et une ligne grise le dit : « Autres sites : pas encore possible ».

### La règle (`api/_lib/notif-sites.js`, une seule, pour le serveur et l'écran)

- Ligne `push_prefs` (la même que les familles) : `sites: { vente: { ebay: false }, … }`. **Seul un `false` posé coupe** :
  sans rien posé, tout sonne comme avant (défaut = comportement d'aujourd'hui, aucune migration).
- L'émetteur passe `evt` et `site` à `sendPushToAll` (jamais envoyés au téléphone). La porte est dans `sendPushToAll`,
  APRÈS la famille (« Ventes » coupée ⇒ rien, quel que soit le site) : `coupe: 'site'`.
- Site inconnu (transporteur, rappel de garde) : coupé seulement si TOUS les sites de l'événement le sont.
- L'extension (`push-capte`) filtre avant de relire et de réserver : une offre coupée n'est ni relue ni réservée dans
  `push_dedup` (rallumée, la suivante sonnera).
- Une notification sans `evt` (rappels, annulations, demande de prix d'achat, retours…) n'est jamais touchée.
- Toujours 12 fonctions `api/` : rien d'ajouté, la règle vit dans `api/_lib/`.

### L'écran (revu le 17 déc. : « comme l'iPhone »)

Paramètres → Notifications → « Par site » : une liste groupée posée sur la page (aucune carte autour), **une rangée par
événement** — son interrupteur, et dessous une ligne grise : « Tous les sites », « Vinted, eBay », « Aucun site » (ou « Vinted »
quand seul Vinted a une source). L'interrupteur d'un événement coupe tous ses sites (`basculerEvt` : `false` sur chacun) et le
rallume (le réglage de l'événement retiré). Toucher la rangée ouvre une **feuille** (`src/natif/Feuille.jsx`) : un interrupteur
par site (`basculerSite`) et, là seulement, « Autres sites : pas encore possible ». La règle du serveur ne change pas.
Écriture par `ecrireDifference` (comparer-et-échanger, comme le reste de la ligne).

### Preuves

- `scripts/bancs/notif-sites-push.cjs` — EXÉCUTE `api/push.js` (retrait, capte), `api/email-inbound.js` (e-mail Mondial
  Relay) et `sendPushToAll` contre une fausse base : 20 contrôles verts ; rouge copié dans origin/main (7 rouges) ; mutations
  `porte`, `capte`, `retirer` : rouges.
- `scripts/bancs/notif-sites-ecran.cjs` — l'écran, 390 tactile et 1512, clair et sombre (S1–S7 : un seul niveau de fond, une
  rangée par événement, lignes grises, feuille de la vente et du colis à retirer, écritures) ; `BANC_DIST` d'origin/main : rouge.
- Note : `colis-relais-push.cjs` a 1 rouge (« le code arrivé plus tard… ») déjà sur origin/main, sans lien.

Geste de Julien : aucun.
