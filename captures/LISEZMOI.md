# Captures des états d'erreur — 390 px, sombre (17 déc. 2026, PR #2176)

Données INVENTÉES (`_base-volume`, données d'exemple des bancs), design réel (`BANC_DESIGN_V2=defaut`), code de la branche `claude/etats-erreur-17dec`.

| fichier | état | banc |
|---|---|---|
| `01-hors-ligne-pas-de-connexion-390-sombre.png` | hors ligne, écran pas encore sur l'appareil : « Pas de connexion · Réessayer » (avant : « Mettre à jour VRM ») | `etats-vides` `ETATS=H` |
| `02-base-injoignable-ma-journee-390-sombre.png` | base injoignable (503) sur Ma journée : la panne dite une fois, « Vendu cette semaine — » (plus de squelette) | `pannes-balayage` `MODES=p503` |
| `03-compte-vide-ma-journee-390-sombre.png` | compte neuf : « Relie ton premier compte » + le bouton (avant : le bouton seul) | `etats-vides` `ETATS=V` |
| `04-argent-v4-en-lecture-390-sombre.png` | Argent v4 pendant la lecture (base lente, 10 s par lecture) : briques d'attente à la place des valeurs qui arrivent | `pannes-balayage` `MODES=lent`, capture prise pendant l'attente |
