// Les MOTS que les réponses rapides RECONNAISSENT dans un message d'acheteur (src/reponsesRapides.js) — des données de langue,
// jamais affichées : un remerciement sans question, un message hostile, une question de coupe (23 déc., Julien : « les
// suggestions sont pas ouf »). Normalisés comme `rrNormaliser` (minuscules, sans accent, ponctuation = espace) ; « * » = préfixe.
// Le bloc <reponses-rapides-mots> est recopié TEL QUEL dans vinted-sync-extension/background.js, juste avant
// <reponses-rapides-regle> (node scripts/audit-reponses-rapides.cjs --recopie).
// <reponses-rapides-mots>
const RR_MERCI = ['merci', 'bien recu*', 'recu merci', 'super merci', 'top merci', 'parfait merci', 'thanks', 'thank you', 'received', 'gracias', 'recibid*', 'grazie', 'ricevut*', 'danke', 'erhalten'];
const RR_HOSTILE = ['arnaque*', 'escroc*', 'voleur', 'voleuse', 'c est du vol', 'du vol', 'honteux', 'honte', 'connard', 'connasse', 'abruti', 'debile', 'scam*', 'rip off', 'estafa*', 'truffa*', 'betrug*', 'abzocke'];
const RR_COUPE = ['taille grand', 'taille petit', 'taillent grand', 'taillent petit', 'taille t elle', 'taillent elles', 'tailler grand', 'tailler petit', 'taille normalement', 'taillent normalement', 'true to size', 'run small', 'run big', 'runs small', 'runs big', 'tts', 'horma pequena', 'horma grande', 'calza piccol*', 'calza grand*', 'fallt klein', 'fallt gross', 'fallen klein', 'fallen gross'];
// </reponses-rapides-mots>
export { RR_MERCI, RR_HOSTILE, RR_COUPE };
