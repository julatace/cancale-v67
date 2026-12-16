# 12 déc. — Vestiaire comme Vinted, Favoris lisibles, brouillon qui attend sa mise en ligne

Branche `claude/vc-favoris-comme-vinted-12dec`, partie de `claude/ext-vc-favoris-robot-12dec` (#2007 : le refus 400 des
messages aux « j'aime » Vestiaire, diagnostiqué et corrigé ; ce lot le contient).

## Ce que Julien a demandé

- « envoie fav marche pas sur vestiaire je veux que l'affichage et l'animation soit comme vinted » (capture : « Envoi
  arrêté : 0 envoyés… refus 400 », version sans #2007).
- « affichage de merde sur vinted » (capture : Favoris, bloc des lots avec une grande photo grise derrière le texte, un
  long paragraphe, « 73 favoris » répété sous « Tous 73 »).
- « j'ai demandé a republier pas a mettre en brouillon … il faut que ca publie » ; puis : garder le délai de 15 min
  (« J'ai regardé trop tôt »), « il faut informer … que VRM publiera ensuite le brouillon », « il faut pas laisser le
  vendeur aller sur Vinted en attendant ».

## Ce qui est fait

1. **Vestiaire : la fenêtre de Vinted.** `vrm-action.js` est chargé sur Vestiaire (manifeste). Sur Vestiaire il lit SA
   clé, `vrmActionVc` (jamais l'action Vinted) ; le fond la publie depuis la file `vrmVcFavFile`
   (`publierActionVc`, pouls toutes les 20 s pendant `deroulerVcFav`, compte de l'onglet vérifié par
   `etatActionVcPourEcran`). Les lignes portent titre et photo (images.vestiairecollective.com). « Tout arrêter » ⇒
   `arreterVcFav` ; pas de « Pause » sur Vestiaire (la file n'en a pas).
2. **Favoris Vinted, le bloc des lots** (`vrm-badge.js`) : le paragraphe passe sous « Pourquoi ? », la vignette est
   une vraie image de 48 px (une plage unie sans photo), le bouton est une pilule visible (la règle v4 `!important`
   des boutons secondaires effaçait son fond et son contour) ; « N favoris » n'est écrit que s'il dit autre chose que le
   segment.
3. **Republier, brouillon qui attend** : avec « Publier automatiquement » (15 min par défaut, inchangé), le résultat
   `attente` n'est plus pris pour un échec (« Pas de réponse claire de Vinted ») et Vinted n'est plus libéré :
   l'écran reste devant la page et dit « Brouillon prêt · VRM le met en ligne à HH:MM · dans N min ». Le fond tient
   cette attente pour vivante jusqu'à l'heure prévue + 5 min (`actionVivante`, `ATTENTE_PUB_MARGE_MS`), même sans
   pouls ; `miseEnLigneTick` la finit (`finAttentePublication` : bilan, puis l'écran part si c'était la dernière).
   Au-delà de l'heure + 5 min sans fin, rien ne retient la page.

## Preuves

- Banc `scripts/bancs/ecran-attente-vc.cjs` (vrai `vrm-action.js`, vrai `actionVivante` du fond) : 10 verts ; sur
  l'arbre d'avant (`BANC_EXT`) : 6 rouges (A0, A1, V1 × 2 thèmes).
- `agent-panneau` : 57 verts, captures regardées (lots).
- Audits atelier : repub-programmee 22, repub-verification 15, republier-sans-risque 23, ext-5438 65 — verts.

## Pas fait

- L'atelier « Republier » à plusieurs articles « ne marche pas » (Julien) : ses audits passent, le journal de la base
  s'arrête au 9 déc. ; il faut SA capture ou le message affiché pour trouver l'endroit. Rien n'a été deviné.
