// ════════════════════════════════════════════════════════════════════════════
// LA DERNIÈRE RÉPONSE DE CHAQUE LECTURE, GARDÉE POUR LE HORS LIGNE (17 déc. 2026, lot hors-ligne-pareil)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je veux que ce soit exactement pareil [hors ligne qu'en ligne], simplement marqué qu'on est en mode hors ligne »,
// « je veux pouvoir voir toutes les infos quand même ». Mesuré (banc hors-ligne-pareil) : les copies lecture par lecture
// (src/copieLignes.js) ne couvrent que les commandes, captures, offres et transactions — hors ligne, Aujourd'hui restait « — ».
//
// ⇒ UNE couche, sous toutes les lectures : chaque lecture GET RÉUSSIE de la base (`/rest/v1/…`) est gardée sur l'appareil, telle
//   que reçue (statut, `content-range`, corps), sous SA requête (adresse + `Range`) et SON vendeur (le `sub` du jeton). Hors ligne
//   (la porte, src/porteHorsLigne.js), la MÊME requête reçoit cette réponse : chaque écran se dessine avec ses dernières données.
//
// ⚠️ CE QUI NE DOIT JAMAIS ARRIVER, et ce qui l'empêche :
//   · une réponse d'un AUTRE vendeur : la clé ET la valeur portent l'uid du jeton ; un jeton sans `sub` ⇒ rien n'est gardé ni rendu ;
//     la déconnexion efface tout (`effacerLectures`, App.jsx) ;
//   · une donnée hors ligne qui repartirait au serveur : la garde refuse TOUTE écriture hors ligne (src/porteHorsLigne.js) ; ce
//     module ne rend que des lectures, et seulement en mode hors ligne ;
//   · un PDF ou une ligne énorme gardés : au-delà de `TAILLE_MAX` octets, ou un corps qui porte `pdfB64`, rien n'est gardé ;
//   · l'appareil rempli : `NB_MAX` réponses au plus (les plus anciennes partent) ;
//   · « pas su » pris pour « rien » : une requête jamais lue en ligne n'a pas de réponse gardée ⇒ le refus d'avant (TypeError,
//     l'écran dit « — ») ; une réponse en erreur n'est jamais gardée.
// ════════════════════════════════════════════════════════════════════════════
const BASE_IDB = 'vrm-lectures';
const MAGASIN = 'r';
// (31 déc., v19) 6 Mo (1,5 avant) : une page de commandes de plusieurs comptes (mesuré sur une copie de ses données : ~750 Ko par compte)
// dépassait la borne ⇒ jamais gardée ⇒ « — » hors ligne chez qui a le plus de données.
export const TAILLE_MAX = 6000000;
export const NB_MAX = 800;

let _db = null;
function ouvrir() {
  if (_db) return _db;
  _db = new Promise((res) => {
    try {
      if (typeof indexedDB === 'undefined') return res(null);
      const o = indexedDB.open(BASE_IDB, 1);
      o.onupgradeneeded = () => { try { const db = o.result; if (!db.objectStoreNames.contains(MAGASIN)) db.createObjectStore(MAGASIN); } catch (_) {} };
      o.onsuccess = () => res(o.result);
      o.onerror = () => res(null);
      o.onblocked = () => res(null);
    } catch (_) { res(null); }
  });
  return _db;
}
const tx = async (mode, f) => {
  const db = await ouvrir(); if (!db) return null;
  return new Promise((res) => {
    try {
      const t = db.transaction(MAGASIN, mode); const st = t.objectStore(MAGASIN);
      let r = null; const req = f(st);
      if (req) { req.onsuccess = () => { r = req.result; }; }
      t.oncomplete = () => res(r); t.onerror = () => res(null); t.onabort = () => res(null);
    } catch (_) { res(null); }
  });
};

