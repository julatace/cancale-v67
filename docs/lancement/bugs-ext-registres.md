1. Retrait partout : une réactivation Leboncoin refusée ou incertaine efface la ligne du registre, et l'annonce reste en pause pour toujours sans rien dire — vinted-sync-extension/background.js:34654
   Scénario : Une paire vendue sur Vinted : VRM met en pause son annonce Leboncoin (registre `retiree`). La vente Vinted est annulée et la liste complète ne contient plus l'annonce, donc VRM tente la réactivation. Leboncoin répond 429, ou le bouton appris n'est plus sur la page (`bouton-absent`) : le registre passe en `refuse`. Au passage suivant (1 à 3 min), la ligne est supprimée parce qu'elle n'est ni dans la liste ni `retiree`. L'annonce reste en pause sur Leboncoin, aucun nouvel essai ne part, et le panneau « Vendue → retirée sur » n'en dit plus rien. La paire n'est plus en vente sur Leboncoin alors que Julien la croit remise.
   Correctif proposé : Correctif minimal : quand une reprise échoue, l'entrée garde `etat:'retiree'` avec la raison de l'échec. Le prochain essai attend `RP_REFUS_ATTENTE_MS`, comme déjà pour une pause refusée.

l.34693, remplacer :
  if (quoi === 'reprise' && maj && maj.etat !== 'incertain' && maj.etat !== 'refuse') maj = maj.etat ? Object.assign({}, maj, { etat: 'retiree' }) : maj;
par :
  if (quoi === 'reprise' && maj && maj.etat) maj = Object.assign({}, maj, { etat: 'retiree', raison: maj.etat === 'refuse' || maj.etat === 'incertain' ? ('reprise-' + maj.etat + (maj.raison ? ':' + maj.raison : '')).slice(0, 40) : maj.raison, repriseRateeAt: (maj.etat === 'refuse' || maj.etat === 'incertain') ? Date.now() : undefined });

Dans `rpPlan`, boucle `remettre` (l.34532), ajouter après le test `r.voulu === false` :
  if (r.repriseRateeAt && t - Number(r.repriseRateeAt) < RP_REFUS_ATTENTE_MS) continue;

Effets :
- L
2. Baisse par règle Leboncoin (et Vinted/Vestiaire) : la dernière baisse est oubliée dès qu'elle sort des 400 dernières commandes, et le prix rebaisse avant le délai qu'il a choisi — vinted-sync-extension/background.js:34227
   Scénario : Règle Leboncoin : −10 % après 30 j. L'annonce, en ligne depuis 60 jours, est baissée le 1er du mois (commande A). Avec plusieurs comptes Vinted et Vestiaire en règle et quelques baisses à la main, plus de 400 commandes `cmd_prix_*` se créent après A en une à deux semaines. A sort alors de la fenêtre, `derniere` vaut 0 et `depuis` revient à la date de première publication (60 j). baisseDue rend la baisse due et une nouvelle baisse de 10 % part environ 10 jours après la précédente au lieu de 30. Le cycle recommence jusqu'au plancher : le prix descend bien plus vite que son réglage.
   Correctif proposé : Correctif minimal : ne plus déduire la date de la dernière baisse de la fenêtre de 400. Deux façons de faire, au choix.

(a) Garder la requête actuelle pour le compteur `jour` et l'état `attente`/`pris`. Puis, avant de déposer, relire la dernière commande de l'annonce choisie par sa clé. Exemple pour Leboncoin :

```js
const d = await sbGet(`app_data?id=like.cmd_prix_*&meta->>cle=eq.${encodeURIComponent(x.cle)}&select=demandeLe:meta->>demandeLe,etat:meta->>etat&order=id.desc&limit=1`);
if (!Array.isArray(d)) return { lu: false };
if (d[0] && (d[0].etat === 'attente' || d[0].etat === 'pris' || t - Number(d[0].demandeLe || 0) < regle.jours * 864e5)) {
  /* passer à une autre annonce de `dues`, ou ne rien déposer ce tour */
}
```

Les annonces de `dues` sont tirées au hasard : on essaie chacune ainsi jusqu'à en trouver une vraiment due.

