# 7 déc. 2026 — « Réception des e-mails » dégradée les 4 et 5 déc. : la cause réelle

## Ce que disait /statut
Cinq incidents « emails » (`statut_sondes.incidents`) : 4 déc. 19:05 → 22:46 (222 min),
23:09 → 5 déc. 02:03 (174), 02:44 → 06:47 (243), 08:01 → 15:46 (464), 16:08 → 18:37 (149), UTC.
Jours : 4 déc. 27 ok / 8 dégradés, 5 déc. 14 ok / 42 dégradés.

## Ce qui s'est vraiment passé (mesuré en base, lecture seule)
- **Un seul refus, continu, de 24 h** : `alertes_production` (propriétaire) compte **2 287 réponses
  503** de `api/email-inbound`, du **4 déc. 18:27:33 au 5 déc. 18:30:34**. Puis, à 18:31:48-50, trois
  e-mails rangés en quarantaine neutre : deux « Le transfert bancaire est en cours » et un « … a mis en
  ligne un nouvel article », envoyés par Vinted à des adresses iCloud « Masquer mon adresse » et
  relayés vers la boîte collective.
- **La raison du 503** : #1711 (« boîte collective authentifiée », fusionnée le 4 déc. à 17:17) exige
  l'en-tête `Authentication-Results` sur le chemin de la boîte collective ; le script Gmail installé ne
  l'envoyait pas encore ⇒ `authentification-absente` ⇒ 503 ⇒ e-mail gardé dans Gmail, renvoyé à
  CHAQUE passage (chaque minute). Le script a été recollé le 5 déc. vers 18:30 : les 503 s'arrêtent à
  la minute près. (392ec5836, 5 déc. 17:52, avait déjà sorti ce cas de la série « 503 » pour le dire
  comme un geste « recolle le script ».)
- **Rien d'autre n'a pris de retard** : les 151 e-mails rangés du 1er au 7 déc. l'ont été **moins
  d'une minute** après leur date Gmail (`meta.receivedAt − meta.sourceDate`, max 1 min), y compris
  pendant les incidents (ex. 4 déc. 19:18, 5 déc. 10 h–15 h). Aucune vente, aucun bordereau, aucun code
  de retrait n'a été retardé : la phrase de l'incident (« ventes, bordereaux et codes de retrait
  peuvent tarder ») était plus large que le dégât réel (3 notifications Vinted bloquées 24 h).
- Vercel : aucune erreur d'exécution dans la fenêtre (les journaux du plan Hobby ne gardent qu'une
  heure : rien de lisible pour le 4-5 déc.). Cloudflare : le Worker ne sert pas ce flux (tous les
  e-mails de décembre portent `sourceDate`, donc viennent du script Gmail).

## Vrai retard ou fausse alerte ?
**Vrai** : chaque passage du collecteur finissait « erreur » (3 e-mails refusés) et aucun « succes »
n'a été écrit pendant 24 h — la sonde avait raison de dire « dégradé ». Le seuil n'est PAS faux ; il
n'a pas été assoupli.

Deux défauts trouvés en suivant la chaîne :

1. **La sonde fermait l'incident à tort** (cinq incidents au lieu d'un). Chaque passage écrit « debut »
   en partant, puis « succes » ou « erreur ». Une sonde tombée PENDANT un passage lisait « debut » et
   rendait « ok » ⇒ incident fermé, rouvert 20 à 70 min plus tard. Correction
   (`api/_lib/etat-public.js`, `etatEmails`) : passage en cours ET aucun succès depuis plus de 15 min
   (`ERREUR_TOLEREE_MS`) ⇒ « panne », comme pour « erreur ». Plus exigeant, jamais moins : un
   passage en cours avec un succès récent reste « ok » ; sans aucune ligne « succes », inchangé.
2. **Le script Gmail transmettait la mauvaise signature** : depuis le recollage, les e-mails Vinted
   relayés par iCloud partent en quarantaine « expéditeur non authentifié » (5 déc. 18:31 ×3,
   21:50, 6 déc. 18:00). Leur résumé d'authentification dit `authserv = spf.icloud.com` : l'en-tête
   envoyé est celui qu'iCloud a posé, pas celui de Gmail (`mx.google.com`), que la règle exige.
   `msg.getHeader('Authentication-Results')` ne rend pas le premier de plusieurs. Correction
   (`scripts/gmail-forwarder.gs`, `authentificationGmailVRM`) : le PREMIER `Authentication-Results`
   de l'en-tête brut (`getRawContent`, en-têtes seulement, lignes repliées), celui que Gmail ajoute
   au-dessus de tout ; brut illisible ou sans l'en-tête ⇒ la lecture d'avant. Rien ne change côté
   serveur : VRM exige toujours `mx.google.com` et la forme exacte du relais d'Apple.
   ⚠️ Non mesuré sur un vrai message : le contenu exact de l'en-tête de Gmail pour un relais iCloud
   (on attend `dkim=pass header.i=@icloud.com`, `dmarc=pass header.from=icloud.com`). Après le
   recollage, regarder la prochaine quarantaine « non authentifié » : si son `authserv` est
   `mx.google.com`, l'en-tête est le bon et c'est la règle qu'il faut regarder.

## Preuve
`scripts/audit-emails-passage-en-cours.cjs` (17 contrôles) : P1 la règle pure, P2 le rejeu de 24 h
par la VRAIE sonde (`sonder` + `etatApres`) — UN incident, jamais fermé pendant, fermé une fois au
retour —, P3 la fonction du script exécutée sur un en-tête brut à deux signatures + la vraie règle
`verdictExpediteur`. `--prouve` : l'arbre de main (640285fe6) est rouge (12 ❌ ; le rejeu y ouvre et
ferme 35 incidents), et 4 mutations sont rouges. `audit-correctifs-emails` A11 et
`audit-vendeur-neutre` C suivent la nouvelle forme du script.

## Geste de Julien
Recoller `scripts/gmail-forwarder.gs` dans le projet Apps Script de la boîte collective
(connecté à vrm.exemple00@gmail.com : script.google.com → le projet VRM → `Code.gs` : tout
sélectionner, coller le contenu de https://vrm.center/VRM-gmail-forwarder.gs, 💾 Enregistrer). Rien d'autre : la clé reste dans les propriétés du script, le déclencheur ne change pas.
Optionnel : Exécuter `verifierInstallationVRM` (doit dire « vérifiés »). Rien à faire dans Cloudflare.
Les quarantaines « non authentifié » déjà rangées se réclament par le vendeur qui a prouvé l'adresse,
après avertissement (`api/email-rattacher.js`).
