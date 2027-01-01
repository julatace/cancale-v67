import { localeCourante } from './i18n/index.js';
// ════════════════════════════════════════════════════════════════════════════
//  LES LISTES GARDÉES SUR L'APPAREIL, REVALIDÉES PAR LEUR VERSION
//  (10 nov., lot K « ouverture encore plus légère », proposition 12)
// ════════════════════════════════════════════════════════════════════════════
//  Mesuré au banc (`_mesure-demarrage.cjs`, 390 px, 4G) : à CHAQUE ouverture, les
//  mêmes lignes lourdes repartaient en entier — ventes et achats de chaque compte
//  (~1,26 Mo), dressings (~160 Ko), boîtes de réception (~170 Ko) — même quand
//  rien n'avait changé depuis la veille.
//
//  ⇒ La dernière copie LUE d'une de ces lignes est gardée sur l'appareil
//    (IndexedDB). À l'ouverture suivante, on demande d'abord au serveur la
//    VERSION de chaque ligne — une projection SCALAIRE (`SEL_VERSION` : date
//    d'écriture, date de capture, `data.rev`, marque « vidée »), jamais
//    `select=data` (§4.4) — puis :
//      · version identique ⇒ la copie EST la ligne du serveur : rien à télécharger ;
//      · version différente (ou ligne pas gardée) ⇒ seule CETTE ligne est relue ;
//      · ligne absente des versions ⇒ elle n'existe plus : la copie part.
//
//  ⚠️ CE QUI NE DOIT JAMAIS ARRIVER, et ce que la règle fait à la place :
//   · une copie présentée comme fraîche sans que le serveur l'ait confirmée :
//     une lecture des versions RATÉE ne rend JAMAIS la copie ; on relit comme
//     avant (la ligne entière) et, si ça rate aussi, « pas su » (`ok:false`),
//     exactement l'ancien chemin. La copie reste sur l'appareil (jamais vidée)
//     et l'app dit « pas relu » (`etatCopies`, la mention de la coque) ;
//   · une écriture qui partirait d'une copie : la copie n'est rendue QUE
//     confirmée par la version du serveur lue à l'instant — c'est la ligne du
//     serveur, octet pour octet. Aucun écran, aucun publieur ne reçoit autre chose ;
//   · une copie plus vieille que sa version : la version est lue AVANT la ligne
//     (une écriture entre les deux range une ligne plus NEUVE sous l'ancienne
//     version ⇒ relue la fois suivante, jamais l'inverse) ; une ligne relue dont
//     la version n'a pas été lue n'est pas gardée ;
//   · la copie d'un autre compte VRM : clé ET valeur portent l'uid, vérifié à la
//     lecture ; écrire pour un uid efface les copies de tout autre uid ; la
//     déconnexion et le changement de vendeur effacent tout (`effacerCopies`) ;
//   · un PDF ou une photo lourde gardés : seules les projections des lectures
//     de moisson passent ici (aucun `pdfB64`) ; une ligne qui en porterait un, ou
//     de plus de `MAX_LIGNE` caractères, n'est pas gardée.
// ════════════════════════════════════════════════════════════════════════════

// La version d'une ligne : tout ce qui change quand l'extension, le serveur
// (`api/_lib/commandes-leger.js`, `data.rev` + 1) ou « Supprimer des données… »
// (`supprime`, `purgedAt`) l'écrivent. Scalaires seulement.
export const SEL_VERSION = 'id,updated_at,cap:data->>capturedAt,rev:data->>rev,sup:data->>supprime,pg:data->>purgedAt';
export const MAX_LIGNE = 4000000;
import { lectureCommence } from './horsLigneRegle.js';
const CLE_VU = 'vrm_copies_vu';   // `vrm_` : effacée avec les données locales (wipeLocalData)

export function versionDe(r) {
  if (!r || typeof r !== 'object') return null;
  const n = (x) => (x === undefined || x === '' ? null : x);
  return JSON.stringify([n(r.updated_at), n(r.cap), n(r.rev), n(r.sup), n(r.pg)]);
}

const gardable = (row) => {
  try {
    const t = JSON.stringify(row);
    return typeof t === 'string' && t.length <= MAX_LIGNE && !/"pdfB64"\s*:\s*"[^"]/.test(t);
  } catch (_) { return false; }
};

