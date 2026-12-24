# Propositions 251 à 271 — ce qui est fait (24 déc. 2026)

Julien : « propose des améliorations, et après tu fais tout ». Liste : propositions 251 à 300 (expérience). Ce lot fait
**251, 252, 255, 259, 264, 268 et 271**. Les autres attendent son choix (269 contredit la connexion Google existante,
270 et 282 sont à décider). Branche `claude/propositions-251-24dec` (partie de `claude/train-app-7-23dec`).
Audit : `node scripts/audit-propositions-251.cjs` (79 vérifications, EXÉCUTE les vraies routes contre une fausse base ;
rouge sur l'arbre d'avant ; 9 mutations, chacune rouge : `sug-devine plafond vidange discret fermer-tout stockage-compte
delai-seuil mails-jour cycle-plafond`).

## 251 — « Tes e-mails » et un e-mail facultatif par jour

- **Écran** : Réglages → Notifications → « Par e-mail » → « Tes e-mails » (`src/emails/ChoixEmails.jsx`, chargé à la
  demande avec les vrais textes `api/_lib/mail-textes.js`). Chaque sorte d'e-mail, son aperçu (le VRAI sujet, dans sa
  langue, valeurs d'exemple : `src/emails/sortesEmails.js`). **Au choix** : résumé du mois, « Ta semaine », conseils —
  avec les interrupteurs de toujours (mêmes composants, mêmes routes `?mode=bilan-mois|bilan-semaine-mail|relances`).
  **Toujours envoyés**, sans interrupteur, la raison dite : abonnement (la loi), paiement à régler, reçus, sécurité,
  adresse de réception, effacement des données.
- **Plafond** (`api/_lib/mails-jour.js`) : UN e-mail facultatif par jour (Paris) et par compte, registre `mails_jour`
  `{ jour, cle, at }` posé par comparer-et-échanger AVANT l'envoi ; même clé le même jour ⇒ permis (un passage rejoué ne
  se bloque pas) ; pas su ⇒ rien ne part. Branché sur : `envoyerCycle` (tout modèle `desinscription: true` sauf la
  bienvenue `bvn-j0`), `passageRelances` (j3, j6 ; j1 = bienvenue, exempt), `semaineVendeur` et `bilanMoisVendeur`
  (`plafondJour`, passé par `api/ship-reminders.js`). Le suivant n'est PAS réservé dans son propre registre : le passage
  du lendemain le reprend (la semaine a son rattrapage du mardi, le mois jusqu'au 7, les conseils leur fenêtre).
- ⚠️ **Ce qui n'est pas fait** : la proposition disait « le reste regroupé dans un récap ». Ici le reste est **reporté
  au lendemain**, pas fusionné dans un e-mail commun (un récap qui mélange des modèles différents demandait un nouveau
  gabarit et un nouveau registre). À décider s'il le veut.

## 252 — Au plus N notifications par jour

`push_prefs.plafondJour` (5 · 8 · 12 · `0` = sans ; défaut **8**), Réglages → Notifications (« Au plus par jour »).
Règle : `api/_lib/notif-groupe.js` (`plafondJour`, `sonsDuJour`, `prochainMatin`) ; décision dans le même
comparer-et-échanger que la fenêtre (`deciderEntree`, `api/_lib/journal-notifs.js`). Une SONNERIE = une notification
`envoyee` ou un résumé (les `groupee` d'un même `dans`). Plafond atteint ⇒ une notification qui peut attendre (ni
échéance < 24 h, ni double vente, ni mise à jour, ni essai) passe `attente` (cloche : « Dans le prochain résumé »),
`attenteJusqua` = lendemain 8 h (Paris) ; la vidange du jour respecte le plafond (`vidangerEntrees`, `plafond`) et reporte ;
pendant les heures calmes, le récapitulatif du réveil les dit. L'urgent passe toujours (et emporte ce qui attendait :
UNE sonnerie).

## 255 — De l'inscription au premier chiffre (admin)

