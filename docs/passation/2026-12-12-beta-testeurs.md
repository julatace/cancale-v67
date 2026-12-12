# 12 déc. 2026 — Testeurs : l'accès offert par Julien, sans Stripe (lot `beta-testeurs-12dec`)

Branche `claude/beta-testeurs-12dec`. **Pas fusionnée** : écran neuf (pour Julien seul) + migration 062 à passer.

Julien : Stripe sera branché PLUS TARD ; des testeurs utilisent VRM maintenant. Il doit pouvoir leur offrir
VRM en entier, sans paiement, et le retirer lui-même, simplement.

## 1. Ce qui existait (mesuré)

- **La règle d'accès est UNE, dans la base** (006 `vrm_regle_acces` / `vrm_acces_pour`) : accès si l'abonnement
  n'est pas obligatoire · ou propriétaire · ou Stripe `active`/`trialing` · ou `past_due` < 14 j. Elle est lue par
  RLS (politiques restrictives `abonnement_requis`, retouchées par la 027 : lecture libre, écriture refusée),
  par l'app (`vrm_acces` → `mode=abonnement` → `etatAbonnement`, l'aperçu flouté si `acces: false`), par le
  serveur (notifications, widget) et, avec la PR #2040, par l'extension (`abonnementCoupeExt` lit `rpc/vrm_acces`).
- **Rien pour offrir l'accès à quelqu'un** : `essais_gratuits` (022) n'est qu'un registre des essais Stripe déjà
  consommés ; le parrainage et le programme partenaire donnent des mois chez Stripe ; le mode équipe (016, pas
  appliqué) ne donne qu'une vue réduite des colis. Aucun drapeau « compte offert ».
- **La production, lue le 12 déc. (lecture seule, des nombres)** : 11 comptes VRM (4 connectés ces 14 jours),
  **0 ligne dans `abonnements`**, 0 essai consommé, `abonnement_obligatoire` = **'0'**, 027 en place (`lecture`).
  ⇒ **aujourd'hui, PERSONNE n'est bloqué** : `acces` vaut `true` pour les 11, l'app n'affiche ni aperçu ni flou,
  et l'extension de #2040 ne coupe rien (elle ne coupe que sur `acces: false`). Le jour où Julien passe le réglage
  à '1', les 10 comptes qui ne sont pas le sien tomberaient à l'aperçu (état « nouveau », « Voir l'offre ») —
  sauf ceux à qui il a offert l'accès.
- `public/legal/editeur.js` vide ⇒ `checkout` répond 503 ; mais `mode=abonnement` ne répond pas 503 pour autant
  (il dit `mentionsCompletes: false`) : seul « S'abonner » tombe sur ce refus.

## 2. Ce qui est fait

- **Migration 062** (`supabase/migrations/062-acces-offerts.sql`, PAS appliquée) : table `acces_offerts` (un compte
  VRM, `jusqu_au`, note, `revoque_le`) — RLS activée ET forcée, AUCUNE politique, aucun droit pour anon ni
  authenticated. `vrm_acces_pour` réécrite à l'identique + « ou un accès offert, non retiré, pas échu » ;
  `vrm_acces` (027) + `offert_jusqu_au` (SA date, à lui seul). Trois fonctions **réservées à `service_role`** :
  `vrm_offrir_acces(email, jusqu_au, note)` (adresse d'un compte EXISTANT, pas le propriétaire, date à venir
  ≤ 400 j ; prolonge, ou rend après un retrait), `vrm_retirer_acces(owner)` (la ligne reste, datée),
  `vrm_acces_offerts_liste()`.
  ⚠️ On offre à un compte EXISTANT, jamais à une adresse en attente : la confirmation des e-mails n'est pas
  obligatoire chez Supabase (§9), quelqu'un pourrait s'inscrire avec l'adresse d'un testeur avant lui.
- **Route** `/api/compte?mode=acces-offerts` (pas de 13e fonction) — `api/_lib/acces-offerts.js` : session vérifiée
  chez Supabase, propriétaire lu par la clé de service (`vrm_reglages.proprietaire`), sinon 403 ; propriétaire pas
  su ⇒ 503 ; 062 absente ⇒ `installe: false` (GET) / 409 `non-installe` (POST). La date est la fin du jour choisi,
  heure de Paris.
- **`mode=abonnement`** : `offert: { jusquAu }` ; un testeur est au niveau **Pro** (`plan: 'pro'`, rien de bridé),
  sans essai gratuit proposé ni appel de bienvenue Pro.
