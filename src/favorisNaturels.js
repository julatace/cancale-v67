// ═══════════════════════════════════════════════════════════════════════════
// LES MESSAGES AUX FAVORIS, COMME UNE PERSONNE (30 déc. 2026)
// Julien (capture du message reçu par une acheteuse) : « Bonjour lea, je vous envoie une offre à 60,80 € pour « New Balance 9060 x
// Joe Freshgoods Baby Shower Blue Taille 40 ». Je reste disponible. » — « ces messages font IA, c'est horrible, c'est pas du tout
// naturel, c'est nul ». Puis : « on doit pouvoir beaucoup mieux paramétrer les messages ».
//
// La règle des messages PAR DÉFAUT (jamais ceux qu'il a écrits, « Mes modèles », qui ne sont jamais réécrits) :
//   · courts, décontractés, chaleureux, au TU par défaut (« Poli » = vous, « Court » = les plus courts) ;
//   · JAMAIS le titre entier : au plus un nom court tiré du titre, déterministe (`fnNomCourt` : « New Balance 9060 x Joe Freshgoods
//     … Taille 40 » ⇒ « 9060 »), seulement pour un article chaussant au pluriel (« les 9060 ») ; sinon « ton favori », « l'article » ;
//   · ni « je reste disponible », ni « vous » au tutoiement, ni raison inventée (aucun « dernier jour », aucune « promo ») ;
//   · le prix écrit = l'offre faite, au centime (`{prix_offre}` posé depuis le montant envoyé, jamais un autre) ;
//   · la LANGUE DE L'ACHETEUR : le pays de son profil Vinted (`opposite_user.country_code`, mesuré le 30 déc. dans la base :
//     FR, IT, NL, ES, DE, IE, BE, PT, AT, LU…) ⇒ fr, es, it, de, en, nl, pt, pl ; un pays connu hors de ces langues ⇒ l'anglais ;
//     pas de pays lu ⇒ le français ; son réglage « dans la langue de l'acheteur » éteint ⇒ le français ;
//   · tiré au hasard, JAMAIS deux fois de suite le même modèle pour un compte (`dernier`) ; emoji rares (son réglage).
// Le bloc entre les balises est RECOPIÉ tel quel dans vinted-sync-extension/background.js
// (`node scripts/audit-favoris-naturels.cjs --recopie`), jamais réécrit à la main là-bas.
// ═══════════════════════════════════════════════════════════════════════════

