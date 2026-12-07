# Ce qui n'est pas fini

## PR de cette session encore ouvertes au 3 déc.
| PR | quoi | état au 3 déc. |
|---|---|---|
| #1593 `claude/accueil-public` | page d'accueil publique graphite, « Vends. VRM s'occupe du reste. », logos, image compta | Un agent la finit : **police système par défaut** (aucun téléchargement ; Julien peut demander Inter), vidéos et mouvement ÉTEINTS (`src/accueil-reglages.js`, constantes à `false` — il les veut plus tard). Fusion si CI sans rouge nouveau ; sinon récit `2026-12-03-accueil-public.md` sur la branche. |
| #1610 `claude/chargement-sans-vide` | chargement : la forme de l'app au lieu du logo, « Vu à hh:mm » | L'agent d'origine a été perdu au redémarrage. Un agent la reprend ; même règle (fusion ou récit `2026-12-03-chargement-sans-vide.md`). |

⚠️ Vérifier sur GitHub l'état réel de ces deux PR avant d'y toucher (fusionnées ou non).

## Fils qui attendent Julien (rien à coder avant)
1. **Commandes Vinted** : il installe 5.501.0 et ouvre « Mes commandes » (Vendus, puis Achetés) → `03-suite-exacte.md` §1.
2. **Favoris** : son premier vrai envoi avec 5.501.0 → §2.
3. **Bordereaux A4** : sa prochaine vraie impression → §3.

## Questions posées à Julien, sans réponse
- Retirer les pseudos Vinted encore dans le dépôt (demande une extension neuve).
- Valider « les liens manuels vente ↔ annonce posés du 24 nov. au 2 déc. sont ignorés » (conséquence de #1663).
- Lignes de Ventes plus denses ?
- Leboncoin : refus d'offres par lot ?

## PR des autres sessions
Tri complet dans `2026-12-02-reste-a-faire.md` §1 (#1659 budget d'abord, puis eBay #1649/#1661, etc.).
Extension : tout nouveau lot prend un numéro **> 5.501.0** (les PR #1596, #1599, #1601, #1622, #1635 portent
des numéros plus bas : à renuméroter avant toute fusion).
