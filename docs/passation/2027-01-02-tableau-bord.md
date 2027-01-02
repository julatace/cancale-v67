# 2 janv. 2027 — Extension : le petit tableau de bord

Julien : « il faut quand même avoir le petit tableau de bord qui explique ce que VRM est en train de faire, c'est important » ; « quand les
republications ont coupé, il était plus là et on pouvait plus reprendre les republications ».

**Fait** (`<tableau-bord-regle>`, `vrm-pilule.js` `tableau()`, posé par `listesHtml` de `vrm-badge.js`) : en haut d'Annonces et de Favoris, une ligne
par travail (republication, favoris) : ce que VRM fait, sur quoi, l'avancée, la suite, la raison, le geste. Rien ne tourne : une ligne calme, avec
le dernier travail fini s'il est connu. La file de vignettes n'est pas revenue (refusée le 31 déc.). La pastille lit la même règle.

**Pourquoi une série coupée disparaissait, ou ne se reprenait plus**
- la carte n'était plus dans la page depuis le 31 déc., et « Reprendre » était caché sous 560 px ;
- elle dépendait de `listes.atelier` : pas relue ⇒ rien. Le tableau lit maintenant `vrmAtelierRepub` dans le coffre (même compte que l'onglet) ;
- `serieVoix` : un article encore planifié cachait l'article arrêté (donc la cause et « Reprendre ») ; une série coupée sans auteur se disait
  « arrêtée par toi ». Même correction dans `serieEnBref` (fond) ;
- une série restée « en cours » sans signe depuis 25 min (`<serie-muette-regle>`) se dit « VRM n'avance plus depuis HH:MM », avec « Relancer ».
  Le fond refusait ce geste (`serieRepartir` ne savait reprendre qu'une série « arrêtée ») ; il lève aussi la pause simple de la file, jamais
  « Tout mettre en pause ». Aucun délai n'est raccourci, toutes les gardes restent.

**Elle reste** jusqu'à sa reprise, sa fin, ou « Fermer » (absent tant qu'une annonce est hors ligne ; un nouvel arrêt se montre de nouveau).
Sur Favoris, le héros et le bandeau ne répètent plus l'état : il est dans le tableau.

**Preuves** : banc `ext-tableau-bord` (1440 sombre et clair, 1280, 390 ; rouge sur la base), `audit-serie-tient` M1 sur le vrai fond (rouge sur la base).
Accordés, datés : `ext-pilule` P5, `ext-repub-une-voix` V1 (Annonces), `ext-favoris-direct` V6, `audit-un-compte` P1.
**Pas prouvé** : rien n'a été essayé sur un vrai Vinted.
