# Favoris automatiques : allumer part tout de suite, et ça se voit (2 janv. 2027)

Julien : « dès que ça s'allume, hop, ça reprend » · « pause de discrétion, reprend seul à 10 h 25 : je comprends pas » · « il n'y a pas mon petit pop-up Dynamic Island à côté de mon prénom ».

**Causes mesurées**
- *Ça ne part pas* : une question avant d'allumer, puis le pilote gardait son ancien rendez-vous (2 à 5 min), puis les attentes tirées par VRM (ouverture de Vinted, autre compte, série) s'appliquaient aussi au premier message. Depuis l'app, l'extension ne relisait le réglage que toutes les 30 min.
- *« Pause de discrétion »* : ces attentes de VRM, sous un nom vague, pas un frein de Vinted.
- *On ne voit rien* : la pastille ignorait l'envoi automatique ; les étapes n'étaient publiées que pour l'envoi à la main.

**Fait**
- Un toucher allume ou éteint à l'écran tout de suite (panneau `<auto-tout-de-suite>`, app `PiloteFavoris.jsx`) ; l'écriture suit, la dernière volonté gagne, un refus revient avec sa raison.
- `<premier-favori-regle>` (`background.js`) : le PREMIER message saute l'intervalle, l'attente d'ouverture et l'écart de série, rien d'autre (10 min, effacé après un envoi, jamais demandable par la page de VRM). Tout arrêter, captcha, 403/429, prudence, 15/h, 50/h, réserve 5, autre compte, compte de l'onglet : inchangés.
- `<favoris-etapes>` : `vrmFavorisEtape`, écrit par le vrai envoi ; `<pilule-favoris-regle>` (`vrm-pilule.js`) le lit : étapes, « Envoyé à … », « Prochain message dans N s », « Prochain message après l'article en cours ». Aucune requête Vinted de plus. « Rien en cours » garde la place. Au téléphone : un mot (Ouvre, Offre, Envoie, Envoyé) ou les secondes.
- App : « En direct » montre aussi l'envoi automatique (`src/activite/regle.js`) ; geste distant `favorisPilote` / `relire`.

**Éteindre ne coupe pas la republication** : vérifié à chaque étape d'un article (`audit-serie-tient`, F5).

**Contrôles** : `audit-favoris-direct` (`--prouve`), `audit-serie-tient` F5, bancs `ext-favoris-direct`, `ext-pilule`, `favoris-envoi-auto`. `ext-repub-une-voix` a 2 rouges qui existaient avant.

**Reste** : le numéro de version de l'extension et ses zips (au chantier qui publie).

## « Ça nous demande de choisir des questions, mais ça envoie pas ces questions-là, ça envoie des questions en anglais »
**Cause, rejouée sur le code d'avant** (compte ouvert sur vinted.com) : trois messages gardés dans « Tes 30 messages », et il part « Hi …, an offer just for you: €45 ».
L'envoi tirait bien l'un des siens, puis un dernier pas le reconnaissait comme « un texte de VRM » et le remplaçait par un autre, tiré ailleurs, dans la langue du site (.com ⇒ anglais).
« Mes modèles » et le texte choisi à la main étaient remplacés aussi quand ils venaient de la liste.

- **Ce qu'il a choisi part mot pour mot** (`favoriChoisi`, `<favori-choisi>` dans background.js), à la main comme en automatique : sa liste, ses modèles, son message enregistré, le texte tapé. Ni remplacé, ni traduit.
- **« Mes modèles » passent devant la liste de VRM**, à 19,99 € aussi : avant, l’IA ou la liste les remplaçait. Une liste retouchée par lui ou une IA choisie garde la main.
- **La liste montrée est celle qui part** (`fnLotMontre`, src/favorisNaturels.js) : tant qu'il n'a rien touché, panneau et app montrent les 30 messages naturels du 30 déc. (les anciens, jugés « IA », n'étaient plus envoyés mais encore affichés).
- Deux exceptions voulues : liste jamais touchée **et** pays de l'acheteur lu différent ⇒ sa langue (réglage « dans la langue de l'acheteur ») ; un ancien défaut anglais pré-rempli ⇒ français.
- Reste : sur la page de la *demande* (le message part avant l'offre), si tous ses textes annoncent l'offre, VRM prend un texte sans offre (décision du 4 déc., inchangée).

## Éteindre arrête tout de suite (`<auto-eteint-regle>`)
Son toucher est rangé avant la réponse de VRM ; l'envoi en cours le relit avant la demande, l'offre et le message, et s'arrête là. Voile et onglet de travail rendus aussitôt, sauf si une republication ou une autre action s'en sert.
Une offre déjà faite : son message attend le rallumage (jamais parti par une série à la main). Rallumer lève l'arrêt de l'onglet.
Preuve : `audit-favoris-direct` D8 et D9, rouges sur le code d'avant, 15 mutations.
