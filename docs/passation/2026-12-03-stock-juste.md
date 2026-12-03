# 3 déc. 2026 — Stock juste (branche `claude/stock-juste`)

Plainte de Julien (3 déc.) : le Stock montre encore des paires et des numéros vendus depuis plus de deux
semaines ; les « numéros à écrire » ne servent à rien (Stock et Aujourd'hui) ; le meuble est « trop zoomé »,
mal agencé, et « bug » surtout au téléphone.

## 1. Les paires vendues encore proposées

### La cause
- Le Stock fait sa propre lecture (`lireAnnoncesStock` → `annoncesActuelles` → `partagerParEtat`) et la liste
  des paires présentes (`vinted_nums_physiques`, publiée par Comptabilite.jsx) partait de `annoncesPresentes`
  (en ligne + « à confirmer » + masquées sur l'étagère). **Aucune des deux ne lisait les preuves de vente
  qu'Annonces utilise déjà** : la vente lue par identité (`identiteAnnonce`), l'e-mail de vente relié
  (`vinted_annonces_email_sold`) et « Vendue » de son clic (`vinted_annonces_vendues`).
- Depuis le 23 nov. (404 de `my_orders`), la liste des ventes ne se relit plus : une paire vendue reste
  « ouverte » dans le dernier dressing lu, puis passe « à confirmer » (dressing de plus de 24 h)… et
  « à confirmer » comptait comme présente. La vente prouvée perdait contre une présence non prouvée.
- La liste « N° à écrire » filtrait sur ces mêmes paires présentes : elle montrait donc aussi des vendues.

### Ce qui est corrigé
- `src/stockPreuvesVente.js` : la règle d'Annonces, une seule fois (`idsVendusPreuves`, `sansVendues`,
  `numerosVendusParIdentite`). Par identité seulement ; une source illisible (`null`) n'apporte rien ;
  jamais un N° encore porté par une annonce actuelle (paire republiée, `repriseNumero`).
- `annoncesActuelles(…, vendusIds)` : une annonce prouvée vendue n'est plus en ligne, ni à confirmer, ni
  « à ranger » ; sa case s'allume « vendue » par identité.
- Comptabilite.jsx : `vinted_nums_physiques` = présentes **moins** les prouvées vendues (vente lue sans
  fenêtre de 60 j, e-mails reliés, clic) ; une vente Vinted lue « à expédier » garde son N° (la paire est
  encore chez lui). `vrm_stock_vendus` porte aussi `ids` (les identités prouvées) pour le Stock.

### Ce qui dépend encore de la lecture des commandes
Une vente Vinted d'après le 23 nov. **sans e-mail de vente relié** n'est prouvée que quand le dressing est
relu (l'annonce y revient fermée, « sold ») ou quand `my_orders` se relit de nouveau. Rien n'est deviné en
attendant : elle reste « à confirmer » au-delà de 24 h (hors totaux), jamais présente « en ligne ».
Depuis (fusion du 3 déc.), `main` relit les commandes par la nouvelle liste de Vinted (ext. 5.510.0,
`commandesnouvelle`) : une fois cette extension installée, la vente lue redevient la preuve par identité et
le Stock la suit sans autre geste.

### Mesurer la vraie base (LECTURE SEULE, à lancer par le coordinateur)
D'abord la forme des deux registres (un tableau d'identifiants attendu) :
```sql
select owner,
       jsonb_typeof(data->'vinted_annonces_email_sold') as email_sold,
       jsonb_typeof(data->'vinted_annonces_vendues')    as vendues_clic
from app_data where id = 'main';
```
Puis, par compte, les annonces prouvées vendues encore OUVERTES dans le dernier dressing lu, et l'âge de
cette lecture :
```sql
with m as (select owner, data->'vinted_annonces_email_sold' as e, data->'vinted_annonces_vendues' as c
           from app_data where id = 'main'),
v as (select owner, jsonb_array_elements_text(case when jsonb_typeof(e) = 'array' then e else '[]'::jsonb end) as item, 'email' as preuve from m
      union all
      select owner, jsonb_array_elements_text(case when jsonb_typeof(c) = 'array' then c else '[]'::jsonb end), 'clic' from m),
o as (select a.owner, a.id as ligne, a.data->>'capturedAt' as lu_le, it->>'id' as item
      from app_data a, jsonb_array_elements(a.data->'payload'->'items') it
      where a.id like 'harvest\_%\_listings' and coalesce((it->>'is_closed')::boolean, false) = false)
select o.ligne, o.lu_le, v.preuve, count(*) as encore_ouvertes
from o join v on v.owner = o.owner and v.item = o.item
group by 1, 2, 3 order by 1, 3;
```
Rien n'est écrit ; seules des identifiants et des dates sortent (aucun titre, aucun prix).

## 2. « Numéros à écrire » retirés (décision de Julien, 3 déc.)
La carte et la proposition sont retirées d'Aujourd'hui et du Stock (carte de la journée, bande, ligne
« À faire », liste). Les doublons se règlent toujours seuls (`doublonsAReattribuer`), le N° reste sur la
fiche et sur la case ; `vrm_numeros_a_ecrire` n'est plus lue (rien n'est effacé). La liste de
Ventes → Bordereaux (« à écrire sur le carton » d'un N° réattribué) n'est pas touchée : la décision vise
Aujourd'hui et le Stock. CLAUDE.md §5 : une phrase datée.

Bancs et audits adaptés **seulement sur l'attente de cette carte** : `debutant-2` (S1/S2 : plus rien
« à écrire » dans le Stock), `revue-ux` (T14 : plus de carte dans Aujourd'hui), `style-clarte` (C14 : idem,
toujours aucun toast flottant), `aujourdhui-moins-texte` (G : le « C'est écrit » de la carte n'est plus
attendu, son absence est vérifiée), `audit-numeros-nouvelles` (plus de geste « numeros-nouveaux »). Audit `audit-numeros-a-ecrire-presents` supprimé (il testait la liste retirée ;
remplacé par la section F de `audit-stock-vendues`) ; `audit-rafale-plus` : seule l'ancre de fin de son
extrait change.

