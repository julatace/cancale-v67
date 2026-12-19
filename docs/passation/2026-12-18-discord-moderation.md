# 18 déc. 2026 — Modérer le serveur Discord de la communauté VRM (pas à pas, sans bot payant ni IA)

Julien (18 déc.) : « essaye de mettre un peu de modération dans le serveur ».

## Ce que VRM a déjà côté Discord (mesuré dans le code le 18 déc.)
- **Aucun bot** Discord. VRM ne se connecte jamais au serveur : « Se connecter avec Discord » lit seulement le
  pseudo (portée `identify`, `api/_lib/discord.js`), jamais les salons ni les messages.
- **Un webhook** existe déjà : `DISCORD_WEBHOOK_AIDE` (Vercel) relaie les demandes d'aide dans un salon privé
  (`api/_lib/demande-aide.js`).
- **Ajouté le 18 déc.** (branche `claude/communaute-discord-18dec`) : dans l'onglet Communauté, « ⋯ » sur une
  personne ⇒ **Signaler** (insultes · spam · arnaque · autre, aucun texte libre). C'est rangé pour toi en base
  (`vrm_communaute_signalements`) et, si tu poses `DISCORD_WEBHOOK_MODERATION` sur Vercel, relayé dans ton salon
  `#moderation` (le pseudo de la carte et la raison, rien d'autre, aucune mention). Pas de nouveau bot.

Tout ce qui suit se fait **dans Discord**, gratuitement, en 20 minutes. Il faut être propriétaire du serveur ou
avoir la permission « Gérer le serveur ». Sur téléphone, les mêmes menus existent : touche le nom du serveur ⇒
**Paramètres**.

---

## 1. Les salons et les rôles (5 min)
1. Crée une catégorie **STAFF** (clic droit sur la liste des salons ⇒ *Créer une catégorie*), coche
   **Catégorie privée**, ajoute seulement toi (et tes modérateurs).
2. Dans STAFF, crée un salon texte **#moderation**. C'est là qu'arriveront les alertes d'AutoMod et les
   signalements de VRM.
3. **Rôles** : Paramètres du serveur ⇒ **Rôles** ⇒ *Créer un rôle* :
   - **Modérateur** : coche *Exclure temporairement des membres*, *Gérer les messages*, *Expulser des membres*.
     Ne coche **pas** *Administrateur*.
   - **Membre** : aucune permission spéciale (il sert à l'écran d'accueil, étape 5).
4. **Salon d'annonces en lecture seule** : crée **#annonces** ⇒ roue dentée du salon ⇒ **Permissions** ⇒
   `@everyone` ⇒ **Envoyer des messages : ✗** (croix rouge), **Ajouter des réactions : ✓**. Garde
   *Envoyer des messages : ✓* pour le rôle Modérateur. Fais pareil pour **#règles**.

## 2. Le niveau de vérification (1 min)
Paramètres du serveur ⇒ **Sécurité** (parfois *Modération* ou *Sécurité et modération*) ⇒
**Niveau de vérification** ⇒ **Moyen** (« compte Discord inscrit depuis plus de 5 minutes, e-mail vérifié »).
Juste en dessous :
- **Filtre de contenu multimédia explicite** ⇒ *Filtrer les messages de tous les membres*.
- **Exiger la double authentification pour les actions de modération** ⇒ activé (protège ton serveur si le
  compte d'un modérateur est volé).

## 3. AutoMod — le cœur (10 min)
Paramètres du serveur ⇒ **AutoMod**. Pour chaque règle : **Réponses** ⇒ coche **Bloquer le message**,
**Envoyer une alerte** ⇒ salon `#moderation`, et quand c'est proposé **Exclure temporairement** (timeout).
Dans **Exemptions**, ajoute le rôle *Modérateur* et le salon `#moderation`.

### 3a. « Bloquer le spam de mentions »
- Active-la, **limite : 5 mentions** uniques par message.
- Réponses : Bloquer + Alerte + **Exclure temporairement 10 minutes**.
- Coche **Activer la protection contre les raids de mentions**.

### 3b. « Bloquer le contenu suspecté d'être du spam »
- Active-la. Réponses : Bloquer + Alerte dans `#moderation`. (Elle attrape les messages répétés et les liens
  d'arnaque connus de Discord.)

### 3c. « Bloquer les mots couramment signalés »
- Active-la et coche les **trois listes** : *Insultes et injures*, *Contenu sexuel*, *Grossièretés graves*.
  (Ces listes de Discord sont surtout en anglais ; la règle 3d ajoute les autres langues.)

### 3d. « Mots-clés personnalisés » — insultes en 5 langues
Crée une règle **Insultes FR-EN-ES-IT-DE**. Dans **Mots-clés**, colle cette liste (une ligne = un mot, `*`
attrape les variantes : `connard*` attrape « connards », « connarde ») :

```
connard*
connasse*
enculé*
encule*
salope*
pute
putain de ta*
fils de pute
ntm
nique ta*
fdp
batard*
bâtard*
pd
tg
ta gueule
motherf*
fucker*
cunt*
retard*
asshole*
gilipollas*
hijo de puta
hijoputa*
cabrón*
cabron*
puta madre
maricón*
coglion*
stronz*
vaffanculo*
figlio di puttana
puttana*
arschloch*
hurensohn*
wichser*
fotze*
missgeburt*
```

- **Mots autorisés** (liste blanche) : laisse-la vide au début. Si AutoMod bloque un mot normal du métier
  (tu le verras dans `#moderation`), ajoute-le là.
- Réponses : **Bloquer le message** (message personnalisé : « Ce message a été bloqué : on reste correct
  entre revendeurs. ») + **Alerte** dans `#moderation` + **Exclure temporairement 60 secondes**.

### 3e. « Mots-clés personnalisés » — liens suspects et démarchage
Crée une règle **Liens et arnaques** avec ces mots-clés :

```
*discord.gift*
*discord-nitro*
*steamcommunity.ru*
*free nitro*
*nitro gratuit*
*bit.ly/*
*tinyurl.com/*
*t.me/*
*wa.me/*
*crypto*
*paypal.me/*
```
- Réponses : Bloquer + Alerte. Pas d'exclusion automatique (un vrai lien peut passer ; tu tranches).

### 3f. « Bloquer les mots dans les profils des membres »
- Si Discord la propose : active-la avec la **même liste** que 3d. Réponse : *Bloquer l'interaction*
  (le membre doit changer de pseudo avant de parler).

## 4. Le mode lent sur les salons d'échange (1 min par salon)
Sur chaque salon où les gens discutent (ex. `#entraide`, `#bons-plans`, `#présentations`) : roue dentée du
salon ⇒ **Vue d'ensemble** ⇒ **Mode lent** ⇒ **10 secondes** (30 s pour `#bons-plans`). Les modérateurs n'y
sont pas soumis. Laisse `#annonces` et `#règles` sans mode lent (personne n'y écrit).

## 5. Les règles et l'écran d'accueil (5 min)
1. Paramètres du serveur ⇒ **Activer la communauté** (si ce n'est pas déjà fait) : Discord demande un salon
   de règles ⇒ choisis `#règles`.
2. **Règles** (Paramètres ⇒ *Sécurité* ⇒ *Vérification par les règles*, ou *Onboarding* ⇒ *Règles du serveur*).
   Colle :
   1. Respect : aucune insulte, aucune attaque personnelle.
   2. Pas de spam ni de publicité non demandée.
   3. Pas de lien vers un paiement, un gain ou un « Nitro gratuit ».
   4. Pas d'arnaque : une vente entre membres se fait sur les plateformes (Vinted, Leboncoin, eBay).
   5. Pas de données personnelles d'autrui (adresse, téléphone, captures de conversations privées).
   6. Un souci ? Signale-le dans VRM (« ⋯ » ⇒ Signaler) ou écris à un modérateur.
3. **Onboarding** (Paramètres ⇒ *Onboarding*) : salons par défaut = `#annonces`, `#règles`, `#entraide` ;
   une question « Tu vends surtout quoi ? » (Sneakers · Vêtements · Sacs · Autre) qui donne le rôle *Membre* ;
   coche **les membres doivent accepter les règles avant de parler**.

## 6. Relier le bouton « Signaler » de VRM à `#moderation` (2 min, facultatif)
1. Dans `#moderation` : roue dentée ⇒ **Intégrations** ⇒ **Webhooks** ⇒ *Nouveau webhook* ⇒ nomme-le
   « VRM signalements » ⇒ **Copier l'URL du webhook**.
2. Vercel ⇒ projet VRM ⇒ **Settings ⇒ Environment Variables** ⇒ ajoute `DISCORD_WEBHOOK_MODERATION` = l'URL
   copiée (environnement *Production*) ⇒ **Redeploy**.
3. Sans cette variable, rien ne casse : les signalements restent rangés en base seulement.

## Ce qui n'est PAS fait (et pourquoi)
- **Aucun bot de modération** (MEE6, Carl-bot…) : AutoMod de Discord fait la même chose sans donner accès à
  un service tiers, et c'est gratuit.
- **Aucune IA** (§2.9) : les listes de mots sont des règles fixes.
- VRM ne lit et ne supprime **jamais** un message de ton serveur : il n'en a pas le droit et n'en a pas besoin.
