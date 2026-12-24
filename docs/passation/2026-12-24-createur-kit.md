# 24 déc. 2026 — « Que mon pote puisse comprendre absolument tout » : code au paiement, kit créateur, visite

Branche `claude/createur-kit-24dec` (depuis `claude/train-app-7-23dec`). Demande de Julien du 23 déc. à 15 h 18. Les trois
restes de `2026-12-23-affiliation.md` (« Ce qui reste »), sans aucune fonction `api/` ajoutée (12), sans argent bougé.

## 1. « J'ai un code » au paiement

- Le champ du paiement (CaseCgv `avecCode` : Réglages → Abonnement, offres, porte) dit maintenant **« J'ai un code »** et
  prend les DEUX sortes : code créateur (LEO, sous-code LEO-TIKTOK, alias) et code de parrainage (8 signes).
- Pendant la frappe (0,45 s après la dernière touche), le serveur dit ce qu'est le code : route **existante**
  `GET /api/compte?mode=affiliation&quoi=code&c=` (publique, `resoudreCode`) ⇒ « Code de Leo reconnu : présenté au
  paiement. », « Code de parrainage reconnu… », « Ce code n'existe pas. », ou « Pas vérifié pour l'instant : il le sera
  au paiement. » (« pas su » n'est jamais « oui »).
- Au toucher « S'abonner » (`ouvrirStripe` → `presenterCode`, `src/abonnement/codePaiement.js`) : la sorte choisit SA
  route **existante** de rattachement (`mode=partenaire` ou `mode=parrainage`, action `rattacher`, SESSION ; toutes les
  règles côté serveur : 30 jours, premier abonnement, pas soi-même, Vinted déjà vu…).
  - rattaché ⇒ le prix est relu (`vrm-abonnement-relire`, piège légal n° 5) et c'est le toucher suivant qui paie ;
  - déjà rattaché (`deja-rattache`, `deja-parraine`, `deja-partenaire`) ⇒ le prix affiché est déjà le bon, il paie ;
  - inconnu / pas vérifié ⇒ AUCUNE écriture, Stripe pas ouvert ; chaque refus serveur a SA phrase en 5 langues
    (`paiement.code.refus.<raison>`), avec le geste (« Efface-le pour payer sans. »).

## 2. Le kit créateur (page privée `/pa/<jeton>`, `src/VuePartenaire.jsx`)

`src/affiliation/KitCreateur.jsx` : le QR du lien dessiné dans la page (`src/qr/QrLien.jsx`, qrcode-generator déjà présent,
désormais UNE pièce partagée avec Parrainage), « Télécharger le QR » (PNG 1024 px dessiné sur un canvas local,
`VRM-QR-<code>.png`), trois textes prêts à coller (story, publication, message à un ami) avec SON lien, SON code et la
mention « Collaboration commerciale » / « lien partenaire » (loi du 9 juin 2023). Aucune requête hors de VRM.

## 3. La visite de sa page

5 étapes (Ton lien · Ton kit · Tes chiffres · Ton argent · Ton IBAN), la bulle de VRM (`src/VisiteBulles.jsx`, nouveau
mode `pageLongue` : compter et chercher les étapes ne fait plus défiler, l'étape montrée est amenée au milieu, la bulle
suit le défilement). Une seule fois sur ce navigateur (`vrm_pp_visite`), refermable (Passer, Échap, toucher dehors),
« Revoir la visite » en bas de page. L'IBAN reste masqué (4 derniers signes, jamais `iban-voir`).

## Preuves

| contrôle | résultat |
|---|---|
| `node scripts/audit-code-paiement.cjs` (règle exécutée contre un faux serveur + sources) | 29/0 |
| `node scripts/audit-code-paiement.cjs --prouve` | 9/9 mutations attrapées |
| `node scripts/bancs/createur-kit.cjs` (rendu 390 / 1512, clair / sombre ; QR relu par jsQR) | voir le récit de la session |
| audits voisins : partenaires-consentement 42/0, prix-avant-paiement, quoi-de-neuf, fonctions-api, studio, garde-ecrans, guides-premiere-fois, parrainage-22dec, politique-hotes, traduction-appels | verts |
| audit-article-pas-paire | 1 rouge D'AVANT (`src/ConfigurationDepart.jsx:238`, pas touché ici) |

Geste de Julien : aucun (la 072 et `AFFILIATION_IBAN_CLE` restent ceux de `2026-12-23-affiliation.md`).
