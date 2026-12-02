# 2 déc. 2026 — Ventes : « Relier un achat » ; l'annonce se relie seule (lot `ventes-relier-achat`, dépend de #1618)

## La demande (Julien, capture de Ventes « À envoyer 7 » sur iPhone)
Chaque vente montrait un gros bouton « Relier à l'annonce » ; sur une vente reliée, une ligne « Délier » flottait sous la rangée.
« On ne doit pas avoir le bouton Relier à l'annonce : c'est plutôt RELIER UN ACHAT. Ensuite, dans le panneau, l'achat relié et
l'annonce reliée s'affichent, et on peut relier correctement. On ne relie jamais une vente à une annonce, puisque l'application le
fait automatiquement. »

## Mesuré en lecture seule (2 déc., formes et comptes seulement)
- **Compte principal** : liste des ventes (`harvest_{uid}_orders_sold`) lue pour la dernière fois le **21 nov.** ; aucun détail de
  transaction (`harvest_{uid}_txn_*`) depuis le **21 nov.** ; dernier dressing COMPLET (`_listings`) le **29 nov. 13:38** ; lecture
  publique (`_enligne`, complète, 54 annonces) le **1er déc. 15:06**. Les autres comptes : ventes lues au plus tard le 23 nov. 07:13
  (Vinted répond 404 sur `GET /api/v2/my_orders` depuis le 23 nov. ; correction dans la PR #1623, extension 5.485.0).
- **13 ventes par e-mail depuis le 22 nov.** (toutes du compte principal, compte Pro : n° de transaction + photo de l'annonce, toutes avec
  leur e-mail de bordereau) : **aucune** n'est dans la liste Vinted, **aucune** n'a son détail de transaction ⇒ l'identifiant d'annonce
  (transaction → item_id) n'existe pour aucune. Seule voie : la photo exacte.
  - 8 sont parties (e-mail de suivi) ; **5 « À envoyer »**.
  - Parmi les 5 : **2** ont une photo qui désigne UNE annonce numérotée ⇒ leur N° (automatique). L'une d'elles avait reçu un
    « Délier » (`vrm_vente_mail_liens[tx] = { aucun }`, posé le 2 déc. — le « Délier » flottant de la capture) qui lui retirait son N°
    sans retour possible ⇒ corrigé ici (voir plus bas).
  - **3** n'ont AUCUNE identité : leurs annonces ont été publiées après le dernier dressing complet (29 nov.) ; la lecture publique du
    1er déc. les voit (19 annonces en ligne absentes du dressing), mais **une lecture publique n'ajoute jamais une annonce** (décision du
    2 nov.) ⇒ aucune fiche, aucun N°. Ce n'est pas un bug : VRM attend Vinted (le dressing relu connecté, ou le détail de la vente).
  - Parmi les 8 parties : 2 ont une annonce trouvée par la photo mais une fiche SANS N° (jamais numérotée).
- **Cause de « N° en attente »** : la panne des commandes (pas de liste des ventes ⇒ pas de détail de transaction ⇒ pas d'item_id) +
  un dressing complet pas relu depuis le 29 nov. Aucune donnée existante n'était ignorée par le code, SAUF le « Délier » rangé.
- **« Pas su » durable aujourd'hui : 3 ventes à envoyer** (+ 2 parties sans N° sur leur fiche). Elles se résoudront seules quand
  l'extension relira le dressing connecté ou les ventes (5.485.0). Décision de Julien (4) : aucun bouton manuel vente → annonce.

## Ce qui change
- **Rangée de vente** (À envoyer, En route, Toutes au téléphone ; colonne « Achat » à l'ordinateur) : le geste est **« Relier un achat »**
  (`src/natif/ecrans/liensVente.jsx`, `AchatRangee`) ; il ouvre **« Relier achats et ventes » avec CETTE vente choisie**
  (`achatNatifDe.ouvrir` ⇒ `ouvrirGlisser({ cible: 'v:{tx}' })`). Relié (`a.relie === true`) ⇒ **« ✓ Relié »** vert ; le toucher montre
  l'achat, « Délier » confirmé (`voirRelie`, #1618). Plus de « Relier » en double au balayage ; « Prix d'achat » y reste.
- **« Relier à l'annonce » et son « Délier » RETIRÉS** (`RelierAnnonceMail.jsx` supprimé, geste `relierAnnonce` retiré,
  `candidatsRelier` retiré). **Les liens posés à la main du 24 nov. au 2 déc. ne sont plus lus** (`venduesParMail`) : l'identité seule
  relie (photo exacte ; item_id dans l'app). Un « Délier » rangé ne bloque plus la photo ; un lien manuel sans photo redevient « en
  attente » (un blanc, jamais un faux). En base : une seule trace, le « Délier » ci-dessus.
- **Les ventes vues par e-mail sont des cibles** de « Relier achats et ventes » (`vendusSansAchat` sur `ventesListe`, sans `_sansTx`) :
  avant, depuis la panne, aucune vente récente n'y figurait.
- **« Attente Vinted »** remplace « N° en attente » (rangée et colonne N° du tableau).
- **Fiche d'une vente** : « Annonce · Reliée ✓ » ou « Annonce · En attente » + « Pourquoi ? » ; « Achat · ✓ Relié » ou « Relier un
  achat ». **Le panneau** dit l'annonce de la vente choisie (« Annonce · En attente » / « Reliée ✓ »), par `idf` (identité).
- Textes `vl.*` en 5 langues (`src/i18n/langues/*/venteLiens.js`) ; « Quoi de neuf » `ventes-relier-achat`.
- Inchangé : `identiteAnnonce` (transaction → item_id, image exacte, photo), « Choisir la vente de ce bordereau » (bordereau → vente)
  et « Poser le N° » (le N° du carton) dans la fiche.

## Preuves
- `node scripts/audit-ventes-relier-achat.cjs` : vert ; `--prouve` **20/20** mutations rouges ; arbre d'avant : 24 rouges.
- `node scripts/audit-vente-mail-annonce.cjs` (porté : M5 « plus de lien manuel », M8 « plus de geste ») : vert, `--prouve` 12/12 ;
  arbre d'avant : 5 rouges. `audit-relier-filtres` (G4 porté sur `LiensVente`) 40 ✅, 18/18.
- Banc `scripts/bancs/ventes-relier-achat.cjs` (390 tactile et 1512, clair et sombre, base inventée) : **56 ✅** ; build d'avant :
  **32 ❌** (« Relier à l'annonce » présent, « Relier un achat » absent, « Délier » isolé, panneau non ouvert…).
- Bancs portés : `ventes-lisibles` (« Relier un achat » visible ⇒ le panneau sur CETTE vente ; rangées ≤ 170 px avec le pied) 42 ✅ ;
  `vente-mail-annonce` 11 ✅ ; `relier-filtres` 68 ✅ ; `relier-achats` 68 ✅.

## ÉTAT À LA REPRISE
- PR à part, **dépend de #1618** ; NE PAS fusionner avant le feu vert de Julien (« l'autre session a fini »).
- La rangée grandit de ~60 px (le bouton de 44 au doigt, §7) : à revoir avec Julien s'il la veut plus dense.
