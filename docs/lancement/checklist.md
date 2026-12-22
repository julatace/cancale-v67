# Le jour du lancement : la liste à cocher

> ⚠️ **Remplacée le 22 déc. 2026 par `docs/lancement/jour-j.md`** (même ordre, plus Search Console, IA en ligne,
> délivrabilité, une note par migration, prix Illimité). Gardée telle quelle pour l'historique.

> Écrit le 22 déc. 2026. Pour Julien, dans l'ordre. Chaque ligne dit **où**, **quoi**, **comment vérifier**.
> Lancement : **Vinted seul** (ta décision) ; Leboncoin, Vestiaire et eBay restent en « Bientôt » pour les clients.
> Offres : **Gratuit**, **Extension 10 €/mois (100 €/an)**, **Tout VRM 20 €/mois (200 €/an)**.
> ⚠️ Ne colle **jamais** une clé (Stripe, Supabase, e-mail) dans une conversation ni dans un fichier du dépôt (il est public).
> Le détail de chaque tableau de bord : `docs/ouvrir-aux-clients.md`. Les offres : `docs/passation/2026-12-21-offres-finales.md`.

**Durée totale** : une demi-journée (hors attente de validation de Stripe et du Chrome Web Store, à lancer **avant**).

---

## La veille (ou plus tôt) — ce qui demande une attente

- [ ] **Chrome Web Store** : compte développeur (5 $, une fois), envoyer `https://vrm.center/VRM-extension-webstore.zip`
  en « non répertoriée ». Pas à pas : `docs/web-store/LISEZMOI.md`. La revue prend quelques jours : **à lancer en premier**.
  Une fois la fiche en ligne, donne son adresse à une session : elle la pose dans l'app (bouton « Ajouter l'extension »).
- [ ] **Stripe → Activer le compte** (mode réel) : infos de l'entreprise, IBAN de versement, pièce d'identité.
  La validation peut prendre un ou deux jours.
- [ ] **Sauvegardes** : la partie 1 de `docs/lancement/sauvegardes.md` (15 min). Avant toute migration, c'est obligatoire.
- [ ] **Les PR prêtes sont en ligne** : demande à une session « dis-moi si les offres finales, les e-mails et le premier
  lancement sont sur main ». Sans les **offres finales** (#2388), l'app parle encore de l'offre à 15 €.

---

## 1. Les informations légales (30 min) — sinon personne ne peut payer

- [ ] Remplir `public/legal/editeur.js` (les 10 champs : nom, forme, SIRET, adresse, e-mail, hébergeur…) **et**
  `src/contact.js`. Tu peux dicter les valeurs à une session : ce ne sont pas des secrets, elles sont publiques par la loi.
- [ ] Faire relire les **CGV** et le **formulaire de rétractation** (`public/legal/cgv.html`, `retractation.html`) par
  quelqu'un de compétent (comptable, juriste) : VRM ne remplace pas ce conseil.
- [ ] **Vérifier** : https://vrm.center/legal/mentions-legales.html montre ton nom et ton SIRET, aucun champ vide.

## 2. Supabase (45 min)

- [ ] Authentication → **URL Configuration** : Site URL `https://vrm.center`, Redirect URLs `https://vrm.center/**`.
- [ ] Authentication → **SMTP** personnalisé (sinon les e-mails de confirmation sont bridés à quelques par heure).
- [ ] Authentication → **Providers → Email** : confirmation d'e-mail **obligatoire**.
- [ ] Authentication → **Emails** : recoller les **12 modèles** du kit VRM **et leurs sujets** (`docs/emails/supabase/LISEZMOI.md`).
- [ ] **Advisors → Security Advisor** : vérifier que les espaces de fichiers (Storage) sont **privés** ; noter ce qu'il
  signale et l'envoyer à une session (ne rien changer seul).
- [ ] **Vérifier** : créer un compte avec une adresse à toi jamais utilisée → l'e-mail arrive, en français, au nom de VRM,
  le lien ramène sur vrm.center.

## 3. Les migrations 062, 063, 064 (15 min) — ton « oui » pour chacune

> Une migration change la **structure** de la base (de nouvelles tables, de nouvelles règles). Aucune session ne les
> applique sans ton accord pour CETTE migration. Avant : la partie 1 des sauvegardes (ci-dessus).
> Comment : Supabase → **SQL Editor** → **New query** → coller le fichier entier → **Run**. Le fichier dit en tête comment l'annuler.

| migration | en une phrase | sans elle | risque |
|---|---|---|---|
| **062** `062-usage-pilotage.sql` | Range des **compteurs anonymes** d'usage (heures, écrans, boutons touchés) pour ton Pilotage. Ni e-mail, ni compte, ni contenu ; effacés au bout de 13 mois. | Le Pilotage dit « — » ; rien d'autre ne change. | Très faible : ajoute une table, ne touche à rien d'existant. |
| **063** `063-offres-gratuit-extension.sql` | Fait exister les **nouvelles offres** côté serveur : l'offre Extension, les **quotas du Gratuit**, l'**essai de 3 jours sans carte**, l'**offre de lancement** (−10 % pour les 100 premiers), et la règle d'accès qui en tient compte. | Un abonné Extension est enregistré sans offre ; les gestes du Gratuit sont refusés ; ni essai sans carte, ni offre de lancement. | Moyen : elle **remplace la règle d'accès**. Additive pour les données (rien d'effacé), annulation écrite en tête. |
| **064** (dans la PR des offres finales) `064-comptes-offre.sql` | Compte les **comptes Vinted par offre** : Gratuit 1, Extension 5, Tout VRM sans limite. À appliquer **après la 063**. | Avec l'abonnement obligatoire, le Gratuit et l'Extension ne peuvent plus agir (le serveur ne sait pas quel compte a sa place). | Faible : ajoute une table et une fonction. |

