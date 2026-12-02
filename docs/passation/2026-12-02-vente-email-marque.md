# 2 déc. 2026 — la vente vue par e-mail reliée à son N° par la marque de sa photo (lot `vente-email-marque`)

Julien (2 déc.) : « quand une vente arrive par e-mail et que l'extension est éteinte, le mail contient la photo de
l'article ; si VRM lit la marque invisible de cette photo, il relie la vente à son N° sans l'extension ». Et : « quand je
publie par l'onglet « VRM · Importer » des photos qui ne viennent pas d'un dossier VRM, VRM donne un N° et marque les
photos ».

Branche `claude/vente-email-marque`, **partie de `claude/marque-irreprochable`** (la marque v2) : à fusionner APRÈS elle
(et donc après #1600 `claude/marque-cle-extension`, sa base).

## 1. Mesuré d'abord (lecture seule, vraie base, 2 déc.)

- 253 e-mails de vente rangés (`email_sale_*`), 40 portent une photo — **les 40** sous la même forme :
  `images1.vinted.net/t/{dossier}/150x210/{fichier}.jpeg?s={signature}`. Une vignette JPEG **150 × 200 px** au plus
  (boîte 150 × 210, photo 3:4). La taille est dans le chemin signé : une autre taille (f800…) n'est pas demandable.
- Le CDN de Vinted (et vrm.center) est refusé par le proxy de cette session : **la qualité JPEG réelle des vignettes n'a pas
  pu être mesurée** (aucune image téléchargée, rien de personnel gardé).
- Aucune clé de marque (`vrm_cle_marque`) ni aucun dossier marqué (`marqueId`) en base aujourd'hui : la fonction est prête
  pour quand il en aura.
- Leboncoin : aucune photo lue dans ses e-mails. Vestiaire : la photo de l'e-mail est déjà identifiée par le `productId`
  (une identité) — la marque n'y apporte rien. eBay : le SKU `VRM-{N°}` suffit. **Seul Vinted en a besoin.**

## 2. La marque survit-elle à 150 × 200 ? (images et clés inventées)

Chaîne : photo marquée en grand → JPEG 0,84 (export de l'app) → f800 JPEG 80 (Vinted) → vignette 150 × 210 → JPEG q.

| règle | jeu d'images | JPEG 90 | JPEG 85 | JPEG 80 | JPEG 70 | lectures fausses |
|---|---|---|---|---|---|---|
| v2 (marque-irreprochable) | Pillow, bruit flouté + objet (36) | 31/36 | — | 26/36 | 20/36 | 0 / 216 témoins |
| v2 | Pillow, 18 images, Lanczos ou BOX | — | 15/18 (les 3 ratées : dégradé pur) | — | — | 0 |
| v2 | JS, matière en bruit multi-échelle (8, l'audit) | 8/8 | 8/8 | 7/8 | — | 0 / 16 |
| v2 | JS, 12 autres tirages | 12/12 | 6/12 | 3/12 | ~1/12 (q75) | 0 |
| v2 | JS, texture PÉRIODIQUE (sinusoïdes, lacets réguliers) | — | 1/8 | — | — | 0 |
| v1 (main) | Pillow (12) | 5/12 | — | 1/12 | — | 0 |

Lecture : ~0,4 à 0,9 s par vignette (machine chargée). **Le taux de lecture dépend fortement de la qualité JPEG de Vinted
(inconnue) et de la matière de la photo** : très bon à JPEG 90, une falaise entre 85 et 80, mauvais sur une matière
périodique à l'échelle de la grille (maille, lacets réguliers) et sur un fond lisse sans objet texturé.
**Les lectures fausses ne dépendent pas de la taille** : une lecture n'existe qu'avec la synchro au-dessus du seuil ET la
somme à clé de 40 bits juste, ≤ 32 décodages par image ⇒ ≤ 2,9 × 10⁻¹¹ par image (borne de la règle) ; 0 sur 248 témoins.

**Verdict** : lecture **opportuniste mais sûre**. Une vignette pas lue ne relie rien (le cas d'aujourd'hui) ; une lecture
ne peut pas désigner le mauvais dossier. Le taux réel se MESURE en production : chaque vente garde `marqueEtat`
(`relie` · `rien` · `sans-dossier` · `pas-su`).

## 3. Ce qui est fait (étape 2)

- `api/_lib/vente-marque-email.js` (dans la fonction EXISTANTE `api/email-inbound.js`, toujours 12 fonctions) : la règle de
  la marque est **importée** de `src/enAttente/filigraneCle.js` (jamais recopiée). Pour une vente Vinted avec photo :
  SA clé (`select=cle:data->vrm_cle_marque->>cle`) puis SES fiches (`select=f:data->vrm_fiches_neuves`), chez le vendeur de
  l'adresse de RÉCEPTION (`duVendeur`), jamais pour la quarantaine ; aucune clé ⇒ aucune image ; UNE image (4 s, 400 Ko,
  1600 px, JPEG seulement, décodée par `jpeg-js` 0.4.4 — JS pur, BSD-3, ajouté aux dépendances) ; budget total 7 s ;
  relié seulement si la lecture est juste ET que l'identifiant est porté par UNE fiche ouverte marquée dont le N° n'est porté
  par aucune autre fiche ouverte. Tout échec ⇒ l'e-mail est rangé comme avant (200, jamais 503 pour la marque).
- La vente porte `marqueEtat`, et si relié `numeroMarque` + `marqueId` (scalaires ⇒ `meta`, lus sans `select=data`).
- Suites du serveur (double vente, retrait eBay) : `numeroDesSuites` — le N° lu dans l'e-mail et celui de la marque doivent
  dire la même chose, sinon aucun.
- App : `requeteVentesEmail` projette `marqueEtat`/`numeroMarque` ; la ligne de vente e-mail porte `_numeroMarque` (seulement
  `relie`) ; Ventes (`numeroVenteEmail`) le compte comme UNE source de `decisionNumeroVenteEmail` — contredite ⇒ aucun N°.

## 4. Étape 3 (marquer à l'import) — PAS faite, et pourquoi

- L'onglet « VRM · Importer » (#1599, pas fusionné) ne liste que des DOSSIERS VRM (studio) : il n'y a pas de chemin
  « photos hors VRM » dans lequel poser un N°. Les photos d'un dossier marqué le sont déjà au studio (`marquerPhotoDuDossier`).
- Donner un N° depuis l'extension voudrait écrire `vrm_fiches_neuves` et le compteur dans `main` : **l'extension n'écrit
  jamais la ligne `main`** (§5) et le N° (`prochainLibre`, pool, `vrm_numerotation`) appartient à l'app et au serveur. Le faire
  dans l'extension forkerait la règle des numéros — refusé.
- Chemin propre, à décider : l'onglet propose « Préparer dans VRM » (l'app crée le dossier, le N° et la marque par SES
  règles, puis l'onglet le liste). Aucune version d'extension n'est prise par ce lot.

## Preuves

- `scripts/audit-vente-email-marque.cjs` EXÉCUTE la vraie route sur des e-mails inventés (fausse base cloisonnée, faux
  serveur de photos, vignettes JPEG 150 × 200 marquées / nues / d'un autre vendeur) : 36 verts. Rouge sur `main` et sur
  `claude/marque-irreprochable` (le module n'existe pas). `--prouve` : 10 mutations, toutes attrapées (la garde « quarantaine » est une ceinture : la route range la quarantaine avant toute analyse).
- `audit-vente-email-fraiche` (F8 resserré : seul le N° de la marque, pris « relie »), `audit-vente-mail-annonce`,
  `audit-photo-vente-email`, `audit-bordereau-des-email`, `audit-colis-ventes-email`, `audit-double-vente-ailleurs`,
  `audit-fonctions-api` verts.

## Limites

- Qualité JPEG des vignettes de Vinted inconnue ⇒ taux de lecture réel inconnu (de ~25 % à ~100 % selon q) : à lire en
  production (`marqueEtat`). Si le CDN refuse Vercel, tout sera `pas-su` (rien relié, rien cassé).
- Vinted peut servir une vignette retouchée (WebP, autre recadrage) : la lecture dira « rien ».
- Une vente dont la photo de COUVERTURE n'est pas une photo marquée (photo prise hors du studio) n'est jamais reliée.
- Geste de Julien : aucun (la clé et les dossiers marqués viennent de l'app).