// <favoris-naturels-regle>
const FN_LANGUES = ['fr', 'es', 'it', 'de', 'en', 'nl', 'pt', 'pl'];
const FN_PAYS = { FR: 'fr', BE: 'fr', LU: 'fr', MC: 'fr', CH: 'fr', ES: 'es', AD: 'es', IT: 'it', SM: 'it', VA: 'it', DE: 'de', AT: 'de', LI: 'de', NL: 'nl', PT: 'pt', PL: 'pl', IE: 'en', GB: 'en', UK: 'en', US: 'en', MT: 'en' };
// Le pays de l'acheteur ⇒ la langue : pas de pays lu ⇒ le français ; un pays connu sans modèles ⇒ l'anglais.
function fnLangue(pays) {
  const c = String(pays == null ? '' : pays).trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) return 'fr';
  return FN_PAYS[c] || 'en';
}
// Les modèles : par langue, `offre` (avec {prix_offre}) et `sans`, chacun `g` (génériques) et `n` (avec {nom}, article chaussant).
//   Français : `tu` (Décontracté, défaut) et `vous` (Poli). Les autres langues : le registre familier de Vinted (au « Poli », dit).
const FN_MODELES = {
  fr: {
    tu: {
      offre: { g: [
        'Coucou {pseudo}, je t’ai fait une petite offre à {prix_offre}, dis-moi si ça te va.',
        'Hello {pseudo}, je te fais {prix_offre} si ça te tente.',
        'Salut {pseudo}, petite offre pour toi à {prix_offre}, dis-moi.',
        'Coucou {pseudo}, j’ai vu ton favori, je te propose {prix_offre}.',
        'Hello {pseudo} ! Je peux te faire {prix_offre}, ça te dit ?',
        'Salut {pseudo}, je t’ai envoyé une offre à {prix_offre}.',
        'Hey {pseudo}, si ça t’intéresse toujours, je te fais {prix_offre}.',
        'Coucou {pseudo}, je baisse à {prix_offre} pour toi.',
        'Hello {pseudo}, offre envoyée à {prix_offre}, n’hésite pas si tu as une question.',
        'Salut {pseudo} ! J’ai vu que ça te plaisait, je te propose {prix_offre}.',
        'Coucou {pseudo}, je te fais un petit prix : {prix_offre}.',
        'Hello {pseudo}, je te laisse ça à {prix_offre} si tu veux.',
        'Salut {pseudo}, ça te dirait à {prix_offre} ?',
        'Coucou {pseudo}, pour toi ce sera {prix_offre}, dis-moi.',
        'Hey {pseudo}, je peux descendre à {prix_offre}, ça te va ?',
        'Hello {pseudo}, je t’envoie une offre à {prix_offre}, tu me dis.',
        'Salut {pseudo}, j’ai vu ton like, {prix_offre} ça te tente ?',
        'Coucou {pseudo} ! Une petite offre à {prix_offre} t’attend.',
        'Hello {pseudo}, si tu veux, c’est à toi pour {prix_offre}.',
        'Salut {pseudo}, je te propose {prix_offre}, prends ton temps.',
        'Coucou {pseudo}, offre faite à {prix_offre}, dis-moi ce que tu en penses.',
        'Hey {pseudo}, je te fais {prix_offre}, ça te va ?',
        'Hello {pseudo}, j’ai fait un geste : {prix_offre} pour toi.',
        'Salut {pseudo}, {prix_offre} pour toi si ça te plaît toujours.',
        'Coucou {pseudo}, je t’ai mis une offre à {prix_offre}, à toi de voir.',
        'Hello {pseudo}, ça peut être à toi pour {prix_offre}.',
        'Salut {pseudo}, j’ai vu que tu aimais bien, je te fais {prix_offre}.',
        'Coucou {pseudo}, petite baisse pour toi : {prix_offre}.',
        'Hey {pseudo}, je t’ai proposé {prix_offre}, dis-moi si ça te convient.',
        'Hello {pseudo}, {prix_offre} pour toi. Une question ? Je réponds vite.',
      ], n: [
        'Coucou {pseudo} ! J’ai vu que tu aimais les {nom}, je te fais {prix_offre}.',
        'Hello {pseudo}, je te laisse les {nom} à {prix_offre} si ça te tente.',
        'Salut {pseudo}, petite offre pour toi sur les {nom} : {prix_offre}.',
        'Hey {pseudo}, les {nom} sont à {prix_offre} pour toi, dis-moi.',
        'Coucou {pseudo}, je te propose les {nom} à {prix_offre}, ça te dit ?',
        'Hello {pseudo}, je t’ai fait {prix_offre} sur les {nom}.',
      ] },
      sans: { g: [
        'Coucou {pseudo}, merci pour le like, dis-moi si tu as une question.',
        'Hello {pseudo}, j’ai vu ton favori, si tu veux plus de photos, demande-moi.',
        'Salut {pseudo}, merci pour le favori. Si tu veux faire une offre, n’hésite pas.',
        'Coucou {pseudo}, j’ai vu que ça te plaisait, toujours dispo si tu veux.',
        'Hello {pseudo} ! Merci pour le like, une question ? Je réponds vite.',
        'Salut {pseudo}, toujours dispo si ça te tente.',
        'Coucou {pseudo}, merci pour le favori. Besoin d’une mesure ou d’une photo ?',
        'Hey {pseudo}, merci d’avoir liké, dis-moi si tu veux en savoir plus.',
        'Hello {pseudo}, ça te plaît ? Je peux te renseigner si besoin.',
        'Salut {pseudo}, merci pour ton favori, n’hésite pas si tu as une question.',
        'Coucou {pseudo}, si tu hésites, demande-moi ce que tu veux savoir.',
        'Hello {pseudo}, merci pour le like. Une offre ? Je regarde volontiers.',
        'Salut {pseudo}, j’ai vu ton like, je suis là si tu as besoin.',
        'Coucou {pseudo}, merci pour le favori, tu veux d’autres photos ?',
        'Hey {pseudo}, toujours dispo, écris-moi si tu veux.',
        'Hello {pseudo}, merci pour le favori. Dis-moi si je peux t’aider.',
        'Salut {pseudo}, ça t’a tapé dans l’œil ? Demande-moi si tu veux des détails.',
        'Coucou {pseudo} ! Merci pour le like, ça me fait plaisir.',
        'Hello {pseudo}, une question sur l’article ? Je te réponds vite.',
        'Salut {pseudo}, merci pour le favori, prends ton temps.',
        'Coucou {pseudo}, j’ai vu ton favori, tu veux une photo en plus ?',
        'Hey {pseudo}, merci pour le like. Tu peux faire une offre si tu veux.',
        'Hello {pseudo}, toujours dispo, dis-moi si tu as une question.',
        'Salut {pseudo}, merci d’avoir liké, je te renseigne volontiers.',
        'Coucou {pseudo}, besoin d’infos ? Demande-moi.',
        'Hello {pseudo}, merci pour ton favori, belle journée.',
        'Salut {pseudo}, j’ai vu que tu aimais bien, je suis là si besoin.',
        'Coucou {pseudo}, merci pour le like, une mesure peut-être ?',
        'Hey {pseudo}, merci pour le favori. Une question ? N’hésite pas.',
        'Hello {pseudo}, toujours dispo, écris-moi quand tu veux.',
      ], n: [
        'Coucou {pseudo} ! Merci pour le like sur les {nom}, dis-moi si tu as une question.',
        'Hello {pseudo}, les {nom} sont toujours dispo si tu veux.',
        'Salut {pseudo}, j’ai vu que tu aimais les {nom}, besoin d’une photo en plus ?',
        'Hey {pseudo}, merci pour le favori sur les {nom}. Une question ? Je réponds vite.',
      ] },
    },
    vous: {
      offre: { g: [
        'Bonjour {pseudo}, je vous ai fait une offre à {prix_offre}, dites-moi si cela vous convient.',
        'Bonjour {pseudo}, je peux vous faire {prix_offre} si cela vous intéresse.',
        'Bonjour {pseudo}, une petite offre pour vous : {prix_offre}.',
        'Bonjour {pseudo}, j’ai vu votre favori, je vous propose {prix_offre}.',
        'Bonjour {pseudo}, je peux descendre à {prix_offre} pour vous.',
        'Bonjour {pseudo}, je vous ai envoyé une offre à {prix_offre}.',
        'Bonjour {pseudo}, si cela vous intéresse toujours, je vous propose {prix_offre}.',
        'Bonjour {pseudo}, offre envoyée à {prix_offre}, n’hésitez pas si vous avez une question.',
        'Bonjour {pseudo}, j’ai vu que cela vous plaisait, je vous propose {prix_offre}.',
        'Bonjour {pseudo}, je vous fais un prix : {prix_offre}.',
        'Bonjour {pseudo}, {prix_offre} pour vous si vous le souhaitez.',
        'Bonjour {pseudo}, je vous propose {prix_offre}, dites-moi.',
        'Bonjour {pseudo}, cela vous dirait à {prix_offre} ?',
        'Bonjour {pseudo}, pour vous ce sera {prix_offre}.',
        'Bonjour {pseudo}, je peux vous laisser l’article à {prix_offre}.',
        'Bonjour {pseudo}, je vous envoie une offre à {prix_offre}, à vous de voir.',
        'Bonjour {pseudo}, merci pour votre favori, je vous propose {prix_offre}.',
        'Bonjour {pseudo}, une offre à {prix_offre} vous attend.',
        'Bonjour {pseudo}, si vous le souhaitez, l’article est à vous pour {prix_offre}.',
        'Bonjour {pseudo}, je vous propose {prix_offre}, prenez votre temps.',
        'Bonjour {pseudo}, offre faite à {prix_offre}, dites-moi ce que vous en pensez.',
        'Bonjour {pseudo}, je vous fais {prix_offre}, cela vous va ?',
        'Bonjour {pseudo}, j’ai fait un geste : {prix_offre} pour vous.',
        'Bonjour {pseudo}, {prix_offre} pour vous si l’article vous plaît toujours.',
        'Bonjour {pseudo}, je vous ai mis une offre à {prix_offre}.',
        'Bonjour {pseudo}, l’article peut être à vous pour {prix_offre}.',
        'Bonjour {pseudo}, j’ai vu que vous aimiez l’article, je vous fais {prix_offre}.',
        'Bonjour {pseudo}, petite baisse pour vous : {prix_offre}.',
        'Bonjour {pseudo}, je vous ai proposé {prix_offre}, dites-moi si cela vous convient.',
        'Bonjour {pseudo}, {prix_offre} pour vous. Une question ? Je réponds rapidement.',
      ], n: [
        'Bonjour {pseudo}, j’ai vu que les {nom} vous plaisaient, je vous propose {prix_offre}.',
        'Bonjour {pseudo}, je peux vous laisser les {nom} à {prix_offre}.',
        'Bonjour {pseudo}, une offre pour vous sur les {nom} : {prix_offre}.',
        'Bonjour {pseudo}, les {nom} sont à {prix_offre} pour vous.',
      ] },
      sans: { g: [
        'Bonjour {pseudo}, merci pour votre favori, n’hésitez pas si vous avez une question.',
        'Bonjour {pseudo}, si vous souhaitez plus de photos, demandez-moi.',
        'Bonjour {pseudo}, merci pour le favori. Vous pouvez faire une offre si vous le souhaitez.',
        'Bonjour {pseudo}, l’article est toujours disponible si cela vous intéresse.',
        'Bonjour {pseudo}, merci pour le favori. Une question ? Je réponds rapidement.',
        'Bonjour {pseudo}, besoin d’une mesure ou d’une photo ?',
        'Bonjour {pseudo}, merci de votre intérêt, dites-moi si je peux vous renseigner.',
        'Bonjour {pseudo}, merci pour votre favori, je réponds volontiers à vos questions.',
        'Bonjour {pseudo}, cela vous plaît ? Je peux vous en dire plus.',
        'Bonjour {pseudo}, si vous hésitez, posez-moi vos questions.',
        'Bonjour {pseudo}, merci pour le favori. Une offre ? Je la regarde volontiers.',
        'Bonjour {pseudo}, toujours disponible, n’hésitez pas.',
        'Bonjour {pseudo}, j’ai vu votre favori, souhaitez-vous une photo de plus ?',
        'Bonjour {pseudo}, merci pour votre intérêt, prenez votre temps.',
        'Bonjour {pseudo}, une question sur l’article ? Écrivez-moi.',
        'Bonjour {pseudo}, merci pour le favori, je suis là si besoin.',
        'Bonjour {pseudo}, l’article vous plaît ? Demandez-moi si vous voulez des détails.',
        'Bonjour {pseudo}, merci pour votre favori, belle journée.',
        'Bonjour {pseudo}, toujours disponible, écrivez-moi quand vous voulez.',
        'Bonjour {pseudo}, merci pour le favori. Dites-moi si je peux vous aider.',
        'Bonjour {pseudo}, souhaitez-vous une mesure en particulier ?',
        'Bonjour {pseudo}, merci pour votre favori, vous pouvez me poser vos questions ici.',
        'Bonjour {pseudo}, j’ai vu que l’article vous plaisait, je vous renseigne volontiers.',
        'Bonjour {pseudo}, merci pour le favori, une offre est possible si vous le souhaitez.',
        'Bonjour {pseudo}, besoin d’informations ? Demandez-moi.',
        'Bonjour {pseudo}, merci pour votre favori, d’autres photos vous aideraient ?',
        'Bonjour {pseudo}, l’article est disponible, je réponds à vos questions.',
        'Bonjour {pseudo}, merci pour votre intérêt. Une question ? N’hésitez pas.',
        'Bonjour {pseudo}, merci pour le favori, je peux vous envoyer d’autres photos.',
        'Bonjour {pseudo}, toujours disponible, dites-moi si cela vous intéresse.',
      ], n: [
        'Bonjour {pseudo}, merci pour votre favori sur les {nom}, n’hésitez pas si vous avez une question.',
        'Bonjour {pseudo}, les {nom} sont toujours disponibles.',
        'Bonjour {pseudo}, j’ai vu que les {nom} vous plaisaient, souhaitez-vous une photo de plus ?',
        'Bonjour {pseudo}, une question sur les {nom} ? Je réponds rapidement.',
      ] },
    },
  },
  es: { tu: {
    offre: { g: [
      '¡Hola {pseudo}! Te he hecho una ofertita de {prix_offre}, dime si te va bien.',
      'Hola {pseudo}, te lo dejo en {prix_offre} si te interesa.',
      'Hola {pseudo}, una oferta para ti: {prix_offre}. Dime algo.',
      'Hola {pseudo}, he visto tu favorito, te propongo {prix_offre}.',
      '¡Buenas {pseudo}! Te puedo hacer {prix_offre}, ¿te animas?',
      'Hola {pseudo}, te he enviado una oferta de {prix_offre}.',
      'Hey {pseudo}, si te sigue interesando, te lo dejo en {prix_offre}.',
      'Hola {pseudo}, te lo rebajo a {prix_offre}.',
      'Hola {pseudo}, oferta enviada: {prix_offre}. Cualquier duda, me dices.',
      '¡Hola {pseudo}! He visto que te gustaba, te propongo {prix_offre}.',
      'Hola {pseudo}, te hago buen precio: {prix_offre}.',
      'Buenas {pseudo}, por {prix_offre} es tuyo si quieres.',
    ], n: [
      '¡Hola {pseudo}! He visto que te gustan las {nom}, te las dejo en {prix_offre}.',
      'Hola {pseudo}, te dejo las {nom} en {prix_offre} si te animas.',
      'Hola {pseudo}, una oferta para ti en las {nom}: {prix_offre}.',
      'Hey {pseudo}, las {nom} por {prix_offre} para ti, dime.',
      'Buenas {pseudo}, te propongo las {nom} por {prix_offre}, ¿qué te parece?',
      'Hola {pseudo}, te he hecho {prix_offre} por las {nom}.',
    ] },
    sans: { g: [
      '¡Hola {pseudo}! Gracias por el like, dime si tienes alguna duda.',
      'Hola {pseudo}, he visto tu favorito, si quieres más fotos, pídemelas.',
      'Hola {pseudo}, gracias por el favorito. Si quieres hacer una oferta, adelante.',
      'Buenas {pseudo}, he visto que te gustaba, sigue disponible.',
      '¡Hola {pseudo}! Gracias por el like, ¿alguna pregunta? Contesto rápido.',
      'Hola {pseudo}, sigue disponible si te interesa.',
      'Hola {pseudo}, gracias por el favorito. ¿Necesitas alguna medida o foto?',
      'Hey {pseudo}, gracias por el like, dime si quieres saber más.',
      'Hola {pseudo}, ¿te gusta? Te cuento lo que necesites.',
      'Buenas {pseudo}, gracias por tu favorito, cualquier duda me dices.',
      'Hola {pseudo}, si tienes dudas, pregúntame sin problema.',
      'Hola {pseudo}, gracias por el like. ¿Una oferta? La miro sin problema.',
    ], n: [
      '¡Hola {pseudo}! Gracias por el like en las {nom}, dime si tienes dudas.',
      'Hola {pseudo}, las {nom} siguen disponibles si te interesan.',
      'Buenas {pseudo}, he visto que te gustan las {nom}, ¿quieres alguna foto más?',
      'Hey {pseudo}, gracias por el favorito en las {nom}. ¿Alguna pregunta?',
    ] },
  } },
  it: { tu: {
    offre: { g: [
      'Ciao {pseudo}! Ti ho fatto una piccola offerta a {prix_offre}, fammi sapere.',
      'Ciao {pseudo}, te lo lascio a {prix_offre} se ti va.',
      'Ehi {pseudo}, un’offerta per te: {prix_offre}. Dimmi tu.',
      'Ciao {pseudo}, ho visto il tuo preferito, ti propongo {prix_offre}.',
      'Ciao {pseudo}! Posso farti {prix_offre}, ti va?',
      'Ciao {pseudo}, ti ho mandato un’offerta a {prix_offre}.',
      'Ehi {pseudo}, se ti interessa ancora, te lo lascio a {prix_offre}.',
      'Ciao {pseudo}, per te scendo a {prix_offre}.',
      'Ciao {pseudo}, offerta inviata a {prix_offre}, per qualsiasi domanda scrivimi.',
      'Ciao {pseudo}! Ho visto che ti piaceva, ti propongo {prix_offre}.',
      'Ciao {pseudo}, ti faccio un buon prezzo: {prix_offre}.',
      'Ehi {pseudo}, a {prix_offre} è tuo se vuoi.',
    ], n: [
      'Ciao {pseudo}! Ho visto che ti piacciono le {nom}, te le lascio a {prix_offre}.',
      'Ciao {pseudo}, ti lascio le {nom} a {prix_offre} se ti va.',
      'Ehi {pseudo}, un’offerta per te sulle {nom}: {prix_offre}.',
      'Ciao {pseudo}, le {nom} sono a {prix_offre} per te, dimmi.',
      'Ciao {pseudo}, ti propongo le {nom} a {prix_offre}, che ne dici?',
      'Ciao {pseudo}, ti ho fatto {prix_offre} per le {nom}.',
    ] },
    sans: { g: [
      'Ciao {pseudo}! Grazie per il like, scrivimi se hai domande.',
      'Ciao {pseudo}, ho visto il tuo preferito, se vuoi altre foto chiedimi pure.',
      'Ciao {pseudo}, grazie per il preferito. Se vuoi fare un’offerta, fai pure.',
      'Ehi {pseudo}, ho visto che ti piaceva, è ancora disponibile.',
      'Ciao {pseudo}! Grazie per il like, qualche domanda? Rispondo subito.',
      'Ciao {pseudo}, è ancora disponibile se ti interessa.',
      'Ciao {pseudo}, grazie per il preferito. Ti serve una misura o una foto?',
      'Ehi {pseudo}, grazie per il like, dimmi se vuoi sapere di più.',
      'Ciao {pseudo}, ti piace? Ti dico tutto quello che ti serve.',
      'Ciao {pseudo}, grazie per il preferito, per qualsiasi dubbio scrivimi.',
      'Ciao {pseudo}, se hai dubbi chiedimi pure.',
      'Ciao {pseudo}, grazie per il like. Un’offerta? La guardo volentieri.',
    ], n: [
      'Ciao {pseudo}! Grazie per il like alle {nom}, scrivimi se hai domande.',
      'Ciao {pseudo}, le {nom} sono ancora disponibili se ti interessano.',
      'Ehi {pseudo}, ho visto che ti piacciono le {nom}, vuoi qualche foto in più?',
      'Ciao {pseudo}, grazie per il preferito sulle {nom}. Qualche domanda?',
    ] },
  } },
  de: { tu: {
    offre: { g: [
      'Hey {pseudo}! Ich hab dir ein kleines Angebot über {prix_offre} gemacht, sag Bescheid.',
      'Hi {pseudo}, du kannst es für {prix_offre} haben, wenn du magst.',
      'Hallo {pseudo}, ein Angebot für dich: {prix_offre}. Sag einfach Bescheid.',
      'Hi {pseudo}, hab deinen Favoriten gesehen, ich biete dir {prix_offre} an.',
      'Hey {pseudo}! Ich kann dir {prix_offre} machen, hast du Lust?',
      'Hallo {pseudo}, ich hab dir ein Angebot über {prix_offre} geschickt.',
      'Hi {pseudo}, falls du noch Interesse hast: {prix_offre} für dich.',
      'Hey {pseudo}, für dich gehe ich auf {prix_offre} runter.',
      'Hallo {pseudo}, Angebot über {prix_offre} ist raus, bei Fragen schreib mir.',
      'Hi {pseudo}! Hab gesehen, dass es dir gefällt, ich biete dir {prix_offre} an.',
      'Hey {pseudo}, ich mach dir einen guten Preis: {prix_offre}.',
      'Hallo {pseudo}, für {prix_offre} gehört es dir, wenn du willst.',
    ], n: [
      'Hey {pseudo}! Hab gesehen, dass dir die {nom} gefallen, ich mach dir {prix_offre}.',
      'Hi {pseudo}, du kannst die {nom} für {prix_offre} haben, wenn du magst.',
      'Hallo {pseudo}, ein Angebot für dich für die {nom}: {prix_offre}.',
      'Hey {pseudo}, die {nom} für {prix_offre}, sag Bescheid.',
      'Hi {pseudo}, ich biete dir die {nom} für {prix_offre} an, was meinst du?',
      'Hallo {pseudo}, ich hab dir {prix_offre} für die {nom} gemacht.',
    ] },
    sans: { g: [
      'Hey {pseudo}! Danke fürs Liken, schreib mir, wenn du Fragen hast.',
      'Hi {pseudo}, hab deinen Favoriten gesehen, wenn du mehr Fotos willst, sag Bescheid.',
      'Hallo {pseudo}, danke für den Favoriten. Wenn du ein Angebot machen willst, gern.',
      'Hi {pseudo}, hab gesehen, dass es dir gefällt, ist noch verfügbar.',
      'Hey {pseudo}! Danke fürs Liken, eine Frage? Ich antworte schnell.',
      'Hallo {pseudo}, ist noch verfügbar, falls du Interesse hast.',
      'Hi {pseudo}, danke für den Favoriten. Brauchst du Maße oder ein Foto?',
      'Hey {pseudo}, danke fürs Liken, sag Bescheid, wenn du mehr wissen willst.',
      'Hallo {pseudo}, gefällt es dir? Ich erzähl dir gern mehr.',
      'Hi {pseudo}, danke für deinen Favoriten, bei Fragen einfach schreiben.',
      'Hey {pseudo}, wenn du unsicher bist, frag mich einfach.',
      'Hallo {pseudo}, danke fürs Liken. Ein Angebot? Schau ich mir gern an.',
    ], n: [
      'Hey {pseudo}! Danke fürs Liken der {nom}, schreib mir bei Fragen.',
      'Hi {pseudo}, die {nom} sind noch verfügbar, falls du Interesse hast.',
      'Hallo {pseudo}, hab gesehen, dass dir die {nom} gefallen, willst du noch ein Foto?',
      'Hey {pseudo}, danke für den Favoriten bei den {nom}. Eine Frage?',
    ] },
  } },
  en: { tu: {
    offre: { g: [
      'Hey {pseudo}! I’ve sent you a little offer at {prix_offre}, let me know.',
      'Hi {pseudo}, you can have it for {prix_offre} if you like.',
      'Hi {pseudo}, an offer just for you: {prix_offre}. Let me know.',
      'Hey {pseudo}, saw your like, I can do {prix_offre} for you.',
      'Hi {pseudo}! I can do {prix_offre}, fancy it?',
      'Hey {pseudo}, I’ve sent you an offer at {prix_offre}.',
      'Hi {pseudo}, if you’re still interested, it’s yours for {prix_offre}.',
      'Hey {pseudo}, I’ll drop it to {prix_offre} for you.',
      'Hi {pseudo}, offer sent at {prix_offre}, any questions just ask.',
      'Hey {pseudo}! Saw you liked it, how about {prix_offre}?',
      'Hi {pseudo}, I’ll give you a good price: {prix_offre}.',
      'Hey {pseudo}, {prix_offre} and it’s yours if you want.',
    ], n: [
      'Hey {pseudo}! Saw you liked the {nom}, I can do {prix_offre}.',
      'Hi {pseudo}, you can have the {nom} for {prix_offre} if you like.',
      'Hey {pseudo}, a little offer for you on the {nom}: {prix_offre}.',
      'Hi {pseudo}, the {nom} are {prix_offre} for you, let me know.',
      'Hey {pseudo}, how about the {nom} for {prix_offre}?',
      'Hi {pseudo}, I’ve offered you {prix_offre} for the {nom}.',
    ] },
    sans: { g: [
      'Hey {pseudo}! Thanks for the like, let me know if you have any questions.',
      'Hi {pseudo}, saw your like, happy to send more photos if you want.',
      'Hi {pseudo}, thanks for the like. Feel free to make an offer.',
      'Hey {pseudo}, saw you liked it, still available.',
      'Hi {pseudo}! Thanks for the like, any questions? I reply quickly.',
      'Hey {pseudo}, still available if you’re interested.',
      'Hi {pseudo}, thanks for the like. Need a measurement or a photo?',
      'Hey {pseudo}, thanks for the like, let me know if you want to know more.',
      'Hi {pseudo}, like it? Happy to tell you more.',
      'Hey {pseudo}, thanks for the like, just ask if anything’s unclear.',
      'Hi {pseudo}, if you’re unsure about anything, just ask.',
      'Hey {pseudo}, thanks for the like. An offer? Happy to look at it.',
    ], n: [
      'Hey {pseudo}! Thanks for liking the {nom}, any questions just ask.',
      'Hi {pseudo}, the {nom} are still available if you’re interested.',
      'Hey {pseudo}, saw you liked the {nom}, want another photo?',
      'Hi {pseudo}, thanks for the like on the {nom}. Any questions?',
    ] },
  } },
  nl: { tu: {
    offre: { g: [
      'Hoi {pseudo}! Ik heb je een klein bod gedaan van {prix_offre}, laat maar weten.',
      'Hey {pseudo}, je mag het hebben voor {prix_offre} als je wil.',
      'Hoi {pseudo}, een bod speciaal voor jou: {prix_offre}. Laat het me weten.',
      'Hey {pseudo}, ik zag je favoriet, ik kan je {prix_offre} doen.',
      'Hoi {pseudo}! Ik kan {prix_offre} doen, zin in?',
      'Hey {pseudo}, ik heb je een bod gestuurd van {prix_offre}.',
      'Hoi {pseudo}, als je nog interesse hebt, is het voor {prix_offre} van jou.',
      'Hey {pseudo}, voor jou ga ik naar {prix_offre}.',
      'Hoi {pseudo}, bod verstuurd voor {prix_offre}, vragen? Stuur gerust een bericht.',
      'Hey {pseudo}! Ik zag dat je het leuk vond, wat dacht je van {prix_offre}?',
      'Hoi {pseudo}, ik geef je een goede prijs: {prix_offre}.',
      'Hey {pseudo}, voor {prix_offre} is het van jou als je wil.',
    ], n: [
      'Hoi {pseudo}! Ik zag dat je de {nom} leuk vond, ik doe je {prix_offre}.',
      'Hey {pseudo}, je mag de {nom} hebben voor {prix_offre} als je wil.',
      'Hoi {pseudo}, een bod voor jou op de {nom}: {prix_offre}.',
      'Hey {pseudo}, de {nom} voor {prix_offre}, laat maar weten.',
      'Hoi {pseudo}, wat dacht je van de {nom} voor {prix_offre}?',
      'Hey {pseudo}, ik heb je {prix_offre} geboden voor de {nom}.',
    ] },
    sans: { g: [
      'Hoi {pseudo}! Bedankt voor de like, laat het weten als je vragen hebt.',
      'Hey {pseudo}, ik zag je favoriet, wil je meer foto’s? Vraag maar.',
      'Hoi {pseudo}, bedankt voor de favoriet. Een bod doen mag altijd.',
      'Hey {pseudo}, ik zag dat je het leuk vond, het is nog beschikbaar.',
      'Hoi {pseudo}! Bedankt voor de like, vragen? Ik reageer snel.',
      'Hey {pseudo}, nog beschikbaar als je interesse hebt.',
      'Hoi {pseudo}, bedankt voor de favoriet. Heb je een maat of foto nodig?',
      'Hey {pseudo}, bedankt voor de like, laat weten als je meer wil weten.',
      'Hoi {pseudo}, vind je het leuk? Ik vertel je graag meer.',
      'Hey {pseudo}, bedankt voor je favoriet, bij vragen stuur gerust een bericht.',
      'Hoi {pseudo}, twijfel je? Vraag het me gerust.',
      'Hey {pseudo}, bedankt voor de like. Een bod? Ik kijk er graag naar.',
    ], n: [
      'Hoi {pseudo}! Bedankt voor de like op de {nom}, vragen? Laat maar weten.',
      'Hey {pseudo}, de {nom} zijn nog beschikbaar als je interesse hebt.',
      'Hoi {pseudo}, ik zag dat je de {nom} leuk vond, wil je nog een foto?',
      'Hey {pseudo}, bedankt voor de favoriet op de {nom}. Vragen?',
    ] },
  } },
  pt: { tu: {
    offre: { g: [
      'Olá {pseudo}! Fiz-te uma pequena oferta de {prix_offre}, diz-me alguma coisa.',
      'Boas {pseudo}, deixo-to por {prix_offre} se quiseres.',
      'Olá {pseudo}, uma oferta para ti: {prix_offre}. Diz-me.',
      'Oi {pseudo}, vi o teu favorito, proponho-te {prix_offre}.',
      'Olá {pseudo}! Posso fazer-te {prix_offre}, que achas?',
      'Boas {pseudo}, enviei-te uma oferta de {prix_offre}.',
      'Olá {pseudo}, se ainda tiveres interesse, é teu por {prix_offre}.',
      'Oi {pseudo}, para ti baixo para {prix_offre}.',
      'Olá {pseudo}, oferta enviada de {prix_offre}, qualquer dúvida diz-me.',
      'Boas {pseudo}! Vi que gostaste, que tal {prix_offre}?',
      'Olá {pseudo}, faço-te um bom preço: {prix_offre}.',
      'Oi {pseudo}, por {prix_offre} é teu se quiseres.',
    ], n: [
      'Olá {pseudo}! Vi que gostas das {nom}, faço-te {prix_offre}.',
      'Boas {pseudo}, deixo-te as {nom} por {prix_offre} se quiseres.',
      'Olá {pseudo}, uma oferta para ti nas {nom}: {prix_offre}.',
      'Oi {pseudo}, as {nom} por {prix_offre} para ti, diz-me.',
      'Olá {pseudo}, que tal as {nom} por {prix_offre}?',
      'Boas {pseudo}, fiz-te {prix_offre} pelas {nom}.',
    ] },
    sans: { g: [
      'Olá {pseudo}! Vi o teu like, diz-me se tiveres alguma dúvida.',
      'Boas {pseudo}, vi o teu favorito, se quiseres mais fotos é só pedir.',
      'Olá {pseudo}, vi que guardaste nos favoritos. Se quiseres fazer uma oferta, à vontade.',
      'Boas {pseudo}, vi que gostaste, ainda está disponível.',
      'Olá {pseudo}! Alguma dúvida? Respondo rápido.',
      'Oi {pseudo}, ainda está disponível se tiveres interesse.',
      'Boas {pseudo}, precisas de alguma medida ou foto?',
      'Olá {pseudo}, vi o teu like, diz-me se quiseres saber mais.',
      'Oi {pseudo}, gostas? Conto-te o que precisares.',
      'Boas {pseudo}, qualquer dúvida é só dizer.',
      'Olá {pseudo}, se tiveres dúvidas, pergunta à vontade.',
      'Oi {pseudo}, vi o teu like. Uma oferta? Vejo com todo o gosto.',
    ], n: [
      'Olá {pseudo}! Vi que gostaste das {nom}, alguma dúvida?',
      'Boas {pseudo}, as {nom} ainda estão disponíveis se tiveres interesse.',
      'Oi {pseudo}, vi que gostas das {nom}, queres mais alguma foto?',
      'Olá {pseudo}, as {nom} estão nos teus favoritos. Alguma pergunta?',
    ] },
  } },
  pl: { tu: {
    offre: { g: [
      'Hej {pseudo}! Mam dla ciebie małą ofertę: {prix_offre}, daj znać.',
      'Cześć {pseudo}, może być twoje za {prix_offre}, jeśli chcesz.',
      'Hej {pseudo}, oferta specjalnie dla ciebie: {prix_offre}. Daj znać.',
      'Cześć {pseudo}, widzę, że ci się podoba, proponuję {prix_offre}.',
      'Hej {pseudo}! Mogę zejść do {prix_offre}, co ty na to?',
      'Cześć {pseudo}, oferta na {prix_offre} czeka na ciebie.',
      'Hej {pseudo}, jeśli nadal ci się podoba, może być twoje za {prix_offre}.',
      'Cześć {pseudo}, dla ciebie schodzę do {prix_offre}.',
      'Hej {pseudo}, oferta na {prix_offre}, w razie pytań pisz śmiało.',
      'Cześć {pseudo}! Widzę, że ci się podoba, co powiesz na {prix_offre}?',
      'Hej {pseudo}, dam ci dobrą cenę: {prix_offre}.',
      'Cześć {pseudo}, za {prix_offre} jest twoje, jeśli chcesz.',
    ], n: [
      'Hej {pseudo}! Widzę, że podobają ci się {nom}, mogę dać {prix_offre}.',
      'Cześć {pseudo}, {nom} mogą być twoje za {prix_offre}, jeśli chcesz.',
      'Hej {pseudo}, mała oferta dla ciebie na {nom}: {prix_offre}.',
      'Cześć {pseudo}, {nom} za {prix_offre} dla ciebie, daj znać.',
      'Hej {pseudo}, co powiesz na {nom} za {prix_offre}?',
      'Cześć {pseudo}, proponuję {prix_offre} za {nom}.',
    ] },
    sans: { g: [
      'Hej {pseudo}! Dzięki za polubienie, daj znać, jeśli masz pytania.',
      'Cześć {pseudo}, jeśli chcesz więcej zdjęć, daj znać.',
      'Hej {pseudo}, dzięki za ulubione. Jeśli chcesz złożyć ofertę, śmiało.',
      'Cześć {pseudo}, widzę, że ci się podoba, nadal dostępne.',
      'Hej {pseudo}! Dzięki za polubienie, masz pytania? Odpisuję szybko.',
      'Cześć {pseudo}, nadal dostępne, jeśli ci się podoba.',
      'Hej {pseudo}, dzięki za ulubione. Potrzebujesz wymiarów albo zdjęcia?',
      'Cześć {pseudo}, dzięki za polubienie, daj znać, jeśli chcesz wiedzieć więcej.',
      'Hej {pseudo}, podoba ci się? Chętnie opowiem więcej.',
      'Cześć {pseudo}, dzięki za ulubione, w razie pytań pisz śmiało.',
      'Hej {pseudo}, jeśli masz wątpliwości, pytaj śmiało.',
      'Cześć {pseudo}, dzięki za polubienie. Oferta? Chętnie zerknę.',
    ], n: [
      'Hej {pseudo}! Dzięki za polubienie {nom}, pisz, jeśli masz pytania.',
      'Cześć {pseudo}, {nom} są nadal dostępne, jeśli ci się podobają.',
      'Hej {pseudo}, widzę, że podobają ci się {nom}, chcesz jeszcze jedno zdjęcie?',
      'Cześć {pseudo}, dzięki za ulubione {nom}. Masz pytania?',
    ] },
  } },
};
// ── LE NOM COURT (jamais le titre entier) : un article CHAUSSANT d'une marque connue (ou nommé « baskets », « sneakers »…), sans
//    mot de vêtement ⇒ les mots du modèle après la marque, deux au plus (trois si le dernier est un numéro de modèle, pas une
//    pointure), arrêtés à la taille, la couleur, la collaboration (« x »), l'état. Rien de sûr ⇒ null (les modèles génériques).
const FN_MARQUES = ['new balance', 'air jordan', 'jordan', 'nike', 'adidas', 'asics', 'puma', 'converse', 'vans', 'reebok', 'salomon', 'yeezy', 'hoka', 'veja', 'saucony', 'mizuno', 'onitsuka tiger', 'autry', 'golden goose', 'on running', 'timberland', 'dr martens', 'birkenstock', 'ugg', 'fila', 'diadora', 'karhu', 'le coq sportif', 'kangaroos', 'clarks'];
const FN_CHAUSSURE = /\b(baskets?|sneakers?|chaussures?|bottes?|bottines?|boots|mocassins?|sandales?|zapatillas?|scarpe|sneaker|schuhe|trainers?|shoes|sapatilhas?|t[eé]nis|buty|sportschuhe)\b/i;
const FN_VETEMENT = /\b(pull|sweat|sweatshirt|hoodie|veste|jacket|jacke|chaqueta|giacca|t-?shirt|tee|polo|polaire|fleece|jogging|pantalon|pants|hose|short|shorts|robe|jupe|chemise|shirt|manteau|coat|doudoune|parka|casquette|cap|bonnet|beanie|sac|bag|tasche|chaussettes|socks|maillot|jersey|survêtement|survetement|tracksuit|legging|brassi[eè]re|top|gilet|blouson|bermuda|ensemble|montre|lunettes|ceinture)\b/i;
const FN_STOP = new Set(['x', 'taille', 'size', 'talla', 'taglia', 'grosse', 'groesse', 'größe', 'maat', 'tamanho', 'rozmiar', 'pointure', 't', 'eu', 'us', 'uk', 'fr', 'neuf', 'neuve', 'neufs', 'neuves', 'new', 'nouveau', 'comme', 'tres', 'très', 'bon', 'etat', 'état', 'homme', 'femme', 'enfant', 'mixte', 'men', 'women', 'unisex', 'pour', 'de', 'du', 'des', 'la', 'le', 'les', 'en', 'et', 'avec', 'sans', '-', '/', '|',
  'blanc', 'blanche', 'blancs', 'blanches', 'noir', 'noire', 'noirs', 'noires', 'gris', 'grise', 'grises', 'bleu', 'bleue', 'bleus', 'bleues', 'rouge', 'rouges', 'vert', 'verte', 'verts', 'vertes', 'rose', 'roses', 'beige', 'beiges', 'creme', 'crème', 'marron', 'argent', 'argentées', 'or', 'doré', 'dorées', 'jaune', 'jaunes', 'violet', 'violette', 'orange', 'kaki', 'bordeaux', 'marine', 'white', 'black', 'grey', 'gray', 'blue', 'red', 'green', 'pink', 'cream', 'silver', 'gold', 'brown', 'yellow', 'purple', 'navy', 'sail', 'bone', 'triple']);
