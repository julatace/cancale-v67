# 24 déc. — Les e-mails de VRM : file, budget du jour, au plus 1 par jour et par personne (lot `mails-lissage`)

## Pourquoi

- **Capacité (analyse du 24 déc.)** : Brevo, offre gratuite, plafonne à **300 e-mails par jour pour tout VRM**, et
  envoie aussi les e-mails de **Supabase** (code de connexion, confirmation, mot de passe). Une inscription déclenchait
  2 à 3 e-mails : 200 inscriptions dans la soirée = 400 à 600 e-mails, et **les codes de connexion ne partaient plus**.
- **Julien (24 déc.)** : « les personnes, elles reçoivent des mails constamment ».

## La règle (code : `api/_lib/mails-file.js`, audit : `scripts/audit-mails-lissage.cjs`)

1. **Un e-mail NON VITAL ne part jamais au moment où il est décidé.** Il entre, déjà rendu, dans la FILE de son
   destinataire (`mails_file_<uid>`, propriétaire neutre : aucune session ne la lit ni ne l'écrit). Une clé n'entre
   qu'une fois.
2. **La file part au passage `?moment=groupe` du cron** (toutes les 15 min, déjà en production — aucune valeur de
   `moment` ni fonction `api/` ajoutée), **de 8 h à 21 h de Paris**.
3. **Budget du jour, tout VRM** : réglage Vercel `VRM_MAILS_BUDGET_JOUR` (**200 par défaut**). Compté au serveur dans
   `mails_budget_<AAAAMMJJ>` (jour de Paris, neutre, comparer-et-échanger) : `n` partis, `budget`, `attente` (combien
   de fois un e-mail a dû attendre), `atteintA`. Budget atteint ⇒ la file attend le lendemain, **rien n'est jeté**.
   300 − 200 = 100 de marge pour les codes de Supabase et les e-mails vitaux.
4. **Par personne** (`mails_freq_<uid>`) : **au plus 1 e-mail non vital par jour de Paris, 3 sur 7 jours glissants.**
   Plusieurs e-mails en file pour la même personne partent **regroupés en UN seul** (« 3 nouvelles de VRM
   aujourd'hui », chaque sujet et son lien, le bouton du premier).
5. **Désinscription en un clic** : tout e-mail non vital porte le lien signé (`/api/compte?mode=relances&d=…`) et les
   en-têtes `List-Unsubscribe` + `List-Unsubscribe-Post: List-Unsubscribe=One-Click` ; sans lien, il **n'entre pas**
   dans la file. Le choix est **relu au serveur juste avant l'envoi** (`relances_essai_choix.desinscrit`, ou
   `actif: false` du réglage du bilan) : désinscrit ⇒ retiré de la file, rien ne part.
6. **« Pas su » n'envoie rien et n'efface rien (§5)** : file, compteur du jour, compteur de la personne ou choix
   illisible ⇒ rien ne part, la file reste telle quelle, la personne n'est pas comptée. Seul un envoi (« envoyé » ou
   « incertain ») retire de la file ; un refus SMTP avant le message rend les deux compteurs.
7. **Les vitaux ne passent jamais par la file** : ils partent tout de suite et ne comptent pas dans la règle par
   personne ni dans le budget (liste `VITAUX`, ci-dessous).
8. Ce qui n'a plus de sens après une date (« votre essai finit demain ») porte `jusqua` : passé, il est retiré et dit
   (`perimes`). Un e-mail resté 30 jours sans pouvoir partir (adresse non confirmée) est retiré, dit.

## Inventaire de TOUS les e-mails (vérifié dans le code le 24 déc.)

Max/semaine = par personne, au plus. « NV » = non vital (file, budget, 1/jour, 3/semaine au total, tous NV confondus).

### Vitaux — tout de suite, hors budget et hors règle par personne

