# 26 déc. 2026 — Relier : figé dans le temps, un toucher, le suivant aussitôt (`claude/ro-relier`)

Julien : « quand on relie un achat, une vente, une annonce, ensemble, vraiment tout, que ça soit parfait, figé dans le temps. Je veux
que ce soit simple. Une expérience unique où les gens se disent : waouh, le temps que je gagne. »

## 1. Mesuré (copie du 26 déc., lecture locale, comptes seulement)

| quoi | nombre |
|---|---|
| liens achat → article | **43** (37 sur une fiche d'annonce, 6 sur une ligne de vente), 43 achats distincts, aucun doublon |
| perdus depuis le 1er déc. (39 liens alors) | 0 |
| achat retrouvé dans les achats lus | 42 / 43 (le 43e ne tient que par sa copie `buyFrom`) |
| copie de l'achat complète (titre, photo, prix, date, compte) | 43 / 43 ; copie de l'ANNONCE et de la VENTE : 0 / 43 |
| chaînes entières (achat + annonce + vente) | **23** (19 par l'identité de Vinted, 4 par un ancien verrou : le registre n'en retient que 19) |
| à deux jambes : annonce pas encore vendue, encore lue | 4 |
| annonce ni lue, ni vendue (partie du dressing) | **10** — tout tient à la fiche seule |
| à une jambe : lien sur la vente, annonce inconnue (« Attente Vinted ») | **6** |
| sans prix d'achat | 1 · sur un compte caché : 1 · fiche republiée reliée : 0 |
| achats finalisés encore libres | **1 979** (le vrai manque : relier était trop long) |
| verrous vente → annonce (`vinted_txn_link`) | 644 ; 0 contredit par Vinted |
| … vers une annonce sans fiche | 261, tous confirmés par Vinted (la vente porte ses propres données) |
| … **contradictoires** : une annonce « vendue » 2 à 21 fois, ventes finalisées | **22 annonces** (anciens verrous posés par titre en août) |

Pertes POSSIBLES trouvées à la lecture et reproduites par l'audit (aucune n'avait encore frappé ses 43 liens) :
1. republiée avec un N° posé à la main (ou une ancienne sans N° / d'archive) : le lien restait sur l'annonce disparue ;
2. republiée avec son N° : le lien était sur DEUX fiches — un lot de 2 se croyait complet, « Délier » le laissait sur l'ancienne ;
3. lien porté par la vente, vente annulée puis revendue sous un autre n° : la nouvelle vente n'avait pas d'achat ;
4. corriger le prix d'un article relié DÉLIAIT l'achat ;
5. un ancien verrou partagé : un achat relié à cette annonce compterait dans 2 à 21 ventes. ⚠️ **PAS corrigé** : ne plus suivre ces verrous
   changerait des N° affichés sur d'anciennes ventes — décision de Julien ;
6. relier vite : chaque lien attendait les 500 ms du précédent (10 liens en 13 s, 6 écrits ; l'app fermée perdait les autres). Un geste
   sur un lien est maintenant écrit sur l'appareil tout de suite.

## 2. Figé : un registre à part (`src/relier/lienFige.js`, pur · `lienFigeStore.js`)

- SA ligne `app_data` `vrm_liens_figes`, hors de `main` : une panne, une restauration ou une copie partielle de `main` n'y touche pas.
  Les anciens registres restent la source que tout l'app lit ; rien n'y est effacé. Aucune migration : à la première lecture réussie, les
  liens d'avant sont AJOUTÉS (jamais ranimés).
- Une entrée = l'achat, ses annonces, ses ventes (copie : titre, photo, prix, date, compte, N°, transporteur), l'état des ventes, relié
  le / délié le. Append-only ; un champ connu ne change plus, un vide se remplit ; seuls l'état et le prix d'achat bougent.
- Nourri par `save` (App.jsx, `save.liens`) : aucun geste ne peut l'oublier. Envoi : lire → unir → écrire si `rev` n'a pas bougé ; lecture
  ratée ⇒ rien d'écrit ; écriture ratée ⇒ gardé, renvoyé.
- La chaîne se complète seule par identité (`useLiensFiges` : transaction → item_id de Vinted ; republication `recrees`). Deux nouvelles
  annonces ou deux bonnes ventes ⇒ aucune choisie. Le lien va sur la vente qui remplace une vente annulée.
- Un lien PERDU (la clé n'existe plus ; un « Délier » la laisse à `null`) revient après deux lectures de la base à une minute d'écart ;
  jamais par-dessus une saisie, jamais sur une fiche qui n'existe pas.
- `supabase/migrations/081-liens-figes.sql` : BROUILLON (pas appliquée) — la base remet ce qu'une copie partielle retirerait.
- Limite : la photo est figée par son adresse, pas par ses octets. Si Vinted la retire, la vignette manque (le reste tient).

## 3. Simple

- UNE feuille partout (vente, annonce, fiche, achat). « Relier un achat » d'une annonce ouvrait « Relier en glissant » : elle ouvre la feuille.
- Les deux photos, le bénéfice que ce lien donnera, « Relier » : un toucher ; les photos se rejoignent (240 ms) ; **le suivant est déjà là**
  (seulement les articles qui ont une proposition ; plus aucun ⇒ la feuille se ferme). Le dernier lien reste en tête, avec « Annuler ».
- Le bouton du suivant ne prend rien ses 350 premières ms : un double toucher ne relie jamais deux articles.
- Fiche de l'article : Achat → Annonce → Vente → Bénéfice (`ChaineLien.jsx`), lue dans le registre.
- Retirés : la phrase « Relier compte ce prix… », le mot « Pourquoi : ».

## 4. Offre

`achatsRelies` (plan-offres) : Pro et Elite. Gratuit et Starter voient la case, elle ouvre l'offre, rien n'est écrit
(`src/abonnement/achatsReliesOffre.js`) ; un lien déjà fait reste visible et déliable.

## 5. Preuves

- `node scripts/audit-lien-fige.cjs` ; `--mutation` ; `--src <src d'avant>` : rouge (T3a, T3b, T10a, registre absent).
- `node scripts/audit-lien-fige-sql.cjs` (PostgreSQL jetable) ; `--sans` : rouge.
- `scripts/bancs/relier-dix.cjs` : 10 liens, touchers et temps, `AVANT=1` compte seulement.
- Touchers pour relier 10 achats (même banc, base inventée, code d'avant puis d'après) : téléphone **44 → 12**, ordinateur **27 → 11 à 12**.
- Rejeu des vraies règles sur la copie réelle (local, hors dépôt) : 43 liens avant, 43 après ; 43 prix, 43 N° et 43 copies d'achat égaux ;
  0 écriture automatique ; anciens registres et `main` au même octet ; registre 37 Ko.

## 6. Revenir en arrière

Revenir au code d'avant suffit : les anciens registres n'ont pas changé et restent complets. La ligne `vrm_liens_figes` est alors
ignorée (aucun autre code ne la lit).
