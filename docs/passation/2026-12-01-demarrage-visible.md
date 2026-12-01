# 1er déc. 2026 · Lot A — Démarrage guidé visible, en trois étapes (`claude/demarrage-visible`)

Julien (validé le 1er déc.) : « il ne doit pas y avoir de frictions », « tout doit être parfait », peu de texte, beaux
boutons, apparence actuelle. Demande : un démarrage guidé visible dans l'app, **3 étapes cochées sur PREUVE** (compte
relié, extension installée et connectée, premiers chiffres lus), reprise là où il s'est arrêté, disparaît une fois finie,
animation légère, `prefers-reduced-motion` ; réutiliser l'onboarding existant.

## Ce qui existait (réutilisé, aucun second parcours)
La carte « Bien démarrer 3/5 » d'Aujourd'hui (21 nov., `src/bienDemarrer/`) et son accompagnement animé (23 nov.,
`Accompagnement.jsx`, reprise sur la 1re étape pas faite). Cinq étapes : extension, compte, lecture, numéros, statut
fiscal. L'étape « extension » se cochait dès que l'extension RÉPONDAIT, même pas connectée à VRM.

## Ce qui est fait
1. **Trois étapes** (`ETAPES_BIEN_DEMARRER` = extension, compte, lecture). Le N° et le statut fiscal ne sont plus sur la
   carte (ils restent dans « Configure VRM » et Paramètres). Ordre gardé : extension → compte → chiffres (un compte Vinted
   ne se relie que par l'extension ; un compte relié prouve l'extension).
2. **Extension « installée ET connectée »** : `preuveExtensionConnectee` (`regle.js`) lit la dernière réponse de
   l'extension (`vrm.connecte` + le même `user_id` que la session) ; connectée à un autre compte VRM ⇒ non ; muette ⇒ pas
   su. Une extension qui répond sans être connectée reste « à faire », avec « Connecte-la à ton compte VRM ».
3. **Animation légère** : la coche d'une étape prouvée SOUS SES YEUX entre en 420 ms (`data-ux-bd-neuf`), la barre
   glisse ; tout prouvé pendant qu'il regarde ⇒ « Tout est prêt » 4 s, puis la carte part. Mouvement réduit ⇒ rien ne
   bouge. Rien n'est coché par un toucher (inchangé). « Cinq minutes » ⇒ « Trois étapes, une à la fois ».
4. Textes en 5 langues (`uxr.bd.extConnecter`, `uxr.bd.pret`), Quoi de neuf `demarrage-trois-etapes`.

## Preuves
- `node scripts/audit-demarrage-guide.cjs` vert ; **5 rouges sur `origin/main`** (G10 à G10f) ; `--prouve` **13/13**
  mutations rougissent (dont 4 neuves : cinq étapes, autre compte VRM accepté, « répond » suffit, coche animée en
  mouvement réduit). `audit-ux-reglages` 14/0 (B1/B2 portés sur trois étapes).
- Banc `scripts/bancs/ux-reglages.cjs` partie B : **48 OK · 0 KO** (390/1512, clair/sombre), dont B10a (répond sans être
  connectée ⇒ à faire + raison) et B10b (connectée à CE compte ⇒ 1/3). Sur le build d'avant : rouge (0/5 au lieu de 0/3,
  extension cochée sans connexion).
- Captures regardées : `b-neuf-390-clair`, `b-ext-connectee-1512-sombre`, `b-guide-*`, `b-trois-*`.

## ÉTAT À LA REPRISE
- Branche poussée, PR ouverte par REST ; fusion selon la règle du train. Geste de Julien : aucun.
