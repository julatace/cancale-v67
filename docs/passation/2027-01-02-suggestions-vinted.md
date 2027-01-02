# Ce que Vinted propose d'après les photos (2 janv. 2027)

Julien : « pour la publication d'annonces, souvent Vinted maintenant arrive à trouver la catégorie et le titre tout seul juste à base des photos […] ça peut peut-être être une idée ».

**Ce qu'on sait** : aucune source publique ne donne l'adresse ni la forme de cette proposition (deux recherches web, 2 janv. ; l'aide de Vinted décrit encore un choix à la main : https://www.vinted.co.uk/help/4/375-uploading-step-by-step). **Pas su** : si elle existe sur vinted.fr (le site) ou seulement dans l'app, et sous quelle forme. Rien n'est écrit en dur ni deviné.

**Pourquoi VRM ne rejoue aucune demande** : le dépôt de VRM passe par la page « Vendre » de Vinted. C'est la page qui reçoit les photos, donc elle qui demanderait la proposition. VRM n'a qu'à lire. Zéro requête de plus.

**La règle**
- `inject.js` `<suggestion-page-regle>` : sur la page de vente seulement, une réponse 2xx de Vinted dont la DEMANDE cite une photo que Vinted vient d'accepter (identifiant, session d'envoi, adresse) et ne porte pas déjà une catégorie.
- `background.js` `<suggestion-vinted-regle>` : la catégorie est une feuille de la liste réelle, sinon rien. Rangé dans ce navigateur : `vrmSuggVinted` (par photo, 14 j) et `vrmSuggApprise` (la forme : adresse sans identifiant, noms des champs ; ni jeton ni valeur).
- Dépôt (`creerVintedFiche`) : après les photos, 3 s d'attente au plus (7 s si Vinted l'a déjà fait ici). La réponse lue, sinon ce que le formulaire affiche maintenant et n'affichait pas avant (`lireRempli`). La catégorie de Vinted remplace celle que VRM a choisie « à vérifier », si la taille et l'état de la fiche y existent. Sinon celle de VRM reste.
- Brouillon déjà chez Vinted, sans catégorie : celle proposée pour SES photos, avant l'IA. Sans titre : celui de Vinted, dit « à vérifier ».
- Jamais : sa catégorie, son titre, le prix. Une catégorie que VRM juge sûre (deux lectures d'accord) reste aussi.

**Non fait** : la demande à l'IA de VRM a lieu avant les photos (elle sert de repli), elle n'est donc pas économisée au dépôt. La couleur, la marque et l'état que Vinted remplirait seul ne sont pas repris ; une couleur cochée par Vinted en plus de la sienne serait dite comme un écart.

**Pas prouvé** : rien n'a été vu d'une vraie réponse de Vinted. L'audit utilise des adresses et des réponses inventées.

Preuve : `scripts/audit-suggestions-vinted.cjs` (18 rouges avant, 31 verts après, 11 mutations).
**Geste de Julien** : installer la prochaine version, puis ajouter des photos sur vinted.fr → Vendre, une fois. Le compteur `sugg_vinted_vue` (ou `sugg_vinted_formulaire`) du diagnostic dit si Vinted propose quelque chose ; `sugg_vinted_hors_liste` dit qu'une réponse a été vue mais pas comprise.
