# Stratégie vidéos — « 25 vidéos par jour, 5 langues, presque tout automatique »

*23 décembre 2026 · pour Julien · document de réflexion : rien n'a été publié, aucun compte n'a été créé,
aucune donnée réelle n'a été utilisée.*

**Ta demande** (23 déc.) : « réfléchir à une stratégie pour publier 25 vidéos par jour : 5 vidéos dans
chaque langue, sur chaque plateforme, en presque full automatique. »

**La réponse courte**
1. **Publier automatiquement est possible** sur TikTok, YouTube, Instagram, Facebook et Pinterest, mais
   **chaque plateforme veut d'abord valider ton « application »** (de quelques jours à quelques semaines).
   Le plus rapide : passer par un outil de planification déjà validé (Metricool, Buffer…), pas par ta propre app.
2. **25 vidéos différentes par jour, c'est une mauvaise idée** : les plateformes cachent les vidéos
   « répétitives, faites à la chaîne » et ton compte entier peut perdre sa portée. Ce qui fait venir des
   clients : **1 à 2 vraies vidéos par jour, en français d'abord**, publiées telles quelles sur 3 ou 4
   plateformes (soit 3 à 8 publications par jour).
3. **⚠️ Une incohérence à régler avant de faire des vidéos en anglais, allemand, espagnol ou italien** :
   VRM **s'ouvre en français** et le choix de la langue est **caché** depuis le 18 déc.
   (`CHOIX_LANGUE_OUVERT = false`, `src/i18n/index.js`). Un Allemand qui arrive par une vidéo en allemand
   tombe sur une app en français : la vidéo est perdue. Voir §2.4 pour l'ordre proposé.
4. La chaîne de fabrication **existe déjà à moitié dans le dépôt** : VRM sait déjà filmer sa propre app avec
   un revendeur inventé (`scripts/films/`, les vidéos du « ? »). On l'étend pour produire des vidéos verticales.
5. **Mesurer** : VRM compte déjà les visites de vrm.center **par site d'origine** (TikTok, YouTube, Instagram…),
   mais **ne lit pas les liens de suivi (UTM)** et ne relie pas une inscription ni un paiement à une vidéo.
   Voir §5.

---

## 1. Les plateformes — ce qu'elles permettent VRAIMENT

**Comment ce chapitre a été vérifié** : les pages officielles (developers.tiktok.com, developers.google.com,
developers.facebook.com, developers.pinterest.com, developer.x.com) **ont été refusées par le réseau de cette
session**. Les informations viennent de **recherches web** (extraits des moteurs, souvent la page officielle
elle-même, parfois un blog). Chaque ligne porte son lien. **Tout chiffre marqué « à vérifier » doit être relu
sur la page officielle avant de construire quoi que ce soit** : ces règles changent souvent.

### 1.1 TikTok — Content Posting API

| | |
|---|---|
| **Ce que ça permet** | Envoyer une vidéo depuis un programme, soit **publiée directement** (« Direct Post »), soit **déposée dans tes brouillons** (« Upload ») : tu ouvres TikTok et tu touches « Publier ». |
| **Validation** | Créer une app sur TikTok for Developers, demander les droits `video.publish` (direct) ou `video.upload` (brouillon), puis passer un **audit**. **Tant que l'app n'est pas auditée : vidéos en PRIVÉ seulement**, le compte doit être privé, 5 comptes au plus par 24 h ; une tentative vers un compte public est refusée (erreur `unaudited_client_can_only_post_to_private_accounts`). |
| **Limites par jour** | Un plafond d'environ **15 publications par jour et par compte**, partagé entre toutes les apps qui publient sur ce compte (TikTok le donne comme « typique », pas comme fixe — **à vérifier**). Plafond de créateurs actifs par app, fixé d'après ce que tu déclares dans le formulaire d'audit. |
| **Interdit** | Contenu non original ou recopié sans changement créatif ⇒ **exclu du fil « Pour toi »** ; contenu réaliste fait par IA **non étiqueté** (TikTok peut poser l'étiquette lui-même, elle ne s'enlève plus) ; spam, comportement coordonné non authentique. |
| **Sources** | https://developers.tiktok.com/doc/content-posting-api-get-started · https://developers.tiktok.com/doc/content-posting-api-reference-direct-post · https://developers.tiktok.com/doc/content-sharing-guidelines · https://www.tiktok.com/community-guidelines/en/integrity-authenticity/ · https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content · résumé tiers : https://dev.to/uplonic/tiktok-content-posting-api-rules-and-pitfalls-in-2026-4c50 |

