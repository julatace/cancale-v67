# 16 déc. 2026 — Compte Vinted Pro ⇒ « Bravo » ⇒ SIRET ⇒ registre officiel ⇒ Ma facture + URSSAF

**Demande de Julien** (dictée ; « LinkedIn » = Vinted, « numéro de tirette » = SIRET) : « quand tu connectes le compte
pro sur Vinted, ça dit bravo, j'ai vu que tu avais un compte professionnel, puis ça regarde le numéro de SIRET rattaché,
puis ça va directement chercher sur le site du gouvernement toutes les informations pour faire la facture, pour tout
renseigner, pour l'URSSAF ».

## Ce qui existait déjà (réutilisé, rien recopié)
- `typeCompteVinted` (App = extension) : Pro PROUVÉ par le profil `users/current` (`harvest_{uid}_profile`).
- La route `/api/compte?mode=entreprise` (`api/_lib/entreprise.js`, 17 oct.) : l'API publique et gratuite « Recherche
  d'entreprises » de l'État, SANS clé, SIREN exact seulement ; `src/entrepriseRecherche.js` (clé de TVA, forme INSEE).
- `verifierSiret` (Luhn, La Poste à part), `manquantsVendeur` (src/facturePro/regle.js), `tauxMicro` (src/profilFiscal.js).

## Ce qui est neuf
- `src/compteProSiret.js` (pur) : `siretSaisi` (14 chiffres), `siretDuProfilVinted` / `nomsDuProfilVinted` (parcourt les
  VALEURS de `business_account`, aucun nom de champ inventé), `nomCorrespond`, `nafEnMots` (sections NAF + quelques codes
  du commerce de détail), `activiteDeNaf` (section G / 45–47 ⇒ « vente »), `revueRegistre`, `ecritureCestMoi`,
  `toutRenseigner`, `comptesProAFeliciter`, `marquerVu`.
- `src/CompteProSiret.jsx` (chargé à la demande par App.jsx, 4 s après l'ouverture, jamais en mode exemple) : feuille
  Bravo → SIRET → revue (« Voici ce que le registre officiel dit… », « Source : registre officiel (INSEE/SIRENE), lu le
  … à … ») → questions (statut URSSAF, TVA, « Je ne sais pas » qui dit où le trouver) → « Tout renseigner » → « C'est bien moi ».
- Serveur : la réponse rend aussi `section` (section NAF) et `dateCreation` ; un seul hôte (`urlRegistre`,
  `HOTE_REGISTRE`) ; débit par vendeur `entreprise` (6/min, 40/h, `api/_lib/debit-vendeur.js`). 12 fonctions inchangées.
- Clé synchronisée posée sur SON toucher : `vrm_pro_bravo_vu` ({ uids }) — « Plus tard » ou « C'est bien moi ».

## Règles tenues
- Rien écrit sans son toucher ; la fiche est RELUE juste avant (lecture ratée ⇒ rien) ; seuls les champs VIDES reçoivent
  la valeur du registre, modifiable dans la feuille ; un champ qu'il a écrit reste le sien.
- Cessée / établissement fermé / nom du registre ≠ nom du profil Vinted Pro ⇒ dit, aucun remplissage.
- Régime jamais deviné : `vinted_regime` (micro / société) et `tva_regime` seulement sur SA réponse ; 12,4 % est une
  SUGGESTION (case cochée visible), posée seulement en micro, sans taux déjà enregistré, activité commerce.
- N° de TVA : calculé, montré « à confirmer » ; écrit si le registre le porte, ou s'il choisit TVA classique / marge.
- impots.gouv n'est jamais appelé (pas d'API publique) : la feuille le dit.

## Vinted expose-t-il le SIRET ?
**Pas mesuré.** La base de production n'était pas joignable depuis la session (le seul projet Supabase connecté n'est pas
celui de VRM). L'historique dit : tous ses profils lus portaient `business_account: null` ; l'extension ne garde que
`business_account.id` dans son résumé (`PROFIL_CHAMPS`), mais `harvest_{uid}_profile` range `users/current` entier.
Donc : un SIRET n'est LU que s'il apparaît comme UNE valeur valide (Luhn) dans `business_account` ; sinon il le tape une
fois. À mesurer sur un vrai compte Pro : `select jsonb_object_keys(data->'payload'->'user'->'business_account')`.
L'extension n'a pas été touchée.

