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
// (11 déc., train des oubliés) Le résumé du soir de main (9 déc., lot resume-soir-20h : retraits « demain » et
// lieu du dernier jour, titre ≤ 40) avec la classe `ceSoir` de #1851 (7 déc.).
// (9 déc., lot resume-soir-20h) LES MOTS DU RÉSUMÉ, dans la langue du compte (Paramètres → Langue,
// `langueDuVendeur`) : le français fait foi (textes validés gardés), les quatre autres le suivent.
//   retraits : { n, demain, lieu } — `n` = TOUS les colis à retirer (arrivée prouvée, aucune fin prouvée :
//              api/_lib/suivi-colis.js `rappelsRetraitDuJour`, jourCible 'tous') ; `demain` = ceux dont le
//              dernier jour LU est demain ; `lieu` = le point quand il n'y en a qu'un.
const lieuCourt = (l) => String(l || '').split(',')[0].trim().slice(0, 30);
const MOTS_SOIR = {
  fr: { tColis: (n) => `${n} colis`, tRetraits: (n) => `${n} ${pl(n, 'retrait', 'retraits')}`, tOffres: (n) => `${n} ${pl(n, 'offre Vestiaire', 'offres Vestiaire')}`, demain: 'Demain', sep: ' : ', aDeposer: (n) => `${n} à déposer`, aRetirer: (n) => `${n} à retirer`, offresCourt: (n) => `${n} ${pl(n, 'offre', 'offres')}`,
    colisADeposer: (n) => `${n} colis à déposer`, colisARetirer: (n) => `${n} colis à retirer`,
    offresExpirent: (n) => `${n} ${pl(n, 'offre Vestiaire expire', 'offres Vestiaire expirent')}`, auMoins: 'au moins ',
    heure: (h) => heureCourte(h), unAvant: (H) => `1 avant ${H}`, unColis: '1 colis à déposer', nPremier: (n, H) => `${n} à déposer, le premier avant ${H}`,
    ceSoir: (n, H) => `${n} encore à déposer ce soir${H ? `, avant ${H}` : ''}`, retard: (n) => `${n} déjà en retard`, verif: (n) => `${n} ${pl(n, 'date estimée passée', 'dates estimées passées')} : vérifie sur Vinted`,
    dernierA: (l) => `dernier jour pour retirer à ${l}`, dernierN: (n) => `dernier jour pour ${n} ${pl(n, 'retrait', 'retraits')}`, retirerA: (l) => `à retirer à ${l}`, autres: (n) => `${n} ${pl(n, 'autre', 'autres')} à retirer`,
    expireSoir: (n) => `${n} ${pl(n, 'offre Vestiaire expire', 'offres Vestiaire expirent')} demain soir`, manque: (m, k) => `${m} pas ${pl(k, 'relu', 'relus')} : peut-être plus`, et: ' et ' },
  en: { tColis: (n) => `${n} ${pl(n, 'parcel', 'parcels')}`, tRetraits: (n) => `${n} ${pl(n, 'pickup', 'pickups')}`, tOffres: (n) => `${n} Vestiaire ${pl(n, 'offer', 'offers')}`, demain: 'Tomorrow', sep: ': ', aDeposer: (n) => `${n} to drop off`, aRetirer: (n) => `${n} to pick up`, offresCourt: (n) => `${n} ${pl(n, 'offer', 'offers')}`,
    colisADeposer: (n) => `${n} ${pl(n, 'parcel', 'parcels')} to drop off`, colisARetirer: (n) => `${n} ${pl(n, 'parcel', 'parcels')} to pick up`,
    offresExpirent: (n) => `${n} Vestiaire ${pl(n, 'offer expires', 'offers expire')}`, auMoins: 'at least ',
    heure: (h) => h, unAvant: (H) => `1 by ${H}`, unColis: '1 parcel to drop off', nPremier: (n, H) => `${n} to drop off, the first by ${H}`,
    ceSoir: (n, H) => `${n} still to drop off tonight${H ? `, by ${H}` : ''}`, retard: (n) => `${n} already late`, verif: (n) => `${n} estimated ${pl(n, 'date', 'dates')} passed: check on Vinted`,
    dernierA: (l) => `last day to pick up at ${l}`, dernierN: (n) => `last day for ${n} ${pl(n, 'pickup', 'pickups')}`, retirerA: (l) => `to pick up at ${l}`, autres: (n) => `${n} more to pick up`,
    expireSoir: (n) => `${n} Vestiaire ${pl(n, 'offer expires', 'offers expire')} tomorrow evening`, manque: (m) => `${m} not re-read: maybe more`, et: ' and ' },
  es: { tColis: (n) => `${n} ${pl(n, 'paquete', 'paquetes')}`, tRetraits: (n) => `${n} ${pl(n, 'recogida', 'recogidas')}`, tOffres: (n) => `${n} ${pl(n, 'oferta', 'ofertas')} Vestiaire`, demain: 'Mañana', sep: ': ', aDeposer: (n) => `${n} por entregar`, aRetirer: (n) => `${n} por recoger`, offresCourt: (n) => `${n} ${pl(n, 'oferta', 'ofertas')}`,
    colisADeposer: (n) => `${n} ${pl(n, 'paquete', 'paquetes')} por entregar`, colisARetirer: (n) => `${n} ${pl(n, 'paquete', 'paquetes')} por recoger`,
    offresExpirent: (n) => `${n} ${pl(n, 'oferta Vestiaire caduca', 'ofertas Vestiaire caducan')}`, auMoins: 'al menos ',
    heure: (h) => h, unAvant: (H) => `1 antes de las ${H}`, unColis: '1 paquete por entregar', nPremier: (n, H) => `${n} por entregar, el primero antes de las ${H}`,
    ceSoir: (n, H) => `${n} aún por entregar esta noche${H ? `, antes de las ${H}` : ''}`, retard: (n) => `${n} ya con retraso`, verif: (n) => `${n} ${pl(n, 'fecha estimada pasada', 'fechas estimadas pasadas')}: compruébalo en Vinted`,
    dernierA: (l) => `último día para recoger en ${l}`, dernierN: (n) => `último día para ${n} ${pl(n, 'recogida', 'recogidas')}`, retirerA: (l) => `por recoger en ${l}`, autres: (n) => `${n} más por recoger`,
    expireSoir: (n) => `${n} ${pl(n, 'oferta Vestiaire caduca', 'ofertas Vestiaire caducan')} mañana por la noche`, manque: (m) => `${m} sin releer: quizá más`, et: ' y ' },
  it: { tColis: (n) => `${n} ${pl(n, 'pacco', 'pacchi')}`, tRetraits: (n) => `${n} ${pl(n, 'ritiro', 'ritiri')}`, tOffres: (n) => `${n} ${pl(n, 'offerta', 'offerte')} Vestiaire`, demain: 'Domani', sep: ': ', aDeposer: (n) => `${n} da consegnare`, aRetirer: (n) => `${n} da ritirare`, offresCourt: (n) => `${n} ${pl(n, 'offerta', 'offerte')}`,
    colisADeposer: (n) => `${n} ${pl(n, 'pacco', 'pacchi')} da consegnare`, colisARetirer: (n) => `${n} ${pl(n, 'pacco', 'pacchi')} da ritirare`,
    offresExpirent: (n) => `${n} ${pl(n, 'offerta Vestiaire scade', 'offerte Vestiaire scadono')}`, auMoins: 'almeno ',
    heure: (h) => h, unAvant: (H) => `1 entro le ${H}`, unColis: '1 pacco da consegnare', nPremier: (n, H) => `${n} da consegnare, il primo entro le ${H}`,
    ceSoir: (n, H) => `${n} ancora da consegnare stasera${H ? `, entro le ${H}` : ''}`, retard: (n) => `${n} già in ritardo`, verif: (n) => `${n} ${pl(n, 'data stimata passata', 'date stimate passate')}: verifica su Vinted`,
    dernierA: (l) => `ultimo giorno per ritirare a ${l}`, dernierN: (n) => `ultimo giorno per ${n} ${pl(n, 'ritiro', 'ritiri')}`, retirerA: (l) => `da ritirare a ${l}`, autres: (n) => `${pl(n, 'altro', 'altri')} ${n} da ritirare`,
    expireSoir: (n) => `${n} ${pl(n, 'offerta Vestiaire scade', 'offerte Vestiaire scadono')} domani sera`, manque: (m) => `${m} non riletto: forse di più`, et: ' e ' },
  de: { tColis: (n) => `${n} ${pl(n, 'Paket', 'Pakete')}`, tRetraits: (n) => `${n} ${pl(n, 'Abholung', 'Abholungen')}`, tOffres: (n) => `${n} Vestiaire-${pl(n, 'Angebot', 'Angebote')}`, demain: 'Morgen', sep: ': ', aDeposer: (n) => `${n} abgeben`, aRetirer: (n) => `${n} abholen`, offresCourt: (n) => `${n} ${pl(n, 'Angebot', 'Angebote')}`,
    colisADeposer: (n) => `${n} ${pl(n, 'Paket', 'Pakete')} abgeben`, colisARetirer: (n) => `${n} ${pl(n, 'Paket', 'Pakete')} abholen`,
    offresExpirent: (n) => `${n} Vestiaire-${pl(n, 'Angebot läuft', 'Angebote laufen')} ab`, auMoins: 'mindestens ',
    heure: (h) => `${h} Uhr`, unAvant: (H) => `1 bis ${H}`, unColis: '1 Paket abgeben', nPremier: (n, H) => `${n} abgeben, das erste bis ${H}`,
    ceSoir: (n, H) => `${n} noch heute Abend abzugeben${H ? `, bis ${H}` : ''}`, retard: (n) => `${n} schon verspätet`, verif: (n) => `${n} ${pl(n, 'geschätztes Datum', 'geschätzte Daten')} vorbei: auf Vinted prüfen`,
    dernierA: (l) => `letzter Tag zum Abholen bei ${l}`, dernierN: (n) => `letzter Tag für ${n} ${pl(n, 'Abholung', 'Abholungen')}`, retirerA: (l) => `abholen bei ${l}`, autres: (n) => `${n} weitere abholen`,
    expireSoir: (n) => `${n} Vestiaire-${pl(n, 'Angebot läuft', 'Angebote laufen')} morgen Abend ab`, manque: (m) => `${m} nicht neu gelesen: evtl. mehr`, et: ' und ' },
};
export const LANGUES_RESUME_SOIR = Object.freeze(Object.keys(MOTS_SOIR));
export function redigerResumeSoir({ colis = null, retraits = null, offres = null, manque = null } = {}, langue = 'fr') {
  const M = MOTS_SOIR[langue] || MOTS_SOIR.fr;
  const c = colis || {};
  const nDemain = c.demain || 0, nCeSoir = c.ceSoir || 0, nRetard = c.retard || 0, nVerif = c.aVerifier || 0;   // (7 déc., #1851) + `ceSoir`
  const nColis = nDemain + nCeSoir + nRetard + nVerif;
  const nRetraits = (retraits && retraits.n) || 0, nOffres = (offres && offres.n) || 0;
  // `demain` absent (forme d'avant le 9 déc.) : chaque retrait était un « dernier jour demain ».
  const nDernier = retraits && Number.isFinite(retraits.demain) ? Math.max(0, Math.min(retraits.demain, nRetraits)) : nRetraits;
  const manques = Array.isArray(manque) ? manque.filter(Boolean) : [];
  const am = manques.length ? M.auMoins : '';
  const sortes = [nColis, nRetraits, nOffres].filter((x) => x > 0).length;
  // Plusieurs sortes : le titre validé du 10 nov. (« Demain : 3 colis, 2 retraits »), le corps détaille (« 3 colis à
  // déposer · 2 à retirer ») ; (9 déc.) ce qui ne tient pas dans 40 caractères reste au corps (jamais un mot coupé).
  let title;
  if (sortes > 1) {
    const parts = [nColis ? am + M.tColis(nColis) : '', nRetraits ? M.tRetraits(nRetraits) : '', nOffres ? M.tOffres(nOffres) : ''].filter(Boolean);
    title = M.demain + M.sep + parts.join(', ');
    while (title.length > 40 && parts.length > 1) { parts.pop(); title = M.demain + M.sep + parts.join(', '); }
  } else {
    title = M.demain + M.sep + (nColis ? am + M.colisADeposer(nColis) : nRetraits ? M.colisARetirer(nRetraits) : M.offresExpirent(nOffres));
  }
  const H = c.heure ? M.heure(c.heure) : '';
  const Hs = c.heureCeSoir ? M.heure(c.heureCeSoir) : '';
  // `niveau` 2 : N° et point ; 1 : le point sans les N° ; 0 : ni l'un ni l'autre (corps ≤ 90).
  const corps = (niveau) => {
    const nums = niveau >= 2 && c.nums ? c.nums : {};
    const liste = (l) => { const v = Array.isArray(l) ? l.filter(Boolean) : []; return v.length ? ' : ' + v.slice(0, 3).map((x) => 'N°' + x).join(', ') + (v.length > 3 ? ` +${v.length - 3}` : '') : ''; };
    const phrases = [];
    // (15 nov.) Corps ≤ 90 (api/_lib/notif-redaction.js) : des morceaux courts joints par « · »
    // (le titre dit déjà « Demain »), le retard, la date estimée et le point toujours dits.
    if (nDemain) phrases.push((nDemain === 1 ? (H ? M.unAvant(H) : M.unColis) : (H ? M.nPremier(nDemain, H) : M.colisADeposer(nDemain))) + liste(nums.demain));
    // (7 déc., #1851) Une limite LUE d'aujourd'hui pas encore passée : « encore à déposer ce soir », jamais « en retard ».
    if (nCeSoir) phrases.push(M.ceSoir(nCeSoir, Hs) + liste(nums.ceSoir));
    if (nRetard) phrases.push(M.retard(nRetard) + liste(nums.retard));
    if (nVerif) phrases.push(M.verif(nVerif));
    // (9 déc.) Un retrait : « dernier jour » seulement pour une date limite LUE demain (son point quand il est
    // seul : `lieuDernier`) ; les autres, le point (s'il n'y en a qu'un) ou leur nombre.
    if (nRetraits) {
      const lieu = niveau >= 1 ? lieuCourt(retraits.lieu) : '', lieuD = niveau >= 1 && nDernier === 1 ? lieuCourt(retraits.lieuDernier || (nRetraits === 1 ? retraits.lieu : '')) : '';
      if (nDernier) phrases.push(lieuD ? M.dernierA(lieuD) : M.dernierN(nDernier));
      if (nRetraits > nDernier) phrases.push(nDernier ? M.autres(nRetraits - nDernier) : nRetraits === 1 && lieu ? M.retirerA(lieu) : M.aRetirer(nRetraits));
    }
    if (nOffres) phrases.push(M.expireSoir(nOffres));
    if (manques.length && nColis) phrases.push(M.manque(manques.join(M.et), manques.length));
    return phrases.join(' · ');
  };
  let corpsSoir = corps(2);
  if (corpsSoir.length > 90) corpsSoir = corps(1);
  if (corpsSoir.length > 90) corpsSoir = corps(0);
  return { title, body: corpsSoir.charAt(0).toUpperCase() + corpsSoir.slice(1) };
}
