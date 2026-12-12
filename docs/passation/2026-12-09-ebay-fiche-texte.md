# 9 déc. 2026 — eBay : titre au maximum, pointures sans erreur, réponses d'une paire

Julien : « fais tout ». Branche `claude/ebay-fiche-texte`. Aucune nouvelle fonction `api/` (12), aucune IA ni clé
(§2.9 : des règles seulement), aucune donnée réelle dans le dépôt.

## 1. « Titre eBay au maximum » — `src/ebay/titre.js` (pur)

`composerTitreEbay(fiche, { max: 80, langue })` compose depuis la FICHE VRM : marque · modèle · coloris · référence
de style · taille (EU, puis US et UK convertis) · état. Rien n'est inventé :

| champ | source (un fait, jamais une déduction) |
|---|---|
| marque | celle que Vinted a enregistrée (`brand`), ou celle posée sur la fiche Sneakers — **jamais lue dans le titre** |
| modèle | SES mots (son titre), débarrassés de la marque, des tailles annoncées, de la référence, de l'état, du « VRM-n° » |
| coloris | `color1` de Vinted ; pas redit si son titre le dit déjà (« blanche » pour Blanc) |
| référence | posée sur la fiche Sneakers, sinon l'unique lisible dans son titre (`refEffective`) |
| taille | pointure de la fiche ; US/UK seulement par la table de SA marque et SON genre |
| état | l'état Vinted, mot pour mot dans la langue du site eBay ; inconnu ⇒ omis |

**Ordre de priorité** quand 80 ne suffit pas : 1 marque · 2 modèle · 3 taille · 4 référence · 5 US · 6 état ·
7 coloris · 8 UK — on lâche UK, coloris, état, US, référence, puis on raccourcit le modèle mot par mot. La taille
s'écrit « taille 42,5 » (sa règle du 16 oct.), « taille EU 42,5 US 9 UK 8 » avec conversion.

Écran : eBay → Annonces (l'écran eBay complet) → le crayon de la barre d'outils « Titres au maximum »
(`src/ebay/titreFeuille.jsx`). Une ligne par annonce RELIÉE (N° de SON SKU, `numEbayLu`) : titre proposé, « Avant : … »,
longueur sur 80, table utilisée. « Envoyer » (une) ou « Envoyer N titres » (cochées) ⇒ confirmation qui les nomme
⇒ route existante `modifierannonce` (`api/_lib/ebay-gestion.js`) avec `title` + `expectedTitle` seulement : **le prix
n'est pas dans le corps** (jamais touché). Une à la fois. Le formulaire « Vendre sur eBay » pose aussi ce titre dès
que le genre est lu, si le champ n'a pas été retouché.

## 2. « Pointures sans erreur » — `src/ebay/pointures.js` (pur)

Tables `[US, UK, EU]` par marque ET genre : Nike/Jordan (homme, femme), adidas (homme, femme, grille au tiers),
New Balance (homme), ASICS (homme, femme), PUMA (homme), Converse (homme = unisexe, femme = +2 US), Vans (homme,
femme), Salomon (homme, femme, grille au tiers). **Aucune table enfant.** Source (URL) en commentaire, date de
transcription 9 déc. 2026.

⚠️ **À faire vérifier** : la session n'avait AUCUN accès réseau aux sites des marques (nike.com refusé par le
proxy) — les tables ont été transcrites des guides publiés tels que connus, chacune porte `relue: ''`. L'écran
nomme toujours la table utilisée (« table Nike homme ») pour qu'il la contrôle. Une ligne fausse se corrige dans
`TABLES`, une fois. Les lignes douteuses n'ont pas été mises (ex. New Balance femme, PUMA femme).

Pas de conversion (« — », la raison dite) : marque sans table (Autry, Veja, « Yeezy » seul…), genre pas su (il ne
vient QUE de la catégorie Vinted), enfant, pointure absente de la table (jamais la ligne voisine), valeur qui
désigne deux lignes (Nike homme UK 6 = US 6,5 et US 7).

