// ═══════════════════════════════════════════════════════════════════════════
// CHAQUE APPEL SORTANT A UN DÉLAI (11 nov., lot « familles-serveur », M33-M48)
// ═══════════════════════════════════════════════════════════════════════════
// Un `fetch(` sans délai attend jusqu'à ce que Vercel coupe la fonction : la
// route ne répond RIEN (pas de 503 propre), le collecteur d'e-mails ne sait pas
// s'il doit rejouer, le cron perd le reste du lot. Mesuré dans la revue : Stripe,
// eBay, Anthropic, Vinted, Overpass, Nominatim et Supabase lui-même.
//
// `fetchAvecDelai(url, options, ms)` est LE seul `fetch` du serveur :
//   · un délai par service (table ci-dessous), ou `ms` donné par l'appelant ;
//   · un `signal` déjà posé par l'appelant est GARDÉ et combiné au délai
//     (le premier des deux qui tombe coupe) ;
//   · délai dépassé ⇒ l'appel REJETTE (`TimeoutError`) comme une panne réseau :
//     chaque appelant a déjà sa branche « réseau injoignable » (503, `null`,
//     « pas su ») — un délai dépassé n'est jamais « rien ».
// Tenu par scripts/audit-familles-serveur.cjs (famille 1) : aucun `fetch`
// nu dans api/ hors de ce fichier, et le délai coupe vraiment (exécuté).
// ═══════════════════════════════════════════════════════════════════════════

// (28 nov., ebay-livraison — §2.8) Les adresses qui ACHÈTENT une étiquette (ou ne servent qu'après un achat) : l'API
// Logistics d'eBay (devis, `create_from_shipping_quote`, `download_label_file`). Ici, sans import (ce module se charge seul).
export const ACHAT_ETIQUETTE_INTERDIT = Object.freeze([
  /\/sell\/logistics\//i,
  /shipping_quote/i,
  /create_from_shipping_quote/i,
  /download_label_file/i,
  /createShippingLabel/i,
  /\/ship\/label\/purchase/i,
]);
export function estAchatEtiquette(url) {
  const s = String(url == null ? '' : (url && url.url) || url);
  return ACHAT_ETIQUETTE_INTERDIT.some((re) => re.test(s));
}

// Délais par service, en millisecondes. Un service lent ne mange pas le temps
// de la fonction ; un PDF ou une image a un peu plus.
export const DELAIS_SORTANTS = [
  [/(^|\.)supabase\.(co|in)\b/i, 10000],
  [/(^|\.)stripe\.com$/i, 10000],
  [/(^|\.)anthropic\.com$/i, 25000],
  [/(^|\.)ebay\.(com|fr|co\.uk|de|it|es)$/i, 10000],
  [/(^|\.)vinted\./i, 10000],
  [/overpass/i, 8000],
  [/nominatim/i, 8000],
];
export const DELAI_DEFAUT_MS = 10000;

export function delaiPour(url) {
  let hote = '';
  try { hote = new URL(String(url)).hostname; } catch (_) { hote = ''; }
  for (const [re, ms] of DELAIS_SORTANTS) if (re.test(hote)) return ms;
  return DELAI_DEFAUT_MS;
}

// Plafond pour les bancs seulement (un banc ne peut pas attendre 10 s par appel
// suspendu) : jamais posé en production.
function plafond(ms) {
  const p = Number(process.env.VRM_DELAI_SORTANT_MAX_MS);
  return p > 0 ? Math.min(ms, p) : ms;
}

// Un appelant qui pose DÉJÀ son `signal` (souvent `AbortSignal.timeout(25000)`,
// Trading eBay, PDF) a choisi son délai : on ne le raccourcit pas, on garde
// seulement un filet extérieur.
export const DELAI_FILET_MS = 60000;

