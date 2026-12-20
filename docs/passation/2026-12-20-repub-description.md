# 20 déc. 2026 — « La description, VRM ne me l'a pas donnée » (repub-description)

## Ce que Julien a vu
Essai réel vers 18:30 UTC (extension servie de main, 5.706) : il republie une annonce, « la description, VRM ne me l'a pas
donnée ». Même essai : la nouvelle « Nike shox tl hyper royal Blue · 42 » en tête d'Annonces sans N°, l'ancienne (laissée en
ligne exprès) pas reconnue, aucun « supprime l'ancienne ».

## Chemins vérifiés (description de l'origine → nouvelle annonce)
| chemin | verdict sur main |
|---|---|
| Atelier, requêtes (défaut) : `recreerVinted` → `recreerParRequetes` | OK — fiche ≥ 5 car., sinon coffre, puis la description VIVANTE (`item_upload/items/{id}`) gagne ; aucune connue ⇒ arrêt AVANT tout geste (`recreer_sans_description`). `audit-repub-copie-fidele` vert. |
| GET `item_upload/items/{id}` refusé (403/5xx) | OK — fiche/coffre ; aucune ⇒ arrêt (la lecture ratée relance `apprendreRecetteVinted`, sinon « description-absente »). |
| Mise en ligne (`corpsCompletion`, `appliquerBrouillonLu`) | OK — le corps du brouillon garde `description` ; le brouillon relu ne la remplace que par une ≥ 5 car. ; `poserRecetteFidele` ne touche jamais `description` (CHAMPS_DE_L_ATELIER). |
| Brouillon à valider (`attendreValidation`) puis « Valider » | OK — le corps rangé (`vinted_brouillon_{id}`) porte la description. |
| Reprise d'un brouillon (`refaire`, l. ~22541) | OK — < 5 car. ⇒ fiche/coffre, sinon arrêt « rien n'a été touché ». |
| Formulaire (réserve, `vrmRepubChemin='formulaire'`) | **TROU** — `ecartsBrouillonFormulaire` relisait tout SAUF la description : vide/coupée au collage ⇒ l'ancienne supprimée quand même. Corrigé (5.729.0). |
| **Republier à la main (app)** | **TROU** — la feuille ne lisait QUE `coffre.desc` (mesuré le 15 août : 0/25), jamais `vinted_item_details[id].description` ; au pas 2 (« Supprime l'ancienne ») rien ne disait qu'elle manquait ; au pas 3 elle était repliée, « Ouvrir Vinted » ne copiait que le titre ; le N° seul pouvait passer pour la description. Corrigé. |
| Kit « à la main » plusieurs articles | même trou (coffre seul) — corrigé (fiche puis coffre). |
| Leboncoin / eBay republier | `copieRepubLbc` refuse une copie sans description (`copie-incomplete`) ; pas touché. |

## Ce qui est fait
- `descriptionConnue` (src/republierGuide.js) : fiche de la page, puis coffre (même ordre que l'extension) ; jamais inventée.
- « Republier à la main » : la description de l'origine ; pas 2 « Description pas lue : copie-la avant. » si inconnue ;
  pas 3 bouton visible « Copier la description » (ou « Description pas lue : copie-la depuis Vinted. ») ; relue au retour
  dans l'app tant qu'elle manque. Le N° seul n'est jamais présenté comme la description.
- Extension 5.729.0 : la description relue dans le brouillon du formulaire (écart ⇒ arrêt avant la suppression).

## Preuves
- Banc `scripts/bancs/republier-main-description.cjs` (390 sombre/clair) : 24 verts ; sur origin/main (ab83e81dc3,
  `git archive` + build) 10 rouges (D1–D5 ; D5 rouge parce que le bouton n'existait pas).
- `scripts/audit-repub-description-formulaire.cjs` (vrai background.js) : vert ; origin/main 3 rouges ; mutations (contrôle
  retiré ⇒ 3 rouges ; normalisation CRLF retirée ⇒ R1 rouge).

## Le N° absent et l'ancienne pas reconnue (même essai) — DIAGNOSTIC, pas corrigé ici
`src/ecrans/Comptabilite.jsx` `<repub-main-attente>` + `attenteRepubMain` (src/republierMain.js) : un suivi « Republier à la
main » ouvert sur CE compte ⇒ toute nouvelle annonce dont les photos ne sont PAS ENCORE LUES (marque) attend **jusqu'à 24 h
sans N°, sans question, sans rien dire** ; la carte « ancienne encore en ligne » (`aDireRC`) ne part que si la marque est lue.
La lecture des marques ne se fait que quand l'extension voit les photos (navigation sur vinted.fr) — d'où « la lecture ne se
fait que si je navigue ». La ligne d'infos est aussi cachée 20 s (`numPasSu`). Pose/lecture complète du filigrane : train 4.
À faire (train 4 / agent photos) : lire les marques des nouvelles annonces du compte sans attendre la navigation, et DIRE
l'attente sur la rangée (« Filigrane pas encore lu »).
