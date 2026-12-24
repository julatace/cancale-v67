# 22 déc. 2026 — Le banc qualité de l'IA, côté serveur (« Tester l'IA »)

Julien a posé la clé Google `IA_EN_LIGNE_CLE` dans Vercel (Production, sensible). Personne ne la lit, une session non plus :
le banc (`scripts/ia-qualite/`, voir `2026-12-22-ia-qualite.md`) tourne donc EN PRODUCTION, déclenché par le propriétaire.
Branche `claude/ia-banc-prod-22dec` (sur `claude/ia-qualite-22dec`, elle-même sur `main` + ia-reponses, annonce-complete,
emails-ia).

## Ce qui est livré

| pièce | quoi |
|---|---|
| `POST /api/ai?mode=banc` (`api/ai.js`, `api/_lib/ia-banc.js`) | propriétaire seul (jeton prouvé + `proprietaireInstallation`, 403 sinon, rien lu) ; actions `etat`, `lancer`, `continuer`, `arreter` |
| modèles | `gemini-2.5-flash-lite`, `gemini-2.5-flash`, celui en service (`IA_EN_LIGNE_MODELE`) s'il est autre, et le « flash » le plus récent lu dans la LISTE OFFICIELLE (`GET /v1beta/models`, clé dans l'en-tête, `choisirFlashRecent`) ; liste illisible ⇒ dit, rien deviné |
| budget dur | 250 appels et 0,50 $ par lancement (`BANC`) ; avant chaque appel, sa borne haute doit tenir ; sinon arrêt « budget atteint », modèles « PAS PRÊT (incomplet) » ; coût compté = jetons RÉELS lus |
| découpage | morceaux de 45 s (+ un cas), position rangée après CHAQUE cas, verrou 130 s (> `maxDuration` 120 s de `api/ai.js`, `vercel.json`) ; l'Administration rappelle « continuer » |
| rapport | ligne `app_data` id `vrm_ia_banc` du PROPRIÉTAIRE (comparer-et-échanger `modifierLigneCas`) : verdict par modèle, cas dangereux et faux avec l'attendu, %, coût, appels ; `sansCle` sur tout ce qui sort ou s'écrit |
| porte des clients | `iaOuverteDe` (`api/_lib/ia-en-ligne.js`) : l'IA en ligne (annonces, réponses) ET la lecture de secours des e-mails ne s'ouvrent à un client que si le modèle EN SERVICE a un verdict PRÊT, réel, complet, avec l'empreinte des consignes du jour (`EMPREINTE_CONSIGNES`) ; lu par `api/_lib/ia-ouverture.js` (mémoire 1 min) ; le propriétaire garde l'accès ; l'état dit `actif: false` |
| clé | lue UNE fois : `cleIaEnLigne()` dans `api/_lib/ia-en-ligne.js` ; `api/ai.js`, `api/email-inbound.js`, l'Administration passent par là (`audit-ia-sans-cle` §E durci) |
| Gemini 3 | `thinkingLevel: 'minimal'` au lieu de `thinkingBudget: 0` (refusé par la 3) — **non vérifié contre la vraie API** : si Google refuse, le banc le dira (pannes ⇒ PAS PRÊT) |
| Administration | `src/admin/BlocBancIa.jsx` dans `TableauProprietaire` : « Tester l'IA », avancement, rapport ; rien pour un autre compte |
| audits / bancs | `scripts/audit-ia-banc-prod.cjs` (57 contrôles, 10/10 mutations rouges) ; `scripts/bancs/ia-banc-admin.cjs` (vraie route du banc + faux Gemini HTTP `scripts/ia-qualite/faux-gemini.cjs`, 390/1512, sombre/clair) |

## À savoir

- Nom du modèle « le plus récent » : ai.google.dev et la liste des modèles ne sont pas joignables sans clé depuis la session :
  le nom est lu EN PRODUCTION au lancement (ce qui est la vraie vérification) ; le tarif connu de `gemini-3-flash-preview`
  (0,50 $ / 3,00 $) est un souvenir à revérifier ; un modèle sans tarif connu est compté au tarif plafond (1 $ / 6 $).
- Le propriétaire peut, de sa session, écrire sa propre ligne `vrm_ia_banc` (RLS) : il peut donc forcer un verdict. C'est lui.
- `audit-ia-sans-cle --mutation` : la mutation « confidentialité ne dit plus niveau payant » était déjà verte avant ce lot.

## Pour la production

Fusionner cette branche APRÈS (ou avec) `claude/ia-qualite-22dec` et les trois branches IA qu'elle porte. Puis Julien :
Réglages → Pilotage (Administration) → « Tester l'IA » → attendre la fin (quelques minutes, page ouverte ; sinon
« Continuer ») → lire le rapport. PRÊT pour `gemini-2.5-flash` (ou le modèle de `IA_EN_LIGNE_MODELE`) ⇒ l'IA en ligne
s'ouvre seule aux abonnés ; PAS PRÊT ⇒ elle reste fermée.
