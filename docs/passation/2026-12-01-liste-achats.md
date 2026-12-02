# 1er déc. 2026 — « Ma liste d'achats » (lot `claude/liste-achats`) : DÉJÀ LIVRÉ pour Vinted ; eBay impossible sans lecture neuve

Demande validée par Julien : modèle + taille + prix max saisis par lui ; VRM signale une annonce correspondante parmi ce
que l'extension voit DÉJÀ (Vinted, eBay), en proposition, règle stricte, jamais d'achat automatique, aucune recherche ni
lecture nouvelle.

## Constat

C'est **« Ta liste de recherche »** (14 nov., lot messages-achats-plus, n° 111 ; `src/listeRecherche.js`, Achats › Plus) :
lignes { marque, modèle, tailles, prix max } rangées dans `main` (`vrm_liste_recherche`) ; sur Vinted, l'encart VRM
(`vinted-infos.js`, règle recopiée dans `vrm-regles-achat.js`) compare la liste à l'annonce DÉJÀ OUVERTE : marque, TOUS les
mots du modèle saisis, même pointure, prix ≤ maximum — chaque critère doit être LU (pas su ⇒ pas de signal). « Dans ta
liste » est un signal : rien n'est relié, acheté ni écrit ; c'est son toucher qui achète.

## eBay

L'extension ne lit aucune page d'annonce eBay côté acheteur (`ebay.js` ne sert que la mise en vente). Signaler sur eBay
demanderait une lecture NOUVELLE des pages d'annonces — exclue par la demande (« aucun scraping supplémentaire »). Rien
n'a été codé ; à rediscuter avec Julien s'il veut cette lecture (une page qu'il ouvre lui-même, comme sur Vinted).

## ÉTAT À LA REPRISE

Rien à faire côté Vinted. Décision attendue de Julien pour eBay.
