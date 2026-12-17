# 13 déc. 2026 — Inventaire des automatismes (app, extension, serveur, crons)

Base du lot « automatismes clairs » (`2026-12-13-automatismes-clairs.md`). Un **automatisme** = un geste que VRM fait SEUL
chez un site, une fois allumé, sans son clic au moment du geste. Références : BG = `vinted-sync-extension/background.js`,
BADGE = `vinted-sync-extension/vrm-badge.js`. La liste fermée qui en sort : `src/automatisations/cles.js` (`CLES_AUTO`).

## Trois constats (à corriger côté extension — session N3)
1. **Des notes partent dans le vide** : `noterJournal` (BG:25112) jette toute sorte absente de `JOURNAL_SORTES` (BG:25090) —
   `agent`, `relance_offre`, `reglage_auto`, `publier_aussi`, `bordereaux_commandes`, `suppression`, `republication`… ne sont
   jamais écrites.
2. **Leboncoin n'a aucun journal** : `noterJournal('lbc:…')` est refusé (BG:53474, 54947, 58666, 58765).
3. **`auto:true` n'est posé que par** contre-offre / offre acceptée-refusée (BG:17446, 17483), message après-vente, évaluation,
   stock auto, favori (`body.auto`), bordereau (`opts.automatique`). Aucun drapeau pour la baisse, la republication, le
   brouillon, « masquée ». Et jamais QUEL automatisme : d'où la clé `auto: '<cle>'` (contrat N2/N3).

## Les automatismes (clé `CLES_AUTO` · où il se règle · défaut · garde-fous · où il NOTE aujourd'hui)

