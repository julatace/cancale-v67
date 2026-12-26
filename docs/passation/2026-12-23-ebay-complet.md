# 23 déc. 2026 — eBay complet : N° d'étiquetage, filigrane à 19,99, ventes par pays, programmation (branche `claude/ebay-complet-23dec`)

Décisions de Julien (23 déc., 22 h 30, par le coordinateur) et ce qui a été fait.

## C. Offres
- `numerosVrm` et `filigrane` FERMÉS à 9,99 € (Vinted comme eBay), ouverts dès 19,99 € (`api/_lib/plan-offres.js`, `plan-regle.js` `OFFRE_MINIMALE`).
- CGV version 9 (`public/legal/cgv.html`, `api/compte.js` `CGV_VERSION = '2026-12-23.9'`). Audits d'offres remis à la règle.

## B. Le N° d'une annonce eBay (`src/ebay/numeroEbay.js`, `src/articles/numerosSites.js`, App `numeroterSites`)
1. Publiée depuis un article (Vinted, fiche) : garde SON N° (existait : `sourceAussi`, `avecSku`).
2. Filigrane VRM reconnu (`photo_marque_ebay`, code `k{marqueId}`) : le N° de l'article (fiche du studio, republication à la main, fiche Vinted) ⇒ lien `vrm_ebay_liens[itemId] = {numero, article:true, par:'marque'}`, puis SKU `VRM-{n°}` posé par la route `sku` (une fois ; un refus gardé, jamais rejoué). Une marque qui désigne deux N° ⇒ rien. N° déjà porté par une autre annonce eBay ⇒ rien.
3. Sans lien : photos pas encore lues ⇒ on attend (24 h si l'extension sait lire eBay, 72 h si pas su) ; lues sans marque ⇒ N° NEUF (`prochainLibre`, jamais un trou ni un ancien) + SKU.
   ⚠️ Mon choix, à confirmer : pour un vendeur qui a AUSSI Vinted, seules les annonces eBay mises en ligne depuis le 24 déc. (`DEPUIS_AUTO_EBAY`) reçoivent un N° neuf seules ; les plus anciennes restent « à relier » (règle du 19 nov.) — pour ne pas brûler des N° sur un stock déjà numéroté autrement. Sans Vinted : N° neuf comme avant.
4. Relier (SON clic, `src/liaisonSites.js`) : deux N° en jeu ⇒ toujours demandé ; le N° de l'annonce qui a l'ACHAT relié est proposé (en premier, bouton plein « Avec l'achat ») ; aucun / les deux / pas su ⇒ il choisit. Garder le N° eBay alors que l'article Vinted a un N° : seulement si l'achat est côté eBay ET les fiches Vinted lues ; la fiche Vinted prend alors ce N° (`numeroLiaison`), l'autre est « à barrer » (reste au pool, jamais redonné).
- 9,99 € : aucune numérotation VRM ni filigrane (son propre N° seulement).
- Audit : `scripts/audit-ebay-numero.cjs` (28 contrôles, 50 articles identiques, vrai `prochainLibre`), rouge sur le code d'avant, 13/13 mutations rouges.

## D. Ventes eBay par pays (`src/ebay/paysVentes.js`, bloc dans l'onglet eBay → argent)
- Constat seulement : nombre, part, argent reçu par pays de livraison (destination finale du programme international, sinon envoi direct, authentification ⇒ adresse fiscale) ; pas su ⇒ « Pays pas su » en dernier ; argent jamais converti, « sur N ». Pas pour Vinted. Aucun mot de conseil.
- Audit : `scripts/audit-ebay-pays.cjs`, 6/6 mutations rouges.

## Programmation depuis « Nouvel article » (`src/ebay/programmationEbay.js`, `Ebay.jsx`, `PublierDeuxSites.jsx`)
- Frais vérifiés sur les pages officielles (23 déc.) : programmation GRATUITE sur ebay.fr (particuliers id=4822, pros id=4809), ebay.de (id=4822), ebay.com (id=4822, 4809). ebay.co.uk/.it/.es injoignables d'ici ⇒ pas su.
- Règle : frais « Schedule… » lus à 0 (vérification à blanc) ou site vérifié gratuit ⇒ eBay programme (15 min – 3 semaines) ; frais > 0 ou pas su ⇒ « Prévue », VRM publie à l'heure ; > 3 semaines ⇒ « Prévue », envoyée programmée quand elle entre dans la fenêtre.
- Suivi : « Programmée · 28 déc. 19:00 » (Modifier = `reprogrammer`, Annuler = `deprogrammer`) ; « Prévue · vers 19:00 » (Modifier, Publier maintenant, Annuler).
- ⚠️ LIMITE : les « Prévues » sont traitées par l'APP (onglet eBay ouvert, toutes les 5 min, `traiterPrevuesEbay`), pas encore par le serveur (Vercel gratuit sans horloge fine, pas de pg_cron). Pour Julien (ebay.fr, gratuit) le cas courant ≤ 3 semaines passe par eBay et ne dépend de rien. Reste à faire : une horloge serveur (pg_cron + route), à écrire puis valider — rien appliqué. Pas encore de push « en ligne ».
- Audit : `scripts/audit-ebay-programmation.cjs`, 6/6 mutations rouges.

## Pas fait / à vérifier
- Bancs 390 / 360×780 / 1512 et build vite : suspendus (machine saturée, consigne du coordinateur) — à lancer au feu vert.
- Inventaire « existe / manque / proposition » du parcours vendeur eBay : dans le rapport de la session.
