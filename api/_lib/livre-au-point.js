// api/_lib/livre-au-point.js
// ────────────────────────────────────────────────────────────────────────────
// (14 déc.) « <TITRE> A ÉTÉ LIVRÉ » — LE NOUVEL E-MAIL DE VINTED QUI PORTE LE CODE.
//
// Julien (14 déc., capture) : « Regarde pour les codes de retrait, Vinted Go, j'ai
// l'impression qu'ils ont changé de forme… c'est le nouveau. »
// MESURÉ (lecture seule, sa base, 14 déc.) : UN e-mail de cette forme, reçu le
// 14 déc. de `no-reply@vinted.fr`, rangé « aucune règle ne le reconnaît » :
//   · SUJET  « <titre de l'article> a été livré » ;
//   · corps  « Ton colis a été livré », « Récupère ton colis à l'adresse suivante :
//            <NOM>, <VILLE>, <CP>. », une image QR (alt « Code de retrait »), puis
//            « Ou utilise ce code : » et le CODE SEUL sur la ligne d'après
//            (HTML : deux <p>, texte : une ligne vide entre les deux) ;
//   · AUCUN n° de suivi écrit : il n'est que dans le lien « Consulte les
//     informations de suivi du transporteur » (`links.vinted.com/e/t/<base64>` ⇒
//     `vintedgo.com/tracking/<n°>`) ; la conversation de la commande est dans le
//     lien « Accéder à la conversation » (⇒ `vinted.fr/e/conversation?id=<uuid>`).
// Trois défauts le rendaient invisible :
//   1. `detecterTransporteur` : un e-mail de Vinted n'est un colis que si son SUJET
//      dit « colis / point relais / code de retrait… » — « a été livré » non ;
//   2. rangé colis, « livré » du sujet aurait dit « RETIRÉ » (etat-colis-email.js) :
//      le colis serait sorti de « À retirer » — pire qu'invisible ;
//   3. ni le n° de suivi (dans le lien), ni le lieu (« à l'adresse suivante : »).
//
// LA RÈGLE (pure, la même au serveur et dans l'app) :
//   · le SUJET d'abord (§5) : « … a été livré(e) » (et les langues de Vinted) ;
//   · le CORPS doit le CONSTATER au point : un CODE lu après « utilise ce code »
//     (seul sur sa ligne, de forme d'un code de retrait), ou l'invitation à aller
//     chercher le colis à une adresse. Un « livré » à domicile n'en a ni l'un ni
//     l'autre : il n'est pas lu ici (null) ;
//   · le n° de suivi n'est pris que dans le lien d'un TRANSPORTEUR connu (un seul
//     n°, sinon aucun) ; la conversation, dans le lien de Vinted (une seule) ;
//   · rien n'est deviné : sans code ⇒ code null ; sans lieu ⇒ lieu '' ; deux codes
//     différents ⇒ aucun (« mieux vaut un blanc qu'un faux »).
// ⚠️⚠️ (21 déc., DÉCISION DE JULIEN — remplace « à retirer » du 14 déc.) : « les articles comme ça, évite de les marquer
// comme arrivés, parce qu'on a déjà les vrais mails avec les codes de retrait » (l'e-mail ne nomme pas le transporteur ;
// mesuré le 21 déc., il avait réécrit le sujet de vraies lignes Chronopost du même n°). La lecture ci-dessous sert
// désormais à RECONNAÎTRE la forme : la route la garde « connu, sans action » (`traiterLivreSansPreuve`) — aucune
// ligne de suivi, aucun « À retirer », aucun n° ni article tiré de ses liens. Ne pas la reconvertir en arrivée.
// Exécuté par scripts/audit-vinted-livre-code.cjs.
// ────────────────────────────────────────────────────────────────────────────
import { estFormeCodeRetrait, normaliserCode } from './forme-code-retrait.js';
import { decoder64 } from './achat-arrive-relais.js';

