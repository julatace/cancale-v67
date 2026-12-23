# 22 déc. 2026 — hors ligne : chaque écran de lecture, l'heure des données (lot hors-ligne-22dec)

Demande (conversation B du 22 déc., par le coordinateur) : VRM utilisable SANS réseau sur tous les écrans de lecture
(Aujourd'hui, Stock, Ventes, Achats, Colis, codes de retrait, fiche article) avec les dernières données lues sur l'appareil ;
« Hors ligne · données de <heure> », une fois, sans reproche ; les gestes qui écrivent mis en file et rejoués au retour
(comparer-et-échanger sur `data.rev`) ou éteints avec la raison ; jamais « tout est à jour » ; « pas su » = « — ».

## Ce qui existait déjà (et n'a pas été refait)
- **Lectures** : `src/memoireLectures.js` (17 déc.) garde la dernière réponse de CHAQUE lecture GET de la base, par vendeur ;
  hors ligne, la même requête reçoit cette réponse. Plus les copies revalidées (`src/copieLignes.js`), les photos vues
  (`public/sw.js`, `vrm-hl-vues`), la coquille (`vrm-shell-v6`), les codes chiffrés (`src/coffreHorsLigne.js`).
- **Écritures** : la garde (`src/porteHorsLigne.js`) refuse toute écriture hors ligne ; la file des gestes
  (`src/gestesHorsLigne.js`) note chaque geste (colis retiré/fait/déposé, prix, note, fiche…) avec l'avant/après et le
  rejoue au retour par `ecrireMainCas` (comparer-et-échanger sur `rev`, une lecture ratée n'écrit rien, un conflit est
  « à trancher », jamais écrasé) — `audit-gestes-hors-ligne` vert.
- **Signe** : le badge flottant « Hors ligne » (Wi-Fi barré) + « Recharger » (Julien, 17 déc. : « et c'est tout »).

## Fait ici (branche `claude/hors-ligne-22dec`, pas fusionnée)
- **L'heure des données SUR le badge** : « Hors ligne · données de 14:32 » (« données du 21/12 à 18:02 » quand elles ne sont
  pas d'aujourd'hui) — `GestesHorsLigneCoque`/`jourVuHorsLigne` (src/App.jsx), clés `horsligne.badge.donnees` et
  `horsligne.badge.donneesJour` (5 langues). Avant, l'heure n'était que dans le `title` (invisible au téléphone). Sans heure
  connue : « Hors ligne » seul (jamais « à jour »). Toujours UN badge, rien d'autre.
- Nouveauté `hors-ligne-heure` (src/nouveautes.js + nouveautesLangues.js).
- **Banc `scripts/bancs/hors-ligne-ecrans.cjs`** (390 tactile et 1512, `context.setOffline(true)`, données inventées) :
  ouverture complète en ligne qui visite Aujourd'hui, Stock, Ventes, Colis, Achats, À retirer, fiche, note les repères
  (titres, codes, lieux, prix) ; puis hors ligne + jeton expiré + rechargement : H1 chaque écran montre au moins ce qu'il
  montrait en ligne (sans squelette ni « pas pu lire ») ; H2 un badge qui DIT l'heure ; H3 jamais « à jour » ; H4 aucune
  écriture vers la base hors ligne ; H5 « J'ai retiré » hors ligne attend et repart au retour par comparer-et-échanger.
  `SONDE_HL=1` imprime les lectures sans réponse gardée et les copies de l'appareil. `BANC_ECRANS=ventes,retraits` pour un
  sous-ensemble.

## Mesures (état final : « Reprise du 22 déc. soir », plus bas)
- Sur le build d'origin/main (102877e1) : H2 ROUGE à chaque écran (« Hors ligne Recharger », heure absente) — la preuve §6.1.
- Ventes et À retirer hors ligne : verts quand la coquille est rangée avant la coupure (le banc l'attend : sans elle, une
  ouverture sans réseau reste sur l'image d'attente — à surveiller sur un vrai téléphone).
- La sonde de la veille (`src/tempsReel.js`, `requeteVeille` : borne horaire dans l'adresse) part encore hors ligne et ne
  trouve jamais de réponse gardée (adresse différente à chaque fois) : sans effet sur l'écran, seulement du bruit dans
  `__vrmLecturesManquees`.

## Reprise du 22 déc. soir (état final de la branche)
- `main` fusionnée (conflits de « Quoi de neuf » et du §9 seulement) ; `audit-quoi-de-neuf`, `audit-traduction`, `audit-tdz` verts.
- Le banc trouvait « J'ai retiré » par le bouton de la carte d'avant (`[data-colis-retire]`) : après la fusion, Achats montre
  le design servi. Le banc cherche maintenant aussi la rangée longue, la ligne d'Achats et le code en grand ouvert par le
  billet (`[data-qr-plein-retirer]`).
- Trois passages du banc sur le build de la branche (machine très chargée, une construction tuée faute de mémoire) :
  H1 (chaque écran hors ligne), H2 (le badge dit l'heure), H3 (jamais « à jour ») verts aux deux tailles à chaque passage ;
  H5 vert à 1512 (« Noté · en attente — envoyé au retour du réseau », puis rejoué par comparer-et-échanger).
- **Reste** :
  1. 390 : sur la carte d'Achats (vitrine du téléphone) d'un colis « code seul », le banc ne trouve AUCUN geste « Retiré »
     hors ligne (ni bouton, ni code en grand qui s'ouvre au toucher du billet). À vérifier sur le téléphone : si le geste
     manque aussi en ligne, c'est un écart du design servi, pas du hors ligne.
  2. 1512 : au 3e passage, H4 a vu UNE écriture (PATCH `main`, comparer-et-échanger) partir pendant la coupure, juste après
     « Retiré » — vert aux deux passages d'avant. Soupçon : la file rejouée sur un faux « en ligne » (course entre
     `navigator.onLine` et la porte hors ligne) ; à reproduire hors charge avant toute correction.
  3. « en ligne · ventes » rouge une fois à 1512 (écran pas prêt à temps sous la charge), vert aux autres passages.

## Fin du lot (23 déc.) — les points ouverts réglés
- `origin/claude/train-app-6-23dec` fusionné (vrai merge ; conflits de « Quoi de neuf », du §9 et de l'historique : le train portait
  déjà les lignes du lot).
- **Point 1 (390, « Retiré » introuvable)** : pas un défaut du hors ligne. Au téléphone, la carte d'Achats n'a PAS de bouton
  « Retiré », en ligne comme hors ligne : décision du 19 déc. (« Retiré » est le bouton du comptoir, la carte l'ouvre ;
  `RangeeCode`, src/natif/ecrans/AchatsV3.jsx). Le banc cherchait un bouton sur la carte : il touche maintenant la carte d'un
  colis COMPTÉ (`data-av-compte="1"`), puis « Retiré » dans le comptoir (`data-gc-retirer`) — 2 touchers, comme lui. Capture :
  « Noté · en attente — envoyé au retour du réseau ». La carte du banc n'est pas « code seul » : elle a un n° de suivi
  (MR999000111), la règle du 21 déc. (src/colis/retraitsNumeros.js : un n° de suivi, ou code + transaction) est respectée ;
  un colis à code seul, sans n° ni transaction, n'a toujours pas de carte.
- Le contrôle « H5 au retour » passait vert SANS geste (il cherchait `vrm_colis_collected` ou « 4321 » dans le corps de `main`,
  qui les porte toujours) : il exige maintenant le geste fait et CE colis (son n° de suivi ou SA transaction) dans
  `vrm_colis_collected` / `vinted_pickup_done`.
- **Point 2 (1512, un PATCH de `main` pendant la coupure)** : la garde de `fetch` ne refusait les écritures que lorsque la porte
  avait POSÉ le mode hors ligne ; entre la coupure et ce moment (ou pendant une revérification, ou sur l'écran « indisponible »),
  une écriture partait (probablement l'envoi de `cloudPush` juste après « Retiré », avant que la file des gestes ait fini de noter
  le geste — non reproduit hors charge ; la garde ferme la porte quelle que soit l'origine).
  Désormais : `navigator.onLine === false` ⇒ aucune écriture vers la base ni `/api/` (refusée comme une coupure, la file garde
  tout) ; lectures, renouvellement du jeton, vérification de la porte inchangés (src/porteHorsLigne.js, `reseauCoupe`).
  `scripts/audit-hors-ligne-ecriture.cjs` (exécuté) : 3 rouges sur le code d'avant et par mutation (`--prouve`).
- Point 3 (« en ligne · ventes » rouge une fois sous la charge) : non reproduit sur les passages du 23 déc.
- Banc : `BANC_THEME=clair` pour juger l'apparence claire (sans rien : le défaut, sombre).
- **Banc `hors-ligne-froid` (23 déc., demande du coordinateur)** : sur origin/main (dfefe47dbf, `git archive`), avec le banc d'avant, 22 rouges
  déjà là : A/I/J (le bandeau `data-hors-ligne-froid` remplacé le 17 déc. par le badge, 82007d806d), B à H (le banc lisait la porte
  après 4,5 s, ses réessais réels font 1+2+4+8 s), K (la même attente du bandeau absent). Le banc attend maintenant le verdict de la
  porte jusqu'au pire cas de SES délais (lus dans src/PorteConfidentialite.jsx) et accepte le badge ; aucun contrôle retiré. Cette
  attente a montré un vrai défaut, rouge sur main comme sur la branche (12 « lecture de boutique ») : la langue du compte
  (GET/PUT `/auth/v1/user`, 8 s après l'ouverture) partait porte fermée. Elle attend maintenant la porte passée pour CE compte
  (src/App.jsx, `apresPorteLangue`). Résultat sur la branche : 80 OK · 0 KO.
