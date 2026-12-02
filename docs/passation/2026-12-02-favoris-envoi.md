# 2 déc. 2026 — Favoris : l'envoi par la page ne partait plus (extension 5.501.0, capacité `favorispiste`)

Branche `claude/favoris-envoi`. Julien : « je veux que tu corriges les bugs sur l'envoi aux favoris, ça ne marche pas », puis
« ça marchait il y a deux ou trois versions de l'extension », et « ça marchait sans requête ».

## Le diagnostic (vraie base, lecture seule, projections seulement)

**Les lignes de file** (`favoris_file_*`, 6 files, toutes à Julien) :

| période | chemin de l'extension | résultat |
|---|---|---|
| 27 nov. → 1er déc. 9 h | 5.455 → 5.475 : requêtes tirées depuis la page vinted.fr (« comme Vintex ») | **7 envoyés** (27 nov. ×2, 29 nov. ×2, 1er déc. 8 h 57–9 h 00 ×3), étape « confirmation », 3 écrits chacun |
| 1er déc. 9 h 00 | idem | `POST …/messaging/main/inquiries` **403 ×4** (relevé passif `seen_urls`) ⇒ pause ; 11 h 10 : 1 « à vérifier » (`reponse_inconnue`) |
| 1er déc. 13 h 38 | 5.476 (par la page) | 1 annulé, cause `onglet` (l'onglet de travail perdu — corrigé par la PR #1596, **pas encore fusionnée**) |
| 2 déc. 12 h 57 → 14 h 49 | 5.487 puis 5.489 (par la page), un compte | **4 sur 4** `refuse · element_introuvable · element_absent:conversation-pas-ouverte`, 0 écrit |
| 2 déc. 18 h 23 | 5.495 | 1 « pas parti » tranché (`tranche: pas_parti`) après relecture par la page |

⇒ **Depuis la 5.476, aucun favori n'est parti par la page.** Ce qui « marchait il y a deux ou trois versions », c'était le
chemin des requêtes de la 5.455–5.475 (des `fetch` tirés depuis l'onglet vinted.fr, sans en-tête d'autorisation) : c'est
précisément ce chemin que Vinted a refusé (403 sur `inquiries`) le 1er déc. à 9 h, et que la décision du 1er déc. (« aucune
requête directe ») a retiré. Il n'est pas rétabli.

**Ce que la page a fait pendant les 4 échecs** (`harvest_{compte}_seen_urls`, formes seulement) : `POST
…/checkout/purchases/check_availability` (réponse avec `mark_as_sold` et `reservation` : la vue VENDEUR d'une conversation),
`GET …/transactions/{n°}/offers/seller_options`, `GET …/phishing/educations/safety-passive-reminder/{uuid}/status` (le rappel de
sécurité d'une conversation). **Aucun `POST …/inquiries` et aucun `GET …/messaging/main/conversations/{uuid}` de la page**, alors
qu'inject.js est posé au tout début de chaque page (`world: MAIN`, `document_start`) et qu'il relève bien ces deux adresses dans
les autres conversations. Et l'étape a attendu 25 s sans jamais voir `/inbox/{n°}` ni `/inbox/{uuid}` dans la barre d'adresse.

⇒ La page de Vinted montre la conversation du favori (ouverte chez Vinted, côté serveur) **à une adresse qui n'est pas
`/inbox/{uuid}`** ; VRM attendait la requête de création ou l'uuid dans l'adresse (la forme relevée le 23–24 nov.), ne voyait ni
l'un ni l'autre, et concluait « conversation pas ouverte ». L'adresse exacte n'est pas dans la base (les `travail_*`, les
`noterDiag` restent dans le navigateur) : elle se mesure chez lui (geste plus bas).

**Écartés, chiffres à l'appui** : pas de pause 403/429 le 2 déc. (`ext_appareil.flux.vinted.refus` vide, `koStatut` nul) ; pas
de captcha ; plafonds loin d'être pleins (`actions_compte` : 2 favoris réservés à 12 h 47 et 12 h 50, 1 à 14 h 45 ; 15/h) ; le
404 de `my_orders` (×12) n'est ni un 403 ni un 429 : il ne pose aucune pause ; compte de l'onglet = celui des favoris (sinon la
cause serait `compte`).

**Deux défauts de code trouvés sur le chemin :**
1. « Conversation pas ouverte » était traité comme « page pas prête » : le toucher de la ligne (ou l'adresse du favori) était
   **refait deux fois** (`peutReessayer`) — 3 × 25 s par favori, alors que la page avait peut-être déjà ouvert la conversation.
   L'audit le montre sur le code d'avant (`["favoriOuvrir","favoriOuvrir","favoriOuvrir"]`).
2. Une conversation montrée sur `/inbox/{uuid}` dont la page n'avait pas relu l'ancien n° finissait « à vérifier »
   (`creation_non_confirmee`) **pour toujours** : rien ne la relisait.

**Les navigateurs de Julien** (`ext_appareil_*`, le 2 déc.) : 5.495.0, 5.489.0, 5.487.0, 5.476.0 et **5.474.0** (encore le
chemin des requêtes) ; relevés `seen_urls` aussi en 5.455.2 et 5.454.1 sur deux autres comptes.

## La correction (5.501.0)

- **inject.js** (`noteUuidConvVu`) : l'uuid de conversation que porte une adresse appelée par la PAGE
  (`…/messaging/main/conversations/{uuid}…`, `…/safety-passive-reminder/{uuid}/status`) est gardé dans la page seulement
  (aucun envoi, aucun stockage, aucune requête). Jamais le corps.
- **vrm-formulaire.js** `favoriOuvrir` : la conversation pas trouvée ⇒ `conversation-pas-ouverte-{sorte}` (`item-want-it`,
  `inbox-want-it`, `inbox`, `inbox-autre`, `notifs`, `item`, `autre` — un nom de code, jamais une valeur) : cette sorte arrive
  telle quelle sur la ligne du favori (`cause`), la prochaine tentative la dit dans la base. S'il n'y a qu'UN uuid vu depuis le
  toucher (depuis le chargement pour l'adresse du favori), il est rendu comme **piste** (`candidat`) ; zéro ou plusieurs ⇒ aucune.
- **vrm-formulaire.js** `trouverConv` (nouvelle étape de LECTURE) : sur `/inbox/{uuid}` exactement, l'ancien n°, les personnes
  et les articles que la réponse de Vinted À LA PAGE porte (`__vrmConvCore`). Autre adresse ⇒ `identite`.
- **background.js** : la piste (ou l'uuid montré sans son ancien n°) ⇒ `/inbox/{uuid}` ouvert dans l'onglet de travail (budget de
  lecture, file des gestes) ; la conversation n'est prise que si UNE personne et c'est CE destinataire, et aucun autre article
  (`identitePisteFavori`) ; ensuite la vérification d'avant reste entière (`lireConversationPage`, `filDepuisMessagerie` : un
  article — par la commande s'il le faut —, une personne, aucun message de lui). « Conversation pas ouverte » n'est plus jamais
  refaite.
- Gardes inchangées : aucune requête de VRM vers Vinted, compte de l'onglet relu avant chaque geste, plafonds réservés d'avance,
  rythme au hasard, pause sur tout 403/429 (aussi pendant la piste), captcha ⇒ arrêt, une chose à la fois, registre « jamais
  deux fois », offre avant le message.

## Preuves

- `scripts/audit-favoris-piste.cjs` (vrai background.js par `_fond-vm` + vrais inject.js et vrm-formulaire.js dans Chromium) :
  **15 verts** ; sur `origin/main` (5.495.0) : **11 rouges** ; `--prouve` : 7 mutations, toutes rouges. La fausse page connaît la
  forme mesurée (`messagerie: 'serveur'`, `'uuidSeul'`).
- Audits des favoris (`audit-*favori*`, cloche, interface, comme-bleam, onglet de travail, rythme), `audit-coherence`,
  `audit-extension-zip` : voir le corps de la PR.

## Ce qui reste SUPPOSÉ

Que l'uuid du rappel de sécurité soit celui de la conversation : jamais vu chez lui. Ce n'est qu'une piste : s'il ne l'est pas,
`/inbox/{uuid}` ne montre pas la conversation, rien n'est pris, rien ne part, et la cause dit la sorte de page. Si la piste ne
suffit pas, la mesure ci-dessous dit la vraie adresse.

## Geste de Julien

Installer **5.501.0** (remplacer le dossier, puis ⟳ dans CHAQUE Chrome — un Chrome est encore en 5.474.0), puis lancer un envoi
à 1 favori. S'il ne part toujours pas : VRM → Plus → Extension → « Observer Vinted (10 min) », relancer ce favori, puis
« Envoyer l'observation » (la frise dira l'adresse exacte de la conversation du favori).