**Conséquence pratique** : en passant par **un outil déjà audité** (Metricool, Buffer, Later, Postiz en ligne…),
tu n'as pas d'audit à faire. Construire ta propre app ne vaut le coup que si tu dépasses ce que ces outils font.

### 1.2 YouTube Shorts — YouTube Data API v3

| | |
|---|---|
| **Ce que ça permet** | Envoyer une vidéo (`videos.insert`) ; une vidéo verticale de moins de 3 min devient un Short. |
| **Quota** | **10 000 unités par jour** par projet Google ; un envoi de vidéo coûte **1 600 unités** ⇒ **6 envois par jour** environ avec le quota de départ. Une page parle plutôt de « 100 envois par jour » dans un compteur à part : **les deux se contredisent, à vérifier**. Plus de quota ⇒ formulaire d'**audit de conformité**. |
| **Validation** | Écran de consentement Google à faire vérifier. D'après de nombreux retours, une app **non vérifiée** voit ses vidéos envoyées **bloquées en privé** — **à vérifier**, la recherche ne l'a pas confirmé sur une page officielle. |
| **Interdit** | Depuis le 15 juillet 2025, le contenu **« inauthentique »** (générique, répétitif, fait sur un modèle, fait à la chaîne) n'est plus monétisable, et YouTube a dit renforcer la lutte contre ce qui ressemble à du spam. Contenu réaliste modifié ou **synthétique** (voix clonée, visage inventé) : case de **déclaration** obligatoire à l'envoi (**à vérifier** sur la page d'aide). |
| **Sources** | https://developers.google.com/youtube/v3/determine_quota_cost · https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits · https://techcrunch.com/2025/07/09/youtube-prepares-crackdown-on-mass-produced-and-repetitive-videos-as-concern-over-ai-slop-grows |

### 1.3 Instagram Reels — Instagram Graph API (Meta)

| | |
|---|---|
| **Ce que ça permet** | Publier un Reel en deux temps (créer un « conteneur », puis le publier). Toute vidéo publiée par l'API sort en Reel depuis juillet 2023. |
| **Conditions** | **Compte professionnel** (Créateur ou Entreprise), relié à une Page Facebook selon la méthode de connexion ; app Meta avec **examen de l'app** (« App Review ») pour le droit `instagram_content_publish`, et vérification de l'entreprise. |
| **Limites par jour** | **50 publications par API par 24 h glissantes** (une page Meta dit 100, d'anciennes pages disent 25 : **à vérifier**) ; 400 conteneurs par 24 h. |
| **Interdit** | Contenu recopié (Meta pousse le contenu original et baisse les reprises) ; contenu IA réaliste non signalé (étiquette « Info IA ») ; comptes faux ou coordonnés. |
| **Sources** | https://developers.facebook.com/docs/instagram-platform/content-publishing/ · https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/content_publishing_limit |

### 1.4 Facebook (Reels de Page)

- Même maison que Instagram : une **Page Facebook**, une app Meta, un examen de l'app (`pages_manage_posts`…).
  Le plus simple : **Meta Business Suite** (gratuit) publie le même Reel sur Instagram et Facebook en une fois,
  et sait le **programmer**, sans aucune API. Limites exactes de l'API Reels de Page : **à vérifier**
  (https://developers.facebook.com/docs/video-api/guides/reels-publishing).
- Le public Facebook des revendeurs existe (groupes « Vinted entre nous », etc.), mais les groupes interdisent
  presque tous la publicité : **pas de publication automatique dans les groupes** (spam, compte bloqué).

### 1.5 Pinterest

- API gratuite. **Accès « Trial »** au départ : épingles **privées**, environ 1 000 requêtes par jour, et selon
  plusieurs guides **pas d'épingle vidéo** ; l'**accès « Standard »** (public) se demande avec une **vidéo de
  démonstration** de ton app. Sources : https://developers.pinterest.com/docs/key-concepts/access-tiers/ ·
  https://developers.pinterest.com/docs/reference/rate-limits.md (détails vidéo : **à vérifier**).
- Intérêt pour VRM : **faible** (Pinterest sert surtout à l'inspiration mode, pas aux outils de revendeur).
  Avantage : un lien cliquable sur chaque épingle. À garder pour plus tard.

### 1.6 X (Twitter)

- Le palier gratuit (500 publications par mois) n'est plus ouvert aux nouveaux développeurs selon les sources
  de 2026 ; on paie à l'usage (environ 0,01 à 0,20 $ par publication selon qu'il y a un lien — **les sources se
  contredisent, à vérifier** sur https://developer.x.com). Public de revendeurs **faible** en France.
  **Pas prioritaire.**

### 1.7 Ce qui est interdit partout (et ce qui ferait le plus de mal à VRM)

| interdit | pourquoi c'est grave pour toi |
|---|---|
| **Contenu répétitif / fait sur un modèle** (même vidéo à peine changée, même voix, même musique, 25 fois par jour) | Exclu des recommandations (TikTok « Pour toi », YouTube) : les vidéos ne sont vues par personne, et c'est le compte entier qui est jugé. |
| **Plusieurs comptes qui publient la même chose** pour gonfler la portée | « Comportement coordonné non authentique » : suppression des comptes. Avoir **un compte par langue** est permis (beaucoup de marques le font) **tant que chaque compte publie son propre contenu** dans sa langue. |
| **IA réaliste non étiquetée** (voix clonée qui te fait parler, visage généré, faux témoignage) | Étiquette forcée, baisse de portée, retrait. En Europe, l'AI Act (article 50) impose aussi de signaler les contenus de type « deepfake » depuis août 2026 (**à vérifier** pour une voix de synthèse sur une démo d'écran). |
| **Faux avis, faux clients, faux chiffres** | Interdit partout **et** contraire à ta règle §2.3 « n'invente jamais de données ». Aucune vidéo ne montre un chiffre de vente inventé présenté comme vrai. |
| **Promesses sur Vinted** (« indétectable », « anti-ban », « Vinted ne verra rien ») | Contraire à tes refus (§3 : pas de maquillage). Et une vidéo virale qui montre un robot sur Vinted attire l'attention de Vinted. Parler **d'organisation, de compta, de colis, de temps gagné**, pas de « robot qui contourne ». |
| **Montrer de vraies données** (pseudos d'acheteurs, adresses, codes de retrait, tes comptes) | Vie privée des acheteurs (RGPD) et sécurité de tes comptes. Toutes les vidéos se tournent sur le **mode exemple** ou le « monde des films » (revendeur inventé). |

---

## 2. Est-ce que 25 vidéos par jour est une bonne idée ?

### 2.1 Ce que veut dire « 25 »

« 5 vidéos dans chaque langue, sur chaque plateforme » peut se lire de deux façons :
- **5 vidéos par jour × 5 langues = 25 vidéos**, chacune publiée sur 5 plateformes ⇒ **125 publications par
  jour** ;
- ou **25 publications par jour au total**.

La première lecture dépasse déjà les plafonds techniques (YouTube : environ 6 envois par jour avec le quota de
départ ; TikTok : environ 15 par compte) et surtout les seuils où les plateformes jugent un compte « usine ».

### 2.2 Sans complaisance

- **Personne ne regarde 5 vidéos par jour d'un même logiciel.** Les comptes d'outils qui marchent (SaaS de
  revendeurs, outils Notion, applis de budget) publient **1 à 2 vidéos par jour**, rarement plus.
- **Une vidéo vue 50 fois ne vend rien.** Sur TikTok, chaque vidéo est d'abord montrée à un petit groupe ; si
  les gens décrochent, elle s'arrête et **le compte perd la confiance de l'algorithme**. 25 vidéos moyennes
  font plus de mal qu'une bonne.
- **Une vidéo faite entièrement par IA (voix, texte, images) se repère** et est mise de côté (TikTok, YouTube et
  Meta ont tous durci leurs règles en 2025). Ce qui marche pour un outil : **une vraie personne** (ta voix, tes
  mains, ton stock de baskets) + **l'écran de l'app**.
- **Le vrai frein n'est pas le nombre de vidéos** : c'est (1) que la vidéo montre un problème que le revendeur
  vit (« j'ai 40 colis, je ne sais plus lequel est où »), (2) qu'il puisse **essayer tout de suite** (mode
  exemple, essai gratuit), (3) qu'on sache **quelle vidéo a amené quel client** (§5).

### 2.3 La cadence recommandée

| période | langues | vidéos nouvelles par jour | publications par jour | plateformes |
|---|---|---|---|---|
| **Semaines 1–2** | **FR seul** | **1** (2 les bons jours) | 3 à 4 (la même vidéo sur chaque plateforme) | TikTok, Instagram Reels, YouTube Shorts, Facebook (via Meta Business Suite) |
| Semaines 3–6 | FR + **la 2e langue** (si l'app s'ouvre dans cette langue) | 1 FR + 1 dans la 2e langue | 6 à 8 | idem, **un compte par langue** |
| Ensuite | jusqu'à 5 langues | 1 par langue, seulement pour les langues où l'app, l'aide et le paiement sont prêts | 10 à 20 | idem + Pinterest si ça rapporte |

**Règle d'or** : on ajoute une vidéo par jour **seulement quand celles d'avant amènent des inscriptions
mesurées** (§5). Republier la même vidéo sur plusieurs plateformes est permis (c'est TA vidéo) ; la publier
deux fois sur la même plateforme ne l'est pas.

### 2.4 L'ordre des langues — et l'incohérence à régler

- **Aujourd'hui l'app s'ouvre en français et on ne peut pas changer de langue** (décision du 18 déc. pour le
  lancement ; les textes sont pourtant déjà traduits en anglais, espagnol, italien, allemand). Rouvrir le choix
  = passer `CHOIX_LANGUE_OUVERT` à `true` (une session, avec ses bancs).
- **Autres trous pour l'étranger** (à dire honnêtement dans les vidéos, ou à régler avant) :
  - la **compta est française** (URSSAF, micro-entreprise ; la fiscalité par pays est un lot d'étude, pas fait) ;
  - **l'argent reste en euros** : une commande en livres ou en dollars est écartée (le Royaume-Uni et les
    États-Unis sont donc mal servis) ;
  - les **pages publiques, l'aide, les CGV et les e-mails** sont en français ;
  - la grille **9,99 / 19,99 / 24,99 €** est sur la branche `claude/train-app-6-23dec`, **pas encore sur `main`**
    (en production, c'est encore 10 / 15 / 20 €). **Une vidéo ne cite que le prix en ligne le jour où elle
    sort**, et la remise −30 % des 20 premiers seulement quand elle est en place.
- **Ordre proposé** :
  1. **Français** — ton marché, tes clients du soir, l'app est prête. **Tout commence ici.**
  2. **Allemand, puis italien, puis espagnol** — gros marchés Vinted, payés en euros. À ouvrir **une langue à la
     fois**, quand le choix de langue est rouvert, la page d'accueil traduite, et en disant « compta française
     seulement » tant que la fiscalité du pays n'est pas faite.
  3. **Anglais en dernier** — Vinted UK et eBay sont en livres/dollars, que VRM écarte aujourd'hui. Utile pour
     eBay plus tard (le « programme international eBay »), pas pour ce soir.

---

## 3. La chaîne de production presque automatique

### 3.1 Les formats qui marchent pour un outil de revendeurs

| format | durée | exemple pour VRM | qui le fait |
|---|---|---|---|
| **Démo écran du robot** | 15–25 s | « Je prends 3 photos, VRM remplit l'annonce tout seul » (le « Nouvel article » en 5 étapes avec l'analyse animée, 21 déc.) | filmé par script sur le mode exemple |
| **Avant / après** | 10–20 s | « Avant : 14 onglets, un carnet, un Excel. Après : un écran. » ; « 40 colis, lequel part aujourd'hui ? » | ta voix + écran filmé |
| **Tuto de 20 s** | 20 s | « Imprimer tous tes bordereaux d'un coup », « Savoir ce que tu dois déclarer à l'URSSAF ce mois-ci » | filmé par script |
| **Ta vraie journée** | 20–40 s | ton stock, tes cartons numérotés, ton téléphone avec VRM ouvert | **toi** (le plus fort, et le moins automatisable) |
| **Chiffres réels** | 15 s | « Ce mois-ci, VRM m'a fait gagner X heures / j'ai vu que je perdais de l'argent sur Y » | **seulement avec ton accord explicite, vidéo par vidéo**, jamais de pseudos ni de montants d'acheteurs |
| **Réponse à un commentaire** | 15–30 s | « Est-ce que ça marche avec Leboncoin ? » ⇒ la réponse filmée | script + ta relecture |

### 3.2 La chaîne, étape par étape

```
 idée (liste de 60 sujets)        ← une session Claude, relue par toi une fois par semaine
   ↓
 script 20 s en français           ← généré, puis RELU par toi (2 min par script)
   ↓
 tournage de l'écran               ← script Playwright sur le MODE EXEMPLE (aucune donnée réelle)
   ↓
 voix                              ← la tienne (recommandé) ou une voix de synthèse ÉTIQUETÉE
   ↓
 sous-titres incrustés             ← transcrits automatiquement, relus
   ↓
 déclinaison par langue            ← script traduit + relu par un natif, l'écran filmé DANS cette langue
   ↓
 planification                     ← outil de planification (Metricool, Buffer…) ou Meta Business Suite
   ↓
 mesure                            ← lien de suivi par plateforme et par langue (§5)
```

**Ce qui est automatique** : le tournage de l'écran, le montage (titres, sous-titres, format 9:16), la
traduction des scripts, la planification. **Ce qui reste à toi** : relire chaque script (2 min), dire oui ou non
à chaque chiffre réel, enregistrer ta voix (10 min pour une semaine de vidéos), répondre aux commentaires.

### 3.3 Ce qui peut tourner dans le dépôt (déjà là ou presque)

- **Le mode exemple** (`?exemple`, `src/modeExemple.js`, `src/exempleDonnees.js`) : l'app complète avec des
  données **qui ne vivent qu'en mémoire** ; rien n'est envoyé (« Mode exemple : rien n'est envoyé »).
- **Le « monde des films »** (`scripts/films/_monde.cjs`) : un revendeur **inventé** (pseudos, adresses, codes,
  montants fabriqués), servi sous la vraie forme des données.
- **Le tournage existe déjà** : `scripts/films/aide-videos.cjs` filme la vraie app (dist/) avec Playwright,
  incruste des sous-titres courts, sort des MP4 verticaux 720 × 1280 et leur piste `.vtt` (les vidéos du « ? »,
  `public/aide/videos/`). `ffmpeg` est installé dans l'environnement des sessions.
- **À ajouter par une session** (pas fait ici, ce document ne code rien) : un `scripts/films/reseaux.cjs` qui
  reprend la même mécanique pour du **1080 × 1920**, 15–25 s, avec un écran de fin « vrm.center » et la langue
  choisie (l'app traduite filmée en allemand pour la vidéo allemande — possible dès aujourd'hui dans le banc,
  même si le choix est caché pour les utilisateurs). Sortie **hors du dépôt** (`FILMS_SORTIE=`), jamais de
  vidéo de réseau commitée dans un dépôt public.
- **Rien qui publie depuis le dépôt** : les jetons d'accès TikTok/Meta/Google ne doivent jamais y entrer (dépôt
  public). La publication se fait depuis l'outil de planification.

### 3.4 Outils possibles et coût réel

Prix relevés de mémoire et par recherche, **non vérifiés sur les pages tarifs le 23 déc. (réseau refusé) —
à vérifier avant de payer**.

| besoin | outil | coût indicatif / mois | remarque |
|---|---|---|---|
| Scripts et traductions | une session Claude (ce que tu utilises déjà) | 0 € en plus | relecture native conseillée pour DE/IT/ES |
| Tournage de l'écran | script Playwright du dépôt | 0 € | déjà en place pour les vidéos du « ? » |
| Montage simple, musique libre | CapCut (gratuit / Pro) | 0 à ~10 € | les musiques « commerciales » de TikTok sont limitées pour un compte entreprise |
| Voix | **la tienne** (micro du téléphone) | 0 € | le plus crédible |
| Voix de synthèse multilingue | ElevenLabs | ~5 à 22 $ | **à étiqueter** ; ne clone ta voix qu'avec ton accord écrit et une mention « voix générée » |
| Sous-titres | Whisper en local (gratuit) ou CapCut auto | 0 € | toujours relire les noms (Vinted, URSSAF) |
| Planification multi-plateformes | Metricool, Buffer, Later, Postiz | ~0 à 30 € | déjà validés par TikTok/Meta/Google ⇒ pas d'audit pour toi ; vérifier que l'offre choisie publie **directement** sur TikTok (pas seulement un rappel) |
| Instagram + Facebook | Meta Business Suite | 0 € | programme les deux d'un coup |
| Ta propre app de publication | API TikTok + Google + Meta | 0 € d'API, mais **des semaines d'audits** | pas avant d'avoir prouvé que les vidéos amènent des clients |

**Budget de départ réaliste : 0 à 40 € par mois** (planificateur + éventuellement voix de synthèse). La
dépense qui compte est **ton temps** : environ **30 à 45 min par jour** au début (relire, voix, commentaires).

---

## 4. Plan sur 14 jours

| jour | ce qui se fait | qui |
|---|---|---|
| **J1** | Créer les comptes **en français seulement** : TikTok (compte Entreprise), Instagram **professionnel**, Page Facebook, chaîne YouTube. Même nom partout (ex. « VRM · outil revendeur »), lien de bio = vrm.center avec son suivi (§5). | **toi** |
| J1 | Choisir un planificateur (essai gratuit), y relier les 4 comptes. | **toi** (connexion) |
| J2 | Une session écrit **30 sujets** et **10 scripts** de 20 s (FR), à partir des vrais écrans. | session |
| J2–J3 | Une session ajoute le tournage vertical (`scripts/films/reseaux.cjs`) et tourne les 10 premières démos sur le mode exemple. | session |
| J3 | Tu relis les 10 scripts (20 min) et enregistres ta voix (15 min). Tu dis **oui/non** pour chaque chiffre réel. | **toi** |
| J4 | Première vidéo publiée à la main (pour voir), puis le planificateur prend le relais : **1 vidéo/jour**, à heure fixe (le soir, 19 h–21 h). | toi + outil |
| J4–J10 | Tu réponds aux commentaires chaque jour (10 min) ; les meilleures questions deviennent des vidéos-réponses. | **toi** |
| J5 | 2 vidéos « ta vraie journée » tournées au téléphone (ton stock, tes cartons) — sans pseudos ni adresses visibles. | **toi** |
| J7 | Premier bilan : vues, visites de vrm.center par provenance, inscriptions, paiements (§5). On garde les 2 formats qui marchent, on arrête les autres. | session + toi |
| J8–J13 | 1 à 2 vidéos/jour selon le bilan. Une session prépare (sans publier) l'ouverture de la 2e langue : choix de langue, page d'accueil traduite, ce qui est dit sur la compta. | session |
| **J14** | Bilan : coût par client. **Décision** : ouvrir l'allemand (ou non), monter à 2 vidéos/jour (ou non), demander l'audit d'une app à toi (ou rester sur le planificateur). | **toi** |

### Ce que tu dois faire toi-même (personne ne peut le faire à ta place)

1. **Créer les comptes** (TikTok, Instagram pro, Page Facebook, YouTube) et activer la double authentification.
2. **Relier les comptes au planificateur** (c'est toi qui te connectes ; aucun mot de passe dans une session).
3. Si un jour tu veux ta propre app : **remplir les audits** (TikTok, Google, Meta) — formulaires à ton nom, avec
   une vidéo de démonstration de l'app et les pages légales remplies (`public/legal/editeur.js` est encore vide).
4. **Ta voix et/ou ton visage** : c'est ce qui rend les vidéos crédibles. Si tu préfères une voix de synthèse,
   dis-le, et elle sera étiquetée.
5. **Dire oui ou non** à chaque chiffre réel montré.
6. **Répondre aux commentaires** (ou valider les réponses proposées).
7. Avant de citer un prix : vérifier que la grille 9,99 / 19,99 / 24,99 € et la remise −30 % des 20 premiers
   sont **en ligne** (aujourd'hui elles sont sur une branche), sinon on montre le prix en production.

---

## 5. Mesurer : quelle vidéo amène quel client

### 5.1 Ce que VRM sait déjà (vérifié dans le code le 23 déc., rien n'a été codé)

| quoi | où | ce que ça donne |
|---|---|---|
| **Visites de la page d'accueil par provenance** | `src/visitesAccueil.js`, `src/accueil/visite.js`, `api/_lib/visites-accueil.js` (5 déc.) | un compteur par jour : vue de la page, toucher « Essayer », toucher « Se connecter », **par site d'origine** dans une liste fermée qui contient déjà `tiktok`, `youtube`, `instagram`, `facebook`, `pinterest`, `x`. Aucun cookie, aucun identifiant. Lu dans l'Administration. |
| **Les UTM sont transportés, pas lus** | `src/accueil/lienEntree.js` | un lien `vrm.center/?utm_source=tiktok…` garde sa suite jusqu'au formulaire d'inscription, mais **personne ne la range** : l'inscription ne sait pas d'où elle vient. |
| **Lien de partenaire** | `src/partenaires/lien.js`, `api/_lib/partenaires.js` | `vrm.center/p/CODE` : le code est gardé sur l'appareil, rattaché au compte à l'inscription (table `partenaire_filleuls`), et chaque facture payée crée une **commission**. C'est le seul chemin qui relie déjà **inscription → paiement** à une source. |

**Limites** :
- Les applis TikTok et Instagram ouvrent les liens dans leur propre navigateur, qui **n'envoie souvent pas de
  provenance** : une partie des visites venues de TikTok sera comptée « direct ».
- Sur TikTok et Instagram, **un lien dans la légende d'une vidéo n'est pas cliquable** : seul le lien de la bio
  l'est. Sur YouTube Shorts, les liens de description ne sont plus cliquables non plus. **Un lien par vidéo est
  donc en pratique impossible** sur ces trois plateformes ; on suit **par plateforme et par langue**.

### 5.2 Ce qu'on peut faire sans coder

- **Lien de bio par plateforme et par langue**, par exemple :
  `https://vrm.center/?utm_source=tiktok&utm_medium=bio&utm_campaign=fr`
  `https://vrm.center/?utm_source=instagram&utm_medium=bio&utm_campaign=fr`
  `https://vrm.center/?utm_source=youtube&utm_medium=shorts&utm_campaign=fr`
  (aujourd'hui seule la provenance par site sera comptée, mais les liens seront prêts quand VRM lira les UTM).
- **Un mot dans la vidéo** pour les vidéos qu'on veut suivre une par une (« tape VRM20 à l'inscription ») —
  ne vaut que si l'inscription sait le lire (voir ci-dessous).

### 5.3 Ce qu'une session devra ajouter (à décider par toi)

1. **Ranger la source à l'inscription** : `utm_source` / `utm_campaign` lus au premier passage, gardés sur
   l'appareil comme le code partenaire, et **rattachés au compte une fois, par le serveur** — puis un tableau
   dans l'Administration : visites → « Essayer » → inscriptions → paiements, **par source**.
2. **Ne pas détourner le programme partenaire** pour ça : un code `/p/TIKTOKFR` marcherait techniquement, mais il
   créerait des **commissions** et un « partenaire » fictif dans la compta du programme. À éviter, sauf si une
   session ajoute un type « source interne sans commission ».
3. Facultatif : une question « Comment as-tu connu VRM ? » (une touche, liste fermée) à l'inscription — la
   seule mesure qui marche quand le navigateur de TikTok cache la provenance.

### 5.4 Les chiffres à regarder chaque semaine

| chiffre | où |
|---|---|
| vues, taux de visionnage complet, partages | statistiques de chaque plateforme |
| visites de vrm.center par provenance, touchers « Essayer » | Administration (déjà là) |
| inscriptions et abonnements payés par source | à construire (§5.3) ; en attendant, Stripe par jour à côté des dates de publication |
| **coût par client** = (abonnements outils + temps) / clients payants | à la main, chaque dimanche |

Une vidéo qui fait 100 000 vues et 0 inscription est un échec ; une vidéo à 2 000 vues qui amène 3 abonnés est
un format à refaire.

---

## Sources (toutes à relire sur la page officielle avant de construire)

- TikTok : https://developers.tiktok.com/doc/content-posting-api-get-started ·
  https://developers.tiktok.com/doc/content-posting-api-reference-direct-post ·
  https://developers.tiktok.com/doc/content-sharing-guidelines ·
  https://www.tiktok.com/community-guidelines/en/integrity-authenticity/ ·
  https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content ·
  https://newsroom.tiktok.com/more-ways-to-spot-shape-and-understand-ai-content?lang=en
- YouTube : https://developers.google.com/youtube/v3/determine_quota_cost ·
  https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits ·
  https://techcrunch.com/2025/07/09/youtube-prepares-crackdown-on-mass-produced-and-repetitive-videos-as-concern-over-ai-slop-grows ·
  https://www.socialmediatoday.com/news/youtube-clarifies-monetization-update-inauthentic-repeated-content/752892/
- Instagram / Meta : https://developers.facebook.com/docs/instagram-platform/content-publishing/ ·
  https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/content_publishing_limit
- Pinterest : https://developers.pinterest.com/docs/key-concepts/access-tiers/ ·
  https://developers.pinterest.com/docs/reference/rate-limits.md
- X : https://developer.x.com/en/products/x-api · https://www.postproxy.dev/blog/x-api-pricing-2026/ (tiers)
- Concurrents de VRM (prix, plaintes) : `docs/concurrents/2026-12-23-extensions.md` (branche
  `claude/concurrents-extension-23dec`).
