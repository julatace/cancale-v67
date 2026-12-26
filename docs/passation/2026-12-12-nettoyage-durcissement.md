# 12 déc. — Nettoyage des données personnelles et durcissement (securite-nettoyage-12dec)

Branche `claude/securite-nettoyage-12dec`. Récit court ; le « pourquoi » de chaque règle reste dans
`historique-securite-base-serveur.md`.

## Ce qui a changé

1. **Données personnelles retirées du dépôt (texte courant)** : les pseudos des comptes vendeurs du
   propriétaire, leurs identifiants numériques, son identifiant de compte VRM, son nom d'utilisateur
   d'hébergement, son code postal et l'adresse de la boîte collective sont remplacés par des
   exemples dans `src/`, `api/`, `scripts/`, `docs/`, `supabase/` (exemples : `vendeurx_a` …
   `vendeurx_p`, `magasinxa`/`magasinxb`, `leax5723`, `39000000NN`, `35990`, `<UID_JULIEN>`,
   `vrm.exemple00@gmail.com`). Le remplacement est le même partout : un banc qui posait une donnée
   et vérifiait qu'elle ne ressort pas le fait toujours (motifs mis à jour). Deux images anciennes
   prises sur de vraies données (racine du dépôt) sont retirées.
   - Les audits qui interdisent ces identifiants (`audit-vendeur-neutre`, `audit-secrets`) les
     comparent désormais par **empreinte** (`scripts/_identites-proprietaire.cjs`) : la règle ne
     change pas, la liste ne se lit plus.
   - **Restent, volontairement** : l'adresse de CONTACT publique de VRM (décision du 31 oct. :
     pages légales, CGV, modèle « Ton adresse a changé ») dans `src/contact.js`,
     `public/legal/editeur.js` et les deux copies du modèle `email_changed.html` ; et
     `vinted-sync-extension/` (+ le zip servi) : une version publiée ne change jamais de contenu,
     le nettoyage de ses commentaires se fera avec la prochaine version de l'extension.
   - L'historique git n'est pas réécrit (décision du propriétaire).

2. **Boîte collective de réception = configuration** : `VITE_VRM_BOITE_COLLECTIVE` (Vercel,
   production + preview, sensible), lue par le serveur (`process.env`) et posée au build dans
   l'app. Absente : aucune adresse n'est « la boîte collective » et la route des e-mails répond
   **503** à ce qu'envoie le script collectif (le script rejoue) — rien n'est rangé au hasard.
   Le script Gmail (`scripts/gmail-forwarder.gs`, copie `public/VRM-gmail-forwarder.gs`) lit la
   même adresse dans une **propriété du script** `VRM_BOITE_COLLECTIVE` ; absente, il s'arrête et
   le dit.

3. **Route des e-mails** : la clé partagée ne se lit plus que dans l'en-tête `x-vrm-email-key`.
   Mesuré avant (lecture seule) : tous les e-mails rangés ces deux derniers jours portent
   `sourceDate`, que seul le script à en-tête envoie — le script en service n'est pas touché.

4. **Widget** : sans clé valide, 401 (plus de période de transition). Mesuré avant : chaque ligne
   `main` porte sa clé, celle du propriétaire comprise.

5. **Détourage sur la clé du serveur** : le propriétaire seul (§2.9) ; l'interrupteur
   `PHOTOROOM_POUR` est retiré (code et `.env.example`). Un autre vendeur détoure avec SA clé.

6. **Coffre du serveur** (`api/_lib/coffre.js`) : une clé dédiée `VRM_COFFRE_CLE` (Vercel,
   production, sensible) pour écrire (`v2.…`), sans repli ; absente ⇒ rien n'est rangé (503,
   comme avant). Un chiffré d'avant (`v1.…`) se lit encore et se réécrit en `v2` à la prochaine
   ouverture de la carte Photoroom (`rechiffrerCoffre`, comparer-et-échanger). Mesuré avant : une
   seule ligne chiffrée existait.

7. **Liens signés** : plusieurs signatures HMAC de liens envoyés par e-mail dérivent encore de la
   clé de service (bilan du mois, bilan de la semaine, cycle d'abonnement, relances d'essai,
   demande d'aide, avis client, preuve d'adresse, photo de profil publique, connexion par QR,
   liens de rattachement d'e-mail). Les changer invaliderait les liens déjà envoyés : laissés
   tels quels, à traiter un par un avec une période de double lecture.

8. **Origines d'extension (CORS)** : laissées telles quelles — l'extension s'installe dézippée,
   sans clé fixe dans son manifeste : son identifiant change d'un ordinateur à l'autre.

## Preuves

- `scripts/audit-durcissement-12dec.cjs` (EXÉCUTE coffre, détourage, route des e-mails, widget) :
  rouge sur le code d'avant (`git archive origin/main`), **8/8 mutations attrapées** (`--prouve`).
- `scripts/tests/collecte-email.test.mjs` : + boîte collective non configurée (rien n'est envoyé).
- Passe complète des audits (`node scripts/lancer-audits.cjs`).

## Gestes du propriétaire

- En recollant `scripts/gmail-forwarder.gs` (geste déjà attendu) : ajouter aussi la propriété du
  script **`VRM_BOITE_COLLECTIVE`** = l'adresse de la boîte collective (la même que sur Vercel).
- Rien d'autre : les variables Vercel sont posées.

## 24 déc. — train app 7 : le durcissement côté serveur est REPORTÉ (pas livré)

Arrivé par `vieilles-pr-c`, il casse la production tant que Julien n'a pas posé la configuration : sans
`VITE_VRM_BOITE_COLLECTIVE` (Vercel ET propriété du script Gmail), tout e-mail du script collectif répond 503 ;
la clé `?key=` refusée casse un script Gmail qui l'envoie encore dans l'adresse ; un widget sans clé rangée tombe en 401 ;
`VRM_COFFRE_CLE` est absente. Retirés : coffre v2 (`2026-12-24-coffre-v2-reporte.patch`), boîte collective par
configuration, clé en en-tête seule, widget sans transition, et `audit-durcissement-12dec.cjs`
(`2026-12-24-durcissement-12dec-reporte.patch`, à réappliquer par `git apply` quand la configuration est posée).
Le nettoyage des données personnelles du même lot avait remplacé l'adresse RÉELLE de la boîte collective par un exemple
dans `api/_lib/proprietaire-email.js`, les deux scripts Gmail, `apps-script.gs` et un essai SQL : les vraies valeurs du
train de départ sont remises (un exemple à cet endroit casse la réception des e-mails).
