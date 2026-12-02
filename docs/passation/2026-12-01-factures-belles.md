# 1er déc. 2026 — Factures traduites selon l'acheteur, et plus belles (lot `factures-belles`)

Branche `claude/factures-belles` (depuis `origin/main` 112ff863), poussée à chaque commit. Rien dans
`vinted-sync-extension/`, aucune fonction `api/` de plus (toujours 12), aucune migration, aucune dépendance.

Julien (1er déc.) :
- « Quand j'envoie une facture, tu ne dois pas me demander si elle est en anglais : regarde la localisation de
  l'acheteur et traduis la facture selon la destination. »
- « Le design doit être beaucoup plus beau : je vois juste "Nike P-6000 beige", ce n'est pas beau. »
- « Il y a beaucoup trop de texte dans "facturation électronique", c'est moche. Tout doit être plus beau, plus naturel. »

## 1. Mesuré sur la vraie base (lecture seule, comptes seulement)

| quoi | mesure |
|---|---|
| adresses des e-mails de vente Pro (`email_sale_*`, `pro:true`) | 32 ; le DERNIER morceau est toujours le nom du pays dans sa langue : France 16, Italia 6, Nederland 5, España 3, Belgique / België 1, Portugal 1 ; le code ISO (« …, IT, Italia ») est présent 23 fois sur 32 |
| pays de l'acheteur dans la transaction Vinted (`buyer.country_code`) | présent sur 1 475 transactions sur 1 476 (FR, IT, NL, DE, ES, BE, IE, PT, AT, LU) |
| détail de l'article dans la transaction (`order.items[0]`) | `size_title` et `status` (« Très bon état » 1 238, « Bon état » 26, « Satisfaisant » 6, « Neuf sans étiquette » 3) ; pas de marque ni de couleur |

## 2. La langue (src/facturePro/langues.js, app ET serveur)

- `langueFacture({ pays, paysVinted, langueVendeur })` : pays de l'ADRESSE de livraison (`paysAdresse` : code ISO
  écrit par Vinted, sinon nom du pays), sinon pays de l'acheteur sur Vinted (transaction de CE n°), sinon la langue
  de VRM du vendeur, dite « Pays de l'acheteur pas connu : ta langue » (source `vendeur`) — jamais un pays deviné.
  FR → fr, ES → es, IT → it, DE/AT → de, tout autre pays → en.
- La preuve de l'acheteur (`rattachement.js`) porte `pays` et `paysVinted` ; la projection des transactions ajoute
  `pays`, `taille`, `etat`, `nArticles` (scalaires, jamais `select=data`).
- La case « Facture en anglais » est RETIRÉE. La feuille d'envoi montre une PUCE « Français + Italiano ▾ » (un vrai
  `<select>` sous la puce, 44 px), et dessous d'où vient le choix (« Livraison : Italie ») ; un toucher la change.
- Serveur (`api/_lib/facture-pro.js`, `emettre`) : la langue choisie sur la puce, sinon la destination — l'envoi
  automatique suit donc la destination aussi.
- **Le français reste sur la facture** (loi n° 94-665 art. 2 ; raison complète en tête de `anglais.js`) : une facture
  pour l'étranger est « français / langue de l'acheteur », même taille ; les mentions légales restent mot pour mot en
  français, suivies de leur traduction (termes de la directive 2006/112/CE dans chaque langue). Une facture pour la
  France est en français seul. Toujours en euros.
- Instantané : anglais = la forme connue `anglais` (rien ne change pour les factures d'avant) ; espagnol, italien,
  allemand = `traduction: { langue, mentions, paiement, nature }`. Une facture française sans détail est octet pour
  octet celle d'avant. L'e-mail : objet « Facture / Fattura … », message par défaut dans la langue de l'acheteur puis
  en français (un message écrit par le vendeur reste le sien).

## 3. Le dessin

- **PDF** (`pdf.js`, même code app et serveur, toujours Factur-X) : bandeau de SA couleur, bloc de marque (logo, sinon
  ses initiales dans un carré de sa couleur), titre et numéro, quatre cases (émission · vente · référence · nature,
  libellé français puis traduction dessous), vendeur / acheteur, l'article en gras + son détail en gris (marque,
  taille, couleur, état traduit, N°), totaux dans un encadré, tampon « PAYÉE / PAGATA », mentions, pied légal.
  Colonnes et alignement des montants inchangés (audit-facture-mobile P1-P8 verts). Aucune transparence (PDF/A).
- **Feuille d'envoi** : carte de l'article (photo, titre, détail, prix), champs Marque · Taille · Couleur · État · N°
  (facultatif) préremplis — taille et état de la transaction Vinted, marque et couleur des MOTS de son titre, N° de la
  fiche de l'annonce (item_id) — modifiables ; un champ vide n'est pas écrit. Une vente en lot : pas de détail.
- **Argent → Factures, registre** : une rangée native par pièce — photo, titre, « n° · acheteur (caché en mode
  stream) · date », montant, pastille d'état (Envoyée · Émise · Échec…), UN geste (Envoyer / Renvoyer, sinon Voir).
- **Facturation électronique** : une phrase (« Tes ventes, prêtes pour la facture électronique. ») + « Pourquoi ? »
  (les trois anciens blocs de texte, traduits) ; Super PDP non connecté = une ligne et « Connecter Super PDP », le
  formulaire s'ouvre sur son toucher.

## 4. Preuves

| contrôle | résultat |
|---|---|
| `scripts/audit-facture-langue.cjs` (nouveau : 5 destinations inventées + une inconnue, preuve, instantané, PDF lu dans les 5 langues, dessin relevé 5 langues × 3 régimes × facture/avoir, e-mail, branchement) | 83 verts |
| mutations : langue toujours `fr` ; pays inconnu ⇒ France ; mention traduite pas dessinée | toutes rouges |
| `audit-facture-pro` (T4-T7 : la vraie route choisit par la destination, la puce gagne, pays inconnu ⇒ langue du vendeur) | 105 verts |
| `audit-facture-en-tva` (B4/B5 suivent la nouvelle règle, F10 libellés sur deux lignes) · `audit-facture-mobile` · `audit-factures-acheteur` · `audit-facture-acheteur-pro-bouton` · `audit-factures-pro-2` · `audit-factures-autres` · `audit-xss-facture` · `audit-superpdp-route` · `audit-facturx` (même résultat que `main` : structure juste, validateurs officiels absents) | verts |
| `audit-traduction`, `audit-quoi-de-neuf`, `audit-boutons`, `audit-icones`, `audit-tdz`, `audit-variables`, `audit-fonctions-api`, `npm run build` | verts |
| banc `scripts/bancs/facture-en-tva.cjs` (390 et 1512, clair et sombre : puce, aperçu « FACTURE / FATTURA », détail, changement de langue, émission `it` + détail, registre une pastille et un geste par pièce) | voir le rapport de la PR |
| banc `scripts/bancs/superpdp.cjs` | suit le formulaire replié (`data-spdp-ouvrir`) |

## 5. Pas fait

- Leboncoin / eBay / Vestiaire (`FactureAutres.jsx`, `api/_lib/facture-autres.js`) émettent toujours en français :
  l'adresse y est saisie à la main, pas de pays prouvé. À faire si Julien le veut.
- Le détail de l'article n'est posé que sur une vente d'un article ; l'envoi automatique n'a pas de détail (le
  serveur n'a pas la fiche de l'annonce).

## Geste de Julien

Aucun.
