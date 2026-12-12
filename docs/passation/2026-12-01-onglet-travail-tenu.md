# 1er déc. 2026 — L'onglet de travail tenu (extension 5.479.0, `travailtenu`)

## Ce que Julien a vu
1er déc., 14:41, compte vendeurx_f, extension servie 5.476.0. Dans le panneau, « Messages aux favoris » : un favori avec offre.
Résultat : « Envoi arrêté : l'onglet de travail de VRM a été fermé », « 0 sur 1 envoyés · 1 annulé ». Il n'avait rien fermé.
Sa demande : « corrige, elle ne marche pas ».

## Mesuré (lecture seule)
- Base : le Chrome (mac) en 5.476.0 a publié sa ligne d'appareil à 13:38 UTC ; la file des favoris du compte est arrêtée
  (« File arrêtée… »), ses 4 favoris « annulés ». Un autre Chrome (mac) en 5.474.0 publiait aussi à 13:39 UTC.
- Les étiquettes `travail_*` ne sont pas publiées en base (seulement dans `vrmDiagRecents`, dans le navigateur) : la base ne
  peut pas dire quel évènement de Chrome a retiré l'onglet.

## La cause, dans le code (5.476.0)
1. `tabs.onRemoved` sur le n° de l'onglet de travail posait `fermeAt` **quelle que soit la raison** : la file lisait
   `fermeAt > debut` comme « Julien l'a fermé » et s'arrêtait (« travail_ferme », les favoris en attente annulés).
2. L'onglet de travail (épinglé, en arrière-plan) n'était pas protégé contre l'économiseur de mémoire de Chrome. Déchargé,
   en cours de chargement, parti hors de Vinted ou renuméroté par Chrome (`tabs.onReplaced`, jamais écouté), il n'était
   plus reconnu : VRM ouvrait un **deuxième** onglet de travail épinglé et laissait l'ancien. C'est une source probable de
   la « fermeture » : deux onglets « VRM · onglet de travail » côte à côte, l'un est fermé, et c'est peut-être le bon.
3. Pendant un envoi, un geste qui trouvait l'onglet déchargé ou disparu finissait en « élément introuvable » ou « onglet
   fermé ». Rien ne partait, et le favori était perdu pour ce lot.

`audit-onglet-travail-tenu.cjs` sur la 5.476.0 : **12 rouges sur 16**. Un favori dérangé au milieu de l'envoi (déchargé,
parti ailleurs, renuméroté, remplacé, disparu pendant un geste) n'est **jamais** parti.

## Le correctif (5.479.0)
- **Tenu** : `autoDiscardable: false` tant qu'il travaille, rendu à Chrome à la fin de la série (`rendreOngletTravail`).
- **Déchargé** : il est rechargé, et c'est le même onglet. **En chargement** : VRM attend. **Parti hors de Vinted** : il est
  ramené sur `/inbox`. Une page morte est remplacée par VRM lui-même (`remplacerOngletTravail`), et ce remplacement n'est
  jamais compté comme une fermeture.
- **Renuméroté** (`onReplaced`) : le mémo suit le nouveau n°, sans rien dire.
- **Disparu pendant un geste de VRM** (`occupe`, posé autour de chaque geste de `interfaceVinted`) : l'onglet est rouvert
  **une fois** dans la série. Le geste est refait seulement s'il est certain que rien n'est parti (`rienParti`), ou si
  c'était une lecture. Si le geste est peut-être parti, il n'est jamais refait : il reste « à vérifier », la conversation
  est relue par la page, et le registre « jamais deux fois » tient. Une 2ᵉ disparition dans la même série arrête l'envoi.
- **Fermé par lui hors des gestes** : arrêt calme, rien de plus ne part. Le panneau dit « Tu as fermé l'onglet de
  travail : rien de plus n'est parti. » avec un seul bouton « Reprendre » (les favoris pas partis cochés, le récapitulatif
  ouvert : rien ne part avant SA confirmation).
- Le mémo `vrmOngletTravail` s'écrit une fois à la fois (`majOngletTravail`) : un mémo périmé n'est plus réécrit par-dessus.
- Gardes inchangées : compte de l'onglet, plafonds, rythme au hasard, pause 429/403, arrêt au captcha, une chose à la fois.

## Preuves
- `node scripts/audit-onglet-travail-tenu.cjs` : 16 verts. Le vrai background.js tourne dans `_fond-vm` avec l'option
  `ongletsVrais`, qui ajoute : injection refusée sur un onglet fermé ou déchargé, `discard`, `reload`, `remove`,
  `onReplaced`, et des n° d'onglet jamais redonnés.
- `--racine <arbre 5.476>` : 12 rouges. `--prouve` : les 9 mutations sont rouges.
- `audit-comme-bleam` : l'ancre de la mutation `ferme-ignore` est portée.
- `scripts/bancs/sim-extension.cjs` : `TRACE_ONGLETS=1` affiche les évènements d'onglets de Chrome (créé, retiré,
  remplacé, déchargé).

## Geste de Julien
Installer **5.479.0** : remplacer le dossier, puis ⟳ dans CHAQUE Chrome. Mesuré le 1er déc. : un autre Chrome tourne
encore en 5.474.0.
