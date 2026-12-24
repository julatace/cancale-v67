// ════════════════════════════════════════════════════════════════════════════
//  « QUESTIONS FRÉQUENTES » DANS L'ANNONCE eBAY (23 déc. 2026, lot idees-dix) — RÈGLE PURE
// ════════════════════════════════════════════════════════════════════════════
// Julien : « réponses toutes prêtes dans l'annonce ». À partir des questions qu'il a REÇUES (messages eBay), VRM
// propose d'ajouter à la description un court bloc « Questions fréquentes ». Pour N'IMPORTE QUEL article (vêtement, sac,
// montre, chaussures…) : aucune règle propre à un type d'article.
//
// CE QUI NE CHANGE JAMAIS (scripts/audit-faq-annonce.cjs) :
//   · un sujet n'entre que s'il a été DEMANDÉ (repéré par la liste fermée de mots de src/questionsFrequentes.js, sans IA) :
//     au moins une fois sur CETTE annonce, ou au moins `SEUIL_AILLEURS` fois sur ses autres annonces ;
//   · une réponse n'est écrite que si l'ANNONCE la dit (lue chez eBay : état, caractéristiques, offres, délai d'envoi) ;
//     l'info manque ⇒ le sujet n'est pas proposé, c'est DIT (`manque`) — jamais inventée ;
//   · le bloc est délimité (`data-vrm-faq`) : l'ajouter deux fois REMPLACE le précédent, le reste de la description est
//     gardé à l'octet près ;
//   · c'est SON toucher qui l'ajoute (route `faqajouter`, confirmée, relue) ; ce module n'envoie rien.
// La langue du bloc est celle du SITE eBay de l'annonce (les acheteurs de eBay.de lisent l'allemand).
// ════════════════════════════════════════════════════════════════════════════
import { questionsDe } from '../questionsFrequentes.js';

export const SUJETS_FAQ = Object.freeze(['dispo', 'taille', 'mesures', 'etat', 'prix', 'envoi', 'mainpropre']);
export const SEUIL_AILLEURS = 2;
export const LIGNES_MAX = 5;
export const MARQUE = 'data-vrm-faq';
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
// (24 déc., point 35) eBay.be (version française) en français, eBay.at en allemand, eBay.ie en anglais ; eBay.nl : VRM ne parle pas
// néerlandais, l'anglais (lu de tous les acheteurs) plutôt que le français.
export const langueDuMarche = (mk) => ({ EBAY_FR: 'fr', EBAY_DE: 'de', EBAY_IT: 'it', EBAY_ES: 'es', EBAY_GB: 'en', EBAY_US: 'en', EBAY_BE: 'fr', EBAY_AT: 'de', EBAY_IE: 'en', EBAY_NL: 'en' })[String(mk || '')] || 'fr';

// Les sujets demandés. `ici` : textes des questions reçues sur CETTE annonce ; `ailleurs` : sur ses autres annonces.
// Rend [{ sujet, ici, ailleurs }] — seulement les sujets demandés assez, dans l'ordre : le plus demandé d'abord.
export function sujetsDemandes({ ici = [], ailleurs = [] } = {}) {
  const compte = (liste) => { const c = {}; for (const t of Array.isArray(liste) ? liste : []) for (const { sujet } of questionsDe(t)) c[sujet] = (c[sujet] || 0) + 1; return c; };
  const a = compte(ici), b = compte(ailleurs);
  return SUJETS_FAQ.map((s) => ({ sujet: s, ici: a[s] || 0, ailleurs: b[s] || 0 }))
    .filter((x) => x.ici >= 1 || x.ailleurs >= SEUIL_AILLEURS)
    .sort((x, y) => (y.ici * 10 + y.ailleurs) - (x.ici * 10 + x.ailleurs));
}

