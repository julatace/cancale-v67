# 30 nov. — La copie fraîche : l'écran de la dernière fois tout de suite, daté, puis relu en place (branche `claude/copie-fraiche`)

Suite de `2026-11-30-apparition-fluide.md` (§4 « Reste ») et du diagnostic `2026-11-30-structure-donnees.md` (lots S1c/S1d).
Décision de Julien (30 nov., « ok fais tout ») : **au démarrage, VRM affiche tout de suite les valeurs de la dernière fois,
marquées « Mis à jour il y a… », puis les met à jour sans déplacer l'écran.**

## 1. Ce qui était mesuré (banc `apparition-fluide`, 390 × 844 @3, sombre, ×4, base inventée)

1. **Au chaud, Ma journée n'avait presque jamais sa copie.** `CaptureCopie` (et `CaptureInstantane`) se lançaient quand
   l'écran était COMPLET (`useAttenteComplete`) — mais Ma journée, retenue par ses lectures de tête (`useLectureEcran`), était
   encore CACHÉE : la racine prête n'existait pas, la prise échouait une fois, et rien ne la relançait (l'observateur de
   mutations n'était posé que sur une racine trouvée). La copie n'était prise qu'à la sortie de page (`pagehide`, écriture
   IndexedDB souvent pas finie). D'où « logo jusqu'à 6,2 s puis squelette » (planche `apres-chaud-journee` du lot d'avant), ou
   l'ANCIEN instantané (autre mise en page : « 70 colis à envoyer · Vérification… ») puis l'écran vrai ~5 s plus tard.
   Sonde : `vrm_copie_index:*` absent après 18 s sur Ma journée ouverte.
2. **Une copie ne se réécrivait pas quand un chiffre changeait au milieu** : l'empreinte anti-doublon de `ecrireCopie`
   regardait la longueur et les deux bouts du HTML. « À envoyer 2 » devenu « 5 » (même longueur) ⇒ copie jamais réécrite ⇒
   à l'ouverture suivante, 2 puis 5.
3. **Les montants manquaient à la copie** : les nombres de l'app sont des `<bdi class="sb-nb">` ; `bdi` n'était pas dans la
   liste blanche du nettoyage ⇒ retiré avec son contenu. Le grand chiffre d'Argent (« 8 680 € ») et de Ma journée (« 75 € »)
   arrivait avec l'écran vrai et poussait tout de ~20 px (Argent).
4. **La copie d'avant l'app (`#vrm-apercu`) se mettait en page autrement** (« titres de rangées sur 2 lignes », noté au lot
   d'avant) : l'app pose `* { box-sizing: border-box }` à son montage (style en ligne de `AppCoeur`), la copie peinte avant ne
   l'avait pas ⇒ la case d'une rangée faisait 56 px au lieu de 48, « New Balance xt-6 taille / 40 » sur deux lignes, puis
   tout se recalait à l'arrivée de l'app.
5. **Une valeur du CODE prise de la copie** : « installe la 5.465.0 » (version d'extension attendue de l'ancien build) montrée
   par la copie puis « 5.467.0 » par l'écran vrai.
6. **La pastille de Messages (21)** copiée dans la coque disparaissait à l'arrivée de l'app (relue plus tard), puis revenait.

## 2. Ce qui est fait (aucune règle métier, aucun chiffre calculé ne change)

- `src/App.jsx` `CaptureCopie` / `CaptureInstantane` : prises quand l'écran est COMPLET **et MONTRÉ** (`useEcranMontre`) ; la
  première 4 s après l'écran montré, puis après 2,5 s de calme (pas entre deux arrivées de lecture), jamais repoussée plus de
  12 s (`CAPTURE_ATTENTE_MAX_MS`) ; la sortie de page la prend toujours.
- `src/copieEcran.js` :
  - `empreinteTexte` (FNV sur tout le texte) : une copie est réécrite dès qu'UN caractère change ;
  - `bdi` dans la liste blanche ;
  - `build` retenu dans la copie (`__BUILD__`) ; `masquerVersionsAutreBuild` : copie d'un AUTRE build ⇒ tout élément qui écrit
    un numéro de version (`RE_VERSION_CODE`, « 5.465.0 ») est masqué (`visibility:hidden`, sa place gardée) jusqu'à l'écran
    vrai, qui l'écrit avec la valeur du code chargé ;
  - `coqueAvecEcran` : une copie prise plus bas dans la page (sans coque) remet SON écran dans la coque rangée — la copie
    d'avant l'app et celle de l'app disent la même chose ;
  - la pastille de la bulle Messages n'est plus copiée dans la coque (elle apparaît une fois, relue).
- `index.html` : `#vrm-apercu, #vrm-apercu * { box-sizing: border-box }` — la copie d'avant l'app a la règle de boîte de l'app.
- `src/CopieEcran.jsx` : un toucher sur la copie (inerte : aucun geste n'en part) change la mention en **« Relecture en cours,
  un instant »** 2,5 s (`natif.copie.relecture`, 5 langues) — le bouton est visible, le geste attend la relecture.
- `src/nouveautes.js` : « Ouverture : ton écran tout de suite ».

### Garde-fous (§4/§5) — inchangés, et pourquoi la copie reste INERTE
La copie est du HTML rendu (projection nettoyée), jamais une donnée rendue à l'app : rien ne la relit pour un N°, un prix,
un envoi ; aucune écriture, aucune décision. **Rendre l'écran vrai (React) depuis les lignes de l'appareil** (S1d au sens
fort) a été écarté pour ce lot : Ma journée, Ventes, Annonces publient en écrivant (`vinted_nums_physiques`,
`vrm_colis_aposter`, `widget_stats`, numéros…) — un rendu sur des lignes NON relues ferait écrire ces publications et
décider sur une valeur non relue (§5). Le gain visible (l'écran complet à ~1,3 s) est obtenu sans ce risque ; la copie
cède la place à l'écran vrai d'un bloc, au même endroit.

## 3. Mesures (8 passes ALTERNÉES main / branche, 390 ×4, `ECRANS=journee`, même machine chargée)

« complet » = nouveau jalon A4 du banc : la première image à partir de laquelle toutes les suivantes ressemblent à l'écran
posé (à 8 % près ; le logo, un squelette, un instantané d'une autre mise en page n'y sont pas), en ms depuis la navigation.

MESURES_ICI

## 4. Preuves

PREUVES_ICI

## 5. Reste

- Ma journée à FROID (aucune copie : première ouverture du jour, ou nouvel appareil) reste ~8 s jusqu'à l'écran posé : c'est le
  fil (S2) et la cloche, pas la copie. Une copie d'un autre JOUR n'est jamais montrée (les écrans disent « aujourd'hui »).
- La copie reste inerte : un geste attend la relecture (« Relecture en cours »). L'écran vrai depuis le magasin (S1d au sens
  fort) demande d'abord que chaque publieur refuse une ligne `source:'appareil'`.
- Un passage gris d'une image (50 ms) quand la copie d'avant l'app laisse la place à celle de l'app (fondu de l'écran de
  démarrage) sur Ventes.
- Mention : « Mis à jour il y a… » (le libellé existant), pas « relu il y a… ».

## 6. Gestes de Julien

Aucun.
