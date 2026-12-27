// ── LES MOTS QUI ARRÊTENT LE BORDEREAU AUTOMATIQUE (26 déc. 2026) ───────────────────────────────────────────────────
// Julien (26 déc.) : « génération du bordereau automatique dès qu'il y a une vente. Sauf s'il y a un mot négatif » ; « une
// panoplie de mots qui peuvent être interdits […] l'acheteur qui dit pas envoyer avant » ; « fais une liste de 10 000 mots ».
// PUR : `jugerConversation(messages, reglage, { achatLe })` lit les messages de CETTE vente et rend le motif trouvé, ou rien.
// Des RÈGLES compactes (ci-dessous) couvrent plus de 10 000 formulations : scripts/mots-bordereau.cjs écrit la liste entière,
// scripts/audit-bordereau-extension.cjs prouve que chacune arrête et que les phrases ordinaires passent. Empaqueté dans
// l'extension par scripts/recopier-gardes-extension.cjs.
//   · seuls comptent les messages d'APRÈS l'achat et des 48 h d'avant (`@` : après l'achat seulement — « encore disponible ? »
//     avant d'acheter n'est pas un problème) ; un message sans date compte (on ne sait pas : on regarde) ;
//   · majuscules, accents, apostrophes : ignorés ; UNE faute de frappe est acceptée dans un mot de 6 lettres ou plus ;
//   · fausses alertes : une négation juste avant (« pas d'erreur », « n'annulez pas »), « annulé puis racheté », « j'attends » ;
//   · la DATE dite (« pas avant le 3 janvier », « après lundi ») est LUE, jamais devinée : ambiguë, passée, deux dates ⇒ aucune.
// Une règle : des mots séparés par des espaces ; `a/b` = l'un ou l'autre ; `_` = un mot en trop permis à cet endroit.

export const FENETRE_AVANT_MS = 48 * 3600000;
export const FAMILLES_GARDE = Object.freeze(['attendre', 'annuler', 'adresse', 'question', 'mefiance', 'vendeur']);