// Les FAITS de l'annonce, lus chez eBay (GetItem). Tout ce qui ne se lit pas vaut null.
const TAILLE = /^(taille|size|gr(o|ö)(ss|ß)e|taglia|talla|pointure|shoe size|us size|eu size|uk size|tour de doigt|ring size)\b/i;
const MESURE = /(longueur|largeur|hauteur|profondeur|tour de|dimensions?|length|width|height|depth|l(ä|a)nge|breite|h(ö|o)he|lunghezza|larghezza|altezza|largo|ancho|alto|diam(è|e)tre|diameter|durchmesser|diametro|tour de poignet|wrist)/i;
export function faitsAnnonce(item = {}) {
  const sp = Array.isArray(item.specifiques) ? item.specifiques.filter((x) => x && x.nom && x.valeur) : [];
  const n = Number(item.delaiJours);
  return {
    offres: item.offres === true ? true : item.offres === false ? false : null,
    delaiJours: Number.isInteger(n) && n >= 0 && n <= 30 ? n : null,
    etat: String(item.etat || '').trim().slice(0, 80) || null,
    etatDetail: String(item.etatDetail || '').trim().slice(0, 300) || null,
    tailles: sp.filter((x) => TAILLE.test(String(x.nom).trim())).slice(0, 3).map((x) => ({ nom: String(x.nom).slice(0, 40), valeur: String(x.valeur).slice(0, 60) })),
    mesures: sp.filter((x) => MESURE.test(String(x.nom))).slice(0, 4).map((x) => ({ nom: String(x.nom).slice(0, 40), valeur: String(x.valeur).slice(0, 60) })),
    enLigne: item.enLigne === true,
  };
}

// Les mots écrits dans l'annonce (pour l'acheteur, dans la langue du site).
const Q = {
  dispo: { fr: 'Est-ce toujours disponible ?', en: 'Is it still available?', es: '¿Sigue disponible?', it: 'È ancora disponibile?', de: 'Ist es noch verfügbar?' },
  taille: { fr: 'Quelle est la taille ?', en: 'What size is it?', es: '¿Qué talla es?', it: 'Che taglia è?', de: 'Welche Größe?' },
  mesures: { fr: 'Quelles sont les mesures ?', en: 'What are the measurements?', es: '¿Cuáles son las medidas?', it: 'Quali sono le misure?', de: 'Welche Maße?' },
  etat: { fr: 'Dans quel état est l’article ?', en: 'What condition is it in?', es: '¿En qué estado está?', it: 'In che condizioni è?', de: 'In welchem Zustand ist der Artikel?' },
  prix: { fr: 'Le prix est-il négociable ?', en: 'Is the price negotiable?', es: '¿El precio es negociable?', it: 'Il prezzo è trattabile?', de: 'Ist der Preis verhandelbar?' },
  envoi: { fr: 'Quand l’article est-il envoyé ?', en: 'When is it shipped?', es: '¿Cuándo se envía?', it: 'Quando viene spedito?', de: 'Wann wird versendet?' },
  mainpropre: { fr: 'Remise en main propre ?', en: 'Can I collect it in person?', es: '¿Entrega en mano?', it: 'Consegna a mano?', de: 'Persönliche Abholung?' },
};
const R = {
  dispo: { fr: 'Oui, tant que l’annonce est en ligne.', en: 'Yes, as long as the listing is live.', es: 'Sí, mientras el anuncio esté publicado.', it: 'Sì, finché l’inserzione è online.', de: 'Ja, solange das Angebot online ist.' },
  offres: { fr: 'Vous pouvez faire une offre avec « Faire une offre ».', en: 'You can send an offer with “Make offer”.', es: 'Puedes enviar una oferta con «Hacer oferta».', it: 'Puoi inviare un’offerta con «Fai una proposta».', de: 'Sie können über „Preisvorschlag senden“ ein Angebot machen.' },
  envoi: { fr: 'Expédié sous {n} jour(s) ouvré(s) après le paiement.', en: 'Shipped within {n} business day(s) after payment.', es: 'Enviado en {n} día(s) hábil(es) tras el pago.', it: 'Spedito entro {n} giorno/i lavorativo/i dal pagamento.', de: 'Versand innerhalb von {n} Werktag(en) nach Zahlung.' },
  mainpropre: { fr: 'L’achat se fait sur eBay : paiement et livraison protégés par eBay.', en: 'Purchase through eBay: payment and delivery are protected by eBay.', es: 'La compra se hace en eBay: pago y envío protegidos por eBay.', it: 'L’acquisto avviene su eBay: pagamento e consegna protetti da eBay.', de: 'Der Kauf läuft über eBay: Zahlung und Versand sind durch eBay geschützt.' },
  titre: { fr: 'Questions fréquentes', en: 'Frequently asked questions', es: 'Preguntas frecuentes', it: 'Domande frequenti', de: 'Häufige Fragen' },
};
const lg = (l) => (LANGUES.includes(l) ? l : 'fr');
const liste = (xs) => xs.map((x) => `${x.nom} : ${x.valeur}`).join(' · ');

