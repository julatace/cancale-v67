// api/_lib/colis-rappel-textes.js
// ────────────────────────────────────────────────────────────────────────────
// (7 déc., lot notifs-serveur) LES MOTS DU RAPPEL DU MATIN ET DU RÉSUMÉ DU SOIR,
// dans les cinq langues de VRM (fr, en, es, it, de — décision du 11 nov. : « VRM se
// traduit »). Une règle, un propriétaire : `texteMatin` (api/ship-reminders.js) et
// `texteSoir` (api/_lib/notif-apercus.js) sont CE texte en français, et la règle de
// rédaction (`rediger`, sortes `colisMatin` / `resumeSoir`, api/_lib/notif-redaction.js)
// le refait dans la langue du compte au moment d'envoyer. Le français est mot pour mot
// celui d'avant (les bancs rappel-soir et ce-matin le jugent).
// Ajouts du lot (revue des notifications du serveur, 7 déc.) :
//   · le matin NOMME un site pas relu (« au moins … · eBay pas relu : peut-être plus »),
//     comme le soir — jamais un total partiel présenté complet (§5) ;
//   · le soir distingue « encore à déposer ce soir » (limite LUE d'aujourd'hui, pas
//     passée) de « déjà en retard » (limite lue ET dépassée, la règle de
//     api/_lib/limite-envoi.js) : un colis encore déposable n'est jamais dit en retard.
// Pur : aucune lecture, aucune écriture, aucun module Node.
// ────────────────────────────────────────────────────────────────────────────
import { heureCourte } from './limite-envoi.js';

const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const lg = (l) => { const x = String(l == null ? '' : l).toLowerCase().slice(0, 2); return LANGUES.includes(x) ? x : 'fr'; };
const pl = (n, un, plusieurs) => (n > 1 ? plusieurs : un);
// « 10:00 » ⇒ « 10 h » (fr), « 10:00 » (en, es, it), « 10 Uhr » (de).
export function heureLangue(hhmm, l = 'fr') {
  const L = lg(l);
  if (L === 'fr') return heureCourte(hhmm);
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
  if (!m) return '';
  if (L === 'de') return `${+m[1]}${m[2] === '00' ? '' : ':' + m[2]} Uhr`;
  return `${+m[1]}:${m[2]}`;
}

