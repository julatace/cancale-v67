# 23 déc. 2026 — « Créer une annonce », des photos à la mise en ligne (lot article-pilote)

Branche `claude/article-pilote-23dec` (depuis `claude/train-app-7-23dec`). Demandes de Julien (relayées par le coordinateur) :
« on doit pouvoir intervenir à tout moment… l'IA continue son boulot comme si de rien n'était » ; « full auto, sauf pour le prix :
"Est-ce que tu es bien d'accord avec ces prix-là ?" » ; « au bout de 10-15 publications, demander au vendeur que VRM enlève cette
question » (12 accords d'affilée, décision relayée).

## Ce qui est fait
- **La question du prix** (`src/publier/prixAccord.js`, pur ; `src/enAttente/QuestionPrix.jsx`) : à l'étape Prix, un prix proposé
  par VRM (pas tapé par lui) sans SON « Oui » sur CE prix ⇒ « Tu es d'accord avec ce prix ? » (le prix en grand, d'où il vient,
  « Changer » qui ouvre la saisie ; « Oui, X € » est le seul plein du pied). Un oui vaut pour CE prix seulement (changé ⇒ redemandé).
  La vue « Prêt à publier » et « Créer » renvoient d'abord à la question tant qu'elle attend (`prixAttendOui`).
- **« Publier tout seul »** (réglage existant du 22 déc., par compte, ÉTEINT par défaut, `vrm_publier_reglages.seul`) :
  `decisionPublierSeul` rend `geste: 'prix'` tant qu'il n'a pas dit oui ⇒ RIEN n'est créé ni mis en file ; son « Oui » ⇒ création
  et file existante (FinPublication `auto`, plafonds de l'extension, captcha, compte de l'onglet inchangés). Une estimation de l'IA
  n'est publiable qu'avec son oui.
- **12 accords d'affilée** (`vrm_publier_reglages.accords`, synchronisé) ⇒ « Tu valides les prix de VRM à chaque fois. Ne plus te
  demander ? » UNE fois. Oui ⇒ `validerPrix: false` (Réglages → Mise en ligne → « Valider le prix », réversible) ; « Continuer à
  demander » ⇒ zéro. Un prix changé ⇒ zéro. Éteint : le prix proposé SÛR (ventes ou marge, pas « à vérifier ») est posé seul,
  jamais sous SON prix minimum ; noté au journal (`vrm_publier_seul_journal`, geste `prix`, `prixSeul`) et sur la fiche
  (`prixPar: 'vrm'`, « Prix posé par VRM : X € »). **Jamais l'achat + 10 %** (lot sans-achat-10 : prix minimum, sinon la règle générale de
  `src/gardePrix.js` — à brancher par l'intégration quand ce lot arrive ; aujourd'hui `plancherIci` lit le prix minimum de la saisie).
- **Intervenir à tout moment** : un champ qu'il a TOUCHÉ (même vidé) n'est plus jamais rempli par l'analyse, la vue autonome,
  « Compléter avec l'IA », le prix (`refRb.current.touches` ajouté à chaque garde) ; la réponse de l'IA calculée APRÈS sa saisie est
  ignorée pour ce champ. Le robot s'arrête sur le champ qu'il touche et repart seul quand il en sort ; l'analyse ne recommence pas.
- **Détourage local au choix** (`src/enAttente/detourParcours.js`) : interrupteur « Détourer les photos » aux photos ET pendant la
  lecture ; chaque photo détourée ICI (`detourerSurFond`, SON fond du Studio sinon blanc), l'original gardé ; éteint ⇒ originaux ;
  une ratée gardée telle quelle et dite. Ce qui part : les détourées si l'interrupteur est allumé.
- **Une génération par article** (porte des 10 annonces offertes, lot essentiel-leger) : un identifiant de brouillon (`bid`, gardé
  dans le brouillon) passé à `annonceEnLigneIci({ brouillon })` ⇒ `identiteArticle({ numero, brouillon })`.

- **eBay : le même module de prix** (fusion de `claude/ebay-publier-ia-23dec` ee40fbaefc) : `src/ebay/publierIa/prix.js`
  `prixProposeEbay` (le même `prixDepart` : ses ventes, sinon achat × sa marge ; jamais un prix demandé à l'IA) pose le prix dans un
  champ vide qu'il n'a pas touché ; `questionPrixEbay` : « Tu es d'accord avec ce prix ? » (aDemander), `sien` (tapé par lui),
  `poseSeul` (« Valider le prix » éteint, sûr, jamais sous le prix minimum), `sousPlancher` ; `publier` (Ebay.jsx) s'arrête avant
  « publish » tant que `prixBloque` ; « Ne plus te demander ? » après 12 accords (mêmes réglages que Vinted) ; journal au succès.
- **« Oui » refait la décision** « Publier tout seul » sur la fiche d'aujourd'hui (`deciderSeul`) ; une question du plan qu'il a
  réglée lui-même (marque, taille…) ne bloque plus (`questionOuverte`) ; un doute dit « Pas publié seul : confirme … ».
- Finitions d'audit : prix écrit une fois (« Changer » ouvre la saisie, « Oui, d’accord »), Où : une phrase commune en tête
  (« ailleurs, il manque … »), « Le compte », « Langue du site Vinted », « Vestiaire Collective », apostrophes ’.

## Preuves
- `scripts/audit-prix-accord.cjs` (A1–A7) vert ; `--prouve` : 9 mutations rougissent.
- `scripts/audit-publier-seul.cjs` mis à jour (S3 : sans oui ⇒ question ; oui périmé ; estimation) vert ; `--prouve` vert.
- `scripts/bancs/article-pilote.cjs` : H (génération TENUE — `/banc/ia-tenue` et le catalogue — détourage + titre/taille/description
  tapés pendant ; relâchée : ses champs gardés, le reste rempli, une seule génération), Q (question, rien créé sans oui, oui ⇒ créé et
  compté), N (11/12 accords, oui éteint, prix changé ⇒ zéro, « Oui » ⇒ créé ET en file, valider=0 ⇒ posé seul et dit) :
  47 verts / 0 rouge sur 390 clair, 1512 sombre IA, 390 sombre, 1512 clair IA, 360×780 ; captures regardées.
- `audit-prix-accord` A8 (eBay) + 4 mutations eBay.

## Pas fait / à suivre
- eBay : la publication eBay par l'IA est le lot `ebay-publier-ia` (agent a2bbe3b0dbbc4f64d) ; il réutilise `prixAccord.js`,
  `QuestionPrix.jsx` et le réglage commun `validerPrix`/`accords`.
- Rouge déjà sur la base : `audit-style-vintex` S4 (`src/admin/BlocExtension.jsx`, pas ce lot).
