// ════════════════════════════════════════════════════════════════════════════
//  Les douze gestes du quotidien du banc `regard-revendeur.cjs` (22 déc.). Chacun : ses chemins, du plus court
//  au plus long, et son BUT vérifié dans la page (un data-*, jamais un libellé). `pour` : les revendeurs concernés ;
//  `largeur` d'un chemin : 'tel' (390) ou 'ordi' (1512) quand il n'existe qu'à une largeur.
// ════════════════════════════════════════════════════════════════════════════
module.exports = ({ vu }) => {
  const onglet = (id) => `[data-nav-entree="${id}"]`;
  const loupe = 'button[data-recherche-loupe]';
  const champ = '[data-recherche-champ]';
  const EN_LIGNE = '3';
  const accepter = '[data-offre-geste="accepter"], .vrm-chat-panel [data-plancher-saisir], .vrm-chat-panel a[href*="vinted"]';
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
      but: vu('[data-fiche-paire], [data-tout-parcours]'),
      chemins: [
        { nom: 'Loupe → N° → résultat', pas: [['t', `${loupe}, [data-n-tete-loupe]`], ['s', `${champ}, input[type="search"]`, EN_LIGNE], ['a', '[data-tout-parcours]'], ['t', `[data-tout-parcours="${EN_LIGNE}"]`]] },
        { nom: 'Annonces → loupe → N°', pas: [['t', onglet('paires')], ['t', `${loupe}, [data-n-tete-loupe]`], ['s', `${champ}, input[type="search"]`, EN_LIGNE], ['a', '[data-tout-parcours]'], ['t', `[data-tout-parcours="${EN_LIGNE}"]`]] },
      ] },
    { id: 'publier', nom: 'Publier un nouvel article',
      but: vu('[data-na-etape], [data-nv-feuille], [data-nouvel-article]'),
      chemins: [
        { nom: '+ → Nouvel article', pas: [['t', '[data-nv-ouvrir]'], ['t', '[data-nv-action="article"], [data-nv-action="publier"], [data-nv-action="nouvel-article"]']] },
        { nom: 'Menu → Nouvel article', pas: [['t', menu], ['t', '[data-nav-entree="nouvelarticle"], [data-nav-entree="nouvel-article"], [data-nav-entree="publier"], [data-nv-ouvrir]']] },
      ] },
    { id: 'offre', nom: 'Répondre à une offre', pour: ['lea', 'karim'],
      but: vu('.vrm-chat-panel'),
      chemins: [
        { nom: 'Aujourd’hui → messages → l’offre', pas: [['t', '[data-sj-zone="messages"], button[data-tuile="messages"]'], ['t', `[data-conv="${UNE_OFFRE()}"]`], ['d', accepter]] },
        { nom: 'Messages (en haut) → l’offre', pas: [['t', '[data-n-coque-messages]'], ['t', `[data-conv="${UNE_OFFRE()}"]`], ['d', accepter]] },
      ] },
    { id: 'favoris', nom: 'Relancer les favoris', pour: ['lea', 'karim'],
      but: vu('[data-rf-geste="favoris"], [data-favoris-panneau], [data-favoris-pilote]'),
      chemins: [
        { nom: 'Aujourd’hui → Écrire', pas: [['d', '[data-rf-geste="favoris"]']] },
        { nom: 'Menu → Favoris', pas: [['t', menu], ['t', '[data-nav-entree="favoris"]'], ['v', '[data-favoris-panneau], [data-favoris-pilote], [data-favoris-envoyer]']] },
      ] },
    { id: 'benefice', nom: 'Voir ce qu’il a gagné ce mois',
      but: vu('[data-fu-case="benefice-mois"], [data-fu-case="vendu-mois"], [data-argent-q="vendu"]'),
      chemins: [
        { nom: 'à l’ouverture', pas: [['v', '[data-fu-case="benefice-mois"], [data-fu-case="vendu-mois"]']] },
        { nom: 'Argent', pas: [['t', onglet('compta')], ['v', '[data-argent-q="vendu"]']] },
      ] },
    { id: 'dort', nom: 'Savoir ce qui dort',
      but: vu('[data-pdo-rangee], [data-pdo-tete], [data-pdo-total], [data-pdo]'),
      chemins: [
        { nom: 'Aujourd’hui → articles qui dorment', pas: [['t', '[data-job="paires-dorment"]']] },
        { nom: 'Menu → Qui dorment', pas: [['t', menu], ['t', '[data-nav-entree="dorment"], [data-nav-entree="pairesdorment"]']] },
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
      but: vu('[data-reglage="messites"], [data-reglage="mes-plateformes"], [data-reglage="liens"], [data-categorie="plateformes"]'),
      chemins: [
        { nom: 'Menu → Paramètres → Connexions', pas: [['t', menu], ['t', '[data-nav-entree="settings"]'], ['t', '[data-categorie-ouvrir="plateformes"]']] },
        { nom: 'Compte (colonne) → Connexions', largeur: 'ordi', pas: [['t', '[data-n-coque-compte], [data-sidebar-compte]'], ['t', '[data-categorie-ouvrir="plateformes"]']] },
      ] },
  ];
};
function UNE_OFFRE() { return 18999000001; }
