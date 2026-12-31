// ═════════════════════════════════════════════════════════════════════════════
//  LE FIL DES FAVORIS AU TÉLÉPHONE (31 déc. 2026, lot favoris-iphone)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (31 déc.) : « J'ai un nouveau favori… c'est pas forcément top […] l'onglet Favoris sur iPhone, tu peux faire beaucoup mieux. »
//
// RÈGLE PURE (aucune lecture, aucun rendu, aucune langue). Les personnes sont celles de `personnesVinted` (favorisPilote/centre.js).
//  1. UNE PERSONNE = UNE RANGÉE, reconnue par son NUMÉRO de membre (jamais son pseudo) ; numéro pas lu ⇒ une rangée par favori,
//     jamais regroupée à tort. Ses articles : une fois chacun (le même article aimé deux fois n'est qu'une ligne, son état le plus
//     avancé gagne : la file ne réécrit jamais à la même personne pour le même article).
//  2. L'ÉTAT, EN UN MOT, de l'article montré. « A acheté », « a répondu », « offre » : seulement PROUVÉS par identité (la vente de CET
//     article à CE membre ; l'envoi publié pour cet article et ce membre). « Part à » : seulement le favori que le serveur a désigné
//     (`auto.suivant`), les messages automatiques en marche. Sinon : ce que dit la file. Jamais deviné.
//  3. L'ORDRE : le favori le plus RÉCENT d'abord (date lue ; pas lue ⇒ à la fin), par jour.
//  4. Choisir une personne = son favori le plus récent encore à écrire : UN message par personne, 15 au plus par envoi.
// Exécutée par scripts/audit-favoris-fil.cjs (rouge par mutation).
// ═════════════════════════════════════════════════════════════════════════════
import { PROGRAMME_MAX } from './favorisMessages.js';

const str = (v) => String(v == null ? '' : v);
const ID = /^[1-9]\d{0,19}$/;

// Les achats prouvés : la vente (non annulée) de CET article à CE membre. `ventes` : `ventesPourHistorique` (src/favorisParcours.js).
export function achatsProuves(ventes) {
  const s = new Set();
  for (const v of Array.isArray(ventes) ? ventes : []) if (v && ID.test(str(v.acheteur)) && ID.test(str(v.itemId))) s.add(str(v.itemId) + ':' + str(v.acheteur));
  return s;
}

// L'avancement d'un état : ce qui est arrivé de plus fort pour CE couple article + personne.
const RANG = { achete: 12, accepte: 11, offre: 10, repondu: 9, envoye: 8, deja: 7, verifier: 6, cours: 5, file: 4, part: 3, programme: 2, exclu: 1.5, rien: 1, pas: 1, vendu: 0 };
export const REPONSES = Object.freeze(['achete', 'accepte', 'offre', 'repondu']);
export const ECRITS = Object.freeze([...REPONSES, 'envoye', 'deja', 'verifier']);

// `suivant` : { n, at } du serveur, ou null quand les messages automatiques ne tournent pas. Rend { cle, at }.
export function etatFavori(x, { suivant = null, maintenant = Date.now(), achats = null, programmes = null } = {}) {
  if (!x) return { cle: 'rien', at: 0 };
  if (achats && x.acheteurId && achats.has(str(x.itemId) + ':' + str(x.acheteurId))) return { cle: 'achete', at: 0 };
  if (x.resultat === 'offreAcceptee') return { cle: 'accepte', at: 0 };
  if (x.resultat === 'offreAcheteur') return { cle: 'offre', at: 0 };
  if (x.resultat === 'reponse') return { cle: 'repondu', at: 0 };
  if (programmes && programmes.has(x.id)) return { cle: 'programme', at: 0 };
  if (x.etat === 'attente') return Number(x.vers) > maintenant ? { cle: 'part', at: Number(x.vers) } : { cle: 'file', at: 0 };
  if (x.etat === 'choisir') return suivant && str(suivant.n) === str(x.id) && Number(suivant.at) > maintenant ? { cle: 'part', at: Number(suivant.at) } : { cle: 'rien', at: 0 };
  if (x.etat === 'indispo') return { cle: 'vendu', at: 0 };
  return { cle: ['envoye', 'cours', 'deja', 'pas', 'verifier', 'exclu'].includes(x.etat) ? x.etat : 'rien', at: x.etat === 'envoye' ? Number(x.heure) || 0 : 0 };
}

