# 19 déc. — Achats refait au téléphone (branche `claude/achats-refonte-19dec`)

Julien, sur son iPhone (mode sombre) : « trop vibe codé… pas compréhensible, trop brouillon… catastrophique », « ça me
propose des points relais que j'ai même pas choisis », puis « le colis Chronopost, je l'ai retiré tout à l'heure, et il
n'est pas du tout dans mon secteur ». Ses captures portent des données réelles : rien n'en est recopié ici. Les bancs
servent une base inventée.

## Mesuré sur la vraie base (lecture seule, projections scalaires)

- **Le colis Chronopost « pas retiré »** : un achat du 16 déc. sur le gros compte. Vinted nommait le point relais choisi ;
  Chronopost l'a gardé dans **son agence** et son e-mail (même n° de suivi) nomme l'agence. La ligne `email_track_` d'un
  n° est réécrite par le dernier e-mail : le point montré vient donc de CE colis, pas d'une ressemblance. Côté
  transporteur, les derniers codes étaient `MD` (« mis à disposition au point de retrait ») puis `I` (« en attente ») :
  aucun des deux n'était connu de `CP_CODES`, l'état restait `inconnu`. Il n'y avait aucune fin à prouver : le colis
  était encore à l'agence. Les deux colis Chronopost qu'il a réellement retirés ce jour-là, à sa consigne, étaient bien
  finis (`D` « Livraison effectuée »).
- **Codes Chronopost relevés** sur toutes les lignes `transp_chronopost_*` : en plus des connus, `EC TP O EI T S IS`
  (trajet), `MD` (disponible), `I` et `FI` (messages ; `FI` est toujours suivi d'un `D`).
- **Statuts « lus il y a 26 jours »** : trois comptes d'achat ne sont plus ouverts dans son navigateur (dernière lecture
  de « Mes commandes » les 11, 22 et 23 nov.). Ce n'est pas un défaut de code : l'extension ne lit que les comptes des
  onglets. Le gros compte avait été lu la veille au soir.
- **Points relais « pas choisis »** : des e-mails réels du transporteur ou de Vinted pour les mêmes colis, sur un compte
  jamais relu depuis octobre-novembre. La règle les mettait déjà « à vérifier » (au point depuis plus que la garde), mais
  l'étiquette de la liste (`etapeAchat`) disait « À retirer » sans consulter cette règle.
- **« 1830 achats sans n° de suivi »** : le compte prenait tout l'historique, finis compris.
- **Points relais « 0 point »** : les lignes Chronopost ne portent qu'un nom, celles de Mondial Relay rien ; le point de
  l'e-mail du colis n'était pas lu.

## Corrigé (par identité seulement)

| règle | où | preuve |
|---|---|---|
| `MD` = disponible (détail `agence` dans une agence Chronopost), `I`/`FI` = messages, `EC TP O EI T S IS` = trajet | `api/_lib/transporteurs.js` | `audit-statut-transporteurs` (rouge sur l'arbre d'avant et par mutation) |
| un achat que la règle des retraits met « à vérifier » (`pickupUnion.txAVerifier`, par SA commande) est « À vérifier » dans la liste | `src/App.jsx` `etapeAchat`, `src/ecrans/Comptabilite.jsx` | `audit-achats-refonte-regles` E1–E6 |
| « sans n° de suivi » : achats en route ou au point seulement | `Comptabilite.jsx` `nSansSuivi` | S1 |
| Points relais : le point écrit dans l'e-mail du n° de CE colis (`lieuDeEmail` + `identitePoint`), une rue sans numéro ne fabrique rien | `src/statsTransporteurs.js`, publication dans `Comptabilite.jsx` | P1–P4 |
| « SMS pas relié » et « e-mail sans n° » disent leur raison | `src/retraitsVue.js` `mentionVerif` | V1–V2 |
| « À régler » ne redit pas « colis à vérifier » sur la vitrine | `src/designV2/ARegler.jsx` (`sans`) | V3 |

## L'écran (téléphone)

- Le choix « tableau » gardé d'avant (rangée de sites, comptes, fraîcheur, recherche, « Choisir une action », Compte,
  Trier, Filtres, onglets soulignés) est remis **une fois** à la vitrine (`vrm_achats_vue_tel_v3`). C'est une préférence
  d'affichage, pas une donnée : le tableau reste joignable par « Liste ». Les bancs qui jugent l'ancien tableau posent
  la marque (leur choix est postérieur à la remise).
