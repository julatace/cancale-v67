// Une liste de tâches INVENTÉE, dans la forme de `vueTaches` (background.js) — pour les vues de « Tâches » (vue-taches.cjs).
const T0 = Date.now(), MIN = 60000, ph = (k) => `https://images1.vinted.net/banc/t${k}.jpg`;
const NOMS = ['Veste en jean bleue taille M', 'Pull rayé écru et marine en laine, col boutonné, taille S', 'Robe longue noire à imprimé floral écru, taille 36, portée deux fois', 'Baskets blanches 42', 'Manteau camel 38', 'Sac en cuir marron', 'Chemise en lin beige', 'Jean droit noir 40', 'Bottines noires 39'];
const L = (id, o) => Object.assign({ id, type: 'republier', src: 'atelier', uid: '111', compte: 'compte_essai', itemId: String(700 + Number(id)), num: '', titre: NOMS[id - 1], photo: ph(id), raison: '', geste: '', annulable: false, site: 'vinted', fin: 0 }, o);
const taches = [
  L(1, { statut: 'cours', ronds: ['cours', 'attente'], etape: { c: 'photo', k: 14, n: 15 } }),
  L(2, { statut: 'attente', ronds: ['fait', 'attente'], etape: { c: 'mel_a', h: T0 + 4 * MIN }, gardee: true }),
  L(3, { statut: 'attente', ronds: ['fait', 'attente'], etape: { c: 'apres_pub', n: 1 }, gardee: true }),
  L(4, { statut: 'attente', ronds: ['attente', 'attente'], etape: { c: 'apres_art', n: 1 }, annulable: true }),
  L(5, { statut: 'attente', ronds: ['attente', 'attente'], etape: { c: 'apres_art', n: 2 }, annulable: true }),
  L(6, { statut: 'attente', type: 'message', src: 'file', titre: 'acheteuse_exemple', ronds: ['attente'], etape: { c: 'apres_act', n: 1 }, annulable: true }),
  L(11, { statut: 'fait', type: 'contre', src: 'file', titre: 'acheteur_exemple', prix: 137.2, photo: ph(2), ronds: ['fait'], etape: { c: 'fait' } }),
  L(12, { statut: 'fait', type: 'modif', src: 'file', titre: NOMS[5], photo: ph(6), ronds: ['fait'], etape: { c: 'fait' } }),
  L(7, { statut: 'echec', ronds: ['fait', 'echec'], etape: { c: 'arret' }, raison: 'Vinted n’a pas répondu à la mise en ligne', geste: 'reprendre_retiree' }),
  L(8, { statut: 'fait', ronds: ['fait', 'fait'], etape: { c: 'fait' } }),
  L(9, { statut: 'fait', type: 'favori', src: 'favoris', ronds: ['fait'], etape: { c: 'fait' } }),
  L(10, { statut: 'annule', titre: '', photo: '', ronds: ['annule', 'annule'], etape: { c: 'annule' } }),
];
const vue = (l) => { const par = { cours: 0, attente: 0, echec: 0, fait: 0, annule: 0 }; for (const x of l) par[x.statut]++; return { v: 1, taches: l, n: l.length, par, finies: par.echec + par.fait + par.annule, annulables: l.filter((x) => x.annulable).length, gardees: l.filter((x) => x.gardee).length, lu: Date.now() }; };
module.exports = { TACHES: vue(taches), FINIES: Object.assign(vue(taches.filter((x) => x.statut === 'echec').concat(L(13, { statut: 'echec', type: 'message', src: 'file', conv: '99887766', titre: 'acheteuse_exemple', ronds: ['echec'], etape: { c: 'incertain' }, geste: 'regarder' }))), { echecs: true }) }   // 27 déc. : tout est fini, les échecs seuls restent;
