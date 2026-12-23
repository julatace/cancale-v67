# 22 déc. 2026 — « Statistiques » de l'Administration (lot admin-stats)

Julien (vidéo du 22 déc., `2026-12-22-conversation-B-video.md`, sections Administration, statistiques, coûts) :
« Je veux toutes les statistiques possibles et imaginables… absolument tout ce dont un site a besoin ».
Branche `claude/admin-stats-22dec` (pas fusionnée, pas de PR — le coordinateur fusionne).

## Ce qui est livré
- **Un seul point d'entrée** : `src/admin/Statistiques.jsx` (default export, prop `entetes`). Dix onglets
  (`src/admin/onglets/*.jsx`) : Utilisateurs · Temps passé · Ce qu'ils font · Ventes · Extension · Argent ·
  Entonnoir · Données · Coûts · Retours. Les alertes vivent EN TÊTE de l'écran (aucun e-mail).
- **Règles pures** (exécutées par l'audit) : `src/admin/statsRegles.js` (offres 0/10/20 €, prix des services,
  frais Stripe, facture du mois, simulateur 10/50/100/500/1000, seuil de rentabilité, relevés de taille et date
  de la limite, entonnoir et frictions, répartition par offre, rétention, ventes anonymes, raisons de départ,
  alertes) ; `src/admin/retourSemaine.js` (la question d'après une semaine).
- **Lectures** : les routes qui existent (`mode=pilotage`, `&quoi=usage`, `&quoi=technique`) + UNE nouvelle
  branche `&quoi=stats` dans `api/compte.js` (`api/_lib/admin-stats.js`) — aucune nouvelle fonction (12/12).
  Même porte (propriétaire, 403 avant toute lecture), mémoire 3 min, projections seulement, `lireTout`.
  Elle rend : ventes anonymes (`widget_stats`, vendeurs qui n'ont PAS coupé « Aider à améliorer VRM » ; choix
  illisible ⇒ `null` + `consentement`), retours de la question (masqués), visites de l'accueil (haut de
  l'entonnoir), raisons de résiliation (codes Stripe, jamais le commentaire) et changements d'offre
  (30 j, clients du propriétaire écartés ; Stripe pas branché ⇒ `stripe-absent`), place par vendeur (041).
- **Écriture** : SA ligne `vrm_admin_couts` (ses frais, sur son clic ; un relevé de taille par jour pour la date
  de la limite) — relire-fusionner-réécrire, une relecture ratée n'écrit rien.
- **La question d'une semaine** : `src/admin/QuestionSemaine.jsx`, en bas de Ma journée (`NoteSatisfactionJournee`
  dans `src/App.jsx`) : 7 jours après l'inscription, jamais au propriétaire, deux champs (« ce qui t'aide »,
  « ce qui te gêne »), « Plus tard » (3 j), « Non merci » (jamais). Une question à la fois : la note de
  satisfaction attend que celle-ci soit lue et absente.
- **Montage provisoire** : Paramètres → Propriétaire → « Statistiques » (`src/ecrans/Reglages.jsx`, une ligne +
  import ; `src/parametres/categories.js`). **À la fusion avec `claude/admin-visible-22dec`** : ajouter un onglet
  `stats` à `src/admin/EcranAdministration.jsx` qui rend `<Statistiques entetes={enTeteSession}/>` (lazy), et
  retirer la ligne de Paramètres si Julien préfère une seule entrée.

## « Coûts et recettes » (ajout de Julien, 22 déc.)
Onglet `bilan` (`src/admin/onglets/Bilan.jsx`, règles `src/admin/bilanRegles.js`, bloc `bilan` de `quoi=stats`) :
- **Recettes du mois** : abonnements par offre (Extension 10 €, Une plateforme 15 €, Tout VRM 20 €, Illimité 25 € ;
  mensuel et annuel ÷ 12) lus de **Stripe** (montant lu, ses propres clients écartés) sinon de la **base** (prix de l'offre,
  « estimé ») ; essais, mode test et fins écartés ; une offre inconnue est dite, jamais devinée ; − frais Stripe (estimés au
  tarif « à vérifier ») ; − remboursements du mois (Stripe, euros seulement, une autre devise dite) ; − gains de parrainage
  du mois (`parrainage_gains`, migration 049 ; absente ⇒ « — » + raison).
