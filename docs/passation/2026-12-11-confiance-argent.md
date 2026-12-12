# 11 déc. 2026 — Confiance et argent (branche `claude/confiance-argent-11dec`)

Julien, le 11 déc. : « fais tout ce que tu as dit ». Six sujets. Règle suivie : **mesurer
ce qui existe d'abord, étendre, ne rien doubler**. Ordre de livraison : 4, 5, 1, 2, 3, 6.

## L'état des lieux (mesuré avant de coder)

| sujet | ce qui existait déjà | ce qui manquait |
|---|---|---|
| 4. Bénéfice par plateforme ET par compte dans Argent | « Par site » dans Argent (10 déc., `src/natif/ecrans/ArgentParSite.jsx`) ; par compte seulement dans Statistiques › Gains | le « par compte » dans Argent, à côté de « Par site » |
| 5. Export comptable du mois | tout : `src/exportComptable.js`, `src/exportComptableZip.js` (CSV, xlsx, récap PDF, daté au versement, « à dater » à part, régime `null` ⇒ « — », frais) ; le banc `vrai-benefice` vérifie écran = export | il n'était fermé sans abonnement que par l'aperçu, pas dans le code |
| 1. Journal « Ce que VRM a fait » | Réglages → Journal (`JournalVrm`, `/api/compte?mode=journal`), groupé par jour, preuve par ligne, filtres ; comptes du jour sur Ma journée (`vrmDuJour`) | factures envoyées, N° réattribués, e-mails rangés ; un filtre de période |
| 2. Sauvegarde à la demande | « Télécharger toutes mes données » (15 nov., `src/sauvegardeDonnees.js`) : un zip JSON + CSV, lignes lourdes en résumé, lectures incomplètes nommées | la case « avec les bordereaux » : les PDF étaient TOUJOURS lus |
| 3. Page d'état publique | `public/etat.html` + `etat.js` (6 et 13 nov.) : muet ⇒ « État inconnu », vieille de 10 min ⇒ inconnu ; `public/statut.html` (8 nov., plus riche) | français seulement ; ancienne palette (point « ok » #16181D presque invisible en sombre) |
| 6. Stock et codes de retrait hors ligne | les codes de retrait chiffrés sur l'appareil (1er déc., `src/coffreHorsLigne.js`, banc `codes-hors-ligne`) ; le Stock hors ligne (`src/ecrans/HorsLigne.jsx`, `data-hors-ligne="stock"`) ; toute l'app hors ligne avec une file de gestes (11 nov.) | rien à construire |

## Ce qui change

**4. Bénéfice par compte (Argent, Mois et Année).**
- `joursBenefice` (`src/ventesJours.js`) publie aussi `comptes` : par mois, par `site|compte`.
- Ventes (`Comptabilite.jsx`) le range dans `vrm_benefice_jours`. C'est la même source, la même règle et le même propriétaire.
- `beneficePeriode` (App.jsx) en tire `parCompte` : CA, part couverte, bénéfice net d'URSSAF. Le bénéfice reste `null` (« — ») tant qu'une vente n'a pas son coût.
- Le groupe « Par compte » s'affiche sous « Par site » (`ParCompte`) seulement avec au moins 2 comptes NOMMÉS. Un compte exclu n'y entre pas.
- Le jour et une période arrêtée (`jusqua`) n'ont pas de « par compte », pour ne pas montrer un faux partiel.
- Seul Vinted porte un compte : Leboncoin, eBay et Vestiaire restent dans « Par site », et « Pourquoi ? » le dit.

**5. Export comptable.** `telecharger` et `preparerZip` (Compta.jsx) refusent sans abonnement (`lectureSeuleActive` ⇒ `EXPORT_FERME`). Rien d'autre à faire.

**1. Journal.**
- `src/journalVrmPlus.js` (pur) ajoute aux lignes du serveur trois sources, lues sur des registres qui existent déjà :
  - les factures envoyées (`email_invoice_*`, projection `envoi`) ;
  - les N° réattribués (le registre de `historiqueNumero.js`) ;
  - les e-mails rangés (`email_reception_*`, 7 jours, comptés par jour).
- Une source illisible n'est pas « rien » : elle est nommée sous la liste (`data-journal-pas-lu-plus`).
- Nouveau filtre de période : Aujourd'hui / 7 jours / Tout.

**2. Sauvegarde.**
- Nouvelle case « Avec les bordereaux », décochée par défaut. Décochée, aucun PDF n'est lu, et LISEZMOI dit combien ont été laissés.
- La copie faite avant la suppression du compte garde ses PDF (`avecPdf = true` par défaut dans `lireSauvegarde`).

**3. /etat.**
- La page existe en cinq langues : la langue choisie dans l'app (`vrm_langue`), sinon celle du navigateur, sinon le français. Le français reste écrit dans le HTML.
- Elle passe à la palette v4 : page #F1F3F6 / #0B0B0D, cartes blanches / #17171A, « Fonctionne » en vert sapin, « En panne » en ardoise. Ni orange ni ambre.
- La règle `juger` n'a pas changé.
- `/statut` reste en français.

**6.** Rien de codé : tout existait.

## Preuves

| contrôle | résultat |
|---|---|
| `audit-argent-par-site` | 64 vert, **28/28 mutations tuées** (dont « bénéfice partiel montré complet », « compte exclu compté ») |
| banc `argent-par-site` (390 sombre, 1512 clair) | P14 vert (ordre, exclu absent, somme des comptes = ligne Vinted, couverture, 44 px) ; ⚠️ P4 rouge sur « 0,00 € » écrit deux fois (Frais et « à venir »), hors de ces blocs, banc hors CI, pas comparé à `main` |
| `audit-abonnement-propre` | 69 vert ; la mutation « export permis sans abonnement » le passe au rouge |
| `audit-journal-vrm-plus` | 18 vert, 9/9 mutations tuées |
| `audit-argent-plus` | 80 vert ; les mutations « PDF par défaut » et « PDF lus quand même » le passent au rouge |
| banc `confiance-etat` | /etat : tout vert, plus 4 langues (« muet ⇒ inconnu » dans chaque langue) ; la mutation « muet ⇒ Tout fonctionne » donne 24 rouges ; ⚠️ 4 rouges sur /confiance (fond de la teinte), page non touchée |
| `audit-confiance` 39/39 · `audit-confiance-publique` 62 (dont « pas de réponse ⇒ ok » tué) | vert |
| `audit-traduction`, `audit-benefice`, `benefice-unique`, `carte-chiffres`, `vrai-benefice`, `audit-quoi-de-neuf` | vert |

## Décisions pour Julien

1. La sauvegarde (« Télécharger toutes mes données ») reste **ouverte sans abonnement**. C'est la portabilité RGPD, décidée le 9 nov. La « Sauvegarde complète » reste fermée. À confirmer.
2. Le mode hors ligne **met en file** les gestes faits hors ligne (11 nov., validé), alors que le brief disait « aucune écriture hors ligne ». Rien n'a été changé.
3. Le bénéfice par compte ne couvre que **Vinted** : les ventes des autres sites ne portent pas de compte.
4. Le bénéfice par compte n'existe que sur **Mois et Année**.
5. `/statut` (la page la plus riche) reste en français.
