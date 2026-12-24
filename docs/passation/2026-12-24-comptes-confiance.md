# 24 déc. 2026 — lot « comptes et confiance » (propositions 72, 74, 76, 82, 86, 89 validées par Julien)

Branche `claude/comptes-confiance-24dec`. Audit : `node scripts/audit-comptes-confiance.cjs` (52 contrôles ; 30 rouges
sur l'arbre d'avant `d4755cac0`, et rouge par mutation : économiseur retiré, saisie écrasée, adresse non confirmée).

## 72 · Importer son stock : reconnu par l'annonce
L'import (Paramètres → Importer, `src/importStock.js`, existait depuis le 11 nov.) relie maintenant une ligne à un
article DÉJÀ dans VRM, SEULEMENT par le lien ou le n° d'annonce (`fichePrise`, `src/ecrans/ReglagesPanneaux.jsx`
`fichesPrisesImport`) : si l'article (fiche Vinted numérotée) n'a AUCUN prix d'achat et que le fichier en donne un
lisible, la ligne est « à compléter » (`etat: 'complete'`), montrée dans l'aperçu (pastille `data-imps-completes`,
ligne `data-imps-reconnue`) ; SON clic « Importer » range ce prix AU N° (`vinted_buyprice_by_num`, `poserCompletes`,
relu au moment d'écrire : une saisie arrivée entre-temps gagne) ; les fiches ne sont jamais réécrites (règle de
`audit-import-autre-outil`). « Annuler » le retire par les coûts du journal (seulement s'il n'a pas changé).
Un n° seul qui désigne aussi une annonce Leboncoin est ambigu : rien. Un article sans N° : rien à compléter.
⚠️ La PROPOSITION par ressemblance (`propositionAnnonce` + « Relier » sur son clic, 11 nov.) existe toujours : §5 la
permet (c'est son clic qui relie). Julien a écrit « jamais par le titre » le 24 déc. : à lui de dire s'il faut la retirer.

## 74 · Changer son e-mail de connexion
La rangée existait (Réglages → Connexion → e-mail, `authSetEmail`, PUT `/auth/v1/user` avec `avecRetour`). Ajouté :
l'adresse EN ATTENTE (`new_email` de Supabase, `lireEmailEnAttente`) dite sur la rangée ; l'adresse actuelle dans la
feuille ; la même adresse refusée ; textes par `tr()` (`src/i18n/langues/*/comptesConfiance.js`).
Geste de Julien : Supabase → Authentication → « Secure email change » (confirmation sur l'ancienne ET la nouvelle
adresse) et recoller le modèle `docs/emails/supabase/email_change.html` s'il ne l'est pas.

## 76 · Être prévenu des pannes
`api/_lib/statut-abonnes.js` : opt-in (ligne `statut_abonnement` du vendeur, écrite par le serveur sur SA session,
`/api/compte?mode=statut-abonnement`), réglage dans Réglages → Notifications (`data-reglage-statut-abo`) ; la page
/statut y mène par un lien (`/?tab=settings&vue=notifications`) — elle ne lit toujours aucune session (audit-confiance A6).
Deux e-mails par panne (début, fin), envoyés par le passage des sondes APRÈS l'écriture de l'état (`passageSondes`
→ `prevenir`, `api/ship-reminders.js`), seulement aux adresses confirmées, dans la langue du compte. Lien signé
`mode=statut-desabonner&d=` (page à un bouton ; POST = un clic de la messagerie, `List-Unsubscribe-Post`).
Aucune fonction `api/` de plus. Pré-requis : `RELANCES_SMTP_*` posés (sinon rien ne part, c'est dit).

## 82 · Économiseur de données
`src/economieDonnees.js` : `navigator.connection.saveData` ⇒ `photoPour`/`pleineTaille` rendent la taille reçue
(jamais plus grande, rien de préchargé), `facteurEcran` = 1, `prechargerOnglets` ne télécharge aucun écran d'avance.

## 86 · security.txt et « signaler une faille »
`public/.well-known/security.txt` et `public/securite.html` (route `/securite`, plan du site) écrits par
`node scripts/pages-confiance.cjs --ecrire` depuis `src/contact.js` (adresse générique). Expire le 24 juin 2027 :
l'audit rougit 30 jours avant — changer `EXPIRE` dans le script et relancer `--ecrire`.

## 89 · Les autorisations de l'extension sur /confiance
Bloc entre `autorisations:debut` et `autorisations:fin` de `public/confiance.html`, recopié du manifeste par le même
script ; chaque autorisation ou adresse sans phrase « pourquoi » ⇒ rouge. Après un changement du manifeste :
`node scripts/pages-confiance.cjs --ecrire`.

## Ce qui n'a PAS été lancé ici (machine saturée, consigne de l'orchestrateur)
`npm run build` et les bancs Chromium. À lancer à l'intégration :
`npm run build && BANC_PORT=9473 SHOTS=/tmp/cc-shots node scripts/bancs/comptes-confiance.cjs`
puis `BANC_PORT=4697 BANC_CAPTURES=/tmp/cc-import node scripts/bancs/import-autre-outil.cjs` (attend maintenant
« complete » sur la 1re ligne de l'export d'un autre outil, et le prix au N°6).
