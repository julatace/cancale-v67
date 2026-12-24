# Captures des états d'erreur — avant / après (17 déc. 2026)

Données INVENTÉES seulement (`_base-volume`, données du mode exemple des bancs). **Design réel** : tous les bancs passés en
`BANC_DESIGN_V2=defaut` (sans lui, `_garde-reseau.cjs` rend le DOM d'avant le 17 nov., qu'aucun vendeur ne voit).
À gauche `main`, à droite cette branche (sauf `pannes-*` : un fichier par côté).

| fichier | banc | quoi |
|---|---|---|
| `f1-abonnement-*` | `abonnement-propre` | abonnement fini : les 3 ventes (et le tableau, et les cartes de Statistiques) restent lisibles |
| `f13-hors-ligne-ventes-*` | `etats-vides` (`ETATS=H`) | hors ligne, écran pas encore sur l'appareil : « Mettre à jour VRM » → « Pas de connexion · Réessayer » |
| `journee-compte-vide-*` | `etats-vides` (`ETATS=V`) | compte neuf : un bouton seul → la phrase « Relie ton premier compte » et le bouton |
| `pannes-<mode>-<taille>-sombre-avant.jpg` / `-apres.jpg` | `pannes-balayage` (`SHOTS_TOUS=1`) | Aujourd'hui, Ventes, Achats, Messages, Annonces, Argent sous une panne 503, une session refusée (401), un 429, un quota dépassé |
