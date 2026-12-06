# 1er déc. 2026 · Lot E — « Une question ? » (`claude/aide-question`)

Julien (validé le 1er déc.) : un bouton « Une question ? » (discret, partout) qui cherche dans l'aide/FAQ/vidéos existantes
et propose la bonne réponse en 1 toucher ; sinon « Écrire à VRM » (rangé pour le propriétaire, écran et version, rien de
personnel inutile) ; réutiliser le « ? » / signalement existant. Ajout validé : relier à un salon d'aide Discord —
« Demander à la communauté » et/ou « Écrire à VRM » posté dans un salon du propriétaire si un webhook est posé ; aucune
donnée personnelle vers Discord sans l'accord explicite du vendeur.

## Ce qui est fait (rien de doublé)
- **L'entrée** : « Une question ? » en tête du groupe Aide (`groupesMenu` : le Menu du téléphone ET la barre latérale de
  l'ordinateur) ; le « ? » de chaque écran gagne « Écrire à VRM ».
- **La feuille** `src/composants/UneQuestion.jsx` (à la demande), règle pure `src/uneQuestion.js` : la recherche tolérante
  des fiches (`chercherAide`) + les questions fréquentes des écrans ; LA réponse en tête (ses gestes, « M'y emmener », la
  vidéo de l'écran par `AideVideo`), les autres en une ligne ; vide ⇒ les 5 plus posées ; rien ⇒ « Pas trouvé ? » en avant.
- **« Écrire à VRM »** = la demande d'aide de toujours (`EcrireSupportFeuille`, `src/demandeAide.js`, origine
  `question`) : le texte masqué, l'écran, la version ; l'aperçu de ce qui part.
- **Discord** (`api/_lib/demande-aide.js`, `mode=aide&vue=config`) :
  · `VRM_DISCORD_AIDE` (Vercel, PUBLIC, lien `discord.gg/…` ou salon `discord.com/channels/…`) ⇒ « Demander à la
    communauté » (sinon caché) ;
  · `DISCORD_WEBHOOK_AIDE` (Vercel, SECRET) ⇒ la case « Aussi sur le salon Discord de VRM » (DÉCOCHÉE par défaut) ; cochée,
    la demande est relayée : texte déjà masqué, écran, version, 4 derniers caractères du n° — jamais e-mail, compte,
    navigateur ; aucune mention (`allowed_mentions` vide, @ neutralisé) ; Discord en panne ⇒ la demande reste « reçue ».
    L'adresse du webhook n'est jamais rendue au navigateur.
  · Propriétaire : Paramètres → Demandes d'aide dit ce qui est relié, sinon le geste.
- 5 langues (`question.*`), Quoi de neuf `une-question`.

## GESTE DE JULIEN (aucun secret dans le dépôt ni le chat)
1. Discord → salon d'aide public → Inviter → lien permanent ⇒ Vercel `VRM_DISCORD_AIDE`.
2. Discord → un salon PRIVÉ → Paramètres → Intégrations → Webhooks → Nouveau → copier l'URL ⇒ Vercel `DISCORD_WEBHOOK_AIDE`
   (secret). Redéployer.

## Preuves
- `node scripts/audit-une-question.cjs` : 27 verts ; `--prouve` 7/7 (relais sans la case, webhook rendu, mentions, lien
  libre, case cochée par défaut, entrée retirée, plus posées oubliées). `audit-aide-videos` 143, `audit-aide-client`,
  `audit-aide-signalement`, `audit-centre-aide`, `audit-csp`, `audit-fonctions-api`, `audit-traduction` verts.
- Banc `scripts/bancs/une-question.cjs` : **19 verts, 0 rouge** (390 clair/sombre, 1512). Captures regardées.

## ÉTAT À LA REPRISE
- PR par REST, fusion selon la règle. Gestes de Julien : les deux variables Discord (facultatives).
