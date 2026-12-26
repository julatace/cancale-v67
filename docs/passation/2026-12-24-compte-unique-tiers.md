# 24 déc. 2026 — Un compte Vinted = un compte VRM, aussi pour Kops / V-Tools / Souk

Branche `claude/compte-unique-tiers-24dec` (partie de `claude/train-app-7-23dec`). Pas de PR (demandé par le coordinateur).

## La demande
Julien, 23 déc. à 17 h 00 : « un compte Vinted par compte VRM : si ce compte Vinted est connecté sur VRM, il ne peut pas être
utilisé par un autre compte VRM ». La porte des gestes le tenait (`decisionServeur`, 403 `compte-autre`,
`2026-12-23-accueil-parcours.md` §2). Le trou : ce que l'extension LIT chez un outil tiers (Kops, V-Tools, Souk — des comptes
d'achat qu'aucun onglet vinted.fr ne prouve) était rangé tel quel, sous RLS, dans les lignes du vendeur
(`harvest_{compte VRM}_achats_tiers_*`, `_messages_tiers_*`, `_retours_tiers_*`, `_convtiers_*`, `_bordretour_tiers_*`).

## Ce qui est fait (serveur et app)
- **`api/_lib/offres-serveur.js`** : `verdictCompteVinted(owner, chez)` = LA règle (`'autre'` · `'libre'` · `undefined` pas su),
  utilisée par `decisionServeur` ; `idsVintedDeLogin(login)` (registre, `login=eq.` exact : un « _ » de `ilike` serait un joker).
- **`api/_lib/tiers-comptes.js`** + `api/compte.js` : `POST /api/compte?mode=lignes-tiers { lignes: [{ id, data }] }`.
  - n'accepte que les lignes tiers de CE compte VRM (id `harvest_{son uuid}_…`), 40 lignes, 4 Mo ;
  - l'offre : `decisionServeur(u, acc, 'kops', 'vinted', { verifier: true })` (Kops dans Tout VRM) ;
  - chaque compte Vinted nommé (identifiant ; sinon pseudo → carte `comptes` de l'outil ; sinon login EXACT du registre) passe
    par `decisionServeur(..., { compte, verifier: true })` — aucune règle recopiée ;
  - `compte-autre` ⇒ ce compte et ses enregistrements RETIRÉS avant l'écriture ; une ligne qui n'est que lui (conversation,
    bordereau de retour) n'est pas écrite ; le reste s'écrit (clé de service, taille et écritures/heure du plan, migration 068) ;
  - DIT : réponse `comptesRefuses: [{ id, pseudo, raison: 'compte-autre', message }]` (la phrase de la porte, avec le geste
    « écris au support ») ; NOTÉ dans `vrm_vinted_litige_{id}` (`source`: kops/vtools/souk, `pseudo`), sans écraser un litige
    déjà là (une capture toutes les 20 min ne ferait pas revenir une carte masquée) ; jamais l'autre propriétaire ;
  - registre ou login muet + abonnement obligatoire ⇒ 503, RIEN d'écrit ; avant l'ouverture des paiements, rien ne change.
- **App** : la carte « déjà relié à un autre compte VRM » (`src/AlerteDejaRelie.jsx` : Aujourd'hui, Comptes liés, Premiers pas)
  montre ces litiges sans rien de neuf ; elle nomme le compte par le pseudo du litige quand aucun profil n'est lu
  (`REQUETE_LITIGES` projette `ps:data->>pseudo`). Ligne « Quoi de neuf » `kops-compte-unique`.
- **Preuves** : `scripts/audit-compte-unique-tiers.cjs` EXÉCUTE `api/compte.js` (session, accès, offre, registre, écriture) sur
  une fausse base : 30 verts ; 23 rouges sur l'arbre d'avant ; `--prouve` 8/8 (dont `verdictCompteVinted` réaffaibli ⇒ cet audit
  ET `audit-compte-vinted-unique` rougissent : la règle est une). `audit-compte-vinted-unique` (mutation à jour + la règle),
  `audit-deja-relie`, `audit-acces-payeur` (mode rangé « porte »), `audit-fonctions-api`, `audit-lignes-geste` verts.
  Banc `comptes-lies` : scénario E (litige Kops ⇒ la carte nomme `kops_banc`).

## Ce qui reste — l'EXTENSION (pas touchée ici, consigne)
Tant que l'extension écrit ces lignes elle-même (`supabaseUpsert('app_data', …)` sous RLS), la route ne voit rien. À changer
dans `vinted-sync-extension/background.js` (nouvelle version, zip, `EXT_ATTENDUE`, capacité `EXT_CAPACITES` p. ex.
`tierscompteunique`) :
1. Dans les cinq écritures tiers — `tiersRangerAchats` (≈ l. 76488 `harvest_${owner}_achats_tiers_${code}`), `tiersRangerDiscussions`
   (≈ 76186 `_messages_tiers_`), `tiersRangerDetails` (≈ 76295 `_convtiers_`, ≈ 76305 `_retours_tiers_`), `tiersRecevoirRetourPdf`
   (≈ 76354 `_bordretour_tiers_`) — remplacer `supabaseUpsert('app_data', [ligne], 'id')` par
   `POST https://vrm.center/api/compte?mode=lignes-tiers` (`Authorization: Bearer <jeton>`, corps `{ lignes: [{ id, data }] }`,
   la ligne fusionnée telle qu'aujourd'hui). La forme ne change pas ; `forme_tiers` peut rester en écriture directe.
2. Lire la réponse : 200 ⇒ `acceptees` écrites (comme un upsert réussi), `refusees` avec `raisons[id] === 'compte-autre'` ⇒ ne
   plus renvoyer cette ligne ; `comptesRefuses` ⇒ RETIRER ces comptes de son tampon local (`vrmTiersAchats`, `vrmTiersMessages`
   … : clés `id:N` et `p:pseudo`, et leurs achats / conversations) pour ne pas les renvoyer à chaque paquet, et le DIRE : dans
   la fenêtre de l'outil / le robot, « Le compte Vinted « pseudo » est déjà relié à un autre compte VRM : rien de lui n'est
   rangé ici. Écris au support si c'est le tien. » (5 langues, `T()`), une fois par compte. 503 ⇒ rien d'écrit, garder le tampon,
   réessayer au paquet suivant (comme une lecture ratée aujourd'hui). 403 `kops` ⇒ le refus d'offre déjà dit
   (`tiersOuvertPourOutil`). 429 ⇒ attendre `Retry-After`.
3. Repli : route muette (réseau) ⇒ ne PAS écrire en direct (ce serait le trou) ; garder et réessayer.
4. Audit côté extension : servir `mode=lignes-tiers` dans `_fond-vm.cjs` et vérifier qu'aucun `harvest_*_tiers_*` ne part plus
   en écriture directe.

Après la livraison de cette version (et quand plus aucune extension d'avant n'écrit), on pourra fermer la porte directe par un
déclencheur sur `app_data` (rôle `authenticated`, ids `harvest_*_(achats|messages|retours)_tiers_*`, `convtiers`,
`bordretour_tiers` ⇒ refusés) — PAS écrit ici : posé trop tôt, il couperait les captures de Kops des extensions actuelles.
Les lignes déjà rangées avant ce lot ne sont pas nettoyées (aucune écriture en base de production).