// ── Le stockage ──────────────────────────────────────────────────────────────
// `lire(uid, famille, ids)` → Map(id → { v, row }) ; `ecrire(uid, famille, [{id, v, row}])` ;
// `retirer(uid, famille, ids)` ; `effacer()`. Toute erreur = « rien de gardé ».
export function stockageMemoire() {
  const m = new Map();
  return {
    m,
    async lire(uid, famille, ids) {
      const out = new Map();
      for (const id of ids) { const e = m.get(`${uid}|${famille}|${id}`); if (e && e.uid === uid && e.id === id) out.set(id, { v: e.v, row: JSON.parse(JSON.stringify(e.row)) }); }
      return out;
    },
    async ecrire(uid, famille, lignes) {
      for (const k of [...m.keys()]) if (m.get(k).uid !== uid) m.delete(k);
      for (const l of lignes) m.set(`${uid}|${famille}|${l.id}`, { k: `${uid}|${famille}|${l.id}`, uid, id: l.id, v: l.v, row: JSON.parse(JSON.stringify(l.row)) });
    },
    async retirer(uid, famille, ids) { for (const id of ids) m.delete(`${uid}|${famille}|${id}`); },
    async effacer() { m.clear(); },
  };
}

const NOM_BASE = 'vrm_copies', MAGASIN = 'lignes';
export function stockageIdb(idb = (typeof indexedDB !== 'undefined' ? indexedDB : null)) {
  let ouverte = null;
  const ouvrir = () => {
    if (!idb) return Promise.resolve(null);
    if (ouverte) return ouverte;
    ouverte = new Promise((ok) => {
      try {
        const rq = idb.open(NOM_BASE, 1);
        rq.onupgradeneeded = () => { try { rq.result.createObjectStore(MAGASIN, { keyPath: 'k' }); } catch (_) {} };
        rq.onsuccess = () => { const db = rq.result; try { db.onversionchange = () => { try { db.close(); } catch (_) {} ouverte = null; }; } catch (_) {} ok(db); };
        rq.onerror = () => ok(null);
        rq.onblocked = () => ok(null);
      } catch (_) { ok(null); }
    }).then((db) => { if (!db) ouverte = null; return db; });
    return ouverte;
  };
  const tx = async (mode, f) => {
    const db = await ouvrir();
    if (!db) return null;
    return new Promise((ok) => {
      try {
        const t = db.transaction(MAGASIN, mode);
        const s = t.objectStore(MAGASIN);
        const res = f(s);
        t.oncomplete = () => ok(res && typeof res.then !== 'function' ? res : true);
        t.onerror = () => ok(null);
        t.onabort = () => ok(null);
      } catch (_) { ok(null); }
    });
  };
  return {
    // (30 nov., vitesse-5) UN ALLER-RETOUR, PAS UN PAR LIGNE. Mesuré (banc iphone-rapide, 390, ouverture au chaud, ×4) :
    // chaque réponse d'IndexedDB (une par `get`, une par pas de curseur) est une tâche du fil principal, qui attend son tour
    // derrière les rendus (jusqu'à ~1 s chacune). Le rangement parcourait TOUT le magasin pas à pas (un curseur sur les
    // valeurs : chaque copie relue) dans une transaction d'écriture — et les lectures suivantes (boîtes de réception,
    // dressings de la cloche) attendaient sa fin : 1 à 5 s. Mêmes entrées lues, mêmes entrées écrites ou effacées :
    //   · `lire` : les entrées de CETTE famille et de CE compte d'un seul `getAll` (bornes de clé), seulement celles
    //     demandées, mêmes contrôles (uid, id, famille) ; sans `getAll` (ancien navigateur) : un `get` par ligne, comme avant ;
    //   · `ecrire` : les copies d'un AUTRE compte VRM partent par deux plages de clés (tout ce qui n'a pas le préfixe
    //     `${uid}|`, la seule forme de clé écrite ici), sans les lire.
    async lire(uid, famille, ids) {
      const out = new Map();
      const voulus = new Set(ids);
      const garder = (e) => { if (e && e.uid === uid && voulus.has(e.id) && e.id !== undefined && e.f === famille && !out.has(e.id)) out.set(e.id, { v: e.v, row: e.row }); };
      await tx('readonly', (s) => {
        const prefixe = `${uid}|${famille}|`;
        if (ids.length > 1 && typeof s.getAll === 'function' && typeof IDBKeyRange !== 'undefined') {
          const rq = s.getAll(IDBKeyRange.bound(prefixe, `${uid}|${famille}}`, false, true));
          rq.onsuccess = () => { for (const e of rq.result || []) if (e && e.k === prefixe + e.id) garder(e); };
          return out;
        }
        for (const id of ids) {
          const rq = s.get(`${uid}|${famille}|${id}`);
          rq.onsuccess = () => { const e = rq.result; if (e && e.uid === uid && e.id === id && e.f === famille) out.set(id, { v: e.v, row: e.row }); };
        }
        return out;
      });
      return out;
    },
    async ecrire(uid, famille, lignes) {
      await tx('readwrite', (s) => {
        // Un seul compte VRM sur l'appareil : les copies d'un autre uid partent.
        if (typeof IDBKeyRange !== 'undefined') {
          s.delete(IDBKeyRange.upperBound(`${uid}|`, true));
          s.delete(IDBKeyRange.lowerBound(`${uid}}`));
        } else {
          const c = s.openCursor();
          c.onsuccess = () => { const cur = c.result; if (!cur) return; if (!cur.value || cur.value.uid !== uid) cur.delete(); cur.continue(); };
        }
        for (const l of lignes) s.put({ k: `${uid}|${famille}|${l.id}`, uid, f: famille, id: l.id, v: l.v, row: l.row });
        return true;
      });
    },
    async retirer(uid, famille, ids) { await tx('readwrite', (s) => { for (const id of ids) s.delete(`${uid}|${famille}|${id}`); return true; }); },
    async effacer() {
      try { const db = await ouverte; if (db) db.close(); } catch (_) {}
      ouverte = null;
      if (!idb) return;
      await new Promise((ok) => { try { const rq = idb.deleteDatabase(NOM_BASE); rq.onsuccess = rq.onerror = rq.onblocked = () => ok(); } catch (_) { ok(); } });
    },
  };
}

