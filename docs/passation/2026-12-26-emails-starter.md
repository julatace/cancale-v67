# 26 déc. 2026 — Les e-mails dès 9,99 €, dans l'app et dans l'extension (branche `claude/ro-mails`)

Julien : « à partir de 9,99, je veux quand même qu'on puisse avoir le tri des mails, que l'on puisse relier ses mails à l'application » ;
« on est principalement dans l'extension à 9,99 ».

## Qui a droit à quoi
`emails: PLAN_EXTENSION` dans `OFFRE_MINIMALE`, `emails` dans les écrans ouverts à 9,99 € (Vinted et eBay). `droitsEmails(plan)` dit le reste ;
`api/_lib/emails-offre.js` l'applique : à 9,99 € le N° VRM lu dans un e-mail ne sort pas du serveur (rien n'est effacé en base).
L'extension appelle la même route avec `par=extension` : Gratuit ⇒ 403 avant toute lecture ; offre pas lue ⇒ 503. L'app du Gratuit ne change pas.
Dans l'app à 9,99 € : l'achat relié et le N° mènent à Pro ; un geste dont l'écran est fermé ne se montre pas ; « Ranger » se tait (il s'écrit
dans `main`). « Lu » : la base refuse l'écriture directe à 9,99 €, l'app passe alors par `POST ?mode=lus`.

## L'onglet de l'extension
`vrm-mails.js` (`VRM_MAILS.creer({ demander, offres, aller })` ⇒ `{ html, lier }`), sa propre racine d'ombre, gardée d'un rendu à l'autre par
`moveBefore`. Les règles : `vrm-mails-regles.js`, refabriqué par `node scripts/recopier-mails-extension.cjs --recopie` après toute retouche de
`src/boiteEmails.js`, `src/journalEmail.js`, `src/relierMaBoite.js`, `src/adresseReception.js`, `src/relierBoite.js`, `src/cadreEmail.js`,
`api/_lib/boite-email.js` ou de leurs textes. Le fond : bloc `<mails-ext-regle>` de background.js, rien n'est rangé.
Le message d'origine : cadre `sandbox` sans script NI origine (la page de Vinted ne peut pas le lire), donc sans mesure de hauteur : il défile.
Le tri fin (`rangEmail` / `filtreRang`) : À retirer · Ventes · Bordereaux · Colis en route · Offres et messages · Remboursements et litiges · Autres.

## Relier Gmail : un filtre par défaut
Avant, le parcours faisait suivre TOUTE la boîte. Maintenant : adresse ajoutée et confirmée, « Désactiver le transfert » laissé, puis un filtre dont le
champ « De » reçoit `FILTRE_VENTE` (la liste unique `EXPEDITEURS`, complétée de Colissimo/La Poste, DPD, GLS, UPS). `laposte.fr`, jamais `laposte` :
laposte.net est une messagerie personnelle. « Plutôt toute ma boîte » reste possible (`gmailtout`). Ceux déjà reliés ne changent rien.
⚠️ L'e-mail d'essai est écrit À l'adresse VRM : il prouve l'adresse, pas le filtre. « Reçu » le dit, puis une ligne « Filtre : en attente du premier
e-mail » devient « Filtre vérifié » quand le dernier e-mail reçu vient d'un expéditeur du filtre (`etatFiltre`).
iCloud : une règle par mot (`REGLES_A_POSER`, 12), à cocher ; une règle peut mettre 15 minutes à démarrer.
⚠️ Outlook, Orange, Free et Yahoo font toujours suivre toute la boîte.
Libellés relevés le 26 déc. par la recherche dans l'aide officielle (les pages n'étaient pas joignables) : support.google.com/mail/answer/10957
(Voir tous les paramètres, Transfert et POP/IMAP, Ajouter une adresse de transfert, Suivant, Continuer, OK). À confirmer au tournage : Désactiver le
transfert, Filtres et adresses bloquées, Créer un filtre, Transférer à, Valider.

## Le film du tuto
`src/tutoVideo.js` : vide, donc rien ne se voit. Poser `public/tuto/<nom>.mp4`, `.jpg` et cinq `.vtt`, puis la ligne ; l'animation reste en repli.

## Preuves
`audit-emails-starter` (50 contrôles, 15 mutations) · banc `ext-mails` (1440, 390). Les deux jouent la VRAIE route sur une base inventée
(`scripts/_mails-faux.cjs`, qui lit les filtres PostgREST). Pas vérifié contre un vrai PostgREST : le réseau de la session ne le permettait pas.
