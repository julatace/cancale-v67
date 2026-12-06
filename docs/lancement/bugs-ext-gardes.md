1. La garde anti double-vente d'« Accepter une offre Leboncoin » laisse passer une paire déjà vendue sur eBay ou Vestiaire, une vente Vinted « à confirmer », et toute paire au-delà de la 30e — vinted-sync-extension/background.js:46344
   Scénario : N°45 est vendue sur eBay (SKU VRM-45, commande engagée) et son annonce Leboncoin (liée par lien ou par référence VRM-45) est encore en ligne. Un acheteur Leboncoin fait une offre et Julien touche « Accepter » dans VRM. repondreOffreLbc (l.46413) appelle lbcVendueAilleurs : la liste est fraîche mais ne contient que les ventes Vinted, donc la fonction rend `false`. La garde dit « pas vendue ailleurs » et l'offre est acceptée : la même paire est vendue deux fois. Même issue pour une paire vendue sur Vestiaire, pour une paire vendue sur Vinted dont l'annonce Leboncoin a été relue il y a plus de 24 h (ligne « à confirmer » perdue), et pour la 31e paire à retirer quand il y en a plus de 30. La contre-offre (l.46400) a le même trou.
   Correctif proposé : Dans lbcVendueAilleurs, lire aussi vrm_retirer_partout (ligne main, liste multi-sites publiée par src/retirerPartout.js, items {site, id, num, venduSur}) via lireMain([RP_LISTE_CLE]) et rpListeDit. Rendre true si un item a site==='leboncoin' et String(id)===annonce ; rendre null si lireMain échoue ou si rpListeDit dit 'absente' ou 'perimee'. Ensuite seulement, l'ancienne lecture de lbc_a_retirer. En complément côté app, publierLbcARetirer doit publier aussi les lignes de liste.aConfirmer qui ont un lbcId (au moins pour la garde) et ne plus couper à 30 (ou porter un drapeau « tronquée » qui fait rendre null à la garde).
2. Le plancher (prix mini / achat + 10 %) d'une annonce Vestiaire est ignoré quand son N° vient de la référence « VRM-n° » ou du lien de publication : offres aux j'aime, contre-offres, offres aux personnes qui aiment, « prix partout » partent sous le prix mini sans confirmation — vinted-sync-extension/background.js:17401
   Scénario : `plancherPourGarde('vestiaire', id, num)` appelle `plancherAnnonceVc(sid, {}, m, num ? {[sid]: num} : null, parNum)` : l'article est passé VIDE (`{}`, donc pas de `ref`) et, sans `num`, aucune liste `vc_listings.liens`. `numeroAnnonceVc` ne trouve alors que `vrm_vc_liens` (liaison à la main) et `vrm_vc_numeros` (N° donné par VRM). Or les deux identités PRINCIPALES d'une annonce Vestiaire (api/_lib/vestiaire-regle.js §5) sont le lien de publication `vc_listings.liens[id]` et la référence « VRM-{n°} » ; `numeroterVestiaire` (App.jsx l.12943) ne donne justement PAS de N° auto à ces annonces, donc ces annonces n'ont rien dans `vrm_vc_numeros`. Tous les appels Vestiaire sauf la règle de baisse passent sans `num` : envoyerVcFav l.45830 (`plancherPourGarde('vestiaire', produit)`), offres aux j'aime l.45493 et l.45555, contre-offre / offre par la page l.45059, l.45265, l.45272, baisses `vcPrix` 
   Correctif proposé : Dans `plancherPourGarde` (background.js l.17397), branche Vestiaire, lire `vc_listings` comme le fait la règle de baisse, puis passer l'article et les liens :

```js
if (site === 'vestiaire') {
  const la = await sbGet('app_data?id=eq.vc_listings&select=it:data->items,liens:data->liens').catch(() => null);
  if (!Array.isArray(la)) return undefined;   // lecture ratée ⇒ pas su
  const its = la[0] && la[0].it && typeof la[0].it === 'object' ? la[0].it : {};
  const liens = la[0] && la[0].liens && typeof la[0].liens === 'object' ? { ...la[0].liens } : {};
  if (num) liens[sid] = String(num);
  const p = plancherAnnonceVc(sid, its[sid] || {}, m, liens, parNum);
  return p && p.doublon ? undefined : p;
}
```