// ── L'état pour l'écran : « vu à hh:mm · pas relu » ─────────────────────────
// `pasRelu` : les lignes gardées dont la relecture a échoué (id → heure de la
// dernière confirmation). Vide ⇒ rien à dire.
const _etat = { pasRelu: new Map() };
const _ecoutes = new Set();
const signaler = () => { for (const f of _ecoutes) { try { f(); } catch (_) {} } };
export function ecouterCopies(f) { _ecoutes.add(f); return () => _ecoutes.delete(f); }
export function etatCopies() {
  if (!_etat.pasRelu.size) return null;
  const ts = [..._etat.pasRelu.values()].filter((t) => Number.isFinite(t));
  return { n: _etat.pasRelu.size, vuA: ts.length ? Math.min(...ts) : null };
}
const noterPasRelu = (ids, vuA) => { let ch = false; for (const id of ids) { if (_etat.pasRelu.get(id) !== vuA) { _etat.pasRelu.set(id, vuA); ch = true; } } if (ch) signaler(); };
const noterRelu = (ids) => { let ch = false; for (const id of ids) if (_etat.pasRelu.delete(id)) ch = true; if (ch) signaler(); };
export function oublierEtatCopies() { if (_etat.pasRelu.size) { _etat.pasRelu.clear(); signaler(); } }

// L'heure de la dernière confirmation par le serveur, par compte VRM (sur l'appareil).
function lireVu(stock, uid) {
  try { const o = JSON.parse(stock.getItem(CLE_VU) || 'null'); return o && o.uid === uid && Number.isFinite(o.at) ? o.at : null; } catch (_) { return null; }
}
function noterVu(stock, uid, at) { try { stock.setItem(CLE_VU, JSON.stringify({ uid, at })); } catch (_) {} }

