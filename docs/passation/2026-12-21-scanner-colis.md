# Scanner un colis — 21 décembre 2026 (`claude/scanner-colis-21dec`)

Julien, par la session coordinatrice : « je vise le code-barres d'un colis (un bordereau imprimé pour une vente, un colis reçu
pour un achat), VRM me montre l'article : photo, titre, N°, la vente ou l'achat, son état et le geste suivant ».

## Ce qui existait déjà (et qu'on n'a PAS refait)

Le scanner existe depuis le 15 novembre : `src/ScannerRetrouver.jsx` (« Scanner pour retrouver », puis « scanner
universel » le 24 nov., plein écran le 8 déc., Mondial Relay et Chronopost le 18 déc.). Lecteur : `BarcodeDetector` du
navigateur quand il existe, sinon zxing-cpp en WebAssembly (`zxing-wasm` 3.1.7, paquet npm embarqué, dans un worker,
chargé seulement à l'ouverture : `src/lecteurCodes.worker.js`) — aucune IA, aucun service, aucun hôte de plus dans la CSP.
Entrées d'avant : le disque « + » (« Scanner · Un colis, un code »), la barre du haut, la loupe, Aujourd'hui, « Retrouver »
de Ventes et d'Achats, l'arrivée d'Achats, « À ranger » du Stock, la douchette. Caméra refusée : un panneau (raison,
« Réessayer », la saisie). ⇒ **Aucun second scanner** : ce lot comble les manques du même.

## Ce que ce lot ajoute

| quoi | où |
|---|---|
| « Scanner colis » À CÔTÉ de « Scanner photo » (Menu → Outils, téléphone et ordinateur) | `src/App.jsx` `scannerColis`, `data-scc-menu` |
| « Scanner » dans l'en-tête de « À envoyer » (Ventes, la liste v4 rendue au téléphone) | `src/scanner/BoutonScannerColis.jsx`, `src/natif/ecrans/Ventes.jsx` (`data-scc-groupe="envoyer"`) |
| « À retirer » (Achats) : **rien d'ajouté**. La section rendue (`RepliRetirerAchats` → Colis `ongletColis="retirer"`) porte DÉJÀ son bouton « Scanner un colis à retirer » (`data-colis-scanner`, le scanner de retrait qui propose « J'ai retiré »), et l'en-tête d'Achats porte le scanner de colis (`data-scan-retrouver-bouton="achats"`). Un second bouton aurait été un doublon. Le bouton de retrait n'a pas été rebranché sur `ScannerRetrouver` : Julien s'en sert pour « J'ai retiré ». | — |
| Titre « aucun » : « Aucun colis connu avec ce numéro » ; la phrase « Aucune vente, aucun achat ni retour ne porte ce n° » (qui redisait le titre) est retirée ; `scan-achat` et `scan-achat-suite` attendent le nouveau titre (même force : `data-scan-a-inconnu` et « que faire » toujours exigés). | `src/ScannerRetrouver.jsx` |
| Aucun résultat ⇒ « Aucun colis connu avec ce numéro », le n° lu, « Copier » (aussi pour un code tapé de forme inconnue et le petit « inconnu » de la caméra) | `src/ScannerRetrouver.jsx` (`data-scan-c-aucun`, `data-scan-c-copier`), `src/copier.js` (sorti de `Guichet.jsx`) |
| Hors ligne : l'index (fusionné par sorte + clé, 14 j au plus, daté de sa donnée la plus ancienne) reconnaît le colis, « Hors ligne · données du … » | `src/retrouverColis.js` (`vrm_scan_index`, `garderIndexScan`, `lireIndexScan`), `data-scan-c-perime` |
| ⚠️ Limite mesurée : le réseau perdu **l'app ouverte** marche ; un démarrage à FROID hors ligne reste sur l'écran de chargement (la coque attend la base) — pas touché ici, à décider. | — |
| Le code cherché dans le TEXTE d'une étiquette doit y être ENTIER (plus de `includes`) | `src/etiquettesScan.js` `etiquettePorte`, `scripts/audit-etiquette-entiere.cjs` |

Ouvert depuis ces nouvelles entrées, une fiche trouvée RESTE à l'écran (elle ne part pas seule comme depuis la barre du
haut) : il voit l'article, son N°, l'état et le geste, puis touche « Ouvrir ».

### L'index hors ligne (`vrm_scan_index`)
- Écrit par `lireSourcesColis` quand toutes les sources sont lues (`pret`), au plus toutes les 30 s, 2 000 colis au plus :
  sorte, site, clé, n° de suivi, titre, N°, photo (adresse http seulement), taille, compte, état, geste, lien.
- **Jamais** le code de retrait ni le lieu (ils vivent dans le coffre chiffré, `src/coffreHorsLigne.js`).
- Rien n'est lu en plus : ce sont les données que Ventes/Achats ont déjà chargées par projection (aucun `select=data` ; le
  banc le vérifie sur les bordereaux).
- Effacé à la déconnexion avec tous les `vrm_*` (`wipeLocalData`).
- Lu seulement quand `navigator.onLine === false` ET que les sources ne sont pas prêtes ; en ligne, le scanner relit
  toujours les vraies sources. Rien de gardé ⇒ l'attente puis « pas encore lu » (jamais « aucun colis »).

