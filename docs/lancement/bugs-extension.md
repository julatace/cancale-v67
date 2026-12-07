1. Favoris 5.521 (page de la demande) : le message qui annonce l'offre part AVANT l'offre, et l'offre peut ne jamais suivre — vinted-sync-extension/background.js:24545
   Scénario : Un favori avec une offre réglée (10 %), le texte par défaut tiré de src/favorisDefauts.js, qui annonce toujours l'offre (« je t'ai fait une offre… ») et dont la règle écrite dit « l'offre part avant le message ». Depuis le 2 déc., ce chemin traite 100 % des favoris. envoiParDemande tape le message puis touche « Envoyer » (l. 24510), et seulement ensuite cherche la conversation et la transaction pour faire l'offre. Dans chacun de ces cas l'acheteur a déjà lu « je t'ai fait une offre à X € » alors qu'aucune offre n'existe : (a) la réponse de création que la page reçoit ne porte pas de transaction_id et la relecture par lireConversationPage ne la donne pas (l. 24545 : 'offre_incertaine') ; (b) la seconde garde du prix refuse (l. 24552) ; (c) Vinted refuse l'offre en 4xx (l. 24557 : 'offre_refusee'). Le chemin normal (l. 25228-25258) interdit exactement ce cas (audit X2 : « jamais un prix an
   Correctif proposé : Correctif minimal dans `vinted-sync-extension/background.js`, `envoiParDemande`, avant de taper le message.

1. **Choisir un texte qui n'annonce rien quand une offre est réglée.** Si `op` existe, filtrer le choix (passer à `choixMessageFavori` une fonction `refusees` qui écarte aussi `annonceOffreFavori(texte)`, ou un `sur` qui la combine). Si aucun texte non annonciateur ne reste, ne rien envoyer : `return repRien(0,'texte_interdit')` ou une nouvelle raison du type `offre_avant_message_impossible`, sans aucun envoi.
2. **Ou bien, si Julien tient au texte qui annonce l'offre**, garder l'ordre mais rendre la vérité quand l'offre rate après un message parti :
   - aux l. 24545, 24550 et 24557, rendre une raison distincte, par exemple `offre_apres_message`, avec le texte « Le message est parti, l'offre n'a pas suivi : fais-la à la main dans la conversation » ;
   - ajouter cette raison à la
2. Favoris 5.521 : un message personnalisé avec {prix_offre} ou {remise} n'est jamais envoyé (le choix du texte est fait sans l'offre) — vinted-sync-extension/background.js:24478
   Scénario : Julien a écrit ses versions dans Favoris → Réglages, par exemple « Je t'ai fait une offre à {prix_offre} ({remise}) », et règle une offre de 10 %. envoiParDemande calcule bien l'offre (op.prix, l. 24470), mais appelle choixMessageFavori avec `offre: null, tx: ''`. Dans choixMessageFavori, op vaut donc null et fpValeurs pose prix_offre = '' et remise = ''. fpManque classe alors ces versions en « manque » ; comme prix_offre et remise ne font pas partie des NEUTRES, choisirMessageFavori rend `{ok:false, raison:'variable'}`. Résultat : rep('refuse') pour chaque favori, rien ne part jamais. Si une seule de ses versions n'utilise pas ces variables, c'est toujours elle qui part, même quand une offre suit. Sur le chemin normal (l. 25211), le choix reçoit l'offre et la transaction, et ces versions partent.
   Correctif proposé : Donner l'offre déjà calculée au choix du texte, sans la recalculer. Dans choixMessageFavori (background.js ~l. 24449), remplacer
  const op = offre && /^[1-9]\d{0,19}$/.test(String(tx || '')) ? await offreAvecPlancher(body.itemId, prixAnnonce, offre) : null;
par
  const op = x.op !== undefined ? x.op : (offre && /^[1-9]\d{0,19}$/.test(String(tx || '')) ? await offreAvecPlancher(body.itemId, prixAnnonce, offre) : null);
Puis, dans envoiParDemande l. 24478, ajouter `op` à l'appel :
  choixMessageFavori({ uid, body, c: c0, prixAnnonce, offre: null, tx: '', op, perso: persoF, ... })
op vaut null quand il n'y a pas d'offre, et { prix, ... } validé (plancher, prix > 0) sinon. choisirMessageFavori reçoit alors `{ prix: Number(op.prix) }`, et fpValeurs pose prix_offre et remise. La garde du prix (gardePrixEcriture) jugée avant le message reste inchangée. Pour le banc : favoris personnalisés dont
3. Favoris 5.521 : un message « à vérifier » parti par la page de la demande n'est jamais relu (faits[nid].envoi jamais écrit) — vinted-sync-extension/background.js:24519
   Scénario : Le message part par le composeur de la demande, mais la page ne le montre pas dans les 20 s (r.vu false, l. 24519), ou la réponse est perdue (r.incertain, ou « sans-reponse » après le clic). Le favori finit alors 'incertain' (« à vérifier »). verifierFavorisAVerifier (l. 28656) ne relit que les favoris qui ont `faits[nid].envoi = {conv, route, t, at, item, qui}`, et seul le chemin normal écrit cet enregistrement avant « Envoyer » (l. 25285). envoiParDemande ne l'écrit jamais. Le favori reste donc « à vérifier » indéfiniment, la relecture automatique promise par la 5.476 ne se fait pas, et Julien doit trancher à la main chaque cas.
   Correctif proposé : Dans vinted-sync-extension/background.js, envoiParDemande, juste après `if (partie(r)) compterEcrit();` (l. ~24512), poser l'enregistrement de relecture dès que la page a rendu la conversation créée. Il faut le poser avant tout `return rep('incertain', ...)`, parce que la conversation n'existe pas avant « Envoyer » :

```js
{
  const cv = /^[1-9]\d{0,19}$/.test(String(r && r.conv || '')) ? String(r.conv) : '';
  const rt = RE_UUID_CONV.test(String(r && r.route || '')) ? String(r.route) : '';
  if (r && !r.rienParti && (cv || rt)) {
    if (cv && rt) await retenirRouteConv(cv, rt);
    if (cv) await noterFaitFavori(uid, body.notificationId, { envoi: { conv: cv, route: rt, t: String(texteFinal || '').slice(0, 160), at: Date.now(), item: String(body.itemId), qui: String(body.recipientId) } });
  }
}
```

Cela couvre le cas `r.vu !== true` (l. 24519), qui rend la conversation. Pour r.incerta