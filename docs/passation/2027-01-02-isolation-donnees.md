# 2 janv. 2027 — « vérifie bien que chaque donnée des utilisateurs est bien isolée »

Mesuré sur la VRAIE base, en lecture seule (définitions des règles, aucun contenu lu), puis sur une base jetable.

| quoi | résultat |
|---|---|
| Tables de `public` | 80 sur 80 avec le verrou par ligne (RLS) actif (73 sans aucune règle : le serveur seul) |
| Visiteur sans compte (`anon`) | ne lit ni n'écrit aucune ligne ; `app_data` et `vinted_accounts` : règle `vrm_anon_ferme` = jamais |
| Vendeur connecté | n'a de droits que sur `app_data`, `vinted_accounts` (lecture et écriture), `abonnements`, `detourage_usage`, `vrm_agent_commandes/journal/vendeurs` (lecture) ; chaque règle qui OUVRE exige `owner = auth.uid()`, les autres (`abonnement_requis`, `vrm_*_privee`) ne font que RESTREINDRE |
| Jetons eBay | jamais lisibles par un navigateur (`vrm_jetons_ebay_serveur`) |
| Essai en vrai | un vendeur inventé (rôle `authenticated`, identifiant qui n'existe pas), transaction en lecture seule, annulée : 0 ligne partout, 0 fichier |
| Fichiers | 4 espaces, tous privés ; chacun son dossier à son identifiant ; `groupes` = image d'un groupe, visible des membres ou de l'annuaire, c'est son rôle |
| Fonctions à droits élevés | 60 : accès, communauté, annuaire et accompagnement ; aucune appelable sans compte, toutes à `search_path` fixé |
| Attaque simulée (`audit-isolation-base`) | toutes les migrations sur une base jetable, le vendeur B attaque A (lire, écrire, appeler chaque fonction, fichiers) : 52 vrais, 0 rouge |
| Serveur | `rls-base`, `cloisonnement`, `routes-auth`, `acces-matrice`, `securite-*`, `jetons-vinted`, `secrets`, `secrets-client`, `proprietaire-email`, `un-compte` : verts |

Reste, sans fuite : l'outil de Supabase conseille des codes par email à 8 chiffres (réglage du tableau de bord) et un `search_path`
fixé sur la petite fonction `famille` (sans droits élevés). Rien n'a été changé en production.
