# 22 déc. 2026 — Les conseils de l'IA (lot `ia-trois-idees`)

Julien a validé (22 déc.) trois améliorations, puis deux ajouts (litige, étaler les annonces) et la précision « je veux plein
de cas possibles, que tout soit personnalisable ». Ordre de coût : **règles gratuites → IA de Chrome si elle est DÉJÀ prête →
jamais l'IA en ligne** pour ce lot. Branche `claude/ia-trois-idees-22dec`, rien fusionné.

Tout vit dans `src/iaConseils/` :

| fichier | rôle |
|---|---|
| `signauxArnaque.js` | `signauxArnaque(fil)`, `estSuspect(conversation)`, `avecAvisIA`, `notificationArnaque` (pur) |
| `meilleuresHeures.js` | `meilleuresHeures(ventes, annonces)`, `momentDansCreneau` (pur) |
| `meilleurePhoto.js` | `mesurerCouverture`, `propositionCouverture`, `ordreAvecEnPremier`, `posableSeul` (pur) |
| `litige.js` | `estLitige(conversation)`, `brouillonLitige(faits)`, `sortieSure` (filtre de sortie), `faitsDeConversationVinted` |
| `publierGroupe.js` | `planifierGroupe` (cinq façons), `reglagesValides`, `lireReglages`/`poserReglages` (par compte) |
| `avisChrome.js` | second avis de l'IA de Chrome (arnaque douteuse, départage de deux photos) — jamais de réseau |
| `IaConseils.jsx` | `DrapeauPrudence`, `notifierArnaque`, `ChoixMeilleurMoment`, `CouvertureProposee`, `BrouillonLitige`, `PublierGroupe` |

Styles : à la suite de `src/design/arnaque.css` (encre et gris, ni orange ni ambre ni rouge). Textes : `src/i18n/langues/*/iaTroisIdees.js`
(5 langues). Quoi de neuf : `ia-trois-conseils`.

## 1. Acheteurs louches et arnaques

