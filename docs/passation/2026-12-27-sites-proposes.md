# 27 déc. 2026 — Seuls les sites ouverts à tous sont PROPOSÉS pour mettre en vente

**Julien**, deux captures de son iPhone (compte propriétaire), « Vendre partout » et « Site par site » : « Ne doit pas avoir
leboncoin et [Vestiaire] collective […] proposer ».

## La règle
`api/_lib/plateformes-ouvertes.js`, hors du bloc recopié dans l'extension : `sitesProposes`, `estPropose`, `parmiProposes`,
`seulAutreSite`, toutes dérivées de `PLATEFORMES_POUR_TOUS`. Vaut pour le propriétaire aussi. **Rouvrir un site = l'ajouter à la
constante**, rien d'autre (joué par `scripts/bancs/_sites-rouverts.cjs`).

Deux notions à ne pas confondre : `plateformesOuvertes` (il voit et gère ; le propriétaire garde les quatre) et `estPropose`
(VRM offre d'y publier).

## Ce qui a changé
Vendre partout (→ « Vendre sur eBay »), Site par site, Publier partout (→ « Publier sur eBay »), la fiche d'un article, « Où vendre »,
l'atelier (« Où publier », « Sur chaque site »), l'article en attente, l'agent « Publier sur… », les articles qui dorment,
Réglages → Mise en ligne, les écrans Leboncoin et Vestiaire (« + », « À publier », « Mettre en vente »), le robot (« Tu vends aussi
sur… ? »), l'aide, la palette, le film « Publier ». Textes : la forme `<clé>@unSite` (`{seul}`) quand un seul autre site est proposé.

## Ce qui reste, exprès
Une annonce déjà sur Leboncoin ou Vestiaire (sa ligne, sans « Publier »), une publication déjà lancée (son suivi), ventes, colis, compta,
retraits, republication d'une annonce Leboncoin existante, l'écart de prix par site déjà réglé, « Arrive bientôt » du Menu. Le code qui
publie vers ces sites n'est pas retiré.

Contrôle : `scripts/audit-sites-proposes.cjs` (et `--prouve`).
