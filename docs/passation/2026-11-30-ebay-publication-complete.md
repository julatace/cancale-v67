# 30 nov. 2026 — eBay : publication complète, livraison gérée, retrait d'eBay app fermée (branche `claude/ebay-publication-complete`)

Julien (30 nov.), mot pour mot : « un vendeur professionnel puisse faire absolument tout ce qu'il désire sur VRM… la
publication donc avec toutes les catégories, avec absolument tout, je veux vraiment que ce soit eBay dans VRM… quand
une annonce est vendue sur Vinted, on la supprime des autres plateformes bien comme il faut… Pour eBay, je veux aussi
la gestion de la livraison… on doit mettre un montant de livraison et après la personne paye et c'est à nous de
commander le bordereau, si j'ai bien compris. Il faut vraiment pouvoir accompagner ça. »

Les ventes, messages, observateurs et notifications eBay sont un autre lot (`claude/ebay-complet-lecture`). Ce lot-ci :
la publication, la livraison, le retrait d'eBay quand l'article est vendu ailleurs. Aucune version d'extension.

## Ce qui existait déjà (lu avant de coder)
- **Publication** (`src/ecrans/Ebay.jsx` « Vendre un article », `api/ebay.js` `pubinfo` / `pubverify` / publier, réglages
  `src/ebay/parametres.js` + `api/_lib/ebay-parametres.js`) : catégorie suggérée par eBay (Taxonomy
  `get_category_suggestions`), caractéristiques de la catégorie (`get_item_aspects_for_category`), états permis
  (`get_item_condition_policies`), politiques du compte (Account API), photos, prix (garde de prix), quantité, SKU
  `VRM-{n°}`, vérification à blanc (`VerifyAddFixedPriceItem`), erreurs d'eBay traduites (`traduireErreur`), questions
  avant publication. Toutes catégories : rien n'est propre aux baskets (la catégorie vient d'eBay).
- **Livraison** (28 nov., `2026-11-28-ebay-livraison.md`) : colis eBay dans À envoyer, date limite lue, lien « étiquette »
  `/ship/single/{orderId}`, étiquette reçue par e-mail rangée et imprimée avec les autres, suivi lu, port « pour info ».
- **Retrait** : le retrait automatique d'eBay (`vrm_ebay_retrait_auto`, éteint par défaut) — **seulement VRM ouvert**
  (`passageRetraitEbayAuto`, app) ; la route d'e-mail ne faisait que sonner (`notifierDoubleVente`, « le retrait eBay
  automatique n'est JAMAIS lancé d'ici »). L'extension (`retirerpartout` 5.426) range eBay en « ebay » (Vinted) ou
  « à faire » (ailleurs) et ne retire rien d'eBay elle-même.

