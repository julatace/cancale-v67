# Vestiaire · J'aime : messages et offre aux personnes qui ont aimé — extension 5.459.0 (28 nov. 2026)

Julien (28 nov.) : « fais-le toi-même dans l'extension », « fais pareil que pour Vinted ». Spécification mesurée sur son
compte : `2026-11-28-vestiaire-favoris-protocole.md` (routes, formes, ordre ; aucune valeur réelle). Ajout du même jour :
« Leur écrire » des intéressés Leboncoin respecte la liste d'exclusion `vrm_crm_exclus`.

Consigne du coordinateur : une autre personne travaille sur la partie Vinted de l'extension ⇒ **aucune ligne Vinted
modifiée** ; mon code vit dans des blocs Vestiaire à moi, les fichiers partagés n'ont reçu que des ajouts isolés.

## 1. Ce qui est livré

| où | quoi |
|---|---|
| `vc-inject.js` (page, monde MAIN) | bloc « 5.459 » : `noteStreamPage` (la clé `api_key`, la connexion `connection_id`, le client `x-stream-client` lus sur les requêtes Stream DE LA PAGE, en mémoire) ; `lireClocheFav` (cloche `notification-feed/v2`, pages de 60, cartes `custom_community` ⇒ `{acheteur}-{produit}` + pseudo libellé + photo) ; `envoyerAUnAime` (channel → token → query watch → query messages → read → ≥ 7 s → message ; offre : conditions → active-negotiation → ≥ 3,4 s → negotiations) ; `verifVisibleVc` (vérification anti-robot visible ⇒ rien ne part). Deux appels ajoutés dans les enveloppes fetch/XHR (`noteStreamPage`). |
| `vc.js` (relais) | ordre `vcFav` (lire / envoi) et réponse `vcfavresultat`, liste blanche (mots, identifiants, nombres, booléens). |
| `background.js` | bloc « 5.459 » : `vcFavPanneau` (compte de l'onglet), `listeVcFav`, `lireClocheVcFav` (budget de lecture), `enregistrerReglagesVcFav`, `envoyerVcFav` (SON clic + `confirme`, seulement des cochables de la liste lue < 30 min), `deroulerVcFav` (une personne à la fois), `arreterVcFav`, reprise au réveil `vrm-offres` (écoute d'alarme à part). Une ligne de routage dans `onMessage`. |
| `vc-favoris-panneau.js` (nouveau) | le tableau « Vestiaire · J'aime » (classes du tableau Favoris Vinted) : photo, article, prix, acheteur, aimé le, état + raison ; segments ; « Relire la cloche » ; Réglages (versions, offre %, rythme) ; « Envoyer à N » ⇒ récapitulatif ⇒ « Confirmer l'envoi » ; progression, « Tout arrêter ». |
| `vrm-badge.js` | 2 lignes : l'onglet Favoris sur Vestiaire appelle `VRM_VC_FAV.html` ; (Leboncoin) la rangée d'un intéressé exclu est grisée et dit pourquoi. |
| `vrm-ui.js` | les textes `vf_*` (5 langues), `li_exclu`, `li_exclu_pas_su`. |
| `lbc-inject.js` / `lbc-relay.js` | l'identifiant de la personne d'une conversation (`partenaireFilLbc` : `conversationContext.partnerId` de CE fil, sinon l'auteur unique qui n'est pas toi) — pour la liste d'exclusion SEULEMENT, gardé dans CE navigateur (`vrmLbcPartenaires`), jamais en base, jamais un nom. |
| `background.js` (Leboncoin) | `exclusLbcInteresses` / `exclusionLbc` : panneau (rangée « exclu » / « pas identifié »), `ecrireInteressesLbc` (exclu ou liste illisible ⇒ rien ne part), `deroulerInteressesLbc` (relu avant chaque message). |
| app | `EXT_CAPACITES.vcfavmessages = '5.459.0'` (`envoyerVcFav`), « Leur écrire dans l'extension » sous « Ont aimé tes articles » (`src/AimesVestiaire.jsx`, `BoutonExtension` page favoris, site vestiaire), Quoi de neuf. |

## 2. Les règles tenues

