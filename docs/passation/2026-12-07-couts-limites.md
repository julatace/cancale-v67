# 7 déc. 2026 · Santé de la base, coûts et limites à 1 000 / 3 000 / 10 000 vendeurs

Deux sujets dans une PR : (A) les conseils de Supabase relus un par un, une migration **057** écrite (PAS
appliquée) ; (B) le tableau des coûts et des limites quand VRM passe à plusieurs milliers de vendeurs.
Tout a été lu en **lecture seule** sur la vraie base et sur Vercel le 7 déc. ; aucune ligne écrite.
Suite de `docs/capacite-3000.md` (19 nov.) et `docs/passation/2026-12-05-echelle-{base,serveur,client}.md`.

## 1. Les conseils de Supabase (7 déc., `get_advisors` sécurité + performance)

| conseil | nombre | réel ? | verdict |
|---|---|---|---|
| RLS activée sans politique (`rls_enabled_no_policy`, INFO) | 37 tables | **non** | voulu : ces tables (parrainage, agent, communauté, accompagnement, eBay, `vrm_reglages`, `vrm_coffre`, `email_adresses`…) ne sont lues que par la clé de service ou par des fonctions SECURITY DEFINER. Vérifié : `anon` et `authenticated` n'ont **aucun** droit de table dessus (seules 7 tables leur sont ouvertes, toutes avec politique). RLS sans politique = porte fermée. |
| SECURITY DEFINER exécutable par un connecté (`0029`, WARN) | 47 fonctions | **non** | voulu : les RPC de la communauté, de l'accompagnement et de l'accès. Toutes ont `search_path` figé, aucune n'est exécutable par `anon`, chacune est revue et attaquée par 5 comptes inventés dans `scripts/audit-securite-base.cjs` (74 verts). |
| `search_path` mutable (`0011`, WARN) | 1 : `public.famille(app_data)` | **non** | voulu et **à ne pas corriger** : une fonction SQL qui porte un `SET` n'est plus dépliée par le planificateur ; le filtre `famille=like.…` de PostgREST (`api/_lib/colis-frequent.js`) tomberait en **Seq Scan** au lieu de l'index `app_data_famille_owner` (prouvé : mutation `famille-search-path` de l'audit). Elle n'appelle que `public.vrm_famille` (qualifiée, `search_path=''`). |
| `auth.uid()` réévalué ligne par ligne | 0 | — | toutes les politiques écrivent `(select auth.uid())`. |
| Plusieurs politiques PERMISSIVES pour le même rôle et la même action | 0 | — | une permissive par table et par rôle, le reste en RESTRICTIVE. |
| Index en double | 0 dans `public` | — | (une paire dans `auth`, gérée par Supabase). |
| Index jamais utilisés (`0005`, INFO) | 16 | **non** | tous petits (8–344 Ko) ; verdicts de la 034 (« garder » sauf deux retirables, facultatif) ; les trois `famille` datent du 5 déc. et les routes y passent une à une ; `app_data_ebay_ids` sert `vrm_ebay_cibles` dès que les lignes eBay grandiront. Rien à retirer. |
| Tables sans clé primaire (`0004`, INFO) | 4, schéma `sauvegarde` | **non** | copies et journal, non exposés (aucun droit d'usage du schéma pour `anon`/`authenticated`). |
| Connexions de l'Auth en nombre fixe (10) | 1 | **oui, réglage** | tableau de bord Supabase → Auth → « Connection strategy : percentage » (geste de Julien, aucun SQL). À faire **avant** de monter la taille du serveur, sinon l'Auth ne profite pas des connexions en plus. |
| **Relevé en plus (aucun conseil ne le dit)** | 8 fonctions | **oui** | `anon` (la clé publique, sans compte) peut EXÉCUTER `vrm_meta`, `vrm_meta_trigger`, `vrm_famille`, `famille`, `vrm_cle_num`, `vrm_nums_garage`, `vrm_ebay_ids`, `vrm_regle_acces` (droits par défaut de Supabase). Aucune n'est SECURITY DEFINER ni ne lit une table : rien ne fuit aujourd'hui, mais c'est un droit de trop (raisonnement de la 007). ⇒ **057**. |

### La migration 057 (`supabase/migrations/057-conseils-supabase.sql`) — PAS appliquée

- **Fait** : retire `EXECUTE` à `anon` et à `PUBLIC` sur ces 8 fonctions et le **redonne** explicitement à
  `authenticated` et `service_role` (le déclencheur de `meta` appelle `vrm_meta` sous le rôle du vendeur).
  Une fonction absente est sautée (`to_regprocedure`). Rejouable. Aucune ligne, table, politique ni index touché.
- **Ne fait pas** : `anon` garde son `SELECT` sur `app_data` et `vinted_accounts` (la sonde de schéma
  `select=owner&limit=1` de `api/_lib/session.js` et la sonde du panneau Sécurité en dépendent ; RLS lui rend `[]`).
- **Appliquer** : coller d'abord `supabase/essais/057-essai-annule.sql` dans l'éditeur SQL (tout dans une
  transaction puis ROLLBACK ; attendu : `fonctions_publiques_pour_anon = 0`, `gardees_par_authenticated = 8`,
  `famille_sans_set = true`), puis la 057.
- **Annuler** : le bloc `ANNULER` en tête du fichier (deux `grant`).
- **Preuve** : `node scripts/audit-conseils-supabase.cjs` sur PostgreSQL jetable (forme de la prod + droits par
  défaut de Supabase, 20 000 lignes) : 18 verts. `--prouve` : **rouge sur `main` 640285fe6** (la 057 n'existe pas)
  et rouge pour chacune des 7 mutations (anon garde le droit ; PUBLIC le garde ; une fonction oubliée ; le vendeur
  perd `vrm_meta` ; `famille` reçoit un `search_path` ; une fonction absente fait échouer ; essai modifié à la main).

## 2. Ce qui a été mesuré (7 déc., lecture seule)

| quoi | mesure |
|---|---|
| Supabase | offre **Pro**, serveur **Micro** (60 connexions au plus, **37 ouvertes** au relevé), Postgres 17 |
| Taille de la base | **194 Mo** : `app_data` 97 Mo (16 600 lignes, 10 vendeurs, dominée par Julien), `sauvegarde.journal_ecritures` **60 Mo** (372 000 lignes, jamais purgé : la purge de la 048 attend son geste) |
| Stockage | seau `sauvegardes` 82 Mo (156 fichiers, 14 jours), `detourage` 0,7 Mo |
| Comptes (Auth) | 10 inscrits, **6 actifs sur 30 jours** |
| Appels à l'API de la base sur 24 h | **31 600** : `GET app_data` 23 800 (dont **10 300 par le serveur** `node`, 6 000 Mac, 4 900 iPhone, 2 300 Windows), `POST app_data` 3 700, `rpc/vrm_ebay_cibles` 1 700 (notifications de suppression eBay, **fixe** : ne grandit pas avec les vendeurs) |
| Plus gros appelant serveur | le script Gmail de Julien demande `mode=factures` **chaque minute** : 2 × 1 437 lectures/jour (`vrm_pro_facture` puis `email_invoice_*` en file) — déjà réduit au minimum le 6 nov. |
| Égress de la base | **pas lisible** : les journaux n'ont pas de taille de réponse (`content_length` vide en flux) ; l'estimation vient du 19 nov. |
| Vercel | offre **Hobby** ; **12 fonctions sur 12** ; **49 mises en production sur les dernières 24 h** (plafond 100) ; durées, invocations et trafic **pas lisibles** (requête d'observabilité refusée : 402, « Observability Plus » payant) ; facturation : aucune (`costs_not_found`) |

## 3. Le tableau

Hypothèses : 60 % des inscrits actifs (comme aujourd'hui, 6/10) ; un vendeur actif ≈ **5 000 appels de base par
jour** (31 600 / 6 aujourd'hui, Julien compris : prudent) ; données ≈ 9 Mo par vendeur type (19 nov.) ; ≈ 3 versions
de l'app vues par jour et par appareil au rythme actuel des mises en production. Prix publics connus (à revérifier
avant d'acheter, ils bougent) : Supabase Pro 25 $ (crédit 10 $ de calcul) · Small 15 $ · Medium 60 $ · Large 110 $ ·
XL 210 $ · 2XL 410 $ ; égress 0,09 $/Go au-delà de 250 Go ; disque 0,125 $/Go au-delà de 8 Go ; Vercel Pro 20 $/membre,
1 To de trafic puis ≈ 0,15 $/Go ; Brevo gratuit 300/jour, Starter ≈ 9–25 €/mois (5 000–20 000/mois, sans plafond par
jour) ; Stripe ≈ 1,5 % + 0,25 € par paiement carte européenne + Billing 0,7 %.

| poste | forfait actuel | usage mesuré | à 1 000 | à 3 000 | à 10 000 | seuil de dépassement | forfait suivant (par mois) | ce qui repousse le seuil dans le code |
|---|---|---|---|---|---|---|---|---|
| **Vercel — usage commercial** | Hobby (non commercial) | VRM encaisse des abonnements | — | — | — | **le 1er client payant** (contrat) | **Pro 20 $** | rien : c'est le contrat |
| Vercel — fonctions | 12 au plus | **12/12** | 12 | 12 | 12 | **la prochaine route** | Pro (pas de plafond de 12) | continuer à router par `?mode=` dans les 12 fichiers (`audit-fonctions-api`) |
| Vercel — mises en production | 100 / 24 h | **49 / 24 h** | idem | idem | idem | ne dépend **pas** des vendeurs : du train de fusion (≈ 2× la marge actuelle) | Pro : 6 000 / jour | regrouper les fusions (le train peut fusionner par paquets) ; les branches `claude/**` ne se déploient déjà pas |
| Vercel — trafic (app re-téléchargée à chaque version) | 100 Go (Pro : 1 To) | pas lisible | ≈ 3 Mo × 3 versions × 600 actifs × 30 ≈ **160 Go** | ≈ **500 Go** | ≈ **1,6 To** | Hobby dès ≈ 400 vendeurs ; Pro vers **6 000** | Pro + ≈ 0,15 $/Go : ≈ **90 $** à 10 000 | **moins de versions par jour en production** (le levier n°1 : 49 versions/jour = chaque appareil retélécharge l'app plusieurs fois) ; précharge hors-ligne seulement de la langue du vendeur (déjà fait le 19 nov.) |
| Vercel — invocations | 1 M / mois | pas lisible | ≈ 100/jour/actif ⇒ 1,8 M | 5,4 M | 18 M | Hobby ≈ 550 vendeurs | Pro : 1 M compris puis ≈ 0,60 $/M ⇒ ≈ **10 $** à 10 000 | un script Gmail à la minute coûte à lui seul ≈ 43 000 à 130 000 appels/mois **par boîte** : l'adresse unique de VRM (un appel par e-mail) plutôt que le script pour les nouveaux vendeurs |
| Vercel — durée / mémoire | 300 s (Fluid), 2 Go | crons 240 s de budget | les crons ne servent plus tout le monde chaque jour (voir 05/12 serveur) | idem | idem | ≈ 400 vendeurs pour le cron du matin | Pro : crons à la minute, 800 s | curseurs déjà en place (`cron-lots.js`) ; relancer le matin dans la journée (décision 05/12) |
| **Supabase — serveur (calcul, connexions)** | Micro, 60 connexions | 31 600 appels/jour, **37/60 connexions** | 3 M appels/jour ≈ 35/s, pointes ≈ 150/s | 9 M ≈ 105/s | 30 M ≈ 350/s, pointes > 1 000/s | **≈ 300–500 vendeurs actifs** | Small/Medium 15–60 $ à 1 000 ; **Large ≈ 110 $** à 3 000 ; **XL–2XL 210–410 $** à 10 000 | moins de lectures par vendeur : `famille=` indexé (R6), lectures partagées sans doublon (déjà), instantanés d'écran ; le serveur fait 43 % des lectures aujourd'hui |
| Supabase — égress | 250 Go | pas lisible | ≈ 120 Go **+ sauvegardes** ≈ 270 Go | ≈ 360 Go + 800 Go | ≈ 1,2 To + **2,7 To** | **≈ 900 vendeurs** à cause des copies quotidiennes COMPLÈTES (base × 30 par mois, en double : `pg_dump` GitHub + `sauvegarde-quotidienne`) | 0,09 $/Go : ≈ **15 $** à 1 000, ≈ **80 $** à 3 000, ≈ **330 $** à 10 000 | **sauvegarde incrémentale** (lignes changées depuis hier : `updated_at` est fiable depuis la 056) ⇒ ÷10 à ÷50 ; réception d'e-mails par adresse (048 + `email_adresses`, sinon le carré du nombre de vendeurs) |
| Supabase — disque | 8 Go | 0,19 Go (dont 60 Mo de journal) | ≈ 9 Go + journal | ≈ 27 Go | ≈ 90 Go | ≈ 900 vendeurs | 0,125 $/Go : ≈ 2 $ / 3 $ / **10 $** | purger le journal des écritures (fonction de la 048, sur son geste) |
| Supabase — Auth (MAU) | 100 000 | 6 actifs/mois | 600 | 1 800 | 6 000 | 100 000 | 0,00325 $/MAU au-delà | rien à faire |
| Supabase — temps réel | 500 connexions simultanées | 86 ouvertures/jour | ≈ 120 simultanées | ≈ 360 | ≈ 1 200 | ≈ **4 000 vendeurs** (20 % ouverts en même temps) | 10 $ par 1 000 ⇒ ≈ **10 $** | onglet caché ⇒ pas d'abonnement (déjà, banc `charge-navigateur`) |
| Supabase — stockage | 100 Go | 83 Mo | ≈ 8 Go | ≈ 25 Go | ≈ 80 Go | ≈ 12 000 vendeurs | 0,021 $/Go | sauvegardes 14 jours (déjà bornées) |
| **Stripe** | à l'usage, aucune limite | pas encore en mode réel | ≈ 0,62 €/abonné/mois (≈ 3,7 % de 16,99 €) ⇒ ≈ 620 € | ≈ 1 900 € | ≈ **6 200 €** | aucun | — | prélèvement SEPA (plafonné ≈ 0,35 €) au lieu de la carte, sur décision |
| **E-mails de VRM** (Brevo par `RELANCES_SMTP_*`) | **300 / jour** | rien d'envoyé (pas encore réglé) | ≈ 1,5/vendeur/mois + 3–4 par essai ⇒ ≈ 60–100/jour | ≈ 200–300/jour (pointes au-delà) | ≈ 600–900/jour | **≈ 3 000 vendeurs** (pointes d'inscriptions plus tôt) ; plus tôt encore si les e-mails de l'Auth (confirmation, mot de passe) passent par le même compte | Brevo Starter ≈ 9–25 €/mois | les factures Pro partent déjà de la boîte du vendeur (§2.9) ; garder les e-mails de l'Auth sur un autre canal que les relances |

**Totaux estimés par mois** (hébergement + envoi, hors Stripe) : aujourd'hui ≈ 25 $ ; **1 000** ≈ 70–110 $ ;
**3 000** ≈ 230–330 $ ; **10 000** ≈ 650–900 $ (dont ≈ 330 $ d'égress des sauvegardes complètes, évitables).

**Ce qui casse en premier** : (1) le contrat Vercel Hobby au premier client payant ; (2) la 13e fonction ;
(3) le serveur de base Micro vers 300–500 actifs (déjà 37/60 connexions) ; (4) l'égress des sauvegardes complètes
vers 900 vendeurs ; (5) Brevo vers 3 000.

## 4. Ce qui a été corrigé dans le code

- **La 057** (base) et son audit — ci-dessus.
- Rien d'autre : les leviers du tableau changent une règle ou un comportement (sauvegarde incrémentale, rythme des
  mises en production, script Gmail moins fréquent, regroupement des lectures de `push_prefs` / `push_subs` qui
  portent les gardes « pas su ») et demandent chacun un lot avec son banc. Étudié et **écarté** comme pas sûr :
  sauter le déploiement Vercel d'une fusion qui ne touche que `docs/` (`ignoreCommand`) — `verif-prod.yml` et
  `controle-prod.yml` attendent que CE commit soit en ligne (`scripts/attendre-deploiement.mjs`) et tourneraient au
  rouge.

## 5. Gestes de Julien

1. Coller `supabase/essais/057-essai-annule.sql` puis `supabase/migrations/057-conseils-supabase.sql` (éditeur SQL).
2. Supabase → Auth → connexions en **pourcentage**.
3. Vercel **Pro** avant le premier client payant.
4. Décider : sauvegarde incrémentale ; un rythme de mises en production (par paquets) ; serveur Small dès ≈ 300 actifs.
