# 19 déc. 2026 · Le transporteur juste (DHL lu GLS, « Transporteur inconnu » sur une vente)

Branche `claude/transporteur-juste-19dec`. Garde : `scripts/audit-transporteur-juste.cjs` (36 contrôles).

## Ce que Julien a dit
- « tout à l'heure, j'ai fait une vente sur DHL […] Tu appelles pas ça DHL, tu appelles ça GLS » ; « c'est marqué DHL sur le bordereau ».
- « des fois, j'ai marqué transporteur inconnu […] le bordereau, c'est un bordereau Mondial Relay ».
- « pour ce qui est vente, on ne peut pas avoir transporteur inconnu […] on a les bordereaux ».
- Les statistiques par transporteur et par point relais doivent être justes pour tous les vendeurs.

## Mesuré sur la vraie base (lecture seule, projections scalaires, anonymisé)
- **La vente DHL du 19 déc.** : son e-mail de bordereau a été rangé avec `transporteurPdf: "gls"`. Le texte de l'étiquette
  (lu en local par `api/_lib/texte-pdf.js`, un seul PDF de 5 Ko) : « EXPRESS DOMESTIC · MyDHL API 2.0 / *GLS certified label* ».
  **Cause** : « GLS » y veut dire *Global Label Standard*, le gabarit d'étiquette certifié de DHL Express. « MyDHL » n'était
  pas un mot entier pour `\bdhl\b` ⇒ le seul nom lu était « gls » ⇒ GLS, avec son logo. Ni le n° de suivi ni l'e-mail
  n'y étaient pour rien (aucun n° lu, l'e-mail ne nomme personne).
