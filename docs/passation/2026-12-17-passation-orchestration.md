# Passation du 17 déc. 2026 — orchestration des chantiers du 16 déc.

Écrit par la session qui orchestrait (branche `claude/amazing-lovelace-xd7obl`). À lire
par la session suivante **avant toute chose**, avec CLAUDE.md. État pris le 17 déc. vers
06 h UTC ; vérifie chaque ligne par `gh api repos/julatace/cancale-v67/pulls/N` avant d'agir.

## 0. Comment travailler (ce que Julien attend)

- Lui écrire en **français court**, honnête sur ce qui n'est pas réglé. Il n'est pas développeur.
- Il veut que **tout parte en ligne** (« mets tout en ligne ») : on fusionne soi-même dès que
  la CI **bloquante** est verte. Non bloquants : « Vitesse d'ouverture (Ventes, non bloquant) »
  et « Bancs sous WebKit (Safari, non bloquant) ». Ne jamais fusionner sur du rouge réel.
- **Avant de fusionner un écran visible, regarder les captures** (390 px sombre au minimum) et
  les envoyer à Julien quand le changement est important (compte pro, code de confirmation…).
- Après chaque fusion d'extension : envoyer à Julien `public/VRM-extension.zip` (Chrome) et
  `public/VRM-Orion-dossier.zip` (Orion) **tirés de `origin/main`** (`git show origin/main:public/…`),
  vérifier qu'ils se dézippent en UN dossier et que le manifeste porte la bonne version, puis
  lui dire son geste (remplacer le dossier, ⟳ dans chaque profil Chrome).
- Versions d'extension : au moment de fusionner, la version de la PR doit être **strictement
  au-dessus** de celle de main ; sinon +0.001.0 et zip régénéré. Main sert **5.676.0** (boîte
  apprise, #2137). Deux contenus = deux numéros.
- GitHub : seulement `gh api` REST depuis /home/user/cancale-v67 (GraphQL refusé, donc pas de
  `gh pr`). Fusion : `gh api -X PUT repos/julatace/cancale-v67/pulls/N/merge -f merge_method=merge`.
  Relance d'un job : `gh api -X POST repos/julatace/cancale-v67/actions/jobs/ID/rerun` (une seule
  relance par échec, jamais pour « faire passer »).
