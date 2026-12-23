// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  ACHETEURS LOUCHES ET ARNAQUES — les SIGNAUX d'une conversation (22 déc. 2026, lot ia-trois-idees)
//  Julien (22 déc.) a validé : « repérer les acheteurs louches », un drapeau discret, l'automatisme de réponse ne répond
//  JAMAIS à une conversation signalée. Ordre de coût : règles gratuites (ici) → IA de Chrome en second avis sur les cas
//  DOUTEUX seulement (./avisChrome.js) → jamais l'IA en ligne pour ce lot.
//
//  On s'appuie sur la règle existante (src/antiArnaque.js : messages PROUVÉS de l'autre personne, cinq langues) et on
//  ajoute ce qui manquait :
//    · fauxLivraison   faux « problème de livraison / d'étiquette » qui pousse à cliquer, payer ou donner un code (FORT) ;
//    · horsEtiquette   « envoie-le par la poste », sans l'étiquette de la plateforme (FORT) ;
//    · lienExterne     un lien vers un site qui n'est pas officiel (faible : un lien n'est pas une arnaque à lui seul) ;
//    · pression        urgence ou pression (« vite », « dans l'heure », « dernière chance ») (faible) ;
//    · compteRecent    compte de moins de 30 jours et 0 avis — SEULEMENT si VRM l'a LU (faible ; « pas su » ⇒ rien).
//  Un signal FORT ⇒ « prudence ». Deux signaux faibles différents ⇒ « prudence ». Un seul faible ⇒ « douteux » : c'est
//  là, et seulement là, que l'IA de Chrome sert de second avis (elle peut confirmer ou écarter ; sans elle, ça reste
//  « douteux », dit « À vérifier »).
//  Ce module n'AGIT jamais : aucun signalement à la plateforme, aucune action sur le compte de l'acheteur, aucune écriture.
//  Module PUR (sauf `notifierArnaque`, en bas, qui pose une île) : scripts/audit-ia-trois-idees.cjs.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════

import { normaliser, motifsDuTexte, hotesDuTexte } from '../antiArnaque.js';

export const COMPTE_RECENT_JOURS = 30;
const J = 86400000;

// Les signaux FORTS déjà connus de src/antiArnaque.js (mêmes identifiants : un seul vocabulaire).
const FORTS_EXISTANTS = ['codeSms', 'fauxBlocage', 'lienImite', 'lienRaccourci', 'paiementHors', 'envoieDabord', 'fauxPaiement', 'transporteurPerso', 'horsPlateforme'];
// L'ordre = la priorité (la phrase du drapeau dit le premier).
export const SIGNAUX = Object.freeze([
  'codeSms', 'fauxBlocage', 'fauxPaiement', 'fauxLivraison', 'lienImite', 'lienRaccourci', 'paiementHors', 'horsPlateforme',
  'envoieDabord', 'horsEtiquette', 'transporteurPerso', 'lienExterne', 'pression', 'compteRecent', 'iaChrome',
]);
export const FAIBLES = Object.freeze(['lienExterne', 'pression', 'compteRecent']);

const phrases = (n) => n.split(/[.!?;\n]+(?:\s|$)|\s[-–—]\s/).map((s) => s.trim()).filter(Boolean);
const dansUne = (n, a, b) => phrases(n).some((p) => a.test(p) && b.test(p));

// ── Faux « problème de livraison » : livraison/étiquette + problème + (clic, lien, frais, paiement, code, formulaire) ──
const LIVRAISON = /\b(livraison|colis|etiquette|bordereau|expedition|envoi|shipping|delivery|parcel|package|label|envio|paquete|etiqueta|spedizione|pacco|etichetta|consegna|lieferung|versand|paket|etikett|sendung)\b/;
const PROBLEME = /\b(probleme|souci|erreur|bloque|bloquee|echec|echoue|suspendu|impossible|annule|problem|issue|error|failed|blocked|suspended|on hold|problema|error|fallido|bloqueado|errore|bloccato|fallito|fehler|blockiert|gescheitert|fehlgeschlagen)\b/;
const POUSSE = /\b(clique|cliquez|clic|lien|frais|payer|paie|paye|regle|code|formulaire|confirme|confirmer|valide|valider|click|link|fee|pay|form|confirm|verify|haz clic|enlace|tasa|pagar|formulario|confirma|clicca|commissione|pagare|modulo|conferma|klick|klicke|gebuhr|zahlen|formular|bestatig\w*)\b/;
const fauxLivraison = (n) => dansUne(n, LIVRAISON, PROBLEME) && dansUne(n, LIVRAISON, POUSSE);

