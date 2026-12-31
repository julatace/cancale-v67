// ── LES MOTS DE LA RÈGLE DES OFFRES (26 déc.) : la consigne envoyée au modèle, le vocabulaire comparé à ce qui est écrit, les messages
// écrits dans la langue de l'ACHETEUR. Jamais l'interface. La règle : src/regleOffres.js. Le bloc est recopié TEL QUEL dans
// vinted-sync-extension/background.js (node scripts/audit-regle-offres.cjs --recopie).
import { raEuros } from '../reponseAcheteur.js';
// <regle-offres-mots>
// Tutoiement ou vouvoiement de l'acheteur.
const RO_VOUS = /\b(vous|votre|vos|usted|ustedes|lei|sie|ihnen|ihr)\b/i, RO_TU = /\b(tu|te|toi|ton|ta|tes|tuo|tua|ti|du|dir|dich|dein\w*)\b|\bt['’]/i;
// Ce qu'une réponse n'a jamais le droit de dire : que le prix est un plancher, d'autres acheteurs, une urgence (rien de tout ça n'est su).
const RO_INTERDITS = {
  plancher: ['prix plancher', 'plancher', 'minimum', 'mini', 'prix mini', 'dernier prix', 'en dessous de', 'peux pas descendre plus', 'plus bas que', 'floor', 'lowest', 'final price', 'my limit', 'minimo', 'ultimo precio', 'ultimo prezzo', 'mindestpreis', 'minimal', 'letzter preis', 'untergrenze', 'limite'],
  acheteurs: ['autre acheteur', 'autres acheteurs', 'autres personnes', 'autre personne', 'plusieurs personnes', 'd autres interesses', 'beaucoup de demandes', 'other buyers', 'other people', 'someone else', 'otros compradores', 'otras personas', 'altri acquirenti', 'altre persone', 'andere kaufer', 'andere interessenten'],
  urgence: ['depeche*', 'vite', 'derniere chance', 'aujourd hui seulement', 'hurry', 'last chance', 'only today', 'date prisa', 'ultima oportunidad', 'affrettati', 'ultima occasione', 'beeil*', 'letzte chance'],
};
const RO_LANGUE_NOM = { fr: 'French', en: 'English', es: 'Spanish', it: 'Italian', de: 'German' };
function roConsigne(langue, registre) {
  return 'You write on behalf of a private seller on Vinted, to one buyer, in ' + (RO_LANGUE_NOM[langue] || 'French') + '. ' + (registre === 'vous' ? 'Address the buyer FORMALLY (vous / usted / Lei / Sie). ' : registre === 'tu' ? 'Address the buyer INFORMALLY (tu / du). ' : 'Friendly, simple tone. ')
    + 'Two or three short sentences, natural, fitted to THIS item (name what it is: shoes, coat, bag…) and to what THIS person wrote. ABSOLUTE RULES: the price is decided, never change it, never write another amount; never say there is a minimum, a limit or a final price; '
    + 'use ONLY the facts given: never invent a condition, a measurement, a delay, other buyers or urgency; no link, no contact outside Vinted. Answer STRICTLY with {"texte":"…"}.';
}
function roPrompt({ quoi, montantC, contexte, pseudo, deja } = {}) {
  const m = raEuros(montantC);
  const faire = quoi === 'accept' ? 'You have just ACCEPTED their offer' + (m ? ' of ' + m : '') + '. Tell them so and thank them. Promise no shipping time.'
    : quoi === 'contre' ? 'Their offer is too low for you. Say so politely and propose ' + m + ' (this Vinted offer is being sent to them). Write the amount EXACTLY "' + m + '". Do not repeat their amount.'
      : 'Their offer is too low: decline politely, without any amount, and leave the door open.';
  const ev = (Array.isArray(deja) ? deja : []).slice(-5).map((t) => String(t).slice(0, 160));
  return String(contexte || '').slice(0, 4000) + '\nBuyer username: ' + JSON.stringify(String(pseudo || '').slice(0, 40)) + '\nWhat you must do: ' + faire + (ev.length ? '\nDo NOT reuse these already-sent wordings: ' + JSON.stringify(ev) : '');
}
// LE MESSAGE DE SECOURS d'une contre-offre quand l'IA n'a rien donné de sûr et qu'il n'a écrit aucun message : une phrase, son registre.
const RO_SECOURS = {
  fr: { tu: 'Merci pour ton offre, mais c’est un peu bas pour moi. Je te propose {prix}.', vous: 'Merci pour votre offre, mais c’est un peu bas pour moi. Je vous propose {prix}.' },
  en: { tu: 'Thanks for your offer, but it’s a bit low for me. I can do {prix}.' },
  es: { tu: 'Gracias por tu oferta, pero es un poco baja para mí. Te propongo {prix}.', vous: 'Gracias por su oferta, pero es un poco baja para mí. Le propongo {prix}.' },
  it: { tu: 'Grazie per la tua offerta, ma è un po’ bassa per me. Ti propongo {prix}.', vous: 'Grazie per la sua offerta, ma è un po’ bassa per me. Le propongo {prix}.' },
  de: { tu: 'Danke für dein Angebot, aber das ist mir etwas zu niedrig. Ich schlage dir {prix} vor.', vous: 'Danke für Ihr Angebot, aber das ist mir etwas zu niedrig. Ich schlage Ihnen {prix} vor.' },
};
// (30 déc.) Il a seulement DEMANDÉ une réduction (« Mi fai uno sconto? », « What’s your lowest price? ») : aucune offre n'existe, la phrase de
//   secours ne le remercie JAMAIS « pour son offre » ni ne la trouve « basse » — elle propose le prix, c'est tout.
const RO_SECOURS_QUESTION = {
  fr: { tu: 'Je peux te le proposer à {prix}.', vous: 'Je peux vous le proposer à {prix}.' },
  en: { tu: 'I can offer it to you at {prix}.' },
  es: { tu: 'Te lo puedo dejar en {prix}.', vous: 'Se lo puedo dejar en {prix}.' },
  it: { tu: 'Te lo posso lasciare a {prix}.', vous: 'Glielo posso lasciare a {prix}.' },
  de: { tu: 'Ich kann es dir für {prix} anbieten.', vous: 'Ich kann es Ihnen für {prix} anbieten.' },
};
// </regle-offres-mots>
export { RO_VOUS, RO_TU, RO_INTERDITS, RO_SECOURS, RO_SECOURS_QUESTION, roConsigne, roPrompt };
