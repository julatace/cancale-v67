# Favoris : envoi automatique depuis l'app, suivi, changement de compte (1er janv. 2027)

Demandes de Julien : pas de compte eBay sous Vinted ; plus d'écran de chargement quand on change de compte ; activer l'envoi
automatique depuis VRM avec un vrai suivi ; réponses et lots plus beaux.

## Causes
- **eBay sous Vinted** : Favoris (téléphone) ajoutait toujours les comptes eBay au choix ; dans Messages, un fil partagé par deux sites
  prenait le compte de son DERNIER message (`src/filUnique.js` `compteDuFil` : celui du site de l'espace) ; dans Annonces, un compte eBay
  choisi dans la vue commune restait choisi sous Vinted.
- **Le chargement** : `ModelesFavoris`, `LotFavoris`, `LotsGroupes` vidaient leur état à chaque compte et montraient un bloc d'attente.
  Chacun garde maintenant une mémoire PAR COMPTE (le temps de la page, brouillon compris) et est monté par `key={uid}`.
  `PiloteFavoris` posait le contenu du nouveau compte APRÈS un premier rendu avec celui de l'ancien : il le pose pendant le rendu.

## Ce qui est en place
- `src/favorisPilote/EnvoiAuto.jsx` : l'interrupteur pilote le réglage EXISTANT (`auto_regler` confirmé, `auto_stop`), celui du panneau de
  l'extension. Aucun second moteur, aucun plafond changé. Allumer : extension connectée à ce compte + confirmation avec les limites ;
  éteindre : toujours permis. L'extension relit ce réglage elle-même (30 minutes au plus) ; celle de la boutique refuse l'automatique.
- `src/favorisPilote/suivi.js` (règle pure, `audit-favoris-suivi`) : en cours, en attente, envoyés aujourd'hui, ont répondu, pas partis ;
  « — » quand ce n'est pas su. Toucher un nombre ouvre les personnes, et la raison de chaque échec.
- Messages et lots redessinés ; raccourci « Lots · N » en haut de la liste.

## À savoir
Le nombre de personnes qui suivent chaque annonce eBay n'est plus dans Favoris (onglet Vinted) : il se lit dans l'onglet eBay.

Preuves : `audit-favoris-suivi --mutation`, banc `favoris-envoi-auto` (390 et 1512, clair et sombre).
