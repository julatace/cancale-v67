// api/_lib/gestes-auto-textes.js — (23 déc., ext. 5.791) « Ce que VRM a fait seul » : les règles PURES (quels gestes, le texte
// en cinq langues). La route : api/_lib/gestes-auto-notif.js ; la rédaction : sorte `gestesAuto` de api/_lib/notif-redaction.js.
// (23 déc., suite) + la baisse de prix par RÈGLE (`baisse_prix` auto, écrite par l'extension après le prix RELU chez Vinted).
export const SORTES_AUTO = ['offre_acceptee', 'offre_refusee', 'contre_offre', 'reponse', 'baisse_prix'];
// (23 déc., suite) LA FIN D'UNE SÉRIE de l'atelier du panneau (`repub_serie`, écrite par l'extension) : PUR.
export const cleSerie = (uid, e) => `${uid}:repub_serie:${e.t}`;
export function seriesNeuves({ uid, lignes, dits, maintenant = Date.now() }) {
  const u = String(uid || ''), vus = new Set(), out = [];
  for (const r of Array.isArray(lignes) ? lignes : []) {
    if (!r || !new RegExp(`^journal_vrm_${u}_[0-9a-f]{16}$`).test(String(r.id || ''))) continue;
    for (const e of Array.isArray(r.e) ? r.e : []) {
      if (!e || e.s !== 'repub_serie' || !Number.isInteger(e.n) || !Number.isInteger(e.m) || e.n + e.m === 0) continue;   // des nombres LUS, sinon rien
      const t = Number(e.t);
      if (!(t > maintenant - FRAIS_MS && t <= maintenant + 60000)) continue;
      const k = cleSerie(u, e);
      if (vus.has(k) || (dits && dits[k])) continue;
      vus.add(k); out.push({ ...e, k });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}
// La raison courte d'une paire arrêtée, d'après SON code (jamais un texte venu du navigateur).
const RAISONS_SERIE = { interrompue: 'interrompue (navigateur fermé)', precieux: 'compte précieux', 'brouillon-attend': 'brouillon à valider', 'a-reprendre': 'à reprendre', verification: 'en vérification chez Vinted', captcha: 'Vinted demande une vérification' };
export function raisonSerie(r) { const m = /(?:^| )code:([a-z0-9-]{1,40})(?: |$)/.exec(String(r || '')); return (m && RAISONS_SERIE[m[1]]) || 'à reprendre dans l’atelier'; }
// Les gestes du moteur eBay (serveur, api/_lib/ebay-automatismes.js) : traduits en ces sortes de texte.
// (24 déc., ebay-lancement) + ce que SES règles d'après-vente eBay ont fait seules : retour accepté, annulation acceptée (rien
// n'était parti), enchère sans offre remise à prix fixe, invendu remis en vente (moteur `relance`).
export const SORTES_EBAY_PLUS = ['retour_accepte', 'annulation_acceptee', 'enchere_fixe', 'remise_ebay'];
export const SORTES_TEXTE = [...SORTES_AUTO, 'offre_obs', ...SORTES_EBAY_PLUS];
export const MOTEURS_EBAY = { offres: 'offre_obs', paliers: 'contre_offre', baisse: 'baisse_prix', retour: 'retour_accepte', annulation: 'annulation_acceptee', enchereFixe: 'enchere_fixe', relance: 'remise_ebay' };
// PUR. Les gestes eBay faits SEULS (journal du moteur, état « fait », moins de 24 h) pas encore dits — clé `ebay:…`.
export const cleGesteEbay = (e) => `ebay:${e.compte || ''}:${e.moteur}:${e.itemId || ''}:${e.at}`;
export function gestesEbayNeufs({ journal, dits, maintenant = Date.now() }) {
  const vus = new Set(), out = [];
  for (const e of Array.isArray(journal) ? journal : []) {
    if (!e || e.etat !== 'fait' || !MOTEURS_EBAY[e.moteur]) continue;
    const t = Number(e.at);
    if (!(t > maintenant - FRAIS_MS && t <= maintenant + 60000)) continue;
    const k = cleGesteEbay(e);
    if (vus.has(k) || (dits && dits[k])) continue;
    vus.add(k); out.push({ ...e, k, t });
  }
  return out.sort((a, b) => a.t - b.t);
}
// Un geste eBay ⇒ les données du texte : un montant seulement en EUROS (jamais converti, §3 International) ; le N° (une identité).
export function donneeEbay(e) {
  const eurC = (c) => (e.devise === 'EUR' && Number.isInteger(c) && c > 0 ? c / 100 : null);
  const s = MOTEURS_EBAY[e.moteur];
  const o = { s, site: 'ebay' };
  if (s === 'offre_obs') { if (eurC(e.apresC)) o.vers = eurC(e.apresC); if (Number.isInteger(e.n) && e.n > 0) o.n = e.n; }
  if (s === 'contre_offre') { if (eurC(e.apresC)) o.vers = eurC(e.apresC); if (eurC(e.avantC)) o.p = eurC(e.avantC); }
  if (s === 'baisse_prix') { if (eurC(e.apresC)) o.vers = eurC(e.apresC); if (eurC(e.avantC)) o.de = eurC(e.avantC); }
  if (s === 'enchere_fixe' || s === 'remise_ebay') { if (eurC(e.apresC)) o.vers = eurC(e.apresC); }
  if (e.num && /^[A-Za-z0-9-]{1,12}$/.test(String(e.num))) o.num = String(e.num);
  return o;
}
export const FRAIS_MS = 24 * 3600000;   // un geste de plus de 24 h n'est plus « à l'instant » : jamais dit en retard
const L = ['fr', 'en', 'es', 'it', 'de'];
const lg = (l) => (L.includes(l) ? l : 'fr');
const prixOk = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 1e6 ? n : null; };
const eur = (n, l) => { try { return n.toLocaleString({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }[lg(l)], { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }); } catch (_) { return `${n} €`; } };

// PUR. Les gestes faits SEULS, prouvés par le journal, pas encore dits, de moins de 24 h — du plus ancien au plus récent.
//   lignes : [{ id, e: [entrées] }] (journal_vrm_{uid}_*) ; dits : { clé: t } du mémo.
export const cleGeste = (uid, e) => `${uid}:${e.s}:${e.x || e.a || ''}:${e.t}`;
export function gestesNeufs({ uid, lignes, dits, maintenant = Date.now() }) {
  const u = String(uid || '');
  const vus = new Set(), out = [];
  for (const r of Array.isArray(lignes) ? lignes : []) {
    if (!r || !new RegExp(`^journal_vrm_${u}_[0-9a-f]{16}$`).test(String(r.id || ''))) continue;
    for (const e of Array.isArray(r.e) ? r.e : []) {
      if (!e || !(e.auto === true || (typeof e.auto === 'string' && e.auto)) || !SORTES_AUTO.includes(e.s)) continue;
      if (e.s === 'reponse' && /essai/.test(String(e.r || ''))) continue;   // un essai n'a rien envoyé chez Vinted
      const t = Number(e.t);
      if (!(t > maintenant - FRAIS_MS && t <= maintenant + 60000)) continue;
      const k = cleGeste(u, e);
      if (vus.has(k) || (dits && dits[k])) continue;
      vus.add(k); out.push({ ...e, k });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

const W = {
  fr: { acc: (p) => (p ? `Offre de ${p} acceptée` : 'Offre acceptée'), ref: (p) => (p ? `Offre de ${p} refusée` : 'Offre refusée'), sousSeuil: 'sous ton seuil de refus',
    contre: (v) => (v ? `Contre-offre à ${v} envoyée` : 'Contre-offre envoyée'), recue: (p) => `offre reçue : ${p}`, rep: 'Réponse envoyée seule', repOffre: (p) => `avec une offre à ${p}`,
    baisse: (v) => (v ? `Prix baissé à ${v}` : 'Prix baissé'), avant: (p) => `avant : ${p}`, obs: (v) => (v ? `Offre à ${v} envoyée` : 'Offre envoyée'), aObs: (n) => (n ? `à ${n} observateur${n > 1 ? 's' : ''} eBay` : 'aux observateurs eBay'),
    nBaisse: (k) => `${k} prix baissés`, cBaisse: (k) => `${k} prix baissé${k > 1 ? 's' : ''}`, cObs: (k) => `${k} offre${k > 1 ? 's' : ''} aux observateurs`,
    n: (k, toutes) => (toutes ? `${k} offres traitées` : `${k} gestes faits seul`), cAcc: (k) => `${k} acceptée${k > 1 ? 's' : ''}`, cRef: (k) => `${k} refusée${k > 1 ? 's' : ''}`,
    cContre: (k) => `${k} contre-offre${k > 1 ? 's' : ''}`, cRep: (k) => `${k} réponse${k > 1 ? 's' : ''}`, seul: 'par VRM, seul' },
  en: { acc: (p) => (p ? `${p} offer accepted` : 'Offer accepted'), ref: (p) => (p ? `${p} offer declined` : 'Offer declined'), sousSeuil: 'below your decline threshold',
    contre: (v) => (v ? `Counter-offer at ${v} sent` : 'Counter-offer sent'), recue: (p) => `offer received: ${p}`, rep: 'Reply sent automatically', repOffre: (p) => `with an offer at ${p}`,
    baisse: (v) => (v ? `Price lowered to ${v}` : 'Price lowered'), avant: (p) => `was ${p}`, obs: (v) => (v ? `${v} offer sent` : 'Offer sent'), aObs: (n) => (n ? `to ${n} eBay watcher${n > 1 ? 's' : ''}` : 'to eBay watchers'),
    nBaisse: (k) => `${k} prices lowered`, cBaisse: (k) => `${k} price${k > 1 ? 's' : ''} lowered`, cObs: (k) => `${k} offer${k > 1 ? 's' : ''} to watchers`,
    n: (k, toutes) => (toutes ? `${k} offers handled` : `${k} actions done for you`), cAcc: (k) => `${k} accepted`, cRef: (k) => `${k} declined`, cContre: (k) => `${k} counter-offer${k > 1 ? 's' : ''}`, cRep: (k) => `${k} repl${k > 1 ? 'ies' : 'y'}`, seul: 'by VRM, on its own' },
  es: { acc: (p) => (p ? `Oferta de ${p} aceptada` : 'Oferta aceptada'), ref: (p) => (p ? `Oferta de ${p} rechazada` : 'Oferta rechazada'), sousSeuil: 'bajo tu umbral de rechazo',
    contre: (v) => (v ? `Contraoferta de ${v} enviada` : 'Contraoferta enviada'), recue: (p) => `oferta recibida: ${p}`, rep: 'Respuesta enviada sola', repOffre: (p) => `con una oferta de ${p}`,
    baisse: (v) => (v ? `Precio bajado a ${v}` : 'Precio bajado'), avant: (p) => `antes: ${p}`, obs: (v) => (v ? `Oferta de ${v} enviada` : 'Oferta enviada'), aObs: (n) => (n ? `a ${n} observador${n > 1 ? 'es' : ''} de eBay` : 'a los observadores de eBay'),
    nBaisse: (k) => `${k} precios bajados`, cBaisse: (k) => `${k} precio${k > 1 ? 's' : ''} bajado${k > 1 ? 's' : ''}`, cObs: (k) => `${k} oferta${k > 1 ? 's' : ''} a observadores`,
    n: (k, toutes) => (toutes ? `${k} ofertas gestionadas` : `${k} acciones hechas solas`), cAcc: (k) => `${k} aceptada${k > 1 ? 's' : ''}`, cRef: (k) => `${k} rechazada${k > 1 ? 's' : ''}`, cContre: (k) => `${k} contraoferta${k > 1 ? 's' : ''}`, cRep: (k) => `${k} respuesta${k > 1 ? 's' : ''}`, seul: 'por VRM, solo' },
  it: { acc: (p) => (p ? `Offerta di ${p} accettata` : 'Offerta accettata'), ref: (p) => (p ? `Offerta di ${p} rifiutata` : 'Offerta rifiutata'), sousSeuil: 'sotto la tua soglia di rifiuto',
    contre: (v) => (v ? `Controfferta a ${v} inviata` : 'Controfferta inviata'), recue: (p) => `offerta ricevuta: ${p}`, rep: 'Risposta inviata da sola', repOffre: (p) => `con un’offerta a ${p}`,
    baisse: (v) => (v ? `Prezzo abbassato a ${v}` : 'Prezzo abbassato'), avant: (p) => `prima: ${p}`, obs: (v) => (v ? `Offerta a ${v} inviata` : 'Offerta inviata'), aObs: (n) => (n ? `a ${n} osservator${n > 1 ? 'i' : 'e'} eBay` : 'agli osservatori eBay'),
    nBaisse: (k) => `${k} prezzi abbassati`, cBaisse: (k) => `${k} prezz${k > 1 ? 'i' : 'o'} abbassat${k > 1 ? 'i' : 'o'}`, cObs: (k) => `${k} offert${k > 1 ? 'e' : 'a'} agli osservatori`,
    n: (k, toutes) => (toutes ? `${k} offerte gestite` : `${k} azioni fatte da sole`), cAcc: (k) => `${k} accettat${k > 1 ? 'e' : 'a'}`, cRef: (k) => `${k} rifiutat${k > 1 ? 'e' : 'a'}`, cContre: (k) => `${k} controffert${k > 1 ? 'e' : 'a'}`, cRep: (k) => `${k} rispost${k > 1 ? 'e' : 'a'}`, seul: 'da VRM, da solo' },
  de: { acc: (p) => (p ? `Angebot über ${p} angenommen` : 'Angebot angenommen'), ref: (p) => (p ? `Angebot über ${p} abgelehnt` : 'Angebot abgelehnt'), sousSeuil: 'unter deiner Ablehnungsschwelle',
    contre: (v) => (v ? `Gegenangebot über ${v} gesendet` : 'Gegenangebot gesendet'), recue: (p) => `Angebot erhalten: ${p}`, rep: 'Antwort automatisch gesendet', repOffre: (p) => `mit Angebot über ${p}`,
    baisse: (v) => (v ? `Preis auf ${v} gesenkt` : 'Preis gesenkt'), avant: (p) => `vorher: ${p}`, obs: (v) => (v ? `Angebot über ${v} gesendet` : 'Angebot gesendet'), aObs: (n) => (n ? `an ${n} eBay-Beobachter` : 'an eBay-Beobachter'),
    nBaisse: (k) => `${k} Preise gesenkt`, cBaisse: (k) => `${k} Preis${k > 1 ? 'e' : ''} gesenkt`, cObs: (k) => `${k} Angebot${k > 1 ? 'e' : ''} an Beobachter`,
    n: (k, toutes) => (toutes ? `${k} Angebote bearbeitet` : `${k} Aktionen erledigt`), cAcc: (k) => `${k} angenommen`, cRef: (k) => `${k} abgelehnt`, cContre: (k) => `${k} Gegenangebot${k > 1 ? 'e' : ''}`, cRep: (k) => `${k} Antwort${k > 1 ? 'en' : ''}`, seul: 'von VRM, allein' },
};

// (24 déc.) Les textes des règles d'après-vente eBay : `un` (un geste, avec le prix s'il est lu en euros), `c` (le compte d'un lot).
const W2 = {
  fr: { retour_accepte: { un: () => 'Retour eBay accepté', c: (k) => `${k} retour${k > 1 ? 's' : ''} accepté${k > 1 ? 's' : ''}` },
    annulation_acceptee: { un: () => 'Annulation eBay acceptée', c: (k) => `${k} annulation${k > 1 ? 's' : ''} acceptée${k > 1 ? 's' : ''}`, corps: 'rien n’était parti' },
    enchere_fixe: { un: (v) => (v ? `Remise à prix fixe : ${v}` : 'Remise à prix fixe'), c: (k) => `${k} enchère${k > 1 ? 's' : ''} remise${k > 1 ? 's' : ''} à prix fixe`, corps: 'enchère finie sans offre' },
    remise_ebay: { un: (v) => (v ? `Remise en vente sur eBay à ${v}` : 'Remise en vente sur eBay'), c: (k) => `${k} invendu${k > 1 ? 's' : ''} remis en vente` } },
  en: { retour_accepte: { un: () => 'eBay return accepted', c: (k) => `${k} return${k > 1 ? 's' : ''} accepted` },
    annulation_acceptee: { un: () => 'eBay cancellation accepted', c: (k) => `${k} cancellation${k > 1 ? 's' : ''} accepted`, corps: 'nothing had been sent' },
    enchere_fixe: { un: (v) => (v ? `Relisted at fixed price: ${v}` : 'Relisted at fixed price'), c: (k) => `${k} auction${k > 1 ? 's' : ''} relisted at fixed price`, corps: 'auction ended with no bids' },
    remise_ebay: { un: (v) => (v ? `Relisted on eBay at ${v}` : 'Relisted on eBay'), c: (k) => `${k} unsold item${k > 1 ? 's' : ''} relisted` } },
  es: { retour_accepte: { un: () => 'Devolución de eBay aceptada', c: (k) => `${k} devolucion${k > 1 ? 'es' : ''} aceptada${k > 1 ? 's' : ''}` },
    annulation_acceptee: { un: () => 'Cancelación de eBay aceptada', c: (k) => `${k} cancelacion${k > 1 ? 'es' : ''} aceptada${k > 1 ? 's' : ''}`, corps: 'no se había enviado nada' },
    enchere_fixe: { un: (v) => (v ? `Vuelve a precio fijo: ${v}` : 'Vuelve a precio fijo'), c: (k) => `${k} subasta${k > 1 ? 's' : ''} a precio fijo`, corps: 'subasta terminada sin pujas' },
    remise_ebay: { un: (v) => (v ? `De nuevo a la venta en eBay a ${v}` : 'De nuevo a la venta en eBay'), c: (k) => `${k} artículo${k > 1 ? 's' : ''} sin vender, de nuevo a la venta` } },
  it: { retour_accepte: { un: () => 'Reso eBay accettato', c: (k) => `${k} res${k > 1 ? 'i' : 'o'} accettat${k > 1 ? 'i' : 'o'}` },
    annulation_acceptee: { un: () => 'Annullamento eBay accettato', c: (k) => `${k} annullament${k > 1 ? 'i' : 'o'} accettat${k > 1 ? 'i' : 'o'}`, corps: 'non era partito nulla' },
    enchere_fixe: { un: (v) => (v ? `Di nuovo a prezzo fisso: ${v}` : 'Di nuovo a prezzo fisso'), c: (k) => `${k} ast${k > 1 ? 'e' : 'a'} a prezzo fisso`, corps: 'asta finita senza offerte' },
    remise_ebay: { un: (v) => (v ? `Di nuovo in vendita su eBay a ${v}` : 'Di nuovo in vendita su eBay'), c: (k) => `${k} invendut${k > 1 ? 'i' : 'o'} di nuovo in vendita` } },
  de: { retour_accepte: { un: () => 'eBay-Rücknahme angenommen', c: (k) => `${k} Rücknahme${k > 1 ? 'n' : ''} angenommen` },
    annulation_acceptee: { un: () => 'eBay-Stornierung angenommen', c: (k) => `${k} Stornierung${k > 1 ? 'en' : ''} angenommen`, corps: 'nichts war verschickt' },
    enchere_fixe: { un: (v) => (v ? `Zum Festpreis neu eingestellt: ${v}` : 'Zum Festpreis neu eingestellt'), c: (k) => `${k} Auktion${k > 1 ? 'en' : ''} zum Festpreis`, corps: 'Auktion ohne Gebote beendet' },
    remise_ebay: { un: (v) => (v ? `Bei eBay neu eingestellt für ${v}` : 'Bei eBay neu eingestellt'), c: (k) => `${k} Unverkaufte${k > 1 ? '' : 's'} neu eingestellt` } },
};
// PUR. Le texte d'un lot de gestes : `gestes` = [{ s, p, vers, titre }] (titre de l'article : lu, sinon absent).
export function redigerGestesAuto(d, langue = 'fr') {
  const g = (Array.isArray(d && d.gestes) ? d.gestes : []).filter((x) => x && SORTES_TEXTE.includes(x.s));
  if (!g.length) return null;
  const l = lg(langue), T = W[l], sep = ' · ';
  const titreArt = (x) => (typeof x.titre === 'string' ? x.titre.replace(/\s+/g, ' ').trim().slice(0, 60) : '');
  if (g.length === 1) {
    const x = g[0], p = prixOk(x.p), v = prixOk(x.vers), num = typeof x.num === 'string' && /^[A-Za-z0-9-]{1,12}$/.test(x.num) ? x.num : '';
    const a = [titreArt(x), num ? (titreArt(x) ? `(N° ${num})` : `N° ${num}`) : ''].filter(Boolean).join(' ');
    if (SORTES_EBAY_PLUS.includes(x.s)) { const T2 = W2[l][x.s]; return { title: T2.un(v ? eur(v, l) : null), body: [T2.corps || '', a].filter(Boolean).join(sep) || T.seul, ligne: a }; }
    if (x.s === 'baisse_prix') { const de = prixOk(x.de); return { title: T.baisse(v ? eur(v, l) : null), body: [a, de ? T.avant(eur(de, l)) : null].filter(Boolean).join(sep) || T.seul, ligne: a }; }
    if (x.s === 'offre_obs') { const n = Number.isInteger(x.n) && x.n > 0 ? x.n : null; return { title: T.obs(v ? eur(v, l) : null), body: [T.aObs(n), a].filter(Boolean).join(sep), ligne: a }; }
    if (x.s === 'offre_acceptee') return { title: T.acc(p ? eur(p, l) : null), body: a || T.seul, ligne: a };
    if (x.s === 'offre_refusee') return { title: T.ref(p ? eur(p, l) : null), body: [T.sousSeuil, a].filter(Boolean).join(sep), ligne: a };
    if (x.s === 'contre_offre') return { title: T.contre(v ? eur(v, l) : null), body: [p ? T.recue(eur(p, l)) : null, a].filter(Boolean).join(sep) || T.seul, ligne: a };
    return { title: T.rep, body: [p ? T.repOffre(eur(p, l)) : null, a].filter(Boolean).join(sep) || T.seul, ligne: a };
  }
  const c = (s) => g.filter((x) => x.s === s).length;
  const nOffres = c('offre_acceptee') + c('offre_refusee') + c('contre_offre');
  const parts = [c('offre_acceptee') ? T.cAcc(c('offre_acceptee')) : null, c('offre_refusee') ? T.cRef(c('offre_refusee')) : null, c('contre_offre') ? T.cContre(c('contre_offre')) : null, c('reponse') ? T.cRep(c('reponse')) : null,
    c('baisse_prix') ? T.cBaisse(c('baisse_prix')) : null, c('offre_obs') ? T.cObs(c('offre_obs')) : null, ...SORTES_EBAY_PLUS.map((s) => (c(s) ? W2[l][s].c(c(s)) : null))].filter(Boolean);
  const title = nOffres === g.length ? T.n(g.length, true) : c('baisse_prix') === g.length ? T.nBaisse(g.length) : T.n(g.length, false);
  // Que des baisses : le titre dit déjà combien — le corps NOMME les articles (N°), jamais le même nombre deux fois.
  if (c('baisse_prix') === g.length) { const nums = g.map((x) => (typeof x.num === 'string' && /^[A-Za-z0-9-]{1,12}$/.test(x.num) ? `N° ${x.num}` : null)).filter(Boolean); return { title, body: nums.length ? nums.slice(0, 6).join(', ') + (nums.length > 6 ? '…' : '') : T.seul, ligne: title }; }
  return { title, body: parts.join(', '), ligne: parts.join(', ') };
}