- La CI est **saturée** (jusqu'à ~57 exécutions en file) : la patience est normale. Annuler des
  exécutions de la CI a été refusé par le classifieur ; Julien l'a autorisé une fois, pour une
  commande précise — redemander avant tout nouvel annulement.
- Les agents tombent tous ensemble sur la limite de 5 h : les relancer par SendMessage après la
  remise à zéro (ils reprennent leur contexte). Leurs veilleurs en arrière-plan meurent au
  redémarrage du conteneur : leur dire de les recréer.
- La base de production : **aucune écriture sans l'accord de Julien**. Le connecteur Supabase de
  la session ne voit QUE le projet « mes-sejours », pas VRM (voir §4).
- Le dossier principal /home/user/cancale-v67 est partagé avec des agents qui y changent de
  branche : travailler dans un worktree à soi (`git worktree add`), ne jamais committer le
  travail d'un autre agent, ne jamais `pkill` ce qu'on n'a pas lancé.

## 0 bis. Agents encore au travail au moment de cette passation

La session d'orchestration s'est arrêtée à la demande de Julien, mais ses agents en arrière-plan
peuvent encore pousser ou fusionner leurs PR (branches ci-dessous). **Avant de reprendre une PR,
relire son dernier commit et sa CI** pour ne pas refaire ou écraser leur travail. S'ils se sont
arrêtés (limite d'utilisation, conteneur redémarré), reprendre la ligne du tableau §2 telle quelle.

## 1. Ce qui est en ligne (fusionné le 16–17 déc.)

#2117 premier jour guidé · #2109 revue A · #2121 rendu des sites · #2122 annonces suite ·
#2116 essai 3 j (« Gratuit pour l'instant », ne bloque personne) · #2135 « Connexion lente » ·
#2115 conseiller (robot : pourquoi un achat n'a pas de reçu) · #2123 supprimer mon compte ·
#2118 #2119 #2120 #2124 #2114 (bilan du dimanche) · #2125 (5.667) · #2129 catégories par site ·
#2128 robot dit tout (5.670) · **#2137 boîte Vinted apprise de la page, 5.676.0** · #2132 camemberts marques et stats d'achats (alerte une
fois par panne + « c'est reparti »). Zips 5.676.0 envoyés à Julien.

## 2. PR ouvertes — état et ce qu'il reste à faire

| PR | sujet | état / reste à faire | agent |
|---|---|---|---|
| #2144 | contrôles de l'heure de pause à minuit | **PRIORITAIRE**, faite et prouvée (horloge truquée 23:55/00:05 : rouge avant, vert après ; `scripts/_heure-attendue.cjs`, `_faux-temps.cjs`), scripts/ seulement, CI en file. Fusionner au vert. Ensuite : **audit-vc-accepter-offre V1/V1b** échoue 1 fois sur 3 en journée (course de minuterie) : petite PR, attendre l'événement et pas un délai, 20 passes vertes d'affilée + une mutation | robot (a7835085) |
| #2143 | traits d'union : `tnum` retiré du texte | « e - mail » partout. Banc `traits-union`. Garder l'alignement des montants. Fusionner vert | tnum (a7aeb39f) |
| #2138 | Vestiaire : vente expédiée ⇒ « envoyée » | extension (5.675 → au-dessus de 5.676 au moment de fusionner, zips). **Envoyer les zips à Julien** + geste : installer, ouvrir la vente dans Mes ventes sur vestiairecollective.com (sinon Chronopost vérifié sous 2 h). Point ouvert : la forme de l'e-mail « expédié » de Vestiaire (capture demandée à Julien, pas reçue) | a0f3f0d5 |
| #2127 | filigrane v3 | extension **5.677.0**, CI en file. ⚠️ **#2139 porte AUSSI 5.677.0** : la seconde à fusionner relit la version de main juste avant et passe en **5.678.0** (zips régénérés, CI de nouveau verte). Zips à Julien | adfa3220 |
| #2139 | restriction/suspension redites sur l'Accueil du panneau | extension **5.677.0** (même numéro que #2127 : voir la ligne #2127). Contient aussi la coquille « espacés ». Puis la branche de bancs `claude/repub-bancs-a-jour` (PR à ouvrir). Zips | robot (a7835085) |
| #2140 | compte Vinted Pro → SIRET → registre officiel | captures vues et envoyées à Julien ; corrigé (traits d'union, double cadre, question visible). Amener main (tnum), fusionner vert. Jamais deviner le régime, jamais écraser une saisie | a021161f |
| #2136 | sécurité connexion | mot de passe ≥ 10, lettres+chiffres. **Texte d'aide « Lettres et chiffres »** (pas « Mélange de caractères »). Puis PR O1 (code de réauthentification pour changer le mot de passe). B3 (resserrer `*.amazonaws.com` ; Vinted = svc-shipping-labels.s3.eu-central-1.amazonaws.com, Vestiaire pas mesuré) après la file d'extensions | aeb7476b |
| #2134 | nouveau compte + écran du code | fusion au vert ; ensuite **banc « nouveau vendeur » : 6 rouges sur main** (Ventes sans filtre Vinted ni « aucun compte relié » sans compte, étape « Relier eBay » absente, 2 contrôles « base injoignable ») ⇒ corriger, captures 390 à montrer avant fusion, ajouter le banc à la CI | ad248cb4 |
| #2133 | republier à la main : photos dans Photos iPhone | code fini (agent arrêté). La CI n'a jamais fini : chaque mouvement de main annule l'exécution en cours. Attendre le vert sur la tête (b1818b3e4f ou plus récent) ; si main bouge et annule encore, `git merge origin/main` (conflits connus : CLAUDE.md §9, src/nouveautes.js, src/nouveautesLangues.js — garder les deux côtés) puis fusionner. Une autre session poussait aussi sur cette branche : vérifier le dernier commit avant de pousser. Bancs republier-main-parcours P2/P6 et republier-main.cjs rouges aussi sur main (à réécrire, §6) | — |
| #2131 | point relais, transporteur, Pickup = Chronopost ou DPD par identité | fusion au vert | a13f8d61 |
| #2141 | Messages : raison sur la carte d'offre, « Toutes · Offres · Non lues » | bouton de la carte sur UNE ligne (« Ouvrir l'extension »), puis fusion au vert | tri (a02bfdc9) |
| #2142 | onglets justes, suite (ex-#2034) | approuvé, fusion au vert ; puis fermer #2034 avec un commentaire qui renvoie à #2142 | tri |
| #2145 | Paramètres propres, suite (ex-#2032) | approuvé **après** : retirer la carte englobante sur Étiquetage (pas de carte dans la carte) ; fusion au vert ; fermer #2032 | tri |
| #2024 | studio photo (appareil comme iPhone) | approuvé, liste « Pas encore en ligne » retirée (« Mes articles » seule). Fusion au vert | tri |
| #2015 | chiffres alignés | **bloqué par un vrai défaut sur main** : banc chiffres-croises (net final « — », vente eBay par SKU sans prix d'achat ; 15 rouges sur main, vert à dec4f80395). **Ne pas sortir le banc de la CI** : `git bisect` pour trouver le commit fautif, corriger la cause | tri |
| #1990 #2014 #2039 #2049 #2066 #2080 #2103 | anciennes, remises à jour | fusion au vert. #1990/#2014 : accessibilite-clavier K1 (Compta ne s'ouvre pas à Entrée) — vérifier si main a le même défaut, corriger. #2066 : argent-ecrans C1 à examiner (réel ?). choix-compte = clic lent (une relance) | tri |
| #2031 #2032 #2034 | anciennes | à fermer quand #2141/#2145/#2142 sont fusionnées | tri |
| #2067 | automatismes : aperçu exact avant d'allumer (extension) | **non fusionnée** : 17 conflits dont le moteur de baisse (plancher de prix). Session dédiée APRÈS la file d'extensions. Ne jamais franchir le plancher (prix mini, sinon achat + 10 %) | — |
| #2042 | extension 5.630 : « Nouvel article » avec N° réservé | presque tout déjà sur main (#2107) ; seul le N° réservé est neuf. Session dédiée ; numéros = règle §5 (jamais réattribués) | — |
| #2016 | nettoyage données perso | attend des variables d'environnement Vercel (geste de Julien) | — |
| #2050 | SQL : fiches « copie ancienne » d'un second compte | **Julien a dit « vas-y pour la base, lance-la »**, mais la session n'a pas accès à la base VRM. Voir §4 | — |

## 3. Ce qui attend Julien — détail pas à pas : `2026-12-17-gestes-de-julien.md`

1. Installer l'extension **5.676.0**, puis ouvrir ses messages sur vinted.fr une fois dans chacun
   des 3 comptes (relance la lecture ; il recevra « c'est reparti »). Si l'alerte revient, la
   nouvelle adresse de la boîte n'est pas la bonne : regarder la forme réelle de la réponse.
2. Puis 5.677 (filigrane) et la version Vestiaire quand elles sortent.
3. Capture de l'e-mail « expédié » de Vestiaire (sujet + ligne avec la réf./le suivi).
4. Pour la base (#2050) : soit reconnecter le connecteur Supabase sur claude.ai avec
   l'organisation qui contient VRM, soit lancer lui-même le script (§4).
5. Tableau de bord Supabase (sécurité, #2136) : expiration OTP 900 s, longueur mini 10,
   lettres+chiffres, limites de débit, détection de réutilisation du jeton, captcha ; Vercel :
   pare-feu 120 requêtes/min/IP sur /api/*. La vérification des mots de passe fuités exige
   Supabase Pro.
6. Confirmer qu'il parlait bien du compte **Vinted** Pro (il a dit « LinkedIn »).
7. Gestes plus anciens : voir CLAUDE.md §9 « Gestes encore attendus ».

## 4. La base : script #2050

Fichier : `supabase/brouillons/fiches-copie-ancienne-20261212.sql` (branche
`claude/fiches-copie-brouillon-12dec`). Il sauvegarde puis retire 34 fiches (13 N° en double)
d'un second compte VRM qui porte une vieille copie des fiches d'un autre compte. Ne touche ni
au pool de numéros, ni aux ventes, ni aux autres comptes ; idempotent ; annulation fournie.
- Si le connecteur Supabase voit enfin le projet VRM : retrouver le compte (aucune lecture de
  dressing, mêmes clés d'annonce qu'un autre compte, cf. `2026-12-12-donnees-propres.md` §A),
  **mesurer d'abord en lecture seule** que l'on trouve bien 34 fiches / 13 N°, montrer à Julien,
  puis lancer. Le contrôle final doit rendre 0. Toute suppression demande une confirmation
  humaine dans l'outil.
- Sinon : Julien colle le script dans l'éditeur SQL, remplace les 6 `<OWNER>` par l'UID du
  second compte (Authentication → Users) ; attendu 34 puis 0.

## 5. Bugs repérés à suivre

- Contrôles d'heure faux après minuit (#2144).
- « e - mail » : `tnum` sur le texte (#2143) ; #2134 et #2140 ont des remises locales à garder
  compatibles.
- Le panneau de l'extension : la page Santé redirigeait vers l'Accueil depuis le 12 déc. (texte
  de restriction invisible) — corrigé par #2139.
- Bundle de démarrage FR : ~1 Ko de marge sous 88,1 Ko — toute nouvelle grosse chaîne au
  démarrage doit se charger à la demande.
- CLAUDE.md frôle 60 000 octets : à chaque ligne ajoutée en §9, déplacer la plus ancienne telle
  quelle vers `historique-divers.md`.

## 5 bis. CI au 17 déc. ~07 h UTC

Aucune des 24 PR ouvertes n'avait d'échec bloquant ; toutes avaient des vérifications en cours ou en file (~57 exécutions en file). #2146 = ce dossier (docs seulement), à fusionner au vert.

## 6. Plus tard

Réécrire les bancs republier-feuille et republier-main ; nettoyer les vieux worktrees (les
siens seulement) ; session dédiée #2067 puis #2042 ; B3 de la sécurité.
