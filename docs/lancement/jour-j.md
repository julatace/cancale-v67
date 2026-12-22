# Le jour du lancement : la liste à cocher (pour Julien)

> Écrit le 22 déc. 2026. **Remplace** `docs/lancement/checklist.md` (gardé pour l'historique) : même ordre, plus Search
> Console, l'IA en ligne, la délivrabilité des e-mails et une note simple pour **chaque** migration.
> Lancement : **Vinted seul** (ta décision du 22 déc.) ; Leboncoin, Vestiaire et eBay en « Bientôt » pour les clients.
> Offres : **Gratuit** · **Extension 10 €/mois (100 €/an)** · **Tout VRM 20 €/mois (200 €/an)** · **Illimité 25 €/mois
> (250 €/an)** quand l'IA en ligne est prête.
> ⛔ Ne colle **jamais** une clé (Stripe, Supabase, Google, e-mail) dans une conversation ou un fichier du dépôt (public).
> Une clé va **seulement** dans Vercel (ou GitHub → Secrets).

**Durée** : une demi-journée, hors attentes (Stripe, Chrome Web Store, DNS) — à lancer **la veille ou avant**.

---

## A. La veille (ce qui demande une attente)

- [ ] **Chrome Web Store** — compte développeur (frais d'inscription unique ; 5 $ d'après `docs/web-store/LISEZMOI.md`,
  le montant n'a **pas pu être revérifié** le 22 déc.), puis envoyer `https://vrm.center/VRM-extension-webstore.zip` en
  **« Non répertoriée »** (pas à pas : `docs/web-store/LISEZMOI.md`).
  Vérifié le 22 déc. 2026 sur la doc de Google ([inscription](https://developer.chrome.com/docs/webstore/register),
  [distribution](https://developer.chrome.com/docs/webstore/cws-dashboard-distribution),
  [revue](https://developer.chrome.com/docs/webstore/review-process)) : « non répertoriée » = pas de page publique, mais
  toute personne qui a le lien peut l'installer ; la revue est **la même** que pour une extension publique ; la plupart sont
  revues en quelques jours, parfois quelques semaines (plus long avec des permissions larges) ; au-delà de deux semaines,
  contacter le support. → **À lancer en premier.** Une fois en ligne, donne l'adresse de la fiche à une session.
- [ ] **Stripe → Activer le compte** (mode réel) : entreprise, IBAN, pièce d'identité. Validation : un ou deux jours.
- [ ] **DNS pour les e-mails** (§F) et **Search Console** (§H) : les enregistrements DNS peuvent mettre jusqu'à 48 h.
- [ ] **Sauvegardes** : la partie 1 de `docs/lancement/sauvegardes.md` (15 min). **Obligatoire avant toute migration.**
- [ ] **Ce qui doit être en ligne** : demande à une session « dis-moi si les offres finales, les e-mails, le premier
  lancement et Vinted seul sont sur main ». Sans les offres finales (#2388), l'app parle encore de l'offre à 15 €.

## B. Les mentions légales (30 min) — sinon personne ne peut payer

- [ ] Remplir `public/legal/editeur.js` (les 10 champs) **et** `src/contact.js`. Tu peux les dicter à une session : ce ne
  sont pas des secrets (la loi les rend publics). Tant qu'un champ manque, VRM **refuse** d'ouvrir le paiement.
- [ ] Faire relire les **CGV** et le **formulaire de rétractation** (`public/legal/cgv.html`, `retractation.html`) par un
  comptable ou un juriste. Si Illimité / l'IA en ligne sont lancés : aussi `confidentialite.html` (Google, API Gemini).
- [ ] **Vérifier** : https://vrm.center/legal/mentions-legales.html montre ton nom et ton SIRET, aucun champ vide.

## C. Supabase (45 min)

- [ ] Authentication → **URL Configuration** : Site URL `https://vrm.center`, Redirect URLs `https://vrm.center/**`.
- [ ] Authentication → **SMTP** personnalisé (Brevo, §F) : sans lui, Supabase bride fortement les e-mails de compte.
- [ ] Authentication → **Providers → Email** : confirmation d'e-mail **obligatoire** (l'essai l'exige aussi).
- [ ] Authentication → **Emails** : recoller les **12 modèles** du kit VRM **et leurs sujets** (`docs/emails/supabase/LISEZMOI.md`).
- [ ] **Advisors → Security Advisor** : noter ce qu'il signale, l'envoyer à une session (ne rien changer seul).
- [ ] Storage : les espaces de fichiers sont **privés** (le seau `sauvegardes` en particulier).
- [ ] **Vérifier** : créer un compte avec une adresse jamais utilisée → l'e-mail arrive en français, au nom de VRM, pas en
  indésirables, et le lien ramène sur vrm.center.

## D. Les migrations — ton « oui » pour chacune

> Une migration change la **structure** de la base. Aucune session ne l'applique sans ton accord pour **celle-là**.
> Avant : `sauvegardes.md` partie 1. Comment : Supabase → **SQL Editor** → **New query** → coller **tout** le fichier →
> **Run**. Chaque fichier dit en tête comment l'annuler.
> **État lu le 22 déc. 2026 en lecture seule** (liste des tables de la vraie base, aucune écriture) : les tables créées par
> 016, 062, 063, 064, 065 et 067 **n'existent pas** ⇒ ces migrations ne sont **pas** appliquées. 052 et 066 ne créent pas de
> table : d'après les passations, pas appliquées non plus.

| ordre | migration | en une phrase | sans elle | risque | quand |
|---|---|---|---|---|---|
| 1 | **062** `062-usage-pilotage.sql` | Range des **compteurs anonymes** d'usage (heures, écrans, boutons) pour ton Administration. Ni e-mail, ni contenu ; effacés après 13 mois. | L'Administration dit « — mesure pas encore allumée » ; rien d'autre ne change. | Très faible (ajoute une table). | Quand tu veux. |
| 2 | **066** `066-droits-restants.sql` | Retire **4 droits en trop** dans la base (sécurité ; la RLS les bloquait déjà). Ne touche aucune donnée. | Rien de visible ; une ceinture de sécurité en moins. | Très faible ; rejouable. | Après la 062 (elle la retouche aussi). |
| 3 | **063** `063-offres-gratuit-extension.sql` | Fait exister côté serveur l'offre **Extension**, les **quotas du Gratuit**, l'**essai de 3 jours sans carte**, l'**offre de lancement**, et la règle d'accès qui en tient compte. | Abonné Extension enregistré sans offre ; gestes du Gratuit refusés ; pas d'essai sans carte. | Moyen : **remplace la règle d'accès** (rien d'effacé, annulation écrite). | Le jour où tu ouvres les paiements. |
| 4 | **064** `064-comptes-offre.sql` *(arrive avec les offres finales)* | Compte les **comptes Vinted par offre** : Gratuit 1, Extension 5, Tout VRM sans limite. | Avec l'abonnement obligatoire, le Gratuit et l'Extension ne peuvent plus agir. | Faible (une table, une fonction). | Juste après la 063. |
| 5 | **065** `065-places-liberer.sql` *(arrive avec le premier lancement)* | Permet de **libérer la place** d'un compte Vinted (gelée 7 jours pour un autre compte, contre les abus). | Un vendeur à 10 € qui change de compte reste bloqué. | Faible. | Après la 064. |
| 6 | **067** `067-ia-en-ligne.sql` *(arrive avec l'IA en ligne)* | Les **compteurs de l'IA en ligne** et l'offre **Illimité** (plafonds, budget par compte et global). | L'IA en ligne ne part jamais ; un abonné Illimité ne peut pas être enregistré ⇒ **ne crée pas les prix Illimité avant**. | Faible (additive). | Avant les prix Illimité. |
| — | **016** `016-equipe.sql` | Le **mode équipe** (un aide voit les colis à expédier, jamais l'argent). Pas à pas : `docs/passation/2026-11-11-equipe-pret.md` §4. | Pas de mode équipe. | Moyen : ouvre une écriture du membre côté serveur (bornée). | Facultative, pas pour le lancement. |
| — | **052** `052-cle-num-lettres.sql` | « B007 » = « B7 » dans les garde-fous des numéros (la base rend déjà la même chose). | Rien de visible. | Très faible. | Facultative. |

Et toute migration écrite plus tard par une session (sécurité, RGPD, cloud, parrainage) arrive avec **sa** note : pas de
note simple ⇒ pas de « oui ».

- [ ] **Vérifier** après chaque migration : Paramètres → « Ouvrir les paiements » ne la signale plus ; l'app s'ouvre sans écran blanc.

## E. Stripe (1 h 30)

- [ ] Tout `docs/lancement/stripe-pas-a-pas.md` : les **6 prix** (4 si Illimité n'est pas prêt), les 2 coupons, le portail,
  le webhook (12 événements), `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` dans Vercel.
- [ ] Tous les essais de `docs/lancement/liste-test-stripe.md` en **mode Test**.
- [ ] **Mode réel** (catalogue, webhook et clés refaits) + **paiement test de 1 € remboursé** (`stripe-pas-a-pas.md` §7).

## F. Les e-mails : délivrabilité (SPF / DKIM / DMARC)

Vérifié le 22 déc. 2026 sur l'aide de Brevo ([authentifier son domaine](https://help.brevo.com/hc/en-us/articles/12163873383186-Authenticate-your-domain-with-Brevo-Brevo-code-DKIM-DMARC),
[dépannage](https://help.brevo.com/hc/en-us/articles/16045394674066-Troubleshooting-issues-with-domain-authentication-Brevo-code-DKIM-DMARC)) :
avec l'IP partagée de Brevo, il faut **le code Brevo, la DKIM et la DMARC** ; le SPF n'est demandé qu'avec une IP dédiée.

- [ ] Brevo → **Expéditeurs, domaines** → ajouter `vrm.center` → « Authentifier ». Laisse Brevo poser les enregistrements
  chez ton hébergeur DNS, ou copie-les à la main : **code Brevo** (TXT sur `vrm.center`), **DKIM** (`brevo1._domainkey`,
  `brevo2._domainkey`), **DMARC** (`_dmarc`). **Une seule** DMARC par domaine : s'il y en a déjà une, ajoute le
  `rua=mailto:rua@dmarc.brevo.com` à l'existante. Chez Cloudflare : désactiver l'« aplatissement CNAME » pour la DKIM.
- [ ] Attendre la coche verte chez Brevo (jusqu'à 24–48 h).
- [ ] Vercel : `RELANCES_SMTP_HOTE`, `RELANCES_SMTP_PORT`, `RELANCES_SMTP_UTILISATEUR`, `RELANCES_SMTP_MOT_DE_PASSE`,
  `RELANCES_EXPEDITEUR` (Production) → **Redeploy**. Une seule absente ⇒ rien ne part, et Paramètres le dit.
- [ ] Le même SMTP dans Supabase (§C).
- [ ] **Vérifier** : t'envoyer un e-mail de VRM (création de compte) vers une adresse Gmail → « Afficher l'original » :
  `DKIM: PASS` et `DMARC: PASS`. (Brevo gratuit : 300 e-mails par jour d'après la passation — **pas revérifié** le 22 déc.)
- [ ] `EMAIL_INBOUND_SECRET` dans Vercel et recoller `scripts/gmail-forwarder.gs` (avec la même clé) dans la boîte Gmail.

## G. Vercel (20 min)

- [ ] **Passer en Pro** (ta décision du 22 déc.). Le prix et les quotas n'ont **pas pu être vérifiés** d'ici le 22 déc. :
  regarde la page de facturation de Vercel au moment de payer.
- [ ] Settings → Environment Variables (Production) : la liste de `docs/ouvrir-aux-clients.md` §5 (`SUPABASE_SERVICE_KEY`,
  `VRM_OWNER_UID`, `CRON_SECRET`, `VAPID_PRIVATE_KEY`, Stripe, e-mails…). Une variable n'est lue **qu'après un
  Redeploy** (vérifié dans la doc Vercel le 22 déc. 2026).
- [ ] **`IA_EN_LIGNE_CLE`** — seulement si Illimité / l'IA en ligne sont lancés (branche `claude/pack-ia-22dec` sur
  `main`, migration 067 appliquée). La clé vient de **Google Cloud, un projet AVEC facturation** (le niveau gratuit
  d'AI Studio sert à entraîner Google : interdit ici), API « Generative Language » activée, clé **restreinte** à cette API,
  et une **alerte de budget** (ex. 50 €) dans la facturation Google. Pas à pas : `docs/passation/2026-12-22-ia-en-ligne.md`
  (sur la branche). Sans la clé : l'IA en ligne dit « pas branchée », rien ne part, l'IA de Chrome continue (gratuite).
- [ ] **Vérifier** : Deployments → le dernier de production est « Ready » ; Logs sans erreur sur la dernière heure.

## H. Google Search Console (20 min, puis attente DNS)

Vérifié le 22 déc. 2026 sur l'aide Google ([valider la propriété](https://support.google.com/webmasters/answer/9008080),
[ajouter une propriété](https://support.google.com/webmasters/answer/34592)).

- [ ] search.google.com/search-console → **Ajouter une propriété** → **Domaine** → `vrm.center`.
- [ ] Copier l'enregistrement **TXT** donné par Google → l'ajouter chez ton hébergeur DNS à la racine (hôte vide ou `@`).
  Ne jamais le retirer ensuite (la validation expirerait).
- [ ] Attendre (jusqu'à 48 h) → **Valider**.
- [ ] **Sitemaps** → envoyer `https://vrm.center/sitemap.xml` (le fichier existe dans `public/`). La démarche exacte du
  rapport Sitemaps n'a **pas** été revérifiée le 22 déc.

## I. Ouvrir (5 min) — le dernier geste

- [ ] Prévenir les quelques comptes existants qui ne sont pas toi.
- [ ] Supabase → SQL Editor (le vrai projet) — **ton** geste, aucune session ne le fait :
  ```sql
  update public.vrm_reglages set valeur = '1' where cle = 'abonnement_obligatoire';
  ```
  Retour en arrière : la même ligne avec `'0'`.
- [ ] **Vérifier** : un compte sans abonnement voit l'aperçu flouté et les offres ; ton compte voit tout comme avant.

## J. Les vérifications juste après (20 min)

- [ ] `https://vrm.center/api/sante` répond `ok`.
- [ ] `https://vrm.center/extension-version.json` = la version que tu as installée.
- [ ] `https://vrm.center/tarifs` : Gratuit / Extension 10 € / Tout VRM 20 € (/ Illimité 25 € si ouvert), Vinted seul.
- [ ] iPhone **et** ordinateur : connexion, Aujourd'hui, Ventes, Messages sans écran blanc.
- [ ] Paramètres → Aide → **Tout va bien ?** : aucune ligne rouge inexpliquée ; rien en bas de l'écran (mode secours).
- [ ] Stripe → Webhooks : derniers envois en **200**.
- [ ] La **liste de test de l'extension** (`test-extension-10-minutes.md`) sur ton vrai compte.

## K. Le lendemain

- [ ] La journée de test avec un inconnu : `docs/lancement/journee-test.md`.
- [ ] Une session relit les signalements (Administration) et les erreurs Vercel de la veille.
- [ ] Dans le mois : la partie 2 de `sauvegardes.md` (essai de restauration sur un projet à part).
