# 1er déc. 2026 — lot « achats-suivi-complet » : tous les transporteurs, le retour puis l'argent, les points relais

Julien :
- « Dans les achats, il n'y a pas tous les transporteurs. Je veux vraiment tous les transporteurs pour chaque annonce. »
- « Il y a une paire que je ne suis pas allé chercher : fais vraiment le suivi du retour, ainsi que de l'argent dont je vais
  me faire rembourser. »
- « Pour les points relais (ex. Maison de la Presse), je veux le pourcentage de colis qui arrivent là-bas, le nombre de colis
  par point relais, le temps qu'ils mettent à arriver… des statistiques. Fais des choses bien et carrées. »

## 1. Mesure (base de production, LECTURE SEULE, projections scalaires, nombres seulement)

| quoi | nombre |
|---|---|
| achats lus (`harvest_{uid}_orders_purchased`, toutes lignes) | 3 352 (2 581 non annulés) ; octobre 94 et novembre 60 non annulés |
| … avec leur ligne de suivi Vinted `harvest_{uid}_suivi_{tx}` | 50 (aucune avant octobre ; 21 en novembre, 29 en octobre) |
| … ligne de suivi au transporteur écrit | 33 ; codes écrits : `MONDIAL` 21, `PRO-CARRIER` 7, `CHRONOPOST` 3, `BRT-SHOP-IT` 1, `SEUR-SHOP-ES` 1 ; vide 19 (dont 14 dont le n° a une ligne `transp_` qui a répondu : Vinted Go, Mondial Relay, Chronopost) |
| … avec SA transaction lue `harvest_{uid}_txn_{tx}` | 42 ; la transaction d'un achat ne NOMME PAS le transporteur (`shipment` = id, status, status_title, status_updated_at) |
| … avec l'e-mail Vinted relié par SA conversation | 77 (porte le point, jamais le transporteur ni le n°) |
| porte-monnaie Vinted relevé (`harvest_{uid}_billing.invoice_lines`) | 1 ligne (août) : ne prouve aucun remboursement |
| e-mails « … a été remboursée » (`email_rembachat_{tx}`) | 13, dont 7 avec la date ESTIMÉE d'arrivée de l'argent ; 4 sur des achats lus |
| le colis pas retiré de Julien | « Mes commandes » dit « Transaction finalisée », SA transaction dit 430 (suspendue) et son expédition « Commande non réclamée - Retournée à l'expéditeur.rice » ; aucun e-mail de remboursement encore |

