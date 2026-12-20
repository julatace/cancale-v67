# Passation générale — 20 déc. 2026 (soir, ~19:20 UTC)

À lire en premier par la session suivante, avec `2026-12-19-passation-generale.md`
(sur `origin/claude/bold-babbage-beehzf`). Tout est poussé ; rien n'est seulement en local.

## 1. En ligne aujourd'hui (mergé sur main)
#2303 « Renvoyer le code » (mot de passe) · #2316 bancs aux prix 20/25 € · #2315 rouges partagés de main ·
#2024 studio ΔE · #2308 argent du mois · #2309 Stock « À ranger » 4 sites · #2306 VRM Apprentie 1.0.0 ·
#2305/#2134 écran nouveau vendeur + code e-mail · #2147 · #2314 offres 20/25 € (écran jugé LAID par Julien, refait, §3).
Extension servie : **5.706.0** (le filigrane complet n'y est PAS : il arrive en 5.724).

## 2. Ordre des trains d'extension (versions strictement croissantes, ne pas inverser)
| ordre | PR / branche | version | état |
|---|---|---|---|
| 1 | #2304 `claude/train3-19dec` | 5.720.0 | CI en cours, merge au vert bloquant |
| 2 | #2313 `claude/train4-19dec` | 5.724.0 | contient #2127 filigrane réel, Apprentie ph. 2, animation « compte ajouté », refonte Achats #2285. Rouges propres à corriger : `ecrans (comptes-securite)`, `choix-compte` (filtre comptes Ventes 390), `audit-francais-differe` (86,2/86 Ko), `audit-politique-hotes`, `audit-point-verifie`, `audit-statuts`, `audit-logique-ecrans`, `rangees-articles` |
| 3 | #2138 `claude/vestiaire-suivi-16dec` | 5.725.0 | attend #2313 ; prendre la règle audit-apprentie de #2304 (une seule) |
| 4 | #2139 robot | 5.726.0 | après |
| 5 | #2131 relais | 5.727+ | attend #2313 |
| 6 | #2318 `claude/repub-description-20dec` | 5.729.0 | description reprise (Republier à la main + formulaire) — prête |
| 7 | `claude/repub-photos-20dec` | 5.730.0 | éditeur photo par photo + panneau Republier complet dans l'app (4 sites) — en cours |
| 8 | `claude/repub-reconnu-20dec` | 5.731.0 | filigrane lu sans naviguer, N° repris, « ancienne encore en ligne → Supprimer » (extension connectée sinon « supprime-la toi-même ») — 4 sites — en cours |
| 9 | `claude/lecture-seule-20dec` | 5.732.0 | relecture du dressing sans naviguer (onglet ouvert), « Lu il y a … » — en cours |
| 10 | `claude/orion-connexion-20dec` | 5.733.0 | connexion extension sur Orion par le code e-mail — en cours |
Après chaque merge d'extension : envoyer à Julien les zips pris d'origin/main (VRM-extension.zip, -webstore.zip, VRM-Orion-dossier.zip), vérifiés UN dossier + bonne version, et son geste.

## 3. Autres chantiers en cours (branches)
- `claude/achats-retrait-20dec` (depuis train 4) : UNE carte par colis (même n° de suivi XW706730894TS), lieu/code le plus FRAIS (réacheminement consigne St Méloir → agence Chronopost Rennes/Betton), consigne ≠ « comptoir », QR exact du dernier e-mail, transporteur + nom + type du point lus du détail de transaction Vinted (capture de Julien), plus de « Transporteur inconnu », rangées identiques, lots refaits (« Lot · 0 € récupérés · 0/0 » interdit), « Point relais inconnu » alors que le transporteur nomme le point. Coordonné avec #2131.
- `claude/abonnement-beau-20dec` : écran d'abonnement direction A « Empilées » (Julien : « c'est pas mal, applique-toi »).
- `claude/essai-demo-20dec` : essai gratuit **3 jours** (décision du 20 déc.) + compte de DÉMO dans le navigateur (aucune donnée en base).
- `claude/acces-payeur-20dec` : prouver payeur = accès, non-payeur = extrait + flou + aucune action, portes SERVEUR comprises ; RGPD export à signaler.
- `claude/entreprise-une-fois-20dec` : VRM ne redemande plus l'entreprise en boucle (lié à #2310 feuille Pro).
- `claude/codes-anti-robot-20dec` : essais de code limités côté serveur + pas-à-pas Supabase pour Julien.
- `claude/ventes-3s-20dec` #2317 : gains de rendu ; ≤3 s pas atteint (JS 1,2 Mo ⇒ découper App.jsx). Attend #2313.
- `claude/mentions-legales-20dec` (commit 69e7c5b) : éditeur rempli depuis le registre (voir §4). PR pas encore ouverte.
- Audit « petits défauts » en lecture seule : rapport attendu dans le scratchpad `audit-details-20dec.md` (si perdu : relancer).
- #2310 feuille Pro, #2145 #2142 #2103 #2014 (tri), #2287, #2290/#2301 (direction de style : Julien doit choisir), #2298 (partage de groupe : migration à appliquer par Julien).
CI : les runs des branches non prioritaires ont été annulés avec l'accord de Julien (20 déc. ~19:01) pour passer #2304/#2313 ; les nouvelles branches poussent en `[skip ci]` jusqu'au « go » après #2313. Le disque du conteneur était plein (nettoyé à 13 Go libres) : un build à la fois.

