# 28 déc. — La vente du jour arrive sans attendre (prise Realtime muette)

Julien (iPhone, soir) : « Vendu cette semaine… je n'ai pas mes 53 € de vente d'aujourd'hui », puis « c'est bon, ça vient de
s'afficher, mais ça a pris du temps ». Elle manquait aussi aux « Dernières ventes » d'Aujourd'hui.

## Mesuré en production (lecture seule, scalaires `meta->>`, aucune valeur recopiée ici)

| étape | heure (relative) |
|---|---|
| la vente chez Vinted (date de la commande) | T |
| e-mail du bordereau rangé (`email_bord_{tx}`) | T + 1 min 20 |
| e-mail de vente rangé (`email_sale_*` : type vente, n° de transaction, compte lié, prix) | T + 1 min 30 |
| diffusion Realtime de cette ligne sur `vrm-lignes:<uid>` (`realtime.messages`) | T + 1 min 30 (la même seconde) |
| liste des ventes du compte relue par l'extension (`orders_sold`, `capturedAt`) | T + 23 min |

La vente avait son statut précoce (« Bordereau envoyé au vendeur ») : aucune règle d'état ne l'écarte (elle n'est pas dans
`PAS_UNE_VENTE`), et l'e-mail seul suffit à la compter « vue par e-mail » dans VENDU (`src/venteEmailFraiche.js`, a · b · c tenues).
L'app aurait donc dû la montrer à T + 1 min 30. Elle ne l'a montrée qu'après la relecture de la liste.

Sondes de la veille en base (`pg_stat_statements`, depuis le 27 déc. 20 h 34) : 45 en 23 h — l'app sondait très peu, ce qui va
avec une prise Realtime « jointe et prouvée » (sonde à 2 min, 10 min sans geste ; relectures de 2 min tues par `veilleVivante`).

## La cause

`ouvrirCanal` (src/tempsReel.js) envoyait un battement toutes les 25 s sans jamais en lire la réponse. Une prise que l'iPhone
laisse ouverte sans plus rien recevoir (réseau changé, écran verrouillé sans `visibilitychange`) restait `joint` : la veille
ralentissait à 2 min (× 5 sans geste) et toutes les relectures qu'elle couvre se taisaient. Le message de la vente n'arrivait
pas, rien ne sondait avant plusieurs minutes.

Banc `scripts/bancs/vente-du-jour-direct.cjs` scénario M (prise prouvée, puis muette, e-mail rangé 45 s plus tard) : ROUGE sur
l'avant (« jamais (20 s) »), témoin `BANC_PRISE_VIVANTE=1` vert en 0,4 s. Les scénarios O (app ouverte, sans Realtime) et R
(retour au premier plan) étaient déjà verts sur l'avant (8,3 s et 1,5 s) : la sonde et le retour marchaient.

## La correction

Le battement attend SA réponse (`phx_reply` du sujet `phoenix`, même `ref`) pendant `REPONSE_BATTEMENT_MS` (10 s). Sans
réponse : la prise est dite `ferme` (la veille repart à 15 s aussitôt), fermée et rouverte tout de suite ; rejointe, la sonde
de rattrapage existante part (`dejaJoint` ⇒ `reveil`). Aucune lecture de plus : le battement partait déjà.

Contrôles : `scripts/audit-prise-muette.cjs` (P1 une prise qui répond reste la même · P2 une prise muette est fermée et rouverte ·
P3 la réponse d'un autre battement ne compte pas · P4 rien après `fermer()` ; `MUT=1` ⇒ rouge), `audit-veille-capacite` inchangé vert.

## Ce qui reste hors de VRM

T + 23 min pour la LISTE des ventes : l'extension ne relit la liste que quand un onglet Vinted la lit. L'e-mail de vente
couvre ce trou (« vue par e-mail ») ; c'est lui qui doit arriver en secondes, et c'est ce que corrige ce lot.