// Les blancs invisibles d'un e-mail (espace insécable, fine, zéro-largeur, BOM) ⇒ espace.
const INVISIBLES = /[    ​‌‍⁠﻿]/g;
const propre = (s) => String(s == null ? '' : s).replace(/\r\n?/g, '\n').replace(INVISIBLES, ' ');
const sansAccents = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '');

// ── LE SUJET : « <titre> a été livré » (FR) et ses sœurs (EN, ES, IT, DE, NL, PT, PL) ──
// Lu sans accents ni casse, après un éventuel « TR: / Fwd: / Re: ».
const PREFIXE_TRANSFERT = /^\s*(?:(?:tr|fwd?|wg|rv|re)\s*:\s*)+/i;
const SUJET_LIVRE = /^(.+?)\s+(?:a\s+ete\s+livree?s?|ont\s+ete\s+livree?s?|has\s+been\s+delivered|was\s+delivered|ha\s+sido\s+entregad[oa]|e\s+stat[oa]\s+consegnat[oa]|wurde\s+(?:zugestellt|geliefert)|is\s+(?:bezorgd|afgeleverd|geleverd)|foi\s+entregue|zostal[ao]?\s+dostarczon[ya])\s*[.!]?\s*$/i;
export function titreDuSujetLivre(sujet) {
  const s = propre(sujet).replace(/\s+/g, ' ').trim().replace(PREFIXE_TRANSFERT, '').normalize('NFC');
  const m = SUJET_LIVRE.exec(sansAccents(s).replace(/[łŁ]/g, 'l'));
  if (!m) return '';
  // Le titre est relu dans le sujet d'ORIGINE (accents gardés), à la même longueur.
  return s.slice(0, m[1].length).trim();
}
export const sujetLivre = (sujet) => !!titreDuSujetLivre(sujet);

