# 23 déc. 2026 — Page d'accueil, parcours de démarrage, fin d'essai, « un compte Vinted = un compte VRM »

Branche `claude/accueil-parcours-23dec` (pas de PR, demandé par le coordinateur).

## Demande de Julien (relayée)
- « Tout doit être interrelié, parfaitement fait. Le site en premier » : la page d'accueil explique, montre, mène à l'inscription.
- Le parcours façon Duolingo coupé au bout d'une heure : **abandonné** (« les 3 jours d'essai gratuits sont déjà là »).
- Remplacé par : « un parcours pour l'utilisateur dès le début, intégré aux 3 jours gratuits » ; « la personne crée le compte
  d'abord, comme ça on a un suivi » ; « un compte Vinted par compte VRM : si ce compte Vinted est connecté sur VRM, il ne peut pas
  être utilisé par un autre compte VRM — quelqu'un ne peut pas créer plein de comptes à la suite pour les abonnements gratuits ».
- Question : « un abonné à 9,99 qui prend les 3 jours d'essai de 19,99, comment ça se passe s'il veut revenir après ? »
- Aucun nouveau réglage de durée : l'essai reste de 3 jours (`ESSAI_JOURS`).

## Ce qui est fait

### 1. Page d'accueil (`src/Accueil.jsx`)
- Section « Regarde VRM travailler » (`src/accueil/Demonstration.jsx`, chargée à la demande quand elle approche) : 5 scènes
  animées en données d'EXEMPLE (dites « Données d'exemple ») : dressing lu, chiffres calculés, republication dans l'ordre
  coffre → brouillon → suppression → en ligne, messages aux favoris, bordereaux tamponnés du N°. Onglets accessibles (flèches),
  avance seule seulement visible et sans survol ; mouvement réduit ⇒ valeurs finales posées, rien n'avance.
- Les 3 étapes : 1 Crée ton compte (toujours d'abord), 2 Installe l'extension, 3 VRM fait le reste.
- Bouton « Installer l'extension » : la fiche du Chrome Web Store dès que `EXTENSION_STORE_URL` est posée
  (`src/extensionLien.js`), le zip d'ici là.
- Confiance (tes données, plafonds, arrêt au captcha) ; FAQ : ordinateur, après l'essai, sécurité ; lien vers le comparatif
  `/tarifs`. 5 langues (`src/i18n/langues/*-accueil.js`).
- Banc `scripts/bancs/accueil-demo.cjs` (390 tactile et 1512, clair et sombre, mouvement réduit).

### 2. Un compte Vinted = un compte VRM (porte des gestes, `api/_lib/offres-serveur.js`)
Trou mesuré sur main : la porte `mode=permis` ne regardait pas à qui appartient le compte Vinted, et les quotas du Gratuit
étaient comptés par compte VRM seulement (un nouveau compte VRM repartait de zéro). Corrigé :
- geste pour le compte Vinted d'un AUTRE compte VRM ⇒ 403 `compte-autre` (« Ce compte Vinted est déjà relié à un autre compte
  VRM : rien n'est parti. Écris au support si c'est le tien. »), Kops compris ; registre muet + abonnement obligatoire ⇒ 503 ;
- quotas du Gratuit comptés AUSSI sur le compte Vinted (propriétaire dérivé `sha256('vrm-quota:vinted:'+uid)`) : délier et
  relier ailleurs ne remet pas le mois à zéro ; le compteur Vinted est pris d'abord (refusé ⇒ celui du compte VRM intact) ;
- essai déjà pris par ce compte Vinted ailleurs ⇒ la règle hors essai s'applique à ses gestes.
- `scripts/audit-compte-vinted-unique.cjs` : 9 rouges sur main, 13 verts, `--prouve` 5/5.
- Reste : les lignes de CAPTURE brutes (Kops, V-Tools) écrites par l'extension ne sont pas encore confrontées au registre
  (seuls les gestes le sont). La carte « déjà relié à un autre compte VRM » existait (`src/AlerteDejaRelie.jsx`) ; elle est
  aussi sur « Premiers pas ».

### 3. Abonné Extension (9,99) qui essaie Tout VRM (19,99)
Avant : la route `essai-sans-carte` répondait « Tu es déjà abonné » ; et un essai n'aurait rien changé (l'abonnement passait
avant l'essai dans `planEffectif`). Maintenant (`api/_lib/plan-regle.js`, `offres-serveur.js`, `api/compte.js`) :
- l'abonné Extension en règle (`active`) a droit à SON essai (un par compte VRM, par adresse, par compte Vinted) ;
- pendant l'essai : droits Tout VRM, son abonnement Stripe ne bouge pas (aucun appel Stripe, rien prélevé) ;
- à la fin : retour SEUL à l'Extension ; l'essai ne monte jamais un autre plan (Tout VRM, Illimité, impayé, essai Stripe) ;
- monter pendant ou après : `mode=changer-plan`, prorata sur le MÊME abonnement (existait) ; Illimité : aucun essai (existait).
- `scripts/audit-essai-abonne.cjs` : 5 rouges sur main, 14 verts, `--prouve` 4/4.
- Pas fait ici : « ce qui a été capté pendant l'essai reste illisible après » et le rattrapage au début de l'essai (agent du
  rattrapage) ; les e-mails J+2/J+7 de l'agent lancement doivent ne pas dire « paie » à qui paie déjà 9,99.

