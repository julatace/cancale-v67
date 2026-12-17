# Captures des états d'erreur — avant / après (17 déc. 2026)

Données INVENTÉES seulement (`_base-volume`, données du mode exemple des bancs). Toutes en sombre, 390 px et 1512 px.

| fichier | banc | quoi |
|---|---|---|
| `f1-abonnement-ventes-*-avant-apres.jpg` | `abonnement-propre` (`BANC_SEUL=ventes BANC_SOMBRE=1`) | abonnement fini : à gauche (`main`) les 3 ventes floutées, à droite lisibles |
| `f3-journee-lecture-ratee-*-avant-apres.jpg` | `etats-vides` (`ETATS=P`) | lecture ratée : « versé : lecture… » n'est plus posé (le texte était dans une note invisible, lue par le banc) |
| `f6-argent-compte-vide-*-avant-apres.jpg` | `etats-vides` (`ETATS=V`) | compte vide : « 0,00 € vendu » → « — · aucun compte relié » |
| `pannes-<mode>-<taille>-sombre-avant.jpg` / `-apres.jpg` | `pannes-balayage` (`SHOTS_TOUS=1`) | Aujourd'hui, Ventes, Achats, Messages, Annonces, Argent sous une panne 503, une session refusée (401), un 429, un quota dépassé |
