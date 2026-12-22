# 21 déc. 2026 — Revue sécurité et conformité (conseils sécurité/légal, branche `claude/securite-21dec`)

Les dix contrôles « sécurité et légal » de la liste de conseils (14 tests du hacker #69/#34/#52/#49.6, RGPD #49/#57),
passés sur le code et en local seulement : aucune écriture en production, aucune requête d'attaque. Suite des revues
du 10, 16 et 17 déc. (`2026-12-10-securite-milliers.md`, `2026-12-16-securite-connexion.md`, `2026-12-17-securite*.md`).
Le dépôt est PUBLIC : ce document reste en termes généraux.

| # | contrôle | verdict |
|---|---|---|
| 1 | clé secrète dans le navigateur / le dépôt | OK — bundle de vrm.center relu (677 fichiers JS publics) : seule la clé `anon` (rôle vérifié) ; les autres occurrences sont des textes d'aide (« colle le whsec_… »). `audit-secrets` vert ; historique depuis le 16 déc. : seulement des faux de banc et de la documentation, aucun JWT `service_role` |
| 2 | IDOR | OK — les 12 fonctions passent par `utilisateurDe` / `vendeurExige` / jeton signé / clé serveur ; un `uid` reçu est toujours re-filtré par `owner = session` (ex. `vinted-proxy`, `push`) |
| 3 | valeurs du client (prix, plan, quotas) | OK — plan lu du prix Stripe réel ; quotas du Gratuit décomptés en base (`vrm_quota_prendre`, service seul) ; `essais_sans_carte`, `quotas_gratuits` fermés à `authenticated` (063). Limite de conception : l'extension applique la réponse `permis` dans le navigateur de l'utilisateur (gestes sur SES comptes) |
| 4 | Stripe | OK — HMAC sur le corps brut, ±5 min, temps constant ; événements rangés par horodatage, effets idempotents (une ligne par facture), 503 ⇒ Stripe rejoue ; abonnement relu chez Stripe ; aucun code promo saisissable (remises posées par le serveur, nouveaux clients seulement) |
| 5 | XSS | OK — app : `dangerouslySetInnerHTML` = SVG de l'app ou copie nettoyée ; reçus/récap : `esc`/`xmlEsc`. Extension : chaque gabarit qui porte un titre, pseudo, message, raison passe par `esc` ; photos par liste blanche d'hôtes `https:` |
| 6 | fichiers | OK — proxy photo : hôtes en liste blanche, types jpeg/png/webp/avif/gif (pas de SVG), 6 Mo, `nosniff` ; photo eBay : octets magiques + taille ; logo de groupe : `data:image/jpeg` ≤ 40 000 signes |
| 7 | force brute | OK — codes de groupe 8 signes sur 32 (40 bits) et abonnement exigé ; code Discord 6 chiffres, 5 essais ; reauth et TOTP chez Supabase ; invitations d'équipe par e-mail confirmé ; jetons ≥ 18 octets aléatoires ; envois de preuve d'adresse plafonnés |
| 8 | Supabase | OK dans le code — RLS activée par toutes les migrations (certaines par boucle `execute format`), seaux `detourage` et sauvegardes privés (la sauvegarde refuse un seau public). À vérifier par Julien dans le tableau de bord (ci-dessous) |
| 9 | en-têtes | OK — CSP, `frame-ancestors 'none'`, HSTS 2 ans, `nosniff`, Referrer-Policy, Permissions-Policy, COOP (`audit-csp` vert) |
| 10 | RGPD / conso | **corrigé** : Photoroom encore nommé comme destinataire (détourage serveur retiré le 18 déc.) ; l'IA n'était pas déclarée « dans le navigateur ». Le reste est en place : tiers nommés, suppression de compte, export, cookies, mentions, CGV, aucun faux avis (`Accueil.jsx`, `avis-clients.js` : sceau + accord) |

## Correctif

`public/legal/confidentialite.html` et `public/legal/extension.html` : ligne Photoroom retirée ; la ligne IA dit
« le modèle intégré à ton navigateur (Chrome), sur ton appareil, rien envoyé à VRM ni à un fournisseur d'IA ; sans
lui, des règles ». Garde : `scripts/audit-rgpd-ia-tiers.cjs` (rouge sur origin/main 3 ko, vert ensuite ; `--prouve`
4/4 mutations rouges).

## Gestes de Julien

1. Supabase → Advisors → Security Advisor : aucune alerte « RLS disabled » ni « policy » ; Storage : les seaux
   `detourage` et des sauvegardes marqués **Private**.
2. Mentions légales (`public/legal/editeur.js`) : `telephone` et `mediateur` sont vides — le numéro est exigé par
   la LCEN pour une activité commerciale, et un médiateur de la consommation par l'art. L612-1 dès qu'un client est
   un particulier (adhésion payante à un médiateur agréé, à choisir).
3. Résiliation : l'app y mène en 5 touches (Réglages → Mon compte → Abonnement → Résilier → confirmer). Pour
   « 3 clics », ajouter un lien direct « Résilier mon abonnement » (`/?tab=settings&vue=abonnement`) dans le pied des
   pages légales et à l'article résiliation des CGV : texte légal, à son accord.
4. Essai sans carte : rien n'est prélevé à la fin, aucun rappel n'est exigé par la loi ; un e-mail « ton essai
   finit demain » serait un geste commercial (sa décision).
5. Les gestes déjà écrits restent : `2026-12-10-securite-milliers.md` §4 (clés dédiées, rotation, pare-feu Vercel),
   `2026-12-17-securite.md` §5.