- **Vinted Go « aucun »** : deux étiquettes (nov.) dont le PDF n'écrit le transporteur que dans « vintedgo.com/deals »
  (le logo est une image). La vente s'affichait « Vinted Go » seulement grâce au « vinted » PAR DÉFAUT de l'e-mail
  (`shipping@relay.vinted.com`, qui n'est pas une preuve). Le n° imprimé (« Numéro de suivi: 16 chiffres en deux groupes ») n'était pas lu.
- **Chrono Relais Europe « plusieurs »** : 6 étiquettes Chronopost (n° `XU…JF`, Chrono Relais Europe) livrées par DPD aux
  Pays-Bas nomment « Chronopost » ET « DPD » (« submitted to Geopost ») ⇒ « deux noms ⇒ rien ». L'app les nommait quand
  même par la prise en charge lue chez Chronopost (`depart_chronopost_…`), pas par l'étiquette.
- Les champs « shipment » d'une transaction Vinted captée n'ont **aucun transporteur** (642 lignes : `id`, `status`,
  `status_title`, `status_updated_at` seulement) : pour une vente Vinted, la source explicite est l'étiquette.
- Bordereaux e-mail de ses ventes : **30 derniers jours, 57 ventes : 0 sans transporteur après ce lot, 1 faux (le DHL)** ;
  30–90 jours : 28 sans source restante (PDF purgé après versement, sans n° ni e-mail lisible), dont 3 avec PDF (relus) ;
  plus ancien : 116 (avant la lecture des étiquettes, PDF purgés). Leboncoin : `deliveryMethod` toujours écrit
  (Mondial Relay, Shop2Shop) ; Vestiaire : 2 ventes sans transporteur ni étiquette (« Bordereau pas encore généré »).

## Autres correspondances fausses trouvées
- `cleTransporteur` (src/transporteursVisuels.js) : `chrono|pickup` rangeait **« DPD Pickup » et « UPS … Pickup » sous
  Chronopost** ; « MyDHL », « DHLParcel » ne donnaient rien.
- `carrierKey` (src/App.jsx) : `\b` ne coupe pas sur « _ » — **« dhl_express », « gls_fr », « ups_standard », « dpd_fr » ne
  donnaient aucun transporteur** ; « MyDHL » non plus.
- La route des e-mails (`api/email-inbound.js`) testait GLS avant DHL et `\bdhl\b` (« MyDHL » manqué).

## La règle (une, partout)
Ordre (src/colisEnvoyes.js `transporteurDeVente`, le champ de la plateforme pour Leboncoin, Vestiaire, eBay ; Vinted n'en a
pas) : la prise en charge lue chez le transporteur pour CE n° · **l'étiquette rangée** (PDF lu en local, sans IA ni clé) · l'e-mail du bordereau (adresse de réception, sujet + corps) ·
la forme du n° **seulement si elle est propre à un transporteur** (8 chiffres, XW/ZW…TS/SP, VGS…, ID13 Colissimo, 1Z UPS).
Un n° ambigu (10 chiffres DHL Express, 11/12 GLS, 14 DPD, S10 `XU…JF`) ⇒ rien. Rien ⇒ « Transporteur à identifier » si un
bordereau existe, « Bordereau pas encore généré » sinon — plus jamais « Transporteur inconnu » sur une vente.

- `api/_lib/transporteur-bordereau.js` : « GLS certified label » / « Global Label Standard » retirés avant de compter ;
  DHL = « DHL », « MyDHL », « DHL Express/eCommerce/Parcel/Paket » (une clé `dhl`) ; « Chrono Relais » = Chronopost ;
  Chronopost + DPD avec « Chrono Relais » ou « Geopost » = Chronopost. `REGLE_NOMS_PDF = 4`.
- `api/_lib/transporteur-pdf.js` : « vintedgo » collé = Vinted Go, son n° à 16 chiffres après « suivi » ; `champsPdf` range
  `pdfRegle` (scalaire ⇒ `meta`).
- `api/_lib/transporteur-anciens.js` : une décision de la RÉCEPTION sous une règle plus ancienne (« gls », « aucun »,
  « plusieurs ») est relue UNE fois (un PDF par requête, `data->>pdfB64`) ; la relecture porte `g` ; relue sans nom ⇒
  `{ t: '' }` qui efface l'ancien nom faux.
- `api/_lib/transporteur-relu.js`, `src/colisEnvoyes.js` : une relecture plus récente l'emporte sur la réception.
- `src/App.jsx` : l'étiquette téléchargée pour imprimer est relue si sa décision est plus ancienne (aucune requête de plus) ;
  `pdfRegle` projeté ; `carrierKey` corrigé.
- `src/transporteursVisuels.js` : « Pickup » seul en dernier, DHL avant GLS.
- `src/natif/ecrans/Ventes.jsx`, `src/ventes/modeleVentes.js`, `src/ecrans/Comptabilite.jsx` : `bordExiste` et les deux
  libellés (`v2.pt.sansBordereau`, `v2.pt.aIdentifier`, 5 langues).

L'extension n'est pas touchée (aucune version réservée utilisée ; 5.717.0 reste libre).

## Preuve
`node scripts/audit-transporteur-juste.cjs` : 36 verts. Sur `origin/main` (git archive, banc copié dedans) : 16 rouges.
Mutations (9, chacune ⇒ rouge, faites sur une copie) : réaffaiblir chaque règle neuve une à une (retrait de « GLS certified
label », de Chrono Relais + DPD, de « vintedgo », de la relecture des anciennes décisions, de la préférence de la relecture
plus récente, retour de `\bdhl\b`, de `chrono|pickup`, de la normalisation de `carrierKey`). Audits voisins verts : transporteur-pdf (M6 mis à jour : « plusieurs »
d'une règle ancienne est maintenant relu une fois), transporteur-anciens, transporteurs-parfaits, logos-bordereaux,
achats-suivi-complet, scan-colissimo, retour-parfait, logos-transporteurs, ventes-expediees, traduction, quoi-de-neuf,
morceau-app, identite.

## Pas fait / à suivre
- Les ~144 anciennes ventes dont le PDF est purgé et qui n'ont ni n° ni e-mail lisible restent « Transporteur à identifier »
  (aucune source restante ; rien n'est deviné).
- Aller chercher une étiquette absente : la génération/capture existe déjà (extension, « Tout générer ») ; aucun nouveau geste automatique ajouté.
- Fichiers partagés avec la refonte Achats (`claude/achats-refonte-19dec`) : `src/transporteursVisuels.js` (`cleTransporteur`),
  `src/App.jsx` (`carrierKey`, lecture d'étiquette), `src/ecrans/Comptabilite.jsx` (une clé `bordExiste`). `AchatsV3.jsx` n'est pas touché.
