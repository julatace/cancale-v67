# 22 déc. 2026 — Les créateurs partenaires (accès offert, suivi détaillé, rentabilité, versements, cookies)

Branche `claude/partenaires-createurs-22dec`. Décisions de Julien du 22 déc. (relayées par le coordinateur).

## Ce qui est livré

- **Commission = pourcentage** de ce que l'abonné a réellement payé (`amount_paid`, après remise), réglage
  `partenaire_pourcentage` 1..50, **20 % par défaut** (« pour un abonnement à 10 €, je vais pas repasser 4 € »).
  Arrondi au **centime inférieur** : 9,99 ⇒ 1,99 ; 19,99 ⇒ 3,99 ; 24,99 ⇒ 4,99 (le coordinateur avait écrit
  2,00/4,00/5,00 : c'est l'arrondi supérieur ; **le centime inférieur a été gardé**, à trancher par Julien).
  Annuel ⇒ 20 % de la facture annuelle ; remboursement partiel ⇒ prorata ; chaque commission garde SON taux.
  Durée « à vie » inchangée. `api/_lib/partenaires-regle.js`.
- **Créateur en un geste** (Réglages → Abonnement → Partenaires → Nouveau, type Créateur / Interne) : lien,
  code et lien privé dans un **message prêt à copier**. Accès VRM **offert** (Toutes plateformes) décidé par le
  serveur (`planServeur` + `vrm_acces_pour` en base, 069), ouvert par le créateur depuis sa page (sa session VRM,
  conditions acceptées, version rangée).
- **Règle du premier mois** : sans abonné PAYANT (facture payée, pas un essai, pas remboursée) à l'échéance
  (réglage `partenaire_acces_mois`, 1 par défaut), l'accès se ferme et le code se met en pause au passage du
  matin (`/api/ship-reminders`) ; e-mail sobre à J-7 et le jour même ; rouvrir = un geste. `api/_lib/partenaires-suivi.js`
  `etatAcces`, `api/_lib/partenaires-connect.js` `passagePartenaires`.
- **Versement automatique** au seuil (50 €, `partenaire_seuil_centimes`) par Stripe Connect Express, interrupteur
  `partenaire_versement_auto` **éteint par défaut** ; clé d'idempotence par versement, ligne préparée avant
  l'appel, jamais retenté tout seul ; « Versé » à la main toujours possible. Parrains en mode virement : même
  chemin. Pas à pas : `docs/lancement/stripe-connect.md`.
- **Pas soi-même** : au rattachement ET au paiement (même compte, même e-mail canonique, même carte) ⇒ commission
  rangée ANNULÉE « soi-même », visible.
- **Code interne** (les codes de Julien) : même suivi, commission 0, ni accès ni versement ; stats par source
  interne / créateurs / parrainage / sans code.
- **−10 % le premier mois** pour tout abonné venu par un code ; une seule remise, la meilleure (`meilleureRemise`).
- **La page du partenaire** (`src/VuePartenaire.jsx`, `src/partenaires/Suivi.jsx`) : clics, essais, essais →
  payants, payants, résiliés, ce mois, total, dû, à venir, versé, jauge vers le seuil, la phrase du premier mois,
  « Abonné n° 7 » (arrivée, offre, mensuel/annuel, état, mois payés, chaque commission : date, montant, taux,
  due / versée / annulée + pourquoi), courbe, CSV anonyme. Des NOMBRES seulement.
- **Administration** : le même suivi dans la fiche de chaque partenaire ; **« Partenaires : rentabilité »**
  (`src/partenaires/Rentabilite.jsx`, composant à part, monté sous la liste) : net des remboursements et des frais
  Stripe lus, commissions, coût de l'accès (0 € mesuré : aucune IA serveur depuis le 28 nov.), résultat — « au plus »
  quand des frais manquent (le coordinateur avait écrit « au moins » : un coût inconnu ne peut que FAIRE BAISSER le
  résultat, donc « au plus » est le vrai sens) —, verdict rentable / pas encore / à fermer, trié par résultat.
- **Cookies (« fais des cookies »)** : le code d'un lien `/p/CODE` n'est gardé qu'avec l'accord (bandeau
  Accepter / Refuser, `src/partenaires/BandeauCode.jsx`), `{ code, arrive_le }`, **60 jours**, dernier lien gagnant,
  compte déjà rattaché inchangé, le serveur revérifie la date ; refus ⇒ rien de rangé (le choix 6 mois) ; le clic
  n'est plus rangé sur l'appareil ; « Code créateur » tapable à l'inscription et au paiement. `cookies.html`,
  `confidentialite.html`, `partenaires.html` mis à jour.
- Conditions : `public/legal/partenaires.html` (lit `editeur.js`).

## Preuves

| contrôle | résultat |
|---|---|
| `scripts/audit-partenaires-createurs.cjs` (+ `--prouve`) | 91 verts · 41/41 mutations |
| `scripts/audit-partenaires.cjs` (mis au taux) | 72 verts · 24/24 mutations |
| `scripts/audit-partenaires-createurs-sql.cjs` (Postgres jetable, 069 deux fois) | 40 verts · 16/16 mutations |
| `scripts/audit-partenaires-consentement.cjs` (+ `--prouve`) | 42 verts · 22/22 mutations |
| `scripts/bancs/partenaires-serveur.cjs` | 112 verts · 16/16 mutations |
| `scripts/bancs/partenaires-createurs-serveur.cjs` | 61 verts · 17/17 mutations |
| `scripts/bancs/partenaires-createurs-ecran.cjs` | page 0/1/50 abonnés, admin, bandeau — 390/1512, clair/sombre |

## Gestes de Julien

1. Appliquer **`supabase/migrations/069-partenaires-createurs.sql`** (pas appliquée ; deux `DROP CONSTRAINT`
   remplacées dans la foulée). Sans elle : accès offert et versements restent fermés, l'écran le dit.
2. Activer **Stripe Connect** (Express) : `docs/lancement/stripe-connect.md`.
3. Vérifier les réglages : 20 %, 1 mois, 50 € ; allumer « Versement automatique » quand Connect est prêt.
4. Trancher l'arrondi (centime inférieur livré).

## Ajout du soir — l'Administration technique ne plante plus sur une réponse vide

`/api/compte?mode=pilotage&quoi=technique` qui répondait `{"ok":true}` faisait tomber tout Paramètres
(`d.limites.length`, « Cet écran a un souci »). `formeTechnique` (src/composants/AdminTechnique.jsx) refuse une
réponse sans `limites` en liste : l'écran dit « — Réponse du serveur incomplète » (raison `forme`, 5 langues).
Preuves : `scripts/audit-admin-technique-forme.cjs` 6 verts, 6 rouges sur le code d'avant, `--prouve` 5/5 ;
le banc `partenaires-createurs-ecran` sert maintenant ce cas exact (218 verts, 0 rouge ; le même banc montrait
l'écran tombé avant la correction).

⚠️ Numéro : `supabase/brouillons/069-admin-technique.sql` (brouillon jamais appliqué) porte aussi le numéro 069 ;
la migration de ce chantier est `supabase/migrations/069-partenaires-createurs.sql`. Les deux sont distinctes.