## 4. Décisions de Julien du 20 déc.
- Design : « inspire-toi des grands sites pour absolument tout, mails compris ; arrête de faire des choses simples ».
- Republier : retoucher SOI-MÊME chaque photo (remplace le refus du réglage par annonce) ; panneau complet comme l'extension ; description toujours reprise, sinon on s'arrête AVANT de supprimer ; tout sur les 4 sites.
- « Supprimer » l'ancienne : n'agit que si l'extension est connectée, sinon « supprime-la toi-même ».
- Essai 3 jours + compte de démo.
- Mentions légales : **David Fournier, nom commercial Shop Cancale, EI (micro), 114 rue Marceau 93100 Montreuil, SIRET 94135104100020, RNE SIREN 941 351 041, TVA non applicable art. 293 B CGI, directeur David Fournier** (registre public, confirmé par Julien). Société propre prévue en janv./févr. : il faudra tout changer (Stripe = nouveau compte, médiateur, mentions).
- Offres : en discussion orale (gratuit limité / 15 / 20 / 25 €) — RIEN décidé ; ne rien changer sans sa décision écrite.

## 5. Gestes encore attendus de Julien
1. Téléphone pour les mentions légales ; médiateur de la consommation (CM2C ≈48 €/3 ans conseillé, à vérifier ; il hésite, « on voit ça plus tard ») — le paiement reste fermé sans eux (voulu).
2. Stripe : 4 prix (`vrm_mensuel` 20 €, `vrm_pro_mensuel` 25 €, `vrm_solo_annuel` 200 €, `vrm_pro_annuel` 250 €), `STRIPE_SECRET_KEY`, mode réel (`2026-12-19-offres-20-25.md`). Déclarer l'activité de services sur sa micro (guichet INPI).
3. Secrets GitHub `SUPABASE_DB_URL` + `SAUVEGARDE_PHRASE` : la sauvegarde nocturne échoue chaque nuit depuis le 17 déc.
4. Installer les extensions au fur et à mesure (5.720, 5.724…).
5. Souk : adresse du site (jamais donnée).

## 6. Leçons du jour
- Le bug Achats (3 cartes pour un colis) et Republier (pas de description, pas de N°) ont été vus par Julien sur un VRAI cas : chaque correction doit rejouer SON cas exact avant la mise en ligne.
- Ne jamais laisser Julien tester une fonction dont la version n'est pas encore servie (filigrane 5.724 vs 5.706 servie) sans le lui dire.
- Accès DB : le MCP Supabase ne voit que « mes-sejours », pas la base VRM ; mesurer par le code et les fixtures.

## 7. Le médiateur de la consommation, expliqué simplement (pour Julien)
**C'est quoi ?** Un organisme indépendant. Si un abonné particulier conteste quelque chose (un prélèvement, une résiliation)
et que vous ne trouvez pas d'accord, il peut le saisir gratuitement au lieu d'aller au tribunal. Le médiateur propose
une solution ; personne n'est obligé de l'accepter.
**Obligatoire ?** Oui, dès qu'on vend à des particuliers (Code de la consommation, art. L612-1), même en micro-entreprise,
sans minimum de chiffre d'affaires. Sans médiateur : amende jusqu'à 3 000 € pour un entrepreneur individuel.
Les abonnés professionnels seuls n'en ont pas besoin, mais VRM vend aussi à des particuliers.
**Combien ?** Une adhésion, puis un prix SEULEMENT si un client lance une médiation (rare). Chiffres trouvés sur des
blogs, à vérifier sur le site du médiateur avant de payer : CM2C ≈ 48 € pour 3 ans (médiation ≈ 30 € à distance) ;
CNPM 36 à 150 € pour 3 ans (≈ 60 € HT la médiation) ; Médicys : tarif non trouvé. Conseil : CM2C.
**Et quand la société sera créée (janv./févr.) ?** L'adhésion appartient à l'entreprise qui vend. Nouvelle société ⇒
nouvelle adhésion (et nouveau compte Stripe, nouvelles mentions légales). Ce sont ≈ 48 € « perdus », le prix d'être en règle
pendant ces deux mois. Autre choix possible : ne pas ouvrir le paiement avant la société — mais alors pas de clients payants avant.
**Pas à pas (geste de Julien, ~10 min) :**
1. Sur le site de CM2C, rubrique « adhésion professionnel ».
2. Identité : David Fournier, entrepreneur individuel, nom commercial Shop Cancale, SIRET 94135104100020,
   adresse 114 rue Marceau 93100 Montreuil, activité : abonnement logiciel en ligne (VRM, vrm.center).
3. Payer l'adhésion ; garder l'attestation (elle donne le nom exact et l'adresse du site du médiateur).
4. Dire à une session : « c'est fait, CM2C » ⇒ elle remplit `mediateur` dans `public/legal/editeur.js`
   (« CM2C — <adresse du site> ») ; les CGV le citent déjà via ce fichier.
5. Il restera le téléphone (`telephone`) ; puis Stripe (§5.2) ; alors le paiement s'ouvre tout seul.