// ── LE MATIN ────────────────────────────────────────────────────────────────
const MATIN = {
  fr: {
    retard: (n) => `${n} en retard`, verifier: (n) => `${n} à vérifier sur Vinted — date estimée dépassée`,
    auj: "aujourd'hui", dem: 'demain',
    avec1: (mot, H) => `1 ${mot} avant ${H}`, avecN: (n, mot, H) => `${n} ${mot}, dont un avant ${H}`,
    quoi: (n) => `${n} colis à envoyer`, quoiSite: (n, s) => `${n} colis ${s} à envoyer`, quoiDont: (n, d) => `${n} colis à envoyer, dont ${d}`,
    et: ' et ', estimee: (n) => `${n} estimée${n > 1 ? 's' : ''}`, auMoins: (s) => `au moins ${s}`,
    manque: (sites, k) => `${sites} pas ${pl(k, 'relu', 'relus')} : peut-être plus.`,
    stop: (n) => (n > 1 ? `${n} acheteurs eBay ont demandé l'annulation : ne poste pas ces colis.` : "Un acheteur eBay a demandé l'annulation : ne poste pas ce colis."),
    tStop: 'Commande eBay : ne poste pas', tRetard: 'Colis en retard à expédier', t: 'Colis à expédier',
    voir: " Ouvre l'app pour les voir.", preparer: " Ouvre l'app pour les préparer.",
  },
  en: {
    retard: (n) => `${n} overdue`, verifier: (n) => `${n} to check on Vinted — estimated date passed`,
    auj: 'today', dem: 'tomorrow',
    avec1: (mot, H) => `1 ${mot} by ${H}`, avecN: (n, mot, H) => `${n} ${mot}, one by ${H}`,
    quoi: (n) => `${n} parcel${n > 1 ? 's' : ''} to send`, quoiSite: (n, s) => `${n} ${s} parcel${n > 1 ? 's' : ''} to send`, quoiDont: (n, d) => `${n} parcels to send, incl. ${d}`,
    et: ' and ', estimee: (n) => `${n} estimated`, auMoins: (s) => `at least ${s}`,
    manque: (sites) => `${sites} not read: maybe more.`,
    stop: (n) => (n > 1 ? `${n} eBay buyers asked to cancel: don't ship these parcels.` : "An eBay buyer asked to cancel: don't ship this parcel."),
    tStop: 'eBay order: do not ship', tRetard: 'Overdue parcels to ship', t: 'Parcels to ship',
    voir: ' Open the app to see them.', preparer: ' Open the app to prepare them.',
  },
  es: {
    retard: (n) => `${n} con retraso`, verifier: (n) => `${n} a comprobar en Vinted — fecha estimada pasada`,
    auj: 'hoy', dem: 'mañana',
    avec1: (mot, H) => `1 ${mot} antes de las ${H}`, avecN: (n, mot, H) => `${n} ${mot}, uno antes de las ${H}`,
    quoi: (n) => `${n} paquete${n > 1 ? 's' : ''} por enviar`, quoiSite: (n, s) => `${n} paquete${n > 1 ? 's' : ''} de ${s} por enviar`, quoiDont: (n, d) => `${n} paquetes por enviar, de ellos ${d}`,
    et: ' y ', estimee: (n) => `${n} estimada${n > 1 ? 's' : ''}`, auMoins: (s) => `al menos ${s}`,
    manque: (sites) => `${sites} sin leer: quizá haya más.`,
    stop: (n) => (n > 1 ? `${n} compradores de eBay pidieron anular: no envíes esos paquetes.` : 'Un comprador de eBay pidió anular: no envíes este paquete.'),
    tStop: 'Pedido eBay: no lo envíes', tRetard: 'Paquetes con retraso por enviar', t: 'Paquetes por enviar',
    voir: ' Abre la app para verlos.', preparer: ' Abre la app para prepararlos.',
  },
  it: {
    retard: (n) => `${n} in ritardo`, verifier: (n) => `${n} da verificare su Vinted — data stimata superata`,
    auj: 'oggi', dem: 'domani',
    avec1: (mot, H) => `1 ${mot} entro le ${H}`, avecN: (n, mot, H) => `${n} ${mot}, uno entro le ${H}`,
    quoi: (n) => `${n} pacc${n > 1 ? 'hi' : 'o'} da spedire`, quoiSite: (n, s) => `${n} pacc${n > 1 ? 'hi' : 'o'} ${s} da spedire`, quoiDont: (n, d) => `${n} pacchi da spedire, di cui ${d}`,
    et: ' e ', estimee: (n) => `${n} stimat${n > 1 ? 'e' : 'a'}`, auMoins: (s) => `almeno ${s}`,
    manque: (sites, k) => `${sites} non lett${k > 1 ? 'i' : 'o'}: forse di più.`,
    stop: (n) => (n > 1 ? `${n} acquirenti eBay hanno chiesto l'annullamento: non spedire questi pacchi.` : "Un acquirente eBay ha chiesto l'annullamento: non spedire questo pacco."),
    tStop: 'Ordine eBay: non spedire', tRetard: 'Pacchi in ritardo da spedire', t: 'Pacchi da spedire',
    voir: " Apri l'app per vederli.", preparer: " Apri l'app per prepararli.",
  },
  de: {
    retard: (n) => `${n} überfällig`, verifier: (n) => `${n} auf Vinted prüfen — geschätztes Datum überschritten`,
    auj: 'heute', dem: 'morgen',
    avec1: (mot, H) => `1 ${mot} bis ${H}`, avecN: (n, mot, H) => `${n} ${mot}, eins bis ${H}`,
    quoi: (n) => `${n} Paket${n > 1 ? 'e' : ''} zu versenden`, quoiSite: (n, s) => `${n} ${s}-Paket${n > 1 ? 'e' : ''} zu versenden`, quoiDont: (n, d) => `${n} Pakete zu versenden, davon ${d}`,
    et: ' und ', estimee: (n) => `${n} geschätzt`, auMoins: (s) => `mindestens ${s}`,
    manque: (sites) => `${sites} nicht gelesen: evtl. mehr.`,
    stop: (n) => (n > 1 ? `${n} eBay-Käufer haben die Stornierung beantragt: diese Pakete nicht senden.` : 'Ein eBay-Käufer hat die Stornierung beantragt: dieses Paket nicht senden.'),
    tStop: 'eBay-Bestellung: nicht senden', tRetard: 'Überfällige Pakete zu versenden', t: 'Pakete zu versenden',
    voir: ' Öffne die App, um sie zu sehen.', preparer: ' Öffne die App, um sie vorzubereiten.',
  },
};
const maj = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// Le texte du matin. `manque` : les sites dont les colis n'ont pas pu être lus (« au moins »).
// `vinted.premier` : la limite la plus proche de chaque classe (son heure, si lue).
export function redigerColisMatin({ overdue = 0, aVerifier = 0, dueToday = 0, dueTomorrow = 0, ebayDus = 0, vestiaireDus = 0, nePasPoster = 0, vinted = null, manque = null } = {}, langue = 'fr') {
  const W = MATIN[lg(langue)];
  const total = overdue + aVerifier + dueToday + dueTomorrow;
  const premier = (vinted && vinted.premier) || {};
  const manques = Array.isArray(manque) ? manque.filter(Boolean) : [];
  const avec = (n, mot, p) => {
    const H = p && p.heure ? heureLangue(p.heure, langue) : '';
    if (!H) return `${n} ${mot}`;
    return n === 1 ? W.avec1(mot, H) : W.avecN(n, mot, H);
  };
  const parts = [];
  if (overdue) parts.push(W.retard(overdue));
  if (aVerifier) parts.push(W.verifier(aVerifier));
  if (dueToday) parts.push(avec(dueToday, W.auj, premier.aujourdhui));
  if (dueTomorrow) parts.push(avec(dueTomorrow, W.dem, premier.demain));
  const dont = [ebayDus ? `${ebayDus} eBay` : '', vestiaireDus ? `${vestiaireDus} Vestiaire` : ''].filter(Boolean);
  // Un site pas relu : le total n'est qu'un plancher (« au moins »), et « N colis eBay » ne se dit pas
  // (les colis d'un site manquant ne sont pas comptés, ils existent peut-être).
  const quoi0 = !dont.length ? W.quoi(total)
    : ebayDus === total && !manques.length ? W.quoiSite(total, 'eBay')
    : vestiaireDus === total && !manques.length ? W.quoiSite(total, 'Vestiaire')
    : W.quoiDont(total, dont.join(W.et));
  const quoi = manques.length ? W.auMoins(quoi0) : quoi0;
  const est = vinted && vinted.estimees ? vinted.estimees.estimeeDepassee + vinted.estimees.aujourdhui + vinted.estimees.demain : 0;
  const detail = [...parts, est ? W.estimee(est) : ''].filter(Boolean).join(' · ');
  const corps0 = total > 0 ? `${quoi} (${detail}).` : '';
  const stop = nePasPoster ? ` ${W.stop(nePasPoster)}` : '';
  const ph = manques.length && (total > 0 || nePasPoster) ? W.manque(manques.join(W.et), manques.length) : '';
  // Le site pas relu ne tombe JAMAIS sous la coupe des 90 : le détail entre parenthèses part avant lui.
  const corps = !ph ? corps0 : (`${corps0} ${ph}` + stop).trim().length <= 90 || total <= 0 ? `${corps0} ${ph}`.trim() : `${quoi}. ${ph}`;
  const fin = ebayDus || vestiaireDus || nePasPoster ? W.voir : W.preparer;
  const b0 = maj((corps + stop).trim());
  const body = (b0 + fin).length <= 90 ? b0 + fin : b0.length <= 90 || !stop ? b0 : maj(((total > 0 ? `${quoi}.` : '') + stop).trim());
  return { title: nePasPoster && !total ? W.tStop : overdue ? W.tRetard : W.t, body };
}

