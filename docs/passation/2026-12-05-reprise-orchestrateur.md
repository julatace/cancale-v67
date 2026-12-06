# 5 déc. 2026 (soir) — Reprise : tout ce que Julien a demandé, ce qui est fait, ce qui reste

Écrit à 3 % de limite par la session « Examen du projet » (orchestrateur, branche `claude/project-review-nsk5su`).
**La session suivante lit ce fichier EN ENTIER avant d'agir.** Rien ici n'est à re-négocier avec Julien.

## 0. Comment travailler avec Julien (ses mots, ses règles)
- Français simple, messages COURTS (il paie les jetons, il s'en plaint). Jamais parler de « passation » ni de fichiers internes.
- Ne jamais dire « ça marche » sans preuve (mesure en base, capture regardée, version servie vérifiée).
- Ordre permanent : « mets tout en ligne et fais tout parfaitement et finis le site, fais tout ».
- Il veut des **photos** pour juger (captures dans un artefact : images INTÉGRÉES en data URI, sinon Safari affiche « ? »).
- Il ne veut pas qu'on accuse Vintex ou Vinted : « juste ton extension » — on corrige NOTRE extension.

## 1. Les sessions filles (réutiliser, ne pas en créer de nouvelles)
Écrire par `mcp__claude-code-remote__send_message`, lire les réponses par `ReadNotifications`. Les filles ne fusionnent JAMAIS ; l'orchestrateur fusionne (vrai merge, après `git merge-tree --write-tree origin/main pN` propre et CI verte).

| fille | id | chantier en cours au 5 déc. 19 h 40 UTC |
|---|---|---|
| A1 | session_01VW8hY7TAt242Y5nERYxjJo | **#1777 extension 5.550.0** (favoris : « rien n'a été envoyé » alors que c'est parti). Conflit réglé, CI relancée. À FUSIONNER dès vert. |
| D1 | session_01VW8hYBk21ZdM5akgff6UsN | **#1778 (brouillon) extension 5.551.0** : nouvel affichage panneau / écran plein / fenêtre favoris (gris de l'app, segments, plus de noir ni de crème). Attend la fusion de #1777 pour : merge main, poser 5.551.0, régénérer le zip, sortir du brouillon. Avant/après : https://claude.ai/artifact/RFRcuQPQoWLyjGRnbX4CNK (images corrigées). **Prévenir D1 dès que #1777 est fusionnée.** |
| R7 | session_01VW8hY8uEKnLLaM5Ajh7ZxP | Série C CLOSE (mesure : le build découpe déjà les rendus depuis le 27 nov., `_sections-differees.cjs` ; C1 rendait plus lourd). Petite PR : retrait de l’outil C0, banc `decoupe-compta-roles` gardé. Fusionner quand c’est vert. |
| A3 | session_01VW8hYBfZ8gcXX6Y9ige9Dp | App plus rapide, feuille de style **lot B'** (validé) : règles CSS à clé large (balise, attribut, `*`), une famille par PR, preuve au pixel + cascade, mesure sur Ventes (style 4,7 s → 3,4 s visé), Ma journée intouchée. |
| A2 | session_01VW8hYAFQ3VRsRhWLYruoJn | Ligne « plateforme » sur Achats : montrer les captures à Julien AVANT de fusionner. |
| R6 | session_01VW8hY91iz92UoYQeh2Ycdm | repos (Admin lot 2 fusionné, #1771). |
| R8 | session_01VW8hY8zw7uPgMHTtgXdirL | repos (incident e-mails fusionné, #1772). |
| F8, R9, A4, A5, R1, R5, F9 | — | libres. |

Outil d'état : `bash /tmp/claude-0/s/242193238415/scratchpad/etat.sh N…` (peut avoir disparu avec le conteneur : sinon `gh api repos/julatace/cancale-v67/commits/<sha>/check-runs`). « Vitesse d'ouverture » est rouge partout et non bloquante.
Fusion : `gh api -X PUT repos/julatace/cancale-v67/pulls/N/merge -f merge_method=merge`.

## 2. Ce qui est FAIT ce 5 décembre
- Extension 5.547 (#1731), 5.548 (#1754), 5.549 (#1774, retour à la méthode Vintex pour les favoris, décision de Julien « fais comme Vintex ») fusionnées et servies ; 5.549 envoyée à Julien.
- Administration « comme un vrai SaaS » : lot 1 (#1769) et lot 2 (#1771, trafic de l'accueil et usage, anonymes) fusionnés.
- Messages : ligne plateforme (#1770). Découpe lot 1 (#1773), C0 (#1776). Feuille de style lot A, 562 règles mortes (#1775).
- **Incident e-mails** (« E-mails refusés en série », 2 287 refus 503, 24 notifications) : cause = #1711 exige l'authentification Gmail, l'ancien script n'en envoyait pas. Julien a recollé `scripts/gmail-forwarder.gs` à 18 h 31 UTC : plus aucun 503. #1772 fusionnée et déployée : une alerte par incident, plus de rafale.
- **Les 3 e-mails Vinted relayés par iCloud mis en quarantaine** : rattrapage appliqué en base le 5 déc. ~19 h 45 UTC (essai annulé d'abord : 3 cibles, 3 rendues, 1 adresse chacune ; puis appliqué : 3/3). Ils attendent Julien avec « Vérifié, c'est à moi » (sécurité voulue). **Le dire à Julien s'il ne l'a pas lu.**
- Suite e-mail à faire plus tard : à la prochaine quarantaine iCloud, lire `data->'authentification'` (forme seulement) pour trancher la cause (cas a : quel en-tête Authentication-Results ; cas b : signature Apple cassée) et le transmettre à R8.

## 3. Ce qui RESTE, dans l'ordre
1. FAIT : #1777 (5.550.0), #1778 (5.551.0, nouvel affichage) et #1779 (retrait outil C0) fusionnées ; 5.550 et 5.551 servies et livrées à Julien le 5 déc. ~20 h 35 UTC.
2. FAIT (voir 1).
3. Après que Julien a essayé 5.550 : lire en base (agrégats seulement) les compteurs `favori_*` de `panel_diag_capture` (`favori_forme_relecture_pas_trouve*`, `favori_req_pas_relu`, `favori_offre_ok`) ; s'il reste des « à vérifier », transmettre à A1.
4. R7 : fusionner sa PR de retrait de l’outil C0 (série C close).
5. FAIT : #1781 fusionnée ; chantier B' arrêté (A3 au repos).
6. A2 : montrer les captures Achats à Julien, puis fusionner.
7. Fin de chantier : une ligne chacune dans `CLAUDE.md` §9 (054 et 055 appliquées, correctif numérotation, admin lots 1-2, incident e-mails + rattrapage des 3 quarantaines, extension 5.549-5.551) ; CLAUDE.md < 60 Ko.

## 4. Questions posées à Julien, sans réponse
- Après Messages et Achats : **Stock ou Colis** ensuite pour la ligne plateforme ?
- Voit-il encore des **N° en rouge** dans Stock ?
- Lui rappeler comment couper les e-mails GitHub « run failed » : github.com → Settings → Notifications → System → Actions → décocher Email.
- E-mail « Essai VRM <code> » : c'est le bouton « Relier ma boîte » qui ouvre un mail vers sa propre adresse VRM ; facultatif.

## 5. Ce que Julien a demandé ce soir (mot pour mot, à ne pas oublier)
- « améliore un peu la fiabilité de l'extension » → 5.550 (A1).
- « le panneau d'affichage tout sur l'extension » + « les visuels de l'animation où les actions sont faites est pas ouf » → 5.551 (D1).
- « les envois aux favoris ont marché mais ça met que rien a été envoyé » → 5.550.
- Admin « comme un vrai SaaS » → lots 1-2 faits ; d'autres lots possibles, à proposer brièvement.
- Découpage de l'app (« oui ») et app plus rapide → R7, A3.

## 6. Règles qui ne bougent pas (rappel court ; tout est dans CLAUDE.md)
Base de prod en lecture seule, agrégats seulement ; aucune donnée réelle, aucun pseudo ni secret dans le dépôt (PUBLIC) ; jamais demander une clé dans le chat ; migrations/SQL appliqués seulement par l'orchestrateur après essai annulé ; 12 fonctions `api/` max ; tout texte visible par `tr()` (5 langues) + ligne dans `src/nouveautes.js` ; pas de modèle dans les commits ; design gris (#22262B / #2E3339 / #383E45 / #474E56), pas de noir hors pop-up, rouge = doublon de N° seulement, ni violet ni orange ; Ma journée intouchée ; favoris par les requêtes de la page vinted.fr (liste blanche, 20–60 s au hasard, plafonds, pause 403/429, arrêt au captcha, « envoyé » seulement relu).

## 7. Ajouts du 6 déc. (nuit)
- #1787 (CLAUDE.md §9) et #1788 (Achats, ligne plateforme, accord de Julien) FUSIONNÉES.
- Bug signalé par Julien, sur téléphone : « je ne peux pas remettre en liste une fois que j'ai mis l'autre option » (Achats, et peut-être ailleurs). Confié à **A2**, avec banc, PR et avant/après. Écran exact demandé à Julien.
- Demande de Julien : « réédite TOUS les paramètres, design plus clair, réorganise ». Confié à **A3** :
  1. inventaire ;
  2. nouvelle organisation ;
  3. ARTEFACT avant/après à montrer à Julien AVANT de coder ;
  4. puis les PR.
- « finir tout ce que tu avais fait » : il ne reste rien d'ouvert de la liste §3 hormis ces deux chantiers et les réponses de Julien (§4).

## 8. 6 déc. matin — ACCORD de Julien pour les deux (« fais les deux »)
**A FAIRE par l'orchestratrice (moi ou la suivante) :**
1. **FAIT — #1792 (A2, bug « liste » d'Achats) FUSIONNÉE le 6 déc. ~11 h 55 UTC (65b385c0), A2 au repos.** Accord donné par Julien.
   - Ce que fait la PR : un segmenté « Photos · Liste » en haut, et le défilement remis en haut à chaque changement.
   - Avant/après : https://claude.ai/artifact/TnhR9NJa5X7tnbChWLiekf
   - CI en cours au 6 déc. 9 h 45 UTC. Dès qu'elle est verte : merge-tree, fusion, puis `send_message` à A2 « fusionnée, repos ».
   - Rien à livrer côté extension.
2. **Paramètres (A3)** : accord donné, A3 code maintenant.
   - Proposition : 8 catégories, aucun réglage supprimé, 17 déplacés ou renommés.
   - Avant/après : https://claude.ai/artifact/KHSJGYwFF3rjLf5C6JJb2k
   - Détail : `docs/passation/2026-12-06-parametres-proposition.md` (branche claude/audit-site-3).
   - A3 envoie plusieurs PR petites. Pour chacune : vérifier la CI et la merge-tree, regarder les captures, puis fusionner. Si une PR change ce que Julien voit, lui envoyer le lien de captures en une ligne.
2b. A3 : une PR à la fois (pas d’empilement). #1801 = PR 1/4 (8 catégories, rangement seul) — **FUSIONNÉE le 6 déc. ~14 h 05 UTC (0bdee6e7)** ; A3 prévenu de pousser la PR 2, puis prévenir A3 qui pousse la PR 2 (libellés).
3. Après la dernière PR de Paramètres : une ligne dans CLAUDE.md §9, en restant sous 60 Ko. Ensuite, une PR de docs, à fusionner quand elle est verte.
- 6 déc. ~15 h 12 UTC : **#1810 = PR 2/4 (noms clairs, lignes courtes) FUSIONNÉE (34e293df)** ; captures https://claude.ai/artifact/F7cK7WqxvKaBgC9amiKDpE montrées à Julien. A3 lance la 3/4 (haut de page : carte du compte + « Tout va bien », « Au quotidien / Affichage / Plus rarement », « Bientôt » en une rangée).
- 6 déc. ~18 h 03 UTC : **#1812 = PR 3/4 (haut de page : carte du compte + « Tout va bien », « Au quotidien / Affichage / Plus rarement ») FUSIONNÉE (79626ce3)** ; captures https://claude.ai/artifact/UChCzUwkMrCEig2PpjZQ7a montrées à Julien. A3 lance la 4/4 (retrait du réglage mort `sombre`) avec la ligne CLAUDE.md §9 dans la même PR.
- 6 déc. ~18 h 05 UTC : **4/4 ANNULÉE** (décision orchestrateur, recommandation d'A3) : le réglage `sombre` n'est visible par personne (filtré dans catsV2), il ne sert plus qu'aux bancs de synchro de l'ancien DOM ; il part avec la dernière branche !designV2 (`src/designV2/reglage.js`). A3 ouvre une petite PR doc (constat + ligne CLAUDE.md §9) puis repos. Paramètres = TERMINÉ après cette PR doc.