Caractéristiques : `aspectsPointure` remplit « US Shoe Size », « UK Shoe Size », « EU Shoe Size » (et tout nom
« Pointure US », « Taille UK »…) ; liste fermée d'eBay ⇒ la valeur qui vaut exactement ce nombre, une seule.
**Défaut corrigé** : `autoRemplirAttributs` (Ebay.jsx) recopiait la pointure EU dans tout champ « …size » en texte
libre — « 42 » partait dans « US Shoe Size ». Prouvé rouge sur le code d'avant (A4/A5 de l'audit).

## 3. « Questions des acheteurs en un toucher » — `src/ebay/ReponsesQuestion.jsx` + `pointuresReponses.js`

Dans une question eBay (Messages → eBay), au-dessus des modèles du CRM : Taille · État · Semelle · Photos · Tout dire,
remplis avec les infos CERTAINES de CETTE paire (ItemID ⇒ N° du SKU ⇒ la fiche, deux paires sous un N° ⇒ aucune) :
taille et conversions (table nommée), état Vinted, défauts / taille réelle / semelle qu'il a saisis
(`vrm_infos_paires`), lien de l'annonce eBay. Une info manquante ⇒ bouton grisé qui dit quoi. Dans la langue du
message de l'acheteur. Un toucher REMPLIT le champ ; il relit et envoie par son « Envoyer » (route `repondre`,
`confirme`). Le composant n'appelle aucune route.

## Preuves

- `node scripts/audit-ebay-fiche-texte.cjs --mutation` : 50+ contrôles, 19 mutations toutes rouges (titre > 80,
  taille lâchée, US avant UK, marque lue dans le titre, état deviné, « T42 », marque inconnue ⇒ Nike, genre ⇒ homme,
  enfant converti, ligne voisine, deux lignes, table faussée, EU dans US, liste ambiguë, réponse sans taille, lien
  hors eBay, prix envoyé, envoi sans confirmation, réponse envoyée seule, publication d'avant).
- Code d'avant : modules absents ⇒ rouge ; nouveaux modules + `Ebay.jsx` d'avant ⇒ A4/A5 rouges.
- Banc `scripts/bancs/ebay-fiche-texte.cjs` (390 tactile et 1512, clair et sombre) : 4 lignes reliées, l'annonce
  sans SKU au même titre jamais proposée, ≤ 80, tables nike-homme / nike-femme, Autry sans conversion, rien à
  l'ouverture, Annuler n'envoie rien, 4 `modifierannonce` sans prix ni stock.

## Geste de Julien

Ouvrir une fois « Titres au maximum » et comparer deux ou trois pointures converties avec l'étiquette réelle de la
paire (ou le guide de la marque) ; signaler toute ligne fausse.

## Hors Sneakers (même jour, après le rouge de audit-vendeur-generaliste)
VRM sert tout vendeur. Les tables de pointures ne jouent que pour un vendeur de Sneakers (`vendCourant() === 'sneakers'`) :
`ficheTitre` (src/ebay/titreSources.js) ne donne ni genre ni pointure ailleurs, donc aucune conversion n'est montrée ni
mise dans le titre (« taille 42 » / « taille M » telle quelle) ; à la publication (Ebay.jsx `autoRemplirAttributs`), US/UK
restent vides et EU est telle quelle ; la note « table … » de la feuille et le bouton « Semelle » des réponses sont
réservés à Sneakers. Les textes français disent « taille » (plus « pointure »), « Taille : {t}. » (plus « La paire »).
Audit : A7, S10, S11 + trois mutations ; audit-vendeur-generaliste et audit-vocabulaire-article verts (exceptions
justifiées : chemins d'import, phrase de la semelle, deux clés à nom calculé, la nouveauté `pour: 'sneakers'`, 'air jordan'
retiré d'un titre).
