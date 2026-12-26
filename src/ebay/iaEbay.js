// ════════════════════════════════════════════════════════════════════════════
//  L'IA SUR eBAY — RÈGLES PURES (22 déc. 2026, lot ebay-poli)
// ════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « implémente l'IA dedans : réponse aux messages, offres aux personnes qui regardent, avec les
// planchers ». Validé : le MÊME moteur que Vinted (branche `claude/ia-reponses-22dec`, `src/reponseAcheteur.js` +
// `src/iaContexte.js` + `src/iaMemoire.js`, puis l'IA en ligne `api/_lib/ia-en-ligne.js`), PAS un second moteur.
//
// ⚠️ ÉTAT AU 22 DÉC. : cette branche n'est PAS fusionnée. Ce module est donc le POINT D'ENTRÉE eBay :
//   · il porte ce qui est propre à eBay et ne dépend d'aucun modèle (gardes, faits de la fiche, phrases sûres) ;
//   · `moteurEbay({ ia })` accepte le moteur de la branche quand elle sera là (`proposerReponse` côté app, ou l'IA en
//     ligne côté serveur) ; sans moteur ⇒ les RÈGLES SÛRES seules ; une question que les règles ne savent pas ⇒ à
//     Julien (jamais un silence non dit, jamais un fait inventé).
//   · Tout texte, d'où qu'il vienne (règle ou IA), passe par `filtreSortieEbay` : aucun lien, e-mail, téléphone,
//     paiement hors eBay, aucun nombre qui n'est pas un fait de la fiche ou le montant de la règle.
//   Branchement prévu (une ligne chacun, à la fusion) : `api/_lib/ebay-automatismes.js` `etapeReponsesEbay` passe
//   `ia: iaEnLigneServeur` (offre Tout VRM / Illimité, crédit restant) ; l'app passe `proposerReponse`.
//
// CE QUI NE CHANGE JAMAIS (scripts/audit-ebay-ia.cjs, mutations) :
//   · un LITIGE (retour, remboursement, pas reçu, faux, cassé…) ou une conversation SUSPECTE (lien, e-mail, téléphone,
//     paiement hors eBay) ⇒ AUCUNE réponse automatique : à Julien, raison dite ;
//   · une mesure, un défaut, une matière, une date ne sont dits que s'ils sont ÉCRITS dans la fiche ; sinon à Julien ;
//   · un montant n'est jamais sous le plancher (prix mini, sinon ta règle générale, `plancherEbay`) ; la phrase d'une
//     contre-offre ne dit QUE le montant de la contre-offre ; celle d'une offre aux observateurs, aucun montant (eBay
//     affiche la remise lui-même) ;
//   · jamais Accept ni Decline : la contre-offre reste l'Action « Counter » (api/_lib/ebay-automatismes.js) ;
//   · éteint par défaut (`ia.actif`, src/ebay/automatismes.js).
// ════════════════════════════════════════════════════════════════════════════

export const LANGUES_IA_EBAY = Object.freeze(['fr', 'en', 'es', 'it', 'de']);
export const PROFILS_IA_EBAY = Object.freeze(['cordial', 'bref', 'chaleureux']);
export const MESSAGE_OFFRE_MAX = 300;      // l'offre aux observateurs (eBay accepte 2 000 caractères ; on reste court)
export const PHRASE_CONTRE_MAX = 250;      // `SellerResponse` de RespondToBestOffer : 250 caractères au plus
export const REPONSE_MAX = 600;

const str = (v) => String(v == null ? '' : v).trim();
const langueDe = (l) => (LANGUES_IA_EBAY.includes(str(l).slice(0, 2).toLowerCase()) ? str(l).slice(0, 2).toLowerCase() : 'fr');
const profilDe = (p) => (PROFILS_IA_EBAY.includes(str(p)) ? str(p) : 'cordial');
const sansAccents = (s) => str(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ── LES GARDES ──────────────────────────────────────────────────────────────
// Un litige ou un retour : jamais une réponse automatique (le dossier est à Julien, `src/assistantLitige.js`).
const MOTS_LITIGE = [
  'retour', 'retourner', 'rembours', 'litige', 'reclamation', 'arnaque', 'escroc', 'contrefacon', 'faux', 'fake', 'replica',
  'casse', 'abime', 'defectueu', 'pas recu', 'jamais recu', 'toujours pas recu', 'colis perdu', 'pas conforme', 'non conforme',
  'avocat', 'police', 'plainte', 'signaler', 'annuler', 'annulation',
  'return', 'refund', 'dispute', 'scam', 'counterfeit', 'broken', 'damaged', 'not received', 'never received', 'cancel',
  'devolucion', 'reembolso', 'estafa', 'reso', 'rimborso', 'truffa', 'ruckgabe', 'erstattung', 'betrug', 'storn',
];
export function estLitigeEbay(texte) {
  const t = ' ' + sansAccents(texte).replace(/[^a-z0-9]+/g, ' ') + ' ';
  return MOTS_LITIGE.some((m) => t.includes(' ' + m) );
}
// Suspect : sortir d'eBay (lien, e-mail, téléphone, paiement à côté). On ne répond pas, on ne recopie rien.
const RE_LIEN = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|fr|net|org|io|me|ly)\b)/i;
const RE_EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
const RE_TEL = /(\+\d[\d\s.-]{7,}\d|\b0\d([\s.-]?\d{2}){4}\b)/;
const MOTS_HORS = ['paypal', 'whatsapp', 'telegram', 'virement', 'western union', 'moneygram', 'lydia', 'iban', 'hors ebay', 'en dehors', 'outside ebay', 'bank transfer', 'bizum', 'mandat cash'];
export function estSuspectEbay(texte) {
  const s = str(texte);
  if (RE_LIEN.test(s) || RE_EMAIL.test(s) || RE_TEL.test(s)) return true;
  const t = sansAccents(s);
  return MOTS_HORS.some((m) => t.includes(m));
}