| e-mail | qui l'envoie | quand | max/semaine |
|---|---|---|---|
| Code de connexion, confirmation d'adresse, mot de passe oublié, changement d'adresse | **Supabase Auth** (via Brevo, pas le code de VRM) | sur SON geste | selon ses gestes |
| Preuve d'adresse de réception | `email-rattacher.js` + `scripts/gmail-forwarder.gs` (Gmail, pas Brevo) | sur SON clic | plafonné par `preuve-adresse.js` |
| Facture Pro à SES acheteurs | `facture-pro.js`, `factures-auto.js` (boîte DU VENDEUR, pas Brevo) | à chaque vente facturée | selon ses ventes |
| `recu`, `regle` (reçu / « c'est réglé ») | `cycle-mails.js` (webhook `invoice.paid`) | à chaque facture payée | 1 |
| `essai-j3`, `renouvellement-j3`, `reprise-j3` | `cycle-mails.js` / `rappel-prelevement.js` (matin) | 3 jours avant un prélèvement | 1 |
| `essai-j3-resilie`, `essai-j1-resilie`, `essai-j1`, `essai-fini` | `cycle-mails.js` (matin, webhook) | fin d'essai | 2 |
| `impaye-j0`, `impaye-j3`, `impaye-j7`, `impaye-apercu`, `carte-expire` | `cycle-mails.js` | paiement échoué, carte qui expire | 2 |
| `resiliation` | `cycle-mails.js` (webhook) | sur SA résiliation | 1 |
| `recu-premier` (reçu de la 1re facture : l'accord donné au paiement), `offre-changee` (`bienvenue-payee` défini, sans appelant) — train app 7 | `cycle-mails.js` (webhook) | 1re facture, changement d'offre | 1 |
| `renouvellement-annuel` (avis avant un renouvellement annuel, art. L215-1) — 26 déc. | `cycle-mails.js` `etapeAnnuel` (matin) | une fois par échéance, entre 3 mois et 1 mois avant | 1 |
| `retractation` (accusé de réception daté, art. L221-21) — 26 déc. | `retractation-deps.js` → `cycle-mails.js` (route `retractation` ; le passage du matin reprend un envoi raté) | sur SA rétractation, une fois par demande | 1 |
| Signalement d'un client (capture) | `signalement-mail.js` | au **propriétaire de l'installation** seul | — |
| Nouvel appareil | `appareil-nouveau.js` via `compte.js` | ouverture sur un appareil jamais vu | selon ses appareils |
| Demande et effacement du compte | `suppression-differee.js`, `compte.js` | sur SA demande, à l'échéance | 2 |
| Préavis avant effacement | `clients-partis.js` (11 mois après la fin), `effacement-gratuits.js` (14 j avant, éteint par défaut) | une fois | 1 |
| E-mail d'essai | `mail-essai.js` | sur SON clic | 3/heure |
| Créateur partenaire (préavis, versement) | `compte.js` `envoyerMailCompte` (`affiliation-route.js`) | échéance du code | 1 |
| Support, alertes de production, sondes | `demande-aide.js`, `ship-reminders.js` | au **propriétaire de l'installation** seul | — |

### Non vitaux — LA FILE (au plus 1 par jour, 3 par semaine, regroupés)

| e-mail | qui le met en file | quand il est décidé | avant le 24 déc. |
|---|---|---|---|
| `bvn-j0` bienvenue « branchez l'extension » | `bienvenue-mails.js` (passage du matin) | jour 0–1, sans extension reliée | matin, direct |
| `bvn-j2` / `bvn-j2r` veille de fin d'essai sans carte | `bienvenue-mails.js` | la veille (périmé à la fin de l'essai) | matin, direct |
| `bvn-j7` « ce que VRM a fait » | `bienvenue-mails.js` | jour 7–9, chiffres sûrs | matin, direct |
| `bvn-j0e` / `bvn-j0d` bienvenue selon le site choisi (eBay / les deux) — train app 7 | `bienvenue-mails.js` | jour 0–1 (clé commune `bvn-j0:`) | — (arrivee-client) |
| `ouvert-site` « {site} est ouvert » (« préviens-moi », opt-in) | `arrivee-mails.js` (passage du matin) | le jour où le site s'ouvre | — (arrivee-client) |
| `lettre-mois` lettre des nouveautés (OPT-IN) | `arrivee-mails.js` | une fois par mois | — (arrivee-client) |
| Bienvenue de l'essai (`j1` de `relances_essai`) | `relances-essai.js` `envoyerBienvenue` (webhook Stripe) | **à la souscription** | **immédiat au webhook** |
| `j1`, `j3`, `j6` de l'essai | `relances-essai.js` `passageRelances` | jours 1–5, veille (j6 périmé à la fin) | matin, direct |
| `ins-j1`, `ins-j3`, `ins-j7`, `ins-j14`, `ins-j30` (inscrit sans abonnement) | `inscrits-mails.js` | jours 1, 3, 7, 14, 30 | matin, direct |
| `essai-fini-j3`, `essai-fini-j10` | `cycle-mails.js` | 3 et 10 jours après un essai fini | matin, direct |
| `essai-inactif` (« pendant ton absence ») | `cycle-mails.js` | 3 jours sans session pendant l'essai | matin, direct |
| `parti-j30` (« tes données sont toujours là ») | `cycle-mails.js` | 30 jours après la fin | matin, direct |
| « Ta semaine » | `ship-reminders.js` → `bilan-semaine-mail.js` | lundi matin (réglage) | matin, direct |
| Résumé du mois | `ship-reminders.js` → `bilan-mois.js` | le 1er (réglage) | matin, direct |

**Le pire cas avant** : un nouvel inscrit pouvait recevoir le même jour la bienvenue de l'essai (webhook), `bvn-j0`
et un rappel ; une semaine d'essai cumulait jusqu'à 6 ou 7 e-mails. **Après** : au plus 1 non vital par jour, 3 par
semaine, plus les vitaux liés à SON argent et à SA sécurité.

## Ce que dit la réponse du cron

`?moment=groupe` rend `mails: { envoyes, regroupes, perimes, desinscrits, budget: { jour, max, atteint }, attente:
{ 'budget du jour', 'personne : jour', 'personne : semaine', 'compteur pas su', … }, files }`.

## Ce qui reste / limites honnêtes

- Les vitaux ne sont pas comptés dans `mails_budget_*` (ils passent toujours) : si leur volume grossit, baisser
  `VRM_MAILS_BUDGET_JOUR`.
- Le contenu est rendu au moment de la mise en file (une condition comme « aucune extension reliée » est celle du
  matin, l'e-mail part dans la journée sauf budget atteint).
- Un e-mail regroupé porte le lien de désinscription des relances ; un « Ta semaine » regroupé garde son propre
  réglage (relu au serveur) mais son lien dédié n'est pas dans l'en-tête du regroupé.
- Le registre du bilan (mois, semaine) note « envoyé » dès la mise en file (la file ne le perd jamais).
- **Geste de Julien** : aucun obligatoire ; `VRM_MAILS_BUDGET_JOUR` sur Vercel pour changer le budget.
