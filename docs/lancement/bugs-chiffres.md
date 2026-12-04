1. URSSAF : montant de l'échéance présenté COMPLET alors que Leboncoin, eBay ou Vestiaire n'ont pas pu être lus — src/App.jsx:9695
   Scénario : La lecture de lbc_ventes échoue (Comptabilite.jsx:7040, lbcLu = null), ou eBay n'est pas lu (ebayCmd = null), ou Vestiaire non plus (ventesVc = null). declarables se calcule quand même avec lbc: [] / ebay: []. La publication de vinted_urssaf_mois (Comptabilite.jsx:11266) n'est bloquée que pour un compte VINTED en panne (failedUids) : elle part avec sources = { Leboncoin: 'pasSu' } et des mois sans les ventes de ce site. Or montantPeriodeUrssaf (App.jsx:9685-9704, et son miroir api/_lib/urssaf-regle.js:83) ne regarde que aDater.n, nonComptees.n et la date de publication. Il ne lit jamais ligne.sources. Résultat, avec 0 vente à dater et une ligne publiée après la fin de la période : partiel = false. Ma journée, la notification serveur du 1er (rappelUrssaf), la carte « Déclarer » (Compta.jsx:3494, echeancePartiel) et previsionUrssaf (src/previsionUrssaf.js:52) affichent « 1 000,00 € reçus ·
   Correctif proposé : Correctif minimal : dans src/App.jsx, `montantPeriodeUrssaf` (ligne 9695), ajouter la lecture des sources au calcul de `partiel`.

```js
const partiel = !!(ligne.aDater && Number(ligne.aDater.n) > 0)
  || !!(ligne.nonComptees && Number(ligne.nonComptees.n) > 0)
  || !!(ligne.sources && typeof ligne.sources === 'object' && Object.values(ligne.sources).some((e) => e === 'pasSu'))
  || !(atPub >= finPeriode);
```

Il faut ensuite refabriquer le miroir serveur avec `node scripts/audit-rappel-urssaf.cjs --recopie`. Ne pas toucher `api/_lib/urssaf-regle.js` à la main.

Ce que ça change à l'écran :
- Ma journée, la notification du 1er, `previsionUrssaf` et la carte « Déclarer » disent « au moins ».
- `suiviUrssaf` cesse de calculer un écart sur un total incomplet.
- Une ligne sans aucun mois de la période et avec une source `'pasSu'` n'affiche plus de montant mais « — ». C'est déjà le cas aujou
2. Colonne « Finalisé » (au jour de la vente) : Vestiaire, eBay et ventes importées rangés au jour du VERSEMENT — src/ecrans/Compta.jsx:1705
   Scénario : Dans CaParPeriodeCarte, finalise est construit à partir de decl.lignes et decl.aDater avec t = l.o ? tsCommande(l.o) : l.ts. Seules les lignes Vinted portent l.o. Pour Vestiaire, l.ts = dateVersementVc(v) (ventes-regle.js, boucle Vestiaire). Pour eBay, l.ts = _versementEbay quand eBay l'a donné. Pour une vente importée, l.ts = v.versement. La colonne est pourtant titrée « ventes finalisées, au jour de la vente » (COLS, ligne 1737). Exemple : une vente Vestiaire du 28 novembre versée le 4 décembre. Sous « Ce mois », elle est dans « Vendu » de novembre (ventesFaites utilise dateVenteVc) mais dans « Finalisé » de décembre. Le même mois montre Finalisé > Vendu, ou Finalisé sans la vente, et les deux colonnes ne se répondent plus.
   Correctif proposé : Le correctif est minimal et ne touche ni `ts` ni `ym`, donc ni « Reçu », ni le CA déclaré, ni l'URSSAF.

1. Dans `ventesDeclarables` (src/App.jsx), ajouter un champ `tsVente` aux lignes qui ne portent pas `o`, y compris celles envoyées à `aDaterOuDeclaree` :
   - Vestiaire : `tsVente: dateVenteVc(v) || null` sur `l` (ligne 10061) et sur la ligne « à dater » (ligne 10059).
   - eBay : `tsVente: Date.parse(e.creationDate || '') || null` sur `l` (ligne 10047) et sur la ligne « à dater » (ligne 10043).
   - Ventes importées : la date de vente de la ligne importée. Si le fichier ne la donne pas, `null` (jamais la date de versement).

2. Dans src/ecrans/Compta.jsx, ligne 1705, remplacer :
`const t = l.o ? tsCommande(l.o) : (l.ts || 0);`
par :
`const t = l.o ? tsCommande(l.o) : (l.tsVente !== undefined ? (l.tsVente || 0) : (l.ts || 0));`

