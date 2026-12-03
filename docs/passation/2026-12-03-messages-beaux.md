# 3 déc. 2026 — Messages : l'envoi à distance, un fil beau et clair, des notifications simples

Branche `claude/messages-beaux`. Extension **5.513.0** (capacité `distanceonglet`).

Julien, le 3 déc. :
« lorsque je vais envoyer un message depuis l'extension, sans avoir besoin d'être sur mon Vinted, simplement quand
l'extension est connectée, le message ne s'envoie pas » · « les graphismes dans les messages sont moches et ce n'est pas
clair quand un message est envoyé, quand on refuse ou accepte une offre » · « les notifications […] juste « tu as reçu une
offre, machin, ou te propose un nouveau prix de… », en gros comme Vinted, des choses simples ».

## 1. Le message qui ne partait pas (cause, correctif, preuve)

**Cause.** Sur l'ordinateur, sans onglet vinted.fr ouvert (fermé, ou déchargé par Chrome), une commande `cmd_dist_*`
« répondre » ne pouvait jamais partir : `distPeutPartir` appelait `travailDabord` → `ongletTravailVinted` →
`pageVintedPour`, qui exige lui-même un onglet vinted.fr déjà ouvert. Résultat : la commande restait « attente » pour
toujours, le code de retenue (`onglet`) n'était écrit que dans la ligne `presence_*`, et l'app affichait « En file » sans
raison. La présence annonçait pourtant le compte (lu au cookie, `distComptesOuverts`), donc `peutAgir` laissait déposer.

**Correctif (background.js, 5.513).**
- `ouvrirVintedPourDistance(uid)` : seulement si le cookie vinted.fr de CE Chrome est le compte de la commande, l'extension
  recharge l'onglet vinted.fr existant (déchargé ou pas prêt) ou en ouvre un, épinglé, en arrière-plan, puis attend qu'il
  soit prêt. Le geste part toujours DE LA PAGE ; le compte est revérifié au geste (`gardeStricte`). Un autre compte
  connecté ⇒ rien n'est ouvert.
- Une commande retenue (onglet impossible, vérification, pause Vinted) DIT pourquoi dans SA ligne (`attend`, `raison` :
  quoi faire), une fois par raison, et seulement par le Chrome qui a ce compte. L'état reste « attente » : rien n'est
  marqué fait ni refusé. L'app affiche « Pas encore parti » et la raison.
- Aucun garde-fou retiré : compte de l'onglet, plafonds, une requête à la fois, pause 429/403, tour d'écriture entre profils.

**Preuve.** `scripts/audit-messages-distance.cjs` exécute le vrai `background.js` (`_fond-vm.cjs`) : la commande déposée
par la vraie règle de l'app (`src/aDistance.js`) → `distanceTick` → la page → l'issue lue par l'app. 12/12 vert ;
1/12 sur origin/main (D1 : la commande reste « attente », aucun POST). `--prouve` : 4 mutations, toutes rouges.
`audit-a-distance` mis à jour (G : pause et vérification disent la raison), 73/73.

Requête de lecture (scalaires seulement, jamais le texte) pour vérifier en production si besoin :
`select id, data->>'etat', data->>'geste', data->>'site', data->>'attend', data->>'code', data->>'demandeLe', data->>'prisLe'
from app_data where id like 'cmd_dist_%' order by id desc limit 50`

## 2. Le fil : beau et clair

- Palette du fil (`src/messages/messages-parfaits.css`, section « MESSAGES BEAUX ») : graphite #22262B, cartes #2E3339,
  vert #5BD68F rare (envoyé ✓, offre acceptée). Ni bleu, ni violet, ni orange, ni ambre. En clair : #EEF0F2 / blanc, vert #1E8A50.
- Bulles nettes : la sienne claire à droite, celle de l'acheteur en carte graphite à gauche, l'heure dedans.
- Chaque envoi a SA bulle avec son état (`EtatEnvoi`, `src/agir/Agir.jsx`) : En file → Envoi… → Envoyé ✓ · heure ;
  Échec + la raison + « Réessayer » (SON toucher redépose le même texte, rien ne repart seul) ; « Pas sûr », « Pas parti en 24 h ».
  Même source que la phrase d'avant (`phraseSuivi`) : jamais « envoyé » sur un simple dépôt.
- Offre : après le geste, « Offre acceptée · 70 € · 14:02 » ou « Refusée · 14:02 » REMPLACE les boutons ; la contre-offre
  dit « Contre-offre envoyée · 50 € » (« Offre envoyée · … » pour SON offre).
- Banc : `scripts/bancs/messages-beaux.cjs` (390 tactile et 1512, sombre et clair).

## 3. Notifications « comme Vinted »

Règle unique `api/_lib/notif-simple.js`, employée par `push-capte.js` et `push-serveur.js`, cinq langues :

| événement | avant | après |
|---|---|---|
| offre | « Offre de 45 € » · « @julie_92 · Adidas Samba · Répondre » | « Nouvelle offre : 45 € » · « De @julie_92 pour Adidas Samba » |
| offre (ordinateur allumé) | « Offre 45 € sur Adidas Samba » · « compte shop_a · @julie_92 · Répondre » | « Nouvelle offre : 45 € » · « De @julie_92 pour Adidas Samba (compte shop_a) » |
| message | « Message de @leo_x » · « Répondre » | « Nouveau message de @leo_x » · « <article> » |
| vente | « Vente : Adidas Samba taille 40 » · « 45 € · Imprimer le bordereau » | « Vendu : Adidas Samba taille 40 » · « 45 € » |
| plusieurs à la fois | « 3 nouveautés » · « 1 vente · 2 offres » | une notification PAR événement, chacune son étiquette |

Le compte n'est dit que si le vendeur en a plusieurs ; un montant pas lu ⇒ aucun montant. Exemples inventés.
Audits : `audit-notif-simple` (11 verts, 4 mutations rouges), `audit-push-capte` (40), `audit-ordinateur-serveur-route` (30) ;
les deux derniers sont rouges sur origin/main.

## Geste de Julien
Installer l'extension **5.513.0** (remplacer le dossier, ⟳ dans chaque Chrome). Les notifications et le fil changent
sans extension (serveur et app).
