# eBay — le test réel de Julien, pas à pas (22 déc. 2026)

eBay reste « Bientôt » pour les clients (`api/_lib/plateformes-ouvertes.js`, `PLATEFORMES_POUR_TOUS = ['vinted']`, tenu par
`scripts/audit-vinted-seul.cjs`). Toi, propriétaire, tu vois eBay. Quand ce test est bon, une session ajoute `'ebay'` à
`PLATEFORMES_POUR_TOUS` : c'est l'ouverture aux clients.

À chaque étape : ce que tu fais, ce que tu dois voir, et quoi envoyer si ce n'est pas ça. **Pour tout souci, envoie :
une capture de l'écran VRM, l'heure, et le n° de commande ou d'annonce eBay concerné.** Jamais ton mot de passe.

## 1. Connecter ton compte eBay
- **Fais** : Paramètres → Comptes eBay → « Connecter eBay ». eBay s'ouvre : connecte-toi, accepte l'accès de VRM.
- **Tu dois voir** : retour dans VRM, la coche qui se dessine, ton pseudo eBay, « Annonces trouvées » (un nombre, ou « — »
  tant que la lecture n'est pas finie), puis ton compte dans la liste avec son site (eBay.fr) et son statut (particulier / pro).
- **Si ça rate** : la feuille dit pourquoi et propose « Réessayer ». Envoie la phrase affichée.

## 2. Voir tes annonces et tes ventes
- **Fais** : Annonces → la tuile eBay. Puis Ventes → la tuile eBay.
- **Tu dois voir** : tes annonces eBay en ligne (photo, titre, prix, N° quand le SKU est `VRM-{n°}`), et tes ventes eBay
  (À envoyer / En route / Livrée). Les nombres doivent être ceux de ton eBay (Mes ventes → Annonces en cours).
- **Si un nombre diffère** : envoie le nombre VRM, le nombre eBay, et la capture des deux.

## 3. Publier une annonce depuis VRM
- **Fais** : ouvre un article qui a un N°, des photos et un prix → « Publier sur eBay ». La première fois, VRM te
  demande ton choix de prix (même prix que Vinted, même net, + X %, ou à chaque fois).
- **Tu dois voir** : la catégorie proposée (une question si elle est incertaine), les caractéristiques remplies depuis la
  fiche, le prix (jamais sous ton prix mini, sinon achat + 10 %), la livraison payée par l'acheteur, puis « Publiée » avec le
  lien de l'annonce.
- **Vérifie sur eBay** : l'annonce existe, le SKU vaut `VRM-{n°}`, le prix est celui vu dans VRM, la livraison n'est PAS
  gratuite, les photos sont dans l'ordre.
- **Si eBay refuse** : VRM dit la raison d'eBay en une phrase. Envoie-la avec le N° de l'article.

## 4. Suivre une vente jusqu'à la compta
- **Une vente arrive** : elle apparaît dans Ventes → eBay « À envoyer », avec la date limite d'envoi lue chez eBay.
- **L'étiquette** :
  - livraison gérée par eBay (ton cas) : l'e-mail d'eBay avec l'étiquette arrive dans ta boîte reliée ⇒ elle s'imprime avec
    tes bordereaux Vinted (« Imprimer N bordereaux »). Sans e-mail : « Sur eBay » ouvre la page d'expédition de CETTE
    commande.
  - acheter une étiquette depuis VRM (Paramètres → Étiquettes, éteint par défaut) : **eBay réserve cette API aux
    applications qu'il approuve** (doc officielle : https://developer.ebay.com/develop/api/sell/logistics_api). Si tu
    l'allumes, attends-toi à la phrase « eBay réserve l'achat d'étiquettes… » : envoie-la, c'est le signal qu'il faut
    demander l'accès à eBay.
- **Le n° de suivi** : une fois l'étiquette posée, VRM renvoie le suivi à eBay ; la vente passe « En route », puis
  « Livrée » quand eBay le dit. Vérifie sur eBay que la commande est marquée expédiée avec le bon n°.
- **L'argent** : Argent → la vente eBay compte pour « l'argent que tu reçois » = total dû au vendeur − frais d'eBay
  (`montantRecuEbay`), daté au versement. Compare avec eBay → Paiements → la transaction.
- **Si le montant diffère** : envoie le n° de commande, le montant VRM et le montant eBay (avec les frais).

## 5. Un retour (si tu en as un)
- **Tu dois voir** : le retour dans la fiche de la vente, la date limite de réponse, « Accepter / Refuser / Rembourser »,
  « Donner l'étiquette de retour » (transporteur + n° d'une étiquette que tu as déjà).
- **Si un geste échoue** : VRM ne dit « fait » qu'après avoir relu chez eBay ; envoie la phrase et le n° du retour.

## 6. Mettre tes articles Vinted sur eBay (facultatif)
- **Fais** : Paramètres → Automatismes eBay → « Mettre sur eBay » : allume UN compte Vinted. Confirme.
- **Tu dois voir** : ses nouvelles annonces Vinted partir sur eBay (journal : « parti » / « en attente d'un champ » /
  « refusé » + raison). « Mettre aussi les N articles déjà en ligne ? » montre d'abord un aperçu ; rien ne part sans ton
  toucher.

## Ce qui n'a jamais été mesuré sur un vrai compte (à regarder en priorité)
La forme réelle d'une commande eBay.fr (point relais : nom et adresse du point), une vraie notification en temps réel, la
réponse réelle de Post-Order pour l'étiquette de retour, le renouvellement du jeton après 2 h (silencieux attendu).
