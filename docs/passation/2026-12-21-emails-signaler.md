# 21 déc. 2026 — E-mails d'abonnement, « Signaler un problème » avec capture, pseudos entiers dans Messages

Branche `claude/emails-signaler-21dec` (partie de `claude/offres-finales-21dec`, PR #2388 : Gratuit / Extension 10 € /
Tout VRM 20 €, 100 / 200 € à l'année). PR vers `main` « pour le prochain train app », pas fusionnée.

## 1. Les e-mails d'abonnement

Le système existe déjà (`api/_lib/cycle-mails.js`). Il a un registre `cycle_mails`, qui réserve la clé de chaque
envoi par comparer-et-échanger avant que l'e-mail parte. Il utilise le gabarit du kit v4 (`mail-gabarit.js`) et les
textes en 5 langues (`mail-textes-cycle.js`). Les e-mails suivants étaient déjà branchés et vérifiés :
- bienvenue d'essai ;
- J-1 avant la fin de l'essai de 3 jours ;
- fin de l'essai ;
- reçu / facture Pro ;
- paiement refusé, avec le lien du portail pour corriger ;
- résiliation, avec l'accès jusqu'à la fin de la période.

Ajouté :
- **`offre-changee`** : un changement d'offre.
  - Il part sur `customer.subscription.updated` quand `previous_attributes.items|plan` montre un AUTRE prix, et que
    l'abonnement est actif, en essai ou impayé.
  - Clé : `offre-changee:<sub>:<evt_…>`. Sans id d'événement : `offre-changee:<sub>:<ancien>><nouveau>`.
  - Un rejeu du même événement n'envoie rien. Un changement de quantité ou de métadonnées non plus.
  - Le texte dit l'ancienne et la nouvelle offre, et le prix au mois ou à l'an.
- **`bienvenue-payee`** : le premier paiement d'un abonnement (`invoice.paid`, `billing_reason = subscription_create`).
  - Il remplace le reçu de cette facture et utilise la MÊME clé `paye:<in_…>`, pour que les deux ne partent jamais
    ensemble.
  - Il propose le bouton « Facture ».
- Les noms d'offre suivent le 21 déc. :
  - `pro` → « Tout VRM » ;
  - `extension` → « VRM Extension » ;
  - `solo` → « VRM Solo » (ancienne offre).
  - `audit-rappel-prelevement` R4 attend maintenant « Tout VRM ».

**SMTP pas configuré ⇒ rien ne part.** `cfg.pret` est faux tant que les variables suivantes ne sont pas posées sur
Vercel : `RELANCES_SMTP_HOTE/PORT/UTILISATEUR/MOT_DE_PASSE` et `RELANCES_EXPEDITEUR`. Dans ce cas, le registre note
« non configuré » et aucun envoi n'est tenté. **Geste de Julien : poser ces variables** (Brevo, SPF/DKIM).

Preuves :
- `scripts/audit-emails-abonnement.cjs` :
  - nouveau code : 25 verts ;
  - arbre d'avant (`AUDIT_RACINE`) : 10 rouges ;
  - mutations attrapées : clé aléatoire (3 rouges), `idN === idA` retiré (1 rouge), `cfg.pret` ignoré (1 rouge).
- `scripts/bancs/emails-abonnement.cjs` : 8 modèles × 5 langues, à 390 et 1280 px. Il vérifie : rien ne déborde, le
  bouton est entier et fait au moins 40 px, le titre fait au moins 20 px, aucun `{…}` n'est resté.

## 2. « Signaler un problème » : la capture, l'offre, l'extension, une copie chez soi, l'e-mail

La fonction existait déjà (`api/_lib/signalement.js`, `SignalerProbleme.jsx`). Le signalement était rangé chez le
propriétaire de l'installation, avec un plan SCHÉMATIQUE de l'écran et 5 envois par heure.

Ajouté :
- **Une vraie capture de l'écran**, dans le navigateur (`src/signalementCapture.js`).
  - Elle utilise html-to-image 1.11.11 (licence MIT, ajouté à `package.json`) : aucun service, aucune clé (§2.9).
  - Ne sont pas copiés dans l'image :
    - la feuille « Signaler » elle-même ;
    - tout ce qui est marqué sensible (`.vrm-sensible`, `[data-stream-type]`, mots de passe,
      `[data-capture-masque]`) ;
    - les iframes ;
    - **tout ce qui est hors de la fenêtre ou non rendu**. Sans ce filtre, le clone du corps entier faisait planter
      l'onglet sur Réglages (mesuré par le banc).
  - Format : JPEG d'au plus 600 Ko (`CAPTURE_MAX`). Au-delà, l'image n'est pas prise, et la feuille le dit.
  - ⚠️ **La case « Joindre la capture de l'écran » est DÉCOCHÉE par défaut** (règle du 8 nov., voir plus bas). Décochée,
    c'est le plan schématique (des blocs, ni texte ni image) qui part, comme avant, et **aucune capture n'est prise**.
  - Cochée : la capture est prise à ce moment-là, **montrée avant l'envoi**, et ne part qu'ainsi.
  - Le « texte exact envoyé » indique la capture par sa taille (« [image jointe : N Ko] »).
- **L'offre et l'état de l'extension** (`absente` / `muette` / `retard` / `ok`) sont dans l'aperçu et dans ce qui part.
- **Une copie dans SES données** : `app_data` de son compte, id `mon_<id>`, écrite « si absente ».
  - Rien n'est perdu si l'e-mail ne part pas.
  - L'export RGPD la rend, et « Supprimer mon compte » l'efface.
- **L'e-mail à l'éditeur** (`api/_lib/signalement-mail.js`).
  - Il passe par le chemin SMTP existant et le gabarit du kit.
  - Il est envoyé UNE fois par id rangé, et toujours APRÈS la réservation.
  - Destinataire : `SIGNALEMENTS_EMAIL` (facultatif), sinon l'adresse du propriétaire de l'installation. Jamais une
    adresse venue du corps.
  - La capture est en pièce jointe.
  - SMTP pas configuré ⇒ `non-configure` : rien ne part, mais le signalement est rangé (`ok:true`).
- **10 par jour et par compte** (429 `trop-jour`), en plus des 5 par heure. La lecture du compte du jour est ajoutée à
  la liste blanche d'`audit-cloisonnement`.

⚠️ **Règle du 8 nov. respectée (choix sûr appliqué, Julien n'ayant pas tranché).** Le 8 nov., il a choisi une capture
schématique, « jamais de données personnelles ». La capture réelle retire les pseudos et les comptes, mais les titres
d'annonces et les montants affichés restent visibles. Donc :
- par défaut, la case est décochée et le plan schématique part, comme avant ;
- la capture réelle n'est prise que si la personne coche la case, et elle la voit avant l'envoi.
S'il veut la cocher par défaut, c'est une ligne (`useState(false)` → `true` dans `SignalerProbleme.jsx`), mais
l'audit le refusera tant que la règle du 8 nov. n'est pas changée.

Limite connue : une liste défilée À L'INTÉRIEUR d'un conteneur est dessinée depuis son haut, car html-to-image ne
recopie pas ce défilement. Le défilement de la fenêtre, lui, est suivi.

Lien depuis le panneau de l'extension : **pas fait**. Il faudrait monter une version de l'extension et refaire le zip.
Ce n'est pas « simple » au sens de la demande.

Preuves :
- `scripts/audit-signaler-probleme.cjs` (S1–S7) :
  - nouveau code : 33 verts ;
  - arbre d'avant (`origin/claude/offres-finales-21dec`) : 14 rouges ; version précédente de ce lot (case cochée par
    défaut, capture prise à l'ouverture) : 2 rouges ;
  - `--prouve` : 11/11 mutations attrapées, dont « case cochée par défaut », « capture prise sans la case »,
    « capture envoyée décochée ».
- `scripts/bancs/signaler-capture.cjs` (K0–K5) passe par Paramètres → Aide → « Obtenir de l'aide » → « Signaler un
  problème », sur une base vide (le mode exemple refuse toute écriture dans la page). Il vérifie :
  - par défaut : case décochée, aucune capture prise, plan schématique montré, et le corps part avec le plan, sans image ;
  - cochée : la capture est prise et montrée, puis le corps posté porte la capture montrée, sans jeton ni cookie ;
  - la case fait 44 px ;
  - aucune violation de CSP ni erreur JS.
  - Résultat (case décochée par défaut, 22 déc.) : **8/8 verts aux 4 combinaisons** (390 et 1512, clair et sombre),
    lancés un par un par le répartiteur à 3 places de la machine partagée.
  - Plusieurs essais ont été nécessaires : le conteneur était saturé par les builds d'autres sessions, et l'OOM du
    groupe de mémoire tuait Chromium (`dmesg` : « Memory cgroup out of memory »). Une fois, la capture est restée
    « pas prise » au-delà de 8 s : la feuille le dit, et le signalement part sans image.
- Audits gardés verts : `audit-signalement` (CHAMPS + offre, extEtat, capture), `audit-aide-client` (lit les lignes du
  propriétaire), `audit-cloisonnement`, `audit-export-rgpd`, `audit-supprimer-compte`, `audit-traduction`,
  `audit-quoi-de-neuf`, `audit-article-pas-paire`.
- Problème qui existait avant ce lot : `scripts/bancs/signaler-etat.cjs` ne se construit pas. esbuild bute sur
  `.sql?raw` et sur `crypto`, parce que le composant importe App.jsx.

## 3. Messages : le pseudo n'est plus coupé

Dans `src/messages/rangee-kops.css` :
- `.vrm-kr-nom` passe à la ligne au lieu de se couper (`overflow-wrap: anywhere`, plus d'ellipse) ;
- la première ligne a une hauteur minimale au lieu d'une hauteur fixe ;
- c'est le nom du compte qui cède (`flex: 0 99 auto`) ;
- au téléphone, l'heure passe sur la ligne de l'aperçu.

Le banc `bugs-iphone-10dec` B1 était rouge sur `main` parce que ses sélecteurs ne trouvaient plus les fils. Ses
sélecteurs visent maintenant `.vg-ms-liste .vg-fil .vrm-kr-nom`, avec la même règle : pas d'ellipse, pas de
`scrollWidth > clientWidth`, rien qui dépasse la colonne.
- Avant (dist d'avant) : « 14 fils, 11 coupés ».
- Après : « 14 fils, 0 coupés ».
- Capture regardée à 390 px sombre.

## Gestes de Julien
1. Poser sur Vercel `RELANCES_SMTP_HOTE`, `RELANCES_SMTP_PORT`, `RELANCES_SMTP_UTILISATEUR`,
   `RELANCES_SMTP_MOT_DE_PASSE`, `RELANCES_EXPEDITEUR`, et facultativement `SIGNALEMENTS_EMAIL`. Tant qu'elles
   manquent, aucun e-mail d'abonnement ni de signalement ne part.
2. Si un jour il le veut : cocher la capture réelle par défaut (aujourd'hui décochée, règle du 8 nov.).
