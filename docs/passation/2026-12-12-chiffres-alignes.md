# 12 déc. — « chiffres-alignes » (branche `claude/chiffres-alignes-12dec`)

Une revue extérieure a trouvé cinq chiffres qui ne suivaient pas la même règle d'un écran à l'autre (§5 « Les chiffres » :
une notion, une règle, un propriétaire). Rien de visible n'est redessiné : si un nombre change à l'écran, c'est le but.
Preuve : `node scripts/audit-chiffres-alignes.cjs` (34 contrôles ; **33 rouges** sur `073bcac172`, l'arbre d'avant extrait
par `git archive` ; `--prouve` : **13/13 mutations rouges**).

## 1. Le compte PERSONNEL sort de TOUS les totaux (P)

**La règle écrite** (`src/rolesComptes.js`, 20 nov.) : un compte personnel n'entre dans aucun total « exactement comme un
compte écarté » ; ses ventes restent dans les LISTES. Ma journée, le widget, le bilan de la semaine (serveur, 21 nov.),
l'écran Ventes et le bénéfice (30 nov.) l'appliquaient déjà à Vendu ET Reçu. **La doc et Ma journée sont d'accord** ; seule
la phrase d'en-tête de `rolesComptes.js` (« seuls les TOTAUX déclarés ») était plus étroite que ce que le code et la passation
du 21 nov. faisaient : elle dit maintenant « tous les totaux et statistiques de ventes et d'achats ».

**La règle unique** : `comptesHorsTotauxLus(load)` (écartés + personnels) et `CLES_HORS_TOTAUX` (les deux clés synchronisées,
pour se relire quand le rôle change). Appliquée là où un total lisait `vinted_accounts_hidden` seul :

| écran | ce qui change |
|---|---|
| Statistiques (coque, `liveStats`) | CA finalisé, nombre de ventes, en cours, CA par compte (`comptesCa`), CA par jour/mois |
| Statistiques (`useCompteEcarte`, `StatsDetaillees`) | rythme par compte, Boost, Offres, taux d'annulation |
| Répartitions des ventes | sans le compte personnel |
| Argent : « Comptes · N » (ordinateur et Mois), DAC7 par compte, porte-monnaie par compte, rapport du mois (en-tête) | le compte personnel compté « hors » comme un écarté |
| Registre des achats, export comptable, justificatifs du mois | les achats du compte personnel dehors |
| Repères de prix eBay (achats) | moyennes/médianes sans ses ventes personnelles |

**Restent inchangés exprès** (listes, pas des totaux — « un colis caché est un colis perdu ») : Ventes « Toutes »
(`VentesToutes.jsx`), colis, annonces, recherche, état des comptes, « vendu en main propre », santé des comptes.

## 2. Argent « Vendu et reçu » = Vendu d'Aujourd'hui (E)

`ventesFaites` reçoit partout la même entrée `importees` : `importeesVendu(useVentesEmailSites(...))` (App.jsx) — ventes
importées + ventes Leboncoin / eBay / Vestiaire connues PAR E-MAIL. Argent ne passait que les importées. Le REÇU
(`ventesDeclarables`, daté au versement) ne les voit toujours jamais.

## 3. Statistiques au versement (V)

La boucle de la coque (« Finalisé sur Vinted », vente moyenne, en cours par compte, CA par jour) lit
`ventesAuVersement(sold.items, versements)` — la carte `fetchVersementsVinted`, lancée en parallèle du porte-monnaie. Une
vente versée que la liste dit encore « en cours » ou « retour » est finalisée, comme sur Ventes et Argent. Versements pas sus
⇒ la liste seule (rien de deviné).

## 4. Prix du marché (M)

`classifyOrderStatus(o.status)==='completed'` au lieu de `/finalis/i` : les ventes des comptes en anglais (« Order completed
successfully ») entrent dans le prix du marché.

## 5. Les achats : UNE population, UN coût (A) — la règle énoncée

`src/achatsRetenus.js` (module pur ; le COÛT vit dans `src/prixAchatPropose.js`, sans import, que `registres.js` lit et que
`achatsRetenus.js` réexporte — des audits copient `registres.js` seul dans un dossier) :
- **population** (`achatsRetenus`, `achatHorsComptes`) : les achats captés − ceux dont la transaction est AUSSI une de SES
  ventes (transfert entre ses comptes, identité) − ceux qu'il a masqués + les achats IMPORTÉS (fichier, Kops, VTools,
  `fusionAchatsImportes`) qu'aucun capté ne porte. Ses ventes pas sues ⇒ aucun transfert écarté, et le registre le NOMME
  (« ventes (transferts entre tes comptes) » dans ce qui manque).
- **coût** (`montantAchat`, `coutAchatRetenu`) : le REÇU juste de CET achat (e-mail de Vinted par SON n°, sinon le total de la
  ligne importée, `ventilationImport`) > les prix SAISIS des fiches reliées par SON clic (jamais un prix d'achat en gros) >
  l'article seul ; rien ⇒ `null` (« prix pas lu »). Annulé / remboursé = 0 ; partiel = le reste.

Qui la lit : l'écran Achats (chargement : `achatHorsComptes`, `achatsRetenus`) ; « Dépensé du mois » (carte, case
« Dépensé », vitrine) et `vrm_achats_jours` / `vrm_achats_releve` par `coutAchatLu` (avant : l'article seul, protection et
port oubliés) ; le registre des achats et l'export comptable (`lireAchatsRegistre` → `achatsRetenus` ; `registreDesAchats` →
`montantAchat` ; le reçu d'un achat importé, `ventilationImport`, est donné par l'appelant : `registreAchatsDe`,
`ventilationDe(tx, o)`). Un achat importé SANS ligne de reçu détaillée ne fait pas planter : `montantAchat` accepte une
ventilation sans `lignes` (le total importé).