// ── La règle ─────────────────────────────────────────────────────────────────
// `lireVersions(ids)` → tableau de lignes `SEL_VERSION` ou `null` (pas su).
// `lireLignes(ids)` → tableau de lignes entières (projection de l'appelant) ou `null`.
// Rend `{ ok:true, rows, telecharges, depuisCopie }` ou `{ ok:false }` (pas su) —
// `rows` : exactement ce que `lireLignes(ids)` aurait rendu (lignes existantes).
// (31 déc., v19) Une lecture servie par la copie de l'appareil compte comme les autres : l'écran vrai l'attend (src/horsLigneRegle.js §3).
const suivie = (f) => async (x) => { const fin = lectureCommence(); try { return await f(x); } finally { fin(); } };
export const lireAvecCopie = suivie(lireAvecCopieBrut);
export const lireFamilleAvecCopie = suivie(lireFamilleBrut);
async function lireAvecCopieBrut({ uid, famille, ids, lireVersions, lireLignes, stockage, local = null, maintenant = Date.now, horsLigne = null }) {
  const tous = [...new Set((ids || []).map(String))];
  const direct = async () => {
    const r = await lireLignes(tous).catch(() => null);
    return Array.isArray(r) ? { ok: true, rows: r, telecharges: tous, depuisCopie: [] } : { ok: false };
  };
  if (!uid || !tous.length || !stockage) return direct();
  // (30 nov., vitesse-5) LES VERSIONS PARTENT EN MÊME TEMPS QUE LA LECTURE DE L'APPAREIL. Mesuré (banc iphone-rapide, 390,
  // ouverture au chaud, ×4) : la copie de l'appareil (IndexedDB) rendait la main en 0,7 à 1,3 s sur un fil occupé, et la
  // lecture des versions (quelques centaines d'octets) ne partait qu'ENSUITE — puis attendait encore ~1,7 s son tour :
  // boîtes de réception et dressings de la cloche ~2,5 s, les commandes ~1,6 s. Les versions ne dépendent pas de la copie :
  // elles partent ici, et sont attendues À LEUR PLACE (même réponse, même repli, même ordre de décision). Hors ligne au
  // départ : rien ne part (le chemin d'avant, inchangé) ; passé hors ligne pendant la lecture de l'appareil : la réponse
  // des versions est ignorée, le chemin hors ligne d'avant est suivi.
  const horsLigneAuDepart = typeof horsLigne === 'function' && horsLigne();
  const versTot = horsLigneAuDepart ? null : Promise.resolve().then(() => lireVersions(tous)).catch(() => null);
  let copies = new Map();
  try { copies = (await stockage.lire(uid, famille, tous)) || new Map(); } catch (_) { copies = new Map(); }
  // (11 nov.) HORS LIGNE MESURÉ (aucune requête ne peut partir) : la copie de l'appareil
  // est rendue POUR LA LECTURE, marquée `horsLigne` et « pas relue » (l'écran et la coque
  // disent « vu à hh:mm · hors ligne », jamais « à jour »). Aucune écriture vers le serveur
  // ne part hors ligne (la garde, src/porteHorsLigne.js) : rien n'est écrit depuis elle.
  // Sans aucune copie : « pas su », comme avant.
  if (typeof horsLigne === 'function' && horsLigne()) {
    if (!copies.size) return { ok: false, horsLigne: true };
    noterPasRelu([...copies.keys()], local ? lireVu(local, uid) : null);
    const rows = tous.filter((id) => copies.has(id)).map((id) => copies.get(id).row);
    return { ok: true, rows, telecharges: [], depuisCopie: tous.filter((id) => copies.has(id)), horsLigne: true, manquent: tous.filter((id) => !copies.has(id)) };
  }
  const vers = await (versTot || Promise.resolve().then(() => lireVersions(tous)).catch(() => null));
  if (!Array.isArray(vers)) {
    // Pas su : jamais la copie. L'ancien chemin (la ligne entière) ; raté ⇒ pas su,
    // et les lignes gardées sont dites « pas relues » (la copie, elle, reste).
    const r = await direct();
    if (r.ok) noterRelu(tous);
    else if (copies.size) noterPasRelu([...copies.keys()], local ? lireVu(local, uid) : null);
    return r;
  }
  const v = new Map();
  for (const x of vers) if (x && x.id != null && tous.includes(String(x.id))) v.set(String(x.id), versionDe(x));
  const aRelire = tous.filter((id) => v.has(id) && !(copies.has(id) && copies.get(id).v === v.get(id)));
  const disparues = [...copies.keys()].filter((id) => !v.has(id));
  let frais = [];
  if (aRelire.length) {
    const r = await lireLignes(aRelire).catch(() => null);
    if (!Array.isArray(r)) {
      if (copies.size) noterPasRelu([...copies.keys()], local ? lireVu(local, uid) : null);
      return { ok: false };
    }
    frais = r;
  }
  const parId = new Map(frais.filter((x) => x && x.id != null).map((x) => [String(x.id), x]));
  // Des lignes que les versions disent exister et que la relecture ne rend pas : la
  // réponse ne se comprend pas (un serveur qui ignore `in.(…)` rend `[]`, §4.1) ⇒ on
  // ne devine pas, l'appelant relit comme avant (`incoherent`). Rien n'est gardé.
  if (aRelire.some((id) => !parId.has(id))) return { ok: false, incoherent: true };
  const rows = [];
  for (const id of tous) {
    if (!v.has(id)) { if (parId.has(id)) rows.push(parId.get(id)); continue; }
    if (aRelire.includes(id)) { if (parId.has(id)) rows.push(parId.get(id)); }
    else rows.push(copies.get(id).row);
  }
  // Ranger : seulement une ligne relue dont la version a été lue AVANT elle.
  const aGarder = aRelire.filter((id) => parId.has(id) && gardable(parId.get(id))).map((id) => ({ id, v: v.get(id), row: parId.get(id) }));
  try { if (aGarder.length) await stockage.ecrire(uid, famille, aGarder); } catch (_) {}
  try { if (disparues.length) await stockage.retirer(uid, famille, disparues); } catch (_) {}
  noterRelu(tous);
  if (local) noterVu(local, uid, maintenant());
  return { ok: true, rows, telecharges: aRelire, depuisCopie: tous.filter((id) => v.has(id) && !aRelire.includes(id)) };
}