Ainsi l'ordre suivi est celui de `numeroAnnonceVc` : `vrm_vc_liens`, puis le lien de publication ou le `num` passé, puis la référence « VRM-n° », puis `vrm_vc_numeros`. Une lecture raté
3. Agent VRM : l'acceptation part sans revérifier « vendue ailleurs » ni l'annonce au moment du geste — vinted-sync-extension/background.js:39043
   Scénario : Agent VRM allumé avec « négocier ». Une offre est au-dessus du prix mini. Au passage N (ligne 38988), agDecisionOffre vérifie enVente et gardeOk et inscrit un geste 'accepter' au journal, état 'prevu', à faire dans du = +3 à 20 min (x2 en prudence). Si garde(), secuGeste ou la porte refuse ensuite (plafond, attente après l'ouverture, autre compte qui a le tour), agentTick rend 0 et l'entrée reste 'prevu' : elle peut partir des heures plus tard. Pendant ce temps, la paire se vend sur eBay ou Leboncoin, ou bien l'annonce est réservée ou masquée. Au geste (39030-39043), seul relireOffre est refait, puis repondreOffre({quoi:'accept', relue:true}). Ce chemin ne passe que par la garde du prix et repondreOffreInterface (avec relue, sans gardeAcceptationMain). Ni offreGardeDit(reg.garde) ni annonceIndisponibleLue ne sont relus. L'offre est donc acceptée sur une paire déjà vendue ailleurs : doubl
   Correctif proposé : Dans agentTick, branche du.sorte === 'offre', juste après le contrôle de vrmOffresFaites et AVANT relireOffre (donc avant que l'offre soit notée « faite »), ajouter pour une acceptation les deux mêmes relectures que le moteur :

if (du.geste === 'accepter') {
  const regG = await offreAutoReglages().catch(() => null);
  const gd = regG ? offreGardeDit(regG.garde, du.item, Date.now()) : 'pas-su';
  const ind = gd ? '' : await annonceIndisponibleLue(uid, du.item).catch(() => 'pas_su');
  if (gd || ind) { await agentNoter(uid, { id: du.id, etat: 'a_toi', fin: gd ? 'garde_' + gd : 'annonce_' + ind }); return 0; }
}

L'offre reste en attente sur Vinted et c'est à lui de décider, comme dans le moteur. Le refus reste permis sans ces gardes.

Pour être complet, faire la même relecture pour du.geste === 'contre', si contreOffreAuto ne la fait pas déjà : une contre-offre acceptée par l'acheteur en
4. Relance automatique : chaque essai prend deux places au plafond, et la première n'est jamais rendue — vinted-sync-extension/background.js:38908
   Scénario : « Relancer seul » allumé. relanceOffresAuto appelle garde(uid, acc, {sorte:'offre', rythme:true}) sans compter:false. Une place est prise sur les 45/h automatiques et noterGesteAuto(uid,'offre') compte une réponse aux offres de l'heure (SORTES_LIMITEES, 15/h). Ensuite envoyerRelance appelle executerPourAppCoeur (38776), dont gardeStricte prend une seconde place. Une relance réussie compte donc pour 2 actions. Pire : si la garde du prix bloque la relance (38772-38773 : relance sous achat + 10 %, chute au-delà de SON seuil, prix d'annonce pas lu) ou si rien ne part, la place de 38908 n'est jamais rendue. Comme pv[due.k] est effacé avant l'envoi (38911), la même relance est replanifiée 3 à 20 min plus tard et reprend une place à chaque passage. Une seule relance bloquée consomme ainsi plusieurs places par heure et la limite 'offre' de 15/h. Le moteur d'offres (acceptations et refus réels) s
   Correctif proposé : Correctif minimal dans /home/user/wt-chasse/vinted-sync-extension/background.js. Le principe : la porte ne prend aucune place, c'est le geste qui compte la sienne, comme le moteur d'offres et l'agent.

1. Ligne 38908, dans relanceOffresAuto :
   `const stop = await garde(uid, acc, { compter: false, sorte: 'offre', rythme: true });`

2. Dans envoyerRelanceUne, juste après `const etat = etatGesteVinted(r);`, ajouter :
   `if (etat !== 'refuse' && etat !== 'pas-parti' && source === 'auto') { try { await noterGesteAuto(uid, 'offre'); } catch (_) {} }`
   Pour rester sûr, on peut se limiter à `etat === 'confirme' || etat === 'incertain'`, en reprenant les valeurs exactes que rend etatGesteVinted. Ainsi la limite « offre » de 15/h ne compte que les relances réellement envoyées.

3. Même correction pour le clic, ligne 38866 dans relancesCarte :
   `garde(o.uid, acc, { compter: false, sorte: 'of
5. Moteur d'offres : la place prise n'est pas rendue quand rien ne part (pas d'onglet ou bouton absent) — vinted-sync-extension/background.js:15353
   Scénario : Acceptation automatique ou paliers allumés. repondreOffre (15588) et contreOffreAuto (15353) appellent garde() avec comptage : une place est prise sur les 45/h et une 'offre' est notée. Ensuite, si repondreOffreInterface ou interfaceVinted rend sansPage (onglet vinted.fr déchargé, élément introuvable), rien ne part et le moteur s'arrête (break, l'offre reste prévue). La place n'est pas rendue, alors qu'executerPourAppCoeur (rendreSaPlace) et masquerAilleursTick (rendre) la rendent dans ce cas. À chaque visite où la page ne donne pas le bouton, une offre en attente brûle une place et une unité de la limite 15/h des offres : les vraies réponses du moteur sont retardées par des gestes jamais partis.
   Correctif proposé : Correctif minimal, dans vinted-sync-extension/background.js. Ensuite, monter la version de l'extension et régénérer le zip (§6).

1) `garde()` (vers 34800) : exposer l'horodatage de la place prise, comme `gardeStricte` le fait déjà (23687).
   Après `const c = await compterAction(String(uid), ACTIONS_MAX_HEURE - RESERVE_GESTES);`, ajouter :
   `if (c.ok && opts && opts.recu && typeof opts.recu === 'object') opts.recu.at = c.at || null;`

2) `repondreOffre` (15588) :
   - remplacer la garde par :
     `const recu = {}; const stop = await garde(uid, acc, { sorte: 'offre', rythme: true, recu }); if (stop) return stop;`
   - dans les retours anticipés où rien n'est parti (`quoi` inconnu, `gpA` refusé, `r.sansPage`), rendre la place avant le `return` :
     `if (recu.at) await rendreActions(String(uid), recu.at, 1);`
     Exemple : `if (r.sansPage) { noterDiag(…); if (recu.at) await rendreAct