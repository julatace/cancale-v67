# 11 déc. — Ventes : un seul vide, pas de bouton gris, « au moins » quand un site manque (`claude/ventes-vide-11dec`)

Capture de Julien (390 et 1512) : un compte dont la liste des ventes est ancienne, ses ventes du jour connues seulement par
leur e-mail (`email_sale_*`). Trois défauts sur Ventes → En cours.

## 1. Le vide dit deux fois
« Rien à envoyer » (l'écran natif, `src/natif/ecrans/Ventes.jsx`) puis, dessous, « Aucun colis à envoyer » + « Une vente à
envoyer apparaît ici dès que l'extension la lit. » : la section d'avant (`src/ecrans/Comptabilite.jsx`, `data-colis-aucun`)
restait rendue sous l'écran natif. Sur Ventes natif (`natifVentes`), elle ne dit plus rien : UN vide (3 mots).

## 2. Le bouton gris « Aucun bordereau à imprimer »
Au téléphone, le bouton blanc était posé dès la 1re image et restait, éteint, quand rien n'était à imprimer (§7 : aucun
bouton qui ne dit qu'un état). Désormais : ventes ET bordereaux lus (`E.bordsLus`, nouveau champ du modèle) et rien
d'imprimable ⇒ pas de bouton. Tant que ce n'est pas su, il garde sa place (libellé « Imprimer ») : rien ne saute à
l'arrivée des bordereaux. « Bordereaux » reste dans « ⋯ ». À l'ordinateur, le bouton n'existait déjà qu'avec N > 0.

## 3. Les quatre cases à « — » — ce que dit la règle
- **Une vente connue par e-mail seulement est-elle une vente ?** §5 « Vendue se PROUVE » ne nomme que l'état de commande et
  le bordereau. Mais la règle écrite du 6 nov. (`src/venteEmailFraiche.js`, complétée le 16 et le 23 nov.) admet l'e-mail de
  VENTE (`type: 'vente'`) d'un compte LIÉ, pas écarté, dont la liste a été LUE, arrivé APRÈS cette lecture, absent de la
  liste (identité : n° de transaction, sinon SA ligne `email_sale_{empreinte}` ; fenêtre ambiguë tranchée par la photo) :
  elle entre dans Ventes (« Vue par e-mail ») et dans VENDU, jamais dans le CA déclaré. Aucune règle nouvelle ici :
  elle compte dans **En cours** (ni finalisée, ni annulée, ni retour), et dans « Toutes ». Mesuré au banc : c'était déjà le
  cas quand tout est lu (En cours 3, Toutes 3).
- **D'où venait « — » :** la liste (`src/ecrans/VentesToutes.jsx`) publiait `null` pour TOUTES les cases dès qu'UN site
  était encore « en lecture » (une lecture Leboncoin, eBay ou Vestiaire lente) — même quand des ventes Vinted (e-mails
  compris) étaient connues ; au téléphone, les cases attendaient aussi la publication des colis (`vrm_colis_aposter`, qui
  attend les autres sites) ⇒ « — » jusqu'à 20 s. Passé 20 s, les nombres revenaient **sans** dire qu'un site manquait ;
  et un site « pas su » ou des comptes pas lus (`ventesKO`) donnaient des nombres présentés comme complets (§5 : un total
  partiel ne se présente jamais comme complet).
- **Correctif :** la liste publie `manque` (les sites qu'elle dit déjà en lecture, pas lus ou lus en partie — `visibles`,
  la même source que sa phrase) et, pendant une lecture, `provisoire` (les nombres de ce qui EST lu, s'il y a au moins une
  vente). Au téléphone les cases disent ces nombres tout de suite ; à l'ordinateur passé l'attente (le segmenté ne se
  redessine pas à chaque site lu). Un site manque ⇒ « Toutes · au moins N » et « Pourquoi ? » nomme le site ; une case à 0
  reste « — » (« au moins 0 » ne se dit jamais — corrigé aussi dans l'en-tête du tableau, « Au moins 0 vente »).
- **Pas changé (pas de règle pour) :** une liste ancienne mais LUE n'est pas « partielle » (les e-mails couvrent le
  temps depuis) ; la note « pas relue » et le message du robot appartiennent à #1998. Une liste jamais captée (ligne absente)
  est lue comme vide par la couche de lecture (inchangé).

## Preuve
`scripts/bancs/ventes-vide-email.cjs` (vendeur inventé, 390 tactile et 1512, clair et sombre ; cas `email`, `vide`,
`lecture` = lecture Leboncoin TENUE) : 32 rouges sur origin/main, 84/84 vert après ; mutations : voir la PR.
