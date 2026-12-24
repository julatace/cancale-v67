# 24 déc. 2026 — L'arrivée d'un bordereau : un MODÈLE par transporteur (bordereau-modele-24dec)

Julien : d'abord « mets le vrai bordereau dans l'animation », puis, le même jour, **changement de cap** : « fais un modèle par
type de bordereau, pas le vrai : un modèle avec des données floutées […] un vrai Mondial Relay et un vrai Chronopost », « pour
TOUS les transporteurs », « InPost et Mondial Relay partagent le même modèle ».

## Ce qui est livré
- `src/colis/modelesBordereaux.jsx` : `MODELES` (une entrée par clé de `TRANSPORTEURS`, src/transporteursVisuels.js), 11
  dispositions SVG 10 × 15 (relais = Mondial Relay « by InPost », chrono = Chronopost / Shop2Shop, colissimo = Colissimo /
  La Poste, vinted = Vinted Go, relaiscolis, ups, dpd, gls, dhl, bande = Colis Privé / FedEx / Amazon / BRT / SEUR) + le
  générique neutre (carton gris) pour un transporteur inconnu ou « Pickup » ambigu. `inpost` = alias de `mondialrelay`.
- Le composant ne reçoit QUE `cle` (clé machine `transporteurCle` de la rangée) : aucun nom, aucune adresse, aucun n° du
  vrai bordereau ; données = barres grises floutées (feGaussianBlur), codes-barres et matrices décoratifs, flous, pâles.
- `src/colis/ArriveeBordereau.jsx` : la carte = modèle (papier, léger relief) à gauche, logo + nom du transporteur, photo,
  titre, date limite, N° et « Modèle · données masquées » à droite. Le modèle « sort de l'imprimante » (clip + glissé, 560 ms).
  L'ancien faux code-barres semé par le n° de suivi est RETIRÉ (la scène ne lit plus `suivi`).
- Aucune lecture du PDF, aucune miniature, aucune migration, aucune fonction `api/`.

## Mesures (lecture seule, avant le changement de cap)
PDF des bordereaux en base (`data->>pdfB64`, base64) : e-mail 316 lignes, médiane 68 Ko, max 278 Ko ; `label_{tx}` 170
lignes, médiane 72 Ko, max 493 Ko. Libellés transporteur rangés (`meta`) : mondialrelay, chronopost, vinted, colissimo, gls.

## Preuves
- `node scripts/audit-arrivee-bordereau.cjs --prouve` : D1 chaque transporteur connu a son modèle, D2 clé machine, D3 aucune
  donnée (modèle ne reçoit que la clé, tout code/donnée dans le groupe flouté), D4 MR = InPost / générique, D5 aucun PDF ;
  7 mutations de plus ⇒ rouge ; rouge sur l'arbre d'avant.
- Banc `scripts/bancs/bordereau-modeles.cjs` (planche de tous les transporteurs, 390/1512, clair/sombre) ; banc
  `arrivee-bordereau.cjs` avec `TRANSP=mondialrelay|chronopost` (vérifie le modèle dans la scène réelle).