## Revue du design (21 déc., après les captures)
- UN numéro à l'écran : celui qui a été rapproché, en entier (plus jamais « 55460002…000012 » : `court()` ne coupe plus, les
  numéros renvoient à la ligne). Le bandeau du code lu ne vit que pendant la visée ; dès qu'une feuille est là, elle seule dit
  le numéro. Le code brut de l'étiquette, s'il diffère (Code 128 Mondial Relay « 55… », ID13 sans clé), est sous « Pourquoi ? »
  (`CodeBrut`, `data-scc-code-brut`), avec ce qu'il est.
- Tuiles, pas capsules : dans la feuille, rayon ≤ 12 et aucun anneau (touches 12 sans contour, plein 12, état = tuile 10 + diode
  6 px, bandeau et indice 10).
- « Ouvre l'achat sur vinted.fr… » passe sous « Pourquoi ? » ; ouvert depuis les ventes (`envoyer`, `ventes`), il ne se dit pas.
- Banc : aucun rayon > 12 dans la feuille (hors fermeture et diodes), aucun numéro coupé, le numéro rapproché écrit une fois.
  `scanner-universel` et `scan-colissimo` lisent le code brut sous « Pourquoi ? » une fois la fiche là.

## Les formes de code-barres (règle 1) — et d'où elles viennent

La comparaison finale est TOUJOURS l'égalité exacte (majuscules, lettres et chiffres) entre le n° tiré du code et un n°
rangé (`suiviCorrespond`, `src/scanColis.js`) ; une forme ne fait que dire QUEL n° le code porte.

| forme | règle (`src/scanColis.js` `lireCodeColis`) | source |
|---|---|---|
| Mondial Relay / InPost / Vinted (réseau MR) | Code 128 (ou ITF) de 26 chiffres ⇒ chiffres 3 à 10 | spécification des étiquettes Mondial Relay v2.4 (26 caractères, 2 de marque en tête) ; la position du n° est **MESURÉE** sur 2 bordereaux de Julien (3 nov., 16 nov.), pas documentée publiquement |
| Mondial Relay seul | 8 chiffres | **MESURÉ** (316 n° rangés) |
| S10 (Chronopost, La Poste international) | 2 lettres + 8 chiffres + clé + 2 lettres, clé vérifiée (poids 8 6 4 2 3 5 9 7) | norme UPU S10 ; préfixes/suffixes Chronopost MESURÉS (187/187) |
| S10 dans un code long (DataMatrix) | retenu s'il n'y en a qu'UN, clé juste | ⚠️ c'est un « contient » borné par la forme et la clé ; laissé tel quel (décision du coordinateur, 21 déc. : Julien dépend de ces scans, l'égalité finale reste exacte) |
| Colissimo | 1 chiffre 6-9 + 1 lettre + 11 chiffres | CDC WebService Tracking Colissimo |
| GeoLabel (DPD, Colissimo) | « % » + CP (7) + colis (14) + service (3) + pays (3) | note GeoLabel national (La Poste) ; ID13 comparé sans sa clé (`sansCle`) |
| ISO/IEC 15434 (« [)> ») | UN seul champ de forme distinctive | norme ISO/IEC 15434 |
| UPS | « 1Z » + 16 | forme publique UPS |
| Vinted Go | « VGS » + 13 chiffres ; « 1UW1T3 » + 7 | **MESURÉS** |
| liens QR | `mondialrelay.(fr|com)?exp=` ; `chronopost.fr?listeNumerosLT=` (un seul n°) | **MESURÉS** (lbc_ventes, 15 nov.) |
| 11, 12, 14, 15, 16 chiffres | aucun transporteur deviné, égalité seule | MESURÉS |

Laissés tels quels (décision du 21 déc.) : (a) le S10 trouvé dans un code plus long, (b) la position mesurée du n° dans le
26 chiffres. Corrigé : (c) `etiquettePorte` — le code scanné cherché dans le texte de l'étiquette PDF de SES ventes devait
seulement y être « contenu » ; il doit maintenant y être ENTIER, bordé par un signe qui n'est ni lettre ni chiffre (en un
morceau ou en morceaux voisins, le texte en clair étant imprimé par groupes « H 100452 0249… »). Vérifié AVANT de garder la
correction : les étiquettes inventées aux formes d'aujourd'hui (Mondial Relay groupé + 26 chiffres, Chronopost S10,
Vinted Go VGS), lues par le vrai `api/_lib/texte-pdf.js`, sont toujours trouvées (`audit-etiquette-entiere` E1) ; l'ancien
`includes` est rouge sur E3/E4 (`MUTATION=contient`). `audit-scanner-reconnaissance` reste vert.

## Preuves
- `scripts/bancs/scanner-colis-identite.cjs` (390 tactile et 1512, sombre ; caméra factice de `scanner-lecture`, étiquettes
  générées par zxing-cpp, n° inventés) : A la vente 23 parmi 50 identiques (même titre, même photo) · B un chiffre de
  différence ⇒ « aucun » + Copier (presse-papiers relu) · C n° inconnu à 1512 · D caméra refusée ⇒ une ligne + saisie, bon
  n° tapé ⇒ sa fiche, voisin ⇒ « aucun » · E index gardé (sans code de retrait) puis hors ligne ⇒ la vente + la date.
- Rouge sur `origin/main` (entrées absentes, ni « aucun » ni Copier ni index) et sous mutation (voir le compte rendu de la PR).
- `scripts/audit-etiquette-entiere.cjs` (vert ; `MUTATION=contient` rouge).

## Geste de Julien
Aucun.