// (28 nov., ebay-livraison — §2.8) AUCUN ACHAT D'ÉTIQUETTE : l'API Logistics d'eBay (devis, achat, téléchargement
// d'une étiquette achetée) n'est JAMAIS appelée — l'acheteur a payé le port à eBay, l'étiquette se prend dans eBay.
// Refusé ICI, au seul `fetch` du serveur : aucune route, même écrite plus tard, ne peut passer (audit-ebay-livraison).
// (22 déc., ebay-poli) Le compteur des appels eBay par vendeur, BRANCHÉ par api/_lib/ebay-appels.js (ce module est aussi chargé
// dans le navigateur : aucun `node:` ici). Rend `null` (l'appel part) ou la réponse 429 d'un vendeur au-delà de son plafond.
let gardeAppels = null;
let permisAchat = null;
export function brancherPermisAchat(f) { permisAchat = typeof f === 'function' ? f : null; }
export function brancherAppelsEbay(f) { gardeAppels = typeof f === 'function' ? f : null; }
// (24 déc., ebay-quota) Ce que répond un appel eBay (code HTTP, 0 = pas de réponse), BRANCHÉ par api/_lib/ebay-appels.js.
let reponsesEbay = null;
export function brancherReponsesEbay(f) { reponsesEbay = typeof f === 'function' ? f : null; }
const HOTE_EBAY_REPONSE = /^https?:\/\/(api|apiz)(\.sandbox)?\.ebay\.com\//i;
// ── (22 déc., corrections de l'audit) UNE LIGNE `app_data` A UNE TAILLE MAXIMALE ─────────────────────────────────────
// Chaque écriture du serveur dans `app_data` (POST, PATCH, PUT) passe ici : une LIGNE dont `data` dépasse le plafond n'est
// PAS envoyée. La réponse est celle que la base rendra quand son propre plafond sera posé (brouillon
// `supabase/brouillons/071-anti-abus.sql`, même chiffre, même code) : HTTP 413, `code` « PT413 », une phrase en français
// et le geste. Chaque appelant la traite comme toute écriture refusée (rien d'écrit, rien d'effacé).
// Mesuré le 18 déc. (lecture seule) : la plus grosse ligne pesait 3,47 Mo ⇒ 20 Mo, près de six fois au-dessus.
// Rapide : un corps plus petit que le plafond n'est jamais relu (aucun JSON analysé sur le chemin courant).
// Tenu par scripts/audit-anti-abus.cjs (T1-T5, et ses mutations).
export const LIGNE_APP_DATA_OCTETS_MAX = 20 * 1024 * 1024;
// Les octets d'un texte en UTF-8 au-delà du plafond, sinon 0 (sous le plafond). Un signe pèse 1 à 3 octets : un texte court
// se juge sans être encodé.
const depasse = (t) => {
  const s = String(t);
  if (s.length * 3 <= LIGNE_APP_DATA_OCTETS_MAX) return 0;
  const n = s.length > LIGNE_APP_DATA_OCTETS_MAX ? s.length : new TextEncoder().encode(s).length;
  return n > LIGNE_APP_DATA_OCTETS_MAX ? n : 0;
};
// `null` si l'écriture passe ; sinon `{ id, octets }` de la première ligne trop grosse.
export function ligneAppDataTropGrosse(url, options) {
  const m = String((options && options.method) || 'GET').toUpperCase();
  if (m !== 'POST' && m !== 'PATCH' && m !== 'PUT') return null;
  const chemin = (/^https?:\/\/[^/]+(\/[^?#]*)/.exec(String(url)) || [])[1] || '';
  if (chemin !== '/rest/v1/app_data') return null;
  const corps = options && options.body;
  let texte = null;
  if (typeof corps === 'string') texte = corps;
  else if (corps && typeof corps === 'object' && typeof corps.byteLength === 'number') {
    if (corps.byteLength <= LIGNE_APP_DATA_OCTETS_MAX) return null;
    try { texte = new TextDecoder().decode(corps); } catch (_) { return { id: null, octets: corps.byteLength }; }
  } else return null;
  // Le corps entier tient sous le plafond : aucune de ses lignes ne le dépasse.
  const total = depasse(texte);
  if (!total) return null;
  let j;
  try { j = JSON.parse(texte); } catch (_) { return { id: null, octets: total }; }
  const lignes = Array.isArray(j) ? j : [j];
  for (const l of lignes) {
    if (!l || typeof l !== 'object') continue;
    const d = Object.prototype.hasOwnProperty.call(l, 'data') ? l.data : l;
    let n = 0; try { n = depasse(JSON.stringify(d === undefined ? null : d)); } catch (_) { n = Infinity; }
    if (n) return { id: typeof l.id === 'string' ? l.id.slice(0, 80) : null, octets: n };
  }
  return null;
}
export const MESSAGE_LIGNE_TROP_GROSSE = 'VRM : cet enregistrement est trop gros (plus de 20 Mo) — rien n\'a été écrit.';
function refusLigneTropGrosse(trop) {
  try { console.warn('[app_data] écriture refusée : ligne trop grosse', JSON.stringify({ id: trop.id, octets: trop.octets })); } catch (_) {}
  const corps = JSON.stringify({ code: 'PT413', message: MESSAGE_LIGNE_TROP_GROSSE, hint: 'Rien n\'est perdu : tes données déjà enregistrées ne bougent pas. Si ça revient, écris-nous depuis Réglages → Aide.', details: null });
  return Promise.resolve(new Response(corps, { status: 413, headers: { 'content-type': 'application/json; charset=utf-8' } }));
}

export function fetchAvecDelai(url, options = {}, ms) {
  // (7 déc., banc des milliers) Une ÉCRITURE faite pendant le passage d'un vendeur oublie les lectures mises en commun
  // pour ce passage (`lectureCommune`, api/ship-reminders.js) : rien n'est relu d'avant une écriture.
  { const m = String((options && options.method) || 'GET').toUpperCase(); if (m !== 'GET' && m !== 'HEAD') oublierLecturesCommunes(url, options); }
  // (22 déc., ebay-poli — Julien : « elle peut acheter, mais si le vendeur a renseigné qu'il voulait l'acheter ») L'API Logistics ne
  // passe QU'AVEC le permis posé par api/_lib/ebay-etiquette-achat.js après SES gardes (réglage allumé, prix vu, confirmation,
  // aucun achat déjà fait pour la commande) : une étape, un appel. Sans permis : refusée, comme avant.
  if (estAchatEtiquette(url) && !(permisAchat && (() => { try { return permisAchat(url) === true; } catch (_) { return false; } })())) { const e = new Error('achat d’étiquette interdit (§2.8) : rien n’a été envoyé'); e.name = 'AchatEtiquetteInterdit'; return Promise.reject(e); }
  // (22 déc., ebay-poli) Les appels eBay COMPTÉS PAR VENDEUR (api/_lib/ebay-appels.js) : au-delà de SON plafond, l'appel ne part pas.
  if (gardeAppels) { let refus = null; try { refus = gardeAppels(url); } catch (_) { refus = null; } if (refus) return Promise.resolve(refus); }
  { const trop = ligneAppDataTropGrosse(url, options); if (trop) return refusLigneTropGrosse(trop); }
  const opts = options && typeof options === 'object' ? options : {};
  const duree = plafond(Number(ms) > 0 ? Number(ms) : opts.signal ? DELAI_FILET_MS : delaiPour(url));
  // AbortController + minuterie `unref` : le délai couvre AUSSI la lecture du
  // corps (une réponse qui s'arrête au milieu ne bloque pas), et la minuterie ne
  // retient pas le processus (bancs).
  const ctrl = new AbortController();
  const minuterie = setTimeout(() => {
    const e = new Error(`délai dépassé (${duree} ms)`); e.name = 'TimeoutError';
    ctrl.abort(e);
  }, duree);
  if (minuterie && typeof minuterie.unref === 'function') minuterie.unref();
  const signaux = [ctrl.signal];
  if (opts.signal) signaux.push(opts.signal);
  const signal = signaux.length > 1 && typeof AbortSignal.any === 'function' ? AbortSignal.any(signaux) : ctrl.signal;
  if (!reponsesEbay || !HOTE_EBAY_REPONSE.test(String((url && url.url) || url))) return globalThis.fetch(url, { ...opts, signal });
  // (24 déc., ebay-quota) Un appel eBay : son code de réponse est noté (0 = pas de réponse), la réponse rendue telle quelle.
  const noter = (st) => { try { reponsesEbay(url, st); } catch (_) {} };
  return globalThis.fetch(url, { ...opts, signal: signal }).then((r) => { noter((r && Number(r.status)) || 0); return r; }, (e) => { noter(0); throw e; });
}

// ── LECTURES MISES EN COMMUN PENDANT LE PASSAGE D'UN VENDEUR (7 déc., banc des milliers) ─────────────────────────
// Mesuré (scripts/charge/banc-milliers.cjs, vendeur à 3 000 ventes) : le passage du matin relit la liste ENTIÈRE de
// ses ventes (2,5 Mo) une fois par règle (bilan, purge des bordereaux, prix d'achat à demander…). Le contexte du
// vendeur (`contexteVendeur`) peut porter `memoLectures` (une Map) : une lecture identique y est faite UNE fois pour le
// passage ; chaque appelant reçoit SA copie (aucun ne peut modifier la liste d'un autre) ; une lecture ratée (`null`)
// n'est jamais gardée ; une ÉCRITURE oublie toute lecture qui pourrait voir la ligne écrite (son id lu dans l'adresse
// ou le corps ; id pas lu ⇒ TOUT est oublié) — rien n'est jamais relu d'avant une écriture qui le touche.
// Le contexte est BRANCHÉ par la route qui l'a (ship-reminders) : ce module est aussi importé, par des règles
// partagées, dans l'app (navigateur) — `owner.js` (node:async_hooks) n'y a pas sa place.
let contexteMemo = null;
export function brancherMemoLectures(contexte) { contexteMemo = contexte || null; }
const RPC_LECTURE_SEULE = new Set(['vrm_acces_pour', 'vrm_acces']);
const memoDuContexte = () => { const s = contexteMemo && contexteMemo.getStore && contexteMemo.getStore(); return s && s.memoLectures instanceof Map ? s.memoLectures : null; };
// Les filtres `id` d'une adresse PostgREST : [{ eq: 'x' } | { in: ['x','y'] } | { like: RegExp }] ; `null` = pas lus.
function filtresId(url) {
  let q; try { q = new URL(String(url), 'http://x').searchParams; } catch (_) { return null; }
  const out = [];
  for (const v of q.getAll('id')) {
    let m;
    if ((m = /^eq\.(.+)$/s.exec(v))) out.push({ eq: m[1] });
    else if ((m = /^in\.\((.*)\)$/s.exec(v))) out.push({ in: m[1].split(',').map((x) => x.replace(/^"|"$/g, '')) });
    else if ((m = /^like\.(.+)$/s.exec(v))) {
      let re = ''; const t = m[1];
      for (let i = 0; i < t.length; i++) { const c = t[i]; if (c === '\\' && i + 1 < t.length) { re += t[++i].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); continue; } re += c === '%' || c === '*' ? '.*' : c === '_' ? '.' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
      out.push({ like: new RegExp('^' + re + '$', 's') });
    } else return null;   // un autre opérateur sur `id` : pas lu
  }
  return out;
}
const idPasse = (f, id) => (f.eq != null ? f.eq === id : f.in ? f.in.includes(id) : f.like.test(id));
export function oublierLecturesCommunes(url, options) {
  const m = memoDuContexte(); if (!m || !m.size) return;
  // Hors de la base (eBay, notifications, transporteurs…) : aucune ligne n'est écrite. Une autre table que
  // `app_data` : ses lectures seules sont oubliées.
  const chemin = (/^https?:\/\/[^/]+(\/[^?#]*)/.exec(String(url)) || [])[1] || '';
  const tbl = (/^\/rest\/v1\/([a-z_]+)$/.exec(chemin) || [])[1];
  if (!/^https?:\/\//.test(String(url))) { m.clear(); return; }      // adresse pas lue : tout est oublié
  if (!/^\/rest\/v1\//.test(chemin)) return;
  // Une fonction de la base : celles qui ne font que LIRE (l'accès d'un vendeur) ne touchent rien ; celle qui retire le PDF
  // d'UNE ligne nomme son id (`p_id`, migration 044) ; toute autre ⇒ tout est oublié.
  const rpc = (/^\/rest\/v1\/rpc\/([a-z_]+)$/.exec(chemin) || [])[1];
  if (rpc && RPC_LECTURE_SEULE.has(rpc)) return;
  let idsRpc = null;
  if (rpc === 'vrm_bordereau_retirer_pdf') { try { const j = JSON.parse(String(options && options.body)); if (j && typeof j.p_id === 'string') idsRpc = [j.p_id]; } catch (_) { idsRpc = null; } }
  if (!tbl && !idsRpc) { m.clear(); return; }
  if (tbl && tbl !== 'app_data') { for (const cle of [...m.keys()]) if (String(cle).replace(/^pag:/, '').startsWith(tbl)) m.delete(cle); return; }
  // Les lignes écrites : `id` de l'adresse (PATCH, DELETE) ou du corps (POST).
  let ids = idsRpc;
  if (!ids) try {
    const f = filtresId(url);
    if (f && f.length && f.every((x) => x.eq != null || x.in)) ids = f.flatMap((x) => (x.eq != null ? [x.eq] : x.in));
    else if (f && !f.length && options && typeof options.body === 'string') {
      const j = JSON.parse(options.body); const l = Array.isArray(j) ? j : [j];
      if (l.length && l.every((r) => r && typeof r.id === 'string')) ids = l.map((r) => r.id);
    }
  } catch (_) { ids = null; }
  if (!ids) { m.clear(); return; }
  for (const cle of [...m.keys()]) {
    const f = filtresId(String(cle).replace(/^pag:/, ''));
    if (!f || !f.length || ids.some((id) => f.every((x) => idPasse(x, id)))) m.delete(cle);
  }
}
export async function lectureCommune(cle, lire) {
  const m = memoDuContexte();
  if (!m) return lire();
  let p = m.get(cle);
  if (!p) {
    p = Promise.resolve().then(lire).then((r) => { if (r == null && m.get(cle) === p) m.delete(cle); return r; }, (e) => { if (m.get(cle) === p) m.delete(cle); throw e; });
    m.set(cle, p);
  }
  const r = await p;
  return r == null ? r : structuredClone(r);
}

export default fetchAvecDelai;