// ── Envoi hors étiquette : « envoie par la poste / en lettre suivie / à mon adresse, sans l'étiquette » ──
const horsEtiquette = (n) => phrases(n).some((p) =>
  /\b(envoie|envoyer|envoyez|expedie|expedier|poste|poster)\b.{0,50}\b(sans|hors|pas avec|pas par)\b.{0,25}\b(etiquette|bordereau|vinted|leboncoin|la plateforme|l'appli)\b/.test(p)
  || /\b(envoie|envoyer|envoyez|expedie|expedier)\b.{0,40}\b(par la poste|en lettre (suivie|recommandee)|directement a (mon|cette) adresse)\b/.test(p)
  || /\b(send|ship|post)\b.{0,40}\b(without|outside|not (with|through))\b.{0,25}\b(label|vinted|the app|the platform)\b|\b(send|ship)\b.{0,30}\bdirectly to my address\b/.test(p)
  || /\b(envia|enviame|manda)\w*\b.{0,40}\b(sin|fuera de)\b.{0,25}\b(etiqueta|vinted|la app|la plataforma)\b|\b(envia|manda)\w*\b.{0,30}\bdirectamente a mi direccion\b/.test(p)
  || /\b(spedisci|spediscimi|manda|invia)\w*\b.{0,40}\b(senza|fuori da)\b.{0,25}\b(etichetta|vinted|l'app|la piattaforma)\b|\b(spedisci|manda)\w*\b.{0,30}\bdirettamente al mio indirizzo\b/.test(p)
  || /\b(schick|sende|versende|verschick)\w*\b.{0,40}\b(ohne|ausserhalb)\b.{0,25}\b(etikett|label|vinted|der app|der plattform)\b|\b(schick|sende)\w*\b.{0,30}\bdirekt an meine adresse\b/.test(p));

// ── Pression / urgence (faible) ──
const PRESSION = /\b(urgent|urgente|urgence|depeche[- ]toi|dans l'heure|dans les \d+ ?(min|minutes)|derniere chance|sinon j'annule|sinon je prends ailleurs|asap|hurry up|within (the|an) hour|within \d+ minutes|last chance|or i('ll| will) cancel|ultima oportunidad|o cancelo|entro un'ora|ultima possibilita|o annullo|dringend|innerhalb einer stunde|letzte chance|sonst storniere ich)\b/;
const pression = (n) => PRESSION.test(n);

// ── Lien externe (faible) : un hôte qui n'est pas celui d'un site officiel (les imitations et raccourcis sont déjà FORTS) ──
const OFFICIELS = /(^|\.)(vinted\.[a-z.]+|leboncoin\.(fr|io)|vestiairecollective\.com|ebay\.[a-z.]+|ebaystatic\.com|ebayimg\.com|mondialrelay\.[a-z]+|laposte\.(fr|net)|colissimo\.fr|chronopost\.fr|relaiscolis\.com|vrm\.center)$/;
const lienExterne = (n) => hotesDuTexte(n).some((h) => !OFFICIELS.test(h));

// Les signaux d'UN texte (sans savoir qui l'a écrit).
export function signauxDuTexte(texte) {
  const n = normaliser(texte);
  if (!n) return [];
  const ids = new Set(motifsDuTexte(texte).filter((id) => FORTS_EXISTANTS.includes(id)));
  try { if (fauxLivraison(n)) ids.add('fauxLivraison'); } catch (_) {}
  try { if (horsEtiquette(n)) ids.add('horsEtiquette'); } catch (_) {}
  try { if (!ids.has('lienImite') && !ids.has('lienRaccourci') && lienExterne(n)) ids.add('lienExterne'); } catch (_) {}
  try { if (pression(n)) ids.add('pression'); } catch (_) {}
  return SIGNAUX.filter((id) => ids.has(id));
}

const ts = (v) => {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? (v < 1e12 ? v * 1000 : v) : null;
  const x = Date.parse(v); return Number.isFinite(x) ? x : null;
};
// « Compte très récent sans avis », seulement si LES DEUX sont LUS. Rend true · false (rien à dire, y compris pas su).
export function compteRecent(acheteur, maintenant = Date.now()) {
  if (!acheteur || typeof acheteur !== 'object') return false;
  const ne = ts(acheteur.inscritLe), avis = acheteur.avis;
  if (ne == null || avis == null || !Number.isFinite(Number(avis))) return false;
  return Number(avis) === 0 && maintenant - ne >= 0 && maintenant - ne < COMPTE_RECENT_JOURS * J;
}

// Une conversation : un tableau de messages [{ t, deMoi }] ou { messages, acheteur?: { inscritLe, avis } }.
const messagesDe = (fil) => (Array.isArray(fil) ? fil : fil && Array.isArray(fil.messages) ? fil.messages : []);

// LES SIGNAUX D'UNE CONVERSATION. Seuls les messages PROUVÉS de l'autre personne (`deMoi === false`) sont lus.
// Rend { niveau: 'aucun' | 'douteux' | 'prudence', signaux: [id], principal: id | null, n (messages concernés), faibles, forts }.
export function signauxArnaque(fil, { maintenant = Date.now() } = {}) {
  const vus = new Set(); let n = 0;
  for (const m of messagesDe(fil)) {
    if (!m || m.deMoi !== false) continue;
    const ids = signauxDuTexte(m.t);
    if (ids.length) { n++; ids.forEach((id) => vus.add(id)); }
  }
  if (!Array.isArray(fil) && fil && compteRecent(fil.acheteur, maintenant)) vus.add('compteRecent');
  const signaux = SIGNAUX.filter((id) => vus.has(id));
  const faibles = signaux.filter((id) => FAIBLES.includes(id)).length;
  const forts = signaux.length - faibles;
  const niveau = forts > 0 || faibles >= 2 ? 'prudence' : faibles === 1 ? 'douteux' : 'aucun';
  return { niveau, signaux, principal: signaux[0] || null, n, faibles, forts };
}

// Le second avis de l'IA de Chrome (./avisChrome.js) posé sur un résultat DOUTEUX seulement :
//   'arnaque' ⇒ prudence (+ signal iaChrome) · 'normal' ⇒ aucun · autre chose / null ⇒ inchangé. Un cas « prudence » ne
//   descend JAMAIS (l'IA ne lève pas un signal fort), un cas « aucun » ne monte jamais (elle ne lit que les douteux).
export function avecAvisIA(r, verdict) {
  if (!r || r.niveau !== 'douteux') return r;
  if (verdict === 'arnaque') return { ...r, niveau: 'prudence', signaux: [...r.signaux, 'iaChrome'], ia: 'arnaque' };
  if (verdict === 'normal') return { ...r, niveau: 'aucun', ia: 'normal' };
  return r;
}

// ── POUR L'AUTOMATISME DE RÉPONSE AUX ACHETEURS (branche claude/ia-reponses-22dec) ──
// `estSuspect(conversation, { avisIA })` : true ⇒ NE PAS répondre automatiquement, passer la conversation à Julien.
// « Douteux » compte comme suspect (dans le doute, c'est lui qui répond) sauf si l'IA de Chrome l'a écarté (avisIA 'normal').
// `conversation` : [{ t, deMoi }] · { messages, acheteur } · ou un résultat de `signauxArnaque` déjà calculé.
export function estSuspect(conversation, { avisIA = null, maintenant = Date.now() } = {}) {
  const r0 = conversation && typeof conversation === 'object' && !Array.isArray(conversation) && typeof conversation.niveau === 'string'
    ? conversation : signauxArnaque(conversation, { maintenant });
  const r = avecAvisIA(r0, avisIA);
  return !!r && r.niveau !== 'aucun';
}

// Les clés tr() d'un signal : la phrase courte (≤ 8 mots) et l'explication (« Pourquoi ? »).
export const texteSignal = (id) => ({ phrase: `ia3.arn.${id}`, pourquoi: `ia3.arn.p.${id}` });

// ── UNE NOTIFICATION PAR CONVERSATION ──
// `dejaNotifiees` : un Set des clés déjà dites. Rend l'entrée à dire (pure) ou null.
export function notificationArnaque(cle, r, dejaNotifiees) {
  const k = String(cle || '');
  if (!k || !r || r.niveau !== 'prudence' || (dejaNotifiees && dejaNotifiees.has(k))) return null;
  return { cle: 'arnaque:' + k, conversation: k, signal: r.principal };
}