// Le vendeur d'une requête : le `sub` de son jeton (Authorization: Bearer …) ; pas de jeton lisible ⇒ '' (rien de gardé).
export function uidDeRequete(entetes, subDuJeton) {
  try {
    const a = entetes ? (typeof entetes.get === 'function' ? entetes.get('authorization') || entetes.get('Authorization') : (entetes.Authorization || entetes.authorization)) : '';
    const j = /^Bearer\s+(.+)$/i.exec(String(a || ''));
    return j ? String(subDuJeton(j[1]) || '') : '';
  } catch (_) { return ''; }
}
const enteteDe = (entetes, nom) => { try { if (!entetes) return ''; if (typeof entetes.get === 'function') return entetes.get(nom) || ''; for (const k of Object.keys(entetes)) if (k.toLowerCase() === nom) return String(entetes[k] || ''); } catch (_) {} return ''; };
// (17 déc.) Une lecture « depuis telle date » (fenêtre glissante : e-mails des 30 derniers jours, lignes changées depuis la dernière
// lecture) porte une date qui change à chaque fois : la clé la remplace par « ~ », pour que la requête d'hors ligne retrouve la
// DERNIÈRE réponse de la même lecture (une fenêtre un peu plus ancienne — jamais une autre lecture, jamais une autre personne).
const DATE_ISO = /\d{4}-\d{2}-\d{2}T\d{2}(?:%3A|:)\d{2}(?:(?:%3A|:)\d{2}(?:\.\d+)?)?(?:Z|(?:%2B|\+)\d{2}(?:%3A|:)?\d{2})?/gi;
export const normaliserAdresse = (url) => String(url).replace(DATE_ISO, '~');
export const cleLecture = (uid, url, entetes) => `${uid}|${normaliserAdresse(url)}|${enteteDe(entetes, 'range')}`;
// Seules les lectures de la base : `/rest/v1/…`, méthode GET.
export const estLectureBase = (url, methode, base) => String(methode || 'GET').toUpperCase() === 'GET' && !!base && String(url || '').indexOf(String(base).replace(/\/+$/, '') + '/rest/v1/') === 0;

// (31 déc., v19) L'ÉPOQUE : une déconnexion efface tout ; une réponse encore en route à ce moment-là (corps lu après) n'est plus rangée.
let _epoque = 0;
export async function garderReponse({ uid, url, entetes, reponse }) {
  const epoque = _epoque;
  try {
    if (!uid || !reponse || !reponse.ok || reponse.status === 204) return false;
    const corps = await reponse.text();
    if (corps.length > TAILLE_MAX || /"pdfB64"/.test(corps)) return false;
    if (epoque !== _epoque) return false;
    const v = { uid, at: Date.now(), status: reponse.status, cr: reponse.headers.get('content-range') || '', ct: reponse.headers.get('content-type') || 'application/json', corps };
    await tx('readwrite', (st) => st.put(v, cleLecture(uid, url, entetes)));
    _ecrits++;
    if (_ecrits % 50 === 0) elaguer();
    return true;
  } catch (_) { return false; }
}
let _ecrits = 0;
async function elaguer() {
  try {
    const cles = await tx('readonly', (st) => st.getAllKeys());
    if (!Array.isArray(cles) || cles.length <= NB_MAX) return;
    // Une à la fois (curseur) : relire les 800 réponses d'un coup remplissait la mémoire du téléphone.
    const ordre = [];
    await tx('readonly', (st) => { const c = st.openCursor(); c.onsuccess = () => { const x = c.result; if (!x) return; ordre.push([x.key, (x.value && x.value.at) || 0]); x.continue(); }; return null; });
    ordre.sort((x, y) => x[1] - y[1]);
    const partir = ordre.slice(0, ordre.length - NB_MAX).map((x) => x[0]);
    await tx('readwrite', (st) => { partir.forEach((k) => st.delete(k)); return null; });
  } catch (_) {}
}

// La réponse gardée de CETTE requête, pour CE vendeur ; rien ⇒ null.
export async function reponseGardee({ uid, url, entetes }) {
  try {
    if (!uid) return null;
    const v = await tx('readonly', (st) => st.get(cleLecture(uid, url, entetes)));
    if (!v || v.uid !== uid || typeof v.corps !== 'string') return null;
    const h = { 'content-type': v.ct || 'application/json', 'x-vrm-hors-ligne': String(v.at || '') };
    if (v.cr) h['content-range'] = v.cr;
    return new Response(v.corps, { status: v.status || 200, headers: h });
  } catch (_) { return null; }
}

export async function effacerLectures() {
  _epoque++;
  try { await tx('readwrite', (st) => st.clear()); } catch (_) {}
}