Le « Prix médian » d'Achats reste au prix de l'article (« par article »).

## 6. Bancs

- `coherence-donnees.cjs` : le piège « vente remboursée » (« Not sent. Buyer refunded. ») est désormais LU par la règle
  (`statutFr` ⇒ « Remboursement effectué ») : la garde `etat-contredit` n'avait plus rien à attraper. Nouveau piège : un état
  qu'aucune langue ne traduit (« Sale voided by Vinted. ») avec `transaction_user_status: failed` — une vraie contradiction.
  Le banc attend aussi la CONCLUSION de la garde (les trois clés, au plus 30 s) et les rangées de Paramètres VUES avant de
  les toucher : un délai fixe de 4 s le rendait rouge au hasard sous charge (« a-envoyer » manquant, « 0 visible »).
  Preuve : avec l'ancien piège, K2 est rouge (« manquent : etat-contredit »).
- `_compta.cjs` (`allerSegment`, utilisé par `urssaf.cjs` et les bancs compta) : attend le temps demandé (25 s) au lieu
  d'un plafond de 6 s — sous charge, Argent se montait après 6 s, « Déclarer » n'était jamais touché et `urssaf.cjs`
  jugeait le Résumé (« introuvable dans le rendu », rouge aussi sur l'arbre d'avant, vert en CI qui est rapide).
- `argent.cjs` : dispositions v4 (maquettes du 9 déc.) — à 1512, Reçu · Bénéfice sur une ligne et l'URSSAF dessous ;
  à 390, « Vendu » grand par sa LARGEUR (la tuile Reçu, avec sa note, peut être plus haute) ; Statistiques et Factures
  sont des pages d'Argent avec leur grand titre au téléphone (le segment actif est toujours vérifié).
- `chiffres-croises.cjs` : l'échéance URSSAF vit dans « Déclarer » (le banc y va et EXIGE `data-echeance-ca` — avant,
  absent, A était vert sans rien lire), son rythme est CHOISI (`vinted_urssaf_freq`, sinon rien ne se calcule en v4) ;
  l'écran Ventes v4 n'affiche plus ni carte du mois ni « Analyse » : VENDU du mois recoupé Argent = Statistiques =
  Comptabilité = attendu, BÉNÉFICE Statistiques = Comptabilité = attendu ; le faux serveur sert enfin les lectures
  GROUPÉES de l'app (`id=in.(…)`, `or=(id.eq.…)`) — la vente Leboncoin (réf VRM-7) n'arrivait jamais (E3/E4 rouges
  sur l'arbre d'avant aussi).
- audits suivis : `audit-relier-retires` (D12 et la mutation `depense-brute` visent `coutAchatLu` dans Comptabilite.jsx),
  `audit-achats-export` (copie `achatsRetenus.js`, `importAchatsCsv.js`, `kopsEtats.js` dans son dossier de modules),
  `audit-import-achats-csv` (W4), `audit-import-autre-outil` (`importeesVendu`), `audit-personnel-serveur`,
  `audit-robustesse-donnees` (`achatHorsComptes`), `audit-vague3-ecrans` (`CLES_HORS_TOTAUX`).

Preuve de `scripts/audit-chiffres-alignes.cjs` : 35 ✅ sur ce code ; copié dans l'arbre d'avant (`git archive 073bcac172`) :
2 ✅ · 34 ❌ ; `--prouve` : 13/13 mutations attrapées.

## 7. État des bancs à la fin de la session

Lancés UN À LA FOIS par `scripts/lancer-bancs.cjs` (BANCS_PARALLELE=1), machine partagée (charge 20 à 28) :
`coherence-donnees` 41 OK (195 s), `argent` 268 verts (483 s), `chiffres-croises` 48 verts (276 s), `urssaf` OK (18 s) —
chacun vert deux fois de suite. `coherence-donnees` et `chiffres-croises` entrent en CI bloquante (`verifier.yml`,
parts 1 et 3 ; `DUREES_CI`) et y sont verts (PR #2015 : 198 s et 128 s) ; `python3 -I scripts/ci-controles.py --diff
origin/main` : trois contrôles ajoutés (`audit-chiffres-alignes` et ces deux bancs), aucun retiré.

⚠️ `argent` reste HORS CI : vert dans le conteneur, mais sur le runner GitHub N4 rougit à 390 px (6 fois) —
`{"coupe":1,"stats":true,"on":"stats","h1":"Statistiques"}` : UN segment de la barre d'Argent est coupé quand Vendu
ouvre Statistiques (polices du runner). C'est un vrai défaut d'affichage (texte tronqué), pas une fragilité du banc :
à corriger dans la barre (`[data-argent-nav]`) avant de mettre le banc en CI, sans affaiblir N4.

Captures avant/après (sombre, 390 et 1512, base de démonstration des bancs avec le 2e compte posé « personnel ») :
hors du dépôt (dossier de travail de la session). Seul chiffre changé sur cette base : la ligne « paires » de Comparer
(Statistiques, 1512) passe de 84 à 72 — les articles du compte personnel ne sont plus comptés. Aucun changement de mise
en page.

## Geste de Julien

Aucun.
