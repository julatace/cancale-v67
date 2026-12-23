# 22 déc. — Cartes « À retirer » : la date lisible, l'en-tête « Ville · Commerce », le commerce lu chez le transporteur

Branche `claude/retraits-cartes-22dec` (fusionne d'abord `claude/retraits-21dec`, `claude/numeros-achats-21dec`, `claude/achats-design-21dec`).
Aucun nom, code ni lieu de la capture n'est repris ici : les exemples sont inventés.

## Ce que Julien a montré (capture iPhone, sombre, 390 px)
1. « Disponible jusq… » coupé sur chaque carte, à côté de l'anneau « 4 j » qui disait déjà la même chose.
2. Deux colis Chronopost sous « Point Chronopost » alors que VRM connaît le commerce et la ville.
3. Chaque en-tête doit dire la VILLE et le COMMERCE (« <Ville> · <Commerce> »), jamais le nom du réseau.
4. « Date limite pas sue » : une phrase seule, ailleurs que la date.

## Pourquoi le commerce était perdu (mesuré en lecture seule)
- L'e-mail Chronopost « … arrivé en relais Pickup » ne range comme lieu que le RÉSEAU (« DPD Pickup », ligne sous l'en-tête).
- Le suivi Chronopost du MÊME n° (`transp_chronopost_*`) porte `lieuNom` (le commerce), `lieuVille`, `lieuCp` (rue vide).
- `lieuCompleteParTransporteur` (src/relaisColis.js) ne prenait le nom du transporteur que si l'e-mail nommait une RUE, ou si le
  transporteur donnait une rue : ni l'un ni l'autre ⇒ groupe « inconnu » (« Point Chronopost »).
- Même chose pour les e-mails Vinted « … a été livré » rangés sous la forme « <LIEU-DIT>, <VILLE>, <CP> » (aucun nom).

## Ce qui change
- `nommeQuandSansNom` (src/relaisColis.js) : e-mail sans nom propre (réseau, vide) ou forme Vinted adresse ⇒ le commerce du
  transporteur du MÊME n° (identité), seulement si rien ne se contredit (code postal, ville, rue) et s'il a un CP ou une ville.
- api/email-inbound.js : une ligne de réseau (« DPD Pickup ») n'est plus rangée comme lieu ; le commerce écrit dessous l'est.
- `enteteDuPoint` (src/colis/enteteRetrait.js) : « Ville · Commerce » ; jamais le réseau ni le repli « Point <transp.> » ;
  ce qui manque = « — » + « Pourquoi ? » (`manque` : commerce, ville, tout ⇒ « — · lieu pas lu »).
- AchatsV3 (téléphone et ordinateur) : en-têtes par `enteteDuPoint` (data-av-ent-*), la ville ne se répète plus dessous ;
  carte : l'anneau + « Jusqu'au ven. 26 » dans le talon (UNE info), le code à droite, qui passe dessous à 320 px ; date pas lue :
  anneau vide « — », « Jusqu'au — », « Pourquoi ? » sous la carte ; titre jamais rogné ni coupé au milieu d'un mot ;
  « À vérifier » : chaque carte dit la raison ET le geste (« Déjà retiré ? Touche », « Ouvre l'e-mail du code »…).
- Logos : le cube bleu est bien celui de Chronopost (validé par Julien le 13 nov., `src/transporteursVisuels.js`) : inchangé.

## Preuves
- `node scripts/audit-retraits-cartes.cjs` (15 contrôles ; `--prouve` 6/6 mutations rouges ; 6 rouges sur l'arbre d'avant).
- Banc `scripts/bancs/retraits-cartes.cjs` : 320/390/430 px clair et sombre + 1512 sombre, base inventée.
