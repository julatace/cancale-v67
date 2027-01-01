// (22 déc., train app 5) LES TROIS QUESTIONS DU SUPPORT AJOUTÉES LE 22 DÉC. (lancement-secours) ET LE TITRE DE LEUR ARTICLE,
// en français : la SOURCE, comme src/i18n/langues/fr.js. Leurs traductions sont dans src/i18n/aideContenu.js (clé = ce texte
// français exact) ; la feuille « ? » (src/composants/AideEcranFeuille.jsx) les rend dans la langue choisie. Lu par
// src/aideFiches.js (`questionsSupport`) et src/aideEcrans.js (`ARTICLES_AIDE.questions`) ; la page publique
// vrm.center/aide/questions les reprend (scripts/aide-contenu.cjs, comparée par scripts/audit-questions-support.cjs).
export const TITRE_QUESTIONS = 'Les 20 questions les plus posées';
export const TEXTES_SUPPORT = {
  'faq-risque': { q: 'Est-ce risqué pour mon compte Vinted ?', etapes: ['VRM agit seulement au nom du compte ouvert dans ton onglet.', 'Au plus 50 gestes par heure et par compte, avec des pauses.', 'Au premier contrôle de Vinted, tout s’arrête : tu le fais toi-même.'] },
  'faq-secours': { q: 'L’extension s’est arrêtée : que faire ?', etapes: ['Lis la pastille en bas de l’écran : elle dit le geste.', 'Vérification ou session : ouvre vinted.fr et fais-la toi-même.', 'Sinon, rien à faire : tout reprend seul, tes données restent lisibles.'] },
  'faq-iphone': { q: 'Utiliser VRM sur mon iPhone', etapes: ['Ouvre vrm.center dans Safari, puis Partager → Sur l’écran d’accueil.', 'Pour lire Vinted sur l’iPhone, installe l’extension dans Orion.', 'Sinon, ton ordinateur lit Vinted et l’iPhone affiche tout.'] },
};
// (31 déc., ventes) Les deux questions de « Terminées » et de « en attente » : la source française, traduite phrase à phrase par aideContenu.js.
export const QUESTIONS_VENTES = [
  ['Que comptent les chiffres de « Terminées » ?', 'Les ventes terminées de la liste, à leur date de vente. Sur eBay, c’est ce que tu reçois après les frais. Le bénéfice compte seulement les ventes au prix d’achat connu. Le chiffre à déclarer est dans Argent.'],
  ['L’argent « en attente », c’est quoi ?', 'Le montant des ventes en route. Il arrive quand l’acheteur valide sa commande : la vente passe alors dans Terminées.'],
];
