# 1er déc. 2026 · Lot D — Avis de vrais clients (`claude/avis-clients`)

Julien (validé le 1er déc.) : après 30 jours d'abonnement, UNE question « Tu recommanderais VRM ? 0–10 » + un champ libre
facultatif, une seule fois (et « plus tard » une fois) ; une case « J'accepte que mon avis soit affiché avec mon
prénom » ; un écran du propriétaire qui liste les avis et lui fait choisir ceux de la page d'accueil (jamais publié sans
l'accord du client ET le choix de Julien) ; isolement strict.

## Ce qui est fait
- **Serveur** `api/_lib/avis-clients.js` + `mode=avis` dans `api/compte.js` (aucune 13ᵉ fonction, aucune migration) :
  · l'avis vit dans la ligne `app_data` `avis_client` DU vendeur, écrite par le serveur au nom de SA session (un owner du
    corps ne décide rien), **scellée** (HMAC de la clé de service : une ligne posée à la main n'est ni listée ni publiée) ;
  · la question : abonnement `active`/`past_due` depuis 30 jours (fin de l'essai, sinon début, lus chez Stripe), jamais au
    propriétaire, jamais deux fois ; « plus tard » une fois ⇒ redemandée 7 jours après sans « plus tard » (« Non merci » la
    range) ; sans la case, le prénom n'est même pas rangé ;
  · `vue=tous` : la liste, propriétaire seul (403) ; `action: publier` exige l'accord ; le choix vit dans la ligne
    `avis_publies` du PROPRIÉTAIRE ;
  · `vue=publics` SANS session : seulement CHOISI ET accepté ET scellé — prénom, note, texte, mois ; ni identifiant, ni
    e-mail, ni date précise ; cache 5 min. **Pour la page d'accueil (agent accueil-public)** : `GET /api/compte?mode=avis&vue=publics`
    ⇒ `{ ok, avis: [{ prenom, note, texte, mois }] }`.
  · « Mon avis » : `retirer-accord` (l'avis quitte l'accueil aussitôt), `supprimer`.
- **App** (`src/avisClients/`, chargé à la demande) : la carte d'Aujourd'hui en bas (11 boutons 0–10, 44 px, champ, la case
  et le prénom pré-rempli seulement si cochée, « Envoyer », « Merci ») ; Paramètres → Aide « Mon avis sur VRM » (vendeurs),
  « Avis des clients » (propriétaire : NPS, chaque avis, « Afficher sur la page d'accueil » seulement avec l'accord).
- 5 langues (`avis.*`), Quoi de neuf `avis-clients`.

## Preuves
- `node scripts/audit-avis-clients.cjs` : 36 verts (exécute `api/compte.js`, fausse base, faux Stripe) ; `--prouve` 9/9
  (sceau ignoré ×2, publier sans accord, accueil sans choix, liste ouverte, question dès le 1er jour, deux « plus tard »,
  essai compté, prénom rangé sans accord).
- Banc `scripts/bancs/avis-clients.cjs` : **22 verts, 0 rouge** (390 clair/sombre, 1512 ; propriétaire 390 et 1512 sombre, panneau VISIBLE). Captures regardées.

## ÉTAT À LA REPRISE
- PR par REST, fusion selon la règle. Geste de Julien : aucun (les avis arrivent seuls après 30 jours d'abonnement payé).
