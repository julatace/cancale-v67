// ════════════════════════════════════════════════════════════════════════════
// « COLIS RETIRÉ — VU SUR … » : LE TEXTE, EN CINQ LANGUES (29 déc. 2026, lot notif-retraits)
// ════════════════════════════════════════════════════════════════════════════
// Julien (29 déc.) : « que l'extension, que l'application dise : "J'ai vu sur le site du transporteur que le colis a été
// retiré", ou "J'ai vu sur Vinted que tu avais retiré le colis" ». La notification dit TOUJOURS d'où vient la preuve :
//   · `transporteur` — la page de suivi du transporteur, lue par le serveur ou par l'extension (ligne `transp_`) ;
//   · `vinted`       — le suivi que Vinted montre de CET achat (ligne `harvest_{uid}_suivi_{tx}`) ;
//   · `email`        — l'e-mail du transporteur rangé « retiré » (ligne `email_track_*`).
// Titre ≤ 40 : « Colis retiré · <article> » (l'article court s'il tient, sinon il descend dans le corps).
// Corps ≤ 90 : « Vu sur le site de Mondial Relay · <point> · <compte> ».
// `fin` : 'retire' (retiré au point) | 'livre' (livré, sans point de retrait : « Colis livré »). Jamais d'identifiant
// technique (n° de suivi, de transaction). Pur : aucune lecture, aucune écriture — l'app (aperçus) l'importe aussi.
import { TITRE_MAX, CORPS_MAX, couperMot, nomCourt, espaces } from './notif-redaction.js';   // lus dans une fonction seulement (import circulaire, voir notif-sortes.js)

export const SOURCES_RETRAIT = Object.freeze(['transporteur', 'vinted', 'email']);
const L = ['fr', 'en', 'es', 'it', 'de'];
const lg = (l) => (L.includes(l) ? l : 'fr');

const MOTS = {
  fr: { retire: 'Colis retiré', livre: 'Colis livré', site: (t) => `Vu sur le site de ${t}`, siteSans: 'Vu sur le site du transporteur', vinted: 'Vu sur Vinted', mail: (t) => `Vu dans l’e-mail de ${t}`, mailSans: 'Vu dans l’e-mail du transporteur' },
  en: { retire: 'Parcel picked up', livre: 'Parcel delivered', site: (t) => `Seen on the ${t} website`, siteSans: 'Seen on the carrier’s website', vinted: 'Seen on Vinted', mail: (t) => `Seen in the ${t} email`, mailSans: 'Seen in the carrier’s email' },
  es: { retire: 'Paquete recogido', livre: 'Paquete entregado', site: (t) => `Visto en la web de ${t}`, siteSans: 'Visto en la web del transportista', vinted: 'Visto en Vinted', mail: (t) => `Visto en el e-mail de ${t}`, mailSans: 'Visto en el e-mail del transportista' },
  it: { retire: 'Pacco ritirato', livre: 'Pacco consegnato', site: (t) => `Visto sul sito di ${t}`, siteSans: 'Visto sul sito del corriere', vinted: 'Visto su Vinted', mail: (t) => `Visto nell’e-mail di ${t}`, mailSans: 'Visto nell’e-mail del corriere' },
  de: { retire: 'Paket abgeholt', livre: 'Paket zugestellt', site: (t) => `Gesehen auf der Website von ${t}`, siteSans: 'Gesehen auf der Website des Versanddienstes', vinted: 'Gesehen auf Vinted', mail: (t) => `Gesehen in der E-Mail von ${t}`, mailSans: 'Gesehen in der E-Mail des Versanddienstes' },
};
export const MOTS_RETRAIT = MOTS;

// La phrase de la SOURCE, dans une langue. Une source inconnue ⇒ '' (rien n'est dit, rien n'est envoyé : voir `redigerRetire`).
export function phraseSource(source, transporteur = '', langue = 'fr') {
  const W = MOTS[lg(langue)];
  const t = espaces(transporteur).slice(0, 24);
  if (source === 'transporteur') return t ? W.site(t) : W.siteSans;
  if (source === 'vinted') return W.vinted;
  if (source === 'email') return t ? W.mail(t) : W.mailSans;
  return '';
}

// d : { source, transporteur, article, compte, lieu, fin } — rend { title, body, ligne } ou null (source inconnue).
export function redigerRetire(d, langue = 'fr') {
  const x = d && typeof d === 'object' ? d : {};
  const l = lg(langue);
  const W = MOTS[l];
  const src = phraseSource(x.source, x.transporteur, l);
  if (!src) return null;
  const fait = x.fin === 'livre' ? W.livre : W.retire;
  const a = nomCourt(x.article || '');
  const lieu = espaces(x.lieu).slice(0, 40);
  const compte = espaces(x.compte).slice(0, 24);
  const avec = a ? `${fait} · ${a}` : fait;
  const dansTitre = a && avec.length <= TITRE_MAX;
  const morceaux = [src, !dansTitre && a ? a : '', lieu, compte].filter(Boolean);
  let body = morceaux.join(' · ');
  if (body.length > CORPS_MAX) body = [src, !dansTitre && a ? a : '', lieu].filter(Boolean).join(' · ');
  if (body.length > CORPS_MAX) body = couperMot(body, CORPS_MAX);
  return { title: dansTitre ? avec : fait, body, ligne: a || lieu };
}

// UNE ÉTAPE DU SUIVI VINTED QUI PROUVE LA FIN (la règle, une : le serveur pour sonner, l'app pour compter les retraits).
// « Ton colis a été récupéré », « Colis retiré », « remis au destinataire » ⇒ 'retire' ; « livré à domicile », « dans ta
// boîte aux lettres » ⇒ 'livre'. Un « livré » SEUL ne prouve rien (Vinted Go le dit d'un colis déposé dans la consigne,
// à retirer — mesuré le 14 déc.) ⇒ null : « pas su » ne sonne pas et ne compte pas.
const sansAccents = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function finVintedDuTexte(texte) {
  const s = sansAccents(texte);
  if (!s.trim()) return null;
  if (/\b(?:pas|non|sans)\s+(?:encore\s+)?(?:ete\s+)?(?:retire|recupere|reclame)/.test(s)) return null;
  if (/\b(?:domicile|boite\s+aux\s+lettres|a\s+ton\s+adresse|a\s+votre\s+adresse)\b/.test(s)) return 'livre';
  if (/\b(?:recupere|retire|remis\s+au\s+destinataire|remis\s+a\s+(?:toi|vous)|collecte|picked\s+up|collected)\b/.test(s)) return 'retire';
  return null;
}
