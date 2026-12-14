# 8 déc. — « VRM Kops » devient un copieur de découverte

## Ce que Julien a dit
- « juste pour pouvoir voir si ça arrivait à capter… pas besoin de faire les identifiants de connexion etc. C'est juste
  pour copier, un peu comme avec Vintex » ;
- « l'extension que tu me donnes doit agir, tester et avoir des yeux pour tout tester » ;
- « elle doit juste capter tout le site pour qu'on voie ce qu'il faut prendre en compte » ;
- jamais de calque ni de verrou sur la page Kops.

## Pourquoi la 5.578.0.1 ne captait rien
- elle exigeait une session VRM (connexion dans sa fenêtre) et le « tour » entre les deux extensions ; sans eux, rien
  n'était rangé (`autre-lit`, ou rien d'écrit) ;
- le parcours automatique de la grande (« VRM lit cet outil · étape 2/3 ») tournait dans un onglet de fond et laissait la
  page Kops en squelette (photo de 07:18) ;
- les données de Kops pouvaient ne pas être du JSON avec une identité Vinted (rien n'était gardé alors).
Banc : la 5.578.0.1 chargée dans un vrai Chromium sur le faux kops.gg ⇒ 26 rouges, rien de copié.

## Ce qu'est la petite maintenant (`vrm-kops-copieur/`, 5.580.0.1, `public/VRM-Kops.zip`)
- droits : `storage`, `unlimitedStorage`, hôtes kops.gg seuls ; aucune connexion, aucun Supabase, aucune requête à
  elle, aucun clic, aucune navigation, aucun onglet ouvert, aucun calque ;
- `page.js` (monde de la page, tous les cadres, `match_origin_as_fallback`) écoute fetch, XHR, WebSocket, EventSource,
  `__NEXT_DATA__` / scripts JSON / `__next_f`, et prend un INSTANTANÉ de chaque page (adresse, titre, texte visible,
  HTML du contenu principal sans script, bornés à 200 000 / 600 000 caractères) ; jetons, mots de passe, cookies ⇒
  « [retiré] » avant de quitter la page ;
- `fond.js` range une fois chaque élément (adresse + corps), garde le PLUS RÉCENT au-delà de 60 Mo, compte pages,
  réponses, messages WebSocket, taille, « nouveaux depuis la dernière copie » ;
- la fenêtre : « N éléments copiés », « Page Kops ouverte : oui/non », compteurs, taille, dernière adresse, « Tout
  copier » (fichier `VRM-Kops-copie-AAAA-MM-JJ.json` + presse-papiers) et « Vider ».
- Format du fichier : `{ format: 'vrm-kops-copie', version: 2, compteurs, pagesVues, reponsesVues, elements: [{ kind,
  url, method, status, at, page, frame, body }] }`.

## Retiré de ce lot (décision du coordinateur, 8 déc.)
L'import dans VRM, les parseurs, la surbrillance « nouveaux ». On décide ce que VRM lit quand Julien aura envoyé son fichier.
Le parcours automatique de la grande, éteint par défaut, était prêt (mode `ouverture` par défaut, la visite ne lance
que en `auto`) mais n'est PAS dans ce lot : la grande n'est pas touchée (numéros 5.579 / 5.580 pris par d'autres).

## Preuves
- `scripts/bancs/kops-copieur.cjs` : le ZIP livré, dézippé, dans un vrai Chromium (`launchPersistentContext`), faux
  kops.gg (fetch, XHR, WebSocket socket.io, cadre app.kops.gg, jeton) ; vert sur 5.580.0.1, rouge sur 5.578.0.1 ;
- `scripts/audit-paquet-kops.cjs --mutations` (liste blanche, hôtes, rien ne part, fond exécuté, borne de taille) ;
- `audit-extension-zip` §7 : le zip = le dossier, un numéro servi ne change jamais de contenu.

## Ce qui ne peut pas être essayé ici
Le vrai kops.gg connecté : le proxy refuse kops.gg (403) ; ses vraies adresses, son vrai transport et son vrai export
restent inconnus. C'est le fichier de Julien qui le dira.

## Geste de Julien
Remplacer le dossier VRM-Kops par celui du zip (⟳ dans chrome://extensions), ouvrir ses pages Kops (Achats, chaque
onglet, Comptes, Messages), « Tout copier », envoyer le fichier.