// ── L'instance de l'app ─────────────────────────────────────────────────────
let _stock = null;
export function stockageApp() {
  if (_stock) return _stock;
  try { _stock = (typeof indexedDB !== 'undefined' && indexedDB) ? stockageIdb() : null; } catch (_) { _stock = null; }
  return _stock;
}
export function effacerCopies() {
  oublierEtatCopies();
  try { const s = stockageApp(); if (s) return s.effacer().catch(() => {}); } catch (_) {}
  return Promise.resolve();
}
export function heureVu(ts) {
  if (!Number.isFinite(ts)) return null;
  try { return new Date(ts).toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }); } catch (_) { return null; }
}

// ════════════════════════════════════════════════════════════════════════════
//  LES FAMILLES DE LIGNES (11 nov., lot K suite « ouverture-legere-2 »)
// ════════════════════════════════════════════════════════════════════════════
//  Mesuré au banc (`_mesure-demarrage.cjs`, 2e ouverture, 390 px, 4G) : deux
//  balayages de famille repartaient ENTIERS à chaque ouverture — les transactions
//  (`like.harvest_%_txn_%`, ~1 200 lignes, ~250 Ko) et la fraîcheur des comptes
//  (`like.harvest_*`, ~2 700 lignes, ~244 Ko). Sur sa base (lecture seule, 11 nov.) :
//  1 398 transactions dont 8 réécrites dans les 6 dernières heures ; 2 249 autres
//  lignes `harvest_*` dont 10.
//
//  ⇒ La famille entière est gardée sur l'appareil, chaque ligne avec SA version
//    (`updated_at`, `capturedAt`, `rev`, `supprime`, `purgedAt`, scalaires de `meta`).
//    À l'ouverture suivante, sa VERSION se lit en deux petites lectures :
//      · le NOMBRE de lignes de la famille (`Prefer: count=exact`, une ligne) ;
//      · les lignes ÉCRITES depuis la copie (`updated_at`/`capturedAt`/`purgedAt`
//        ≥ X), relues entières (projection de l'appelant), toutes les pages.
//    X = la plus ancienne de (la plus récente date de la copie, l'heure de la
//    lecture) moins `FENETRE_FAMILLE_MS` : une horloge d'appareil en retard de
//    moins de 6 h est couverte ; une date dans le futur ne repousse jamais X.
//    Copie + lignes écrites = la famille SI le compte tombe juste ; sinon (une
//    ligne partie, ou écrite avec une date trop vieille) : relue entière.
//
//  ⚠️ Comme pour les lignes : version illisible (compte OU lignes écrites) ⇒
//    JAMAIS la copie ; la lecture d'avant (famille entière) ; ratée aussi ⇒ « pas
//    su » (`null`), et « Vu à hh:mm · pas relu ». Une famille dont une date n'est
//    pas au format ISO (`…Z`) n'est jamais gardée : la comparaison serait fausse.
//    Relue entière au moins une fois par `RELECTURE_ENTIERE_MS` (24 h), quoi qu'il arrive.
// ════════════════════════════════════════════════════════════════════════════
export const FENETRE_FAMILLE_MS = 6 * 3600000;
export const RELECTURE_ENTIERE_MS = 24 * 3600000;
export const CLE_FAMILLE = '*';
const RE_ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d{1,6})?Z$/;
const tsDe = (x) => { const t = Date.parse(x == null ? '' : String(x)); return Number.isFinite(t) ? t : null; };
// Une ligne dont on sait juger la version : un id, et des dates comparables.
export const ligneVersionnable = (r) => !!r && typeof r === 'object' && r.id != null && String(r.id) !== ''
  && (r.cap == null || (typeof r.cap === 'string' && RE_ISO.test(r.cap)))
  && (r.pg == null || (typeof r.pg === 'string' && RE_ISO.test(r.pg)))
  && (r.updated_at == null || tsDe(r.updated_at) != null);