- S'appuie sur `src/antiArnaque.js` (messages PROUVÉS de l'autre seulement, 5 langues) et ajoute : faux problème de livraison
  (fort), envoi hors étiquette (fort), lien externe (faible), pression / urgence (faible), compte de moins de 30 j sans avis
  (faible, **seulement si VRM l'a lu** : `fil.acheteur = { inscritLe, avis }`).
- Un fort, ou deux faibles ⇒ **prudence**. Un seul faible ⇒ **douteux** (« À vérifier ») : c'est le seul cas où l'IA de Chrome
  donne un second avis — elle peut confirmer (prudence) ou écarter (rien). Sans elle, ça reste « À vérifier ».
- Drapeau discret avec « Pourquoi ? » dans Messages → Tous (`src/ecrans/FilsTous.jsx`) et dans la conversation Vinted
  (`src/ecrans/Comptabilite.jsx`) ; il se tait quand la bannière existante (`AlerteArnaque`) parle déjà (jamais deux bandeaux).
- Une seule notification par conversation (messages des 3 derniers jours, 3 au plus par passage), mémorisée sur l'appareil
  (`vrm_ia3_arnaques_dites`). Signée par le robot si `window.vrmRobotDit` (ou le paramètre `robotDit`) existe — la branche
  `claude/robot-ia-22dec` n'existe pas encore sur le dépôt : à défaut, l'île de l'app (`montrerIle`, attitude du robot `lit/souci`).
  **Point d'entrée** : `notifierArnaque(cle, resultat, { robotDit, ouvrir })`, et `robotDit({ cle, sorte:'prudence', t0, t1, ouvrir })`.
- Aucun signalement à la plateforme, aucune action sur l'acheteur.

### Pour `claude/ia-reponses-22dec` (l'automatisme de réponse)
```js
import { estSuspect } from './iaConseils/signauxArnaque.js';
import { estLitige } from './iaConseils/litige.js';
// conversation : [{ t, deMoi }] ou { messages, acheteur?, transaction?, litige? }
if (estSuspect(conv) || estLitige(conv)) { /* NE PAS répondre ; passer la conversation à Julien */ }
```
« Douteux » compte comme suspect (dans le doute, c'est lui qui répond), sauf si l'IA de Chrome l'a écarté
(`estSuspect(conv, { avisIA: 'normal' })`, avis obtenu par `avisArnaqueChrome(cle, messages)`).

## 2. Meilleure heure pour publier ou republier

- `meilleuresHeures(ventes, annonces)` : la case (jour × plage de 3 h) de la PUBLICATION de chaque vente mesurée (deux dates lues,
  dans l'ordre, < 1 an ; date de mise en ligne portée par la vente ou reliée par IDENTIFIANT d'annonce). Une case est proposée si
  ≥ 4 ventes et délai médian ≤ 0,8 × celui des autres ; sinon le jour seul, puis la plage seule. 3 créneaux au plus, chacun avec
  sa preuve (« Publiées dimanche, 18 h – 21 h : vendues en 5 j, contre 12 j sinon (10 ventes) »). Premier favori : dit s'il est lu
  (`annonces[].premierFavori`) — aujourd'hui aucune date de premier favori n'est captée, donc rien n'est dit.
- **Moins de 20 ventes mesurées ⇒ aucun conseil**, et la phrase le dit.
- `momentDansCreneau` : un moment AU HASARD dans le créneau (jamais une heure pile) ; aucun blocage de nuit.
- **Branché** : Republier → « Lancer plus tard » (`src/RepubProgramme.jsx`), sous la phrase existante, données = les lignes de
  « Délai de vente » (`useSourcesVitesse`, date de mise en ligne reliée par SA transaction). Un toucher met le moment dans SON champ ;
  « Programmer » reste son clic.
- **À brancher** dans la publication programmée (`claude/publication-programmee-22dec`, `src/serie/Programmer.jsx`) : rendre
  `<ChoixMeilleurMoment r={meilleuresHeures(sv.lignes)} onChoisir={(ms) => poserDebut(ms)}/>` à côté du calendrier.

## 3. La meilleure photo en premier

- Mesures locales (`mesurerCouverture`) : netteté (laplacien de `src/qualitePhoto.js`), exposition, article entier (ce qui diffère
  du fond ne touche pas les bords), fond uni. Rien d'inventé sur les clics (Vinted ne les donne pas).
- `propositionCouverture` ne propose que si la meilleure dépasse la couverture actuelle de 0,08 ; « net » au-delà de 0,18 ; si les
  deux premières sont à moins de 0,04, l'IA de Chrome (images) départage si elle est prête.
- **Branché** : la bande des photos de Republier (`src/republier/PhotosArticles.jsx`) — « Mettre celle-ci en premier ? », aperçu,
  « En premier » / « Non ». L'ordre d'origine reste : « Tout remettre » le rétablit ; aucune photo n'est modifiée.
- Mode autonome : prop `autonome` de `PhotosArticles` (posé seul seulement si l'écart est net et sans doute). **Aucun réglage
  « mode autonome » n'existe aujourd'hui dans VRM** : la prop vaut `false` partout. À relier au réglage quand il existera.
- Plus tard (pas fait) : apprendre sur SES ventes le type de couverture des articles vendus vite.

## 4. Litige / réclamation : le brouillon calme

- `estLitige` : mots de réclamation (5 langues) dans un message PROUVÉ de l'acheteur, état de transaction lu (litige, retour,
  suspendue…), ou carte de litige prouvée (`litige: true`).
- `brouillonLitige(faits, { langue, ton })` : seulement les faits donnés — titre, description, défauts (`[]` ⇒ « aucun défaut
  déclaré », `null` ⇒ rien), photos (listées comme preuves à joindre), n° de suivi, dates de dépôt et de livraison. Filtre de
  sortie `sortieSure` : aucune promesse de remboursement, aucun chiffre absent des faits ; refus ⇒ aucun brouillon.
- **Branché** : conversation Vinted (`Comptabilite.jsx`) — « Mettre dans ma réponse » remplit SON champ (`setReplyText`), c'est SON
  « Envoyer » qui part. Faits lus aujourd'hui : titre et photos de la transaction captée. **À compléter** : description, défauts
  (`vinted_item_details` par `item_id`) et étapes transporteur (`api/_lib/suivi-colis.js`, par n° de suivi) — à passer dans `faits`.

## 5. Publier un groupe « Prêt à publier » — cinq façons, tout personnalisable

- `planifierGroupe({ articles, reglages, creneaux })` : `suite` (à la suite, écart au hasard entre ses bornes, défaut 1–2 min) ·
  `meilleur` · `etaler` (N jours, 7 par défaut ; K par jour, 3 par défaut ; dans ses meilleurs créneaux, sinon sa plage, sinon
  9–21 h comme simple répartition) · `date` · `connexion` (aucune heure : la file existante). Réglages communs : jours exclus,
  plage préférée, ordre (comme préparé, les plus chères d'abord, au hasard). Défaut mémorisé par compte (`vrm_pub_groupe_<compte>`).
- Gardes non réglables : 15 publications par heure glissante, 50 par jour, jamais deux à moins d'une minute, jamais deux fois le
  même écart de suite, aucun blocage nocturne imposé. Trop pour la place ⇒ refusé et dit (« Seulement 18 tiennent »).
- `<PublierGroupe compte articles creneaux onLancer>` : résumé avant de lancer (« 20 annonces · du mar. 22 au lun. 28 · 4 par jour
  au plus · 18-21 h ») ; `onLancer(plan, reglages)` n'est appelé que par SON toucher « Lancer ».
- **À brancher** dans `claude/publication-programmee-22dec` (`src/serie/Programmer.jsx`, `src/serie/programme.js`) : rendre
  `PublierGroupe` dans la feuille, puis pour chaque `plan.plan[i]` poser `prog: progDemande(a, a - aPrecedent, 0, idProgrammation)`
  sur la demande de la file (`demandesFile` → `faDemande`) ; mode `connexion` ⇒ demandes sans `prog` (la file existante) ;
  mode `date` ⇒ c'est le même chemin avec `reglages.date`. L'exécution reste celle de la file et de l'extension.

## Vérifier

- `node scripts/audit-ia-trois-idees.cjs` (A arnaques, H heures, P photo, L litige, G groupe, I aucune IA en ligne) — rouge sur
  origin/main (`--racine`), et `--mutations` : 17 affaiblissements, tous tués.
- Banc `scripts/bancs/ia-trois-idees.cjs` (page `outils/ia-trois-idees/`) : 390 et 1512 px, clair et sombre, captures regardées.

## Reprise du 22 déc. au soir (agent arrêté par erreur, chantier repris)

- `origin/main` fusionné (vraie fusion ; Quoi de neuf et ses traductions : les deux côtés gardés).
- **Aucune IA à l'offre Extension (10 €) ni au Gratuit** (Julien : « simulation 10 balles, il y a pas d'IA ») : une seule porte,
  `apiModele` (`src/iaNavigateur.js`, `PLANS_SANS_IA`, `poserPlanIA`, `iaPermiseParOffre`), posée par le plan que le SERVEUR publie
  (`publierAbonnement`, `src/abonnement/etatAbonnement.js`). Le propriétaire et « pas su » ne sont jamais bridés. Toute fonction qui
  parle à l'IA de Chrome passe par elle (les réponses rapides aussi). `node scripts/audit-ia-offre-extension.cjs --mutations` :
  7/7 mutations tuées, rouge sur origin/main. La même porte est posée, à l'identique, dans les quatre lots du 22 déc.
  (achats-ia, ia-trois-idees, ia-cinq-idees, ticket-achat) : leurs fusions ne se gênent pas.
  À savoir : le traducteur intégré de Chrome (`Translator`, messages et eBay) n'est pas derrière cette porte ; ces écrans sont de
  toute façon en aperçu flouté pour l'offre Extension et le Gratuit (`src/abonnement/offresApp.js`).
- Extension : pas touchée.
- Restent À BRANCHER par leurs propres branches (pas fusionnées, elles réécrivent les mêmes fichiers) : `PublierGroupe` et
  `ChoixMeilleurMoment` dans `claude/publication-programmee-22dec` (§2 et §5 ci-dessus) ; `estSuspect`/`estLitige` dans
  l'automatisme de réponse de `claude/ia-reponses-22dec` (aujourd'hui sur `main`, aucune réponse ne part seule : rien à garder).
