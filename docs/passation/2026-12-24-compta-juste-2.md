# 24 déc. 2026 · Compta juste (2) — propositions 151, 154, 157, 160, 162, 163, 164, 165 (166 préparé)

Branche `claude/compta-juste-2-24dec` (depuis `claude/compta-juste-24dec`, tête bcbc9d454). Audit :
`node scripts/audit-compta-juste-2.cjs --prouve` — 94 contrôles EXÉCUTÉS, 18 mutations rouges (chacune pour la bonne raison,
le premier ❌ est imprimé), 35 rouges sur l'arbre d'avant (bcbc9d454).

## Fait
- **151 · sortie de stock sans vente** (`src/sortieSansVente.js`) : fiche de l'article → « Compta de l'article » → « Sortir sans
  vente » (perdu · volé · gardé pour moi · donné · jeté), SON toucher, par SON N° (`vrm_sorties_sans_vente`, SYNC_KEYS, geste
  annulable). Refusé si l'article est VENDU (`vrm_stock_vendus`) ou si la preuve n'est pas publiée (« pas su »). La perte = son
  prix d'achat SAISI (`achatDuNumeroLu`), lu au calcul, « — » sans prix. Sorti ⇒ hors de la valeur du stock publiée
  (`valeurDuStock`, donc « l'argent qui dort ») et de l'inventaire au 31 décembre. « Annuler la sortie » le remet.
  ⚠️ Pas fait : la colonne « destination » du livre de police, la case du Stock 2D libérée à l'écran, un total des pertes de
  l'année dans Argent (`pertesSorties` existe et est audité, aucun écran ne l'affiche encore).
- **154 · tarifs datés des abonnements** (`src/tarifsAbonnements.js`) : Comptabilité → Abonnements → « Nouveau prix » (montant
  + mois de départ). `tarifs: [{ depuis, montant }]` dans `vrm_compta.abonnements` (aucune clé neuve) ; `chargeAbonnement` et
  `comptaChargesAnnee` comptent chaque échéance à SON tarif ; sans tarifs, le tarif actuel (comme avant). ⚠️ L'export
  comptable dit toujours « au tarif actuel » pour les abonnements (texte de `exportComptable.js` inchangé) ; les coûts fixes sans
  date (ancienne forme) ne sont pas datés.
- **157 · charges face aux 71 %** (`src/abattementCharges.js`, carte sous « Ta déclaration de revenus », micro seulement) :
  achats reliés + frais notés + dépenses de l'année / CA du relevé. Une vente sans prix d'achat ⇒ « au moins » ; ≥ 71 % sûr ⇒
  « Plus que les 71 % … Parles-en à un comptable » ; sous 71 % avec un manque ⇒ « pas assez de prix d'achat pour conclure ».
  À titre d'information. Source : CGI art. 50-0, 1 (71 % ventes de marchandises) et notice 2042-C-PRO relue le 29 oct.
  (src/microEntreprise.js) ; le minimum de 305 € n'est pas utilisé. **À relire sur legifrance** (pas joignable ici).
  Approximation dite : eBay et Vestiaire entrent pour l'argent reçu (frais déjà retirés), comme dans le relevé.
- **160 · journal du prix d'achat** (`src/journalPrixAchat.js`, `vrm_prix_achat_journal`, append-only, 400 lignes au plus (les plus anciennes sortent : il voyage sur `main`)) :
  `save` note chaque prix qui change dans `vinted_annonce_numeros`, `vinted_sale_overrides`, `vinted_buyprice_by_num`
  (avant → après, date, appareil iPhone/Mac/…, « du reçu » si CETTE écriture a posé la source, sinon « tapé »). Fiche →
  « Historique du prix d'achat » (5 dernières) → « Revenir à 40,00 € » = SON geste (repose l'ancien comme une saisie, noté).
  ⚠️ Le journal commence le 24 déc. 2026 : rien avant. Le journal vit sur `main` (taille surveillée par le plafond).
- **162 · coût des retours en euros** (`src/coutRetours.js`, carte en tête de Retours et litiges) : non revenus (remboursés,
  pas reçus depuis 45 j) au prix d'achat SAISI par SON N° ; revenus et remis en stock comptés (aucune perte) ; « rendu aux
  acheteurs » = prix de vente lu (dit à part, déjà hors CA) ; frais de retour : **aucune source lue aujourd'hui** ⇒ « — (pas
  lus) ». Mois = date du retour lue, sinon de la réception ; sans date ⇒ « au moins ».
- **163 · moyen de paiement des achats** (`src/moyenPaiementAchat.js`) : MESURÉ en lecture seule sur ses reçus
  (`email_achat_*`) : « Mode de paiement* le porte-monnaie Vinted (6,20 €) » (31), « MasterCard, ****0275 (20,90 €) »,
  « Porte-monnaie Vinted (2,77 €) MasterCard, ****4203 ⏎(20,35 €) » (mixte). Somme juste au centime sur « Montant payé » sinon
  « pas su » ; le n° de carte n'est pas gardé. Le registre (et donc le livre de police, l'export) dit « Porte-monnaie Vinted »,
  « Carte (paiement Vinted) », « Porte-monnaie Vinted et carte » ; le rapprochement ne propose JAMAIS un achat tout au
  porte-monnaie (compté « jamais sur ton relevé ») et cherche un mixte sur SA part carte. ⚠️ Les libellés du registre restent en
  français (le registre est un document exporté en français, comme « Paiement Vinted » avant).
