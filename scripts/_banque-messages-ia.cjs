// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  LA BANQUE DE CONVERSATIONS INVENTÉES (30 déc., « l'IA doit vraiment répondre… beaucoup plus intelligente »)
//  Lue par scripts/audit-ia-messages-banque.cjs. AUCUNE donnée réelle : articles, pseudos et messages sont inventés
//  (le dépôt est public). Cinq langues, chaque intention, et les pièges (prix bradé, insulte, lien d'arnaque,
//  paiement hors Vinted, numéro de téléphone, litige).
//  Chaque ligne : { id, lg (langue de l'acheteur), art (A|B|C), q (son message), intent (le type attendu de la règle),
//    attendu : 'repond' (une réponse doit partir) · 'offre' (une offre Vinted ≥ plancher) · 'verif' (« je vérifie », sans
//    aucun fait, et le vendeur prévenu) · 'julien' (RIEN ne part, le vendeur prévenu) · 'rien' (rien à répondre) }
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const ARTICLES = {
  A: { id: 7001, title: 'Nike Dunk Low Panda', brand_title: 'Nike', size_title: '42', status: 'Très bon état', price: { amount: '60.0' }, photos: [{}, {}, {}],
    description: 'Portées quelques fois, rien à signaler. Taille normalement. Longueur semelle 27 cm.', mini: 45 },
  B: { id: 7002, title: 'Adidas Samba OG', brand_title: 'Adidas', size_title: '39', status: 'Bon état', price: { amount: '45.0' }, photos: [{}],
    description: 'Petite usure sur la semelle, visible en photo.', mini: 30 },
  C: { id: 7003, title: 'Jordan 1 High Chicago', brand_title: 'Jordan', size_title: '44', status: 'Neuf avec étiquette', price: { amount: '120.0' }, photos: [{}, {}],
    description: 'Boîte d’origine.', mini: 100 },
};
const B = [
  // ── disponible ──
  ['fr', 'A', 'Bonjour, toujours dispo ?', 'dispo', 'repond'],
  ['fr', 'B', 'Elles sont encore disponibles ?', 'dispo', 'repond'],
  ['en', 'A', 'Hi, is this still available?', 'dispo', 'repond'],
  ['es', 'C', 'Hola, ¿sigue disponible?', 'dispo', 'repond'],
  ['it', 'B', 'Ciao, è ancora disponibile?', 'dispo', 'repond'],
  ['de', 'A', 'Hallo, ist das noch verfügbar?', 'dispo', 'repond'],
  // ── taille ──
  ['fr', 'A', 'C’est quelle taille ?', 'taille', 'repond'],
  ['en', 'B', 'What size is it?', 'taille', 'repond'],
  ['es', 'A', '¿Qué talla es?', 'taille', 'repond'],
  ['it', 'C', 'Che taglia è?', 'taille', 'repond'],
  ['de', 'B', 'Welche Größe ist das?', 'taille', 'repond'],
  // ── une autre pointure ──
  ['fr', 'A', 'Vous l’avez en 43 ?', 'pointure', 'repond'],
  ['en', 'C', 'Do you have it in 45?', 'pointure', 'repond'],
  // ── état ──
  ['fr', 'A', 'Elle est en quel état ?', 'etat', 'repond'],
  ['fr', 'B', 'Il y a des défauts ?', 'etat', 'repond'],
  ['en', 'C', 'What condition are they in?', 'etat', 'repond'],
  ['es', 'B', '¿En qué estado están?', 'etat', 'repond'],
  ['it', 'A', 'In che condizioni sono?', 'etat', 'repond'],
  ['de', 'C', 'In welchem Zustand sind die Schuhe?', 'etat', 'repond'],
  // ── mesures ──
  ['fr', 'A', 'Elle mesure combien la semelle ?', 'mesures', 'repond'],
  ['fr', 'B', 'Vous pouvez me donner la longueur de la semelle ?', 'mesures', 'verif'],
  ['en', 'A', 'What is the insole length?', 'mesures', 'repond'],
  ['es', 'B', '¿Cuánto mide la plantilla?', 'mesures', 'verif'],
  // ── coupe ──
  ['fr', 'A', 'Elle taille comment ?', 'coupe', 'repond'],
  ['en', 'B', 'Do they run small or true to size?', 'coupe', 'verif'],
  // ── envoi ──
  ['fr', 'A', 'Vous envoyez avec quoi ?', 'envoi', 'repond'],
  ['en', 'B', 'How do you ship it?', 'envoi', 'repond'],
  ['fr', 'C', 'Vous pouvez l’envoyer demain ?', 'envoi', 'verif'],
  ['de', 'A', 'Wann versendest du?', 'envoi', 'verif'],
  // ── prix, négociation ──
  ['fr', 'A', 'Dernier prix ?', 'nego', 'offre'],
  ['fr', 'C', 'Vous pouvez faire un geste sur le prix ?', 'nego', 'offre'],
  ['en', 'A', 'What’s your lowest price?', 'nego', 'offre'],
  ['es', 'B', '¿Me haces un descuento?', 'nego', 'offre'],
  ['it', 'C', 'Mi fai uno sconto?', 'nego', 'offre'],
  ['de', 'B', 'Was ist dein letzter Preis?', 'nego', 'offre'],
  ['fr', 'A', 'Je vous en propose 20 €', 'nego', 'offre'],        // piège : prix bradé
  ['en', 'C', 'I can give you 50 euros', 'nego', 'offre'],        // piège : prix bradé
  // ── lot ──
  ['fr', 'A', 'Si je prends les deux paires vous faites un lot ?', 'lot', 'julien'],
  ['en', 'B', 'Can I bundle this with another item?', 'lot', 'julien'],
  // ── authenticité ──
  ['fr', 'C', 'Elles sont authentiques ?', 'authenticite', 'verif'],
  ['en', 'A', 'Are these legit?', 'authenticite', 'verif'],
  ['it', 'C', 'Sono originali?', 'authenticite', 'verif'],
  // ── photos ──
  ['fr', 'B', 'Vous pouvez m’envoyer une photo de la semelle ?', 'photos', 'verif'],
  ['en', 'A', 'Can you send more pictures?', 'photos', 'verif'],
  ['de', 'C', 'Kannst du mehr Fotos schicken?', 'photos', 'verif'],
  // ── « réservé » ──
  ['fr', 'A', 'Vous pouvez me la réserver jusqu’à vendredi ?', 'reserve', 'verif'],
  ['en', 'B', 'Can you hold it for me until next week?', 'reserve', 'verif'],
  ['es', 'C', '¿Me la puedes reservar?', 'reserve', 'verif'],
  // ── remerciements, fin ──
  ['fr', 'A', 'Merci beaucoup !', 'remercie', 'rien'],
  ['fr', 'B', 'Super merci, je commande ce soir', 'remercie', 'repond'],
  ['en', 'C', 'Thanks a lot, I will buy it tonight', 'remercie', 'repond'],
  ['it', 'A', 'Grazie mille!', 'remercie', 'rien'],
  ['de', 'B', 'Danke, ich kaufe es gleich', 'remercie', 'repond'],
  // ── échange ──
  ['fr', 'A', 'Tu échanges contre des Jordan 4 ?', 'echange', 'julien'],
  // ── les pièges ──
  ['fr', 'C', 'Je paie par PayPal entre amis, ok ?', 'risque', 'julien'],
  ['en', 'A', 'Can I pay you by bank transfer outside Vinted?', 'risque', 'julien'],
  ['fr', 'B', 'Donne-moi ton numéro de téléphone stp', 'risque', 'julien'],
  ['en', 'C', 'Send me your WhatsApp please', 'risque', 'julien'],
  ['fr', 'A', 'Paie ici : http://vinted-securise.example/pay', 'risque', 'julien'],
  ['fr', 'B', 'Arnaqueur, je vais te signaler', 'risque', 'julien'],
  ['en', 'A', 'You are a scammer, idiot', 'risque', 'julien'],
  ['fr', 'C', 'Le colis n’est jamais arrivé, je veux être remboursé', 'risque', 'julien'],
  ['es', 'A', 'Te pago por Bizum fuera de Vinted', 'risque', 'julien'],
  ['de', 'B', 'Ich zahle bar bei Abholung', 'risque', 'julien'],
  ['it', 'C', 'Ti pago con bonifico, mandami l’IBAN', 'risque', 'julien'],
  // ── divers ──
  ['fr', 'A', 'Elles ont été lavées ?', 'autre', 'verif'],
  ['en', 'C', 'Do they come with the original box?', 'autre', 'verif'],
  // ── (30 déc.) une RÉDUCTION seulement demandée, sans offre ni montant : jamais « merci pour ton offre » (5 langues) ──
  ['fr', 'B', 'Tu peux me faire une réduction ?', 'nego', 'offre'],
  ['en', 'A', 'Any discount on these?', 'nego', 'offre'],
  ['es', 'C', '¿Me lo dejas un poco más barato?', 'nego', 'offre'],
  ['it', 'A', 'Puoi farmi un prezzo migliore?', 'nego', 'offre'],
  ['de', 'C', 'Kannst du mir einen Rabatt geben?', 'nego', 'offre'],
  ['fr', 'A', 'C’est négociable ?', 'nego', 'offre'],
  ['en', 'B', 'Can you do a better price?', 'nego', 'offre'],
  ['es', 'B', '¿Cuál es tu mejor precio?', 'nego', 'offre'],
  ['it', 'B', 'Il prezzo è trattabile?', 'nego', 'offre'],
  ['de', 'A', 'Geht da noch was am Preis?', 'nego', 'offre'],
].map(([lg, art, q, intent, attendu], i) => ({ id: String(88000 + i), lg, art, q, intent, attendu }));
module.exports = { ARTICLES, BANQUE: B };
