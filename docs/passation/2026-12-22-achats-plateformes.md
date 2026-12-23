# 22 déc. 2026 — Les achats de chaque plateforme : filtres en tuiles, logo du site, relier depuis l'achat, Kops dans le filtre

Branche `claude/achats-plateformes-22dec` (jamais fusionnée par l'agent). Demande de Julien : « pouvoir relier les achats de
chaque plateforme, dans l'application VRM, avec les filtres et cetera, bien faits » ; puis, sur la production : « c'est marqué
seulement Kops… ça me fait chier… mets ça dans le filtre, mieux ».

## Inventaire (ce qui existait déjà, réutilisé tel quel)

| site | lecture | où | identité pour relier |
|---|---|---|---|
| Vinted | liste des achats (extension) | `buys` (Comptabilite) | n° de transaction |
| Kops, V-Tools, Souk | `harvest_{uid}_achats_tiers_*` (extension) | achats Vinted marqués `outil` | n° de transaction Vinted |
| Leboncoin | `lbc_ventes.achats` (extension, `isSeller: false`) | `src/achats/AchatsSite.jsx` | `lbc:{txId}` |
| Vestiaire | `vc_achats` (extension, `ots/orders`) | `src/achats/AchatsSite.jsx` | `vc:{id}` |
| eBay | API officielle `GetMyeBayBuying` (60 j), `ebay_achats{suffixe}` | onglet eBay (`EbayAchats`) | `ebay:{OrderLineItemID}` |
| e-mails | reçus Vinted seulement | `api/_lib/email-html` | n° de transaction |

- **eBay reste HORS de l'écran Achats** : décision de Julien du 19 déc. (`SITES_HORS_ACHATS`, `audit-achats-sans-ebay`). Ses
  achats se relient depuis un article (feuille « Relier un achat », `achatsAutresPourRelier`). Rouvrir = retirer `'ebay'` de
  `SITES_HORS_ACHATS` (src/achats/sitesAchats.js).
- **Aucune lecture d'e-mail** de confirmation d'achat eBay, Leboncoin ou Vestiaire n'existe : rien inventé.
- Extension : **inchangée** (aucune version à monter).

## Ce qui est fait

1. **Filtres en tuiles** (`src/achats/filtresAchats.js`, règle pure ; `src/achats/FiltresTuilesAchats.jsx`) : Période (tout,
   7 j, 30 j, ce mois, 3 mois, cette année — mois et année au calendrier de Paris), Montant (< 30, 30–80, 80–150, ≥ 150,
   sans prix), Article relié (tous, à relier, relié). Les choix par défaut ne comptent pas ; « Tout effacer ». Un achat sans
   date, sans prix ou sans identité est écarté par un filtre actif et COMPTÉ (« 3 sans date »), jamais deviné. Retenu pour la
   session (`sessionStorage`). Téléphone : la feuille du « ⋯ » ; ordinateur : la touche « Filtres » de la barre d'outils.
2. **« Relié »** pour TOUS les sites, par identité seulement (`etatLiaison` lit `liensAchats`, la carte des liaisons existante) ;
   « À relier » = Vinted : la règle `achatLibreSerie` existante ; autres sites : arrivé (`finalises`), ni annulé ni retour.
3. **Logo du site** sur chaque rangée quand plusieurs sites sont montrés (`MarqueSite`).
4. **Relier DEPUIS un achat Leboncoin, Vestiaire** (et eBay depuis la feuille) : toucher l'achat ouvre la feuille « Relier »
   existante sur CET achat (`autreAchatDepuis`, retrouvé par `transaction_id`). Le prix posé est celui de la règle existante
   (`ecritureRelierAchatBrute`, `propositionPrixAchat`) ; un lot demande le prix de chaque article, jamais divisé ; une saisie
   n'est jamais écrasée.
5. **Kops dans le filtre** (correctif à part, commit `Achats : plus de « Seulement Kops » à part`) : la touche « Seulement
   Kops » est RETIRÉE ; Kops est une tuile de la rangée des sources (Vinted · Leboncoin · Vestiaire · Kops), son nombre publié
   par la vitrine (marque de lecture `outil`), hors de « Toutes » (un outil lit des achats Vinted, il n'en ajoute pas). Une
   source choisie sans aucun achat : une ligne le dit, avec le geste (`data-av-source-vide`).

6. **Au téléphone, les sources en tête des filtres** (feuille du « ⋯ ») : Vinted · Leboncoin · Vestiaire · Kops au-dessus de
   Période (avant : en bas de la feuille). Kops n'entre pas dans « un article sur deux sites compte pour chacun ».
7. **Frictions n° 4, 5, 14 du « regard revendeur »** (`2026-12-22-regard-revendeur.md`) : banc `scripts/bancs/achats-revendeur.cjs`
   (bases de Léa et Karim). Sur l'écran SERVI elles sont absentes (« Chercher » dans le premier écran, un seul chiffre
   « À retirer », aucune rangée collée à 390) ; elles venaient du DOM d'échafaudage des bancs (`vrm_banc_dom_ancien`, que la
   porte des bancs pose par défaut et que personne ne voit) — `DOM=ancien` les rejoue en rouge. ⚠️ Le banc regard-revendeur
   mesure ce DOM-là : ses autres frictions d'écran sont à revérifier sur l'écran servi. Trouvé à la place : un **morceau eBay
   monté dans Achats** (« En route · Je n'ai pas pu lire tes achats eBay ») malgré la décision du 19 déc. ⇒ retiré
   (`siteDansAchats` sur les sites reliés, `audit-achats-sans-ebay` S6, banc R6).

## Ce qui n'est PAS fait, et pourquoi

- **Porte d'offre « relier = 20 € seulement, 5/mois en gratuit »** demandée par le coordinateur : contredit
  `api/_lib/plan-regle.js` (« les achats ne sont JAMAIS limités dans une offre payante ») et la décision du 21 déc. qui a RETIRÉ
  le quota d'achats reliés du gratuit. Rien changé : à trancher par Julien.
- Les colis « à retirer » ne passent pas par les filtres (ce ne sont pas des tuiles d'achat).
- Les achats hors plateforme n'ont pas d'identité : sous « Article relié », ils sont « pas reconnus » (comptés).

## Vérifications

- `scripts/audit-achats-plateformes.cjs` : 24 verts ; `--prouve` : 7 mutations sur 7 tuées (titre, sans date, défauts comptés,
  annulé à relier, sans prix, vitrine, relier depuis) ; rouge sur l'arbre d'avant (d6b11350). 50 achats Leboncoin identiques et
  50 Vinted identiques : seul celui relié PAR IDENTITÉ est « relié ». 20 000 tuiles filtrées en quelques ms. Les mutations ne
  touchent plus jamais l'arbre (copie temporaire) — voir l'incident.
- `audit-achats-refonte` K2 réécrit (Kops = tuile des sources) ; banc `achats-kops-comptes` K1–K2 réécrits ; nouveau banc
  `scripts/bancs/achats-plateformes.cjs` (390 et 1512, clair et sombre).
- Incident : disque plein pendant une mutation en place ⇒ trois fichiers vidés et commités (4b7da83e6a), réparés dans
  e25ff4f4af depuis d6b11350. L'audit ne réécrit plus aucun fichier du dépôt.