- **164 · douane / TVA d'import** (`src/douaneAchat.js`) : fiche → « Ajouter douane et TVA d'import » (deux montants tapés,
  `douaneDroits`, `douaneTva` sur la fiche). Ajoutés au coût de revient du relevé et du bénéfice (`achatDe`, Ventes) SEULEMENT
  s'ils sont saisis ; illisible ⇒ coût « pas su ». ⚠️ Pas fait : la lecture de l'e-mail du transporteur reliée par le n° de
  suivi (demande une branche dans `api/email-inbound.js` et une mesure des e-mails de droits de douane : à mesurer d'abord).
- **165 · vente « affaire personnelle »** (`src/ventePersonnelle.js`, `vrm_ventes_perso`) : fiche ouverte depuis une vente
  VINTED → « Affaire personnelle » (confirmé) / « Remettre dans l'activité ». `ventesDeclarables` (App.jsx, miroir
  `api/_lib/ventes-regle.js` refabriqué par `audit-bilan-semaine.cjs --recopie`, 62 ✓) reçoit `perso` et la sort des lignes et
  des « à dater », rendue à part (`personnelles`) ; les cinq lectures du CA déclaré de l'app la passent (donc URSSAF publiée,
  registres, exports). Déclarer le DIT (« 2 ventes personnelles hors de ton CA »). ⚠️ Le bilan de la semaine du serveur (reçu
  de la semaine) ne la retire pas (l'argent est bien reçu) ; le rappel URSSAF serveur lit la ligne publiée par l'app (donc
  juste). Le bouton n'existe que pour Vinted (les autres sites n'ont pas de n° dans la ligne de la fiche) : la règle accepte
  déjà `lbc:`, `ebay:`, `vestiaire:`. Le droit n'est pas tranché ici : « à vérifier avec un comptable » est écrit.

## 166 · lecture du rapport DAC7 — NON FAIT (demande l'extension), ce qu'il faudrait au train extension
- Mesurer d'abord (lecture seule, sur SA session, sans requête en plus) la forme des pages fiscales du porte-monnaie Vinted
  quand IL les ouvre : adresse de la page, requête(s) que la page fait elle-même (ex. le rapport DAC7 annuel), champs (année,
  nombre de transactions, montant total brut, frais, par trimestre ?), devise, compte de l'onglet.
- Capturer dans `inject.js`/`content.js` comme les autres lectures « en passant » (aucune requête de VRM, budget de lecture),
  ranger une ligne dédiée `harvest_{uid}_dac7_{annee}` (jamais `main`), `capturedAt`, compte de l'onglet (`garde`).
- Capacité `EXT_CAPACITES` neuve (ex. `dac7lu`, version d'arrivée), `extSait` trois états ; l'app (`src/dac7Comptes.js`)
  compare au CA de VRM de la même année et des mêmes comptes : écart NOMMÉ (« Vinted déclare 4 210 €, VRM compte 4 050 € :
  160 € d'écart »), « pas su » si la page n'a jamais été ouverte (« ouvre la page fiscale de ton porte-monnaie »).
- Monter la version de l'extension, zip un seul dossier, audits `audit-extension-zip`, `audit-coherence`.

## Vérifications
- Lancés (un à la fois), tous verts : `audit-compta-juste-2 --prouve` (94 ✓, 18/18 mutations), `audit-bilan-semaine` (62 ✓,
  après `--recopie`), `audit-compta-juste` (68 ✓), `audit-quoi-de-neuf`, `audit-registres` (64), `audit-achats-export` (58),
  `audit-dac7-comptes` (43), `audit-livre-police`, `audit-livre-registre`, `audit-inventaire-annuel`, `audit-banque`,
  `audit-urssaf`, `audit-urssaf-precompte`, `audit-compta-donnees`, `audit-compta-estimation`, `audit-vrai-benefice`,
  `audit-retours-litiges(-cas)`, `audit-traduction` (+ `-appels`, `-formats`), `audit-textes-courts`, `audit-article-pas-paire`,
  `audit-vocabulaire-article`, `audit-achats-sourcing`, `audit-chiffres-alignes`, `audit-export-zip`, `audit-relier-retires`,
  `audit-tout-compter`, `audit-fiabilite`, `audit-envoi-paresseux`, `audit-cloture-annee`, `audit-confort-securite`,
  `audit-accompagnement`, `audit-doublons-historique`, `audit-benefice`. Pas concluants ici (environnement) : `audit-coherence`
  (historique git de main illisible dans le worktree), `audit-compta-a-part` B (demande un build).
- Audits touchés (dépendances fournies, rien d'affaibli) : `audit-registres`, `audit-achats-export`, `audit-dac7-comptes`,
  `audit-urssaf` reçoivent `ventesPersoLues: () => null` dans leur bac à sable ; `audit-inventaire-annuel` E1 accepte la liste
  sans les sortis (`annoncesPresentesHorsSorties`) pour la valeur ET l'inventaire.
- Corrigé au passage : le pluriel de `vad.inconnus` (branche précédente, rouge à `audit-traduction` D12).
- ⚠️ Journal du prix : comme le journal des N°, il note ce que `save` écrit sur CET appareil ; une écriture qui recopie un
  changement venu d'un autre appareil (rare : le chargement fusionne sans `save`) serait notée avec le nom de cet appareil.
- Base : une lecture seule (forme des reçus, moyen de paiement). Aucune écriture.
- Non lancés (consigne machine) : `npm run build`, vite, bancs Chromium — à faire à l'intégration. Captures à prendre :
  fiche d'un article (bloc « Compta de l'article » : sortie, douane, historique), fiche d'une vente Vinted (« Affaire
  personnelle »), Comptabilité → Abonnements (« Nouveau prix », tarifs), Argent → Déclarer (carte des 71 %, phrase des ventes
  personnelles), Retours et litiges (carte du coût), Banque (« achats payés par le porte-monnaie »), en 390 px et 1512 px.
