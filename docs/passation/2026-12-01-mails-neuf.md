# 1er décembre 2026 — e-mails « neuf » : trois directions riches + série « inscrit sans abonnement » (lot `mails-neuf`)

## ÉTAT (1er déc. soir)

- **Julien a choisi C « App »** (« celui tout à droite, j'aime bien ») : posée sur le GABARIT UNIQUE (`api/_lib/mail-verre.js`,
  `mail-gabarit.js`, `scripts/modeles-email.cjs`) pour TOUS les e-mails — règle dans DESIGN.md §8. Visuels de production :
  `public/mails/v-*.jpg` (bandeaux graphite 600 × 300) et `public/mails/ch-*.jpg` (chapitres 520 × 260), logo
  `public/mails/vrm-mot-blanc.png`. Chaque e-mail choisit son écran (`visuel`, `chapitres` : MODELES de cycle-mails.js,
  relances-essai, preuve, suppression…) ; de vrais chiffres ou un code ⇒ un écran en HTML.
- Puis « trop de texte » : phrase ≤ 10 mots, code seul en deux groupes (« 482 913 », copie « 482913 » ; Go
  `slice`, repli d'un bloc), pied ≤ 2 lignes en 13 px, chapitres 3 + 6 mots — tenu par `audit-emails-beaux` B10 et
  `audit-modeles-email` (mutations).
- Fusion par la PR #1594 (`claude/mails-cycle`). Aperçus et PDF : `node scripts/mails-neuf/tous.cjs --sortie <dossier> --sombre`.
- La série « inscrit sans abonnement » reste ÉTEINTE (`RELANCES_INSCRITS` non posé). Aucun e-mail réel envoyé.

## Gestes de Julien (mis à jour)

1. Vercel : `STRIPE_SECRET_KEY` (sans elle : ni rappel de prélèvement, ni relance de paiement, ni lien Stripe).
2. Stripe → Webhooks : cocher `invoice.payment_failed` ; Stripe → E-mails clients : couper ceux que VRM envoie.
3. Supabase → Authentication → Emails : RECOLLER les 6 modèles et leurs sujets (`supabase/templates/*.html`,
   `sujets.json`) — nouvelle forme C — puis onglet « Security » : allumer et recoller les 6 notifications.
4. Remplir `public/legal/editeur.js` (mentions au pied, paiement ouvert).
5. Si la série « inscrits » est voulue : poser `RELANCES_INSCRITS=1` sur Vercel.

Branche `claude/mails-neuf` (depuis `claude/mails-cycle`, PR #1594). Aucun e-mail réel envoyé, aucune écriture en base.

## Les trois directions (générateurs : `scripts/mails-neuf/`)

- **A « Nike »** : fond blanc, titres noirs énormes en capitales serrées, images bord à bord en studio gris (téléphone,
  étagère de boîtes sous leur N°, colis, carte), blocs alternés, bouton pilule noir, fermeture sur une bande noire.
- **B « Airbnb »** : aéré, grandes cartes arrondies (20–24), illustrations douces sur vert pâle de l'app, grille 2×2
  « ce que VRM fait pour toi », bouton noir arrondi ; sombre aux couleurs de l'app (bouton vert `#5BD68F`).
- **C « App »** : story produit ; haut graphite `#22262B` (bouton vert), trois écrans de l'app en perspective posés sur
  la couture graphite → blanc, puis des chapitres blancs d'un écran net chacun.

Chaque direction : fin d'essai J-3, paiement refusé, inscrit J+1. Images : `public/mails/neuf/` (rendus HTML/CSS/SVG à
2x par `rendre.cjs`, toutes < 150 Ko, aucune photo réelle), textes alternatifs, logo en texte si bloqué.
Régénérer : `node scripts/mails-neuf/rendre.cjs` puis `node scripts/mails-neuf/mails.mjs --sortie <dossier> --captures`
(`--base https://vrm.center/mails/neuf/` pour les vraies adresses). Les chiffres « 7 ventes / 412 € » et « Visa •••• 4242 »
des maquettes sont des exemples : l'e-mail réel porte ceux lus (`calculerBilan`, `carteDe`) ou n'a pas le bloc.

## La série « inscrit sans abonnement » (`api/_lib/inscrits-mails.js`)

Mesuré : le cycle ne voit que les comptes qui ont une ligne `abonnements` ; l'essai fini sans paiement a déjà J0 / J+3 /
J+10 (« dernier rappel ») ; un compte créé qui n'a JAMAIS démarré d'essai ne recevait rien. Ajouté pour eux (jours de
Paris depuis la création, au plus un par jour) :

| clé | fenêtre | sujet | seulement si |
|---|---|---|---|
| `ins-j1` | J+1–2 | Branche ton premier compte en 2 minutes | aucun compte Vinted relié (lu) |
| `ins-j3` | J+3–5 | Ce que VRM a trouvé pour toi | chiffres SÛRS (`chiffresSurs`) |
| `ins-j7` | J+7–10 | 7 jours offerts, sans engagement | essai encore offert (lu dans `essais_gratuits`) |
| `ins-j14` | J+14–20 | Tes données t'attendent | un compte Vinted relié (lu) |
| `ins-j30` | J+30–45 | Un dernier mot | — (puis plus rien) |

Jamais à un compte qui a une ligne `abonnements` (liste lue d'abord, ligne relue avant l'envoi ; pas su ⇒ rien) ; une
clé par compte et par étape dans le registre `cycle_mails` (`envoyerCycle`) ; désinscription en un clic + List-Unsubscribe ;
ni propriétaire ni adresse non confirmée. **Éteint** tant que `RELANCES_INSCRITS=1` n'est pas posé sur Vercel.
Textes : `mail-textes-cycle.js` (`n1`…`n30`, 5 langues). Audit : `scripts/audit-inscrits-mails.cjs` (N1–N7, 10 mutations).

Note : `audit-emails-beaux.cjs` est rouge (70) sur `claude/mails-cycle` AVANT ce lot (pied en cours) — inchangé ici.
