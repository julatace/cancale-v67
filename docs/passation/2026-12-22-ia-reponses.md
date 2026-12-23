# 22 déc. — L'IA de Chrome répond aux acheteurs (branche `claude/ia-reponses-22dec`)

Julien (22 déc.) : « il faudrait que l'intelligence artificielle du navigateur puisse répondre aux acheteurs sur Vinted » ;
« c'est une automatisation… elle regarde le prix, si le prix est supérieur à notre plancher, ça accepte » ; « des négociations
en palier… “je peux peut-être descendre jusqu'à là, ce sera mon minimum” » ; « adaptable en fonction de l'article et de la
personne en face » ; « une conversation par utilisateur… qu'elle devienne de plus en plus intelligente ».

## Ce qui est livré

| pièce | fichier | quoi |
|---|---|---|
| règle | `src/reponseAcheteur.js` `<reponse-acheteur-regle>` (copie dans `background.js`) | type de question, plan (répondre / contre-offre à la marche / dernier prix / à Julien / « je vérifie »), marches strictement décroissantes du prix au plancher, jamais sous le plancher ni sous la proposition, montant écrit retenu seulement si l'IA et la règle lisent le même, 5 profils, prompt, filtre de sortie (aucun lien, téléphone, paiement hors Vinted, montant autre que celui du plan), modèles de secours 5 langues |
| contexte | `src/iaContexte.js` `<ia-contexte-regle>` | `construireContexte()` : faits AVEC leur source (annonce, commande, offre, fil, dressing, ventes, mémoire, savoir commun) ; plancher / prix mini / date limite = privés, jamais dans le prompt ; prompt borné à 4 000 caractères ; `iacManques()` : une question sans fait connu ⇒ « je vérifie », à Julien, sujet nommé |
| mémoire | `src/iaMemoire.js` `<ia-memoire-regle>` | `vrm_ia_memoire` dans la ligne `main` du vendeur (SYNC_KEYS) ; cloisonnée par owner (une mémoire d'un autre owner se lit VIDE) ; corrections, réponses gardées, refus, règles (les siennes, ou déduites et confirmées), ton ; 180 j, 120 exemples, 30 règles ; e-mails/liens/téléphones retirés ; `iamPrompt()` injecte les règles + 3 meilleurs exemples, borné à 1 400 ; `memoireVendeur()` exposé |
| app | `src/reponseAcheteurApp.js` `proposerReponse()` | même chemin pour l'essai, la réponse proposée et les bancs (IA injectable) |
| réglages | `src/automatisations/ReglagesReponses.jsx` dans la feuille « Répondre aux acheteurs » (Automatismes, groupe Offres) | par compte : Essai (défaut) / Réel (SA confirmation), profil + 3 exemples, style, paliers, plancher %, l'exemple des marches, refus, « Essayer sur un message », « Ce que l'IA a appris » (voir, confirmer, oublier, ajouter, « Effacer la mémoire de l'IA »), diagnostic de l'IA de Chrome sous « Pourquoi ? » (prête / Télécharger sur son toucher / en cours / « L'IA marche sur Chrome pour ordinateur. ») |
| Messages | `src/messages/ReponseProposee.jsx` + Comptabilité (conversation Vinted) + `FilsTous.jsx` | « Réponse proposée » au-dessus du champ (Utiliser / Pas comme ça) ; l'envoi reste `ComposerReponse` ; ce qui part après « Utiliser » est appris (`vrm:agir-envoye`) ; pilule « À répondre (N) » |
| extension | `background.js` `raTick` (commits `[ext]`, version NON montée) | éteint par défaut, par compte ; essai ⇒ journal « J'aurais envoyé : … (offre X €) » ; réel ⇒ plafonds, pause au hasard, arrêt captcha, une réponse par message ; offres formelles par `autoAccepterOffres` ; lots, litiges, retours, messages agressifs ⇒ à Julien ; journal annulable dans le panneau (`vrm-badge.js`) |
| relance | `src/relancesAcheteurs.js` (existant) | offre acceptée pas payée : un rappel, aucun après paiement |
| RGPD | `public/legal/confidentialite.html` | ligne du tableau §2 + durée §5 |

## Revue indépendante et décisions de Julien (22 déc., suite)
- **Un historique d'offres par transaction, en base** (`vrm_offres_hist_{uid}`), partagé par `raTick`, `palierContreOffre` et l'agent : jamais une offre égale ou plus haute qu'une déjà faite ; une offre officielle de l'acheteur en attente ⇒ la conversation est sautée. Point de passage unique : `contreOffreAuto` (réserve, puis rend si rien n'est parti).
- **Journal, verrou, arrêt en base avec CAS** (`vrm_ra_{uid}`, état prevu → envol) : deux Chrome ⇒ une seule réponse ; une notification par conversation bloquée (`prev`).
- **Refus de la garde ⇒ à Julien au premier refus** ; un seul plancher (prix mini, sinon achat + 10 %).
- **App** : « Envoyer avec l'offre de X € » (deux touchers, `peutAgir`, plancher et offres déjà faites). `enLigne` = `listings.items` (déjà la règle officielle : « à confirmer » et masquées sont à part).
- **Relance IA seulement pour une offre VRAIMENT acceptée** (`sorteOffre === 'acceptee'`).
- **Fil relu avant l'envoi** (capture plus récente que la décision, sinon relu depuis l'onglet, sinon rien) ; s'il a répondu lui-même ⇒ rien.
- **IA de Chrome dans le service worker** : sondé sur le Chromium du banc (HeadlessChrome 158) — `LanguageModel` EXISTE dans le service worker d'une extension (absent d'about:blank). Repli : document hors écran (`ia-hors-ecran.html`, permission `offscreen`). Promesse « Télécharger » retirée.
- **Pack IA fusionné** : `choisirMoteur` (Chrome prêt ⇒ Chrome ; sinon IA en ligne pour un abonné ; sinon règles). Pour une réponse : aucun `systeme` envoyé, `article = conv:<id>`, au plus 4 requêtes.
- **Autonomie** : allumé = elle agit ; « Essayer sans envoyer » facultatif, éteint par défaut.
- **Langue** : par défaut la langue VRM du vendeur ; réglage par compte « S'adapter à la langue de l'acheteur » (LanguageDetector ≥ 0,8, sinon la règle des mots ; pas sûr ⇒ la sienne). Ce qu'il voit est toujours dans sa langue.
- **Acheteurs à éviter** (ALLUMÉ par défaut) : litige passé chez CE vendeur (lignes `harvest_{uid}_litige_*`, identité exacte = id Vinted) ou note sous le seuil (4,0/5, au moins 3 avis, `noteacheteur`) ⇒ aucune offre automatique (palier, agent, réponses), à Julien une fois (« acheteur à prudence : litige passé » / « note 3,2/5 ») ; note non lue ⇒ on ne bloque pas. Liste « Ne plus éviter » dans Automatismes → Répondre aux acheteurs (lue du journal en base, écrit `eviter.pardon`). **Pas fait** : annulation de son fait ou paiement jamais fait (aucun champ prouvé lu aujourd'hui).
- **Mesures** : seules celles écrites dans l'annonce ou retenues sur la fiche (`vrm_mesures_{uid}`) ; sinon « Mesures demandées pour <article> : donne-les une fois, je les retiens » ; SA réponse dans la conversation (ses messages, fragments de mesure seulement) est retenue et resservie ; filtrée par raFiltre.
- **Ton appris** de SES messages (`iamTon`, `src/iaMemoire.js`) : longueur, tu/vous, formules d'une liste fermée, émojis ; moins de 5 messages ⇒ neutre ; le profil choisi prime ; visible et effaçable dans « Ce que l'IA a appris ».
- ⚠️ **Version** : `EXT_CAPACITES.reponsesia = '5.762.0'` est une RÉSERVE ; le train ext 12 pose le numéro final. Les commits `[ext]` ne montent pas la version.

## Preuves
- `audit-ia-reponses-revue` 38 verts, `--prouve` 26/26 ; `audit-ia-memoire` 30 verts, 18/18 ; `audit-reponse-acheteur` 42 ; agent, moteur d'offres, garde-prix, paliers, contre-offre mini verts.
- `audit-reponse-acheteur` 38 verts ; `audit-ia-memoire` 22 verts, `--prouve` 13/13 mutations rouges (copie témoin verte).
- Banc `scripts/bancs/ia-reponses.cjs` (faux modèle Chrome, 390/1512, clair/sombre).

## Ce qui reste
- **Pas commencés** (décisions de Julien relayées, à faire par une session suivante) : offre aux favoris en automatisme (sur la file des favoris 5.549+, jamais un second moteur) avec la variante « nouveaux abonnés » ; remise fidélité (identité exacte dans les ventes prouvées) ; remerciement après la vente ; mises à jour de CLAUDE.md §3 qui vont avec.
- **Version d'extension** : `EXT_CAPACITES.reponsesia = '5.762.0'` (réserve) ; `audit-coherence` reste rouge tant que le train n'a pas monté le manifeste.
- Contexte côté extension : l'annonce et le fil ; commande, autres articles, habitudes d'envoi = à brancher.

## 22 déc. après-midi (train ext 12) — l'IA de l'extension suit l'offre
Décision de Julien : « l'offre Extension à 10 € n'a AUCUNE IA, ni Chrome ni en ligne ; l'IA commence à Tout VRM ».
Dans l'extension, LA porte est `iaDansOffre()` (`<ia-offre>`, background.js) : plan lu au serveur (`permisGeste` en
vérification), Tout VRM / Illimité (`planTout`) ou abonnement pas encore exigé ⇒ oui ; Gratuit, Extension, Solo ⇒ non ;
rien de lu ⇒ « pas su » (l'IA se tait). `raEtatIA` rend alors « horsoffre » / « offrepassu » et `raDemanderIA` n'appelle
jamais le modèle : réponses aux acheteurs, merci, relances retombent sur les règles sûres. Panneau : `rac_ia_offre`,
`rac_ia_offre_passu` (5 langues). Audit : `scripts/audit-ia-offre-extension.cjs` (O1–O5, `--prouve` : 3 mutations).
Côté app (remplissage de Publier par l'IA de Chrome, `src/publier/iaPublierLecture.js`, train ext 11) : la porte de plan
de l'app est le lot `claude/gratuits-legers-22dec`.

## Suite du 22 déc. (soir) — reprise de l'agent arrêté

- **Arbre d'origine** : aucun fichier non commité (vérifié fichier par fichier contre la branche).
- **Moteur invisible** (Julien, relayé : « ça fait pas très vendeur ») : aucun texte des réponses ne nomme plus l'IA de Chrome
  ni l'IA en ligne (app : `reponsesIA.js` `rac.src.ia`, `rac.ia.*`, `rac.pq.ia`, `ac.a.repondreAcheteurs.pq` ; panneau :
  `vrm-ui.js` `rac_ia_*` ; Nouvel article : `na.prop.ia`, `na.an.lecture.ia`, `na.ia.absente` alignés mot pour mot sur
  `claude/annonce-complete-22dec`). Le préparatif du modèle se dit « Réponses écrites : à préparer une fois ». Nouvel audit
  `scripts/audit-ia-invisible.cjs` (rouge sur origin/main, `--prouve` 4/4). La source reste comptée côté serveur pour l'IA en
  ligne seulement (crédits, coût, page du propriétaire).
- **Merci après la vente** : il existait déjà (après-vente « comme Bleam », `msgFinalise` : commande finalisée = livraison
  prouvée, éteint par défaut, une fois par transaction, jamais sur un litige, registre des relances). AJOUTÉ : jamais vers un
  **acheteur à éviter** (`acheteurAEviter` : litige passé chez ce vendeur, note sous SON seuil ; identité exacte = l'id de
  l'acheteur de CETTE conversation ; conversation illisible ⇒ rien ce passage). Vaut pour tous les messages d'après-vente.
  `audit-ia-reponses-revue` 41 verts, `--prouve` 27/27 (dont `apresVenteEviter`).
- ⚠️ **Extension modifiée** (`background.js`, `vrm-ui.js`) : version NON montée, à prendre dans le prochain train.

### Toujours pas faits (dit franchement)
- Offre automatique aux favoris dans les réponses : l'automatisme des favoris existe déjà (`src/favorisAuto.js`, 5.309,
  éteint, une fois par personne et par article, plafonds) — pas de second moteur ajouté ; « merci à un nouvel abonné qui a
  aussi mis un favori » et la **remise fidélité** (identité exacte dans les ventes prouvées, jamais sous le plancher) : pas
  commencés.
- Acheteurs à éviter : « annulation de son fait » et « impayé » — aucun champ prouvé lu aujourd'hui, pas branchés.

## Train ext 14 (5.764.0) — la PARTIE EXTENSION seulement
Pris de `claude/ia-reponses-22dec` (708e05dcf7), en commit ordinaire (pas une fusion, pour que la branche fusionne plus tard sans
rien perdre) : `vinted-sync-extension/` (autonomie, acheteurs à éviter, mesures, ton, document hors écran, IA en ligne), les
règles recopiées (`src/reponseAcheteur.js`, `src/i18n/reponsesAcheteurLangues.js`, `src/iaContexte.js`, `src/iaMemoire.js`,
`src/i18n/iaMemoireLangues.js`, `src/reglagesAutoLigne.js`, `src/reponseAcheteurApp.js`) et leurs audits. Consignes en anglais,
geste `au_vendeur`, `RAC_RESUME` et les formules de fin rangés dans `src/i18n/`. PAS pris : la partie app de la branche
(annonce complète, e-mails IA, banc qualité, écrans) — un train app après celui-ci.

## Train ext 15 (5.771.0, 23 déc.)
- La partie extension de gratuits-legers (pause sur un 429 du serveur, Kops « Tout VRM ») ; prix du panneau inchangés (10 / 20), la 5.785.0 du train app 6 portera 9,99 / 19,99 / 24,99 avec plan-offres.js.
- concurrents-vinted (remettreretour, payseuro), bilan-vacances (absencevacances), renumérotés 5.771.0.
- L'IA de Chrome de l'extension : la porte de l'offre (<ia-offre>, le plan posé par le serveur) est lue aussi DANS `raTourChrome` (un appel direct ne parle jamais au Gratuit, à l'Extension ni quand on ne sait pas) ; audit-ia-offre-extension O6 + mutation `tour-sans-porte`.
- Étiquetage (#2408) : la PARTIE EXTENSION seulement — `retirerPhotoEtiquette` (jamais la première ni la seule, l'ordre gardé), `changesModif`/ADIST `retirerPhoto`, refus du chemin formulaire ; capacité `retirerphotoetiquette` 5.771.0 ; `audit-photo-etiquette` (--prouve 6/6). La partie APP de #2408 (écran Étiquetage, `iaAnnoncePermis`, offres, CGV) est bâtie sur l'ancien modèle d'offres (« Une plateforme 15 € ») : conflits dans plan-regle, offresApp, CGV, i18n des offres — à refaire par son auteur sur les offres actuelles, pas fusionnée ici.