const plusRecente = (rows) => { let m = null; for (const r of rows) for (const t of [tsDe(r.updated_at), tsDe(r.cap), tsDe(r.pg)]) if (t != null && (m == null || t > m)) m = t; return m; };
// La borne X des lignes écrites depuis la copie.
export function borneDepuis(copie, fenetreMs = FENETRE_FAMILLE_MS) {
  const lu = Number(copie && copie.lu);
  if (!Number.isFinite(lu)) return null;
  const max = Number(copie.max);
  return new Date(Math.min(Number.isFinite(max) ? max : lu, lu) - fenetreMs).toISOString();
}
const parIdTri = (m) => [...m.values()].sort((a, b) => (String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0));

// `lireCompte()` → nombre ou null · `lireDepuis(X)` → lignes ou null · `lireComplet()` → lignes ou null.
// Rend `{ ok:true, rows, mode:'copie'|'entiere', recues }` ou `{ ok:false }` (pas su).
// Les familles rangées sur l'appareil, par compte (`vrm_` : effacée avec les données locales).
// Sans elle, la 1re ouverture attendait l'ouverture d'IndexedDB avant sa lecture entière
// (mesuré au banc `chargement`, 1512 px : « Qui dorment » arrivait après l'écran).
const CLE_FAMILLES = 'vrm_copies_familles';
const famillesRangees = (local, uid) => { try { const o = JSON.parse(local.getItem(CLE_FAMILLES) || 'null'); return o && o.uid === uid && Array.isArray(o.f) ? o.f : []; } catch (_) { return null; } };
const noterFamille = (local, uid, famille, oui) => {
  try {
    const avant = famillesRangees(local, uid);
    const f = (avant || []).filter((x) => x !== famille);
    if (oui) f.push(famille);
    // (11 déc.) rien de changé ⇒ rien d'écrit (une relecture ne réécrit pas l'appareil pour rien ; banc espace-demo D4).
    if (Array.isArray(avant) && JSON.parse(local.getItem(CLE_FAMILLES) || 'null')?.uid === uid && avant.length === f.length && avant.every((x) => f.includes(x))) return;
    local.setItem(CLE_FAMILLES, JSON.stringify({ uid, f }));
  } catch (_) {}
};
async function lireFamilleBrut({ uid, famille, lireCompte, lireDepuis, lireComplet, stockage, local = null, maintenant = Date.now, fenetreMs = FENETRE_FAMILLE_MS, relectureMs = RELECTURE_ENTIERE_MS, horsLigne = null }) {
  const cle = `famille:${famille}`;
  let copie = null;
  // Rien de rangé pour ce compte (marque lue sans attendre) : pas d'attente d'IndexedDB.
  const rangees = local && uid ? famillesRangees(local, uid) : null;
  if (uid && stockage && !(Array.isArray(rangees) && !rangees.includes(famille))) {
    try {
      const e = ((await stockage.lire(uid, famille, [CLE_FAMILLE])) || new Map()).get(CLE_FAMILLE);
      const v = e && typeof e.v === 'string' ? JSON.parse(e.v) : null;
      if (v && Number.isFinite(v.n) && Number.isFinite(v.lu) && Number.isFinite(v.entiere) && e.row && Array.isArray(e.row.rows) && e.row.rows.length === v.n) copie = { ...v, rows: e.row.rows };
    } catch (_) { copie = null; }
  }
  const ranger = async (rows, lu, entiere) => {
    if (!uid || !stockage) return;
    if (!rows.every(ligneVersionnable)) { try { await stockage.retirer(uid, famille, [CLE_FAMILLE]); } catch (_) {} if (local) noterFamille(local, uid, famille, false); return; }
    const row = { rows };
    if (!gardable(row)) return;
    try { await stockage.ecrire(uid, famille, [{ id: CLE_FAMILLE, v: JSON.stringify({ n: rows.length, max: plusRecente(rows), lu, entiere }), row }]); if (local) noterFamille(local, uid, famille, true); } catch (_) {}
  };
  const entiere = async () => {
    const t0 = maintenant();
    const r = await Promise.resolve().then(() => lireComplet()).catch(() => null);
    if (!Array.isArray(r)) {
      if (copie) noterPasRelu([cle], local ? lireVu(local, uid) : null);
      return { ok: false };
    }
    ranger(r, t0, t0).catch(() => {});   // rangée sans faire attendre l’écran
    noterRelu([cle]);
    if (local && uid) noterVu(local, uid, maintenant());
    return { ok: true, rows: r, mode: 'entiere', recues: r.length };
  };
  // (11 nov.) Hors ligne mesuré : la famille gardée, pour la lecture, marquée (voir `lireAvecCopie`).
  if (typeof horsLigne === 'function' && horsLigne()) {
    if (!copie) return { ok: false, horsLigne: true };
    noterPasRelu([cle], local ? lireVu(local, uid) : null);
    return { ok: true, rows: copie.rows, mode: 'hors-ligne', recues: 0, horsLigne: true };
  }
  const t0 = maintenant();
  if (!copie || !(t0 - copie.entiere >= 0 && t0 - copie.entiere < relectureMs)) return entiere();
  const X = borneDepuis(copie, fenetreMs);
  const n = X ? await Promise.resolve().then(() => lireCompte()).catch(() => null) : null;
  if (!Number.isFinite(n)) return entiere();
  const rec = await Promise.resolve().then(() => lireDepuis(X)).catch(() => null);
  if (!Array.isArray(rec) || !rec.every(ligneVersionnable)) return entiere();
  const m = new Map(copie.rows.map((r) => [String(r.id), r]));
  for (const r of rec) m.set(String(r.id), r);
  // Le compte ne tombe pas juste : une ligne est partie (ou a été écrite avec une
  // date plus vieille que X) — on ne devine pas laquelle, la famille est relue.
  if (m.size !== n) return entiere();
  const rows = parIdTri(m);
  // (30 nov., vitesse-5) Rien d'écrit depuis la copie (`rec` vide) : la famille gardée est déjà celle-ci, elle n'est pas
  // réécrite (une famille entière sérialisée sur le fil à chaque ouverture). Seule l'heure de lecture `lu` de la copie
  // reste l'ancienne : la borne X (`borneDepuis`, le plus petit de `max` et `lu`) ne peut qu'être PLUS ANCIENNE ou égale
  // — la lecture suivante relit au moins autant de lignes, jamais moins (le compte la vérifie toujours).
  if (rec.length) ranger(rows, t0, copie.entiere).catch(() => {});
  noterRelu([cle]);
  if (local && uid) noterVu(local, uid, maintenant());
  return { ok: true, rows, mode: 'copie', recues: rec.length };
}
