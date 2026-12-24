# 24 déc. — « Vinted a changé une page » posée sur Aujourd'hui (bulle-forme-24dec)

## Ce que Julien a vu
Capture de production (vrm.center, main 8ea1d7d31, iPhone, sombre, Aujourd'hui, 14:32) : une pastille flottante sombre,
icône bouclier, « Vinted a changé une page », posée PAR-DESSUS « Dernières ventes » (photos et prix cachés).

## La cause, mesurée (lecture seule, compte propriétaire)
- Le dessin : `BandeauSecours` (mode secours du 22 déc., `src/secours/`), code `page`, sorte `lecture` — l'écart de la
  VIGIE des adresses (ext. `vigievinted`), publié dans `ext_appareil_{id}.data.vc`.
- Aucune ligne `harvest_*_forme_inconnue` (l'ancienne alerte de forme 5.357 n'y est pour rien).
- La seule fiche avec `vc` : `ext_appareil_875ec072a69e7852` (ext. 5.771.0, vue le 24 déc. 13:26 UTC) :
  `{ p: 'commandes', c: '/api/v2/my_orders', ch: 'statut:404', n: 20, prem: 23 déc. 11:05 UTC, dern: 24 déc. 10:39 UTC }`
  (+ un `boite` 404 isolé du 23 déc. 11:05, trop vieux pour la pastille).
- `/api/v2/my_orders` répond 404 depuis le **23 novembre** ; l'extension lit les commandes par
  `escrow-orders` depuis la 5.510 et retente l'ancienne adresse une fois par jour (`lecture_orders_sold_404`) : chaque
  essai faisait un « événement » de la vigie, qui n'a été écrite que le 22 déc. et a donc pris l'état connu pour un changement.
- Les lectures n'ont PAS cessé : `harvest_3175765377_orders_sold` rangée le 24 déc. 09:38 UTC (54), `orders_purchased`
  09:37 (7), `listings` 10:24 (50), `forme_escrow_orders` 10:24 ; diag du jour : `lecture_commandes_nouvelle_lue_sold` 4.
  ⇒ **FAUSSE ALERTE.** (À part : des 401 ce jour-là sur ce navigateur — `lecture_commandes_nouvelle_ratee_sold_401` ×10 —
  c'est une session, pas une forme.)

## Ce qui change (app, branche `claude/bulle-forme-24dec`)
- `src/secours/regle.js` : `etatSecours({ …, vigie = true })` ; `BandeauSecours` passe `vigie: false` ⇒ un écart de
  LECTURE ne flotte plus jamais par-dessus le contenu ; le frein, la vérification, la session, la page changée d'un GESTE
  restent dits en pastille. La porte des gestes (`peutAgir`) et `audit-mode-secours` sont inchangés.
- `src/secours/vigieLecture.js` (pur) : un écart n'est dit que s'il casse VRAIMENT une lecture — adresse morte connue
  (`commandes|statut:404`) jamais ; une lecture de la même famille rangée APRÈS le premier écart ⇒ rien ; « pas su » ⇒ null ;
  revenu / 3 jours ⇒ rien. Sinon UNE ligne par effet : « Tes ventes et achats Vinted ne se lisent plus depuis le {date} »,
  annonces, messages, profil (`rt.forme.vigie.*`, 5 langues).
- `src/AlerteFormeVinted.jsx` : ces lignes rejoignent les alertes de forme — Aujourd'hui (ligne groupée, UNE fois,
  « Compris ») et « Tout va bien ? ». `tvb.p.forme` ne dit plus « une page ».
- Audit : `scripts/audit-vigie-lecture.cjs` (rouge sur l'avant, 6 mutations qui rougissent).

## Correction proposée de l'extension (pas faite ici)
Dans `vinted-sync-extension/background.js`, `VIGIE_POINTS` : retirer le point `commandes` (`/api/v2/my_orders`) — ou,
au minimum, ne jamais juger `statut:404` dessus — puisque son 404 est l'état connu depuis le 23 nov. et que la lecture passe
par `commandes_escrow`. (L'app l'ignore déjà ; l'Administration → « Vinted » le compte encore tant que l'extension le publie.)