- [ ] 062 appliquée (facultative, utile pour toi).
- [ ] 063 appliquée **le jour où tu ouvres les paiements**, pas avant.
- [ ] 064 appliquée juste après la 063 (seulement si la PR des offres finales est en ligne : sinon le fichier n'existe pas encore).
- [ ] **Vérifier** : Paramètres → Pilotage (062) ne dit plus « migration pas appliquée » ; Paramètres → « Ouvrir les
  paiements » ne signale plus la 063.

## 4. Stripe (1 h 30) — d'abord en mode Test, puis en réel

- [ ] **Mode Test** → Catalogue de produits → **4 prix**, chacun avec sa **clé de recherche exacte** et
  « Transférer la clé de recherche » coché :

  | produit | montant | rythme | clé de recherche |
  |---|---|---|---|
  | VRM Extension | **10,00 €** | Mensuel | `vrm_extension_mensuel` |
  | VRM Extension | **100,00 €** | Annuel | `vrm_extension_annuel` |
  | VRM Tout VRM | **20,00 €** | Mensuel | `vrm_toutes_mensuel` |
  | VRM Tout VRM | **200,00 €** | Annuel | `vrm_toutes_annuel` |

  Plus les deux coupons `vrm_lancement_vie` (10 %, pour toujours) et `vrm_bienvenue_mois` (10 %, une fois).
  **Archiver** les anciens prix (15 €, 150 €, 16,99 €, 19,99 €, 25 €, 250 €…) : un prix Stripe ne se modifie pas, il se recrée.
- [ ] Paramètres Stripe : **Conditions d'utilisation** = `https://vrm.center/legal/cgv.html` ; **Portail client** activé.
- [ ] **Webhook** vers `https://vrm.center/api/stripe-webhook`, les **12 événements** de `docs/ouvrir-aux-clients.md` §4d.
- [ ] Vercel → Settings → Environment Variables : `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` (Production) → **Redeploy**.
- [ ] **Essai en test** : un compte VRM d'essai (pas le tien), carte `4242 4242 4242 4242` → l'abonnement apparaît dans
  VRM, Stripe → Webhooks montre des envois en **200**.
- [ ] **Passer en réel** : basculer Stripe en mode réel et **refaire** les 4 prix, les coupons, le webhook (nouveau `whsec_…`),
  remplacer les deux clés sur Vercel par celles du mode réel → **Redeploy**.

## 5. Le paiement test de 1 € remboursé (15 min)

> Pourquoi 1 € et pas l'abonnement directement : on vérifie d'abord, pour presque rien, que **ton compte Stripe réel
> encaisse et rembourse**. VRM, lui, ne vend jamais à 1 € (le prix doit être celui des CGV), donc ce paiement se fait
> **hors de VRM**, par un lien de paiement Stripe.

- [ ] Stripe (mode **réel**) → **Liens de paiement** → **Nouveau** → produit « Test VRM », **1,00 €**, paiement unique.
- [ ] Ouvre le lien, paie avec **ta vraie carte**.
- [ ] Stripe → **Paiements** : le paiement de 1,00 € est « Réussi ».
- [ ] **Rembourser** : ce paiement → **Rembourser** → total. Il passe « Remboursé ».
- [ ] **Désactiver** le lien de paiement (Liens de paiement → le lien → Désactiver).
- [ ] Puis le **vrai parcours VRM** (`docs/ouvrir-aux-clients.md` §4f) : avec un compte VRM d'essai et ta carte, s'abonner à
  **Extension 10 €**, vérifier la facture « payée » dans Stripe et l'abonnement « actif » dans VRM, puis **rembourser** et
  **annuler immédiatement** l'abonnement ; vérifier dans VRM qu'il n'est plus actif.

## 6. Le reste à poser sur Vercel (15 min)

- [ ] `EMAIL_INBOUND_SECRET` (et recoller `scripts/gmail-forwarder.gs` avec sa clé dans la boîte qui le fait tourner).
- [ ] `RELANCES_SMTP_*` et `RELANCES_EXPEDITEUR` (e-mails de VRM : bienvenue, fin d'essai, paiement raté) — SPF/DKIM du domaine.
- [ ] La liste complète, à cocher : `docs/ouvrir-aux-clients.md` §5. **Redeploy** après chaque ajout.

## 7. Ouvrir (5 min) — le dernier geste

- [ ] Préviens les quelques comptes existants qui ne sont pas toi : ils devront s'abonner ou démarrer leur essai.
- [ ] Supabase → SQL Editor (le vrai projet) :
  ```sql
  update public.vrm_reglages set valeur = '1' where cle = 'abonnement_obligatoire';
  ```
  Retour en arrière : la même ligne avec `'0'`.
- [ ] **Vérifier** : un compte sans abonnement voit l'aperçu flouté et les offres ; ton compte voit tout comme avant.

## 8. Les vérifications de production (20 min, juste après)

- [ ] `https://vrm.center/api/sante` répond `ok` (ouvre-le dans le navigateur).
- [ ] `https://vrm.center/extension-version.json` montre la version que tu as installée.
- [ ] `https://vrm.center/aide` et `https://vrm.center/aide/questions` s'ouvrent (les 20 questions).
- [ ] `https://vrm.center/tarifs` montre **Gratuit / Extension 10 € / Tout VRM 20 €**, pas d'ancienne offre.
- [ ] Sur ton iPhone **et** ton ordinateur : connexion, Aujourd'hui, Ventes, Messages s'ouvrent sans écran blanc.
- [ ] Paramètres → Aide → **Tout va bien ?** : aucune ligne rouge inexpliquée.
- [ ] Ton Administration : le bloc **Vinted** (si la vigie est en ligne) ne signale aucun changement de Vinted.
- [ ] Le **mode secours** : rien ne s'affiche en bas de l'écran (sinon, lis la phrase : elle dit quoi faire).
- [ ] Stripe → Webhooks : les derniers envois sont en **200**.
- [ ] Vercel → le dernier déploiement de production est « Ready », sans erreur dans **Logs** sur l'heure écoulée.

## 9. Le lendemain

- [ ] La **journée de test** avec un inconnu : `docs/lancement/journee-test.md`.
- [ ] Une session relit les signalements reçus (Administration) et les erreurs Vercel de la veille.
- [ ] Plus tard : Google Search Console (référencement), la partie 2 des sauvegardes (essai de restauration).