// ── LES FAITS (seulement ce qui est ÉCRIT dans la fiche ou lu chez eBay) ──────
// `fiche` : { titre, marque, taille, couleur, etat, description, delaiJours, enLigne } — un champ vide = pas su.
export function faitsEbay(fiche) {
  const f = fiche && typeof fiche === 'object' ? fiche : {};
  const n = Number(f.delaiJours);
  return {
    titre: str(f.titre).slice(0, 80),
    marque: str(f.marque).slice(0, 40),
    taille: str(f.taille).slice(0, 12),
    couleur: str(f.couleur).slice(0, 30),
    etat: str(f.etat).slice(0, 40),
    delaiJours: Number.isInteger(n) && n >= 0 && n <= 30 ? n : null,
    enLigne: f.enLigne === true ? true : f.enLigne === false ? false : null,
  };
}

// Le type d'une question d'acheteur (le plus prudent d'abord : « mesure » avant « taille »).
export function typeQuestionEbay(texte) {
  const t = sansAccents(texte);
  if (/\b(mesure|cm|centimetre|longueur|largeur|semelle int|insole|length|width|measure|medida|misura|ma(ss|ß)e)\b/.test(t)) return 'mesure';
  if (/\b(dispo|disponible|toujours en vente|encore en vente|still available|available|disponibile|verfugbar)\b/.test(t)) return 'dispo';
  if (/\b(pointure|taille|size|talla|taglia|grosse|grose)\b/.test(t)) return 'taille';
  if (/\b(etat|usure|use|portee?s?|condition|estado|condizione|zustand)\b/.test(t)) return 'etat';
  if (/\b(envoi|expedi|livraison|delai|quand.*(envoy|post)|ship|dispatch|envio|spedizione|versand)\b/.test(t)) return 'envoi';
  if (/\b(prix|baisse|negoc|offre|moins cher|dernier prix|price|lower|discount|precio|prezzo|preis)\b/.test(t)) return 'prix';
  return 'autre';
}

// ── LES PHRASES SÛRES (5 langues, 3 tons) — un fait de la fiche, rien d'autre ──
const SALUT = { fr: 'Bonjour', en: 'Hello', es: 'Hola', it: 'Buongiorno', de: 'Hallo' };
const MERCI = {
  cordial: { fr: 'Merci de votre intérêt.', en: 'Thank you for your interest.', es: 'Gracias por su interés.', it: 'Grazie per l’interesse.', de: 'Danke für Ihr Interesse.' },
  bref: { fr: '', en: '', es: '', it: '', de: '' },
  chaleureux: { fr: 'Merci beaucoup, belle journée !', en: 'Thanks a lot, have a nice day!', es: '¡Muchas gracias, buen día!', it: 'Grazie mille, buona giornata!', de: 'Vielen Dank, schönen Tag!' },
};
const CORPS = {
  dispo: { fr: 'oui, l’article est toujours disponible.', en: 'yes, the item is still available.', es: 'sí, el artículo sigue disponible.', it: 'sì, l’articolo è ancora disponibile.', de: 'ja, der Artikel ist noch verfügbar.' },
  taille: { fr: 'la taille indiquée est : {v}.', en: 'the stated size is: {v}.', es: 'la talla indicada es: {v}.', it: 'la taglia indicata è: {v}.', de: 'die angegebene Größe ist: {v}.' },   // (22 déc. soir) tout article, pas seulement une chaussure
  etat: { fr: 'l’état indiqué est : {v}.', en: 'the stated condition is: {v}.', es: 'el estado indicado es: {v}.', it: 'la condizione indicata è: {v}.', de: 'der angegebene Zustand ist: {v}.' },
  envoi: { fr: 'j’expédie sous {v} jour(s) ouvré(s) après le paiement.', en: 'I ship within {v} business day(s) after payment.', es: 'envío en {v} día(s) hábil(es) tras el pago.', it: 'spedisco entro {v} giorno/i lavorativo/i dal pagamento.', de: 'ich versende innerhalb von {v} Werktag(en) nach Zahlung.' },
};
const phrase = (type, langue, profil, v) => {
  const l = langueDe(langue), p = profilDe(profil);
  const c = CORPS[type][l].replace('{v}', String(v));
  const m = MERCI[p][l];
  return (SALUT[l] + ', ' + c + (m ? ' ' + m : '')).trim();
};

