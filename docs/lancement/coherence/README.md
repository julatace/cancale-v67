# Ma journée — contradictions : ce qui existe VRAIMENT chez Julien (4 déc. 2026)

Julien : « ne modifie pas ma journée ». Rien ici n'est appliqué : ce sont des propositions qui attendent son accord.

## ⚠️ Les 7 contradictions du premier relevé étaient sur le MAUVAIS écran
Le harnais des bancs (`scripts/bancs/_garde-reseau.cjs`) pose `vrm_banc_dom_ancien = '1'` par défaut : chaque banc voyait
la Ma journée d'AVANT le 17 nov. (héros « 75 € vendu hier », barres S–V, pile de photos, « 27 colis pressés »), pas celle
que voit Julien (« Ce matin », courbe Vendu 7 j / 30 j / Mois, raccourcis, « N° à écrire »). Remède : `BANC_DESIGN_V2=defaut`.
`correctifs-ma-journee.patch` et `journee-contradictions.cjs` (mesurés sur l'ancien écran) sont RETIRÉS.

## Sur le vrai écran (base datée du jour : ventes versées et pas versées, 2 colis à date limite lue demain)
| point du premier relevé | sur l'écran de Julien |
|---|---|
| 1. « Semaine du 23 nov. » sous une frise des 7 derniers jours | n'existe pas (courbe 7 j / 30 j / Mois) |
| 2. « 27 colis pressés · date limite inconnue » | n'existe pas : la tuile dit « 2 pressés · à poster avant demain 23 h 59 » — JUSTE (seules les dates lues) |
| 3. barres grises des jours sans vente | n'existe pas (courbe) |
| 4. Reçu = Vendu | n'existe pas : « Vendu 7 j 779 € » et « Reçu · déc. 324 € » (périodes dites) |
| 5. pile de photos sur la frise | n'existe pas |
| 6. lien « Ventes › » vert | n'existe pas (« Imprimer » vert et « 16 prix manquants » restent, Julien les garde) |
| 7. trois nombres pour « à envoyer » | n'existe pas : « Imprimer 7 bordereaux » = « Imprimer les bordereaux · 7 » ; « À envoyer 30 » = Ventes « À envoyer 30 » |

## La SEULE contradiction trouvée sur le vrai écran (elle est sur main)
**« 2 choses à régler » mais la feuille n'en montre qu'UNE** (« Mettre à jour l'extension »). Cause : le compteur
(`src/aujourdhui/AlertesGroupees.jsx`) compte une alerte dès qu'elle a un enfant — l'alerte « verification » rend un
`<div data-verifications-journee="0">` VIDE, compté comme une chose à régler.
Correctif de RÈGLE proposé (aucun changement de couleur, de taille ni de disposition) : `correctif-choses-a-regler.patch` —
un enfant sans texte ni rien à toucher n'est plus compté. Mesuré : le bandeau dit alors « 1 chose à régler », la feuille en montre une.
Appliquer après l'accord de Julien : `git apply docs/lancement/coherence/correctif-choses-a-regler.patch`.
