# 11 déc. 2026 — Vestiaire : « absolument tout voir » (ext. 5.608.0)

Julien (11 déc.) : quand il est connecté sur Vestiaire Collective, il veut **tout voir** dans VRM : le robot doit dire
le compte, la photo de profil, toutes les infos du compte, les messages, les offres, les ventes (en cours, annulées) et
leurs bordereaux, les achats. Règle §2.11 : mêmes informations et mêmes gestes que sur Vinted.

Branche `claude/vestiaire-tout-11dec`, partie de #1979 (5.602.0) + `origin/main`. Extension **5.608.0** (5.603.0 à 5.607.0 sont
réservées par d’autres lots en cours : studio photo, train A, robot relié).

## 1. Mesure sur la vraie base (lecture seule, formes seulement)

Projections scalaires seulement (jamais `select=data` sur une ligne lourde). Aucune valeur réelle recopiée ici.

| ligne | présente ? | forme utile |
|---|---|---|
| `vc_session` | oui (1 compte, source `page`, lu le 11 déc.) | `{ id, at, comptes: { id: date } }` |
| `profils_sites` | **NON** | — (la photo n'a jamais été écrite) |
| `sante_sites.vestiaire[id]` | oui | `badge` (texte), `vendus` (nombre), `passRate` (nombre), `vacances` (oui/non), `objectifs{…}` |
| `vc_messages` | oui (121 conversations, lecture pas complète) | `compteurs[id].messages`, `conversations{}` |
| `vc_offres` | oui (2 offres, 28 nov.) | `offres{}` |
| `vc_ventes` | oui (4 ventes : 2 annulées, 1 finalisée, 1 « action à faire », toutes avec photo, 2 avec bordereau) | `ventes{productId: {etat, statutVc, etapesVc, sources, photo, bordereau}}` |
| `vc_label_{n}` | oui (2 PDF) | `{ b64, at }` |
| `vc_achats` | **NON** | — (jamais écrite) |

Appareils de Julien vus par la présence : 5.476 → 5.598 (la capacité photo de 5.586 était donc là : la panne venait de la
**forme** captée, pas de la version).

## 2. Les 9 points — ce qui est capté, ce qui est montré, la cause du manque

| # | point | capté avant | montré avant | cause mesurée | après (5.608.0) |
|---|---|---|---|---|---|
| 1 | Le robot dit le compte | oui (n° du compte, `vcMoi`) | **non** (« Allumé sur Vestiaire Collective. ») | `nomCompteCapte` n'avait **aucun cas Vestiaire** ; et le 1er bonjour (`capteIci`) partait **avant** que la page ait dit son compte : il consommait le bonjour des 4 h sans compte | « Allumé sur Vestiaire Collective · pseudo » (sinon « · n° … », jamais un nom deviné) ; sans compte, le robot redemande 3 fois (2 s) sans consommer le bonjour |
| 2 | Photo de profil | **non** | non | la page « Mes ventes » ne demande ni `users/me` ni `users/{id}` ; `__NEXT_DATA__` ne porte que l'id ; la photo n'arrive que par `seller/stats` (`userInfo.picture`, adresse **redimensionnée**) que la règle de 5.586 refusait | `seller/stats` lu (id = compte de l'onglet), adresse redimensionnée acceptée (hôte `images.vestiairecollective.com` seulement) ⇒ `profils_sites.vestiaire[id].photo` |
| 3 | Infos du compte | oui (`sante_sites`) | partiel (carte santé) | — | carte du compte : pseudo, photo, badge, articles vendus, conformité %, vacances |
| 4 | Messages reçus | oui (`vc_messages`) | oui (Messages) | — | sous le **pseudo** du compte (« Vestiaire · pseudo ») ; compteur non lus sur la carte du compte |
| 5 | Offres | oui (`vc_offres`) | oui (Messages → Offres) | — | compteur sur la carte du compte |
| 6 | Ventes | oui (`vc_ventes`) | oui (Ventes) | — | compteurs « en cours / annulées » sur la carte du compte ; la case « Annulées » comptait **0** (la preuve « vendue » écarte les annulées) : corrigé, une vente écrite par Vestiaire et annulée par SON mot entre dans « Annulées », jamais dans les vendues |
| 7 | Bordereaux des ventes | oui (`vc_label_*`, PDF) | oui (feuille Nouvelle vente, Ventes) | — | inchangé (vérifié au banc : « Imprimer le bordereau » actif) |
| 8 | Ventes : « En cours » et « Annulées » | — | **oui, déjà pour tous les sites** (En cours · Terminées · Annulées · Retours, `src/ventes/quatreCases.js`) | — | « Ventes annulées » de la carte ouvre Ventes → Annulées (Mes comptes passait le 2e argument nulle part) |
| 9 | Achats | **non** | non | la page « Mes achats » demande `apiv2…/ots/orders` ; `estListeAchats` ne la reconnaissait pas (mesuré : `meta.limit/offset/count` seulement — très probablement aucun achat sur ce compte) | `ots/orders` reconnue ; chaque achat garde sa photo (`imageUrl`, hôte Vestiaire seulement) ; le code de la page (« COMPLETED ») devient un mot (arrivé · annulé · en route) |

## 3. Ce qui a changé

- **Extension** (`vc-inject.js`, `vc.js`, `background.js`, `vrm-capte.js`) : `avatarVcDe` / `posterAvatarVc` / `pseudoVcDe`
  (pseudo public `username`, jamais un e-mail ni un prénom), `seller/stats`, `ots/orders`, `noterAvatarSite` range
  `{ photo, nom }` pour le **compte de l'onglet seulement** (une lecture ratée de `profils_sites` n'écrit rien),
  `nomCompteCapte` Vestiaire, `capteIci(…, essai)`. Aucune requête nouvelle vers Vestiaire : tout est lu dans ce que la
  page demande elle-même. Garde-fous inchangés.
- **App** : `src/vestiaire/compteVc.js` (règles pures), `src/vestiaire/CompteVestiaire.jsx` (la carte, dans Mes comptes →
  le compte Vestiaire), pseudo dans Mes comptes / Messages / Réglages du compte, photo dans Réglages du compte
  (`comptesVcLies`), « Ventes annulées » → Ventes → Annulées, mot de l'état d'un achat (`src/achats/AchatsSite.jsx`).
  Relecture du 11 déc. (coordination, « tout doit être parfait ») : la page du compte Vestiaire dit l'identité UNE fois
  (titre de la barre = le site, pseudo + photo en tête de carte), ses réglages en rangées (« Dans les totaux », « Ouvrir sur
  Vestiaire ») au lieu de la carte de Réglages qui répétait pseudo et photo, plus de « Ce compte » + Messages/Annonces (doublon
  de « Tout voir », où « Annonces » est ajoutée), et le retour dit « Comptes » (« Mes comptes » se coupait à 390 px, pour
  tous les sites). Le robot garde la même formule « Allumé sur {site} · {compte} » sur Vinted, Leboncoin et Vestiaire ;
  eBay n'a pas de robot (aucune page eBay lue par l'extension).
  Textes : `src/i18n/langues/*/vestiaireTout.js` (5 langues). Quoi de neuf : « Vestiaire : ton compte en entier ».
