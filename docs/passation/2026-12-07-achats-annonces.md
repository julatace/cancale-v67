# 7 déc. 2026 — lot « achats-annonces » (10 défauts relus, 9 corrigés)

Branche `claude/fix-achats-annonces`. Aucun texte visible ajouté, aucune donnée touchée.
Chaque contrôle a été lancé sur le code d'avant (rouge) puis après (vert).

| # | défaut | cause | correctif | preuve |
|---|---|---|---|---|
| 3 | Import CSV : « Paiement validé » classé « livré », le réimport « À retirer » n'avançait plus (ni code ni date limite) | `rangStatut` : `/valid/` attrapait « paiement valide » (rang 4) | « paiement/payment » ⇒ rang 1 ; seul « à valider / to validate » vaut « livré » | `audit-import-achats-csv` D10 (+ mutation) |
| 29 | Import CSV : un litige après livraison n'était jamais enregistré | « Litige en cours » au rang 0 ⇒ pris pour un recul | litige au rang 4,5 (au-dessus de livré, sous fini) : il avance, un vieux « livré » ne l'efface pas | D11, D12 (+ mutation) |
| 4 | Import CSV sans « Total » : le prix de l'article seul posé comme prix d'achat « du reçu » | `ventilationImport` se rabattait sur « Prix » même quand le fichier dit des frais à part | frais lus à part ⇒ reçu = prix + protection + port, seulement si les DEUX sont lus ; sinon rien de posé. Sans aucun frais dans le fichier, « Prix » reste le reçu (comme avant) | P6, P7 (+ mutation) |
| 11 | « Remis en main propre » d'une vente Leboncoin comptée deux fois (Leboncoin + Ailleurs) : vendu, URSSAF, bénéfice | `ventesMainPropre` gardait la décision `via: 'remise-lbc'` | ces décisions ne comptent pas (la vente `lbc:tx` est déjà là) ; la paire reste sortie du stock. Corrige aussi les décisions déjà écrites | `audit-vente-main-propre` T3b (+ mutation) |
| 12 | « Retirer partout » ne retirait rien pour une paire vendue sur Vestiaire | `listeRetirerPartout` force `active:true` ; l'annonce Vestiaire VENDUE passait pour une remise en vente ⇒ ligne « à confirmer », sautée | `remiseEnVente` (src/bilanSynchronisation.js) lit `enLigne` quand il est posé | `audit-retirer-partout` L7 (+ mutation) |
| 40 | Fiche d'une paire : retraits invisibles pour une vente en LOT (« 12+15 ») | `retraitsDuNumero` comparait le texte entier | comparaison par `cleNum`, lot découpé sur « + » (comme `listeARetirer`). Le cas « 007 » du rapport est réfuté : `p.num` est déjà la clé | L8 (+ mutation) |
| 30 | Annonce Leboncoin EN PAUSE rangée « Retirée » (hors « En ligne », hors contrôle des doublons) | `etatDe` ne rendait jamais `'pause'` | `etatLbcHorsVente` (src/articles/sources.js) : pause posée par VRM (`lbcSortieDe`, exportée d'App.jsx) ou statut « paused » ⇒ `pause` ; vendue / supprimée / expirée / plus vue ⇒ inchangé. ⚠️ Une annonce mise en pause par « Retirer partout » d'une paire vendue ailleurs est donc « En pause » (comme une annonce Vinted masquée après une vente ailleurs, qui est déjà « Masquée ») | `scripts/tests/annonces-lbc-pause.test.mjs` |
| 32 | Téléphone : un article « En ligne » rangé aussi sous le compte où son annonce est vendue | `groupesParCompte` ignorait l'état de l'annonce | paramètre `etats` (`ETATS_FILTRE[segment]`) passé par la liste du téléphone ; le tableau de l'ordinateur ne change pas | `scripts/tests/annonces-comptes-selection.test.mjs` |
| 31 | « Tout cocher » cochait aussi ce qu'une puce ou un compte replié cache | `toutCocher` prenait tout le segment | au téléphone : `articlesAffiches(groupes, replis)` ; à l'ordinateur : la liste (déjà ce qui est affiché) | même test |
| 33 | Stock : une paire sortie ailleurs revenait dans sa case (écran ouvert avant le nuage) | la base de fusion `baseSlotsRef` restait `{}` après l'adoption des cases du nuage | le rattrapage nuage recale la base sur la valeur adoptée | `scripts/tests/stock-slots-rattrapage.test.mjs` (vrai code extrait et exécuté) |

Geste de Julien : aucun.
