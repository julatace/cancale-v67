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
  return [
    { id: 'vendu', nom: 'Voir ce qui s’est vendu',
      but: vu('[data-vente-ligne], [data-colis-ligne], [data-vente-id], [data-ventes-liste] [data-tx]'),
      chemins: [
        { nom: 'à l’ouverture (Dernières ventes)', pas: [['v', '[data-dernieres-ventes] [data-vente-id], [data-dernieres-ventes] button']] },
        { nom: 'Ventes', pas: [['t', onglet('ventes')]] },
      ] },
    { id: 'imprimer', nom: 'Imprimer les bordereaux',
      but: vu('[data-lot-imprimer]'),
      chemins: [
        { nom: 'Aujourd’hui → Imprimer', pas: [['d', '[data-lot-imprimer]']] },
        { nom: 'Aujourd’hui → À envoyer → Imprimer', pas: [['t', 'button[data-tuile="envoyer"]'], ['d', '[data-lot-imprimer]']] },
        { nom: 'Ventes → Tout imprimer', pas: [['t', onglet('ventes')], ['t', '[data-colis-barre-btn="imprimer"]'], ['d', '[data-lot-imprimer]']] },
      ] },
    { id: 'poster', nom: 'Savoir quoi poster aujourd’hui',
      but: vu('[data-colis-ligne], [data-groupe="aenvoyer"], [data-ventes-groupe="a-envoyer"]'),
      chemins: [
        { nom: 'Aujourd’hui → À envoyer', pas: [['t', 'button[data-tuile="envoyer"]']] },
        { nom: 'Ventes', pas: [['t', onglet('ventes')]] },
      ] },
    { id: 'trouvernum', nom: 'Retrouver un article par son N°', pour: ['lea', 'karim'],
      but: vu('[data-fiche-paire], [data-tout-parcours]'),
      chemins: [
        { nom: 'Loupe → N° → résultat', pas: [['t', loupe], ['s', champ, EN_LIGNE], ['a', '[data-tout-parcours]'], ['t', `[data-tout-parcours="${EN_LIGNE}"]`]] },
      ] },
    { id: 'publier', nom: 'Publier un nouvel article',
      but: vu('[data-na-etape], [data-nouvel-article]'),
      chemins: [
        { nom: '+ → Nouvel article', pas: [['t', '[data-disque], [data-studio-disque], button[aria-label*="Nouvel"], [data-nv-ouvrir]'], ['t', '[data-nv-action="article"], [data-disque-geste="publier"], [data-nv-action="publier"]']] },
      ] },
    { id: 'offre', nom: 'Répondre à une offre', pour: ['lea', 'karim'],
      but: vu('.vrm-chat-panel'),
      chemins: [
        { nom: 'Aujourd’hui → messages → l’offre', pas: [['t', 'button[data-tuile="messages"]'], ['t', `[data-conv="${UNE_OFFRE()}"]`], ['d', accepter]] },
        { nom: 'Messages → l’offre', pas: [['t', onglet('messages')], ['t', `[data-conv="${UNE_OFFRE()}"]`], ['d', accepter]] },
      ] },
    { id: 'favoris', nom: 'Relancer les favoris', pour: ['lea', 'karim'],
      but: vu('[data-favoris-panneau], [data-favoris-pilote], [data-favoris-envoyer]'),
      chemins: [
        { nom: 'Aujourd’hui → Favoris', pas: [['t', 'button[data-tuile="favoris"], [data-job*="favori"]']] },
        { nom: 'Annonces → Favoris', pas: [['t', onglet('paires')], ['t', '[data-vue-favoris], [data-annonces-favoris]']] },
      ] },
    { id: 'benefice', nom: 'Voir ce qu’il a gagné ce mois',
      but: vu('[data-fu-case="benefice-mois"], [data-benef-notion="benefice"], [data-argent-mois]'),
      chemins: [
        { nom: 'à l’ouverture', pas: [['v', '[data-fu-case="benefice-mois"], [data-fu-case="benefice"]']] },
        { nom: 'Argent', pas: [['t', onglet('compta')]] },
      ] },
    { id: 'dort', nom: 'Savoir ce qui dort',
      but: vu('[data-dorment], [data-paires-dorment], [data-pd-liste]'),
      chemins: [
        { nom: 'Annonces → Qui dorment', pas: [['t', onglet('paires')], ['t', '[data-vue-dorment], [data-filtre="dorment"]']] },
      ] },
    { id: 'achat', nom: 'Retrouver un achat',
      but: vu('[data-achat-ligne], [data-achat-id], [data-achats-liste]'),
      chemins: [
        { nom: 'Achats', pas: [['t', onglet('achats')]] },
      ] },
    { id: 'urssaf', nom: 'Savoir quoi déclarer à l’URSSAF',
      but: vu('[data-urssaf-montant], [data-urssaf-cest-declare], [data-section="declarer"][aria-pressed="true"]'),
      chemins: [
        { nom: 'Argent → Déclarer', pas: [['t', onglet('compta')], ['t', '[data-section="declarer"]']] },
      ] },
    { id: 'connecter', nom: 'Connecter un site et le régler',
      but: vu('[data-connexion-site], [data-mes-comptes], [data-ebay-relier]'),
      chemins: [
        { nom: 'Réglages → Mes comptes', pas: [['t', onglet('settings')], ['t', '[data-reglage="comptes"], [data-cat="comptes"]']] },
      ] },
  ];
};
function UNE_OFFRE() { return 18999000001; }