## Preuves
- `scripts/audit-compte-pro-siret.cjs` : 34 contrôles ; rouge sur origin/main (modules absents) ; `--prouve` 9/9
  mutations tuées (Luhn, champs vides, refus cessée, nom différent, régime deviné, taux sans case, SIRET ambigu, clé de
  TVA, hôte). T1 contrôle FR27552032534, le n° que le registre réel porte pour un SIREN public.
- `scripts/bancs/compte-pro-siret.cjs` : l'app entière, la VRAIE route serveur nourrie d'une réponse à la forme réelle
  du registre (valeurs inventées) ; 390 tactile et 1512, clair et sombre ; scénarios remplir, saisie, cessee, nom,
  plustard (`SCENARIOS`, `LARGEURS`, `THEMES`, `SHOTS`).

## Retouches après la revue de main (16 déc.)
- **« Micro - entreprise », « E - mail »** : ce n'était PAS U+2011 (aucun dans les textes). Cause mesurée : les chiffres à chasse
  fixe (`tabular-nums`, posés par `.n-rangee` et `.n-champ-saisie`) élargissent le trait d'union d'Inter. La feuille remet
  `font-variant-numeric: normal` (et `font-feature-settings: normal`) sur son texte ; SIREN, SIRET gardent la chasse fixe.
  Banc K9 (aucun texte à trait d'union en chasse fixe ni U+2010/2011) + K9b (« Micro-entreprise » mesuré = sonde même police) ;
  audit X1 (aucun U+2010/U+2011 dans les clés cps.* des 5 langues ni dans « Quoi de neuf »).
- **Double cadre du champ e-mail** : l'anneau global `:focus-visible` de la couche `vrm-a11y` (src/design/accessibilite.css)
  se dessinait sur l'input en plus de la ligne. Retiré pour les champs de la feuille DANS la même couche (sinon son !important
  gagne) ; un seul anneau, celui de la ligne. Banc K7.
- **Titre de la 1re question** : « Choisir » (Tout renseigner) amène les questions par leur haut (`block: 'start'`), « Ton statut
  pour l'URSSAF ? » visible sans défiler. Banc K8.
- K7, K8, K9, K9b rouges sur la construction d'avant ces retouches, verts après.

## 19 déc. — bug de Julien : la feuille « Bravo » revenait à chaque ouverture
**Constat** (capture de Julien, ordinateur, sombre, compte `shop_cancale`) : la feuille « Bravo ! … tu le tapes une fois »
revenait à chaque ouverture, même après « Renseigner mon entreprise ».
**Reproduit sur `main`** (banc `compte-pro-siret`, scénarios `recharge`, `dejaremplie`, `ratee`, et `plustard` K10) :
- le seul garde était `vrm_pro_bravo_vu`, dans le **localStorage de CE navigateur** : un autre profil Chrome (il en a
  un par compte Vinted), un autre ordinateur ou une reconnexion (`wipeLocalData`) la remontrait (R3, K10 rouges) ;
- la feuille ne regardait **jamais « Ma facture »** : déjà remplie avec un SIRET valide, elle revenait quand même (R4 rouge) ;
- un enregistrement raté (« Pas enregistré : réessaie. ») s'écrivait **en bas de la revue**, hors de l'écran : on croyait
  la facture enregistrée.
(Même navigateur + rechargement, sans panne : R2 vert sur `main` ; la base réelle n'a pas pu être mesurée, l'outil SQL
ne joint pas le projet VRM.)
**Correction** (`src/compteProSiret.js` §9, `src/CompteProSiret.jsx`) :
- « Ma facture » porte un SIRET valide (clé de Luhn) ⇒ la feuille ne se montre plus jamais ;
- la ligne `vrm_pro_bravo` de SON compte (lire-fusionner-réécrire, `ecrireReglage`) : `fait[uid]` après « C'est bien moi »
  réussi ⇒ plus jamais ; `reporte[uid]` = aujourd'hui + 7 jours sur « Plus tard » ou la croix ;
