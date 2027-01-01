// ── src/robotFavoris.js — LE ROBOT DIT CE QUE FAIT L'AGENT DES FAVORIS (15 déc. 2026, ext. 5.651 `robotfavoris`) ──────────
// Julien (15 déc.) : « il faut que ça prévienne, par exemple le petit robot qui met, lorsque l'on se reconnecte, je vois que tu
// as des nouveaux favoris, je vais les envoyer… Parce que sinon on ne sait pas trop ce que fait l'extension, ni pourquoi elle
// est là. Si l'envoi des favoris a été fait… il faut vraiment que tout soit clair, parfait, net, précis. »
//
// UNE règle pure, la même pour l'extension (recopiée dans background.js par scripts/recopier-gardes-extension.cjs : le fond
// tient la SÉRIE, le robot de vinted.fr la dit, la présence la publie) et pour l'app (Messages → Favoris la montre). Rien ici
// ne lit ni n'écrit : on donne l'état d'avant et un ÉVÉNEMENT lu, on reçoit l'état d'après et la phrase (un code + des nombres,
// traduits par chacun dans sa langue).
//
// LA SÉRIE (par compte Vinted) : { v, id, debut, total, faits, messages, lots, lotPour, sautes, etat, code, jusqua, premier, n, at }
//   total     les NOUVEAUX favoris de la série (le serveur les compte : `aVenir`, les mêmes règles que son tri)
//   faits     les favoris écrits (un lot de 3 articles d'une même personne en couvre 3)
//   messages  les messages PARTIS et relus (« envoyé » se prouve : jamais compté sur un envoi incertain)
//   lots      combien de ces messages proposaient un lot ; `lotPour` le pseudo du dernier (pour « dont 1 lot pour @x »)
//   sautes    les favoris laissés (déjà contactés, plus en vente…), connus seulement à la fin (total − faits)
//   etat      'annonce' (vus, rien de parti) · 'cours' · 'arret' (avec `code`, et `jusqua` quand la reprise est datée) · 'fini'
//   premier   (15 déc., revue) l'heure PRÉVUE du premier message (ms), lue chez VRM : le favori attend 20 à 60 s avant son
//             message ; 0 = pas su (le robot dit alors « — », jamais une heure inventée)
//   n         compte les changements : le robot dit chaque version UNE fois.
// Les événements : { quoi: 'tour', aVenir, premierA } (aVenir null = pas su : rien ne change) · { quoi: 'envoye', couverts, lot: { pseudo } }
//   · { quoi: 'saute' } · { quoi: 'arret', code, jusqua } · { quoi: 'eteint' }.
import { AUTO_ECART_MS, AUTO_PREMIER_MS } from './favorisAuto.js';

// <robot-favoris-regle>
// L'écart entre deux messages automatiques, en minutes (celui du serveur, 1 à 2 min depuis le 15 déc.) : c'est lui que le robot dit.
export const RF_ECART_MIN = [Math.round(AUTO_ECART_MS[0] / 60000), Math.round(AUTO_ECART_MS[1] / 60000)];
// (15 déc., Julien : « Pk 25 mins fait direct ») Le premier message prévu d'ici là (au plus un écart) se dit « maintenant ».
export const RF_MAINTENANT_MS = AUTO_ECART_MS[1];
// L'attente avant le premier message d'un favori, en secondes (20 à 60 s) : le panneau la dit dans « Pourquoi ? ».
export const RF_PREMIER_S = [Math.round(AUTO_PREMIER_MS[0] / 1000), Math.round(AUTO_PREMIER_MS[1] / 1000)];
export const RF_CODES_ARRET = ['vinted', 'captcha', 'tout', 'pause', 'quota', 'jour', 'horaires', 'precieux', 'onglet', 'session', 'geste', 'offre', 'eteint',
  // 28 déc. (Julien : « les informations transmises par le robot ne sont vraiment pas claires ») : CHAQUE attente du moteur a son
  //   nom — la cadence ralentie par la note du compte (`reduite`), la limite des ACTIONS de l'heure (pas des messages : `actions`),
  //   la prudence de 24 h après un refus (`prudence`), un compte récent (`rodage`), et les courtes attentes de la discrétion
  //   (`attente`, avec `w` : ouverture · autre · serie · pause). Avant, elles se taisaient : le robot disait « J'envoie le premier
  //   maintenant » pendant que rien ne partait.
  'reduite', 'actions', 'prudence', 'rodage', 'attente'];
