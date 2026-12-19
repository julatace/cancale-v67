# 18 déc. 2026 — Communauté, la suite : palmarès par critère, groupe créé animé, sonnerie Discord

Branche `claude/communaute-suite-18dec` (partie de la tête de #2250, puis `main` fusionné).

## Demande (Julien, par la session de coordination)
- « Classer les meilleurs vendeurs par jour, par mois, les meilleurs paniers moyens, même en
  termes d'achat : lequel achète le plus, lequel achète le plus cher en panier moyen. »
- « Une vraie animation quand tu crées un groupe », plus de personnalité, moins de texte.
- Une notification quand on reçoit une demande « M'ajouter sur Discord ? ».

## Fait
- **Brouillon 068** (`supabase/brouillons/068-communaute-palmares.sql`, PAS APPLIQUÉ) :
  `vrm_communaute_palmares(période, critère, groupe)` — six critères (ventes, vendu, panier
  vente, achats, dépensé, panier achat), comptés PAR LA BASE avec la règle de la 019 (comptes
  liés et pas mis de côté, annulées écartées, jour de commande à Paris, une transaction une fois),
  ventes (`_orders_sold`) et achats (`_orders_purchased`, même forme mesurée en lecture seule le
  18 déc. : `price {amount, currency_code}`, `date`, `transaction_id`).
  Un prix illisible, négatif ou dans une autre devise compte dans le NOMBRE, jamais 0 dans la
  somme : rendu dans `manque` (« au moins »). Une moyenne sans prix lu est NULL (« — »), sans rang.
  **Opt-in en deux marches** : le classement (019, le nombre de ventes seul, comme avant), puis
  `vrm_communaute_partage` (« Partager mes montants », DÉFAUT NON, classement d'abord) ; sans
  partage, un membre n'est dans aucun des cinq autres critères et il est compté (`masques`).
  Table `vrm_communaute_partage` en cascade sur la carte (« Quitter la carte » l'emporte).
  `vrm_communaute_discord_a_sonner` (clé de service seulement) : qui sonner pour une demande —
  lit la table de la 066 par `EXECUTE`, donc le 068 s'installe SANS la 066 ni la 067.
  Audit : `node scripts/audit-palmares-sql.cjs` (39 verts sur Postgres jetable) et `--prouve`
  (8/8 mutations attrapées).
- **Route** (`api/_lib/communaute.js`) : actions `palmares` et `partage` ; seuls la période, le
  critère et le groupe partent. 068 absent ⇒ 503 `non-installe` ⇒ « Ce classement arrive bientôt »,
  « Ventes » (019) marche toujours.
- **Écran** : `src/communaute/Palmares.jsx` (critères en capsules, podium, « Ta place », « — »,
  « au moins », « N membres gardent leurs montants », partage confirmé).
- **Groupe créé** : une célébration (badge aux initiales qui naît, éclat de 10 points une fois, code
  écrit lettre à lettre ; `prefers-reduced-motion` ⇒ fondu seul), Copier · Partager (feuille du
  téléphone) · C'est bon.
- **Textes courts** : « La carte n'a pas chargé. » et « Groupe de comparaison » seuls à l'écran, le
  détail sous « Pourquoi ? ». Le bouton « Ouvrir dans Discord » devient une touche (logo seul en
  couleur, plus d'aplat violet-bleu).
- **Sonnerie** (`api/_lib/demande-discord-sonner.js`) : UNE notification chez celui qui reçoit,
  famille « Coucous de la communauté », dans SA langue, **sans le pseudo** de celui qui demande
  (avant le Oui, rien de lui ne sort, ni sur l'écran verrouillé). 068 absent ⇒ rien ne sonne.

## Preuves
- `scripts/bancs/communaute-demande-discord.cjs` : palmarès 390 sombre et 1512 clair, sans 068,
  groupe créé (animé et mouvement réduit), sonnerie. Rouge sur l'arbre d'avant (tête de #2250) ;
  mutation `palmares-sans-partage` ⇒ rouge.
- Planche avant/après : scratchpad de la session (`suite-planche-390.png`).

## Geste de Julien
- Coller `supabase/brouillons/068-communaute-palmares.sql` dans Supabase → SQL (après la 019 et
  la 020, déjà en production ; indépendant de la 066 et de la 067). Le message « ESSAI OK » doit
  apparaître.
