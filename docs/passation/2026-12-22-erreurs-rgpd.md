# 22 déc. 2026 — Erreurs vues avant les clients, RGPD (export, suppression)

Branche `claude/erreurs-rgpd-22dec` (depuis `origin/main` 102877e1), poussée à chaque commit, **ni PR ni merge**.
Extension **5.748.0**. Rien écrit dans la base de production, aucun appel Stripe, aucune migration.

## 1. Connaître les bugs avant les clients

### Ce qui existait déjà (grep avant de coder)
- `src/plantages.js` (4 oct. → 16 nov.) : `window.error`, `unhandledrejection`, CSP, filets React (`GardeEcran`,
  `FiletSecondaire`, le dernier filet de `main.jsx`) notent un plantage nettoyé (`nettoyer`) dans `plantage_{empreinte}`
  (RLS, la ligne du vendeur), une fois par heure et par appareil, 20/h. Le propriétaire lit les types par compte
  (`mode=mesures&quoi=plantages*`, Sécurité des données) et la tuile « Plantages » d'Administration.
- L'extension : `noterDiag('promesse_non_attrapee')` — une ÉTIQUETTE, sans message ni pile, et rien pour `error`
  du service worker ni pour les scripts de page. « Envoyer un rapport » (`mode=rapport-extension`) : sur son clic.
- Trou trouvé : `FiletVoyant` (App.jsx) avait `componentDidCatch() {}` — une erreur du voyant disparaissait.
- Pas de plafond PAR VENDEUR ET PAR JOUR côté serveur (seulement par appareil), et le nettoyage du client n'était
  pas rejoué par le serveur (un pseudo Vinted cité dans un message passait : « reading 'julien' » < 24 lettres).

### Ce qui est ajouté
- **`api/_lib/journal-erreurs.js`**, route **`/api/compte?mode=erreurs`** (aucune nouvelle fonction : 12/12).
  - `POST` (SA session, l'identité vient du jeton) : jusqu'à 10 erreurs `{source, message, pile, version, ecran,
    navigateur}`. Le serveur **re-nettoie tout** : e-mail d'abord, puis SES pseudos Vinted (relus dans
    `vinted_accounts`) et la partie locale de son e-mail, jetons (JWT, `Bearer`, `…token=`), UUID et longs hex,
    TOUTE adresse (URL), toute valeur citée qui n'est pas un nom de propriété du code (lettres seules ≤ 24),
    montants, **tous les chiffres** (`#`). La pile : seulement NOTRE code, réduit à `fichier:ligne:colonne`
    (app : `vrm.center`/`localhost`, `/assets` ou `/src` ; extension : ses fichiers) ; version, écran, navigateur
    passent par une liste blanche.
  - **Signature** = origine + message nettoyé + fichier du premier cadre (sans ligne ni hachage du build) : une
    erreur sur trois déploiements = une entrée qui compte.
  - **Plafonds** par vendeur et par jour de Paris : 200 occurrences, 20 erreurs nouvelles ; 40 entrées gardées.
    Au-delà : 429, rien écrit. Lecture ratée (pseudos, ligne) : 503, rien écrit. Écriture par comparer-et-échanger
    sur `data.rev`.
  - Rangé dans `erreurs_journal_<uid>` (owner = le vendeur : il part avec son export et sa suppression).
  - `GET` : **le propriétaire seul** (`proprietaireInstallation`, pas su ⇒ 403). Regroupé par signature sur 14 jours :
    nombre, comptes touchés (un NOMBRE, jamais lesquels), première et dernière fois, versions, écrans, navigateurs.
  - **Jamais d'e-mail ni de notification** (Julien : le même e-mail 4–5 fois). Le module n'importe ni push ni mail.
- **App** : chaque plantage noté entre aussi dans la file `vrm_journal_erreurs_attente` (20 au plus) ; vidée avec le
  même minuteur que les plantages (`viderJournal`) : 200/429/400 ⇒ retirée, autre chose ⇒ gardée. `FiletVoyant` note.
- **Extension 5.748.0** : `self.addEventListener('error')` + `unhandledrejection` dans le service worker ;
  **`vrm-erreurs.js`** en tête des 13 scripts du monde isolé (jamais dans le monde de la page) : ne confie que les
  erreurs de NOTRE extension (`chrome.runtime.getURL('')`), 10 par page, sans l'adresse de la page. Le fond nettoie
  AVANT d'envoyer (`nettoyerErreurExt`, `pileErreurExt` : les cadres de CETTE extension, l'id d'une installation
  à la main changeant d'un ordinateur à l'autre), file `vrmJournalErreurs` dans `chrome.storage.local`, une même
  erreur une fois par heure, vidée au réveil (`lance('journalerreurs')`). Capacité `erreursjournal`.