// 29 déc. : les arrêts qui reprennent SEULS (rien à faire) — la série les tient, le robot ne les redit pas.
export const RF_ARRETS_SEULS = ['quota', 'jour', 'reduite', 'actions', 'prudence', 'rodage', 'attente', 'vinted', 'horaires'];
// Les courtes attentes de la discrétion (porteDiscretion `quoi`) et leur nom dit.
export const RF_ATTENTES = { ouverture: 'ouverture', 'autre-compte': 'autre', serie: 'serie' };
// Les codes dont la phrase dit le NOMBRE de la limite (« 15 messages cette heure-ci ») ; sans nombre su ⇒ « Limite de l'heure ».
const RF_AVEC_N = ['quota', 'jour', 'reduite', 'actions', 'prudence', 'rodage'];
const RF_FINI_GARDE_MS = 30 * 60000, RF_VIE_MS = 24 * 3600000;
const rfEnt = (x) => { const n = Number(x); return Number.isSafeInteger(n) && n > 0 ? n : 0; };
const rfActive = (s) => !!s && ['annonce', 'cours', 'arret'].includes(s.etat);
// Une série lue (stockage, présence) remise en forme ; illisible ⇒ null (jamais une série inventée).
export function rfLue(s) {
  if (!s || typeof s !== 'object' || s.v !== 1 || !['annonce', 'cours', 'arret', 'fini'].includes(s.etat)) return null;
  const total = rfEnt(s.total), faits = Math.min(rfEnt(s.faits), Math.max(total, rfEnt(s.faits)));
  return { v: 1, id: String(s.id || '').replace(/[^\w-]/g, '').slice(0, 24), debut: rfEnt(s.debut), total: Math.max(total, faits), faits, messages: rfEnt(s.messages), lots: rfEnt(s.lots),
    lotPour: String(s.lotPour == null ? '' : s.lotPour).replace(/[\u0000-\u001f<>]/g, '').slice(0, 40), sautes: rfEnt(s.sautes), etat: s.etat,
    code: s.etat === 'arret' && RF_CODES_ARRET.includes(s.code) ? s.code : '', jusqua: rfEnt(s.jusqua), ...(s.etat === 'arret' && rfEnt(s.max) ? { max: rfEnt(s.max) } : {}),
    ...(s.etat === 'arret' && s.code === 'attente' ? { w: Object.values(RF_ATTENTES).includes(s.w) ? s.w : 'pause' } : {}), premier: rfEnt(s.premier), ...(rfEnt(s.ph) ? { ph: rfEnt(s.ph) } : {}), ...(rfEnt(s.av) ? { av: rfEnt(s.av) } : {}), n: rfEnt(s.n), at: rfEnt(s.at) };
}
// L'état d'après. Rend la MÊME référence quand rien ne change (l'appelant n'écrit rien), `null` quand la série s'efface.
export function rfSuivante(avant, ev, maintenant) {
  const t = Number(maintenant) || 0;
  let s = rfLue(avant);
  // Une série finie depuis 30 min, ou muette depuis 24 h, s'efface d'elle-même.
  if (s && ((s.etat === 'fini' && t - s.at > RF_FINI_GARDE_MS) || t - s.at > RF_VIE_MS)) s = null;
  const pose = (x) => Object.assign({}, x, { n: (x.n || 0) + 1, at: t });
  // ⚠️ 29 déc. (Julien : « le robot fait que de parler… il fait que de dire qu'on a 173 nouveaux favoris, il envoie le premier
  //    maintenant ») : un changement qui n'est PAS un événement (le retour d'une attente, un favori laissé, l'heure prévue rafraîchie,
  //    une limite qui reprend seule) met la série à jour SANS la redire (`tais` : `n` ne bouge pas). Le robot ne parle qu'à l'annonce
  //    d'un nouveau lot de favoris, à un message parti, à un arrêt qui demande SON geste, et à la fin.
  const tais = (x) => Object.assign({}, x, { at: t });
  const neuve = (total, premier) => ({ v: 1, id: 's' + t.toString(36), debut: t, total, faits: 0, messages: 0, lots: 0, lotPour: '', sautes: 0, etat: 'annonce', code: '', jusqua: 0, premier: rfEnt(premier), n: 0, at: t });
  const q = ev && ev.quoi;
  if (q === 'tour') {
    if (ev.aVenir == null || !Number.isSafeInteger(Number(ev.aVenir)) || Number(ev.aVenir) < 0) return s === null && avant ? null : avant;   // pas su : rien ne change
    const a = Number(ev.aVenir);
    // L'heure du premier message : posée une fois (tant que rien n'est parti) — le robot ne la redit pas à chaque tour.
    const p0 = rfEnt(ev.premierA), ph = rfEnt(ev.parHeure);
    if (a > 0) {
      if (!rfActive(s)) return pose(Object.assign(neuve(a, p0), ph ? { ph } : {}, { av: a }));
      const total = Math.max(s.total, s.faits + s.sautes + a);
      const etat = s.etat === 'arret' ? (s.faits ? 'cours' : 'annonce') : s.etat;
      // 29 déc. : l'heure prévue suit CHAQUE tour tant que rien n'est parti (avant : posée une fois, puis « maintenant » pour toujours).
      const premier = !s.faits && p0 ? p0 : s.premier;
      if (total === s.total && etat === s.etat && premier === s.premier && (!ph || ph === s.ph) && a === s.av) return avant;
      const x = Object.assign({}, s, { total, etat, premier, av: a, ...(ph ? { ph } : {}), code: etat === 'arret' ? s.code : '', jusqua: etat === 'arret' ? s.jusqua : 0 });
      // Plus de favoris qu'annoncé : un vrai événement (dit) ; sinon (retour d'une attente, heure rafraîchie) : rien de redit.
      return a > (s.av || 0) && total > s.total && !s.faits ? pose(x) : tais(x);   // de NOUVEAUX favoris (à venir en hausse), pas un favori laissé recompté
    }
    if (!rfActive(s)) return s === null && avant ? null : avant;
    return pose(Object.assign({}, s, { etat: 'fini', code: '', jusqua: 0, sautes: Math.max(s.sautes, s.total - s.faits) }));
  }
  if (q === 'envoye') {
    const c = Math.max(1, rfEnt(ev.couverts));
    const base = rfActive(s) ? s : neuve(c);
    const total = Math.max(base.total, base.faits + c);
    const lot = ev.lot && typeof ev.lot === 'object';
    return pose(Object.assign({}, base, { total, faits: Math.min(total, base.faits + c), messages: base.messages + 1, lots: base.lots + (lot ? 1 : 0),
      lotPour: lot ? String(ev.lot.pseudo == null ? '' : ev.lot.pseudo).replace(/[\u0000-\u001f<>]/g, '').slice(0, 40) : base.lotPour, etat: 'cours', code: '', jusqua: 0 }));
  }
  if (q === 'saute') {
    if (!rfActive(s)) return avant;
    return tais(Object.assign({}, s, { sautes: Math.min(s.sautes + 1, Math.max(0, s.total - s.faits)), etat: s.faits ? 'cours' : s.etat === 'arret' ? 'annonce' : s.etat, code: '', jusqua: 0 }));   // 29 déc. : un favori laissé ne se redit pas
  }
  if (q === 'arret') {
    if (!rfActive(s) || !RF_CODES_ARRET.includes(ev.code)) return avant;
    const jusqua = rfEnt(ev.jusqua), max = rfEnt(ev.max), w = ev.code === 'attente' ? (Object.values(RF_ATTENTES).includes(ev.w) ? ev.w : 'pause') : '';
    if (s.etat === 'arret' && s.code === ev.code && s.jusqua === jusqua && (s.max || 0) === max && (s.w || '') === w) return avant;
    const sansVieux = Object.assign({}, s); delete sansVieux.max; delete sansVieux.w;   // (28 déc.) la limite et l'attente d'un arrêt d'avant ne restent pas collées au suivant
    const x = Object.assign(sansVieux, { etat: 'arret', code: ev.code, jusqua, ...(max ? { max } : {}), ...(w ? { w } : {}) });
    // 29 déc. : une attente qui reprend SEULE (limite, discrétion, pause de Vinted, horaires) se lit en touchant le robot, elle ne se
    //    redit pas (`<robot-parle-vrai>`) ; seul un arrêt qui demande SON geste (captcha, « Tout arrêter », pause, onglet…) est dit.
    return RF_ARRETS_SEULS.includes(ev.code) ? tais(x) : pose(x);
  }
  if (q === 'eteint') return rfActive(s) ? pose(Object.assign({}, s, { etat: 'arret', code: 'eteint', jusqua: 0 })) : avant;
  return avant;
}
// LES PHRASES de la série : [{ cle, v }] (la 1re est la tête ; la 2e, s'il y en a une, la suit). Les clés existent dans le robot
// (vrm-capte.js, 5 langues) et dans l'app (`robotfav.*`, 5 langues). `null` : rien à dire.
export function rfPhrases(serie, maintenant) {
  const s = rfLue(serie);
  if (!s) return null;
  // L'annonce dit QUAND part le premier (`d` : l'heure prévue, en ms — chacun l'écrit « dans N min » à l'instant où il parle) ;
  // pas su ⇒ la phrase « _0 » qui dit « — ». (15 déc.) Prévu d'ici un écart au plus (`RF_MAINTENANT_MS`, l'horloge `maintenant`
  // de celui qui parle) ⇒ « J'envoie le premier maintenant » (`_maintenant`) ; horloge pas sue ⇒ l'heure, comme avant.
  if (s.etat === 'annonce') {
    const d = s.premier ? { d: s.premier } : null;
    // 29 déc. : « maintenant » seulement si l'heure prévue est vraiment là (ni passée depuis plus d'un écart, ni loin devant).
    const t = Number(maintenant), tout = d && Number.isFinite(t) && t > 0 && s.premier - t <= RF_MAINTENANT_MS && t - s.premier <= RF_MAINTENANT_MS;
    // Plus de favoris que SA limite de l'heure : le robot dit cette limite (le vrai rythme), pas l'écart entre deux messages.
    if (s.total > 1 && s.ph && s.total > s.ph) return [{ cle: 'annonce_heure', v: { n: s.total, h: s.ph } }];
    const v = Object.assign({ n: s.total, a: RF_ECART_MIN[0], b: RF_ECART_MIN[1] }, d || {});
    if (s.total === 1) return [{ cle: tout ? 'annonce_1_maintenant' : d ? 'annonce_1' : 'annonce_1_0', v: tout ? {} : d || {} }];
    return [{ cle: tout ? 'annonce_maintenant' : d ? 'annonce' : 'annonce_0', v: tout ? { n: s.total, a: RF_ECART_MIN[0], b: RF_ECART_MIN[1] } : v }];
  }
  if (s.etat === 'cours') return [{ cle: 'cours', v: { f: s.faits, n: s.total } }];
  if (s.etat === 'arret') {
    // Une reprise datée se dit à l'heure (`h`, en ms : chacun l'écrit dans sa langue) ; pas datée ⇒ la phrase sans heure (`_0`).
    // (28 déc.) une limite au nombre pas su se dit « Limite de l'heure » (jamais un nombre inventé) ; une attente courte dit son nom.
    const c0 = s.code || 'geste', val = RF_AVEC_N.includes(c0) && s.max && s.jusqua;   // (27 déc.) la valeur de la limite, quand elle est sue
    const c = RF_AVEC_N.includes(c0) && !val && c0 !== 'jour' ? 'quota' : c0 === 'attente' ? 'attente_' + (s.w || 'pause') : c0;
    const date = ['vinted', 'quota', 'jour'].includes(c) || /^attente_/.test(c);
    const tete = /^attente_/.test(c) && !s.jusqua ? { cle: 'arret_attente_pause_0', v: {} }
      : { cle: 'arret_' + c + (val ? '_n' : date && !s.jusqua ? '_0' : ''), v: val ? { h: s.jusqua, n: s.max } : date && s.jusqua ? { h: s.jusqua } : {} };
    return [tete, ...(s.faits ? [{ cle: 'cours', v: { f: s.faits, n: s.total } }] : [])];
  }
  // fini
  const l = [];
  // 29 déc. (revue favoris) un seul laissé : la phrase au singulier (« 1 laissé », jamais « 1 laissés »).
  if (!s.messages) { const k = s.sautes || s.total; l.push({ cle: k === 1 ? 'fini_rien_1' : 'fini_rien', v: { s: k } }); }
  else if (s.lots === 1 && s.lotPour) l.push({ cle: s.messages === 1 ? 'fini_lot_seul' : 'fini_lot', v: { m: s.messages, p: s.lotPour } });
  else if (s.lots > 0) l.push({ cle: 'fini_lots', v: { m: s.messages, l: s.lots } });
  else l.push({ cle: s.messages === 1 ? 'fini_1' : 'fini', v: { m: s.messages } });
  if (s.messages && s.sautes) l.push({ cle: s.sautes === 1 ? 'sautes_1' : 'sautes', v: { s: s.sautes } });
  return l;
}
// Les minutes jusqu'à `d` (ms), dites « dans N min » : au moins 1 (un message imminent ne part pas « dans 0 min »).
export function rfDans(d, maintenant) { const x = Number(d) - Number(maintenant); return Number.isFinite(x) ? Math.max(1, Math.ceil(x / 60000)) : null; }
// Le code d'arrêt d'un état de l'agent (le tour du fond ou la réponse du serveur) ; '' = ce n'est pas un arrêt à dire.
export function rfCodeArret(etat) {
  return ({ verification: 'captcha', 'tout-arrete': 'tout', pause: 'vinted', pause_vinted: 'vinted', pause_agent: 'pause', quota_heure: 'quota', quota_jour: 'jour', hors_horaires: 'horaires',
    precieux: 'precieux', onglet: 'onglet', session_vinted: 'session', a_verifier: 'geste', extension: 'geste', destinataire_non_prouve: 'geste', reglages: 'geste', message_risque: 'geste', capture: 'geste', offre: 'offre', eteint: 'eteint' })[String(etat || '')] || '';
}
// (28 déc.) L'ARRÊT À DIRE pour une attente des gardes d'un message aux favoris (`attenteAvantFavori` du fond : `{ ms, quoi, limite,
//   prudence, montee }`), avec la cadence APPLIQUÉE du compte (`cadenceEffective` : `applique.reduite`, `applique.reglage`). Rend
//   l'événement `{ quoi: 'arret', code, jusqua, max, w }` de la série, ou null (rien à attendre). Rien n'est deviné : la limite est
//   celle que la garde a comptée ; « ralentie » seulement quand la limite dite est SOUS son réglage et que la note l'a réduite.
export function rfArretDeGarde(av, cad, maintenant) {
  if (!av || !(Number(av.ms) > 0)) return null;
  const t = Number(maintenant) || 0, jusqua = t + Math.round(Number(av.ms)), max = rfEnt(av.limite);
  const ap = cad && cad.applique && typeof cad.applique === 'object' ? cad.applique : null;
  const q = String(av.quoi || '');
  if (q === 'jour') return { quoi: 'arret', code: 'jour', jusqua, max };
  if (q === 'heure') return { quoi: 'arret', code: av.montee ? 'rodage' : av.prudence ? 'prudence' : 'actions', jusqua, max };
  if (q === 'sorte') {
    const reg = ap && ap.reglage ? rfEnt(ap.reglage.favorisHeure) : 0;
    return { quoi: 'arret', code: ap && ap.reduite === true && (ap.par || []).includes('note') && max && reg && max < reg ? 'reduite' : 'quota', jusqua, max };
  }
  if (q === 'file-pause') return { quoi: 'arret', code: 'pause', jusqua: 0 };   // SA pause (« Pause après celle-ci », « Tout mettre en pause ») : son geste « Reprendre »
  return { quoi: 'arret', code: 'attente', w: RF_ATTENTES[q] || 'pause', jusqua };
}
// </robot-favoris-regle>
