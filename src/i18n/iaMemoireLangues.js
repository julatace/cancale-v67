// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LA MÉMOIRE DE L'IA — LES DONNÉES DE LANGUE (22 déc., train ext 14 ; la règle : src/iaMemoire.js)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════
// Les formules de FIN que le vendeur écrit, cherchées dans SES messages pour apprendre son ton (jamais un texte de
// l'interface). Ce bloc est recopié TEL QUEL dans vinted-sync-extension/background.js, juste avant <ia-memoire-regle>
// (node scripts/audit-ia-memoire.cjs --recopie).
// <ia-memoire-langues>
const IAM_FERMETURES_L = {
  fr: ['merci', 'bonne journée', 'bonne soirée', 'à bientôt', 'a bientot', 'cordialement', 'bisous', 'belle journée'],
  en: ['thanks', 'thank you'],
  es: ['gracias'],
  it: ['grazie'],
  de: ['danke'],
};
// </ia-memoire-langues>
export { IAM_FERMETURES_L };
