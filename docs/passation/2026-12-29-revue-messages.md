# 29 déc. 2026 — revue complète de la zone « Messages » : corrections

Branche `claude/v18-rv-messages-29dec` (partie de `claude/v18-suite-28dec`). Extension toujours **5.818.0** (zips régénérés après la
recopie de la règle de l'IA dans `vrm-ui.js`). 40 constats relus dans le code avant d'y toucher ; 39 corrigés, 1 laissé (décision).

## Ce qui a changé, par thème

**Favoris programmés (« la prochaine fois »)** — `src/messages/favorisMessages.js`, `src/favorisPilote/PiloteFavoris.jsx`,
`src/favorisPilote/programmesFond.js`
- Le passage de l'écran n'a lieu qu'avec l'aperçu ET la file LUS pour CE compte (`luPour`) : plus jamais avec « pas su » ni avec
  les favoris du compte d'avant au premier rendu après un changement de pastille.
- `passerProgramme` : favoris inconnus (liste vide) ⇒ « pas su », la personne RESTE ; une personne qui n'est plus à écrire est
  retirée ET dite (`mf.issue.indispo`, 5 langues).
- Le programme est relu puis filtré par `partis`, jamais « suite vide ⇒ tout effacer » : une personne ajoutée pendant le passage
  reste (écran et fond).
- L'âge se juge par personne ; la fusion garde la date la plus récente.

**Journal de l'IA** — `src/ia/JournalIA.jsx`, `src/ia/iaClair.js` (recopiée dans l'extension par `audit-v18-ia-clair --recopie`)
- Toutes les décisions gardées par l'extension (200) ; « Va partir » suit la règle d'Activité (envol > 10 min ⇒ à vérifier), même
  fenêtre de 7 jours ; lectures par `relireSiVisible` + `stableParContenu` ; « Effacer » nommé (`ok`), son échec dit ;
  « cet article » par `tr()`.

**Point de l'onglet Messages** — `src/messagesNonLus.js` : l'écran Messages publie les conversations au dernier message PROUVÉ le
nôtre (avec l'instant de la boîte) ; la coque les écarte. Rien publié ⇒ rien caché.

**Favoris (écrans)** — « Écrits » = envois prouvés (`envoye`) ; le nombre choisi dit une fois (dans « Envoyer à N » / « Écrire
à N ») ; pas d'avion au changement de compte ; un exclu en route n'« arrête » plus l'envoi ; la porte dit SA raison (session,
compte restreint/bloqué, page changée, Vinted pas ouvert…, `fp.raison.*`) ; le refus de la feuille « Écrire » dit la raison ; le
mot qui bloque un message est nommé (`src/favorisPilote/risqueDit.js`) ; modèles pas lus ⇒ phrase + « Réessayer ».

**Exclus** — `src/exclusion/ExclureMembre.jsx` : un exclu par pseudo est reconnu dans la conversation (et réintégrable par son
pseudo) ; pseudos comparés comme le serveur (`pseudoNorme`) ; jamais un numéro brut (« — ») ; liste pas lue ⇒ `excl.passu` + Réessayer.

**Réponse proposée** — montant dit une fois ; refus traduit ; offre sans transaction expliquée ; après 31 min « Revérifier » relit
LA MÊME commande d'offre (`reprendreOffre`, jamais une seconde offre) ; plus d'encart provisoire qui fait sauter la conversation.

**Couleurs et doigt** — envoyé / fait / offre acceptée à l'encre (le vert ne dit qu'une hausse, §3 ; `audit-messages-offres-cartes`
C3 l'exige maintenant) ; la teinte de l'IA ne marque plus que « envoyé » ; zones de 44 px dans la conversation (dessin inchangé).

**Vitesse** — statut de l'extension redessiné seulement s'il change ; litiges relus quand les conversations changent ; Favoris
montre sa dernière lecture au retour (mémoire de la page, par compte VRM) puis relit ; tic d'une seconde seulement pour un rebours.

**Carte d'offre** — l'écart et « sous le mini » dits une fois (ligne d'aide).

## Laissé, et pourquoi
- **Quota Gratuit des favoris rendu sur la parole du client** (`api/_lib/favoris.js`, `terminer`) : ne rendre une place que sur
  une preuve vue par le serveur annulerait la règle du 27 déc. (« aucun message parti ne compte ») pour les sauts légitimes
  (« déjà en conversation »). À trancher par Julien.
- Partiel : pagination de la liste des favoris dans Messages et `React.memo` des rangées (le tic est déjà ralenti).

## Contrôles
Audits relancés : favoris-programme (et sa mutation « Envoyé au toucher », qui ne visait plus la bonne ligne : corrigée, rouge
quand on casse la règle), v18-ventes-messages (M12 suit le nouveau texte, mutation rouge), favoris-depuis-vrm (B7b nouveau,
prouvé par mutation), messages-offres-cartes, v18-ia-clair, extension-zip, tdz, variables, traduction, et ceux qui lisent les
fichiers touchés. Rouges d'avant, hors de ce lot : `audit-pluriels-croises`, `audit-finir-compta` B, `audit-anti-arnaque` B,
`audit-ia-journal` X3.
