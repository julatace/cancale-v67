# 24 décembre 2026 — Trois contrôles de lancement

Branche `claude/lancement-controles-24dec` (partie de `claude/train-app-7-23dec`).
Un seul banc neuf : **`scripts/audit-lancement-controles.cjs`**. Aucune modification de
`src/`, de `api/` ni de l'extension — **aucun vrai trou trouvé** (voir §2). Aucune écriture
en base, aucun appel réel à Stripe (faux `fetch`), aucun e-mail envoyé, aucune donnée réelle
(éditeur, vendeur, acheteur, SIRET, Stripe : tout inventé dans le banc).

Lancer : `node scripts/audit-lancement-controles.cjs` (417 vérifications, tout vert) ·
`--only=A|B|C` pour une section · `--prouve` rejoue 5 mutations (chacune doit rendre du
rouge — 5/5 détectées).

## 1. Ce que chaque contrôle prouve (en exécutant le VRAI code)

### A — E-mails clients (cycle d'abonnement)
`mailCycle` d'`api/_lib/cycle-mails.js` est exécuté pour **les 28 modèles** (bienvenue,
fin d'essai J-1, paiement échoué, résiliation, reçu/facture, inscrits, lettre…) × **5 langues**,
avec des données inventées :
- sujet non vide ;
- aucune variable `{non remplie}` (on lit le texte brut : un `{mot}` oublié par le gabarit
  ou un `{accentué}` que le remplissage `\w` ne sait pas reconnaître serait pris) ;
- lien **« ne plus recevoir »** présent (texte + HTML, `&`→`&amp;`) sur chaque e-mail
  **facultatif** (`desinscription: true`), où la loi l'exige ; **absent** d'un e-mail
  transactionnel (un état de SON abonnement) ;
- mentions légales de l'éditeur (identité du vendeur) au pied — prouvé avec un éditeur FAUX
  injecté (donc jamais la vraie fiche de `public/legal/editeur.js`).

### B — Portail Stripe / changer de site (règle des 30 jours)
Le **vrai `api/compte.js`** est exécuté sur un Stripe SIMULÉ :
- **B1** : `compte-vendeur` refuse un changement de site < 30 j (**429 « trop-tot »** + la date
  du prochain changement), le site rangé ne bouge pas ;
- **B2** : ≥ 30 j → **200 ok** (vers un autre site ouvert, sinon prouvé par `prochainChangement`
  et le premier choix libre) ;
- **B3** : un `customer.subscription.updated` qui change le `lookup_key` (le PLAN, comme un
  changement de prix au **portail**) range le nouveau plan MAIS **ne change jamais le SITE** :
  le site vit dans la métadonnée `vrm_plateforme_solo`, que le portail ne touche pas et que le
  webhook relit telle quelle ; le webhook **n'écrit jamais `_le`**, donc ne peut pas réarmer les
  30 jours ;
- **B4** : `prochainChangement` / `JOURS_CHANGEMENT_VENDEUR = 30`, premier choix et date
  illisible permis (« pas su » ne bloque pas).

### C — Mention TVA sur facture
`src/facturePro/regle.js` (et sa copie serveur `api/_lib/facture-pro.js`, qui **importe** le
même module) + le PDF lu (texte décompressé) :
- **assujetti** (régime normal) → TVA chiffrée, **pas** de « 293 B » ;
- **non assujetti** (franchise) → **« TVA non applicable, art. 293 B du CGI »**, aucune TVA ;
- **régime non choisi** → `contenuFacture` **refuse** de produire une facture et **dit** ce qui
  manque (`tva_regime`) ; ni TVA ni 293 B affirmés — le régime n'est jamais deviné ;
- marge → « Régime particulier – Biens d'occasion », aucune TVA, pas de 293 B ;
- le reçu d'abonnement / la vitrine : `mention-tva.js` → éditeur en franchise ⇒ « 293 B » ;
  n° de TVA, vide ou « pas su » ⇒ « ttc » (jamais une franchise devinée).

## 2. Verdict — aucun vrai trou

**B (le point sensible) : pas de trou.** La règle des 30 jours est **structurellement**
incontournable par le portail Stripe : le portail ne change que le **prix** (→ le plan), jamais
le **site** (métadonnée `vrm_plateforme_solo`). La seule route qui change le site
(`compte-vendeur`) porte la garde des 30 j (`prochainChangement`, `api/compte.js` ~l. 1676), et le
webhook ne touche jamais au site ni à sa date. Le changement de plan via portail reste borné par
la config du portail (`api/_lib/changement-offre.js` : montée immédiate payée, descente en fin de
période). A et C : rien à corriger non plus.

**Observation (pas un trou, hors périmètre portail)** : via la route `changer-plan`, cycler
`extension` → `illimite` (24,99 €, sans site) → `extension` laisserait rechoisir un site sans la
garde des 30 j (car `illimite` n'a pas de site). C'est un parcours PAYANT (deux changements
d'offre) et `illimite` est « Bientôt » tant qu'eBay n'est pas ouvert aux clients
(`illimiteOuvertAuxClients`), donc inaccessible au lancement. À surveiller si un jour on veut
empêcher aussi ce contournement-là ; non corrigé ici (coûteux, gated, hors de la demande portail).
