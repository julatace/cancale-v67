# Notices de licences tierces

Ce fichier recense le code et les dessins tiers repris dans VRM qui ne vivent pas déjà avec leur propre fichier de
licence (voir aussi `public/modeles/LICENCES-u2netp.txt`, `src/facturx/LICENSE-Liberation.txt`,
`vinted-sync-extension/LICENCE-Inter-OFL.txt`, `vinted-sync-extension/pdf-lib.LICENSE.txt`).

## Lucide — icônes (licence ISC)

Une partie des tracés de `ICON_PATHS` (`src/App.jsx`), de `src/composants/icones.jsx` et de
`src/plateformes/IconePlus.jsx` reprend les icônes de Lucide (https://lucide.dev), parfois adaptées (un point plein
redessiné au trait). Les noms d'icône de VRM ne sont pas ceux de Lucide.

Depuis le 3 décembre 2026 (une seule famille, trait 1,5), toutes les entrées de `ICON_PATHS` sauf `cintre`, `avisBulle`,
`avisListe` et `relier` (dessinées pour VRM sur la même grille) sont les tracés de **lucide-static 0.460.0**, recopiés tels
quels (un point plein `r=".5"` devient un petit rond au trait `r="1"`). Carte nom VRM → nom Lucide :
`agrandir` → zoom-in, `robot` → bot, `menu` → menu, `plateformes` → columns-3, `trier` → arrow-up-down, `sortir` → external-link, `telecharger` → hard-drive-download, `restaurer` → hard-drive-upload, `drapeau` → flag, `cadeau` → gift, `langue` → globe, `carte` → map, `eyeOff` → eye-off, `pin` → map-pin, `plus` → plus, `minus` → minus, `chevronHaut` → chevron-up, `chevronBas` → chevron-down, `nav` → navigation, `mic` → mic, `send` → send, `truck` → truck, `clock` → clock, `alert` → triangle-alert, `check` → check, `euro` → euro, `stream` → radio, `presentation` → presentation, `eye` → eye, `heart` → heart, `star` → star, `scan` → scan-barcode, `printer` → printer, `camera` → camera, `calendar` → calendar, `filter` → list-filter, `sleep` → moon-star, `target` → target, `qr` → qr-code, `wallet` → wallet, `info` → info, `more` → ellipsis, `vitrine` → store, `soleilLevant` → sunrise, `sun` → sun, `chart` → chart-no-axes-column, `grid` → layout-grid, `tag` → tag, `cash` → banknote, `bag` → shopping-bag, `copy` → copy, `doc` → file, `chat` → message-circle, `home` → house, `receipt` → receipt-text, `mail` → mail, `key` → key-round, `door` → log-out, `link` → link, `shop` → shopping-basket, `save` → download, `restore` → rotate-ccw, `undo` → undo-2, `box` → package, `image` → image, `moon` → moon, `contraste` → contrast, `search` → search, `ordi` → laptop, `volet` → panel-left, `jumelles` → binoculars, `gear` → settings, `cloud` → cloud, `cloudOff` → cloud-off, `sync` → refresh-cw, `bell2` → bell, `trash` → trash-2, `close` → x, `chevron` → chevron-right, `pencil` → pencil, `spark` → sparkles, `eclair` → zap, `cart` → shopping-cart, `pulse` → activity, `shield` → shield-check, `play` → circle-play, `help` → circle-help, `users` → users, `device` → smartphone, `lock` → lock, `texte` → a-large-small, `archive` → archive, `revoir` → history, `arobase` → at-sign, `journal` → notebook-text, `confidentiel` → file-lock, `ecrans` → monitor-smartphone, `telOrdi` → tablet-smartphone, `clavier` → keyboard, `compteMoins` → user-minus, `balance` → scale, `gabarit` → layout-template, `pave` → grip, `invite` → user-plus, `nouveauCompte` → contact-round, `ampoule` → lightbulb, `pile` → layers, `compte` → circle-user-round, `palette` → palette, `donnees` → database, `sites` → blocks, `film` → film, `premiersPas` → footprints, `livre` → book-open, `entrer` → log-in.

```
ISC License

Copyright (c) for portions of Lucide are held by Cole Bemis 2013-2022 as part of Feather (MIT).
All other copyright (c) for Lucide are held by Lucide Contributors 2022.

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```
