# 14 déc. 2026 — Automatismes de l'extension : l'agent des favoris et les séries de messages

Branche `claude/ext-fix-favoris-14dec`. Sept défauts confirmés par l'audit des automatismes (lot « favoris »), corrigés du plus
grave au moins grave. **Aucun garde-fou retiré** : budget de lecture, compte de l'onglet, file Vinted, arrêt au captcha, pause
403/429, plafonds horaires, écarts tirés au hasard, « une fois par personne » restent tels quels. **Version de l'extension NON
montée** (l'intégration le fera, une seule fois).

Preuves : `scripts/audit-favoris-agent-famine.cjs` (la vraie route `api/compte.js?mode=favoris`, `--prouve` : rouge sur
origin/main + 9 mutations) et `scripts/audit-favoris-agent-fond.cjs` (le vrai `background.js` dans `_fond-vm.cjs`, la vraie étape
`lireNotifs` dans Chromium ; `AUDIT_BG=<avant>` rouge, `--prouve` : 13 mutations). Les deux sont lancés en CI par
`scripts/lancer-audits.cjs` (tous les `audit-*.cjs`).

## 1. L'agent ne relisait jamais la cloche lui-même (haute)
- **Avant** : seule une cloche ouverte (à la main, « Lire tous mes favoris ») remplissait l'archive. Un favori arrivé pendant
  une coupure n'était jamais vu ; le serveur répondait « veille » (« rien lu » pris pour « rien »), puis « trop ancien » à 72 h.
- **Après** : `clocheAgentSiDue` (dans `piloteFavorisTick`, après toutes les gardes) : toutes les 15 à 40 min au hasard, et au
  réveil (plus de 10 min sans tour), une lecture BORNÉE de la page des notifications (`lireClocheParPage(uid, { borne })` :
  45 s, 5 pages, arrêt à la 1ʳᵉ notification déjà archivée — `lireNotifs` reçoit `connus`/`maxPages`). Une cloche lue il y a
  moins de 15 min n'est pas relue. L'archive est lue projetée (date + 20 identifiants), jamais `select=data`.
  Serveur : la date de lecture est maintenant projetée (`SEL_FAVORIS` + `capturedAt`) ; archive et capture de plus de 2 h ⇒ état
  et demande `capture_ancienne` (au lieu de « veille ») ; aucune date lue ⇒ pas su ⇒ « veille ». Texte de l'écran : `tr()`,
  5 langues (`src/i18n/langues/*/agentFavoris14dec.js`).
- **Preuve** : fond A1–A7 (rouges sur origin/main : aucune lecture `lireNotifs`, la page lit les 8 pages) ; famine F3.

## 2. Famine : 5 favoris anciens écartés bloquaient tous les suivants (haute)
- **Avant** : un écarté (vendue, conversation existante…) n'allait qu'au journal ; il revenait en tête au tour suivant
  (`prets.slice(0,5)`), et le favori valide derrière n'était jamais examiné.
- **Après** : `g.auto.ecartes[item:personne]` (définitif : vendue, fermee, conversation_existante ; 45 min : en_pause, reservee,
  annonce_absente ; borné à 500, purgé à 72 h), lu par `trierFavorisAuto` ; la borne de 5 ne compte que les lectures de la
  boîte réellement faites.
- **Preuve** : famine F1a/F1b/F1c (origin/main : jamais posé, 15 lectures de boîte sur 3 tours).

## 3. Une coupure de plus de 3 min arrêtait les séries (moyenne)
- **Avant** : Vestiaire « J'aime », J'aime d'un article, intéressés Leboncoin : `finir('arret')` dès `prochain + 3 min`, même
  quand rien n'était en vol.
- **Après** : rien en vol ⇒ un écart NEUF tiré dans les mêmes bornes, la suite repart sous les mêmes gardes. En vol (Vestiaire :
  `VCF_FAITS[tête].etat === 'envoi'` ; J'aime/Leboncoin : une entrée `envoi` de cette série) ⇒ l'arrêt d'avant ; sur Vestiaire
  la personne passe « à vérifier ». (On n'a pas pris `f.suivi.enCours` : il reste posé après chaque envoi fini.)
- **Preuve** : fond B1–B4.

## 4. Deux refus passagers épuisaient le favori (moyenne)
- **Après** : `AUTO_ATTENTES` (onglet, compte absent/différent, plafond, extension, session, autorisation expirée) : rien d'écrit
  ⇒ aucun essai usé (`reprenable`, `terminerFile`, `ajouterAuto`) ; borné par les 72 h. Deux « article vendu » épuisent toujours.
- **Preuve** : famine F2 (4 contrôles). `audit-favoris-auto.cjs` §14 adapté : il jugeait l'ANCIENNE règle (« onglet deux fois ⇒
  laissé ») ; il juge maintenant la même règle « jamais de boucle » avec deux refus propres à l'article.

## 5. Un envoi AUTOMATIQUE « à vérifier » n'était jamais relu (moyenne)
- **Après** : `verifierFavorisAVerifier` ajoute les jobs `auto` incertains de la vue du compte de l'onglet (`jobsAutoAVerifier` :
  au plus toutes les 5 min, seulement si l'agent a tourné ici), sans exiger d'état de carte ; même suite (budget de lecture,
  délais, 5 relectures, `trancher`).
- **Preuve** : fond C1–C3.

## 6. `st.enCours` d'un worker tué bloquait la relecture pour toujours (moyenne)
- **Après** : remis à null quand la vue serveur est inactive ; la relecture ignore un `enCours` d'une série finie ou de plus de
  15 min (un envoi en cours de moins de 15 min la retient toujours).
- **Preuve** : fond D1–D4 (D4 exécute le vrai `tickFavorisCarte`).

## 7. Vestiaire : l'envoi en vol d'un worker mort marqué « Déjà contacté » (basse)
- **Après** : `etat === 'envoi'` ⇒ `incertain` (« Arrêté pendant l'envoi : regarde la conversation avant de recommencer. »),
  rien n'est renvoyé ; « Déjà contacté » reste pour envoyé / déjà / bloqué / offre.
- **Preuve** : fond E1–E2.

Note : les phrases des rangées de l'extension restent en français (l'extension n'a pas de table de langues ; seules celles de
l'app passent par `tr()`).

Geste de Julien : aucun avant l'intégration (qui montera la version de l'extension).
