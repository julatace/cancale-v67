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
