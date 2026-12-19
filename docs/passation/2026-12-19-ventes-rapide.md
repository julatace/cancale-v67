# 19 déc. 2026 — Ventes qui s'ouvre vite (branche `claude/ventes-rapide-19dec`, PR #2300)

Demande : l'audit du 19 déc. (`2026-12-19-audit-complet.md`, PR #2286) mesurait Ventes à ~15 s à froid pour un
objectif de 3 s (job CI « Vitesse d'ouverture », `scripts/bancs/ouverture.cjs` scénario 11, non bloquant, rouge).
Rien d'une règle ni d'un chiffre affiché ne change.

## 1. Mesures d'avant (CI, job 155862747193, main du 19 déc.)

| ouverture | prêt | autre |
|---|---|---|
| à froid (4G lente 1,6 Mbit/s, CPU ×4) | **13 854 ms** | 1re peinture 720 ms ; **1 195 Ko de JS** avant prêt ; 13 tâches longues = 2 781 ms |
| cache chaud | 6 000 ms | copie d'écran à 939 ms |
| cache chaud (2e) | 5 568 ms | copie à 609 ms |

En local (machine surchargée, chiffres instables, seuls ceux de la CI comptent) : froid 17,8 s ; chaud 11,6 / 9,4 s ;
avec 4 000 ventes et 5 comptes (`BASE_VENTES=4000 BASE_COMPTES=5`) : froid 35 s, chaud 28 s.

## 2. Causes trouvées

1. **À froid, ce sont les octets.** Le morceau `App-*.js` pèse ~1,05 Mo gz (3,2 Mo brut), Comptabilité ~286 Ko gz :
   sur 200 Ko/s c'est 6 à 7 s de téléchargement avant même d'évaluer. 3 s à froid n'est **pas atteignable** sans
   découper `App.jsx` en profondeur (chantier à part, pas fait ici).
2. **À chaud, la chaîne de lectures est en cascade.** sonde propriétaire → sites → `vinted_accounts` → *long trou* →
   `main` (nuage) → `orders_sold` → le reste. `main` et les ventes ne partent qu'au montage d'`AppCoeur` (son effet
   appelle `cloudLoad`), donc APRÈS l'évaluation d'App (~3-5 s à CPU ×4). Le réseau attend le CPU.
3. **Le travail CPU est éparpillé** : rendu React et effets, mises en page forcées (titre, `data-v3-serre`, sondage
   `getAnimations`), une dizaine d'enveloppes de `window.fetch` empilées, un formateur `Intl` créé une fois. Aucune
   fonction chaude unique ; à 4 000 ventes, aucun coupable d'échelle confirmé.
4. **Règles serveur dans App** : `api/_lib` ≈ 214 Ko minifiés dans la fermeture d'App (estimation esbuild).
   `notif-redaction` est retenu par sa table de textes `TXT`, lue par `notif-belle` (`titreGroupe`/`corpsGroupe`,
   via `journalNotifs` et `PopEvenements`) — pas par `SORTES` (essai : rendre `SORTES` pur ne gagne rien, annulé).
   Gain possible ~10-15 Ko gz en rendant ces modules paresseux : **pas fait** (touche des écrans d'autres sessions).
   Mesure Rollup (`renderedLength`, avant minification, main du 19 déc.) : `App-*.js` = 6,36 Mo / 788 modules, dont
   `App.jsx` 1,83 Mo, le dictionnaire de démarrage 194 Ko et **`api/_lib` 501 Ko** (`notif-redaction` 66 Ko,
   `suivi-colis` 42, `vestiaire-regle` 38, `retrait-colis` 35, `transporteurs` 29, `depart-vente` 25, `notif-textes` 21,
   `colis-rappel-textes` 21) ; Comptabilité = 1,72 Mo (dont `Comptabilite.jsx` 1,12 Mo, `api/_lib` 66 Ko) ;
   l'entrée = 254 Ko (dont `lecturesAvance` 11 Ko non minifié).
5. Le dictionnaire français et les sections de Comptabilité sont déjà différés (sessions précédentes).

## 3. Ce qui est livré

### `src/lecturesAvance.js` (posé par `src/main.jsx`, audit `scripts/audit-lectures-avance.cjs`, 30 contrôles)
Les lectures `GET /rest/v1/` que l'écran a faites à ses **deux** dernières ouvertures repartent **dès l'entrée**
(avant qu'App soit téléchargé et évalué) ; quand l'app pose la MÊME demande, elle reçoit cette réponse une fois.
Le réseau n’attend plus le CPU.

Garde-fous (chacun prouvé par l'audit, et par mutation pour R1 et J1) :
- **Une lecture d'avance ratée ne compte pas** : 401, 500, réseau coupé ⇒ l'app refait SA lecture une fois (R1).
  « Pas su » reste « pas su », jamais `[]` ni 0 ; aucune écriture n'en dépend.
- Session strictement valable : jeton qui ne périme pas dans la minute, MFA passée (aal2 ou sans facteur), porte
  d'abonnement et compte déjà vus sur cet appareil ; sinon rien ne part (S1-S7).
- Même adresse + même `Authorization` + mêmes en-têtes (`apikey`, `Range`, `Prefer`, `Accept`…) ; un autre jeton,
  un autre `Range` ⇒ réseau (A1-A6).
- Une réponse sert **une fois**, au plus **15 s** ; toute écriture vers la base jette tout ; l'extension qui parle
  (`vrm:ext`) jette tout (J1-J5).
- Une lecture `no-store` (la ligne fraîche relue avant une écriture, `lireNuageComplet`) n'est jamais servie d'avance
  et jette celle d'avance de la même demande (J2b) ; une lecture annulable (`signal`) passe telle quelle.
- Une adresse qui porte une date ou un horodatage n'est ni apprise ni rejouée.
- Seules les lectures vues aux DEUX dernières ouvertures repartent (une lecture d'un seul jour ne coûte rien) ;
  le jeton n'est jamais rangé (L1-L5). Écrans hors de `/` (film, comptable, partenaire, aidant, tarifs, exemple) :
  rien n'est posé.
- `noterEcranPret` (`src/lecturesEcran.js`) ferme l'apprentissage.

Effet attendu : la **deuxième ouverture à chaud et les suivantes** (le geste quotidien). Elle ne change ni la
première ouverture (rien d'appris) ni le froid (octets), ni les comptes de lectures de `budget-vitesse`.

### `scripts/bancs/ouverture.cjs` (diagnostic, CI inchangée)
`BASE_VENTES` / `BASE_COMPTES` choisissent l'échelle ; `RESEAU_11=1` imprime chaque lecture avant « prêt »
(début → fin, adresse) pour voir la cascade.

## 4. Mesures d'après
Voir le corps de la PR #2300 (job « Vitesse d'ouverture » de la CI sur la branche).

## 5. Pas fait — pour la suite
- Découper `App.jsx` (seul levier pour le froid) : charger Ventes sans le reste d'App.
- Lancer `cloudLoad` (ligne `main`, ventes) depuis l'entrée sans dépendre de l'apprentissage, une fois la session
  vérifiée — c'est ce que fait `lecturesAvance` pour les ouvertures suivantes.
- Rendre paresseux `notif-belle` / `journalNotifs` / `PopEvenements` pour sortir `notif-redaction` du démarrage.
- Les budgets JS de démarrage relevés le 19 déc. ne sont **pas** abaissés (aucun octet retiré du démarrage ici ;
  `lecturesAvance` ajoute ~2 Ko à l'entrée).

Fichiers partagés touchés : `src/main.jsx` (une importation + un bloc avant l'aperçu), `src/lecturesEcran.js`
(une ligne dans `noterEcranPret`). Aucune rangée ni style de Ventes.
