# 28 déc. — Vitesse de Ventes, Achats, Messages, Argent, Stock, Aujourd'hui (lot vitesse-ventes)

Julien (28 déc.) : « tout doit être beaucoup plus rapide ». Règle du lot : **aucun chiffre ne change**.

## Corrigé
1. **« À envoyer » (`rangsEnvoyerNatif`) et « En route » (`routeNatif`) sont gardés par version** (`useCalculParVersion`, clé = tout
   ce qu'ils lisent, vérifiée par `audit-calcul-par-version`). Avant : refaits à CHAQUE rendu de Comptabilite (jusqu'à ~19 rendus
   avant « prêt »). « Prêt d'avance » (`imprimerPret`) lit une `ref` : il est sorti du calcul gardé et reposé à chaque rendu sur les
   rangées gardées (`prets`), mêmes valeurs. Le geste « Imprimer » ne lit plus la `ref` pendant le calcul (fermeture différée).
   ⚠️ `memoRendu(...)` (la mémoire d'UN rendu) est une enveloppe neuve à chaque rendu : elle ne va JAMAIS dans une clé ; l'audit suit
   ce que SA règle lit (sinon la garde ratait à chaque rendu — mesuré : 7 recalculs sur 8 visites avant ce correctif).
2. **`jumellesEnvoi`** : le stock est indexé une fois par appel (par taille, ordre du stock gardé) au lieu d'être parcouru pour
   chaque vente (`indexStockJumelles`, `src/envoiAlertes.js`).
3. **`jourParis`** (`src/versementReleve.js`) : le jour de Paris d'une même date est gardé (table bornée à 20 000).
4. **`useMemeContenu`** (`src/calculParesseux.js`) : `egalCommeJson` répond sans `JSON.stringify` quand la réponse est SÛRE (même
   longueur et valeurs simples, une différence certaine) ; sinon le texte comme avant.
5. **`FiltrePlateformes`** : la mesure de la rangée ne se refait que si son contenu change (avant : à chaque rendu, une mise en
   page forcée — ~1 à 1,4 s au retour sur Achats au téléphone).
6. **Messages (`FilsTous`)** : au téléphone, le calage des deux volets (ordinateur seulement) ne lit plus la mise en page à chaque
   image (1,7 à 4,4 s mesurées) ; l'ordinateur ne change pas.

## Les mêmes chiffres — `scripts/bancs/vitesse-egalite.cjs`
Base inventée (`_base-volume`, 1 500 ventes, 800 achats, 600 annonces, 7 comptes ; les « paiement validé » à expédier, ventes
numérotées), heure figée. Pour Aujourd'hui, Ventes, Achats, Argent, Messages, Stock : le texte de l'écran et les `data-*` qui
portent un nombre ou une identité, dans l'ordre. Avant (`git archive 5d1ff0d8fb`) = après, à 390 et 1512 px. `MUTATION=1` (une
vente au prix changé, une autre retirée) ⇒ rouge (« 1 295 » → « 1 294 », « 7 915,00 € » → « 7 886,00 € »). Les règles elles-mêmes :
`scripts/audit-vitesse-ventes.cjs` (oracles recopiés, 9 mutations rouges).

## Mesuré, et ses limites
Machine partagée : charge 10 à 50 sur 4 cœurs pendant tout le lot ; deux passages de la MÊME construction varient du simple au
double. Les temps d'écran entiers ne départagent rien ; ce qui se lit : le coût des fonctions visées dans les profils CPU (390 px,
CPU ×4) — `mesurer` au retour sur Achats 1 427 → 567 ms, Messages au retour 8,4 → 3,6 s de script (`verifier`/`vu` du titre, qui
payaient la mise en page invalidée par `caler`), Stock au retour 3,2 → 0,6 s. Sur la base inventée, `rangsEnvoyerNatif`, les
jumelles et `useMemeContenu` coûtent moins de 100 ms : les grands chiffres du brief venaient de SA base, pas mesurable ici.

## Pas fait, et pourquoi
- **Différer la section des bordereaux** : son calcul est maintenant gardé ; la différer change ce que l'écran montre pendant la
  première seconde (et le banc d'égalité) pour un gain non mesurable ici.
- **Listes de plus de 100 rangées entières** : aucune trouvée (Achats 100 par page + « Voir plus », Ventes et Stock 60, Messages 50
  par compte ; compté dans le DOM à 1 500 ventes).
- **CLS** : inchangé par ce lot, mais au-dessus de 0,02 AVANT comme après sur la 1re visite au téléphone : Achats (le bloc
  `.vrm-tache` de l'écran quitté, 0,16 à 1,0), Messages (`.vrm-market-space` qui remonte, 0,24), Stock (0,13). À traiter à part.
- Restent chers, non touchés : `entreesCalmes.traiter` (`getAnimations`), `useTitreReduit` (`getClientRects`), l'effet de
  `CaptureCopie`, `porteHorsLigne`.