| clé | site | réglage · où | défaut | garde-fous | noté aujourd'hui |
|---|---|---|---|---|---|
| `favoris_messages` | Vinted | file serveur `favoris_file_{sha}` `groupes[].auto.reglages` · panneau `favoris` | éteint | plage horaire, quotas jour et 15/h, 20–60 s au hasard, précieux, captcha, « Tout arrêter » | file (`jobs[].auto`) → journal serveur ; `favori` (BG:26912) |
| `favoris_lot` | Vinted | `vinted_bleam.lotFavoris` · panneau `lot` | éteint | 2 articles aimés+, prix ≥ somme des planchers, une fois par personne, 3–20 min, frein | `vrmBilanAuto` local seul — **rien en base** |
| `offres_accepter` | Vinted | `vinted_offres_auto` + prix mini par N° · panneau `offres` | éteint | 3–20 min au hasard, 3 par visite, garde « vendue ailleurs » 48 h, précieux, prudence, frein, compte de l'onglet, une fois par offre | `offre_acceptee`/`offre_refusee` `auto:true` (BG:17483) |
| `offres_paliers` | Vinted | `vinted_offres_paliers` · panneau `paliers` | éteint | plancher prix mini / achat + 10 %, un palier par négociation | `contre_offre` `auto:true` (BG:17446) |
| `offres_agent` | Vinted | `vinted_bleam.agent` · panneau `agent` | éteint (essai d'abord) | verrou partagé, 3–20 min, fil relu, arrêt au frein | `vrmAgentJournal` local ; `agent` **perdu** |
| `offres_relance` | Vinted | `vinted_bleam.relanceOffres` · panneau `relance` | éteint | une relance par passage, une fois par offre | `relance_offre` **perdu** ; `vrmBilanAuto` local |
| `offres_sites` | Leboncoin, Vestiaire | `vrm_offres_auto_sites` · app « Offres acceptées seules » | éteint | prix mini exigé pour accepter, plancher, 3–20 min, une fois par offre, geste appris | `oas_journal_{nav}` (désormais lu par le serveur) |
| `prix_baisse` | Vinted, Leboncoin, Vestiaire | `vinted_baisse_regle.comptes[uid|lbc:|vc:]` · panneau `baisse` | éteint | −5/−10/−15 % après 7/14/30 j, plancher obligatoire, 12/jour, 25–55 min | `cmd_prix_*` + `baisse_prix` **sans auto** (BG:37845) |
| `repub_cycle` | Vinted | `vinted_bleam.cycle` · panneau `cycle` | éteint | créneau, quota du jour, plafond de baisse totale, plancher, précieux | `cmd_prix_*`, `republiee`/`brouillon` sans auto |
| `repub_programme` | Vinted | `vrm_repub_programme` + alarme `vrm-atelier-prog:` · Annonces → Republier | sur SON clic, à son heure | fenêtre 10 min jamais rattrapée, 50/jour, frein, captcha | `republiee`, `repub_pause_verif` ; serveur : push si rien lancé |
| `brouillons_auto` | Vinted | `vinted_bleam.brouillonsAuto` · panneau `brouillons` | éteint | une fiche par passage, une seule fois, précieux ; la mise en ligne reste son clic | `brouillon` sans auto |
| `sauvegarde` | Vinted | `vinted_bleam.sauvegarde` · panneau `sauvegarde` | éteint | 1/h, lecture seule | lignes `coffre_*` ; pas de journal |
| `av_bordereau` | Vinted | `vinted_bleam.bordereau` / `vrm_bordereaux_auto` · panneau `av-bordereau` | éteint | « boîte aux lettres » si apprise, jamais eBay | `bordereau` (`auto` = `opts.automatique`) |
| `av_msg_vente` · `av_msg_finalise` · `av_msg_relais` · `av_msg_evaluation` | Vinted | `vinted_bleam.msgVente/msgFinalise/msgRelais/msgEvaluation` · panneau `av-*` | éteint | ventes passées jamais écrites, litige ⇒ rien, 3–9 min, `gardeStricte`, captcha | `message_acheteur` `auto:true` (BG:57172) |
| `av_eval5` | Vinted | `vinted_bleam.eval5` · panneau `av-eval5` | éteint | une évaluation à la main d'abord | `evaluation` `auto:true` |
| `av_relances` | Vinted | `vinted_bleam.relances` · page Relances du panneau | éteint | max d'envois par vente, noté avant, 5–15 min | `message_acheteur` `auto:true` ; `vrm_relances_{uid}` |
| `stock_auto` | Vinted | `vinted_bleam.stockAuto` · panneau `stockauto` | éteint | quantité ≥ 2, identité par N°, plancher | `stock_auto` `auto:true` |
| `masquer_ailleurs` | Vinted | liste `vinted_masquer_ailleurs` publiée par l'app | toujours actif (aucun interrupteur) | liste < 48 h, geste appris, démasque si vente annulée | `masquee`/`demasquee` sans auto ; `vinted_masquees_vrm` |
| `retirer_partout` | Leboncoin | `vrm_retirer_partout_reglage.leboncoin` · panneau `retirer` | **allumé** (9 déc.) | onglet du bon compte, une action/passage, 50/h − 5, jamais un clic incertain relancé | `vrm_retraits_partout` (lu par l'app) |
| `ebay_retrait` | eBay | `vrm_ebay_retrait_auto` (seul `false` éteint) | **allumé** (9 déc.) | identité unique, SKU relu, quantité 0 sinon fin, 5/passage ; aussi côté serveur app fermée | `ebay_retraits_auto{_clé}` |
| `ebay_baisse` · `ebay_offres` · `ebay_paliers` · `ebay_relance` · `ebay_seuil` · `ebay_vinted` | eBay | `ebay_tokens_automatismes.comptes[ref].reglages` · Paramètres → eBay → Automatismes | éteints | plancher, SKU `VRM-n°`, relue avant/après, 12 gestes/passage (6/6/8/8/3), relance 0 € de frais, Counter seul | `ebay_tokens_automatismes.journal[]` (moteur, N°, avantC/apresC, plancherC, état, raison, sautés) — **désormais lu par le journal** |

## Ce qui n'est PAS un automatisme (vérifié, hors liste)
Réponses rapides (rien ne part seul) ; note des acheteurs, compte précieux, filtres des favoris, dressing amélioré (des
réglages) ; « J'aime » Vestiaire et intéressés Leboncoin (séries sur SON clic confirmé) ; vacances, commandes à distance,
agent eBay (clics) ; lectures de fond (moisson, relectures, veille eBay) ; veille « ordinateur serveur » (lectures + push) ;
garder l'ordinateur éveillé ; factures Pro envoyées seules (compta, `vrm_facture_auto`, déjà au journal par l'app).
Message après-vente Leboncoin (`parite_reglages`) : aucun écrivain trouvé — impossible à allumer aujourd'hui.

## Crons (pg_cron, `supabase/migrations/061-crons-supabase.sql`)
`colis` 15 min · `groupe` 15 min (résumés, republication programmée non lancée) · `ebayveille` · `ebayauto` chaque heure
(moteurs eBay, veille, « encore en vente ») · `factures` 30 min · `alertes` · `sondes` · `relance=1` matin / soir ·
`reveil` · `sauvegarde`. Toutes les notifications : `push_journal`.
