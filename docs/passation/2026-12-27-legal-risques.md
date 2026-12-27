# 27 déc. 2026 — Confidentialité, risque accepté, marque invisible (claude/v18-legal)

Julien : « Juste tu fais les politiques de confidentialité. Et la personne, quand elle prend le paiement, elle accepte bien de
prendre les risques. Regarde comment fait Bleam et on fait pareil. » Et : « le filigrane, comment les gens vont le découvrir ? »

## Ce que fait Bleam (lu par l'index de recherche seulement : bleam.app est bloqué par le réseau de la session)
- https://bleam.app/en/terms : « tel quel », pas de responsabilité pour les dommages directs ou indirects ; le vendeur est seul
  responsable du respect des règles des plateformes et garantit l'éditeur ; usages interdits (contrefaçon, faux comptes, spam,
  contournement, partage d'accès) ; utiliser vaut acceptation ; préavis de 30 jours. AUCUNE case ni clause propre au risque Vinted.
- https://bleam.app/en/privacy : responsable, données, prestataires par catégorie, transferts, cookies, droits, adresse dédiée ; durées
  renvoyées à une annexe des conditions.
- Fiche Chrome Web Store : ne déclare que « informations d'authentification ».
- Repris : la COUVERTURE (usages interdits, risque, preuve, outils tiers). Pas repris : « aucune responsabilité » et la garantie par le
  client, abusives envers un consommateur (R212-1 C. conso). Aucun texte copié.

## Ce qui est en place
- `api/_lib/risques.js` : UN texte (5 langues), UNE version. Checkout : `risques: true` exigé ⇒ sinon 400, rien chez Stripe. Preuve :
  métadonnées Stripe (session et abonnement), puis `abonnements.consentement_paiement.risques`. Aucune migration.
- Avant le 1er automatisme : `mode=risques` ⇒ ligne `vrm_risques_acceptes` du vendeur (version, date serveur, langue, texte, où).
  App : `avecRisques` ; panneau : tout « Oui, allumer » (jamais un clic rejoué par le code).
- CGV version 13 (article 9 `#risques`), CGU 3, 4, 8, 10 ; confidentialité ; page de l'extension ; 5 fiches du Web Store.
- Les conditions de Vinted interdisent les outils externes sans accord écrit (index de recherche, version du 5 oct. 2026) : dit tel quel.
- Accord « session Vinted » : par compte VRM (`{ comptes: { [user_id] } }`), l'ancien rattaché une fois ; « Retirer l'accord » met à
  null les jetons de TOUS ses comptes, « effacé » dit seulement après la réponse de la base, sinon retenté.
- Journal de l'IA : l'IA de l'appareil ne dépose plus ce qu'elle a lu ; le serveur l'écarte aussi (anciennes extensions).
- `src/reconnu/Decouverte.jsx` : invitation une fois par moment (photos, pas reconnu), feuille, essai, réglage « Mise en ligne ».

## À savoir
- ⚠️ Une extension d'avant cette version ne peut plus ouvrir un paiement depuis le panneau : le serveur lui dit de se mettre à jour.
- La marque se devine en zoomant sur un fond parfaitement lisse (vu sur capture) : écrit dans « Ce qu'elle ne fait pas ».
- `vinted-routes.json` n'est pas signé : déclaré comme tel, pas retiré (le levier de réparation reste).
- Contrôles : `audit-v18-legal --prouve`, `audit-accord-jetons`, banc `risques-filigrane`.
