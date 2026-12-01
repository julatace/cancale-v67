# 1er déc. 2026 — Finir le programme partenaires (branche `claude/partenaires-2`)

**Demande (1er déc.)** : lien suivi par partenaire, récompense fixe (montant à confirmer par Julien —
ne pas l'inventer : paramètre propriétaire, vide = programme fermé), tableau du partenaire (clics,
inscrits, payants, gains), écran propriétaire pour créer / désactiver, conforme (« lien partenaire »),
isolement strict.

## L'existant (15–16 nov., `2026-11-15-partenaires.md`, `2026-11-29-affiliation.md`) — gardé
Création, pause, lien `/p/CODE`, page privée `/pa/<jeton>` (nombres seulement), commissions par facture
payée (une par client et par mois, due 14 j après, annulée / réduite au prorata sur remboursement),
« Versé » noté par Julien, export CSV, coupon facultatif, mention loi influence. Tout dans `api/compte.js`
(12 fonctions). Migration **043 PAS appliquée** (mesuré le 29 nov.).

## Ce qui est ajouté
- **La récompense est un réglage de Julien** (`vrm_reglages.partenaire_recompense`, centimes 1 à 10 000),
  plus une constante du code. **Vide ⇒ programme FERMÉ** : personne ne se rattache (« pas encore ouvert »),
  aucune commission, aucun clic compté ; sa liste et la page du partenaire le disent (aucun montant
  inventé). Une commission garde le montant du jour du paiement (changer le réglage ne réécrit pas le
  passé). Écran : Réglages → Abonnement → Partenaires → « Récompense par client payant et par mois »
  (« Ouvrir à ce montant », « Changer le montant », « Fermer le programme »). Route :
  `mode=partenaires` POST `{ action:'recompense', montant:'3,00' | '' }` (Julien seul, 403 sinon).
  La décision du 15 nov. (3 €) reste dans le récit : **c'est son geste de la poser** — le programme est
  fermé tant qu'il ne l'a pas fait.
- **Les clics** : l'arrivée par `/p/CODE` est comptée une fois par appareil et par jour
  (`src/partenaires/lien.js` `envoyerClicPartenaire`, appelé par `src/main.jsx`) ; le serveur
  (`enregistrerClic`, `mode=partenaire` POST `{ action:'clic', code }`, SANS session) ne garde que le
  nombre du jour (`partenaire_clics (partenaire, jour, n)`, +1 atomique par `partenaire_clic`, fonction
  réservée au serveur). Code inconnu, en pause, programme fermé ⇒ rien compté. Les clics ne paient rien.
  Montrés dans la bande de la fiche (Julien) et de la page du partenaire ; pas lus ⇒ « — », jamais 0.
- **Conformité** : la page du partenaire dit « À côté du lien, écris “lien partenaire”. » (en plus de la
  phrase « Publicité » / « Collaboration commerciale »).
- **043 retouchée** (pas appliquée) : montant 1 à 10 000 centimes, table `partenaire_clics` (RLS forcée,
  aucun droit navigateur), fonction `partenaire_clic` (execute au serveur seul).
- Textes : 5 langues (`src/i18n/langues/*/partenaires.js`).

## Preuves
| contrôle | résultat |
|---|---|
| `audit-partenaires` (règle) | 72 verts ; `--prouve` 24/24 (4 neuves : fermé ouvert, montant inventé, clics à 0, saisie mal lue) |
| `audit-partenaires-sql` (043 sur un Postgres jetable) | 72 verts ; `--prouve` 13/13 (2 neuves : clics lisibles, clic ouvert à tous) |
| banc `partenaires-serveur --prouve` | 16/16 (4 neuves : fermé qui rattache, clic en pause, clic fermé, récompense libre) |
| banc `partenaires-serveur` (vrai `api/compte.js`) | 112 verts dont P10 : clics comptés sans session (rien d'autre gardé), fermé ⇒ ni rattachement ni commission ni clic, rouvert à 4,50 € ⇒ commission de 4,50 €, 403 pour un autre compte |
| banc `partenaires-ecran` | 133 verts : 390/1512 clair/sombre, récompense montrée / changée « 4,50 » / fermée sur SON clic, fermé ⇒ champ ouvert, 150 clics, « lien partenaire », page fermée sans montant ; banc réparé (Paramètres en catégories, forme du parrainage du 25 nov., « Parrains à verser ») — il rougissait sur main |

## Ce que Julien doit faire
1. Appliquer la migration **043** (Supabase → éditeur SQL), puis abonner le webhook Stripe aux événements
   de remboursement / litige / avoir (voir `2026-11-15-partenaires.md`).
2. **Poser la récompense** (Réglages → Abonnement → Partenaires) : sans elle, le programme reste fermé.

## ÉTAT À LA REPRISE
Code fini ; rien n'est actif tant que la 043 et la récompense ne sont pas posées.