- Capacités : `vcprofil`, `vcachatsots`, `robotcompte` (5.608.0).

## 4. Preuves

- `node scripts/audit-vestiaire-tout.cjs` — 42 vérifications (lecteurs de page extraits tels quels, **vrai** `background.js`
  en vm, règles de l'app) ; `--mutations` : 14/14 tuées ; sur l'arbre d'avant (`origin/main`) : 16 rouges.
- `scripts/bancs/vestiaire-tout.cjs` — l'app entière, 390 tactile et 1512, clair et sombre, base inventée servie à la
  forme réelle : 92 verts (carte du compte, identité une fois, réglages en rangées, retour jamais coupé, Mes comptes, Ventes → Annulées, feuille Nouvelle vente avec bordereau,
  Messages, Achats avec photo et mot d'état).
- `scripts/bancs/extension-robot.cjs` R9 — le VRAI `vrm-capte.js` relié au VRAI fond sur une page Vestiaire : pseudo,
  sinon n° ; rouge sur l'extension d'avant.
- Audits voisins verts : coherence, extension-zip, traduction, quoi-de-neuf, identite, vestiaire-action-needed,
  marqueurs-conflit, avatars-sites, avatars-v4, fonctions-api, icones ; `npm run build`.

## 5. Ce qui n'est pas vérifié / reste impossible

- **Sur un vrai navigateur connecté à Vestiaire** : non vérifié (aucun accès). Que `seller/stats` soit bien demandé par la
  page de Julien est **mesuré par la forme** déjà vue dans `vc_brut_*`, pas par une capture en direct.
- **Achats** : la seule forme mesurée de `ots/orders` est vide (`meta` seulement). Les champs d'un achat (`imageUrl`,
  `brandName`, `productName`, `orderConfirmationDate`, `status`) viennent du schéma d'`ots`, pas d'un achat réel vu.
- Le contenu des offres et des messages n'a pas changé de forme (déjà montrés) ; seuls les compteurs et le pseudo sont neufs.
- Ouvrir le compte depuis Mes comptes passe par « Ouvrir » (clic droit / balayage de la rangée) : inchangé.

## 6. Geste de Julien

Installer l'extension **5.608.0**, puis sur Vestiaire ouvrir « Mes ventes » (ou sa page vendeur) et « Mes achats » une fois.