- **Au dessin de « Mes chiffres »** (19 déc. au soir, Julien : « c'est ça que je veux pour le site », PR #2282) :
  en haut, la rangée de statuts (les puces `stc-b`, celles de Mes chiffres), puis UNE rangée de puces
  « Filtres ▾ · Chercher » (même dessin que ses « Site ▾ · Compte ▾ ») ; « Filtres ▾ » ouvre la feuille d'Achats (comptes,
  chercher, trier, liste, sites). Puis le **héros « Colis à retirer »** : `GrandChiffre` de `src/natif/v4.jsx` (le même
  composant que Mes chiffres : libellé gris, grand chiffre gras, une ligne grise « N points · Le plus pressé : … · quand »),
  sans carte, et le seul bouton plein, « Codes », qui ouvre le comptoir du plus pressé. Un point nommé « Agence Chronopost » se dit.
- Le « ⋯ » de la tête reste le rond d'origine. Une pilule « Filtres » posée dans la tête cassait la géométrie v4
  (banc `onglets-v3` V8 : chaque rond fait 38) ; elle est passée dans la page.
- Les rangées de codes montrent l'icône d'un colis, plus une silhouette de chaussure.

Bancs : `onglets-v3` (géométrie de la tête, vert) ; `achats-filtres` et `achats-vue` (hors CI) étaient déjà rouges sur `main` du 18 déc. (mêmes 21 et 7 rouges, mesuré avec le build de `main`) : pas touchés. `scripts/bancs/achats-refonte.cjs`, qui pose l'état de Julien (« tableau » choisi avant). Pas encore fait :
l'ordinateur garde sa barre (compteurs, recherche, tri) et « Photos · Liste ». H1 n'y est jugé qu'au téléphone.

## 19 déc. au soir — fait, et ce qui reste (à reprendre par la session suivante)

Fait (branche `claude/achats-refonte-19dec`) :
- Points à la **même adresse** (même code postal + même rue, jamais deux identifiants de point différents) : jamais fusionnés,
  côte à côte, le second dit « même adresse » (`grouperParPointTransporteur` → `serrerMemeAdresse`, src/retraitsVue.js).
  Mesuré : un même magasin écrit de 4 façons par 3 transporteurs, même code postal et même rue, aucun identifiant de point dans les e-mails.
- Au téléphone, un état court par rangée (`retraits.mc.*`, ≤ 26 signes), jamais coupé ; le nom de l'article sur deux lignes ;
  le transporteur « autre » ne s'écrit plus « Transporteur » ; la puce de statut choisie reste entière à l'écran (StatutsChoix).
- Plaque du code au dessin de Mes chiffres ; aucun glisser sur Achats (sa décision) — `onglets-v3` V15 inversé pour Achats.
- **Module des onglets** `src/achats/ongletsAchats.js` + `audit-onglets-achats` (rouge sur l'arbre d'avant et par 2 mutations) :
  À retirer · En route · À confirmer · Terminés · Annulés (· Retours s'il en a) ; `etapeAchat` pose `valide` sur la finalisation lue.
  ⚠️ PAS ENCORE BRANCHÉ à l'écran.
- Chronopost « en agence » : relu à 16:59 UTC, toujours aucun évènement de remise (MD, I, puis 2 SMS de rappel) — rien ne prouve la fin.

Reste (demandes de Julien du 19 déc. au soir, par le coordinateur) :
1. Brancher les onglets dans AchatsV3 (téléphone et ordinateur), « À retirer » d'abord ; mettre à jour les 10 bancs qui cliquent
   `data-av3-tuile` (achats-rembourses, achats-trois-etats, achats-vitrine, argent-fiche-achats, chargement-stable, lots-achetes,
   maquette-v3, onglets-v3, reperes-fixes, retrait-tri-point).
2. eBay hors d'Achats : `EbayAchats` (src/ebayGestion.jsx l. 469) publie ses tuiles dans la grille (`publierTuilesSite('ebay', …)`) ;
   la vitrine doit les écarter (elles restent dans l'onglet eBay) ; aussi le bloc « Annulés et retours » (Comptabilite.jsx ~6610).
3. Rangée complète sans toucher (photo, titre, prix, site/compte, état ; point+ville, code, limite ; transporteur ; depuis quand).
4. Comptes intérieurs de Kops (« via Kops », dédoublonné par n° de transaction seulement) — à mesurer.
5. Nom du point jamais une rue (sinon « Point <transporteur> · <ville> ») ; audit dédié.
6. « Retirés il y a 3 semaines encore à retirer » : mesuré, 136 e-mails « disponible » de plus de 14 jours, dont **130 ont une
   lecture du transporteur `fini=true`** du même n° — la fin existe en base, l'écran ne l'applique pas : chercher pourquoi.
7. Matrice de profils de vendeurs inventés (banc + audit) ; « Mes points relais » (transporteur seulement s'il est prouvé).
