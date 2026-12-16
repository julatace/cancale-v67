# 16 déc. 2026 — Le robot dit tout (robot-infos, extension 5.670.0, capacité `robotjournal`)

Julien : « on doit avoir beaucoup plus d'informations avec le robot. On doit tout comprendre parfaitement. »
À tout moment, le robot (sur les pages des sites) et l'app (sous « Ton ordinateur ») disent ce que VRM fait, ce qu'il
vient de faire, ce qu'il attend et pourquoi, et quoi faire — court, le détail derrière un toucher.

## 1. Ce que l'extension faisait en silence (l'audit)

| fait | où (background.js) | dit avant ? | maintenant |
|---|---|---|---|
| pause 403/429 de Vinted (+ Retry-After) | `poserPauseVinted`, `pauseVinted`, `vrmPauseVinted` | panneau, fenêtre des favoris | journal `pause` {st, h} dit une fois ; « En pause jusqu'à HH:MM · trop de requêtes » |
| prudence 24 h | `poserPrudence` | panneau | journal `prudence` {h} ; « Pourquoi ? » |
| vérification (captcha), modération, déconnexion | `poserArret`, `captchaEnCours` (levée), `vrmCaptcha` | notification, `logActivity` (français seul) | journal `verification`/`moderation`/`deconnecte`/`verif_passee` dits ; « Maintenant » donne le geste |
| « Tout arrêter » / reprise | `poserToutArrete`, `toutArreteDepuis` | carte de l'app | journal `arret`/`reprise` dits ; « Tout est arrêté : touche Reprendre » |
| compte restreint / suspendu | `noterRestriction`, `restrictionCompteDit` | push une fois | journal `restreint` {h} |
| plafond de l'heure / du jour | `gardeStricte`, `compterActionUn`, `phraseRefusDiscretion` | refus du geste | journal `plafond` {h = reprise} / `plafond_jour` ; « Pourquoi ? » : « Actions cette heure : 12/50 » |
| file d'actions (attente, en cours, issue) | `dansFile`, `finirEntreeFile`, `lireFileBrute` (`vrmFile`) | panneau « File d'actions » | journal `action` {sorte, issue, N°, code de raison} ; « Republier en cours · N° B12 » |
| version dépassée | `etatMiseAJour` | bandeau | « Je suis dépassé : mets-moi à jour » ; « Version X · la Y est disponible » |
| écriture acceptée par VRM | `noterDernierLu` (après l'écriture), `robotLu` | « Lu : 12 annonces » (2 min) | journal `envoi` {sorte, nombre} ; « Dernier envoi à VRM : HH:MM » |
| dressing lu en entier | `storeHarvest` → `vrmCaptureComplete` | rien | journal `dressing` {n} ; « Dressing lu en entier : HH:MM » |
| marque invisible lue | `marquesUnTour` | rien | journal `marque` {n} |
| brouillon de republication refusé 429/403/captcha | `recreerVinted` (requêtes et formulaire), fiche directe | « Vinted a refusé le brouillon (403) » | `phraseRefusRepub` : quoi, jusqu'à quand (heure de la pause POSÉE ou du frein), geste ; `rjCode` pour le journal |

Les ventes détectées par e-mail sont côté serveur (`api/email-inbound`) : pas dans le journal de l'extension.

## 2. La règle (src/robotJournal.js, `<robot-journal-regle>`, recopiée dans background.js par `recopier-gardes-extension.cjs`)

- Un fait = { k, v, p (site), c (compte), at, x (fois) } ; des CODES et des nombres, jamais un texte, un titre ou un pseudo.
  30 au plus, 48 h de vie, le même fait dans les 10 min fusionne (×n, même id : jamais redit).
- `rjMaintenant(faits)` : UNE phrase, la plus urgente (pas relié · tout arrêté · compte bloqué/restreint/captcha/modéré/déconnecté ·
  pause · plafond · file en pause · en cours · prochaine · dépassé · prudence · « pas su » · repos). Santé ou pause illisibles ⇒
  « Ce que je fais : pas su », jamais « tout va bien ».
- `rjDetails` : les chiffres (actions heure/jour, pause, prudence, dressing, file, dernier envoi, version), chacun « pas su » quand
  sa source n'a pas répondu.
- `rjTexte` traduit par les clés `rj.*` (5 langues, `src/i18n/langues/*/robotJournal.js`, générées) ; une clé inconnue ⇒ ''.
- Seuls les arrêts et leurs levées se DISENT (`RJ_PARLE`) ; le reste est dans « Ce qu'il a fait ». Le marqueur partagé
  `vrmRobotJournalDits` (posé AVANT de parler) : un onglet de plus ne redit rien. Réglage « Seulement les ventes » ou « Non » ⇒ silence.

## 3. Où on le voit

- **Robot des pages** (vrm-capte.js) : relié, son toucher ouvre la fiche « Maintenant » (bulle noire du robot), « Pourquoi ? »
  déplie les chiffres et les 20 derniers faits avec leur heure ; Échap ou ✕ ferme ; relue toutes les 15 s ouverte.
- **App** (src/robot/RobotMaintenant.jsx) : en tête de « Mes comptes » (écran À distance, toujours visible quand un ordinateur
  est allumé) et dans la rangée « Ton ordinateur » d'Aujourd'hui ; là, elle ne compte parmi les « choses à régler » que pour un
  GESTE à faire (« Tout est arrêté : touche Reprendre ») — une pause (rien à faire) n'en fabrique pas (§2.10). Le nom du compte
  est sous la phrase (jamais devant : l'heure se couperait au téléphone). la présence porte `data.robot` (`robotPourPresence` :
  la phrase générale, une par compte ouvert, 20 faits) ; l'app lit `select=id,robot:data->robot` des présences ALLUMÉES (jamais
  `select=data`), choisit la phrase la plus urgente, « Pourquoi ? » = « Vu à HH:MM », les chiffres par compte, les faits.
  Aucune présence avec robot (extension < 5.670) ⇒ rien ; lecture ratée ⇒ « Ce que je fais : pas su ».

