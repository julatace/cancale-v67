// ══════════════════════════════════════════════════════════════════════════════
//  LA RÈGLE DES OFFRES — accepter, négocier, refuser, laisser (26 déc. 2026, demande écrite de Julien)
//  docs/passation/2026-12-26-page-offres.md
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « comment on applique la règle prix plancher, offre acceptée… Accepter dès le prix… je veux que ça soit mis dans l'extension. »
//   · 9,99 € : une offre au plancher ou au-dessus est acceptée, SON message prédéfini part ; dessous : laissée (défaut) ou refusée.
//     Jamais une contre-offre automatique (le serveur tient la porte : sorte « negocier », api/_lib/plan-regle.js).
//   · 19,99 € et + : UN mode, « négocier par paliers » ou « accepter ou refuser seulement » ; l'IA écrit les MOTS, ce code décide du PRIX.
// Ce module est pur (aucun réseau, aucune horloge). Le bloc est recopié TEL QUEL dans vinted-sync-extension/background.js
// (node scripts/audit-regle-offres.cjs --recopie). Il appelle regleGeneralePct, sansPrixMini (plancherPrix.js) et raType, raSait, raFiltre,
// raEuros (reponseAcheteur.js), rrNormaliser, rrContient (reponsesRapides.js).
import { sansPrixMini } from './plancherPrix.js';
import { raType, raSait, raFiltre, raEuros } from './reponseAcheteur.js';
import { rrNormaliser, rrContient } from './reponsesRapides.js';
import { RO_BAS_BORNES, roRegle, roNormalise, RO_TOURS_DEFAUT, roReglageIA } from './regleOffresReglage.js';
// <regle-offres>
// LES SEUILS D'UN ARTICLE, en centimes. `prixC` : le prix de référence (le plus haut vu, `prixReference`) ; `miniC` : le prix plancher posé sur
// lui (il gagne) ; `refuseC` : l'ancien seuil de refus posé sur lui. { plancherC, de: 'mini' | 'regle' | null, basC, refuseC }.
// Sans plancher (ni posé ni règle) ⇒ RIEN d'automatique : `basC` est null aussi.
function roSeuils({ prixC, miniC, refuseC, regle } = {}) {
  const c = (x) => (Number.isInteger(x) && x > 0 ? x : null), R = roRegle(regle), p = c(prixC), m = c(miniC);
  const s = m ? { c: m, de: 'mini' } : sansPrixMini({ prixC: p, regle: R.pct == null ? null : { v: 1, pct: R.pct } });
  const plancherC = s ? s.c : null;
  return { plancherC, de: s ? s.de : null, basC: plancherC && p && R.bas != null ? Math.min(plancherC, Math.floor(p * R.bas / 10000) * 100) : null, refuseC: c(refuseC), sous: R.sous };
}
// LA DÉCISION sur une offre : { quoi: 'accept' | 'contre' | 'reject' | 'laisser', raison }. Bornes exactes : une offre ÉGALE au plancher est
// acceptée ; une offre ÉGALE au bas n'est pas « dessous ». `mode` : 'paliers' (permis par le serveur) ou 'simple'.
function roDecision({ offreC, seuils, mode } = {}) {
  const o = Number.isInteger(offreC) && offreC > 0 ? offreC : null, S = seuils || {};
  if (o == null) return { quoi: 'laisser', raison: 'illisible' };
  if (S.plancherC && o >= S.plancherC) return { quoi: 'accept', raison: 'plancher' };
  if (S.refuseC && o < S.refuseC) return { quoi: 'reject', raison: 'seuil_article' };
  if (!S.plancherC) return { quoi: 'laisser', raison: 'sans_plancher' };
  const basC = S.basC != null ? S.basC : mode === 'paliers' ? 0 : S.plancherC;
  if (o < basC) return S.sous === 'refuser' ? { quoi: 'reject', raison: 'sous_bas' } : { quoi: 'laisser', raison: 'sous_bas' };
  return mode === 'paliers' ? { quoi: 'contre', raison: 'paliers' } : { quoi: 'laisser', raison: 'entre_deux' };
}
// ── L'IA ÉCRIT LES MOTS (19,99 € et +). Le prix est déjà décidé ; elle ne connaît JAMAIS le plancher. ──
// Les paliers d'une négociation : les siens, sauf s'il n'en a qu'un (une contre-offre unique n'est pas une négociation).
function roPaliers(p) { const l = p && Array.isArray(p.paliers) ? p.paliers : []; return l.length > 1 ? p : Object.assign({}, p, { paliers: [50, 80, 100] }); }
// L'IA REND LA MAIN : la raison, sinon null. `messages` [{ deMoi, texte, at }] ; `offresAch` les offres de l'acheteur en centimes, dans l'ordre ;
// `faitesAt` : les dates de NOS contre-offres ; `textesVrm` : ce que VRM a écrit ; `faits` : l'annonce (raFaits).
function roArret({ messages, offresAch, joues, tours, debut, textesVrm, faits, enLigne, passee, lot, quoi } = {}) {
  if (passee) return 'main_rendue';
  if (lot === true) return 'lot';
  const l = (Array.isArray(messages) ? messages : []).filter((m) => m && String(m.texte || '').trim());
  const vrm = new Set((Array.isArray(textesVrm) ? textesVrm : []).map((t) => rrNormaliser(t)));
  const i0 = debut ? l.findIndex((m) => Number(m.at) >= debut) : -1, depuis = debut ? (i0 < 0 ? [] : l.slice(i0)) : l;
  // Ce que l'acheteur a écrit sans réponse : une question que l'annonce ne couvre pas, une colère, un litige, un paiement ailleurs.
  let k = l.length; while (k > 0 && l[k - 1].deMoi === false) k--;
  for (const m of l.slice(k)) {
    const T = raType(m.texte);
    if (T.type === 'risque') return T.risque === 'hors_plateforme' || T.risque === 'paiement' ? 'hors_plateforme' : T.risque === 'insulte' ? 'colere' : 'litige';
    if (T.type === 'lot') return 'lot';
    if (['nego', 'remercie'].includes(T.type) || quoi === 'accept') continue;
    if (['dispo', 'taille', 'mesures', 'etat', 'coupe', 'pointure'].includes(T.type) ? !raSait(T.type, faits || {}, { enLigne }) : T.type !== 'autre' || /\?/.test(m.texte)) return 'hors_annonce';
  }
  if (depuis.some((m) => m.deMoi === true && !vrm.has(rrNormaliser(m.texte)))) return 'tu_as_ecrit';
  if (depuis.some((m) => m.deMoi == null)) return 'auteur_pas_su';
  if (quoi !== 'contre') return null;
  // Deux contre-offres refusées au même prix : l'acheteur repropose le même montant une troisième fois.
  const o = (Array.isArray(offresAch) ? offresAch : []).slice(-3);
  if (o.length === 3 && o[0] === o[1] && o[1] === o[2] && Number(joues) >= 2) return 'deux_refus';
  if (Number(joues) >= (Number(tours) || RO_TOURS_DEFAUT)) return 'tours';
  return null;
}
// Tutoiement ou vouvoiement de l'acheteur (null : rien d'écrit qui le dise).
const RO_VOUS = /\b(vous|votre|vos|usted|ustedes|lei|sie|ihnen|ihr)\b/i, RO_TU = /\b(tu|te|toi|ton|ta|tes|tuo|tua|ti|du|dir|dich|dein\w*)\b|\bt['’]/i;
function roRegistre(messages) {
  const l = (Array.isArray(messages) ? messages : []).filter((m) => m && m.deMoi === false).map((m) => String(m.texte || ''));
  for (const t of l.reverse()) { if (RO_VOUS.test(t)) return 'vous'; if (RO_TU.test(t)) return 'tu'; }
  return null;
}
// Ce qu'une réponse n'a jamais le droit de dire : que le prix est un plancher, d'autres acheteurs, une urgence (rien de tout ça n'est su).
const RO_INTERDITS = {
  plancher: ['prix plancher', 'plancher', 'minimum', 'mini', 'prix mini', 'dernier prix', 'en dessous de', 'peux pas descendre plus', 'plus bas que', 'floor', 'lowest', 'final price', 'my limit', 'minimo', 'ultimo precio', 'ultimo prezzo', 'mindestpreis', 'minimal', 'letzter preis', 'untergrenze', 'limite'],
  acheteurs: ['autre acheteur', 'autres acheteurs', 'autres personnes', 'autre personne', 'plusieurs personnes', 'd autres interesses', 'beaucoup de demandes', 'other buyers', 'other people', 'someone else', 'otros compradores', 'otras personas', 'altri acquirenti', 'altre persone', 'andere kaufer', 'andere interessenten'],
  urgence: ['depeche*', 'vite', 'derniere chance', 'aujourd hui seulement', 'hurry', 'last chance', 'only today', 'date prisa', 'ultima oportunidad', 'affrettati', 'ultima occasione', 'beeil*', 'letzte chance'],
};
// LE FILTRE d'un texte de l'IA avant l'envoi. `montantC` : le prix décidé par le code (accepté ou proposé) ; null ⇒ aucun montant permis.
function roFiltre(texte, { montantC = null, plancherC = null, quoi, faits, question, pseudo } = {}) {
  const t = String(texte == null ? '' : texte), n = rrNormaliser(t);
  for (const k of Object.keys(RO_INTERDITS)) for (const w of RO_INTERDITS[k]) if (rrContient(n, w)) return { ok: false, raison: k };
  const ps = String(pseudo || '').trim(), nus = ps.length >= 2 ? t.split(ps).join(' ') : t;
  const nombres = (nus.match(/\d+(?:[.,]\d+)?/g) || []).map((x) => Math.round(Number(x.replace(',', '.')) * 100));
  if (plancherC && plancherC !== montantC && nombres.includes(plancherC)) return { ok: false, raison: 'plancher' };
  const f = Object.assign({}, faits || {}); if (quoi !== 'accept') delete f.prixC;   // le prix affiché ne se redit pas à côté d'une contre-offre
  const plan = quoi === 'contre' ? { action: { geste: 'contre', prixC: montantC } } : { type: 'merci', montantC: montantC || 0 };
  return raFiltre(t, { faits: f, plan, question: montantC ? '' : question, pseudo });
}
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
function roSecours(langue, registre, montantC) { const L = RO_SECOURS[langue] || RO_SECOURS.fr; return (L[registre || 'tu'] || L.tu).replace('{prix}', raEuros(montantC)); }
// </regle-offres>
export { RO_BAS_BORNES, roRegle, roNormalise, roSeuils, roDecision, RO_TOURS_DEFAUT, roReglageIA, roPaliers, roArret, roRegistre, roFiltre, roConsigne, roPrompt, roSecours };
