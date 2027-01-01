# Étiquettes sans numéro, et numéro pas prouvé (31 déc. 2026 – 1er janv. 2027)

Julien : « je n'ai toujours pas les numéros sur mes bordereaux ».

**1. Étiquettes muettes.** Au téléphone, le PDF était préparé 0,6 s après l'arrivée sur Ventes, avant la réponse de l'offre : titre seul. Sa
signature ignorait l'offre, donc ce PDF-là s'ouvrait. Désormais rien n'est composé avant l'offre et les N° (`src/impression/lecturesTampon.js`) ;
8 s au plus, puis une question. Après une attente, « Ouvrir le PDF » (Safari refuse un partage hors du geste).

**2. Numéro faux (le plus grave).** Une vente dont la transaction n'est pas lue recevait un N° neuf (27), imprimé alors que le carton porte 24.
`numeroPasSur` : tant qu'aucun article n'est prouvé, une vente à envoyer dit « N° à vérifier » et l'impression demande : Attendre, Imprimer sans
numéro, Choisir l'article. Numérotation, pool et N° posés inchangés. Trois étiquettes réelles ont pu partir ainsi (20, 30 et 31 déc.).

**3. Trace.** `vinted_bords_printed` garde `n:{tx}` = { n, at, dit } (`src/impression/numeroImprime.js`). Si l'article se révèle un autre :
« L'étiquette porte 27, l'article est le 24 », une fois, et sur la rangée tant qu'elle n'est pas réimprimée.

Contrôles : `scripts/audit-tampon-attend.cjs` (`--prouve`), banc `scripts/bancs/tampon-attend.cjs` (Chromium et `NAVIGATEUR=webkit`).
Extension (affichage sur Vinted) : branche `claude/v19-ext-numero-sur`, à sortir avec une nouvelle version.
