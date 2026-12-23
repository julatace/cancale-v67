# Stratégie vidéos — 25 comptes, 25 publications par jour, presque tout automatique

*23 décembre 2026 · pour Julien · document de réflexion : rien n'a été publié, aucun compte n'a été créé,
aucune donnée réelle n'a été utilisée.*

**Ta demande** (23 déc., précisée le même jour) : **5 langues × 5 plateformes = 25 comptes** (un compte par
langue sur chaque plateforme), **une vidéo par jour sur chaque compte**, soit **25 publications par jour**. En
pratique : **5 vidéos distinctes par jour, une par langue**, chacune publiée sur les 5 plateformes de sa langue.
Le tout « en presque full automatique ».

**La réponse courte**
1. **Une vidéo par jour et par compte, c'est une cadence saine.** C'est même la cadence que recommandent
   les plateformes et les outils de planification. Aucun plafond technique n'est approché (TikTok : environ 15
   par jour et par compte ; Instagram : 50 ; YouTube : environ 6 envois par jour et par projet avec le quota de
   départ, et un planificateur a son propre quota).
2. **Un compte par langue est permis** sur toutes les plateformes, **à deux conditions** : chaque compte publie
   SON contenu (pas un clone qui republie les mêmes images), et chaque compte a sa propre adresse e-mail (et
   souvent son propre numéro de téléphone). Ce qui est interdit, c'est le réseau de comptes copies (§2.1).
3. **Le vrai risque n'est pas le nombre, c'est la traduction plate.** Si la même vidéo est seulement traduite
   (même image, même voix de robot, sous-titres traduits à la machine), les plateformes peuvent la juger « non
   originale » et le public d'une langue sent qu'elle n'est pas faite pour lui. Chaque version doit être
   **vraiment locale** : l'app filmée dans sa langue, une voix native, des exemples du pays, des sous-titres
   relus par un natif (§2.2).
4. **Planifier 25 comptes** : un outil déjà validé par TikTok, Meta et Google. Le plus adapté à « 5 langues ×
   5 réseaux » est **Metricool** (il compte par « marque » = un jeu de réseaux, donc 5 marques) ; **Buffer**
   compte par compte (25 × 6 $ ≈ 150 $/mois). Prix **à vérifier** (§3.4).
5. **Ton temps** : environ **45 à 75 min par jour** quand les 5 langues tournent (surtout les commentaires de
   25 comptes), ou **une demi-journée par semaine** si tout est préparé en lot (§3.5). **Coût** : environ
   **60 à 250 € par mois** selon le planificateur et la relecture native.
6. **Ordre de démarrage** : on n'ouvre une langue en vidéo **que quand l'app, la page d'accueil et le paiement
   sont ouverts dans cette langue**. Le choix de langue de l'app est en cours de réouverture sur une autre
   branche (« toutes les langues que tu peux ») : tant que ce n'est pas en production, une vidéo en allemand
   amène un Allemand sur une app en français. **Français d'abord, puis une langue tous les 3 à 7 jours** (§2.4).
7. **Mesurer** : VRM compte déjà les visites de vrm.center par site d'origine (TikTok, YouTube, Instagram…),
   mais ni la langue ni le compte, et il ne relie pas une inscription à une vidéo. Un lien de bio par compte est
   prêt à l'emploi ; ranger la source à l'inscription demande une session (§5).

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

## 2. Le cadre : 25 comptes, une vidéo par jour chacun

### 2.1 Plusieurs comptes d'une même marque : ce que disent les règles

Les pages officielles n'ont pas pu être ouvertes (réseau refusé) ; ce qui suit vient de recherches web et de
l'aide des plateformes telle que citée par les moteurs. **À relire sur l'aide officielle avant de créer les
comptes.**