## 3. Le meuble
Mesuré (banc `scripts/bancs/stock-meuble.cjs`, 390 tactile et 1512, clair et sombre) :
- **avant** : à 390 px, une place mesurait au moins 64 px (76 px au-delà de 6) ; trois meubles sur quatre
  débordaient de leur carte et se faisaient glisser de côté dans une page qui défile de haut en bas
  (432/342, 672/342, 588/342 px) — c'est le « trop zoomé » et le « ça bug ». Zoomé, un meuble de 7 places
  débordait encore de 12 px.
- **après** : les places se partagent la largeur de la carte (`minmax(0, 1fr)`) ; un meuble trop large pour
  le doigt (moins de 50 px par place) est montré en **tranches** l'une sous l'autre, « Places 1 à 4 »,
  « Places 5 à 8 » (`tranchesDe`, largeur mesurée par `ResizeObserver`, premier rendu sur une estimation :
  aucun saut). Zoomé : le plancher est de 44 px par case exactement (7 places tiennent dans un iPhone).

Contrôles du banc : E1 (chaque meuble tient dans sa carte, rien ne glisse), E2 (places ≥ 44 px, plaques N°
entières), E3 (toucher une place ouvre SA paire), E4 (CLS ≤ 0,02, aucune erreur), Q (la page ne défile pas
de côté), V1 (« À ranger » ne propose aucune des 3 vendues — e-mail, clic, vente lue — et toutes les autres),
Z1 (zoom). Rouge sur l'ancien build, vert après ; mutations `BANC_MUTATION=cote` et `BANC_MUTATION=zoom`
(l'ancienne règle remise) ⇒ rouge. Le banc sert la vraie forme des lectures (lecture groupée `id=in.(…)`,
projections `SEL_MOISSON` / `SEL_VERSION`) et une photo par paire (la photo est une identité).

Direction « minimaliste » (Julien, 3 déc.) : la carte d'un meuble n'a plus de trait (ton de la surface
seul), marges sur 8 px (16 dans la carte, 24 entre tranches), photos à 4 px l'une de l'autre, plancher de
50 px par place (au-dessous, les plaques N° sont coupées : mesuré à 47 px).

Zoom au téléphone (« la colonne de droite passe sous le cadre vert ») : une case basse (1/.8, rayonnage
1/.62) qui doit faire 44 px de haut s'élargissait à 55 px (71 en rayonnage) sans que le cadre suive.
Correction (`src/stockV2/meubles.css`) : le cadre zoomé prend `width: max-content; min-width: 100%`, et
sous 600 px une case zoomée est carrée (7 places de 44 px tiennent, entières). Contrôle Z2 du banc
`stock-meuble` : le bord droit de la dernière case de chaque étage reste dans le bord intérieur du bâti
(7 places, puis rayonnage de 8), rouge sur le code d'avant, vert après.

Le haut de l'écran Stock (compteurs, rangées « À ranger », choix de vue) a été refait puis **retiré le
jour même** : Julien a choisi le style « Île » pour toute l'app, et la mise en page du Stock appartient au
lot `claude/style-ile`. Ce lot ne garde que les vendues, la carte retirée, le meuble et le zoom.

Rouges trouvés pendant la vérification et **antérieurs** à ce lot (rien n'a été changé pour eux) :
`etagere-plusieurs` E3 cherche le texte « N°33 » dans la feuille « Ranger », qui n'écrit plus que « 33 »
depuis le lot debutant-2 ; `stock-rangement` touche les tuiles de la vue « Meubles » alors que la vue par
défaut est l'étagère depuis le 1er déc. ; `style-clarte` C4/C11/C15, `revue-ux` A7/A9/E16, `debutant-2`
M1–M5 (Messages) et `aujourdhui-moins-texte` « recuPartiel » ne touchent ni le Stock ni la carte.

E4 à 1512 est bruité sur une machine chargée (0 à 0,06 sur des lancers identiques, avant comme après).