// ── LE SOIR ─────────────────────────────────────────────────────────────────
const SOIR = {
  fr: {
    demainT: 'Demain : ', am: 'au moins ', colisN: (n) => `${n} colis`, retraitsN: (n) => `${n} ${pl(n, 'retrait', 'retraits')}`, offresN: (n) => `${n} ${pl(n, 'offre Vestiaire', 'offres Vestiaire')}`,
    tColis: (am, n) => `Demain : ${am}${n} colis à déposer`, tRetraits: (n) => `Demain : ${n} colis à retirer`, tOffres: (n) => `Demain : ${n} ${pl(n, 'offre Vestiaire expire', 'offres Vestiaire expirent')}`,
    dem1H: (H) => `1 avant ${H}`, dem1: '1 colis à déposer', demNH: (n, H) => `${n} à déposer, le premier avant ${H}`, demN: (n) => `${n} colis à déposer`,
    ceSoir: (n, H) => `${n} encore à déposer ce soir${H ? `, avant ${H}` : ''}`,
    retard: (n) => `${n} déjà en retard`, verif: (n) => `${n} ${pl(n, 'date estimée passée', 'dates estimées passées')} : vérifie sur Vinted`,
    retraitLieu: (l) => `dernier jour pour retirer à ${l}`, retraitsN2: (n) => `dernier jour pour ${n} retraits`,
    offres: (n) => `${n} ${pl(n, 'offre Vestiaire expire', 'offres Vestiaire expirent')} demain soir`,
    manque: (s, k) => `${s} pas ${pl(k, 'relu', 'relus')} : peut-être plus`, et: ' et ', deux: ' : ',
  },
  en: {
    demainT: 'Tomorrow: ', am: 'at least ', colisN: (n) => `${n} parcel${n > 1 ? 's' : ''}`, retraitsN: (n) => `${n} pickup${n > 1 ? 's' : ''}`, offresN: (n) => `${n} Vestiaire offer${n > 1 ? 's' : ''}`,
    tColis: (am, n) => `Tomorrow: ${am}${n} parcel${n > 1 ? 's' : ''} to drop off`, tRetraits: (n) => `Tomorrow: ${n} parcel${n > 1 ? 's' : ''} to pick up`, tOffres: (n) => `Tomorrow: ${n} Vestiaire offer${n > 1 ? 's expire' : ' expires'}`,
    dem1H: (H) => `1 by ${H}`, dem1: '1 parcel to drop off', demNH: (n, H) => `${n} to drop off, first by ${H}`, demN: (n) => `${n} parcels to drop off`,
    ceSoir: (n, H) => `${n} still to drop off tonight${H ? `, by ${H}` : ''}`,
    retard: (n) => `${n} already overdue`, verif: (n) => `${n} estimated date${n > 1 ? 's' : ''} passed: check on Vinted`,
    retraitLieu: (l) => `last day to pick up at ${l}`, retraitsN2: (n) => `last day for ${n} pickups`,
    offres: (n) => `${n} Vestiaire offer${n > 1 ? 's expire' : ' expires'} tomorrow evening`,
    manque: (s) => `${s} not read: maybe more`, et: ' and ', deux: ': ',
  },
  es: {
    demainT: 'Mañana: ', am: 'al menos ', colisN: (n) => `${n} paquete${n > 1 ? 's' : ''}`, retraitsN: (n) => `${n} recogida${n > 1 ? 's' : ''}`, offresN: (n) => `${n} oferta${n > 1 ? 's' : ''} de Vestiaire`,
    tColis: (am, n) => `Mañana: ${am}${n} paquete${n > 1 ? 's' : ''} por entregar`, tRetraits: (n) => `Mañana: ${n} paquete${n > 1 ? 's' : ''} por recoger`, tOffres: (n) => `Mañana: ${n} oferta${n > 1 ? 's de Vestiaire caducan' : ' de Vestiaire caduca'}`,
    dem1H: (H) => `1 antes de las ${H}`, dem1: '1 paquete por entregar', demNH: (n, H) => `${n} por entregar, el primero antes de las ${H}`, demN: (n) => `${n} paquetes por entregar`,
    ceSoir: (n, H) => `${n} aún por entregar esta noche${H ? `, antes de las ${H}` : ''}`,
    retard: (n) => `${n} ya con retraso`, verif: (n) => `${n} fecha${n > 1 ? 's estimadas pasadas' : ' estimada pasada'}: compruébalo en Vinted`,
    retraitLieu: (l) => `último día para recoger en ${l}`, retraitsN2: (n) => `último día para ${n} recogidas`,
    offres: (n) => `${n} oferta${n > 1 ? 's de Vestiaire caducan' : ' de Vestiaire caduca'} mañana por la noche`,
    manque: (s) => `${s} sin leer: quizá haya más`, et: ' y ', deux: ': ',
  },
  it: {
    demainT: 'Domani: ', am: 'almeno ', colisN: (n) => `${n} pacc${n > 1 ? 'hi' : 'o'}`, retraitsN: (n) => `${n} ritir${n > 1 ? 'i' : 'o'}`, offresN: (n) => `${n} offert${n > 1 ? 'e' : 'a'} Vestiaire`,
    tColis: (am, n) => `Domani: ${am}${n} pacc${n > 1 ? 'hi' : 'o'} da consegnare`, tRetraits: (n) => `Domani: ${n} pacc${n > 1 ? 'hi' : 'o'} da ritirare`, tOffres: (n) => `Domani: ${n} ${n > 1 ? 'offerte Vestiaire scadono' : 'offerta Vestiaire scade'}`,
    dem1H: (H) => `1 entro le ${H}`, dem1: '1 pacco da consegnare', demNH: (n, H) => `${n} da consegnare, il primo entro le ${H}`, demN: (n) => `${n} pacchi da consegnare`,
    ceSoir: (n, H) => `${n} ancora da consegnare stasera${H ? `, entro le ${H}` : ''}`,
    retard: (n) => `${n} già in ritardo`, verif: (n) => `${n} ${n > 1 ? 'date stimate superate' : 'data stimata superata'}: verifica su Vinted`,
    retraitLieu: (l) => `ultimo giorno per ritirare a ${l}`, retraitsN2: (n) => `ultimo giorno per ${n} ritiri`,
    offres: (n) => `${n} ${n > 1 ? 'offerte Vestiaire scadono' : 'offerta Vestiaire scade'} domani sera`,
    manque: (s, k) => `${s} non lett${k > 1 ? 'i' : 'o'}: forse di più`, et: ' e ', deux: ': ',
  },
  de: {
    demainT: 'Morgen: ', am: 'mindestens ', colisN: (n) => `${n} Paket${n > 1 ? 'e' : ''}`, retraitsN: (n) => `${n} Abholung${n > 1 ? 'en' : ''}`, offresN: (n) => `${n} Vestiaire-Angebot${n > 1 ? 'e' : ''}`,
    tColis: (am, n) => `Morgen: ${am}${n} Paket${n > 1 ? 'e' : ''} abzugeben`, tRetraits: (n) => `Morgen: ${n} Paket${n > 1 ? 'e' : ''} abzuholen`, tOffres: (n) => `Morgen: ${n} Vestiaire-${n > 1 ? 'Angebote laufen ab' : 'Angebot läuft ab'}`,
    dem1H: (H) => `1 bis ${H}`, dem1: '1 Paket abzugeben', demNH: (n, H) => `${n} abzugeben, das erste bis ${H}`, demN: (n) => `${n} Pakete abzugeben`,
    ceSoir: (n, H) => `${n} noch heute Abend abzugeben${H ? `, bis ${H}` : ''}`,
    retard: (n) => `${n} bereits überfällig`, verif: (n) => `${n} ${n > 1 ? 'geschätzte Daten' : 'geschätztes Datum'} überschritten: auf Vinted prüfen`,
    retraitLieu: (l) => `letzter Abholtag bei ${l}`, retraitsN2: (n) => `letzter Tag für ${n} Abholungen`,
    offres: (n) => `${n} Vestiaire-${n > 1 ? 'Angebote laufen' : 'Angebot läuft'} morgen Abend ab`,
    manque: (s) => `${s} nicht gelesen: evtl. mehr`, et: ' und ', deux: ': ',
  },
};
const lieuCourt = (l) => String(l || '').split(',')[0].trim().slice(0, 30);
//   colis    : { demain, heure, ceSoir, heureCeSoir, retard, aVerifier, nums: { demain, ceSoir, retard } }
//   retraits : { n, lieu } ; offres : { n } ; manque : les sources de colis pas relues.
export function redigerResumeSoir({ colis = null, retraits = null, offres = null, manque = null } = {}, langue = 'fr') {
  const W = SOIR[lg(langue)];
  const c = colis || {};
  const nDemain = c.demain || 0, nCeSoir = c.ceSoir || 0, nRetard = c.retard || 0, nVerif = c.aVerifier || 0;
  const nColis = nDemain + nCeSoir + nRetard + nVerif;
  const nRetraits = (retraits && retraits.n) || 0, nOffres = (offres && offres.n) || 0;
  const manques = Array.isArray(manque) ? manque.filter(Boolean) : [];
  const am = manques.length ? W.am : '';
  const sortes = [nColis, nRetraits, nOffres].filter((x) => x > 0).length;
  const title = sortes > 1
    ? W.demainT + [nColis ? `${am}${W.colisN(nColis)}` : '', nRetraits ? W.retraitsN(nRetraits) : '', nOffres ? W.offresN(nOffres) : ''].filter(Boolean).join(', ')
    : nColis ? W.tColis(am, nColis) : nRetraits ? W.tRetraits(nRetraits) : W.tOffres(nOffres);
  const H = c.heure ? heureLangue(c.heure, langue) : '';
  const Hs = c.heureCeSoir ? heureLangue(c.heureCeSoir, langue) : '';
  const corps = (avecNums) => {
    const nums = avecNums && c.nums ? c.nums : {};
    const liste = (l) => { const v = Array.isArray(l) ? l.filter(Boolean) : []; return v.length ? W.deux + v.slice(0, 3).map((x) => 'N°' + x).join(', ') + (v.length > 3 ? ` +${v.length - 3}` : '') : ''; };
    const phrases = [];
    if (nDemain) phrases.push((nDemain === 1 ? (H ? W.dem1H(H) : W.dem1) : (H ? W.demNH(nDemain, H) : W.demN(nDemain))) + liste(nums.demain));
    if (nCeSoir) phrases.push(W.ceSoir(nCeSoir, Hs) + liste(nums.ceSoir));
    if (nRetard) phrases.push(W.retard(nRetard) + liste(nums.retard));
    if (nVerif) phrases.push(W.verif(nVerif));
    if (nRetraits) phrases.push(nRetraits === 1 && lieuCourt(retraits.lieu) ? W.retraitLieu(lieuCourt(retraits.lieu)) : W.retraitsN2(nRetraits));
    if (nOffres) phrases.push(W.offres(nOffres));
    if (manques.length && nColis) phrases.push(W.manque(manques.join(W.et), manques.length));
    return phrases.join(' · ');
  };
  let b = corps(true);
  if (b.length > 90) b = corps(false);
  return { title, body: maj(b) };
}
