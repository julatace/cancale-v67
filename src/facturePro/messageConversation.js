// ════════════════════════════════════════════════════════════════════════════
//  LE MESSAGE DE LA FACTURE DANS LA CONVERSATION (29 nov., lot factures-acheteur-2)
// ════════════════════════════════════════════════════════════════════════════
// Julien (29 nov., « Fait tout ») : le texte du message est RÉGLABLE dans « Ma facture », et l'envoi automatique
// peut aussi poser le lien dans la conversation de la vente (réglage ÉTEINT par défaut).
// Module PUR (aucun réseau, aucun DOM) : l'app (Ma facture, la feuille de la vente), le serveur (envoi automatique,
// message eBay — api/_lib/facture-conversation.js, api/_lib/facture-ebay-message.js) et les audits l'exécutent. UN texte :
// le même modèle sert à l'app, au panneau de l'extension et à l'envoi automatique.
//
// ── LES VARIABLES (seulement celles que VRM sait remplir pour CHAQUE pièce émise) ─────────────
//   {prenom}   le prénom PROUVÉ de l'acheteur (le nom de la facture, premier mot) — vide ⇒ retiré avec son espace ;
//   {numero}   le n° de la pièce (FA-2026-0042) ;
//   {document} « la facture » / « l’avoir » dans la langue du texte ;
//   {lien}     le lien signé (https://vrm.center/f/…) — OBLIGATOIRE dans le texte ;
//   {montant}  le total de la pièce (son instantané), écrit dans la langue du texte ;
//   {boutique} le nom de sa boutique (la fiche).
//   Toute autre accolade ⇒ le texte est REFUSÉ à l'enregistrement, et jamais envoyé brut (un texte refusé au moment
//   de remplir rend '' : rien ne part, la raison est dite).
// ── LA LANGUE du texte proposé : SON choix (`messageConvLangue`, 5 langues), sinon celle de la facture (anglais) ou
//   le français. Un texte qu'il a écrit reste le sien, jamais traduit.
// ── L'EXTENSION : la capacité `factureconv` N'EXISTE PAS ENCORE dans EXT_CAPACITES (src/App.jsx) — l'autre chantier
//   l'ajoutera avec la version qui sait le faire. Tant qu'elle manque, le réglage dit « Ton extension ne sait pas
//   encore le faire » et rien n'est promis. ⚠️ `extSait(clé inconnue)` compare à EXT_ATTENDUE et dirait « ok » :
//   on teste d'abord la PRÉSENCE de la clé dans la table (`etatCapaciteConv`).
// ── LA COMMANDE déposée pour l'extension (contrat : docs/passation/2026-11-29-factures-acheteur.md, « Suite »).
// Tenu par scripts/audit-factures-acheteur.cjs (§F à §J) et scripts/bancs/facture-conversation-route.cjs.

export const VARIABLES_CONV = ['prenom', 'numero', 'document', 'lien', 'montant', 'boutique'];
export const LANGUES_CONV = ['fr', 'en', 'es', 'it', 'de'];
export const LONGUEUR_CONV_MAX = 1000;
export const CAP_FACTURE_CONV = 'factureconv';

export const MESSAGES_CONV_DEFAUT = {
  fr: 'Bonjour {prenom}, voici {document} {numero} de votre achat : {lien}\nMerci et bonne journée !',
  en: 'Hello {prenom}, here is {document} {numero} for your purchase: {lien}\nThank you!',
  es: 'Hola {prenom}, aquí tiene {document} {numero} de su compra: {lien}\n¡Gracias y buen día!',
  it: 'Buongiorno {prenom}, ecco {document} {numero} del suo acquisto: {lien}\nGrazie e buona giornata!',
  de: 'Hallo {prenom}, hier ist {document} {numero} zu Ihrem Kauf: {lien}\nVielen Dank!',
};
const DOCUMENTS = {
  fr: ['la facture', 'l’avoir'], en: ['the invoice', 'the credit note'], es: ['la factura', 'la factura rectificativa'],
  it: ['la fattura', 'la nota di credito'], de: ['die Rechnung', 'die Gutschrift'],
};
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };

const txt = (v) => String(v == null ? '' : v);
export const langueConv = (l) => (LANGUES_CONV.includes(l) ? l : 'fr');

