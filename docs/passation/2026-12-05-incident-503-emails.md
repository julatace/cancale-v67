# 5 déc. 2026 — Incident : la réception des e-mails répond 503 en boucle depuis le 4 déc. 18:27 UTC

## Ce qui a été mesuré (lecture seule, par la coordinatrice — agrégats et codes seulement)

- Ligne `alertes_production` du propriétaire : `suites["emails:503"]` n = 2 152, du 4 déc. 18:27:33 Z au 5 déc.
  17:45:35 Z, soit environ 1,5 réponse 503 par minute.
- L'alerte « E-mails refusés en série » a sonné **24 fois** chez Julien (`dites` = 24) : un rappel par heure.
- Des e-mails sont pourtant rangés (`email_reception_*` « integre », 1 à 5 par heure) : ils viennent des autres
  entrées (adresse unique, Worker), pas de la boîte collective.
- Supabase : aucun 5xx côté base. La base n'était pas en cause.

## La cause (lue dans le code)

1. **#1711** (R6, « boîte collective authentifiée », commit `ef586d436`, fusionnée le 4 déc. 17:17 UTC) : pour tout
   e-mail de la boîte collective (`vrm.exemple00@gmail.com`, enveloppe ou source `gmail-shared`/`gmail-v2`), la route
   répond **503 « authentification-absente »** si le corps ne porte pas l'en-tête `Authentication-Results`. C'est
   voulu : sans signature, l'en-tête `To` (écrit par l'expéditeur) ne prouve rien, et un inconnu pourrait fabriquer
   une fausse vente chez un vendeur.
2. Le script Gmail **en service est l'ancien** : la version qui transmet `authentification` est arrivée dans le
   même commit `ef586d436`, et « recoller `scripts/gmail-forwarder.gs` » était déjà un geste attendu de Julien.
   **100 % des e-mails de la boîte collective prenaient donc 503**. Ce n'était pas un e-mail empoisonné.
3. La boucle : le script tourne chaque minute (`everyMinutes(1)`). Tout ce qui n'est pas un 200 avec accusé prend
   le label `vrm-a-reessayer` et repart au passage suivant, d'où ~1,5 réponse 503 par minute.
4. **Rien n'est perdu** : chaque e-mail est toujours dans Gmail sous `vrm-a-reessayer`. Aucune ligne
   `email_reception_*` n'est écrite pour ces 503 (le vendeur n'est pas encore résolu à ce point de la route).
5. Le bruit : `emails:503` comptait ces refus comme une **panne de la base** (« la base n'a pas rangé 3 e-mails en
   une heure »), et la règle des alertes renvoyait un rappel **toutes les heures** tant que ça durait.

## Ce qui est corrigé (décision « A » de la coordinatrice : le refus sans signature est GARDÉ)

| quoi | où | avant | après |
|---|---|---|---|
| l'ancien script n'est plus une « panne » | `api/email-inbound.js` (`repondre`, `noterScriptCollectif`) | chaque 503 « authentification-absente » comptait dans `emails:503` | il ne compte plus ; il pose le signal `scriptCollectif` : « Recolle le script de la boîte collective — des e-mails attendent dans Gmail (rien n'est perdu) » |
| une alerte par INCIDENT | `api/_lib/alertes-production.js` (`direSiDue`, `apresSignal`, `FIN_INCIDENT_MS`) | une même clé re-sonnait chaque heure avec « ×N depuis … » | une clé déjà dite se tait tant que l'incident dure (le panneau garde le compteur) ; après **6 h sans occurrence**, la suivante ouvre un nouvel incident, dit une fois. Exception : les **plantages** (`chaqueFait`), qui ne signalent que des faits nouveaux, gardent une notification par heure au plus (sinon « l'app ne s'ouvre plus » serait tu après « 3 personnes » — `audit-aide-signalement`) |

La réponse à l'ancien script reste un **503 « authentification-absente »** : c'est ce qui garde l'e-mail dans Gmail
pour qu'il soit rejoué, signé, dès que le script est recollé. La mise en quarantaine avec un 200 (option B) a été
écartée : l'ancien script aurait classé ces e-mails « traités », et ils ne seraient plus jamais rejoués signés.

Le geste n'a pas de nombre (« N e-mails attendent ») : la route ne voit que des rejeux, pas des e-mails distincts,
et un nombre faux est pire qu'aucun. Le panneau des alertes (Paramètres) montre le compteur de rejeux.

### Les preuves — `node scripts/audit-alertes-production.cjs [--prouve]`

- **P7** : 503 en continu pendant 23 h (un toutes les 40 s) ⇒ **une** notification. Sur `origin/main` : **23**
  (la prod en a envoyé 24). Après 6 h de silence, la panne qui revient est dite une fois de plus.
- **P1** (changé exprès, décision du 5 déc.) : après l'heure, plus de rappel « ×4 depuis … » ; le panneau compte
  les 4 suivants.
- **E3** (la VRAIE route `api/email-inbound.js`) : 6 rejeux de l'ancien script ⇒ 6 × 503 « authentification-absente »,
  rien rangé, **aucune** série `emails:503`, **un** geste « Recolle le script » dit une fois, rien de l'e-mail dans
  la ligne. Sur `origin/main` : la série `emails:503` comptait les 6 et le geste n'existait pas.
- Mutations (12/12 rouges), dont : rappel à l'heure remis, incident qui ne finit jamais, ancien script recompté
  comme panne, geste jamais dit.
- `scripts/audit-correctifs-emails.cjs` (le refus sans signature de R6) : toujours 42/42.

## Le geste de Julien : recoller le script de la boîte collective (pas à pas)

Durée : 5 minutes. Rien n'est à copier depuis un chat : la clé ne quitte jamais Google ni Vercel.

1. Sur l'ordinateur, ouvrir **https://script.google.com**, connecté avec le compte **vrm.exemple00@gmail.com** (la
   boîte collective). Avec un autre compte, l'étape 6 refuse (« Mauvais compte Google »).
