# 18 déc. 2026 · Les ventes vues par e-mail, dans Annonces (`claude/ventes-email-annonces`)

## Le constat de Julien (iPhone, Orion)

« Dans les e-mails, les ventes en attente sur Vinted… je n'ai pas les dernières ventes. Un pull que j'ai vendu : c'est arrivé
par e-mail parce que l'extension n'a pas réussi à la capter sur Orion. C'est bon dans les Ventes, mais dans Annonces, quand je
regarde les "vendus par e-mail", je ne vois pas cette vente, je n'y ai pas accès. »

## Les deux chemins (avant)

- **Ventes** : `ventesEmailFraiches` (src/venteEmailFraiche.js) — un e-mail de vente (`email_sale_*`, `meta->>type = vente`,
  compte = adresse de réception) arrivé APRÈS la dernière lecture de la liste des ventes du compte entre dans la liste.
- **Annonces** (« Vendue · par e-mail, en attente de Vinted ») : `venduesParMail` (src/venteMailAnnonce.js) relie un e-mail à
  une annonce par la photo exacte — mais AnnoncesEgalite ne lui passait que les annonces **en ligne**, et le groupe ne montrait
  que des annonces. Une vente sans annonce reliée n'existait pas dans Annonces ; une annonce reliée sans N° ne se touchait pas.

## Mesuré (lecture seule, 18 déc., le compte le plus fourni ; formes seulement)

- 4 e-mails de vente en 20 h sur un compte ; tous ont un n° de transaction et une photo ; aucune liste des ventes relue
  depuis (≈ 18 h) ⇒ Ventes les montre.
- Le dressing du compte avait **25 h** (> 24 h) ⇒ ses annonces étaient « à confirmer », pas « en ligne » ⇒ `venduesParMail`
  ne les voyait pas ⇒ rien dans le groupe, alors que 3 des 4 photos désignaient exactement une annonce du dressing (dossier et
  fichier identiques, annonce lue ouverte, non masquée).
- Le 4e e-mail : son image n'est dans **aucune** ligne `harvest_*` (annonce publiée après la dernière lecture du dressing) ⇒
  aucune annonce où se poser.
- Cohérent avec la PR #2238 (ext. 5.693.0, jeton CSRF du relais d'Orion) : ni le dressing ni la liste des ventes n'ont été
  relus depuis ≈ 18–25 h ; c'est exactement « l'extension n'a pas capté sur Orion ».

## Le correctif (une règle, un propriétaire)

- `src/ventesEmailAnnonces.js` (pur) : prend la **liste de Ventes** (publiée par la coque : `ventesEmailCoqueLues`, App.jsx,
  calculée par `useVentesEmailFraiches` — jamais recalculée) et les e-mails bruts ;
  - relie une vente à SON annonce **en ligne ou à confirmer** par la photo exacte (`venduesParMail`) ou par son n° de
    transaction → l'annonce que Vinted dit (`txnItem`), sous la même garde (`annonceAdmise`, exportée : même compte, lue avant
    l'e-mail, pas renumérotée après) ; jamais par le titre ;
  - les autres ventes sont **seules** : photo, titre, prix, date, compte, N° par identité seulement (transaction → fiche, photo
    exacte → UNE fiche, marque lue par le serveur ; deux N° ⇒ aucun) ; une vente déjà « vendue » dans la liste n'est pas redite.
- `src/natif/ecrans/Annonces.jsx` : le groupe « Vendue · par e-mail, en attente de Vinted » montre aussi les ventes seules
  (« annonce pas encore lue », `vea.sansAnnonce`, 5 langues), sur En ligne, Toutes et Vendues ; chaque rangée se touche : N° ⇒ la
  fiche de l'article, sinon la fiche de la vente (`ouvrirLigne`, contexte vente : n° de transaction, photo).
- Rien n'est supprimé, rien n'entre dans un total « en ligne ».

## Ce qui n'est PAS fait (exprès)

- Pas de geste « Relier à l'annonce » : retiré le 2 déc. sur sa décision (« On ne relie jamais une vente à une annonce,
  puisque l'application le fait automatiquement », `audit-ventes-relier-achat`). La fiche de la vente garde ses gestes.

## Preuves

- `scripts/audit-ventes-email-annonces.cjs` : exécute la règle (E1–E8, valeurs inventées) ; rouge sur `origin/main` (module
  absent, 6 rouges) ; `--prouve` : 7/7 mutations attrapées (dont « seulement en ligne », « par le titre »).
- `scripts/audit-vente-mail-annonce.cjs` : ancre M8 et mutation mises à la nouvelle forme (même exigence).
- Banc `scripts/bancs/ventes-email-annonces.cjs` (390 sombre + 1512) : dressing de 26 h, deux e-mails (un relié N° 262, un sans
  annonce) ; Ventes les montre, Annonces aussi, le toucher ouvre la fiche de la vente.
