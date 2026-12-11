# 11 déc. 2026 — trois PR d'extension oubliées, reprises sur main (branche `claude/extension-oublies-11dec`)

Demande : reprendre #1599, #1666, #1683 (bâties sur 5.48x–5.51x, jamais fusionnées) — leur FONCTION reportée sur main
(5.598.0 servie), pas leur branche. Version d'extension réservée par le coordinateur : **5.600.0** (5.599.0 est prise par
`claude/extension-rassure-11dec`). **Résultat : aucun fichier de `vinted-sync-extension/` ne change ⇒ aucune version n'est
prise** (5.600.0 reste libre). Une version publiée ne change jamais de contenu : rien à monter, aucun zip à refaire.

| PR | branche | décision | pourquoi |
|---|---|---|---|
| #1599 | `claude/importer-photos-vinted` | **laissée dehors** | la raison du 3 déc. tient toujours (voir §1) ; sa fonction est déjà sur main par un autre chemin |
| #1666 | `claude/vente-email-marque` | **reprise (ce qui manquait)** | la marque v2 est sur main (9 déc.) ; la LECTURE de la marque sur la photo de l'e-mail de vente n'y était pas (§2) |
| #1683 | `claude/achats-autre-outil-capture` | **laissée dehors (rien ne manque)** | Kops / VTools (5.577, 5.578) fait déjà tout ce que #1683 faisait (§3) |

## 1. #1599 « VRM · Importer » sur la page Vendre — laissée dehors

Différentiel :
- main a : « Déposer N sur Vinted » (5.429, `depotprepare`) — la fiche préparée dans VRM remplie dans le formulaire de Vinted
  PAR `vrm-formulaire.js` (photos du dossier dans SON ordre, champs au libellé exact), brouillon relu, N° de la fiche lié à
  l'annonce rendue par Vinted (`lierNumeroFiche`) ; « Préparer seul » (5.438) ; la file de l'atelier « publier sur les 3
  sites d'un bouton » (5.589, `vintedfile`) ; « Publier cette fiche » (5.400, `fichepublier`, N° réservé dans l'onglet).
- manque : seulement un bouton DANS la page Vendre de Vinted (au lieu du panneau / de l'atelier), et la question « Publier
  aussi ailleurs ? » suivie de l'effacement des photos du studio sur « Non ».
- pourquoi dehors : `vrm-importer.js` est un script de contenu de vinted.fr qui pose fichiers et texte dans les champs de la
  page et envoie `input`/`change` (`dispatchEvent`) ⇒ `audit-confiance-publique` **G5** (« sur Vinted rien n'est simulé »,
  promesse publique de `public/confiance.html`) rougit — toujours vrai aujourd'hui, la règle n'a pas bougé ; et
  `importParItem` numérotait lui-même (règle des numéros §5, `audit-numero-ecrit`). Le seul chemin permis (§3 « Piloter
  souris / clavier ») est `vrm-formulaire.js`, c'est-à-dire ce que fait déjà « Déposer sur Vinted ».
- la question posée le 5 déc. (`2026-12-05-tri-pr.md`, À_DEMANDER) n'a pas de réponse écrite : « Tu as déjà "Déposer sur
  Vinted" depuis le panneau. Veux-tu EN PLUS un bouton sur la page Vendre ? ». Si oui, la reprise propre : le bouton (dans sa
  propre racine fermée, sans aucun `dispatchEvent` ni `.click()`) envoie la fiche au FOND, qui passe par le dépôt existant
  (`creerVintedFiche`, étapes `photos` / `champ` de `vrm-formulaire.js`, onglet courant) — aucune numérotation dans
  l'extension ; « Non ⇒ effacer » à refaire décider (c'est une suppression).

## 2. #1666 la vente vue par e-mail, reliée à son N° par la marque de sa photo — reprise

