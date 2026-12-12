// ── src/decisions/textes.js — CE QUE DIT UNE DÉCISION DE VRM (11 déc. 2026, lot decisions-expliquees) ─────────────────────
// Julien (11 déc.) refuse la feuille plein écran : il veut les petits pop-up du haut qu'il adore (l'île, src/natif/Ile.jsx),
// avec leur animation d'apparition. Ce module (pur, sans React) fabrique le CONTENU de ces îles à partir des décisions triées
// par ./regle.js (`aDire`, `grouper`) :
//   · une décision seule : « Colis parti · N° 301 » (fort), la preuve dessous (« Suivi Chronopost · déposé à 13 h 55 »), le
//     titre court de l'article au-dessus, sa photo à gauche ; « Pas parti ? » (discret, à droite) sur un colis ; un appui long
//     montre le n° de suivi (caché sinon) ;
//   · plusieurs décisions de la même famille arrivées ensemble : UNE île groupée (« 3 colis partis », les N° dessous, deux
//     photos), le détail au toucher (une ligne par décision, chacune avec sa preuve et son geste).
// Tout texte par tr() ; la phrase de la preuve vient de la même source que la décision (§5).
import { tr, heure as heureLoc, langueCourante } from '../i18n/index.js';
import { grouper } from './regle.js';

const NOM_TRANSP = { mondialrelay: 'Mondial Relay', chronopost: 'Chronopost', vinted: 'Vinted Go', colissimo: 'Colissimo', relaiscolis: 'Relais Colis', ups: 'UPS', dpd: 'DPD', dhl: 'DHL', gls: 'GLS' };
const nomTransp = (c) => NOM_TRANSP[String(c || '').toLowerCase()] || '';
const ETAT_EMAIL = { transit: 'enRoute', available: 'auRelais', delivered: 'livre', retour: 'reparti' };
const ETAT_VINTED = { 300: 'expedie', 310: 'depose', 350: 'expedie', 400: 'livre', 600: 'reparti' };

