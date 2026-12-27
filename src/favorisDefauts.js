// ═══════════════════════════════════════════════════════════════════════════
// 5.455.7 (Julien, 27 nov. 23:10 : « entre les différents utilisateurs, on ne doit pas pouvoir voir une même template d'un
// utilisateur à l'autre ») — LES MESSAGES PAR DÉFAUT, UNIQUES À CHAQUE COMPTE VRM
// ═══════════════════════════════════════════════════════════════════════════
// Avant : un vendeur qui n'avait rien écrit recevait LE message par défaut (`MESSAGE_PAR_DEFAUT`), le même pour tous.
// Désormais : une banque de morceaux (salutation × entrée × corps × offre × détail × fin × ponctuation), 5 langues ; chaque
// compte VRM reçoit SON jeu de 3 versions, tiré d'une GRAINE dérivée de son identifiant (empreinte FNV-1a sur 64 bits,
// jamais l'identifiant en clair dans un texte ni un journal) : le même compte a toujours le même jeu, deux comptes n'ont pas
// le même. Ses propres versions gagnent toujours (ce module ne sert que quand il n'a RIEN écrit). Aucune variable : rien qui
// dépende d'une donnée pas sue. Chaque version ANNONCE l'offre (« offre ») : l'offre part avant le message (règle d'avant).
// Règle PURE (aucune lecture, aucun envoi), recopiée dans l'extension par le bloc <gardes-app>.
const BANQUE = {
  fr: {
    avant: ['Pour information', 'À noter', 'Bonne nouvelle', 'Petite précision', 'Je précise', 'Bon à savoir', 'Une précision', 'Pour votre information'],
    salut: ['Bonjour', 'Bonjour à vous'],
    entree: ['merci pour votre favori', 'merci d’avoir ajouté mon article à vos favoris', 'j’ai bien vu votre favori', 'merci de l’intérêt porté à mon article', 'je vois que mon article vous intéresse', 'merci pour votre intérêt', 'merci d’avoir remarqué mon annonce', 'ravi que mon article vous plaise', 'votre favori m’a fait plaisir', 'mon article semble vous plaire', 'merci d’avoir aimé mon annonce', 'je vous remercie pour votre favori', 'merci de suivre mon annonce', 'c’est gentil d’avoir aimé mon annonce'],
    corps: ['il est toujours disponible', 'il est encore en vente', 'il est prêt à être envoyé', 'je peux l’envoyer rapidement', 'il est soigneusement emballé avant l’envoi', 'je l’expédie rapidement après l’achat', 'toutes les photos sont dans l’annonce', 'la description est complète', 'l’envoi est rapide et soigné', 'il est disponible tout de suite', 'les photos montrent bien son état', 'je peux l’expédier très vite', 'il est conforme aux photos', 'il partira bien protégé', 'il est conforme à la description'],
    offre: ['je vous ai fait une offre', 'je vous propose une offre', 'je vous ai envoyé une offre', 'une offre vous attend', 'je vous ai préparé une offre', 'je viens de vous envoyer une offre', 'je vous fais une offre', 'vous trouverez une offre'],
    detail: ['dans la conversation', 'sur cet article', 'pour cet article', 'juste au-dessus', 'à votre attention', 'valable un moment'],
    fin: ['bonne journée', 'belle journée', 'bonne journée à vous', 'à bientôt', 'merci et bonne journée', 'au plaisir de vous répondre', 'bien à vous', 'je reste à votre disposition', 'merci encore', 'cordialement', 'à votre service', 'très bonne journée'],
    ponct: ['.', ' !'],
  },
  en: {
    avant: ['For information', 'Please note', 'Good to know', 'Good news', 'A quick note', 'One more thing', 'For your information', 'Note'],
    salut: ['Hello', 'Good day', 'Hello there'],
    entree: ['thank you for liking my item', 'thank you for your interest', 'I saw that you liked my item', 'thank you for adding it to your favourites', 'I am glad you like the item', 'thank you for noticing my listing', 'I see my item interests you', 'thanks for liking my listing'],
    corps: ['it is still available', 'it is ready to ship', 'I can send it quickly', 'it is carefully packed', 'all the photos are in the listing', 'it ships soon after purchase', 'it is still for sale', 'I am happy to answer any question'],
    offre: ['I made you an offer', 'here is an offer for you', 'I sent you an offer', 'an offer is waiting for you', 'I prepared an offer for you', 'I just sent you an offer', 'there is an offer for you', 'I am sending you an offer'],
    detail: ['on this item', 'in the chat', 'right above', 'for a while', 'for this item', 'if you are interested'],
    fin: ['have a nice day', 'kind regards', 'thank you again', 'have a good day', 'best regards', 'I remain available', 'many thanks', 'all the best'],
    ponct: ['.', ' !'],
  },
  es: {
    avant: ['Buena noticia', 'Para su información', 'Un detalle', 'Nota', 'Dato útil', 'Una precisión', 'Información', 'Importante'],
    salut: ['Hola', 'Buenos días', 'Saludos'],
    entree: ['gracias por su favorito', 'gracias por su interés', 'he visto su favorito', 'gracias por fijarse en mi artículo', 'me alegra que le guste el artículo', 'veo que le interesa mi artículo', 'gracias por añadirlo a favoritos', 'mi anuncio parece gustarle'],
    corps: ['sigue disponible', 'está listo para enviar', 'puedo enviarlo rápido', 'va bien embalado', 'todas las fotos están en el anuncio', 'lo envío pronto tras la compra', 'sigue a la venta', 'respondo con gusto a sus preguntas'],
    offre: ['le hice una oferta', 'le propongo una oferta', 'le he enviado una oferta', 'una oferta le espera', 'le preparé una oferta', 'acabo de enviarle una oferta', 'hay una oferta para usted', 'le envío una oferta'],
    detail: ['en el chat', 'por este artículo', 'justo arriba', 'por un tiempo', 'para este artículo', 'si le interesa'],
    fin: ['buen día', 'un saludo', 'gracias de nuevo', 'que tenga un buen día', 'quedo a su disposición', 'hasta pronto', 'saludos cordiales', 'muchas gracias'],
    ponct: ['.', ' !'],
  },
  it: {
    avant: ['Per informazione', 'Da notare', 'Buona notizia', 'Una precisazione', 'Buono a sapersi', 'Nota', 'Informazione utile', 'Un dettaglio'],
    salut: ['Buongiorno', 'Salve'],
    entree: ['grazie per il preferito', 'grazie per il suo interesse', 'ho visto il suo preferito', 'grazie per aver notato il mio annuncio', 'sono contento che l’articolo le piaccia', 'vedo che il mio articolo le interessa', 'grazie per averlo aggiunto ai preferiti', 'il mio annuncio sembra piacerle'],
    corps: ['è ancora disponibile', 'è pronto per la spedizione', 'posso spedirlo in fretta', 'è imballato con cura', 'tutte le foto sono nell’annuncio', 'spedisco subito dopo l’acquisto', 'è ancora in vendita', 'rispondo volentieri alle domande'],
    offre: ['le ho fatto un’offerta', 'le propongo un’offerta', 'le ho inviato un’offerta', 'un’offerta la aspetta', 'le ho preparato un’offerta', 'le ho appena inviato un’offerta', 'c’è un’offerta per lei', 'le invio un’offerta'],
    detail: ['nella chat', 'per questo articolo', 'qui sopra', 'per un po’', 'sull’articolo', 'se le interessa'],
    fin: ['buona giornata', 'un saluto', 'grazie ancora', 'a presto', 'resto a disposizione', 'cordiali saluti', 'molte grazie', 'buona giornata a lei'],
    ponct: ['.', ' !'],
  },
  de: {
    avant: ['Zur Information', 'Gute Nachricht', 'Kurz zur Info', 'Ein Hinweis', 'Gut zu wissen', 'Hinweis', 'Zu Ihrer Information', 'Noch etwas'],
    salut: ['Guten Tag', 'Hallo'],
    entree: ['danke für Ihr Interesse', 'vielen Dank für Ihren Favoriten', 'ich habe Ihren Favoriten gesehen', 'schön, dass Ihnen der Artikel gefällt', 'danke, dass Sie meinen Artikel gemerkt haben', 'mein Artikel scheint Ihnen zu gefallen', 'danke für Ihren Favoriten', 'ich sehe, dass mein Artikel Sie interessiert'],
    corps: ['er ist noch verfügbar', 'er ist versandbereit', 'ich kann ihn schnell verschicken', 'er wird sorgfältig verpackt', 'alle Fotos sind in der Anzeige', 'ich verschicke gleich nach dem Kauf', 'er ist noch zu haben', 'ich beantworte gern Ihre Fragen'],
    offre: ['ich habe Ihnen ein Angebot gemacht', 'ich schlage Ihnen ein Angebot vor', 'ich habe Ihnen ein Angebot geschickt', 'ein Angebot wartet auf Sie', 'ich habe Ihnen ein Angebot vorbereitet', 'ich habe Ihnen gerade ein Angebot geschickt', 'es gibt ein Angebot für Sie', 'ich schicke Ihnen ein Angebot'],
    detail: ['im Chat', 'für diesen Artikel', 'gleich oben', 'für eine Weile', 'zum Artikel', 'falls es Sie interessiert'],
    fin: ['einen schönen Tag', 'freundliche Grüße', 'nochmals danke', 'bis bald', 'ich bin gern für Sie da', 'beste Grüße', 'vielen Dank', 'einen schönen Tag noch'],
    ponct: ['.', ' !'],
  },
};
export const LANGUES_DEFAUTS_FAVORIS = Object.freeze(Object.keys(BANQUE));
// Empreinte FNV-1a 64 bits (BigInt) de « vrm-favoris:{id} » : la graine ; l'identifiant n'est jamais rendu.
export function graineFavoris(idCompteVrm) {
  let h = 0xcbf29ce484222325n; const p = 0x100000001b3n, m = 0xffffffffffffffffn;
  for (const c of 'vrm-favoris:' + String(idCompteVrm == null ? '' : idCompteVrm)) { h ^= BigInt(c.codePointAt(0)); h = (h * p) & m; }
  // Brassage final (fmix64) : les bits bas d'un FNV ne dépendent que des bits bas — sans lui, deux identifiants voisins
  //    tombaient sur le même 1er message (mesuré : 1 collision sur 1 000).
  h ^= h >> 33n; h = (h * 0xff51afd7ed558ccdn) & m; h ^= h >> 33n; h = (h * 0xc4ceb9fe1a85ec53n) & m; h ^= h >> 33n;
  return h;
}
const PARTS = ['salut', 'entree', 'corps', 'avant', 'offre', 'detail', 'fin', 'ponct'];
function phraseDe(b, idx, langue) {
  const [s, e, c, a, o, d, f, p0] = PARTS.map((k, i) => b[k][idx[i]]);
  const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const fr = langue === 'fr', p = !fr && p0 === ' !' ? '!' : p0;   // l'espace avant « ! » : en français seulement
  const tete = p0 === '.' ? `${s}, ${e}` : `${s}${fr ? ' !' : '!'} ${maj(e)}`;
  const o2 = langue === 'de' || /^I /.test(o) ? o : o.replace(/^./, (x) => x.toLowerCase());   // l'allemand et le « I » anglais gardent leur majuscule
  return `${tete}. ${maj(c)}. ${a}${fr ? ' :' : ':'} ${o2} ${d}. ${maj(f)}${p}`.replace(/\s+/g, ' ').trim();
}
// (salutation × entrée × corps × liaison × offre × détail × fin × ponctuation : des dizaines de millions de 1ers messages par langue)
// Le jeu de N versions (3 par défaut) de CE compte, dans cette langue : chaque version tire chaque morceau de la graine
// (un pas différent par version, jamais deux fois le même morceau d'entrée ni d'offre dans le jeu).
export function defautsFavorisUniques(idCompteVrm, langue = 'fr', n = 3) {
  const b = BANQUE[langue] || BANQUE.fr;
  let g = graineFavoris(String(idCompteVrm) + (langue && langue !== 'fr' ? ':' + langue : ''));   // une graine par langue : des tirages indépendants
  const tirer = (k) => { const t = BigInt(b[k].length); const r = Number(g % t); g = g / t; if (g < 1000n) g = graineFavoris(String(g) + ':' + k); return r; };
  const out = [], vus = { entree: new Set(), offre: new Set() };
  for (let v = 0; v < n; v++) {
    const idx = PARTS.map((k) => { let i = tirer(k); if (vus[k]) { let tours = 0; while (vus[k].has(i) && tours++ < b[k].length) i = (i + 1) % b[k].length; vus[k].add(i); } return i; });
    out.push(phraseDe(b, idx, BANQUE[langue] ? langue : 'fr'));
  }
  return out;
}

