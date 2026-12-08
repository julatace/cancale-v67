# 7 déc. 2026 — Accueil : le design resserré pour convertir (`claude/accueil-design`)

Demande de Julien : « fais l'accueil pour accueillir les clients… quelque chose de parfait qui va convertir énormément…
le design, absolument tout doit être parfait, aucun bug ». Branche créée depuis `claude/accueil-parfait` (PR #1838, textes,
traductions, connexion, e-mails) : cette PR la contient.

## Ce qui a été constaté (mesuré, pas supposé)

1. **« La page se répète »** sur les captures pleine page de #1838 : **artefact du banc, pas un bug**. Le rendu logiciel
   (SwiftShader) du navigateur de banc ne peint pas au-delà de 8 192 px de haut : la suite de la capture répète le haut
   de la page. Mesure : sur les deux captures, les pixels de la ligne y et de la ligne y + 8 192 sont identiques
   (écart moyen 0,0) ; dans la page, chaque `data-section` est présente une seule fois. Le nouveau banc
   `accueil-design.cjs` capture la page en tranches de 8 000 px au plus.
2. **Maquettes noires** : le cadre du téléphone restait noir tant que sa capture n'était pas là (`av-fenetre-vide` avant
   l'approche de la section, puis le temps du réseau), et une capture qui ratait laissait une image cassée dans un cadre
   noir. Les fichiers existent (registre `public/accueil/captures.json`) ; sur le banc de #1838 la page était descendue
   en 25 ms par écran, plus vite que le chargement paresseux.
3. **Page longue** : 10 756 px au téléphone, 9 239 px à l'ordinateur ; « Des notes partout. Ou VRM. » et « L'app,
   telle qu'elle est » redisaient les trois idées.
4. **Visiteur anglais, espagnol, italien, allemand** : la page attendait le dictionnaire de TOUTE l'app (`en.js`,
   1 Mo, 290 Ko compressés) avant de s'afficher — jusqu'à 2 s d'écran de démarrage sur une 4G.

## Ce qui a changé

- **La page** (`src/Accueil.jsx`, `src/accueil/accueil.css`) : héros (inchangé : un plein « Essayer gratuitement »,
  « Voir en exemple », coches, prix, « Marche avec ») · trois peurs · **trois bénéfices** montrés en grand (bordereaux,
  N°, compta) · **plateformes** (nouvelle plaque : les quatre sites nommés, la capture d'Annonces, l'extension et
  « L'installer ») · trois étapes · deux offres (16,99 € / 19,99 €, montants des CGV) + le temps gagné replié, avec
  **« Estimation »** sur sa ligne · **sept questions** (au lieu de dix : « Pourquoi une extension ? » est dite dans les
  plateformes, « Une autre question ? » dans le pied) · la fin. Retirés : l'« avant / avec » (`AccueilAvant.jsx`
  supprimé, ses textes aussi) et les tuiles « L'app, telle qu'elle est ». Rythme 120 px entre sections (80 au
  téléphone). Texte secondaire #B6BEBA (6,7:1 sur les plaques, 8:1 sur la page ; #A8B1AC avant).
  Hauteur : **8 975 px** au téléphone (−1 781), **7 788 px** à l'ordinateur (−1 451).
- **Jamais un cadre noir** : `Capture` dessine l'esquisse de l'app (barres grises, décor) sous l'image ; ratée ⇒
  « L'aperçu de l'app ne s'est pas chargé. » + « Voir en exemple › » (`/?exemple`), le texte alternatif reste lu.
  Les captures des idées se demandent à l'approche de la PREMIÈRE idée (35 % d'écran avant), plus de la section.
- **La capture « retirer »** (codes de retrait) n'est plus montrée : retirée du registre, de `public/accueil/` et de
  `scripts/accueil-captures.cjs` (le banc accueil exige qu'aucune capture orpheline ne reste au registre).
- **La langue** (`src/i18n/index.js`, `src/main.jsx`) : sur une page publique (accueil, tarifs, film), une autre langue
  que le français ne charge d'abord que sa partie « accueil » (comme le français) ; la partie « app » arrive quand le
  navigateur est libre, ou quand l'app est demandée (`ajouterSourceApp`) ; l'app ne se monte qu'avec sa langue entière
  (`completerLangueCourante`, attendu par le `lazy` d'App) : aucune phrase en français entre les deux. Une arrivée
  directe dans l'app (session, `?inscription`, lien d'e-mail) charge les deux parties comme avant.
- Nouvelles clés (fr, en, es, it, de) : `accueil.capture.rate`, `accueil.temps.badge`.

## Preuves

- `scripts/bancs/accueil-design.cjs` (nouveau, 390 tactile et 1512, sombre) : **26 verts** ; sur l'arbre d'avant
  (`git archive origin/claude/accueil-parfait`, banc copié dedans) **15 rouges** : cadres tenus = aplats (3 à 10 % de
  pixels variés contre 42 à 50 % avec l'esquisse), captures ratées non dites + image cassée, page trop longue, pas de
  plateformes ni d'« Estimation », anglais : la page n'apparaît pas en 1,8 s quand `en.js` est tenu. Mutations sur le
  `dist/` : esquisse masquée ⇒ 2 rouges, message de capture ratée masqué ⇒ 2 rouges.
- `scripts/bancs/accueil.cjs` : les contrôles des tuiles et du curseur avant/après jugent maintenant la plaque des
  plateformes et « aucun curseur » (s'il revient, les mêmes règles). `audit-accueil-video` V8 : la règle vaut pour tout
  curseur RENDU (mutation « curseur remis, qui glisse seul » ⇒ rouge).
- Poids : fichier d'entrée inchangé (36,65 Ko compressés), feuille −1 Ko ; avant défilement 401 Ko (409 avant).
- Rouges du banc `accueil.cjs` qui existaient avant cette PR et restent : liens `/aide` absents dans un arbre clairsemé
  (`public/aide` hors du checkout du conteneur), budget 26 Ko du fichier d'entrée (35,5 Ko), 400 Ko avant défilement
  (401 Ko), film « fonction pure du temps ».

## Ce qui reste

- Rien à faire pour Julien. Le même principe de langue (partie « accueil » d'abord) pourrait servir aux pages
  comptable et partenaire (elles appellent déjà `ajouterSourceApp`, donc se complètent seules).