Leboncoin et vendu ailleurs, déjà datés à la vente, gard
3. Couverture du bénéfice : les ventes Vestiaire et « vendu ailleurs » comptées comme Vinted — src/App.jsx:9776
   Scénario : ajouterVenteBenefice (Comptabilite.jsx:1796-1808) ne compte à part que 'Leboncoin' (nL) et 'eBay' (nE). Une vente 'Vestiaire' ou 'Ailleurs' (ventesAutresBenefice) n'incrémente que n et nCout. resumeBenefice calcule ensuite par.Vinted = { n: acc.n - nL - nE, nCout: acc.nCout - nCoutL - nCoutE } : ces ventes sont attribuées à Vinted. Exemple : 2 ventes Vinted avec prix d'achat et 1 vente Vestiaire sans prix d'achat. couvertureBenefice affiche « Vinted 2/3 » au lieu de « Vinted 2/2 · Vestiaire 0/1 ». Cette phrase apparaît dans Argent (Compta.jsx:4566, « prix d'achat connus »), dans data-journee-benef-couverture de Ma journée (App.jsx:28240) et dans le bénéfice de l'écran Ventes (Comptabilite.jsx:16429). Elle désigne la mauvaise plateforme comme celle où il manque des prix d'achat : il va chercher sur Vinted une saisie qui manque sur Vestiaire.
   Correctif proposé : Il faut compter Vestiaire et « Ailleurs » à part, avec des champs ajoutés en FIN de BENEF_CHAMPS. Les jours publiés avant n'auront pas ces champs : ils vaudront 0, comme le prévoit déjà le commentaire des lignes 9755-9760.

1) src/App.jsx:9761-9762 : ajouter 'nVc', 'nCoutVc', 'nAi', 'nCoutAi' en fin de BENEF_CHAMPS, et nVc: 0, nCoutVc: 0, nAi: 0, nCoutAi: 0 dans beneficeVide.

2) src/ecrans/Comptabilite.jsx:1808-1809 (ajouterVenteBenefice), ajouter après la branche eBay :
   else if (plateforme === 'Vestiaire') { acc.nVc = (acc.nVc || 0) + 1; if (connu) acc.nCoutVc = (acc.nCoutVc || 0) + 1; }
   else if (plateforme === 'Ailleurs') { acc.nAi = (acc.nAi || 0) + 1; if (connu) acc.nCoutAi = (acc.nCoutAi || 0) + 1; }

3) src/App.jsx:9774-9777 (resumeBenefice) : lire nVc, nCoutVc, nAi, nCoutAi (avec || 0). Puis :
   Vinted: { n: acc.n - nL - nE - nVc - nAi, nCout: acc.nCout - nCoutL - nCoutE -
4. « Vendu ailleurs » compté en double avec sa vente Vinted tant que la table transaction→annonce n'est pas chargée (et le calcul n'est jamais refait) — src/App.jsx:10223
   Scénario : ventesAilleursDe lit la variable de module _txnItemConnu (App.jsx:9283). Elle vaut {} tant que fetchTxnItemIds() n'a pas tourné : seuls CarteStatsApp (App.jsx:28511), Comptabilite.jsx:14751, Stock et AnnoncesEgalite l'appellent. Avec une table vide, ventesAilleursPour (src/venteAilleurs.js:108) ne retire aucune décision « vendu-main ». Une paire notée « vendu ailleurs · 80 € » dont la vente Vinted (non annulée) est aussi lue est alors comptée deux fois : une ligne Vinted et une ligne « Ailleurs ». Cela touche Vendu aujourd'hui / ce mois (coque, App.jsx:34374), le CA « Vendu et reçu » (Compta.jsx:1700-1701), le CA déclaré et l'URSSAF (Comptabilite.jsx:11177). Ces useMemo ne dépendent pas de _txnItemConnu : une fois la table chargée, le double compte reste affiché jusqu'au changement d'une autre dépendance. Reproduction : vrm_cycle_decisions = { '<item>': { choix:'vendu-main', montant:80, 
   Correctif proposé : Le correctif fait deux choses : prévenir les écrans quand la table arrive, et ne pas compter « Ailleurs » tant qu'elle n'est pas lue.

1. Dans `src/App.jsx`, à côté de `_txnItemConnu` :
```js
let _txnItemVer = 0;
const useTxnItemVer = () => { const [v, setV] = useState(_txnItemVer); useEffect(() => { const f = () => setV(_txnItemVer); window.addEventListener('vrm:txn-item', f); f(); return () => window.removeEventListener('vrm:txn-item', f); }, []); return v; };
```
2. Dans `fetchTxnItemIds`, après `_txnItemConnu = map;` :
```js
_txnItemVer++; try { window.dispatchEvent(new Event('vrm:txn-item')); } catch (_) {}
```
3. Exporter `useTxnItemVer`. Dans chaque composant qui appelle `ventesAilleursDe`, lire `const txnVer = useTxnItemVer();` et ajouter `txnVer` aux dépendances du `useMemo` :
   - la coque, `liveStatsVus` (`src/App.jsx:~34379`) ;
   - `src/ecrans/Compta.jsx`, `calc` (~1690) ;
 