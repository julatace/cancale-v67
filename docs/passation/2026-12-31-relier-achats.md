# 31 déc. 2026 — « Relier un achat » et la rangée d'Achats (v19-relier)

Julien a envoyé trois captures de la version EN LIGNE (5.818.4) : la feuille « Relier un achat », Achats → En chemin, Achats → Terminés.
Deux de ces écrans étaient déjà remplacés dans la version qui se prépare : la feuille par LE tableau à deux colonnes (30 déc.), les cartes
d'Achats par la rangée unique (30 déc.). On n'a donc pas redessiné : on a complété le tableau et la rangée.

## Le tableau « Relier », ouvert sur un article (src/RelierGlisser.jsx)
- En-tête : titre · « Pourquoi ? » · ✕ sur une ligne ; l'article en dessous (photo, N°, titre sur 2 lignes au plus, taille, prix).
- Les deux colonnes RESTENT (sa décision des 2 et 30 déc.) ; au téléphone, ouvert sur un article, celle des achats prend la place.
- « Suggestions » en tête (src/relier/suggestionsTableau.js : les règles d'avant, 5 au plus, avec leur raison, « Pas celui-ci ») ; rien de
  proche ⇒ aucune phrase. Une suggestion ne relie jamais : son toucher, puis « Oui ».
- Chaque achat : photo, titre, taille, état, date, vendeur (s'il est lu), compte, prix, sans « … ».
- Rendus au tableau (perdus le 30 déc. avec la feuille) : « Pas encore retirés · N » + « Je l'ai retiré » ; prendre un achat déjà relié
  ailleurs (« Déjà reliés », l'app demande de le détacher ; détenteur introuvable ⇒ rien) ; les nombres masqués, derrière « Pourquoi ? ».

## La rangée d'Achats (src/natif/ecrans/RangeeAchat.jsx) — sa décision écrite du 31 déc. au soir
Même dessin, même hauteur (68 px). À côté du titre : la puce du transporteur (pas lu ⇒ une case « ? » qui le dit) ; en haut à droite, le reçu
(lu ⇒ il s'ouvre ; sinon l'attestation de VRM). Ligne 2 inchangée (point · N° · état). Ligne 3 : prix payé, compte acheteur (si plusieurs),
logo Kops, date DITE (« acheté le », « retiré le », « arrivé le »). Tri : par la date écrite, du plus récent au plus ancien ; « signaler avant
le… » remplace l'étiquette « À valider ». « N retirés aujourd'hui » dans le titre de « À valider » (l'onglet Retirés n'existe plus).

## Les nombres (copie locale du 27 déc., lecture seule)
- « Sans taille lue » : VRAI. Sur 2 044 achats finalisés, 42 ont un détail lu, 35 une taille ; 429 autres l'écrivent dans leur titre. La
  liste « Mes achats » de Vinted ne porte pas la taille, et aucune autre ligne rangée (conversation, reçu, e-mail) ne l'a.
- « Retournés, remboursés, annulés » : classement juste (684 remboursés, 5 annulés, 1 retour, 1 litige, par le statut de Vinted). Un seul mal
  classé : « Auto-refund completed. » (anglais) comptait « pas encore reçu » et comme dépense — corrigé (`ACHAT_SANS_COUT`, `raisonStatut`).
- L'écart entre « Relier » (2 053 + 51 ; 758) et Achats (1 897 ; 682 + 9) : Achats ne compte pas les achats des comptes retirés des totaux,
  le tableau les propose encore (11 de ses 42 liens en viennent). Sur la copie : 2 003 libres et 691 exclus avec eux, 1 858 et 632 sans.
  Le tableau dit maintenant combien, derrière « Pourquoi ? ».
- Le point relais d'un achat vient de SON n° (suivi, e-mail, outil d'achat pour CETTE transaction : src/destinationAchat.js), jamais d'un
  point habituel. Dans la copie, aucun des achats en route n'a de point lu : les 38 de sa capture ne peuvent pas y être revérifiés.
- « il y a 8 h » était la date d'ACHAT : la rangée écrit « acheté le ».

## Preuves
`scripts/audit-relier-article.cjs` (+ `--mutation`), bancs `relier-article.cjs` (2 000 achats inventés, `CODE=<arbre d'avant>`),
`rangee-achat-seule.cjs` ; audits alignés sur la décision du 31 déc. : achats-six-onglets S8, kops-achats C1, mentor C4.