2. Dans « Mes projets », ouvrir le projet **qui tourne déjà** (celui du transfert VRM). Ne pas en créer un nouveau :
   ses « Propriétés du script » contiennent déjà la clé.
3. Sur GitHub, ouvrir `scripts/gmail-forwarder.gs` (branche `main`), cliquer **Raw**, tout sélectionner
   (Ctrl+A / Cmd+A), copier.
4. Dans l'éditeur Apps Script, ouvrir le fichier de code (en général `Code.gs`), tout sélectionner, **supprimer**,
   **coller**, puis enregistrer (icône disquette, ou Ctrl+S / Cmd+S).
   ⚠️ La ligne `const SECRET = '';` reste **vide** : la clé ne va jamais dans le code (le dépôt est public).
5. **La clé** : roue dentée **« Paramètres du projet »** (barre de gauche), section **« Propriétés du script »**.
   - Une ligne **`EMAIL_INBOUND_SECRET`** est déjà là : **ne rien toucher** (c'est elle que la route accepte
     aujourd'hui, puisque ses 503 viennent APRÈS le contrôle de la clé).
   - Seulement si elle manque : « Ajouter une propriété du script », nom `EMAIL_INBOUND_SECRET`, valeur = **la même**
     que la variable `EMAIL_INBOUND_SECRET` de Vercel (Vercel → projet → Settings → Environment Variables → l'œil
     pour l'afficher, copier). Ne la montrer à personne, ne la coller dans aucun message.
6. Retour à l'éditeur (icône `< >`). En haut, dans la liste des fonctions, choisir **`verifierInstallationVRM`**
   puis **Exécuter**. Si Google demande une autorisation : « Examiner les autorisations » → le compte
   vrm.exemple00 → « Autoriser ». Le journal doit dire : *« Compte Gmail et réception VRM v2 vérifiés. »*
7. Choisir **`installerVRM`** puis **Exécuter**. Le journal dit : *« Transfert VRM programmé toutes les minutes. »*
   (l'ancien déclencheur est remplacé, il n'y en a qu'un).
8. Vérifier : icône réveil **« Déclencheurs »** : une seule ligne `forwardVintedEmails`, toutes les minutes.
   Icône **« Exécutions »** : les passages suivants finissent « Terminé ». Dans Gmail, le label
   **`vrm-a-reessayer`** se vide en quelques passages (au plus 100 e-mails par passage) : le retard depuis le
   4 déc. est rejoué, signé, et rangé chez chaque vendeur.

Après ça : plus aucun 503 « authentification-absente ». L'alerte « Recolle le script » se tait d'elle-même
(incident fini après 6 h sans rejeu) et ne revient pas.

## Suite (18:31 UTC) : 3 e-mails du relais iCloud en quarantaine « non authentifié »

- Julien a recollé le script à 18:31 : plus aucun 503. Mais 3 e-mails sont partis en quarantaine NEUTRE
  « expéditeur non authentifié par Gmail (boîte collective) ». Mesuré (forme seulement) : domaine `icloud.com` ×3,
  partie locale de la forme du relais Apple `aa-aaaaa_at_aaaaaa_aa_<jeton>_<jeton>` (45 caractères), pas un
  transfert manuel.
- **La forme n'est pas en cause** : passées telles quelles dans `relaisAppleAutorise`, les deux formes mesurées
  sont acceptées (banc A17, A18). Ce qui a manqué, c'est la **signature d'Apple vue par Gmail** (DKIM/DMARC
  `icloud.com` « pass » dans l'en-tête que le script transmet). La quarantaine ne gardait pas cet en-tête : on ne
  peut pas savoir lequel des cas suivants a joué. Ou bien la signature d'Apple n'a pas survécu au chemin (relais
  Apple, puis la boîte du vendeur, puis le transfert vers la boîte collective). Ou bien l'en-tête transmis n'est
  pas celui de Gmail (`getHeader` peut rendre un autre `Authentication-Results` de la chaîne).
  **La règle n'est pas assouplie à l'aveugle.**
- Corrigé dans #1772 :
  - la quarantaine garde désormais ce que Gmail a dit (`authentification` : le serveur qui a jugé, chaque résultat
    dkim/dmarc/spf/arc avec le domaine seul), plus `domaineExpediteur` : la prochaine quarantaine dira lequel des
    deux cas joue ;
  - un e-mail non signé garde ses **adresses candidates** avec la marque `nonAuthentifie` ; seul le vendeur qui a
    PROUVÉ l'adresse le voit (« Pas signé par l'expéditeur : vérifie avant d'accepter ») et le récupère sur SON
    second toucher (« Vérifié, c'est à moi ») ; `api/email-rattacher.js` répond 409 sans `confirmeNonAuthentifie` ;
    le rattrapage automatique le saute ;
  - les 3 d'avant n'ont aucune adresse : `supabase/essais/2026-12-05-quarantaines-non-signees.sql` (essai annulé ;
    `commit;` pour appliquer, APRÈS le déploiement de #1772) leur rend les adresses de leur `To` (jamais la boîte
    collective) et la marque ; banc `scripts/audit-quarantaines-non-signees.cjs`.

## Ce qui reste

- La sonde « emails » (« silence anormal ») en panne depuis le 5 déc. 17:08 est une conséquence : la boîte
  collective ne rangeait plus rien. Elle doit revenir au vert après le geste de Julien ; sinon, à regarder à part.
- Aucun changement de règle de sécurité : un e-mail de la boîte collective sans signature n'est toujours rangé chez
  aucun vendeur.
