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

## Mesures (voir le rapport de la session pour l'état final)
- Sur le build d'origin/main (102877e1) : H2 ROUGE à chaque écran (« Hors ligne Recharger », heure absente) — la preuve §6.1.
- Ventes et À retirer hors ligne : verts quand la coquille est rangée avant la coupure (le banc l'attend : sans elle, une
  ouverture sans réseau reste sur l'image d'attente — à surveiller sur un vrai téléphone).
- La sonde de la veille (`src/tempsReel.js`, `requeteVeille` : borne horaire dans l'adresse) part encore hors ligne et ne
  trouve jamais de réponse gardée (adresse différente à chaque fois) : sans effet sur l'écran, seulement du bruit dans
  `__vrmLecturesManquees`.
