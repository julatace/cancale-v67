# 18 déc. 2026 — Communauté : « Veux-tu m'ajouter sur Discord ? » et groupes confirmés (branche `claude/communaute-discord-18dec`)

Julien (18 déc.) : « dans l'onglet communauté, les gens pouvaient se parler. Évite de faire ça. Mets simplement
des messages genre "veux-tu m'ajouter sur Discord ?". Et après, la personne dit oui ou non. Et après ça propose de
s'ajouter sur Discord, si elles habitent à côté. » Puis : « tu confirmes l'inscription des membres, une personne qui
met simplement un numéro de groupe ne doit pas pouvoir rejoindre n'importe quel groupe ». Et : « mets un peu de
modération dans le serveur » (pas-à-pas : `2026-12-18-discord-moderation.md`).

## Mesuré sur la vraie base AVANT de coder (18 déc., lecture seule)
- 018-020 appliquées ; **046 et 047 (coucous) PAS appliquées** ; 051 appliquée.
- `vrm_communaute_ecrire` encore **exécutable par toute session** : l'app ne montre plus de messagerie depuis le
  17 nov., mais un appel direct écrit un message libre. 2 messages en base (gardés).
- `vrm_communaute_carte()` rendait le **pseudo Discord de chaque personne à tout le monde** (avant tout « oui »).
- `vrm_communaute_groupe_rejoindre(code)` faisait **entrer tout de suite** quiconque tapait le code (1 groupe, 1 membre).
- Groupes pro (051) : accès `public` = entrée sur le lien seul (0 groupe pro en base).
- 2 profils sur la carte, 1 avec Discord ; 0 blocage.

## Ce qui est fait
### Brouillon `supabase/brouillons/066-communaute-demande-discord.sql` — PAS APPLIQUÉ
Table `vrm_communaute_demandes_discord` (de, à, état, quand ; **aucun texte**), une demande par personne et par paire
(pour toujours), 10 par 24 h ; Oui / Non par celui qui la reçoit, une fois ; le Discord de l'autre n'est rendu
qu'APRÈS le Oui (aux deux) ; bloquer / débloquer par pid (bloqué ⇒ le même refus qu'« introuvable ») ; signaler avec
une raison de la liste ; la carte ne rend plus le Discord des autres ; **la messagerie libre est fermée** (droit
d'exécuter `_ecrire`, `_fil`, `_conversations`, `_bloquer(conv)`, `_signaler(conv)` retiré) ; l'historique intact.
Preuve : `node scripts/audit-demande-discord-sql.cjs` (46 verts, Postgres jetable) et `--prouve` (11/11).

### Brouillon `supabase/brouillons/067-communaute-groupes-confirmes.sql` — PAS APPLIQUÉ
Un code de groupe dépose une **demande** ; le créateur voit les demandes (pseudo, ville) et Accepte / Refuse, retire
un membre ; refus ⇒ pas de nouvelle demande au même groupe pendant 30 j ; 10 demandes par 24 h ; les membres déjà
entrés restent ; groupes pro : un déclencheur garde tout groupe « sur invitation ».
Preuve : `node scripts/audit-groupes-confirmes-sql.cjs` (24 verts) et `--prouve` (6/6).

### Route (`api/_lib/demande-discord.js`, actions `dd-*` de `api/compte.js?mode=communaute`)
`dd-lire`, `dd-demander`, `dd-repondre`, `dd-bloquer`, `dd-signaler`. Le profil Discord VÉRIFIÉ d'un contact accepté
(« Ouvrir dans Discord ») est lu à la clé de service par `vrm_communaute_discord_ouverts` (contacts acceptés de
l'appelant seulement). Un signalement est relayé dans `#moderation` si `DISCORD_WEBHOOK_MODERATION` est posé (pseudo
et raison, aucune mention). **La route retire déjà le Discord des autres de la carte**, même sans le 066.
Groupes : `groupe-attente`, `groupe-mes-demandes`, `groupe-decider`, `groupe-retirer`.
« Fermer mon compte » détache les demandes (`vrm_communaute_discord_effacer`). Toujours 12 fonctions.

### L'écran
- `src/communaute/DemandeDiscord.jsx` : sur une personne (feuille d'un endroit, « Près de toi » à moins de
  `RAYON_PRES_KM`) le bouton **« M'ajouter sur Discord ? »** ⇒ « Demandé » / « À répondre » / « Pas pour l'instant » /
  « Sur Discord » ; la carte **Discord** : demandes reçues avec **Oui / Non / ⋯**, contacts acceptés avec leur pseudo
  Discord et **« Ouvrir dans Discord »** (profil relié) ou **« Copier et ouvrir Discord »**, « Ajoute ton Discord »
  si le mien manque, les personnes bloquées (Débloquer). « ⋯ » : Bloquer, Signaler (insultes · spam · arnaque · autre).
- Le coucou de la carte (047, jamais appliquée) est **remplacé** ; `CoucouCarte.jsx` reste dans le dépôt, plus rendu.
- Groupes de la carte : « Demander avec un code », « En attente d'accord : … », la créatrice voit « X veut entrer
  dans … » avec Accepter / Refuser, et « Gérer les membres » (Retirer, confirmé).
- Textes en 5 langues (`src/i18n/langues/*/demandeDiscord.js`, clés `dd.*`, `gc.*`) ; Quoi de neuf
  `communaute-demande-discord`.

### Banc
`scripts/bancs/communaute-demande-discord.cjs` (remplace `communaute-sans-message.cjs`), vrai `api/compte.js`, faux
PostgREST aux règles du 066 et du 067 : 390 sombre (+ 390 clair, 1512) — aucun champ de message nulle part, aucun
Discord d'un autre avant le Oui, demande (pid seul), Oui (Discord des deux, profil signé), Non (« Pas pour
l'instant »), signaler sans texte, bloquer (refus « introuvable »), groupe : le code n'entre pas, la créatrice
accepte ; sans le 066 « bientôt ». Mutations : `BANC_MUTATION=discord-avant-oui | sans-blocage | repondre-par-autrui
| code-fait-entrer`.

## Ce qui n'est PAS fait (dit tel quel)
- **Classements par période et par critère (panier moyen, achats)** : pas commencé. Le classement de la 019/020
  compte les ventes en SQL depuis les lectures brutes, pas par `ventesFaites` ; y ajouter chiffre, panier moyen et
  achats dupliquerait les règles de l'app (§5). La bonne voie : l'app publie SES chiffres (comme `perf` de la 051),
  opt-in et montants masquables par le membre. À faire dans un lot à part.
- **Animation de création d'un groupe pro et refonte visuelle de l'onglet** : pas faits dans ce lot.
- Pas de notification push pour une demande Discord reçue (elle se voit à l'ouverture de Communauté).

## Gestes de Julien
1. Supabase → SQL Editor → coller **066** d'un bloc → Run ⇒ « ESSAI OK : demandes Discord (7 fonctions),
   messagerie libre fermée » ; puis **067** ⇒ « ESSAI OK : entrée confirmée par le créateur (5 fonctions) ».
2. Facultatif : webhook `#moderation` ⇒ `DISCORD_WEBHOOK_MODERATION` sur Vercel (pas-à-pas dans
   `2026-12-18-discord-moderation.md`, §6) ; la modération du serveur Discord se règle dans Discord (même fichier).