const recent = (a, b) => (Number(b.recu) || 0) - (Number(a.recu) || 0);
// Les articles d'une personne : une fois chacun, le plus récent d'abord.
function parArticle(l) {
  const m = new Map();
  for (const x of l) {
    const k = x.itemId || 'f:' + x.id, d = m.get(k);
    if (!d) { m.set(k, x); continue; }
    const garde = RANG[x.fil.cle] > RANG[d.fil.cle] || (RANG[x.fil.cle] === RANG[d.fil.cle] && recent(x, d) < 0) ? x : d;
    m.set(k, { ...garde, recu: Math.max(Number(x.recu) || 0, Number(d.recu) || 0) || null });
  }
  return [...m.values()].sort(recent);
}

const FILTRES = { tous: () => true, aecrire: (x) => x.cochable === true && x.fil.cle !== 'programme', envoyes: (x) => ECRITS.includes(x.fil.cle), reponses: (x) => REPONSES.includes(x.fil.cle) };
export const CLES_FILTRES = Object.freeze(Object.keys(FILTRES));

// LE FIL. Rend { groupes, comptes: { tous, aecrire, envoyes, reponses }, vendus } — `comptes` : des PERSONNES, avant recherche.
//   groupe : { cle, membre, pseudo, tete (l'article montré), articles, recu, achoisir (le favori que choisit sa case, ou null) }
export function filFavoris(personnes, { filtre = 'tous', q = '', ...ctx } = {}) {
  const g = new Map(); let vendus = 0;
  for (const x0 of Array.isArray(personnes) ? personnes : []) {
    if (!x0 || !x0.id) continue;
    const x = { ...x0, fil: etatFavori(x0, ctx) };
    if (x.fil.cle === 'vendu') { vendus += 1; continue; }
    const k = ID.test(str(x.acheteurId)) ? 'm:' + x.acheteurId : 'f:' + x.id;
    if (!g.has(k)) g.set(k, []); g.get(k).push(x);
  }
  const F = FILTRES[filtre] || FILTRES.tous, cherche = str(q).trim().toLowerCase();
  const trouve = (x) => !cherche || [x.pseudo, x.titre].some((v) => str(v).toLowerCase().includes(cherche)) || str(x.num).toLowerCase() === cherche;
  const comptes = { tous: 0, aecrire: 0, envoyes: 0, reponses: 0 }, groupes = [];
  for (const [cle, l] of g) {
    const articles = parArticle(l);
    for (const k of CLES_FILTRES) if (articles.some(FILTRES[k])) comptes[k] += 1;
    const tete = articles.find((x) => F(x) && trouve(x));
    if (!tete) continue;
    const libre = (x) => x.cochable === true && x.fil.cle !== 'programme';
    groupes.push({ cle, membre: cle.startsWith('m:') ? cle.slice(2) : '', pseudo: tete.pseudo, tete, articles, recu: tete.recu || null, achoisir: libre(tete) ? tete : articles.find(libre) || null });
  }
  groupes.sort((a, b) => recent(a, b) || (a.cle < b.cle ? -1 : 1));
  return { groupes, comptes, vendus };
}

// Le jour d'un favori : 'auj' · 'hier' · 'semaine' (6 jours avant) · 'avant' · 'sans' (date pas lue).
export function jourDe(recu, maintenant = Date.now()) {
  if (!(Number(recu) > 0)) return 'sans';
  const d = new Date(maintenant); d.setHours(0, 0, 0, 0);
  if (recu >= d.getTime()) return 'auj';
  d.setDate(d.getDate() - 1); if (recu >= d.getTime()) return 'hier';
  d.setDate(d.getDate() - 5); return recu >= d.getTime() ? 'semaine' : 'avant';
}
export function parJour(groupes, maintenant = Date.now()) {
  const out = [];
  for (const g of groupes) { const j = jourDe(g.recu, maintenant), d = out[out.length - 1]; if (d && d.jour === j) d.groupes.push(g); else out.push({ jour: j, groupes: [g] }); }
  return out;
}

// LA SÉLECTION (clés de favoris, `x.cle`). Toucher la case d'une personne la prend ou la laisse ; pleine à 15 ⇒ refus dit.
export const choisie = (g, choix) => g.articles.some((x) => choix && choix.has(x.cle));
export function basculerPersonne(g, choix, max = PROGRAMME_MAX) {
  const s = new Set(choix || []);
  if (choisie(g, s)) { for (const x of g.articles) s.delete(x.cle); return { choix: s, plein: false }; }
  if (!g.achoisir) return { choix: s, plein: false };
  if (s.size >= max) return { choix: s, plein: true };
  s.add(g.achoisir.cle); return { choix: s, plein: false };
}
// « Tout choisir » : les premières personnes de la liste montrée, une fois chacune, 15 au plus.
export const toutChoisir = (groupes, max = PROGRAMME_MAX) => new Set(groupes.filter((g) => g.achoisir).slice(0, max).map((g) => g.achoisir.cle));
