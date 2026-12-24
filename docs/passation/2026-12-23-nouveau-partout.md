# « Nouveau » partout, entre deux appareils (23 déc. 2026, branche claude/nouveau-partout-23dec)

Julien : « je suis sur mon téléphone, je l'éteins, je rallume sur mon ordi 1 h après : toutes les nouvelles choses (code de
retrait, messages aux favoris, messages, annonce captée, vente, achat, nouveau tout) doivent être surlignées et mises en avant ».

## Ce qui existait (21-22 déc.)
- `src/vu/nouveaute.js` (règle pure) + `src/vu/Nouveaute.jsx` : `MarqueNouveau` (diode + « Nouveau », rangée teintée
  `data-vrm-nouveau`), « vu » après 1 s à l'écran, registre SYNCHRONISÉ `vrm_captes_vus` (SYNC_KEYS, fusion à trois voies).
- Marqué à l'écran : ventes, colis à envoyer (`expedier`), annonces, achats, retraits (codes de retrait compris, variante forte),
  messages, favoris (à choisir), e-mails (forte), Leboncoin, Vestiaire, eBay.
- La feuille « Depuis ta dernière visite » est RETIRÉE depuis le 4 déc. (Julien : « arrêter les pop-up de merde ») : elle ne
  s'ouvre plus seule ; NE PAS la remettre. La mise en avant à l'ouverture = la diode du menu + la rangée surlignée.

## Ce qui manquait (mesuré, banc `nouveau-deux-appareils`)
1. Le nombre du menu était un NOMBRE gardé par l'appareil (`vrm_captes_n`), posé au dernier passage sur l'écran :
   - vu sur le téléphone ⇒ la diode de l'ordinateur restait au nombre d'hier (14 au lieu de 9) ;
   - capté pendant l'absence ⇒ aucune diode tant qu'il n'ouvrait pas l'écran (Ventes : 0 au lieu de 1) ;
   - l'ordinateur resté ouvert ne baissait pas quand le téléphone marquait vu ;
   - nuage illisible ⇒ la diode montrait le nombre d'hier.
2. L'onglet « Annonces » de la barre du bas (identifiant `paires`) n'avait jamais de diode.
3. Favoris : la marque existait mais aucun nombre au menu (pas de `useNouveautes`) ; offres reçues et messages aux favoris
   ENVOYÉS n'étaient pas marqués.

## Ce qui est fait
- `compteGenre` / `comptesGenres` (règle pure) : le nombre se RECALCULE sur le registre du nuage, à partir de la liste
  (identité + temps) que l'appareil a vue au dernier calcul de l'écran (`vrm_captes_listes`, propre au vendeur) et du journal
  de l'extension (`capte_journal_*`, lu par FeuilleArrivee à l'ouverture et au signal de la veille) ; union par identité (un
  élément listé puis rangé de nouveau = 1 ; offre + message d'une conversation = 1 ; le n° du compte ne relie jamais) ; le journal
  ne compte pas ce qui est plus ancien que le dernier regard sur ce genre (préférer se taire) ; registre pas lu ⇒ aucune diode.
- Alias `paires` → annonces. Genres `offres` (OffresSansReponse) et `favenvois` (FavorisMessages, état `envoye`, heure relue).
- Le réglage « Dire ce que l'extension capte » coupe le toast, jamais la surbrillance.

## Ce qui reste (pas de liste avec identité + date à l'écran)
- Avis reçu, republication faite, baisse de prix faite : ce sont des ÉVÉNEMENTS du centre de notifications (`push_journal`,
  « non lue » synchronisée) ; pas de marque « Nouveau » de plus (ce serait un second registre).

## Preuves
- `node scripts/audit-nouveautes-captees.cjs --mutation` : H1-H20 + 18 mutations rouges.
- `scripts/bancs/nouveau-deux-appareils.cjs` (deux contextes, même nuage servi, forme réelle de `main` et du journal) : vert sur
  la branche ; sur le code d'avant (246ea1237f) A1, B1, C et D (nuage illisible à l'ouverture) rouges.
