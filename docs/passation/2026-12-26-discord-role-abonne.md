# Le rôle « Abonné » sur Discord (26 décembre)

Un client qui **paie** reçoit tout seul le rôle « Abonné » sur le serveur Discord de VRM (il ouvre un salon réservé).
Il le perd quand son abonnement s'arrête. **Rien ne se passe tant que les 3 valeurs ci-dessous ne sont pas posées sur Vercel.**

## Tes gestes, dans l'ordre (environ 15 minutes)

⚠️ Le **jeton du bot** est un mot de passe. Colle-le seulement dans Vercel, toi-même. Ne l'envoie à personne, ni dans une
discussion, ni à Claude. Si tu l'as montré par erreur : bouton **Reset Token**, et tu remplaces la valeur sur Vercel.

**1. Créer le bot**
1. Ouvre https://discord.com/developers/applications et touche ton application VRM (celle qui sert déjà à « Se connecter avec Discord »).
2. À gauche, **Bot**. Donne-lui un nom (« VRM ») et une image si tu veux.
3. Éteins **Public Bot** (personne d'autre ne pourra l'inviter). Si Discord refuse : à gauche **Installation**, mets **Install Link** sur **None**, enregistre, puis recommence.
4. Laisse éteints les trois réglages « Privileged Gateway Intents » : VRM n'en a pas besoin.
5. Touche **Reset Token**, puis **Copy**. Va tout de suite le coller dans Vercel (étape 5) : Discord ne le montre qu'une fois.

**2. Inviter le bot sur ton serveur**
1. À gauche, **OAuth2**, puis **OAuth2 URL Generator**.
2. Dans « Scopes », coche seulement **bot**. Dans « Bot Permissions », coche seulement **Manage Roles** (Gérer les rôles).
3. Copie l'adresse en bas, ouvre-la, choisis ton serveur, touche **Autoriser**.

**3. Créer le rôle « Abonné »**
1. Dans Discord : nom du serveur → **Paramètres du serveur** → **Rôles** → **Créer un rôle**, nom « Abonné ». Ne lui donne aucune permission spéciale.
2. Dans la liste des rôles, fais glisser « Abonné » **EN DESSOUS** du rôle du bot (« VRM »). Sinon Discord empêche le bot de le donner.

**4. Créer les salons**
- **annonces** : dans ses permissions, @everyone ne peut pas « Envoyer des messages ».
- **aide** et **entraide** : ouverts à tous.
- **abonnés** : allume **Salon privé**, puis ajoute le rôle « Abonné ».

**5. Poser les 3 valeurs sur Vercel**
1. Dans Discord : tes paramètres → **Avancés** → allume **Mode développeur**. Un clic droit propose alors « Copier l'identifiant ».
2. Sur Vercel : ton projet → **Settings** → **Environment Variables** → ajoute, pour **Production** :

| nom à écrire exactement | valeur |
|---|---|
| `DISCORD_BOT_TOKEN` | le jeton copié à l'étape 1 (coche « Sensitive ») |
| `DISCORD_SERVEUR_ID` | clic droit sur le nom du serveur → Copier l'identifiant |
| `DISCORD_ROLE_ABONNE_ID` | Paramètres du serveur → Rôles → clic droit sur « Abonné » → Copier l'identifiant |

3. Vercel → **Deployments** → les trois points du dernier déploiement de production → **Redeploy** (les valeurs ne comptent qu'après).

**6. Vérifier** : avec un compte VRM **qui paie** (pas le tien : le propriétaire n'a pas d'abonnement), Discord relié dans
Réglages → Mon compte et présent sur le serveur, la ligne « Rôle Abonné : actif » apparaît. Sinon, attends 15 minutes.
Toi, donne-toi le rôle à la main dans Discord.

## Ce que voit le client
Réglages → Mon compte, sous « Discord relié » : « Rôle Abonné : actif », ou « Rôle Abonné : rejoins le serveur pour l'avoir ».
Rien s'il ne paie pas, ou si ce n'est pas réglé. Quelqu'un qui a relié Discord avant le 17 novembre sans photo de profil Discord
n'a pas d'identifiant vérifié : « Changer de compte » (reconnecter le même) suffit.

## Les règles (`api/_lib/discord-role.js`)
- **A droit** = `abonnementPaye` (la règle de l'IA en ligne) : `active` et période en cours. Essai, gratuit, pause, résilié : non.
  **Impayé (`past_due`) : non** ; le rôle revient au paiement (l'accès à VRM, lui, garde ses 14 jours). Résiliation à la fin du mois : le rôle reste jusqu'à la fin payée.
- Lecture ratée ⇒ ni donné, ni retiré. L'identifiant Discord est celui que le serveur a signé, jamais un champ du navigateur.
- **Quand** : après la réponse à Stripe (`waitUntil`) ; quand la personne relie ou délie Discord ; à l'ouverture de Réglages si
  elle n'était pas encore dans le serveur ; toutes les 15 min (`?moment=groupe`), 20 appels au plus, retraits d'abord.
- Absent du serveur : retenté une fois par heure. Rôle donné : reposé une fois par semaine (Discord l'enlève à qui part et revient).
- 429 : arrêt, et personne n'appelle avant l'heure dite par Discord. Bot sans droit, jeton refusé, panne : arrêt du passage.
- **Rangement** : une ligne `app_data` par personne (`discord_role_…`, propriétaire neutre, serveur seul), écrite avant de donner,
  effacée au retrait. **Aucune migration.** Compte VRM supprimé : retiré et effacé au passage suivant.
- Changer `DISCORD_ROLE_ABONNE_ID` redonne le nouveau rôle ; l'ancien ne s'enlève pas (supprime-le dans Discord).
- Retirer les variables n'enlève pas les rôles déjà donnés.

Contrôles : `node scripts/audit-discord-role.cjs` et `--mutation`.