// La réponse d'UN sujet, ou { manque } quand l'annonce ne la dit pas.
export function reponseFaq(sujet, faits, langue = 'fr') {
  const l = lg(langue), f = faits || {};
  if (sujet === 'dispo') return f.enLigne ? { texte: R.dispo[l] } : { manque: 'pas-en-ligne' };
  if (sujet === 'taille') return f.tailles && f.tailles.length ? { texte: liste(f.tailles) } : { manque: 'taille' };
  if (sujet === 'mesures') return f.mesures && f.mesures.length ? { texte: liste(f.mesures) } : { manque: 'mesures' };
  if (sujet === 'etat') return f.etat ? { texte: [f.etat, f.etatDetail].filter(Boolean).join('. ') } : { manque: 'etat' };
  if (sujet === 'prix') return f.offres === true ? { texte: R.offres[l] } : { manque: 'offres' };
  if (sujet === 'envoi') return f.delaiJours != null && f.delaiJours > 0 ? { texte: R.envoi[l].replace('{n}', String(f.delaiJours)) } : { manque: 'delai' };
  if (sujet === 'mainpropre') return { texte: R.mainpropre[l] };
  return { manque: 'sujet' };
}

// Les lignes du bloc : [{ sujet, question, reponse }] (au plus LIGNES_MAX) et les sujets écartés [{ sujet, manque }].
export function lignesFaq({ sujets = [], faits, langue = 'fr', choisis = null } = {}) {
  const l = lg(langue);
  const voulus = Array.isArray(choisis) ? new Set(choisis) : null;
  const lignes = [], manques = [];
  for (const s of sujets) {
    const sujet = s && s.sujet ? s.sujet : s;
    if (!SUJETS_FAQ.includes(sujet) || (voulus && !voulus.has(sujet))) continue;
    const r = reponseFaq(sujet, faits, l);
    if (r.texte) { if (lignes.length < LIGNES_MAX) lignes.push({ sujet, question: Q[sujet][l], reponse: r.texte }); }
    else manques.push({ sujet, manque: r.manque });
  }
  return { lignes, manques };
}

const esc = (t) => String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Le bloc HTML (aucun style imposé : eBay garde la mise en page de la description).
export function htmlFaq(lignes, langue = 'fr') {
  if (!Array.isArray(lignes) || !lignes.length) return '';
  const l = lg(langue);
  return `<div ${MARQUE}="1"><h3>${esc(R.titre[l])}</h3>` + lignes.map((x) => `<p><b>${esc(x.question)}</b><br>${esc(x.reponse)}</p>`).join('') + '</div>';
}
const BLOC = new RegExp(`<div ${MARQUE}="1">[\\s\\S]*?</div>`);
// La description avec le bloc : un bloc déjà posé est REMPLACÉ, sinon ajouté à la fin. Le reste est gardé tel quel.
export function descriptionAvecFaq(description, html) {
  const d = String(description == null ? '' : description);
  if (!html) return d;
  if (BLOC.test(d)) return d.replace(BLOC, () => html);
  return d + (d && !/\n$/.test(d) ? '\n' : '') + html;
}
export const aDejaFaq = (description) => BLOC.test(String(description || ''));