export const MOTS_GARDE = Object.freeze({
  attendre: {
    fr: ['pas _ envoyer/envoye/envoyez/envoie/expedier/expedie/expediez/poster/deposer avant', 'n/ne envoyez/envoye/envoie/envoies/envoyer/expediez/expedie/postez/poste/deposez/depose pas', 'n/ne envoyez/envoye/envoie/envoies/envoyer/expediez/expedie _ pas avant', 'n/ne pas _ envoyer/envoye/envoyez/expedier/expedie/poster/deposer', 'ne le/les/la envoyez/envoie/postez/poste/expediez/expedie pas', 'pas envoyer', 'pas expedier', 'pas avant le', 'pas avant demain/lundi/mardi/mercredi/jeudi/vendredi/samedi/dimanche', 'pas avant semaine/mois/janvier/fevrier/mars/avril/mai/juin/juillet/aout/septembre/octobre/novembre/decembre', 'pas _ tout suite', 'pas maintenant', 'envoyer/envoyez/envoye/envoie/envoi/expedier/expediez/expedition/poster/postez/deposer/deposez _ apres', 'envoyer/envoyez/envoie/envoi/expedier/expediez/expedition/poster/postez/deposer/deposez _ plus tard', 'attendre', 'attendez', 'attends', 'patienter', 'patientez', 'patiente', 'retarder', 'reporter/repousser/decaler _ envoi/expedition', 'plus tard', 'suis/serai _ absent/absente/absents', 'absent/absente jusqu', 'en vacances', 'en deplacement', 'pas chez moi', 'pas a maison', 'pas maison', 'semaine prochaine', 'mois prochain', 'a partir du', 'je vous/te redis', 'garder/gardez/garde _ colis', 'mettre/mettez/mets cote'],
    en: ['dont/not _ send/ship/post/mail/dispatch', 'send/ship/post/mail/dispatch _ after', 'send/ship/post/mail/dispatch _ later', 'not before', 'please wait', 'can/could you wait', 'wait until/till/before/for/a', 'hold off', 'hold it/onto', 'delay/postpone _ shipping/shipment/sending', 'on holiday/holidays/vacation', 'im/am _ away', 'be away', 'not _ home', 'next week', 'next month', 'later please', 'keep _ parcel'],
    es: ['no _ envies/envie/enviar/enviarlo/mandes/mande/mandar', 'enviar/envia/envie/envialo/enviarlo/mandar/manda _ despues', 'espera/espere/esperar/esperes', 'no antes', 'de vacaciones', 'estoy/estare fuera', 'no estoy/estare _ casa', 'proxima semana', 'semana que viene', 'proximo mes', 'a partir del', 'mas tarde', 'mas adelante', 'te/le aviso', 'retrasar/aplazar _ envio'],
    it: ['non _ spedire/spedisca/spedirlo/inviare/inviarlo/mandare/mandarlo', 'spedire/spedisci/spedisca/spedirlo/inviare/invia/mandare _ dopo', 'aspetta/aspetti/aspettare', 'attendere/attendi', 'non prima', 'in vacanza/ferie', 'sono/saro via/fuori', 'non sono/saro _ casa', 'prossima settimana', 'settimana prossima', 'prossimo mese', 'a partire dal', 'piu tardi', 'ti/le faccio sapere', 'rimandare/ritardare _ spedizione'],
    de: ['nicht _ versenden/verschicken/senden/schicken/abschicken/losschicken', 'nicht vor', 'erst nach/ab/am/nachste/naechste', 'spater/spaeter _ versenden/verschicken/senden/schicken/abschicken', 'warten', 'warte/wartet bitte', 'bitte warte/wartet', 'im urlaub', 'nicht _ zuhause/daheim', 'nicht zu hause', 'bin _ verreist/weg', 'nachste/naechste woche', 'nachsten/naechsten monat', 'ab dem', 'gebe bescheid', 'versand _ verschieben'],
  },
  annuler: {
    fr: ['annuler', 'annulez', 'annule', 'annulee', 'annulation', 'n/ne en veux/veut plus', 'je le/la/les veux plus', 'n/ne veux/veut plus', 'n/ne suis plus interesse/interessee', 'change _ avis', 'erreur', 'suis _ trompe/trompee/tromper', 'mauvais article', 'mauvaise taille', 'trompe/trompee/tromper _ taille/article/couleur', 'taille ne va/convient/correspond pas', 'rembourser', 'remboursement', 'remboursez', 'rembourse'],
    en: ['cancel', 'canceled', 'cancelled', 'canceling', 'cancelling', 'cancellation', 'changed _ mind', 'dont/not want _ anymore', 'no longer want/need/interested', 'mistake', 'by accident', 'accidentally', 'wrong item/size/colour/color', 'refund', 'money back'],
    es: ['cancelar', 'cancela', 'cancele', 'cancelarlo', 'cancelacion', 'anular', 'anula', 'ya no lo/la quiero', 'ya no quiero', 'ya no me interesa', 'cambiado _ idea/opinion', 'error', 'equivoque', 'equivocado', 'equivocada', 'reembolso', 'reembolsar', 'devolver/devuelve _ dinero'],
    it: ['annullare', 'annulla', 'annulli', 'annullamento', 'cancellare', 'non lo/la voglio piu', 'non voglio piu', 'non mi interessa piu', 'cambiato idea', 'errore', 'sbagliato', 'sbagliata', 'rimborso', 'rimborsare', 'rimborsarmi'],
    de: ['stornieren', 'storniere', 'storno', 'stornierung', 'abbrechen', 'will _ nicht mehr', 'mochte/moechte _ nicht mehr', 'kein interesse mehr', 'anders uberlegt/ueberlegt', 'fehler', 'versehentlich', 'aus versehen', 'falscher/falschen artikel', 'falsche grosse/groesse/farbe', 'ruckerstattung/rueckerstattung', 'geld _ zuruck/zurueck'],
  },
  adresse: {
    fr: ['changer/change/changement/changez/modifier/modifie/corriger _ adresse', 'mauvaise adresse', 'nouvelle adresse', 'autre adresse', 'autre point relais/retrait', 'autre relais', 'changer/change/changement/changez/modifier _ relais', 'changer/change/changement/changez/modifier _ point', 'mauvais point', 'mauvais relais', 'relais _ ferme', 'point _ ferme', 'demenage', 'demenagee', 'demenagement'],
    en: ['change/changed/update/edit _ address', 'wrong address', 'new address', 'other/another/different address', 'change/changed/update _ pickup/collection', 'other/another/different/wrong pickup/collection', 'pickup/collection point/shop _ closed', 'moved house', 'just moved'],
    es: ['cambiar/cambio/cambiado/modificar/corregir _ direccion', 'direccion equivocada/incorrecta', 'otra direccion', 'nueva direccion', 'cambiar/cambio/cambiado _ punto', 'otro punto', 'punto _ cerrado', 'he mudado'],
    it: ['cambiare/cambio/cambiato/modificare/correggere _ indirizzo', 'indirizzo sbagliato/errato', 'altro/nuovo indirizzo', 'cambiare/cambio/cambiato _ punto', 'altro punto', 'punto _ chiuso', 'sono trasferito/trasferita'],
    de: ['adresse _ andern/aendern/geandert/geaendert/korrigieren', 'falsche/neue/andere adresse', 'anderer/anderen/andere/falscher paketshop/abholpunkt', 'paketshop/abholpunkt _ geschlossen', 'paketshop/abholpunkt _ andern/aendern', 'umgezogen'],
  },
  question: {
    fr: ['avant envoyer/envoi/envoyez/expedier/expedition/poster/deposer', 'pouvez/peux/pourriez/pourrais vous/tu _ verifier', 'autres photos', 'photo/photos _ avant', '@encore/toujours disponible/dispo', 'regrouper', 'grouper/groupez _ colis/envoi/articles', 'ajouter/ajoutez/ajoute _ article/articles', 'ajouter/ajoutez/ajoute _ colis', 'seul/meme colis', 'seul/meme envoi', 'autre article'],
    en: ['before sending/shipping/posting/dispatching/you', 'can/could you _ check', 'more photos/pictures/pics', 'photo/photos/picture/pictures/pics before', '@still available', 'combine', 'bundle', 'same parcel/package/shipment', 'one/single parcel/package/shipment', 'add another'],
    es: ['antes enviar/enviarlo/mandar/mandarlo', 'puedes/puede/podrias/podria _ comprobar/revisar/mirar', 'mas fotos', '@sigue/esta/todavia disponible', 'juntar', 'agrupar', 'mismo/solo/unico paquete', 'mismo/solo/unico envio', 'anadir otro'],
    it: ['prima spedire/spedirlo/inviare/inviarlo', 'puoi/puo/potresti/potrebbe _ controllare/verificare', 'altre foto', '@ancora disponibile', 'raggruppare', 'stesso/unico/solo pacco', 'aggiungere _ altro'],
    de: ['bevor _ versendest/verschickst/abschickst/schickst/versenden/verschicken', 'vor versand', 'kannst/konnen/koennen/konntest/koenntest/konnten/koennten du/sie _ prufen/pruefen/nachsehen', 'mehr/weitere fotos/bilder', '@noch verfugbar/verfuegbar', 'zusammen verschicken/versenden/schicken', 'einem/gleichen/selben paket', 'noch einen artikel'],
  },
  // Ce que L'ACHETEUR écrit (le vendeur qui rassure n'arrête rien).
  mefiance: {
    fr: ['arnaque', 'arnaqueur', 'arnaquer', 'faux', 'fausse', 'fausses', 'contrefacon', 'contrefait', 'est _ authentique', 'litige', 'signaler', 'plainte', 'reclamation'],
    en: ['scam', 'scammer', 'scammed', 'fake', 'fakes', 'counterfeit', 'replica', 'is _ authentic/genuine', 'dispute', 'report you/this', 'complaint'],
    es: ['estafa', 'estafador', 'falso', 'falsa', 'falsos', 'falsas', 'falsificacion', 'son/es autentico/autentica/autenticas', 'autentico', 'disputa', 'denunciar', 'denuncia', 'reclamacion'],
    it: ['truffa', 'truffatore', 'falso', 'falsa', 'falsi', 'false', 'contraffatto', 'contraffazione', 'e/sono originale/originali/autentico', 'controversia', 'segnalare', 'reclamo'],
    de: ['betrug', 'betruger', 'betrueger', 'gefalscht', 'gefaelscht', 'falschung', 'faelschung', 'fake', 'fakes', 'dich/sie melden', 'beschwerde', 'anzeige erstatten'],
  },
  // Ce que LE VENDEUR a écrit lui-même.
  vendeur: {
    fr: ['peux/pourrai/pourrais/peut plus/pas _ envoyer/expedier/poster/deposer', 'rupture', 'plus disponible/dispo', 'n/ne ai/est plus', 'deja vendu/vendue/vendus/vendues', 'abime', 'abimee', 'abimes', 'abimees', 'casse', 'cassee', 'dechire', 'dechiree', 'tache', 'tachee', 'retrouve plus/pas', 'dois/vais annuler'],
    en: ['cant/cannot _ send/ship/post/mail/dispatch', 'out of stock', 'no longer available', 'not available', 'already sold', 'damaged', 'broken', 'torn', 'stained', 'have to cancel', 'cant find'],
    es: ['no puedo/podre _ enviar/enviarlo/mandar/mandarlo', 'agotado', 'ya no disponible', 'ya _ vendido/vendida', 'danado', 'danada', 'roto', 'rota', 'tengo que cancelar', 'no lo/la encuentro'],
    it: ['non posso/potro _ spedire/spedirlo/inviare/inviarlo', 'esaurito', 'non piu disponibile', 'gia venduto/venduta', 'danneggiato', 'danneggiata', 'rotto', 'rotta', 'devo annullare', 'non lo/la trovo'],
    de: ['kann _ nicht _ versenden/verschicken/schicken/senden/abschicken', 'ausverkauft', 'nicht mehr verfugbar/verfuegbar', 'schon/bereits verkauft', 'beschadigt', 'beschaedigt', 'kaputt', 'muss _ stornieren', 'finde _ nicht'],
  },
});

