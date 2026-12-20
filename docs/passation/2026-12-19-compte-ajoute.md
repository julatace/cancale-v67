# 19 déc. 2026 — « Compte ajouté » : l'animation (app + extension 5.723.0 `compteajoute`)

Branche `claude/compte-ajoute-anim-19dec`.

## La demande

Julien : « on fait comme Kops : si le compte Vinted n'est pas déjà connecté, il est ajouté à VRM ». Il veut une animation dans VRM
quand un compte est ajouté, dans deux cas :
- quand on est sur l'app ;
- quand l'extension capte un nouveau compte.

Puis il a précisé :
- la VRAIE photo de profil du compte, en grand, au centre ;
- l'initiale seulement sans photo, et elle doit être belle aussi ;
- jamais d'image floue : la plus grande taille connue.

Souk (« c'est un bot ») : pas de lecteur Souk ajouté. L'animation joue pour toute source qui écrit un compte, Souk compris le jour où il en écrira un.

## Par où un compte arrive (mesuré dans le code)

| source | écrit | l'app l'apprend par |
|---|---|---|
| extension, vinted.fr | `vinted_accounts` (`captureDomain`) | `fetchVintedAccounts` (relue sur `vrm:ext · maj · comptes`, au retour au premier plan, toutes les 2 min) |
| extension, Leboncoin | `app_data.lbc_accounts` | `useComptesAutresSites` |
| extension, Vestiaire | `app_data.vc_session` | `useComptesAutresSites` |
| eBay | registre OAuth de l'app | `useComptesAutresSites` |
| Kops / V-Tools (t1/t2/t3) | `harvest_{owner}_achats_tiers_t*` `comptes` | `lireComptesTiers` |
| ajout à la main | `vrm_comptes_ajoutes` | `useComptesAjoutes` (src/aDistance/AjoutCompte.jsx) |

## L'app — `src/compteAjoute/`

`regle.js` est pur :
- **Clé.** `site:id:X`, sinon `site:p:pseudo`. Pour Vinted, c'est le `vinted_user_id`, jamais l'`id` de la ligne.
- **Première lecture.** La première lecture d'une source est apprise EN SILENCE : rien au premier chargement, rien sur un nouvel appareil.
- **Ensuite.** Une clé nouvelle est montrée, sauf si elle porte une date de plus de 48 h.
- **Mémoire.** Une clé n'est jamais oubliée ; la mémoire est par compte VRM (`vrm_comptes_anim`, appareil).
- **Plusieurs comptes.** Plusieurs comptes d'un coup donnent UNE carte, avec 3 avatars au plus et « +N ».
- **Photo.** `meilleurePhotoVinted` prend `full_size_url`, sinon la plus grande vignette, sinon `url`. Pour Leboncoin et Vestiaire, la photo vient de `profils_sites`, sur un hôte vérifié.

`bus.js` : chaque lecture de liste (Vinted, Leboncoin, Vestiaire, eBay, outils, ajout à la main) appelle `annoncerComptes(source, liste)`.

`CompteAjoute.jsx` :
- **Attente.** Il attend 700 ms pour grouper.
- **Photos.** Il lit les photos par `lirePhotosComptesAjoutes`, une lecture projetée, jamais `select=data`. Il les précharge et les décode (1,5 s au plus), puis montre la carte.
- **La carte.**
  - Elle descend au centre du haut, sur un ressort, avec la photo de 88 px au centre.
  - On y voit le logo du site, l'anneau vert qui se dessine et la coche, puis le pseudo, la plateforme et la source.
  - Elle se referme seule en 4,6 s. Elle se met en pause au survol et se ferme au toucher.
- **Le reste de l'écran.** La zone ne prend aucun toucher.
- **Mouvement réduit.** Des fondus seulement.
- **Quand elle ne joue pas.** Elle ne joue pas en mode exemple, hors ligne, base injoignable, ni pendant Bienvenue, la visite ou le parcours.

Couleurs : uniquement `--n-*`. Le vert sert seulement au « fait ». Ni orange ni rouge.

Textes : `tr()` en 5 langues (`compteAjoute.*`). « Quoi de neuf » : `compte-ajoute-anim`.

La feuille « compte relié » du 8 nov. (`vrm_comptes_relies`) reste telle quelle. Pour un compte Vinted neuf, la carte (4,6 s, au-dessus) puis la feuille peuvent se suivre ; elles se complètent.

## L'extension — 5.723.0 (`compteajoute`, `noterComptesAjoutes`)

Ce que le fond note (`vrmComptesAjoutes`, 20 évènements au plus ; les clés déjà dites sont gardées dans `vrmComptesAjoutesDits`, 500 au plus, et ne reviennent jamais) :
- un compte Vinted à SA première écriture d'ici, s'il est ABSENT de `vinted_accounts` (`compteDejaDansVrm`, « pas su » ⇒ rien) ;
- un compte Leboncoin ou Vestiaire à sa première écriture ;
- un compte nouveau dans la ligne de Kops ou de V-Tools.

La photo : seulement ce que VRM a déjà lu (le profil Vinted, la plus grande ; `vrmAvatarsSites`), sans aucune requête au site.

Dans le panneau (`vrm-badge.js`, bloc `<compte-ajoute-panneau>`), c'est la même carte, montrée une fois puis marquée « vue ». Rien n'est montré après 24 h.

## Preuves

- `node scripts/audit-compte-ajoute.cjs` : exécute le vrai fond, 14 contrôles. Sur origin/main il est rouge (`noterComptesAjoutes` absente).
- `node scripts/bancs/compte-ajoute.cjs` : l'app construite et le vrai panneau avec le vrai fond.
  - A, la photo : 390 et 1512 px, clair et sombre. Rien au premier chargement, la carte UNE fois, se referme seule, rien à la relecture ni au rechargement.
  - B, l'initiale.
  - C, trois comptes d'un coup, dont une photo cassée ⇒ son initiale.
  - D, mouvement réduit.
  - E, le panneau : photo, puis Kops sans photo, puis rien à la réouverture.
- Les captures sont dans `BANC_CAPTURES`.

## Ce qui n'est pas fait

- Aucun lecteur Souk.
- La mémoire de l'animation est par appareil : un second appareil apprend en silence à sa première lecture, il ne rejoue pas.
- À la toute première capture Vinted, le profil peut ne pas être encore lu : la carte montre alors l'initiale (jamais une photo devinée).