## 4. Preuves

- `scripts/bancs/robot-journal.cjs` (vrai vrm-capte.js + vrai fond en vm ; 1512, 390 Orion, 390 sombre) : 58 verts ; contre
  l'extension de main : rouge (36) ; mutations (`rjParle` qui parle de tout, « pas su » retiré) : rouge.
- `scripts/audit-repub-requetes-vintex.cjs` Q11 : 429 ⇒ « Vinted freine (429) : VRM attend jusqu'à HH:MM » (l'heure de la pause
  posée), 403 ⇒ « … VRM attend jusqu'à HH:MM. Relance cette paire ensuite. », captcha ⇒ « Captcha sur Vinted (403) … Résous-le
  dans l'onglet Vinted, puis touche « Reprendre » », 422 inchangé ; rouge sur main (3) et par mutation (`refus-muet`,
  `refus-sans-captcha`). La mutation ancienne `dupliquer-supprime` est introuvable dans le code (déjà sur main) : non réparée ici.
- `scripts/bancs/robot-maintenant-app.cjs` (l'app rendue, 1512 clair, 390 clair, 390 sombre) : 29 verts ; mutation (phrase
  inconnue ⇒ « tout va bien ») : rouge. Il a trouvé un vrai défaut : la règle de relecture refusait les clés à chiffres
  (`m_pause_429`) — la pause n'aurait jamais été dite dans l'app.
- `scripts/audit-robot-journal.cjs` (vrai fond, sans navigateur, lancé par la CI) : J1–J7, rouge sur main, `--prouve` (4 mutations).

## 5. Geste de Julien

Installer l'extension 5.670.0 (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).

## Revue de la PR #2128 (16 déc., coordinateur) — corrigé avant la fusion

1. **Contradiction « 0/50 » à côté de « limite de l'heure »** : deux causes. (a) Un refus PENDANT une pause 429/403 se disait
   « limite de l'heure » (le code de la porte) : la raison vient maintenant de la même source que la pause
   (`rjRaisonRefus` dans `src/robotJournal.js`, appelée par `finirEntreeFile` avec `pauseVinted()` lue au moment du refus) ⇒
   « pause Vinted ». Les raisons propres (son geste, arrêt, vérification, compte de l'onglet) restent les siennes. (b) La fiche
   lisait les compteurs par la mémoire de 30 s de `santeComptes` : `robotEtat` la vide avant de lire (« 50/50 » à côté du
   refus « limite de l'heure »). Bancs : R3 (refus pendant la pause ⇒ « pause Vinted », jamais « limite de l'heure ») et R3b
   (compteur VRAIMENT plein par `compterActionUn` ⇒ « limite de l'heure » ET « 50/50 ») ; audit J3 + mutation
   `refus-pause-oublie`.
2. **La pause dit quoi faire** : « En pause jusqu'à HH:MM · trop de requêtes · rien à faire, ça reprend seul » (fiche, bulle,
   journal ; 5 langues).
3. **Anneau de focus au clavier seulement** : après un toucher, le focus va à la fiche (sans anneau) ; au clavier il reste sur
   « Pourquoi ? » ; une fiche redessinée (relecture 15 s) garde le focus. Banc R9 (toucher réel ⇒ pas d'anneau ; Entrée ⇒ anneau).
4. « Le temps réel ne répond pas : VRM regarde toutes les 2 s pendant un geste » (À distance) **n'est pas de cette PR** (déjà sur
   `main`, `adist.rt.sondage`) : laissé tel quel, signalé.
Preuve : le banc complet sur l'extension d'avant ces corrections ⇒ 20 rouges ; après ⇒ 70 verts.
