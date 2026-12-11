# 8 déc. 2026 — « vendu, payé, pas à envoyer » (`douteEnvoi`)

Julien : « j'en peux plus d'avoir une paire marquée à envoyer alors que j'ai reçu l'argent ».

## Mesure (base réelle, lecture seule, identifiants hachés)
- Le 23 nov., Vinted a retiré `GET www.vinted.fr/api/v2/my_orders` (404). Depuis la 5.533 l'extension rejouait la requête
  apprise « Mes commandes » sur www (404 aussi) : la liste des ventes de 9 de ses 11 comptes est figée au 21–23 nov.
  (corrigé côté extension en 5.583 : api.vinted.fr, `type=sold&status=completed` — chantier de l'agent extension).
- Son widget publiait « à expédier » = 3. Les 3 sont des ventes connues par leur SEUL bordereau (`ventesDuBordereauSeul`),
  sur un compte figé depuis le 21 nov. : bordereaux reçus les 26 nov., 1er et 2 déc., limites 3 déc. 17 h 23, 8 déc.
  17 h 14, 9 déc. 15 h 14 ; ni détail de transaction, ni suivi, ni départ, ni e-mail de finalisation, ni portefeuille.
  Aucune preuve par identité ne dit qu'elles sont parties : la règle d'avant ne pouvait pas les sortir.
- Les e-mails « Commande finalisée » portent le n° de transaction depuis le 9 nov. (30/30) — déjà des preuves
  (`ventesPartiesParPreuve`, `finalisees`). Les e-mails « Le transfert bancaire est en cours » n'en portent aucun :
  ce n'est pas une identité, ils ne sortent rien.
- Vinted annule une vente non envoyée à temps (statut 510, vu 5 fois dans la base).

## La règle (un propriétaire : `api/_lib/depart-vente.js` `douteEnvoi`, importée par l'app et `api/widget.js`)
Une vente « à expédier » SANS aucune preuve de départ, dont la limite d'envoi est passée (lue : +24 h ; estimée : +4 j,
l'estimation n'est qu'un plancher) et que Vinted n'a PAS relue depuis cette limite (liste, détail de transaction, ou
lecture des envois — la plus fraîche) ⇒ « À vérifier », hors de « à envoyer », du compte à imprimer et du widget,
comptée et dite à côté (« N ventes à vérifier sur Vinted »). Sans limite connue : lue avant la panne du 23 nov. et depuis
plus de 10 j ⇒ « À vérifier ». Relue après la limite ⇒ ce que Vinted dit fait foi (rien ne change). Rien n'est caché :
Ventes → Toutes dit « À vérifier » et sa raison (`texteDouteEnvoi`). Rien n'est déduit d'une absence comme « partie ».

## Où
- `api/_lib/depart-vente.js` (`douteEnvoi`, `luVintedDe`) ; `src/departVente.js` (`publierDoutesEnvoi`, `douteEnvoiPublie`).
- `src/ecrans/Comptabilite.jsx` : `doutesEnvoi` (Map), `expeditionsCalc`, `toShip`, `vrm_colis_aposter.aVerifier`, Ma journée.
- `src/App.jsx` : `etapeVente` dit « À vérifier » ; compteurs `aPoster`, `toShipCount`.
- `api/widget.js` : `ventesAVerifier` (détails projetés `meta->>`, lecture ratée ⇒ rien ne sort) ; `ship.aVerifier`.
- Preuves : `scripts/audit-envoi-perime.cjs` (rouge sur main, 6 mutations), banc `scripts/bancs/envoi-perime.cjs`.

## Reste
- `api/ship-reminders.js` n'applique pas encore `douteEnvoi`.
- Deux des 3 ventes de Julien restent « à envoyer » jusqu'à leur limite + 24 h : aucune preuve dans la base, ni dans un
  sens ni dans l'autre. Dès que la 5.583 relit les ventes, la liste fraîche tranche.
