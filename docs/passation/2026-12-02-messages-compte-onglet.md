# 2 déc. — Messages : le compte de l'onglet TOUJOURS en premier (lot `claude/messages-compte-onglet`)

Julien : « oui, fais tout bien ». Règle du 12 nov. : comptes séparés, le compte de l'onglet d'abord, puis chaque autre
compte, du plus récent au plus ancien dans chaque groupe.

## Le défaut
`FilsTous` (l'écran Messages) ne mettait le compte de l'onglet en tête — et ne lui donnait le libellé « compte de
l'onglet » — que si le statut de l'extension était « ok » (`statutExt.etat === 'ok'`). Une extension d'une version de
retard (« connectée, mais différente », codes `maj` / `retard`) lit pourtant toujours l'onglet : le compte perdait sa
place (un autre compte avec une conversation plus récente passait devant) et son libellé.

## Le correctif
- `src/messages/statutExtension.js` rend `onglet` : le compte Vinted RELIÉ ouvert dans l'onglet, pour l'ORDRE et le
  LIBELLÉ seulement — su quand le statut est « ok », sur le téléphone relayé, et quand la seule différence est la
  version (`maj`, `retard`). « Pas su » n'est jamais affirmé : cookie pas lu, compte non relié, autre compte VRM, deux
  extensions, réponse trop vieille ⇒ ''.
- `src/ecrans/FilsTous.jsx` range et nomme par `statutExt.onglet`.
- Les GESTES ne changent pas : ils suivent la porte `peutAgir` (une extension en retard mène au panneau, rien n'est
  déposé — vérifié par le banc).

## Preuves
- `scripts/audit-messages-parfaits.cjs` : S13–S19 (onglet su à jour et en retard ; jamais avec cookie pas lu, compte non
  relié, autre compte VRM, réponse vieille) ; 4 mutations neuves, toutes rouges (10/10).
- `scripts/bancs/messages-parfaits.cjs` : atelier_b porte maintenant la conversation la PLUS RÉCENTE ; « a-jour » et
  « ancienne » exigent boutique_a (onglet) en tête et nommé, « absente » rien d'affirmé. Rouge sur le code d'avant.

## ÉTAT À LA REPRISE
Branche poussée, PR ouverte, **non fusionnée** (consigne : attendre « l'autre session a fini »).