// ══ 5.534 (décision du 4 déc., coordination : « Julien ne doit rien avoir à régler ») — LES VERSIONS SANS OFFRE ══════════
// Sur la page de la DEMANDE de Vinted (`want_it/new`), le message part AVANT l'offre (pas de conversation avant lui) : un
// texte qui annonce l'offre partirait seul si elle ne suivait pas. Ces versions-là ne parlent PAS de l'offre (même ton, mêmes
// morceaux, sans « offre » ni « détail ») ; elles servent seulement là, quand aucune de SES versions n'est sans offre.
// Chaque version est relue par `ANNONCE_OFFRE` (la même règle que l'extension, `annonceOffreFavori`) : jamais un mot d'offre.
const PLUS = {
  fr: ['n’hésitez pas si vous avez une question', 'je peux vous envoyer d’autres photos', 'je réponds volontiers à vos questions', 'je peux vous donner les mesures', 'je peux vous donner plus de détails', 'je suis disponible pour toute question', 'je vous réponds rapidement', 'vous pouvez me demander d’autres photos'],
  en: ['please feel free to ask any question', 'I can send more photos', 'I reply quickly to questions', 'I can give you the measurements', 'I can give you more details', 'I am available for any question', 'you can ask me for other photos', 'I ship as soon as possible'],
  es: ['no dude en preguntarme', 'puedo enviarle más fotos', 'respondo rápido a sus preguntas', 'puedo darle las medidas', 'puedo darle más detalles', 'estoy disponible para cualquier pregunta', 'puede pedirme otras fotos', 'lo envío lo antes posible'],
  it: ['non esiti a scrivermi', 'posso inviarle altre foto', 'rispondo in fretta alle domande', 'posso darle le misure', 'posso darle altri dettagli', 'sono disponibile per ogni domanda', 'può chiedermi altre foto', 'spedisco il prima possibile'],
  de: ['fragen Sie gern', 'ich kann Ihnen mehr Fotos schicken', 'ich antworte schnell auf Fragen', 'ich kann Ihnen die Maße geben', 'ich kann Ihnen mehr Details geben', 'ich bin für jede Frage da', 'Sie können nach weiteren Fotos fragen', 'ich verschicke so schnell wie möglich'],
};
// La même règle que l'extension (`annonceOffreFavori`, background.js) : un mot d'offre ou de réduction, dans les 5 langues.
export const ANNONCE_OFFRE = /\{prix\}|\{prix_offre\}|\boffr|\boffer|\boferta|\bangebot|\br[ée]duc|\bremise\b|\bdiscount\b|\bsconto\b|\brabatt|\bdescuento\b/i;
const PARTS_SANS = ['salut', 'entree', 'corps', 'avant', 'fin', 'ponct'];
export function defautsFavorisSansOffre(idCompteVrm, langue = 'fr', n = 3) {
  const L = BANQUE[langue] ? langue : 'fr', b = BANQUE[L], pl = PLUS[L];
  let g = graineFavoris(String(idCompteVrm) + ':sans-offre' + (L !== 'fr' ? ':' + L : ''));
  const tirer = (t0) => { const t = BigInt(t0); const r = Number(g % t); g = g / t; if (g < 1000n) g = graineFavoris(String(g) + ':s'); return r; };
  const maj = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  const out = [], vus = new Set();
  for (let essai = 0; out.length < n && essai < n * 20; essai++) {
    const [s, e, c, a, f, p0] = PARTS_SANS.map((k) => b[k][tirer(b[k].length)]);
    let iP = tirer(pl.length); for (let k = 0; vus.has(iP) && k < pl.length; k++) iP = (iP + 1) % pl.length;
    const fr = L === 'fr', p = !fr && p0 === ' !' ? '!' : p0;
    const tete = p0 === '.' ? `${s}, ${e}` : `${s}${fr ? ' !' : '!'} ${maj(e)}`;
    const plus = L === 'de' || /^I /.test(pl[iP]) ? pl[iP] : pl[iP].replace(/^./, (x) => x.toLowerCase());
    const t = `${tete}. ${maj(c)}. ${a}${fr ? ' :' : ':'} ${plus}. ${maj(f)}${p}`.replace(/\s+/g, ' ').trim();
    if (ANNONCE_OFFRE.test(t) || out.includes(t)) continue;
    vus.add(iP); out.push(t);
  }
  return out;
}
