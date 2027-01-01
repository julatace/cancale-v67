# 1er janv. 2027 — « Créer une nouvelle annonce » : photos abîmées, IA muette, fausse pause

Julien, captures iPhone : « Tout pu la merde ici ». Branche `claude/v21-publier-photos` (rien en ligne).

| vu | cause | correction |
|---|---|---|
| gros plans détruits par le fond blanc (mètre, doigts, logo seuls) | le masque n'était jamais jugé : le modèle trouve toujours « un objet » | `src/serie/masqueFiable.js` `jugerMasque` (article entier, net, pas coupé par les bords), dans LES DEUX chemins (`detourerSurFond`, `traiterPhoto`) ; refusé ⇒ la photo d'origine reste. Studio photo : UNE photo touchée par lui est forcée, « toutes » est jugé |
| petite tache grise | reste isolé du masque | `sansTaches` |
| catégorie, marque, taille toujours vides | 1) la consigne dit « une valeur de la liste, sinon "" » alors que ces listes, trop longues, ne partent pas ; 2) un champ lu par l'IA seule était jeté (`planAnnonce`) ; 3) la liste des marques était celle des CHAUSSURES | 1) `PRECISION_LISTES` (serveur) : l'IA les DIT, VRM rapporte la catégorie à UNE vraie feuille (`categorieVersArbre`, singulier/pluriel) ou la jette ; 2) `seules` : posé « à vérifier », jamais « sûr » ; deux lectures contraires ⇒ toujours la question ; 3) `MARQUES_VETEMENTS`, et une marque hors liste se CONFIRME d'un toucher |
| « Compléter avec l'IA » ne trouvait rien | même liste absente | la courte liste des catégories possibles part (`feuillesPossibles`) ; l'identifiant Vinted est posé avec |
| « En pause · 2/2 » | toucher un champ mettait en pause un robot qui avait fini | pas de pause sans champ restant ; la barre dit ce qui manque |
| barre par-dessus les boutons | collée même finie | elle défile une fois finie |
| prix 90 € sans rien savoir, « estimation » deux fois, deux « Pourquoi ? », « 0 sur 25 » | redites ; compteur gardé 5 min | dit une fois, un « Pourquoi ? », compteur relu après usage ; ni marque ni catégorie ⇒ pas de demande de prix dédiée |

- Seuils du masque réglés sur ses captures (12 vignettes, hors dépôt) : la principale gardée, les 11 gros plans refusés. Une paire de chaussures séparées = deux morceaux, acceptée. ⚠️ Vérifié avec le VRAI modèle : une chaussure avec de la place autour ne couvre que 8 à 16 % de la photo ; un petit objet net, loin des bords et non rectangulaire est donc gardé (ne pas remonter `couvertureMin`).
- Une étiquette ronde ou penchée, nette, peut encore passer pour un article : l'interrupteur remet l'original.
- ⚠️ `PRECISION_LISTES` vit hors d'`IA_CONSIGNES` (même règle que les favoris) : l'IA ouverte ne se referme pas. Le **banc qualité de l'IA** (Administration) reste à relancer par Julien.
- L'extension a reçu la copie de ces règles (`vrm-vrac-ia.js`) ; AUCUNE version montée, zip pas régénéré : à faire à la réunion.
- Banc `publier-photos-justes` (avant : 20 rouges sur 22), audit `audit-masque-fiable`.

## Le banc `serie` trié (rouge avant et après)

- **Banc périmé, pas l'app** : il cherchait la case « Coût d'achat » d'« Analyse de tes ventes », plus rendue. La porte est Ventes ▸
  « Coût d'achat · N/M renseignés ». Et depuis le 30 déc. « C'est ça » ouvre le tableau « Relier un achat » (rien d'écrit avant « Oui ») :
  le banc suit maintenant le geste entier, et exige que l'article désigné soit celui de la ligne touchée.
- Ses n° inventés (« ac0 ») n'étaient pas des n° Vinted : « Oui » ne reliait rien. Scénario remis en chiffres.
- Mutations rouges : porte muette, « C'est ça » muet, article suivant désigné.
- `prixachat` (même porte, pistes « marque + taille » que la règle écarte) et `saisie-serie-prix` (rouge chaque 1er du mois ; clic sur le
  champ « Payé » à l'ordinateur) remis d'équerre aussi.
- **Un vrai défaut trouvé** : la piste d'un achat en livres disait « payé 50,00 € ». Elle dit sa devise (« 50,00 GBP »).