- **App** : `etatAbonnement` a l'état `offert` (seulement si la base dit `acces: true`, et pas pour quelqu'un qui
  gère un abonnement Stripe) ; Réglages → Abonnement du testeur : « Accès offert · VRM t'est offert jusqu'au … Rien
  à payer. », aucun bouton de paiement. **Julien** : Réglages → Abonnement → groupe **« Testeurs · accès offert »**
  (`src/accesOfferts/AccesOfferts.jsx`, sous « Mon abonnement », au-dessus de Partenaires) : la liste (adresse,
  « Jusqu'au … » / « Retiré le … » / « Fini le … », note), « Prolonger » / « Rendre l'accès » (remplit l'adresse),
  « Retirer », et le formulaire adresse + date (30 jours proposés) + note → « Offrir l'accès ». 5 langues (`tr()`).
  Pas de ligne « Quoi de neuf » : l'écran n'est visible que de Julien.
- **Extension** : rien à changer — `abonnementCoupeExt` (#2040) lit `vrm_acces.acces`, qui est `true` pour un testeur.

## 3. Preuves

- `scripts/audit-acces-offerts.cjs` — **59 verts**. A : la VRAIE 062 sur un PostgreSQL jetable après 005, 006, 027,
  avec les droits par défaut de Supabase ; B : `api/compte.js` exécuté (faux PostgREST) ; C : `etatAbonnement`.
  Rouge sur origin/main (2 : migration et route absentes). `--prouve` : **9/9 mutations attrapées** (échéance
  ignorée, retrait ignoré, offrir ouvert au navigateur, table sans RLS, propriétaire offert, route sans contrôle
  du propriétaire, propriétaire « pas su » qui ouvre, écran « offert » malgré une base fermée, `offert` absent de
  la réponse).
- Banc `scripts/bancs/acces-offerts-ecran.cjs` (390 tactile et 1512, sombre) — **38 verts** (propriétaire : liste, offrir, prolonger, retirer, refus dit, 062 absente ; testeur : sa carte, aucun paiement, aucun aperçu ; échu : l’aperçu — le contrôle peut échouer). Le banc sert `mode=aidant` (`{ liens: [] }`) : une réponse `{ ok: true }` fait tomber Paramètres (`PartageAidant` lit `liens.length`, défaut d’avant ce lot).
  Captures : `proprietaire-*`, `testeur-*`, `echu-ventes-*`.
- Verts aussi : audit-traduction, audit-abonnement (103), audit-fonctions-api (12), audit-serveur-migrations,
  audit-quoi-de-neuf, audit-article-pas-paire, audit-coherence, audit-style-vintex, audit-boutons(-natifs).

## 4. Le geste de Julien

**Passer la migration 062** (une fois, sans terminal) :
1. supabase.com → projet VRM → **SQL Editor** → **New query**.
2. Coller TOUT le contenu de `supabase/migrations/062-acces-offerts.sql` (sur GitHub : le fichier → « Raw » →
   tout sélectionner, copier).
3. **Run**. Attendu : « Success. No rows returned ». (Aucun `DROP`, aucun `DELETE` : l'outil ne demande rien.)
4. Vérifier : nouvelle requête `select public.vrm_acces_pour('00000000-0000-0000-0000-000000000000');` ⇒ `false`
   si l'abonnement est obligatoire, `true` sinon (comme avant) — et dans VRM, Réglages → Abonnement, le groupe
   « Testeurs » n'affiche plus « Pas encore installé ».
Retour arrière : réexécuter `vrm_acces_pour` de la 006 et `vrm_acces` de la 027 (la table peut rester).

**Offrir l'accès à un testeur** : il crée son compte sur vrm.center ; Julien → Réglages → Abonnement →
« Testeurs · accès offert » → son adresse, la date → **Offrir l'accès**. Retirer : « Retirer » sur sa ligne
(effet immédiat, prochaine lecture de l'app / de l'extension ≤ 10–15 min).

⚠️ **Tant que `abonnement_obligatoire` vaut '0', tout le monde a déjà tout** : offrir ne change rien de visible
pour le testeur (sauf sa carte « Accès offert »). L'accès offert compte le jour où Julien passe le réglage à '1'
(Stripe en mode réel) : ses testeurs gardent tout jusqu'à leur date, les autres voient l'aperçu.