// ── VALIDER un modèle : { ok, code, inconnues } — code : vide · long · inconnue · accolade · lien ──
export function validerModeleConv(modele) {
  const m = txt(modele).trim();
  if (!m) return { ok: false, code: 'vide', inconnues: [] };
  if (m.length > LONGUEUR_CONV_MAX) return { ok: false, code: 'long', inconnues: [] };
  const inconnues = [];
  for (const x of m.matchAll(/\{([^{}]*)\}/g)) if (!VARIABLES_CONV.includes(x[1]) && !inconnues.includes(x[1])) inconnues.push(x[1]);
  if (inconnues.length) return { ok: false, code: 'inconnue', inconnues };
  // Une accolade seule (« {lien », « } ») : refusée — elle partirait brute.
  if (/[{}]/.test(m.replace(/\{(?:prenom|numero|document|lien|montant|boutique)\}/g, ''))) return { ok: false, code: 'accolade', inconnues: [] };
  if (!/\{lien\}/.test(m)) return { ok: false, code: 'lien', inconnues: [] };
  return { ok: true, code: '', inconnues: [] };
}

// Le montant dans la langue du texte (centimes entiers ; un avoir s'écrit sans signe : « de 12,50 € »).
export function montantConv(centimes, langue = 'fr') {
  const c = Number(centimes);
  if (!Number.isInteger(c) || c === 0) return '';
  try { return new Intl.NumberFormat(LOCALES[langueConv(langue)], { style: 'currency', currency: 'EUR' }).format(Math.abs(c) / 100).replace(/ | /g, ' '); } catch (_) { return `${(Math.abs(c) / 100).toFixed(2)} €`; }
}

// ── LE MODÈLE À UTILISER pour une fiche (`cfg`) : { modele, langue, perso } · { refus } ──
// `anglais` : la facture est en anglais (lot du 10 nov.) — le défaut suit, sauf langue choisie.
export function modeleConv(cfg, { anglais = false } = {}) {
  const perso = txt(cfg && cfg.messageConv).trim();
  const langue = cfg && LANGUES_CONV.includes(cfg.messageConvLangue) ? cfg.messageConvLangue : (anglais ? 'en' : 'fr');
  if (perso) {
    const v = validerModeleConv(perso);
    if (!v.ok) return { refus: v };
    return { modele: perso, langue, perso: true };
  }
  return { modele: MESSAGES_CONV_DEFAUT[langue], langue, perso: false };
}

