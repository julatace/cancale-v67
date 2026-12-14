// ═══════════════════════════════════════════════════════════════════════════
// LE MESSAGE D'UNE ERREUR, LISIBLE (7 déc., lot fix-popups-app, revue n° 60)
// ═══════════════════════════════════════════════════════════════════════════
// Avant : `catch (e) { setMsg(e.message) }` montrait l'anglais du navigateur (« Failed to fetch » sous Chrome,
// « Load failed » sous Safari, le code brut « vrm-hors-ligne » de la garde hors ligne) — sans dire que rien n'a
// changé ni quoi faire (CLAUDE.md §2.7), et dans la mauvaise langue (§7). Une erreur de RÉSEAU (TypeError d'un
// fetch, délai dépassé, annulation) se dit toujours par la phrase traduite « Pas de réseau : rien n'a changé.
// Réessaie quand la connexion revient. » ; un message technique (pile, code, HTTP, JSON…) est remplacé par le
// repli de l'écran ; seul un message LISIBLE (la phrase du serveur VRM, celle de l'écran) passe tel quel.
// Module pur (sauf `tr`).
import { tr } from './i18n/index.js';
import { phraseTechnique } from './accompagnement.js';

const RE_RESEAU = /failed to fetch|load failed|networkerror|network request failed|vrm-hors-ligne|the network connection was lost|internet connection appears to be offline/i;
export function estErreurReseau(e) {
  if (!e) return false;
  const nom = String(e.name || '');
  if (nom === 'AbortError' || nom === 'TimeoutError') return true;
  const m = String(e.message == null ? e : e.message);
  return (typeof TypeError !== 'undefined' && e instanceof TypeError && (RE_RESEAU.test(m) || !m)) || RE_RESEAU.test(m);
}
// `repli` : la phrase de l'écran quand le message n'est pas lisible (sinon « Pas confirmé : réessaie. »).
export function messageErreur(e, repli = '') {
  if (estErreurReseau(e)) return tr('popups.reseau.rienChange');
  const m = String((e && e.message) || '').trim();
  if (!m || phraseTechnique(m)) return repli || tr('popups.reseau.pasConfirme');
  return m;
}

// (7 déc., revue n° 61) Un BORDEREAU PDF que pdf-lib ne lit pas : jamais sa phrase de développeur (« Input document to
// `PDFDocument.load` is encrypted… », « Failed to parse PDF document… No PDF header found »), toujours le geste à faire.
// Protégé (chiffré) : VRM ne le charge PAS en ignorant le chiffrement — ses pages copiées sortiraient illisibles (contenu
// chiffré sans sa clé) : un bordereau faux imprimé est pire qu'un refus dit. Les autres erreurs : `messageErreur`.
const RE_PDF_CHIFFRE = /is encrypted|ignoreEncryption|EncryptedPDFError/i;
const RE_PDF_ILLISIBLE = /PDFDocument|Failed to parse|PDF header|invalid PDF|PDF object|PDFParsingError|Expected instance of PDF|MissingPDFHeader|pdf-lib|Unexpected end of input|Invalid object ref/i;
export function messageErreurPdf(e) {
  const m = String((e && (e.message || e.name)) || e || '');
  if (RE_PDF_CHIFFRE.test(m) || (e && /Encrypted/.test(String(e.name || '')))) return tr('popups.pdf.protege');
  if (RE_PDF_ILLISIBLE.test(m) || (e && /^PDF|Parsing/.test(String(e.name || '')))) return tr('popups.pdf.illisible');
  if (estErreurReseau(e)) return tr('popups.reseau.rienChange');
  // Une phrase de VRM (impression annulée, numéros pas relus…) passe telle quelle — elle peut citer un N° (« N°230 »), que
  // `phraseTechnique` prendrait pour un code ; seul un message de programme (TypeError, undefined…) est remplacé.
  const t = String((e && e.message) || '').trim();
  return t && !/\b(?:TypeError|ReferenceError|SyntaxError|RangeError|undefined|null|NaN|stack|is not a function|Cannot read)\b/.test(t) ? t : tr('popups.pdf.echec');
}
