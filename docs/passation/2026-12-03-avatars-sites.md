# Lot « avatars des sites » (9 déc.) — journal

Demande validée par Julien : la photo de profil de CHAQUE compte vendeur partout dans l'app, avec le pseudo.

| PR | branche | état | raison |
|---|---|---|---|
| #1878 | `claude/ext-avatars-sites` | fusionnée (voir l'historique de main) | ext. 5.586.0 `avatarsites` : photo Leboncoin et Vestiaire captée au passage, ligne `profils_sites` ; récit : `historique-vinted-extension.md` (9 déc.) |
| — | `claude/v4-avatars-sites` | poussée, NON fusionnée (exprès) | `AvatarCompte` (CompteV4.jsx) lit aussi `profils_sites` (clé `site:id`) ; le coordinateur l'intègre avec le design v4 ; `scripts/audit-avatars-v4.cjs` |

En passant : `audit-compte-restreint` E7b était rouge le 9 déc. seulement (la date inventée du profil, « 2026-12-09 »,
tombait sur la date du jour que `formeInconnue.at` porte légitimement) : la date inventée est passée à 2099-07-13,
le contrôle reste le même (aucune valeur du profil dans la forme notée).

Geste de Julien : installer l'extension 5.586.0, puis ouvrir une page de son compte sur leboncoin.fr et sur
vestiairecollective.com (la photo se range au passage). eBay : pas de photo lisible ⇒ l'initiale.