## Ce qui manquait, et ce qui est fait
### 1. Publication, toutes catégories
- `pubinfo` lisait les caractéristiques à la main : ni « conseillée » (`aspectUsage: RECOMMENDED`), ni plusieurs valeurs
  (`MULTI`), ni longueur max, et **80 valeurs au plus** (une bonne valeur au-delà passait pour absente). Il lit
  désormais par **LA** lecture partagée `lireAspects` (déjà celle de l'action `parametres`), 200 valeurs, et dit si la
  liste est **entière** (`complete`).
- `src/ebay/aspectsPublication.js` (pur) : `groupesAspects` (obligatoires · conseillées · le reste) et
  `validerAspects` — **avant tout appel à eBay** : obligatoire vide, valeur hors de la liste FERMÉE (seulement si la
  liste est entière : jamais « hors liste » sur une liste coupée), trop longue (borne d'eBay, 65 par défaut), plusieurs
  valeurs là où eBay n'en prend qu'une. Une valeur qui ne diffère que par les accents/la casse est **proposée**
  (« eBay écrit « Baskets » »), jamais posée seule. Branché dans `buildItem` : « Vérifier » et « Publier » s'arrêtent
  et disent laquelle (rien ne part).
- Formulaire : les obligatoires (✳) **et les conseillées** sont visibles d'emblée ; le reste sous « + Plus de
  caractéristiques ». Sous un champ fautif, la phrase.
- Erreurs d'eBay en clair : + **doublon** (code 21919067 / « duplicate »), **colis** (`ShippingPackageDetails`),
  **titre** — avec le geste. Les anciennes traductions tiennent.

### 2. Livraison — sa règle §2.8
Son compte est en livraison **gérée par eBay** : l'acheteur paie le port à eBay, eBay fournit le bordereau prépayé.
Donc VRM **ne pose aucun montant** (« on doit mettre un montant de livraison » : non, eBay le calcule d'après le colis) :
- À la publication (bloc « Prix & livraison » — visible : « Tu ne paies jamais le port. », le détail sous « Pourquoi ? »,
  §7 / `audit-textes-courts` — et confirmation « Publier ») : `livraisonPublication`
  (`api/_lib/ebay-livraison.js`) — « L'acheteur paie le port à eBay, d'après ton colis : 1200 g, 35 × 24 × 13 cm. »
  (ou « d'après le colis réglé chez eBay » si le colis est éteint). Jamais « gratuit », jamais un montant inventé.
  « Pourquoi ? » : **« L'acheteur paie le port à eBay ; eBay te donne le bordereau prépayé ; VRM te l'imprime. »**
- Après la vente : le geste s'appelle **« Bordereau eBay »** (5 langues) avec le même « Pourquoi ? ». Il ouvre la page
  d'expédition de CETTE commande sur eBay (`/ship/single/{orderId}`) ; si eBay envoie l'étiquette par e-mail, elle
  est déjà dans « Imprimer N bordereaux » (28 nov.).
- **Par l'API ? NON** : il n'existe pas d'appel public qui rende l'étiquette d'une livraison gérée déjà payée par
  l'acheteur sans en ACHETER une (API Logistics : `create_from_shipping_quote` achète ; `download_label_file` ne sert
  que les étiquettes achetées par l'API). Le lien direct reste donc le chemin, et l'API Logistics reste refusée par
  `fetchAvecDelai` (K14 gelé). Le suivi est lu ensuite (28 nov., `shipping_fulfillment`).

### 3. Vendue ailleurs ⇒ retirée d'eBay, même VRM fermé
`api/_lib/ebay-retrait-serveur.js` + `retirerDEbayServeur` (api/email-inbound.js), appelé **avant** la notification
double vente (qui dit alors « retirée d'eBay ») sur : le **bordereau** Vinted, l'e-mail « **vendu** » Vinted, la
**vente Vestiaire**. Gardes (au moins celles de la route `retirer` en mode `auto`) :
1. réglage `vrm_ebay_retrait_auto` relu chez CE vendeur (pas su ⇒ rien ; éteint ⇒ rien) ; quarantaine ⇒ rien ;
2. vente **prouvée** : Vinted — la transaction captée (`harvest_{uid}_txn_{tx}`, `meta->>status_title` non vide, ni
   annulée/remboursée/échouée par `classifyOrderStatus`) ; Vestiaire — l'e-mail de vente rangé, N° par identité ;
3. **identité** : l'`item_id` de CETTE transaction ⇒ la fiche ⇒ son N°, porté par UNE fiche ; le N° du titre doit
   être le même (jamais par titre ; 50 paires identiques ⇒ la bonne seule) ;
4. UNE annonce eBay active porte ce N° (`annoncesEbayParNumero`, qui rend maintenant aussi sa ligne = son compte) ;
5. `GetItem` : SKU relu = ce N° (013 compris), annonce encore active, mise en ligne AVANT la vente ;
6. `EndFixedPriceItem` (motif « plus disponible »), sortie de `ebay_listings{_clé}`, journal `ebay_retraits_auto{_clé}`
   avec `par: 'serveur'`.
Tout ce qui n'a pas pu partir va dans **`ebay_retraits_echecs`** (une ligne par vendeur, 50 derniers, une fois par
N°/annonce/raison). **Visible** : eBay → Annonces, groupe « Vendues ailleurs, retirées d'eBay » : « N°37 retirée
d'eBay ✓ · Vendue sur Vinted · retirée app fermée · date » ; un échec : sa raison + son geste (« Reconnecte eBay, puis
retire-la dans Annonces », « eBay n'a pas dit si c'est fait : regarde sur eBay »…).
**Vente annulée ensuite** : une annonce eBay terminée ne revient pas d'elle-même (eBay en crée une NOUVELLE à la
remise en vente) ; la règle existante reste : « Remettre en vente » (eBay → Inactives), sur SON clic.
**Leboncoin** : aucun e-mail de vente Leboncoin n'arrive au serveur ; sa vente se voit par l'extension puis l'app
(`src/retraitAilleurs.js`, VRM ouvert) — inchangé.

## Preuves
- `scripts/audit-ebay-publication-complete.cjs` : **61 verts**. Quatre catégories (baskets 15709, t-shirt 15687, livre
  261186, smartphone 9355 avec une liste de 251 marques coupée), validation, erreurs, livraison (5 langues sans
  « gratuit »), retrait serveur (20 scénarios : nominal, éteint, pas su, remboursée, 50 identiques, N° sur deux fiches,
  deux annonces, SKU changé, publiée après la vente, déjà terminée, eBay muet, refus, jeton, dédoublonnage) **et la
  VRAIE route d'e-mail** contre une fausse base PostgREST (projections réelles `meta->>item_id`, `data->items`, réglage)
  — R21 à R25.
- **Sur `origin/main`** (arbre `git archive`, audit copié dedans) : **12 rouges**.
- **Mutations** (chacune rouge) : `hors-liste` 4, `coupee` 2, `gratuite` 2, `identite` 1, `preuve` 2, `sku` 1,
  `apres` 1, `eteint` 2, `ordre` 1, `echec` 6.
- Banc `scripts/bancs/ebay-publication-complete.cjs` (vrai `dist/`, 390 tactile et 1512, clair et sombre : **28 verts**) :
  chemin de Julien (Annonces → filtre eBay → « Écran eBay »), catégorie « T-shirts » (2 obligatoires + 2 conseillées
  visibles, « Matière » sous « Plus »), « noir » hors liste ⇒ phrase sous le champ et AUCUN `pubverify` envoyé, « Tu ne
  paies jamais le port. » posée, la ligne de livraison et la phrase de Julien dans la feuille « Pourquoi ? », « retirée d'eBay ✓ » et
  l'échec avec son geste. Captures regardées. ⚠️ Le banc `ebay-form.cjs` d'avant est rouge sur `main` aussi (il
  attend `?tab=annonces&site=ebay`, que la coque ne fige plus sur eBay depuis le 20 nov.) : hors de ce lot.
- Audits verts : tous les `audit-*ebay*` (27), identite, vocabulaire-article, garde-prix, coherence, fonctions-api (12),
  traduction, quoi-de-neuf, icones, boutons ; `node --test scripts/tests/*.test.mjs` 596/597 (0 échec) ;
  `python3 scripts/tests/*.py` 4/4 ; `vite build` vert.

## À MESURER sur son vrai compte (rien de réel en base : 0 commande eBay, aucune réponse Taxonomy rangée)
1. **Une vraie publication** dans une catégorie autre que baskets : les champs « conseillée » apparaissent-ils comme
   sur eBay ? Une valeur refusée par la validation l'aurait-elle été par eBay ? (`aspectUsage`, `aspectMaxLength`
   viennent de la documentation Taxonomy v1.)
2. **Le code 21919067** (annonce en double) et la forme du message colis : non vus sur son compte.
3. **Une vraie vente Vinted d'un article aussi sur eBay, réglage allumé** : la ligne `harvest_{uid}_txn_{tx}` est-elle
   déjà captée quand le bordereau arrive ? Si non, l'échec « vente pas encore prouvée » s'affiche et l'app retire à
   l'ouverture (comme avant). Le journal doit montrer « retirée app fermée ».
4. `GetItem` : `ListingDetails/StartTime` et `SellingStatus/ListingStatus` lus par balise (forme Trading documentée).
5. **Le bordereau eBay** : `/ship/single/{orderId}` ouvre-t-il bien la page d'expédition (28 nov., toujours non mesuré).

## Gestes de Julien
- Rien à installer (pas d'extension). Pour le retrait app fermée : eBay → Annonces → Réglages eBay → « Retrait
  automatique » allumé (il l'est déjà chez lui, selon CLAUDE.md §9).
- À la première vraie vente croisée : regarder eBay → Annonces, « Vendues ailleurs, retirées d'eBay ».
