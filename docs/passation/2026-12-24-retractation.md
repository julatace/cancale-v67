# 24 déc. 2026 — Rétractation et résiliation (`claude/retractation-24dec`)

⚠️ **À faire relire par un juriste** avant l'ouverture du paiement (CGV art. 5, formulaire, case de Stripe, e-mail).

## La décision
Julien (24 déc.) : « on ne fait pas de remboursement ; on peut juste résilier l'abonnement, et il s'arrête à la fin de la
période » ; « tu fais comme eux » (les grands services d'abonnement : accès immédiat, résiliation en fin de période).

## Le point de droit (pourquoi il n'y a PAS de case « je renonce »)
VRM est un **service** en abonnement. La perte du droit de rétractation (art. L221-28 1° C. conso) ne vaut que pour un
service **pleinement exécuté** avant la fin des 14 jours, avec accord exprès et renoncement exprès : un abonnement mensuel
ne l'est pas. Une case « je reconnais perdre mon droit de rétractation » serait inopérante, et une clause qui le fait
croire peut être jugée trompeuse (rapport de vérification des abonnements, §3). Le cas « contenu numérique » (L221-28 13°)
ne vise pas un logiciel en abonnement — **point à faire confirmer par le juriste**.

Le dispositif retenu, qui est le maximum légal :
- au paiement, le client **demande expressément l'accès immédiat** (art. L221-25) : case de VRM + case de Stripe ;
- **dans les 14 jours** (consommateur), la rétractation reste possible : seule la **part non écoulée** est remboursée ;
- **ensuite** (et pour un professionnel), **aucun remboursement** : la résiliation arrête l'abonnement à la fin de la
  période payée (la décision de Julien) ;
- l'accord est **confirmé sur un support durable** : le reçu du premier paiement (e-mail) le redit.

## La clause des CGV « Rétractation et résiliation » — mot pour mot (`public/legal/cgv.html`, article 5, version 10)

> **5. Rétractation et résiliation**
>
> **Accès immédiat.** Avant de payer, tu acceptes les présentes CGV et tu demandes expressément à accéder tout de suite au
> service payant, sans attendre la fin du délai de rétractation : c’est la case « Je demande l’accès immédiat » dans VRM et
> la case de la page de paiement de Stripe, sans lesquelles aucun paiement n’est possible. Cet accord t’est confirmé sur un
> support durable, dans l’e-mail de reçu de ton premier paiement.
>
> **Rétractation dans les 14 jours (consommateurs).** Si tu es consommateur, tu disposes d’un délai de **14 jours** à
> compter de la souscription de l’abonnement payant pour te rétracter, sans avoir à te justifier (art. L221-18). Il suffit
> d’écrire à [adresse de contact], par exemple avec le formulaire de rétractation. Comme tu as demandé l’accès immédiat, le
> montant correspondant à la période écoulée jusqu’à ta rétractation reste dû (art. L221-25) : seule la part de la période
> **non écoulée** t’est remboursée, dans les 14 jours qui suivent ta demande, par le même moyen de paiement. Ton droit de
> rétractation n’est pas perdu pour autant. Pendant l’essai gratuit de 3 jours, rien n’est payé : le délai de 14 jours
> court à compter de la souscription de l’abonnement payant.
>
> **Ensuite : résiliation, sans remboursement.** Passé ce délai de 14 jours, tu peux résilier à tout moment (article 4) :
> la résiliation arrête l’abonnement à la fin de la période payée, tu gardes l’accès jusque-là, et **aucun remboursement**
> n’est dû pour la période en cours, ni en totalité ni au prorata.
>
> Si tu souscris pour les besoins de ton activité professionnelle, le droit de rétractation ne s’applique pas, sauf dans
> les conditions de l’article L221-3 (professionnel employant cinq salariés au plus, contrat hors du champ de son activité
> principale) ; la résiliation arrête alors l’abonnement à la fin de la période payée, sans remboursement.

Aussi changé dans les CGV (même version 10, `CGV_VERSION = '2026-12-24.10'`) :
- article 4 (résiliation) : « … aucun autre prélèvement n’a lieu, sans remboursement de la période en cours (pendant les
  14 premiers jours, voir l’article 5) » ;
- article « Essai gratuit » : « Chaque offre payante (9,99 €, 19,99 € et 24,99 €) peut être essayée gratuitement pendant
  3 jours » (décision de Julien, `claude/essai-toutes-offres-24dec` ; l'ancien « l’offre à 24,99 € n’a pas d’essai »
  contredisait l'encadré) + « Pendant l’essai, rien n’est payé : le délai de rétractation et la demande d’accès immédiat
  (article 5) portent sur l’abonnement payant, à compter de sa souscription. »
- article 2 : la clause « Prix garanti à vie pour les abonnés du lancement » (`<p id="prix-garanti">`, texte exact de
  `docs/passation/2026-12-24-prix-garanti.md`, branche `claude/prix-garanti-24dec`), juste APRÈS `#prix-gele`, gardé tel
  quel (sa fin : adresse de facturation, Royaume-Uni) ;
- « Dernière mise à jour : 24 décembre 2026 (version 10) » — UNE seule version pour les trois changements.

## Le formulaire de rétractation (`public/legal/retractation.html`)
Toujours disponible (modèle de l'annexe R221-1 inchangé). L'encadré dit : formulaire disponible pendant les 14 jours ;
accès immédiat demandé ⇒ la période écoulée reste due, seule la part non écoulée est remboursée ; après 14 jours ou pour
un professionnel, plus de rétractation, résiliation en fin de période sans remboursement. « Après ta rétractation » :
« Tu es remboursé de la part de la période non écoulée, dans les 14 jours qui suivent ta demande, par le même moyen de
paiement. »

## La case de Stripe (`CASE_CGV_STRIPE`, api/compte.js) — 5 langues, ≤ 1 200 caractères (limite Stripe, mesurée : 280–314)
- fr : J'accepte les [conditions générales de vente de VRM](…) et je demande l'accès immédiat. Si je me rétracte dans les 14 jours, seule la part non écoulée me sera remboursée. Ensuite, je peux résilier à tout moment : l'abonnement s'arrête à la fin de la période payée, sans remboursement.
- en : I accept the [VRM terms of sale](…) and request immediate access. If I withdraw within 14 days, only the unused part will be refunded. After that, I can cancel at any time: the subscription ends at the end of the paid period, with no refund.
- es : Acepto las [condiciones generales de venta de VRM](…) y solicito el acceso inmediato. Si desisto en un plazo de 14 días, solo se me reembolsará la parte no transcurrida. Después, puedo cancelar en cualquier momento: la suscripción termina al final del período pagado, sin reembolso.
- it : Accetto le [condizioni generali di vendita di VRM](…) e chiedo l'accesso immediato. Se recedo entro 14 giorni, mi sarà rimborsata solo la parte non goduta. Dopo, posso disdire in qualsiasi momento: l'abbonamento termina alla fine del periodo pagato, senza rimborso.
- de : Ich akzeptiere die [Allgemeinen Verkaufsbedingungen von VRM](…) und verlange sofortigen Zugang. Widerrufe ich innerhalb von 14 Tagen, wird mir nur der nicht genutzte Teil erstattet. Danach kann ich jederzeit kündigen: Das Abo endet zum Ende des bezahlten Zeitraums, ohne Erstattung.

La phrase au-dessus du bouton (`MESSAGE_PAIEMENT_STRIPE`) gagne « sans remboursement de la période en cours » (5 langues).
La case « accès immédiat » de l'app (`CaseCgv`, src/App.jsx) passe par `tr()` (`abo.case.*`) et dit la même chose.

## Le repli sans case — retiré
Il existait depuis le 6 octobre : quand l'adresse des conditions manque dans le tableau de bord de Stripe (Paramètres →
Détails publics), Stripe refuse d'afficher sa case, donc d'ouvrir la session ; le repli rouvrait alors le paiement **sans**
`consent_collection`, en s'appuyant sur les cases de VRM. La case de Stripe portant désormais le consentement complet et
sa preuve (`consent.terms_of_service` de la session), **on refuse** : 503 « Le paiement n'est pas encore ouvert : rien
n'a été prélevé », rien créé, geste du propriétaire journalisé. ⇒ **Geste de Julien avant d'ouvrir le paiement : régler
l'adresse des conditions dans Stripe** (`https://vrm.center/legal/cgv.html`), sinon personne ne peut payer.
L'extension paie par la même route (`mode=checkout`) : même case, même texte, même refus.

## La preuve du consentement
- Métadonnées de la session ET de l'abonnement Stripe : `cgv_version`, `cgv_acceptees_le`, `acces_immediat_demande_le`,
  `cgv_langue`, `cgv_case` (= `CASE_CGV_TEXTE`, `case-2026-12-24`). Le client ne peut pas les modifier.
- Webhook `checkout.session.completed` : `preuveConsentement(session)` (pure) ⇒ `{ session, case: 'acceptee'|'absente',
  texte, cgv_version, langue, le, acces_immediat_le, paye_le }`, rangée sur la ligne `abonnements` du vendeur
  (colonne `consentement_paiement`). **Migration 079 écrite, pas appliquée** (077 à l’écriture, renumérotée au train app 7) (geste de Julien) ; sans elle, le webhook
  journalise « preuve non rangée en base » et ne bloque rien (la preuve reste chez Stripe).

## Le support durable
Reçu du **premier** paiement d'un abonnement (`billing_reason = subscription_create`) : modèle `recu-premier`
(api/_lib/cycle-mails.js), phrase `re.p2premier` (5 langues, vouvoiement des e-mails) : « Au paiement, vous avez accepté
les CGV et demandé l’accès immédiat à VRM : si vous vous rétractez dans les 14 jours, seule la part non écoulée vous est
remboursée. Ensuite, vous pouvez résilier à tout moment (Paramètres → Abonnement) : l’abonnement s’arrête à la fin de la
période payée, sans remboursement. » Les factures de Stripe ne sont pas modifiées.

## L'essai de 3 jours
Sans carte, côté serveur (route `essai-sans-carte`) : rien n'est payé, aucune session Stripe. La case et la renonciation
au remboursement portent sur le **premier paiement** : les textes disent « à compter de la souscription de l'abonnement
payant ».

## Restes et limites
- L'extension (panneau « offres », `vrm-ui.js` `of8_acces`) dit encore « Je demande l’accès immédiat (avant la fin du
  délai de rétractation). » : pas faux, mais plus court que l'app ; la case de Stripe, exigée, porte le texte complet.
  Pas touchée ici (une modification de l'extension monte sa version et son zip).
- Un remboursement au prorata dans les 14 jours se fait **à la main** dans Stripe (le code range déjà `charge.refunded`).
- `changer-plan` (changement d'offre d'un abonné) date de nouveau l'acceptation des CGV sans passer par Checkout.

## Preuve
`node scripts/audit-retractation.cjs` (60 verts) ; `--prouve` : 18 mutations, toutes rouges ; rouge sur l'arbre d'avant
(`claude/train-app-7-23dec`, d4755cac0). Audits voisins adaptés : `audit-lancement`, `audit-six-pieges` (P5c),
`audit-essai-trois-jours` (C2), bancs `abonnement`, `offre-999-parcours`.