// L'heure de Paris, et « hier » quand ce n'était pas aujourd'hui (la feuille ne parle que des 48 dernières heures).
export function quand(at, maintenant = Date.now()) {
  if (!Number.isFinite(at)) return '';
  // « 14 h 12 » en français (l'heure écrite comme Julien l'écrit) ; les autres langues gardent leur forme.
  const h0 = heureLoc(at, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' });
  const h = langueCourante() === 'fr' ? String(h0).replace(/^0?(\d{1,2}):(\d{2})$/, '$1\u00a0h\u00a0$2') : h0;
  const jour = (t) => { try { return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris' }).format(new Date(t)); } catch (_) { return ''; } };
  if (jour(at) === jour(maintenant)) return tr('dec.aHeure', { h });
  if (jour(at) === jour(maintenant - 864e5)) return tr('dec.hier', { h });
  let j = ''; try { j = new Intl.DateTimeFormat(langueCourante() || 'fr', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' }).format(new Date(at)); } catch (_) { j = ''; }
  return tr('dec.leJour', { j, h });
}

// CE QUE VRM A FAIT (une ligne courte).
export function texteFait(d) {
  if (d.type === 'colis_parti') return tr('dec.fait.colis');
  if (d.type === 'colis_a_verifier') return tr('dec.fait.colisVerifier');
  if (d.type === 'annonce_masquee') return tr('dec.fait.masquee');
  if (d.type === 'annonce_demasquee') return tr('dec.fait.demasquee');
  if (d.type === 'ebay_retrait') return tr('dec.fait.ebay');
  if (d.type === 'lbc_pause_auto') return tr('dec.fait.lbc');
  if (d.type === 'numero_reattribue') return d.de ? tr('dec.fait.numeroDe', { de: d.de, num: d.num }) : tr('dec.fait.numero', { num: d.num });
  return '';
}
// POURQUOI, avec la preuve (la source de la déduction, en quelques mots).
export function textePourquoi(d) {
  if (d.type === 'colis_parti' || d.type === 'colis_a_verifier') {
    const s = d.depart || {}; const t = nomTransp(s.carrier);
    if (s.cle === 'suivi') return s.heure && Number.isFinite(s.at) ? tr('dec.src.suiviDepose', { t: t || tr('dec.transporteur'), h: quand(s.at) }) : tr('dec.src.suivi', { t: t || tr('dec.transporteur') });
    if (s.cle === 'email-depot') return t ? tr('dec.src.emailDepot', { t }) : tr('dec.src.emailDepotSeul');
    if (s.cle === 'email') return tr('dec.src.email', { t: t || tr('dec.transporteur'), etat: tr('dec.etat.' + (ETAT_EMAIL[s.etat] || 'enRoute')) });
    if (s.cle === 'vinted') return tr('dec.src.vinted', { etat: tr('dec.etat.' + (ETAT_VINTED[s.etat] || 'expedie')) });
    if (s.cle === 'finalisee') return tr('dec.src.finalisee');
    if (s.cle === 'recue') return tr('dec.src.recue');
    if (s.cle === 'email-vinted') return tr('dec.src.emailVinted');
    return '';
  }
  if (d.type === 'annonce_masquee' || d.type === 'ebay_retrait') return tr('dec.pq.vendueAilleurs');
  if (d.type === 'lbc_pause_auto') return tr('dec.pq.memeArticle');
  if (d.type === 'annonce_demasquee') return tr('dec.pq.annulee');
  if (d.type === 'numero_reattribue') return tr('dec.pq.doublon');
  return '';
}
const estColis = (d) => d.type === 'colis_parti' || d.type === 'colis_a_verifier';
const avecNum = (t, num) => (num ? tr('dec.ban.avecNum', { t, n: num }) : t);
// La ligne forte d'une décision seule.
export function titreDecision(d, quoi) {
  const num = quoi && quoi.num ? String(quoi.num) : '';
  if (d.type === 'colis_parti') return avecNum(tr('dec.ban.colis'), num);
  if (d.type === 'colis_a_verifier') return avecNum(tr('dec.ban.verifier'), num);
  if (d.type === 'numero_reattribue') return texteFait(d);
  return avecNum(texteFait(d), num);
}
// Les îles d'une série de décisions : une par groupe (./regle.js `grouper`). `quoiDe(d)` ⇒ { num, titre, photo } par
// IDENTITÉ ; `ouvrir(d, quoi)` ouvre la vente / l'article. Rend des entrées de la file de l'île (src/natif/ile.js).
// `annulerDe(d)` (facultatif) : pour une annonce MASQUÉE sur Vinted, { ok, faire, court, long } — « Annuler » la remet en vue
// par la voie habituelle (commande pour l'extension, compte de l'onglet, plafonds, `peutAgir`) ; `ok` faux ⇒ bouton éteint,
// sa raison COURTE dite à côté (11 déc., décision de Julien). `null` ⇒ pas d'« Annuler ».
function actionsDe(d, quoi, colis, ouvrir, annulerDe) {
  if (colis) return [{ libelle: tr('dec.pasParti'), faire: () => ouvrir(d, quoi), attrs: { 'data-dec-geste': 'pas-parti' } }];
  if (d.type !== 'annonce_masquee' || typeof annulerDe !== 'function') return [];
  let a = null; try { a = annulerDe(d, quoi); } catch (_) { a = null; }
  if (!a || typeof a.faire !== 'function') return [];
  return [
    { libelle: tr('dec.voir'), faire: () => ouvrir(d, quoi), attrs: { 'data-dec-geste': 'voir' } },
    a.ok ? { libelle: tr('dec.annuler'), faire: a.faire, attrs: { 'data-dec-geste': 'annuler' } }
      : { libelle: tr('dec.annuler'), faire: () => {}, eteint: true, raison: String(a.court || ''), raisonLongue: String(a.long || ''), attrs: { 'data-dec-geste': 'annuler', 'data-dec-eteint': '1' } },
  ];
}

export function ilesDecisions(dites, quoiDe, ouvrir, annulerDe = null) {
  const out = [];
  for (const g of grouper(dites)) {
    const lignes = g.lignes.map((d) => {
      const quoi = quoiDe(d) || {};
      const colis = estColis(d);
      return {
        d, quoi, cle: d.cleDecision, photo: quoi.photo || '', titre: String(quoi.titre || ''),
        t1: titreDecision(d, quoi), t2: textePourquoi(d), t3: colis && d.suivi ? tr('dec.suiviN', { n: d.suivi }) : '',
        ouvrir: () => ouvrir(d, quoi),
        actions: actionsDe(d, quoi, colis, ouvrir, annulerDe),
        attrs: { 'data-dec-cle': d.cleDecision, 'data-dec-type': d.type, 'data-dec-pourquoi': d.depart ? d.depart.cle : d.type },
      };
    });
    const cles = lignes.map((l) => l.cle).join(' ');
    const commun = { sorte: 'decision', forme: 'decision', attendre: true, icone: g.id === 'numeros' ? 'tag' : g.id === 'retraits' ? 'eye' : 'box' };
    if (lignes.length === 1) {
      const l = lignes[0];
      out.push(Object.assign({}, commun, {
        cle: 'dec:' + cles, t0: l.titre, t1: l.t1, t2: l.t2, t3: l.t3, photo: l.photo, ouvrir: l.ouvrir,
        actions: l.actions, actionDroite: l.actions.length === 1, duree: 5000,
        attrs: Object.assign({ 'data-dec-ile': g.id, 'data-dec-n': '1', 'data-dec-cles': cles }, l.attrs),
      }));
      continue;
    }
    const nums = lignes.map((l) => l.quoi.num).filter(Boolean);
    const photos = lignes.map((l) => l.photo).filter(Boolean);
    out.push(Object.assign({}, commun, {
      cle: 'dec:' + cles, t1: tr(g.id === 'retraits' && lignes.some((l) => l.d.type === 'annonce_demasquee') ? 'dec.titre.retraitsMaj' : 'dec.titre.' + g.id, { n: lignes.length }),
      t2: nums.length ? tr('dec.ban.nums', { l: nums.slice(0, 4).join(', ') + (nums.length > 4 ? '…' : '') }) : tr('dec.ban.toucher'),
      photos: photos.length >= 2 ? photos.slice(0, 2) : undefined, photo: photos[0] || '', duree: 6000,
      detail: lignes.map((l) => ({ cle: l.cle, photo: l.photo, t0: l.titre, t1: l.t1, t2: l.t2, t3: l.t3, ouvrir: l.ouvrir, actions: l.actions, attrs: l.attrs })),
      attrs: { 'data-dec-ile': g.id, 'data-dec-n': String(lignes.length), 'data-dec-cles': cles },
    }));
  }
  return out;
}
