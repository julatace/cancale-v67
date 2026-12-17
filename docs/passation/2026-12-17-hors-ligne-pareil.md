# 17 déc. 2026 — hors ligne, la même app (lot hors-ligne-pareil)

Julien : « au lieu de mettre données injoignables, mets qu'on est simplement hors ligne et que les données seront réaffichées
lorsqu'on sera en ligne ; en attendant, les dernières informations captées » ; « je veux que ce soit exactement pareil,
simplement marqué qu'on est en mode hors ligne, avec un petit logo Wi-Fi barré, et c'est tout » ; « avec un bouton pour
recharger l'application, comme sur les applications classiques ».

## Fait (branche `claude/hors-ligne-17dec`)
- Plus de vue hors ligne à part (`VUE_HL_DEDIEE = false`) : Ma journée et les outils du colis restent les vrais écrans.
- UN badge flottant « Hors ligne » (icône `wifiOff`, Lucide) + « Recharger » (`GestesHorsLigneCoque`) ; plus de bandeau
  « hors ligne à froid » (PorteConfidentialite), plus de pastille « vu à hh:mm » ni « N changements en attente » hors ligne
  (la file et les gestes repartent seuls) ; un conflit de geste garde son bouton.
- La coque prend le hors ligne de la porte en plus du réseau mesuré (`useHorsLigneTout`).
- Base muette ⇒ `vrm:sonde-reseau` ⇒ la porte sonde : aucune réponse ET laissez-passer valide ⇒ mode hors ligne.
- Coupure de la base < 1 h : plus de carte (un repère caché `data-base-injoignable="courte"` reste) ; > 1 h : la carte longue.
- Photos : le service worker garde les photos vues (réseau d'abord, `vrm-hl-vues`, 400 au plus, vidée à la déconnexion).
- Banc `scripts/bancs/hors-ligne-pareil.cjs` (pas encore en CI).

## Pas encore fait — mesuré par le banc
1. **Les vrais écrans hors ligne n'ont pas toutes leurs données** : 15 s après l'ouverture hors ligne, Aujourd'hui montre
   « À expédier 1 » mais « Vendu cette semaine » vide, « En ligne — », « À retirer — » ; Annonces (1512) « VRM n'a pas pu lire
   tes annonces ». Chaque lecture doit rendre sa copie de l'appareil hors ligne (`lireAvecCopie`/`lireFamilleAvecCopie`,
   src/copieLignes.js, `horsLigne` passé) — à faire lecture par lecture, sans jamais présenter « pas su » comme « rien ».
2. **P3 rouge** : la sonde ne bascule pas encore dans le banc (connexion morte, `onLine` vrai) — à déboguer (état de la porte
   après le rechargement, jeton expiré ?).
3. Les anciens bancs des vues hors ligne (hors-ligne, hors-ligne-froid, codes-hors-ligne, gestes-hors-ligne, hors-reseau,
   stock-hors-reseau — aucun en CI) jugent des vues retirées : à réécrire sur le badge.
