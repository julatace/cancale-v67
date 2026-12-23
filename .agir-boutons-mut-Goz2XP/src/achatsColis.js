// ═══════════════════════════════════════════════════════════════════════════
// src/achatsColis.js — LE COLIS D'UN ACHAT : SON POINT EXACT, SON TRANSPORTEUR, SA PLACE DANS LA LISTE (1er déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (capture du tableau d'Achats) : « Pour les points relais, ce n'est pas assez précis du tout : il y a 3 Super U,
// ça ne suffit pas » ; « le transporteur n'est même pas mis » ; « réorganise mieux, un peu dans le style des Annonces ».
// Module PUR (aucune lecture) : l'écran lui passe ce qu'il a déjà relié PAR IDENTITÉ (le colis de SA transaction, de SA
// conversation ou de SON n° de suivi ; la ligne du transporteur de CE n°). Il rend :
//   · `pointsDesAchats` — L'IDENTITÉ DU POINT de chaque achat : la règle des points de « À retirer » (`regrouperRelais` :
//     nom propre + code postal + rue ; une consigne n'est jamais le comptoir du même magasin), PLUS l'identifiant du point
//     quand le transporteur le donne (Vinted Go `pointId`) : deux identifiants différents = deux points, même nom, même
//     ville. Jamais le nom seul : trois « Super U » à trois adresses restent trois points ;
//   · `transporteurDAchat` — le transporteur ÉCRIT par une source reliée par identité ; « autre » (l'e-mail de Vinted, qui
//     ne le nomme pas) n'en est pas un ; rien ⇒ '' (l'écran dit « — » et pourquoi). Jamais déduit du nom du point ;
//   · `rangerAchats` — l'ordre de l'écran : À RETIRER d'abord, groupés PAR POINT (le point qui presse en tête), puis EN
//     ROUTE (avant : les retours à renvoyer ou repartis, un geste ou de l'argent attendu), puis L'HISTORIQUE (le plus récent d'abord). Un groupe par point = un intertitre (« un point = une carte »).
// ═══════════════════════════════════════════════════════════════════════════
import { regrouperRelais, CLE_INCONNU } from './relaisColis.js';

// Les transporteurs qu'on sait nommer (clé ⇒ nom écrit, une marque : non traduite).
export const NOMS_TRANSPORTEURS = {
  mondialrelay: 'Mondial Relay', vinted: 'Vinted Go', chronopost: 'Chronopost', shop2shop: 'Chronopost Shop2Shop', relaiscolis: 'Relais Colis',
  colissimo: 'Colissimo', laposte: 'La Poste', ups: 'UPS Access Point', dpd: 'DPD Pickup', gls: 'GLS', inpost: 'InPost', dhl: 'DHL',
};

// `sources` : [{ carrier }] dans l'ordre de confiance (le colis relié, la ligne de suivi lue par l'extension, la forme du n°).
// Rend la clé du premier transporteur NOMMÉ, sinon ''.
export function transporteurDAchat(sources) {
  for (const s of Array.isArray(sources) ? sources : []) {
    const k = String((s && s.carrier) || '').toLowerCase().trim();
    if (!k || k === 'autre' || k === 'inconnu' || !/^[a-z0-9][a-z0-9 _.-]{1,29}$/.test(k)) continue;
    return k;
  }
  return '';
}

// L'identifiant du point (une IDENTITÉ, §5) : chiffres seulement, jamais un nom.
const idPoint = (v) => (/^\d{1,12}$/.test(String(v == null ? '' : v).trim()) ? String(v).trim() : '');

// entrees : [{ id (tx), nom, adresse, transporteur, pointId?, sorte?, lieuType? }] — seulement les achats dont un point est LU.
// Rend Map id ⇒ { cle, nom, rue, cp, ville, adresse, pointId, transporteurs, inconnu, adressePasLue }.
export function pointsDesAchats(entrees) {
  const L = (Array.isArray(entrees) ? entrees : []).filter((x) => x && x.id);
  const points = regrouperRelais({ arrives: L.map((x) => ({ id: String(x.id), nom: x.nom || '', adresse: x.adresse || '', transporteur: x.transporteur || '', sorte: x.sorte || '', lieuType: x.lieuType || '', pointId: idPoint(x.pointId) })) });
  const out = new Map();
  for (const p of points) {
    // Deux identifiants de point différents sous la même adresse : deux points (un colis sans identifiant reste sur la carte
    // commune — il ne choisit pas entre les deux).
    const ids = [...new Set(p.arrives.map((c) => c.pointId).filter(Boolean))];
    for (const c of p.arrives) {
      const pid = c.pointId || (ids.length === 1 ? ids[0] : '');
      const cle = p.inconnu ? CLE_INCONNU : (ids.length > 1 && c.pointId ? p.cle + '#' + c.pointId : p.cle);
      out.set(String(c.id), { cle, nom: p.nom || '', rue: p.rue || '', cp: p.cp || '', ville: p.ville || '', adresse: p.adresse || '', pointId: pid,
        transporteurs: p.transporteurs.slice(), inconnu: !!p.inconnu, adressePasLue: !!p.adressePasLue, consigne: !!p.consigne });
    }
  }
  return out;
}

