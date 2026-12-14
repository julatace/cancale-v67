# 9 déc. 2026 — Ventes · eBay → Chiffres (lot `ebay-chiffres`)

Demande relayée (Julien : « fais tout ») : trois blocs eBay, sur une branche à part (`claude/ebay-chiffres`), sans toucher
les fichiers des autres chantiers eBay du jour (espace-ebay, ebay-analyse… modifient `src/ebay/EspaceEbay.jsx` et
`espace-ebay.css` : laissés tels quels ; le lot a ses propres fichiers).

## Ce qui est livré

Nouvelle sous-section **Ventes · eBay → Chiffres** (`?tab=plat_ebay&section=chiffres`, après Argent ;
`src/navigationTache.js`). Écran `src/ebay/ChiffresEbay.jsx` (chargé à la demande), règles pures `src/ebay/chiffres.js`,
style `src/ebay/chiffres-ebay.css` (jetons `--n-v3-*` avec repli `--n-*`), textes `src/i18n/langues/{fr,en,es,it,de}/chiffresEbay.js`.

### 1. « Où cette paire te rapporte le plus »
- **Aucune règle nouvelle** : c'est la calculette qui existait (`src/ouVendre.js` + `src/OuVendre.jsx`, « Où vendre cet
  article ? »), montée ici par `OuVendreCoque` (prop `sansTitre`). Même prix tapé pour les quatre sites, le net de chacun.
- Frais : Vinted particulier 0, Leboncoin 0 (grilles relevées le 15 nov., date maintenant affichée à côté de la source) ;
  eBay et Vestiaire : SES frais réels mesurés (taux moyen de ses 20 dernières ventes, au moins 5), sinon « — » et la raison.
- Ajout : une ligne « le port est payé par l'acheteur partout » (`ov.portPartout`) — §2.8, jamais une charge.
- Aucun prix proposé (§3 « prix conseillé » refusé) : seul le prix qu'il tape.
- ⚠️ Grilles officielles eBay et Vestiaire **injoignables le 9 déc.** depuis la session (www.ebay.fr : DNS refusé). Des
  sources tierces disent que les frais des particuliers sur eBay.fr ont été supprimés le 1er sept. 2026 : **non vérifié**,
  donc aucune grille n'entre dans un calcul ; ses frais réels restent la seule source chiffrée.

### 2. « Ce qui part vite sur eBay » (eBay contre Vinted)
- Délai = date de vente − date de mise en ligne, médiane par modèle / marque / taille (`delaisPar`, la règle de
  Statistiques). eBay : lignes des commandes payées et engagées (`commandeEbayEngagee`), une par `legacyItemId` ; date de
  mise en ligne = `depuis` (StartTime) de `ebay_listings` **par le n° d'annonce** ; marque lue = l'annonce Vinted reliée
  (`vrm_ebay_liens`) — jamais par le titre (50 annonces identiques : seules celles dont la date est lue par LEUR n° sont datées).
- Vinted : les MÊMES lignes que Statistiques — le mapping a été déplacé tel quel de `Stats.jsx` dans `src/lignesReleve.js`
  (`lignesDuReleve`), une règle.
- Seuil : 5 ventes datées de chaque côté (`SEUIL_CONCLUSION`) ; en dessous « 2 ventes, pas assez pour comparer (il en
  faut 5) », jamais un verdict. Seuls les groupes vendus sur les DEUX sites sont comparés. Les ventes eBay sans date de mise
  en ligne lue sont comptées et dites (les annonces vendues sortent souvent de `ebay_listings` : couverture faible, dite).

### 3. « Le relevé eBay du mois »
- **Consomme** `ventesDeclarables` (le propriétaire du CA déclaré) avec les mêmes entrées qu'Argent : date de VERSEMENT
  (`ebay_versements.dates` → `_versementEbay`), comptes écartés (`useExcluAutre`), déclarations (`lireDeclarations`).
  Rien n'est recalculé : reçu = `eur` de la ligne (`montantRecuEbay`), frais = `frais` de la ligne.
- Sponsorisation : `autresFrais` (NON_SALE_CHARGE rattachés à la commande) de Finances ; lue pour n sur N ⇒ « au moins ».
- Ventes à part (autre devise, frais pas lus) : nommées, total « au moins » ; remboursement partiel / sans date : « hors
  de tout mois », compté et dit.
- **Accord au centime avec Argent** : le relevé compare son reçu et son nombre à la part eBay publiée dans
  `vinted_urssaf_mois` (`partPubliee`) : « = Argent », « écart : Argent dit X », ou « Argent pas encore ouvert ».
- Export CSV (BOM, `;`) et PDF (pdf-lib), couverture écrite dedans.
- Trois états : en cours (squelette), pas su (« — » + raison), lu.

## Preuves
- `node scripts/audit-ebay-chiffres.cjs --mutation` : exécute `src/ebay/chiffres.js` et, extraites d'App.jsx dans un vm,
  `ventesDeclarables`, `montantRecuEbay`, `commandeEbayEngagee`, `caDeclarableParMois` sur des commandes inventées
  (versée un autre mois, minuit de Paris, USD, remboursement partiel, annulée, compte écarté, déclarée en décembre) :
  relevé = publication d'Argent au centime pour chaque mois ; aucun prix ; petit échantillon dit ; câblage. **Rouge sur
  origin/main** (11 rouges) ; 7 mutations, toutes rouges (reçu recalculé, mois de la commande, accord sans le nombre,
  « au moins » perdu, seuil à 1, date prise d'une jumelle, prix conseillé ajouté).
- Banc `scripts/bancs/ebay-chiffres.cjs` : 390 tactile clair / sombre, 1512 clair / sombre, écart d'un centime, pannes
  (commandes illisibles ⇒ raison ; Finances illisibles ⇒ sponsorisation « — »), CSV téléchargé.
- `scripts/bancs/ebay-tableau.cjs` (N1) connaît la nouvelle sous-section.

## Reste / limites
- Le bloc « part vite » ne conclut presque jamais tant que les dates de mise en ligne des annonces eBay VENDUES ne sont
  pas gardées (aucune nouvelle fonction api/ dans ce lot) : c'est dit à l'écran, pas caché.
- Geste de Julien : aucun.