### 4. Le parcours de démarrage (UN seul : Premiers pas + premiers gestes)
- Règle pure `src/parcoursEssai/regle.js` : compte (toujours 1re étape) · extension · dressing · numéros · bénéfice réel ·
  bordereau · republication · messages aux favoris. Coché SEULEMENT sur une donnée reçue ; « pas su » ≠ fait ; avant
  l'extension, les gestes Vinted « attendent ».
- Lectures `src/parcoursEssai/usePremiersGestes.js` (chemins de toujours, jamais `select=data` sur `main`).
- Dessin `src/parcoursEssai/PremiersGestes.jsx`, monté DANS `src/premiersPas/PremiersPas.jsx` (page et carte d'Aujourd'hui) :
  une progression unique, chaque geste dit ce qu'il débloque, « Ce que VRM a déjà fait pour toi » (nombres lus, « — » si pas
  su, temps = estimation dite « au moins » s'il manque une ligne), compte à rebours discret (« Essai : encore 2 j », puis en
  heures le dernier jour), petite fête sobre (le robot content, une ligne), une fois par étape.
- État au SERVEUR : `api/_lib/parcours-essai.js`, `GET/POST /api/compte?mode=parcours`, ligne `vrm_parcours` (liste fermée :
  `faits` = 1re date de chaque étape, jamais redatée ni future ; `fetes` ; `masque` ; `recapVu` seulement l'essai fini) ;
  clé de service, car le Gratuit ne peut plus écrire ses lignes. Aucun droit n'en dépend. « Masquer » (son toucher) range
  `masque` ; masqué ailleurs ⇒ la carte ne revient pas.
- `scripts/audit-parcours-essai.cjs` : 32 verts, `--prouve` 9/9.

### 5. Fin d'essai
- `FinEssai` (même fichier), monté sur Aujourd'hui : quand le SERVEUR dit l'essai fini et que le plan servi est Gratuit ou
  Extension, UNE fois (`recapVu`) : ce que VRM a fait (comptes seulement, aucun montant), « Tu restes sur Gratuit : rien n'est
  supprimé » (ou « Tu retrouves ton offre Extension »), un bouton plein « Choisir mon offre » (l'écran des offres de toujours,
  `ouvrirOffres('pro')` ; payer reste son toucher), « Rester sur Gratuit ».
- Banc `scripts/bancs/parcours-essai.cjs` : A compte neuf · B données reçues · C pas su · F fin d'essai une fois · P paiement simulé.

## Pour la suite
- Extension : le panneau doit dire `raison: 'compte-autre'` avec le geste (support) — agent du train d'extension prévenu,
  aucune version d'extension dans ce lot.
- Le tutoriel du panneau (branche `claude/ext-accueil-23dec`) et `src/parcoursNouveau/` restent les entrées « installer » ;
  ils mènent à « Premiers pas », qui porte maintenant tout le parcours.

## Suite du 23 déc. au soir

- **Une seule fête** quand plusieurs étapes sont prouvées d'un coup (première lecture) : le serveur accepte `fetes: [...]`, toutes rangées « vues » ensemble ; la fête reste 7 s à l'écran (`LigneFete`). Audit P5, banc B5.
- **Prix et noms des offres LUS du catalogue** (demande du coordinateur) : l'accueil lit `PRIX_*_MOIS` (src/accueil-reglages.js ← api/_lib/plan-offres.js) et `tr('offres.nom.*')` ; la fin d'essai dit « Garder {nom} » / « Tu restes sur {nom} » avec le nom du catalogue. `scripts/audit-accueil-catalogue.cjs` (6 verts, `--prouve` 4/4) rougit sur un prix écrit en dur ou divergent, ou un nom d'offre recopié dans la fin d'essai. La grille 9,99 / 19,99 / 24,99 (« Essentiel », « Bientôt ») arrive par la branche du catalogue (train 6 / offres-detail) : rien à changer ici quand elle fusionne.
- **Visuel de l'accueil** : gelé, il sera repris sur la nouvelle direction (coordinateur, 23 déc.) ; structure, textes, parcours et logique gardés.
- **Captures** : le banc parcours-essai rend le dessin ACTUEL (sombre d'abord, `vrm_banc_dom_ancien` retiré par `_ux-harnais.cjs`) et range la feuille « compte relié » comme déjà vue.
