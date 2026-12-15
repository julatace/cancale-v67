# 15 déc. 2026 — L'agent des favoris propose un lot, et le robot dit tout (extension 5.651.0)

Branche `claude/favoris-auto-lots-15dec`. Capacités `favorislot` (`lotAuLieuDuFavori`) et `robotfavoris` (`rfNoter`), seuil 5.651.0
(5.650.0 est prise par la PR #2073, pas encore fusionnée).

Julien, 15 déc., mot pour mot : « faire une automatisation qui dit si une personne met plusieurs articles en favori, proposer un
lot… dès qu'on a un favori, envoyer un message automatique, donc ça envoie en automatique, à un intervalle irrégulier. Mais il faut
que ça prévienne, par exemple, le petit robot qui met, lorsque l'on se reconnecte, je vois que tu as des nouveaux favoris, je vais
les envoyer… Parce que sinon on ne sait pas trop ce que fait l'extension, ni pourquoi elle est là. Si l'envoi des favoris a été
fait… il faut vraiment que tout soit clair, parfait, net, précis. » Puis : « chaque bouton doit être méticuleusement bien travaillé ».

## Ce qui existait déjà (réutilisé, rien dupliqué)
- **L'agent des favoris** (mode automatique, 5.459.1 → 14 déc.) : éteint par défaut, allumé par SON « Oui, allumer » ; un message
  par nouveau favori, au rythme protégé du serveur (**3 à 12 min au hasard** entre deux, `AUTO_ECART_MS`, après une attente de
  10 à 60 min après le favori) ; toutes les gardes de l'extension (compte de l'onglet, 15 favoris/h, 50 actions/h, plafond du
  jour, une requête à la fois, pause 403/429, arrêt au captcha, prudence) ; une personne contactée n'est pas recontactée 30 jours.
- **Les lots aux favoris** (5.421, « Proposer seul » 5.438) : `lotsFavorisDe` (la personne = SON id Vinted lu sur le lien de SA
  notification, les articles = leurs id ; jamais un pseudo ni un titre), `lrOffreLot` (somme − SON taux, jamais sous la somme des
  planchers : prix mini, sinon achat + 10 %), `envoyerLotFavori` (deux places réservées d'un coup, garde du prix, marque
  « lot proposé » 30 jours). Ses textes de lot sont SES modèles (Favoris → Messages → « lot »), sinon le texte par défaut.

