# Tester l'extension en 10 minutes, sur ton vrai compte (pour Julien)

> Écrit le 22 déc. 2026 pour l'offre **Extension à 10 €** (devenue l'**Essentiel à 9,99 €** le 23 déc.), qui doit être irréprochable sur Vinted.
> Sur ton ordinateur, dans Chrome, avec **ton vrai compte Vinted** et l'extension **livrée la plus récente**
> (5.747.0 sur `main` le 22 déc., 5.799.0 dans le train du 24 déc. ; la suivante si une session t'en a envoyé une). Rien n'est inventé, rien n'est mis dans
> le dépôt. ⚠️ Plusieurs gestes agissent **pour de vrai** sur Vinted (un message part, une annonce est republiée) :
> choisis à chaque fois un article sans enjeu.
> Pour chaque ligne : ✅ si c'est le résultat attendu ; sinon ❌ + une capture + l'heure, et tu donnes le tout à une session.

## Avant (1 min)

- [ ] Panneau de l'extension (icône VRM dans Chrome) : la **version** affichée est celle annoncée ; il dit **connecté** à
  ton compte VRM et nomme le **compte Vinted de l'onglet**.
- [ ] Un onglet **vinted.fr** ouvert, connecté au compte que tu veux tester. Aucun captcha en cours.
- [ ] Dans VRM (même navigateur) : rien en bas de l'écran (pas de pastille du mode secours).

| attendu sinon | quoi faire |
|---|---|
| « pas connectée » / « version en retard » | réinstaller le dossier, ⟳ dans `chrome://extensions`, recharger vinted.fr |

## 1. Messages aux favoris (1 min 30)

- [ ] Choisis **une** annonce qui a **1 ou 2 favoris** → « Message aux favoris » → écris un message court (offre facultative) → « Envoyer aux favoris ».
- [ ] **Attendu** : une confirmation « Envoyer à N favori(s) ? » ; puis les envois partent **un par un**, avec une pause
  **au hasard de 20 à 60 s** entre deux (jamais deux fois la même) ; « envoyé » ne s'affiche qu'**après relecture** chez
  Vinted. Dans ta messagerie Vinted, la conversation avec l'acheteur montre ton message (et l'offre, si tu en as mis une).
- [ ] **Jamais** : un message à quelqu'un qui n'a pas mis l'annonce en favori, deux fois au même acheteur, ou plus de
  15 favoris par heure sur ce compte (ta cadence par défaut).

## 2. Offres (1 min 30)

- [ ] **Sans rien allumer** : si une offre réelle attend, ouvre-la dans VRM → « Accepter » ou contre-offre.
  **Attendu** : une confirmation avant ; une contre-offre sous ton **prix mini** est refusée sauf si tu coches toi-même la
  case ; après le geste, l'offre change d'état chez Vinted (vérifie dans l'onglet).
- [ ] Réglage de l'acceptation automatique (Paramètres → Automatismes) : il est **éteint par défaut**. Si tu veux le
  tester, pose un **prix mini** sur UNE annonce et allume-le ; à la prochaine offre ≥ prix mini : acceptation **après
  3 à 20 min au hasard**, ton message de remerciement seulement s'il n'est pas vide ; sous le seuil de refus : refus avec
  TON message (vide par défaut = rien envoyé). Chaque offre traitée **une seule fois**.
- [ ] Pas d'offre réelle sous la main : coche « pas testé » (ne fabrique pas d'offre avec un autre compte à toi).

## 3. Répondre aux acheteurs (1 min)

- [ ] Messages : les conversations du **compte de l'onglet** d'abord, puis chaque autre compte, du plus récent au plus ancien.
- [ ] Réponds à une conversation réelle depuis VRM.
  **Attendu** : le message apparaît dans la conversation sur vinted.fr (recharge la page), sur le **bon compte**.
- [ ] Extension débranchée (onglet vinted.fr fermé) : les boutons d'envoi sont **grisés avec la raison** ; rien ne part.

## 4. Bordereaux (1 min 30)

- [ ] Une vente à expédier : son bordereau est **là tout seul** (généré et récupéré en PDF par l'extension), avec le
  **bon N°** ou le titre.
- [ ] « Imprimer » depuis Aujourd'hui : un PDF, **une page par bordereau**, jamais de recto-verso, le bon transporteur.
- [ ] **Attendu** : aucune vente « à expédier » sans bordereau sans une phrase qui dit pourquoi et quoi faire.

## 5. Codes de retrait (1 min)

- [ ] Un colis acheté arrivé en point relais : il est dans **« À retirer »**, avec **son numéro** (suivi, ou code +
  transaction), le **code de retrait** et le **lieu**, la date limite si l'e-mail la donne.
- [ ] **Attendu** : un point relais = une carte ; un colis déjà retiré, retourné ou dont le délai est passé **n'y est plus**.
- [ ] Le code se lit **sans réseau** : ouvre VRM une fois en ligne, puis mode avion sur l'iPhone et rouvre « À retirer ».
  (Si ça ne s'affiche pas : note-le, c'est une demande en cours, pas un blocage du lancement.)

## 6. Republication (2 min) — agit pour de vrai

- [ ] Choisis **une** annonce sans enjeu → « Republier » (Annonces → Actions → Republier, ou depuis l'annonce).
  VRM demande : **tout de suite**, **brouillon puis en ligne**, ou **brouillon**.
- [ ] **Attendu** : l'ordre est **coffre → brouillon → suppression de l'ancienne → mise en ligne** (jamais la suppression
  avant le brouillon) ; les photos, le titre, le prix, la catégorie, la taille, l'état sont identiques ; le **N° de
  rangement reste le même** ; la nouvelle annonce passe « En ligne » dans VRM une fois relue chez Vinted.
- [ ] Sans onglet vinted.fr : **rien** ne part, et c'est dit.
- [ ] Un refus de Vinted (photo, catégorie…) : la republication **s'arrête** et dit le geste ; l'ancienne annonce n'est pas
  perdue (elle est dans le coffre).

## 7. Plusieurs comptes (1 min) — jusqu'à 5 avec l'offre Extension

- [ ] Sur vinted.fr, déconnecte-toi et connecte-toi à un **2e compte** (le même onglet).
- [ ] **Attendu** : le panneau nomme **le nouveau compte** ; tout geste part **au nom de ce compte seulement** ; jamais deux
  comptes qui agissent en même temps sur cet ordinateur ; les plafonds (50 gestes/h, 15 favoris/h par défaut) sont **par compte**.
- [ ] Dans VRM, Mes comptes : chaque compte a **son logo Vinted** et sa dernière lecture datée.

## Si Vinted bloque pendant le test

Un captcha, un « trop de requêtes » (429) ou un refus (403) : l'extension **s'arrête** sur ce compte et une pastille en bas
de VRM dit quoi faire (souvent : ouvrir vinted.fr et faire la vérification toi-même). Ce n'est pas un défaut : note
l'heure et le message.

---

**À rendre à une session** : la liste avec ✅ / ❌ / « pas testé », les captures, la version de l'extension et l'heure.
Elle classera chaque ligne : **marche** · **cassé → réparé** · **à retester dans ton navigateur**.
