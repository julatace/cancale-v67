# 12 déc. 2026 — Dates de versement : ce qui manque vraiment, et « Lecture en cours »

Branche `claude/dates-versement-12dec` · extension **5.624.0** (capacité `datesetat`) · audit `scripts/audit-dates-versement-etat.cjs`.

## Le problème posé

Sur 1 739 ventes Vinted finalisées en 2026, ~437 seulement ont une date de versement : le CA déclaré, l'URSSAF,
les seuils et la DAC7 de l'année n'en voient qu'un tiers (dit honnêtement « au moins », mais inutile). Deux pistes
étaient proposées : (1) faire lire à `storeReleve` la vraie forme du relevé du porte-monnaie (5 lignes
`harvest_*_forme_releve` rangées, jamais lues), (2) un rattrapage par le détail de chaque transaction (450).

## MESURÉ (lecture seule, base de prod, 12 déc. — formes seulement, aucune valeur recopiée)

1. **Les 5 lignes `forme_releve` ne sont pas un relevé.** Toutes ont `chemin = /payments/public/api/payouts/new`
   et la forme `payout.amount.amount:string · payout.amount.currency_code:string · payout.note:null` : c'est le
   formulaire « Retirer mon argent » (le montant disponible au virement). Aucune transaction, aucune date — il n'y a
   RIEN à en tirer ; le « parser » serait inventer (§2.3).
2. **Le relevé `wallet/invoices/current` est vide** sur tous les comptes actifs : `invoice_lines: []`,
   `history: []`, `invoice_lines_has_more: false` (10 comptes ; un seul mouvement jamais vu, un `payout` d'août).
   Les autres lignes `billing` sont des soldes (`main`, `escrow`). Aucune source en lot n'existe.
3. **Le rattrapage vente par vente existe déjà et marche** (`capterDatesVersement`, 5.341 → 5.390 → 5.478 :
   20 détails par passage, budget de LECTURE 20/h, une requête à la fois, pause 2–5 s, 429/403 ⇒ pause + arrêt,
   compte de l'onglet, reprise par `vrmVersementFaits` dans `chrome.storage.local`, la plus récente d'abord —
   décision de Julien du 15 nov.). Par compte (finalisées / datées) : 109/109, 100/100, 45/45, 44/44, 30/47 — les
   comptes ouverts dans un onglet sont datés.
4. **Le manque vient de quatre comptes rarement ouverts** : le grand compte (1 792 finalisées, 60 datées ; 936 en
   2026, 50 datées — dernier détail relu le 29 nov., dernière capture du compte le 5 déc.), puis 557/15, 338/5,
   76/1. La garde du compte de l'onglet (§3) interdit de les lire depuis un autre compte : c'est voulu, non négocié.
   L'extension de Julien est en 5.581.0 (servie : 5.620.0).

## Ce qui change (et seulement ça)

- **`storeReleve`** : `payouts/new` (`estFormulaireVirement`) n'écrit plus de `forme_releve` et ne compte plus en
  `releve_forme_inconnue` (46 fois chez lui) — compteur à part `releve_pas_un_releve`. Un vrai relevé, une vraie
  forme inconnue du porte-monnaie : inchangés.
- **`publierEtatDates`** (fin de chaque passage de `capterDatesVersement`) : SA ligne `ext_dates_{uid}` —
  `nonDatees`, `lus`, `ecrites`, `dernierLuMs` (seulement quand une requête de détail est VRAIMENT partie), `arret`
  (`passage-fini`, `plafond-heure`, `trop-de-lectures`, `vinted-pause`, `prudence`, `autre-compte`, `vinted-429`,
  `vinted-403`, `base`, `conversation`, `stockage`, `fini`). Des nombres et un code, aucun n°, aucun texte. Écrite
  quand elle change ou une fois par heure (égress). Aucune requête Vinted de plus, aucun garde-fou touché.
- **App** (`src/datesEtat.js`, `DeclarerV4Compta`) : la rangée « Ventes à dater » de Déclarer porte
  « Lecture en cours » SEULEMENT si un compte dont des ventes sont à dater (publication de Ventes,
  `aDater.raisons[vinted-detail].comptes` — donc les comptes sélectionnés) a eu un détail lu il y a < 30 min.
  Sinon rien : pas de carte, pas de geste (décision du 15 nov.). Porte `extSait('datesetat')`.
- Les ventes datées entrent seules dans leur mois (règle `datesDeVersement` inchangée).

## Preuves

- `node scripts/audit-dates-versement-etat.cjs --mutations` : 19 verts ; 8 rouges sur `origin/main`
  (`--src` copie) ; 6 mutations mordent (formulaire traité en relevé, état jamais publié, « lu » sans lecture,
  arrêt 429 pas dit, plafond horaire retiré, garde du compte retirée).
- Inchangés et verts : `audit-versement-releve`, `audit-versement-rapide`, `audit-versements-auto`,
  `audit-versements-rattrapage`, `audit-dates-versement`, `audit-versement`, `audit-coherence`.

## Ce qui reste (pour la suite)

- Le grand compte ne se datera qu'onglet ouvert SUR lui : ≈ 18 détails par heure de vinted.fr ouvert
  (≈ 50 h pour 886 ventes de 2026). La ligne `ext_dates_{uid}` de ce compte dira désormais POURQUOI un passage s'arrête : la
  relire (projection `data->>arret`) avant toute nouvelle hypothèse.
- Geste de Julien : installer 5.624.0 (il est en 5.581.0), puis ouvrir vinted.fr sur ses comptes peu ouverts.