// ── LE FILTRE DE SORTIE (règle ou IA : le même) ────────────────────────────
// Rend le texte gardé, ou null (refusé : il ne part pas, la conversation va à Julien).
// `nombres` : les SEULS nombres permis (faits de la fiche, montant de la règle) ; tout autre nombre ⇒ refus.
export function filtreSortieEbay(texte, { nombres = [], max = REPONSE_MAX } = {}) {
  const s = str(texte).replace(/\s+/g, ' ');
  if (!s || s.length > max) return null;
  if (estSuspectEbay(s)) return null;
  const permis = new Set(nombres.map((n) => String(n).replace(',', '.')).filter(Boolean));
  const lus = (s.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '.'));
  for (const x of lus) { if (!permis.has(x) && !permis.has(String(Number(x)))) return null; }
  return s;
}

// ── LA DÉCISION POUR UN MESSAGE D'ACHETEUR ─────────────────────────────────
// Rend { action: 'repondre', texte, type, par: 'regle' | 'ia' } ou { action: 'vendeur', raison, type }.
// `ia` (facultatif) : async ({ consigne, faits, question, langue, profil }) => texte — le moteur de la branche
// `claude/ia-reponses-22dec` (Chrome côté app, IA en ligne côté serveur). Absent ⇒ règles sûres seules.
export async function decisionMessageEbay({ texte, fiche, langue = 'fr', profil = 'cordial', ia = null } = {}) {
  const q = str(texte);
  if (!q) return { action: 'vendeur', raison: 'vide', type: 'autre' };
  if (estLitigeEbay(q)) return { action: 'vendeur', raison: 'litige', type: 'litige' };
  if (estSuspectEbay(q)) return { action: 'vendeur', raison: 'suspect', type: 'suspect' };
  const f = faitsEbay(fiche);
  const type = typeQuestionEbay(q);
  // Ce qu'aucune fiche ne dit jamais seule : mesures, prix (la négociation passe par l'offre d'eBay) ⇒ à Julien.
  if (type === 'mesure') return { action: 'vendeur', raison: 'mesure-pas-dans-la-fiche', type };
  if (type === 'prix') return { action: 'vendeur', raison: 'prix', type };
  let regle = null, nombres = [];
  if (type === 'dispo' && f.enLigne === true) regle = phrase('dispo', langue, profil);
  if (type === 'taille' && f.taille) { regle = phrase('taille', langue, profil, f.taille); nombres = [f.taille]; }
  if (type === 'etat' && f.etat) { regle = phrase('etat', langue, profil, f.etat); nombres = (f.etat.match(/\d+(?:[.,]\d+)?/g) || []); }
  if (type === 'envoi' && f.delaiJours != null) { regle = phrase('envoi', langue, profil, f.delaiJours); nombres = [f.delaiJours]; }
  if (typeof ia === 'function' && type !== 'autre') {
    try {
      const r = await ia({ consigne: 'eBay : réponds seulement avec ces faits, sans rien ajouter.', faits: f, question: q.slice(0, 1000), langue: langueDe(langue), profil: profilDe(profil) });
      const permis = [f.taille, f.delaiJours, ...(f.etat.match(/\d+(?:[.,]\d+)?/g) || [])].filter((x) => x != null && x !== '');
      const g = filtreSortieEbay(r, { nombres: permis });
      if (g && regle) return { action: 'repondre', texte: g, type, par: 'ia' };
    } catch (_) { /* l'IA muette : la règle sûre, sinon Julien */ }
  }
  if (!regle) return { action: 'vendeur', raison: type === 'autre' ? 'question-inconnue' : 'fait-pas-dans-la-fiche', type };
  const g = filtreSortieEbay(regle, { nombres });
  return g ? { action: 'repondre', texte: g, type, par: 'regle' } : { action: 'vendeur', raison: 'filtre', type };
}