- **Rien sans SON clic** : la liste et la cloche ne font que lire ; l'envoi exige la confirmation et des personnes cochables de la liste lue il y a moins de 30 min.
- **Identité** : la personne = `{acheteur}-{produit}` (l'identifiant de conversation de la cloche) ; le pseudo n'est qu'un libellé ; vérifié par `data.id` du `POST /chat/channel/`.
- **Écartés** : article plus en vente ou d'un autre compte, exclu (`vrm_crm_exclus`, site vestiaire), liste d'exclusion illisible (personne n'est cochable), déjà contacté (ce Chrome, ou un message du vendeur dans le fil relu), bloqué (`globalBlock`/`channelBlock`).
- **L'offre** : % réglé du prix lu, remontée au plancher (prix mini, sinon achat + 10 %, `plancherPourGarde`), plancher pas su (N° porté par deux fiches) ⇒ pas d'offre ; bornée par `minOffer`/`maxOffer` LUS ; maxOffer sous le plancher ⇒ pas d'offre ; négociation en cours ⇒ pas d'offre ; entière (`offerInWholeNumber`). Texte qui annonce l'offre (`annonceOffreFavori`, la règle Vinted) ⇒ offre AVANT, message seulement si Vestiaire l'a renvoyée.
- **Garde-fous** : compte de l'onglet = vendeur (fond ET page), une requête à la fois, Tout arrêter, porte des favoris (15/h), sécurité du compte, 50 actions/h (réserve 5 ; message + offre réservés d'avance, rendus si rien ne part), 40–90 s au hasard entre deux (« Plus prudent » 2–4 min), jamais deux fois le même écart, ≥ 7 s avant le message, ≥ 3,4 s avant l'offre, vérification visible / défi / 401 / 403 / 429 / réseau ⇒ arrêt (pause 30 min), une fois par personne (posé avant l'envoi), journal (`vc:{compte}`, « favori »).
- **Pas d'onglet de travail voilé** : le mécanisme de Vinted est propre à Vinted (code de l'autre agent) ; l'envoi part de l'onglet vestiairecollective.com du compte (`ongletVestiaire`). Stream jamais vu dans l'onglet ⇒ rien ne part, « ouvre tes messages Vestiaire dans cet onglet ».

## 3. Preuves

- `scripts/audit-vc-favoris-messages.cjs` : 42 contrôles sur le VRAI vc-inject.js + vc.js + background.js devant une fausse Vestiaire et un faux Stream (V1–V9) ; `--prouve` : 20 mutations, toutes rouges. Rouge sur l'arbre d'avant (V0).
- `scripts/audit-lbc-interesses-exclus.cjs` (E1–E5) ; `--prouve` : 8 mutations.
- `scripts/bancs/panneau-vestiaire-jaime.cjs` : 50 verts à 1512 et 390, clair et sombre, captures regardées.
- `audit-lbc-vc-interesses` : L1 ajusté (l'identifiant sort sous `partenaire` seulement ; ni nom ni photo).
- Vinted inchangé : `audit-comme-bleam`, `favoris-liste`, `favoris-offres-irreprochable`, `onglet-travail`, `favoris-requetes-vintex`, banc `captcha-visible` verts.

## 4. Ce qui reste à essayer en vrai (Julien)

1. Installer 5.459.0 ; sur vestiairecollective.com, ouvrir **ses messages** une fois (Stream de la page), puis le panneau → Favoris → « Relire la cloche ».
2. Essayer UNE personne sans offre, regarder la conversation sur Vestiaire ; puis une avec offre.
3. Inconnues du protocole : la forme exacte de `negotiation-initial-conditions-view` (lue défensivement : `minOffer`/`maxOffer` en `{cents}`, `{amount}` ou nombre en euros ; sinon pas d'offre, dit) ; la durée de vie du jeton Stream (redemandé à chaque personne) ; une limite Vestiaire après N messages sans réponse.
4. Leboncoin : l'identifiant de la personne vient de `conversationContext.partnerId` (mesuré) ; une conversation jamais rouverte depuis la 5.459 n'a pas d'identifiant ⇒ si sa liste porte des comptes Leboncoin, elle est « pas identifiée » (rouvrir la conversation).
