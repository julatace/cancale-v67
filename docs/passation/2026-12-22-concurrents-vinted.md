# 22 déc. 2026 — Ce qui manquait face aux concurrents (branche `claude/concurrents-vinted-22dec`)

Julien : « regarde ce que les concurrents proposent de plus que nous ». Neuf manques construits, chacun avec son audit
(mutations rouges) ; banc `scripts/bancs/concurrents-vinted.cjs` (390 tactile / 1512, clair / sombre).

| point | où | audit |
|---|---|---|
| Comparaison avec la période d'avant (vendu, ventes, bénéfice) | `src/comparaisonVendu.js`, Compta, ArgentV4, Stats | `audit-comparaison-periodes` |
| Vues → favoris → vente, par annonce et par modèle | `src/conversionAnnonces.js`, `src/composants/ConversionAnnonces.jsx` | `audit-conversion-annonces` |
| Note de qualité d'une annonce (ses seules données) | `src/qualiteAnnonce.js`, Annonces à compléter | `audit-qualite-annonce` |
| « Ouvrir dans Google Sheets » (un CSV par tableau) | `src/exportDonnees.js`, Réglages | `audit-export-sheets` |
| Import du catalogue d'un autre outil (fiches brouillon, prix de vente ≠ prix d'achat) | `src/importStock.js` | `audit-import-catalogue` |
| Remettre en vente un retour, un toucher (commande `remettre`, coffre, l'ancienne jamais supprimée) | `src/retourRemiseVente.js`, extension | `audit-remettre-retour` |
| Pays Vinted en euros (be, nl, es, pt, at, lu, ie, fi, sk, lt, gr, hr) | extension (manifeste, onglets, `compteConnecte`) | `audit-pays-euro` |
| Réécrire le titre en republiant (IA du navigateur, offres IA comprise : `toutes`, `illimite`, `pro`) | `src/republier/reecritureIA.js`, `src/abonnement/reecritureOffre.js` | `audit-reecriture-titre` |
| Supprimer plusieurs annonces Vinted | `src/agir/supprimerMasse.js`, AnnoncesEgalite | `audit-supprimer-masse` |

## Décision de Julien — suppression en série (22 déc., par écrit)

Mot pour mot : **« Oui jusqu'à 10 »**.

Traduction (CLAUDE.md §3) : une confirmation peut couvrir jusqu'à 10 annonces cochées par lui, exécutées une par une, arrêt
au premier signal ; jamais sans son clic. `SUPPRESSION_SERIE_OUVERTE = true` (src/agir/supprimerMasse.js, la décision citée à
côté). Restent : le plafond de 10 par série (`SUPPRESSION_MAX`), la confirmation « danger, irréversible » « Supprimer N
annonces ? », la commande suivante seulement après l'issue de la précédente, l'arrêt au premier signal du compte
(vérification, plafond, prudence, onglet absent ou autre compte, issue pas sûre). `GESTES_JAMAIS_EN_SERIE` (src/agir/issueSerie.js)
est INCHANGÉ : aucune série automatique (`envoyerSerie`) ne supprime.

## Extension

Code de l'extension monté à 5.770.0 (manifeste, `CODE_VERSION`), **non publié** : zip et `EXT_ATTENDUE` laissés au train
suivant, qui choisira son numéro (capacités `remettreretour`, `payseuro` à recaler sur ce numéro).

## Non construit (sur consigne)

Connecteur MCP ; TikTok Shop, Whatnot ; message de bienvenue aux abonnés (CGU Vinted pas vérifiées) ; boutiques Edge/Brave/Arc ;
outils gratuits publics ; filigrane (autre branche).
