# 1er janvier 2027 — l'extension : chaque fonction dans la bonne offre (`claude/v21-offres-ext`)

La règle : `api/_lib/plan-regle.js` (`decisionGeste`, `OFFRE_MINIMALE`). L'extension la demande au serveur (`permisGeste`) ; rien n'est décidé ici.
Audit neuf : `scripts/audit-offres-ext-moteurs.cjs` (le vrai fond jugé par la vraie règle, `--prouve`). Banc : `ext-automatisations-tuiles` (scènes `offre-*`).
À livrer dans la version suivante : le numéro et les zips n'ont pas été refaits.

## Corrigé
- **Un clic est un clic** : `gardeStricte(…, { sorte, permis: 'clic' })` garde tous les garde-fous de la sorte, mais le serveur juge un geste fait à la main.
  Concernés : changer un prix, laisser une évaluation, relancer une offre, mettre SA fiche en ligne (elle comptait comme 1 des 5 republications du Gratuit).
- **Ce qui agit seul demande l'offre avant** (`autoHorsOffre`, sorte `auto`) : après-vente, stock auto, sauvegarde, série programmée. Avant, le stock auto,
  la série programmée et la relance d'offre tournaient au Gratuit, par un clic ou un quota.
- **L'agent** tourne dès Pro (catalogue, `offresAgent`). Il tournait sans les contre-offres à 9,99 €.
- **Allumer** ce que l'offre ne fera pas tourner est refusé, l'offre nommée ; la tuile le dit (`autoFermee9`). Éteindre et régler restent libres.
- **Kops** ouvert quand aucune offre n'est exigée (un écran disait « pas lu », l'autre « oui »).
- **Ancien abonné à 15 €** : plus aucun cadenas de Pro (Gestion, Acheteurs, sommes). Kops à part.
- **Abonné eBay dans le panneau Vinted** : il lit enfin « Passer sur Vinted » (`plateformesDeReponse`).

## Le tableau
Q = quota du mois ou du jour. « refusé » pour Starter eBay : Vinted n'est pas dans son offre ; seuls les bordereaux restent. Aucune offre exigée = tout ouvert.

| fonction | Gratuit | Starter Vinted | Starter eBay | Pro | Elite | où c'est tenu | verdict |
|---|---|---|---|---|---|---|---|
| Republier, atelier | Q 5/mois | oui | refusé | oui | oui | sorte `republier`, clé de l'ancienne annonce | juste |
| Série programmée à une heure | non | oui | refusé | oui | oui | `auto` | corrigé |
| Mettre sa fiche ou un brouillon en ligne | oui | oui | refusé | oui | oui | `clic` | corrigé (comptait) |
| Messages aux favoris, lot aux favoris | Q 10/mois | oui | refusé | oui | oui | sorte `favori`, clé par message | juste |
| Accepter une offre seule | Q 2/jour | oui | refusé | oui | oui | `offre` + `accepte:` | juste |
| Accepter, refuser, contre-offre à la main | oui | oui | refusé | oui | oui | `clic` | juste |
| Contre-offre par paliers | non | non | refusé | oui | oui | `negocier` | juste |
| Relance d'une offre, seule | non | non | refusé | oui | oui | `negocier` | à trancher (le tableau public dit Starter) |
| Relance d'une offre, à la main | oui | oui | refusé | oui | oui | `clic` | corrigé |
| Agent VRM | non | non | refusé | oui | oui | `negocier` | corrigé |
| Changer un prix à la main | oui | oui | refusé | oui | oui | `clic` | corrigé |
| Baisse par règle, cycle de vie, baisses planifiées | non | oui | refusé | oui | oui | `baisse_prix` | juste |
| Messages après la vente, relances seules | non | oui | refusé | oui | oui | `message`, `auto` | juste |
| Évaluation : seule / à la main | non / oui | oui | refusé | oui | oui | `evaluation` / `clic` | corrigé |
| Stock auto | non | oui | refusé | oui | oui | `auto` | à trancher (le tableau public dit Pro) |
| Brouillons préparés, sauvegarde automatique | non | oui | refusé | oui | oui | `depot`, `auto` | corrigé (sauvegarde) |
| Bordereau, étiquette | oui | oui | oui | oui | oui | `bordereau`, jamais refusé | juste |
| Son N° ou son texte au bordereau | oui | oui | oui | oui | oui | `droits.numerosVrm` | juste |
| N° de VRM, filigrane | non | non | non | oui | oui | `filigrane`, `droits.numerosVrm` | juste |
| Masquée quand vendue ailleurs | non | oui | refusé | oui | oui | `masquer` | la tuile dit « Toujours actif » à tous : à trancher |
| IA : annonces | non | 10/mois | 10/mois | oui | oui | serveur `en-ligne` (`droitsIa`, ne lit pas le site) | juste (I1) |
| IA : réponses, offres | non | non | non | oui | oui | `iaDansOffre` | juste |
| E-mails | non | oui | oui | oui | oui | serveur, `par=extension` | juste |
| Acheteurs, Statistiques, Comptabilité | non | non | non | oui | oui | le fond refuse avant de lire | corrigé (ancien 15 €) |
| Cloud photos, « Tout enregistrer » | oui | oui | oui | oui | oui | aucune ligne de la règle ; au Gratuit et à Starter, le serveur écrit (`lignes-geste`) | corrigé (échouait au-delà de 40 annonces, G12) ; à ranger |
| Filtres des favoris, « Dressing amélioré » | oui | oui | oui | oui | oui | aucune ligne de la règle ; au Gratuit, le serveur écrit (`automatismes`, prouvé X4) | à ranger |
| Kops, Souk | non | non | non | oui | oui | `kops` | corrigé (rien d'exigé) |
| Comptes Vinted | 1 | 5 | — | sans limite | sans limite | serveur, place par compte | juste |
| Pause générale, historique, tout arrêter | oui | oui | oui | oui | oui | sécurité, jamais liée à l'offre | juste |

**Offre pas lue** : aucun cadenas, aucune somme ; un moteur attend 1 à 2 min et redemande. **Serveur muet** : le dernier oui d'une offre payante vaut 15 min, puis la base
(rien d'exigé, ou propriétaire) ; sinon le geste attend.

## Limites connues
- Le quota du Gratuit est pris AVANT les attentes (moment calme, plafond). La clé évite de compter deux fois dans la même période ; une offre retenue à minuit compte
  sur deux jours. La place n'est rendue que pour les favoris (migration 082).
- Rien n'a été joué sur un vrai compte Vinted ni avec de vrais abonnements.