// ── LA PHRASE D'UNE CONTRE-OFFRE (SellerResponse) ──────────────────────────
// Le montant DIT est celui de la contre-offre, qui est déjà ≥ plancher (vérifié par l'appelant ET ici).
const CONTRE = {
  palier: { fr: 'Je peux vous la laisser à {m}.', en: 'I can let it go for {m}.', es: 'Puedo dejárselo en {m}.', it: 'Posso lasciarlo a {m}.', de: 'Ich kann ihn Ihnen für {m} lassen.' },
  finale: { fr: 'Je peux descendre à {m}, ce sera mon minimum.', en: 'I can go down to {m}, that will be my minimum.', es: 'Puedo bajar a {m}, será mi mínimo.', it: 'Posso scendere a {m}, sarà il mio minimo.', de: 'Ich kann auf {m} runtergehen, das ist mein Minimum.' },
};
// (24 déc., ebay-finitions2, point 26) Le symbole de la DEVISE de l'offre (« £90 » pour l'acheteur d'eBay.co.uk) : euros et
// livres seulement ; une autre devise ⇒ aucune phrase (jamais un montant faux à ses yeux).
const SYMBOLE = { EUR: '€', GBP: '£' };
const montantTexte = (c, l, devise = 'EUR') => { const e = c / 100; const t = Number.isInteger(e) ? String(e) : e.toFixed(2); const sy = SYMBOLE[devise]; return (l === 'en' ? sy + t : (l === 'fr' || l === 'de' || l === 'es' || l === 'it' ? t.replace('.', ',') + ' ' + sy : t + ' ' + sy)); };
export function phraseContreOffre({ contreC, plancherC, finale = false, langue = 'fr', profil = 'cordial', devise = 'EUR' } = {}) {
  if (!(Number.isInteger(contreC) && contreC > 0 && Number.isInteger(plancherC) && plancherC > 0 && contreC >= plancherC)) return '';
  if (!SYMBOLE[devise]) return '';
  const l = langueDe(langue);
  const s = (SALUT[l] + ', ' + CONTRE[finale ? 'finale' : 'palier'][l].replace('{m}', montantTexte(contreC, l, devise)) + (profilDe(profil) === 'chaleureux' ? ' ' + MERCI.chaleureux[l] : '')).trim();
  const e = contreC / 100;
  return filtreSortieEbay(s, { nombres: [Number.isInteger(e) ? String(e) : e.toFixed(2)], max: PHRASE_CONTRE_MAX }) || '';
}

// ── LE MESSAGE D'UNE OFFRE AUX OBSERVATEURS ───────────────────────────────
// Aucun montant (eBay affiche lui-même le prix remisé) : rien à inventer, rien à contredire.
const OFFRE = {
  cordial: { fr: 'Vous suivez cet article : je vous fais une offre, valable 48 h.', en: 'You are watching this item: here is an offer, valid for 48 h.', es: 'Sigue este artículo: le hago una oferta, válida 48 h.', it: 'Segui questo articolo: ti faccio un’offerta, valida 48 h.', de: 'Sie beobachten diesen Artikel: hier ein Angebot, 48 Std. gültig.' },
  bref: { fr: 'Une offre pour vous, valable 48 h.', en: 'An offer for you, valid 48 h.', es: 'Una oferta para usted, válida 48 h.', it: 'Un’offerta per te, valida 48 h.', de: 'Ein Angebot für Sie, 48 Std. gültig.' },
  chaleureux: { fr: 'Merci de suivre cet article ! Je vous fais une offre, valable 48 h.', en: 'Thanks for watching this item! Here is an offer, valid 48 h.', es: '¡Gracias por seguir este artículo! Le hago una oferta, válida 48 h.', it: 'Grazie per seguire questo articolo! Ti faccio un’offerta, valida 48 h.', de: 'Danke fürs Beobachten! Hier ein Angebot, 48 Std. gültig.' },
};
export function messageOffreObservateurs({ langue = 'fr', profil = 'cordial', dureeHeures = 48 } = {}) {
  const l = langueDe(langue), p = profilDe(profil);
  const s = OFFRE[p][l].replace('48', String(dureeHeures));
  return filtreSortieEbay(s, { nombres: [String(dureeHeures)], max: MESSAGE_OFFRE_MAX }) || '';
}

// ── LE MOTEUR (point d'entrée unique, app et serveur) ──────────────────────
// `ia` : le moteur de la branche `claude/ia-reponses-22dec` quand il est fusionné ; sinon null (règles sûres).
export function moteurEbay({ ia = null } = {}) {
  return {
    sorte: typeof ia === 'function' ? 'ia' : 'regles',
    repondre: (o) => decisionMessageEbay({ ...o, ia: typeof ia === 'function' ? ia : null }),
    contre: phraseContreOffre,
    offre: messageOffreObservateurs,
  };
}