- une lecture ratée (fiche ou ligne) ⇒ la feuille se tait ;
- l'erreur d'enregistrement est dite AU-DESSUS du bouton « C'est bien moi », toujours visible ; jamais « C'est fait »
  sans l'écriture acceptée.
**Preuves** : audit F0–F7 (rouge sur `main`, 14/14 mutations) ; banc R1–R5 + K10 rouges sur `main`, verts après ;
build muté (garde « SIRET valide » et « fait » retirés) ⇒ R2, R3, R4 rouges. CI : `compte-pro-siret@SCENARIOS=recharge,dejaremplie,ratee`.
**Geste de Julien** : s'il voit encore la feuille une fois, aller jusqu'à « C'est bien moi » (ou « Plus tard ») ; si
« Pas enregistré : réessaie. » s'affiche, réessayer. Si « Ma facture » porte déjà son SIRET, rien à faire.

## 20 déc. — « Ça m'a encore proposé de renseigner mon entreprise. C'est pas possible. » (branche `claude/entreprise-une-fois-20dec`, partie de #2310)

**Où on le lui proposait** (grep entreprise / SIRET / facture / « renseigne » / cartes d'Aujourd'hui / ouverture) : UN seul endroit
récurrent, la feuille « Bravo, ton compte Vinted est un compte pro » (`src/CompteProSiret.jsx`, bouton « Renseigner mon
entreprise »), montée à chaque ouverture de l'app. Les autres endroits ne relancent pas : la configuration de départ
(`ConfigurationDepart`, SIRET facultatif, une fois), « Ma facture » (Argent → Factures) qui dit ce qui manque seulement quand il
émet une facture.

**Causes** :
1. sur `main` : le seul garde était `vrm_pro_bravo_vu` dans le localStorage de CE navigateur (un profil Chrome par compte Vinted ⇒
   elle revenait) — corrigé par #2310 ;
2. #2310 la faisait encore revenir : « Plus tard » = 7 jours seulement, une fiche « Ma facture » remplie SANS SIRET valide ne
   comptait pas, et chaque compte Vinted Pro avait SA feuille (fermer l'une ⇒ l'autre arrivait) ;
3. `ecrireReglage` annonçait `vrm:profil-fiscal` pour TOUTE ligne écrite ; ses lecteurs (`useEntreprise`, « Ton entreprise » de la
   Comptabilité) prennent le détail pour la fiche Ma facture : écrire la ligne `vrm_pro_bravo` (« Plus tard ») vidait « Ton
   entreprise » à l'écran — elle semblait vide, donc à refaire.

**Règle (src/compteProSiret.js §9)** : une invitation par vendeur, une fois. Ma facture ENTAMÉE (un champ qu'il écrit : nom, SIRET,
adresse, forme, TVA, e-mail… ; pas les défauts préfixe/couleur) ⇒ jamais. « Non merci » ou la croix ⇒ `fermee` dans SON compte
(`vrm_pro_bravo`), jamais plus, pour aucun compte ; un `fait`/`reporte` déjà écrit vaut fermé ; l'ancien drapeau du navigateur est
LU (jamais écrit). Le bouton dit « Non merci » et la feuille « Je ne te le redemande plus. Tout reste dans Argent → Factures. »
`vrm:profil-fiscal` n'est annoncé que pour `vrm_pro_facture`.

**Preuves** : audit `audit-compte-pro-siret` F3, F5, F6, F8–F12 (mutations : `ficheASiret` à la place de `ficheEntamee` ⇒ F3/F8
rouges ; « fait » seul ⇒ F5/F6 rouges). Banc `entreprise-une-fois` (390 sombre) E1 entamée sans SIRET ⇒ rien ; E2 « Non merci »
⇒ ni rechargement, ni autre navigateur, ni 30 jours plus tard ; E3 deux comptes Pro ⇒ une seule invitation ; E4 témoin.

