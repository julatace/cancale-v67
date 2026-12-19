# Passation générale — 19 décembre 2026 (soir)

À lire en premier par la session suivante, avant `2026-11-23-passation-generale.md`.
Toutes les données citées ici sont des comptes (nombres), jamais une donnée réelle.

## 1. Ce qui part en ligne : le train 3 (PR #2304, `claude/train3-19dec`, extension 5.720.0)

Une seule version d'extension pour tout le train : **5.720.0**. Les numéros 5.709 à 5.719 ont été
réservés par les branches et ne sont jamais servis.

| PR | quoi |
|---|---|
| #2276 | l'extension lit TOUT le dressing (Orion d'abord par la page, plus de plafond de pages) |
| #2277 (dans #2283) | À retirer : un point = une carte, même adresse côte à côte |
| #2278 | extension simulée de bout en bout ; jetons refusés ⇒ repli sur la page (le PDF du bordereau arrivait jamais) |
| #2280 | messages aux intéressés Leboncoin et Vestiaire (« Relire mes articles », « Relire mes messages ») |
| #2281 | relances : 6 règles prédéfinies, écran compact (une ligne par règle, une feuille par règle) |
| #2282 | « Mes chiffres » : statistiques du vendeur tous sites |
| #2283 | Achats « Arrive à » : le point choisi de CHAQUE commande lu dès le paiement (`lirePointCommande`) |
| #2284 | Republier à la main : photos nettes, une seule fois (doublons par fichier, plus grande variante, aucun ré-encodage) |
| #2286 | audit complet ; garde réseau Node (aucun audit ne lit plus la production) |
| #2297 @ 066c1e72ee (si vert) | Orion : ventes et achats finis lus une fois puis seulement le nouveau (`lecturenouveau`) ; cause : la liste « Mes commandes » ne finissait jamais (25 pages relues à chaque visite) |
| #2290 @ f136ca38b8 | puces choisies égales aux autres ; logos de site en carré « tuile » (OK de Julien) |

Détail exact (inclus, écartés, CI) : le corps de la PR #2304.

**Gestes de Julien après la mise en ligne** : installer 5.720.0 (remplacer le dossier, ⟳ dans chaque
Chrome ; Orion : `VRM-Orion-dossier.zip`) ; Vestiaire : ouvrir « Mes articles » puis « Relire » ;
Leboncoin : répondre une fois à la main à un intéressé puis « Relire mes messages ».

## 2. Migrations

- **066, 067, 068 appliquées par Julien le 19 déc. au soir** (SQL Editor), vérifiées par lecture :
  19 fonctions et 3 tables présentes, RLS active sans politique (accès par les fonctions seulement).
  Elles n'apparaissent pas dans `list_migrations` (collées à la main), c'est normal.
- Reste à venir : la migration du partage de groupe (PR #2298, prochain numéro libre dans
  `supabase/brouillons/`). Toujours pas appliquées : 016 (équipe), 052, 053, 059, 061 (fichier), 062.

## 3. En cours, PAS dans le train (une PR par chantier, aucune fusionnée)

