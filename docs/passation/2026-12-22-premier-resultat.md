# 22 déc. 2026 — « Ton premier résultat », avant l'offre

Demande (vidéo que Julien veut appliquer) : « Dans un SaaS, une règle passe avant tout : donner un premier résultat
avant de demander quoi que ce soit (avant le paywall). »

## Le parcours mesuré (banc `scripts/bancs/premier-resultat.cjs`, partie C, compte neuf inventé)

| | écrans avant le 1er chiffre | questions avant le 1er chiffre | offre demandée avant ? | 1er chiffre |
|---|---|---|---|---|
| **avant** (main 624d507222) | 6 : site → inscription → bienvenue du robot → Tu vends où ? → **Choisis ton offre** → extension → (comptes) | 3 : inscription (prénom, e-mail, mot de passe) · « Tu vends où ? » · **l'offre** | **oui**, 2e page de Bien démarrer | des compteurs (« 12 annonces lues ») |
| **après** | 5 : site → inscription → bienvenue du robot → Tu vends où ? → extension → (comptes) | 2 : inscription · « Tu vends où ? » | **non** | « Ton premier résultat » : 5 chiffres lus |

Identique à 390 et 1512, en clair et en sombre. Aucune question de statut, de régime ni de pays dans l'arrivée d'un
compte neuf (mesuré : « Ma configuration » ne s'ouvre pas quand Bien démarrer s'ouvre). Le pays reste demandé là où la
loi l'exige (inscription/facture, non touché).

## Ce qui a changé

- `src/parcoursNouveau/regle.js` : `ETAPES_A_FAIRE = plateformes · extension · comptes · offre` (l'offre en DERNIER,
  « Étape 4 sur 4 ») ; une page `resultat` entre les comptes et l'offre (pas comptée) ; `avantOffre(cible, etats)` :
  aucune page poussée seule (Continuer, Passer, Commencer, Reprendre) n'ouvre l'offre tant que le résultat n'est pas LU.
  eBay seul (aucun résultat Vinted) : l'offre n'est jamais poussée seule, elle reste au sommaire.
- `src/premierResultat/regle.js` (pur) : les cinq chiffres — en ligne (règle « en ligne » de toujours), vendu ce mois
  (`ventesFaites`, mois de Paris), qui dorment depuis plus de 30 jours (date de mise en ligne lue), mis en favori
  (`favourite_count` lu ; « favoris sans offre » n'est pas su par VRM, donc pas promis), argent en attente
  (`fetchWalletEscrow`). Trois états : on lit ⇒ squelette, pas su ⇒ « — », lu ⇒ le nombre ; partiel ⇒ « au moins » ;
  « au moins 0,00 € » jamais. « VRM peut s'en occuper » : SES nombres et ce que Gratuit en fait déjà (quotas lus dans
  `api/_lib/plan-offres.js` `LIMITES_OFFRES`, jamais recopiés).
- `src/App.jsx` `lirePremierResultat(uids)` : lectures projetées (jamais `select=data`), SES comptes seulement ; aucune
  ligne ⇒ `null`.
- `src/parcoursNouveau/Demarrage.jsx` `PageResultat` : tuiles + une liste ; aucun prix, aucune offre, un seul plein
  (« Continuer »). La lecture aboutie sur « Tes comptes » ouvre la page seule (1,2 s, une fois) ; le plein devient
  « Voir mon premier résultat ».
- `src/ecrans/Feuilles.jsx` : relecture toutes les 5 s sur la page, résultat posé quand `donneesArrivees` dit « fait ».
- Textes `src/i18n/langues/{fr,en,es,it,de}/premierResultat.js` (préfixe `pres.` : `prr.` était déjà pris par
  « Retours et litiges », le titre s'écrasait — l'audit l'interdit désormais). « Quoi de neuf » : `premier-resultat`.
- Non touché : les offres, `mode=permis`, l'aperçu flouté, les consentements, l'inscription.

## Preuves

- `node scripts/audit-premier-resultat.cjs` : 51 verts ; `--prouve` : 16/16 mutations rougissent ;
  `--arbre=<main>` : 27 rouges.
- `scripts/bancs/premier-resultat.cjs` : 390 + 1512, clair + sombre, 0 / 3 (sans porte-monnaie ⇒ « — ») / 200 annonces :
  320 OK, 0 KO ; captures regardées. Sur main (`BANC_DIST`) : rouge (offre avant le chiffre).
- Mis à jour pour le nouvel ordre : `audit-premier-lancement`, `audit-parcours-nouveau`, bancs `premier-lancement`,
  `demarrage-parcours`.

## Reste

- Déjà rouges sur main (mesuré le 22 déc. sur un build de 624d507222, inchangés ici) : `demarrage-parcours`
  « le sommaire propose l'exemple » ; `premier-lancement` « le plein est LE bouton plein » à 1512 sombre (offre, comptes).
  Lancés à plusieurs en même temps, ces bancs ratent parfois leur ouverture (charge) : relancés seuls, verts.

## Suite (22 déc., même branche) — « Ma configuration » après ses chiffres

- Avant : un compte qui n'est plus « premier jour » (pas de Bien démarrer) voyait « Ma configuration » (statut, régime,
  numéros…) s'ouvrir SEULE en plein écran au lancement, avant tout chiffre.
- Après : elle ne s'ouvre plus jamais seule (`App.jsx`, l'effet garde `configurationAOuvrir` comme condition mais
  `return`). Elle se propose en UNE rangée calme « Configure VRM · Statut, régime, numéros : quand tu veux › » :
  en bas d'Aujourd'hui sous ses chiffres (la place de la suggestion, rendue par les deux dessins, `Comptabilite.jsx`),
  et après le reste dans la carte du guide (`CarteParcoursApp`, mode `cachee`). Un toucher l'ouvre ; Réglages →
  « Ma configuration » reste. Aucune question supprimée : le statut et le régime restent demandés là où ils servent
  (Comptabilité / URSSAF, « régime pas choisi » dit).
- Preuves : `audit-premier-resultat` K (56 verts, 20/20 mutations) ; banc `premier-resultat` K (compte de 30 jours,
  390 + 1512, clair + sombre : rien ne s'ouvre seul, rangée sans plein, un toucher ouvre ; 20 OK) ;
  `configuration-depart` C1/C2 suivent (rien de seul, la rangée ouvre) — ses 3 rouges (notifications, récap, C3)
  sont les mêmes sur main (mesuré).
