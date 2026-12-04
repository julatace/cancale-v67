// VRM Relevé — la base locale (IndexedDB de l'extension : ni la page, ni un serveur ne la voient).
// Partagée par le fond (qui écrit) et la fenêtre (qui lit, efface, télécharge).
// Bornes : 50 Mo au total (au-delà, une entrée est REFUSÉE et comptée) ; un corps de plus de 2 Mo est tronqué AVANT
// d'arriver ici (page.js / relais.js) et le dit (`tronque`, `tailleOrigine`).
/* exported RELEVE_MAX_OCTETS, RELEVE_CORPS_MAX, SITES_RELEVE, siteDeUrl, ouvrirReleve, ajouterEntree, etatReleve, entreesDuSite, toutEffacer */
const RELEVE_MAX_OCTETS = 50 * 1024 * 1024;
const RELEVE_CORPS_MAX = 2 * 1024 * 1024;
const SITES_RELEVE = { vinted: /(?:^|\.)vinted\.fr$/i, leboncoin: /(?:^|\.)leboncoin\.fr$/i, vestiaire: /(?:^|\.)vestiairecollective\.com$/i };
function siteDeUrl(url) {
  let h = '';
  try { h = new URL(String(url || '')).hostname; } catch (_) { return null; }
  for (const [s, re] of Object.entries(SITES_RELEVE)) if (re.test(h)) return s;
  return null;
}
function ouvrirReleve() {
  return new Promise((ok, ko) => {
    const r = indexedDB.open('vrm-releve', 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      const s = db.createObjectStore('entrees', { keyPath: 'id', autoIncrement: true });
      s.createIndex('site', 'site');
      db.createObjectStore('meta');
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  });
}
const ETAT_VIDE = () => ({ octets: 0, parSite: {}, refusees: {} });
const tailleEntree = (e) => JSON.stringify(e).length;
// Une écriture = une transaction (l'entrée et le compteur ensemble) : jamais un compteur faux.
async function ajouterEntree(e) {
  const db = await ouvrirReleve();
  return new Promise((ok, ko) => {
    const t = db.transaction(['entrees', 'meta'], 'readwrite');
    const meta = t.objectStore('meta');
    let res = null;
    const g = meta.get('etat');
    g.onsuccess = () => {
      const etat = g.result || ETAT_VIDE();
      const n = tailleEntree(e);
      const ps = etat.parSite[e.site] || (etat.parSite[e.site] = { n: 0, octets: 0, pages: 0 });
      if (etat.octets + n > RELEVE_MAX_OCTETS) { etat.refusees[e.site] = (etat.refusees[e.site] || 0) + 1; res = { garde: false, raison: 'plein' }; }
      else { t.objectStore('entrees').add(e); etat.octets += n; ps.n += 1; ps.octets += n; if (e.sorte === 'page') ps.pages += 1; res = { garde: true }; }
      meta.put(etat, 'etat');
    };
    t.oncomplete = () => { db.close(); ok(res); };
    t.onerror = () => { db.close(); ko(t.error); };
  });
}
async function etatReleve() {
  const db = await ouvrirReleve();
  return new Promise((ok, ko) => {
    const g = db.transaction('meta').objectStore('meta').get('etat');
    g.onsuccess = () => { db.close(); ok(g.result || ETAT_VIDE()); };
    g.onerror = () => { db.close(); ko(g.error); };
  });
}
async function entreesDuSite(site) {
  const db = await ouvrirReleve();
  return new Promise((ok, ko) => {
    const g = db.transaction('entrees').objectStore('entrees').index('site').getAll(site);
    g.onsuccess = () => { db.close(); ok(g.result || []); };
    g.onerror = () => { db.close(); ko(g.error); };
  });
}
async function toutEffacer() {
  const db = await ouvrirReleve();
  return new Promise((ok, ko) => {
    const t = db.transaction(['entrees', 'meta'], 'readwrite');
    t.objectStore('entrees').clear(); t.objectStore('meta').put(ETAT_VIDE(), 'etat');
    t.oncomplete = () => { db.close(); ok(true); };
    t.onerror = () => { db.close(); ko(t.error); };
  });
}