// L'ordre de l'écran. lignes : [{ cle, statut ('retirer' · 'route' · …), t (ms), limite 'AAAA-MM-JJ', point? { cle, nom } }].
// Rend les MÊMES lignes, rangées, chacune avec `groupe` : { cle, sorte: 'point' | 'renvoyer' | 'retourne' | 'route' | 'histo', point? }.
const SORTES_RETIRER = new Set(['retirer']);
export function rangerAchats(lignes) {
  const L = Array.isArray(lignes) ? lignes : [];
  // (4 déc., Julien : « il est marqué à renvoyer alors qu'il a simplement été retourné ») « À renvoyer » = un retour que TU
  // postes ; un colis pas retiré, reparti chez l'expéditeur, a SON groupe (« Renvoyé à l'expéditeur ») — jamais mêlés.
  const retirer = [], renvoyer = [], retourne = [], route = [], histo = [];
  for (const l of L) (SORTES_RETIRER.has(l.statut) ? retirer : l.statut === 'renvoyer' ? renvoyer : l.statut === 'retourne' ? retourne : l.statut === 'route' ? route : histo).push(l);
  // À retirer : par point. Un colis sans point lu va sous « Point pas encore lu » (jamais caché), à la fin du bloc.
  const parPoint = new Map();
  for (const l of retirer) { const k = l.point && l.point.cle && l.point.cle !== CLE_INCONNU ? l.point.cle : CLE_INCONNU; if (!parPoint.has(k)) parPoint.set(k, []); parPoint.get(k).push(l); }
  const lim = (g) => { const d = g.map((l) => l.limite).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || ''))).sort(); return d[0] || '9999-99-99'; };
  const groupes = [...parPoint.entries()].sort((a, b) => (a[0] === CLE_INCONNU) - (b[0] === CLE_INCONNU) || lim(a[1]).localeCompare(lim(b[1])) || b[1].length - a[1].length
    || String((a[1][0].point && a[1][0].point.nom) || '').localeCompare(String((b[1][0].point && b[1][0].point.nom) || ''), 'fr'));
  const recent = (a, b) => (Number(b.t) || 0) - (Number(a.t) || 0);
  const out = [];
  for (const [k, g] of groupes) {
    g.sort((a, b) => String(a.limite || '9999').localeCompare(String(b.limite || '9999')) || recent(a, b));
    for (const l of g) out.push({ ...l, groupe: { cle: 'p:' + k, sorte: 'point', inconnu: k === CLE_INCONNU, point: k === CLE_INCONNU ? null : l.point, n: g.length, limite: lim(g) === '9999-99-99' ? '' : lim(g) } });
  }
  for (const l of renvoyer.sort(recent)) out.push({ ...l, groupe: { cle: 'renvoyer', sorte: 'renvoyer', n: renvoyer.length } });
  for (const l of retourne.sort(recent)) out.push({ ...l, groupe: { cle: 'retourne', sorte: 'retourne', n: retourne.length } });
  for (const l of route.sort(recent)) out.push({ ...l, groupe: { cle: 'route', sorte: 'route', n: route.length } });
  for (const l of histo.sort(recent)) out.push({ ...l, groupe: { cle: 'histo', sorte: 'histo', n: histo.length } });
  return out;
}

// (29 nov., déplacé ici le 1er déc.) L'étape déjà calculée (`etapeAchat` : Payé · En route · À retirer · Arrivé · À renvoyer · Annulé)
// rangée dans sa case du filtre Statut : une mise en forme, jamais une règle neuve. 'retourne' : un colis pas retiré, reparti chez
// l'expéditeur, remboursement pas encore prouvé (30 nov., lot colis-non-retire).
export const CATEGORIES_ACHAT = ['retirer', 'renvoyer', 'retourne', 'route', 'paye', 'arrive', 'annule'];
export const categorieAchat = (e) => {
  if (!e) return 'paye';
  if (e.retour) return 'renvoyer';
  if (e.nonRetire === 'retourne') return 'retourne';
  if (e.step === 0) return 'annule';
  if (e.step === 4) return 'arrive';
  if (e.step === 3) return 'retirer';
  if (e.step === 2) return 'route';
  return 'paye';
};