| plateforme | un compte par langue ? | limites de comptes | ce qui est interdit |
|---|---|---|---|
| **TikTok** | **Oui** : plusieurs comptes par personne sont permis s'ils respectent tous les règles ; les marques tiennent souvent un compte par pays. | Pas de plafond publié par personne ; **chaque compte = son e-mail ou son numéro**. Dans l'appli, le sélecteur de comptes en garde **3** officiellement (certains disent jusqu'à 5 ou 6 depuis 2025 — **à vérifier**). Passer très vite d'un compte à l'autre déclenche des vérifications. | **Comptes clones qui republient les mêmes vidéos** = spam ; comportement coordonné non authentique ; contenu recopié sans changement créatif (exclu du « Pour toi »). |
| **Instagram** | **Oui**, comptes professionnels séparés. | **5 comptes** au plus dans le sélecteur de l'appli (**à vérifier**) ; au-delà, il faut un planificateur ou Meta Business Suite (qui gère plusieurs comptes sans limite pratique). | comptes faux ou en réseau, contenu repris sans apport. |
| **Facebook** | **Oui** : une **Page par langue**, toutes sous TON profil personnel. | Meta exige **un seul profil personnel par personne** ; les Pages, elles, peuvent être nombreuses. | faux profils, Pages qui se partagent les mêmes publications en boucle. |
| **YouTube** | **Oui** : des chaînes « de marque » sous un même compte Google. | Jusqu'à **100 chaînes** par compte Google (**à vérifier**). | contenu « inauthentique » (répétitif, fait sur un modèle) — non monétisable et moins recommandé. |
| **Pinterest** (5e plateforme proposée) | **Oui**, profils professionnels séparés. | Plusieurs profils pro rattachables à un même compte (nombre exact **à vérifier**). | épingles en masse identiques. |

**Pourquoi Pinterest plutôt que X en 5e plateforme** : l'API de X est payante à chaque publication et le
public de revendeurs y est faible en France ; Metricool facture en plus chaque compte X (environ 10 $/mois
selon une source). Pinterest est gratuit et met un **lien cliquable** sur chaque épingle. À toi de choisir.

**Concrètement, pour rester propre** :
- 25 comptes, **25 adresses e-mail** (des alias d'une même boîte suffisent souvent, p. ex. `toi+tiktok-de@…`),
  noms clairs : « VRM · Deutsch », « VRM · Italiano »… La bio dit que c'est le compte officiel de VRM dans
  cette langue. **Aucun compte ne se fait passer pour un utilisateur.**
- **Ne pas créer les 25 comptes le même jour depuis le même téléphone** : la création en rafale depuis un même
  appareil est un signal de « ferme à comptes ». Créer les comptes d'une langue, les utiliser à la main
  quelques jours (regarder, aimer, une première vidéo publiée depuis l'appli), puis seulement les relier au
  planificateur.
- **Publier par le planificateur** (pas en basculant entre 25 comptes sur ton téléphone) : il publie par les
  API officielles, compte par compte.

### 2.2 Le risque « non original » quand on traduit, et ce qui rend une version vraiment locale

Cinq comptes qui publient **la même vidéo, seulement traduite** (mêmes images, même voix de synthèse, sous-titres
de traduction automatique) ressemblent à un réseau de clones : TikTok reconnaît les images identiques d'un compte
à l'autre, et le public allemand décroche dès la 2e seconde s'il entend une voix « traduite ». Les deux
pénalisent la portée.

**Ce qui rend chaque version vraiment locale** (dans l'ordre d'importance) :

| élément | comment | automatisable ? |
|---|---|---|
| **L'app filmée dans SA langue** | le script de tournage ouvre le mode exemple en allemand pour la vidéo allemande : les écrans, boutons et chiffres sont dans la langue (déjà possible dans les bancs) | **oui** |
| **Une voix native** | voix de synthèse native par langue (**étiquetée**), ou mieux un natif payé à la vidéo ; la tienne en français | oui (synthèse) / non (natif) |
| **L'accroche réécrite, pas traduite** | une accroche pensée pour le pays (« Kleinanzeigen » n'est pas dans VRM : ne pas en parler ; parler de Vinted.de, d'eBay.de) | à moitié : générée par une session, relue par un natif |
| **Les exemples du pays** | articles, tailles (EU/UK), marques et montants plausibles du pays ; dates au format local | oui (monde des films par langue) |
| **Le prix dans la bonne devise et le bon prix** | euros pour DE/IT/ES/FR ; **anglais : VRM écarte aujourd'hui les commandes en livres et en dollars** — ne rien promettre au Royaume-Uni ni aux États-Unis tant que ce n'est pas fait ; prix cité = prix en production ce jour-là (la grille 9,99/19,99/24,99 € est encore sur une branche) | oui, une fois la règle posée |
| **Ce qu'on promet sur la compta** | la compta de VRM est française (URSSAF) ; la fiscalité par pays est demandée mais pas encore en production — ne pas montrer l'écran URSSAF aux comptes étrangers tant que ce n'est pas fait | règle à poser |
| **Sous-titres natifs** | transcrits de la voix, relus par un natif (noms propres, tutoiement/vouvoiement : « du » en allemand, « tu » en italien et espagnol) | à moitié |
| **Heure de publication locale** | le soir du pays (19 h–21 h) | oui (planificateur) |
| **Mots-clés et musique du pays** | hashtags de la communauté de revendeurs du pays, son tendance local libre de droits | à moitié |

**Variante possible et plus sûre** : ne pas faire le même sujet le même jour dans les 5 langues. Chaque langue
suit sa propre liste de sujets (le sujet du lundi en français passe le jeudi en allemand, avec d'autres images).
Les comptes ne se ressemblent plus du tout au même moment.

### 2.3 La montée progressive honnête

Une vidéo par jour et par compte est la **cible**. Mais **un compte neuf n'est pas un compte qui vend** : on
monte langue par langue, et on ne garde une langue que si elle ramène des visites et des inscriptions.

| étape | quand | comptes actifs | publications par jour | condition pour passer à la suivante |
|---|---|---|---|---|
| 0 | J1–J3 | 5 comptes FR créés, utilisés à la main | 0 à 1 (à la main) | comptes « chauds », planificateur relié |
| 1 | J4–J10 | **5 FR** | **5** (1 vidéo FR × 5 plateformes) | au moins une vidéo au-dessus de la moyenne de vues ; premières visites venues des réseaux dans l'Administration |
| 2 | dès que la 2e langue est **ouverte dans l'app en production** | 10 (FR + 2e langue) | 10 | la 1re langue ramène des inscriptions mesurées |
| 3 | +3 à 7 jours par langue | 15, 20, puis **25** | 15, 20, **25** | idem, langue par langue |
| à tout moment | | | | une langue qui ne ramène **aucune** visite en 3 semaines : on change de format, pas de rythme ; une langue dont la page ou l'aide n'est pas prête : on la met en pause |

Si tu veux **tout ouvrir d'un coup** : c'est faisable techniquement, mais 25 comptes neufs créés et automatisés
la même semaine, c'est exactement le profil que les plateformes surveillent, et tu ne sauras pas quelle langue
marche. Le gain de quelques jours ne vaut pas ce risque.

### 2.4 L'ordre des langues, lié à l'ouverture des langues de l'app

- **Règle** : une langue démarre en vidéo **le jour où, en production**, l'app s'ouvre dans cette langue (ou se
  choisit), la page d'accueil et les tarifs sont traduits, et le paiement marche. Avant, la vidéo envoie les
  gens sur du français.
- **État au 23 déc.** : en production, le choix de langue est caché (`CHOIX_LANGUE_OUVERT = false`,
  `src/i18n/index.js`, décision du 18 déc.). Sa réouverture avec « toutes les langues que tu peux » est **en
  cours sur une autre branche** : à vérifier sur vrm.center avant de lancer une langue.
- **Ordre proposé** :
  1. **Français** — l'app est prête, c'est ton marché, la compta est la bonne.
  2. **Allemand** — le plus gros marché Vinted après la France, payé en euros.
  3. **Italien**, puis **espagnol** — marchés Vinted en euros.
  4. **Anglais en dernier** — public britannique et américain en livres et en dollars, que VRM écarte
     aujourd'hui ; utile pour eBay plus tard.
  - Si l'autre branche ouvre **plus de 5 langues** (néerlandais, polonais, portugais…), elles peuvent remplacer
    une langue du plan quand leur marché Vinted est plus gros pour toi ; on reste à **5 langues de comptes**
    tant que la chaîne n'a pas prouvé qu'elle tient.
- **Ce que chaque langue doit dire honnêtement tant que ce n'est pas fait** : « compta française seulement »,
  « euros seulement ».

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
  avant même que le choix soit ouvert aux utilisateurs). Sortie **hors du dépôt** (`FILMS_SORTIE=`), jamais de
  vidéo de réseau commitée dans un dépôt public.
- **Rien qui publie depuis le dépôt** : les jetons d'accès TikTok/Meta/Google ne doivent jamais y entrer (dépôt
  public). La publication se fait depuis l'outil de planification.

### 3.4 Ce qui est vraiment automatisable pour 5 vidéos distinctes par jour (25 publications)

| étape | automatique | à relire par toi (ou un natif) | temps par jour |
|---|---|---|---|
| Liste des sujets (une par langue, 30 jours d'avance) | **oui** (session) | toi, une fois par mois : rayer ce qui ne te plaît pas | — |
| Script de 20 s par langue | **oui** (session, écrit dans la langue, pas traduit mot à mot) | **FR : toi** (2 min) ; **DE/IT/ES/EN : un natif** (5 min chacun) ou, à défaut, une session qui retraduit en français pour que tu vérifies le sens | 2 min pour toi |
| Tournage de l'écran dans la langue | **oui** (script Playwright, mode exemple traduit) | coup d'œil sur la vidéo finie | — |
| Voix | **oui** (synthèse native, étiquetée) ; FR : ta voix en lot | 10 min par semaine pour enregistrer tes voix FR | ~2 min |
| Sous-titres, format 9:16, écran de fin | **oui** (ffmpeg, Whisper local) | rien si le script était relu | — |
| Légende, hashtags, heure locale | **oui** (session + planificateur) | — | — |
| Publication sur 25 comptes | **oui** (planificateur) | vérifier le calendrier de la semaine | 5 min par semaine |
| **Commentaires et messages (25 comptes)** | **non** : réponses proposées par une session, traduites | **toi**, tous les jours ; c'est le poste le plus lourd et le plus important (c'est là que naissent les clients) | **20 à 45 min** |
| Vidéos « ta vraie journée » (toi, ton stock) | non | toi, au téléphone | 2 par semaine, 15 min chacune |
| Bilan hebdomadaire | à moitié (chiffres rassemblés par une session) | toi : garder, changer, arrêter | 15 min par semaine |

**Mieux : tout en lot une fois par semaine.** Une session prépare les 35 vidéos de la semaine (7 jours × 5
langues), tu relis les 7 scripts FR et la vue d'ensemble en une séance, les natifs relisent les leurs, tout part
dans le planificateur. Il ne reste alors que les commentaires au quotidien.

### 3.5 Le planificateur pour 25 comptes : lequel, à quel prix

Prix trouvés par recherche web le 23 déc., les pages tarifs n'ont pas pu être ouvertes : **à vérifier sur le
site avant de payer** (ils ont changé plusieurs fois en 2026).

| outil | comment il compte | pour 5 langues × 5 réseaux | prix indicatif | remarques |
|---|---|---|---|---|
| **Metricool** | par **« marque »** = un compte de chaque réseau (TikTok, Instagram, Facebook, YouTube, Pinterest…) | **5 marques** (une par langue) : colle exactement à ton schéma | Starter ~22 $/mois, Advanced ~54 $/mois selon les sources (combien de marques par offre : **à vérifier** — si l'offre Advanced couvre 5 marques, environ **50–70 $/mois**) ; **X en plus ~10 $/compte/mois** | gratuit pour essayer ; statistiques par marque (= par langue) ; publie directement sur TikTok (à vérifier pour l'offre choisie) |
| **Buffer** | par **compte** (« canal ») | **25 canaux** | ~6 $/canal/mois (Essentials) ⇒ **~150 $/mois**, remise au-delà de 10 canaux | simple ; tarif qui grimpe avec le nombre de comptes |
| **Postiz** | logiciel libre | 25 comptes | en ligne : prix **à vérifier** ; **auto-hébergé : gratuit mais il faut créer et faire auditer TES apps TikTok, Meta et Google** | auto-hébergé = retour à la case « audits » (§1) : déconseillé pour démarrer |
| Meta Business Suite | Instagram + Facebook seulement | 10 des 25 comptes | 0 € | utile en appoint, ne fait ni TikTok ni YouTube |

**Recommandation** : **Metricool** (5 marques = 5 langues), à valider sur sa page tarifs ; Buffer si Metricool
ne publie pas directement sur TikTok dans l'offre visée.

### 3.6 Temps et coût réels, une fois les 25 comptes lancés

| poste | par mois |
|---|---|
| Planificateur | **~50 à 150 €** (Metricool ou Buffer) |
| Voix de synthèse native (ElevenLabs, offre « Creator » ~22 $ : environ 100 000 caractères, assez pour 5 vidéos × 30 jours à ~350 caractères) | **~20 €** (à vérifier) |
| Relecture native DE/IT/ES/EN | **0 €** si tu acceptes le risque (relecture par une session seule) ; **~100 à 300 €** pour un natif par langue à quelques euros le script (**à vérifier**, plateformes de traducteurs indépendants) |
| Montage, sous-titres, tournage | 0 € (dans le dépôt, ffmpeg, Whisper local) |
| **Total** | **~70 à 470 €/mois**, réaliste **~100–200 €** |

| ton temps | |
|---|---|
| au quotidien | **45 à 75 min** (commentaires 20–45 min, relecture FR, coup d'œil au calendrier) |
| par semaine | **1 h à 1 h 30** (lot de scripts, voix FR, 2 vidéos « ta vraie journée », bilan) |

Si c'est trop : réduire les **commentaires** n'est pas une bonne idée (c'est ce qui convertit) ; mieux vaut
garder 3 langues bien tenues que 5 laissées sans réponse.

---

## 4. Plan sur 14 jours

| jour | ce qui se fait | qui |
|---|---|---|
| **J1** | Créer les **5 comptes FR** (TikTok Entreprise, Instagram professionnel, Page Facebook, chaîne YouTube de marque, profil Pinterest pro), chacun avec son e-mail, double authentification, bio « compte officiel de VRM », lien de bio avec son suivi (§5). Les utiliser à la main quelques minutes. | **toi** |
| J1 | Ouvrir l'essai de Metricool (ou Buffer), y créer la marque « VRM · Français ». | **toi** |
| J2 | Une session écrit 30 sujets et 10 scripts FR à partir des vrais écrans. | session |
| J2–J3 | Une session ajoute le tournage vertical par langue (`scripts/films/reseaux.cjs`, mode exemple, sortie hors dépôt) et tourne les 10 premières vidéos FR. | session |
| J3 | Tu relis les scripts (20 min), enregistres ta voix (15 min), dis oui/non à chaque chiffre réel. | **toi** |
| **J4** | **Étape 1** : 1 vidéo FR par jour sur les 5 comptes FR (5 publications/jour), le soir. | planificateur |
| J4–J14 | Commentaires chaque jour ; les bonnes questions deviennent des vidéos-réponses. | **toi** |
| J5 | Vérifier sur vrm.center si le choix de langue est ouvert **en production** (et dans quelles langues). Si oui pour l'allemand : créer les 5 comptes DE (sans les automatiser encore), trouver un relecteur natif. | **toi** + session |
| J7 | Bilan 1 : vues par compte, visites par provenance dans l'Administration, inscriptions et paiements du jour. On garde les 2 formats qui marchent. | session + toi |
| J8 | **Étape 2** si les conditions de §2.3 sont remplies : 10 comptes (FR + DE), 10 publications/jour. Sinon on corrige le format FR. | toi |
| J11–J13 | Préparation de l'italien (comptes créés et utilisés à la main, scripts, relecteur). | session + toi |
| **J14** | Bilan 2 et décision : ouvrir l'italien (étape 3), puis l'espagnol et l'anglais au même rythme ; passer en production « en lot hebdomadaire ». Les 25 comptes tournent normalement vers **J25–J30**. | **toi** |

### Ce que tu dois faire toi-même (personne ne peut le faire à ta place)

1. **Créer les 25 comptes**, langue par langue (pas tous le même jour), avec 25 adresses e-mail et la double
   authentification ; **un seul profil Facebook personnel** (le tien) qui porte les 5 Pages.
2. **Relier les comptes au planificateur** (c'est toi qui te connectes ; aucun mot de passe dans une session,
   aucun jeton dans le dépôt public).
3. **Ta voix et/ou ton visage** en français ; dire si les autres langues passent en voix de synthèse étiquetée
   ou par des natifs payés.
4. **Trouver un relecteur natif** par langue (ou accepter le risque d'une relecture par session seule).
5. **Dire oui ou non** à chaque chiffre réel montré.
6. **Répondre aux commentaires** (ou valider les réponses proposées), tous les jours.
7. Avant de citer un prix : vérifier qu'il est **en ligne** (la grille 9,99 / 19,99 / 24,99 € et la remise −30 %
   des 20 premiers sont encore sur une branche le 23 déc.).
8. Si un jour tu veux ta propre app de publication : remplir les audits TikTok, Google et Meta (à ton nom, avec
   les pages légales remplies : `public/legal/editeur.js` est encore vide).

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

- **Un lien de bio par compte** (25 liens), même forme partout : `utm_source` = la plateforme,
  `utm_campaign` = la langue, par exemple
  `https://vrm.center/?utm_source=tiktok&utm_medium=bio&utm_campaign=de`
  `https://vrm.center/?utm_source=instagram&utm_medium=bio&utm_campaign=it`
  `https://vrm.center/?utm_source=youtube&utm_medium=shorts&utm_campaign=fr`
  `https://vrm.center/?utm_source=pinterest&utm_medium=pin&utm_campaign=es` (Pinterest : un lien par épingle,
  on peut y ajouter `utm_content=` le sujet de la vidéo).
  Aujourd'hui VRM ne comptera que la plateforme (pas la langue) ; les liens seront prêts quand VRM lira les UTM.
  La langue de l'app choisie par le visiteur, une fois rouverte, donnera aussi une indication.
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
- Plusieurs comptes (sources tierces, à recouper avec l'aide officielle) : https://socialbee.com/blog/how-to-manage-multiple-tiktok-accounts/ · https://recurpost.com/blog/multiple-tiktok-accounts/ · https://www.lilachbullock.com/how-many-tiktok-accounts-can-you-run-at-once/
- Planificateurs (prix à vérifier) : https://metricool.com/metricool-vs-buffer/ · https://buffer.com/resources/buffer-vs-metricool/ · https://www.socialpilot.co/insights/metricool-pricing · https://contentstudio.io/blog/metricool-alternatives
- X : https://developer.x.com/en/products/x-api · https://www.postproxy.dev/blog/x-api-pricing-2026/ (tiers)
- Concurrents de VRM (prix, plaintes) : `docs/concurrents/2026-12-23-extensions.md` (branche
  `claude/concurrents-extension-23dec`).
