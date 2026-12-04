1. Boîte collective : le vendeur est choisi d'après l'en-tête To/Cc écrit par l'expéditeur, et rien ne vérifie qui a envoyé l'e-mail. Un tiers peut déposer de fausses ventes ou de faux bordereaux chez un autre vendeur — api/_lib/proprietaire-email.js:86
   Scénario : Le script Gmail collectif transmet `deliveredTo = header('Delivered-To')`. C'est le premier en-tête, donc la boîte collective boite-collective@exemple.fr elle-même. Dans ce cas, `adressesDeLivraison` ignore l'enveloppe et lit `to`/`cc`, que l'expéditeur écrit librement. `resoudreProprietaire` donne alors l'e-mail au vendeur qui a prouvé cette adresse. Aucune branche ne contrôle l'expéditeur : `estEmailVestiaire` = /vestiaire/ dans le From, et la requête Gmail `from:(vinted OR …)` laisse passer « vinted@domaine-quelconque ». Exemple : quelqu'un écrit à boite-collective@exemple.fr (adresse en clair dans le dépôt public) avec `To: adresse-prouvée-de-B@gmail.com`, `From: vestiaire <x@evil.tld>` et un faux « Votre article vient d'être vendu » qui porte le productId d'une annonce de B. Résultat chez B : vente Vestiaire fausse dans `vc_ventes` (comptée dans son CA), notification « vendu », et `retirerDEb
   Correctif proposé : Correctif minimal en deux parties.

**(a) Le script envoie l'authentification.** Dans `scripts/gmail-forwarder.gs`, à la l.163 (transfert ordinaire), ajouter au payload `authentification: header('Authentication-Results')`, comme le fait déjà la l.110 pour les codes de transfert.

**(b) La route refuse ce qui n'est pas authentifié.** Dans `api/email-inbound.js`, juste après la résolution du vendeur (vers l.2560) et avant toute écriture métier : si la source est `gmail-shared` ou `gmail-v2`, sans `__ownerForce` et sans adresse unique, exiger que l'en-tête `Authentication-Results` posé par Google contienne `dkim=pass` (ou `dmarc=pass`) avec un `header.d` / `header.from` dont le domaine appartient à une liste blanche. La liste : vinted.*, vestiairecollective.com, leboncoin.fr, ebay.*, et les domaines des transporteurs déjà nommés dans le filtre (mondialrelay, chronopost, colissimo/laposte, d
2. Un bordereau Vinted (ou une vente) reconnu mais pas analysé est gardé tronqué à 2 000 caractères et classé « connu-sans-action » : le PDF de l'étiquette est perdu — api/email-inbound.js:869
   Scénario : Aux lignes 3066 et 3253, `garderInconnu(..., 'reconnu bordereau, analyse impossible', 'bordereau')` (et 'vente') passe une famille non vide. Dans `garderInconnu`, `plafond = famille ? 2000 : 200000` : le JSON brut (texte + pièces jointes en base64) est coupé à 2 000 caractères, et `type` vaut 'connu-sans-action' (affiché « Information », `rien: true` dans boiteEmails.js). Le commentaire promet pourtant « On le garde entier ». Exemple : Vinted change la forme du n° de transaction, `parseBordereauEmail` rend null. Le PDF du bordereau (des dizaines de Ko en base64) disparaît définitivement, et ni la reclassification ni un rejeu ne peuvent le retrouver. La règle « on ne jette aucun email » est violée. Variante avec le plafond de 200 000 caractères : une étiquette eBay ou un bordereau de retour sans n°, « gardé entier à vérifier » (l.2615, 2637), perd lui aussi son PDF au-delà d'environ 150 K
   Correctif proposé : Correctif minimal dans api/email-inbound.js : distinguer « reconnu, rien à faire » de « reconnu, analyse impossible ».

1) Ajouter un paramètre à garderInconnu :
async function garderInconnu(corpsBrut, mail, raison, famille, aVerifier = false) {
  …
  const plafond = (famille && !aVerifier) ? 2000 : 200000;
  …
  type: (famille && !aVerifier) ? 'connu-sans-action' : 'inconnu', famille: famille || '', …

2) Aux deux appels de l'échec d'analyse :
l.3066 : await garderInconnu(corpsBrut, mail, 'reconnu bordereau, analyse impossible', 'bordereau', true);
l.3253 : await garderInconnu(corpsBrut, mail, 'reconnu vente, analyse impossible', 'vente', true);

Avec ce changement, l'email est gardé entier (PDF compris, jusqu'au plafond général), il apparaît « à vérifier » et non plus « Information — rien à faire », et la famille reste notée pour le recalage. Pour un banc : sujet « Bordereau d'envoi po
3. Classement par le corps avant le sujet : un message Vinted dont le texte contient « a acheté » et un prix est rangé comme une VENTE — api/email-inbound.js:3246
   Scénario : La branche vente (l.3246) passe avant les branches offre et message et teste `/a\s+achet/i` sur tout le corps, alors que le sujet dit « Nouveau message de leo_x ». Le corps contient le texte libre écrit par l'acheteur. Exemple : « leo_x t'a envoyé un message : Bonjour, ma soeur a acheté la même chez toi à 45,00 € … ». `parseSaleEmail` en tire pseudo='soeur', prix=45.00, designation='la même chez toi à', et une ligne `email_sale_*` type 'vente' est écrite. La notification « Vendu » part, la vente fausse entre dans ses ventes, et le vrai message n'est jamais notifié. La règle « le classement se lit sur le SUJET d'abord » n'est pas respectée.
   Correctif proposé : Correctif minimal (api/email-inbound.js l.3246) : quand le sujet est celui d'un message ou d'une offre, la branche vente ne lit plus le corps.

const sujetMessage = /nouveau message|message de|t['’]a envoy[ée] un message|vous avez re[çc]u un message|offre/i.test(subject);
if (/vendu/i.test(subject) || (!sujetMessage && /a\s+achet/i.test(corpsTexte))) {

Le motif « a acheté » du corps reste valable pour un vrai email de vente, dont le sujet ne parle pas de message. Un email de message ou d'offre continue jusqu'aux branches 4 et 5 (l.3315 et l.3380). La même garde par le sujet est aussi à envisager sur la finalisation (l.3129), qui lit également le corps.
Banc à ajouter avec _faux-inbound : sujet « Nouveau message de leo_x » et corps « … a acheté … 45,00 € ». Il doit rendre type 'message' et aucune ligne email_sale_*. Il doit échouer sur le code actuel.
4. Compte Vinted d'un e-mail choisi par sous-chaîne d'adresse : une adresse contenue dans une autre désigne le mauvais compte — api/email-inbound.js:317
   Scénario : `compteDeLEmail` étape b : `low.includes(em)` sur tout le texte brut (from, to, sujet, corps). Exemple : seul uid1 a son adresse déclarée, 'shop@gmail.com'. Un e-mail du compte Vinted dont l'adresse est 'myshop@gmail.com' (non déclarée), sans salutation exploitable (pseudo absent ou ambigu), contient la sous-chaîne 'shop@gmail.com'. Il est attribué à uid1 (source 'adresse') : vente, versement ou bordereau rangés sous le mauvais compte vendeur, ce qui fausse le CA par compte et la règle Solo (`venteHorsPlanServeur`).
   Correctif proposé : Dans api/email-inbound.js, l.317 : remplacer `if (!low.includes(em)) continue;` par une recherche bornée, comme à l'étape c. Par exemple :
`if (!new RegExp('(^|[^a-z0-9_.+-])' + echapperRe(em) + '($|[^a-z0-9_.-])').test(low)) continue;`
La borne de gauche exclut les caractères permis dans la partie locale d'une adresse : 'myshop@gmail.com' ne désigne plus 'shop@gmail.com'. En revanche « <shop@gmail.com> », « To: shop@gmail.com » ou une adresse en début de ligne restent reconnus.

À ajouter à l'audit de compteDeLEmail : le cas ci-dessus doit rendre uid2 (par le pseudo) ou uid '' (aucun compte), jamais uid1.