// ── REMPLIR : le texte prêt, ou '' (rien ne part) ─────────────────────────────────────────────
// vals : { numero, lien, prenom, centimes, boutique, avoir }
export function remplirMessageConv(modele, vals = {}, langue = 'fr') {
  if (!validerModeleConv(modele).ok) return '';
  const L = langueConv(langue);
  const numero = txt(vals.numero).trim();
  const lien = txt(vals.lien).trim();
  if (!numero || !/^https:\/\/[^\s{}<>"]+$/.test(lien)) return '';
  const r = {
    numero, lien,
    prenom: txt(vals.prenom).trim().split(/\s+/)[0] || '',
    document: DOCUMENTS[L][vals.avoir ? 1 : 0],
    montant: montantConv(vals.centimes, L),
    boutique: txt(vals.boutique).replace(/\s+/g, ' ').trim(),
  };
  let m = txt(modele).trim();
  // Une variable sue mais VIDE pour cette pièce : le prénom s'efface (avec l'espace avant) ; montant ou boutique
  // vides ⇒ rien ne part (une phrase « de votre achat () » ne se devine pas).
  if (/\{montant\}/.test(m) && !r.montant) return '';
  if (/\{boutique\}/.test(m) && !r.boutique) return '';
  if (!r.prenom) m = m.replace(/[ \t]*\{prenom\}/g, '');
  const out = m.replace(/\{(prenom|numero|document|lien|montant|boutique)\}/g, (_, k) => r[k]);
  // Jamais une accolade de modèle dans ce qui part (le lien et le n° n'en portent pas).
  if (/\{[a-z]+\}/i.test(out)) return '';
  return out.slice(0, LONGUEUR_CONV_MAX + 300);
}

// Le message d'une pièce, d'un coup (app, serveur) : { texte } · { refus: {code, inconnues} } · { manque }.
export function messagePiece(cfg, { numero, lien, prenom = '', centimes = null, avoir = false, anglais = false } = {}) {
  const m = modeleConv(cfg, { anglais });
  if (m.refus) return { refus: m.refus };
  const texte = remplirMessageConv(m.modele, { numero, lien, prenom, centimes, boutique: cfg && cfg.nom, avoir }, m.langue);
  return texte ? { texte, langue: m.langue, perso: m.perso } : { manque: true };
}

// Un exemple inventé, pour l'aperçu de « Ma facture » (jamais un vrai acheteur).
export const EXEMPLE_CONV = { numero: 'FA-2026-0042', lien: 'https://vrm.center/f/exemple', prenom: 'Camille', centimes: 4500 };

// ── LA CAPACITÉ DE L'EXTENSION ──────────────────────────────────────────────────────────────────
// 'pas-encore' (la clé n'est pas dans la table : aucune version publiée ne le sait) · 'absente' · 'retard' · 'ok'.
export function etatCapaciteConv(table, sait) {
  if (!table || typeof table !== 'object' || !Object.prototype.hasOwnProperty.call(table, CAP_FACTURE_CONV)) return 'pas-encore';
  let s = 'absente';
  try { s = typeof sait === 'function' ? sait(CAP_FACTURE_CONV) : 'absente'; } catch (_) { s = 'absente'; }
  return s === 'ok' ? 'ok' : s === 'retard' ? 'retard' : 'absente';
}

// ── LA COMMANDE POUR L'EXTENSION (une par pièce) ─────────────────────────────────────────────────
export const CONV_DUREE_MS = 48 * 3600 * 1000;
export const RE_ID_CMD_CONV = /^cmd_fconv_(?:tx|av|lbc|vc|avlbc|avvc)[0-9A-Za-z-]{3,40}$/;
export const idCommandeConv = (idPiece) => {
  const p = txt(idPiece).replace(/^email_invoice_/, '');
  const id = `cmd_fconv_${p}`;
  return RE_ID_CMD_CONV.test(id) ? id : '';
};
// FNV-1a 64 bits (texte) : une ligne modifiée après le dépôt ne correspond plus.
export function empreinteConv(s) {
  let h = 0xcbf29ce484222325n; const P = 0x100000001b3n; const M = 0xffffffffffffffffn;
  for (const ch of txt(s)) { h ^= BigInt(ch.codePointAt(0)); h = (h * P) & M; }
  return h.toString(16).padStart(16, '0');
}
const champsEmpreinte = (c) => [c.v, c.genre, c.site, c.compte, c.tx, c.conversation, c.piece, c.numero, c.message, c.pour, c.demandeLe].map(txt).join('|');
export function nouvelleCommandeConv({ owner, site = 'vinted', compte, tx, conversation = '', piece, numero, message, lienExp = null, auto = true, maintenant = Date.now() } = {}) {
  const c = {
    v: 1, genre: 'facture-conversation', site: txt(site), compte: txt(compte), tx: txt(tx), conversation: txt(conversation),
    piece: txt(piece), numero: txt(numero), message: txt(message), pour: txt(owner),
    demandeLe: new Date(maintenant).toISOString(), expire: new Date(maintenant + CONV_DUREE_MS).toISOString(),
    lienExp: lienExp || null, auto: !!auto, etat: 'attente',
  };
  c.empreinte = empreinteConv(champsEmpreinte(c));
  return c;
}
export const commandeConvIntacte = (c) => !!(c && c.empreinte && c.empreinte === empreinteConv(champsEmpreinte(c)));

// La preuve rendue par la plateforme : l'identifiant du message posté (Vinted : un nombre ; Leboncoin / Vestiaire :
// un uuid ou un identifiant court). Jamais une phrase, jamais vide.
export const RE_PREUVE_MESSAGE = /^[0-9A-Za-z][0-9A-Za-z_-]{0,79}$/;
export const RE_CONVERSATION = /^[0-9A-Za-z][0-9A-Za-z_-]{0,79}$/;

// L'état « posté dans la conversation » d'une pièce (le champ `conv` écrit par le serveur SUR PREUVE seulement).
export const convPostee = (piece) => !!(piece && piece.conv && typeof piece.conv === 'object' && RE_PREUVE_MESSAGE.test(txt(piece.conv.message)) && piece.conv.at);