const VIDES = new Set(['d', 'l', 'de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'mon', 'ma', 'mes', 'votre', 'vos', 'ton', 'ta', 'tes', 'the', 'an', 'my', 'your', 'el', 'mi', 'tu', 'il', 'lo', 'di', 'die', 'der', 'das', 'den', 'dem', 'es', 'svp', 'stp', 'please', 'bitte']);
const NEGATIONS = new Set(['pas', 'rien', 'aucun', 'aucune', 'sans', 'jamais', 'no', 'not', 'without', 'dont', 'never', 'sin', 'ningun', 'ninguna', 'non', 'senza', 'nessun', 'nessuna', 'nicht', 'kein', 'keine', 'keinen', 'ohne', 'nunca', 'nie', 'isnt', 'didnt', 'wont', 'ni']);
const PAS_DE_TROU = new Set(['encore', 'probleme', 'problemes', 'souci', 'soucis', 'grave', 'yet', 'problem', 'worries', 'problema', 'aun', 'ancora', 'noch', 'presse', 'hesitez', 'hesite', 'avez', 'as']);
const plat = (t) => String(t == null ? '' : t).replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/\b(don|can|won|isn|didn)[’'`]t\b/g, '$1t').replace(/\bi[’'`]m\b/g, 'im').replace(/\bdo not\b/g, 'dont').replace(/[’'`´]/g, ' ');
const enMots = (t) => plat(t).split(/[^a-z0-9]+/).filter(Boolean);
// Une faute au plus : une lettre en trop, en moins, changée, ou deux lettres voisines inversées.
function presque(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x.length > 1 && x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const EXACTS = new Set(['combine']);   // « combien » n'est pas une faute de « combine »
const motVaut = (mot, voulu) => mot === voulu || (voulu.length >= 6 && !EXACTS.has(voulu) && mot.length >= 5 && mot[0] === voulu[0] && presque(mot, voulu));
export function lireRegle(x) {
  const apres = String(x).startsWith('@');
  const jetons = String(x).replace(/^@/, '').split(/\s+/).filter(Boolean).map((j) => (j === '_' ? '_' : j.split('/')));
  const plats = jetons.filter((j) => j !== '_').flat();
  return { texte: motLisible(x), apres, jetons, garde: new Set(plats.filter((m) => VIDES.has(m))), nonDedans: plats.some((m) => NEGATIONS.has(m) || m === 'n' || m === 'ne' || m === 'plus' || m === 'mehr') };
}
function suit(mots, i, jetons) {
  let k = i;
  for (let j = 0; j < jetons.length; j++) {
    if (jetons[j] === '_') { if (k < mots.length && !(jetons[j + 1] || []).some((v) => motVaut(mots[k], v)) && !PAS_DE_TROU.has(mots[k])) k++; continue; }
    if (k >= mots.length || !jetons[j].some((v) => motVaut(mots[k], v))) return -1;
    k++;
  }
  return k;
}
const ATTENTE = new Set(['attends', 'attendre', 'esperar', 'espera', 'warten', 'aspettare', 'patiente', 'attendere']);
const AVANT_ATTENTE = new Set(['j', 'je', 'hate', 'can', 'cant', 'a', 'la', 'kaum', 'ich', 'vais', 'puis']);
function trouver(tous, r) {
  // Les mots vides sont retirés des deux côtés, sauf ceux que la règle porte (« ne les envoyez pas »).
  const mots = tous.filter((m) => !VIDES.has(m) || r.garde.has(m));
  for (let i = 0; i < mots.length; i++) {
    const fin = suit(mots, i, r.jetons);
    if (fin < 0) continue;
    if (!r.nonDedans && (mots.slice(Math.max(0, i - 3), i).some((m) => NEGATIONS.has(m)) || ['pas', 'nicht'].includes(mots[fin]))) continue;   // « pas d'erreur », « n'annulez pas »
    if (r.jetons.length === 1 && ATTENTE.has(mots[i]) && AVANT_ATTENTE.has(mots[i - 1])) continue;                                               // « j'attends », « a la espera »
    if (mots[i] === 'plus' && mots[i - 1] === 'a') continue;                                                                                       // « à plus tard »
    return mots.slice(i, fin).join(' ');
  }
  return '';
}

// ── LA DATE DITE ───────────────────────────────────────────────────────────────────────────────────────────────────
const MOIS = [['janvier', 'january', 'enero', 'gennaio', 'januar', 'janv', 'jan'], ['fevrier', 'february', 'febrero', 'febbraio', 'februar', 'fev', 'feb'], ['mars', 'march', 'marzo', 'marz', 'maerz'], ['avril', 'april', 'abril', 'aprile', 'avr'], ['mai', 'may', 'mayo', 'maggio'], ['juin', 'june', 'junio', 'giugno', 'juni'], ['juillet', 'july', 'julio', 'luglio', 'juli', 'juil'], ['aout', 'august', 'agosto', 'aug'], ['septembre', 'september', 'septiembre', 'settembre', 'sept'], ['octobre', 'october', 'octubre', 'ottobre', 'oktober', 'oct', 'okt'], ['novembre', 'november', 'noviembre', 'nov'], ['decembre', 'december', 'diciembre', 'dicembre', 'dezember', 'dec', 'dez']];
const JOURS = [['dimanche', 'sunday', 'domingo', 'domenica', 'sonntag'], ['lundi', 'monday', 'lunes', 'lunedi', 'montag'], ['mardi', 'tuesday', 'martes', 'martedi', 'dienstag'], ['mercredi', 'wednesday', 'miercoles', 'mercoledi', 'mittwoch'], ['jeudi', 'thursday', 'jueves', 'giovedi', 'donnerstag'], ['vendredi', 'friday', 'viernes', 'venerdi', 'freitag'], ['samedi', 'saturday', 'sabado', 'sabato', 'samstag']];
const JOUR_MS = 86400000;
// Un jour de CALENDRIER (déjà celui de Paris), posé à minuit UTC : ses composants, jamais un instant.
const jourEcrit = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
// Rend « AAAA-MM-JJ » ou null. Relative au jour du MESSAGE (heure de Paris), jamais à aujourd'hui.
export function dateDite(texte, at) {
  if (!(Number(at) > 0)) return null;
  const base = new Date(Number(at)).toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' });
  const B = Date.parse(base + 'T00:00:00Z'), an = Number(base.slice(0, 4)), t = plat(texte), mots = enMots(texte), vues = new Set();
  let douteux = false;
  const poser = (a, m, j) => {
    const d = new Date(Date.UTC(a, m, j)); if (d.getUTCMonth() !== m || d.getUTCDate() !== j) return;
    const ecart = (d.getTime() - B) / JOUR_MS; if (ecart < 1 || ecart > 120) { douteux = true; return; }
    vues.add(jourEcrit(d));
  };
  const sansAn = (m, j) => poser(Date.UTC(an, m, j) >= B ? an : an + 1, m, j);
  const jour = (x) => { const r = /^(\d{1,2})(?:er|st|nd|rd|th)?$/.exec(String(x || '')), n = r ? Number(r[1]) : 0; return n >= 1 && n <= 31 ? n : 0; };
  for (let i = 0; i < mots.length; i++) {
    const m = MOIS.findIndex((l) => l.includes(mots[i])); if (m < 0) continue;
    const j = jour(mots[i - 1]) || (['de', 'of'].includes(mots[i - 1]) ? jour(mots[i - 2]) : 0) || jour(mots[i + 1]);
    if (!j) continue;
    const ou = mots.slice(Math.max(0, i - 3), i - 1).findIndex((x) => ['ou', 'or', 'o', 'oder', 'et'].includes(x));
    if (ou >= 0) { douteux = true; continue; }   // « le 3 ou le 5 janvier »
    if (/^20\d\d$/.test(mots[i + 1] || '')) poser(Number(mots[i + 1]), m, j); else sansAn(m, j);
  }
  for (const r of t.matchAll(/(?:^|[^\d/.,])(\d{1,2})\s?[/.]\s?(\d{1,2})(?:\s?[/.]\s?(20\d\d|\d\d))?(?![\d/])/g)) {
    const j = Number(r[1]), m = Number(r[2]) - 1; if (j < 1 || j > 31 || m < 0 || m > 11) continue;
    if (r[3]) poser(Number(r[3].length === 2 ? '20' + r[3] : r[3]), m, j); else sansAn(m, j);
  }
  if (!vues.size && !douteux) {
    const js = [...new Set(mots.map((x) => JOURS.findIndex((l) => l.includes(x))).filter((x) => x >= 0))];
    if (js.length !== 1) return null;
    const n = (js[0] - new Date(B).getUTCDay() + 7) % 7; if (!n) return null;   // écrit ce jour-là : lequel ? on ne sait pas
    return jourEcrit(new Date(B + n * JOUR_MS));
  }
  return vues.size === 1 && !douteux ? [...vues][0] : null;
}

// ── SON RÉGLAGE ────────────────────────────────────────────────────────────────────────────────────────────────────
// { coupees: [famille…], plus: [mot…], moins: [mot…] } — la section `bordereau.garde` de `vinted_bleam` (par compte).
export function reglageGarde(g) {
  const o = g && typeof g === 'object' ? g : {}, l = (x) => (Array.isArray(x) ? x.map(String) : []);
  return { coupees: l(o.coupees).filter((f) => FAMILLES_GARDE.includes(f)), plus: l(o.plus), moins: l(o.moins) };
}
// Une règle en mots lisibles : ce que le panneau montre et ce qu'il retire.
export function motLisible(x) { return String(x).replace(/^@/, '').split(/\s+/).filter((j) => j !== '_').map((j) => j.split('/')[0]).join(' '); }
export const motsDeFamille = (famille, langue) => [...new Set((((MOTS_GARDE[famille] || {})[langue] || (MOTS_GARDE[famille] || {}).fr) || []).map(motLisible))];

// Le même mot, bien écrit, pour l'écran seulement (la comparaison ignore accents et apostrophes).
const BEAUX = {
  'fr': '^n envoyez pas:n’envoyez pas|^n pas envoyer:ne pas envoyer|ne le envoyez:ne l’envoyez|expedier:expédier|avant semaine:avant une semaine|tout suite:tout de suite|apres:après|reporter envoi:reporter l’envoi|jusqu$:jusqu’à|deplacement:déplacement|pas a maison:pas à la maison|pas maison:pas la maison|^a partir:à partir|garder colis:garder le colis|mettre cote:mettre de côté|^annule$:annulé|annulee:annulée|^n en veux:n’en veux|^n veux:ne veux|n suis plus interesse:ne suis plus intéressé|change avis:changé d’avis|suis trompe:me suis trompé|trompe taille:trompé de taille|^rembourse$:remboursé|changer adresse:changer d’adresse|changer relais:changer de relais|changer point:changer de point|relais ferme:relais fermé|point ferme:point fermé|demenagement:déménagement|demenagee:déménagée|demenage$:déménagé|avant envoyer:avant d’envoyer|verifier:vérifier|grouper colis$:grouper les colis|ajouter article:ajouter un article|ajouter colis:ajouter au colis|contrefacon:contrefaçon|reclamation:réclamation|^n ai plus:n’ai plus|deja:déjà|abime:abîmé|casse:cassé|dechire:déchiré|^tache:taché|retrouve plus:ne retrouve plus',
  'en': '^dont:don’t|im away:I’m away|^cant:can’t',
  'es': 'proxima:próxima|proximo:próximo|^mas tarde:más tarde|mas adelante:más adelante|cancelacion:cancelación|equivoque:equivoqué|direccion:dirección|antes enviar:antes de enviar|mas fotos:más fotos|envio:envío|anadir:añadir|falsificacion:falsificación|autentico:auténtico|reclamacion:reclamación|danad:dañad|no estoy casa:no estoy en casa',
  'it': 'piu:più|non sono casa:non sono a casa|prima spedire:prima di spedire|^e originale:è originale|^gia :già ',
  'de': 'spater:später|urlaub:Urlaub|nachste:nächste|mochte:möchte|uberlegt:überlegt|grosse:Größe|ruck:rück|zuruck:zurück|andern:ändern|prufen:prüfen|verfugbar:verfügbar|betruger:Betrüger|falschung:Fälschung|gefalscht:gefälscht|beschadigt:beschädigt|bevor versendest:bevor du versendest|vor versand:vor Versand'
};
const BEAUX_LUS = Object.fromEntries(Object.entries(BEAUX).map(([l, t]) => [l, t.split('|').map((x) => { const i = x.indexOf(':'); return [new RegExp(x.slice(0, i)), x.slice(i + 1)]; })]));
export const motAffiche = (x, langue) => (BEAUX_LUS[langue] || []).reduce((t, [re, v]) => t.replace(re, v), String(x));
const LUES = Object.fromEntries(FAMILLES_GARDE.map((f) => [f, Object.values(MOTS_GARDE[f]).flat().map(lireRegle)]));

// ── LE JUGEMENT ────────────────────────────────────────────────────────────────────────────────────────────────────
// `messages` : [{ deMoi: true|false|null, texte, at }]. Rend null (rien n'arrête) ou
// { famille, mot, texte, qui: 'vendeur'|'acheteur'|'', at, date }. Le message le PLUS RÉCENT qui arrête est rendu.
export function jugerConversation(messages, reglage, { achatLe = 0 } = {}) {
  const R = reglageGarde(reglage), moins = new Set(R.moins.map((x) => enMots(x).join(' ')));
  const familles = FAMILLES_GARDE.filter((f) => !R.coupees.includes(f)).map((f) => ({ f, l: moins.size ? LUES[f].filter((r) => !moins.has(r.texte)) : LUES[f] }));
  // Un mot AJOUTÉ par lui : ses mots à la suite, sans les mots vides ; sa négation éventuelle en fait partie.
  if (R.plus.length) familles.unshift({ f: 'plus', l: R.plus.map((x) => { const m = enMots(x).filter((y) => !VIDES.has(y)); return m.length ? lireRegle(m.join(' ')) : null; }).filter(Boolean) });
  const debut = achatLe ? achatLe - FENETRE_AVANT_MS : 0;
  const tries = (Array.isArray(messages) ? messages : []).filter((m) => m && typeof m.texte === 'string' && m.texte.trim() && !(m.at && m.at < debut)).slice().sort((a, b) => (Number(b.at) || 0) - (Number(a.at) || 0));
  for (const m of tries) {
    const rachete = /\b(rachet|reachet|recommand|recompr|riacquist|ricompr|rebought|bought it again|noch ?mal gekauft|vuelto a comprar)/.test(plat(m.texte));   // « annulé puis racheté »
    const phrases = m.texte.split(/[!?;\n,]+|\.(?!\d)/).map(enMots).filter((x) => x.length);
    for (const { f, l } of familles) {
      if ((f === 'vendeur' && m.deMoi === false) || (f === 'mefiance' && m.deMoi === true) || (f === 'annuler' && rachete)) continue;
      for (const r of l) {
        if (r.apres && achatLe && m.at && m.at < achatLe) continue;
        for (const p of phrases) {
          const mot = trouver(p, r);
          if (mot) return { famille: f, mot, texte: m.texte.replace(/\s+/g, ' ').trim().slice(0, 240), qui: m.deMoi === true ? 'vendeur' : m.deMoi === false ? 'acheteur' : '', at: Number(m.at) || null, date: dateDite(m.texte, m.at) };
        }
      }
    }
  }
  return null;
}