- **Écran** : Réglages → Administration (TableauProprietaire), sous « Fiabilité » : **« Erreurs récentes »**
  (`src/composants/ErreursRecentes.jsx`), une rangée par erreur, « Où dans le code » replié, textes `er.*` en 5 langues
  (`src/i18n/langues/*/erreursRgpd.js`).

## 2. RGPD

### Ce qui existait déjà
- « Exporter mes données » (`mode=mes-donnees`, `api/_lib/export-rgpd.js`, 12 nov.) : toutes ses lignes `app_data`
  (paginées par `id=gt`, 25 par appel, une ligne trop grande en morceaux de 1,5 Mo), comptes de revente,
  abonnement, parrainage en nombres, signalements, adresses prouvées ; ouvert sans abonnement ; zip un dossier.
- « Supprimer mon compte » (`mode=supprimer`, 9 nov., grâce de 30 jours le 13 nov.) : Paramètres → Mon compte, en bas ;
  confirmation forte jugée par le serveur, abonnement résilié chez Stripe à la demande, effacement au cron à J+31
  (`effacerCompte`), compte de connexion en dernier, rejouable, échec nommé ; **factures Pro gardées 10 ans**
  (art. L123-22 du Code de commerce : pièces comptables conservées 10 ans) sous son identifiant, sans accès, purgées à
  l'échéance ; factures de l'abonnement chez Stripe ; journal neutre 3 ans ; politique §5 et §7.

### Ce qui est ajouté
- **Les PDF en entier** : l'export laissait les bordereaux, factures et pièces jointes (leur résumé seulement). Nouvelle
  étape `pieces` (`PIECES` : `harvest_*_label_*`, `email_bord_*`, `email_qpj_*`, `email_ipj_*`) : **une pièce lue par
  appel** (`limit=1`, jamais un lot de `data` lourdes), coupée en morceaux de `MORCEAU`, dans `pieces/` (le PDF en
  base64 dans le JSON). Les transactions brutes, HTML d'e-mails et relevés techniques restent en résumé. LISEZMOI le dit.
- **Deux contrôles de plus sur la suppression** (le comportement existait, il n'était pas tenu) : un jeton forgé au
  nom d'un autre ⇒ 401, rien touché ; l'identifiant d'un autre glissé dans le corps et l'adresse ⇒ c'est le compte du
  jeton qui est supprimé, l'autre intact.
- La ligne `erreurs_journal_*` part avec l'export et la suppression (c'est une ligne `app_data` du vendeur).

### Pas de migration
La suppression passe par la clé de service (lignes par `owner=eq.`, compte de connexion par l'API d'administration) :
rien à ajouter en base.

## Preuves
- `node scripts/audit-journal-erreurs.cjs` : **40 verts** (J1–J9). Sur `origin/main` : **17 rouges**.
  `--prouve` : 13 mutations (pseudo gardé, chiffres gardés, adresses gardées, pile tierce gardée, signature avec la
  ligne, plafond du jour, plafond des nouvelles, liste ouverte à tous, lecture ratée = vide, identité du corps crue,
  app 503 = envoyé, extension chiffres gardés, extension erreurs d'autres scripts) — toutes rouges.
  Il a trouvé deux défauts avant livraison : le pseudo retiré avant l'e-mail cassait la reconnaissance de l'e-mail,
  et `/assets/` d'une page tierce (vinted.fr) passait pour notre code.
- `node scripts/audit-export-rgpd.cjs` : 28 verts ; sur `origin/main` : 2 rouges (les PDF) ; `--prouve` 11/11
  (dont « PDF sautés », « PDF sans filtre owner », « PDF coupé sans reprise »).
- `node scripts/audit-supprimer-compte.cjs` : 41 OK ; les deux nouveaux contrôles sont verts aussi sur `origin/main`
  (le comportement existait) et **rouges** sur deux mutations faites à la main : `uid` de l'adresse cru
  (`gardesSuppression`), jeton décodé sans vérification (`utilisateurDe`).

## Limites
- Une erreur levée AVANT que l'app ait une session reste dans la file de l'appareil jusqu'à la connexion.
- Le nettoyage ne connaît que les pseudos Vinted (pas Leboncoin/Vestiaire/eBay) ; le reste est tenu par la règle
  générale (valeurs citées, chiffres, adresses, e-mails).
- Un vendeur sans abonnement envoie aussi ses erreurs (c'est l'outil qui tombe, pas un usage).
- Les PDF dans l'export : un gros vendeur télécharge plusieurs centaines de Mo (une pièce par appel ; c'est son geste).

## Gestes de Julien
- Installer l'extension **5.748.0** (le journal de l'extension ne part qu'à partir d'elle).
- Rien d'autre : aucune migration, aucune variable.
