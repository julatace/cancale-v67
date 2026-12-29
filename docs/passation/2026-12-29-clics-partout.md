# 29 déc. — clics-partout : chaque contrôle visible de chaque écran monté

Julien : « rien ne doit bugger ». Banc `scripts/bancs/clics-partout.cjs` (porte de sortie, écrit pour RAPPORTER, pas pour passer).

- Données : réglage « comme Julien » (`_comme-julien.cjs`, base v4 inventée), vrai build, base et API servies par le banc.
- Écrans : chaque `tab==='…'` de `src/App.jsx` (41), 390 tactile et 1512 souris ; un écran qui en redirige un autre n'est joué qu'une fois.
- Pour chaque contrôle : K1 recouvert, K2 mort (confirmé sur l'écran rechargé propre), K3 erreur, K4 grisé muet, K5 écran absent.
- Ce qui n'est PAS un défaut : un bouton réservé au clavier (1 × 1 px rogné, visible au focus), un segment déjà choisi,
  une requête de fond (sa signature apprise pendant les silences).
- Découpe CI : `BANC_LARGEUR`, `BANC_ECRANS`, `BANC_PART=i/n`, `BANC_DEPUIS`.

## Trouvé et corrigé
- 1512, eBay : l'île d'information « Mis à jour à hh:mm » (compacte, rien à ouvrir) ne prend aucun toucher (`ile.css`,
  12 déc., voulu) mais restait un `<button>` « — Fermer » : un bouton qu'on ne peut pas toucher. Elle est maintenant un bloc
  sans rôle de bouton (`src/natif/Ile.jsx`), lu par la zone `role=status`, et part seule.

## Limite de la passe du 29 déc.
La machine partagée tuait les pages (OOM du cgroup) : plusieurs écrans n'ont pas été joués jusqu'au bout (voir le rapport
de l'agent). Relancer par tranches : `BANC_PART=1/4 … 4/4`, une largeur à la fois.