(b) Plus simple : ajouter à la requête `cmds` le filt
3. Règle de baisse Vestiaire : la dernière baisse n'est cherchée que dans les 400 commandes `cmd_prix_*` les plus récentes (tous sites, tous comptes, jamais purgées). Une annonce est rebaissée avant le délai réglé — vinted-sync-extension/background.js:34313
   Scénario : `regleBaisseVcTickUn` lit `app_data?id=like.cmd_prix_*&...&order=id.desc&limit=400` puis calcule `derniere` (date de la dernière baisse de CETTE annonce) et `depuis = Math.max(dep.t, derniere)`. Les lignes `cmd_prix_*` ne sont jamais supprimées, et la règle Vinted (chaque compte), la règle Leboncoin, la règle Vestiaire, « prix partout » et « À distance » y écrivent toutes (jusqu'à 12 par compte et par jour pour chaque règle). Dès qu'il y a plus de 400 lignes plus récentes que la dernière baisse d'une annonce, cette baisse disparaît de la fenêtre : `derniere = 0`, et `depuis` retombe sur la date de mise en ligne (`misEnLigne`, ancienne). `baisseDue` juge alors la baisse due tout de suite. Le compte « 12 par jour » (`REGLE_PAR_JOUR`) et le garde « une commande en attente / prise » se calculent aussi sur cette fenêtre tronquée. Reproduire : règle Vestiaire −10 % après 30 j, plus deux ou tro
   Correctif proposé : Correctif minimal (même chose aux l.34135 Vinted, 34208 Leboncoin et 34308 Vestiaire) : ne plus lire une fenêtre globale de 400 lignes, mais toutes les commandes du site sur la durée utile. Par exemple pour Vestiaire :

const depuisMs = t - Math.max(...Object.values(regles).map(r => r.jours)) * 864e5 - 864e5;
const cmds = await lireTout(`app_data?id=like.cmd_prix_*&meta->>cle=like.vestiaire:*&meta->>demandeLe=gte.${depuisMs}&select=id,cle:meta->>cle,etat:meta->>etat,demandeLe:meta->>demandeLe,source:meta->>source,uidRegle:meta->>uidRegle&order=id.desc`);

`lireTout` existe déjà, ou à défaut une pagination `Range` sbGet. Pour Leboncoin : `like.leboncoin:*` avec `regle.jours`. Le filtre `gte` sur un demandeLe de 13 chiffres en texte est correct en ordre lexical.

Les commandes `attente`/`pris` plus anciennes que `depuisMs` sont à couvrir par une seconde lecture bornée : `&meta->>etat=in.(a
4. REPUB_PAR_JOUR divisé par deux : une republication par le formulaire compte 2 fois dans le compteur local, le quota du jour bloque après 25 paires au lieu de 50 — vinted-sync-extension/background.js:20387
   Scénario : Une republication complète par le formulaire (coffre → brouillon → suppression → mise en ligne) appelle noterRepubJour(uid) deux fois : une fois dans supprimerParFormulaire après la suppression acceptée (l. 20354), une seconde fois dans publierParFormulaire après la mise en ligne acceptée (l. 20387). L'ancienne méthode directe ne comptait qu'au moment de la suppression. Ensuite, gardeJourRepub (l. 18380-18388) garde la plus longue des deux listes, la locale (`vrmRepubJour`, 2 entrées par paire) ou celle de la base (`supprimeLe`, 1 entrée par paire). Le compteur local atteint donc 50 après 25 paires, et gardeJourRepub refuse alors toute republication (atelier, Reprendre, Brouillons → en ligne) avec le message « 50 paires republiées sur ce compte ces dernières 24 h ». C'est faux, et le plafond de 50 par jour décidé par Julien devient 25 en pratique. Pour reproduire : lancer un atelier de 3
   Correctif proposé : Supprimer l'appel `await noterRepubJour(uid);` à la l. 20387 de vinted-sync-extension/background.js (dans publierParFormulaire, juste après `if (!rc.ok) {...}`). Il ne reste alors que l'appel de supprimerParFormulaire (l. 20354). Le compteur local compte ainsi au même moment que la base (supprimeLe) et que l'ancien chemin direct (l. 19202) : une entrée par paire republiée, y compris pour le chemin « vers brouillon », qui supprime sans mettre en ligne.

Ensuite, monter la version de l'extension (CODE_VERSION, manifeste, EXT_ATTENDUE) et régénérer le zip, comme le demande le §6. Ajouter aussi au harnais de scripts/audit-republication-parfaite.cjs une vérification « une republication complète = exactement 1 horodatage dans vrmRepubJour[uid] », qui doit échouer sur le code actuel.
5. Réponse Vinted périmée relue dans sessionStorage : un brouillon, une suppression ou une mise en ligne réussis peuvent être dits « refusés », ou l'inverse — vinted-sync-extension/vrm-formulaire.js:1433
   Scénario : reponseDe (vrm-formulaire.js l. 190-196) range la réponse de la page dans sessionStorage sous `vrm_form_` + cle. Les clés sont fixes par annonce ('b'+ancienId pour le brouillon, 's'+ancienId pour la suppression, 'p'+draftId pour la mise en ligne). Elles ne sont jamais effacées et ne portent ni date ni identifiant de passage. L'onglet de travail est réutilisé (ongletTravailVinted, l. 19842), donc sessionStorage survit d'une tentative à l'autre. Quand la réponse du geste en cours n'est pas lue (délai de 60 s dépassé, ou page qui navigue avant la réponse), etapeFormulaireBrute (background.js l. 19894) relit `reponse` avec la même clé. « Reprendre » fait de même (l. 20449). Les deux prennent alors la réponse d'une tentative PRÉCÉDENTE pour celle du clic en cours. Exemple concret : 1) tentative 1 sur l'annonce X, Vinted refuse le brouillon (400), `vrm_form_bX` = 400 est rangé et le frein est 
   Correctif proposé : Effacer la réponse rangée au début de chaque geste, avant le clic, pour que la relecture ne puisse rendre que celle de CE passage. Dans vinted-sync-extension/vrm-formulaire.js, reponseDe, première ligne du corps (avant `return new Promise`) :
  try { if (cle) sessionStorage.removeItem('vrm_form_' + cle); } catch (_) {}
Faire de même au point d'attente du favori (l. ~1318, avant d'enregistrer l'attente) :
  try { if (d && d.cle) sessionStorage.removeItem('vrm_form_' + d.cle); } catch (_) {}
Avec ce correctif, un passage sans réponse relit null : on retombe sur le cas 'perdu' ou 'incertain', avec le verrou, et jamais sur un refus ou un succès d'une autre tentative. « Reprendre » (étape 'reponse' seule) n'est pas touché : il lit la réponse du dernier geste parti, ou rien. Cela modifie l'extension : il faut monter la version (CODE_VERSION, manifeste, EXT_ATTENDUE) et régénérer le zip.
6. Baisse par règle : une commande déjà déposée baisse le prix même après qu'il a éteint la règle — vinted-sync-extension/background.js:32724
   Scénario : Règle de baisse allumée sur un compte. regleBaisseTickUn (34104) dépose une commande cmd_prix_* avec source 'regle', pasAvant de +2 à 40 min et expiration à 24 h (PRIX_ATT_MS). Julien éteint ensuite la règle dans l'app, par exemple dans les 40 min, ou pendant que la commande attend un onglet vinted.fr ouvert (prixAttPeutPartir rend false). Au passage suivant, prixAttenteTickUn exécute quand même la commande : prixAttExecuter(x.c, num, x.d.source === 'regle') puis baisserPrixVinted, baisserPrixLbc ou baisserPrixVestiaire. Rien ne relit vinted_baisse_regle ni regleBaisseDe avant le geste, et l'app n'annule pas les cmd_prix_* de la règle quand elle l'éteint. Le prix baisse sur Vinted, Leboncoin ou Vestiaire alors que l'automatisme est éteint. Même chose si la règle de CE compte est retirée ou si son pourcentage change : la baisse calculée à l'ancien réglage part.
   Correctif proposé : Dans prixAttenteTickUn (background.js, boucle `for (const x of file)`), après le contrôle prixAttPeutPartir et AVANT la prise conditionnelle (relaisEcrire attente→pris), relire la règle pour les commandes de la règle de baisse.

```js
if (x.d.source === 'regle' && x.d.regle && Number(x.d.regle.pct) > 0) {
  const m = await lireMain([REGLE_BAISSE_CLE]);
  if (m === null) { issues.push('regle-pas-su'); continue; }          // pas su ⇒ la commande attend
  const r = regleBaisseDe(m[REGLE_BAISSE_CLE], String(x.d.uidRegle || ''));
  if (!r || r.pct !== Number(x.d.regle.pct) || r.jours !== Number(x.d.regle.jours)) {
    await finirPrixAtt(x.id, moi, x.d, 'annulee', { code: 'regle-changee', raison: 'règle éteinte ou modifiée depuis' }, 'attente');
    issues.push('regle-changee'); continue;
  }
}
```

À vérifier en écrivant le correctif :
- La comparaison r.pct et r.jours suppose que regleBaiss