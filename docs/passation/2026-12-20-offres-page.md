# 20 déc. 2026 — La page des offres refaite (direction A « Empilées »)

## Ce que Julien a dit
- Sur la page livrée le 19 déc. (#2314) : « c'est quoi cette merde », « beaucoup trop simple, pas de texture, ça donne pas envie, regarde Revolut ».
- Deux directions montrées (A « Empilées », B « Portefeuille ») ; sa réponse : « c'est pas mal, applique » ⇒ **A**. B et son sélecteur `localStorage` sont retirés.

## Ce qui est livré
- `src/abonnement/PageOffres.jsx` + `page-offres.css` (préfixe `vrm-ofr`, `.vrm-of` était déjà pris) :
  - `PageOffres` : titre fort, bandeau « gratuit » discret quand l'abonnement n'est pas obligatoire, bascule Mensuel / Annuel
    (« 2 mois offerts », seulement si le serveur ouvre l'annuel), deux cartes pleine largeur (côte à côte à l'ordinateur) :
    **Pro = métal** (ardoise → noir, halo, reflet, grain, filigrane), **Solo = mat** ; prix en grand ; 4 points VRAIS
    (`api/_lib/plan-regle.js`) ; Solo ⇒ les 4 tuiles `MarqueSite` ; UN bouton plein collé en bas « Choisir Pro · 25 € / mois ».
  - **Les deux cases (CGV, accès immédiat) sont dans la feuille de paiement**, décochées, « Payer » éteint tant qu'elles ne le sont pas.
  - `OffresAbonne` : l'abonné voit les mêmes cartes, la sienne marquée « Ton offre » ; changer d'offre ouvre la même feuille
    (cases décochées), plus de `askConfirm` ; Solo : changer de plateforme par les tuiles (règle des 30 j inchangée).
  - La porte « abonnement obligatoire » (`AbonnementRequis`, App.jsx) montre la même page (chargée à la demande) quand on peut
    payer ; impayé et paiement fermé gardent l'ancienne carte. Le paiement part avec l'offre, la plateforme et la formule choisies.
- Prix : mois = règles (20 € / 25 €) ; **l'année = le texte du serveur** (`offres.<plan>.annuel.texte`), illisible ⇒ 10 mois.
- Aucune règle de prix, d'accès ou de CGV changée. Textes : `src/i18n/langues/*/offresPage.js` (5 langues).
- Mouvements : montée du prix, curseur de bascule, lueur ; tout coupé sous `prefers-reduced-motion`.

## Preuves
- Banc `scripts/bancs/offres-page.cjs` (390 sombre/clair, 1512 sombre ; sans abonnement, abonné, porte) : 75 verts.
  Rouge sur main (82f9bcc5e6, `git archive`) : 10 rouges ; mutation (« Payer » allumé sans les cases) : 2 rouges.
  Il vérifie aussi que le bouton collé ne recouvre pas la dernière carte au bout du défilement.
- Bancs mis à la feuille de paiement : `abonnement`, `abonnement-propre`, `formule-annuelle`, `parrainage-ecran`,
  `plans-solo-pro`, `paiement-bout-en-bout`. ⚠️ `abonnement`, `abonnement-propre` et `paiement-bout-en-bout` étaient DÉJÀ rouges
  sur main (anciens prix 16,99 €, onglets de Réglages disparus) : rouges d'avant, pas de cette refonte — à remettre à neuf.
- Audits : traduction, quoi-de-neuf, style-vintex, article-pas-paire verts.