Différentiel :
- main a : la marque à clé v2 (9 déc. : `src/enAttente/filigraneCle.js`, `lireMarqueCle` = v2 puis v1, somme à clé), les
  photos marquées au studio / à Republier, les ventes reconnues par e-mail (#1932, autres sites), `decisionNumeroVenteEmail`.
- manque : le SERVEUR ne lisait pas la marque de la vignette de l'e-mail de vente Vinted ; l'écran Ventes n'avait pas de
  source « marque ».
- les morceaux de #1666 sur la marque v2 (`marqueDossier.js`, `marqueVerifiee.js`, Studio, Republier, background.js) sont
  déjà sur main sous la forme du 9 déc. : non repris.

Reporté (fichiers) :
- `api/_lib/vente-marque-email.js` (repris de #1666, adapté : `lireMarqueCle(rgba, w, h, cle)` de main, plus d'option
  `anciens`) ; décodeur `jpeg-js` 0.4.4 (JS pur, BSD-3, intégrité vérifiée) ajouté aux dépendances ;
- `api/email-inbound.js` : `marqueDeLaPhoto` (dans la fonction EXISTANTE, toujours 12 fonctions) branché sur la vente
  Vinted ; les suites (double vente, retrait eBay) prennent `numeroDesSuites` (N° lu et N° de la marque d'accord, sinon aucun) ;
- `src/venteEmailFraiche.js` projette `marqueEtat`, `numeroMarque` (meta, jamais `select=data`), la ligne porte
  `_numeroMarque` seulement « relie » ; `src/ecrans/Comptabilite.jsx` (`numeroVenteEmail`) : source « marque » —
  contredite ⇒ aucun N° ;
- `scripts/audit-vente-email-marque.cjs` (repris) : EXÉCUTE la vraie route sur des e-mails, clés et images INVENTÉS.

La règle : identité PROUVÉE seulement si la marque est lue JUSTE (synchro au-dessus du seuil ET somme à clé) avec la clé
du vendeur de l'adresse de RÉCEPTION, et que son identifiant est porté par UNE fiche ouverte marquée dont le N° n'est porté
par aucune autre — sinon rien (« rien », « sans-dossier », « pas-su » gardés sur la ligne pour mesurer le taux réel).
Quarantaine : rien lu, rien téléchargé. Sans clé : aucune image. Tout échec ⇒ l'e-mail est rangé comme avant (200 ; la
marque ne fait jamais répondre 503, une écriture ratée garde son 503). Aucun e-mail jeté.

Point d'appel des échecs (pour la fonction commune d'échec de `claude/extension-rassure-11dec`) : aucun geste du vendeur,
donc aucune fenêtre ; l'échec est l'état `marqueEtat` (`pas-su` · `rien` · `sans-dossier`) posé par `champsMarque` sur la
ligne `email_sale_*` — c'est là qu'un message s'accrocherait, s'il en faut un.

## 3. #1683 achats lus sur un autre outil Vinted — rien ne manque

Différentiel :
- main a : `tiers-forme.js` / `tiers-relais.js` / `tiers-parcours.js`, droits facultatifs `getkops.com`, `v-tools.com`,
  `kops.gg` (sous-domaines compris), lignes `harvest_{compte}_achats_tiers_{t1|t2|t3}` (5.577 `kopscapte`, 5.578
  `vtoolscapte`) ; `src/kopsCapte.js` (`recCapte` revérifie, identité exigée, montant incertain jamais posé) ;
  `lireAchatsTiersRelies` → `fusionAchatsImportes` (par identité) ⇒ Achats, Relier, et le prix du reçu
  (`ventilationImport` dans `ventilationDeTx`) ; l'import CSV (#1809).
- #1683 faisait : la même famille de lignes (t1/t2), la même fusion, la même ventilation, une pastille `_autreOutil`.
- manque : rien (main dit « via Kops » / « via VTools » à la place de la pastille). `src/achatsAutreOutil.js`, son audit
  et son banc ne sont pas repris : ils doubleraient `kopsCapte.js` et `audit-achats-kops`.

## Preuves

PR #1963. `audit-vente-email-marque` : 36 verts ; 13 rouges sur main d'avant ; `--prouve` 10/10 mutations attrapées. Verts : vente-email-fraiche, bordereau-des-email, colis-ventes-email, double-vente(-ailleurs), photo-vente-email, vente-mail-annonce, cloisonnement, email-*, coherence, extension-zip, identite, fonctions-api, traduction, quoi-de-neuf, marqueurs-conflit. `npm run build` : sur la CI (mémoire du conteneur).

## Non vérifié

- La vraie qualité JPEG des vignettes de Vinted (le CDN de Vinted est refusé depuis ce conteneur) : le taux de lecture réel
  se lira en production sur `marqueEtat`.
- Aucune vraie page vinted.fr ni vrai e-mail : tout est inventé dans les audits.

Geste de Julien : aucun (la clé et les dossiers marqués viennent de l'app ; pas de nouvelle extension à installer).