- **Coûts du mois** : IA en ligne (`ia_global`, migration 067 de pack-ia, micro-euros → centimes ; absente ⇒ « — »),
  e-mails (coût pas mesuré ⇒ « — »), SES frais (onglet Coûts : Supabase, Vercel, Claude, domaine, comptable…, rangés dans SA
  ligne `vrm_admin_couts`, côté serveur sous RLS) ; à côté, les mesures : taille de la base, sortie de données (jeton
  Supabase), appels Vercel (jeton Vercel), e-mails reçus.
- **Par utilisateur** : clé anonyme (« V-3fa9c2 »), taille (041), IA, ce qu'il paie, coût estimé (sa part des frais
  « Supabase » au poids de ses données + son IA), marge ; trié par coût ; « gros consommateur » = marge négative ou plus de
  3 fois la médiane des tailles. **« Voir les pseudos »** : `&noms=1`, même porte, le pseudo Vinted sous la clé, jamais
  l'identifiant ni le sien, jamais mis en mémoire.
- **Résultat** = recettes − coûts ; coûts incomplets ⇒ « au plus », recettes incomplètes ⇒ « au moins », les deux ⇒ « — » ;
  courbe sur 12 mois tirée des relevés mensuels rangés dans `vrm_admin_couts` (un mois sans relevé = « — »).
- Pas fait : la taille par `pg_column_size` PAR utilisateur au-delà de la 041 (elle est déjà la mesure), le coût Vercel en
  euros (l'API de facturation ne rend ici que des quantités).

## Ce qui dépend d'un geste de Julien
- **Migration 062** (pas appliquée) : temps passé, heures, écrans, boutons (jamais touchés compris), versions vues,
  actifs du jour ⇒ « — · en attente de ton accord (migration 062) », jamais 0 (et une alerte dans l'écran).
- **Fonction 069** (base entière par type) : sans elle, la place vient de la 041 (« données des vendeurs
  seulement », « au moins »).
- **Stripe** (`STRIPE_SECRET_KEY`) : sans lui, raisons de départ et changements d'offre « — · Stripe pas branché ».
- La **date de la limite** demande au moins deux jours de relevés (le premier est pris à la première ouverture).

## Prix (onglet Coûts)
- Supabase **relu le 22 déc.** dans sa documentation (outil de recherche Supabase) : gratuit 500 Mo de base,
  5 Go de sortie, 50 000 MAU ; Pro 25 $/mois, 8 Go de disque puis 0,125 $/Go, 250 Go de sortie puis 0,09 $/Go.
- Vercel Pro 20 $/mois/siège et Stripe 1,5 % + 0,25 € (cartes EEE) + Billing 0,7 % : **« à vérifier »** —
  stripe.com et vercel.com sont injoignables depuis la session (réseau fermé). Les autoriser pour les relire.
- Les repères (Supabase Pro 25 €, Vercel Pro 20 €) sont des lignes du formulaire marquées « Repère » tant que
  Julien n'a pas posé SON montant. Le dépassement de place Supabase est en dollars : montré à part, jamais ajouté
  à un total en euros.

## Preuves
- `node scripts/audit-admin-stats.cjs --prouve` : règles, coûts et recettes, question et route EXÉCUTÉES (faux Supabase,
  faux Stripe) ; 28 mutations rougissent ; rouge sur `origin/main` (fichiers absents).
- Banc `scripts/bancs/admin-stats.cjs` (390/1512, clair/sombre) : dix onglets, sans 062, refus, question.
- Défaut trouvé en route : `fraisStripe(null)` rendait 0 (« pas su » devenu 0) — corrigé, mutation gardée.
