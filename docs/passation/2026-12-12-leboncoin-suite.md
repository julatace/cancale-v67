# 12 déc. 2026 — Leboncoin, suite (leboncoin-suite-12dec)

Suite de `2026-12-12-leboncoin.md` (#2025). Geste de Julien : aucun.

## Ce qui change

- **Messages · Leboncoin** : les non-lus que Leboncoin a comptés (`lbc_messages.compteurs`) sont dits PAR COMPTE NOMMÉ
  (la messagerie, sinon la session privée `lbc-account:{id}` — la même identité, 5.212) avec SON nombre, et où les ouvrir ;
  jamais « Aucune conversation lue » quand des non-lus sont connus. Compteur illisible (lecture ratée) ⇒ « Leboncoin : pas pu
  lire », jamais un 0 ni un nombre inventé (`src/ecrans/FilsTous.jsx`).

## Preuves

- `lbc-vendeur-seul` (en CI depuis #2025), cas `nonlus`, `session`, `panne`, téléphone sombre et ordinateur : 44 verts.
  - code d'avant (35adbc1d32) : **6 rouges** (les trois L6 × deux vues) ;
  - mutation (nom du compte vidé + lecture ratée rendue `[]` au lieu de `null`) : **les mêmes 6 rouges**.
- Entrés en CI (bloquants), chacun vert ici et rouge sous mutation :
  - `lbc-demarrage` (2 s) — le message `lbcmsgcompteur` renommé dans `lbc-inject.js` (`LBC_INJECT=`) ⇒ rouge ;
  - `lbc-identite-privee` (31 s) — le traitement de `lbcSessionPrivee` débranché dans `background.js` ⇒ rouge ;
  - `lbc-interface` (~170 s) — `--prouve` : 8/8 mutations rouges (titre au lieu de l'id, ambigu, sans compte, sans captcha,
    captcha tout cadre, « fait » sans vu, deux à la fois, étape devinée).
- `lbc-ecran-complet` (Annonces/Republier porté sur `_bt-commun`) : **pas encore vert, hors CI** (commit WIP 5153e4f9).

## À savoir, pas corrigé : republier sur Leboncoin exige la fiche Vinted

« Republier » une annonce Leboncoin RECONSTRUIT l'annonce à partir de la fiche **Vinted** de la paire : un vendeur
Leboncoin seul (sans Vinted) ne peut pas republier.
- `vinted-sync-extension/background.js` `copieRepubLbc` (l. 54219) : `buildLbcData({ repubLbc: id })` (l. 54227), puis
  exactement UNE annonce de la file Vinted portant le N° (l. 54234, sinon `pas-sur-vinted` : « son article n'est pas en
  ligne sur Vinted… — rien n'est supprimé », l. 54212), dont l'id doit être un id d'annonce Vinted (`/^\d{1,20}$/`, l. 54243) ;
- `remettreRepubLbc` (l. 54353) : la remise en ligne retrouve l'annonce de la file par `copie.vintedId` (l. 54366) et
  republie par `lbcPublier` avec cet id Vinted (l. 54374).
Rien n'est supprimé dans ce cas (la règle refuse avant). Pour le permettre, il faudrait copier l'annonce Leboncoin
elle-même (titre, texte, prix, photos lus sur leboncoin.fr) — décision à prendre, pas faite.