// ── LE CODE : le libellé « utilise ce code », puis le code SEUL (même ligne ou la suivante) ──
// FR, EN, ES, IT, DE, NL, PT, PL. Le libellé peut porter « Ou / Or / O / Oppure / Oder / Of / Lub » devant.
const LIBELLE_CODE = new RegExp([
  String.raw`utilis(?:e|es|ez)\s+(?:ce|le)\s+code`,
  String.raw`use\s+(?:this|the)\s+(?:code|pin)`,
  String.raw`(?:usa|utiliza|use)\s+(?:este|el|o)\s+c[oó]digo`,
  String.raw`(?:usa|utilizza)\s+(?:questo|il)\s+codice`,
  String.raw`(?:verwende|nutze|benutze|verwenden\s+sie|nutzen\s+sie)\s+(?:diesen|den)\s+code`,
  String.raw`diesen\s+code\s+(?:verwenden|nutzen|benutzen)`,
  String.raw`gebruik\s+(?:deze|de)\s+code`,
  String.raw`u[zż]yj\s+(?:tego|kodu)`,
].join('|'), 'gi');
// Ce qui peut entourer un code dans un e-mail : gras façon markdown, deux-points, tirets.
const DECOR = /^[\s*_:：\-–—>«»"“”']*|[\s*_.\-–—<«»"“”']*$/g;
// Les codes écrits après le libellé, dans tout le texte. Un code = une ligne qui ne porte QUE lui.
export function codesApresUtilise(texte) {
  const t = propre(texte);
  const lus = [];
  for (const m of t.matchAll(LIBELLE_CODE)) {
    const fin = m.index + m[0].length;
    const finLigne = t.indexOf('\n', fin);
    const reste = t.slice(fin, finLigne < 0 ? t.length : finLigne).replace(DECOR, '');
    let cand = reste;
    if (!cand) {
      // La ligne du libellé s'arrête : le code est sur la PROCHAINE ligne non vide (au plus 3 lignes plus bas).
      const suite = t.slice(finLigne < 0 ? t.length : finLigne + 1).split('\n').slice(0, 4);
      const l = suite.find((x) => x.replace(DECOR, ''));
      cand = l ? l.replace(DECOR, '') : '';
    }
    // Le code s'écrit parfois en groupes (« 731 204 ») : joint seulement si la ligne n'est QUE des groupes.
    const joint = /^[A-Z0-9]{2,6}(?:[ .\-][A-Z0-9]{2,6}){0,3}$/i.test(cand) ? normaliserCode(cand) : '';
    if (joint && estFormeCodeRetrait(joint)) lus.push(joint);
  }
  return [...new Set(lus)];
}
// Un seul code lu ⇒ lui ; zéro ou plusieurs ⇒ '' (jamais choisir).
export function codeApresUtilise(texte) {
  const c = codesApresUtilise(texte);
  return c.length === 1 ? c[0] : '';
}

// ── LE LIEU : « Récupère ton colis à l'adresse suivante : <NOM>, <VILLE>, <CP>. » ──
const LIBELLE_ADRESSE = /(?:[àa]\s+l['’]\s*adresse\s+suivante|at\s+the\s+following\s+address|en\s+la\s+siguiente\s+direcci[oó]n|al\s+seguente\s+indirizzo|unter\s+der\s+folgenden\s+adresse|op\s+het\s+volgende\s+adres|na\s+seguinte\s+morada)\s*[:：]\s*/i;
export function lieuAdresseSuivante(texte) {
  const t = propre(texte);
  const m = LIBELLE_ADRESSE.exec(t);
  if (!m) return '';
  const lignes = t.slice(m.index + m[0].length).split('\n');
  const pris = [];
  for (const l of lignes.slice(0, 4)) {
    const x = l.trim();
    if (!x) break;                                   // une ligne vide (ou faite d'invisibles) clôt l'adresse
    pris.push(x);
    if (/\.\s*$/.test(x) || /\b\d{4,5}\b/.test(x)) break;   // le point final, ou le code postal, la clôt aussi
  }
  let s = pris.join(' ').replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim();
  s = s.replace(/[<\[][^>\]]*[>\]]/g, ' ').replace(/\s+/g, ' ').replace(/[.\s]+$/, '').replace(/,\s*(?:France|Belgique|Belgium)$/i, '').trim();
  // Un lieu porte un code postal (4 ou 5 chiffres) et tient sur une adresse : sinon ce n'est pas un lieu.
  if (!/\b\d{4,5}\b/.test(s) || s.length < 6 || s.length > 160) return '';
  return s;
}

// L'invitation à aller chercher le colis (le colis EST au point), au présent / à l'impératif.
const INVITATION = /\b(?:recupere|recuperez|retire|retirez)\s+(?:ton|votre)\s+colis\b|\b(?:pick\s+up|collect)\s+your\s+(?:parcel|package|order)\b|\brecoge\s+tu\s+(?:paquete|pedido)\b|\britira\s+il\s+tuo\s+(?:pacco|ordine)\b|\bhol\s+dein\s+paket\b|\bpaket\s+abholen\b|\bhaal\s+je\s+pakket\b|\brecolhe\s+a\s+tua\s+encomenda\b/i;
export const invitationRetrait = (texte) => INVITATION.test(sansAccents(propre(texte)).replace(/\s+/g, ' '));

// ── LE N° DE SUIVI ET LA CONVERSATION, LUS DANS LES LIENS ───────────────────
// Les liens de Vinted sont des liens de mesure (`links.vinted.com/(e/)?t/<base64>`) : on les
// décode (la même fonction que l'arrivée d'un achat, navigateur et Node).
const LIEN_VINTED = /links\.vinted\.com\/(?:e\/)?t\/([A-Za-z0-9_\-+/]{16,}={0,2})/g;
// Le lien de suivi d'un TRANSPORTEUR connu : l'hôte dit le transporteur, le chemin (ou le
// paramètre) le n°. Un n° = 8 à 30 lettres/chiffres, dont au moins 6 chiffres.
const SUIVI_TRANSPORTEUR = [
  { carrier: 'vinted', re: /\bvintedgo\.[a-z.]{2,8}\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:tracking|suivi)\/([A-Z0-9]{8,30})(?![A-Z0-9])/gi },
  { carrier: 'mondialrelay', re: /\bmondialrelay\.[a-z.]{2,8}\/[^\s|"'<>]*?[?&](?:numeroExpedition|expedition|exp|numero)=([A-Z0-9]{8,30})(?![A-Z0-9])/gi },
  { carrier: 'chronopost', re: /\bchronopost\.[a-z.]{2,8}\/[^\s|"'<>]*?[?&](?:listeNumerosLT|numeroLT|lt|parcelNumber)=([A-Z0-9]{8,30})(?![A-Z0-9])/gi },
  { carrier: 'colissimo', re: /\b(?:laposte|colissimo)\.[a-z.]{2,8}\/[^\s|"'<>]*?(?:suivi|tracking)[^\s|"'<>]*?[/=]([A-Z0-9]{8,30})(?![A-Z0-9])/gi },
];
const unN = (x) => /^(?=(?:\D*\d){6})[A-Z0-9]{8,30}$/i.test(x);
function liensDecodes(mail) {
  const t = `${(mail && mail.html) || ''}\n${(mail && mail.text) || ''}`.replace(/=\r?\n/g, '').replace(/&amp;/g, '&');
  const out = [t];
  for (const m of t.matchAll(LIEN_VINTED)) { const d = decoder64(m[1]); if (d) out.push(d); }
  return out.join('\n');
}
// Le n° de suivi d'un transporteur écrit dans les liens : { suivi, carrier } ou null (aucun, ou plusieurs).
export function suiviDesLiens(mail) {
  const t = liensDecodes(mail);
  const vus = new Map();
  for (const { carrier, re } of SUIVI_TRANSPORTEUR) {
    for (const m of t.matchAll(re)) { const s = m[1].toUpperCase(); if (unN(s)) vus.set(s, carrier); }
  }
  if (vus.size !== 1) return null;
  const [[suivi, carrier]] = [...vus.entries()];
  return { suivi, carrier };
}
// La conversation de la commande : `vinted.xx/inbox/<id>` (forme d'avant) ou
// `vinted.xx/(e/)?conversation?id=<id>` (forme du 14 déc.). Une seule, sinon ''.
const CONV = /vinted\.[a-z.]{2,8}(?:\/|%2F)(?:inbox(?:\/|%2F)|(?:[a-z]{1,3}(?:\/|%2F))?conversations?(?:\?|%3F)id(?:=|%3D))([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{3,20})(?![0-9a-z-])/gi;
export function conversationDesLiens(mail) {
  const t = liensDecodes(mail);
  const vus = new Set();
  for (const m of t.matchAll(CONV)) vus.add(m[1].toLowerCase());
  return vus.size === 1 ? [...vus][0] : '';
}

// ── LA LECTURE COMPLÈTE ─────────────────────────────────────────────────────
// `mail` : { subject, text, html } ; `texte` : le texte lisible (texteUtile). null ⇒ pas cette forme.
export function lireLivreAuPoint(mail, texte) {
  const titre = titreDuSujetLivre(mail && mail.subject);
  if (!titre) return null;
  const corps = propre(texte != null ? texte : `${(mail && mail.text) || ''}`);
  const codes = codesApresUtilise(corps);
  const invite = invitationRetrait(corps);
  // Le corps doit dire que le colis attend au point : un code à taper, ou l'invitation à le chercher.
  if (!codes.length && !invite) return null;
  const s = suiviDesLiens(mail);
  return {
    titre: titre.slice(0, 140),
    code: codes.length === 1 ? codes[0] : null,
    codesMultiples: codes.length > 1,
    lieu: lieuAdresseSuivante(corps),
    suivi: s ? s.suivi : '',
    carrier: s ? s.carrier : '',
    conv: conversationDesLiens(mail),
  };
}