| PR | chantier | état / reste à faire |
|---|---|---|
| #2285 | Achats refait (onglets À retirer · En route · À confirmer · Terminés · Annulés, filtre par compte, Kops par compte intérieur, codes en héros, `verifierPoint`, 130 colis « fini » encore à retirer) | intègre #2283 ; retirer « Itinéraire » partout (refusé par Julien) ; transporteur une seule fois ; eBay hors Achats ; liste de l'audit design §7 |
| #2279 | clic partout + bouton « Imprimer » sur chaque vente (ouvre le PDF directement) | preuve rouge sur l'ancien code et capture après le correctif CSS 3ee560c4e1 |
| #2288 | voyant de l'extension + notifications | + règle du 19 déc. (drapeau `vrmLectureCommandes` mode rattrapage/nouveau, #2297) : aucune notification « nouvelle vente » pour une vente ancienne découverte au rattrapage, une ligne « Le robot VRM lit tes ventes… » |
| #2292 | transporteur juste (DHL lu GLS, jamais « inconnu » sur une vente qui a un bordereau) | |
| #2293 | photos des ventes nettes (plus grande taille connue) | |
| #2295 | lectures Vinted adaptatives (alerte « API 400 sur 3 comptes » expliquée, table de routes en LECTURE seule) | |
| #2294 | app intelligente : fiabilité NON montrée aux vendeurs (ligne `vrm_fiabilite` → tableau admin), conseils du robot | |
| #2289 | tableau admin « Technique et statistiques » | |
| #2291 | onglets de site : un seul site ⇒ pas d'onglet de site ; « Argent » reste dans la barre | |
| #2296 · #2298 | Communauté séparée (Revendeurs / Mes groupes, un seul « Créer un groupe ») · partage consenti au créateur du groupe | migration à appliquer pour #2298 |
| #2290 (suite) | puce eBay cachée sous le bouton des comptes ; 2–3 directions (dégradés, profondeur, infos sur les rangées, AUCUN glissement) ; phase 0 de l'audit design | |
| #2299 · #2302 | revue logique de tous les écrans · chasse aux doublons | « Prix — » dans la fiche alors que la rangée dit 30 € ; Messages Leboncoin marqués « V » |
| #2300 | Ventes s'ouvre plus vite | |
| #2287 | Stock sans les articles vendus | |
| #2301 | audit design (document seul) | `docs/audits/2026-12-19-audit-design.md` : notes par écran, plan en 4 phases, listes par propriétaire |
| (à venir) | chargement gris à l'ordinateur en sombre : le squelette doit avoir le noir v4 (#0B0B0D) | branche `claude/chargement-noir-19dec` |

Prochaine mise en ligne groupée : une seule version d'extension (5.721.0 ou plus), jamais une
version déjà servie.

## 4. Décisions de Julien du 19 déc. (s'ajoutent à CLAUDE.md)

- **Aucun geste de glissement** (« j'en veux pas »).
- **Dégradés subtils et profondeur permis**, en restant pratique ; l'essentiel visible sur chaque rangée sans toucher.
- Le style de « Mes chiffres » est la référence pour tout le site.
- Achats : onglets À retirer · (En route) · À confirmer · Terminés · Annulés ; filtre par compte
  (chaque Vinted, Vestiaire, Leboncoin, les comptes intérieurs de Kops) ; **pas d'eBay dans Achats** ;
  les codes et les points relais d'abord ; le NOM du point (« Super U »), jamais une rue ; **pas de lien « Itinéraire »**.
- Une vente qui a un bordereau n'est jamais « transporteur inconnu ».
- « Imprimer » sur chaque vente, qui ouvre le PDF directement ; l'impression groupée reste.
- Vendeur sur Vinted seul ⇒ une app globale sans onglet de site ; plusieurs sites ⇒ onglets avec le propre à chaque site.
- La fiabilité des données ne s'affiche PAS aux vendeurs : compte rendu dans les statistiques admin de Julien.
- Anomalies détectées : jamais de spam, toujours expliquées, un geste.
- L'extension s'adapte seule aux changements de Vinted (pas une version du Chrome Web Store par semaine).
- Groupes : consentement à l'entrée, le créateur voit ventes et achats des membres, le membre cache marques et champs.
- Ventes et achats finis : lus une fois ; annonces et en-cours : relus à chaque visite.
- Pas de notification « nouvelle vente » pour une vente ancienne que le robot découvre.
- Logos de site : forme « tuile ».

## 5. Gestes encore attendus de Julien

Voir CLAUDE.md « Gestes encore attendus » (Chrome Web Store, Stripe, `editeur.js`, SMTP, modèles
d'e-mails Supabase, script Gmail, 016), plus : installer 5.720.0 ; la migration du partage de groupe quand elle sera prête.

## 6. Méthode (ce qui a marché, ce qui a coûté)

- Chaque chantier sur sa branche et son worktree `/home/user/wt-*`, poussé à chaque commit.
- Les captures se regardent AVANT de les montrer (390 sombre au minimum) : logique ET beauté.
- La machine sature : un build à la fois (`flock /tmp/vrm-build.lock`), supprimer `dist` ; le 19 déc.
  le disque est monté à 99 % — les vieux dossiers `/tmp/vrm-*` et `/tmp/audit-*` (> 12 h) se suppriment sans risque.
- Ne jamais vider le scratchpad partagé (un agent l'a vidé et effacé des captures d'un autre).
