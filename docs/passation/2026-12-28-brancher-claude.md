# 28 déc. — « Brancher Claude » : le connecteur MCP de VRM, en lecture seule (lot v18-mcp)

Julien : « brancher Claude sur leur compte VRM, pour demander combien j'ai vendu cette semaine », puis « voir les évolutions ».
Un vendeur ajoute VRM comme **connecteur personnalisé** dans Claude ; Claude lit SES chiffres, avec les règles de l'app.
Aucune IA ne tourne chez Julien (§2.9) : c'est le Claude du vendeur qui réfléchit, VRM ne fait que des lectures.

## Ce qui est servi (aucune 13e fonction)

| adresse | réécrite vers | quoi |
|---|---|---|
| `POST /mcp` | `api/ship-reminders.js?moment=mcp` | le serveur MCP (Streamable HTTP, JSON, sans session ; GET ⇒ 405) — ici parce que les lectures du bilan (`lireDonneesBilan`) y vivent |
| `/.well-known/oauth-protected-resource[/mcp]` | `api/compte.js?mode=claude&etape=ressource` | RFC 9728 |
| `/.well-known/oauth-authorization-server` | `…&etape=serveur` | RFC 8414 (S256 seul, client public) |
| `/oauth/register` | `…&etape=inscrire` | inscription dynamique SANS état (le `client_id` signé porte ses adresses de retour) |
| `/oauth/authorize` | `…&etape=autoriser` | ⇒ `https://vrm.center/?claude=<demande>` (l'écran d'accord de l'app) |
| `/oauth/token`, `/oauth/revoke` | `…&etape=jeton`, `…&etape=revoquer` | code (5 min, une fois), accès 1 h, renouvellement 30 j TOURNANT |
| — | `…&etape=voir`, `accord`, `connexions` | l'app : lire la demande, SON accord (session), SES connexions (couper, tout couper) |

## Le modèle de sécurité
- Le vendeur vient du **jeton vérifié** (signé HMAC, puis retrouvé par son EMPREINTE dans SA ligne `vrm_claude`) ; jamais d'un
  argument : un argument inconnu (`owner`…) est refusé, chaque outil a un schéma fermé (`additionalProperties: false`).
- La ligne `vrm_claude` (dans `app_data` du vendeur, écrite par comparer-et-échanger) ne garde que des **empreintes sha256**.
- Adresses de retour admises : claude.ai, claude.com (et leurs sous-domaines, https), le poste local (http://localhost…).
- PKCE S256 obligatoire ; un code rejoué est refusé ; un ancien renouvellement rejoué **coupe la connexion**.
- Débit par jeton (avant toute lecture) et par connexion (`claude`, `claude-jeton` dans `api/_lib/debit-vendeur.js`) ; jamais
  par adresse IP (les appels de Claude partagent les adresses de ses serveurs).
- Une panne ne fuit rien (message générique) ; la ligne illisible ⇒ 503, jamais « aucune connexion ».
- Clé de signature : `CLAUDE_MCP_SECRET` (≥ 32 caractères) si posée, sinon dérivée de la clé de service. **Rien à poser.**

## Les outils (8, tous `readOnlyHint`)
`ventes`, `argent` (vendu, reçu daté au versement, bénéfice brut publié par Ventes), `evolution` (période en cours à date vs la
précédente sur autant de jours, et la précédente entière), `serie` (jour / semaine / mois : un trou est `null`, jamais 0),
`colis` (à envoyer, à retirer), `annonces_en_ligne`, `messages` (non lus), `favoris` (envoyés, réponses, offres acceptées).
Règles : `calculerBilan` (= `ventesFaites` / `ventesDeclarables` de l'app, copie refabriquée), `beneficeSemaine`,
`colisDuResume`, `enLigneWidget`, `ecartPct`. Chaque réponse dit sa portée, sa période et sa couverture (« au moins », « — »).
L'offre : abonnement coupé ⇒ rien ; 9,99 € Vinted (l'app fermée) ⇒ rien ; sans les calculs (Starter) ⇒ ni ventes ni argent,
colis / annonces / messages restent (la règle du widget, `droitsDeRegle`).

## Ce qui reste (dit « pas su » avec sa raison, jamais inventé)
- Top marques / tailles / catégories, délai avant vente, ventes obtenues par les favoris, stock par numéro, filtre par compte,
  liste courte des messages : ces notions vivent sur l'APPAREIL (`vrm_stats_ventes`, `vinted_nums_physiques`… hors `SYNC_KEYS`).
  Il faut d'abord que l'app les PUBLIE (un propriétaire, une ligne), puis un outil les lit.
- Inscrire VRM à l'annuaire des connecteurs de Claude (démarche hors dépôt, pas faite).

## Preuves
`node scripts/audit-claude-mcp.cjs` (52 contrôles ; mutations `--mutation=signature|empreinte|pkce|zero|offre|args|proprietaire`
toutes rouges) ; banc `scripts/bancs/brancher-claude.cjs` (390 / 1512, clair / sombre).
