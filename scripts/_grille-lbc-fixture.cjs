// ═══════════════════════════════════════════════════════════════════════════
// LA CONFIGURATION DU DÉPÔT LEBONCOIN, À LA FORME MESURÉE (15 déc. 2026, `lbc_catalogue` →
// api.leboncoin.fr/api/adsubmit/dynamic-deposit/config, catégorie 53) — contenu INVENTÉ (le dépôt est public).
//   definitions.items[] : { type: 'ITEM_TYPE_QUESTION', identifier, decoration: { label, visual_representation },
//     static_rules?: { mandatory: { error_message } }, answer_modelization: { representation: { codec_type,
//     associated_key }, multiple_answers: { choices: [{ label, identifier }] } } }
// Les éléments qui ne sont pas des menus d'attributs (titre, prix, photos, cachés, bascule « don ») sont servis aussi :
// la règle doit les écarter.
// ═══════════════════════════════════════════════════════════════════════════
function question({ cle, label, obligatoire = false, choix = [] }) {
  return {
    type: 'ITEM_TYPE_QUESTION', identifier: cle + '_id',
    decoration: { label, visual_representation: 'DECORATION_VISUAL_REPRESENTATION_SINGLE_SELECT' },
    ...(obligatoire ? { static_rules: { mandatory: { error_message: 'Champ requis' } } } : {}),
    dynamic_rules: { conditional_existence: [] },
    answer_modelization: { representation: { codec_type: 'CODEC_TYPE_ATTRIBUTES', associated_key: cle }, multiple_answers: { choices: choix.map(([identifier, l]) => ({ label: l, identifier })) } },
  };
}
function configGrille(questions) {
  const bruit = [
    { type: 'ITEM_TYPE_QUESTION', identifier: 'subject_id', decoration: { label: "Titre de l'annonce", visual_representation: 'DECORATION_VISUAL_REPRESENTATION_TEXTFIELD_TEXT' }, static_rules: { mandatory: { error_message: 'x' } }, answer_modelization: { representation: { codec_type: 'CODEC_TYPE_ROOT', associated_key: 'subject' }, single_answer: {} } },
    { type: 'ITEM_TYPE_QUESTION', identifier: 'price_reco_tracking_id', decoration: { visual_representation: 'DECORATION_VISUAL_REPRESENTATION_HIDDEN' }, answer_modelization: { representation: { codec_type: 'CODEC_TYPE_ATTRIBUTES', associated_key: 'price_reco' }, single_answer: {} } },
    { type: 'ITEM_TYPE_QUESTION', identifier: 'donation_id', decoration: { label: 'Je fais un don', visual_representation: 'DECORATION_VISUAL_REPRESENTATION_TOGGLE' }, answer_modelization: { representation: { codec_type: 'CODEC_TYPE_ATTRIBUTES', associated_key: 'donation' }, multiple_answers: { choices: [{ label: 'Oui', identifier: '1' }] } } },
    { type: 'ITEM_TYPE_SECTION_TITLE', identifier: 'separator_section_1_id' },
  ];
  return { navigation: { ordered_steps: [] }, definitions: { items: [bruit[0], ...questions.map(question), bruit[1], bruit[2], bruit[3]] } };
}
module.exports = { configGrille, question };