## 22 déc. — « Dès que je me connecte sur mon ordi, ça me demande de renseigner mon entreprise. Au moins 10 fois. » (branche `claude/entreprise-une-fois-22dec`)

**Où on le lui demande** (grep entreprise / SIRET / « Ma facture » / renseign, cartes d'Aujourd'hui, ouverture, robot, porte des
factures, configuration, paiement) : toujours UN seul endroit qui s'ouvre seul, la feuille « Bravo, ton compte Vinted est un
compte pro » (`src/CompteProSiret.jsx`, « Renseigner mon entreprise »). Les autres ne s'ouvrent pas seuls ou ne demandent rien :
`ConfigurationDepart` (jamais pour le propriétaire, SIRET facultatif), le pop-up « Envoyer la facture ? » (seulement une vente Pro
prouvée, et « Compléter ma facture » seulement si la fiche est incomplète), le robot (« Compte pro : tes factures se préparent
dans Factures », une fois par événement, mémoire synchronisée), Ma facture (Argent → Factures).

**Mesuré sur la vraie base (lecture seule, projections, rien recopié)** : sa fiche `vrm_pro_facture` est COMPLÈTE depuis le
16 nov. (nom, EI, SIRET valide — clé de Luhn vérifiée en SQL —, adresse, code postal, ville, franchise, e-mail) et n'a plus été
écrite depuis ; aucune ligne `vrm_pro_bravo` n'existe. Aucune ancienne clé (`vinted_invoice_settings`, `vinted_entreprises`)
dans aucun `main`.

**Cause** : la règle §9 (#2310 du 19 déc., #2321 du 20 déc.) n'est arrivée en production que le **22 déc. à 9 h 15 UTC**
(train app 3, `102877e12e`). Jusque-là, la production gardait « vu » dans le localStorage de CHAQUE navigateur : Julien a un
profil Chrome par compte Vinted (plusieurs `presence_*` dans le journal des écritures), la feuille revenait dans chacun et à
chaque reconnexion — ses « 10 fois ». Avec sa fiche complète, la règle en production depuis ce matin ne l'ouvre plus.

**Ce qui restait ouvert, fermé ici** (`src/compteProSiret.js` §10, `src/CompteProSiret.jsx`) :
- rien n'est décidé avant le nuage (`isCloudReady`, passé dans `DEPS_COMPTE_PRO`) ;
- une entreprise rangée sous une ANCIENNE clé (réglages de reçu de `main`, anciens noms de champs `companyName`,
  `companyAddress`… dans la fiche) compte comme renseignée (`entrepriseConnue`) : aucune question, rien réécrit ; des anciennes
  clés VIDES (pied « Merci pour votre achat ! ») ne comptent pas ;
- « Non merci » / « C'est bien moi » dont l'écriture de `vrm_pro_bravo` échoue : 3 essais (0, 2 s, 8 s), puis le choix est gardé
  EN ATTENTE sur l'appareil (`vrm_pro_bravo_attente`, clé hors synchro) ; la feuille se tait et l'ouverture suivante le renvoie
  dans son compte (puis efface l'attente). L'ancien drapeau n'est toujours jamais écrit.
- « Plus tard 30 jours » demandé par la coordination : NON appliqué, la décision de Julien du 20 déc. est plus stricte
  (« Non merci » = plus jamais).

**Preuves** : `audit-compte-pro-siret` E1–E6 (rouge sur `origin/main` : E3–E6 + F7 ; sur le code d'avant le 22 déc. : F0, S6) ;
`--prouve` 15/15 mutations tuées (4 mutations périmées retirées : leur texte n'existait plus depuis le 20 déc.). Banc
`entreprise-une-fois` E5 (nouveau navigateur, entreprise dans le nuage, lecture normale / lente / ratée ⇒ rien), E6 (ancienne
clé ⇒ rien), E7 (« Non merci » refusé par le réseau ⇒ ne revient pas ; réseau revenu ⇒ écrit dans son compte ; autre navigateur ⇒
rien), à 390 et 1512.
**Geste de Julien** : aucun (recharger vrm.center une fois dans chaque profil Chrome pour prendre la version du jour).