**Causes** (« pas tous les transporteurs ») : (1) les codes de trajet Vinted `BRT-SHOP-IT` et `SEUR-SHOP-ES` n'étaient connus de
personne (aucun logo ⇒ le tableau d'Achats, qui exigeait une clé connue, écrivait « — ») ; (2) `PRO-CARRIER` (un colis confié à
un transporteur « pro » à l'étranger, n° postaux S10 « CP…IE ») était recopié tel quel comme un nom ; (3) un achat sans AUCUNE
source (pas de n° lu, ou pas encore expédié) ne disait RIEN sur sa rangée, et le tableau mettait « — ». Le transporteur de
2 531 achats non annulés d'avant octobre n'a jamais été lu (l'extension ne lisait pas le suivi des achats) : il ne se devine pas.

## 2. Ce qui change

- **Le transporteur de chaque achat — `src/transporteurAchat.js`** (une règle, par identité) : la règle commune
  `transporteurDuColis` sur SON n° (le transporteur qui a répondu, ce que la plateforme écrit pour CET achat — ligne de suivi
  Vinted, colis de SA transaction ou SA conversation —, l'e-mail du même n°, la forme du n°). Rien ⇒ « Transporteur pas encore
  dit » (pictogramme neutre) et SA raison (`pas-expedie` · `suivi-pas-lu` · `muet`). Tableau d'Achats (ordinateur), rangée du
  téléphone et publication des statistiques lisent cette règle.
- **`src/transporteursVisuels.js`** : BRT et SEUR (mot-symbole noir sur blanc : le rouge de BRT est réservé au doublon de N°) ;
  `DECLARE_GENERIQUE` (« autre », « PRO-CARRIER ») n'est jamais un nom — le pays lu dans le n° le dit (« Colis international
  (Irlande) »).
- **Le retour puis l'argent — `src/argentARevenir.js`** : `suiviRetourAchat` (LA règle `etatColisNonRetire` + LA règle du coût
  `coutAchatNet`) : retourné · remboursé en partie · remboursé, ce qu'il a payé, ce qui doit revenir, la date du départ du point
  (transporteur, sinon SA transaction), du remboursement (e-mail) et l'arrivée prévue de l'argent (écrite dans l'e-mail).
  `argentARevenir` : le total sur ce qui est SU, « au moins » et « N prix pas lus » sinon ; aucun montant su ⇒ « — ».
  - Achats : carte **« Argent à revenir »** (`src/natif/ecrans/ArgentARevenir.jsx`) — une rangée par colis, trois étapes (au
    point · reparti · remboursé) cochées sur leur preuve ; toute la rangée ouvre la conversation de LA commande.
  - Argent : la tuile « Argent à revenir » (publiée par Achats sur cet appareil, `vrm_argent_a_revenir`) ; toucher ouvre Achats.
- **Les points relais — `src/statsPointsRelais.js`** : par IDENTITÉ — l'identifiant du point chez SON transporteur (`pointId`
  Vinted Go, `horairesPoint` Mondial Relay) ou l'ADRESSE lue (n° + rue + code postal, sinon + ville) ; une adresse portée aussi
  par l'identifiant d'un seul point rejoint ce point ; JAMAIS le nom seul (« Maison de la Presse » dans deux villes = deux
  points ; un nom sans adresse = « sans point lu », compté et dit). Par point : colis, part de TOUS les colis du filtre,
  acheminement (expédition lue → arrivée au point lue) et retrait (arrivée → retrait), médiane ET moyenne « sur N » (moins de 3
  mesures ⇒ « — »), pas retirés (nombre, part). Répartition des temps d'acheminement en 7 classes. Filtres : période (30 j ·
  90 j · 4 mois — la publication garde 120 j), transporteur, compte. Lien « Ouvrir sur la carte » (Plans / Google Maps).
  - `ligneAchat` (src/statsTransporteurs.js) porte désormais `pid`, `padr`, `pn`, `pa`, `pc`, `pv`, `cpt` (la publication ne
    garde jamais titre, n° ni montant) ; le non réclamé lit aussi SA transaction.
  - Achats → **« Points relais »** (rangée repliable, gardée ouverte sur cet appareil) et Statistiques → Transporteurs (même
    section, `src/natif/ecrans/PointsRelais.jsx`). Graphiques (skill dataviz) : liste classée en barres (une série, une teinte
    neutre, nombre et part écrits à droite, infobulle) et histogramme des temps (un tableau caché sert de vue table).
- Textes : `src/i18n/langues/{fr,en,es,it,de}/achatsSuiviComplet.js` ; « Quoi de neuf » `achats-points-relais`.

## 3. Preuves

- `scripts/audit-achats-suivi-complet.cjs` : **50 verts** (C transporteurs, R retour/argent sur la forme réelle passée par
  `avecRemboursements`, P points relais sur 14 colis comptés À LA MAIN — classement 5·3·2·1, parts 38,5/23,1/15,4/7,7 %,
  médianes/moyennes, répartition 0,4,3,2,1,0,1, filtres —, L publication, B branchement) ; `--prouve` **15/15** mutations.
  Sur origin/main : les modules n'existent pas, et `transporteurDuColis` y rend `{cle:null, nom:"BRT-SHOP-IT"}`,
  `"SEUR-SHOP-ES"`, `"PRO-CARRIER"` (exécuté).
- Banc `scripts/bancs/achats-suivi-complet.cjs` (formes réelles, valeurs inventées, 1512 et 390, clair et sombre) : voir la PR
  (vert après, rouge sur le build d'avant).
- Audits voisins verts : colis-non-retire, relier-retires, identite, variables, boutons, logos-bordereaux,
  transporteurs-parfaits, transporteur-connu, statuts, coherence, couleurs-anciens-ecrans, fonctions-api, rouge-doublon,
  violet, francais-differe, traduction, quoi-de-neuf, icones, tdz.

## 4. Limites

- Les achats d'avant octobre n'ont aucune source de transporteur : « pas encore dit » (raison `suivi-pas-lu`), jamais deviné.
  La lecture du suivi des achats FINALISÉS jamais lus reste un manque de l'EXTENSION (passation du 29 nov. §3).
- Les points relais ne comptent que la fenêtre publiée (120 jours) et les colis dont le point est lu par le transporteur ou
  écrit par Vinted sur le suivi ; l'e-mail Vinted relié par la conversation (point sans adresse structurée) n'entre pas dans
  l'identité (le nom seul ne suffit pas).
- Le remboursement vu seulement sur la banque, ou dans un porte-monnaie Vinted non relevé, n'est pas lu.

Geste de Julien : aucun.
