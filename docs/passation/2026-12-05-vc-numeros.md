# 5 déc. 2026 — Vestiaire : une annonce sans référence qui ne recevait jamais son N° (lot vc-numeros)

Données des bancs INVENTÉES ; aucune écriture en base.

## Le défaut (mesuré)

Banc `stock-annonces`, scénario V2 (annonce Vestiaire sans référence) : rouge 1 passage sur ~6 quand 3 bancs tournent à
la fois. L'écran restait sur « 1 annonce Vestiaire sans N° pas comptée (le N° arrive quand VRM a relu tes numéros) ».

Enquête (traces temporaires, jamais commitées) :
- dans un passage rouge, `vrm_vc_numeros` vide et `vinted_used_numeros` vide : la numérotation n'a jamais eu lieu (ce
  n'est pas l'écran qui ne relit pas : le Stock se redessine bien par `useVcLocal`) ;
- `numeroterVestiaire` n'y est **jamais appelée** ; dans un passage vert, elle l'est par `Comptabilite only="journee"`
  (Aujourd'hui), monté un instant avant le Stock ;
- `useNumerotationVestiaire` n'était monté que par Aujourd'hui et les écrans Vestiaire — alors que la numérotation
  Leboncoin / eBay (`useNumerotationSites`) l'est dans la coque (`AppCoeur`). L'app ouverte DIRECTEMENT sur le Stock
  (lien, dernier onglet) laissait l'annonce sans N° jusqu'à un passage par Aujourd'hui ou Vestiaire.

## Le correctif

`useNumerotationVestiaire()` monté dans `AppCoeur`, à côté de `useNumerotationSites` (src/App.jsx). Aucune règle ne change :
`numeroterVestiaire` garde ses gardes (version des numéros relue, nuage prêt, « je numérote moi-même », pool append-only,
`attribuerNumerosVc` ne donne qu'aux annonces SANS N°) ; un appel en vol est partagé.

## Preuves

- Banc `stock-annonces` V2 rendu déterministe : le morceau `Comptabilite` (Aujourd'hui) arrive 8 s plus tard, comme une
  app ouverte sur le Stock. **Rouge à chaque passage avant** (arbre `git archive` de main : 8 rouges, les 4 vues), **vert
  après** ; **30/30 verts** en 10 tours de 3 bancs à la fois.
- Aucun N° existant changé : audits `*numer*`, `*identite*`, `*vc*`, `*vestiaire*` verts (dont `audit-identite`,
  `audit-conflits-numeros`, `audit-garde-numeros-rapide`, `audit-numeros-clenum`). `audit-coherence` rouge à l'identique
  sur main (historique git absent de cette copie).
- `budget-vitesse` (Ma journée, Stock) : 28 contrôles dans le budget, aucune lecture en double de plus.
