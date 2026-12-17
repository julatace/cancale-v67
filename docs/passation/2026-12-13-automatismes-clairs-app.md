# 13 déc. 2026 — Automatismes clairs : l'écran unique et la traçabilité (app + serveur) — session N2

Demande de Julien (dossier `2026-12-13-automatismes-clairs.md`) : « que tout soit clair, précis, simple et traçable ».
Branche `claude/automatismes-clairs-13dec`. L'extension (N3) suit le même contrat.

## Ce qui est livré
1. **Inventaire** : `2026-12-13-automatismes-inventaire.md` (chaque automatisme, réglage, défaut, garde-fous, où il note).
2. **Liste fermée** `src/automatisations/cles.js` (`CLES_AUTO`, 29 clés en 6 groupes, `RAISONS_AUTO`, `CLE_MOTEUR_EBAY`) :
   données pures, recopiées par l'extension. Une clé ne se renomme jamais (écrite en base). Rien n'y change un défaut.
3. **Écran « Automatismes »** (`EcranAutomatismes.jsx`, règles pures `tableau.js`) : un groupe par famille, une rangée par
   automatisme : Allumé · Éteint · Toujours · « — » (lu, jamais deviné) ; sa phrase (≤ 8 mots) ; « Dernier geste · il y a
   12 min · N°45 · Prix baissé · 60 € → 54 € », « Rien fait encore » ou « Dernier geste : — » ; « Arrêté · vérification de
   Vinted » si un arrêt est plus récent que le dernier geste. Toucher ⇒ LE journal `JournalVrm` (exporté de Réglages, prop
   `auto`) filtré sur sa clé, dans une feuille. « Régler » par groupe : panneau de l'extension, ou Paramètres → eBay.
   Le reste sous « Pourquoi ? ». Aucune animation.
4. **Traçabilité serveur** (`api/_lib/securite-compte.js`, aucune nouvelle fonction api/) :
   - le journal des automatismes eBay (`ebay_tokens_automatismes.journal`, invisible à la session depuis la 058) est lu par la
     clé de service sur SA ligne, PROJETÉ (`journal`, `comptes` réduits aux interrupteurs) ⇒ événements `ebay_auto` avec
     `cleAuto`, N°, avant → après, plancher, résultat (fait · refusé · à vérifier · sauté) et raison en code ;
   - favoris du MODE AUTO ⇒ `favoris_messages` (+ raison d'un refus) ; SON clic n'est pas un automatisme ;
   - retraits eBay ⇒ `ebay_retrait` ; pauses Leboncoin (`vrm_retraits_partout`, app) ⇒ `retirer_partout` ;
   - offres auto Leboncoin / Vestiaire (`oas_journal_*`) lues, JAMAIS leur titre ;
   - extension : `journal_vc_*` (Vestiaire) lu ; `auto: '<clé>'` ⇒ `cleAuto` ; `raison` ⇒ code ; sorte `auto_arret` ;
   - la réponse porte `etatsAuto` (moteurs eBay, mode auto des favoris : lus, `null` si pas lus).
   Les gestes eBay étaient DÉJÀ notés par le serveur, mais nulle part montrés dans « Ce que VRM a fait » : c'est réparé.

## Ce qui n'est pas fait (dit)
- Les automatismes Vinted n'auront un « dernier geste » qu'avec l'extension de N3 (clé `auto` posée). D'ici là : « — » quand
  une extension d'avant a noté des gestes `auto:true` sans clé (rien n'est rattaché par ressemblance), sinon « Rien fait
  encore ».
- `offres_sites`, `repub_programme` : pas d'interrupteur lisible par l'app ⇒ « — ».
- Leboncoin n'écrit aucun journal d'extension (constat transmis à N3).

## Preuves
- `scripts/audit-ebay-automatismes.cjs` §T : le VRAI passage horaire devant un faux eBay range son journal, la VRAIE route du
  journal le relit (T1–T7) ; mutations `tracejournal`, `tracecle`, `traceprojection` ⇒ rouge ; sur le code d'avant ⇒ rouge.
- `scripts/audit-automatismes-clairs.cjs` (30 contrôles) : liste fermée, tableau, serveur exécuté, écran ; mutations `cle`,
  `ancien`, `raison`, `titre` ⇒ rouge.
- Banc `scripts/bancs/une-verite.cjs` cas 5 refait : chaque clé dans son ordre, état lu, un « Régler » par groupe, aucune
  animation ; journal servi par la vraie `lireJournal` ⇒ dates, « rien fait encore », arrêt ; toucher ⇒ journal filtré.
  Captures 390 / 1512 regardées.
- `audit-comptes-securite` (4.17b, 4.22 à 12 sources), `audit-confiance` (B11, B12) mis à jour pour le nouveau contrat.
