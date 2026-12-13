# 13 déc. 2026 — Le tuto « Relier ma boîte », animé et lu à voix haute (lot tuto-boite)

Julien, 13 déc. : « faire un tuto hyper incroyable avec une voix off, une description, vraiment quelque chose de
parfait, de simple, de compréhensible, pour que tout le monde puisse parfaitement relier sa boîte mail » ; « comme
par exemple … relier les messages des transporteurs ».

## Ce qui est livré
- `src/TutoBoite.jsx` : une feuille pleine « Tuto · Gmail » (ou Outlook, iCloud…) qui JOUE le parcours de SA
  messagerie : l'idée (ta boîte fait suivre une copie à VRM), l'adresse VRM, chaque étape de la messagerie (les MÊMES
  scènes dessinées et les MÊMES textes que `src/relierMaBoite.js`), l'e-mail d'essai, puis « À toi de jouer ».
  Une souris glisse jusqu'à la bonne ligne, touche, l'adresse s'écrit lettre à lettre, la case se coche, l'e-mail
  part et « Reçu ✓ » arrive. Progression en segments (touchables), précédent · pause/lecture · suivant · son.
  La légende (titre + phrase) est TOUJOURS écrite. Il avance seul : voix finie ET animation jouée ; sans voix, au
  temps de lecture (`dureeChapitre`). « Passer le tuto » ; à la fin UN plein « Je commence », « Revoir ».
- La voix : `src/voixOff.js`, `speechSynthesis` du navigateur (gratuit, local, aucune clé, §2.9), dans la langue
  de VRM. Même règle que la Bienvenue (30 oct.) : jamais une voix « compacte » ; pas de bonne voix ⇒ bouton du son
  éteint qui le dit (« Sans voix ici : lis la légende »). « ⚙ » et « → » sont DITS en mots (`texteAParler`).
- Le lanceur « Voir le tuto · 1 min, avec la voix » en tête de l'écran de l'adresse et de chaque étape ; ouvert
  depuis une étape, le tuto part de CETTE étape.
- Transporteurs : la règle iCloud « De contient vinted » ne faisait suivre ni Mondial Relay, ni Chronopost, ni
  Relais Colis, ni les autres sites (Gmail, Outlook, Orange, Free, Yahoo font suivre toute la boîte). iCloud a une
  4e étape « Ajoute les transporteurs » : six mots (`MOTS_EN_PLUS`), un toucher copie LE mot. « vinted » couvre
  Vinted Go (vintedgo.com).
- Mouvement réduit : aucune souris, chaque scène posée dans son état final.
- Ni route ni écriture : les fenêtres sont dessinées (« exemple »), le code d'essai est un exemple.

## Preuves
- `scripts/bancs/tuto-boite.cjs` (CI part 3) : 84 verts, 390/1512 clair/sombre, avec une fausse voix qui note ce
  qu'on lui fait dire ; rouge sur le code d'avant (pas de lanceur).
- `scripts/tests/tuto-boite.test.mjs` : 6 tests ; mutation (voix compacte acceptée, « ⚙ » laissé) ⇒ rouge.
- `scripts/bancs/adresse-reception.cjs` (hors CI) suit la 4e étape iCloud. `emails-mail` (hors CI) : la taille de
  « Étape n sur N » passée à 13 px (11 → 6 rouges, les 6 restants étaient déjà là, sur la liste des e-mails).
