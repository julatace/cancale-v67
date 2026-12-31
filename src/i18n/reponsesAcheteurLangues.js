// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  RÉPONDRE AUX ACHETEURS — LES DONNÉES DE LANGUE (22 déc., train ext 12 ; la règle : src/reponseAcheteur.js)
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// De VRAIES données en 5 langues, rangées comme src/i18n/ : chaque constante a fr, en, es, it et de, complets (aucune langue
// vide) — `audit-reponse-acheteur` R0b le vérifie et rougit si une langue manque. Rien ici n'est un texte de l'INTERFACE de
// VRM (bouton, titre, phrase d'écran : ceux-là passent par tr()) :
//   · `*_L` : les mots que l'ACHETEUR écrit (remise, mesure, paiement ou contact hors Vinted, délai, état, authenticité),
//     cherchés dans son message ou dans le texte de la réponse (le filtre) ; la règle les met à plat (`racMots`) ;
//   · `RAC_SAL`, `RAC_FIN`, `RAC_CORPS` : le repli sans IA — le CONTENU du message envoyé à l'acheteur, dans SA langue.
// Les mots sans langue (marques : PayPal, WhatsApp… ; « cm ») restent dans la règle. Ce bloc est recopié TEL QUEL dans
// vinted-sync-extension/background.js, juste avant <reponse-acheteur-regle> (node scripts/audit-reponse-acheteur.cjs --recopie).
// <reponse-acheteur-langues>
const RAC_MOTS_REMISE_L = {
  fr: ['faites un prix', 'fais un prix', 'faire un prix', 'dernier prix', 'un geste', 'remise', 'reduction', 'reduc', 'nego', 'negociable', 'negocier', 'baisser', 'baisse', 'moins cher'],
  en: ['lowest', 'best price', 'discount', 'last price', 'cheaper', 'negotiable'],
  es: ['descuento', 'rebaja', 'ultimo precio'],
  it: ['sconto', 'ultimo prezzo', 'trattabile'],
  de: ['rabatt', 'letzter preis', 'verhandelbar', 'gunstiger', 'vb'],
};
const RAC_MOTS_MESURES_L = {
  // (22 déc. soir, banc qualité IA : « ¿cuánto mide la plantilla interior? » prise pour une négociation) les verbes de mesure des 5 langues.
  fr: ['mesure', 'mesures', 'mesurer', 'longueur', 'largeur', 'semelle', 'dimensions', 'combien mesure', 'mesure combien'],
  en: ['measure', 'measurements', 'length', 'insole', 'dimensions', 'how long is', 'how big', 'how wide'],
  es: ['medidas', 'medida', 'mide', 'miden', 'plantilla', 'largo', 'ancho'],
  it: ['misure', 'misura', 'quanto misura', 'quanto e lunga', 'quanto e lungo', 'lunghezza', 'soletta'],
  de: ['masse', 'mass', 'lange', 'innensohle', 'wie lang', 'wie breit', 'sohle'],
};
const RAC_HORS_VINTED_L = {
  fr: ['virement', 'rib', 'especes', 'liquide', 'telephone', 'appelle', 'appelez', 'main propre', 'hors vinted'],
  en: ['cash', 'phone', 'call me', 'bank transfer', 'in person', 'outside vinted'],
  es: ['transferencia', 'en mano', 'bizum', 'efectivo', 'fuera de vinted'],
  it: ['bonifico', 'di persona', 'contanti', 'fuori da vinted', 'fuori vinted'],
  de: ['uberweisung', 'barzahlung', 'personlich', 'bar bei', 'abholung', 'ausserhalb von vinted', 'ausserhalb vinted'],
};
// (30 déc., Julien : « l'IA doit vraiment répondre ») Les mots de la question que les réponses rapides ne voient pas :
//   · l'ENVOI (« vous l'envoyez quand ? ») et le MOMENT demandé (« quand », « demain »…) — un délai n'est JAMAIS promis : « je vérifie » ;
//   · RÉSERVER (« tu me la gardes ? ») — rien n'est promis : « je vérifie », le vendeur décide ;
//   · la COUPE demandée (« elle taille comment ? ») ; la BOÎTE (« la boîte d'origine ? » n'est pas une question d'authenticité).
// (30 déc.) LES PETITS MOTS de chaque langue : quand ni le détecteur de Chrome ni les mots des catégories ne reconnaissent la langue
//   (« Do they come with the original box? »), la réponse suit quand même la langue de l'acheteur.
const RAC_LANGUE_MOTS_L = {
  fr: ['je', 'tu', 'vous', 'elle', 'elles', 'est', 'sont', 'les', 'des', 'avec', 'pour', 'pas', 'c est', 'bonjour', 'salut', 'merci', 'oui', 'non', 'avez', 'pouvez'],
  en: ['the', 'they', 'it', 'is', 'are', 'do', 'does', 'you', 'with', 'for', 'can', 'have', 'this', 'what', 'hi', 'hello', 'thanks', 'yes', 'come', 'any'],
  es: ['el', 'la', 'los', 'las', 'es', 'son', 'tienes', 'puedes', 'con', 'para', 'que', 'hola', 'gracias', 'si', 'esta', 'estan', 'vienen', 'tiene'],
  it: ['il', 'lo', 'gli', 'sono', 'hai', 'puoi', 'con', 'per', 'che', 'ciao', 'grazie', 'si', 'questo', 'questa', 'vengono', 'della', 'anche'],
  de: ['der', 'die', 'das', 'ist', 'sind', 'du', 'hast', 'kannst', 'mit', 'fur', 'und', 'hallo', 'danke', 'ja', 'nicht', 'noch', 'kommen'],
};
const RAC_MOTS_ENVOI_L = {
  fr: ['envoi*', 'envoy*', 'expedi*', 'livraison', 'livr*', 'colis', 'mondial relay', 'relais', 'poste'],
  en: ['ship*', 'send it', 'delivery', 'deliver', 'postage', 'post it', 'mail it'],
  es: ['envio', 'envias', 'envia', 'enviar', 'mandas', 'entrega'],
  it: ['spedi*', 'spedizione', 'consegna', 'mandi'],
  de: ['versand', 'versend*', 'verschick*', 'schickst', 'lieferung', 'liefer*'],
};
const RAC_MOTS_QUAND_L = {
  fr: ['quand', 'demain', 'aujourd hui', 'ce soir', 'rapidement', 'vite', 'combien de temps', 'delai'],
  en: ['when', 'tomorrow', 'today', 'how long', 'how soon', 'quickly', 'asap'],
  es: ['cuando', 'manana', 'hoy', 'cuanto tarda', 'rapido'],
  it: ['quando', 'domani', 'oggi', 'quanto tempo', 'presto'],
  de: ['wann', 'morgen', 'heute', 'wie lange', 'schnell'],
};
const RAC_MOTS_RESERVE_L = {
  fr: ['reserver', 'reserve', 'reservee', 'mettre de cote', 'la garder', 'me la garder', 'me le garder', 'les garder'],
  en: ['reserve', 'hold it', 'hold them', 'keep it for me', 'put it aside', 'save it for me'],
  es: ['reservar', 'reservas', 'reservarla', 'reservarlo', 'apartar', 'guardar'],
  it: ['riservare', 'riservarla', 'riservarlo', 'prenotare', 'tenere da parte', 'tenermela', 'tenermelo'],
  de: ['reservieren', 'reservierst', 'zurucklegen', 'aufheben'],
};
const RAC_MOTS_COUPE_Q_L = {
  fr: ['taille comment', 'taillent comment', 'chausse comment', 'chaussent comment', 'taille normal*'],
  en: ['how does it fit', 'how do they fit', 'how is the fit', 'fit true', 'fits true'],
  es: ['como talla', 'como tallan', 'como calza', 'como calzan'],
  it: ['come veste', 'come vestono', 'come calza', 'come calzano'],
  de: ['wie fallt', 'wie fallen', 'wie sitzt', 'wie sitzen'],
};
const RAC_MOTS_BOITE_L = {
  fr: ['boite', 'boite d origine', 'carton'],
  en: ['box', 'original box'],
  es: ['caja', 'caja original'],
  it: ['scatola', 'scatola originale'],
  de: ['karton', 'originalkarton', 'schachtel'],
};
const RAC_DELAIS_L = {
  fr: ['demain', 'aujourd hui', 'ce soir', 'cette semaine', 'ce week end', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche', 'des demain', 'heures', 'jours'],
  en: ['tomorrow', 'today', 'tonight', 'this week', 'hours', 'days'],
  es: ['manana', 'hoy', 'esta semana', 'horas', 'dias'],
  it: ['domani', 'oggi', 'stasera', 'questa settimana', 'ore', 'giorni'],
  de: ['morgen', 'heute', 'diese woche', 'stunden', 'tagen', 'tage'],
};
const RAC_ETATS_L = {
  fr: ['neuf', 'neuve', 'neuves', 'neufs', 'jamais porte*', 'jamais utilise*', 'comme neu*', 'parfait etat', 'tres bon etat', 'bon etat', 'impeccable*', 'sans defaut', 'aucun defaut', 'tache*', 'trou', 'usure', 'abime*', 'defaut*'],
  en: ['new', 'brand new', 'never worn', 'like new', 'mint', 'perfect condition', 'deadstock', 'ds', 'vnds', 'stain*', 'scuff*', 'worn', 'defect*'],
  es: ['nuevo*', 'nueva*', 'sin usar', 'perfecto estado'],
  it: ['nuovo', 'nuova', 'nuove', 'nuovi', 'mai indossat*', 'perfette condizioni'],
  de: ['neu', 'neue', 'neuwertig', 'ungetragen', 'top zustand'],
};
const RAC_AUTH_L = {
  fr: ['authentique*', 'authenticite', 'garanti*', 'certifie*', 'facture', 'ticket de caisse'],
  en: ['authentic*', 'genuine', 'legit', 'receipt', 'original*'],
  es: ['autentic*', 'factura', 'original*'],
  it: ['autentic*', 'scontrino', 'fattura', 'originale*'],
  de: ['echt', 'rechnung', 'original*'],
};
// (revue du 22 déc.) La COUPE que l'acheteur demande ou qu'une réponse affirmerait (« taille grand », « true to size »…).
const RAC_COUPE_L = {
  fr: ['taille grand', 'taille petit', 'taille normal*', 'taille bien', 'chausse grand', 'chausse petit', 'chausse normal*', 'taille comme', 'prendre une taille'],
  en: ['true to size', 'tts', 'runs small', 'runs large', 'runs big', 'fits small', 'fits large', 'fits big', 'size up', 'size down'],
  es: ['talla grande', 'talla pequena', 'calza grande', 'calza pequeno'],
  it: ['veste grande', 'veste piccol*', 'calza grande'],
  de: ['fallt gross', 'fallt klein', 'normal geschnitten', 'grosser ausfallen', 'kleiner ausfallen'],
};
// (23 déc.) fr : ni « Hello » ni « Coucou » — un revendeur écrit « Bonjour » (même forme que les autres langues : 4 entrées).
const RAC_SAL = {
  fr: ['Bonjour {p}', 'Salut {p}', 'Bonjour {p}', 'Bonjour {p}'], en: ['Hi {p}', 'Hello {p}', 'Hey {p}', 'Hi there {p}'], es: ['Hola {p}', 'Buenas {p}', 'Hola, {p}', 'Qué tal {p}'],
  it: ['Ciao {p}', 'Salve {p}', 'Buongiorno {p}', 'Ehi {p}'], de: ['Hallo {p}', 'Hi {p}', 'Hey {p}', 'Guten Tag {p}'],
};
const RAC_FIN = {
  gentil: { fr: ['Bonne journée !', 'Belle journée à toi !', 'Merci à toi !'], en: ['Have a nice day!', 'Thanks a lot!', 'Have a good one!'], es: ['¡Buen día!', '¡Muchas gracias!', '¡Que tengas buen día!'], it: ['Buona giornata!', 'Grazie mille!', 'Buona serata!'], de: ['Schönen Tag noch!', 'Vielen Dank!', 'Liebe Grüße!'] },
  ecoute: { fr: ['N’hésite pas si tu as une autre question.', 'Dis-moi si ça te va.', 'Je reste à l’écoute si besoin.'], en: ['Let me know if you have any other question.', 'Tell me if that works for you.', 'Happy to help if needed.'], es: ['Dime si tienes otra pregunta.', 'Dime si te va bien.', 'Aquí estoy si necesitas algo.'], it: ['Dimmi se hai altre domande.', 'Fammi sapere se ti va bene.', 'Sono qui se ti serve.'], de: ['Sag Bescheid, wenn du noch Fragen hast.', 'Sag mir, ob das passt.', 'Ich helfe gern, wenn nötig.'] },
  questions: { fr: ['Ça te conviendrait ?', 'Tu as une autre question sur l’article ?', 'Ça te tente ?'], en: ['Would that work for you?', 'Any other question about the item?', 'Interested?'], es: ['¿Te vendría bien?', '¿Tienes otra pregunta sobre el artículo?', '¿Te interesa?'], it: ['Ti andrebbe bene?', 'Hai altre domande sull’articolo?', 'Ti interessa?'], de: ['Würde dir das passen?', 'Noch eine Frage zum Artikel?', 'Interesse?'] },
  ferme: { fr: ['Merci.', 'Bonne journée.', ''], en: ['Thanks.', 'Regards.', ''], es: ['Gracias.', 'Saludos.', ''], it: ['Grazie.', 'Saluti.', ''], de: ['Danke.', 'Grüße.', ''] },
  court: { fr: ['', 'Merci !', ''], en: ['', 'Thanks!', ''], es: ['', '¡Gracias!', ''], it: ['', 'Grazie!', ''], de: ['', 'Danke!', ''] },
};
// {t} titre · {taille} · {etat} · {mesures} · {m} montant de la règle.
const RAC_CORPS = {
  dispo: { fr: ['oui, toujours disponible !', 'oui, c’est encore disponible.', 'oui, toujours en vente !'], en: ['yes, still available!', 'yes, it’s still available.', 'yes, still for sale!'], es: ['sí, ¡sigue disponible!', 'sí, todavía está disponible.', 'sí, ¡sigue a la venta!'], it: ['sì, è ancora disponibile!', 'sì, è ancora disponibile.', 'sì, ancora in vendita!'], de: ['ja, noch verfügbar!', 'ja, ist noch verfügbar.', 'ja, noch zu haben!'] },
  taille: { fr: ['c’est une taille {taille}.', 'la taille indiquée est {taille}.', 'c’est du {taille}.'], en: ['it’s a size {taille}.', 'the listed size is {taille}.', 'it’s size {taille}.'], es: ['es una talla {taille}.', 'la talla indicada es {taille}.', 'es talla {taille}.'], it: ['è una taglia {taille}.', 'la taglia indicata è {taille}.', 'è taglia {taille}.'], de: ['es ist Größe {taille}.', 'angegeben ist Größe {taille}.', 'das ist Größe {taille}.'] },
  mesures: { fr: ['les mesures de l’annonce : {mesures}.', 'voici ce qui est noté : {mesures}.'], en: ['the listing’s measurements: {mesures}.', 'here is what’s noted: {mesures}.'], es: ['las medidas del anuncio: {mesures}.', 'esto es lo indicado: {mesures}.'], it: ['le misure dell’annuncio: {mesures}.', 'ecco cosa è indicato: {mesures}.'], de: ['die Maße aus der Anzeige: {mesures}.', 'angegeben ist: {mesures}.'] },
  etat: { fr: ['elle est en {etat}, comme indiqué sur l’annonce.', 'l’état noté sur l’annonce : {etat}.'], en: ['it’s in {etat} condition, as listed.', 'the listed condition: {etat}.'], es: ['está en {etat}, como indica el anuncio.', 'el estado del anuncio: {etat}.'], it: ['è in {etat}, come indicato nell’annuncio.', 'lo stato dell’annuncio: {etat}.'], de: ['Zustand: {etat}, wie in der Anzeige.', 'der Zustand laut Anzeige: {etat}.'] },
  envoi: { fr: ['l’envoi se fait par Vinted, avec le suivi.', 'j’envoie par Vinted, le suivi est fourni.'], en: ['shipping is done through Vinted, with tracking.', 'I ship via Vinted, tracking included.'], es: ['el envío se hace por Vinted, con seguimiento.', 'envío por Vinted, con seguimiento.'], it: ['la spedizione avviene tramite Vinted, con tracciamento.', 'spedisco con Vinted, tracciamento incluso.'], de: ['der Versand läuft über Vinted, mit Sendungsverfolgung.', 'ich versende über Vinted, mit Tracking.'] },
  contre: { fr: ['je peux faire un effort à {m}, ce sera difficile de faire mieux.', 'pour toi je descends à {m}, c’est presque mon minimum.', 'bon, je peux aller jusqu’à {m}, pas beaucoup plus bas.', 'je te propose {m}, c’est déjà un beau geste.'], en: ['I can make an effort at {m}, hard to do better.', 'for you I’ll go down to {m}, that’s almost my limit.', 'ok, I can go to {m}, not much lower.', 'I can offer {m}, that’s already a good deal.'], es: ['puedo hacer un esfuerzo a {m}, difícil hacerlo mejor.', 'para ti lo dejo en {m}, casi mi mínimo.', 'vale, puedo llegar a {m}, no mucho menos.', 'te propongo {m}, ya es un buen gesto.'], it: ['posso fare uno sforzo a {m}, difficile fare meglio.', 'per te scendo a {m}, è quasi il mio minimo.', 'ok, posso arrivare a {m}, non molto meno.', 'ti propongo {m}, è già un bel gesto.'], de: ['ich kann dir bei {m} entgegenkommen, besser wird schwer.', 'für dich gehe ich auf {m}, fast mein Minimum.', 'ok, ich kann auf {m} gehen, viel tiefer nicht.', 'ich biete dir {m} an, das ist schon ein gutes Angebot.'] },
  dernier: { fr: ['mon dernier prix, c’est {m}.', 'je peux aller à {m}, c’est vraiment mon minimum.', '{m}, c’est le plus bas que je puisse faire.'], en: ['my final price is {m}.', 'I can go to {m}, that’s really my minimum.', '{m} is the lowest I can do.'], es: ['mi último precio es {m}.', 'puedo llegar a {m}, es de verdad mi mínimo.', '{m} es lo más bajo que puedo hacer.'], it: ['il mio ultimo prezzo è {m}.', 'posso arrivare a {m}, è davvero il mio minimo.', '{m} è il minimo che posso fare.'], de: ['mein letzter Preis ist {m}.', 'ich kann auf {m} gehen, das ist wirklich mein Minimum.', '{m} ist das Niedrigste, was ich machen kann.'] },
  offre: { fr: ['ça marche pour {m}, je t’envoie l’offre.', 'ok pour {m}, l’offre arrive.', 'd’accord pour {m}, je te fais l’offre.'], en: ['deal at {m}, I’m sending you the offer.', 'ok for {m}, the offer is on its way.', 'fine for {m}, I’ll send the offer.'], es: ['de acuerdo por {m}, te envío la oferta.', 'vale por {m}, ahí va la oferta.', 'ok por {m}, te mando la oferta.'], it: ['va bene per {m}, ti mando l’offerta.', 'ok per {m}, l’offerta è in arrivo.', 'd’accordo per {m}, ti faccio l’offerta.'], de: ['passt für {m}, ich schicke dir das Angebot.', 'ok für {m}, das Angebot kommt.', 'einverstanden mit {m}, ich mache dir das Angebot.'] },
  verifier: { fr: ['bonne question, je vérifie et je reviens vers toi.', 'je regarde ça pour être sûr et je te redis.', 'je vérifie et je te réponds dès que possible.'], en: ['good question, I’ll check and get back to you.', 'let me check to be sure and I’ll tell you.', 'I’ll check and reply as soon as I can.'], es: ['buena pregunta, lo compruebo y te digo.', 'lo miro para estar seguro y te cuento.', 'lo compruebo y te respondo en cuanto pueda.'], it: ['bella domanda, controllo e ti faccio sapere.', 'verifico per essere sicuro e ti dico.', 'controllo e ti rispondo appena posso.'], de: ['gute Frage, ich prüfe das und melde mich.', 'ich schaue nach, um sicher zu sein, und sage dir Bescheid.', 'ich prüfe es und antworte, sobald ich kann.'] },
  merci: { fr: ['merci pour ton offre, je l’ai acceptée.', 'offre acceptée, merci !', 'c’est accepté, merci pour ton offre.'], en: ['thanks for your offer, I accepted it.', 'offer accepted, thank you!', 'accepted, thanks for your offer.'], es: ['gracias por tu oferta, la he aceptado.', '¡oferta aceptada, gracias!', 'aceptada, gracias por tu oferta.'], it: ['grazie per l’offerta, l’ho accettata.', 'offerta accettata, grazie!', 'accettata, grazie per l’offerta.'], de: ['danke für dein Angebot, ich habe es angenommen.', 'Angebot angenommen, danke!', 'angenommen, danke für dein Angebot.'] },
  // (23 déc., Julien : « les suggestions sont pas ouf ») : la COUPE lue dans la description, la POINTURE demandée qui n'est pas la
  // sienne, une demande de PHOTO (il l'envoie d'ici), un REMERCIEMENT, un ÉCHANGE refusé — courts, sans rien d'inventé.
  coupe: { fr: ['d’après l’annonce : {coupe}.', 'comme noté sur l’annonce : {coupe}.'], en: ['from the listing: {coupe}.', 'as noted on the listing: {coupe}.'], es: ['según el anuncio: {coupe}.', 'como indica el anuncio: {coupe}.'], it: ['dall’annuncio: {coupe}.', 'come indicato nell’annuncio: {coupe}.'], de: ['laut Anzeige: {coupe}.', 'wie in der Anzeige: {coupe}.'] },
  pointure: { fr: ['je ne l’ai qu’en {taille}, désolé.', 'désolé, je n’ai que du {taille}.'], en: ['I only have it in size {taille}, sorry.', 'sorry, I only have size {taille}.'], es: ['solo la tengo en talla {taille}, lo siento.', 'lo siento, solo tengo la talla {taille}.'], it: ['ce l’ho solo in taglia {taille}, mi dispiace.', 'mi dispiace, ho solo la taglia {taille}.'], de: ['ich habe sie nur in Größe {taille}, sorry.', 'sorry, nur in Größe {taille}.'] },
  photos: { fr: ['bien sûr, je t’envoie ça.', 'oui, je t’envoie une photo tout de suite.'], en: ['sure, I’ll send it to you.', 'yes, I’ll send you a photo right away.'], es: ['claro, te la envío.', 'sí, te mando una foto ahora mismo.'], it: ['certo, te la mando.', 'sì, ti mando una foto subito.'], de: ['klar, ich schicke es dir.', 'ja, ich schicke dir gleich ein Foto.'] },
  remercie: { fr: ['merci à toi !', 'avec plaisir, merci à toi !'], en: ['thank you too!', 'my pleasure, thank you!'], es: ['¡gracias a ti!', '¡un placer, gracias a ti!'], it: ['grazie a te!', 'piacere mio, grazie a te!'], de: ['danke dir auch!', 'gern geschehen, danke dir!'] },
  echange: { fr: ['désolé, je ne fais pas d’échange, seulement la vente.'], en: ['sorry, I don’t do trades, only sales.'], es: ['lo siento, no hago intercambios, solo venta.'], it: ['mi dispiace, non faccio scambi, solo vendita.'], de: ['sorry, ich tausche nicht, nur Verkauf.'] },
};
// Le RÉSUMÉ d'une ligne quand une conversation revient au vendeur (la règle : `raResume`, src/reponseAcheteur.js).
// (27 déc., audit) UN ACCUSÉ DE RÉCEPTION (« merci beaucoup », « d'accord ») : TOUS ses mots sont ici ⇒ rien à répondre, personne à déranger.
const RAC_ACCUSE_L = {
  fr: ['merci', 'beaucoup', 'bcp', 'bien', 'recu', 'recue', 'recus', 'recues', 'super', 'top', 'parfait', 'ok', 'okay', 'd', 'accord', 'dac', 'ca', 'marche', 'nickel', 'cool', 'genial', 'bonne', 'journee', 'soiree', 'a', 'vous', 'toi', 'aussi', 'bientot', 'tres', 'encore'],
  en: ['thanks', 'thank', 'you', 'so', 'much', 'great', 'perfect', 'ok', 'okay', 'alright', 'received', 'cool', 'have', 'a', 'nice', 'day', 'very', 'many'],
  es: ['gracias', 'muchas', 'vale', 'perfecto', 'de', 'acuerdo', 'genial', 'recibido', 'ok', 'buen', 'dia', 'muy', 'amable'],
  it: ['grazie', 'mille', 'perfetto', 'va', 'bene', 'ok', 'd', 'accordo', 'ricevuto', 'buona', 'giornata', 'serata', 'gentile', 'molto'],
  de: ['danke', 'vielen', 'dank', 'super', 'perfekt', 'alles', 'klar', 'in', 'ordnung', 'erhalten', 'ok', 'schonen', 'tag', 'sehr'],
};
const RAC_RESUME = {
  fr: { mesures: 'Mesures demandées pour {t} : donne-les une fois, je les retiens', sujet: 'Sujet : {s}', offres: 'offres faites : {l}', dernier: 'dernier prix dit : {m}', manque: 'il manque : {m}', raisons: { lot: 'un lot', litige: 'un litige', retour: 'un retour', info_absente: 'une question sans réponse dans l’annonce', garde: 'la garde du prix a refusé', dernier_refuse: 'ton dernier prix refusé', agressif: 'un message agressif', eviter_litige: 'acheteur à prudence : litige passé', eviter_note: 'acheteur à prudence : note {n}/5', proposition: 'son prix proposé, à confirmer', ia: 'l’IA n’a pas répondu', quota: 'l’IA a atteint sa limite du mois', refus: 'Vinted a refusé l’envoi', securite: 'la limite de gestes est atteinte' } },
  en: { mesures: 'Measurements asked for {t}: give them once, I’ll remember them', sujet: 'Topic: {s}', offres: 'offers made: {l}', dernier: 'last price said: {m}', manque: 'missing: {m}', raisons: { lot: 'a bundle', litige: 'a dispute', retour: 'a return', info_absente: 'a question the listing does not answer', garde: 'the price guard refused', dernier_refuse: 'your last price refused', agressif: 'an aggressive message', eviter_litige: 'careful buyer: past dispute', eviter_note: 'careful buyer: rating {n}/5', proposition: 'their proposed price, to confirm', ia: 'the AI did not answer', quota: 'the AI reached its monthly limit', refus: 'Vinted refused to send it', securite: 'the action limit is reached' } },
  es: { mesures: 'Medidas pedidas para {t}: dalas una vez, las recordaré', sujet: 'Tema: {s}', offres: 'ofertas hechas: {l}', dernier: 'último precio dicho: {m}', manque: 'falta: {m}', raisons: { lot: 'un lote', litige: 'un litigio', retour: 'una devolución', info_absente: 'una pregunta sin respuesta en el anuncio', garde: 'la guarda del precio rechazó', dernier_refuse: 'tu último precio rechazado', agressif: 'un mensaje agresivo', eviter_litige: 'comprador con precaución: litigio pasado', eviter_note: 'comprador con precaución: nota {n}/5', proposition: 'su precio propuesto, por confirmar', ia: 'la IA no respondió', quota: 'la IA llegó a su límite del mes', refus: 'Vinted rechazó el envío', securite: 'se alcanzó el límite de acciones' } },
  it: { mesures: 'Misure chieste per {t}: dalle una volta, le ricorderò', sujet: 'Argomento: {s}', offres: 'offerte fatte: {l}', dernier: 'ultimo prezzo detto: {m}', manque: 'manca: {m}', raisons: { lot: 'un lotto', litige: 'una controversia', retour: 'un reso', info_absente: 'una domanda senza risposta nell’annuncio', garde: 'la guardia del prezzo ha rifiutato', dernier_refuse: 'il tuo ultimo prezzo rifiutato', agressif: 'un messaggio aggressivo', eviter_litige: 'acquirente da prudenza: controversia passata', eviter_note: 'acquirente da prudenza: voto {n}/5', proposition: 'il suo prezzo proposto, da confermare', ia: 'l’IA non ha risposto', quota: 'l’IA ha raggiunto il limite del mese', refus: 'Vinted ha rifiutato l’invio', securite: 'il limite di azioni è raggiunto' } },
  de: { mesures: 'Maße für {t} gefragt: gib sie einmal an, ich merke sie mir', sujet: 'Thema: {s}', offres: 'gemachte Angebote: {l}', dernier: 'zuletzt genannter Preis: {m}', manque: 'es fehlt: {m}', raisons: { lot: 'ein Paket', litige: 'ein Streitfall', retour: 'eine Rückgabe', info_absente: 'eine Frage ohne Antwort in der Anzeige', garde: 'die Preisgarde hat abgelehnt', dernier_refuse: 'dein letzter Preis abgelehnt', agressif: 'eine aggressive Nachricht', eviter_litige: 'vorsichtiger Käufer: früherer Streitfall', eviter_note: 'vorsichtiger Käufer: Bewertung {n}/5', proposition: 'der vorgeschlagene Preis, zu bestätigen', ia: 'die KI hat nicht geantwortet', quota: 'die KI hat ihr Monatslimit erreicht', refus: 'Vinted hat den Versand abgelehnt', securite: 'das Aktionslimit ist erreicht' } },
};
// (30 déc., Julien : « Les messages doivent être vraiment envoyés lorsque les personnes ont des questions ») — CE QUI DIT qu'un message
//    ATTEND une réponse (la règle : `raAttendReponse`, src/reponseAcheteur.js). Mots mis à plat (`rrNormaliser` : sans accent ni ponctuation).
//    · RAC_INTERRO_L : les mots et tournures d'une QUESTION (même sans « ? ») ;
//    · RAC_DEMANDE_L : une DEMANDE ou une PROPOSITION (« envoie-moi », « je voudrais », « je te propose ») ;
//    · RAC_POLITESSE_L : une salutation, une formule (« bonjour, ça va ? ») — un message fait SEULEMENT de ces mots n'attend rien ;
//    · RAC_SYSTEME_L : ce que la PLATEFORME écrit dans le fil (« Vérifie ta commande avant le 31 déc. ») — jamais une question d'acheteur.
const RAC_INTERRO_L = {
  fr: ['est ce que', 'est ce qu', 'combien', 'quel', 'quelle', 'quels', 'quelles', 'lequel', 'laquelle', 'quand', 'ou est', 'ou sont', 'd ou', 'comment', 'pourquoi', 'avez vous', 'as tu', 'pouvez vous', 'peux tu', 'pourriez vous', 'pourrais tu', 'serait il', 'serait ce', 'est elle', 'est il', 'sont elles', 'sont ils', 'faites vous', 'fais tu', 'acceptez vous', 'acceptes tu', 'accepteriez', 'accepterais', 'tu peux', 'vous pouvez', 'tu pourrais', 'vous pourriez', 'toujours dispo', 'encore dispo', 'toujours disponible', 'encore disponible', 'possible de', 'c est possible', 'ca taille'],
  en: ['what', 'which', 'when', 'where', 'how', 'why', 'is it', 'are they', 'is this', 'are these', 'do you', 'does it', 'did you', 'can you', 'could you', 'would you', 'will you', 'have you', 'any chance', 'still available', 'is there'],
  es: ['cuanto', 'cuanta', 'cuantos', 'cuantas', 'cual', 'cuales', 'cuando', 'donde', 'por que', 'puedes', 'podrias', 'podria', 'aceptas', 'aceptarias', 'haces', 'sigue disponible', 'esta disponible'],
  it: ['quanto', 'quanta', 'quanti', 'quante', 'quale', 'quali', 'quando', 'dove', 'come mai', 'perche', 'puoi', 'potresti', 'potrebbe', 'accetti', 'accetteresti', 'faresti', 'ancora disponibile', 'e disponibile'],
  de: ['was', 'welche', 'welcher', 'welches', 'wann', 'wo', 'wie', 'warum', 'wieviel', 'wie viel', 'kannst du', 'konnen sie', 'konnten sie', 'konntest du', 'hast du', 'haben sie', 'ist sie', 'ist es', 'sind sie', 'gibt es', 'wurdest du', 'nimmst du', 'machst du', 'noch verfugbar', 'noch da'],
};
const RAC_DEMANDE_L = {
  fr: ['svp', 's il vous plait', 's il te plait', 'stp', 'envoie moi', 'envoyez moi', 'envoie m', 'envoyez m', 'j aimerais', 'je voudrais', 'je souhaiterais', 'je souhaite', 'merci de m', 'une photo', 'des photos', 'propose', 'proposerais', 'je peux faire', 'je peux mettre', 'je peux vous proposer', 'je vous offre', 'je t offre', 'je prends a', 'je prends pour', 'dis moi', 'dites moi', 'tenez moi au courant'],
  en: ['please', 'pls', 'plz', 'send me', 'i would like', 'i d like', 'i want to buy', 'let me know', 'tell me', 'i offer', 'i can offer', 'i can do', 'i can give', 'i could give', 'i could do', 'i can pay', 'would take', 'would you accept', 'i ll give', 'more photos', 'a photo', 'a picture'],
  es: ['por favor', 'porfa', 'mandame', 'enviame', 'me gustaria', 'quisiera', 'quiero comprar', 'te ofrezco', 'ofrezco', 'propongo', 'dime', 'una foto', 'mas fotos'],
  it: ['per favore', 'per piacere', 'mandami', 'inviami', 'vorrei', 'mi piacerebbe', 'ti offro', 'offro', 'propongo', 'fammi sapere', 'dimmi', 'una foto', 'altre foto'],
  de: ['bitte', 'schick mir', 'schicken sie mir', 'ich hatte gerne', 'ich mochte', 'ich wurde gerne', 'ich biete', 'biete', 'sag mir', 'lass mich wissen', 'ein foto', 'mehr fotos'],
};
const RAC_POLITESSE_L = {
  fr: ['bonjour', 'bonsoir', 'salut', 'coucou', 'cc', 'slt', 'bjr', 'bsr', 're', 'hello', 'hey', 'ca', 'va', 'vas', 'allez', 'comment', 'tu', 'vous', 'et', 'toi', 'bien', 'oui', 'madame', 'monsieur', 'mme', 'mr', 'merci', 'bonne', 'journee', 'soiree', 'a', 'bientot', 'cordialement', 'bisous', 'bises'],
  en: ['hi', 'hello', 'hey', 'how', 's', 'are', 'you', 'doing', 'is', 'it', 'going', 'good', 'morning', 'evening', 'afternoon', 'thanks', 'regards', 'cheers'],
  es: ['hola', 'buenas', 'buenos', 'dias', 'tardes', 'noches', 'que', 'tal', 'como', 'estas', 'esta', 'saludos', 'gracias'],
  it: ['ciao', 'salve', 'buongiorno', 'buonasera', 'come', 'stai', 'sta', 'va', 'tutto', 'bene', 'saluti', 'grazie'],
  de: ['hallo', 'hi', 'guten', 'tag', 'morgen', 'abend', 'servus', 'moin', 'wie', 'gehts', 'geht', 's', 'es', 'dir', 'ihnen', 'gruss', 'grusse', 'danke'],
};
const RAC_SYSTEME_L = {
  fr: ['verifie ta commande', 'verifiez votre commande', 'ta commande a', 'votre commande a', 'ton colis a', 'votre colis a', 'a ete expedie', 'a ete livre', 'a ete depose', 'bordereau d envoi', 'l equipe vinted', 'confirme que tout va bien'],
  en: ['check your order', 'your order has', 'your parcel has', 'has been shipped', 'has been delivered', 'shipping label', 'the vinted team', 'confirm everything is ok'],
  es: ['revisa tu pedido', 'tu pedido ha', 'tu paquete ha', 'ha sido enviado', 'ha sido entregado', 'etiqueta de envio', 'el equipo de vinted'],
  it: ['controlla il tuo ordine', 'il tuo ordine e', 'il tuo pacco e', 'e stato spedito', 'e stato consegnato', 'etichetta di spedizione', 'il team di vinted'],
  de: ['prufe deine bestellung', 'deine bestellung wurde', 'dein paket wurde', 'wurde versendet', 'wurde zugestellt', 'versandetikett', 'das vinted team'],
};
// </reponse-acheteur-langues>
export { RAC_LANGUE_MOTS_L, RAC_MOTS_ENVOI_L, RAC_MOTS_QUAND_L, RAC_MOTS_RESERVE_L, RAC_MOTS_COUPE_Q_L, RAC_MOTS_BOITE_L, RAC_MOTS_REMISE_L, RAC_MOTS_MESURES_L, RAC_HORS_VINTED_L, RAC_DELAIS_L, RAC_ETATS_L, RAC_AUTH_L, RAC_COUPE_L, RAC_SAL, RAC_FIN, RAC_CORPS, RAC_RESUME, RAC_ACCUSE_L, RAC_INTERRO_L, RAC_DEMANDE_L, RAC_POLITESSE_L, RAC_SYSTEME_L };
