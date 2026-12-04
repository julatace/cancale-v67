// VRM Relevé — le fond. Il RANGE ce que les relais lui remettent ; il n'envoie RIEN nulle part (aucun fetch, aucun
// onglet ouvert, aucun clic). Le site est celui de l'ONGLET qui envoie (jamais dicté par le message) ; chaque entrée est
// rebâtie champ par champ (liste blanche) : aucun en-tête, aucun cookie n'existe dans ce qui est gardé.
importScripts('db.js');
const txt = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const ent = (v) => (Number.isSafeInteger(Number(v)) && Number(v) >= 0 ? Number(v) : 0);
function entreeDe(m, site) {
  const base = { site, date: new Date().toISOString(), page: txt(m.page, 4000) };
  if (m.sorte === 'reponse') {
    return Object.assign(base, { sorte: 'reponse', via: m.via === 'xhr' ? 'xhr' : 'fetch', methode: txt(m.methode, 12).toUpperCase() || 'GET',
      url: txt(m.url, 8000), statut: ent(m.statut), type: txt(m.type, 120), corps: txt(m.corps, RELEVE_CORPS_MAX),
      tronque: m.tronque === true, tailleOrigine: ent(m.tailleOrigine) });
  }
  if (m.sorte === 'page') {
    const elements = (Array.isArray(m.elements) ? m.elements : []).slice(0, 60).map((x) => ({
      quoi: txt(x && x.quoi, 200), type: txt(x && x.type, 80), contenu: txt(x && x.contenu, RELEVE_CORPS_MAX),
      tronque: !!(x && x.tronque === true), tailleOrigine: ent(x && x.tailleOrigine) }));
    return Object.assign(base, { sorte: 'page', url: txt(m.url, 8000), titre: txt(m.titre, 300), elements });
  }
  return null;
}
chrome.runtime.onMessage.addListener((m, sender, repondre) => {
  if (!m || m.releve !== true) return;
  if (m.quoi === 'etat') { etatReleve().then(repondre, () => repondre(null)); return true; }
  if (!sender || !sender.tab || sender.frameId > 0 || (sender.id && sender.id !== chrome.runtime.id)) return;
  const site = siteDeUrl(sender.tab.url || sender.url || '');
  if (!site) return;
  const e = entreeDe(m, site);
  if (!e) return;
  ajouterEntree(e).then((r) => repondre(r), () => repondre({ garde: false, raison: 'erreur' }));
  return true;
});
