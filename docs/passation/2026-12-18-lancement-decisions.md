# 18 déc. 2026 — Décisions de lancement (revue des 8 experts)

Branche `claude/lancement-decisions-18dec`. Julien : « Applique tout et fais tout parfaitement, s'il te plaît. »
Source : la synthèse de la revue des experts (B1, B2, B3, B6 ; Chrome Web Store).

## B1 — CA déclaré au prix de vente (eBay, Vestiaire)

- **Avant** (décision du 3 oct.) : le CA déclaré d'une vente eBay était `totalDueSeller − totalMarketplaceFee`
  (l'argent reçu) ; celui d'une vente Vestiaire, le montant versé. Une micro-entreprise déclare le prix de vente
  brut ; les commissions sont des charges : l'outil faisait sous-déclarer.
- **Maintenant** : chaque ligne de `ventesDeclarables` porte `eur` (l'argent reçu, inchangé pour l'argent et la
  marge) ET `ca` (le prix de vente) ET `frais`. Une seule règle lit le CA d'une ligne : `caLigne(l)` (App.jsx,
  exportée) — `ca` s'il est connu, sinon `eur` (Vinted, Leboncoin : prix de vente = reçu, rien ne change).
  - eBay : `ca = eur + frais` (= `totalDueSeller`, frais eBay lus) ; frais inconnus ⇒ écartée et dite (comme avant).
  - Vestiaire : `caBrutVc(v)` (`api/_lib/vestiaire-regle.js`, propriétaire unique) — le « prix de vente » lu
    (`sellerPrice`, ou « Votre prix de vente » de l'e-mail), en euros, jamais sous le versé ; pas lu, pas sûr,
    autre devise ⇒ la vente VERSÉE est mise à part et nommée (« prix de vente pas lu »), jamais comptée au versé.
- Consommateurs : `caDeclarableParMois` (publie `vinted_urssaf_mois`), rapports mensuel et annuel (les frais du
  site s'ajoutent aux frais, la marge ne bouge pas), livre des recettes (`src/registres.js`), relevé eBay
  (`releveMoisEbay` : `cCa`), « à dater ». Copie serveur `api/_lib/ventes-regle.js` refabriquée par
  `node scripts/audit-bilan-semaine.cjs --recopie` (seule la ligne d'import de l'en-tête a été ajustée).
- Phrases : `ebc.releve.pourquoi`, `rt.reg.micro.d` (5 langues) disent « prix de vente ».
- Garde : `scripts/audit-ca-brut.cjs` (10 contrôles, `--mutation` rouge, rouge sur origin/main).
- Limites connues : la page publique « Combien je déclare » (`cd.micro.recu`) parle encore d'argent reçu ; DAC7
  reste au net (la plateforme déclare elle-même son chiffre).

## B6 — Langue figée en français au lancement

- `src/i18n/index.js` : `CHOIX_LANGUE_OUVERT = false` ; `choixLangueOuvert()` ; une langue rangée
  (`vrm_langue`) est ignorée ⇒ français ; `choisirLangue` ne range rien ; Paramètres → Langue et la carte
  « VRM est en … » (`ChoixLangue.jsx`) ne se montrent plus. `src/i18n/` et `tr()` restent intacts : rouvrir =
  passer la constante à `true`.
- Les audits et bancs de traduction rouvrent le choix par `globalThis.__vrmBancLangues` (posé par
  `_porte-banc.cjs` sauf `BANC_LANGUE_LANCEMENT=1`), comme `__vrmBancSansConseils`.
- Fuite anglaise « to date » (à dater) corrigée (6 clés) ; règle D14 d'`audit-traduction` la refuse.
- Garde : `scripts/audit-langue-lancement.cjs` (`--mutation` rouge).

## B2 — « Vendu ailleurs » jamais compté deux fois

- Une vente « vendue ailleurs » posée à la main ET la même vente lue sur Leboncoin, eBay ou Vestiaire comptait
  deux fois. `numerosVendusSites({ lbc, ebay, vestiaire })` (App.jsx) rend les N° (par identité : SKU eBay,
  `v.num` Vestiaire, référence/lien Leboncoin) d'une vente PROUVÉE sur un site ; `ventesMainPropre` saute la
  décision dont le N° y est. Les 9 appels de `ventesAilleursDe` passent les ventes des sites.
- Garde : `scripts/audit-vendu-ailleurs.cjs` (`--mutation` rouge ; vérifie aussi chaque appel).
- Limite : `api/_lib/bilan-semaine.js` (serveur) ne passe pas encore les ventes des sites.

## B3 — Un compte neuf : UNE carte d'accueil

- Mesuré (banc `nouveau-vendeur` avec une date d'inscription) : « Configure VRM » + « Démarrer avec VRM 1 sur 3 »
  sur l'étape 2 + « Importer » + « Exemples », deux pleins, et la visite en bulles par-dessus.
- `CarteParcoursApp` ne pose plus `ReprendreConfiguration` à côté de la carte du parcours (seulement quand elle se
  tait) ; la carte dit « Étape 2 sur 3 » (`dm.rang`) ; « Configure VRM » devient un lien « Ma configuration » DANS la carte (un seul plein).
- Fin de Bienvenue d'un compte neuf (`finBienvenue`) : la visite est notée vue (comme à la fin du parcours d'un
  nouveau) ; elle se rejoue par le « ? ».
- « Voir » du conseil du jour : 44 px de large.
- Gardes : `scripts/audit-accueil-unique.cjs` (U1–U5, `--mutation` rouge, rouge sur origin/main) ; banc
  `nouveau-vendeur` : session AVEC `created_at`, « une seule carte, un seul plein, le rang juste, aucune visite ».

## Chrome Web Store — accord avant l'envoi des jetons Vinted

Branche séparée `claude/consentement-jetons-18dec` (PR ouverte, NON mergée : version d'extension non montée, le
train du 18 déc. s'en charge).
- Mesuré : `captureDomain` envoie `access_token_web`, `refresh_token_web`, `anon_id` (cookies de l'onglet) et le
  csrf de la page dans `vinted_accounts` ; compte neuf ⇒ POST `vrm.center/api/vinted-connect` ;
  `refreshIfActive` réécrit les jetons renouvelés. Le serveur : `vinted-connect` (preuve du compte),
  `vinted-proxy` (lire Vinted depuis l'app), `vinted-refresh` (session vivante).
- Porte unique `vrmAccordJetons` : pas répondu ⇒ aucun champ de jeton ne part ; « Refuser » ⇒ jetons à null ;
  « Autoriser » ⇒ comme avant. Question une fois sur la carte du logo (vinted.fr) et dans la fenêtre.
- Garde : `scripts/audit-accord-jetons.cjs` (rouge sur origin/main et par mutation).
