// ════════════════════════════════════════════════════════════════════════════
//  LE SUIVI D'UN RETOUR — PAR SON N° EXACT (15 nov., lot retours-suivi)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « regarde les retours et câble les numéros de suivi ». Mesuré (lecture
// seule, 15 nov.) : le retour Nike (bordereau de retour, n° Mondial Relay de 8
// chiffres) a été DÉPOSÉ le 10 nov. — Mondial Relay l'a écrit par e-mail (« Votre
// colis est entre de bonnes mains », ligne `email_track_mondialrelay_{n°}`, sens
// sortant) — alors que la carte disait encore « avant demain 10 h ». Le n° de suivi
// lu sur l'ACHAT (`harvest_{uid}_suivi_{tx}`) est celui du colis d'ORIGINE (mesuré :
// BRT Italie, capté le 5 nov., avant le retour) : il ne désigne JAMAIS le retour.
//
// LA RÈGLE (une, l'app ET le serveur) :
//   · le n° d'un retour d'ACHAT vient de SON bordereau de retour (`email_bordretour_{tx}`,
//     même transaction) — rien d'autre ;
//   · un fait de transporteur ne rejoint un retour que par ÉGALITÉ EXACTE du n°
//     normalisé ; deux retours au même n° ⇒ ni l'un ni l'autre (jamais deviné) ;
//   · les faits : les e-mails du transporteur (`email_track_*` : en transit ⇒ déposé,
//     disponible ⇒ au point relais du vendeur, livré/retiré ⇒ livré au vendeur, repart
//     ⇒ revient chez toi) et la lecture chez le transporteur (`depart_*` : prise en
//     charge ⇒ déposé, disponible, livré/retiré, retour à l'expéditeur) — le plus
//     avancé gagne, la date de dépôt est le PREMIER fait ; rien lu ⇒ rien (« pas su »
//     n'est jamais « déposé ») ;
//   · le colis d'un retour est SORTANT : jamais « à retirer » chez lui.
// Module PUR (aucune lecture, aucun module Node) : l'app l'importe.

const str = (v) => String(v == null ? '' : v);
export const normaliserSuiviRetour = (v) => str(v).toUpperCase().replace(/[\s -]+/g, '').trim();
// La clé synchronisée où vit « Déposé » posé par SON clic ({ 'r:{tx}': iso }).
export const ID_RETOURS_DEPOSES_CHAMP = 'vrm_retours_deposes';

// Le retour d'un n° : `rows` = bordereaux de retour projetés ({ tx, article, suivi }) ou null (pas su).
// UN seul n° de transaction ⇒ { tx, article, transporteurPdf } ; zéro ou deux ⇒ null.
export function retourDuSuivi(k, rows) {
  const n = normaliserSuiviRetour(k);
  if (!n || !Array.isArray(rows)) return null;
  const parTx = new Map();
  for (const r of rows) if (r && normaliserSuiviRetour(r.suivi) === n && str(r.tx).trim()) parTx.set(str(r.tx).trim(), r);
  if (parTx.size !== 1) return null;
  const [tx, r] = [...parTx.entries()][0];
  return { tx, article: str(r.article).slice(0, 160), transporteurPdf: str(r.transporteurPdf) };
}

// Le statut d'un e-mail du transporteur, pour un colis de retour.
export function etapeRetourDuSuivi(status) {
  const s = str(status);
  if (s === 'transit') return 'depose';
  if (s === 'available') return 'relais';
  if (s === 'delivered') return 'livre';
  if (s === 'retour') return 'revient';
  return null;
}

const msDe = (v) => { const t = Date.parse(str(v)); return isFinite(t) ? t : null; };
const RANG = { 'en-route': 1, 'relais-vendeur': 2, 'recu-vendeur': 3, revient: 4 };
const ETAPE_TRACK = { depose: 'en-route', relais: 'relais-vendeur', livre: 'recu-vendeur', revient: 'revient' };
const ETAPE_DEPART = { en_route: 'en-route', disponible: 'relais-vendeur', livre: 'recu-vendeur', retire: 'recu-vendeur', retour_expediteur: 'revient' };