function fnNomCourt(titre) {
  const t = String(titre == null ? '' : titre).replace(/\s+/g, ' ').trim();
  if (!t || t.length > 200) return null;
  const bas = t.toLowerCase();
  if (FN_VETEMENT.test(bas)) return null;
  const m = FN_MARQUES.find((b) => (' ' + bas + ' ').includes(' ' + b + ' '));
  if (!m && !FN_CHAUSSURE.test(bas)) return null;
  if (!m) return null;                                   // « baskets » sans marque : pas de nom sûr ⇒ les modèles génériques
  const i = bas.indexOf(m) + m.length;
  const mots = t.slice(i).split(' ').map((w) => w.replace(/^[«"“(]+|[»"”),.;:!?]+$/g, '')).filter(Boolean);
  const pris = [];
  for (const w of mots) {
    const b = w.toLowerCase();
    if (FN_STOP.has(b) || FN_CHAUSSURE.test(b) || /^t?\d{2}(?:[.,]5)?$/.test(b) && Number(b.replace(/^t/, '').replace(',', '.')) >= 16 && Number(b.replace(/^t/, '').replace(',', '.')) <= 50 && pris.length) break;
    if (/^(?:t|eu|us|uk)\d/.test(b)) break;
    if (!/^[\p{L}\p{N}][\p{L}\p{N}'’.-]*$/u.test(w)) break;
    pris.push(w);
    if (pris.length >= 3 || (pris.length >= 2 && !/^\d{1,4}$/.test(mots[pris.length] || ''))) break;
  }
  const nom = pris.join(' ').trim();
  if (!nom || nom.length > 24 || /^\d{2}$/.test(nom)) return null;
  return nom;
}
// Le prix écrit comme on l'écrit dans CETTE langue (au centime, jamais arrondi : c'est l'offre faite).
// Le montant comme on l'écrit dans CE pays (Intl.NumberFormat) : en « €60.80 », nl « € 60,80 », fr/de/es/it/pt/pl « 60,80 € » ;
//   un montant rond sans centimes (« 61 € »). Les mêmes locales que `prixTexteFavori(v, langue)` (audit-mes-messages N4).
const FN_LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE', nl: 'nl-NL', pt: 'pt-PT', pl: 'pl-PL' };
function fnPrix(montant, langue) {
  const c = Math.round(Number(montant) * 100);
  if (!(c > 0) || !Number.isFinite(c)) return '';
  const rond = c % 100 === 0;
  try { return new Intl.NumberFormat(FN_LOCALES[langue] || 'fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: rond ? 0 : 2, maximumFractionDigits: rond ? 0 : 2, useGrouping: false }).format(c / 100).replace(/[\u00a0\u202f]/g, ' '); }
  catch (_) { return (rond ? String(c / 100) : (c / 100).toFixed(2).replace('.', ',')) + ' €'; }
}
// Son réglage « Mes messages » (`mesMessages`), borné : ton, emoji, signature, langue de l'acheteur. Absent ⇒ les défauts sûrs.
const FN_TONS = ['decontracte', 'poli', 'court'], FN_EMOJIS = ['non', 'rare', 'oui'];
function fnReglage(x) {
  const o = x && typeof x === 'object' ? x : {};
  const sig = String(o.signature == null ? '' : o.signature).replace(/[\u0000-\u001f\u007f{}<>@]/g, ' ').replace(/https?:\S*/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 30);
  return { ton: FN_TONS.includes(o.ton) ? o.ton : 'decontracte', emoji: FN_EMOJIS.includes(o.emoji) ? o.emoji : 'rare', signature: sig, langueAcheteur: o.langueAcheteur !== false };
}
// Les modèles de CETTE langue, CE ton, CETTE offre ; avec {nom} seulement si le nom court est sûr.
function fnModeles(langue, offre, ton, nom) {
  const L = FN_MODELES[FN_LANGUES.includes(langue) ? langue : 'fr'];
  const reg = ton === 'poli' && L.vous ? L.vous : L.tu, s = reg[offre ? 'offre' : 'sans'];
  let l = s.g.map((t, i) => ({ t, k: 'g' + i })).concat(nom ? s.n.map((t, i) => ({ t, k: 'n' + i })) : []);
  if (ton === 'court') { const c = l.filter((x) => x.t.replace(/\{[a-z_]+\}/g, 'xxxxxx').length <= 64); if (c.length >= 4) l = c; }
  return l;
}
// LE CHOIX : { langue, offre (prix de l'offre FAITE, ou null), titre, pseudo, reglage, dernier (clé du dernier modèle de CE compte),
//   alea () ⇒ [0,1) } ⇒ { texte, cle, langue } ou null. Jamais le titre ; le prix = l'offre ; jamais deux fois la même clé de suite.
function fnChoisir(x) {
  const o = x && typeof x === 'object' ? x : {};
  const R = fnReglage(o.reglage), alea = typeof o.alea === 'function' ? o.alea : Math.random;
  const langue = FN_LANGUES.includes(o.langue) ? o.langue : 'fr';
  // `gabarit` (l'extension) : {pseudo} et {prix} restent des variables, posées à l'envoi par la règle d'avant
  //   (personnaliserMessageFavori : {prix} = le montant de l'offre RÉELLEMENT faite, au centime) ; `offre: true` = une offre part.
  const gab = o.gabarit === true;
  const px = gab ? (o.offre === true || Number(o.offre) > 0 ? 1 : null) : Number(o.offre) > 0 ? Number(o.offre) : null;
  const prixT = gab ? (px ? '{prix}' : '') : px ? fnPrix(px, langue) : '';
  if (!gab && o.offre != null && o.offre !== false && !prixT) return null;     // une offre sans montant sûr : rien
  const nom = fnNomCourt(o.titre);
  const l = fnModeles(langue, !!px, R.ton, nom).map((y) => Object.assign(y, { cle: 'fn:' + langue + ':' + (R.ton === 'poli' && FN_MODELES[langue].vous ? 'v' : 't') + ':' + (px ? 'o' : 's') + ':' + y.k }));
  // `dernier` : la clé du dernier message du compte (jamais lui) ; `recents` : les 6 d'avant, évités tant qu'il en reste.
  const rec = new Set((Array.isArray(o.recents) ? o.recents : []).slice(-6));
  let pool = l.length > 1 ? l.filter((y) => y.cle !== o.dernier) : l;
  if (pool.filter((y) => !rec.has(y.cle)).length >= 3) pool = pool.filter((y) => !rec.has(y.cle));
  if (!pool.length) return null;
  const pick = pool[Math.min(pool.length - 1, Math.floor(Math.max(0, alea()) * pool.length))];
  const pseudo = gab ? '{pseudo}' : /^[\p{L}\p{N}._-]{1,40}$/u.test(String(o.pseudo || '')) ? String(o.pseudo) : '';
  let t = pick.t.replace(/\{prix_offre\}/g, prixT).replace(/\{nom\}/g, nom || '');
  t = pseudo ? (gab ? t : t.replace(/\{pseudo\}/g, pseudo)) : t.replace(/[ \t]*\{pseudo\}/g, '').replace(/ +([,.])/g, '$1').replace(/([¡¿]) +/g, '$1');
  if (R.emoji === 'oui' || (R.emoji === 'rare' && alea() < 0.15)) { const e = ['🙂', '😊'][Math.floor(alea() * 2) % 2]; t = /[.]$/.test(t) ? t.replace(/\.$/, ' ' + e) : t + ' ' + e; }
  if (R.signature) t = t + '\n' + R.signature;
  return { texte: t, cle: pick.cle, langue, nom: nom || '' };
}
// ── L'IA QUI RÉPOND, AVEC SES RÉGLAGES (« Mes messages » → L'IA) : ce qu'elle ne dit JAMAIS (un mot ou une phrase de sa liste dans
//    la réponse ⇒ la conversation est à lui, rien ne part), ce qu'elle dit TOUJOURS (sa phrase ajoutée si la place le permet), la
//    longueur (coupée à la fin d'une phrase, jamais au milieu ; trop court ensuite ⇒ à lui), sa signature. Rend { ok, texte } ou
//    { ok: false, raison } — jamais un texte qu'il n'aurait pas pu écrire.
const fnNorm = (t) => String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, "'").replace(/\s+/g, ' ').trim();
const fnListe = (t) => String(t == null ? '' : t).split(/[,;\n]+/).map(fnNorm).filter((x) => x.length >= 2).slice(0, 20);
function fnIaAppliquer(texte, reglage) {
  const R = reglage && typeof reglage === 'object' ? reglage : {}, ia = R.ia && typeof R.ia === 'object' ? R.ia : {};
  let t = String(texte == null ? '' : texte).trim();
  if (!t) return { ok: false, raison: 'vide' };
  const n = fnNorm(t);
  if (fnListe(ia.jamais).some((w) => n.includes(w))) return { ok: false, raison: 'mm_jamais' };
  const max = Number.isInteger(ia.longueurMax) && ia.longueurMax >= 80 && ia.longueurMax <= 500 ? ia.longueurMax : 300;
  const sig = String(R.signature || '').trim(), place = max - (sig ? sig.length + 1 : 0);
  if (t.length > place) {
    const coupe = t.slice(0, place), fin = Math.max(coupe.lastIndexOf('. '), coupe.lastIndexOf('! '), coupe.lastIndexOf('? '), /[.!?]$/.test(coupe) ? coupe.length - 1 : -1);
    if (fin < 20) return { ok: false, raison: 'mm_longueur' };
    t = coupe.slice(0, fin + 1).trim();
  }
  const tj = String(ia.toujours || '').trim();
  if (tj && !n.includes(fnNorm(tj))) { const avec = t + (/[.!?]$/.test(t) ? ' ' : '. ') + tj; if (avec.length <= place) t = avec; }
  if (sig && !t.endsWith(sig)) t = t + '\n' + sig;
  return { ok: true, texte: t };
}
// Le texte d'un message PAR DÉFAUT de VRM (le lot écrit par VRM, d'avant ou de maintenant) : seul celui-là est remplacé, jamais SES modèles.
function fnEmpreinte(t) { const s = String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z{}_]+/g, ''); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }
// </favoris-naturels-regle>

export { fnIaAppliquer, FN_LANGUES, FN_PAYS, FN_MODELES, fnLangue, fnNomCourt, fnPrix, fnReglage, fnModeles, fnChoisir, fnEmpreinte };
