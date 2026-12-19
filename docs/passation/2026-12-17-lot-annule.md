# 17 déc. 2026 — « Vente annulée sur Vinted ? », l'e-mail d'annulation non relié, « Peut-être faux » (lot-annule)

Branche `claude/lot-annule-17dec`. Audit `scripts/audit-lot-annule.cjs` (52 verts, `--prouve` : 14/14 mutations
attrapées), banc `scripts/bancs/lot-annule.cjs` (390 et 1512 px, sombre).

## Le cas

Julien a vendu un lot (4 articles, 205 €) sur un de ses comptes ; l'acheteur a annulé. L'e-mail de Vinted (17 déc.
11:18) ne nomme qu'UN article (« Commande mise à jour pour … ») ; le serveur l'a rangé « connu, sans action ·
annulation : aucune-vente » (`email_inconnu_*`) parce que la liste des ventes de ce compte n'était plus relue depuis le
21 nov. (un autre lot répare la relecture). Résultat : le lot restait à envoyer (bordereau proposé) et dans le CA.
Le lot est une vente connue PAR E-MAIL seulement (`email_sale_tx…`, titre « 4 Lot 4 articles », aucun article lu).

Sa décision : « si on sait, on enlève du chiffre d'affaires, mais sinon on ne touche pas forcément le chiffre
d'affaires », avec un avertissement « ce chiffre n'est peut-être pas bon… vente annulée ou demande d'annulation en
cours et on ne sait pas laquelle ».

## Ce qui est livré

1. **SON geste, par transaction** (`src/venteAnnuleeLui.js`, pur, sans import) — « ⋯ › Vente annulée sur Vinted ? »
   sur une vente à envoyer (feuille « ⋯ » du téléphone, volet de l'ordinateur). Confirmation courte, puis la
   transaction est rangée dans la clé synchronisée `vrm_ventes_annulees_lui` (`{ tx: { at, uid, titre } }`, SYNC_KEYS,
   écrite seulement par `annulerVenteLui`, App.jsx). La commande prend l'état que Vinted écrit d'une vente annulée
   (« Commande annulée », `transaction_user_status: 'failed'`) là où l'app bâtit les commandes (`payloadStatutFr`,
   à côté de l'annulation par e-mail du 13 déc.) et dans le lecteur des preuves de vente : `aExpedier`, les
   bordereaux, `ventesFaites` / CA, Colis la voient revenue SANS changer. Une vente connue par e-mail seulement
   sort par le filtre de `useVentesEmailFraiches`. Toute la transaction part (un lot = une transaction).
   Réversible : « Elle n'est pas annulée » (ligne « N ventes annulées par toi » en tête d'« À envoyer », sans
   confirmation : tout revient tel que lu, les champs `statut_avant_annulation_toi` / `tus_avant_annulation_toi`).
   L'état le plus frais gagne (§5) : liste relue APRÈS la décision et vente partie / finalisée ⇒ la décision ne
   s'applique plus ; relue « Commande annulée » ⇒ redondante, sans effet. Même transaction lue sur un autre compte ⇒ rien.
2. **L'indice** (`src/annulationNonReliee.js`, `suggestionsAnnulation`) — une rangée à envoyer porte UNE ligne
   discrète « Annulation reçue par e-mail ? Vérifie » quand un e-mail non relié pourrait être le sien. La ressemblance
   ne sert QU'À SUGGÉRER : même compte (quand les deux sont connus ; le compte de l'e-mail vient de l'adresse de
   réception, `vinted_account_emails`, une adresse = un compte), vente AVANT l'e-mail (30 j au plus), marque différente,
   taille différente ou aucun mot de modèle commun ⇒ écartée. Un lot sans articles lus (« Lot 4 articles ») n'a rien à
   comparer : suggéré (rien ne le contredit), marqué `lotNonLu`. Jamais rien n'est retiré par cette règle. La ligne de
   la fiche mène au geste (confirmé).
3. **« Peut-être faux »** (`avertissementAnnulation`) — tant qu'un e-mail d'annulation non relié a une vente plausible
   parmi les ventes comptées, ou qu'une demande d'annulation attend, le vendu de la semaine (Aujourd'hui) et le chiffre
   d'Argent (mois ou année touchés) portent une ligne « Peut-être faux : 1 vente annulée non reliée » / « … annulation
   demandée ». Le chiffre NE CHANGE PAS. « Pourquoi ? » nomme l'article de l'e-mail, les ventes plausibles et le geste.
4. **« Ventes de X pas relues depuis N j »** (`ventesVieilles`) — dans Mes comptes et Argent, pour un compte compté
   (non écarté) dont la liste des ventes a été lue il y a plus de 3 jours. Lecture inconnue ⇒ rien (pas su ≠ vieux).
5. **Fermeture seule** — un e-mail est réglé dès que la liste des ventes de SON compte est relue APRÈS lui (compte
   inconnu : tous les comptes comptés relus après lui), ou qu'une de ses ventes plausibles porte SA décision.

Un propriétaire (`useAnnulationsProprietaire`, AppCoeur) lit les e-mails (deux lectures de scalaires `meta->>`,
45 j, `lireTout`, toutes les 2 min et au retour), calcule et publie (`src/ventes/annulationsPub.js`) ; les écrans
consomment (`src/ventes/AnnulationNotes.jsx`). Lecture ratée ⇒ ni indice ni avertissement (jamais un faux « tout va bien »).

## Serveur

- `api/widget.js` et `api/ship-reminders.js` importent `src/venteAnnuleeLui.js` TEL QUEL (le widget importe déjà des
  modules de `src/`) : une seule règle, aucune copie à refabriquer. La clé est ajoutée aux projections de `main`
  (`MAIN_WIDGET`, `MAIN_BILAN`, `MAIN_COLIS`) ; le widget et les rappels sortent la transaction des colis à envoyer, le
  bilan la lit « Commande annulée ».
- Aucune fonction `api/` ajoutée (12 au plus).

## Ce qui n'est PAS fait (exprès)

- **L'extension n'est pas modifiée** : elle lit les ventes en direct sur Vinted (son « à expédier » voit l'annulation
  de Vinted elle-même dès qu'un onglet relit) ; aucune montée de version ni nouveau zip.
- `api/email-inbound.js` ne range toujours ni l'article ni le compte sur l'e-mail d'une DEMANDE d'annulation : la
  demande compte dans « Peut-être faux » sans article nommé (« article pas nommé »), réglée par la relecture du compte.
- Les fichiers de la PR #2197 (modération) et `api/_lib/annulation-email*.js`, `src/venteLot.js` ne sont pas touchés.

## Geste de Julien

Après la mise en ligne : sur la vente du lot (Ventes › À envoyer), « ⋯ › Vente annulée sur Vinted ? » › « Oui ». Rien
d'autre ; quand la liste des ventes de ce compte sera relue, la ligne « Peut-être faux » partira seule.