// Les faits d'UN n° : `track` = lignes `email_track_*` projetées ({ suivi, status, emailAt|at, retire, carrier }),
// `departs` = Map n° → ligne `depart_` ({ carrier, priseAt, etat, detail, etatAt }). Rend null (rien de lu)
// ou { etape, at, source, deposeAt, deposeSource, carrier }.
export function faitsRetour(suivi, { track = null, departs = null } = {}) {
  const k = normaliserSuiviRetour(suivi);
  if (!k) return null;
  const faits = [];
  for (const t of (Array.isArray(track) ? track : [])) {
    if (!t || normaliserSuiviRetour(t.suivi) !== k) continue;
    const e = ETAPE_TRACK[etapeRetourDuSuivi(t.status)];
    if (!e) continue;
    const at = (e === 'recu-vendeur' ? msDe(t.retire) : null) ?? msDe(t.emailAt) ?? msDe(t.at);
    faits.push({ etape: e, at, source: 'email', carrier: str(t.carrier) });
  }
  const d = departs instanceof Map ? departs.get(k) : null;
  if (d) {
    const prise = msDe(d.priseAt);
    if (prise != null) faits.push({ etape: 'en-route', at: prise, source: 'transporteur', carrier: str(d.carrier) });
    const e = ETAPE_DEPART[str(d.etat)];
    if (e && !(e === 'en-route' && d.detail === 'prepare') && (e !== 'en-route' || prise != null)) faits.push({ etape: e, at: msDe(d.etatAt) ?? prise, source: 'transporteur', carrier: str(d.carrier) });
  }
  if (!faits.length) return null;
  const haut = faits.reduce((a, b) => (RANG[b.etape] > RANG[a.etape] || (RANG[b.etape] === RANG[a.etape] && (b.at || 0) > (a.at || 0)) ? b : a));
  const dates = faits.map((f) => f.at).filter((x) => x != null);
  const premier = dates.length ? Math.min(...dates) : null;
  const src = faits.find((f) => f.at === premier) || faits[0];
  return {
    etape: haut.etape, at: haut.at != null ? new Date(haut.at).toISOString() : null, source: haut.source,
    deposeAt: premier != null ? new Date(premier).toISOString() : null, deposeSource: src.source,
    carrier: haut.carrier || src.carrier || '',
  };
}

// Les n° portés par PLUSIEURS retours (jamais rejoints : ni l'un ni l'autre).
export function suivisPartages(cartes) {
  const vus = new Map();
  for (const c of cartes || []) { const k = normaliserSuiviRetour(c && c.suivi); if (k) vus.set(k, (vus.get(k) || 0) + 1); }
  return new Set([...vus.entries()].filter(([, n]) => n > 1).map(([k]) => k));
}

// ════════════════════════════════════════════════════════════════════════════
//  « DÉJÀ PARTI » : LA SEULE RÈGLE (2 janv. 2027, lot confirmer-retour)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « mon manteau est en retour, ça me demande encore d'imprimer le bordereau, c'est débile parce que j'ai déjà réexpédié
// l'article ». L'app, le panneau de l'extension et les rappels du serveur lisent LA MÊME preuve, de la plus sûre à la plus simple :
//   1. un fait du transporteur sur le n° EXACT du bordereau de retour (`faitsRetour`), ou son libellé de suivi ;
//   2. ce que Vinted dit de CETTE commande : son statut (« Retour expédié »…) ou le dernier message de SA conversation sur le retour ;
//   3. SON toucher « C'est déjà parti » (app : `vrm_retours_deposes` ; panneau : `vrm_retours_deposes_ext`, repris par l'app).
// Rien de tout ça ⇒ « à déposer » : pas su n'est jamais « parti ». Parti ⇒ plus aucune demande d'imprimer, nulle part.
const net = (v) => str(v).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const RE_MOT_RETOUR = /\b(retour|renvoi|return|devolucion|reso|restituzione|rucksendung|ruckgabe|retoure)\b/;
// Ce qui dit qu'il RESTE à faire (ou que rien n'est parti) : jamais une preuve, même à côté d'un mot « expédié ».
const RE_PAS_PARTI = /\b(attente|pas|non|not|no|nicht|avant|dois|doit|a (?:expedier|envoyer|renvoyer|deposer|imprimer)|initie|demande|refuse|annule|awaiting|waiting|must|to (?:be )?(?:ship(?:ped)?|sen[dt]|drop|return(?:ed)?)|requested|initiated|cancell?ed|pendiente|por (?:enviar|devolver)|solicitad[ao]|in attesa|da (?:spedire|inviare)|richiest[ao]|ausstehend|beantragt|zu (?:senden|versenden))\b/;
// « Retournée à l'expéditeur » parle du colis D'ORIGINE jamais retiré, pas de celui qu'il renvoie.
const RE_A_L_EXPEDITEUR = /a l'?expediteur|to (?:the )?sender|al remitente|al mittente|an (?:den )?absender/;
const RE_LIVRE = /\b(livree?|distribuee?|remis|recue? par le vendeur|delivered|received|entregad[ao]|recibid[ao]|consegnat[ao]|ricevut[ao]|zugestellt|erhalten)\b/;
const RE_PARTI = /\b(expediee?|envoyee?|renvoyee?|transit|en route|en chemin|acheminement|deposee?|pris en charge|en cours de livraison|shipped|sent|on (?:its|the) way|dropped off|enviad[ao]|en camino|transito|spedit[ao]|inviat[ao]|in viaggio|versandt|verschickt|unterwegs|abgegeben)\b/;
const etapeDuTexte = (t) => (!t || RE_PAS_PARTI.test(t) || RE_A_L_EXPEDITEUR.test(t) ? null : RE_LIVRE.test(t) ? 'recu-vendeur' : RE_PARTI.test(t) ? 'en-route' : null);
// Le STATUT Vinted de l'achat : il doit parler du retour ET dire qu'il est parti (ou arrivé).
export function etapeRetourDuStatut(statut) { const t = net(statut); return RE_MOT_RETOUR.test(t) ? etapeDuTexte(t) : null; }
// La CONVERSATION de l'achat : le dernier message de Vinted qui parle du retour décide (`event_group: return_shipment`, mesuré le
// 21 oct., ou un titre qui nomme le retour). `messages` pas lus ⇒ null.
export function etapeRetourDuFil(messages) {
  for (let i = (Array.isArray(messages) ? messages : []).length - 1; i >= 0; i--) {
    const m = messages[i] || {}, e = m.entity || {}, groupe = str(m.event_group || e.event_group) === 'return_shipment', t = net(e.title || e.status_title);
    if (!groupe && !RE_MOT_RETOUR.test(t)) continue;
    const ev = str(m.event_type || e.event_type);
    if (groupe && /^(delivered|received)$/.test(ev)) return 'recu-vendeur';
    if (groupe && /^(shipped|sent|in_transit|dropped_off|picked_up)$/.test(ev)) return 'en-route';
    return etapeDuTexte(t);
  }
  return null;
}
// Le libellé de suivi du colis de retour (`transp`).
const etapeDuLibelle = (l) => { const t = net(l); return /\bpas encore\b|\bnot yet\b/.test(t) ? null : RE_LIVRE.test(t) ? 'recu-vendeur' : RE_PARTI.test(t) || /achemin/.test(t) ? 'en-route' : null; };

