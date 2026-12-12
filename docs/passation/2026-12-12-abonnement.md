# 12 déc. 2026 — Abonnement : suppression du compte complète, extension coupée sans abonnement, double toucher (lot `abonnement-12dec`)

Branche `claude/abonnement-12dec`. Extension **5.634.0** (5.628.0 à l’origine, montée à la fusion au-dessus de main et des PR ouvertes).

## 1. « Supprimer mon compte » efface l'agent eBay et le coffre
`api/_lib/effacer-compte.js` appelle `vrm_agent_effacer_vendeur` (migration 014, en place : tâches, commandes, journal,
compteurs, mémos, routes, COFFRE des accès eBay chiffrés, titulaires, index, preuves). Elle existait, personne ne
l'appelait. Fonction absente (404 / PGRST202) ⇒ 0 ; refus, panne ou réponse d'une autre forme ⇒ l'étape n'est pas faite,
nommée dans « pas fait » (« tes accès eBay et le journal de l'agent »), le compte de connexion est GARDÉ, la suppression se
relance au passage suivant ; aucune phrase « supprimé ».
Preuve : `scripts/audit-supprimer-compte.cjs` (faux PostgREST `_faux-compte-rgpd.cjs` : la fonction, clé de service seule,
rend `{ table: n }`) — effacées pour LUI, avant le compte de connexion, l'autre vendeur intact ; agent muet ⇒ incomplète.
`--prouve` : rouge sur origin/main (4), sur « filtre propriétaire retiré » (6), « étape agent retirée » (4), « panne de
l'agent = rien à effacer » (2). Les autres audits de suppression sont verts (tout-supprimer, comptes-supprimés,
suppression-différée, suppression-oauth, agent-sql).

## 2. Extension : abonnement fini ⇒ aucune action
`abonnementCoupeExt()` (background.js) lit `rpc/vrm_acces` (la règle de la base, la même que l'app et RLS) : coupé =
`acces: false` hors propriétaire. Une lecture par compte VRM toutes les 10 min (15 min si coupé), rangée dans
`chrome.storage.local` (`vrmAboCoupe`) ; la réponse d'un autre compte VRM n'est jamais reprise. « Pas su » (pas de session,
base muette, autre forme) NE COUPE PAS, sauf une réponse « fini » de moins d'une heure.
**Décision** (§3 « Sans abonnement » : aucune action, aucune écriture ; l'app arrête déjà chaque clic,
`src/abonnement/apercu.js`) : sont refusés les gestes AUTOMATIQUES **et** ceux de son clic — portes `garde`,
`gardeStricte` (hors `lecture`) et `porteDiscretion` (Vinted, Leboncoin `lbc:`, Vestiaire `vc:`, `manuel` compris).
Les LECTURES passent (ses données ; la base les lui laisse lire, 027). Raison dite : « Ton abonnement VRM a pris fin : VRM
n'agit plus sur tes comptes. Rien n'est parti. Reprends l'abonnement dans VRM (Paramètres → Abonnement)… ».
Reste non couvert : un geste Leboncoin/Vestiaire de son clic qui ne passe par aucune de ces trois portes.
Preuve : `scripts/audit-abonnement-extension.cjs` (vrai background.js par `_fond-vm.cjs`) — 45 verts ; `--prouve` : rouge
sur origin/main (16), « pas su coupe » (4), « clic épargné » (1), « lecture coupée » (1), « sans cache » (3).
Les 265 audits qui exécutent background.js sont verts. `audit-coherence`, `audit-extension-zip` verts.

## 3. Petites corrections
- **Solo ⇄ Pro, double toucher** (`api/compte.js` `changerPlan`) : deux demandes parties ensemble portent la même clé
  d'idempotence mais une autre date ⇒ Stripe refuse la 2e (`idempotency_error`) alors que la 1re a changé l'offre ; la route
  disait « rien n'a changé ». Maintenant elle RELIT l'abonnement : prix visé ⇒ `ok` ; doublon ou relecture impossible ⇒
  409 « peut-être déjà en cours : regarde ton offre » ; sinon l'ancienne réponse. L'écran (Réglages) relit l'abonnement
  après un échec. Preuve : `audit-plans-solo-pro` (faux Stripe avec idempotence, deux lectures tenues ensemble) — rouge sur
  origin/main (2), et sur les mutations « sans relecture » et « pas su = rien n'a changé » (1 chacune).
- `public/legal/cookies.html` : le fond de carte est OpenFreeMap (`src/fondCarte.js`, seul domaine de la CSP), plus CARTO ;
  la recherche de ville : Base Adresse Nationale, sinon OpenStreetMap.

## 4. À faire relire par Julien (engagements juridiques — non réécrits ici)
1. `public/legal/editeur.js` encore vide : le paiement reste fermé (503).
2. Les CGV promettent un avis avant renouvellement : aucun e-mail de ce genre n'est envoyé.
3. Le compte vendeur supplémentaire Solo est vendu mais dit « à confirmer ».
4. Une contradiction sur l'export des données (CGV / confidentialité / ce que l'app permet).
5. Sous-traitants absents de `confidentialite.html` : SuperPDP, Overpass, le webhook Discord, l'expéditeur SMTP.
6. L'e-mail reste dans `essais_gratuits` après la suppression du compte.
7. Le client Stripe n'est jamais supprimé.
8. La suppression côté communauté efface aussi les messages de l'autre personne.

## Geste de Julien
Installer l'extension 5.634.0 ; relire la liste du §4.