`src/premierResultat/delai.js` (`delaisPremierResultat`), appelé par `api/_lib/parcours-comptes.js`
(`corps.premierResultat`, projection `vrm_parcours` → `f:data->faits`), montré dans Réglages → Nouveaux comptes
(`PremierResultatDelai`). Par étape (extension, premier chiffre = dressing lu, numéros, bénéfice) : combien, médiane en
minutes depuis la création du compte, tranches ; puis où ils s'arrêtent. Rien sous 5 comptes ; propriétaire, NEUTRE et
mesure coupée (`vrm_mesure_demarrage_coupee`) écartés ; comptes créés avant le 23 déc. (registre `faits` inexistant)
non mesurés et comptés à part.

## 259 — Notifications discrètes

`push_prefs.discretes === true` (éteint par défaut), Réglages → Notifications. `api/_lib/notif-discrete.js`
(`discretiser`, 5 langues) appliqué dans `api/_lib/push.js` juste avant `pousserAuxAppareils` (notification, résumé de la
fenêtre, vidange) : titre = la sorte (« Nouvelle vente », « Nouvelle offre »…, « 3 notifications » pour un résumé),
corps « Ouvre VRM pour voir le détail. », aucune photo ; adresse et gestes gardés ; la cloche garde le texte entier.

## 264 — L'écran verrouillé se range

Le serveur ajoute l'échéance (`ech`, ms) à la charge ; `public/sw.js` range `data.seq` (n° de la cloche) et `data.ech` ;
`src/notifsAFermer.js` (`aFermer`, `fermerNotifsReglees`) ferme, sur l'appareil où VRM est ouvert (ouverture, retour,
entrée lue : `CentreNotifsCoque`), une notification LUE dans la cloche ou dont l'échéance est passée. Jamais une
notification sans n° ni échéance ; « lu » pas su ⇒ seules les échéances passées. ⚠️ « Colis posté » / « offre traitée »
ne sont retirés que par leur lecture ou leur échéance : aucun état d'objet n'est relié (pas d'identité commune sûre entre
la notification et l'objet côté app) — à faire si Julien le veut, par la `cle` de l'entrée.

## 268 — Garder la copie de VRM

`src/stockagePersistant.js` : `navigator.storage.persist()` une fois par appareil après la connexion
(`vrm_persist_demande`, jamais une question récurrente), « Redemander » sur SON toucher ; « Tout va bien ? » dit, À SAVOIR
(neutre, jamais compté « à régler »), « Ce navigateur peut effacer la copie de VRM » avec le geste (installer VRM sur
l'écran d'accueil, ou redemander).

## 271 — L'adresse mal tapée

`src/suggestionEmail.js` : sous le champ (inscription, mot de passe oublié), après qu'il l'a quitté, « Tu voulais dire
julie@gmail.com ? » — Oui, corriger / Non. Une faute connue, ou UN seul domaine connu à 1-2 lettres (Damerau) ; deux à
égalité ⇒ rien ; jamais corrigé seul, jamais bloquant.

## Spécification pour l'extension (rien n'est écrit dans `vinted-sync-extension/`)

1. **Notifications discrètes sur l'ordinateur (259)** : `background.js` crée lui-même des notifications de bureau
   (`chrome.notifications.create` : agent `vrm-agent-*`, relance acceptée `vrm-ra-*` avec le résumé du message,
   modération Vestiaire `vrm-vc-mod-*`, garde `vrm-garde-*`…). Quand `push_prefs.discretes === true` (ligne lisible par
   l'extension comme les autres préférences), elles devraient suivre la même règle : titre = la sorte, corps « Ouvre VRM
   pour voir le détail. », ni pseudo, ni texte du message, ni montant. Reprendre les textes de
   `api/_lib/notif-discrete.js` (`TEXTES_DISCRETS`) dans `tFond`.
2. **Plafond du jour (252)** : les notifications de bureau ne comptent pas dans le plafond (elles ne passent pas par
   `push_journal`). Rien à faire, sauf si Julien veut les y soumettre.
3. Aucune nouvelle capacité (`EXT_CAPACITES`) : tout le reste est côté app et serveur.

## Gestes de Julien

Aucun. (Le plafond de 8 et les e-mails facultatifs à un par jour s'appliquent dès la mise en ligne ; « Sans » et les
interrupteurs les rendent.)