// SON toucher, sous tous les noms de CE retour : le n° de transaction, SA conversation, l'avis reçu (la carte change de clé quand l'achat est lu).
export const clesDepot = ({ tx = '', conv = '', avisId = '' } = {}) => [str(tx).trim() && 'r:' + str(tx).trim(), str(conv).trim() && 'c:' + str(conv).trim().toLowerCase(), str(avisId).trim() && 'd:' + str(avisId).trim()].filter(Boolean);
export const depotDit = (deposes, ids) => { const d = deposes && typeof deposes === 'object' ? deposes : {}; for (const k of clesDepot(ids)) if (d[k]) return str(d[k]); return ''; };

// Où en est CE retour : { etape, source: 'transporteur' | 'vinted' | 'clic' | '', at }.
export function etapeDuRetour({ faits = null, libelle = '', statut = '', fil = null, depose = '' } = {}) {
  if (faits && faits.etape) return { etape: faits.etape, source: 'transporteur', at: faits.deposeAt || faits.at || null };
  const l = etapeDuLibelle(libelle); if (l) return { etape: l, source: 'transporteur', at: null };
  const v = [etapeRetourDuStatut(statut), fil].filter(Boolean).sort((a, b) => RANG[b] - RANG[a])[0]; if (v) return { etape: v, source: 'vinted', at: null };
  return depose ? { etape: 'depose', source: 'clic', at: str(depose) } : { etape: 'a-deposer', source: '', at: null };
}
export const retourParti = (x) => etapeDuRetour(x).etape !== 'a-deposer';

// ── Le toucher du PANNEAU : l'extension n'écrit jamais `main` (§5). SA ligne : { v:1, l: { '<clé>': { at, parti } } } ; l'app reprend
//    ce qui est plus récent que `vrm_retours_deposes_lu` et l'écrit dans `vrm_retours_deposes`. Tous lisent les deux (`deposesVus`).
export const LIGNE_DEPOSES_EXT = 'vrm_retours_deposes_ext', CLE_DEPOSES_LU = 'vrm_retours_deposes_lu';
const RE_CLE_DEPOT = /^(?:r:\d{4,20}|c:[\w-]{4,60})$/;
const entreesDepot = (l) => Object.entries(l && typeof l === 'object' ? l : {}).filter(([k, x]) => RE_CLE_DEPOT.test(k) && x && typeof x.parti === 'boolean' && Number(x.at) > 0);
export function ligneAvecDepot(ext, { tx = '', conv = '', parti, maintenant = Date.now() } = {}) {
  const cles = clesDepot({ tx, conv }).filter((k) => RE_CLE_DEPOT.test(k)); if (!cles.length || typeof parti !== 'boolean') return null;
  const avant = entreesDepot(ext && ext.l), at = Math.max(maintenant, ...avant.map(([, x]) => Number(x.at) + 1)), l = Object.fromEntries(avant);
  for (const k of cles) l[k] = { at, parti };
  return { v: 1, l: Object.fromEntries(Object.entries(l).sort((a, b) => b[1].at - a[1].at).slice(0, 300)), at };
}
// SES « parti » en vigueur : ceux de l'app, plus ceux du panneau pas encore repris. Rend { deposes, at, change }.
export function deposesVus(deposes, lu, l) {
  const out = { ...(deposes && typeof deposes === 'object' ? deposes : {}) }; let at = Number(lu) || 0, change = false;
  for (const [k, x] of entreesDepot(l).sort((a, b) => a[1].at - b[1].at)) {
    if (!(Number(x.at) > (Number(lu) || 0))) continue;
    at = Math.max(at, Number(x.at));
    if (x.parti && !out[k]) { out[k] = new Date(Number(x.at)).toISOString(); change = true; } else if (!x.parti && out[k]) { delete out[k]; change = true; }
  }
  return { deposes: out, at, change };
}
