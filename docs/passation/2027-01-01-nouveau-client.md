# Nouveau client (1er janvier 2027) — branche `claude/v20-nouveau-client`

Base : `claude/v19-reunion`. Aucune PR, aucune fusion, aucun déploiement, aucune requête à la base de production, aucun
paiement ouvert, aucune migration. Données des bancs et des captures : inventées.
Détail des deux sous-chantiers : `2027-01-01-nouveau-client-exemple.md` (app remplie d'exemple, photos de l'accueil) et
`2027-01-01-abonnement.md` (Gratuit, essai, expiré, impayé, tarifs).

⚠️ **L'EXTENSION CHANGE** : `vinted-sync-extension/background.js` (le Gratuit imprime ses bordereaux, comme les pages publiques le
promettent). Version NON montée, zip NON refait : à faire par qui assemble.

## Notes par écran (sur 10, avant → après)

| écran | avant | après | ce qui reste pour mieux |
|---|---|---|---|
| Accueil public | 6 | 8 | lourd avant de défiler (1,4 Mo à 390) ; captures à refaire après les refontes des autres sessions |
| Tarifs | 8,5 | 8,5 | essai non proposé tant que le paiement est fermé : question plus bas |
| Inscription | 7,5 | 9 | — |
| Connexion | 8,5 | 9 | — |
| Mot de passe oublié | 7 | 9 | — |
| Premiers pas (4 étapes), installation de l'extension | 7,5 | 9 | l'installation par dossier reste longue (4 pas) tant que la fiche du Chrome Web Store n'existe pas |
| Liaison du premier compte Vinted | 7 | 9 | — |
| Première ouverture | 5 | 8,5 | deux invitations se suivent encore (jamais l'une sur l'autre) |
| Écrans vides | 7 | 8,5 | Annonces à l'ordinateur : le geste est dans la barre, pas au centre |
| Exemple : Aujourd'hui | 3 | 9 | |
| Exemple : Ventes | 4 | 9 | |
| Exemple : Achats | 5 | 8 | |
| Exemple : Stock | 4 | 8 | ouvert directement, « Doublons de N° pas vérifiés » |
| Exemple : Statistiques | 1 | 9 | « Pays de l'acheteur : pas encore lu » |
| Exemple : Argent | 1 | 9 | |
| Exemple : eBay | 2 | 6 | « Bien démarrer » reste à 2 sur 3 |
| Exemple : Messages | 5 | 7 | « À vérifier » en tête, pas de photo à droite |
| Gratuit : Aujourd'hui | 4 | 8 | |
| Gratuit : Ventes | 8 | 8,5 | |
| Offres dans Paramètres, à l'ordinateur | 6,5 | 9 | |
| Paiement fermé | 6 | 9 | |
| Essai (1er jour, 3e jour, dernier jour) | 8,5 | 8,5 | |
| Essai fini | 7 | 8,5 | |
| Abonnement terminé | 8,5 | 8,5 | |
| Prélèvement refusé, pause | 9 | 9 | |
| Serveur en panne | 7 | 7 | sans offre gardée, un abonné voit des cadenas dans la carte du mois |

**Sous 9 et pas repris** : la plupart touchent des écrans que d'autres sessions refont (Achats, Stock, eBay, Messages), je les
note sans les corriger.

## Défauts trouvés et corrigés (à la cause)

- **Pages publiques** : promesses fausses ou vieilles retirées (prix, langues, limites du Gratuit, bouton d'installation qui donnait
  un zip nu). Deux audits neufs : `audit-promesses-publiques`, `audit-bordereau-gratuit`.
- **Gratuit et Starter** : des sommes réelles se lisaient dans Aujourd'hui et Ventes ⇒ cadenas. Si le serveur ne répond pas, la
  dernière offre lue est gardée.
- **Essai fini** : VRM disait « Ton abonnement a pris fin » à quelqu'un qui n'en a jamais eu ⇒ « Ton essai est terminé ».
- **Première ouverture** : accueil, guide, bulle « Nouveau » et « compte relié » s'empilaient ⇒ un à la fois ; « compte relié » attend
  aussi 3 s après un toucher.
- **Guide d'Argent** : il visait des blocs disparus et ne partait plus. Guide de l'extension : pareil.
- **« Clôturer l'année »** proposé à un compte sans aucune vente cette année-là ⇒ plus proposé.
- **Installation** : « Pas encore là » au-dessus de « pas encore branchée » ⇒ « À brancher ».
- **Exemple** : écrans vides ou à « — » remplis ; Favoris répondait par un refus ; bandeau « Exemple — do… » coupé au téléphone.
- **Ventes vide à l'ordinateur** : aucun geste ⇒ « Voir mes annonces », comme au téléphone.
- Connexion : un seul titre, touches de 44 px, QR caché sur iPhone, e-mail incomplet dit.

## Bancs remis sur l'app d'aujourd'hui (jamais affaiblis)

`parcours-nouveau` (ancien parcours en 8 étapes), `demos`, `guides-premiere-fois`, `premieres-minutes`, `compte-relie`, `mode-exemple`,
`chemins-aide` (menu renommé), `premier-contact`, `demarrage-parcours`, `inscription-parcours`. `etats-client` et `accueil-demo` lisaient
une autre compilation que celle demandée. `_porte-banc.cjs` : un banc qui ne répond rien à la question de l'offre joue un abonné dont
le serveur se tait (la dernière offre lue) ; sinon les sommes restent cachées, ce qui est voulu dans l'app.

@@RESULTATS@@

## À trancher par Julien

1. **Essai de 3 jours pendant que le paiement est fermé** : le serveur l'accepterait, l'app ne le propose pas. L'ouvrir ?
2. **CGV, non modifiées** : art. 2 (Gratuit « extrait flouté », plus vrai) ; art. 4 (impression refusée à un compte expiré ; chemin de
   suppression du compte, 30 jours) ; art. 9 (« éteints par défaut ») ; chemins « Paramètres → Abonnement » et export.
   « Mon compte » reste écrit dans `cgu.html` et `confidentialite.html`.
3. **Suppression après inactivité** : 6 mois dans le code (`JOURS_GARDE`), 12 mois dans la page de confidentialité. Lequel est le bon ?

## Vu hors de ma zone, non corrigé

- Aujourd'hui : une vente qui arrive pendant que l'app est ouverte ne paraît pas sans recharger (`vendu-aujourdhui-relu`, rouge aussi
  sur une compilation d'avant les cadenas).
- Achats et Ventes n'ont pas la même couleur de bouton que le reste. Achats en cours : le prix de l'article seul.
- `abonnement-propre`, `parcours-client`, des parties de `site-public` et `tarifs-versions` attendent d'anciennes offres.
- `audit-web-store` : 2 rouges, les mêmes sur la base. `audit-coherence` : rouge ici faute d'historique de `main` (copie partielle).

## Pas prouvé

- Aucun essai sur un vrai iPhone ni un vrai Chrome avec l'extension : navigateur de banc seulement.
- Aucun paiement, aucun e-mail réel (confirmation, mot de passe oublié).
- Hors ligne à la première ouverture ; états d'abonnement en sombre à 390 et en clair à 1512 : vus en partie.