## Ce qui change
1. **Le lot à la place du message seul, dans l'agent** (`lotAuLieuDuFavori`, background.js). Un favori AUTOMATIQUE dont la
   personne aime au moins deux de ses articles en vente reçoit UN message qui propose le lot (au lieu du message de cet article).
   - prix : `lrOffreLot` (jamais sous la somme des planchers) ; la garde du prix passe en mode AUTOMATIQUE (bloquée, jamais « à
     confirmer » : personne n'est là pour confirmer) ;
   - pas de plancher sûr (ni prix mini ni prix d'achat), ou un plancher qui atteint la somme, ou la garde qui refuse le prix ⇒
     **l'invitation sans prix** (« si tu les prends ensemble, fais un lot sur mon dressing et propose-moi ton prix ») — jamais un
     prix forcé ; SON modèle de lot sans `{prix_lot}` sert d'invitation s'il en a un ;
   - liste des lots pas lue ⇒ **rien ne part** (`lot_pas_su`, une attente : rien d'usé) — jamais un message seul à quelqu'un qui
     en aime peut-être plusieurs ; lot déjà proposé (30 j) ⇒ rien ; une seule annonce aimée ⇒ le message de toujours ;
   - les autres favoris de la même personne ne reçoivent rien (le serveur : « déjà contactée ces 30 jours ») ;
   - les deux gestes du lot de l'agent sont des gestes de FAVORI (`favori: true`) : sans ça, le sas des favoris (actif pendant
     SON envoi) les refusait — défaut trouvé en lisant le code, prouvé par la mutation `lot-sans-sas` ;
   - réglage **« Regrouper en un lot »** (`reglages.lot` de l'agent, chez VRM) : allumé par défaut quand il allume l'agent, éteignable
     dans le panneau (Paramètres → Automatisations → Favoris → Messages aux favoris → Réglages). L'agent lui-même reste éteint par
     défaut. Le serveur pose `lotAuto` sur le job et le transmet à l'extension (`consommerFile`) ; le journal dit `lot_propose`.
   - « Proposer seul » (5.438, `lotFavorisAuto`, son interrupteur à part) ne change pas ; les deux passent par la même file et
     la même marque « lot proposé » : jamais deux lots à la même personne.
2. **Le robot dit tout** (`src/robotFavoris.js`, recopiée dans le fond par `recopier-gardes-extension.cjs`). Le fond tient la
   SÉRIE de chaque compte (`vrmRobotFavoris`) à partir de faits lus :
   - le tour du serveur compte les NOUVEAUX favoris qui attendent (`aVenir`, `compterAVenir` : après l'allumage, moins de 3 jours,
     identité prouvée, couple jamais traité, pas écarté, personne pas contactée ces 30 jours) ; « pas su » ⇒ rien ne change ;
   - « envoyé » seulement quand l'extension l'a RELU (`resultat: 'envoye'`) ; un lot couvre ses articles ;
   - un arrêt : sa raison et le geste (vérification de Vinted, pause de Vinted avec l'heure, plafond de l'heure / du jour avec
     l'heure de reprise, Tout arrêter, pause de l'agent, compte restreint, onglet fermé, geste à faire, éteint).
   Le robot de vinted.fr (`vrm-capte.js`, `capteFavoris`) dit chaque version une fois (marque partagée `vrmRobotFavDits`) ; au
   retour sur Vinted (1ʳᵉ page), une série EN COURS se redit. Exemples : « Tu as 4 nouveaux favoris. Le premier part dans 25 min, puis un
   toutes les 3 à 12 min. » → « 2/4 envoyés » → « Fait : 3 messages, dont 1 lot pour @camille_banc. » (+ « 1 laissé : déjà contacté ou
   plus en vente. »). Un arrêt qui attend SON geste porte « Ouvrir » (le panneau, sur la bonne page). Réglage « Le robot parle :
   seulement les ventes » ou « non » ⇒ il se tait.
3. **Le panneau** : dans Messages aux favoris (agent allumé), la section « Le robot » dit la même phrase, avec « Pause » /
   « Reprendre » de l'agent (il n'y avait plus de bouton visible pour la pause de l'agent depuis le regroupement du 12 déc.) ;
   la rangée « Regrouper en un lot » (un interrupteur, 44 px).
4. **L'app** (Messages → Favoris, téléphone v4, téléphone d'avant, ordinateur) : la même phrase (`RobotAgent.jsx`), lue dans la
   présence de l'extension (`agentFavoris`, projetée dans `SELECT_PRESENCE`) ; aucune série publiée ⇒ rien n'est dit. Textes
   `tr('robotfav.*')`, 5 langues ; extension : `rf_*` dans vrm-ui.js, 5 langues, même texte français (contrôlé).

## Revue du 15 déc. (« zéro contradiction ») — ce qui a changé avant la fusion
1. **Une seule source pour ce qui part** : dans le panneau, quand le robot tient une série, la ligne « Rien d'envoyé
   automatiquement aujourd'hui » (le bilan du jour, compté autrement) se tait ; dans l'app, un favori que l'agent a écrit (job
   `auto`, « envoyé » relu) est « Envoyé » (`vuePilote`, src/favorisPilote/pilote.js) : la case « Écrits » compte les messages
   que dit le robot. Avant, il tombait en « Déjà contacté » et « Écrits » restait à 0 à côté de « Fait : 3 messages ».
2. **Deux rythmes, chacun nommé** : « Envoi automatique · 3 à 12 min, au hasard » (l'écart protégé, lu dans la règle partagée
   `RF_ECART_MIN`, transmis au panneau par `agentFavorisPour`) et « Quand tu lances toi-même » (SA fourchette, 20 à 60 s par
   défaut). Aucune valeur par défaut n'a changé.
3. **Le robot dit quand part le premier** : le serveur date le prochain message (`premierA` : un message posé ⇒ dès que l'écart
   le permet ; sinon la fin de l'attente du prochain favori, `attenteFavoriMs`, la même graine que le tri) ; la série le garde
   (`premier`, posé une fois) ; le robot dit « Le premier part dans 25 min, puis un toutes les 3 à 12 min. », compté à
   l'instant où il parle ; pas daté ⇒ « Heure du premier envoi : —. ».
4. **Deux réglages de lot, deux noms** : dans l'agent, « Regrouper en un lot » (« Plusieurs articles aimés : un seul message. ») ;
   l'automatisation à part reste « Lot aux favoris » ; la différence est dite dans « Pourquoi ? ».
5. **Le panneau au téléphone** : un seul retour (« ‹ Automatisations » dans le détail poussé ; « ‹ Paramètres » revient sur la
   liste) ; le titre de l'automatisation n'est plus répété sous celui du panneau quand ils sont les mêmes.
Preuves : `audit-favoris-auto-lots` (50 contrôles, 19 mutations), bancs `favoris-robot-lots` (60) et `favoris-depuis-vrm` P7 ;
les nouveaux contrôles du banc sont rouges sur le code d'avant la revue (20 rouges).

## Pourquoi « toutes les 3 à 12 min » et pas « 20 à 60 s »
Le robot dit le VRAI espacement de l'agent automatique : `AUTO_ECART_MS` (3 à 12 min, défaut protégé, inchangé). Les 20 à 60 s
sont le rythme des envois sur SON clic (Messages → Favoris → Envoyer), pas celui de l'agent.

## Preuves
- `scripts/audit-favoris-auto-lots.cjs` : 42 contrôles (S serveur, L lot dans le vrai fond, R robot + vrai `piloteFavorisTick`),
  `--prouve` : 15 mutations toutes rouges ; sur origin/main (archive) : rouge (5/14).
- `scripts/bancs/favoris-robot-lots.cjs` : le vrai robot et le vrai panneau reliés au vrai fond, 390 et 1512, clair et sombre.
- audits lancés : coherence, extension-zip, moteur-offres, icones, article-pas-paire, traduction, quoi-de-neuf, a-distance,
  favoris (voir la PR).

## Geste de Julien
Installer l'extension **5.651.0**. Rien d'autre : l'agent reste éteint tant qu'il ne l'allume pas ; allumé, « Regrouper en un lot »
est allumé (il l'éteint dans Messages aux favoris → Réglages).
