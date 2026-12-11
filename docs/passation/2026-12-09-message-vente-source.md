# 9 déc. 2026 — Message après la vente (eBay) et bénéfice par source d'achat (`claude/message-vente-source`)

Julien : « Vas-y fais tout » à deux fonctions inspirées des concurrents.

## Ce qui existait déjà (mesuré avant de coder)

- Le CRM eBay du 28 nov. (`2026-11-28-ebay-crm.md`) avait déjà le moteur « merci après la vente » (`apresVente`,
  `api/_lib/ebay-crm.js` `passer`) : éteint par défaut, une fois par commande (réservé dans `ebay_crm_journal{suffixe}`
  avant l'envoi, jamais renvoyé), exclusions `vrm_crm_exclus`, rien sur retour/litige/annulation, passages à la
  relecture de l'app (~10 min) et au cron du matin et du soir. **On n'a pas écrit de second moteur** : une seule règle.
- Argent avait « D'où viennent mes achats » (moyenne par source, `vrm_sources_ventes`) et « Tes meilleures sources »
  (par achat, `vrm_meilleures_sources`). Aucun ne séparait les comptes Vinted d'ACHAT ni ne disait la somme par source
  avec sa couverture.

## Ce qui est livré

| quoi | où |
|---|---|
| **Message après la vente** dans eBay › Automatismes : SON texte (vide par défaut, plus aucun texte proposé, aussi dans Clients › Auto), interrupteur éteint, allumer = confirmation ; journal « Messages envoyés » (lignes `apresVente` du journal du CRM). | `src/ebay/MessageApresVente.jsx` (monté par `AutomatismesEbay.jsx`), `src/crm/ClientsEbay.jsx` |
| `{prenom}` : FACULTATIF, le prénom LU sur le nom d'inscription de l'acheteur (`buyer.buyerRegistrationAddress.fullName`, jamais le destinataire du colis, jamais le pseudo ; « MARTIN Jean » ⇒ pas su) ; pas lu ⇒ retiré avec son espace (« Bonjour, merci… »). | `api/_lib/ebay-crm-regle.js` `prenomAcheteur`, `remplir` |
| **Aucun lien** dans un message automatique : refusé à l'enregistrement (raison `lien`) et filtré à la lecture. Aucune demande d'évaluation ajoutée par VRM. | `lienExterne`, `texteValide(…, { sansLien })`, `regler` |
| **Bénéfice par source** sur Argent : compte Vinted d'achat (le `_acc` de l'achat LU, relié par SON n° de transaction `buyFromId` ; achats pas tous lus ⇒ « Vinted » sans compte), Leboncoin, Boutique (« Magasin »), Autre ; la somme de ce qui est connu, « sur N articles, M au prix d'achat connu », « — » sans prix d'achat, « au plus » si des frais ne sont pas confirmés, source pas sue dite à part. Sur la période de l'écran. | `src/rentabiliteSources.js` (pur), `src/RentabiliteSources.jsx` (lazySur dans `src/ecrans/Stats.jsx`) |
| La publication `vrm_sources_ventes` porte en fin de ligne `compte` / `compteNom` (ancienne forme lue telle quelle). Le bénéfice reste celui de la règle unique (`beneficeLigneVente` / `ventesAutresBenefice`) : rien n'est recalculé. | `src/sourceAchats.js`, `src/ecrans/Comptabilite.jsx` |

Textes : `src/i18n/langues/*/messageVenteSource.js` (5 langues) ; deux lignes dans `src/nouveautes.js`.
Aucune fonction `api/` ajoutée (12/12).

## Preuves

- `node scripts/audit-message-vente-source.cjs` : **27 contrôles verts** — la VRAIE route `api/ebay.js` (`crmregler`,
  `crmpasser`) contre un faux eBay : éteint ⇒ rien ; texte vide (refusé, et même forcé en base) ⇒ rien ; lien refusé ;
  un message à l'acheteur de CHAQUE commande payée (ni l'exclu, ni l'impayée), l'annonce de CETTE commande ; {prenom}
  lu / retiré / pas deviné ; deux passages ⇒ un seul message ; journal ; puis la règle du bénéfice par source.
  `--prouve` : **11/11 mutations rougies** (texte par défaut, deux fois, lien accepté, prénom deviné, nom en
  capitales, sans exclusion, prix inconnu = 0, couverture fausse, compte ignoré, compte deviné, source pas sue rangée).
  `--avant` (origin/main 5421e9393) : 12 rouges.
- `scripts/bancs/message-vente-source.cjs` : 390 tactile et 1512, sombre puis clair, vrai `dist/` — bloc éteint et vide,
  allumer sans texte / avec lien n'envoie rien, Annuler ⇒ rien, Allumer ⇒ UNE requête (confirme, SON texte) ; Argent
  calculé de bout en bout (deux comptes d'achat inventés) ; captures regardées.
- Audits verts : traduction, quoi-de-neuf, ebay-crm (40), ebay-automatismes (64), frise-source, meilleures-sources,
  fonctions-api, tdz, variables, boutons, icones, identite, vocabulaire-article ; build.

## Ce qui reste, gestes de Julien

- Écrire son texte puis allumer (eBay › Automatismes › Message après la vente). Rien ne part avant.
- NON MESURÉ sur ses commandes : `buyerRegistrationAddress.fullName` vient de la documentation Fulfillment ; absent ⇒
  {prenom} simplement retiré.
- Le passage reste celui du CRM (app ouverte ~10 min, cron matin et soir), pas le passage horaire des automatismes.
