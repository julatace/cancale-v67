// ════════════════════════════════════════════════════════════════════════════
//  Les douze gestes du quotidien du banc `regard-revendeur.cjs` (22 déc.). Chacun : ses chemins, du plus court
//  au plus long, et son BUT vérifié dans la page (un data-*, jamais un libellé). `pour` : les revendeurs concernés ;
//  `largeur` d'un chemin : 'tel' (390) ou 'ordi' (1512) quand il n'existe qu'à une largeur.
// ════════════════════════════════════════════════════════════════════════════
module.exports = ({ vu }) => {
  // L'entrée de navigation : la barre du bas (390) dit `paires`, la colonne de l'ordinateur `annonces`.
  const onglet = (id) => (id === 'paires' ? '[data-nav-entree="paires"], [data-nav-entree="annonces"]' : `[data-nav-entree="${id}"]`);
  const loupe = 'button[data-recherche-loupe]';
  const champ = '[data-recherche-champ]';
  const EN_LIGNE = '3';
  // L'offre ouverte, avec de quoi y répondre : la bulle d'offre de la conversation, « Accepter » de la porte d'action (src/agir/),
  // ou le lien vers la conversation sur le site (extension pas là : on voit sans agir, §3 « Agir depuis l'app »).
  const accepter = '[data-chat-offre], [data-agir-accepter], [data-offre-geste="accepter"], .vrm-chat-panel [data-plancher-saisir], .vrm-chat-panel a[href*="vinted"]';
  const menu = '[data-v4-grille-menu], [data-menu-ecrans]';
  return [
    { id: 'vendu', nom: 'Voir ce qui s’est vendu',
      but: vu('[data-vl-ligne], [data-vn-liste], [data-vn-v4-liste], [data-colis-onglet-choix], [data-jv2-ventes], [data-vente-feuille]'),
      chemins: [
        { nom: 'Aujourd’hui → la pile des ventes', pas: [['t', '[data-jv2-pile]']] },
        { nom: 'Ventes', pas: [['t', onglet('ventes')]] },
      ] },
    { id: 'imprimer', nom: 'Imprimer les bordereaux',
      but: vu('[data-sj-imprimer], [data-colis-barre-btn="imprimer"], [data-lot-imprimer]'),
      chemins: [
        { nom: 'Aujourd’hui → Imprimer', pas: [['d', '[data-sj-imprimer], [data-lot-imprimer]']] },
        { nom: 'Ventes → Imprimer', pas: [['t', onglet('ventes')], ['d', '[data-colis-barre-btn="imprimer"]']] },
      ] },
    { id: 'poster', nom: 'Savoir quoi poster aujourd’hui',
      but: vu('[data-vn-liste="envoyer"], [data-vn-v4-section="envoyer"], [data-vn-imprimer-ligne]'),
      chemins: [
        { nom: 'Aujourd’hui → À envoyer', pas: [['t', '[data-sj-zone="envoyer"], button[data-tuile="envoyer"]']] },
        { nom: 'Ventes', pas: [['t', onglet('ventes')]] },
      ] },
    { id: 'trouvernum', nom: 'Retrouver un article par son N°', pour: ['lea', 'karim'],
      but: vu('[data-fiche-paire], [data-fiche-heros], [data-tout-parcours]'),
      chemins: [
        { nom: 'Loupe → N° → résultat', pas: [['t', `${loupe}, [data-n-tete-loupe]`], ['s', `${champ}, input[type="search"]`, EN_LIGNE], ['a', '[data-tout-parcours]'], ['t', `[data-tout-parcours="${EN_LIGNE}"]`]] },
        { nom: 'Annonces → chercher le N° → la fiche', pas: [['t', onglet('paires')], ['s', '[data-ad-v4-champ]', EN_LIGNE], ['t', '[data-n-famille="rangee"]']] },
        { nom: 'Annonces (tableau) → chercher le N° → la ligne', largeur: 'ordi', pas: [['t', onglet('paires')], ['s', '[data-tt-champ]', EN_LIGNE], ['t', `[data-eg-numero="${EN_LIGNE}"], [data-eg-article]`]] },
      ] },
    { id: 'publier', nom: 'Publier un nouvel article',
      // Le studio de publication ouvert (choisir ses photos, ou partir d'une annonce déjà en ligne) : le parcours commence.
      but: vu('[data-na-etape], [data-na-flux], [data-na-etape-courante], [data-nouvel-article], [data-stu-autre-site], [data-stu-etape]'),
      chemins: [
        { nom: '+ → Nouvel article', pas: [['t', '[data-nv-ouvrir]'], ['t', '[data-nv-action="publier"]']] },
        { nom: 'Annonces → Nouvel article', pas: [['t', onglet('paires')], ['t', '[data-na-entree], [data-eg-publier]']] },
        { nom: 'Menu → Nouveau → Publier', pas: [['t', menu], ['t', '[data-n-plus-entree="nouveau"], [data-nv-ouvrir-menu]'], ['t', '[data-nv-action="publier"]']] },
      ] },
    { id: 'offre', nom: 'Répondre à une offre', pour: ['lea', 'karim'],
      but: vu('.vrm-chat-panel'),
      chemins: [
        { nom: 'Aujourd’hui → messages → l’offre', pas: [['t', '[data-sj-zone="messages"], button[data-tuile="messages"]'], ['t', `[data-sj-conv="${UNE_OFFRE()}"], [data-conv="${UNE_OFFRE()}"]`], ['d', accepter]] },
        { nom: 'Messages (colonne) → l’offre', largeur: 'ordi', pas: [['t', '[data-n-entree="messages"]'], ['t', `[data-fil$=":${UNE_OFFRE()}"], [data-conv="${UNE_OFFRE()}"]`]] },
        { nom: 'Messages (en haut) → l’offre', pas: [['t', '[data-n-coque-messages]'], ['t', `[data-fil$=":${UNE_OFFRE()}"], [data-conv="${UNE_OFFRE()}"]`], ['d', accepter]] },
      ] },
    { id: 'favoris', nom: 'Relancer les favoris', pour: ['lea', 'karim'],
      but: vu('[data-rf-geste="favoris"], [data-favoris-panneau], [data-favoris-pilote]'),
      chemins: [
        { nom: 'Aujourd’hui → Écrire', pas: [['d', '[data-rf-geste="favoris"]']] },
        { nom: 'Menu → Favoris', pas: [['t', `${menu}, [data-nav-compte]`], ['t', '[data-n-plus-entree="favoris-ext"], [data-nav-entree="favoris"]']] },
      ] },
    { id: 'benefice', nom: 'Voir ce qu’il a gagné ce mois',
      but: vu('[data-fu-case="benefice-mois"], [data-fu-case="vendu-mois"], [data-argent-q="vendu"]'),
      chemins: [
        { nom: 'à l’ouverture', pas: [['v', '[data-fu-case="benefice-mois"], [data-fu-case="vendu-mois"]']] },
        { nom: 'Argent', pas: [['t', onglet('compta')], ['v', '[data-argent-q="vendu"]']] },
      ] },
    { id: 'dort', nom: 'Savoir ce qui dort',
      but: vu('[data-pdo-rangee], [data-pdo-tete], [data-pdo-total], [data-pdo], [data-pdo-entree]'),
      chemins: [
        { nom: 'Aujourd’hui → articles qui dorment', pas: [['t', '[data-job="paires-dorment"]']] },
        { nom: 'Annonces → Filtrer → Ancienneté : dorment → Voir', pas: [['t', onglet('paires')], ['t', '[data-ad-v4-rond-filtres], [data-af-filtrer]'], ['t', '[data-ad-v4-r="anciennete"]'], ['t', '[data-ad-v4-choix-cle="dorment"]'], ['t', '[data-ad-v4-voir]']] },
      ] },
    { id: 'achat', nom: 'Retrouver un achat',
      but: vu('[data-tt-champ], [data-av-rangee], [data-av3-liste]'),
      chemins: [
        { nom: 'Achats → chercher', pas: [['t', onglet('achats')], ['s', '[data-tt-champ]', 'Nike']] },
      ] },
    { id: 'urssaf', nom: 'Savoir quoi déclarer à l’URSSAF',
      but: vu('[data-argent-q="declarer"], [data-urssaf-cest-declare]'),
      chemins: [
        { nom: 'Argent → la ligne URSSAF', pas: [['t', onglet('compta')], ['v', '[data-argent-q="declarer"], [data-urssaf-cest-declare]']] },
      ] },
    { id: 'connecter', nom: 'Connecter un site et le régler',
      but: vu('[data-reglage-id="liens"], [data-reglage-id="messites"], [data-cxt-geste], [data-ms-carte], [data-ms-groupe]'),
      chemins: [
        { nom: 'Menu → Mes sites', pas: [['t', `${menu}, [data-nav-compte]`], ['t', '[data-n-plus-entree="messites"]']] },
        { nom: 'Menu → Paramètres → Connexions', pas: [['t', `${menu}, [data-nav-compte]`], ['t', '[data-nav-entree="settings"]'], ['t', '[data-categorie-ouvrir="plateformes"]']] },
      ] },
  ];
};
function UNE_OFFRE() { return 18999000001; }
