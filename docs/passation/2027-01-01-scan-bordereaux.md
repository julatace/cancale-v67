# 1er janvier 2027 — le scan ne reconnaissait pas les bordereaux de vente

Julien : « le scan pour la lecture des colis ne marche pas. J'ai essayé de scanner des colis vendus et ça ne reconnaît pas le
bordereau Chronopost, Mondial Relay et Colissimo ».

## Mesuré (lecture seule, sept vrais bordereaux, formes seulement ; copies effacées ensuite)
| cause | transporteur | correction |
|---|---|---|
| Le GRAND code (celui que le téléphone lit d'abord) porte « 2 lettres + 9 chiffres + 3 chiffres » : le n° de suivi sans son pays. « Pas reconnu » | Chronopost | `champ14` (src/scanColis.js), clé S10 vérifiée, 11 signes EXACTS |
| Le code CARRÉ (Aztec) n'était pas demandé au lecteur, alors qu'il se lit de travers (35°) ou flou | Chronopost, Colissimo | `FORMATS_LECTEUR` + Aztec, n° tiré de son champ de 14 signes |
| L'image de la caméra est rognée de 9 % de chaque côté à l'écran ; seul le visible était lu : un long code perdait ses bouts | tous | `zonesDe` : la bande de la fenêtre sur toute la largeur de l'image |
| Le bordereau est là (e-mail) mais la vente n'est pas encore lue chez Vinted : ignoré | tous | `enregBordSeul` : « Vente pas encore lue sur Vinted » |
| PDF retiré après le versement : ses codes partaient avec ; l'image n'était lue que pour les ventes à expédier | tous | `src/codesEtiquettes.js` : codes gardés par transaction (`vrm_codes_etiquettes`), 6 bordereaux par passage au repos |

Filmés de huit façons : Chronopost 0 ⇒ 6 sur 8, Colissimo 4 ⇒ 7 sur 8 (Mondial Relay : 6 sur 6 avant comme après, sur une étiquette cadrée).

## À savoir
- Un bordereau dont le PDF est DÉJÀ retiré et sans n° rangé reste introuvable : ses codes n'existent plus.
- Certaines étiquettes Chronopost (GeoLabel tout en chiffres) se nomment encore « DPD · Pickup » : la vente est trouvée par ses codes gardés.
- Un lien, une adresse ou un texte long ne se garde jamais (`codeGardable`).
- Pas essayé avec un vrai iPhone.

## Preuves
`audit-scan-bordereaux-gardes` (23 verts, `--mutation` toutes vues) ; banc `scan-bordereau-vente`, remis d'équerre (caméra en hauteur, bouton
d'hier) avec quatre cas neufs : G grand code Chronopost plus large que l'écran, Z code carré, N vente pas lue, P PDF retiré.
