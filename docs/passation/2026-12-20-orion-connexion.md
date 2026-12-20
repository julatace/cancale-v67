# Orion : l'extension se connecte par le code e-mail — 20 décembre 2026 (ext. 5.733.0, `orioncode`)

Branche `claude/orion-connexion-20dec` (ligne 10 du tableau des trains, passation du 20 déc.), bâtie sur
`claude/lecture-seule-20dec` (5.732). Aucun travail local d'une autre session n'existait (ni branche distante ni
worktree) : construit depuis la description.

## Ce qui ne marchait pas (mesuré au banc `carte-orion-sans-onglet`, rouge depuis le 12 déc.)
- Depuis la surface « UNE connexion » du 12 déc., la carte dessinée s'ouvrait sur « Se connecter avec VRM » (la
  liaison par vrm.center) partout, Orion compris : sur l'iPhone, cela part sur un AUTRE onglet, ce que Julien avait
  refusé le 8 nov. (« que ça n'ouvre AUCUN autre onglet »). Le code par e-mail était caché derrière un lien.
- Le banc simulait Orion sans l'adaptateur (`__vrmOrionCompat`) que le paquet Orion pose toujours : 18 rouges.

## Ce qui est fait
- **Orion (paquet `__vrmOrionCompat`)** : la carte s'ouvre sur le CODE PAR E-MAIL (`authCodeDemande` puis
  `authCodeVerif`, le chemin existant de la 5.330, le même code que l'écran « nouveau vendeur » #2134 et #2305). La
  liaison par vrm.center reste en lien dessous. Chrome, Edge et Firefox ne changent pas (le choix du 12 déc.).
- **Aucun mot de passe** dans la carte dessinée (règle du 5.362, inchangée). Le code n'est jamais rangé.
- **Le verrou du code, par compte** (`<code-verrou-ext>`, la règle de `src/auth/verrouCode.js` de
  `claude/codes-anti-robot-20dec`, pas encore fusionnée) : 5 codes faux de suite verrouillent le champ 30 s, puis
  1 min, 2 min, 5 min, 15 min. Un 429 de Supabase verrouille aussi (60 s au moins). Un code juste efface tout, un
  nouveau code rouvre le champ (le niveau reste). Pendant le verrou, AUCUN code ne part chez Supabase, même par un
  message direct au fond. Le verrou est rangé par adresse dans `chrome.storage.local`, il survit donc à iOS qui
  recharge la page. Stockage illisible : il tient en mémoire. La carte affiche le compte à rebours et les 2 derniers
  essais (5 langues).
- Le code peut avoir 6 à 10 chiffres (prêt pour les 8 chiffres de codes-anti-robot) : « 6 chiffres » est retiré des textes.

## Preuves
- `carte-orion-sans-onglet` : 52 verts (15 avant). Le nouveau bloc « verrou » a 7 contrôles verts. Mutation (garde
  du verrou retirée du fond) : 3 rouges, dont « 6 codes partis ».
- Les 13 rouges restants sont les mêmes qu'avant la 5.733, sur des attentes plus anciennes que la carte : le style
  du « plein d'encre » d'avant le v4, l'écran « C'est fait » remplacé par le mini-panneau iPhone (5.655), et les
  scénarios d'ordinateur (petite fenêtre, cadre). La session est bien rangée (vérifié) ; à remettre à jour par le
  lot qui possède ce banc.
- `audit-quoi-de-neuf`, `audit-traduction`, `audit-extension-zip` verts.

## Geste de Julien
Sur l'iPhone, installer `VRM-Orion-dossier.zip` 5.733.0, puis ouvrir vinted.fr dans Orion et toucher le logo VRM.
Taper son e-mail, puis le code reçu. Ce n'est pas encore une recette sur un vrai iPhone : le dire si le cadre
anti-robot ne se coche pas.
